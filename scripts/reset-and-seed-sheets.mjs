/**
 * Clears **data rows** (from row 2 down) on: appointments, patients, prices, faqs, calls.
 * **Does not** touch the `settings` tab (keeps keys like `opening_hours`).
 * Then inserts fresh demo patients, appointments, prices, and FAQs.
 *
 *   npm run seed:reset
 *   node --env-file=.env.local scripts/reset-and-seed-sheets.mjs
 */

import { google } from "googleapis";
import { buildDemoDataset } from "./lib/demo-sheet-data.mjs";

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

/** Tabs to wipe (row 1 = headers preserved). `settings` excluded on purpose. */
const TABS_TO_CLEAR = ["appointments", "patients", "prices", "faqs", "calls"];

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

try {
  console.log("Clearing sheet data (headers stay on row 1)…");
  for (const tab of TABS_TO_CLEAR) {
    await clearDataRows(tab);
  }

  const { patients, appointments, prices, faqs, calls } = buildDemoDataset();
  console.log("Inserting demo data…");
  await append("patients", patients);
  await append("appointments", appointments);
  await append("prices", prices);
  await append("faqs", faqs);
  await append("calls", calls);

  console.log("Done. Hard-refresh the dashboard (⌘⇧R).");
} catch (e) {
  console.error(e.message || e);
  process.exit(1);
}
