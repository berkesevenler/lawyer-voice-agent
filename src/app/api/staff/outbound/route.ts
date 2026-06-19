import { startOutboundCall, type OutboundKind } from "@/lib/elevenlabs";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      phone?: string;
      kind?: string;
      patient_name?: string;
      date_of_birth?: string;
      appointment_date?: string;
      appointment_time?: string;
      treatment?: string;
    };
    const phone = body.phone?.trim();
    if (!phone) {
      return NextResponse.json({ error: "phone is required" }, { status: 400 });
    }
    const rawKind = body.kind?.trim() ?? "reminder";
    const kind: OutboundKind =
      rawKind === "followup" || rawKind === "recall" || rawKind === "reminder"
        ? rawKind
        : "reminder";
    const { call_id } = await startOutboundCall({
      toNumber: phone,
      kind,
      variables: {
        patient_name: body.patient_name ?? "",
        date_of_birth: body.date_of_birth ?? "",
        appointment_date: body.appointment_date ?? "",
        appointment_time: body.appointment_time ?? "",
        treatment: body.treatment ?? "",
        manual_staff_call: "true",
        staff_email: "demo",
      },
    });
    return NextResponse.json({ call_id });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
