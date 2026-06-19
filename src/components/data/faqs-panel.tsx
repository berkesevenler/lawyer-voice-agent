"use client";

import {
  appendFaqRowForm,
  deleteFaqRowForm,
  updateFaqRowForm,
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
import type { FaqRow } from "@/lib/sheet-layout";
import type { RowWithIndex } from "@/lib/sheet-rows";
import { useState } from "react";

export function FaqsPanel({ rows }: { rows: RowWithIndex<FaqRow>[] }) {
  const [mode, setMode] = useState<ViewEditMode>("view");

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Häufige Fragen und Antworten.</p>
        <ViewEditToggle mode={mode} onChange={setMode} />
      </div>

      <DataTableWrap>
        <thead>
          <tr>
            <DataTh>Frage</DataTh>
            <DataTh>Antwort</DataTh>
            <DataTh>Sprache</DataTh>
            <DataTh>Kategorie</DataTh>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ sheetRow, row }) =>
            mode === "view" ? (
              <tr key={sheetRow}>
                <DataTd className="max-w-xs font-medium">{row.question}</DataTd>
                <DataTd className="max-w-md text-zinc-600 dark:text-zinc-400">{row.answer}</DataTd>
                <DataTd>{row.language}</DataTd>
                <DataTd>{row.category}</DataTd>
              </tr>
            ) : (
              <tr key={sheetRow}>
                <DataTd colSpan={4}>
                  <form action={updateFaqRowForm} className="space-y-2">
                    <input type="hidden" name="sheet_row" value={sheetRow} />
                    <DataTextarea name="question" defaultValue={row.question} required />
                    <DataTextarea name="answer" defaultValue={row.answer} rows={3} required />
                    <div className="grid gap-2 sm:grid-cols-2">
                      <DataInput name="language" defaultValue={row.language} />
                      <DataInput name="category" defaultValue={row.category} />
                    </div>
                    <RowActions>
                      <SaveButton />
                    </RowActions>
                  </form>
                  <form
                    action={deleteFaqRowForm}
                    className="mt-2"
                    onSubmit={(e) => {
                      if (!confirm("FAQ wirklich löschen?")) e.preventDefault();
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
        <div className="rounded-2xl border border-dashed border-zinc-300 p-4 dark:border-zinc-700">
          <p className="mb-3 text-sm font-semibold">Neue FAQ</p>
          <form action={appendFaqRowForm} className="space-y-2">
            <DataTextarea name="question" placeholder="Frage" required />
            <DataTextarea name="answer" placeholder="Antwort" rows={3} required />
            <div className="grid gap-2 sm:grid-cols-2">
              <DataInput name="language" defaultValue="de" />
              <DataInput name="category" defaultValue="general" />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Hinzufügen
            </button>
          </form>
        </div>
      ) : null}
    </section>
  );
}
