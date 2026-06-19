"use client";

import { AppointmentEditDialog } from "@/components/data/appointment-edit-dialog";
import type { AppointmentRow } from "@/lib/sheet-layout";
import { WeekCalendar } from "./week-calendar";
import { useState } from "react";

export function AppointmentsCalendar(props: {
  weekDates: string[];
  appointments: AppointmentRow[];
  treatmentOptions: string[];
}) {
  const { weekDates, appointments, treatmentOptions } = props;
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selected, setSelected] = useState<AppointmentRow | null>(null);
  const [createDefaults, setCreateDefaults] = useState<{ date?: string; time?: string }>({});

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Termin antippen zum Bearbeiten. Kalenderwoche über die Navigation oben.
        </p>
        <button
          type="button"
          onClick={() => {
            setSelected(null);
            setCreateDefaults({ date: weekDates[0], time: "09:00" });
            setDialogOpen(true);
          }}
          className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 dark:bg-teal-600"
        >
          + Termin
        </button>
      </div>

      <WeekCalendar
        weekDates={weekDates}
        appointments={appointments}
        onSelectAppointment={(a) => {
          setSelected(a);
          setCreateDefaults({});
          setDialogOpen(true);
        }}
      />

      <AppointmentEditDialog
        open={dialogOpen}
        appointment={selected}
        treatmentOptions={treatmentOptions}
        mode={selected ? "edit" : "create"}
        defaultDate={createDefaults.date}
        defaultTime={createDefaults.time}
        onClose={() => {
          setDialogOpen(false);
          setSelected(null);
        }}
      />
    </>
  );
}
