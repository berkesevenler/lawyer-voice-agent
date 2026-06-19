"use client";

import { useState } from "react";

export function TranscriptDrawer(props: { transcript: string; callId: string }) {
  const [open, setOpen] = useState(false);
  if (!props.transcript?.trim()) {
    return <span className="text-zinc-400">—</span>;
  }
  return (
    <>
      <button
        type="button"
        className="rounded-lg text-sm font-medium text-teal-700 underline-offset-2 hover:underline dark:text-teal-400"
        onClick={() => setOpen(true)}
      >
        Anzeigen
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[88vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-900">
            <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Transkript · {props.callId}</h2>
              <button
                type="button"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                onClick={() => setOpen(false)}
              >
                Schließen
              </button>
            </div>
            <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap p-5 text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
              {props.transcript}
            </pre>
          </div>
        </div>
      )}
    </>
  );
}
