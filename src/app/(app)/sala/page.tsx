import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Check,
  CalendarDays,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import {
  getSettings,
  nowMadrid,
  isValidDay,
  addDays,
  formatDay,
  euros,
  roomDaysLabel,
} from "@/lib/schedule";
import {
  currentMonth,
  isMonth,
  shiftMonth,
  monthLabel,
  monthRange,
} from "@/lib/billing";
import { roomBookings, roomLastDay } from "@/lib/room";
import { actingFor, listViviendas } from "@/lib/acting";
import { Flash } from "@/lib/messages";
import { bookRoomAction, cancelRoomAction } from "../../room-actions";
import { Screen } from "../../chrome";
import { SubmitButton } from "../../ui";
import { ActingFor } from "../acting-for";

const WEEK = ["L", "M", "X", "J", "V", "S", "D"];

export default async function Sala({ searchParams }: PageProps<"/sala">) {
  const user = await requireUser();
  const sp = (await searchParams) as {
    m?: string;
    d?: string;
    e?: string;
    ok?: string;
    para?: string;
  };
  const s = await getSettings();
  const today = nowMadrid().day;
  const last = roomLastDay(s);
  const first = currentMonth();
  const lastMonth = last.slice(0, 7);
  const month =
    isMonth(sp.m) && sp.m >= first && sp.m <= lastMonth ? sp.m : first;
  const sel =
    isValidDay(sp.d) && sp.d.startsWith(month) && sp.d >= today && sp.d <= last
      ? sp.d
      : null;

  const { from, to } = monthRange(month);
  const lastOfMonth = addDays(to, -1);
  const booked = await roomBookings(from, lastOfMonth);

  // Rejilla de lunes a domingo; huecos vacíos antes del día 1.
  const lead = (new Date(`${from}T12:00:00Z`).getUTCDay() + 6) % 7;
  const days = Array.from({ length: Number(lastOfMonth.slice(8)) }, (_, i) =>
    addDays(from, i),
  );
  const chosen = sel ? booked.get(sel) : undefined;
  // Administración: puede reservar en nombre de una vivienda.
  const target = await actingFor(user, sp.para);
  const who = target ?? user;
  const q = target ? `&para=${target.id}` : "";
  const viviendas = user.is_admin ? await listViviendas() : [];
  const paraInput = target ? (
    <input type="hidden" name="para" value={target.id} />
  ) : null;

  const nav =
    "grid size-10 place-items-center rounded-full bg-white shadow-sm ring-1 ring-stone-200";

  return (
    <Screen title="Sala de la comunidad">
      <Flash e={sp.e} ok={sp.ok} />
      {user.is_admin && (
        <ActingFor
          base={`/sala?m=${month}${sel ? `&d=${sel}` : ""}`}
          current={target?.id ?? null}
          viviendas={viviendas}
        />
      )}

      <p className="text-sm text-muted">
        Se reserva por días completos ·{" "}
        <strong className="text-ink">{euros(s.room_price_cents)} el día</strong>{" "}
        · hasta {roomDaysLabel(s.room_max_days)} de antelación
      </p>

      <div className="mt-5 flex items-center justify-between">
        {month > first ? (
          <Link
            href={`/sala?m=${shiftMonth(month, -1)}${q}`}
            className={nav}
            aria-label="Mes anterior"
          >
            <ChevronLeft className="size-5" />
          </Link>
        ) : (
          <span className={`${nav} opacity-30`}>
            <ChevronLeft className="size-5" />
          </span>
        )}
        <h2 className="text-xl font-extrabold">{monthLabel(month)}</h2>
        {month < lastMonth ? (
          <Link
            href={`/sala?m=${shiftMonth(month, 1)}${q}`}
            className={nav}
            aria-label="Mes siguiente"
          >
            <ChevronRight className="size-5" />
          </Link>
        ) : (
          <span className={`${nav} opacity-30`}>
            <ChevronRight className="size-5" />
          </span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
        {WEEK.map((w) => (
          <span key={w} className="pb-1 text-xs font-bold text-muted">
            {w}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`x${i}`} />
        ))}
        {days.map((d) => {
          const b = booked.get(d);
          const out = d < today || d > last;
          const mine = b?.user_id === who.id;
          const n = Number(d.slice(8));
          const base =
            "relative grid aspect-square place-items-center rounded-xl text-[15px] font-bold transition";
          const ring = d === sel ? " ring-2 ring-ink ring-offset-2" : "";
          if (out)
            return (
              <span key={d} className={`${base} text-stone-300`}>
                {n}
              </span>
            );
          const cls = mine
            ? "bg-accent text-white"
            : b
              ? "bg-stone-200 text-stone-500 line-through decoration-2"
              : "bg-brand-soft text-brand-dark active:scale-95";
          return (
            <Link
              key={d}
              href={`/sala?m=${month}&d=${d}${q}`}
              className={`${base} ${cls}${ring}`}
              aria-label={formatDay(d)}
            >
              {n}
              {d === today && (
                <span className="absolute bottom-1 size-1 rounded-full bg-current" />
              )}
            </Link>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <Legend cls="bg-brand-soft" label="Libre" />
        <Legend cls="bg-stone-200" label="Reservada" />
        <Legend cls="bg-accent" label={target ? "De la vivienda" : "Tuya"} />
      </div>

      <div className="mt-6">
        {!sel ? (
          <p className="flex items-center gap-3 rounded-2xl bg-surface p-4 text-muted">
            <CalendarDays className="size-5 shrink-0" /> Toca un día del
            calendario para reservar la sala.
          </p>
        ) : (
          <div
            className={`rounded-2xl bg-white p-5 ring-1 ring-stone-200 ${
              sp.ok === "salareservada" || sp.ok === "reservadapara"
                ? "animate-confirm"
                : ""
            }`}
          >
            <p className="text-[19px] font-extrabold first-letter:uppercase">
              {formatDay(sel)}
            </p>
            {!chosen ? (
              <form
                action={bookRoomAction}
                className="mt-3 flex items-center justify-between gap-3"
              >
                <span className="text-muted">
                  Libre · día completo ·{" "}
                  <strong className="text-ink">
                    {euros(s.room_price_cents)}
                  </strong>
                </span>
                <input type="hidden" name="day" value={sel} />
                {paraInput}
                <SubmitButton className="rounded-full px-5">
                  Reservar sala
                </SubmitButton>
              </form>
            ) : chosen.user_id === who.id ? (
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 font-bold text-[#c2410c]">
                  <Check className="size-5" />{" "}
                  {target
                    ? `Reservada · ${target.display_name}`
                    : "Reservada por ti"}
                </span>
                {sel > today || user.is_admin ? (
                  <form action={cancelRoomAction}>
                    <input type="hidden" name="id" value={chosen.id} />
                    {paraInput}
                    <SubmitButton
                      variant="danger"
                      className="rounded-full px-4"
                      confirm="¿Cancelar la reserva de la sala?"
                    >
                      Cancelar
                    </SubmitButton>
                  </form>
                ) : (
                  <span className="text-sm text-muted">
                    Es hoy: ya no se puede cancelar
                  </span>
                )}
              </div>
            ) : (
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-muted">
                  <Lock className="size-4" /> Reservada ·{" "}
                  <strong className="text-ink">{chosen.who}</strong>
                </span>
                {user.is_admin && (
                  <form action={cancelRoomAction}>
                    <input type="hidden" name="id" value={chosen.id} />
                    {paraInput}
                    <SubmitButton
                      variant="danger"
                      className="rounded-full px-4"
                      confirm={`¿Anular la reserva de ${chosen.who}?`}
                    >
                      Anular
                    </SubmitButton>
                  </form>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Screen>
  );
}

function Legend({ cls, label }: { cls: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`size-3 rounded ${cls}`} /> {label}
    </span>
  );
}
