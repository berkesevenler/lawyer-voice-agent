/**
 * Appends example patients + appointments for **this calendar week** and **next week** (UTC dates).
 *
 *   npm run seed:examples
 *   node --env-file=.env.local scripts/seed-example-data.mjs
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

const { patients, prices, faqs, calls } = buildDemoDataset();

async function append(tab, rows) {
  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${tab}!A1`,
    valueInputOption: "USER_ENTERED",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: rows },
  });
}

try {
  console.log("Appending example patients…");
  await append("patients", patients);
  console.log("Appending example prices…");
  await append("prices", prices);
  console.log("Appending example FAQs…");
  await append("faqs", faqs);
  console.log("Appending example calls…");
  await append("calls", calls);
  console.log("Done. Reload the dashboard.");
} catch (e) {
  console.error(e.message || e);
  process.exit(1);
}
