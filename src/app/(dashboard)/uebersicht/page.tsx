import { loadCalls } from "@/lib/data-source";
import { UebersichtDashboard } from "@/components/uebersicht/uebersicht-dashboard";

export const dynamic = "force-dynamic";

export default async function UebersichtPage() {
  const { data, source, error } = await loadCalls();
  const sorted = [...data].sort((a, b) => (b.started_at || "").localeCompare(a.started_at || ""));

  return <UebersichtDashboard calls={sorted} dataSource={source} loadError={error} referenceNow={Date.now()} />;
}
