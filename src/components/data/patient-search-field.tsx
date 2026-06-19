"use client";

import { searchPatients } from "@/app/actions/dental-actions";
import type { PatientRow } from "@/lib/sheet-layout";
import { useCallback, useEffect, useState } from "react";

export function PatientSearchField(props: {
  onSelect: (p: PatientRow) => void;
}) {
  const { onSelect } = props;
  const [q, setQ] = useState("");
  const [results, setResults] = useState<PatientRow[]>([]);
  const [open, setOpen] = useState(false);

  const runSearch = useCallback(async (term: string) => {
    if (term.trim().length < 2) {
      setResults([]);
      return;
    }
    try {
      const rows = await searchPatients(term);
      setResults(rows.slice(0, 8));
    } catch {
      setResults([]);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void runSearch(q), 250);
    return () => clearTimeout(t);
  }, [q, runSearch]);

  return (
    <div className="relative">
      <label className="flex flex-col gap-1 text-xs font-medium text-zinc-500">
        Patient suchen (Name, Telefon oder Geburtsdatum)
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Name, Nummer oder Geburtsdatum …"
          className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        />
      </label>
      {open && results.length > 0 ? (
        <ul className="absolute z-30 mt-1 max-h-48 w-full overflow-auto rounded-xl border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
          {results.map((p, i) => (
            <li key={`${p.phone}-${p.date_of_birth}-${p.name}-${i}`}>
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm hover:bg-teal-50 dark:hover:bg-teal-950/40"
                onClick={() => {
                  onSelect(p);
                  setQ(`${p.name} (${p.phone})`);
                  setOpen(false);
                }}
              >
                <span className="font-medium">{p.name || "—"}</span>
                <span className="ml-2 text-zinc-500">{p.phone}</span>
                {p.date_of_birth ? (
                  <span className="ml-2 text-zinc-400">· geb. {p.date_of_birth}</span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
