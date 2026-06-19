import { toolUnauthorized, verifyToolRequest } from "@/lib/api-guards";
import { getPriceForTreatment, getPrices } from "@/lib/dental-db";
import { readToolJson } from "@/lib/tool-body";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  if (!verifyToolRequest(req)) return toolUnauthorized();
  try {
    const body = (await readToolJson(req)) as { treatment?: string };
    const treatment = body.treatment?.trim();
    if (!treatment) {
      const all = await getPrices();
      return NextResponse.json({ treatments: all });
    }
    const row = await getPriceForTreatment(treatment);
    if (!row) {
      return NextResponse.json({ error: "Treatment not found" }, { status: 404 });
    }
    return NextResponse.json({
      treatment: row.treatment,
      price_eur: row.price_eur,
      duration_min: parseInt(row.duration_min, 10) || 30,
      covered_by_kasse: String(row.covered_by_kasse).toUpperCase() === "TRUE",
      notes: row.notes,
      summary: `${row.treatment}: ${row.price_eur} euros, about ${row.duration_min} minutes. Statutory coverage: ${
        String(row.covered_by_kasse).toUpperCase() === "TRUE" ? "yes" : "no"
      }.`,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
