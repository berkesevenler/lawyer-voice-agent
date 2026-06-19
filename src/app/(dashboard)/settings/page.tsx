import { OpeningHoursEditor } from "@/components/opening-hours-editor";
import { getOpeningHoursJson } from "@/lib/settings-db";

export default async function SettingsPage() {
  let hoursJson = "";
  let loadError: string | undefined;

  try {
    hoursJson = await getOpeningHoursJson();
  } catch (e) {
    loadError = e instanceof Error ? e.message : "Einstellungen konnten nicht geladen werden.";
  }

  return (
    <div className="mx-auto max-w-lg space-y-8">
      {loadError ? (
        <p className="text-sm text-amber-700">{loadError}</p>
      ) : null}

      <div>
        <h1 className="text-xl font-semibold tracking-tight text-gray-900">Einstellungen</h1>
        <p className="mt-1 text-sm text-gray-500">Erreichbarkeit des KI-Assistenten</p>
      </div>

      <OpeningHoursEditor hoursJson={hoursJson} />
    </div>
  );
}
