"use client";

import {
  saveOpeningHoursStructuredForm,
  type OpeningHoursFormState,
} from "@/app/actions/dental-actions";
import {
  DAY_KEYS,
  DAY_LABEL_DE,
  dayUiMode,
  extractAllDayFlags,
  parseOpeningHours,
  type DayKey,
} from "@/lib/opening-hours";
import { useActionState } from "react";

const initialState: OpeningHoursFormState = {};

export function OpeningHoursEditor({ hoursJson }: { hoursJson: string }) {
  const { week } = parseOpeningHours(hoursJson);
  const flags = extractAllDayFlags(hoursJson);
  const [state, formAction, pending] = useActionState(
    saveOpeningHoursStructuredForm,
    initialState,
  );

  const formKey = state.success ? `${hoursJson}-saved` : hoursJson;

  return (
    <form key={formKey} action={formAction} className="space-y-3">
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-gray-500">Gespeichert.</p> : null}

      {DAY_KEYS.map((k: DayKey) => {
        const modus = dayUiMode(k, week[k], flags);
        const s = week[k];
        const von = s?.open ?? "08:00";
        const bis = s?.close ?? "18:00";
        return (
          <div key={k} className="rounded-lg border border-gray-200 px-4 py-3">
            <p className="text-sm font-medium text-gray-900">{DAY_LABEL_DE[k]}</p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <label className="flex items-center gap-2 text-sm text-gray-600">
                <input type="radio" name={`${k}_modus`} value="geschlossen" defaultChecked={modus === "geschlossen"} />
                Geschlossen
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-600">
                <input type="radio" name={`${k}_modus`} value="ganztags" defaultChecked={modus === "ganztags"} />
                Ganztags
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-600">
                <input type="radio" name={`${k}_modus`} value="zeit" defaultChecked={modus === "zeit"} />
                Zeitspanne
              </label>
              <div className="flex items-center gap-2 sm:ml-auto">
                <input type="time" name={`${k}_von`} defaultValue={von} className="rounded border border-gray-200 px-2 py-1 text-sm" step={300} />
                <span className="text-xs text-gray-400">–</span>
                <input type="time" name={`${k}_bis`} defaultValue={bis} className="rounded border border-gray-200 px-2 py-1 text-sm" step={300} />
              </div>
            </div>
          </div>
        );
      })}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
      >
        {pending ? "Speichern …" : "Speichern"}
      </button>
    </form>
  );
}
