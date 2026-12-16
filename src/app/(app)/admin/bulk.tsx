"use client";

import { useState, useSyncExternalStore } from "react";

const FORM = "bulk-delete";

// Contador compartido de casillas marcadas.
let checked = 0;
const subs = new Set<() => void>();
const set = (n: number) => {
  checked = n;
  subs.forEach((s) => s());
};
const count = () =>
  document.querySelectorAll<HTMLInputElement>(`input[form="${FORM}"]:checked`)
    .length;

export function RowCheck({ id, label }: { id: number; label: string }) {
  return (
    <input
      type="checkbox"
      name="ids"
      value={id}
      form={FORM}
      aria-label={`Marcar ${label}`}
      onChange={() => set(count())}
      className="size-5 shrink-0 accent-[#02172d]"
    />
  );
}

export function BulkBar({
  action,
}: {
  action: (f: FormData) => Promise<void>;
}) {
  const n = useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => checked,
    () => 0,
  );
  const [all, setAll] = useState(false);
  return (
    <form
      id={FORM}
      action={action}
      onSubmit={(e) => {
        if (
          !window.confirm(
            `¿Borrar ${n} vivienda(s) y todas sus reservas? No se puede deshacer.`,
          )
        )
          e.preventDefault();
      }}
      className="flex items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2"
    >
      <button
        type="button"
        onClick={() => {
          document
            .querySelectorAll<HTMLInputElement>(`input[form="${FORM}"]`)
            .forEach((c) => (c.checked = !all));
          setAll(!all);
          set(count());
        }}
        className="text-sm font-semibold text-brand"
      >
        {all ? "Desmarcar todas" : "Marcar todas"}
      </button>
      <button
        disabled={n === 0}
        className="rounded-full bg-white px-4 py-1.5 text-sm font-bold text-red-600 ring-1 ring-red-200 disabled:opacity-40"
      >
        Borrar marcadas ({n})
      </button>
    </form>
  );
}
