"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { deleteCallLog, updateCallbackStatus } from "@/app/actions/call-actions";
import { formatDateTimeDe, formatDurationDe, formatPhoneDe } from "@/lib/format-de";
import type { CallbackStatus } from "@/lib/sheet-layout";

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
  client_name: string;
  matter_type: string;
  callback_status: string;
};

function statusLabel(row: CallRow): string {
  const status = row.callback_status?.trim().toLowerCase();
  if (status === "callback") return "Rückruf geplant";
  if (status === "done") return "Erledigt";
  if (status === "no_callback") return "Ohne Rückruf";
  if (status === "cancelled") return "Nicht kontaktieren";
  return "Offen";
}

function statusClass(row: CallRow): string {
  const status = statusLabel(row);
  if (status === "Rückruf geplant") return "text-blue-700 bg-blue-50";
  if (status === "Erledigt") return "text-emerald-700 bg-emerald-50";
  if (status === "Offen") return "text-amber-700 bg-amber-50";
  if (status === "Nicht kontaktieren") return "text-rose-700 bg-rose-50";
  return "text-gray-600 bg-gray-100";
}

function parseMetadata(row: CallRow): Record<string, string> {
  try {
    const parsed = JSON.parse(row.metadata_json || "{}") as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(parsed).map(([key, value]) => [key, typeof value === "string" ? value : String(value ?? "")]),
    );
  } catch {
    return {};
  }
}

function DetailBlock({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">{label}</p>
      <div className="mt-1 text-sm text-gray-900">{children}</div>
    </div>
  );
}

function StatusPill({ row }: { row: CallRow }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusClass(row)}`}>{statusLabel(row)}</span>;
}

function displayPhone(row: CallRow, meta: Record<string, string>): string {
  const phone = meta.phone?.trim() || row.from_number?.trim();
  if (!phone || phone.toLowerCase() === "browser-test") return "Nicht angegeben";
  return formatPhoneDe(phone);
}

function displayMeta(value: string | undefined): string {
  return value?.trim() || "Nicht angegeben";
}

function privacyConsentLabel(value: string | undefined): string {
  const normalized = value?.trim().toLowerCase();
  if (normalized === "zugestimmt") return "Zugestimmt";
  if (normalized === "abgelehnt") return "Abgelehnt";
  if (normalized === "nicht erkannt") return "Nicht erkannt";
  return "Nicht angegeben";
}

function contactInfoSummary(row: CallRow, meta: Record<string, string>): string {
  const email = meta.email?.trim();
  if (email) return email;
  const phone = displayPhone(row, meta);
  if (phone !== "Nicht angegeben") return `Telefonisch erreichbar`;
  return "Kontaktdaten fehlen";
}

function followupDescription(row: CallRow): string {
  const status = row.callback_status?.trim().toLowerCase();
  if (status === "callback") return "Die Kanzlei soll diesen Mandanten aktiv zurückrufen.";
  if (status === "done") return "Der Vorgang ist abgeschlossen und braucht keine weitere Aktion.";
  if (status === "no_callback") return "Keine Rückmeldung erforderlich, z. B. reine Info- oder Fehlanfrage.";
  if (status === "cancelled") return "Das Team möchte diesen Kontakt bewusst nicht zurückrufen.";
  return "Noch nicht bearbeitet. Bitte Rückruf, Abschluss oder Schließen auswählen.";
}

function FollowupOption({
  title,
  description,
  active,
  disabled,
  onClick,
}: {
  title: string;
  description: string;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`rounded-xl border p-4 text-left transition disabled:opacity-50 ${
        active ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 bg-white text-gray-900 hover:bg-gray-50"
      }`}
    >
      <span className="block text-sm font-semibold">{title}</span>
      <span className={`mt-1 block text-xs leading-relaxed ${active ? "text-gray-200" : "text-gray-500"}`}>
        {description}
      </span>
    </button>
  );
}

function TranscriptView({ transcript }: { transcript: string }) {
  const lines = transcript
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (!lines.length) {
    return <p className="rounded-lg border border-dashed border-gray-200 py-8 text-center text-sm text-gray-400">Kein Transkript verfügbar.</p>;
  }

  return (
    <div className="max-h-[64vh] space-y-3 overflow-auto pr-1">
      {lines.map((line, i) => {
        const lower = line.toLowerCase();
        const isUser = lower.startsWith("user:") || lower.startsWith("kunde:");
        const isAgent = lower.startsWith("agent:") || lower.startsWith("ki:");
        const content = line.replace(/^(user|kunde|agent|ki):\s*/i, "");
        return (
          <div key={`${i}-${content.slice(0, 16)}`} className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
            <span className="mb-1 text-[11px] font-medium text-gray-400">{isUser ? "Kunde" : isAgent ? "KI" : "Notiz"}</span>
            <p
              className={
                isUser
                  ? "max-w-[85%] rounded-2xl bg-blue-500 px-3 py-2 text-sm leading-relaxed text-white"
                  : "max-w-[85%] rounded-2xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm leading-relaxed text-gray-800"
              }
            >
              {content}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function DetailPanel({
  row,
  onClose,
  onStatusChange,
  onDelete,
  demoMode,
}: {
  row: CallRow;
  onClose: () => void;
  onStatusChange: (callId: string, status: CallbackStatus) => void;
  onDelete: (callId: string) => void;
  demoMode?: boolean;
}) {
  const [activeTab, setActiveTab] = useState<"overview" | "transcript" | "followup">("overview");
  const [pending, startTransition] = useTransition();
  const [deletePending, startDeleteTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionError, setActionError] = useState("");
  const meta = parseMetadata(row);

  const setStatus = (status: CallbackStatus) => {
    startTransition(async () => {
      onStatusChange(row.call_id, status);
      if (!demoMode) {
        const res = await updateCallbackStatus(row.call_id, status);
        if (res.error) {
          setActionError(res.error);
        } else {
          setActionError("");
        }
      }
    });
  };

  const deleteCurrentCall = () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    startDeleteTransition(async () => {
      if (!demoMode) {
        const res = await deleteCallLog(row.call_id);
        if (res.error) {
          setActionError(res.error);
          return;
        }
      }
      onDelete(row.call_id);
      onClose();
    });
  };

  return (
    <aside className="flex h-dvh w-full max-w-lg flex-col border-l border-gray-200 bg-white">
      <div className="shrink-0 flex items-center justify-between border-b border-gray-100 px-5 py-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Anrufdetails</h2>
          <p className="mt-1 font-mono text-[11px] text-gray-400">ID: {row.call_id || "—"}</p>
        </div>
        <button className="text-xl leading-none text-gray-400 hover:text-gray-600" onClick={onClose}>×</button>
      </div>
      <div className="shrink-0 border-b border-gray-100 px-5 pt-3">
        <div className="flex gap-4 text-xs font-medium">
          {[
            ["overview", "Übersicht"],
            ["transcript", "Transkript"],
            ["followup", "Anruf-Nachbearbeitung"],
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as typeof activeTab)}
              className={`pb-2 ${activeTab === id ? "border-b border-gray-900 text-gray-900" : "text-gray-500"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-4 text-sm">
        {activeTab === "overview" ? (
          <>
            <DetailBlock label="Kontakt">
              <p>{row.client_name || "Unbekannt"}</p>
            </DetailBlock>
            <DetailBlock label="Anrufernummer">
              <p className="font-mono text-gray-700">{displayPhone(row, meta)}</p>
            </DetailBlock>
            <div className="grid grid-cols-2 gap-4">
              <DetailBlock label="Zeitpunkt">
                <p>{formatDateTimeDe(row.started_at)}</p>
              </DetailBlock>
              <DetailBlock label="Dauer">
                <p>{formatDurationDe(row.duration_ms)}</p>
              </DetailBlock>
            </div>
            <DetailBlock label="Grund">
              <p>{row.matter_type || "Unklar"}</p>
            </DetailBlock>
            <DetailBlock label="Status">
              <StatusPill row={row} />
            </DetailBlock>
            <div className="border-t border-gray-100 pt-5">
              <DetailBlock label="Zusammenfassung">
                <p className="leading-relaxed text-gray-700">{row.outcome || "Keine Zusammenfassung."}</p>
              </DetailBlock>
            </div>
            <div className="border-t border-gray-100 pt-5">
              <DetailBlock label="Kundendaten">
                <div className="space-y-1 text-gray-700">
                  <p>Name: {row.client_name || meta.client_name || "Unbekannt"}</p>
                  <p>Telefon: {displayPhone(row, meta)}</p>
                  <p>Anliegen: {displayMeta(meta.issue)}</p>
                  <p>Rechtsgebiet: {row.matter_type || displayMeta(meta.matter_type)}</p>
                  <p>Dringlichkeit: {displayMeta(meta.urgency)}</p>
                  <p>Frist/Datum: {displayMeta(meta.deadline)}</p>
                  <p>Datenschutz-Einwilligung: {privacyConsentLabel(meta.datenschutz_einwilligung)}</p>
                  {meta.cost_question === "true" ? <p>Kostenfrage: Erstberatung angesprochen</p> : null}
                </div>
              </DetailBlock>
            </div>
            <div className="border-t border-gray-100 pt-5">
              <DetailBlock label="Kontaktinformation">
                <div className="space-y-1 text-gray-700">
                  <p>Telefon: {displayPhone(row, meta)}</p>
                  <p>E-Mail: {meta.email || "Nicht angegeben"}</p>
                  <p>Adresse: {meta.address || "Nicht angegeben"}</p>
                </div>
              </DetailBlock>
            </div>
            <div className="border-t border-gray-100 pt-5">
              <DetailBlock label="Notiz für Kanzlei">
                <p className="leading-relaxed text-gray-700">
                  Mandant erwartet Rückmeldung. Anliegen prüfen und passenden Anwalt für {row.matter_type || "das Rechtsgebiet"} zuordnen.
                </p>
              </DetailBlock>
            </div>
          </>
        ) : null}

        {activeTab === "transcript" ? (
          <TranscriptView transcript={row.transcript || ""} />
        ) : null}

        {activeTab === "followup" ? (
          <div className="space-y-5">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Aktueller Bearbeitungsstand</p>
              <div className="mt-2 flex items-center gap-2">
                <StatusPill row={row} />
                {pending ? <span className="text-xs text-gray-400">Speichert …</span> : null}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">{followupDescription(row)}</p>
              {actionError ? <p className="mt-2 text-xs text-rose-700">{actionError}</p> : null}
            </div>
            <div className="space-y-2">
              <FollowupOption
                title="Rückruf einplanen"
                description="Mandant hat ein verwertbares Anliegen. Die Kanzlei soll aktiv zurückrufen."
                active={row.callback_status === "callback"}
                disabled={pending}
                onClick={() => setStatus("callback")}
              />
              <FollowupOption
                title="Als erledigt markieren"
                description="Anliegen wurde bearbeitet oder intern abgeschlossen."
                active={row.callback_status === "done"}
                disabled={pending}
                onClick={() => setStatus("done")}
              />
              <FollowupOption
                title="Ohne Rückruf schließen"
                description="Kein Mandat oder keine Folgeaktion nötig, z. B. reine Preisfrage."
                active={row.callback_status === "no_callback"}
                disabled={pending}
                onClick={() => setStatus("no_callback")}
              />
              <FollowupOption
                title="Nicht kontaktieren"
                description="Bewusst keinen Rückruf auslösen, z. B. unerwünschter Kontakt oder interne Entscheidung."
                active={row.callback_status === "cancelled"}
                disabled={pending}
                onClick={() => setStatus("cancelled")}
              />
            </div>
            <div className="rounded-xl border border-rose-100 bg-rose-50 p-4">
              <p className="text-sm font-semibold text-rose-900">Anrufprotokoll löschen</p>
              <p className="mt-1 text-xs leading-relaxed text-rose-700">
                Entfernt diesen Eintrag dauerhaft aus der Tabelle. Das lässt sich nicht rückgängig machen.
              </p>
              {confirmDelete ? (
                <div className="mt-3 rounded-lg bg-white/70 p-3 text-xs text-rose-800">
                  Bitte bestätigen: Diesen Anruf wirklich löschen?
                </div>
              ) : null}
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={deletePending}
                  onClick={deleteCurrentCall}
                  className="rounded-lg bg-rose-700 px-3 py-2 text-sm font-medium text-white hover:bg-rose-800 disabled:opacity-50"
                >
                  {deletePending ? "Löscht …" : confirmDelete ? "Ja, löschen" : "Eintrag löschen"}
                </button>
                {confirmDelete ? (
                  <button
                    type="button"
                    disabled={deletePending}
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm text-rose-700 disabled:opacity-50"
                  >
                    Abbrechen
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  );
}

export function AnrufprotokollTable({ rows, demoMode }: { rows: CallRow[]; demoMode?: boolean }) {
  const [hydrated, setHydrated] = useState(false);
  const [localRows, setLocalRows] = useState(rows);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setHydrated(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setLocalRows(rows), 0);
    return () => window.clearTimeout(timer);
  }, [rows]);

  const selected = useMemo(
    () => localRows.find((r) => r.call_id === selectedId) || null,
    [localRows, selectedId],
  );

  const handleStatusChange = (callId: string, status: CallbackStatus) => {
    setLocalRows((prev) =>
      prev.map((r) => (r.call_id === callId ? { ...r, callback_status: status } : r)),
    );
  };

  const handleDelete = (callId: string) => {
    setLocalRows((prev) => prev.filter((r) => r.call_id !== callId));
    setSelectedId(null);
  };

  if (!hydrated) {
    return (
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="grid min-h-64 place-items-center">
          <p className="text-sm text-gray-400">Anrufprotokolle werden geladen …</p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1080px] text-left text-sm">
          <thead className="border-b border-gray-100 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3">Kontaktperson</th>
              <th className="px-4 py-3">Anrufernummer</th>
              <th className="px-4 py-3">Kontaktinformation</th>
              <th className="px-4 py-3">Worum geht es?</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Dauer</th>
              <th className="px-4 py-3">Startzeitpunkt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {localRows.map((row) => {
              const meta = parseMetadata(row);
              return (
              <tr
                key={row.call_id}
                role="button"
                tabIndex={0}
                className="cursor-pointer hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
                onClick={() => setSelectedId(row.call_id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(row.call_id);
                  }
                }}
                aria-label={`Anrufdetails für ${row.client_name || "Unbekannt"} öffnen`}
              >
                <td className="px-4 py-3 font-medium text-gray-900">{row.client_name || "Unbekannt"}</td>
                <td className="px-4 py-3 font-mono text-xs text-gray-700">{formatPhoneDe(row.from_number)}</td>
                <td className="px-4 py-3 text-gray-600">{contactInfoSummary(row, meta)}</td>
                <td className="px-4 py-3 text-gray-700">{row.matter_type || row.outcome || "Unklar"}</td>
                <td className="px-4 py-3">
                  <StatusPill row={row} />
                </td>
                <td className="px-4 py-3 text-gray-700">{formatDurationDe(row.duration_ms)}</td>
                <td className="px-4 py-3 text-gray-600">{formatDateTimeDe(row.started_at)}</td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {selected ? (
        <div className="fixed inset-y-0 right-0 z-50 w-full max-w-lg border-l border-gray-200 bg-white shadow-xl">
          <DetailPanel
            row={selected}
            onClose={() => setSelectedId(null)}
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
            demoMode={demoMode}
          />
        </div>
      ) : null}
    </div>
  );
}
