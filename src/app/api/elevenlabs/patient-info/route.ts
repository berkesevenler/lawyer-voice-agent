import { toolUnauthorized, verifyToolRequest } from "@/lib/api-guards";
import {
  findPatient,
  findPatientsByDob,
  listUpcomingAppointments,
} from "@/lib/dental-db";
import type { AppointmentRow } from "@/lib/sheet-layout";
import { readToolJson } from "@/lib/tool-body";
import { NextRequest, NextResponse } from "next/server";

/** Only the fields the agent needs to read a list back to the caller. */
function publicAppointments(appts: AppointmentRow[]) {
  return appts.map((a) => ({
    date: a.date,
    time: a.time,
    treatment: a.treatment,
  }));
}

export async function POST(req: NextRequest) {
  if (!verifyToolRequest(req)) return toolUnauthorized();
  try {
    const body = (await readToolJson(req)) as {
      date_of_birth?: string;
      name?: string;
      phone?: string;
    };
    const dob = body.date_of_birth?.trim();
    const phone = body.phone?.trim();

    // Primary path: identify a returning patient by date of birth.
    if (dob) {
      let matches = await findPatientsByDob(dob);
      const name = body.name?.trim().toLowerCase();
      if (matches.length > 1 && name) {
        matches = matches.filter((p) => p.name.trim().toLowerCase().includes(name));
      }
      if (matches.length === 0) {
        return NextResponse.json({ found: false });
      }
      if (matches.length > 1) {
        // Several patients share this birthday — agent should ask for the name and retry.
        return NextResponse.json({ found: false, ambiguous: true });
      }
      const p = matches[0];
      const appointments = await listUpcomingAppointments({
        dob,
        patientName: p.name,
      });
      return NextResponse.json({
        found: true,
        name: p.name,
        date_of_birth: p.date_of_birth,
        language: p.language || "de",
        last_visit: p.last_visit,
        email: p.email,
        appointments: publicAppointments(appointments),
      });
    }

    // Fallback: legacy lookup by phone number (e.g. caller id).
    if (phone) {
      const p = await findPatient(phone);
      if (!p) {
        return NextResponse.json({
          found: false,
          name: "",
          language: "de",
          last_visit: "",
        });
      }
      const appointments = await listUpcomingAppointments({ phone });
      return NextResponse.json({
        found: true,
        name: p.name,
        date_of_birth: p.date_of_birth,
        language: p.language || "de",
        last_visit: p.last_visit,
        email: p.email,
        appointments: publicAppointments(appointments),
      });
    }

    return NextResponse.json(
      { error: "date_of_birth or phone is required" },
      { status: 400 },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
