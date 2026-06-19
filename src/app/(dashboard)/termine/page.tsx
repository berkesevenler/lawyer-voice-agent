import { TermineCalendar } from "@/components/termine/termine-calendar";

export default function TerminePage() {
  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Termine</h1>
          <span className="rounded-full border border-blue-100 bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
            Optional integrierbar
          </span>
        </div>
        <p className="mt-1 max-w-2xl text-sm text-gray-500">
          Der Kalender ist vorbereitet, bleibt in dieser Demo aber bewusst leer. Der Agent nimmt Anliegen auf und
          kündigt einen Rückruf durch die Kanzlei an; eine echte Termin-Integration kann später angeschlossen werden.
        </p>
      </div>
      <TermineCalendar appointments={[]} integrationMode />
    </div>
  );
}
