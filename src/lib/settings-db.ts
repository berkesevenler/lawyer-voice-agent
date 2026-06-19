import { appendRow, objectToRow, readTab, rowsToObjects, updateRow } from "@/lib/sheets";

export async function getSetting(key: string): Promise<string> {
  const raw = await readTab("settings");
  const headers = raw[0] ?? [];
  const ki = headers.indexOf("key");
  const vi = headers.indexOf("value");
  for (let r = 1; r < raw.length; r++) {
    const row = raw[r] ?? [];
    if ((row[ki] ?? "").trim() === key) return (row[vi] ?? "").trim();
  }
  return "";
}

export async function setSetting(key: string, value: string): Promise<void> {
  const raw = await readTab("settings");
  const headers = raw[0] ?? [];
  const ki = headers.indexOf("key");
  const vi = headers.indexOf("value");
  for (let r = 1; r < raw.length; r++) {
    const row = raw[r] ?? [];
    if ((row[ki] ?? "").trim() === key) {
      const next = [...row];
      while (next.length <= Math.max(ki, vi)) next.push("");
      next[ki] = key;
      next[vi] = value;
      await updateRow("settings", r + 1, objectToRow("settings", { key, value }));
      return;
    }
  }
  await appendRow("settings", objectToRow("settings", { key, value }));
}

export async function getOpeningHoursJson(): Promise<string> {
  return (await getSetting("opening_hours")) || "";
}

export type SettingsKeyValue = { key: string; value: string };

export async function listAllSettings(): Promise<SettingsKeyValue[]> {
  const raw = await readTab("settings");
  const objs = rowsToObjects("settings", raw) as SettingsKeyValue[];
  return objs;
}
