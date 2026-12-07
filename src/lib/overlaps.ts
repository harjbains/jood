import type {
  JoodEvent,
  OverlapConflict,
  OverlapSeverity,
} from "@/types/calendar";

/**
 * Determine whether two time intervals [startA, endA) and [startB, endB) overlap.
 * Back-to-back events (e.g. 09:00-10:00 and 10:00-11:00) do NOT count as overlapping.
 */
export function intervalsOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number
): boolean {
  return startA < endB && startB < endA;
}

/**
 * Automatically detect all overlapping commitments across active (non-cancelled) events.
 * Distinguishes:
 * - `same_adult`: the same adult is double-booked at the same time (critical conflict)
 * - `both_adults`: both adults have simultaneous commitments (childcare coverage alert)
 */
export function detectOverlaps(events: JoodEvent[]): OverlapConflict[] {
  const active = events
    .filter((e) => e.status !== "cancelled")
    .slice()
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));

  const conflicts: OverlapConflict[] = [];

  for (let i = 0; i < active.length; i++) {
    const a = active[i];
    const startA = Date.parse(a.startAt);
    const endA = Date.parse(a.endAt);
    if (Number.isNaN(startA) || Number.isNaN(endA)) continue;

    for (let j = i + 1; j < active.length; j++) {
      const b = active[j];
      const startB = Date.parse(b.startAt);
      const endB = Date.parse(b.endAt);
      if (Number.isNaN(startB) || Number.isNaN(endB)) continue;

      // Because events are sorted by startAt, once startB >= endA no later event can overlap `a`
      if (startB >= endA) break;

      if (intervalsOverlap(startA, endA, startB, endB)) {
        const severity: OverlapSeverity =
          a.adultId === b.adultId ? "same_adult" : "both_adults";
        const overlapStart = new Date(Math.max(startA, startB)).toISOString();
        const overlapEnd = new Date(Math.min(endA, endB)).toISOString();

        conflicts.push({
          id: `${a.id}__${b.id}`,
          eventA: a,
          eventB: b,
          severity,
          overlapStart,
          overlapEnd,
        });
      }
    }
  }

  // Sort same-adult conflicts first, then chronologically
  return conflicts.sort((x, y) => {
    if (x.severity !== y.severity) {
      return x.severity === "same_adult" ? -1 : 1;
    }
    return Date.parse(x.overlapStart) - Date.parse(y.overlapStart);
  });
}

/**
 * Map each event ID to its highest overlap severity (`same_adult` takes precedence over `both_adults`).
 */
export function buildEventConflictMap(
  conflicts: OverlapConflict[]
): Map<string, OverlapSeverity> {
  const map = new Map<string, OverlapSeverity>();

  const setHighest = (eventId: string, severity: OverlapSeverity) => {
    const existing = map.get(eventId);
    if (existing === "same_adult") return;
    map.set(eventId, severity);
  };

  for (const conflict of conflicts) {
    setHighest(conflict.eventA.id, conflict.severity);
    setHighest(conflict.eventB.id, conflict.severity);
  }

  return map;
}

/**
 * Live overlap preview for the Add / Edit Event form before saving.
 */
export function findCandidateOverlaps(
  candidate: {
    id?: string;
    adultId: string;
    startAt: string;
    endAt: string;
  },
  existingEvents: JoodEvent[]
): Array<{ event: JoodEvent; severity: OverlapSeverity }> {
  const startA = Date.parse(candidate.startAt);
  const endA = Date.parse(candidate.endAt);
  if (Number.isNaN(startA) || Number.isNaN(endA) || endA <= startA) {
    return [];
  }

  const hits: Array<{ event: JoodEvent; severity: OverlapSeverity }> = [];

  for (const existing of existingEvents) {
    if (existing.status === "cancelled") continue;
    if (candidate.id && existing.id === candidate.id) continue;

    const startB = Date.parse(existing.startAt);
    const endB = Date.parse(existing.endAt);
    if (Number.isNaN(startB) || Number.isNaN(endB)) continue;

    if (intervalsOverlap(startA, endA, startB, endB)) {
      hits.push({
        event: existing,
        severity:
          candidate.adultId === existing.adultId ? "same_adult" : "both_adults",
      });
    }
  }

  return hits.sort((a, b) => {
    if (a.severity !== b.severity) {
      return a.severity === "same_adult" ? -1 : 1;
    }
    return Date.parse(a.event.startAt) - Date.parse(b.event.startAt);
  });
}
