"use client";

import {
  appendPriceRowForm,
  deletePriceRowForm,
  updatePriceRowForm,
} from "@/app/actions/dental-actions";
import {
  DataInput,
  DataTableWrap,
  DataTd,
  DataTextarea,
  DataTh,
  DeleteButton,
  RowActions,
  SaveButton,
} from "@/components/data/table-shell";
import { ViewEditToggle, type ViewEditMode } from "@/components/data/view-edit-toggle";
import type { PriceRow } from "@/lib/sheet-layout";
import type { RowWithIndex } from "@/lib/sheet-rows";
import { useState } from "react";

export function PricesPanel({ rows }: { rows: RowWithIndex<PriceRow>[] }) {
  const [mode, setMode] = useState<ViewEditMode>("view");

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Behandlungen und Preise für den Sprachagenten (<code className="text-xs">get_prices</code>).
        </p>
        <ViewEditToggle mode={mode} onChange={setMode} />
      </div>

      <DataTableWrap>
        <thead>
          <tr>
            <DataTh>Behandlung</DataTh>
            <DataTh>Preis (€)</DataTh>
            <DataTh>Dauer (Min)</DataTh>
            <DataTh>Kasse</DataTh>
            <DataTh>Notizen</DataTh>
            {mode === "edit" ? <DataTh>Aktion</DataTh> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ sheetRow, row }) =>
            mode === "view" ? (
              <tr key={sheetRow}>
                <DataTd className="font-medium">{row.treatment}</DataTd>
                <DataTd>{row.price_eur}</DataTd>
                <DataTd>{row.duration_min}</DataTd>
                <DataTd>{row.covered_by_kasse}</DataTd>
                <DataTd className="max-w-xs text-zinc-600 dark:text-zinc-400">{row.notes}</DataTd>
              </tr>
            ) : (
              <tr key={sheetRow}>
                <DataTd colSpan={6}>
                  <form action={updatePriceRowForm} className="space-y-2">
                    <input type="hidden" name="sheet_row" value={sheetRow} />
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                      <DataInput name="treatment" defaultValue={row.treatment} required />
                      <DataInput name="price_eur" defaultValue={row.price_eur} />
                      <DataInput name="duration_min" defaultValue={row.duration_min} />
                      <DataInput name="covered_by_kasse" defaultValue={row.covered_by_kasse} />
                      <DataTextarea name="notes" defaultValue={row.notes} />
                    </div>
                    <RowActions>
                      <SaveButton />
                    </RowActions>
                  </form>
                  <form
                    action={deletePriceRowForm}
                    className="mt-2"
                    onSubmit={(e) => {
                      if (!confirm("Zeile wirklich löschen?")) e.preventDefault();
                    }}
                  >
                    <input type="hidden" name="sheet_row" value={sheetRow} />
                    <DeleteButton />
                  </form>
                </DataTd>
              </tr>
            ),
          )}
        </tbody>
      </DataTableWrap>

      {mode === "edit" ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/50 p-4 dark:border-zinc-700 dark:bg-zinc-900/50">
          <p className="mb-3 text-sm font-semibold">Neue Behandlung</p>
          <form action={appendPriceRowForm} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            <DataInput name="treatment" placeholder="Behandlung" required />
            <DataInput name="price_eur" placeholder="z. B. 89" />
            <DataInput name="duration_min" defaultValue="30" />
            <DataInput name="covered_by_kasse" defaultValue="FALSE" />
            <DataTextarea name="notes" placeholder="Notizen" />
            <div className="sm:col-span-2 lg:col-span-5">
              <button
                type="submit"
                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 dark:bg-teal-600"
              >
                Hinzufügen
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {rows.length === 0 ? (
        <p className="text-center text-sm text-zinc-500">Keine Preise in der Tabelle.</p>
      ) : null}
    </section>
  );
}
