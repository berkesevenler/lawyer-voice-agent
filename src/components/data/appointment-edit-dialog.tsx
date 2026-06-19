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
  DataTextarea,
  DeleteButton,
  RowActions,
  SaveButton,
} from "@/components/data/table-shell";
import type { AppointmentRow } from "@/lib/sheet-layout";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";

const initial: ActionResult = {};

const STATUS_OPTIONS = [
  { value: "booked", label: "Gebucht" },
  { value: "done", label: "Erledigt" },
  { value: "cancelled", label: "Storniert" },
];

export function AppointmentEditDialog(props: {
  open: boolean;
  appointment: AppointmentRow | null;
  treatmentOptions: string[];
  onClose: () => void;
  /** null = new appointment */
  mode: "edit" | "create";
  defaultDate?: string;
  defaultTime?: string;
}) {
  const { open, appointment, treatmentOptions, onClose, mode, defaultDate, defaultTime } = props;
  const router = useRouter();
  const [state, action, pending] = useActionState(upsertAppointmentFromStaffForm, initial);
  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (!open) return;
    setPatientName(appointment?.patient_name ?? "");
    setPhone(appointment?.phone ?? "");
  }, [open, appointment]);

  useEffect(() => {
    if (state.success) {
      router.refresh();
      onClose();
    }
  }, [state.success, onClose, router]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="appointment-dialog-title"
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Schließen"
        onClick={onClose}
      />
      <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
        <div className="mb-4 flex items-start justify-between gap-2">
          <h2 id="appointment-dialog-title" className="text-lg font-semibold">
            {mode === "create" ? "Termin anlegen" : "Termin bearbeiten"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            Schließen
          </button>
        </div>

        {state.error ? <p className="mb-3 text-sm text-rose-600">{state.error}</p> : null}

        {mode === "create" ? (
          <div className="mb-4">
            <PatientSearchField
              onSelect={(p) => {
                setPatientName(p.name);
                setPhone(p.phone);
              }}
            />
          </div>
        ) : null}

        <form action={action} className="grid gap-3 sm:grid-cols-2">
          {appointment ? <input type="hidden" name="prev_id" value={appointment.id} /> : null}
          <label className="flex flex-col gap-1 text-xs font-medium text-zinc-500 sm:col-span-2">
            Patient
            <DataInput
              name="patient_name"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-zinc-500 sm:col-span-2">
            Telefon
            <DataInput
              name="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-zinc-500">
            Datum
            <DataInput
              name="date"
              type="date"
              defaultValue={appointment?.date ?? defaultDate}
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-zinc-500">
            Uhrzeit
            <DataInput
              name="time"
              type="time"
              defaultValue={(appointment?.time ?? defaultTime ?? "09:00").slice(0, 5)}
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-zinc-500 sm:col-span-2">
            Behandlung
            <DataSelect name="treatment" defaultValue={appointment?.treatment ?? ""} required>
              <option value="">— wählen —</option>
              {treatmentOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </DataSelect>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-zinc-500">
            Dauer (Min)
            <DataInput name="duration_min" defaultValue={appointment?.duration_min ?? "30"} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-zinc-500">
            Status
            <DataSelect name="status" defaultValue={appointment?.status ?? "booked"}>
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </DataSelect>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-zinc-500 sm:col-span-2">
            Notizen
            <DataTextarea name="notes" defaultValue={appointment?.notes} />
          </label>
          <input type="hidden" name="reminder_sent" value={appointment?.reminder_sent ?? "FALSE"} />
          <input type="hidden" name="follow_up" value={appointment?.follow_up ?? "FALSE"} />
          <RowActions>
            <SaveButton pending={pending} />
          </RowActions>
        </form>

        {appointment ? (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-700">
            <form
              action={cancelAppointmentFromStaffForm}
              onSubmit={(e) => {
                if (!confirm("Termin stornieren?")) e.preventDefault();
              }}
            >
              <input type="hidden" name="appointment_id" value={appointment.id} />
              <button
                type="submit"
                className="rounded-lg border border-amber-200 px-3 py-1.5 text-xs font-medium text-amber-800"
              >
                Stornieren
              </button>
            </form>
            <form
              action={deleteAppointmentFromStaffForm}
              onSubmit={(e) => {
                if (!confirm("Zeile aus der Tabelle löschen?")) e.preventDefault();
              }}
            >
              <input type="hidden" name="appointment_id" value={appointment.id} />
              <DeleteButton label="Löschen" />
            </form>
          </div>
        ) : null}
      </div>
    </div>
  );
}
