import { getDemoAppointments, getDemoCalls, type DemoCallRow } from "@/lib/demo-data";
import type { AppointmentRow } from "@/lib/sheet-layout";
import { readTab, rowsToObjects } from "@/lib/sheets";

export type DataLoadResult<T> = {
  data: T;
  source: "sheets" | "demo";
  error?: string;
};

export async function loadCalls(): Promise<DataLoadResult<DemoCallRow[]>> {
  try {
    const raw = await readTab("calls");
    const rows = rowsToObjects("calls", raw) as DemoCallRow[];
    if (rows.length > 0) {
      return { data: rows, source: "sheets" };
    }
    return { data: getDemoCalls(), source: "demo", error: "Keine Anrufe in der Tabelle — Demo-Daten werden angezeigt." };
  } catch (e) {
    return {
      data: getDemoCalls(),
      source: "demo",
      error: e instanceof Error ? e.message : "Google Sheets nicht erreichbar — Demo-Daten werden angezeigt.",
    };
  }
}

export async function loadAppointments(): Promise<DataLoadResult<AppointmentRow[]>> {
  try {
    const raw = await readTab("appointments");
    const rows = rowsToObjects("appointments", raw) as AppointmentRow[];
    if (rows.length > 0) {
      return { data: rows, source: "sheets" };
    }
    return { data: getDemoAppointments(), source: "demo", error: "Keine Termine in der Tabelle — Demo-Daten werden angezeigt." };
  } catch (e) {
    return {
      data: getDemoAppointments(),
      source: "demo",
      error: e instanceof Error ? e.message : "Google Sheets nicht erreichbar — Demo-Daten werden angezeigt.",
    };
  }
}
