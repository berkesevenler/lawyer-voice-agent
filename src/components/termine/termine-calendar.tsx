"use client";

import { useEffect, useMemo, useState } from "react";
import type { AppointmentRow } from "@/lib/sheet-layout";

function monthStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function monthLabel(date: Date): string {
  return new Intl.DateTimeFormat("de-DE", { month: "long", year: "numeric" }).format(date);
}

function toKey(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function todayKey(): string {
  const n = new Date();
  return toKey(n.getFullYear(), n.getMonth(), n.getDate());
}

function formatSelectedDate(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("de-DE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(y, m - 1, d));
}

const weekday = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

export function TermineCalendar({
  appointments,
  dataSource,
  integrationMode,
}: {
  appointments: AppointmentRow[];
  dataSource?: "sheets" | "demo";
  integrationMode?: boolean;
}) {
  const [hydrated, setHydrated] = useState(false);
  const today = todayKey();
  const [cursor, setCursor] = useState(() => monthStart(new Date()));
  const [selectedDate, setSelectedDate] = useState(today);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    setSelectedDate(today);
  }, [today]);

  const days = useMemo(() => {
    const first = monthStart(cursor);
    const firstWeekday = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const cells: Array<{ key: string; day: number; inMonth: boolean }> = [];

    for (let i = 0; i < firstWeekday; i++) cells.push({ key: `b-${i}`, day: 0, inMonth: false });
    for (let day = 1; day <= daysInMonth; day++) {
      const key = toKey(first.getFullYear(), first.getMonth(), day);
      cells.push({ key, day, inMonth: true });
    }
    while (cells.length % 7 !== 0) cells.push({ key: `a-${cells.length}`, day: 0, inMonth: false });
    return cells;
  }, [cursor]);

  const byDate = useMemo(() => {
    const m = new Map<string, AppointmentRow[]>();
    for (const a of appointments) {
      if (!a.date) continue;
      const arr = m.get(a.date) ?? [];
      arr.push(a);
      m.set(a.date, arr);
    }
    return m;
  }, [appointments]);

  const agenda = selectedDate ? (byDate.get(selectedDate) ?? []) : [];

  const goToday = () => {
    const n = new Date();
    setCursor(monthStart(n));
    setSelectedDate(todayKey());
  };

  if (!hydrated) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1.2fr,0.8fr]">
        <section className="h-[520px] rounded-xl border border-gray-200 bg-white" />
        <section className="h-64 rounded-xl border border-gray-200 bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {dataSource === "demo" ? (
        <p className="text-xs text-gray-400">Demo-Daten aktiv — verbinden Sie Google Sheets für Live-Termine.</p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.2fr,0.8fr]">
        <section className="relative overflow-hidden rounded-xl border border-gray-200 bg-white p-5">
          {integrationMode ? (
            <div className="pointer-events-none absolute inset-x-5 top-16 z-10 rounded-xl border border-blue-100 bg-white/80 px-4 py-3 shadow-sm backdrop-blur-md">
              <p className="text-sm font-medium text-gray-900">Kalender-Integration bereit</p>
              <p className="mt-1 text-xs leading-relaxed text-gray-500">
                In dieser Demo werden keine Termine importiert. Der Kalender bleibt bedienbar und kann später mit
                Google Calendar, Outlook oder dem Kanzlei-System verbunden werden.
              </p>
            </div>
          ) : null}
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">{monthLabel(cursor)}</h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={goToday}
                className="rounded-md border border-gray-200 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50"
              >
                Heute
              </button>
              <button
                type="button"
                onClick={() => setCursor((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
                className="rounded-md border border-gray-200 px-2 py-1 text-sm hover:bg-gray-50"
                aria-label="Vorheriger Monat"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => setCursor((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
                className="rounded-md border border-gray-200 px-2 py-1 text-sm hover:bg-gray-50"
                aria-label="Nächster Monat"
              >
                →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-500">
            {weekday.map((d) => (
              <div key={d} className="py-2 font-medium">
                {d}
              </div>
            ))}
          </div>

          <div className={integrationMode ? "grid grid-cols-7 gap-1 blur-[1px]" : "grid grid-cols-7 gap-1"}>
            {days.map((c) => {
              if (!c.inMonth) return <div key={c.key} className="h-20 rounded-md bg-gray-50" />;
              const items = byDate.get(c.key) ?? [];
              const active = selectedDate === c.key;
              const isToday = c.key === today;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setSelectedDate(c.key)}
                  className={`h-20 rounded-md border p-2 text-left transition ${
                    active
                      ? "border-gray-900 bg-gray-50 ring-1 ring-gray-900"
                      : isToday
                        ? "border-blue-300 bg-blue-50/50 hover:border-blue-400"
                        : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className={`text-sm font-medium ${isToday ? "text-blue-700" : "text-gray-900"}`}>
                    {c.day}
                    {isToday ? <span className="ml-1 text-[10px] font-normal text-blue-500">Heute</span> : null}
                  </div>
                  {items.length > 0 ? (
                    <div className="mt-2 truncate text-xs font-medium text-blue-600">
                      {items.length} Termin{items.length > 1 ? "e" : ""}
                    </div>
                  ) : (
                    <div className="mt-2 text-xs text-gray-300">—</div>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-gray-900">Tagesansicht</h3>
          <p className="mt-1 text-xs text-gray-500">
            {selectedDate ? formatSelectedDate(selectedDate) : "Datum wählen"}
          </p>
          <div className="mt-4 space-y-3">
            {agenda.length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-200 py-8 text-center text-sm text-gray-400">
                Keine Termine für dieses Datum.
              </p>
            ) : (
              agenda
                .sort((a, b) => a.time.localeCompare(b.time))
                .map((a) => (
                  <div key={a.id} className="rounded-lg border border-gray-200 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-gray-900">{a.patient_name || "Mandant"}</p>
                      <span className="shrink-0 rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
                        {a.time} Uhr
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-600">{a.treatment || "Beratung"}</p>
                    <p className="mt-1 text-xs text-gray-400">{a.phone || "Keine Nummer"}</p>
                    {a.duration_min ? (
                      <p className="mt-1 text-xs text-gray-400">{a.duration_min} Min.</p>
                    ) : null}
                  </div>
                ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
