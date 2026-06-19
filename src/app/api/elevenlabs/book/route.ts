import { toolUnauthorized, verifyToolRequest } from "@/lib/api-guards";
import {
  appendAppointment,
  getAppointments,
  getPriceForTreatment,
  upsertPatient,
} from "@/lib/dental-db";
import { computeFreeSlots } from "@/lib/availability";
import { dayKeyFromISODate, loadOpeningHoursFromSheet } from "@/lib/opening-hours";
import { readTab } from "@/lib/sheets";
import { normalizeAppointmentDateInput } from "@/lib/appointment-dates";
import { readToolJson } from "@/lib/tool-body";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  if (!verifyToolRequest(req)) return toolUnauthorized();
  try {
    const body = (await readToolJson(req)) as {
      date?: string;
      time?: string;
      treatment?: string;
      patient_name?: string;
      phone?: string;
      date_of_birth?: string;
      notes?: string;
    };
    const dateNorm = normalizeAppointmentDateInput(body.date);
    if (!dateNorm.ok) {
      return NextResponse.json({ error: dateNorm.error }, { status: 400 });
    }
    const date = dateNorm.iso;
    const time = body.time?.trim();
    const treatment = body.treatment?.trim() ?? "";
    const patient_name = body.patient_name?.trim() ?? "";
    const phone = body.phone?.trim() ?? "";
    const date_of_birth = body.date_of_birth?.trim() ?? "";
    if (!time || !treatment || !patient_name || !phone) {
      return NextResponse.json(
        { error: "date, time, treatment, patient_name, and phone are required" },
        { status: 400 },
      );
    }
    const price = await getPriceForTreatment(treatment);
    const duration_min = String(parseInt(price?.duration_min ?? "30", 10) || 30);
    const apps = await getAppointments();
    const { week } = await loadOpeningHoursFromSheet(() => readTab("settings"));
    const daySchedule = week[dayKeyFromISODate(date)];
    const free = computeFreeSlots({
      dateISO: date,
      treatmentDurationMin: parseInt(duration_min, 10),
      appointments: apps,
      daySchedule,
    });
    const slotKey = `${date}T${time}`;
    if (!free.includes(slotKey)) {
      return NextResponse.json(
        { error: "Slot no longer available", slots: free },
        { status: 409 },
      );
    }
    await upsertPatient({
      phone,
      name: patient_name,
      email: "",
      language: "de",
      date_of_birth,
      last_visit: "",
      recall_interval: "6",
      notes: "",
    });
    const id = await appendAppointment({
      patient_name,
      phone,
      date,
      time,
      treatment,
      duration_min,
      status: "booked",
      notes: body.notes?.trim() ?? "",
      date_of_birth,
    });
    // Keep the id in the JSON response (for logging/dashboard) but NOT in the
    // spoken confirmation — the agent must never read the UUID aloud.
    const confirmation = `Appointment confirmed on ${date} at ${time} for ${treatment}.`;
    return NextResponse.json({
      id,
      confirmation,
      date,
      time,
      treatment,
      duration_min: parseInt(duration_min, 10),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
