import type { AppointmentRow } from "@/lib/sheet-layout";

const SLOT_STEP_MIN = 15;
const LUNCH_START = { h: 12, m: 0 };
const LUNCH_END = { h: 13, m: 0 };

function parseHM(s: string): { h: number; m: number } {
  const [a, b] = s.split(":").map((x) => parseInt(x, 10));
  return { h: a || 0, m: b || 0 };
}

function minutesSinceMidnight(t: { h: number; m: number }): number {
  return t.h * 60 + t.m;
}

function formatHM(t: { h: number; m: number }): string {
  return `${String(t.h).padStart(2, "0")}:${String(t.m).padStart(2, "0")}`;
}

function overlaps(
  a0: number,
  a1: number,
  b0: number,
  b1: number,
): boolean {
  return a0 < b1 && b0 < a1;
}

/** Current calendar day (YYYY-MM-DD) and minutes-since-midnight in Europe/Berlin. */
function berlinNow(): { iso: string; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const iso = `${get("year")}-${get("month")}-${get("day")}`;
  const hour = parseInt(get("hour"), 10) % 24; // hour23 yields "24" at midnight
  const minutes = hour * 60 + parseInt(get("minute"), 10);
  return { iso, minutes };
}

/** Don't offer slots starting within this many minutes from now (same-day lead time). */
const SAME_DAY_LEAD_MIN = 0;

export type DaySchedule = { open: string; close: string };

/** YYYY-MM-DD assumed as UTC calendar date for practice hours. */
export function computeFreeSlots(params: {
  dateISO: string;
  treatmentDurationMin: number;
  appointments: AppointmentRow[];
  daySchedule: DaySchedule | null;
}): string[] {
  const { dateISO, treatmentDurationMin, appointments, daySchedule } = params;
  if (!daySchedule) return [];

  const open = parseHM(daySchedule.open);
  const close = parseHM(daySchedule.close);
  const openM = minutesSinceMidnight(open);
  const closeM = minutesSinceMidnight(close);
  const lunch0 = minutesSinceMidnight(LUNCH_START);
  const lunch1 = minutesSinceMidnight(LUNCH_END);

  const busy: { start: number; end: number }[] = [];
  busy.push({ start: lunch0, end: lunch1 });

  for (const ap of appointments) {
    if (ap.date !== dateISO) continue;
    if (ap.status.toLowerCase() === "cancelled") continue;
    const st = parseHM(ap.time);
    const dur = parseInt(ap.duration_min, 10) || treatmentDurationMin;
    const s = minutesSinceMidnight(st);
    busy.push({ start: s, end: s + dur });
  }

  busy.sort((a, b) => a.start - b.start);

  const slots: string[] = [];
  const dur = treatmentDurationMin;

  // For today, never offer a slot that has already started (Europe/Berlin).
  const now = berlinNow();
  const earliestStart =
    dateISO === now.iso ? now.minutes + SAME_DAY_LEAD_MIN : -1;

  for (let t = openM; t + dur <= closeM; t += SLOT_STEP_MIN) {
    if (t < earliestStart) continue;
    const end = t + dur;
    let ok = true;
    for (const b of busy) {
      if (overlaps(t, end, b.start, b.end)) {
        ok = false;
        break;
      }
    }
    if (ok) {
      const hm = formatHM({ h: Math.floor(t / 60), m: t % 60 });
      slots.push(`${dateISO}T${hm}`);
    }
  }
  return slots;
}
