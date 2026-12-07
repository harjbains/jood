/**
 * Generates public/jood-demo.ics — a static RFC 5545 iCalendar subscription file
 * mirroring the 14 sample commitments in src/lib/sample-data.ts for testing
 * URL-based calendar subscriptions (e.g. Zoho Calendar).
 *
 * Note: Because this file is static on GitHub Pages, edits made in Local Demo Mode
 * will not automatically update this feed.
 */

import fs from "node:fs";
import path from "node:path";

const CRLF = "\r\n";
const MAX_LINE_OCTETS = 75;
const encoder = new TextEncoder();

function pad2(n) {
  return String(n).padStart(2, "0");
}

function escapeIcsText(value) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function foldIcsLine(line) {
  if (encoder.encode(line).length <= MAX_LINE_OCTETS) {
    return line;
  }
  const chunks = [];
  let current = "";
  let currentBytes = 0;
  let limit = MAX_LINE_OCTETS;

  for (const char of line) {
    const charBytes = encoder.encode(char).length;
    if (currentBytes + charBytes > limit && current.length > 0) {
      chunks.push(current);
      current = char;
      currentBytes = charBytes;
      limit = MAX_LINE_OCTETS - 1;
    } else {
      current += char;
      currentBytes += charBytes;
    }
  }
  if (current.length > 0) chunks.push(current);
  return chunks.join(`${CRLF} `);
}

function formatUtcStamp(date) {
  return (
    `${date.getUTCFullYear()}` +
    `${pad2(date.getUTCMonth() + 1)}` +
    `${pad2(date.getUTCDate())}T` +
    `${pad2(date.getUTCHours())}` +
    `${pad2(date.getUTCMinutes())}` +
    `${pad2(date.getUTCSeconds())}Z`
  );
}

function getMondayOfCurrentWeek(ref = new Date()) {
  const d = new Date(ref);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function formatLondonLocal(monday, dayOffset, hour, minute) {
  const d = new Date(monday);
  d.setDate(monday.getDate() + dayOffset);
  return (
    `${d.getFullYear()}` +
    `${pad2(d.getMonth() + 1)}` +
    `${pad2(d.getDate())}T` +
    `${pad2(hour)}${pad2(minute)}00`
  );
}

// Mirrors src/lib/sample-data.ts exactly (same UIDs, titles, adults, times, and notes)
const SAMPLE_EVENTS = [
  {
    uid: "demo-mon-school-dropoff@jood.app",
    title: "School Drop-off",
    adult: "Alex",
    dayOffset: 0,
    startHour: 8,
    startMin: 15,
    endHour: 9,
    endMin: 0,
    notes: "Drop Leo at Oakwood Primary. Pack PE kit and water bottle.",
  },
  {
    uid: "demo-mon-nursery-pickup@jood.app",
    title: "Nursery Pick-up",
    adult: "Sam",
    dayOffset: 0,
    startHour: 17,
    startMin: 0,
    endHour: 17,
    endMin: 45,
    notes: "Collect Maya from Little Acorns Nursery before 17:45.",
  },
  {
    uid: "demo-tue-school-dropoff@jood.app",
    title: "School & Nursery Drop-off",
    adult: "Sam",
    dayOffset: 1,
    startHour: 8,
    startMin: 15,
    endHour: 9,
    endMin: 0,
    notes: "Sam doing both drop-offs before morning clinic.",
  },
  {
    uid: "demo-tue-work-review@jood.app",
    title: "Client Quarterly Review (Work)",
    adult: "Alex",
    dayOffset: 1,
    startHour: 14,
    startMin: 30,
    endHour: 16,
    endMin: 0,
    notes: "External work meeting — camera on, hard stop at 16:00.",
  },
  {
    uid: "demo-tue-school-pickup@jood.app",
    title: "School Pick-up & Football Club",
    adult: "Alex",
    dayOffset: 1,
    startHour: 15,
    startMin: 15,
    endHour: 16,
    endMin: 30,
    notes: "Clashes with Client Quarterly Review — reassign to Sam or ask Grandma.",
  },
  {
    uid: "demo-wed-dentist@jood.app",
    title: "Children's Dentist Check-up",
    adult: "Sam",
    dayOffset: 2,
    startHour: 10,
    startMin: 30,
    endHour: 11,
    endMin: 30,
    notes: "High Street Dental — bring red book and school absence note.",
  },
  {
    uid: "demo-wed-swimming@jood.app",
    title: "Swimming Lessons",
    adult: "Alex",
    dayOffset: 2,
    startHour: 16,
    startMin: 30,
    endHour: 17,
    endMin: 30,
    notes: "Leisure Centre Pool B. Goggles + £1 coin for locker.",
  },
  {
    uid: "demo-thu-grocery@jood.app",
    title: "Weekly Grocery Delivery",
    adult: "Sam",
    dayOffset: 3,
    startHour: 12,
    startMin: 0,
    endHour: 13,
    endMin: 0,
    notes: "Working from home slot — unpack chilled items.",
  },
  {
    uid: "demo-thu-work-workshop@jood.app",
    title: "Leadership Offsite Wrap-up (Work)",
    adult: "Alex",
    dayOffset: 3,
    startHour: 16,
    startMin: 30,
    endHour: 18,
    endMin: 0,
    notes: "In-office workshop — will miss nursery pick-up.",
  },
  {
    uid: "demo-thu-parents-evening@jood.app",
    title: "GP Follow-up Appointment",
    adult: "Sam",
    dayOffset: 3,
    startHour: 17,
    startMin: 0,
    endHour: 17,
    endMin: 45,
    notes: "Both adults busy during nursery pick-up window — arrange sitter.",
  },
  {
    uid: "demo-fri-school-dropoff@jood.app",
    title: "School Drop-off",
    adult: "Alex",
    dayOffset: 4,
    startHour: 8,
    startMin: 15,
    endHour: 9,
    endMin: 0,
    notes: "Non-uniform day — bring £2 donation.",
  },
  {
    uid: "demo-fri-music-club@jood.app",
    title: "After-School Music Pick-up",
    adult: "Sam",
    dayOffset: 4,
    startHour: 15,
    startMin: 45,
    endHour: 16,
    endMin: 30,
    notes: "Pick up from main hall entrance.",
  },
  {
    uid: "demo-sat-parkrun@jood.app",
    title: "Junior Football Match",
    adult: "Alex",
    dayOffset: 5,
    startHour: 9,
    startMin: 30,
    endHour: 11,
    endMin: 0,
    notes: "Riverside pitches — shin pads & oranges.",
  },
  {
    uid: "demo-sat-birthday@jood.app",
    title: "Maya's Friend's Birthday Party",
    adult: "Sam",
    dayOffset: 5,
    startHour: 14,
    startMin: 0,
    endHour: 16,
    endMin: 0,
    notes: "Community Centre — wrapped gift in hallway cupboard.",
  },
];

const now = new Date();
const monday = getMondayOfCurrentWeek(now);
const dtStamp = formatUtcStamp(now);

const lines = [
  "BEGIN:VCALENDAR",
  "VERSION:2.0",
  "PRODID:-//Jood//Shared Family Calendar PoC//EN",
  "CALSCALE:GREGORIAN",
  "METHOD:PUBLISH",
  "X-WR-CALNAME:Jood Shared Calendar (Demo)",
  "X-WR-CALDESC:Static sample feed for Jood PoC calendar subscription testing",
  "X-WR-TIMEZONE:Europe/London",
  "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
  "X-PUBLISHED-TTL:PT1H",
  // RFC 5545 VTIMEZONE definition for Europe/London (GMT / BST)
  "BEGIN:VTIMEZONE",
  "TZID:Europe/London",
  "X-LIC-LOCATION:Europe/London",
  "BEGIN:DAYLIGHT",
  "TZOFFSETFROM:+0000",
  "TZOFFSETTO:+0100",
  "TZNAME:BST",
  "DTSTART:19700329T010000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "TZOFFSETFROM:+0100",
  "TZOFFSETTO:+0000",
  "TZNAME:GMT",
  "DTSTART:19701025T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "END:STANDARD",
  "END:VTIMEZONE",
];

for (const item of SAMPLE_EVENTS) {
  const description = `Responsible adult: ${item.adult}\n\n${item.notes}`;
  lines.push(
    "BEGIN:VEVENT",
    `UID:${item.uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=Europe/London:${formatLondonLocal(monday, item.dayOffset, item.startHour, item.startMin)}`,
    `DTEND;TZID=Europe/London:${formatLondonLocal(monday, item.dayOffset, item.endHour, item.endMin)}`,
    `LAST-MODIFIED:${dtStamp}`,
    "SEQUENCE:0",
    "STATUS:CONFIRMED",
    `SUMMARY:${escapeIcsText(item.title)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `CATEGORIES:Jood,${escapeIcsText(item.adult)}`,
    "END:VEVENT"
  );
}

lines.push("END:VCALENDAR");

const icsOutput = lines.map(foldIcsLine).join(CRLF) + CRLF;
const outPath = path.resolve("public", "jood-demo.ics");
fs.writeFileSync(outPath, icsOutput, "utf8");
console.log(`Generated ${outPath} (${SAMPLE_EVENTS.length} VEVENTs, ${Buffer.byteLength(icsOutput, "utf8")} bytes)`);
