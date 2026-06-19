"use client";

import { useId, useMemo, useState } from "react";
import { APP } from "@/lib/kanzlei";

type FieldProps = {
  label: string;
  value: string;
  help: string;
  suffix?: string;
  min?: number;
  step?: number;
  onChange: (value: string) => void;
};

function eur(n: number): string {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
}

function numberFmt(n: number, digits = 1): string {
  return new Intl.NumberFormat("de-DE", { maximumFractionDigits: digits }).format(n);
}

function parseNum(raw: string, fallback: number, allowZero = false): number {
  const n = parseFloat(raw.replace(",", "."));
  if (!Number.isFinite(n)) return fallback;
  if (allowZero ? n < 0 : n <= 0) return fallback;
  return n;
}

function pct(raw: string, fallback: number): number {
  return Math.min(100, Math.max(0, parseNum(raw, fallback, true))) / 100;
}

function HelpIcon({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        aria-label={text}
        className="inline-grid h-4 w-4 cursor-help place-items-center rounded-full border border-gray-300 bg-white text-[10px] font-semibold text-gray-500 outline-none transition hover:border-gray-500 hover:text-gray-900 focus-visible:border-gray-900 focus-visible:ring-2 focus-visible:ring-gray-200"
      >
        i
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-6 z-20 hidden w-64 -translate-x-1/2 rounded-lg border border-gray-200 bg-gray-900 px-3 py-2 text-xs font-normal leading-relaxed text-white shadow-lg group-hover:block group-focus-within:block"
      >
        {text}
        <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-l border-t border-gray-200 bg-gray-900" />
      </span>
    </span>
  );
}

function Field({ label, value, help, suffix, min = 0, step = 1, onChange }: FieldProps) {
  const id = useId();
  return (
    <div className="block">
      <div className="flex items-center gap-1.5">
        <label htmlFor={id} className="text-sm text-gray-500">
        {label}
        </label>
        <HelpIcon text={help} />
      </div>
      <div className="mt-1.5 flex rounded-lg border border-gray-200 bg-white focus-within:border-gray-400">
        <input
          id={id}
          type="number"
          min={min}
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg px-3 py-2.5 text-sm text-gray-900 outline-none"
        />
        {suffix ? <span className="grid place-items-center border-l border-gray-100 px-3 text-sm text-gray-400">{suffix}</span> : null}
      </div>
    </div>
  );
}

function MetricCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <article className="rounded-xl border border-gray-200 bg-white p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-gray-900">{value}</p>
      {hint ? <p className="mt-1 text-xs leading-relaxed text-gray-500">{hint}</p> : null}
    </article>
  );
}

export function RoiCalculator() {
  const [callsPerDay, setCallsPerDay] = useState("45");
  const [affectedPct, setAffectedPct] = useState("25");
  const [mandateValue, setMandateValue] = useState("2500");
  const [conversionRate, setConversionRate] = useState("5");
  const [monthlyAgentPrice, setMonthlyAgentPrice] = useState(String(APP.pricing.monthlyEur));

  const result = useMemo(() => {
    const monthlyAffectedCalls = parseNum(callsPerDay, 45) * 20 * pct(affectedPct, 25);
    const monthlyLostMandates = monthlyAffectedCalls * pct(conversionRate, 5);
    const monthlyRevenueLost = monthlyLostMandates * parseNum(mandateValue, 2500);
    const monthlyPrice = parseNum(monthlyAgentPrice, APP.pricing.monthlyEur, true);
    const roi = monthlyPrice > 0 ? monthlyRevenueLost / monthlyPrice : 0;

    return {
      monthlyAffectedCalls,
      monthlyLostMandates,
      monthlyRevenueLost,
      monthlyPrice,
      roi,
    };
  }, [affectedPct, callsPerDay, conversionRate, mandateValue, monthlyAgentPrice]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">ROI Kalkulation</h1>
        <p className="mt-1 text-sm text-gray-500">
          Berechnet den monatlichen Wert von verpassten oder verschwendeten Anrufen im Verhältnis zum monatlichen Agentenpreis.
        </p>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-gray-900">Monatlicher Umsatzverlust</h2>
        <p className="mt-1 text-sm text-gray-500">
          Formel: Betroffene Anrufe × Abschlussquote = verlorene Mandate. Verlorene Mandate × Ø Mandatswert = Umsatzverlust.
        </p>
        <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <Field
            label="Anrufe pro Tag"
            help="Durchschnittliche Anzahl eingehender Anrufe an einem Arbeitstag."
            value={callsPerDay}
            onChange={setCallsPerDay}
          />
          <Field
            label="Verschwendet oder verpasst"
            help="Anteil der Anrufe, die verloren gehen, unbeantwortet bleiben oder unqualifiziert Zeit binden."
            value={affectedPct}
            suffix="%"
            onChange={setAffectedPct}
          />
          <Field
            label="Ø Mandatswert"
            help="Durchschnittlicher Umsatz eines gewonnenen Mandats."
            value={mandateValue}
            suffix="€"
            onChange={setMandateValue}
          />
          <Field
            label="Abschlussquote"
            help="Realistischer Anteil der betroffenen Anrufe, aus denen bei guter Annahme und Nachbearbeitung tatsächlich ein Mandat geworden wäre."
            value={conversionRate}
            suffix="%"
            onChange={setConversionRate}
          />
          <Field
            label="Monatlicher Agentenpreis"
            help="Monatliche Kosten des KI-Agenten. Der ROI ist Umsatzverlust geteilt durch diesen Preis."
            value={monthlyAgentPrice}
            suffix="€"
            onChange={setMonthlyAgentPrice}
          />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Betroffene Anrufe / Monat"
          value={numberFmt(result.monthlyAffectedCalls, 1)}
          hint="Anrufe pro Tag × 20 Arbeitstage × betroffener Anteil."
        />
        <MetricCard
          label="Verlorene Mandate / Monat"
          value={numberFmt(result.monthlyLostMandates, 1)}
          hint="Betroffene Anrufe × Abschlussquote."
        />
        <MetricCard
          label="Umsatzverlust / Monat"
          value={eur(result.monthlyRevenueLost)}
          hint="Verlorene Mandate × Ø Mandatswert."
        />
        <MetricCard
          label="ROI"
          value={result.roi > 0 ? `${numberFmt(result.roi, 1)}×` : "—"}
          hint={`Umsatzverlust geteilt durch ${eur(result.monthlyPrice)} Agentenpreis.`}
        />
      </section>
    </div>
  );
}
