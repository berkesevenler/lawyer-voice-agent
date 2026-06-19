"use server";

import {
  appendAppointment,
  findAppointmentRowIndex,
  getPatients,
  updateAppointmentRow,
} from "@/lib/dental-db";
import type { FaqRow, PatientRow, PriceRow } from "@/lib/sheet-layout";
import { appendRow, deleteRow, objectToRow, updateRow } from "@/lib/sheets";
import { getSetting, setSetting } from "@/lib/settings-db";
import { DAY_KEYS, type DayKey } from "@/lib/opening-hours";
import { revalidatePath } from "next/cache";

const DATA_PATH = "/data";

async function requireUser() {
  /* Demo: no auth */
}

function revalidateData() {
  revalidatePath(DATA_PATH);
  revalidatePath("/appointments");
}

export type ActionResult = { success?: boolean; error?: string };

export async function saveOpeningHoursJson(json: string) {
  await requireUser();
  await setSetting("opening_hours", json);
  revalidatePath("/settings");
}

function padHM(s: string): string {
  const raw = String(s ?? "").trim();
  const m = /^(\d{1,2}):(\d{2})/.exec(raw);
  if (!m) return "09:00";
  const h = Math.min(23, Math.max(0, parseInt(m[1], 10)));
  const min = Math.min(59, Math.max(0, parseInt(m[2], 10)));
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

export type OpeningHoursFormState = { success?: boolean; error?: string };

export async function saveOpeningHoursStructuredForm(
  _prev: OpeningHoursFormState,
  fd: FormData,
): Promise<OpeningHoursFormState> {
  try {
    await requireUser();
    const days: Partial<Record<DayKey, unknown>> = {};
    for (const k of DAY_KEYS) {
      const modus = String(fd.get(`${k}_modus`) ?? "geschlossen");
      if (modus === "geschlossen") {
        days[k] = null;
      } else if (modus === "ganztags") {
        days[k] = { all_day: true };
      } else {
        days[k] = {
          open: padHM(String(fd.get(`${k}_von`))),
          close: padHM(String(fd.get(`${k}_bis`))),
        };
      }
    }
    const weekend_open = days.sat != null || days.sun != null;
    await setSetting("opening_hours", JSON.stringify({ weekend_open, days }));
    revalidatePath("/settings");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Speichern fehlgeschlagen" };
  }
}

export async function saveOpeningHoursForm(fd: FormData) {
  await saveOpeningHoursJson(String(fd.get("json") ?? ""));
}

export async function saveWeekendOpen(weekendOpen: boolean) {
  await requireUser();
  const cur = await getSetting("opening_hours");
  let obj: { weekend_open?: boolean; days?: Record<string, unknown> };
  try {
    obj = cur ? JSON.parse(cur) : {};
  } catch {
    obj = {};
  }
  obj.weekend_open = weekendOpen;
  await setSetting("opening_hours", JSON.stringify(obj));
  revalidatePath("/settings");
}

export async function updatePriceRow(sheetRow: number, row: PriceRow) {
  await requireUser();
  await updateRow("prices", sheetRow, objectToRow("prices", row));
  revalidateData();
}

export async function appendPriceRow(row: PriceRow) {
  await requireUser();
  await appendRow("prices", objectToRow("prices", row));
  revalidateData();
}

export async function deletePriceRow(sheetRow: number) {
  await requireUser();
  await deleteRow("prices", sheetRow);
  revalidateData();
}

export async function updateFaqRow(sheetRow: number, row: FaqRow) {
  await requireUser();
  await updateRow("faqs", sheetRow, objectToRow("faqs", row));
  revalidateData();
}

export async function appendFaqRow(row: FaqRow) {
  await requireUser();
  await appendRow("faqs", objectToRow("faqs", row));
  revalidateData();
}

export async function deleteFaqRow(sheetRow: number) {
  await requireUser();
  await deleteRow("faqs", sheetRow);
  revalidateData();
}

export async function upsertAppointmentFromStaff(
  prevId: string | null,
  data: {
    patient_name: string;
    phone: string;
    date: string;
    time: string;
    treatment: string;
    duration_min: string;
    status: string;
    notes: string;
    reminder_sent: string;
    follow_up: string;
  },
) {
  await requireUser();
  const time = data.time.length >= 5 ? data.time.slice(0, 5) : data.time;
  if (prevId) {
    const found = await findAppointmentRowIndex((r) => r.id === prevId);
    if (!found) throw new Error("Appointment not found");
    await updateAppointmentRow(found.sheetRow, {
      ...found.row,
      ...data,
      time,
    });
  } else {
    await appendAppointment({
      patient_name: data.patient_name,
      phone: data.phone,
      date: data.date,
      time,
      treatment: data.treatment,
      duration_min: data.duration_min,
      status: data.status,
      notes: data.notes,
      reminder_sent: data.reminder_sent,
      follow_up: data.follow_up,
    });
  }
  revalidateData();
}

export async function cancelAppointmentFromStaff(appointmentId: string) {
  await requireUser();
  const found = await findAppointmentRowIndex((r) => r.id === appointmentId);
  if (!found) throw new Error("Termin nicht gefunden");
  await updateAppointmentRow(found.sheetRow, { ...found.row, status: "cancelled" });
  revalidateData();
}

export async function deleteAppointmentFromStaff(appointmentId: string) {
  await requireUser();
  const found = await findAppointmentRowIndex((r) => r.id === appointmentId);
  if (!found) throw new Error("Termin nicht gefunden");
  await deleteRow("appointments", found.sheetRow);
  revalidateData();
}

export async function upsertPatientFromStaff(
  prevPhone: string | null,
  data: PatientRow,
) {
  await requireUser();
  const { upsertPatient, normalizePhone } = await import("@/lib/dental-db");
  const phone = normalizePhone(data.phone);
  if (prevPhone && normalizePhone(prevPhone) !== phone) {
    const old = await findPatientRowIndex(prevPhone);
    if (old) await deleteRow("patients", old.sheetRow);
  }
  await upsertPatient({ ...data, phone });
  revalidateData();
}

export async function findPatientRowIndex(phone: string) {
  const { normalizePhone, getPatients } = await import("@/lib/dental-db");
  const n = normalizePhone(phone);
  const patients = await getPatients();
  for (let i = 0; i < patients.length; i++) {
    if (normalizePhone(patients[i]!.phone) === n) {
      return { row: patients[i]!, sheetRow: i + 2 };
    }
  }
  return undefined;
}

export async function deletePatientFromStaff(phone: string) {
  await requireUser();
  const found = await findPatientRowIndex(phone);
  if (!found) throw new Error("Patient nicht gefunden");
  await deleteRow("patients", found.sheetRow);
  revalidateData();
}

export async function searchPatients(q: string) {
  await requireUser();
  if (!q.trim()) return [] as PatientRow[];
  const patients = await getPatients();
  const n = q.toLowerCase();
  const digits = (s: string) => s.replace(/\D/g, "");
  const qDigits = digits(q);
  return patients.filter(
    (p) =>
      p.name.toLowerCase().includes(n) ||
      p.phone.replace(/\s/g, "").includes(n.replace(/\s/g, "")) ||
      (qDigits.length >= 4 && digits(p.date_of_birth).includes(qDigits)),
  );
}

/** A patient's upcoming appointments, for pre-filling an outbound reminder. */
export async function getPatientUpcomingAppointments(opts: {
  phone?: string;
  name?: string;
  date_of_birth?: string;
}) {
  await requireUser();
  const empty = [] as { date: string; time: string; treatment: string }[];
  const { listUpcomingAppointments } = await import("@/lib/dental-db");
  const simplify = (a: { date: string; time: string; treatment: string }) => ({
    date: a.date,
    time: a.time,
    treatment: a.treatment,
  });
  const name = opts.name?.trim().toLowerCase();
  const dob = opts.date_of_birth?.trim();

  // Preferred: match by date of birth — unique per person, even for same-name patients.
  if (dob) {
    let byDob = await listUpcomingAppointments({ dob });
    if (name && byDob.length > 1) {
      byDob = byDob.filter((a) => a.patient_name.trim().toLowerCase() === name);
    }
    if (byDob.length > 0) return byDob.map(simplify);
  }

  // Fallback (legacy rows without a stored DOB): phone + exact name.
  if (opts.phone?.trim() || name) {
    const onPhone = await listUpcomingAppointments({ phone: opts.phone });
    const mine = name
      ? onPhone.filter((a) => a.patient_name.trim().toLowerCase() === name)
      : onPhone;
    return mine.map(simplify);
  }
  return empty;
}

export async function saveWeekendForm(fd: FormData) {
  await saveWeekendOpen(String(fd.get("weekend_open")) === "true");
}

export async function updatePriceRowForm(fd: FormData) {
  await requireUser();
  const sheetRow = parseInt(String(fd.get("sheet_row")), 10);
  if (!Number.isFinite(sheetRow)) throw new Error("Invalid row");
  const row: PriceRow = {
    treatment: String(fd.get("treatment") ?? ""),
    price_eur: String(fd.get("price_eur") ?? ""),
    duration_min: String(fd.get("duration_min") ?? "30"),
    covered_by_kasse: String(fd.get("covered_by_kasse") ?? "FALSE"),
    notes: String(fd.get("notes") ?? ""),
  };
  await updatePriceRow(sheetRow, row);
}

export async function appendPriceRowForm(fd: FormData) {
  await appendPriceRow({
    treatment: String(fd.get("treatment") ?? ""),
    price_eur: String(fd.get("price_eur") ?? ""),
    duration_min: String(fd.get("duration_min") ?? "30"),
    covered_by_kasse: String(fd.get("covered_by_kasse") ?? "FALSE"),
    notes: String(fd.get("notes") ?? ""),
  });
}

export async function updateFaqRowForm(fd: FormData) {
  await requireUser();
  const sheetRow = parseInt(String(fd.get("sheet_row")), 10);
  if (!Number.isFinite(sheetRow)) throw new Error("Invalid row");
  const row: FaqRow = {
    question: String(fd.get("question") ?? ""),
    answer: String(fd.get("answer") ?? ""),
    language: String(fd.get("language") ?? "de"),
    category: String(fd.get("category") ?? "general"),
  };
  await updateFaqRow(sheetRow, row);
}

export async function appendFaqRowForm(fd: FormData) {
  await appendFaqRow({
    question: String(fd.get("question") ?? ""),
    answer: String(fd.get("answer") ?? ""),
    language: String(fd.get("language") ?? "de"),
    category: String(fd.get("category") ?? "general"),
  });
}

export async function deleteFaqRowForm(fd: FormData) {
  await requireUser();
  const sheetRow = parseInt(String(fd.get("sheet_row")), 10);
  if (!Number.isFinite(sheetRow)) throw new Error("Invalid row");
  await deleteFaqRow(sheetRow);
}

export async function deletePriceRowForm(fd: FormData) {
  await requireUser();
  const sheetRow = parseInt(String(fd.get("sheet_row")), 10);
  if (!Number.isFinite(sheetRow)) throw new Error("Invalid row");
  await deletePriceRow(sheetRow);
}

export async function upsertAppointmentFromStaffForm(
  _prev: ActionResult,
  fd: FormData,
): Promise<ActionResult> {
  try {
    const prevId = String(fd.get("prev_id") ?? "").trim() || null;
    await upsertAppointmentFromStaff(prevId, {
      patient_name: String(fd.get("patient_name") ?? ""),
      phone: String(fd.get("phone") ?? ""),
      date: String(fd.get("date") ?? ""),
      time: String(fd.get("time") ?? ""),
      treatment: String(fd.get("treatment") ?? ""),
      duration_min: String(fd.get("duration_min") ?? "30"),
      status: String(fd.get("status") ?? "booked"),
      notes: String(fd.get("notes") ?? ""),
      reminder_sent: String(fd.get("reminder_sent") ?? "FALSE"),
      follow_up: String(fd.get("follow_up") ?? "FALSE"),
    });
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Speichern fehlgeschlagen" };
  }
}

export async function upsertPatientFromStaffForm(
  _prev: ActionResult,
  fd: FormData,
): Promise<ActionResult> {
  try {
    const prevPhone = String(fd.get("prev_phone") ?? "").trim() || null;
    await upsertPatientFromStaff(prevPhone, {
      phone: String(fd.get("phone") ?? ""),
      name: String(fd.get("name") ?? ""),
      email: String(fd.get("email") ?? ""),
      language: String(fd.get("language") ?? "de"),
      date_of_birth: String(fd.get("date_of_birth") ?? ""),
      last_visit: String(fd.get("last_visit") ?? ""),
      recall_interval: String(fd.get("recall_interval") ?? "6"),
      notes: String(fd.get("notes") ?? ""),
    });
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Speichern fehlgeschlagen" };
  }
}

export async function deletePatientFromStaffForm(fd: FormData) {
  await requireUser();
  const phone = String(fd.get("phone") ?? "");
  await deletePatientFromStaff(phone);
}

export async function cancelAppointmentFromStaffForm(fd: FormData) {
  await requireUser();
  const id = String(fd.get("appointment_id") ?? "");
  await cancelAppointmentFromStaff(id);
}

export async function deleteAppointmentFromStaffForm(fd: FormData) {
  await requireUser();
  const id = String(fd.get("appointment_id") ?? "");
  await deleteAppointmentFromStaff(id);
}
