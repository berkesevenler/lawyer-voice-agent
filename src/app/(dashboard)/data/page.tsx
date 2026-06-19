import { AppointmentsDataPanel } from "@/components/data/appointments-data-panel";
import { CallsPanel } from "@/components/data/calls-panel";
import { FaqsPanel } from "@/components/data/faqs-panel";
import { PatientsPanel } from "@/components/data/patients-panel";
import { PricesPanel } from "@/components/data/prices-panel";
import { parseDataTab } from "@/lib/data-tabs";
import {
  getAppointmentsWithRows,
  getCallsWithRows,
  getFaqsWithRows,
  getPatientsWithRows,
  getPricesWithRows,
} from "@/lib/sheet-rows";
import { DataTabNav } from "./data-tab-nav";

export const dynamic = "force-dynamic";

export default async function DataPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const tab = parseDataTab(sp.tab);

  let loadError: string | undefined;
  let prices: Awaited<ReturnType<typeof getPricesWithRows>> = [];
  let faqs: Awaited<ReturnType<typeof getFaqsWithRows>> = [];
  let patients: Awaited<ReturnType<typeof getPatientsWithRows>> = [];
  let appointments: Awaited<ReturnType<typeof getAppointmentsWithRows>> = [];
  let calls: Awaited<ReturnType<typeof getCallsWithRows>> = [];

  try {
    if (tab === "prices") prices = await getPricesWithRows();
    else if (tab === "faqs") faqs = await getFaqsWithRows();
    else if (tab === "patients") patients = await getPatientsWithRows();
    else if (tab === "appointments") {
      appointments = await getAppointmentsWithRows();
      prices = await getPricesWithRows();
    } else if (tab === "calls") calls = await getCallsWithRows();
  } catch (e) {
    loadError = e instanceof Error ? e.message : "Daten konnten nicht geladen werden.";
  }

  const treatmentOptions = [
    ...new Set([
      ...prices.map((p) => p.row.treatment).filter(Boolean),
      ...appointments.map((a) => a.row.treatment).filter(Boolean),
    ]),
  ].sort();

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 text-zinc-900 dark:text-zinc-50 sm:gap-8">
      {loadError ? (
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50 p-5 text-sm text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-50">
          <p className="font-semibold">Google Tabelle nicht erreichbar</p>
          <p className="mt-2 whitespace-pre-wrap font-mono text-xs opacity-90">{loadError}</p>
        </div>
      ) : null}

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Praxisdaten</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Tabellen aus der Google-Tabelle bearbeiten — Änderungen werden direkt gespeichert.
        </p>
      </div>

      <DataTabNav active={tab} />

      {tab === "prices" ? <PricesPanel rows={prices} /> : null}
      {tab === "faqs" ? <FaqsPanel rows={faqs} /> : null}
      {tab === "patients" ? <PatientsPanel rows={patients} /> : null}
      {tab === "appointments" ? (
        <AppointmentsDataPanel rows={appointments} treatmentOptions={treatmentOptions} />
      ) : null}
      {tab === "calls" ? <CallsPanel rows={calls} /> : null}
    </div>
  );
}
