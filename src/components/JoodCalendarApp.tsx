"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import type {
  CalendarRef,
  DateSelectInfo,
  EventClickInfo,
  EventDisplayInfo,
  EventDropInfo,
  EventInput,
  EventResizeDoneInfo,
} from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import monarchTheme from "@fullcalendar/react/themes/monarch";
import {
  AlertTriangle,
  Database,
  Download,
  FileText,
  HardDrive,
  Plus,
  RotateCcw,
} from "lucide-react";
import { ConflictBanner } from "@/components/ConflictBanner";
import { EventModal } from "@/components/EventModal";
import { JoodLogo } from "@/components/JoodLogo";
import { DEFAULT_ADULTS } from "@/lib/constants";
import { toLocalDateString, toLocalTimeString } from "@/lib/date-utils";
import {
  createEvent,
  deleteEvent,
  loadCalendarData,
  resetDemoEvents,
  updateEvent,
  updateEventTiming,
} from "@/lib/events-repository";
import {
  buildCalendarIcs,
  buildEventIcs,
  buildIcsFilename,
  downloadIcsFile,
} from "@/lib/ics-export";
import { buildEventConflictMap, detectOverlaps } from "@/lib/overlaps";
import type {
  Adult,
  EventFormInput,
  JoodEvent,
  OverlapSeverity,
  StorageMode,
} from "@/types/calendar";

interface EventExtendedProps {
  joodEvent: JoodEvent;
  adult?: Adult;
  conflictSeverity?: OverlapSeverity;
}

const CALENDAR_PLUGINS = [
  dayGridPlugin,
  timeGridPlugin,
  interactionPlugin,
  monarchTheme,
];

export function JoodCalendarApp() {
  const calendarRef = useRef<CalendarRef | null>(null);

  const [adults, setAdults] = useState<Adult[]>(DEFAULT_ADULTS);
  const [events, setEvents] = useState<JoodEvent[]>([]);
  const [storageMode, setStorageMode] = useState<StorageMode>("local_demo");
  const [isLoading, setIsLoading] = useState(true);
  const [storageNotice, setStorageNotice] = useState<string | null>(null);

  const [adultFilter, setAdultFilter] = useState<string>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<JoodEvent | null>(null);
  const [initialSlot, setInitialSlot] = useState<{
    date: string;
    startTime: string;
    endTime: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const snapshot = await loadCalendarData();
      if (cancelled) return;
      setAdults(snapshot.adults);
      setEvents(snapshot.events);
      setStorageMode(snapshot.storageMode);
      setStorageNotice(snapshot.notice ?? null);
      setIsLoading(false);
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  const adultsById = useMemo(
    () => new Map(adults.map((a) => [a.id, a])),
    [adults]
  );

  // Detect overlaps across ALL household events so parents never miss a conflict
  const allConflicts = useMemo(() => detectOverlaps(events), [events]);

  const conflictMap = useMemo(
    () => buildEventConflictMap(allConflicts),
    [allConflicts]
  );

  const filteredEvents = useMemo(() => {
    if (adultFilter === "all") return events;
    return events.filter((e) => e.adultId === adultFilter);
  }, [events, adultFilter]);

  const visibleConflicts = useMemo(() => {
    if (adultFilter === "all") return allConflicts;
    return allConflicts.filter(
      (c) => c.eventA.adultId === adultFilter || c.eventB.adultId === adultFilter
    );
  }, [allConflicts, adultFilter]);

  const eventCountsByAdult = useMemo(() => {
    const counts = new Map<string, number>();
    for (const evt of events) {
      counts.set(evt.adultId, (counts.get(evt.adultId) ?? 0) + 1);
    }
    return counts;
  }, [events]);

  const calendarEvents: EventInput[] = useMemo(() => {
    return filteredEvents.map((evt) => {
      const adult = adultsById.get(evt.adultId);
      const conflictSeverity = conflictMap.get(evt.id);

      const classes = ["jood-fc-event"];
      if (conflictSeverity === "same_adult") {
        classes.push("jood-fc-event--conflict-critical");
      } else if (conflictSeverity === "both_adults") {
        classes.push("jood-fc-event--conflict-shared");
      }

      return {
        id: evt.id,
        title: evt.title,
        start: evt.startAt,
        end: evt.endAt,
        color: adult?.softBgHex ?? "#DBEAFE",
        contrastColor: adult?.textHex ?? "#1E3A8A",
        className: classes.join(" "),
        extendedProps: {
          joodEvent: evt,
          adult,
          conflictSeverity,
        } satisfies EventExtendedProps,
      };
    });
  }, [filteredEvents, adultsById, conflictMap]);

  const openAddModal = useCallback(
    (slot?: { date: string; startTime: string; endTime: string }) => {
      setEditingEvent(null);
      setInitialSlot(slot ?? null);
      setModalOpen(true);
    },
    []
  );

  const openEditModal = useCallback((event: JoodEvent) => {
    setEditingEvent(event);
    setInitialSlot(null);
    setModalOpen(true);
  }, []);

  const handleCalendarSelect = useCallback(
    (info: DateSelectInfo) => {
      info.view.calendar.unselect();

      const date = toLocalDateString(info.start);
      if (info.allDay) {
        openAddModal({ date, startTime: "09:00", endTime: "10:00" });
        return;
      }

      const startTime = toLocalTimeString(info.start);
      let endTime = toLocalTimeString(info.end);
      if (endTime <= startTime) {
        endTime = "23:45";
      }
      openAddModal({ date, startTime, endTime });
    },
    [openAddModal]
  );

  const handleEventClick = useCallback(
    (info: EventClickInfo) => {
      const props = info.event.extendedProps as EventExtendedProps;
      if (props?.joodEvent) {
        openEditModal(props.joodEvent);
      }
    },
    [openEditModal]
  );

  const handleEventTimingChange = useCallback(
    async (info: EventDropInfo | EventResizeDoneInfo) => {
      const start = info.event.start;
      const end = info.event.end;
      if (!start || !end) {
        info.revert();
        return;
      }
      try {
        const updated = await updateEventTiming(
          info.event.id,
          start.toISOString(),
          end.toISOString(),
          storageMode,
          events
        );
        setEvents((prev) =>
          prev.map((e) => (e.id === updated.id ? updated : e))
        );
        showToast(`Rescheduled "${updated.title}"`);
      } catch {
        info.revert();
        showToast("Could not update event time.");
      }
    },
    [events, storageMode, showToast]
  );

  const handleSaveEvent = useCallback(
    async (input: EventFormInput, editingEventId?: string) => {
      setIsSaving(true);
      try {
        if (editingEventId) {
          const updated = await updateEvent(
            editingEventId,
            input,
            storageMode,
            events
          );
          setEvents((prev) =>
            prev.map((e) => (e.id === updated.id ? updated : e))
          );
          showToast(`Updated "${updated.title}"`);
        } else {
          const created = await createEvent(input, storageMode, events);
          setEvents((prev) => [...prev, created]);
          showToast(`Added "${created.title}"`);
        }
        setModalOpen(false);
        setEditingEvent(null);
      } finally {
        setIsSaving(false);
      }
    },
    [events, storageMode, showToast]
  );

  const handleDeleteEvent = useCallback(
    async (eventId: string) => {
      setIsSaving(true);
      try {
        const target = events.find((e) => e.id === eventId);
        await deleteEvent(eventId, storageMode, events);
        setEvents((prev) => prev.filter((e) => e.id !== eventId));
        setModalOpen(false);
        setEditingEvent(null);
        showToast(target ? `Deleted "${target.title}"` : "Event deleted");
      } finally {
        setIsSaving(false);
      }
    },
    [events, storageMode, showToast]
  );

  const handleResetDemo = useCallback(() => {
    const fresh = resetDemoEvents();
    setEvents(fresh);
    setAdultFilter("all");
    showToast("Sample week data restored");
  }, [showToast]);

  const handleExportSingleEvent = useCallback(
    (event: JoodEvent) => {
      const adult = adultsById.get(event.adultId);
      const icsContent = buildEventIcs(event, adult);
      const filename = buildIcsFilename(event.title);
      downloadIcsFile(icsContent, filename);
      showToast(`Exported "${event.title}" (${filename})`);
    },
    [adultsById, showToast]
  );

  const handleExportCalendar = useCallback(() => {
    if (filteredEvents.length === 0) {
      showToast("No events to export in the current view");
      return;
    }
    const activeAdult =
      adultFilter === "all" ? undefined : adultsById.get(adultFilter);
    const label = activeAdult
      ? `jood-calendar-${activeAdult.displayName}`
      : "jood-calendar-all";
    const calName = activeAdult
      ? `Jood Calendar – ${activeAdult.displayName}`
      : "Jood Shared Calendar";
    const icsContent = buildCalendarIcs(filteredEvents, adultsById, calName);
    const filename = buildIcsFilename(label);
    downloadIcsFile(icsContent, filename);
    showToast(
      `Exported ${filteredEvents.length} ${
        filteredEvents.length === 1 ? "event" : "events"
      } (${filename})`
    );
  }, [filteredEvents, adultFilter, adultsById, showToast]);

  const handleJumpToEvent = useCallback(
    (event: JoodEvent) => {
      const api = calendarRef.current?.getApi();
      if (api) {
        api.gotoDate(event.startAt);
      }
      openEditModal(event);
    },
    [openEditModal]
  );

  const renderEventContent = useCallback((info: EventDisplayInfo) => {
    const props = info.event.extendedProps as EventExtendedProps;
    const adult = props.adult;
    const conflictSeverity = props.conflictSeverity;
    const hasNotes = Boolean(props.joodEvent?.notes?.trim());
    const isMonthView = info.view.type === "dayGridMonth";
    const accentColor = adult?.colorHex ?? "#1D4ED8";

    if (isMonthView) {
      return (
        <div
          className="flex w-full items-center gap-1.5 overflow-hidden rounded-md px-1.5 py-0.5 text-[11px] leading-tight"
          style={{
            backgroundColor: adult?.softBgHex ?? "#DBEAFE",
            color: adult?.textHex ?? "#1E3A8A",
            borderLeft: `3px solid ${accentColor}`,
          }}
          title={`${info.timeText} ${info.event.title} (${adult?.displayName ?? ""})`}
        >
          {conflictSeverity && (
            <AlertTriangle
              className={`h-3 w-3 shrink-0 ${
                conflictSeverity === "same_adult"
                  ? "text-red-600"
                  : "text-amber-600"
              }`}
            />
          )}
          <span className="truncate font-semibold">{info.event.title}</span>
          {info.timeText && (
            <span className="ml-auto shrink-0 text-[10px] opacity-75">
              {info.timeText}
            </span>
          )}
        </div>
      );
    }

    return (
      <div
        className="flex h-full w-full flex-col overflow-hidden pl-2 pr-1.5 py-1 text-xs leading-snug"
        style={{
          borderLeft: `4px solid ${accentColor}`,
          color: adult?.textHex ?? "#1E3A8A",
        }}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="truncate text-[10px] font-medium opacity-80">
            {info.timeText}
          </span>
          {conflictSeverity && (
            <span
              title={
                conflictSeverity === "same_adult"
                  ? "Double-booked overlap"
                  : "Both adults busy overlap"
              }
              aria-label={
                conflictSeverity === "same_adult"
                  ? "Double-booked overlap"
                  : "Both adults busy overlap"
              }
              className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-white shadow-2xs ${
                conflictSeverity === "same_adult"
                  ? "bg-red-600"
                  : "bg-amber-500"
              }`}
            >
              <AlertTriangle className="h-2.5 w-2.5" />
            </span>
          )}
        </div>

        <div className="mt-0.5 line-clamp-2 text-[11px] font-semibold leading-tight">
          {info.event.title}
        </div>

        <div className="mt-auto flex items-center gap-1 pt-0.5 text-[10px] font-medium opacity-85">
          {adult && (
            <span className="inline-flex items-center gap-1 truncate">
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: accentColor }}
              />
              {adult.displayName}
            </span>
          )}
          {hasNotes && (
            <FileText
              className="ml-auto h-2.5 w-2.5 shrink-0 opacity-70"
              aria-label="Has notes"
            />
          )}
        </div>
      </div>
    );
  }, []);

  const modalKey = editingEvent
    ? `edit-${editingEvent.id}-${editingEvent.updatedAt}`
    : `new-${initialSlot?.date ?? "today"}-${initialSlot?.startTime ?? "09:00"}`;

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-slate-900">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <JoodLogo className="h-9 w-auto" />
            <div className="hidden border-l border-slate-200 pl-3 sm:block">
              <p className="text-sm font-semibold text-[#132D69]">
                Shared Family Calendar
              </p>
              <p className="text-xs text-slate-500">
                Coordinating commitments clearly across two adults
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Storage Mode Pill */}
            <span
              title={
                storageMode === "supabase"
                  ? "Connected to Supabase database"
                  : "Using local browser storage with realistic demo data"
              }
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium md:inline-flex ${
                storageMode === "supabase"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 bg-slate-50 text-slate-600"
              }`}
            >
              {storageMode === "supabase" ? (
                <>
                  <Database className="h-3.5 w-3.5 text-emerald-600" />
                  Supabase Connected
                </>
              ) : (
                <>
                  <HardDrive className="h-3.5 w-3.5 text-slate-500" />
                  Local Demo Mode
                </>
              )}
            </span>

            {storageMode === "local_demo" && (
              <button
                type="button"
                onClick={handleResetDemo}
                title="Restore the default realistic sample week"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset Demo</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCalendar}
              disabled={filteredEvents.length === 0}
              data-testid="export-calendar-ics-button"
              title="Export the currently visible commitments as an .ics file"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#132D69] hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export .ics</span>
            </button>

            <button
              type="button"
              onClick={() => openAddModal()}
              data-testid="add-event-button"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#132D69] px-3.5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#1b3c88] transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Add Event</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6">
        {storageNotice && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
            {storageNotice}
          </div>
        )}

        {/* Adult Filter Chips & Legend */}
        <section
          aria-label="Adult filters and colour legend"
          className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-2xs sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Show:
            </span>
            <button
              type="button"
              onClick={() => setAdultFilter("all")}
              data-testid="filter-all"
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                adultFilter === "all"
                  ? "bg-[#132D69] text-white shadow-2xs"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200/80"
              }`}
            >
              <span>All</span>
              <span
                className={`rounded-full px-1.5 text-[11px] ${
                  adultFilter === "all"
                    ? "bg-white/20 text-white"
                    : "bg-white text-slate-600"
                }`}
              >
                {events.length}
              </span>
            </button>

            {adults.map((adult) => {
              const active = adultFilter === adult.id;
              const count = eventCountsByAdult.get(adult.id) ?? 0;
              return (
                <button
                  key={adult.id}
                  type="button"
                  onClick={() => setAdultFilter(adult.id)}
                  data-testid={`filter-${adult.displayName.toLowerCase()}`}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? "shadow-2xs"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                  style={
                    active
                      ? {
                          borderColor: adult.colorHex,
                          backgroundColor: adult.softBgHex,
                          color: adult.textHex,
                        }
                      : undefined
                  }
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: adult.colorHex }}
                  />
                  <span>{adult.displayName}</span>
                  <span className="rounded-full bg-black/5 px-1.5 text-[11px]">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-red-600" />
              Double-booked
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-500" />
              Both adults busy
            </span>
            <span className="hidden text-slate-400 lg:inline">
              · Click any slot to add or drag events to reschedule
            </span>
          </div>
        </section>

        {/* Automatic Overlap Conflict Summary */}
        {!isLoading && (
          <ConflictBanner
            conflicts={visibleConflicts}
            adultsById={adultsById}
            onSelectEvent={handleJumpToEvent}
          />
        )}

        {/* Calendar Card */}
        <section
          aria-label="Shared family calendar"
          className="jood-calendar-card overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-2 shadow-xs sm:p-4"
        >
          {isLoading ? (
            <div className="flex h-[540px] items-center justify-center text-sm text-slate-500">
              Loading shared calendar...
            </div>
          ) : (
            <FullCalendar
              ref={calendarRef}
              plugins={CALENDAR_PLUGINS}
              initialView="timeGridWeek"
              headerToolbar={{
                left: "prev,next today",
                center: "title",
                right: "dayGridMonth,timeGridWeek,timeGridDay",
              }}
              buttons={{
                today: { text: "Today" },
                month: { text: "Month" },
                week: { text: "Week" },
                day: { text: "Day" },
              }}
              firstDay={1}
              nowIndicator={true}
              selectable={true}
              selectMirror={true}
              editable={true}
              dayMaxEvents={3}
              allDaySlot={false}
              slotEventOverlap={false}
              slotMinTime="07:00:00"
              slotMaxTime="21:00:00"
              slotDuration="00:30:00"
              height="auto"
              contentHeight={640}
              expandRows={true}
              eventTimeFormat={{
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              }}
              slotHeaderFormat={{
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              }}
              events={calendarEvents}
              select={handleCalendarSelect}
              eventClick={handleEventClick}
              eventDrop={handleEventTimingChange}
              eventResize={handleEventTimingChange}
              eventContent={renderEventContent}
            />
          )}
        </section>
      </main>

      {/* Add / Edit Event Modal */}
      {modalOpen && (
        <EventModal
          key={modalKey}
          adults={adults}
          existingEvents={events}
          editingEvent={editingEvent}
          initialSlot={initialSlot}
          isSaving={isSaving}
          onClose={() => {
            if (!isSaving) {
              setModalOpen(false);
              setEditingEvent(null);
            }
          }}
          onSave={handleSaveEvent}
          onDelete={handleDeleteEvent}
          onExport={handleExportSingleEvent}
        />
      )}

      {/* Toast feedback */}
      {toast && (
        <div
          role="status"
          data-testid="toast-notification"
          className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#132D69] px-4 py-2.5 text-sm font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
