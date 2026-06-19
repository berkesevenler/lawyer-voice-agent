import { OutboundCallPanel } from "./outbound-call-panel";

export const dynamic = "force-dynamic";

export default function OutboundPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 text-zinc-900 dark:text-zinc-50">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Anrufen</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Patient auswählen oder Nummer eingeben und einen ausgehenden Anruf starten
          (Erinnerung, Nachsorge oder Recall).
        </p>
      </div>
      <OutboundCallPanel />
    </div>
  );
}
