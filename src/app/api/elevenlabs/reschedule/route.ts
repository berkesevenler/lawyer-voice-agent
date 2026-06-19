import { toolUnauthorized, verifyToolRequest } from "@/lib/api-guards";
import {
  findAppointmentRowIndex,
  findUpcomingAppointment,
  getAppointments,
  getPriceForTreatment,
  updateAppointmentRow,
} from "@/lib/dental-db";
import { computeFreeSlots } from "@/lib/availability";
import { dayKeyFromISODate, loadOpeningHoursFromSheet } from "@/lib/opening-hours";
import { readTab } from "@/lib/sheets";
import { readToolJson } from "@/lib/tool-body";
import { normalizeAppointmentDateInput } from "@/lib/appointment-dates";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  if (!verifyToolRequest(req)) return toolUnauthorized();
  try {
    const body = (await readToolJson(req)) as {
      date_of_birth?: string;
      patient_name?: string;
      phone?: string;
      current_date?: string;
      current_time?: string;
      new_date?: string;
      new_time?: string;
      treatment?: string;
    };
    const dob = body.date_of_birth?.trim();
    const patientName = body.patient_name?.trim();
    const phone = body.phone?.trim();
    const new_time = body.new_time?.trim();
    if ((!dob && !patientName && !phone) || !new_time) {
      return NextResponse.json(
        { error: "date_of_birth or patient_name, and new_time are required" },
        { status: 400 },
      );
    }
    const apps = await getAppointments();
    const current = await findUpcomingAppointment({
      dob,
      patientName,
      phone,
      appointmentDate: body.current_date?.trim(),
      appointmentTime: body.current_time?.trim(),
    });
    if (!current) {
      return NextResponse.json({ error: "No upcoming appointment to reschedule" }, { status: 404 });
    }
    // Default to the same day when only the time changes.
    let new_date = current.date;
    if (body.new_date?.trim()) {
      const newDateNorm = normalizeAppointmentDateInput(body.new_date);
      if (!newDateNorm.ok) {
        return NextResponse.json({ error: newDateNorm.error }, { status: 400 });
      }
      new_date = newDateNorm.iso;
    }
    const treatment = (body.treatment?.trim() || current.treatment) ?? "";
    const price = await getPriceForTreatment(treatment);
    const duration_min = parseInt(price?.duration_min ?? current.duration_min ?? "30", 10) || 30;
    const { week } = await loadOpeningHoursFromSheet(() => readTab("settings"));
    const daySchedule = week[dayKeyFromISODate(new_date)];
    const others = apps.filter((a) => a.id !== current.id);
    const free = computeFreeSlots({
      dateISO: new_date,
      treatmentDurationMin: duration_min,
      appointments: others as typeof apps,
      daySchedule,
    });
    const slotKey = `${new_date}T${new_time}`;
    if (!free.includes(slotKey)) {
      return NextResponse.json({ error: "New slot not available", slots: free }, { status: 409 });
    }
    const found = await findAppointmentRowIndex((row) => row.id === current.id);
    if (!found) {
      return NextResponse.json({ error: "Appointment row missing" }, { status: 500 });
    }
    await updateAppointmentRow(found.sheetRow, {
      ...found.row,
      date: new_date,
      time: new_time,
      treatment,
      duration_min: String(duration_min),
    });
    const confirmation = `Your appointment is now on ${new_date} at ${new_time} for ${treatment}.`;
    return NextResponse.json({
      confirmation,
      previous: { date: current.date, time: current.time },
      new: { date: new_date, time: new_time, treatment },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
