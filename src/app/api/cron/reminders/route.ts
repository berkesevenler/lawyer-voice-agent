import { verifyCronRequest } from "@/lib/api-guards";
import {
  listTomorrowAppointmentsNeedingReminder,
  setReminderSent,
} from "@/lib/dental-db";
import { startOutboundCall } from "@/lib/elevenlabs";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  if (!verifyCronRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const items = await listTomorrowAppointmentsNeedingReminder();
  const results: { id: string; phone: string; call_id?: string; error?: string }[] = [];
  for (const { row, sheetRow } of items) {
    try {
      const { call_id } = await startOutboundCall({
        toNumber: row.phone,
        kind: "reminder",
        variables: {
          patient_name: row.patient_name,
          appointment_date: row.date,
          appointment_time: row.time,
          treatment: row.treatment,
        },
      });
      await setReminderSent(sheetRow);
      results.push({ id: row.id, phone: row.phone, call_id });
    } catch (e) {
      results.push({
        id: row.id,
        phone: row.phone,
        error: e instanceof Error ? e.message : "call failed",
      });
    }
  }
  return NextResponse.json({ processed: results.length, results });
}
