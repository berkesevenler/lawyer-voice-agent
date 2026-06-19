import { verifyCronRequest } from "@/lib/api-guards";
import { listFollowupsYesterday } from "@/lib/dental-db";
import { startOutboundCall } from "@/lib/elevenlabs";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  if (!verifyCronRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const items = await listFollowupsYesterday();
  const results: { id: string; phone: string; call_id?: string; error?: string }[] = [];
  for (const { row } of items) {
    try {
      const { call_id } = await startOutboundCall({
        toNumber: row.phone,
        kind: "followup",
        variables: {
          patient_name: row.patient_name,
          treatment: row.treatment,
          appointment_date: row.date,
        },
      });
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
