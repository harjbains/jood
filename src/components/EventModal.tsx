"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  Clock,
  Download,
  FileText,
  Trash2,
  X,
} from "lucide-react";
import {
  combineLocalDateTime,
  formatClockRange,
  toLocalDateString,
  toLocalTimeString,
} from "@/lib/date-utils";
import { findCandidateOverlaps } from "@/lib/overlaps";
import type { Adult, EventFormInput, JoodEvent } from "@/types/calendar";

interface EventModalProps {
  adults: Adult[];
  existingEvents: JoodEvent[];
  editingEvent: JoodEvent | null;
  initialSlot: { date: string; startTime: string; endTime: string } | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: (input: EventFormInput, editingEventId?: string) => Promise<void>;
  onDelete: (eventId: string) => Promise<void>;
  onExport?: (event: JoodEvent) => void;
}

function buildDefaultForm(
  adults: Adult[],
  editingEvent: JoodEvent | null,
  initialSlot: { date: string; startTime: string; endTime: string } | null
): EventFormInput {
  if (editingEvent) {
    const start = new Date(editingEvent.startAt);
    const end = new Date(editingEvent.endAt);
    return {
      title: editingEvent.title,
      adultId: editingEvent.adultId,
      date: toLocalDateString(start),
      startTime: toLocalTimeString(start),
      endTime: toLocalTimeString(end),
      notes: editingEvent.notes,
    };
  }

  const today = new Date();
  return {
    title: "",
    adultId: adults[0]?.id ?? "",
    date: initialSlot?.date ?? toLocalDateString(today),
    startTime: initialSlot?.startTime ?? "09:00",
    endTime: initialSlot?.endTime ?? "10:00",
    notes: "",
  };
}

export function EventModal({
  adults,
  existingEvents,
  editingEvent,
  initialSlot,
  isSaving,
  onClose,
  onSave,
  onDelete,
  onExport,
}: EventModalProps) {
  const [form, setForm] = useState<EventFormInput>(() =>
    buildDefaultForm(adults, editingEvent, initialSlot)
  );
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSaving) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSaving, onClose]);

  const adultsById = useMemo(
    () => new Map(adults.map((a) => [a.id, a])),
    [adults]
  );

  // Real-time overlap preview as the user edits date, times, or responsible adult
  const liveOverlaps = useMemo(() => {
    if (!form.date || !form.startTime || !form.endTime || !form.adultId) {
      return [];
    }
    if (form.endTime <= form.startTime) {
      return [];
    }
    const startAt = combineLocalDateTime(form.date, form.startTime);
    const endAt = combineLocalDateTime(form.date, form.endTime);
    return findCandidateOverlaps(
      {
        id: editingEvent?.id,
        adultId: form.adultId,
        startAt,
        endAt,
      },
      existingEvents
    );
  }, [form.date, form.startTime, form.endTime, form.adultId, editingEvent?.id, existingEvents]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.title.trim()) {
      setError("Please enter an event description.");
      return;
    }
    if (!form.adultId) {
      setError("Please select a responsible adult.");
      return;
    }
    if (!form.date || !form.startTime || !form.endTime) {
      setError("Please choose a date, start time, and end time.");
      return;
    }
    if (form.endTime <= form.startTime) {
      setError("End time must be later than start time.");
      return;
    }

    try {
      await onSave(form, editingEvent?.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save event. Please try again."
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!editingEvent) return;
    setError(null);
    try {
      await onDelete(editingEvent.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete event. Please try again."
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-4">
          <div>
            <h2
              id="event-modal-title"
              className="text-lg font-semibold text-[#132D69]"
            >
              {editingEvent ? "Edit Commitment" : "Add Commitment"}
            </h2>
            <p className="text-xs text-slate-500">
              {editingEvent
                ? "Update details or reassign responsibility."
                : "Add a shared family or work commitment to Jood."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          {/* Event Description */}
          <div>
            <label
              htmlFor="event-title"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Event description <span className="text-red-500">*</span>
            </label>
            <input
              id="event-title"
              name="title"
              type="text"
              required
              autoFocus
              placeholder="e.g. School Pick-up, Swimming Lessons, Client Call"
              value={form.title}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, title: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#132D69] focus:outline-none focus:ring-2 focus:ring-[#132D69]/15"
            />
          </div>

          {/* Responsible Adult Selector */}
          <div>
            <span className="mb-1.5 block text-sm font-medium text-slate-700">
              Responsible adult <span className="text-red-500">*</span>
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              {adults.map((adult) => {
                const selected = form.adultId === adult.id;
                return (
                  <button
                    key={adult.id}
                    type="button"
                    data-testid={`adult-option-${adult.displayName.toLowerCase()}`}
                    onClick={() =>
                      setForm((prev) => ({ ...prev, adultId: adult.id }))
                    }
                    className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-all ${
                      selected
                        ? "shadow-xs ring-2"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                    style={
                      selected
                        ? {
                            borderColor: adult.colorHex,
                            backgroundColor: adult.softBgHex,
                            color: adult.textHex,
                            boxShadow: `0 0 0 2px ${adult.colorHex}26`,
                          }
                        : undefined
                    }
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: adult.colorHex }}
                    />
                    <span>{adult.displayName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date, Start Time, End Time */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="event-date"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700"
              >
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Date <span className="text-red-500">*</span>
              </label>
              <input
                id="event-date"
                name="date"
                type="date"
                required
                value={form.date}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, date: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#132D69] focus:outline-none focus:ring-2 focus:ring-[#132D69]/15"
              />
            </div>

            <div>
              <label
                htmlFor="event-start-time"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700"
              >
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                Start <span className="text-red-500">*</span>
              </label>
              <input
                id="event-start-time"
                name="startTime"
                type="time"
                required
                value={form.startTime}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, startTime: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#132D69] focus:outline-none focus:ring-2 focus:ring-[#132D69]/15"
              />
            </div>

            <div>
              <label
                htmlFor="event-end-time"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700"
              >
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                End <span className="text-red-500">*</span>
              </label>
              <input
                id="event-end-time"
                name="endTime"
                type="time"
                required
                value={form.endTime}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, endTime: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#132D69] focus:outline-none focus:ring-2 focus:ring-[#132D69]/15"
              />
            </div>
          </div>

          {/* Live Overlap Warning */}
          {liveOverlaps.length > 0 && (
            <div
              role="alert"
              data-testid="modal-overlap-warning"
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                liveOverlaps.some((o) => o.severity === "same_adult")
                  ? "border-red-200 bg-red-50 text-red-900"
                  : "border-amber-200 bg-amber-50 text-amber-950"
              }`}
            >
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    liveOverlaps.some((o) => o.severity === "same_adult")
                      ? "text-red-600"
                      : "text-amber-600"
                  }`}
                />
                <div className="space-y-1">
                  <p className="font-semibold">
                    {liveOverlaps.some((o) => o.severity === "same_adult")
                      ? "Double-booking warning"
                      : "Both adults busy during this slot"}
                  </p>
                  <ul className="space-y-0.5">
                    {liveOverlaps.map(({ event, severity }) => {
                      const owner = adultsById.get(event.adultId);
                      return (
                        <li key={event.id}>
                          Overlaps with{" "}
                          <span className="font-semibold">{event.title}</span> (
                          {owner?.displayName ?? "Adult"},{" "}
                          {formatClockRange(event.startAt, event.endAt)})
                          {severity === "same_adult"
                            ? " — same adult"
                            : " — simultaneous"}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Optional Notes */}
          <div>
            <label
              htmlFor="event-notes"
              className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700"
            >
              <FileText className="h-3.5 w-3.5 text-slate-400" />
              Notes <span className="text-xs font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="event-notes"
              name="notes"
              rows={3}
              placeholder="Location, items to pack, handoff notes..."
              value={form.notes}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, notes: e.target.value }))
              }
              className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#132D69] focus:outline-none focus:ring-2 focus:ring-[#132D69]/15"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
            >
              {error}
            </p>
          )}

          {/* Stable ICS UID & Export bar for saved events */}
          {editingEvent && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2 text-xs text-slate-600">
              <div className="min-w-0 truncate">
                <span className="font-medium text-slate-500">ICS UID: </span>
                <code
                  data-testid="event-uid-display"
                  className="font-mono text-[11px] text-slate-700"
                >
                  {editingEvent.uid}
                </code>
                <span className="ml-2 rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                  Rev {editingEvent.sequence}
                </span>
              </div>
              {onExport && (
                <button
                  type="button"
                  onClick={() => onExport(editingEvent)}
                  disabled={isSaving}
                  data-testid="export-event-ics-button"
                  title="Download this event as a standard .ics calendar file"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#132D69]/20 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#132D69] shadow-2xs hover:bg-[#132D69]/5 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export .ics
                </button>
              )}
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div>
              {editingEvent && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  disabled={isSaving}
                  data-testid="delete-event-button"
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              )}

              {editingEvent && confirmDelete && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    disabled={isSaving}
                    data-testid="confirm-delete-button"
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 transition-colors"
                  >
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    disabled={isSaving}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                data-testid="save-event-button"
                className="rounded-lg bg-[#132D69] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#1b3c88] disabled:opacity-60 transition-colors"
              >
                {isSaving
                  ? "Saving..."
                  : editingEvent
                    ? "Save changes"
                    : "Add event"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
