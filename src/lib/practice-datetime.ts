/** Practice location: use Berlin civil date for "today" / tool ISO dates. */
const PRACTICE_TIME_ZONE = "Europe/Berlin";

/** YYYY-MM-DD in the practice timezone (for ElevenLabs dynamic variables & tools). */
export function todayISOBerlin(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: PRACTICE_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** e.g. "Donnerstag, 14. Mai 2026" — for spoken context in the LLM. */
export function todaySpokenGermanBerlin(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("de-DE", {
    timeZone: PRACTICE_TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);
}

function addDaysISO(dateIso: string, delta: number): string {
  const [y, m, d] = dateIso.split("-").map((x) => parseInt(x, 10));
  const dt = new Date(Date.UTC(y || 1970, (m || 1) - 1, (d || 1) + delta));
  return dt.toISOString().slice(0, 10);
}

function spokenGermanFromISO(iso: string): string {
  const [y, m, d] = iso.split("-").map((x) => parseInt(x, 10));
  const dt = new Date(Date.UTC(y || 1970, (m || 1) - 1, d || 1));
  return new Intl.DateTimeFormat("de-DE", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dt);
}

function nextWeekdayISO(fromIso: string, targetDay: number, includeToday = false): string {
  const [y, m, d] = fromIso.split("-").map((x) => parseInt(x, 10));
  const dt = new Date(Date.UTC(y || 1970, (m || 1) - 1, d || 1));
  const current = dt.getUTCDay();
  let diff = (targetDay - current + 7) % 7;
  if (diff === 0 && !includeToday) diff = 7;
  return addDaysISO(fromIso, diff);
}

function mondayOfWeekISO(dateIso: string): string {
  const [y, m, d] = dateIso.split("-").map((x) => parseInt(x, 10));
  const dt = new Date(Date.UTC(y || 1970, (m || 1) - 1, d || 1));
  const diffFromMonday = (dt.getUTCDay() + 6) % 7;
  return addDaysISO(dateIso, -diffFromMonday);
}

/**
 * Injected into ElevenLabs `dynamic_variables` so the agent has a fixed "today"
 * for heute/morgen and for mapping speech to YYYY-MM-DD tool fields.
 *
 * Uses `practice_*` names so dashboard defaults / reserved names cannot override
 * `current_date` with stale or wrong values (a common cause of "June 2024" hallucinations).
 */
export function practiceDateVariables(now: Date = new Date()): Record<string, string> {
  const practice_date_iso = todayISOBerlin(now);
  const practice_date_spoken_de = todaySpokenGermanBerlin(now);
  const tomorrow_iso = addDaysISO(practice_date_iso, 1);
  const weekdayMap = [
    ["sonntag", 0],
    ["montag", 1],
    ["dienstag", 2],
    ["mittwoch", 3],
    ["donnerstag", 4],
    ["freitag", 5],
    ["samstag", 6],
  ] as const;
  const nextWeekMondayIso = addDaysISO(mondayOfWeekISO(practice_date_iso), 7);
  const nextWeekdays = Object.fromEntries(
    weekdayMap.map(([name, day]) => {
      const iso = nextWeekdayISO(nextWeekMondayIso, day, true);
      return [`practice_next_week_${name}_iso`, iso];
    }),
  ) as Record<string, string>;
  const practice_calendar_anchor_de =
    `Heute in der Praxis (Europe/Berlin) ist der Kalendertag ${practice_date_iso} — ausgeschrieben: ${practice_date_spoken_de}. ` +
    `Morgen ist ${tomorrow_iso} (${spokenGermanFromISO(tomorrow_iso)}). ` +
    `Nächste Woche Mittwoch ist ${nextWeekdays.practice_next_week_mittwoch_iso} (${spokenGermanFromISO(nextWeekdays.practice_next_week_mittwoch_iso)}). ` +
    `Für alle Tool-Datumswerte (date, preferred_date, new_date) gilt ausschließlich dieses ISO-Datum (JJJJ-MM-TT) als „heute“; kein anderes erfundenes oder aus dem Training erratenes Datum.`;

  return {
    practice_date_iso,
    practice_date_spoken_de,
    practice_tomorrow_iso: tomorrow_iso,
    practice_tomorrow_spoken_de: spokenGermanFromISO(tomorrow_iso),
    ...nextWeekdays,
    practice_calendar_anchor_de,
    /** Legacy aliases — same as practice_*; prefer practice_* in the prompt. */
    current_date: practice_date_iso,
    current_date_spoken_de: practice_date_spoken_de,
  };
}
