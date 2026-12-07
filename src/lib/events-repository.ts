import {
  buildAdultStyle,
  DEFAULT_ADULTS,
  DEFAULT_HOUSEHOLD_ID,
} from "@/lib/constants";
import { combineLocalDateTime } from "@/lib/date-utils";
import { createSampleEvents } from "@/lib/sample-data";
import { getSupabaseClient } from "@/lib/supabase/client";
import type {
  Adult,
  EventFormInput,
  JoodEvent,
  StorageMode,
} from "@/types/calendar";

const LOCAL_STORAGE_KEY = "jood_phase1_events_v1";

export interface CalendarDataSnapshot {
  adults: Adult[];
  events: JoodEvent[];
  storageMode: StorageMode;
  notice?: string;
}

interface SupabaseEventRow {
  id: string;
  uid: string;
  title: string;
  adult_id: string;
  start_at: string;
  end_at: string;
  notes: string | null;
  source: "manual" | "ics_import" | "inbound_email";
  status: "confirmed" | "cancelled";
  sequence: number;
  created_at: string;
  updated_at: string;
}

interface SupabaseAdultRow {
  id: string;
  display_name: string;
  color_hex: string;
}

function mapSupabaseEvent(row: SupabaseEventRow): JoodEvent {
  return {
    id: row.id,
    uid: row.uid,
    title: row.title,
    adultId: row.adult_id,
    startAt: row.start_at,
    endAt: row.end_at,
    notes: row.notes ?? "",
    source: row.source,
    status: row.status,
    sequence: row.sequence ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function readLocalEvents(): JoodEvent[] {
  if (typeof window === "undefined") {
    return createSampleEvents();
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      const seeded = createSampleEvents();
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as JoodEvent[];
    if (!Array.isArray(parsed)) {
      const seeded = createSampleEvents();
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return parsed;
  } catch {
    return createSampleEvents();
  }
}

function writeLocalEvents(events: JoodEvent[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(events));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

/**
 * Load adults and events from Supabase if configured; otherwise run in Local Demo Mode.
 */
export async function loadCalendarData(): Promise<CalendarDataSnapshot> {
  const supabase = getSupabaseClient();

  if (supabase) {
    try {
      const [adultsRes, eventsRes] = await Promise.all([
        supabase
          .from("adults")
          .select("id, display_name, color_hex")
          .eq("household_id", DEFAULT_HOUSEHOLD_ID)
          .order("created_at", { ascending: true }),
        supabase
          .from("events")
          .select(
            "id, uid, title, adult_id, start_at, end_at, notes, source, status, sequence, created_at, updated_at"
          )
          .eq("household_id", DEFAULT_HOUSEHOLD_ID)
          .neq("status", "cancelled")
          .order("start_at", { ascending: true }),
      ]);

      if (!adultsRes.error && !eventsRes.error) {
        const adultRows = (adultsRes.data ?? []) as SupabaseAdultRow[];
        const adults =
          adultRows.length > 0
            ? adultRows.map((row, idx) =>
                buildAdultStyle(row.id, row.display_name, row.color_hex, idx)
              )
            : DEFAULT_ADULTS;
        const events = ((eventsRes.data ?? []) as SupabaseEventRow[]).map(
          mapSupabaseEvent
        );
        return {
          adults,
          events,
          storageMode: "supabase",
        };
      }
    } catch {
      // Fall back smoothly to local demo storage if Supabase is unreachable
    }

    return {
      adults: DEFAULT_ADULTS,
      events: readLocalEvents(),
      storageMode: "local_demo",
      notice:
        "Supabase credentials were detected but the database could not be reached. Running in Local Demo Mode.",
    };
  }

  return {
    adults: DEFAULT_ADULTS,
    events: readLocalEvents(),
    storageMode: "local_demo",
  };
}

export async function createEvent(
  input: EventFormInput,
  storageMode: StorageMode,
  currentEvents: JoodEvent[]
): Promise<JoodEvent> {
  const startAt = combineLocalDateTime(input.date, input.startTime);
  const endAt = combineLocalDateTime(input.date, input.endTime);
  const nowIso = new Date().toISOString();
  const id = generateId();
  const uid = `${id}@jood.app`;

  if (storageMode === "supabase") {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("events")
        .insert({
          id,
          household_id: DEFAULT_HOUSEHOLD_ID,
          adult_id: input.adultId,
          uid,
          title: input.title.trim(),
          start_at: startAt,
          end_at: endAt,
          notes: input.notes.trim(),
          source: "manual",
          status: "confirmed",
          sequence: 0,
        })
        .select(
          "id, uid, title, adult_id, start_at, end_at, notes, source, status, sequence, created_at, updated_at"
        )
        .single();

      if (error || !data) {
        throw new Error(error?.message ?? "Failed to create event in Supabase.");
      }
      return mapSupabaseEvent(data as SupabaseEventRow);
    }
  }

  const created: JoodEvent = {
    id,
    uid,
    title: input.title.trim(),
    adultId: input.adultId,
    startAt,
    endAt,
    notes: input.notes.trim(),
    source: "manual",
    status: "confirmed",
    sequence: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  writeLocalEvents([...currentEvents, created]);
  return created;
}

export async function updateEvent(
  eventId: string,
  input: EventFormInput,
  storageMode: StorageMode,
  currentEvents: JoodEvent[]
): Promise<JoodEvent> {
  const startAt = combineLocalDateTime(input.date, input.startTime);
  const endAt = combineLocalDateTime(input.date, input.endTime);
  const existing = currentEvents.find((e) => e.id === eventId);
  if (!existing) {
    throw new Error("Event not found.");
  }

  const nextSequence = existing.sequence + 1;
  const nowIso = new Date().toISOString();

  if (storageMode === "supabase") {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("events")
        .update({
          title: input.title.trim(),
          adult_id: input.adultId,
          start_at: startAt,
          end_at: endAt,
          notes: input.notes.trim(),
          sequence: nextSequence,
        })
        .eq("id", eventId)
        .select(
          "id, uid, title, adult_id, start_at, end_at, notes, source, status, sequence, created_at, updated_at"
        )
        .single();

      if (error || !data) {
        throw new Error(error?.message ?? "Failed to update event in Supabase.");
      }
      return mapSupabaseEvent(data as SupabaseEventRow);
    }
  }

  const updated: JoodEvent = {
    ...existing,
    title: input.title.trim(),
    adultId: input.adultId,
    startAt,
    endAt,
    notes: input.notes.trim(),
    sequence: nextSequence,
    updatedAt: nowIso,
  };

  writeLocalEvents(
    currentEvents.map((e) => (e.id === eventId ? updated : e))
  );
  return updated;
}

export async function updateEventTiming(
  eventId: string,
  startAt: string,
  endAt: string,
  storageMode: StorageMode,
  currentEvents: JoodEvent[]
): Promise<JoodEvent> {
  const existing = currentEvents.find((e) => e.id === eventId);
  if (!existing) {
    throw new Error("Event not found.");
  }

  const nextSequence = existing.sequence + 1;
  const nowIso = new Date().toISOString();

  if (storageMode === "supabase") {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("events")
        .update({
          start_at: startAt,
          end_at: endAt,
          sequence: nextSequence,
        })
        .eq("id", eventId)
        .select(
          "id, uid, title, adult_id, start_at, end_at, notes, source, status, sequence, created_at, updated_at"
        )
        .single();

      if (error || !data) {
        throw new Error(error?.message ?? "Failed to reschedule event.");
      }
      return mapSupabaseEvent(data as SupabaseEventRow);
    }
  }

  const updated: JoodEvent = {
    ...existing,
    startAt,
    endAt,
    sequence: nextSequence,
    updatedAt: nowIso,
  };

  writeLocalEvents(
    currentEvents.map((e) => (e.id === eventId ? updated : e))
  );
  return updated;
}

export async function deleteEvent(
  eventId: string,
  storageMode: StorageMode,
  currentEvents: JoodEvent[]
): Promise<void> {
  if (storageMode === "supabase") {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from("events").delete().eq("id", eventId);
      if (error) {
        throw new Error(error.message);
      }
      return;
    }
  }

  writeLocalEvents(currentEvents.filter((e) => e.id !== eventId));
}

export function resetDemoEvents(): JoodEvent[] {
  const fresh = createSampleEvents();
  writeLocalEvents(fresh);
  return fresh;
}
