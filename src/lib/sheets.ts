import { google, sheets_v4 } from "googleapis";
import { env } from "@/lib/env";
import { HEADERS, TABS } from "@/lib/sheet-layout";

let client: sheets_v4.Sheets | null = null;

export function getSheetsClient(): sheets_v4.Sheets {
  if (client) return client;
  const auth = new google.auth.JWT({
    email: env.GOOGLE_SERVICE_ACCOUNT_EMAIL(),
    key: env.GOOGLE_PRIVATE_KEY(),
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  client = google.sheets({ version: "v4", auth });
  return client;
}

export function getSpreadsheetId(): string {
  return env.GOOGLE_SHEET_ID();
}

export async function readTab(tab: keyof typeof TABS): Promise<string[][]> {
  const sheets = getSheetsClient();
  const id = getSpreadsheetId();
  const name = TABS[tab];
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: id,
    range: `${name}!A:ZZ`,
  });
  return (res.data.values as string[][]) ?? [];
}

export async function appendRow(tab: keyof typeof TABS, row: string[]): Promise<void> {
  const sheets = getSheetsClient();
  const id = getSpreadsheetId();
  const name = TABS[tab];
  await sheets.spreadsheets.values.append({
    spreadsheetId: id,
    range: `${name}!A1`,
    /** RAW keeps ISO dates as visible text; USER_ENTERED can turn them into serial numbers in the cell. */
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [row] },
  });
}

/** 1-based sheet row index for updates */
export async function updateRow(
  tab: keyof typeof TABS,
  rowIndex1Based: number,
  row: string[],
): Promise<void> {
  const sheets = getSheetsClient();
  const id = getSpreadsheetId();
  const name = TABS[tab];
  const n = Math.max(row.length, HEADERS[tab].length);
  const colEnd = columnLetter(n);
  await sheets.spreadsheets.values.update({
    spreadsheetId: id,
    range: `${name}!A${rowIndex1Based}:${colEnd}${rowIndex1Based}`,
    valueInputOption: "RAW",
    requestBody: { values: [padRow(row, n)] },
  });
}

export async function deleteRow(tab: keyof typeof TABS, rowIndex1Based: number): Promise<void> {
  const sheets = getSheetsClient();
  const id = getSpreadsheetId();
  const meta = await sheets.spreadsheets.get({ spreadsheetId: id });
  const sheet = meta.data.sheets?.find((s) => s.properties?.title === TABS[tab]);
  const sheetId = sheet?.properties?.sheetId;
  if (sheetId === undefined || sheetId === null) {
    throw new Error(`Sheet tab not found: ${TABS[tab]}`);
  }
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: id,
    requestBody: {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId,
              dimension: "ROWS",
              startIndex: rowIndex1Based - 1,
              endIndex: rowIndex1Based,
            },
          },
        },
      ],
    },
  });
}

function padRow(row: string[], len: number): string[] {
  const out = [...row];
  while (out.length < len) out.push("");
  return out;
}

function columnLetter(n: number): string {
  let s = "";
  let x = n;
  while (x > 0) {
    const m = (x - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    x = Math.floor((x - 1) / 26);
  }
  return s || "A";
}

export function rowsToObjects<K extends keyof typeof HEADERS>(
  tab: K,
  values: string[][],
): Record<(typeof HEADERS)[K][number], string>[] {
  if (!values.length) return [];
  const headers = values[0] ?? [];
  const expected = HEADERS[tab] as readonly string[];
  const idx = expected.map((h) => headers.indexOf(h));
  const out: Record<string, string>[] = [];
  for (let r = 1; r < values.length; r++) {
    const line = values[r] ?? [];
    const obj: Record<string, string> = {};
    for (let i = 0; i < expected.length; i++) {
      const col = idx[i];
      obj[expected[i]] = col >= 0 ? (line[col] ?? "").trim() : "";
    }
    out.push(obj);
  }
  return out as Record<(typeof HEADERS)[K][number], string>[];
}

export function objectToRow<K extends keyof typeof HEADERS>(
  tab: K,
  obj: Partial<Record<(typeof HEADERS)[K][number], string>>,
): string[] {
  return (HEADERS[tab] as readonly string[]).map((h) => obj[h as keyof typeof obj] ?? "");
}
