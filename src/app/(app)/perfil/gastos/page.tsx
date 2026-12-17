import { requireUser } from "@/lib/auth";
import { formatDay, tm, dur, euros, isPast, nowMadrid } from "@/lib/schedule";
import { currentMonth, isMonth, userMonth, monthLabel } from "@/lib/billing";
import { monthLines, sumAccount, monthStatus } from "@/lib/ledger";
import { AccountCards, TONE } from "../../admin/cuentas/ui";
import Link from "next/link";
import { Screen } from "../../../chrome";
import { MonthNav } from "../../month-nav";

export default async function Gastos({
  searchParams,
}: PageProps<"/perfil/gastos">) {
  const user = await requireUser();
  const { m } = (await searchParams) as { m?: string };
  const current = currentMonth();
  const month = isMonth(m) && m <= current ? m : current;
  const { padel, room, slots, cents } = await userMonth(user.id, month);
  const history = await monthLines(user.id);
  const account = sumAccount(history);
  const today = nowMadrid().day;
  // Pádel y sala juntos, por fecha.
  const items = [
    ...padel.map((b) => ({
      key: `p${b.group}`,
      day: b.day,
      sort: `${b.day} ${String(b.start).padStart(4, "0")}`,
      what: `Pádel · ${tm(b.start)}–${tm(b.start + b.slots * 30)} · ${dur(b.slots)}`,
      pending: !isPast(b.day, b.start),
      cents: b.cents,
    })),
    ...room.map((r) => ({
      key: `r${r.id}`,
      day: r.day,
      sort: `${r.day} 0000`,
      what: "Sala de la comunidad · día completo",
      pending: r.day >= today,
      cents: r.cents,
    })),
  ].sort((a, b) => a.sort.localeCompare(b.sort));
  const parts = [
    slots ? `${dur(slots)} de pádel` : "",
    room.length
      ? `${room.length} ${room.length === 1 ? "día" : "días"} de sala`
      : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Screen title="Mis gastos" back="/perfil" sheetClass="bg-surface">
      <h2 className="mb-3 text-lg font-extrabold">Tu cuenta</h2>
      <AccountCards a={account} />
      <p className="mt-2 text-xs text-muted">
        Se cobra en el recibo de la comunidad lo ya disfrutado. Lo reservado que
        aún no ha llegado no se debe todavía.
      </p>

      {history.length > 0 && (
        <>
          <h2 className="mb-2 mt-6 text-lg font-extrabold">Historial</h2>
          <ul className="divide-y divide-stone-100 overflow-hidden rounded-2xl bg-white">
            {history.map((l) => {
              const st = monthStatus(l, current);
              return (
                <li key={l.month}>
                  <Link
                    href={`/perfil/gastos?m=${l.month}`}
                    className={`flex items-center justify-between gap-3 px-5 py-3 ${l.month === month ? "bg-surface" : ""}`}
                  >
                    <span className="font-semibold">{monthLabel(l.month)}</span>
                    <span className="flex items-center gap-2">
                      <span className="font-bold tabular-nums">
                        {euros(l.used + l.booked)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE[st.tone]}`}
                      >
                        {st.label}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <h2 className="mb-3 mt-6 text-lg font-extrabold">Detalle del mes</h2>
      <MonthNav base="/perfil/gastos" month={month} current={current} />

      <div className="mt-5 rounded-2xl bg-brand p-5 text-white">
        <p className="text-sm text-white/70">
          Total del mes (reservado y disfrutado)
        </p>
        <p className="text-[34px] font-extrabold leading-tight">
          {euros(cents)}
        </p>
        <p className="text-sm text-white/70">
          {parts ? `${parts} · ` : ""}se cobra en el recibo de la comunidad
        </p>
      </div>

      {items.length === 0 ? (
        <p className="mt-5 rounded-2xl bg-white p-6 text-center text-muted">
          No hay reservas este mes.
        </p>
      ) : (
        <ul className="mt-5 divide-y divide-stone-100 overflow-hidden rounded-2xl bg-white">
          {items.map((it) => (
            <li
              key={it.key}
              className="flex items-center justify-between gap-3 px-5 py-3.5"
            >
              <span>
                <span className="block font-semibold first-letter:uppercase">
                  {formatDay(it.day, {
                    weekday: "long",
                    day: "numeric",
                    month: "short",
                  })}
                </span>
                <span className="block text-sm text-muted">
                  {it.what}
                  {it.pending && " · pendiente"}
                </span>
              </span>
              <span className="font-bold tabular-nums">{euros(it.cents)}</span>
            </li>
          ))}
        </ul>
      )}
    </Screen>
  );
}
