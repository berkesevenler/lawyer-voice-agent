"use client";

import { useEffect, useMemo, useState } from "react";
import type { DemoCallRow } from "@/lib/demo-data";
import { computeOverviewStats } from "@/lib/call-stats";

function PhoneIcon() {
  return (
    <svg className="h-5 w-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg className="h-5 w-5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function PercentIcon() {
  return (
    <svg className="h-5 w-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L15 9M9.75 9.75h.008v.008H9.75V9.75zm4.5 4.5h.008v.008h-.008v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function KpiCard({
  label,
  value,
  icon,
  trend,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  trend?: string;
}) {
  return (
    <article className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-start justify-between">
        <p className="text-sm text-gray-500">{label}</p>
        {icon}
      </div>
      <p className="mt-3 text-3xl font-semibold text-gray-900">{value}</p>
      {trend ? (
        <p className="mt-1 flex items-center gap-1 text-xs text-emerald-600">
          <span>↗</span> {trend}
        </p>
      ) : null}
    </article>
  );
}

function CallsBarChart({ dayStats }: { dayStats: { label: string; calls: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const maxY = Math.max(8, ...dayStats.map((d) => d.calls));
  const chartH = 160;
  const chartW = 480;
  const padL = 28;
  const padB = 28;
  const padT = 8;
  const innerW = chartW - padL - 8;
  const innerH = chartH - padB - padT;
  const barW = dayStats.length ? innerW / dayStats.length - 8 : 40;

  const yTicks = [0, 2, 4, 6, 8].filter((t) => t <= maxY);
  if (!yTicks.includes(maxY) && maxY > 8) yTicks.push(maxY);

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full" role="img" aria-label="Anrufe pro Tag">
        {yTicks.map((tick) => {
          const y = padT + innerH - (tick / maxY) * innerH;
          return (
            <g key={tick}>
              <line x1={padL} y1={y} x2={chartW - 4} y2={y} stroke="#e5e7eb" strokeDasharray="4 4" />
              <text x={padL - 6} y={y + 4} textAnchor="end" className="fill-gray-400 text-[10px]">
                {tick}
              </text>
            </g>
          );
        })}
        {dayStats.map((d, i) => {
          const x = padL + i * (innerW / dayStats.length) + 4;
          const h = (d.calls / maxY) * innerH;
          const y = padT + innerH - h;
          return (
            <g key={d.label}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx={3}
                fill="#3b82f6"
                opacity={hover === i ? 1 : 0.85}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              />
              <text x={x + barW / 2} y={chartH - 8} textAnchor="middle" className="fill-gray-400 text-[10px]">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
      {hover !== null && dayStats[hover] ? (
        <div className="pointer-events-none absolute left-1/2 top-8 -translate-x-1/2 rounded-md border border-gray-200 bg-white px-3 py-2 text-xs shadow-md">
          <p className="font-medium text-gray-900">{dayStats[hover].label}</p>
          <p className="text-gray-600">Anrufe: {dayStats[hover].calls}</p>
        </div>
      ) : null}
    </div>
  );
}

function SuccessLineChart({ dayStats }: { dayStats: { label: string; successRate: number }[] }) {
  const chartH = 160;
  const chartW = 480;
  const padL = 32;
  const padB = 28;
  const padT = 8;
  const innerW = chartW - padL - 8;
  const innerH = chartH - padB - padT;

  const points = dayStats.map((d, i) => {
    const x = padL + (dayStats.length <= 1 ? innerW / 2 : (i / (dayStats.length - 1)) * innerW);
    const y = padT + innerH - (d.successRate / 100) * innerH;
    return { x, y, ...d };
  });

  const pathD =
    points.length > 0
      ? points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ")
      : "";

  return (
    <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full" role="img" aria-label="Erfolgsrate über Zeit">
      {[0, 25, 50, 75, 100].map((tick) => {
        const y = padT + innerH - (tick / 100) * innerH;
        return (
          <g key={tick}>
            <line x1={padL} y1={y} x2={chartW - 4} y2={y} stroke="#e5e7eb" strokeDasharray="4 4" />
            <text x={padL - 6} y={y + 4} textAnchor="end" className="fill-gray-400 text-[10px]">
              {tick}
            </text>
          </g>
        );
      })}
      {pathD ? <path d={pathD} fill="none" stroke="#10b981" strokeWidth={2} /> : null}
      {points.map((p) => (
        <g key={p.label}>
          <circle cx={p.x} cy={p.y} r={4} fill="#10b981" />
          <text x={p.x} y={chartH - 8} textAnchor="middle" className="fill-gray-400 text-[10px]">
            {p.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function UebersichtDashboard({
  calls,
  dataSource,
  loadError,
  referenceNow,
}: {
  calls: DemoCallRow[];
  dataSource: "sheets" | "demo";
  loadError?: string;
  referenceNow: number;
}) {
  const [hydrated, setHydrated] = useState(false);
  const [range, setRange] = useState<30 | 7 | 90>(30);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const stats = useMemo(() => {
    const cutoff = referenceNow - range * 24 * 60 * 60 * 1000;
    const filtered = calls.filter((c) => {
      const t = new Date(c.started_at).getTime();
      return !Number.isNaN(t) && t >= cutoff;
    });
    return computeOverviewStats(filtered);
  }, [calls, range, referenceNow]);

  if (!hydrated) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Übersicht</h1>
          <div className="h-8 w-32 rounded-lg bg-gray-100" />
        </div>
        <section className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 rounded-xl border border-gray-200 bg-white p-5">
              <div className="h-4 w-24 rounded bg-gray-100" />
              <div className="mt-4 h-8 w-16 rounded bg-gray-100" />
            </div>
          ))}
        </section>
        <section className="grid gap-4 lg:grid-cols-2">
          <div className="h-64 rounded-xl border border-gray-200 bg-white" />
          <div className="h-64 rounded-xl border border-gray-200 bg-white" />
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Übersicht</h1>
        <select
          value={range}
          onChange={(e) => setRange(Number(e.target.value) as 30 | 7 | 90)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 outline-none focus:border-gray-400"
        >
          <option value={7}>Letzte 7 Tage</option>
          <option value={30}>Letzte 30 Tage</option>
          <option value={90}>Letzte 90 Tage</option>
        </select>
      </div>

      {loadError ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {loadError}
        </p>
      ) : null}

      {dataSource === "demo" ? (
        <p className="text-xs text-gray-400">Demo-Daten aktiv — verbinden Sie Google Sheets für Live-Daten.</p>
      ) : null}

      <section className="grid gap-4 md:grid-cols-3">
        <KpiCard label="Anrufe" value={String(stats.totalCalls)} icon={<PhoneIcon />} trend="+100.0%" />
        <KpiCard label="Durchschnittliche Dauer" value={stats.avgDuration} icon={<ClockIcon />} trend="+100.0%" />
        <KpiCard label="Erfolgsrate" value={`${stats.successRate}%`} icon={<PercentIcon />} trend="+100.0%" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-gray-900">Anrufe pro Tag</h2>
          <p className="text-xs text-gray-500">Anzahl der täglichen Anrufe</p>
          <div className="mt-4">
            {stats.dayStats.length > 0 ? (
              <CallsBarChart dayStats={stats.dayStats} />
            ) : (
              <p className="py-12 text-center text-sm text-gray-400">Keine Anrufe im gewählten Zeitraum.</p>
            )}
          </div>
        </article>

        <article className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-gray-900">Erfolgsrate</h2>
          <p className="text-xs text-gray-500">Erfolgsrate über Zeit</p>
          <div className="mt-4">
            {stats.dayStats.length > 0 ? (
              <SuccessLineChart dayStats={stats.dayStats} />
            ) : (
              <p className="py-12 text-center text-sm text-gray-400">Keine Daten im gewählten Zeitraum.</p>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
