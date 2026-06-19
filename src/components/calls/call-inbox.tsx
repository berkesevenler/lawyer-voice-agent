"use client";

import { useMemo, useState, useTransition } from "react";
import { updateCallbackStatus } from "@/app/actions/call-actions";
import type { CallbackStatus } from "@/lib/sheet-layout";
import {
  callbackStatusDe,
  formatDateTimeDe,
  formatDurationDe,
  formatPhoneDe,
} from "@/lib/format-de";

export type CallInboxItem = {
  call_id: string;
  from_number: string;
  to_number: string;
  direction: string;
  started_at: string;
  duration_ms: string;
  outcome: string;
  transcript: string;
  client_name: string;
  matter_type: string;
  callback_status: string;
  sheetRow: number;
};

const STATUS_FILTERS = [
  { id: "all", label: "Alle" },
  { id: "pending", label: "Ausstehend" },
  { id: "callback", label: "Rückruf" },
  { id: "no_callback", label: "Kein Rückruf" },
  { id: "done", label: "Erledigt" },
] as const;

function statusBadgeClass(status: string): string {
  const s = status.toLowerCase().trim() || "pending";
  if (s === "callback") return "bg-gray-900 text-white";
  if (s === "no_callback") return "bg-gray-100 text-gray-500";
  if (s === "done") return "bg-gray-200 text-gray-700";
  return "border border-gray-200 text-gray-600";
}

function CallDetailModal({ call, onClose }: { call: CallInboxItem; onClose: () => void }) {
  const [pending, startTransition] = useTransition();
  const status = (call.callback_status?.trim() || "pending") as CallbackStatus;

  function setStatus(next: CallbackStatus) {
    startTransition(async () => {
      await updateCallbackStatus(call.call_id, next);
      onClose();
    });
  }

  const displayName = call.client_name?.trim() || "Unbekannter Anrufer";
  const phone = call.from_number || call.to_number;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/20 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-gray-100 px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">{displayName}</h2>
              <p className="mt-0.5 font-mono text-sm text-gray-500">{formatPhoneDe(phone)}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-sm text-gray-400 hover:text-gray-600"
            >
              Schließen
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-400">
            <span>{formatDateTimeDe(call.started_at)}</span>
            <span>·</span>
            <span>{formatDurationDe(call.duration_ms)}</span>
            {call.matter_type ? (
              <>
                <span>·</span>
                <span className="text-gray-600">{call.matter_type}</span>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Zusammenfassung</p>
          <p className="mt-2 text-sm leading-relaxed text-gray-700">
            {call.outcome?.trim() || "Keine Zusammenfassung verfügbar."}
          </p>

          {call.transcript?.trim() ? (
            <div className="mt-6">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Transkript</p>
              <pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-gray-50 p-4 text-xs leading-relaxed whitespace-pre-wrap text-gray-600">
                {call.transcript}
              </pre>
            </div>
          ) : null}
        </div>

        <div className="border-t border-gray-100 px-6 py-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              disabled={pending || status === "callback"}
              onClick={() => setStatus("callback")}
              className="flex-1 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-40"
            >
              Rückruf vereinbaren
            </button>
            <button
              type="button"
              disabled={pending || status === "no_callback"}
              onClick={() => setStatus("no_callback")}
              className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
            >
              Kein Rückruf
            </button>
            <button
              type="button"
              disabled={pending || status === "done"}
              onClick={() => setStatus("done")}
              className="rounded-lg px-4 py-2.5 text-sm text-gray-500 hover:text-gray-700 disabled:opacity-40"
            >
              Erledigt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CallInbox({ calls }: { calls: CallInboxItem[] }) {
  const [filter, setFilter] = useState<(typeof STATUS_FILTERS)[number]["id"]>("all");
  const [selected, setSelected] = useState<CallInboxItem | null>(null);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return calls.filter((c) => {
      const status = (c.callback_status?.trim() || "pending").toLowerCase();
      if (filter !== "all" && status !== filter) return false;
      if (!q) return true;
      const blob = `${c.client_name} ${c.from_number} ${c.outcome} ${c.matter_type} ${c.transcript}`.toLowerCase();
      return blob.includes(q);
    });
  }, [calls, filter, search]);

  const pendingCount = calls.filter((c) => !c.callback_status?.trim() || c.callback_status === "pending").length;

  return (
    <>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-gray-900">Anrufe</h1>
          <p className="mt-1 text-sm text-gray-500">
            {pendingCount > 0
              ? `${pendingCount} ausstehend`
              : "Alle bearbeitet"}
          </p>
        </div>
        <input
          type="search"
          placeholder="Suchen …"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-gray-400 sm:max-w-xs"
        />
      </div>

      <div className="mb-6 flex flex-wrap gap-1.5">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
              filter === f.id ? "bg-gray-900 text-white" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-sm text-gray-400">Keine Anrufe.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((call) => {
            const name = call.client_name?.trim() || "Unbekannter Anrufer";
            const status = call.callback_status?.trim() || "pending";
            return (
              <button
                key={call.call_id}
                type="button"
                onClick={() => setSelected(call)}
                className="rounded-xl border border-gray-200 bg-white p-5 text-left transition-colors hover:border-gray-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-gray-900">{name}</p>
                    <p className="mt-0.5 font-mono text-xs text-gray-400">{formatPhoneDe(call.from_number)}</p>
                  </div>
                  <span className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-medium ${statusBadgeClass(status)}`}>
                    {callbackStatusDe(status)}
                  </span>
                </div>
                <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-gray-500">
                  {call.outcome?.trim() || "—"}
                </p>
                <div className="mt-4 flex items-center justify-between text-xs text-gray-400">
                  <span>{formatDateTimeDe(call.started_at)}</span>
                  <span>{formatDurationDe(call.duration_ms)}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {selected ? <CallDetailModal call={selected} onClose={() => setSelected(null)} /> : null}
    </>
  );
}
