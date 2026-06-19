"use client";

export type ViewEditMode = "view" | "edit";

export function ViewEditToggle(props: {
  mode: ViewEditMode;
  onChange: (mode: ViewEditMode) => void;
}) {
  const { mode, onChange } = props;
  const base =
    "rounded-lg px-4 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500";
  return (
    <div
      className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 dark:border-zinc-700 dark:bg-zinc-800/80"
      role="group"
      aria-label="Ansicht oder Bearbeitung"
    >
      <button
        type="button"
        onClick={() => onChange("view")}
        className={`${base} ${
          mode === "view"
            ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-900 dark:text-zinc-50"
            : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        }`}
      >
        Ansehen
      </button>
      <button
        type="button"
        onClick={() => onChange("edit")}
        className={`${base} ${
          mode === "edit"
            ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-900 dark:text-zinc-50"
            : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        }`}
      >
        Bearbeiten
      </button>
    </div>
  );
}
