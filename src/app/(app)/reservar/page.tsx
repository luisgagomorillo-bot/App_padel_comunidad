import Link from "next/link";
import { Lock, UtensilsCrossed, Check, Hourglass, Clock } from "lucide-react";
import { requireUser } from "@/lib/auth";
import {
  SLOT,
  nowMadrid,
  isValidDay,
  addDays,
  daysBetween,
  formatDay,
  hh,
  tm,
  dur,
  getSettings,
  lastBookableDay,
  aheadLabel,
  euros,
} from "@/lib/schedule";
import { getDaySlots, type Slot } from "@/lib/slots";
import { actingFor, listViviendas } from "@/lib/acting";
import { Flash } from "@/lib/messages";
import { bookAction, cancelAction } from "../../actions";
import { Screen } from "../../chrome";
import { SubmitButton } from "../../ui";
import { ScrollIntoView } from "./scroll";
import { ActingFor } from "../acting-for";

/**
 * Filas de la lista: cada franja libre va sola; las reservas se muestran como un bloque
 * (inicio–fin) y las franjas seguidas de comida, pasadas, bloqueadas o aún no abiertas se agrupan.
 */
type Row =
  | { kind: "free"; slot: Extract<Slot, { state: "free" }> }
  | { kind: "mine"; slot: Extract<Slot, { state: "mine" }> }
  | { kind: "taken"; slot: Extract<Slot, { state: "taken" }> }
  | { kind: "lunch" | "past" | "blocked"; from: number; to: number }
  | {
      kind: "later";
      from: number;
      to: number;
      opens: { day: string; min: number };
    };

function toRows(slots: Slot[]): Row[] {
  const rows: Row[] = [];
  for (const s of slots) {
    const prev = rows.at(-1);
    switch (s.state) {
      case "free":
        rows.push({ kind: "free", slot: s });
        break;
      case "mine":
        if (s.first) rows.push({ kind: "mine", slot: s });
        break;
      case "taken":
        if (s.first) rows.push({ kind: "taken", slot: s });
        break;
      case "later":
        if (prev?.kind === "later" && prev.to === s.min) prev.to += SLOT;
        else
          rows.push({
            kind: "later",
            from: s.min,
            to: s.min + SLOT,
            opens: s.opens,
          });
        break;
      default:
        if (prev && prev.kind === s.state && "to" in prev && prev.to === s.min)
          prev.to += SLOT;
        else rows.push({ kind: s.state, from: s.min, to: s.min + SLOT });
    }
  }
  return rows;
}

export default async function Reservar({
  searchParams,
}: PageProps<"/reservar">) {
  const user = await requireUser();
  const sp = (await searchParams) as {
    d?: string;
    e?: string;
    ok?: string;
    para?: string;
    g?: string;
  };
  const today = nowMadrid().day;
  const last = lastBookableDay(await getSettings());
  let day = isValidDay(sp.d) && sp.d >= today ? sp.d : today;
  if (day > last) day = last;
  // Administración: puede ver y reservar el día como si fuera otra vivienda.
  const target = await actingFor(user, sp.para);
  const who = target ?? user;
  const q = target ? `&para=${target.id}` : "";
  const viviendas = user.is_admin ? await listViviendas() : [];
  const { settings, slots, used, left } = await getDaySlots(day, who);

  // Solo se muestran los días que tienen alguna franja dentro de la antelación permitida.
  const days = Array.from({ length: daysBetween(today, last) + 1 }, (_, i) =>
    addDays(today, i),
  );
  const freeCount = slots.filter(
    (s) => s.state === "free" || s.state === "blocked",
  ).length;
  const price = settings.slot_price_cents;

  return (
    <Screen title="Reservar pista">
      <Flash e={sp.e} ok={sp.ok} />
      {user.is_admin && (
        <ActingFor
          base={`/reservar?d=${day}`}
          current={target?.id ?? null}
          viviendas={viviendas}
        />
      )}

      <div className="no-scrollbar -mx-5 flex snap-x gap-2 overflow-x-auto px-5 pb-1 pt-1">
        {days.map((d) => {
          const active = d === day;
          return (
            <Link
              key={d}
              id={active ? "day-active" : undefined}
              href={`/reservar?d=${d}${q}`}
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

      <div className="mb-1 mt-6 flex items-baseline justify-between">
        <h2 className="text-[22px] font-extrabold tracking-tight first-letter:uppercase">
          {formatDay(day)}
        </h2>
        <span className="text-sm text-muted">
          {freeCount} {freeCount === 1 ? "libre" : "libres"}
        </span>
      </div>
      <p className="mb-4 flex items-center gap-1.5 text-sm text-muted">
        <Clock className="size-4" />
        {target && (
          <strong className="text-ink">{target.display_name}: </strong>
        )}
        {target
          ? used === 0
            ? `puede reservar hasta ${dur(settings.max_slots)} este día`
            : left > 0
              ? `lleva ${dur(used)} este día · le quedan ${dur(left)}`
              : `ya tiene ${dur(used)} este día (el máximo)`
          : used === 0
            ? `Puedes reservar hasta ${dur(settings.max_slots)} este día`
            : left > 0
              ? `Llevas ${dur(used)} este día · te quedan ${dur(left)}`
              : `Ya tienes ${dur(used)} este día (el máximo)`}
      </p>

      <ul className="stage space-y-2">
        {toRows(slots).map((r) => (
          <SlotRow
            key={"slot" in r ? r.slot.min : r.from}
            row={r}
            day={day}
            isAdmin={user.is_admin}
            price={price}
            para={target?.id}
            fresh={Number(sp.g) || 0}
          />
        ))}
      </ul>

      <p className="mt-6 text-center text-xs text-muted">
        Horario {hh(settings.open_hour)}–{hh(settings.close_hour)} · Comida{" "}
        {hh(settings.lunch_start)}–{hh(settings.lunch_end)} · {euros(price)} la
        media hora (recibo de la comunidad) · Máximo {dur(settings.max_slots)}{" "}
        por vivienda y día · Hasta {aheadLabel(settings.max_ahead)} de
        antelación
      </p>
    </Screen>
  );
}

const ROW =
  "flex min-h-[56px] items-center justify-between gap-3 rounded-2xl px-4 py-2.5";

function Time({ from, to, dim }: { from: number; to: number; dim?: boolean }) {
  return (
    <span
      className={`shrink-0 whitespace-nowrap text-[16px] font-bold tabular-nums ${dim ? "opacity-50" : ""}`}
    >
      {tm(from)} <span className="font-medium text-muted">– {tm(to)}</span>
    </span>
  );
}

function SlotRow({
  row: r,
  day,
  isAdmin,
  price,
  para,
  fresh,
}: {
  row: Row;
  day: string;
  isAdmin: boolean;
  price: number;
  para?: number;
  fresh: number; // grupo recién reservado: se confirma con un pulso
}) {
  const paraInput = para ? (
    <input type="hidden" name="para" value={para} />
  ) : null;
  switch (r.kind) {
    case "free": {
      const s = r.slot;
      return (
        <li id={`m${s.min}`}>
          <details
            name="franja"
            className="group rounded-2xl bg-white ring-1 ring-stone-200 open:ring-2 open:ring-brand"
          >
            <summary
              className={`${ROW} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
            >
              <Time from={s.min} to={s.min + SLOT} />
              <span className="rounded-full bg-brand px-5 py-2 text-sm font-bold text-white group-open:bg-surface group-open:text-ink">
                <span className="group-open:hidden">Reservar</span>
                <span className="hidden group-open:inline">Cerrar</span>
              </span>
            </summary>
            <form action={bookAction} className="px-4 pb-4">
              <input type="hidden" name="day" value={day} />
              <input type="hidden" name="start" value={s.min} />
              {paraInput}
              <p className="mb-2 text-sm text-muted">
                ¿Cuánto tiempo? Empieza a las {tm(s.min)}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3].map((n) =>
                  s.options.includes(n) ? (
                    <SubmitButton
                      key={n}
                      name="n"
                      value={n}
                      className="flex flex-col items-center rounded-xl py-2"
                    >
                      <span className="text-[15px]">{dur(n)}</span>
                      <span className="text-xs font-medium opacity-80">
                        {tm(s.min)}–{tm(s.min + n * SLOT)} · {euros(n * price)}
                      </span>
                    </SubmitButton>
                  ) : (
                    <span
                      key={n}
                      className="flex flex-col items-center rounded-xl bg-surface py-2 text-sm font-bold text-muted opacity-60"
                    >
                      <span className="text-[15px]">{dur(n)}</span>
                      <span className="text-xs font-medium">No disponible</span>
                    </span>
                  ),
                )}
              </div>
            </form>
          </details>
        </li>
      );
    }
    case "mine": {
      const s = r.slot;
      return (
        <li
          id={`m${s.min}`}
          className={`${ROW} bg-accent-soft ring-2 ring-accent ${s.group === fresh ? "animate-confirm" : ""}`}
        >
          {s.group === fresh && (
            <ScrollIntoView id={`m${s.min}`} block="center" />
          )}
          <Time from={s.min} to={s.end} />
          <span className="flex items-center gap-2">
            <span className="flex items-center gap-1 text-sm font-bold text-[#c2410c]">
              <Check className="size-4" /> {para ? "De la vivienda" : "Tuya"}
              {s.started && " · empezada"}
            </span>
            {(!s.started || isAdmin) && (
              <CancelForm
                id={s.group}
                day={day}
                para={para}
                label="Cancelar"
                confirm="¿Cancelar tu reserva?"
              />
            )}
          </span>
        </li>
      );
    }
    case "taken": {
      const s = r.slot;
      return (
        <li id={`m${s.min}`} className={`${ROW} bg-surface`}>
          <Time from={s.min} to={s.end} dim />
          <span className="flex min-w-0 items-center gap-2 text-sm text-muted">
            <Lock className="size-4 shrink-0" />
            <span className="min-w-0 truncate">
              <strong className="text-ink">{s.who}</strong>
            </span>
            {isAdmin && (
              <CancelForm
                id={s.group}
                day={day}
                para={para}
                label="Anular"
                confirm={`¿Anular la reserva de ${s.who}?`}
              />
            )}
          </span>
        </li>
      );
    }
    case "lunch":
      return (
        <li
          className={`${ROW} bg-[repeating-linear-gradient(135deg,#f3f5f6_0_10px,#eceff0_10px_20px)] text-muted`}
        >
          <Time from={r.from} to={r.to} dim />
          <span className="flex items-center gap-1.5 text-sm">
            <UtensilsCrossed className="size-4" /> Comida
          </span>
        </li>
      );
    case "blocked":
      return (
        <li className={`${ROW} bg-white ring-1 ring-stone-100`}>
          <Time from={r.from} to={r.to} dim />
          <span className="text-right text-sm text-muted">
            {para
              ? "Libre · la vivienda ya tiene su máximo"
              : "Libre · ya tienes tu máximo"}
          </span>
        </li>
      );
    case "later":
      return (
        <li className={`${ROW} bg-white ring-1 ring-stone-100`}>
          <Time from={r.from} to={r.to} dim />
          <span className="flex items-center gap-1.5 text-right text-sm text-muted">
            <Hourglass className="size-4 shrink-0" />
            Se abre {openDay(r.opens.day)} a las {tm(r.opens.min)}
          </span>
        </li>
      );
    case "past":
      return (
        <li className={`${ROW} opacity-40`}>
          <Time from={r.from} to={r.to} />
          <span className="text-sm text-muted">Pasado</span>
        </li>
      );
  }
}

function CancelForm({
  id,
  day,
  label,
  confirm,
  para,
}: {
  id: number;
  day: string;
  para?: number;
  label: string;
  confirm: string;
}) {
  return (
    <form action={cancelAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="day" value={day} />
      <input type="hidden" name="from" value="reservar" />
      {para && <input type="hidden" name="para" value={para} />}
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
