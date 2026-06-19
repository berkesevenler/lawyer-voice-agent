import { computeFreeSlots } from "@/lib/availability";
import {
  getAppointments,
  getPriceForTreatment,
} from "@/lib/dental-db";
import { dayKeyFromISODate, loadOpeningHoursFromSheet } from "@/lib/opening-hours";
import { readTab } from "@/lib/sheets";
import { toolUnauthorized, verifyToolRequest } from "@/lib/api-guards";
import { normalizeAppointmentDateInput } from "@/lib/appointment-dates";
import { readToolJson } from "@/lib/tool-body";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  if (!verifyToolRequest(req)) return toolUnauthorized();
  try {
    const body = (await readToolJson(req)) as {
      treatment?: string;
      preferred_date?: string;
    };
    const treatment = body.treatment?.trim() ?? "";
    const prefNorm = normalizeAppointmentDateInput(body.preferred_date);
    if (!treatment) {
      return NextResponse.json(
        { error: "treatment and preferred_date (YYYY-MM-DD) are required" },
        { status: 400 },
      );
    }
    if (!prefNorm.ok) {
      return NextResponse.json({ error: prefNorm.error }, { status: 400 });
    }
    const preferred_date = prefNorm.iso;
    const price = await getPriceForTreatment(treatment);
    const duration = parseInt(price?.duration_min ?? "30", 10) || 30;
    const apps = await getAppointments();
    const { week } = await loadOpeningHoursFromSheet(() => readTab("settings"));
    const dayKey = dayKeyFromISODate(preferred_date);
    const daySchedule = week[dayKey];
    const slots = computeFreeSlots({
      dateISO: preferred_date,
      treatmentDurationMin: duration,
      appointments: apps,
      daySchedule,
    });
    return NextResponse.json({ slots, duration_min: duration });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
