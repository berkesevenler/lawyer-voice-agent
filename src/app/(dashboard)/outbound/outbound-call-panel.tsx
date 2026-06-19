"use client";

import { getPatientUpcomingAppointments } from "@/app/actions/dental-actions";
import { PatientSearchField } from "@/components/data/patient-search-field";
import type { PatientRow } from "@/lib/sheet-layout";
import { useState } from "react";

type Kind = "reminder" | "followup" | "recall";
type Appt = { date: string; time: string; treatment: string };
type Phase = "idle" | "calling" | "done" | "error";

const KIND_LABELS: Record<Kind, string> = {
  reminder: "Terminerinnerung",
  followup: "Nachsorge / Befinden",
  recall: "Recall / Prophylaxe",
};

const inputCls =
  "rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 py-2.5 text-sm text-zinc-900 outline-none ring-teal-500/20 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";

const labelCls = "flex flex-col gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-400";

export function OutboundCallPanel() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [kind, setKind] = useState<Kind>("reminder");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [treatment, setTreatment] = useState("");
  const [appts, setAppts] = useState<Appt[]>([]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState<string | null>(null);

  const onSelectPatient = async (p: PatientRow) => {
    setName(p.name);
    setPhone(p.phone);
    setDob(p.date_of_birth ?? "");
    setMessage(null);
    setPhase("idle");
    try {
      setAppts(
        await getPatientUpcomingAppointments({
          phone: p.phone,
          name: p.name,
          date_of_birth: p.date_of_birth,
        }),
      );
    } catch {
      setAppts([]);
    }
  };

  const pickAppt = (a: Appt) => {
    setKind("reminder");
    setDate(a.date);
    setTime(a.time);
    setTreatment(a.treatment);
  };

  const startCall = async () => {
    if (!phone.trim()) {
      setPhase("error");
      setMessage("Bitte eine Telefonnummer angeben.");
      return;
    }
    setPhase("calling");
    setMessage(null);
    try {
      const res = await fetch("/api/staff/outbound", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          kind,
          patient_name: name,
          date_of_birth: dob,
          appointment_date: kind === "reminder" ? date : "",
          appointment_time: kind === "reminder" ? time : "",
          treatment,
        }),
      });
      const data = (await res.json()) as { call_id?: string; error?: string };
      if (!res.ok) {
        setPhase("error");
        setMessage(data.error ?? `Anruf fehlgeschlagen (${res.status})`);
        return;
      }
      setPhase("done");
      setMessage(`Anruf wird aufgebaut${data.call_id ? ` · ID ${data.call_id}` : ""}.`);
    } catch (e) {
      setPhase("error");
      setMessage(e instanceof Error ? e.message : "Anruf fehlgeschlagen.");
    }
  };

  const busy = phase === "calling";

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      {/* Patient picker */}
      <PatientSearchField onSelect={onSelectPatient} />

      {appts.length > 0 ? (
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Bevorstehende Termine – zum Übernehmen tippen:
          </span>
          <div className="flex flex-wrap gap-2">
            {appts.map((a, i) => (
              <button
                key={`${a.date}-${a.time}-${i}`}
                type="button"
                onClick={() => pickAppt(a)}
                className="rounded-lg border border-teal-200/70 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-900 hover:bg-teal-100 dark:border-teal-900/40 dark:bg-teal-950/40 dark:text-teal-100"
              >
                {a.date} · {a.time} · {a.treatment || "—"}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Name + phone + DOB (manual override) */}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className={labelCls}>
          Name
          <input
            className={inputCls}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Patientenname"
          />
        </label>
        <label className={labelCls}>
          Telefonnummer
          <input
            className={inputCls}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+49 …"
          />
        </label>
        <label className={labelCls}>
          Geburtsdatum
          <input
            className={inputCls}
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            placeholder="TT.MM.JJJJ"
          />
        </label>
      </div>

      {/* Call type */}
      <label className={labelCls}>
        Art des Anrufs
        <select
          className={inputCls}
          value={kind}
          onChange={(e) => setKind(e.target.value as Kind)}
        >
          {(Object.keys(KIND_LABELS) as Kind[]).map((k) => (
            <option key={k} value={k}>
              {KIND_LABELS[k]}
            </option>
          ))}
        </select>
      </label>

      {/* Conditional fields */}
      {kind === "reminder" ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <label className={labelCls}>
            Termindatum
            <input
              type="date"
              className={inputCls}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label className={labelCls}>
            Uhrzeit
            <input
              type="time"
              className={inputCls}
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </label>
          <label className={labelCls}>
            Behandlung
            <input
              className={inputCls}
              value={treatment}
              onChange={(e) => setTreatment(e.target.value)}
              placeholder="z. B. Professionelle Zahnreinigung"
            />
          </label>
        </div>
      ) : (
        <label className={labelCls}>
          Behandlung (optional)
          <input
            className={inputCls}
            value={treatment}
            onChange={(e) => setTreatment(e.target.value)}
            placeholder="z. B. Weisheitszahn-OP"
          />
        </label>
      )}

      {message ? (
        <p
          className={
            phase === "error"
              ? "text-sm text-rose-600 dark:text-rose-400"
              : "text-sm text-teal-700 dark:text-teal-300"
          }
          role={phase === "error" ? "alert" : undefined}
        >
          {message}
        </p>
      ) : null}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void startCall()}
          disabled={busy}
          className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          {busy ? "Anruf wird gestartet …" : "Anruf starten"}
        </button>
      </div>
    </div>
  );
}
