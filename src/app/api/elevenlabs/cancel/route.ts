import { toolUnauthorized, verifyToolRequest } from "@/lib/api-guards";
import { cancelUpcomingAppointment } from "@/lib/dental-db";
import { readToolJson } from "@/lib/tool-body";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  if (!verifyToolRequest(req)) return toolUnauthorized();
  try {
    const body = (await readToolJson(req)) as {
      date_of_birth?: string;
      patient_name?: string;
      phone?: string;
      appointment_date?: string;
      appointment_time?: string;
    };
    const dob = body.date_of_birth?.trim();
    const patientName = body.patient_name?.trim();
    const phone = body.phone?.trim();
    if (!dob && !patientName && !phone) {
      return NextResponse.json(
        { error: "date_of_birth or patient_name is required" },
        { status: 400 },
      );
    }
    const cancelled = await cancelUpcomingAppointment({
      dob,
      patientName,
      phone,
      appointmentDate: body.appointment_date?.trim(),
      appointmentTime: body.appointment_time?.trim(),
    });
    if (!cancelled) {
      return NextResponse.json({ error: "No upcoming booked appointment found" }, { status: 404 });
    }
    const confirmation = `Cancelled appointment on ${cancelled.date} at ${cancelled.time} for ${cancelled.treatment}.`;
    return NextResponse.json({
      confirmation,
      appointment: cancelled,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
