export type EventSource = "manual" | "ics_import" | "inbound_email";

export type EventStatus = "confirmed" | "cancelled";

export type StorageMode = "supabase" | "local_demo";

export interface Adult {
  id: string;
  displayName: string;
  /** Primary brand accent hex (e.g. #1D4ED8) */
  colorHex: string;
  /** Soft background tint for calendar blocks */
  softBgHex: string;
  /** High-contrast dark text color for readability on soft background */
  textHex: string;
}

export interface JoodEvent {
  id: string;
  /** Stable RFC 5545 UID (e.g. `<uuid>@jood.app`) ready for Phase 2/3 ICS sync */
  uid: string;
  title: string;
  adultId: string;
  /** ISO-8601 timestamp string */
  startAt: string;
  /** ISO-8601 timestamp string */
  endAt: string;
  notes: string;
  source: EventSource;
  status: EventStatus;
  sequence: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventFormInput {
  title: string;
  adultId: string;
  /** YYYY-MM-DD in local time */
  date: string;
  /** HH:MM (24-hour) in local time */
  startTime: string;
  /** HH:MM (24-hour) in local time */
  endTime: string;
  notes: string;
}

export type OverlapSeverity = "same_adult" | "both_adults";

export interface OverlapConflict {
  id: string;
  eventA: JoodEvent;
  eventB: JoodEvent;
  severity: OverlapSeverity;
  overlapStart: string;
  overlapEnd: string;
}
