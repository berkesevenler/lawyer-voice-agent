const PRIVACY_POINTS = [
  "Verarbeitung ausschließlich auf deutschen Servern",
  "Externe Dienste werden nur mit EU-Residency-Modus eingesetzt – d. h. Daten verlassen die EU zu keinem Zeitpunkt",
  "Besonders sensible Mandantendaten können durch den Agenten automatisch erkannt und ausgeblendet werden, bevor sie weiterverarbeitet werden",
  "Das System ist DSGVO-konform ausgelegt",
];

export default function DatenschutzPage() {
  return (
    <div className="mx-auto max-w-lg space-y-10">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-gray-900">Datenschutz</h1>
        <p className="mt-1 text-sm text-gray-500">Transparenz und Sicherheit für Mandantendaten</p>
      </div>

      <section>
        <h2 className="text-sm font-medium text-gray-900">Konkret</h2>
        <ul className="mt-4 space-y-3">
          {PRIVACY_POINTS.map((point) => (
            <li key={point} className="flex gap-3 text-sm leading-relaxed text-gray-600">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gray-400" />
              {point}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-sm font-medium text-gray-900">Verarbeitete Daten</h2>
        <p className="mt-3 text-sm leading-relaxed text-gray-500">
          Bei eingehenden Anrufen werden Gesprächsinhalte transkribiert und gespeichert — Telefonnummer,
          Name, Zusammenfassung und Transkript. Die Daten dienen der Bearbeitung von Mandantenanfragen.
        </p>
      </section>

      <section>
        <h2 className="text-sm font-medium text-gray-900">Ihre Kontrolle</h2>
        <p className="mt-3 text-sm leading-relaxed text-gray-500">
          Sie bestimmen über Einstellungen, wann der Assistent aktiv ist. Rückruf-Entscheidungen trifft
          ausschließlich Ihr Team.
        </p>
      </section>
    </div>
  );
}
