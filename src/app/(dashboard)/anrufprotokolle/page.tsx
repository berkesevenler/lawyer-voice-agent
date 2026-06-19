import { loadCalls } from "@/lib/data-source";
import { AnrufprotokollTable } from "@/components/calls/anrufprotokoll-table";

export const dynamic = "force-dynamic";

export default async function AnrufprotokollePage() {
  const { data, source, error } = await loadCalls();
  const sorted = [...data].sort((a, b) => (b.started_at || "").localeCompare(a.started_at || ""));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Anrufprotokolle</h1>
        <p className="mt-1 text-sm text-gray-500">Übersicht aller eingehenden und ausgehenden Anrufe</p>
      </div>
      {error ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{error}</p>
      ) : null}
      {source === "demo" && !error ? (
        <p className="text-xs text-gray-400">Demo-Daten aktiv — verbinden Sie Google Sheets für Live-Daten.</p>
      ) : null}
      <AnrufprotokollTable rows={sorted} demoMode={source === "demo"} />
    </div>
  );
}
