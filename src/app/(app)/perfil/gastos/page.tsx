import { requireUser } from "@/lib/auth";
import { formatDay, hh, euros, isPast } from "@/lib/schedule";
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
  const { rows, cents } = await userMonth(user.id, month);

  return (
    <Screen title="Mis gastos" back="/perfil" sheetClass="bg-surface">
      <MonthNav base="/perfil/gastos" month={month} current={current} />

      <div className="mt-5 rounded-2xl bg-brand p-5 text-white">
        <p className="text-sm text-white/70">Total del mes</p>
        <p className="text-[34px] font-extrabold leading-tight">
          {euros(cents)}
        </p>
        <p className="text-sm text-white/70">
          {rows.length}{" "}
          {rows.length === 1 ? "hora reservada" : "horas reservadas"} · se cobra
          en el recibo de la comunidad
        </p>
      </div>

      {rows.length === 0 ? (
        <p className="mt-5 rounded-2xl bg-white p-6 text-center text-muted">
          No hay reservas este mes.
        </p>
      ) : (
        <ul className="mt-5 divide-y divide-stone-100 overflow-hidden rounded-2xl bg-white">
          {rows.map((b) => (
            <li
              key={b.id}
              className="flex items-center justify-between gap-3 px-5 py-3.5"
            >
              <span>
                <span className="block font-semibold first-letter:uppercase">
                  {formatDay(b.day, {
                    weekday: "long",
                    day: "numeric",
                    month: "short",
                  })}
                </span>
                <span className="block text-sm text-muted">
                  {hh(b.hour)}–{hh(b.hour + 1)}
                  {!isPast(b.day, b.hour) &&
                    " · pendiente de jugar"}
                </span>
              </span>
              <span className="font-bold tabular-nums">
                {euros(b.price_cents)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Screen>
  );
}
