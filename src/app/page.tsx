import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { getSettings, nowMadrid, isValidDay, addDays, formatDay, hh, hours, isLunch, isPast } from "@/lib/schedule";
import { Flash } from "@/lib/messages";
import { bookAction, cancelAction } from "./actions";
import { Header } from "./header";
import { SubmitButton } from "./ui";

type Booking = { id: number; user_id: number; hour: number; display_name: string };

export default async function Home({ searchParams }: PageProps<"/">) {
  const user = await requireUser();
  const sp = (await searchParams) as { d?: string; e?: string; ok?: string };
  const today = nowMadrid().day;
  const day = isValidDay(sp.d) && sp.d >= today ? sp.d : today;

  const [settings, bookings, mine] = await Promise.all([
    getSettings(),
    query<Booking>(
      `select b.id, b.user_id, b.hour, u.display_name
         from bookings b join users u on u.id = b.user_id
        where b.day = $1`,
      [day],
    ),
    query<{ id: number; day: string; hour: number }>(
      `select id, day::text as day, hour from bookings
        where user_id = $1 and day >= $2 order by day, hour limit 20`,
      [user.id, today],
    ),
  ]);
  const upcoming = mine.filter((b) => !isPast(b.day, b.hour));
  const byHour = new Map(bookings.map((b) => [b.hour, b]));
  const hasBookingToday = bookings.some((b) => b.user_id === user.id);

  const stripStart = addDays(day, -3) < today ? today : addDays(day, -3);
  const strip = Array.from({ length: 7 }, (_, i) => addDays(stripStart, i));

  return (
    <>
      <Header user={user} />
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5">
        <Flash e={sp.e} ok={sp.ok} />

        {upcoming.length > 0 && (
          <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
            <h2 className="mb-2 text-sm font-semibold text-stone-500">Tus próximas reservas</h2>
            <ul className="divide-y divide-stone-100">
              {upcoming.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2">
                  <Link href={`/?d=${b.day}`} className="font-medium first-letter:uppercase hover:underline">
                    {formatDay(b.day)} · {hh(b.hour)}–{hh(b.hour + 1)}
                  </Link>
                  <form action={cancelAction}>
                    <input type="hidden" name="id" value={b.id} />
                    <input type="hidden" name="day" value={day} />
                    <SubmitButton variant="danger" className="px-3 py-1.5" confirm="¿Cancelar esta reserva?">
                      Cancelar
                    </SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="rounded-2xl bg-white shadow-sm ring-1 ring-stone-200">
          <div className="flex items-center justify-between gap-2 border-b border-stone-100 p-3">
            {day > today ? (
              <Link href={`/?d=${addDays(day, -1)}`} className="rounded-lg px-3 py-2 text-lg hover:bg-stone-100" aria-label="Día anterior">
                ‹
              </Link>
            ) : (
              <span className="px-3 py-2 text-lg text-stone-300">‹</span>
            )}
            <form className="flex items-center gap-2">
              <input
                type="date"
                name="d"
                defaultValue={day}
                min={today}
                className="rounded-lg border border-stone-300 px-2 py-1.5 text-sm"
              />
              <button className="rounded-lg bg-stone-100 px-3 py-1.5 text-sm font-medium hover:bg-stone-200">Ir</button>
            </form>
            <Link href={`/?d=${addDays(day, 1)}`} className="rounded-lg px-3 py-2 text-lg hover:bg-stone-100" aria-label="Día siguiente">
              ›
            </Link>
          </div>

          <div className="grid grid-cols-7 gap-1 p-2">
            {strip.map((d) => {
              const active = d === day;
              return (
                <Link
                  key={d}
                  href={`/?d=${d}`}
                  className={`rounded-xl py-2 text-center text-xs transition ${
                    active ? "bg-emerald-800 text-white" : "hover:bg-stone-100"
                  }`}
                >
                  <div className="capitalize opacity-80">{formatDay(d, { weekday: "short" }).replace(".", "")}</div>
                  <div className="text-base font-bold">{formatDay(d, { day: "numeric" })}</div>
                </Link>
              );
            })}
          </div>

          <h1 className="px-4 pt-2 text-lg font-bold first-letter:uppercase">
            {day === today ? "Hoy, " : ""}
            {formatDay(day)}
          </h1>

          <ul className="space-y-2 p-3">
            {hours(settings).map((h) => {
              const b = byHour.get(h);
              const label = `${hh(h)} – ${hh(h + 1)}`;
              const base = "flex items-center justify-between gap-3 rounded-xl px-4 py-3";

              if (isLunch(h, settings)) {
                return (
                  <li key={h} className={`${base} bg-stone-100 text-stone-400`}>
                    <span className="font-medium whitespace-nowrap tabular-nums">{label}</span>
                    <span className="text-right text-sm">Comida · no disponible</span>
                  </li>
                );
              }
              if (b && b.user_id === user.id) {
                return (
                  <li key={h} className={`${base} bg-lime-100 ring-2 ring-lime-400`}>
                    <span className="font-semibold whitespace-nowrap tabular-nums">{label}</span>
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-emerald-900">Tu reserva</span>
                      {!isPast(day, h) && (
                        <form action={cancelAction}>
                          <input type="hidden" name="id" value={b.id} />
                          <input type="hidden" name="day" value={day} />
                          <SubmitButton variant="danger" className="px-3 py-1.5" confirm="¿Cancelar esta reserva?">
                            Cancelar
                          </SubmitButton>
                        </form>
                      )}
                    </span>
                  </li>
                );
              }
              if (b) {
                return (
                  <li key={h} className={`${base} bg-stone-200/70 text-stone-500`}>
                    <span className="font-medium whitespace-nowrap tabular-nums line-through decoration-stone-400">{label}</span>
                    <span className="flex items-center gap-2 text-sm">
                      Ocupada · <strong className="text-stone-700">{b.display_name}</strong>
                      {user.is_admin && !isPast(day, h) && (
                        <form action={cancelAction}>
                          <input type="hidden" name="id" value={b.id} />
                          <input type="hidden" name="day" value={day} />
                          <SubmitButton variant="danger" className="px-2 py-1 text-xs" confirm={`¿Anular la reserva de ${b.display_name}?`}>
                            Anular
                          </SubmitButton>
                        </form>
                      )}
                    </span>
                  </li>
                );
              }
              if (isPast(day, h)) {
                return (
                  <li key={h} className={`${base} text-stone-400`}>
                    <span className="whitespace-nowrap tabular-nums">{label}</span>
                    <span className="text-sm">Pasada</span>
                  </li>
                );
              }
              if (hasBookingToday) {
                return (
                  <li key={h} className={`${base} bg-stone-50 text-stone-500 ring-1 ring-stone-200`}>
                    <span className="font-medium whitespace-nowrap tabular-nums">{label}</span>
                    <span className="text-right text-sm">Libre · ya tienes tu hora</span>
                  </li>
                );
              }
              return (
                <li key={h} className={`${base} bg-emerald-50 ring-1 ring-emerald-200`}>
                  <span className="font-semibold whitespace-nowrap tabular-nums text-emerald-950">{label}</span>
                  <form action={bookAction}>
                    <input type="hidden" name="day" value={day} />
                    <input type="hidden" name="hour" value={h} />
                    <SubmitButton className="px-4 py-1.5">Reservar</SubmitButton>
                  </form>
                </li>
              );
            })}
          </ul>
        </section>

        <p className="pb-6 text-center text-xs text-stone-500">
          Horario {hh(settings.open_hour)}–{hh(settings.close_hour)} · Comida {hh(settings.lunch_start)}–{hh(settings.lunch_end)} sin
          reservas · Máximo 1 hora por vivienda y día
        </p>
      </main>
    </>
  );
}
