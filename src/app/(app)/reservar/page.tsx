import Link from "next/link";
import {
  Lock,
  UtensilsCrossed,
  Check,
  CalendarSearch,
  Hourglass,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import {
  nowMadrid,
  isValidDay,
  addDays,
  formatDay,
  hh,
  getSettings,
  lastBookableDay,
  aheadLabel,
  euros,
} from "@/lib/schedule";
import { getDaySlots, type Slot } from "@/lib/slots";
import { Flash } from "@/lib/messages";
import { bookAction, cancelAction } from "../../actions";
import { Screen } from "../../chrome";
import { SubmitButton } from "../../ui";
import { ScrollIntoView } from "./scroll";

export default async function Reservar({
  searchParams,
}: PageProps<"/reservar">) {
  const user = await requireUser();
  const sp = (await searchParams) as { d?: string; e?: string; ok?: string };
  const today = nowMadrid().day;
  const last = lastBookableDay(await getSettings());
  let day = isValidDay(sp.d) && sp.d >= today ? sp.d : today;
  if (last && day > last) day = last;
  const { settings, slots } = await getDaySlots(day, user);

  // Con límite de antelación solo se muestran los días que tienen alguna hora reservable.
  const count = last
    ? Math.round(
        (Date.parse(`${last}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) /
          86_400_000,
      ) + 1
    : 30;
  const horizon = addDays(today, count - 1);
  const start = day > horizon ? addDays(day, -3) : today;
  const days = Array.from({ length: count }, (_, i) => addDays(start, i));
  const freeCount = slots.filter((s) => s.state === "free").length;

  return (
    <Screen title="Reservar pista">
      <Flash e={sp.e} ok={sp.ok} />

      <div className="no-scrollbar -mx-5 flex snap-x gap-2 overflow-x-auto px-5 pb-1 pt-1">
        {days.map((d) => {
          const active = d === day;
          return (
            <Link
              key={d}
              id={active ? "day-active" : undefined}
              href={`/reservar?d=${d}`}
              className={`flex w-[58px] shrink-0 snap-start flex-col items-center rounded-2xl py-2.5 transition ${
                active ? "bg-ink text-white" : "bg-surface text-ink"
              }`}
            >
              <span
                className={`text-[12px] font-medium capitalize ${active ? "text-white/70" : "text-muted"}`}
              >
                {d === today
                  ? "Hoy"
                  : formatDay(d, { weekday: "short" }).replace(".", "")}
              </span>
              <span className="text-xl font-extrabold">
                {formatDay(d, { day: "numeric" })}
              </span>
              <span
                className={`text-[11px] capitalize ${active ? "text-white/70" : "text-muted"}`}
              >
                {formatDay(d, { month: "short" }).replace(".", "")}
              </span>
            </Link>
          );
        })}
      </div>
      <ScrollIntoView id="day-active" />

      {!last && (
        <form className="mt-3 flex items-center gap-2 rounded-2xl bg-surface px-3 py-2">
          <CalendarSearch className="size-5 text-muted" />
          <input
            type="date"
            name="d"
            defaultValue={day}
            min={today}
            aria-label="Elegir otra fecha"
            className="min-w-0 flex-1 bg-transparent py-1 text-[15px] outline-none"
          />
          <button className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold shadow-sm">
            Ir
          </button>
        </form>
      )}

      <div className="mb-3 mt-6 flex items-baseline justify-between">
        <h2 className="text-[22px] font-extrabold tracking-tight first-letter:uppercase">
          {formatDay(day)}
        </h2>
        <span className="text-sm text-muted">
          {freeCount} {freeCount === 1 ? "libre" : "libres"}
        </span>
      </div>

      <ul className="space-y-2.5">
        {slots.map((s) => (
          <SlotRow
            key={s.hour}
            slot={s}
            day={day}
            isAdmin={user.is_admin}
            price={euros(settings.price_cents)}
          />
        ))}
      </ul>

      <p className="mt-6 text-center text-xs text-muted">
        Horario {hh(settings.open_hour)}–{hh(settings.close_hour)} · Comida{" "}
        {hh(settings.lunch_start)}–{hh(settings.lunch_end)} · {euros(settings.price_cents)}/hora (recibo de la comunidad) · Máximo 1
        hora por vivienda y día
        {settings.max_ahead > 0 &&
          ` · Hasta ${aheadLabel(settings.max_ahead)} de antelación`}
      </p>
    </Screen>
  );
}

function SlotRow({
  slot: s,
  day,
  isAdmin,
  price,
}: {
  slot: Slot;
  day: string;
  isAdmin: boolean;
  price: string;
}) {
  const time = (
    <span className="w-[118px] shrink-0 whitespace-nowrap text-[17px] font-bold tabular-nums">
      {hh(s.hour)}{" "}
      <span className="font-medium text-muted">– {hh(s.hour + 1)}</span>
    </span>
  );
  const row =
    "flex min-h-[64px] items-center justify-between gap-3 rounded-2xl px-4 py-3";

  switch (s.state) {
    case "free":
      return (
        <li
          id={`h${s.hour}`}
          className={`${row} bg-white ring-1 ring-stone-200`}
        >
          {time}
          <form action={bookAction}>
            <input type="hidden" name="day" value={day} />
            <input type="hidden" name="hour" value={s.hour} />
            <SubmitButton className="rounded-full px-5">
              Reservar · {price}
            </SubmitButton>
          </form>
        </li>
      );
    case "mine":
      return (
        <li
          id={`h${s.hour}`}
          className={`${row} bg-accent-soft ring-2 ring-accent`}
        >
          {time}
          <span className="flex items-center gap-2">
            <span className="flex items-center gap-1 text-sm font-bold text-[#c2410c]">
              <Check className="size-4" />{" "}
              {s.started ? "Tuya · ya empezada" : "Tuya"}
            </span>
            {!s.started && (
              <CancelForm
                id={s.id}
                day={day}
                label="Cancelar"
                confirm="¿Cancelar tu reserva?"
              />
            )}
          </span>
        </li>
      );
    case "taken":
      return (
        <li id={`h${s.hour}`} className={`${row} bg-surface`}>
          <span className="opacity-60">{time}</span>
          <span className="flex items-center gap-2 text-sm text-muted">
            <Lock className="size-4" />
            <span>
              Ocupada · <strong className="text-ink">{s.who}</strong>
            </span>
            {isAdmin && (
              <CancelForm
                id={s.id}
                day={day}
                label="Anular"
                confirm={`¿Anular la reserva de ${s.who}?`}
              />
            )}
          </span>
        </li>
      );
    case "lunch":
      return (
        <li
          className={`${row} bg-[repeating-linear-gradient(135deg,#f3f5f6_0_10px,#eceff0_10px_20px)] text-muted`}
        >
          <span className="opacity-60">{time}</span>
          <span className="flex items-center gap-1.5 text-sm">
            <UtensilsCrossed className="size-4" /> Comida
          </span>
        </li>
      );
    case "blocked":
      return (
        <li className={`${row} bg-white ring-1 ring-stone-100`}>
          <span className="opacity-50">{time}</span>
          <span className="text-right text-sm text-muted">
            Ya tienes tu hora
          </span>
        </li>
      );
    case "later":
      return (
        <li className={`${row} bg-white ring-1 ring-stone-100`}>
          <span className="opacity-50">{time}</span>
          <span className="flex items-center gap-1.5 text-right text-sm text-muted">
            <Hourglass className="size-4 shrink-0" />
            Se abre {openDay(s.opens.day)} a las {hh(s.opens.hour)}
          </span>
        </li>
      );
    case "past":
      return (
        <li className={`${row} opacity-40`}>
          {time}
          <span className="text-sm text-muted">Pasada</span>
        </li>
      );
  }
}

function CancelForm({
  id,
  day,
  label,
  confirm,
}: {
  id: number;
  day: string;
  label: string;
  confirm: string;
}) {
  return (
    <form action={cancelAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="day" value={day} />
      <input type="hidden" name="from" value="reservar" />
      <SubmitButton
        variant="danger"
        className="rounded-full px-3.5 py-1.5"
        confirm={confirm}
      >
        {label}
      </SubmitButton>
    </form>
  );
}

function openDay(d: string) {
  const today = nowMadrid().day;
  if (d === today) return "hoy";
  if (d === addDays(today, 1)) return "mañana";
  return `el ${formatDay(d, { weekday: "short", day: "numeric" }).replace(".", "")}`;
}
