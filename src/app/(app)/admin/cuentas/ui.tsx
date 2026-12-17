import { euros } from "@/lib/schedule";
import type { Account } from "@/lib/ledger";

/** Cuatro cifras de una cuenta: disfrutado, pagado, debe y reservado. */
export function AccountCards({ a }: { a: Account }) {
  const items: [string, number, string][] = [
    ["Debe", a.owed, a.owed > 0 ? "text-red-600" : "text-ink"],
    ["Disfrutado", a.used, "text-ink"],
    ["Pagado", a.paid, "text-ink"],
    ["Reservado", a.booked, "text-ink"],
  ];
  return (
    <div className="grid grid-cols-2 gap-3 text-center">
      {items.map(([k, v, cls]) => (
        <div key={k} className="rounded-2xl bg-white p-3">
          <p className="text-xs text-muted">{k}</p>
          <p className={`text-xl font-extrabold tabular-nums ${cls}`}>
            {euros(v)}
          </p>
        </div>
      ))}
    </div>
  );
}

export const TONE = {
  ok: "bg-brand-soft text-brand-dark",
  due: "bg-red-50 text-red-700",
  muted: "bg-surface text-muted",
};
