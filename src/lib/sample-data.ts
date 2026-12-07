import { DEFAULT_ADULTS } from "@/lib/constants";
import { getStartOfWeekMonday, weekSlotIso } from "@/lib/date-utils";
import type { JoodEvent } from "@/types/calendar";

/**
 * Realistic example family & work commitments anchored to the current week,
 * so the calendar is immediately useful and clearly demonstrates:
 * - Distinct adult colours (Alex & Sam)
 * - Typical childcare & household schedules
 * - Both a same-adult double booking and a both-adults simultaneous overlap
 */
export function createSampleEvents(referenceDate: Date = new Date()): JoodEvent[] {
  const monday = getStartOfWeekMonday(referenceDate);
  const nowIso = referenceDate.toISOString();
  const [alex, sam] = DEFAULT_ADULTS;

  const items: Array<{
    id: string;
    uid: string;
    title: string;
    adultId: string;
    dayOffset: number;
    startHour: number;
    startMin: number;
    endHour: number;
    endMin: number;
    notes: string;
  }> = [
    // Monday (0)
    {
      id: "demo-evt-01",
      uid: "demo-mon-school-dropoff@jood.app",
      title: "School Drop-off",
      adultId: alex.id,
      dayOffset: 0,
      startHour: 8,
      startMin: 15,
      endHour: 9,
      endMin: 0,
      notes: "Drop Leo at Oakwood Primary. Pack PE kit and water bottle.",
    },
    {
      id: "demo-evt-02",
      uid: "demo-mon-nursery-pickup@jood.app",
      title: "Nursery Pick-up",
      adultId: sam.id,
      dayOffset: 0,
      startHour: 17,
      startMin: 0,
      endHour: 17,
      endMin: 45,
      notes: "Collect Maya from Little Acorns Nursery before 17:45.",
    },

    // Tuesday (1) — Demonstrates SAME-ADULT DOUBLE BOOKING (Alex)
    {
      id: "demo-evt-03",
      uid: "demo-tue-school-dropoff@jood.app",
      title: "School & Nursery Drop-off",
      adultId: sam.id,
      dayOffset: 1,
      startHour: 8,
      startMin: 15,
      endHour: 9,
      endMin: 0,
      notes: "Sam doing both drop-offs before morning clinic.",
    },
    {
      id: "demo-evt-04",
      uid: "demo-tue-work-review@jood.app",
      title: "Client Quarterly Review (Work)",
      adultId: alex.id,
      dayOffset: 1,
      startHour: 14,
      startMin: 30,
      endHour: 16,
      endMin: 0,
      notes: "External work meeting — camera on, hard stop at 16:00.",
    },
    {
      id: "demo-evt-05",
      uid: "demo-tue-school-pickup@jood.app",
      title: "School Pick-up & Football Club",
      adultId: alex.id,
      dayOffset: 1,
      startHour: 15,
      startMin: 15,
      endHour: 16,
      endMin: 30,
      notes: "Clashes with Client Quarterly Review — reassign to Sam or ask Grandma.",
    },

    // Wednesday (2)
    {
      id: "demo-evt-06",
      uid: "demo-wed-dentist@jood.app",
      title: "Children's Dentist Check-up",
      adultId: sam.id,
      dayOffset: 2,
      startHour: 10,
      startMin: 30,
      endHour: 11,
      endMin: 30,
      notes: "High Street Dental — bring red book and school absence note.",
    },
    {
      id: "demo-evt-07",
      uid: "demo-wed-swimming@jood.app",
      title: "Swimming Lessons",
      adultId: alex.id,
      dayOffset: 2,
      startHour: 16,
      startMin: 30,
      endHour: 17,
      endMin: 30,
      notes: "Leisure Centre Pool B. Goggles + £1 coin for locker.",
    },

    // Thursday (3) — Demonstrates BOTH-ADULTS BUSY OVERLAP (childcare coverage check)
    {
      id: "demo-evt-08",
      uid: "demo-thu-grocery@jood.app",
      title: "Weekly Grocery Delivery",
      adultId: sam.id,
      dayOffset: 3,
      startHour: 12,
      startMin: 0,
      endHour: 13,
      endMin: 0,
      notes: "Working from home slot — unpack chilled items.",
    },
    {
      id: "demo-evt-09",
      uid: "demo-thu-work-workshop@jood.app",
      title: "Leadership Offsite Wrap-up (Work)",
      adultId: alex.id,
      dayOffset: 3,
      startHour: 16,
      startMin: 30,
      endHour: 18,
      endMin: 0,
      notes: "In-office workshop — will miss nursery pick-up.",
    },
    {
      id: "demo-evt-10",
      uid: "demo-thu-parents-evening@jood.app",
      title: "GP Follow-up Appointment",
      adultId: sam.id,
      dayOffset: 3,
      startHour: 17,
      startMin: 0,
      endHour: 17,
      endMin: 45,
      notes: "Both adults busy during nursery pick-up window — arrange sitter.",
    },

    // Friday (4)
    {
      id: "demo-evt-11",
      uid: "demo-fri-school-dropoff@jood.app",
      title: "School Drop-off",
      adultId: alex.id,
      dayOffset: 4,
      startHour: 8,
      startMin: 15,
      endHour: 9,
      endMin: 0,
      notes: "Non-uniform day — bring £2 donation.",
    },
    {
      id: "demo-evt-12",
      uid: "demo-fri-music-club@jood.app",
      title: "After-School Music Pick-up",
      adultId: sam.id,
      dayOffset: 4,
      startHour: 15,
      startMin: 45,
      endHour: 16,
      endMin: 30,
      notes: "Pick up from main hall entrance.",
    },

    // Saturday (5)
    {
      id: "demo-evt-13",
      uid: "demo-sat-parkrun@jood.app",
      title: "Junior Football Match",
      adultId: alex.id,
      dayOffset: 5,
      startHour: 9,
      startMin: 30,
      endHour: 11,
      endMin: 0,
      notes: "Riverside pitches — shin pads & oranges.",
    },
    {
      id: "demo-evt-14",
      uid: "demo-sat-birthday@jood.app",
      title: "Maya's Friend's Birthday Party",
      adultId: sam.id,
      dayOffset: 5,
      startHour: 14,
      startMin: 0,
      endHour: 16,
      endMin: 0,
      notes: "Community Centre — wrapped gift in hallway cupboard.",
    },
  ];

  return items.map((item) => ({
    id: item.id,
    uid: item.uid,
    title: item.title,
    adultId: item.adultId,
    startAt: weekSlotIso(monday, item.dayOffset, item.startHour, item.startMin),
    endAt: weekSlotIso(monday, item.dayOffset, item.endHour, item.endMin),
    notes: item.notes,
    source: "manual",
    status: "confirmed",
    sequence: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));
}
