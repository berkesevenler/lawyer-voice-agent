"use client";

import {
  DataTableWrap,
  DataTd,
  DataTh,
} from "@/components/data/table-shell";
import { richtungDe } from "@/lib/format-de";
import type { CallRow, RowWithIndex } from "@/lib/sheet-rows";

export function CallsPanel({ rows }: { rows: RowWithIndex<CallRow>[] }) {
  const sorted = [...rows].sort((a, b) =>
    (b.row.started_at || "").localeCompare(a.row.started_at || ""),
  );

  return (
    <section className="flex flex-col gap-4">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Anrufprotokoll aus ElevenLabs (nur Ansehen, aus der Tabelle <code className="text-xs">calls</code>
        ).
      </p>

      <DataTableWrap>
        <thead>
          <tr>
            <DataTh>Zeit</DataTh>
            <DataTh>Richtung</DataTh>
            <DataTh>Von</DataTh>
            <DataTh>An</DataTh>
            <DataTh>Ergebnis</DataTh>
          </tr>
        </thead>
        <tbody>
          {sorted.map(({ sheetRow, row }) => (
            <tr key={sheetRow}>
              <DataTd className="whitespace-nowrap text-xs">
                {row.started_at ? new Date(row.started_at).toLocaleString("de-DE") : "—"}
              </DataTd>
              <DataTd>{richtungDe(row.direction)}</DataTd>
              <DataTd className="font-mono text-xs">{row.from_number}</DataTd>
              <DataTd className="font-mono text-xs">{row.to_number}</DataTd>
              <DataTd className="max-w-md truncate text-zinc-600 dark:text-zinc-400">
                {row.outcome || "—"}
              </DataTd>
            </tr>
          ))}
        </tbody>
      </DataTableWrap>

      {rows.length === 0 ? (
        <p className="text-center text-sm text-zinc-500">Noch keine Anrufe protokolliert.</p>
      ) : null}
    </section>
  );
}
