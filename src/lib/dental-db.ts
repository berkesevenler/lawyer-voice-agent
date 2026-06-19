import { randomUUID } from "crypto";
import { appendRow, objectToRow, readTab, rowsToObjects, updateRow } from "@/lib/sheets";
import type { AppointmentRow, PatientRow, PriceRow } from "@/lib/sheet-layout";
import { todayISOBerlin } from "@/lib/practice-datetime";

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits;
  if (digits.startsWith("00")) return `+${digits.slice(2)}`;
  if (digits.startsWith("0") && digits.length > 1) return `+49${digits.slice(1)}`;
  return `+${digits}`;
}

export async function getPrices(): Promise<PriceRow[]> {
  const raw = await readTab("prices");
  return rowsToObjects("prices", raw) as PriceRow[];
}

export async function getPriceForTreatment(treatment: string): Promise<PriceRow | undefined> {
  const t = treatment.trim().toLowerCase();
  const rows = await getPrices();
  return rows.find((r) => r.treatment.trim().toLowerCase() === t);
}

export async function getAppointments(): Promise<AppointmentRow[]> {
  const raw = await readTab("appointments");
  return rowsToObjects("appointments", raw) as AppointmentRow[];
}

export async function getPatients(): Promise<PatientRow[]> {
  const raw = await readTab("patients");
  return rowsToObjects("patients", raw) as PatientRow[];
}

export async function findPatient(phone: string): Promise<PatientRow | undefined> {
  const n = normalizePhone(phone);
  const patients = await getPatients();
  return patients.find((p) => normalizePhone(p.phone) === n);
}

/** Normalize a date of birth to canonical YYYY-MM-DD so different inputs compare equal. */
export function normalizeDob(input: string): string {
  const parts = input.match(/\d+/g);
  if (!parts || parts.length < 3) return "";
  const [a, b, c] = parts;
  // 4-digit first group → already YYYY-MM-DD; otherwise assume DD-MM-YYYY.
  if (a.length === 4) {
    return `${a}-${b.padStart(2, "0")}-${c.padStart(2, "0")}`;
  }
  return `${c.padStart(4, "0")}-${b.padStart(2, "0")}-${a.padStart(2, "0")}`;
}

/** Every patient whose date of birth matches (a birthday is not necessarily unique). */
export async function findPatientsByDob(dob: string): Promise<PatientRow[]> {
  const target = normalizeDob(dob);
  if (!target) return [];
  const patients = await getPatients();
  return patients.filter(
    (p) => p.date_of_birth && normalizeDob(p.date_of_birth) === target,
  );
}

export async function upsertPatient(
  p: Omit<PatientRow, "phone"> & { phone?: string },
): Promise<void> {
  const raw = await readTab("patients");
  const patients = rowsToObjects("patients", raw) as PatientRow[];

  // Identity key is date of birth + name; phone is only a contact attribute.
  const ndob = p.date_of_birth ? normalizeDob(p.date_of_birth) : "";
  const nameKey = p.name?.trim().toLowerCase() ?? "";
  let idx = -1;
  if (ndob && nameKey) {
    idx = patients.findIndex(
      (row) =>
        row.date_of_birth &&
        normalizeDob(row.date_of_birth) === ndob &&
        row.name.trim().toLowerCase() === nameKey,
    );
  }
  if (idx < 0 && p.phone?.trim()) {
    const phone = normalizePhone(p.phone);
    idx = patients.findIndex((row) => normalizePhone(row.phone) === phone);
  }
  const existing = idx >= 0 ? patients[idx] : undefined;

  const phoneInput = p.phone?.trim();
  const phone = phoneInput ? normalizePhone(phoneInput) : existing?.phone ?? "";
  const row = objectToRow("patients", {
    phone,
    name: p.name || existing?.name || "",
    email: p.email ?? existing?.email ?? "",
    language: p.language ?? existing?.language ?? "de",
    date_of_birth: p.date_of_birth ?? existing?.date_of_birth ?? "",
    last_visit: p.last_visit?.trim() || existing?.last_visit || "",
    recall_interval: p.recall_interval ?? existing?.recall_interval ?? "6",
    notes: p.notes ?? existing?.notes ?? "",
  });
  if (idx < 0) {
    await appendRow("patients", row);
  } else {
    await updateRow("patients", idx + 2, row);
  }
}

export async function appendAppointment(
  a: Omit<
    AppointmentRow,
    "id" | "reminder_sent" | "follow_up" | "date_of_birth"
  > & {
    id?: string;
    reminder_sent?: string;
    follow_up?: string;
    date_of_birth?: string;
  },
): Promise<string> {
  const id = a.id ?? randomUUID();
  const row = objectToRow("appointments", {
    id,
    patient_name: a.patient_name,
    phone: a.phone ? normalizePhone(a.phone) : "",
    date: a.date,
    time: a.time,
    treatment: a.treatment,
    duration_min: a.duration_min,
    status: a.status ?? "booked",
    notes: a.notes ?? "",
    reminder_sent: a.reminder_sent ?? "FALSE",
    follow_up: a.follow_up ?? "FALSE",
    date_of_birth: a.date_of_birth ?? "",
  });
  await appendRow("appointments", row);
  return id;
}

/** 1-based sheet row index */
export async function findAppointmentRowIndex(
  predicate: (a: AppointmentRow, sheetRowIndex1Based: number) => boolean,
): Promise<{ row: AppointmentRow; sheetRow: number } | undefined> {
  const raw = await readTab("appointments");
  const rows = rowsToObjects("appointments", raw) as AppointmentRow[];
  for (let i = 0; i < rows.length; i++) {
    if (predicate(rows[i]!, i + 2)) return { row: rows[i]!, sheetRow: i + 2 };
  }
  return undefined;
}

export async function updateAppointmentRow(
  sheetRow: number,
  patch: Partial<AppointmentRow>,
): Promise<void> {
  const raw = await readTab("appointments");
  const rows = rowsToObjects("appointments", raw) as AppointmentRow[];
  const idx = sheetRow - 2;
  const cur = rows[idx];
  if (!cur) throw new Error("Appointment row not found");
  const next = { ...cur, ...patch };
  await updateRow("appointments", sheetRow, objectToRow("appointments", next));
}

/**
 * All upcoming booked appointments for a patient, earliest first.
 *
 * Identity is matched by **date of birth + name** (phone-agnostic). Phone is only
 * used as a fallback when no DOB is supplied (e.g. legacy data), and the name
 * disambiguates when several candidates remain.
 */
export async function listUpcomingAppointments(opts: {
  dob?: string;
  patientName?: string;
  phone?: string;
}): Promise<AppointmentRow[]> {
  const today = todayISOBerlin();
  const apps = await getAppointments();
  let candidates = apps.filter(
    (a) => a.status.toLowerCase() === "booked" && a.date >= today,
  );
  const ndob = opts.dob?.trim() ? normalizeDob(opts.dob) : "";
  if (ndob) {
    candidates = candidates.filter(
      (a) => a.date_of_birth && normalizeDob(a.date_of_birth) === ndob,
    );
  } else if (opts.phone?.trim()) {
    const n = normalizePhone(opts.phone);
    candidates = candidates.filter((a) => normalizePhone(a.phone) === n);
  }
  const name = opts.patientName?.trim().toLowerCase();
  if (name && candidates.length > 1) {
    const byName = candidates.filter((a) => {
      const an = a.patient_name.trim().toLowerCase();
      return an === name || an.includes(name) || name.includes(an);
    });
    if (byName.length > 0) candidates = byName;
  }
  return candidates.sort((a, b) =>
    (a.date + a.time).localeCompare(b.date + b.time),
  );
}

/**
 * A single target appointment. When the patient has several upcoming
 * appointments, `appointmentDate`/`appointmentTime` pin down which one;
 * otherwise the earliest upcoming one is returned.
 */
export async function findUpcomingAppointment(opts: {
  dob?: string;
  patientName?: string;
  phone?: string;
  appointmentDate?: string;
  appointmentTime?: string;
}): Promise<AppointmentRow | undefined> {
  let list = await listUpcomingAppointments(opts);
  const date = opts.appointmentDate?.trim();
  if (date) list = list.filter((a) => a.date === date);
  const time = opts.appointmentTime?.trim();
  if (time) list = list.filter((a) => a.time === time);
  return list[0];
}

export async function cancelUpcomingAppointment(opts: {
  dob?: string;
  patientName?: string;
  phone?: string;
  appointmentDate?: string;
  appointmentTime?: string;
}): Promise<AppointmentRow | undefined> {
  const target = await findUpcomingAppointment(opts);
  if (!target) return undefined;
  const found = await findAppointmentRowIndex((row) => row.id === target.id);
  if (!found) return undefined;
  await updateAppointmentRow(found.sheetRow, { ...found.row, status: "cancelled" });
  return found.row;
}

export async function listTomorrowAppointmentsNeedingReminder(): Promise<
  { row: AppointmentRow; sheetRow: number }[]
> {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 1);
  const tomorrow = d.toISOString().slice(0, 10);
  const raw = await readTab("appointments");
  const objs = rowsToObjects("appointments", raw) as AppointmentRow[];
  const out: { row: AppointmentRow; sheetRow: number }[] = [];
  for (let i = 0; i < objs.length; i++) {
    const row = objs[i]!;
    if (row.date !== tomorrow) continue;
    if (row.status.toLowerCase() !== "booked") continue;
    if (String(row.reminder_sent).toUpperCase() === "TRUE") continue;
    out.push({ row, sheetRow: i + 2 });
  }
  return out;
}

export async function listRecallPatientsThisWeek(): Promise<PatientRow[]> {
  const patients = await getPatients();
  const now = new Date();
  const start = startOfWeekUTC(now);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 7);
  const out: PatientRow[] = [];
  for (const p of patients) {
    const last = p.last_visit?.trim();
    if (!last) continue;
    const intervalMonths = parseInt(p.recall_interval, 10) || 6;
    const due = addMonths(parseISODate(last), intervalMonths);
    if (due >= start && due < end) out.push(p);
  }
  return out;
}

function parseISODate(s: string): Date {
  const [y, m, d] = s.split("-").map((x) => parseInt(x, 10));
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

function addMonths(d: Date, months: number): Date {
  const x = new Date(d.getTime());
  x.setUTCMonth(x.getUTCMonth() + months);
  return x;
}

function startOfWeekUTC(d: Date): Date {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = x.getUTCDay();
  const diff = (day + 6) % 7;
  x.setUTCDate(x.getUTCDate() - diff);
  return x;
}

export async function listFollowupsYesterday(): Promise<{ row: AppointmentRow; sheetRow: number }[]> {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  const yday = d.toISOString().slice(0, 10);
  const raw = await readTab("appointments");
  const objs = rowsToObjects("appointments", raw) as AppointmentRow[];
  const out: { row: AppointmentRow; sheetRow: number }[] = [];
  for (let i = 0; i < objs.length; i++) {
    const row = objs[i]!;
    if (row.date !== yday) continue;
    if (row.status.toLowerCase() !== "done") continue;
    if (String(row.follow_up).toUpperCase() !== "TRUE") continue;
    out.push({ row, sheetRow: i + 2 });
  }
  return out;
}

export async function setReminderSent(sheetRow: number): Promise<void> {
  const raw = await readTab("appointments");
  const objs = rowsToObjects("appointments", raw) as AppointmentRow[];
  const row = objs[sheetRow - 2];
  if (!row) return;
  await updateAppointmentRow(sheetRow, { ...row, reminder_sent: "TRUE" });
}

/**
 * Logs a finished call from an ElevenLabs `post_call_transcription` webhook
 * (the `data` object) into the `calls` sheet.
 */
function extractClientNameFromTranscript(transcript: string): string {
  const lines = transcript.split("\n");
  for (const line of lines) {
    const m = line.match(/^(?:user|anrufer):\s*(.+)/i);
    if (!m) continue;
    const text = m[1].trim();
    const nameMatch =
      /(?:mein name ist|ich heiße|ich bin|hier ist)\s+([A-ZÄÖÜ][a-zäöüß]+(?:\s+[A-ZÄÖÜ][a-zäöüß]+)?)/i.exec(text);
    if (nameMatch) return nameMatch[1].trim();
  }
  return "";
}

function guessMatterType(summary: string): string {
  const s = summary.toLowerCase();
  if (s.includes("arbeitsrecht") || s.includes("kündigung")) return "Arbeitsrecht";
  if (s.includes("miet") || s.includes("wohnung")) return "Mietrecht";
  if (s.includes("familien") || s.includes("scheidung")) return "Familienrecht";
  if (s.includes("erbrecht") || s.includes("erbe") || s.includes("testament")) return "Erbrecht";
  if (s.includes("verkehr") || s.includes("unfall")) return "Verkehrsrecht";
  if (/straf|geklaut|gestohlen|diebstahl|ladendiebstahl|betrug|körperverletzung|koerperverletzung|anzeige|polizei/.test(s)) {
    return "Strafrecht";
  }
  if (s.includes("vertrag")) return "Vertragsrecht";
  if (s.includes("erstberatung") || s.includes("beratung")) return "Erstberatung";
  return "";
}

function cleanSummarySentence(value: string): string {
  return value
    .replace(/\b[\p{L}]{1,6}-\s*/gu, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([.,!?])/g, "$1")
    .replace(/[.!?]+$/g, "")
    .trim();
}

function professionalCallSummary(context: string, matterType: string): string {
  const lower = context.toLowerCase();
  const parts: string[] = [];

  if (/geklaut|gestohlen|diebstahl|ladendiebstahl|entwendet/i.test(context)) {
    parts.push("Mandant schildert einen möglichen strafrechtlichen Vorwurf wegen Diebstahls.");
  } else if (/betrug|betrogen/i.test(context)) {
    parts.push("Mandant schildert einen möglichen strafrechtlichen Vorwurf wegen Betrugs.");
  } else if (/körperverletzung|koerperverletzung|geschlagen|verletzt/i.test(context)) {
    parts.push("Mandant schildert einen möglichen strafrechtlichen Vorwurf wegen Körperverletzung.");
  } else if (/kündigung|gekuendigt|gekündigt/i.test(context)) {
    parts.push("Mandant meldet eine Kündigung im Arbeitsverhältnis.");
  } else if (/fragen an (?:einen? )?anwalt|fragen an die kanzlei|paar fragen/i.test(context)) {
    parts.push("Mandant bittet um Rückruf durch einen Anwalt; Details wurden noch nicht genannt.");
  } else {
    const firstCleanSentence = context
      .split(/\n|[.!?]+/)
      .map((sentence) => cleanSummarySentence(sentence.replace(/^(agent|user):\s*/i, "")))
      .find((sentence) => sentence.length > 12);
    parts.push(firstCleanSentence ? `${firstCleanSentence}.` : "Mandant hat ein Anliegen für die Kanzlei geschildert.");
  }

  if (matterType && matterType !== "Mandantenanfrage") {
    parts.push(`Das Anliegen ist dem ${matterType} zuzuordnen.`);
  }
  if (/keine?\s+frist|keine?\s+fristen|kein\s+datum|keinen?\s+termin/i.test(lower)) {
    parts.push("Keine Frist oder kein konkretes Datum genannt.");
  }
  if (/nicht\s+so\s+dringend|nicht\s+dringend/i.test(lower)) {
    parts.push("Dringlichkeit: nicht dringend.");
  } else if (/sehr\s+dringend/i.test(lower)) {
    parts.push("Dringlichkeit: sehr dringend.");
  } else if (/\bdringend\b/i.test(lower)) {
    parts.push("Dringlichkeit: dringend.");
  }

  parts.push("Rückruf durch die Kanzlei zur weiteren rechtlichen Einordnung erforderlich.");
  return parts.join(" ");
}

function extractPrivacyConsentFromTranscript(transcript: string): "zugestimmt" | "abgelehnt" | "" {
  const lines = transcript
    .split("\n")
    .map((line) => {
      const match = /^(agent|user):\s*(.+)$/i.exec(line.trim());
      return match ? { role: match[1].toLowerCase(), content: match[2].trim() } : null;
    })
    .filter((line): line is { role: string; content: string } => Boolean(line));

  for (let i = 0; i < lines.length; i++) {
    const current = lines[i];
    if (
      current?.role !== "agent" ||
      !/ki-assistent|anrufnotiz|verarbeitet|vertraulich|einverstanden/i.test(current.content)
    ) {
      continue;
    }

    const answer = lines.slice(i + 1).find((line) => line.role === "user")?.content.toLowerCase() ?? "";
    if (/\b(ja|einverstanden|okay|ok|passt|stimme zu|zustimmen|klar|natürlich|natuerlich)\b/i.test(answer)) {
      return "zugestimmt";
    }
    if (
      /\b(nein|nee|nicht einverstanden|keine zustimmung|lehne ab|möchte ich nicht|moechte ich nicht)\b/i.test(answer)
    ) {
      return "abgelehnt";
    }
  }

  return "";
}

export async function upsertCallFromWebhook(call: {
  conversation_id?: string;
  agent_id?: string;
  status?: string;
  transcript?: Array<{ role?: string; message?: string | null }>;
  metadata?: {
    start_time_unix_secs?: number;
    call_duration_secs?: number;
    phone_call?: {
      direction?: string;
      agent_number?: string;
      external_number?: string;
      call_sid?: string;
    } | null;
  };
  analysis?: { transcript_summary?: string; call_successful?: string };
}): Promise<void> {
  const call_id = call.conversation_id ?? "";
  if (!call_id) return;

  const meta = call.metadata ?? {};
  const started = meta.start_time_unix_secs
    ? new Date(meta.start_time_unix_secs * 1000).toISOString()
    : "";
  const duration = meta.call_duration_secs ? meta.call_duration_secs * 1000 : 0;

  const pc = meta.phone_call ?? null;
  const direction = pc?.direction ?? (call.agent_id ? "web" : "");
  let from_number = "";
  let to_number = "";
  if (pc) {
    const agentNum = pc.agent_number ?? "";
    const externalNum = pc.external_number ?? "";
    if (direction === "outbound") {
      from_number = agentNum;
      to_number = externalNum;
    } else {
      from_number = externalNum;
      to_number = agentNum;
    }
  }

  const transcript = Array.isArray(call.transcript)
    ? call.transcript
        .filter((t) => typeof t?.message === "string" && t.message.trim())
        .map((t) => `${t.role === "user" ? "user" : "agent"}: ${t.message!.trim()}`)
        .join("\n")
        .slice(0, 48000)
    : "";
  const rawOutcome = call.analysis?.transcript_summary || call.status || "";
  const clientName = extractClientNameFromTranscript(transcript);
  const privacyConsent = extractPrivacyConsentFromTranscript(transcript);
  const matterType = privacyConsent === "abgelehnt" ? "Datenschutz" : guessMatterType(`${rawOutcome}\n${transcript}`);
  const outcome =
    privacyConsent === "abgelehnt"
      ? "Datenschutz-Einwilligung wurde abgelehnt. Es wurden keine digitalen Falldaten aufgenommen."
      : professionalCallSummary(`${rawOutcome}\n${transcript}`, matterType || "Mandantenanfrage");
  const metaJson = JSON.stringify({
    datenschutz_einwilligung: privacyConsent || "nicht erkannt",
    agent_id: call.agent_id,
    metadata: call.metadata,
    analysis: call.analysis,
  }).slice(0, 48000);

  const raw = await readTab("calls");
  const objs = rowsToObjects("calls", raw) as Record<string, string>[];
  const idx = objs.findIndex((r) => r.call_id === call_id);
  const existing = idx >= 0 ? objs[idx] : undefined;

  const row = objectToRow("calls", {
    call_id,
    from_number,
    to_number,
    direction,
    started_at: started,
    duration_ms: String(duration),
    outcome,
    transcript,
    metadata_json: metaJson,
    client_name: existing?.client_name?.trim() || clientName,
    matter_type: existing?.matter_type?.trim() || matterType,
    callback_status: existing?.callback_status?.trim() || "pending",
  });
  if (idx >= 0) {
    await updateRow("calls", idx + 2, row);
  } else {
    await appendRow("calls", row);
  }
}

export { readTab, appendRow, updateRow, rowsToObjects, objectToRow } from "@/lib/sheets";
export { TABS, HEADERS } from "@/lib/sheet-layout";
