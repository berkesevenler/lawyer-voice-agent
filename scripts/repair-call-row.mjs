/**
 * Re-parse and repair a single calls sheet row after parser fixes.
 * Usage: node --env-file=.env.local scripts/repair-call-row.mjs [call_id]
 */

import { google } from "googleapis";

const CALL_HEADERS = [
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
];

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
const targetCallId = process.argv[2] || "a4d428da-e9a6-45fd-8705-f01b2bae2b2a";

if (!email || !key || !spreadsheetId) {
  console.error("Missing Google Sheets env vars");
  process.exit(1);
}

const auth = new google.auth.JWT({
  email,
  key,
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});
const sheets = google.sheets({ version: "v4", auth });

function rowsToObjects(rows) {
  const [header, ...data] = rows;
  return data.map((row) =>
    Object.fromEntries(header.map((key, i) => [key, row[i] ?? ""])),
  );
}

function objectToRow(obj) {
  return CALL_HEADERS.map((h) => obj[h] ?? "");
}

function parseTranscriptText(transcript) {
  return transcript
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = /^(user|agent|kunde|ki):\s*(.+)$/i.exec(line);
      if (!match) return null;
      const role = /^(user|kunde)$/i.test(match[1]) ? "user" : "agent";
      return { role, content: match[2].trim() };
    })
    .filter(Boolean);
}

// --- Parser mirrors src/app/api/staff/test-call-log/route.ts ---

const NAME_STOP_WORDS = new Set([
  "dass", "das", "der", "die", "den", "dem", "des", "ein", "eine", "einen", "einem", "einer",
  "sie", "ich", "wir", "ihr", "mir", "mich", "will", "nicht", "sagen", "fragen", "anwalt",
  "kanzlei", "mandant", "kunde", "student", "noch", "gern", "bitte", "danke", "hallo",
]);

function isBadNameCandidate(name) {
  const s = name.trim().toLowerCase();
  const parts = s.split(/\s+/).filter(Boolean);
  return (
    !s ||
    s.includes("noch da") ||
    s.includes("gut zu hören") ||
    s.includes("der digitale") ||
    s.includes("erreichbar") ||
    s.includes("student") ||
    s.includes("mandant") ||
    s.includes("kunde") ||
    s.length < 3 ||
    parts.some((part) => NAME_STOP_WORDS.has(part))
  );
}

function capitalizeNamePart(part) {
  const clean = part.replace(/[^a-zäöüßA-ZÄÖÜ-]/g, "").trim();
  if (!clean) return "";
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

function normalizeNameCandidate(name) {
  return name
    .replace(/[.,;:!?]+$/g, "")
    .trim()
    .split(/\s+/)
    .map(capitalizeNamePart)
    .filter(Boolean)
    .join(" ");
}

function isRefusalLine(line) {
  return /will ich nich|will ich nicht|möchte ich nicht|moechte ich nicht|nicht sagen|keine angabe|sag ich nicht|darüber nicht|daruber nicht/i.test(
    line.trim().toLowerCase(),
  );
}

function isNoiseAnswer(line) {
  const s = line.trim().toLowerCase();
  return (
    !s ||
    ["ja", "nee", "nein", "genau", "danke", "hallo", "ok", "okay", "alles klar"].includes(s) ||
    /\d/.test(s) ||
    isRefusalLine(s) ||
    /^(es geht um|ich hab|äh|ähm)/i.test(s)
  );
}

function nameFromBareAnswer(line) {
  const cleaned = line.replace(/\bäh+\b/gi, "").replace(/\s+/g, " ").trim();
  if (isNoiseAnswer(cleaned)) return "";
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 4) return "";
  if (!words.every((w) => /^[a-zäöüßA-ZÄÖÜ][a-zäöüß-]*$/i.test(w))) return "";
  return normalizeNameCandidate(words.join(" "));
}

function extractNameCandidatesFromAgentLine(line) {
  const candidates = [];
  const patterns = [
    { regex: /habe ich richtig verstanden[:\s]+([A-ZÄÖÜ][a-zäöüß-]+\s+[A-ZÄÖÜ][a-zäöüß-]+)/i, priority: 100 },
    { regex: /\b(?:Herr|Frau)\s+([A-ZÄÖÜ][a-zäöüß-]+\s+[A-ZÄÖÜ][a-zäöüß-]+)/, priority: 95 },
  ];
  for (const { regex, priority } of patterns) {
    const match = regex.exec(line);
    const candidate = match?.[1] ? normalizeNameCandidate(match[1]) : "";
    if (candidate && !isBadNameCandidate(candidate)) candidates.push({ name: candidate, priority });
  }
  return candidates;
}

function agentAskedForName(text) {
  return /vor-?\s*und\s*nachnamen|vollständigen namen|vollen namen|namen nennen|wie ist ihr name|ihr name/i.test(text);
}

function pickBestNameCandidate(candidates) {
  const valid = candidates.filter((c) => c.name && !isBadNameCandidate(c.name));
  if (!valid.length) return "";
  valid.sort((a, b) => b.priority - a.priority);
  return valid[0].name;
}

function extractClientName(lines) {
  const nameCandidates = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].content;
    const role = lines[i].role;
    if (role === "agent") nameCandidates.push(...extractNameCandidatesFromAgentLine(line));
    if (role === "user") {
      const previous = lines[i - 1]?.content ?? "";
      const prev2 = lines[i - 2]?.content ?? "";
      if (agentAskedForName(previous) || agentAskedForName(prev2)) {
        const candidate = nameFromBareAnswer(line);
        if (candidate && !isBadNameCandidate(candidate)) nameCandidates.push({ name: candidate, priority: 85 });
      }
    }
  }
  return pickBestNameCandidate(nameCandidates);
}

const SPOKEN_DIGIT_WORDS = {
  null: "0", zero: "0", o: "0", eins: "1", zwei: "2", drei: "3", vier: "4",
  fünf: "5", funf: "5", sechs: "6", sieben: "7", acht: "8", neun: "9",
};

function parseSpokenDigits(text) {
  const words = text.toLowerCase().split(/[\s,.-]+/).filter(Boolean);
  let digits = "";
  for (const word of words) {
    const clean = word.replace(/[^a-zäöüß0-9]/g, "");
    if (/^\d+$/.test(clean)) { digits += clean; continue; }
    const mapped = SPOKEN_DIGIT_WORDS[clean];
    if (mapped) digits += mapped;
  }
  return digits.length >= 5 ? digits : "";
}

function agentAskedForPhone(text) {
  return /rückrufnummer|rueckrufnummer|telefonnummer|unter der sie erreichbar|nummer geben|nummer nennen|wie lautet ihre/i.test(text);
}

function extractPhone(lines) {
  for (const line of lines) {
    if (line.role !== "agent") continue;
    if (/nummer.*notiert/i.test(line.content)) {
      const spoken = parseSpokenDigits(line.content);
      if (spoken) return spoken;
    }
  }
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].role !== "user") continue;
    const previous = lines[i - 1]?.content ?? "";
    const prev2 = lines[i - 2]?.content ?? "";
    if (!agentAskedForPhone(previous) && !agentAskedForPhone(prev2)) continue;
    const digits = lines[i].content.replace(/[^\d]/g, "");
    if (digits.length >= 5) return digits;
  }
  return "";
}

function extractIssue(userLines, lines) {
  for (const line of userLines) {
    if (isRefusalLine(line)) continue;
    if (/fragen an.*anwalt|fragen an.*kanzlei|paar fragen an/i.test(line.toLowerCase())) {
      return "Fragen an einen Anwalt; Details vom Mandanten nicht genannt";
    }
  }
  for (const line of lines) {
    if (line.role !== "agent") continue;
    const s = line.content.toLowerCase();
    if (/nehme auf.*fragen an (?:einen? )?anwalt/i.test(s)) {
      return "Fragen an einen Anwalt; Details vom Mandanten nicht genannt";
    }
    if (/nehme auf.*fragen an die kanzlei/i.test(s)) {
      return "Fragen an die Kanzlei; Details vom Mandanten nicht genannt";
    }
  }
  return "Fragen an einen Anwalt; Details vom Mandanten nicht genannt";
}

function summarize(issue, matterType) {
  return `${issue.replace(/[.!?]+$/g, "")}. Rechtsgebiet: ${matterType}. Rückruf durch die Kanzlei erforderlich.`;
}

async function main() {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: "calls!A:ZZ",
  });
  const rows = res.data.values ?? [];
  const objs = rowsToObjects(rows);
  const idx = objs.findIndex((r) => r.call_id === targetCallId);
  if (idx < 0) {
    console.error(`Call not found: ${targetCallId}`);
    process.exit(1);
  }

  const row = objs[idx];
  const lines = parseTranscriptText(row.transcript || "");
  const userLines = lines.filter((l) => l.role === "user").map((l) => l.content);
  const clientName = extractClientName(lines);
  const phone = extractPhone(lines);
  const issue = extractIssue(userLines, lines);
  const matterType = row.matter_type || "Mandantenanfrage";

  let meta = {};
  try {
    meta = JSON.parse(row.metadata_json || "{}");
  } catch {
    meta = {};
  }

  const updatedMeta = {
    ...meta,
    client_name: clientName,
    phone,
    issue,
    matter_type: matterType,
  };

  const updated = {
    ...row,
    client_name: clientName,
    from_number: phone || row.from_number,
    outcome: summarize(issue, matterType),
    metadata_json: JSON.stringify(updatedMeta),
  };

  const sheetRow = idx + 2;
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `calls!A${sheetRow}:L${sheetRow}`,
    valueInputOption: "RAW",
    requestBody: { values: [objectToRow(updated)] },
  });

  console.log(JSON.stringify({ call_id: targetCallId, clientName, phone, issue, sheetRow }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
