import "server-only";
import { query } from "./db";
import {
  SLOT,
  getSettings,
  slotStarts,
  isLunch,
  isPast,
  isTooFar,
  opensAt,
  type Settings,
} from "./schedule";
import type { User } from "./auth";

/**
 * Estado de cada franja de media hora. Una reserva (grupo) puede ocupar varias franjas seguidas;
 * `first` marca la primera franja del grupo, que es donde se muestra el botón de cancelar.
 */
export type Slot =
  | { min: number; state: "free"; options: number[] } // options: duraciones posibles (en franjas) empezando aquí
  | { min: number; state: "lunch" }
  | { min: number; state: "past" }
  | { min: number; state: "blocked" } // libre, pero la vivienda ya ha gastado su máximo ese día
  | { min: number; state: "later"; opens: { day: string; min: number } } // aún fuera de la antelación permitida
  | {
      min: number;
      state: "mine";
      group: number;
      first: boolean;
      started: boolean;
      end: number;
    }
  | {
      min: number;
      state: "taken";
      group: number;
      first: boolean;
      who: string;
      end: number;
    };

type Row = {
  user_id: number;
  start_min: number;
  group_id: number;
  display_name: string;
};

export async function getDaySlots(
  day: string,
  user: User,
): Promise<{ settings: Settings; slots: Slot[]; used: number; left: number }> {
  const [settings, bookings] = await Promise.all([
    getSettings(),
    query<Row>(
      `select b.user_id, b.start_min, b.group_id, u.display_name
         from bookings b join users u on u.id = b.user_id where b.day = $1`,
      [day],
    ),
  ]);
  const byMin = new Map(bookings.map((b) => [b.start_min, b]));
  const used = bookings.filter((b) => b.user_id === user.id).length;
  const left = Math.max(0, settings.max_slots - used);
  const groupStart = new Map<number, number>();
  const groupEnd = new Map<number, number>();
  for (const b of bookings) {
    groupStart.set(
      b.group_id,
      Math.min(groupStart.get(b.group_id) ?? Infinity, b.start_min),
    );
    groupEnd.set(
      b.group_id,
      Math.max(groupEnd.get(b.group_id) ?? -Infinity, b.start_min + SLOT),
    );
  }

  /** ¿Se puede reservar la franja que empieza en `m`? (sin mirar el cupo) */
  const open = (m: number) =>
    m < settings.close_hour * 60 &&
    !isLunch(m, settings) &&
    !byMin.has(m) &&
    !isPast(day, m) &&
    !isTooFar(day, m, settings);

  const slots = slotStarts(settings).map((min): Slot => {
    const b = byMin.get(min);
    if (b) {
      const first = groupStart.get(b.group_id) === min;
      const end = groupEnd.get(b.group_id)!;
      if (b.user_id === user.id)
        return {
          min,
          state: "mine",
          group: b.group_id,
          first,
          end,
          started: isPast(day, groupStart.get(b.group_id)!),
        };
      return {
        min,
        state: "taken",
        group: b.group_id,
        first,
        who: b.display_name,
        end,
      };
    }
    if (isLunch(min, settings)) return { min, state: "lunch" };
    if (isPast(day, min)) return { min, state: "past" };
    if (isTooFar(day, min, settings))
      return { min, state: "later", opens: opensAt(day, min, settings) };
    if (left === 0) return { min, state: "blocked" };
    const options: number[] = [];
    for (let n = 1; n <= left && open(min + (n - 1) * SLOT); n++)
      options.push(n);
    return { min, state: "free", options };
  });
  return { settings, slots, used, left };
}

export type Booking = {
  group: number;
  day: string;
  start: number;
  slots: number;
  cents: number;
};

/** Reservas futuras (aún no empezadas) de una vivienda, agrupadas. */
export async function getUpcoming(
  userId: number,
  today: string,
): Promise<Booking[]> {
  const rows = await query<Booking>(
    `select group_id as "group", day::text as day, min(start_min)::int as start, count(*)::int as slots, sum(price_cents)::int as cents
       from bookings where user_id = $1 and day >= $2
      group by group_id, day order by day, start limit 30`,
    [userId, today],
  );
  return rows.filter((b) => !isPast(b.day, b.start));
}
