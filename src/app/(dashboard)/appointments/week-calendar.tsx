"use client";

import type { AppointmentRow } from "@/lib/sheet-layout";
import { terminStatusDe } from "@/lib/format-de";
import { useMemo } from "react";

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const DAY_LABEL = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

function hourFromTime(t: string): number {
  const h = parseInt(t.split(":")[0] ?? "0", 10);
  return Number.isFinite(h) ? h : 0;
}

function shortDateDe(iso: string) {
  const [, m, d] = iso.split("-");
  if (!m || !d) return iso;
  return `${d}.${m}.`;
}

function statusPillClass(status: string) {
  const s = status.toLowerCase();
  if (s === "done" || s === "erledigt")
    return "bg-zinc-200/90 text-zinc-800 dark:bg-zinc-700 dark:text-zinc-100";
  if (s === "cancelled" || s === "storniert")
    return "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-100";
  return "bg-teal-100/90 text-teal-900 dark:bg-teal-950/50 dark:text-teal-100";
}

function AppointmentCard(props: {
  appointment: AppointmentRow;
  interactive: boolean;
  onSelect?: (a: AppointmentRow) => void;
}) {
  const { appointment: a, interactive, onSelect } = props;
  const cardCls =
    "w-full rounded-xl border border-teal-200/60 bg-gradient-to-br from-white to-teal-50/80 p-2 text-left shadow-sm dark:border-teal-900/40 dark:from-zinc-900 dark:to-teal-950/40" +
    (interactive ? " cursor-pointer touch-manipulation transition hover:ring-2 hover:ring-teal-500/30" : "");

  const body = (
    <>
      <div className="flex items-start justify-between gap-1">
        <span className="font-mono text-[10px] font-semibold text-teal-700 dark:text-teal-300">
          {a.time}
        </span>
        <span
          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${statusPillClass(a.status)}`}
        >
          {terminStatusDe(a.status)}
        </span>
      </div>
      <p className="truncate text-xs font-semibold leading-tight text-zinc-900 dark:text-zinc-50">
        {a.patient_name}
      </p>
      <p className="truncate text-[10px] leading-tight text-zinc-500 dark:text-zinc-400">
        {a.treatment}
      </p>
    </>
  );

  if (interactive && onSelect) {
    return (
      <button type="button" onClick={() => onSelect(a)} className={cardCls}>
        {body}
      </button>
    );
  }
  return <div className={cardCls}>{body}</div>;
}

export function WeekCalendar(props: {
  weekDates: string[];
  appointments: AppointmentRow[];
  onSelectAppointment?: (a: AppointmentRow) => void;
}) {
  const { weekDates, appointments, onSelectAppointment } = props;

  const cellApps = useMemo(() => {
    const m: Record<string, AppointmentRow[]> = {};
    for (const d of weekDates) {
      for (const h of HOURS) {
        m[`${d}-${h}`] = [];
      }
    }
    for (const a of appointments) {
      const h = hourFromTime(a.time);
      const key = `${a.date}-${h}`;
      if (!m[key]) m[key] = [];
      m[key]!.push(a);
    }
    return m;
  }, [appointments, weekDates]);

  const hasAny = appointments.length > 0;
  const interactive = Boolean(onSelectAppointment);

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-md ring-1 ring-zinc-950/5 dark:border-zinc-800 dark:bg-zinc-900 dark:ring-white/10">
      <div className="overflow-x-auto">
        <table className="min-w-[760px] w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-zinc-200 bg-gradient-to-b from-zinc-50 to-zinc-100/80 dark:border-zinc-800 dark:from-zinc-900 dark:to-zinc-950">
              <th className="sticky left-0 z-20 w-14 min-w-[3.5rem] border-r border-zinc-200/80 bg-zinc-50 px-2 py-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900">
                Uhr
              </th>
              {weekDates.map((d, i) => (
                <th
                  key={d}
                  className="min-w-[104px] border-l border-zinc-100 px-1.5 py-3 text-center first:border-l-0 dark:border-zinc-800/80"
                >
                  <div className="text-xs font-bold text-zinc-800 dark:text-zinc-100">{DAY_LABEL[i]}</div>
                  <div className="mt-0.5 text-[11px] font-medium tabular-nums text-teal-700 dark:text-teal-400">
                    {shortDateDe(d)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {HOURS.map((h) => (
              <tr key={h} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800/80">
                <td className="sticky left-0 z-10 border-r border-zinc-200/80 bg-zinc-50/95 px-2 py-2 text-center font-mono text-xs font-semibold tabular-nums text-zinc-500 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-950/95 dark:text-zinc-400">
                  {String(h).padStart(2, "0")}:00
                </td>
                {weekDates.map((d) => {
                  const key = `${d}-${h}`;
                  const apps = cellApps[key] ?? [];
                  return (
                    <td
                      key={key}
                      className="border-l border-zinc-100 bg-white/40 p-1.5 align-top transition-colors hover:bg-teal-50/30 dark:border-zinc-800/60 dark:bg-zinc-900/20 dark:hover:bg-teal-950/20"
                    >
                      <div className="flex min-h-[52px] flex-col gap-1.5">
                        {apps.map((a, j) => (
                          <AppointmentCard
                            key={a.id ? `${a.id}-${j}` : `cell-${d}-${h}-${j}`}
                            appointment={a}
                            interactive={interactive}
                            onSelect={onSelectAppointment}
                          />
                        ))}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!hasAny ? (
        <p className="border-t border-zinc-100 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-800">
          Keine Termine in dieser Woche.
        </p>
      ) : null}
    </div>
  );
}
