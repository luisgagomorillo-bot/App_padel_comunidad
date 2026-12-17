"use client";

import { useRouter } from "next/navigation";
import { UserRound } from "lucide-react";

/** Selector de administración: reservar para la propia cuenta o en nombre de una vivienda. */
export function ActingFor({
  base,
  current,
  viviendas,
}: {
  base: string; // ruta con los parámetros que hay que conservar, sin `para`
  current: number | null;
  viviendas: { id: number; display_name: string }[];
}) {
  const router = useRouter();
  return (
    <label
      className={`mb-4 flex items-center gap-3 rounded-2xl px-4 py-3 ${
        current ? "bg-accent-soft ring-2 ring-accent" : "bg-surface"
      }`}
    >
      <UserRound className="size-5 shrink-0 text-muted" />
      <span className="shrink-0 text-sm font-bold">Reservar para</span>
      <select
        aria-label="Reservar para"
        className="min-w-0 flex-1 rounded-xl bg-white px-3 py-2 text-[15px] font-semibold ring-1 ring-stone-200"
        value={current ?? ""}
        onChange={(e) => {
          const v = e.target.value;
          const sep = base.includes("?") ? "&" : "?";
          router.push(v ? `${base}${sep}para=${v}` : base);
        }}
      >
        <option value="">Mi cuenta (administración)</option>
        {viviendas.map((v) => (
          <option key={v.id} value={v.id}>
            {v.display_name}
          </option>
        ))}
      </select>
    </label>
  );
}
