import { requireUser } from "@/lib/auth";
import { formatDay, tm, dur, euros, isPast, nowMadrid } from "@/lib/schedule";
import { currentMonth, isMonth, userMonth } from "@/lib/billing";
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
      <MonthNav base="/perfil/gastos" month={month} current={current} />

      <div className="mt-5 rounded-2xl bg-brand p-5 text-white">
        <p className="text-sm text-white/70">Total del mes</p>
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
