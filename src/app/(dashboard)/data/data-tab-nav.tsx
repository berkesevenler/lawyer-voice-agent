"use client";

import Link from "next/link";
import { DATA_TAB_IDS, DATA_TAB_LABELS, type DataTabId } from "@/lib/data-tabs";

export function DataTabNav({ active }: { active: DataTabId }) {
  return (
    <nav className="flex flex-wrap gap-1 rounded-2xl border border-zinc-200/80 bg-white p-1 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      {DATA_TAB_IDS.map((id) => {
        const selected = id === active;
        return (
          <Link
            key={id}
            href={`/data?tab=${id}`}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              selected
                ? "bg-teal-700 text-white shadow-sm dark:bg-teal-600"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            }`}
          >
            {DATA_TAB_LABELS[id]}
          </Link>
        );
      })}
    </nav>
  );
}
