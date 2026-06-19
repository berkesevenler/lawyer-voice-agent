import { randomUUID } from "crypto";

export function utcTodayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function mondayUTCOfWeekContaining(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const wd = dt.getUTCDay();
  const diff = (wd + 6) % 7;
  dt.setUTCDate(dt.getUTCDate() - diff);
  return dt.toISOString().slice(0, 10);
}

export function addDaysUTC(dateStr, delta) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const t = Date.UTC(y, (m || 1) - 1, (d || 1) + delta);
  return new Date(t).toISOString().slice(0, 10);
}

function hoursAgoISO(hours) {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function callRow({
  from,
  hoursAgo,
  durationMs,
  outcome,
  transcript,
  clientName,
  matterType,
  status = "pending",
  meta,
}) {
  return [
    randomUUID(),
    from,
    "+49891234567",
    "inbound",
    hoursAgoISO(hoursAgo),
    String(durationMs),
    outcome,
    transcript,
    JSON.stringify({
      source: "seed_professional_demo",
      client_name: clientName,
      phone: from,
      matter_type: matterType,
      datenschutz_einwilligung: "zugestimmt",
      ...meta,
    }),
    clientName,
    matterType,
    status,
  ];
}

/** Fresh, professional demo rows for the legal voice-agent platform. */
export function buildDemoDataset() {
  const today = utcTodayISO();
  const monThis = mondayUTCOfWeekContaining(today);
  const monNext = addDaysUTC(monThis, 7);

  const patients = [
    ["+491701234567", "Thomas Berger", "thomas.berger@example.de", "de", "1978-04-15", today, "12", "Mandant Arbeitsrecht"],
    ["+491762345678", "Sabine Hoffmann", "sabine.hoffmann@example.de", "de", "1985-09-22", today, "12", "Mandantin Mietrecht"],
    ["+491633445566", "Mehmet Yildiz", "", "de", "1990-01-08", today, "6", "Mandant Verkehrsrecht"],
    ["+4915110000004", "Claudia Richter", "c.richter@example.de", "de", "1972-11-30", monThis, "12", "Mandantin Erbrecht"],
    ["+4915110000005", "Jonas Klein", "jonas.klein@example.de", "de", "1994-03-18", monNext, "12", "Mandant Vertragsrecht"],
    ["+4915110000006", "Derya Kaya", "", "de", "1988-07-11", monNext, "12", "Mandantin Familienrecht"],
    ["+4915110000007", "Anika Neumann", "anika.neumann@example.de", "de", "1996-02-02", monNext, "12", "Mandantin Prüfungsrecht"],
    ["+4915110000008", "Peter Schmitt", "", "de", "1969-10-09", today, "12", "Allgemeine Anfrage"],
  ];

  const appointments = [
    [randomUUID(), "Thomas Berger", "+491701234567", today, "09:00", "Erstberatung Arbeitsrecht", "60", "booked", "Kündigungsschutzfrist prüfen", "FALSE", "FALSE", "1978-04-15"],
    [randomUUID(), "Sabine Hoffmann", "+491762345678", addDaysUTC(today, 1), "11:00", "Erstberatung Mietrecht", "45", "booked", "Nebenkostenabrechnung", "FALSE", "FALSE", "1985-09-22"],
    [randomUUID(), "Mehmet Yildiz", "+491633445566", addDaysUTC(today, 2), "14:30", "Erstberatung Verkehrsrecht", "45", "booked", "Versicherung zahlt nicht", "FALSE", "FALSE", "1990-01-08"],
    [randomUUID(), "Claudia Richter", "+4915110000004", addDaysUTC(today, 3), "10:00", "Erstberatung Erbrecht", "60", "booked", "Testament der Mutter", "FALSE", "FALSE", "1972-11-30"],
    [randomUUID(), "Derya Kaya", "+4915110000006", addDaysUTC(today, 4), "15:30", "Erstberatung Familienrecht", "60", "booked", "Unterhalt und Umgang", "FALSE", "FALSE", "1988-07-11"],
    [randomUUID(), "Anika Neumann", "+4915110000007", monNext, "09:30", "Erstberatung Prüfungsrecht", "45", "booked", "Nicht bestandene Klausur", "FALSE", "FALSE", "1996-02-02"],
    [randomUUID(), "Jonas Klein", "+4915110000005", addDaysUTC(monNext, 2), "13:00", "Erstberatung Vertragsrecht", "45", "booked", "Dienstleistervertrag", "FALSE", "FALSE", "1994-03-18"],
  ];

  const prices = [
    ["Erstberatung", "190", "30", "FALSE", "Basis-Erstberatung, rechtsgebietsabhängig"],
    ["Erstberatung Arbeitsrecht", "250", "60", "FALSE", "Kündigungsschutz, Abmahnung, Arbeitsvertrag"],
    ["Erstberatung Mietrecht", "220", "45", "FALSE", "Miete, Nebenkosten, Kündigung"],
    ["Erstberatung Verkehrsrecht", "220", "45", "FALSE", "Unfall, Bußgeld, Versicherung"],
    ["Erstberatung Erbrecht", "280", "60", "FALSE", "Testament, Pflichtteil, Erbengemeinschaft"],
    ["Erstberatung Familienrecht", "260", "60", "FALSE", "Unterhalt, Umgang, Scheidung"],
    ["Erstberatung Prüfungsrecht", "240", "45", "FALSE", "Klausur, Widerspruch, Hochschule"],
    ["Folgeberatung", "180", "30", "FALSE", "Abrechnung nach Vereinbarung/RVG"],
  ];

  const faqs = [
    ["Wann ist die Kanzlei erreichbar?", "Montag bis Freitag 8 bis 18 Uhr. Der digitale Empfang nimmt Anliegen auch außerhalb dieser Zeiten strukturiert auf.", "de", "hours"],
    ["Gibt der digitale Empfang Rechtsberatung?", "Nein. Er nimmt Anliegen, Kontaktdaten, Fristen und Dringlichkeit auf. Die rechtliche Bewertung erfolgt durch einen Anwalt.", "de", "legal"],
    ["Was kostet eine Erstberatung?", "Eine Erstberatung beginnt je nach Rechtsgebiet ab etwa 190 Euro. Die konkrete Einordnung erfolgt im Rückruf.", "de", "fees"],
    ["Wie schnell erfolgt ein Rückruf?", "Dringende Fristen werden priorisiert. Die Kanzlei meldet sich schnellstmöglich.", "de", "callback"],
  ];

  const calls = [
    callRow({
      from: "+491701234567",
      hoursAgo: 1.5,
      durationMs: 210000,
      clientName: "Thomas Berger",
      matterType: "Arbeitsrecht",
      status: "pending",
      outcome: "Kündigung durch Arbeitgeber. Rechtsgebiet: Arbeitsrecht. Kündigung ging gestern ein. Dringlichkeit: dringend. Rückruf durch die Kanzlei erforderlich.",
      transcript: "user: Ich wurde gestern gekündigt.\nagent: Das fällt unter Arbeitsrecht. Darf ich Ihren Namen aufnehmen?\nuser: Thomas Berger.\nagent: Wie lautet Ihre Rückrufnummer?\nuser: 0170 1234567.",
      meta: { issue: "Kündigung durch Arbeitgeber", urgency: "dringend", deadline: "Kündigung ging gestern ein" },
    }),
    callRow({
      from: "+491762345678",
      hoursAgo: 3,
      durationMs: 265000,
      clientName: "Sabine Hoffmann",
      matterType: "Mietrecht",
      status: "callback",
      outcome: "Streit über Nebenkostenabrechnung. Rechtsgebiet: Mietrecht. keine Frist genannt. Dringlichkeit: nicht dringend. Rückruf durch die Kanzlei erforderlich.",
      transcript: "user: Meine Vermieterin verlangt eine hohe Nachzahlung aus der Nebenkostenabrechnung.\nagent: Ich nehme das im Mietrecht auf.\nuser: Sabine Hoffmann, 0176 2345678.",
      meta: { issue: "Streit über Nebenkostenabrechnung", urgency: "nicht dringend", deadline: "keine Frist genannt" },
    }),
    callRow({
      from: "+491633445566",
      hoursAgo: 5,
      durationMs: 330000,
      clientName: "Mehmet Yildiz",
      matterType: "Verkehrsrecht",
      status: "pending",
      outcome: "Verkehrsunfall; gegnerische Versicherung zahlt nicht. Rechtsgebiet: Verkehrsrecht. genanntes Datum: 18.06.2026. Dringlichkeit: dringend. Rückruf durch die Kanzlei erforderlich.",
      transcript: "user: Ich hatte heute einen Unfall und die Versicherung zahlt nicht.\nagent: Ich nehme Verkehrsrecht auf.\nuser: Mehmet Yildiz, 0163 3445566.",
      meta: { issue: "Verkehrsunfall; gegnerische Versicherung zahlt nicht", urgency: "dringend", deadline: `genanntes Datum: ${today.split('-').reverse().join('.')}` },
    }),
    callRow({
      from: "+4915110000004",
      hoursAgo: 8,
      durationMs: 288000,
      clientName: "Claudia Richter",
      matterType: "Erbrecht",
      status: "done",
      outcome: "Fragen zum Testament der Mutter. Rechtsgebiet: Erbrecht. keine Frist genannt. Dringlichkeit: nicht dringend. Rückruf durch die Kanzlei erforderlich.",
      transcript: "user: Mein Name ist Claudia Richter. Es geht um ein Testament meiner Mutter.\nagent: Ich nehme das im Erbrecht auf.",
      meta: { issue: "Fragen zum Testament der Mutter", urgency: "nicht dringend", deadline: "keine Frist genannt" },
    }),
    callRow({
      from: "+4915110000006",
      hoursAgo: 12,
      durationMs: 355000,
      clientName: "Derya Kaya",
      matterType: "Familienrecht",
      status: "pending",
      outcome: "Unterhaltsfragen nach Trennung. Rechtsgebiet: Familienrecht. keine Frist genannt. Dringlichkeit: dringend. Rückruf durch die Kanzlei erforderlich.",
      transcript: "user: Es geht um Unterhalt nach der Trennung.\nagent: Das fällt unter Familienrecht.\nuser: Derya Kaya, 0151 10000006.",
      meta: { issue: "Unterhaltsfragen nach Trennung", urgency: "dringend", deadline: "keine Frist genannt" },
    }),
    callRow({
      from: "+4915110000007",
      hoursAgo: 24,
      durationMs: 248000,
      clientName: "Anika Neumann",
      matterType: "Prüfungsrecht",
      status: "callback",
      outcome: "Widerspruch gegen nicht bestandene Klausur. Rechtsgebiet: Prüfungsrecht. Frist läuft nächste Woche Mittwoch. Dringlichkeit: dringend. Rückruf durch die Kanzlei erforderlich.",
      transcript: "user: Ich habe eine Klausur nicht bestanden und will Widerspruch einlegen. Die Frist ist nächste Woche Mittwoch.\nagent: Ich nehme Prüfungsrecht auf.\nuser: Anika Neumann, 0151 10000007.",
      meta: { issue: "Widerspruch gegen nicht bestandene Klausur", urgency: "dringend", deadline: "Frist läuft nächste Woche Mittwoch" },
    }),
    callRow({
      from: "+4915110000005",
      hoursAgo: 30,
      durationMs: 226000,
      clientName: "Jonas Klein",
      matterType: "Vertragsrecht",
      status: "pending",
      outcome: "Kündigung eines Dienstleistervertrags. Rechtsgebiet: Vertragsrecht. keine Frist genannt. Dringlichkeit: nicht dringend. Rückruf durch die Kanzlei erforderlich.",
      transcript: "user: Ein Dienstleister hat meinen Vertrag gekündigt.\nagent: Ich nehme Vertragsrecht auf.\nuser: Jonas Klein, 0151 10000005.",
      meta: { issue: "Kündigung eines Dienstleistervertrags", urgency: "nicht dringend", deadline: "keine Frist genannt" },
    }),
    callRow({
      from: "+4915110000008",
      hoursAgo: 36,
      durationMs: 155000,
      clientName: "Peter Schmitt",
      matterType: "Allgemeine Anfrage",
      status: "no_callback",
      outcome: "Kostenfrage zur Erstberatung. Rechtsgebiet: Allgemeine Anfrage. Rückruf durch die Kanzlei nicht erforderlich.",
      transcript: "user: Was kostet eine Erstberatung?\nagent: Eine Erstberatung beginnt je nach Rechtsgebiet ab etwa 190 Euro.\nuser: Danke, kein Rückruf nötig.",
      meta: { issue: "Kostenfrage zur Erstberatung", urgency: "", deadline: "", cost_question: "true" },
    }),
    callRow({
      from: "+4915122233344",
      hoursAgo: 42,
      durationMs: 312000,
      clientName: "Mina Özdemir",
      matterType: "Arbeitsrecht",
      status: "pending",
      outcome: "Arbeitsrechtliche Fragen wegen Todesfall in der Firma. Rechtsgebiet: Arbeitsrecht. keine Frist genannt. Dringlichkeit: sehr dringend. Rückruf durch die Kanzlei erforderlich.",
      transcript: "user: Es geht um Arbeitsrecht, in meiner Firma ist jemand getötet worden.\nagent: Ich nehme das auf. Können Sie Ihren Namen buchstabieren?\nuser: Mina Özdemir, 0151 22233344.",
      meta: { issue: "Arbeitsrechtliche Fragen wegen Todesfall in der Firma", urgency: "sehr dringend", deadline: "keine Frist genannt" },
    }),
    callRow({
      from: "+4915799988877",
      hoursAgo: 50,
      durationMs: 198000,
      clientName: "Unbekannt",
      matterType: "Mandantenanfrage",
      status: "pending",
      outcome: "Fragen an einen Anwalt; Details nicht genannt. Rechtsgebiet: Mandantenanfrage. Rückruf durch die Kanzlei erforderlich.",
      transcript: "user: Ich habe ein paar Fragen an einen Anwalt, möchte Details aber erst im Rückruf nennen.\nagent: Ich nehme das auf und bitte um Kontaktdaten.",
      meta: { issue: "Fragen an einen Anwalt; Details nicht genannt", urgency: "", deadline: "" },
    }),
  ];

  return { patients, appointments, prices, faqs, calls };
}
