const pad2 = (n: number) => String(n).padStart(2, "0");

function isValidYmd(y: number, m: number, d: number): boolean {
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/**
 * Normalize booking / availability dates to YYYY-MM-DD for Sheets and slot logic.
 * Rejects bare 5–6 digit values (common Excel serials like 45427) so they are never written as "dates".
 */
export function normalizeAppointmentDateInput(input: unknown):
  | { ok: true; iso: string }
  | { ok: false; error: string } {
  if (input === undefined || input === null) {
    return { ok: false, error: "date is required" };
  }
  const raw = String(input).trim();
  if (!raw) return { ok: false, error: "date is required" };

  if (/^\d{5,6}$/.test(raw)) {
    return {
      ok: false,
      error:
        "date must be YYYY-MM-DD (e.g. 2026-05-15), not a spreadsheet serial number; use ISO format in tools",
    };
  }

  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (m) {
    const y = +m[1]!;
    const mo = +m[2]!;
    const d = +m[3]!;
    if (!isValidYmd(y, mo, d)) return { ok: false, error: "invalid calendar date" };
    return { ok: true, iso: `${y}-${pad2(mo)}-${pad2(d)}` };
  }

  m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(raw);
  if (m) {
    const d = +m[1]!;
    const mo = +m[2]!;
    const y = +m[3]!;
    if (!isValidYmd(y, mo, d)) return { ok: false, error: "invalid calendar date" };
    return { ok: true, iso: `${y}-${pad2(mo)}-${pad2(d)}` };
  }

  m = /^(\d{1,2})\.(\d{1,2})\.(\d{2})$/.exec(raw);
  if (m) {
    const d = +m[1]!;
    const mo = +m[2]!;
    const yy = +m[3]!;
    const y = 2000 + yy;
    if (!isValidYmd(y, mo, d)) return { ok: false, error: "invalid calendar date" };
    return { ok: true, iso: `${y}-${pad2(mo)}-${pad2(d)}` };
  }

  return {
    ok: false,
    error:
      "date must be YYYY-MM-DD or German DD.MM.YYYY (4-digit year recommended, e.g. 15.05.2026)",
  };
}
