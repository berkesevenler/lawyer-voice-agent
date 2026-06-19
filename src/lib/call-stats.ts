import type { DemoCallRow } from "@/lib/demo-data";

export type DayStat = {
  date: string;
  label: string;
  calls: number;
  successRate: number;
};

export function formatDurationClock(msStr: string): string {
  const ms = parseInt(msStr, 10);
  if (!ms || Number.isNaN(ms)) return "0:00";
  const totalSec = Math.round(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${String(sec).padStart(2, "0")}`;
}

function isSuccess(status: string): boolean {
  const s = status.toLowerCase().trim();
  return s === "done" || s === "callback" || s === "pending";
}

export function filterLast30Days(calls: DemoCallRow[]): DemoCallRow[] {
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  return calls.filter((c) => {
    if (!c.started_at) return false;
    const t = new Date(c.started_at).getTime();
    return !Number.isNaN(t) && t >= cutoff;
  });
}

export function computeOverviewStats(calls: DemoCallRow[]) {
  const totalCalls = calls.length;

  const avgMs = totalCalls
    ? Math.round(calls.reduce((sum, r) => sum + (parseInt(r.duration_ms || "0", 10) || 0), 0) / totalCalls)
    : 0;

  const successCount = calls.filter((r) => isSuccess(r.callback_status)).length;
  const successRate = totalCalls ? Math.round((successCount / totalCalls) * 1000) / 10 : 100;

  const dayMap = new Map<string, DemoCallRow[]>();
  for (const r of calls) {
    const key = r.started_at ? r.started_at.slice(0, 10) : "";
    if (!key) continue;
    const arr = dayMap.get(key) ?? [];
    arr.push(r);
    dayMap.set(key, arr);
  }

  const dayStats: DayStat[] = Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, rows]) => {
      const ok = rows.filter((r) => isSuccess(r.callback_status)).length;
      return {
        date,
        label: new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short" }).format(new Date(date)),
        calls: rows.length,
        successRate: rows.length ? Math.round((ok / rows.length) * 1000) / 10 : 0,
      };
    });

  return {
    totalCalls,
    avgDuration: formatDurationClock(String(avgMs)),
    successRate,
    dayStats,
  };
}
