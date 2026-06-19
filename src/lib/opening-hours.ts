export type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export type DaySchedule = { open: string; close: string };

/** Default: Mo–Do 8–18, Fr 8–13, Sa/So geschlossen. */
const defaultWeek: Record<DayKey, DaySchedule | null> = {
  mon: { open: "08:00", close: "18:00" },
  tue: { open: "08:00", close: "18:00" },
  wed: { open: "08:00", close: "18:00" },
  thu: { open: "08:00", close: "18:00" },
  fri: { open: "08:00", close: "13:00" },
  sat: null,
  sun: null,
};

/** „Ganztags“: für Verfügbarkeitsslots 08:00–20:00 (ohne separate Mittagssperre außerhalb Logik in computeFreeSlots). */
const ALL_DAY_WINDOW: DaySchedule = { open: "08:00", close: "20:00" };

export const DAY_KEYS: DayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export const DAY_LABEL_DE: Record<DayKey, string> = {
  mon: "Montag",
  tue: "Dienstag",
  wed: "Mittwoch",
  thu: "Donnerstag",
  fri: "Freitag",
  sat: "Samstag",
  sun: "Sonntag",
};

function normalizeDayValue(v: unknown): DaySchedule | null {
  if (v == null) return null;
  if (typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (o.all_day === true) return { ...ALL_DAY_WINDOW };
  const open = typeof o.open === "string" ? o.open : "";
  const close = typeof o.close === "string" ? o.close : "";
  if (open && close) return { open: open.slice(0, 5), close: close.slice(0, 5) };
  return null;
}

/** Calendar YYYY-MM-DD interpreted as UTC date for weekday + opening rules. */
export function dayKeyFromISODate(dateISO: string): DayKey {
  const [y, m, d] = dateISO.split("-").map((x) => parseInt(x, 10));
  const js = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const keys: DayKey[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  return keys[js.getUTCDay()]!;
}

/** Parse settings value JSON or return defaults. */
export function parseOpeningHours(raw: string | undefined): {
  weekendOpen: boolean;
  week: Record<DayKey, DaySchedule | null>;
} {
  if (!raw?.trim()) {
    return {
      weekendOpen: false,
      week: { ...defaultWeek },
    };
  }
  try {
    const j = JSON.parse(raw) as {
      weekend_open?: boolean;
      days?: Partial<Record<DayKey, unknown>>;
    };
    const week: Record<DayKey, DaySchedule | null> = { ...defaultWeek };
    if (j.days && typeof j.days === "object") {
      for (const k of DAY_KEYS) {
        if (Object.prototype.hasOwnProperty.call(j.days, k)) {
          week[k] = normalizeDayValue((j.days as Record<string, unknown>)[k]);
        }
      }
    }
    const weekendOpen =
      typeof j.weekend_open === "boolean"
        ? j.weekend_open
        : Boolean(week.sat != null || week.sun != null);
    if (!weekendOpen) {
      week.sat = null;
      week.sun = null;
    }
    return { weekendOpen, week };
  } catch {
    return parseOpeningHours(undefined);
  }
}

export function extractAllDayFlags(raw: string): Record<DayKey, boolean> {
  const out = {} as Record<DayKey, boolean>;
  for (const k of DAY_KEYS) out[k] = false;
  if (!raw?.trim()) return out;
  try {
    const j = JSON.parse(raw) as { days?: Partial<Record<DayKey, { all_day?: boolean }>> };
    for (const k of DAY_KEYS) {
      out[k] = j.days?.[k]?.all_day === true;
    }
  } catch {
    /* ignore */
  }
  return out;
}

/** UI-Zustand für Radiogruppe pro Wochentag. */
export function dayUiMode(
  key: DayKey,
  schedule: DaySchedule | null,
  allDayFlags: Record<DayKey, boolean>,
): "geschlossen" | "ganztags" | "zeit" {
  if (!schedule) return "geschlossen";
  if (allDayFlags[key]) return "ganztags";
  if (schedule.open === ALL_DAY_WINDOW.open && schedule.close === ALL_DAY_WINDOW.close) return "ganztags";
  return "zeit";
}

export async function loadOpeningHoursFromSheet(
  reader: () => Promise<string[][]>,
): Promise<{ weekendOpen: boolean; week: Record<DayKey, DaySchedule | null> }> {
  const values = await reader();
  const headers = values[0] ?? [];
  const keyCol = headers.indexOf("key");
  const valCol = headers.indexOf("value");
  let json = "";
  for (let r = 1; r < values.length; r++) {
    const row = values[r] ?? [];
    if ((row[keyCol] ?? "").trim() === "opening_hours") {
      json = (row[valCol] ?? "").trim();
      break;
    }
  }
  return parseOpeningHours(json);
}
