import { readTab, rowsToObjects } from "@/lib/sheets";
import { TranscriptDrawer } from "./transcript-drawer";
import { richtungDe } from "@/lib/format-de";

type CallRow = {
  call_id: string;
  from_number: string;
  to_number: string;
  direction: string;
  started_at: string;
  duration_ms: string;
  outcome: string;
  transcript: string;
  metadata_json: string;
};

export default async function CallsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; date?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").toLowerCase().trim();
  const dateFilter = (sp.date ?? "").trim();

  let rows: CallRow[] = [];
  let loadError: string | undefined;
  try {
    const raw = await readTab("calls");
    rows = rowsToObjects("calls", raw) as CallRow[];
  } catch (e) {
    loadError = e instanceof Error ? e.message : "Anrufliste konnte nicht geladen werden.";
  }
  const filtered = rows.filter((r) => {
    if (q) {
      const blob = `${r.from_number} ${r.to_number} ${r.outcome} ${r.transcript}`.toLowerCase();
      if (!blob.includes(q)) return false;
    }
    if (dateFilter && r.started_at && !r.started_at.startsWith(dateFilter)) return false;
    return true;
  });
  const sorted = [...filtered].sort((a, b) => (b.started_at || "").localeCompare(a.started_at || ""));

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 text-zinc-900 dark:text-zinc-50">
      {loadError ? (
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50 p-5 text-sm text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-50">
          <p className="font-semibold">Google Tabelle nicht erreichbar</p>
          <p className="mt-2 whitespace-pre-wrap font-mono text-xs opacity-90">{loadError}</p>
        </div>
      ) : null}

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Anrufe</h1>
      </div>

      <form
        className="flex flex-col gap-3 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm sm:flex-row sm:flex-wrap sm:items-end dark:border-zinc-800 dark:bg-zinc-900"
        method="get"
      >
        <label className="flex min-w-[200px] flex-1 flex-col gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Suche
          <input
            name="q"
            defaultValue={sp.q ?? ""}
            placeholder="Nummer, Ergebnis, Transkript …"
            className="rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 py-2.5 text-sm outline-none ring-teal-500/20 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Datum
          <input
            name="date"
            type="date"
            defaultValue={sp.date ?? ""}
            className="rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 py-2.5 text-sm outline-none ring-teal-500/20 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </label>
        <button
          type="submit"
          className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
        >
          Suchen
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="border-b border-zinc-100 bg-zinc-50/90 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3">Zeit</th>
                <th className="px-4 py-3">Richtung</th>
                <th className="px-4 py-3">Von</th>
                <th className="px-4 py-3">Nach</th>
                <th className="px-4 py-3">Dauer</th>
                <th className="px-4 py-3">Ergebnis</th>
                <th className="px-4 py-3">Transkript</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-zinc-500">
                    —
                  </td>
                </tr>
              ) : (
                sorted.map((r, i) => (
                  <tr key={r.call_id || `call-${i}`} className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                      {r.started_at || "—"}
                    </td>
                    <td className="px-4 py-3">{richtungDe(r.direction)}</td>
                    <td className="px-4 py-3 font-mono text-xs">{r.from_number}</td>
                    <td className="px-4 py-3 font-mono text-xs">{r.to_number}</td>
                    <td className="px-4 py-3">
                      {r.duration_ms ? `${Math.round(parseInt(r.duration_ms, 10) / 60000)} Min` : "—"}
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 text-zinc-700 dark:text-zinc-300">{r.outcome}</td>
                    <td className="px-4 py-3">
                      <TranscriptDrawer transcript={r.transcript} callId={r.call_id} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
