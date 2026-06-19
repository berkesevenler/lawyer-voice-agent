/** German labels for appointment status values stored in the sheet (English keys). */
export function terminStatusDe(raw: string): string {
  const s = raw.toLowerCase().trim();
  if (s === "booked") return "Gebucht";
  if (s === "done") return "Erledigt";
  if (s === "cancelled") return "Storniert";
  return raw || "—";
}

export function richtungDe(raw: string): string {
  const s = raw.toLowerCase().trim();
  if (s === "inbound") return "Eingehend";
  if (s === "outbound") return "Ausgehend";
  if (s === "web_call" || s === "web") return "Web";
  return raw || "—";
}

export function callbackStatusDe(raw: string): string {
  const s = raw.toLowerCase().trim();
  if (s === "pending" || !s) return "Ausstehend";
  if (s === "callback") return "Rückruf geplant";
  if (s === "no_callback") return "Kein Rückruf";
  if (s === "cancelled") return "Nicht kontaktieren";
  if (s === "done") return "Erledigt";
  return raw;
}

export function formatPhoneDe(raw: string): string {
  const n = raw.trim();
  if (!n) return "—";
  if (n.startsWith("+49")) {
    const rest = n.slice(3);
    return `+49 ${rest.slice(0, 3)} ${rest.slice(3)}`.trim();
  }
  return n;
}

export function formatDateTimeDe(iso: string): string {
  if (!iso?.trim()) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatDurationDe(msStr: string): string {
  const ms = parseInt(msStr, 10);
  if (!ms || Number.isNaN(ms)) return "—";
  const min = Math.round(ms / 60000);
  if (min < 1) return "< 1 Min.";
  return `${min} Min.`;
}


export function formatDateDe(iso: string): string {
  if (!iso?.trim()) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}
