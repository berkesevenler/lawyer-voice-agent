"use client";

import {
  cancelAppointmentFromStaffForm,
  deleteAppointmentFromStaffForm,
  upsertAppointmentFromStaffForm,
  type ActionResult,
} from "@/app/actions/dental-actions";
import { PatientSearchField } from "@/components/data/patient-search-field";
import {
  DataInput,
  DataSelect,
  DataTableWrap,
  DataTd,
  DataTextarea,
  DataTh,
  DeleteButton,
  RowActions,
  SaveButton,
} from "@/components/data/table-shell";
import { ViewEditToggle, type ViewEditMode } from "@/components/data/view-edit-toggle";
import { terminStatusDe } from "@/lib/format-de";
import type { AppointmentRow } from "@/lib/sheet-layout";
import type { RowWithIndex } from "@/lib/sheet-rows";
import { useActionState, useState } from "react";

const initial: ActionResult = {};

const STATUS_OPTIONS = [
  { value: "booked", label: "Gebucht" },
  { value: "done", label: "Erledigt" },
  { value: "cancelled", label: "Storniert" },
];

export function AppointmentsDataPanel({
  rows,
  treatmentOptions,
}: {
  rows: RowWithIndex<AppointmentRow>[];
  treatmentOptions: string[];
}) {
  const [mode, setMode] = useState<ViewEditMode>("view");
  const sorted = [...rows].sort((a, b) =>
    (b.row.date + b.row.time).localeCompare(a.row.date + a.row.time),
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Alle Termine in der Tabelle — manuell anlegen oder bearbeiten.
        </p>
        <ViewEditToggle mode={mode} onChange={setMode} />
      </div>

      <DataTableWrap>
        <thead>
          <tr>
            <DataTh>Datum</DataTh>
            <DataTh>Zeit</DataTh>
            <DataTh>Patient</DataTh>
            <DataTh>Telefon</DataTh>
            <DataTh>Behandlung</DataTh>
            <DataTh>Status</DataTh>
          </tr>
        </thead>
        <tbody>
          {sorted.map(({ sheetRow, row }) =>
            mode === "view" ? (
              <tr key={sheetRow}>
                <DataTd>{row.date}</DataTd>
                <DataTd>{row.time}</DataTd>
                <DataTd className="font-medium">{row.patient_name}</DataTd>
                <DataTd className="font-mono text-xs">{row.phone}</DataTd>
                <DataTd>{row.treatment}</DataTd>
                <DataTd>{terminStatusDe(row.status)}</DataTd>
              </tr>
            ) : (
              <tr key={sheetRow}>
                <DataTd colSpan={6}>
                  <AppointmentEditForm row={row} treatmentOptions={treatmentOptions} />
                </DataTd>
              </tr>
            ),
          )}
        </tbody>
      </DataTableWrap>

      {mode === "edit" ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-4 dark:border-zinc-700">
          <p className="mb-3 text-sm font-semibold">Neuer Termin</p>
          <AppointmentEditForm treatmentOptions={treatmentOptions} />
        </div>
      ) : null}
    </section>
  );
}

function AppointmentEditForm(props: {
  row?: AppointmentRow;
  treatmentOptions: string[];
}) {
  const { row, treatmentOptions } = props;
  const [state, action, pending] = useActionState(upsertAppointmentFromStaffForm, initial);
  const [patientName, setPatientName] = useState(row?.patient_name ?? "");
  const [phone, setPhone] = useState(row?.phone ?? "");

  return (
    <div className="space-y-3">
      {state.error ? <p className="text-sm text-rose-600">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-teal-700 dark:text-teal-300">Gespeichert.</p> : null}

      {!row ? (
        <PatientSearchField
          onSelect={(p) => {
            setPatientName(p.name);
            setPhone(p.phone);
          }}
        />
      ) : null}

      <form action={action} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {row ? <input type="hidden" name="prev_id" value={row.id} /> : null}
        <DataInput
          name="patient_name"
          value={patientName}
          onChange={(e) => setPatientName(e.target.value)}
          placeholder="Patient"
          required
        />
        <DataInput
          name="phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Telefon"
          required
        />
        <DataInput name="date" type="date" defaultValue={row?.date} required />
        <DataInput name="time" type="time" defaultValue={row?.time?.slice(0, 5)} required />
        <label className="flex flex-col gap-1 text-xs text-zinc-500">
          Behandlung
          <DataSelect name="treatment" defaultValue={row?.treatment ?? ""} required>
            <option value="">— wählen —</option>
            {treatmentOptions.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </DataSelect>
        </label>
        <DataInput name="duration_min" defaultValue={row?.duration_min ?? "30"} />
        <label className="flex flex-col gap-1 text-xs text-zinc-500">
          Status
          <DataSelect name="status" defaultValue={row?.status ?? "booked"}>
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </DataSelect>
        </label>
        <DataInput name="reminder_sent" defaultValue={row?.reminder_sent ?? "FALSE"} />
        <DataInput name="follow_up" defaultValue={row?.follow_up ?? "FALSE"} />
        <div className="sm:col-span-2 lg:col-span-3">
          <DataTextarea name="notes" defaultValue={row?.notes} placeholder="Notizen" />
        </div>
        <RowActions>
          <SaveButton pending={pending} />
        </RowActions>
      </form>

      {row ? (
        <div className="flex flex-wrap gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-700">
          <form
            action={cancelAppointmentFromStaffForm}
            onSubmit={(e) => {
              if (!confirm("Termin stornieren?")) e.preventDefault();
            }}
          >
            <input type="hidden" name="appointment_id" value={row.id} />
            <button
              type="submit"
              className="rounded-lg border border-amber-200 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-50 dark:border-amber-900 dark:text-amber-200"
            >
              Stornieren
            </button>
          </form>
          <form
            action={deleteAppointmentFromStaffForm}
            onSubmit={(e) => {
              if (!confirm("Zeile endgültig aus der Tabelle löschen?")) e.preventDefault();
            }}
          >
            <input type="hidden" name="appointment_id" value={row.id} />
            <DeleteButton label="Zeile löschen" />
          </form>
        </div>
      ) : null}
    </div>
  );
}
