"use client";

import { useState } from "react";

type Viv = { id: number; display_name: string };

/** "Bloque A · 2º V1" → grupo "Bloque A", piso "2º V1". Sin separador, va a "Otras". */
function split(name: string) {
  const i = name.indexOf(" · ");
  return i > 0
    ? { group: name.slice(0, i), unit: name.slice(i + 3) }
    : { group: "Otras", unit: name };
}

export function ViviendaPicker({
  viviendas,
  inputClass,
}: {
  viviendas: Viv[];
  inputClass: string;
}) {
  const groups = new Map<string, { id: number; unit: string }[]>();
  for (const v of viviendas) {
    const { group, unit } = split(v.display_name);
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group)!.push({ id: v.id, unit });
  }
  const [group, setGroup] = useState("");
  const [id, setId] = useState("");
  const units = groups.get(group) ?? [];

  return (
    <div className="grid grid-cols-2 gap-3">
      <label className="block">
        <span className="text-sm font-semibold">Bloque</span>
        <select
          name="bloque"
          required
          value={group}
          onChange={(e) => {
            setGroup(e.target.value);
            setId("");
          }}
          className={inputClass}
        >
          <option value="" disabled>
            Elige…
          </option>
          {[...groups.keys()].map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="text-sm font-semibold">Piso</span>
        <select
          name="vivienda"
          required
          value={id}
          disabled={!group}
          onChange={(e) => setId(e.target.value)}
          className={`${inputClass} disabled:opacity-50`}
        >
          <option value="" disabled>
            {group ? "Elige…" : "Antes, el bloque"}
          </option>
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.unit}
            </option>
          ))}
        </select>
      </label>
      <span className="col-span-2 -mt-1 block text-xs text-muted">
        Solo aparecen las viviendas que aún no tienen cuenta.
      </span>
    </div>
  );
}
