import type { Adult, JoodEvent } from "@/types/calendar";

const CRLF = "\r\n";
const MAX_LINE_OCTETS = 75;
const encoder = new TextEncoder();

/**
 * Format an ISO-8601 timestamp into RFC 5545 UTC format: YYYYMMDDTHHMMSSZ
 */
export function formatIcsUtcDate(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) {
    throw new Error(`Invalid date value for ICS export: ${isoString}`);
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getUTCFullYear()}` +
    `${pad(d.getUTCMonth() + 1)}` +
    `${pad(d.getUTCDate())}T` +
    `${pad(d.getUTCHours())}` +
    `${pad(d.getUTCMinutes())}` +
    `${pad(d.getUTCSeconds())}Z`
  );
}

/**
 * Escape TEXT values per RFC 5545 Section 3.3.11.
 */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

/**
 * Fold a content line to at most 75 UTF-8 octets per RFC 5545 Section 3.1.
 * Continuation lines begin with a single space character.
 */
export function foldIcsLine(line: string): string {
  if (encoder.encode(line).length <= MAX_LINE_OCTETS) {
    return line;
  }

  const chunks: string[] = [];
  let current = "";
  let currentBytes = 0;
  let limit = MAX_LINE_OCTETS;

  for (const char of line) {
    const charBytes = encoder.encode(char).length;
    if (currentBytes + charBytes > limit && current.length > 0) {
      chunks.push(current);
      current = char;
      currentBytes = charBytes;
      // Continuation lines include a leading space (1 octet)
      limit = MAX_LINE_OCTETS - 1;
    } else {
      current += char;
      currentBytes += charBytes;
    }
  }

  if (current.length > 0) {
    chunks.push(current);
  }

  return chunks.join(`${CRLF} `);
}

function buildVEventLines(
  event: JoodEvent,
  adult: Adult | undefined,
  dtStamp: string
): string[] {
  const status = event.status === "cancelled" ? "CANCELLED" : "CONFIRMED";
  const descriptionParts: string[] = [];

  if (adult?.displayName) {
    descriptionParts.push(`Responsible adult: ${adult.displayName}`);
  }
  if (event.notes.trim()) {
    descriptionParts.push(event.notes.trim());
  }

  const categories = ["Jood"];
  if (adult?.displayName) {
    categories.push(adult.displayName);
  }

  const lines: string[] = [
    "BEGIN:VEVENT",
    `UID:${event.uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${formatIcsUtcDate(event.startAt)}`,
    `DTEND:${formatIcsUtcDate(event.endAt)}`,
    `LAST-MODIFIED:${formatIcsUtcDate(event.updatedAt || event.createdAt)}`,
    `SEQUENCE:${Math.max(0, Math.floor(event.sequence ?? 0))}`,
    `STATUS:${status}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
  ];

  if (descriptionParts.length > 0) {
    lines.push(`DESCRIPTION:${escapeIcsText(descriptionParts.join("\n\n"))}`);
  }

  lines.push(
    `CATEGORIES:${categories.map((c) => escapeIcsText(c)).join(",")}`,
    "END:VEVENT"
  );

  return lines;
}

/**
 * Generate a valid RFC 5545 `.ics` document for a single Jood event.
 */
export function buildEventIcs(
  event: JoodEvent,
  adult?: Adult,
  now: Date = new Date()
): string {
  const adultsById = new Map<string, Adult>();
  if (adult) {
    adultsById.set(adult.id, adult);
  }
  return buildCalendarIcs([event], adultsById, "Jood Event", now);
}

/**
 * Generate a valid RFC 5545 `.ics` document for one or more Jood events.
 */
export function buildCalendarIcs(
  events: JoodEvent[],
  adultsById: Map<string, Adult>,
  calendarName: string = "Jood Shared Calendar",
  now: Date = new Date()
): string {
  const dtStamp = formatIcsUtcDate(now.toISOString());

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Jood//Shared Family Calendar PoC//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
    "X-WR-TIMEZONE:Europe/London",
  ];

  for (const event of events) {
    const adult = adultsById.get(event.adultId);
    lines.push(...buildVEventLines(event, adult, dtStamp));
  }

  lines.push("END:VCALENDAR");

  return lines.map(foldIcsLine).join(CRLF) + CRLF;
}

/**
 * Produce a safe, readable `.ics` filename from an event title or filter label.
 */
export function buildIcsFilename(label: string): string {
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "jood-event"}.ics`;
}

/**
 * Trigger a browser download for a generated `.ics` calendar file.
 */
export function downloadIcsFile(icsContent: string, filename: string): void {
  const blob = new Blob([icsContent], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".ics") ? filename : `${filename}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
