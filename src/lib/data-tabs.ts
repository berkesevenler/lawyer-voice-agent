export const DATA_TAB_IDS = [
  "prices",
  "faqs",
  "patients",
  "appointments",
  "calls",
] as const;

export type DataTabId = (typeof DATA_TAB_IDS)[number];

export const DATA_TAB_LABELS: Record<DataTabId, string> = {
  prices: "Preise",
  faqs: "FAQ",
  patients: "Patienten",
  appointments: "Termine",
  calls: "Anrufe",
};

export function parseDataTab(raw?: string): DataTabId {
  if (raw && DATA_TAB_IDS.includes(raw as DataTabId)) return raw as DataTabId;
  return "prices";
}
