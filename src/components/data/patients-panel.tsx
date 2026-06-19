"use client";

import {
  deletePatientFromStaffForm,
  upsertPatientFromStaffForm,
  type ActionResult,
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
import type { PatientRow } from "@/lib/sheet-layout";
import type { RowWithIndex } from "@/lib/sheet-rows";
import { useActionState, useState } from "react";

const initial: ActionResult = {};

export function PatientsPanel({ rows }: { rows: RowWithIndex<PatientRow>[] }) {
  const [mode, setMode] = useState<ViewEditMode>("view");
  const [newState, newAction, newPending] = useActionState(upsertPatientFromStaffForm, initial);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Patientenstamm (Telefon als Schlüssel).</p>
        <ViewEditToggle mode={mode} onChange={setMode} />
      </div>

      <DataTableWrap>
        <thead>
          <tr>
            <DataTh>Telefon</DataTh>
            <DataTh>Name</DataTh>
            <DataTh>E-Mail</DataTh>
            <DataTh>Geburtsdatum</DataTh>
            <DataTh>Letzter Besuch</DataTh>
            <DataTh>Recall (Mon.)</DataTh>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ sheetRow, row }) =>
            mode === "view" ? (
              <tr key={sheetRow}>
                <DataTd className="font-mono text-xs">{row.phone}</DataTd>
                <DataTd className="font-medium">{row.name}</DataTd>
                <DataTd>{row.email}</DataTd>
                <DataTd>{row.date_of_birth}</DataTd>
                <DataTd>{row.last_visit}</DataTd>
                <DataTd>{row.recall_interval}</DataTd>
              </tr>
            ) : (
              <tr key={sheetRow}>
                <DataTd colSpan={6}>
                  <PatientEditForm row={row} />
                </DataTd>
              </tr>
            ),
          )}
        </tbody>
      </DataTableWrap>

      {mode === "edit" ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-4 dark:border-zinc-700">
          <p className="mb-3 text-sm font-semibold">Neuer Patient</p>
          {newState.error ? <p className="mb-2 text-sm text-rose-600">{newState.error}</p> : null}
          {newState.success ? (
            <p className="mb-2 text-sm text-teal-700 dark:text-teal-300">Gespeichert.</p>
          ) : null}
          <form action={newAction} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <DataInput name="phone" placeholder="Telefon (E.164)" required />
            <DataInput name="name" placeholder="Name" required />
            <DataInput name="email" placeholder="E-Mail" />
            <DataInput name="language" defaultValue="de" />
            <DataInput name="date_of_birth" placeholder="TT.MM.JJJJ" />
            <DataInput name="last_visit" type="date" />
            <DataInput name="recall_interval" defaultValue="6" />
            <div className="sm:col-span-2 lg:col-span-3">
              <DataTextarea name="notes" placeholder="Notizen" />
            </div>
            <div>
              <SaveButton pending={newPending} />
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}

function PatientEditForm({ row }: { row: PatientRow }) {
  const [state, action, pending] = useActionState(upsertPatientFromStaffForm, initial);

  return (
    <div>
      {state.error ? <p className="mb-2 text-sm text-rose-600">{state.error}</p> : null}
      {state.success ? <p className="mb-2 text-sm text-teal-700">Gespeichert.</p> : null}
      <form action={action} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <input type="hidden" name="prev_phone" value={row.phone} />
        <DataInput name="phone" defaultValue={row.phone} required />
        <DataInput name="name" defaultValue={row.name} required />
        <DataInput name="email" defaultValue={row.email} />
        <DataInput name="language" defaultValue={row.language} />
        <DataInput name="date_of_birth" defaultValue={row.date_of_birth} />
        <DataInput name="last_visit" type="date" defaultValue={row.last_visit} />
        <DataInput name="recall_interval" defaultValue={row.recall_interval} />
        <div className="sm:col-span-2 lg:col-span-3">
          <DataTextarea name="notes" defaultValue={row.notes} />
        </div>
        <RowActions>
          <SaveButton pending={pending} />
        </RowActions>
      </form>
      <form
        action={deletePatientFromStaffForm}
        className="mt-2"
        onSubmit={(e) => {
          if (!confirm("Patient wirklich löschen?")) e.preventDefault();
        }}
      >
        <input type="hidden" name="phone" value={row.phone} />
        <DeleteButton />
      </form>
    </div>
  );
}
