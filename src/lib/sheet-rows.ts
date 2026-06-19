import type { AppointmentRow, FaqRow, PatientRow, PriceRow } from "@/lib/sheet-layout";
import { readTab, rowsToObjects } from "@/lib/sheets";
import type { TABS } from "@/lib/sheet-layout";

export type RowWithIndex<T> = { sheetRow: number; row: T };

async function tabRows<K extends keyof typeof TABS>(
  tab: K,
): Promise<string[][]> {
  return readTab(tab);
}

export async function getPricesWithRows(): Promise<RowWithIndex<PriceRow>[]> {
  const raw = await tabRows("prices");
  const rows = rowsToObjects("prices", raw) as PriceRow[];
  return rows.map((row, i) => ({ sheetRow: i + 2, row }));
}

export async function getFaqsWithRows(): Promise<RowWithIndex<FaqRow>[]> {
  const raw = await tabRows("faqs");
  const rows = rowsToObjects("faqs", raw) as FaqRow[];
  return rows.map((row, i) => ({ sheetRow: i + 2, row }));
}

export async function getPatientsWithRows(): Promise<RowWithIndex<PatientRow>[]> {
  const raw = await tabRows("patients");
  const rows = rowsToObjects("patients", raw) as PatientRow[];
  return rows.map((row, i) => ({ sheetRow: i + 2, row }));
}

export async function getAppointmentsWithRows(): Promise<RowWithIndex<AppointmentRow>[]> {
  const raw = await tabRows("appointments");
  const rows = rowsToObjects("appointments", raw) as AppointmentRow[];
  return rows.map((row, i) => ({ sheetRow: i + 2, row }));
}

export type CallRow = {
  call_id: string;
  from_number: string;
  to_number: string;
  direction: string;
  started_at: string;
  duration_ms: string;
  outcome: string;
  transcript: string;
  metadata_json: string;
};

export async function getCallsWithRows(): Promise<RowWithIndex<CallRow>[]> {
  const raw = await tabRows("calls");
  const rows = rowsToObjects("calls", raw) as CallRow[];
  return rows.map((row, i) => ({ sheetRow: i + 2, row }));
}
