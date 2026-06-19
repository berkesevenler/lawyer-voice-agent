"use client";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="rounded-2xl border border-rose-200/80 bg-rose-50 p-8 text-rose-950 shadow-sm dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-50">
      <h2 className="text-lg font-semibold">Seite konnte nicht geladen werden</h2>
      <p className="mt-2 text-sm opacity-90">
        Das Dashboard liest Ihre Google-Tabelle. Fehlende Zugangsdaten oder falsche Tabellenköpfe führen zu diesem
        Fehler.
      </p>
      <pre className="mt-4 max-h-48 overflow-auto rounded-xl bg-white/90 p-4 text-xs text-rose-900 dark:bg-black/30 dark:text-rose-100">
        {error.message}
      </pre>
      {error.digest ? (
        <p className="mt-2 font-mono text-xs opacity-70">Digest: {error.digest}</p>
      ) : null}
      <button
        type="button"
        onClick={() => reset()}
        className="mt-6 rounded-xl bg-rose-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-800 dark:bg-rose-100 dark:text-rose-950 dark:hover:bg-white"
      >
        Erneut versuchen
      </button>
    </div>
  );
}
