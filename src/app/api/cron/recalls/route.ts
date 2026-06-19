import { verifyCronRequest } from "@/lib/api-guards";
import { listRecallPatientsThisWeek } from "@/lib/dental-db";
import { startOutboundCall } from "@/lib/elevenlabs";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  if (!verifyCronRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const patients = await listRecallPatientsThisWeek();
  const results: { phone: string; call_id?: string; error?: string }[] = [];
  for (const p of patients) {
    try {
      const { call_id } = await startOutboundCall({
        toNumber: p.phone,
        kind: "recall",
        variables: {
          patient_name: p.name,
          last_visit: p.last_visit,
          recall_interval_months: p.recall_interval || "6",
        },
      });
      results.push({ phone: p.phone, call_id });
    } catch (e) {
      results.push({
        phone: p.phone,
        error: e instanceof Error ? e.message : "call failed",
      });
    }
  }
  return NextResponse.json({ processed: results.length, results });
}
