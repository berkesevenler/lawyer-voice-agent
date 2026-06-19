/**
 * Creates required Google Sheet tabs + headers, clears data rows, then inserts demo data.
 *
 *   npm run sheet:setup
 */

import { google } from "googleapis";
import { buildDemoDataset } from "./lib/demo-sheet-data.mjs";

const HEADERS = {
  appointments: [
    "id",
    "patient_name",
    "phone",
    "date",
    "time",
    "treatment",
    "duration_min",
    "status",
    "notes",
    "reminder_sent",
    "follow_up",
    "date_of_birth",
  ],
  patients: [
    "phone",
    "name",
    "email",
    "language",
    "date_of_birth",
    "last_visit",
    "recall_interval",
    "notes",
  ],
  prices: ["treatment", "price_eur", "duration_min", "covered_by_kasse", "notes"],
  faqs: ["question", "answer", "language", "category"],
  settings: ["key", "value"],
  calls: [
    "call_id",
    "from_number",
    "to_number",
    "direction",
    "started_at",
    "duration_ms",
    "outcome",
    "transcript",
    "metadata_json",
    "client_name",
    "matter_type",
    "callback_status",
  ],
};

function normalizePrivateKey(raw) {
  if (!raw) return "";
  let k = String(raw).trim();
  if ((k.startsWith('"') && k.endsWith('"')) || (k.startsWith("'") && k.endsWith("'"))) {
    k = k.slice(1, -1);
  }
  return k.replace(/\\n/g, "\n");
}

const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
const key = normalizePrivateKey(process.env.GOOGLE_PRIVATE_KEY);
const spreadsheetId = process.env.GOOGLE_SHEET_ID;

if (!email || !key || !spreadsheetId) {
  console.error("Missing GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY, or GOOGLE_SHEET_ID in .env.local");
  process.exit(1);
}

const auth = new google.auth.JWT({
  email,
  key,
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});
const sheets = google.sheets({ version: "v4", auth });

async function getExistingTitles() {
  const res = await sheets.spreadsheets.get({ spreadsheetId });
  return new Set((res.data.sheets ?? []).map((s) => s.properties?.title).filter(Boolean));
}

async function createMissingTabs(existingTitles) {
  const requests = Object.keys(HEADERS)
    .filter((title) => !existingTitles.has(title))
    .map((title) => ({ addSheet: { properties: { title } } }));

  if (!requests.length) return;

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: { requests },
  });

  for (const req of requests) {
    console.log(`Created tab: ${req.addSheet.properties.title}`);
  }
}

async function writeHeaders(tab, headers) {
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${tab}!A1:${columnName(headers.length)}1`,
    valueInputOption: "RAW",
    requestBody: { values: [headers] },
  });
  console.log(`Wrote headers: ${tab}`);
}

async function clearDataRows(tab) {
  await sheets.spreadsheets.values.clear({
    spreadsheetId,
    range: `${tab}!A2:ZZ5000`,
  });
  console.log(`Cleared data rows: ${tab}`);
}

async function append(tab, rows) {
  if (!rows.length) return;
  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${tab}!A1`,
    valueInputOption: "USER_ENTERED",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: rows },
  });
  console.log(`Inserted ${rows.length} row(s): ${tab}`);
}

function columnName(index) {
  let name = "";
  let n = index;
  while (n > 0) {
    const rem = (n - 1) % 26;
    name = String.fromCharCode(65 + rem) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
}

try {
  const existingTitles = await getExistingTitles();
  await createMissingTabs(existingTitles);

  for (const [tab, headers] of Object.entries(HEADERS)) {
    await writeHeaders(tab, headers);
  }

  for (const tab of ["appointments", "patients", "prices", "faqs", "calls"]) {
    await clearDataRows(tab);
  }

  const { patients, prices, faqs, calls } = buildDemoDataset();
  await append("patients", patients);
  await append("prices", prices);
  await append("faqs", faqs);
  await append("calls", calls);

  console.log("Done. Sheet is ready.");
} catch (e) {
  console.error(e.message || e);
  process.exit(1);
}
