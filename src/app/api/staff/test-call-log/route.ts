import { appendRow, objectToRow } from "@/lib/sheets";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

type TranscriptLine = { role?: string; content?: string };

function isTranscriptNoiseContent(content: string): boolean {
  const normalized = content
    .trim()
    .toLowerCase()
    .replace(/[.!?]+$/g, "");
  return (
    !normalized ||
    normalized === "..." ||
    normalized === "…" ||
    normalized === "[silence]" ||
    normalized === "anruf beendet" ||
    normalized === "call ended"
  );
}

function normalizeTranscriptLines(lines: TranscriptLine[]): { role: "agent" | "user"; content: string }[] {
  return lines
    .map((line) => ({
      role: line.role === "user" ? ("user" as const) : ("agent" as const),
      content: typeof line.content === "string" ? line.content.trim() : "",
    }))
    .filter((line) => !isTranscriptNoiseContent(line.content));
}

const NAME_STOP_WORDS = new Set([
  "dass",
  "das",
  "der",
  "die",
  "den",
  "dem",
  "des",
  "ein",
  "eine",
  "einen",
  "einem",
  "einer",
  "sie",
  "ich",
  "wir",
  "ihr",
  "mir",
  "mich",
  "will",
  "wollen",
  "nicht",
  "name",
  "sagen",
  "fragen",
  "anwalt",
  "kanzlei",
  "mandant",
  "kunde",
  "student",
  "noch",
  "gern",
  "bitte",
  "danke",
  "hallo",
  "natürlich",
  "natuerlich",
  "haben",
  "also",
  "wenn",
]);

function isBadNameCandidate(name: string): boolean {
  const s = name.trim().toLowerCase();
  const parts = s.split(/\s+/).filter(Boolean);
  if (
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
  ) {
    return true;
  }
  return false;
}

function capitalizeNamePart(part: string): string {
  const clean = part.replace(/[^a-zäöüßA-ZÄÖÜ-]/g, "").trim();
  if (!clean) return "";
  if (clean.includes("-")) {
    return clean
      .split("-")
      .filter(Boolean)
      .map((piece) => piece.charAt(0).toUpperCase() + piece.slice(1).toLowerCase())
      .join("");
  }
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

function normalizeNameCandidate(name: string): string {
  return name
    .replace(/[.,;:!?]+$/g, "")
    .trim()
    .split(/\s+/)
    .map(capitalizeNamePart)
    .filter(Boolean)
    .join(" ");
}

function isLikelyNameToken(word: string): boolean {
  return /^[a-zäöüßA-ZÄÖÜ][a-zäöüß-]*$/i.test(word.trim());
}

function isRefusalLine(line: string): boolean {
  const s = line.trim().toLowerCase();
  return /will ich nich|will ich nicht|möchte ich nicht|moechte ich nicht|nicht sagen|keine angabe|sag ich nicht|darüber nicht|daruber nicht/i.test(
    s,
  );
}

function isNoiseAnswer(line: string): boolean {
  const s = line.trim().toLowerCase();
  return (
    !s ||
    s === "ja" ||
    s === "ja natürlich" ||
    s === "ja natuerlich" ||
    s === "nee" ||
    s === "nein" ||
    s === "genau" ||
    s === "danke" ||
    s === "hallo" ||
    s === "ok" ||
    s === "okay" ||
    s === "alles klar" ||
    /\d/.test(s) ||
    isRefusalLine(s) ||
    /^(es geht um|ich hab|äh|ähm)/i.test(s)
  );
}

function nameFromBareAnswer(line: string): string {
  const cleaned = cleanSentence(line).replace(/[.,;:!?]+$/g, "").trim();
  if (isNoiseAnswer(cleaned)) return "";
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 4) return "";
  if (!words.every(isLikelyNameToken)) return "";
  return normalizeNameCandidate(words.join(" "));
}

function explicitNameFromUserLine(line: string): string {
  const cleaned = cleanSentence(line).replace(/[.;:!?]+$/g, "").trim();
  const patterns = [
    /\bmein\s+name\s+ist\s+([a-zäöüßA-ZÄÖÜ][a-zäöüß-]+\s+[a-zäöüßA-ZÄÖÜ][a-zäöüß-]+)(?:\s*,?\s+nicht\b|$)/i,
    /\bich\s+heiße\s+([a-zäöüßA-ZÄÖÜ][a-zäöüß-]+\s+[a-zäöüßA-ZÄÖÜ][a-zäöüß-]+)(?:\s*,?\s+nicht\b|$)/i,
    /\bich\s+heisse\s+([a-zäöüßA-ZÄÖÜ][a-zäöüß-]+\s+[a-zäöüßA-ZÄÖÜ][a-zäöüß-]+)(?:\s*,?\s+nicht\b|$)/i,
    /\b(?:es|das)\s+ist\s+([a-zäöüßA-ZÄÖÜ][a-zäöüß-]+\s+[a-zäöüßA-ZÄÖÜ][a-zäöüß-]+)(?:\s*,?\s+nicht\b|$)/i,
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(cleaned);
    const candidate = match?.[1] ? normalizeNameCandidate(match[1]) : "";
    if (candidate && !isBadNameCandidate(candidate)) return candidate;
  }
  return "";
}

const LETTER_WORDS: Record<string, string> = {
  a: "a",
  b: "b",
  be: "b",
  c: "c",
  ce: "c",
  d: "d",
  de: "d",
  e: "e",
  f: "f",
  ef: "f",
  g: "g",
  ge: "g",
  h: "h",
  ha: "h",
  i: "i",
  j: "j",
  jot: "j",
  k: "k",
  ka: "k",
  l: "l",
  el: "l",
  m: "m",
  em: "m",
  n: "n",
  en: "n",
  o: "o",
  p: "p",
  pe: "p",
  q: "q",
  ku: "q",
  r: "r",
  er: "r",
  s: "s",
  es: "s",
  t: "t",
  te: "t",
  u: "u",
  v: "v",
  vau: "v",
  fau: "v",
  w: "w",
  we: "w",
  x: "x",
  ix: "x",
  y: "y",
  ypsilon: "y",
  z: "z",
  zett: "z",
};

function spelledNameFromUserLine(line: string): string {
  const hasSpellingCue =
    /buchstab|geschrieben|schreibt man|schreibweise|wie\s+[a-zäöüß]+/i.test(line) ||
    /\b[A-ZÄÖÜ](?:\s+[A-ZÄÖÜ]){2,}\b/.test(line);
  if (!hasSpellingCue) return "";

  const prepared = cleanSentence(line)
    .replace(/\b[A-ZÄÖÜa-zäöüß]\s+wie\s+[A-ZÄÖÜa-zäöüß-]+/g, (match) => match.slice(0, 1))
    .replace(/\b(ich\s+buchstabiere|buchstabiert|buchstabieren|geschrieben|schreibt\s+man|schreibweise|mein\s+name\s+ist|der\s+name\s+ist|es\s+ist|nein|nee|nicht|sondern)\b/gi, " ")
    .replace(/[.,;:!?/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const rawParts = prepared.split(/\s+(?:und|nachname|vorname)\s+/i);
  const parts: string[] = [];

  for (const rawPart of rawParts) {
    const tokens = rawPart.split(/\s+/).filter(Boolean);
    let spelled = "";
    const normalWords: string[] = [];

    for (const token of tokens) {
      const clean = token.replace(/[^a-zäöüßA-ZÄÖÜ-]/g, "");
      if (!clean) continue;
      const lower = clean.toLowerCase();
      const letter = clean.length === 1 ? clean.toLowerCase() : LETTER_WORDS[lower];
      if (letter) {
        spelled += letter;
      } else if (isLikelyNameToken(clean) && !NAME_STOP_WORDS.has(lower)) {
        normalWords.push(clean);
      }
    }

    if (spelled.length >= 2) parts.push(capitalizeNamePart(spelled));
    parts.push(...normalWords.map(capitalizeNamePart));
  }

  const candidate = parts.filter(Boolean).slice(0, 4).join(" ");
  return candidate && !isBadNameCandidate(candidate) ? candidate : "";
}

function nameFromCorrectionAnswer(line: string): string {
  const cleaned = cleanSentence(line)
    .replace(/[.,;:!?]+$/g, "")
    .replace(/\b(nein|nee|no|nicht|falsch|das ist falsch|es ist|ich heiße|ich heisse|mein name ist|sondern)\b/gi, " ")
    .replace(/^[\s,.;:!-]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return nameFromBareAnswer(cleaned);
}

type NameCandidate = { name: string; priority: number };

function extractNameCandidatesFromAgentLine(line: string): NameCandidate[] {
  const candidates: NameCandidate[] = [];
  const isGoodbyeLine = /vielen dank|auf wiederhören|auf wiedersehen|melde sich schnellstmöglich/i.test(line);
  const patterns: Array<{ regex: RegExp; priority: number }> = [
    {
      regex: /habe ich richtig verstanden[:\s]+([A-ZÄÖÜ][a-zäöüß-]+(?:\s+[A-ZÄÖÜ][a-zäöüß-]+)+)/i,
      priority: 100,
    },
  ];
  if (!isGoodbyeLine) {
    patterns.push(
      { regex: /\b(?:Herr|Frau)\s+([A-ZÄÖÜ][a-zäöüß-]+\s+[A-ZÄÖÜ][a-zäöüß-]+)/, priority: 95 },
      {
        regex: /nehme auf:.*?\b(?:Herr|Frau)\s+([A-ZÄÖÜ][a-zäöüß-]+\s+[A-ZÄÖÜ][a-zäöüß-]+)/i,
        priority: 90,
      },
    );
  }
  for (const { regex, priority } of patterns) {
    const match = regex.exec(line);
    const candidate = match?.[1] ? normalizeNameCandidate(match[1]) : "";
    if (candidate && !isBadNameCandidate(candidate)) candidates.push({ name: candidate, priority });
  }
  return candidates;
}

function agentAskedForName(text: string): boolean {
  return /vor-?\s*und\s*nachnamen|vollständigen namen|vollen namen|namen nennen|wie ist ihr name|ihr name/i.test(
    text,
  );
}

function agentConfirmedName(text: string): boolean {
  return /habe ich richtig verstanden/i.test(text);
}

function pickBestNameCandidate(candidates: NameCandidate[]): string {
  const valid = candidates.filter((c) => c.name && !isBadNameCandidate(c.name));
  if (!valid.length) return "";
  valid.sort((a, b) => b.priority - a.priority);
  return valid[0]?.name ?? "";
}

function extractClientName(lines: { role: "agent" | "user"; content: string }[]): string {
  const userLines = lines.filter((line) => line.role === "user").map((line) => line.content);
  let firstName = "";
  let lastName = "";
  const nameCandidates: NameCandidate[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]?.content ?? "";
    const role = lines[i]?.role;

    if (role === "agent") {
      nameCandidates.push(...extractNameCandidatesFromAgentLine(line));
    }

    const firstMatch = line.match(/\bvorname\s+(?:ist|is|heißt|heisst)\s+([a-zäöüßA-ZÄÖÜ][a-zäöüß-]+)/i);
    const lastMatch = line.match(/\bnachname\s+(?:ist|is|heißt|heisst)\s+([a-zäöüßA-ZÄÖÜ][a-zäöüß-]*(?:-[a-zäöüß]+)*)/i);
    if (firstMatch?.[1]) firstName = capitalizeNamePart(firstMatch[1]);
    if (lastMatch?.[1]) lastName = capitalizeNamePart(lastMatch[1]);

    const correctionMatch = line.match(/([A-ZÄÖÜ][a-zäöüß]+(?:-[a-zäöüß]+)+).*?\bnicht\s+([A-ZÄÖÜ][a-zäöüß]+)/i);
    if (correctionMatch?.[1]) lastName = capitalizeNamePart(correctionMatch[1]);

    if (role === "user") {
      const previous = lines[i - 1]?.content ?? "";
      const prev2 = lines[i - 2]?.content ?? "";
      const explicitName = explicitNameFromUserLine(line);
      if (explicitName) {
        nameCandidates.push({ name: explicitName, priority: /\bnicht\b/i.test(line) ? 125 : 110 });
      }
      const spelledName = spelledNameFromUserLine(line);
      if (spelledName) {
        nameCandidates.push({ name: spelledName, priority: 130 });
      }

      if (agentConfirmedName(previous) && /\b(nein|nee|nicht|falsch|no)\b/i.test(line)) {
        const correctedName = nameFromCorrectionAnswer(line);
        if (correctedName && !isBadNameCandidate(correctedName)) {
          nameCandidates.push({ name: correctedName, priority: 120 });
        }
      }

      if (agentAskedForName(previous) || agentAskedForName(prev2)) {
        const candidate = nameFromBareAnswer(line);
        if (candidate && !isBadNameCandidate(candidate)) {
          nameCandidates.push({ name: candidate, priority: 85 });
        }
      }

      const correctionOnly = line.match(
        /(?:mein\s+)?nachname\s+(?:ist|is)\s+([a-zäöüßA-ZÄÖÜ][a-zäöüß-]+(?:\s+[a-zäöüßA-ZÄÖÜ][a-zäöüß-]+)?)/i,
      );
      if (correctionOnly?.[1]) {
        const corrected = normalizeNameCandidate(
          firstName ? `${firstName} ${correctionOnly[1]}` : correctionOnly[1],
        );
        if (corrected && !isBadNameCandidate(corrected)) {
          nameCandidates.push({ name: corrected, priority: 88 });
        }
      }
    }
  }

  const rankedName = pickBestNameCandidate(nameCandidates);
  if (rankedName) return rankedName;

  const explicitName = `${firstName} ${lastName}`.trim();
  if (firstName && lastName && !isBadNameCandidate(explicitName)) return explicitName;

  const patterns = [
    /(?:mein name ist|ich heiße|ich heisse|hier ist)\s+([a-zäöüßA-ZÄÖÜ][a-zäöüß]+(?:\s+[a-zäöüßA-ZÄÖÜ][a-zäöüß]+){0,2})/i,
    /(?:ich bin)\s+([a-zäöüßA-ZÄÖÜ][a-zäöüß]+\s+[a-zäöüßA-ZÄÖÜ][a-zäöüß]+)/i,
    /([a-zäöüßA-ZÄÖÜ][a-zäöüß]+\s+[a-zäöüßA-ZÄÖÜ][a-zäöüß]+)\s+(?:ist mein name|ist der name)/i,
  ];
  for (const line of userLines) {
    for (const pattern of patterns) {
      const match = pattern.exec(line);
      const candidate = match?.[1] ? normalizeNameCandidate(match[1]) : "";
      if (candidate && !isBadNameCandidate(candidate)) return candidate;
    }
  }

  return "";
}

const SPOKEN_DIGIT_WORDS: Record<string, string> = {
  null: "0",
  zero: "0",
  o: "0",
  eins: "1",
  zwei: "2",
  drei: "3",
  vier: "4",
  fünf: "5",
  funf: "5",
  sechs: "6",
  sieben: "7",
  acht: "8",
  neun: "9",
};

function parseSpokenDigits(text: string): string {
  const multiplier: Record<string, number> = {
    ein: 1,
    einmal: 1,
    zwei: 2,
    zweimal: 2,
    drei: 3,
    dreimal: 3,
    vier: 4,
    viermal: 4,
    fünf: 5,
    fuenf: 5,
    funf: 5,
    fünfmal: 5,
    fuenfmal: 5,
    funfmal: 5,
    sechs: 6,
    sechsmal: 6,
    sieben: 7,
    siebenmal: 7,
    acht: 8,
    achtmal: 8,
    neun: 9,
    neunmal: 9,
  };
  const words = text.toLowerCase().split(/[\s,.-]+/).filter(Boolean);
  let digits = "";
  for (let i = 0; i < words.length; i++) {
    const word = words[i] ?? "";
    const clean = word.replace(/[^a-zäöüß0-9]/g, "");
    const next = (words[i + 1] ?? "").replace(/[^a-zäöüß0-9]/g, "");
    const next2 = (words[i + 2] ?? "").replace(/[^a-zäöüß0-9]/g, "");
    const next3 = (words[i + 3] ?? "").replace(/[^a-zäöüß0-9]/g, "");
    const repeatCount = multiplier[clean];
    const repeatedToken = next === "mal" ? (next2 === "die" || next2 === "der" ? next3 : next2) : next;
    const repeated =
      repeatCount && (next === "mal" || clean.endsWith("mal"))
        ? SPOKEN_DIGIT_WORDS[repeatedToken] ?? (/^\d$/.test(repeatedToken) ? repeatedToken : "")
        : "";
    if (repeatCount && repeated) {
      digits += repeated.repeat(repeatCount);
      i += next === "mal" ? (next2 === "die" || next2 === "der" ? 3 : 2) : 1;
      continue;
    }
    if (/^\d+$/.test(clean)) {
      digits += clean;
      continue;
    }
    const mapped = SPOKEN_DIGIT_WORDS[clean];
    if (mapped) digits += mapped;
  }
  return digits.length >= 6 ? digits : "";
}

function agentAskedForPhone(text: string): boolean {
  return /rückrufnummer|rueckrufnummer|telefonnummer|unter der sie erreichbar|nummer geben|nummer nennen|wie lautet ihre/i.test(
    text,
  );
}

function extractPhone(lines: { role: "agent" | "user"; content: string }[]): string {
  for (const line of lines) {
    if (line.role !== "agent") continue;
    if (/nummer.*notiert/i.test(line.content)) {
      const spoken = parseSpokenDigits(line.content);
      if (spoken) return spoken;
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const current = lines[i];
    if (current?.role !== "user") continue;
    const previous = lines[i - 1]?.content ?? "";
    const prev2 = lines[i - 2]?.content ?? "";
    if (!agentAskedForPhone(previous) && !agentAskedForPhone(prev2)) continue;
    const digits = current.content.replace(/[^\d]/g, "");
    if (digits.length >= 6) return digits;
  }

  const userLines = lines.filter((line) => line.role === "user").map((line) => line.content);
  for (const line of userLines) {
    const match = line.match(/(?:\+49|0049|0)[\d\s()/.-]{6,}/);
    if (!match) continue;
    const phone = match[0].replace(/[^\d+]/g, "");
    if (phone.length >= 6) return phone;
  }

  for (const line of userLines) {
    const digits = line.replace(/[^\d]/g, "");
    if (digits.length >= 7) return digits;
  }

  return "Browser-Test";
}

function cleanSentence(line: string): string {
  return line
    .replace(/\bäh+\b/gi, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([.,!?])/g, "$1")
    .trim();
}

function sentence(value: string): string {
  const clean = value.replace(/[.!?]+$/g, "").trim();
  return clean ? `${clean}.` : "";
}

function uniqueSentences(value: string): string[] {
  const seen = new Set<string>();
  return value
    .replace(/\b[\p{L}]{1,6}-\s*/gu, "")
    .split(/[.!?]+/)
    .map((part) => cleanSentence(part))
    .filter(Boolean)
    .filter((part) => {
      const key = part.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function guessMatterType(userLines: string[]): string {
  const s = userLines.join(" ").toLowerCase();
  if (s.includes("kündigung") || s.includes("arbeitgeber") || s.includes("arbeitsrecht")) return "Arbeitsrecht";
  if (s.includes("miete") || s.includes("vermieter") || s.includes("nebenkosten")) return "Mietrecht";
  if (s.includes("scheidung") || s.includes("unterhalt") || s.includes("sorgerecht") || s.includes("frau") || s.includes("kinder") || s.includes("familie")) return "Familienrecht";
  if (s.includes("klausur") || s.includes("prüfung") || s.includes("pruefung") || s.includes("uni") || s.includes("hochschule")) {
    return "Prüfungsrecht";
  }
  if (s.includes("testament") || s.includes("erbe")) return "Erbrecht";
  if (s.includes("unfall") || s.includes("versicherung") || s.includes("verkehr")) return "Verkehrsrecht";
  if (s.includes("vertrag")) return "Vertragsrecht";
  if (/straf|geklaut|gestohlen|diebstahl|ladendiebstahl|betrug|körperverletzung|koerperverletzung|anzeige|polizei/.test(s)) {
    return "Strafrecht";
  }
  return "Mandantenanfrage";
}

function isUrgencyOnlyLine(line: string): boolean {
  const s = cleanSentence(line).toLowerCase();
  return /^(sehr\s+dringend|dringend|nicht\s+dringend|nicht\s+so\s+dringend|schnellstmöglich|so\s+schnell\s+wie\s+möglich)$/.test(
    s,
  );
}

function isSubstantiveUserLine(line: string): boolean {
  const s = line.toLowerCase();
  if (s.length < 8) return false;
  if (isRefusalLine(s)) return false;
  if (isUrgencyOnlyLine(s)) return false;
  if (s.includes("ich hab ein paar fragen") || s.includes("ich habe ein paar fragen") || s.includes("ein paar fragen")) return false;
  if (s.includes("kannst du mich hören") || s.includes("hallo?")) return false;
  if (s === "hallo" || s === "alles klar" || s === "...") return false;
  return true;
}

function extractIssueFromAgentLine(line: string): string {
  const s = line.toLowerCase();
  if (/nehme auf.*fragen an (?:einen? )?anwalt/i.test(s)) {
    return "Fragen an einen Anwalt; Details vom Mandanten nicht genannt";
  }
  if (/nehme auf.*fragen an die kanzlei/i.test(s)) {
    return "Fragen an die Kanzlei; Details vom Mandanten nicht genannt";
  }
  if (/fragen im bereich\s+([a-zäöüß]+)/i.test(s)) {
    const match = /fragen im bereich\s+([a-zäöüß]+)/i.exec(line);
    const label = match?.[1] ? match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase() : "";
    if (label) return `Fragen im Bereich ${label}; Rückruf durch Anwalt gewünscht`;
  }
  return "";
}

function extractUrgency(lines: { role: "agent" | "user"; content: string }[]): string {
  const userLines = lines.filter((line) => line.role === "user").map((line) => line.content);
  const joined = userLines.join(" ").toLowerCase();
  if (joined.includes("nicht so dringend") || joined.includes("nicht dringend")) return "nicht dringend";
  if (joined.includes("schnellstmöglich") || joined.includes("so schnell")) return "schnellstmöglich";
  if (joined.includes("dringend")) return "dringend";
  for (let i = 1; i < lines.length; i++) {
    const previous = lines[i - 1]?.content.toLowerCase() ?? "";
    const current = lines[i]?.content.toLowerCase() ?? "";
    if (
      lines[i]?.role === "user" &&
      previous.match(/dringend|frist/) &&
      current.match(/\b(nein|nee|nicht|keine)\b/)
    ) {
      return "nicht dringend";
    }
  }
  return "";
}

function extractDeadline(lines: { role: "agent" | "user"; content: string }[]): string {
  const userLines = lines.filter((line) => line.role === "user").map((line) => line.content);
  const joined = userLines.join(" ").toLowerCase();
  if (joined.includes("gestern")) return "Kündigung ging gestern ein";
  if (joined.includes("heute")) return "Kündigung ging heute ein";
  const date = joined.match(/\b\d{1,2}\.\d{1,2}\.?\d{0,4}\b/);
  if (date) return `genanntes Datum: ${date[0]}`;
  if (/keine?\s+frist|keine?\s+fristen|kein\s+datum|keinen?\s+termin/i.test(joined)) {
    return "keine Frist genannt";
  }
  for (let i = 1; i < lines.length; i++) {
    const previous = lines[i - 1]?.content.toLowerCase() ?? "";
    const current = lines[i]?.content.toLowerCase() ?? "";
    if (
      lines[i]?.role === "user" &&
      /frist|datum|eingegangen|termin/i.test(previous) &&
      /\b(nein|nee|nicht|keine|kein)\b/i.test(current)
    ) {
      return "keine Frist genannt";
    }
  }
  return "";
}

function extractPrivacyConsent(lines: { role: "agent" | "user"; content: string }[]): "zugestimmt" | "abgelehnt" | "" {
  for (let i = 0; i < lines.length; i++) {
    const current = lines[i];
    if (
      current?.role !== "agent" ||
      !/ki-assistent|anrufnotiz|verarbeitet|vertraulich|einverstanden/i.test(current.content)
    ) {
      continue;
    }

    const answer = lines.slice(i + 1).find((line) => line.role === "user")?.content.toLowerCase() ?? "";
    if (/\b(ja|einverstanden|okay|ok|passt|stimme zu|zustimmen|klar|natürlich|natuerlich)\b/i.test(answer)) {
      return "zugestimmt";
    }
    if (
      /\b(nein|nee|nicht einverstanden|keine zustimmung|lehne ab|möchte ich nicht|moechte ich nicht)\b/i.test(answer)
    ) {
      return "abgelehnt";
    }
  }
  return "";
}

function extractBereichIssue(line: string): string {
  const s = line.toLowerCase();
  const bereich =
    s.match(/bereich[,\s]+(?:äh,?\s*)?(\w+)/i)?.[1] ??
    s.match(/im bereich\s+(\w+)/i)?.[1] ??
    s.match(/\b(verkehr|arbeit|miete|familie|vertrag|uni|prüfung|pruefung)\b/i)?.[1];
  if (!bereich || !/fragen|anwalt|beratung/i.test(s)) return "";
  const label = bereich.charAt(0).toUpperCase() + bereich.slice(1).toLowerCase();
  return `Fragen im Bereich ${label}; Rückruf durch Anwalt gewünscht`;
}

function extractIssue(
  userLines: string[],
  lines: { role: "agent" | "user"; content: string }[] = [],
): string {
  const joined = userLines.join(" ").toLowerCase();

  if (/\barbeitsrecht\b/i.test(joined) && /\bfirma\b/i.test(joined) && /getötet|getoetet|todesfall|gestorben|verstorben/i.test(joined)) {
    return "Arbeitsrechtliche Fragen wegen Todesfall in der Firma";
  }
  if (/\bfirma\b/i.test(joined) && /getötet|getoetet|todesfall|gestorben|verstorben/i.test(joined)) {
    return "Fragen wegen Todesfall in der Firma";
  }
  if (/geklaut|gestohlen|diebstahl|ladendiebstahl|entwendet/i.test(joined)) {
    return "möglicher strafrechtlicher Vorwurf wegen Diebstahls";
  }
  if (/betrug|betrogen/i.test(joined)) {
    return "möglicher strafrechtlicher Vorwurf wegen Betrugs";
  }
  if (/körperverletzung|koerperverletzung|geschlagen|verletzt/i.test(joined)) {
    return "möglicher strafrechtlicher Vorwurf wegen Körperverletzung";
  }

  for (const line of userLines) {
    if (isRefusalLine(line)) continue;
    const s = line.toLowerCase();
    if (/fragen an.*anwalt|fragen an.*kanzlei|paar fragen an/i.test(s)) {
      return "Fragen an einen Anwalt; Details vom Mandanten nicht genannt";
    }
  }

  for (const line of lines) {
    if (line.role !== "agent") continue;
    const fromAgent = extractIssueFromAgentLine(line.content);
    if (fromAgent) return fromAgent;
  }

  for (let i = userLines.length - 1; i >= 0; i--) {
    const line = userLines[i] ?? "";
    if (/\b(nee|nein|nicht)\b/i.test(line)) {
      const corrected = extractBereichIssue(line);
      if (corrected) return corrected;
    }
  }

  for (const line of userLines) {
    if (isRefusalLine(line)) continue;
    const bereichIssue = extractBereichIssue(line);
    if (bereichIssue) return bereichIssue;
  }

  if (joined.includes("fragen") && joined.includes("verkehr") && !joined.includes("unfall")) {
    return "Fragen im Bereich Verkehr; Rückruf durch Anwalt gewünscht";
  }

  if (joined.includes("gekündigt") || joined.includes("gekuendigt") || joined.includes("kündigung erhalten")) {
    return "Kündigung erhalten";
  }
  if (joined.includes("kündigung")) {
    return joined.match(/\barbeit|arbeitgeber|arbeitsplatz|arbeitsverhältnis|arbeitsverhaeltnis\b/i)
      ? "Kündigung im Arbeitsverhältnis"
      : "Kündigung";
  }
  if (joined.includes("anfechtung") && joined.includes("klausur")) {
    return "Anfechtung einer nicht bestandenen Klausur";
  }
  if (joined.includes("scheidung") && (joined.includes("frau") || joined.includes("kinder"))) {
    return "Scheidung; Probleme mit Frau und Kindern";
  }
  if (joined.includes("scheidung")) {
    return "Scheidung";
  }
  if (joined.includes("frau") && joined.includes("kinder")) {
    return "Probleme mit Frau und Kindern";
  }
  if (joined.includes("arbeitsvertrag an sich")) {
    return joined.includes("anwalt reden")
      ? "Arbeitsvertrag an sich; Mandant möchte Details mit einem Anwalt besprechen"
      : "Arbeitsvertrag an sich";
  }
  if (joined.includes("arbeitsvertrag")) {
    return joined.includes("anwalt reden")
      ? "Fragen zum Arbeitsvertrag; Mandant möchte Details mit einem Anwalt besprechen"
      : "Fragen zum Arbeitsvertrag";
  }
  const issuePattern =
    /kündigung|gekündigt|klausur|prüfung|pruefung|anfechtung|widerspruch|miete|unfall|vertrag|unterhalt|testament|erbe|frist|bescheid|abmahnung|straf|diebstahl|geklaut|gestohlen|betrug|körperverletzung|koerperverletzung|anzeige|polizei/i;
  const substantive =
    userLines.find((line) => !isRefusalLine(line) && issuePattern.test(line)) ??
    userLines.find(isSubstantiveUserLine);
  if (substantive) return cleanSentence(substantive);

  if (joined.includes("fragen") && (joined.includes("anwalt") || joined.includes("kanzlei"))) {
    return "Fragen an einen Anwalt; Details vom Mandanten nicht genannt";
  }

  return "Mandant hat im Browser-Test ein Anliegen geschildert.";
}

function issueSummarySentence(issue: string): string {
  const cleanIssue = issue
    .replace(/;\s*Eingang gestern/gi, "")
    .replace(/;\s*Eingang heute/gi, "")
    .trim();

  if (/^kündigung erhalten$/i.test(cleanIssue)) {
    return "Mandant meldet eine erhaltene Kündigung.";
  }
  if (/^kündigung im arbeitsverhältnis$/i.test(cleanIssue)) {
    return "Mandant meldet eine Kündigung im Arbeitsverhältnis.";
  }
  if (/^fragen an einen anwalt/i.test(cleanIssue)) {
    return "Mandant bittet um Rückruf durch einen Anwalt; Details wurden noch nicht genannt.";
  }
  if (/diebstahl|geklaut|gestohlen|entwendet/i.test(cleanIssue)) {
    return "Mandant schildert einen möglichen strafrechtlichen Vorwurf wegen Diebstahls.";
  }
  if (/betrug/i.test(cleanIssue)) {
    return "Mandant schildert einen möglichen strafrechtlichen Vorwurf wegen Betrugs.";
  }
  if (/körperverletzung|koerperverletzung/i.test(cleanIssue)) {
    return "Mandant schildert einen möglichen strafrechtlichen Vorwurf wegen Körperverletzung.";
  }

  const normalized = uniqueSentences(cleanIssue);
  return sentence(normalized[0] || cleanIssue);
}

function hasCostQuestion(userLines: string[]): boolean {
  return userLines.some((line) => /kostet|kosten|honorar|erstberatung/i.test(line));
}

function summarize(params: {
  issue: string;
  matterType: string;
  urgency: string;
  deadline: string;
  costQuestion: boolean;
}): string {
  const { issue, matterType, urgency, deadline, costQuestion } = params;
  const parts: string[] = [];

  parts.push(issueSummarySentence(issue));

  if (matterType && matterType !== "Mandantenanfrage") {
    parts.push(`Das Anliegen ist dem ${matterType} zuzuordnen.`);
  }

  if (deadline) {
    if (/keine frist/i.test(deadline)) {
      parts.push("Keine Frist oder kein konkretes Datum genannt.");
    } else {
      parts.push(sentence(deadline));
    }
  }

  if (urgency) {
    parts.push(`Dringlichkeit: ${urgency}.`);
  }
  if (costQuestion) {
    parts.push("Kostenfrage zur Erstberatung wurde angesprochen.");
  }
  parts.push("Rückruf durch die Kanzlei zur weiteren rechtlichen Einordnung erforderlich.");
  return parts.join(" ");
}

export async function POST(req: NextRequest) {
  let body: {
    call_id?: string;
    started_at?: string;
    duration_ms?: number;
    transcript?: TranscriptLine[];
  };

  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const normalizedLines = normalizeTranscriptLines(Array.isArray(body.transcript) ? body.transcript : []);
  const transcript = normalizedLines
    .map((line) => `${line.role}: ${line.content}`)
    .join("\n")
    .slice(0, 48000);

  if (!transcript) {
    return NextResponse.json({ success: true, skipped: true, reason: "No caller content to save" });
  }

  const userLines = normalizedLines.filter((line) => line.role === "user").map((line) => line.content);
  if (userLines.length === 0) {
    return NextResponse.json({ success: true, skipped: true, reason: "No caller content to save" });
  }

  const privacyConsent = extractPrivacyConsent(normalizedLines);
  const consentDeclined = privacyConsent === "abgelehnt";
  const matterType = consentDeclined ? "Datenschutz" : guessMatterType(userLines);
  const clientName = extractClientName(normalizedLines);
  const fromNumber = extractPhone(normalizedLines);
  const issue = consentDeclined
    ? "Datenschutz-Einwilligung abgelehnt; keine digitale Aufnahme des Anliegens"
    : extractIssue(userLines, normalizedLines);
  const urgency = extractUrgency(normalizedLines);
  const deadline = extractDeadline(normalizedLines);
  const costQuestion = hasCostQuestion(userLines);
  const callId = body.call_id || crypto.randomUUID();
  const startedAt = body.started_at || new Date().toISOString();
  const durationMs = Math.max(0, Math.round(Number(body.duration_ms) || 0));

  await appendRow(
    "calls",
    objectToRow("calls", {
      call_id: callId,
      from_number: fromNumber,
      to_number: "Voice AI",
      direction: "web",
      started_at: startedAt,
      duration_ms: String(durationMs),
      outcome: summarize({ issue, matterType, urgency, deadline, costQuestion }),
      transcript,
      metadata_json: JSON.stringify({
        source: "agent_test_browser",
        client_name: clientName,
        phone: fromNumber,
        issue,
        matter_type: matterType,
        urgency,
        deadline,
        datenschutz_einwilligung: privacyConsent || "nicht erkannt",
        cost_question: costQuestion ? "true" : "false",
      }),
      client_name: clientName,
      matter_type: matterType,
      callback_status: "pending",
    }),
  );

  revalidatePath("/anrufprotokolle");
  revalidatePath("/uebersicht");

  return NextResponse.json({ success: true, call_id: callId });
}
