import "server-only";
import { query } from "./db";
import { addDays, nowMadrid } from "./schedule";

/** Mes en formato YYYY-MM. Se cobra por el día en que se juega; las reservas canceladas se borran y no cuentan. */
export const isMonth = (m: string | undefined | null): m is string =>
  !!m && /^\d{4}-(0[1-9]|1[0-2])$/.test(m);
export const currentMonth = () => nowMadrid().day.slice(0, 7);

export function shiftMonth(m: string, n: number) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

export function monthRange(m: string) {
  const from = `${m}-01`;
  const to = addDays(`${shiftMonth(m, 1)}-01`, 0);
  return { from, to }; // [from, to)
}

export function monthLabel(m: string) {
  const s = new Intl.DateTimeFormat("es-ES", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${m}-15T12:00:00Z`));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Lo que debe cada vivienda en un mes: pádel (franjas de media hora) y sala (días). */
export type HomeCharge = {
  user_id: number;
  display_name: string;
  username: string;
  slots: number;
  padel_cents: number;
  room_days: number;
  room_cents: number;
  cents: number;
};

/** Resumen del mes por vivienda (solo las que han reservado algo). */
export async function monthSummary(m: string) {
  const { from, to } = monthRange(m);
  const rows = await query<HomeCharge>(
    `with c as (
        select user_id, count(*)::int as slots, sum(price_cents)::int as padel_cents, 0 as room_days, 0 as room_cents
          from bookings where day >= $1 and day < $2 group by user_id
        union all
        select user_id, 0, 0, count(*)::int, sum(price_cents)::int
          from room_bookings where day >= $1 and day < $2 group by user_id
      )
      select u.id as user_id, u.display_name, u.username,
             sum(c.slots)::int as slots, sum(c.padel_cents)::int as padel_cents,
             sum(c.room_days)::int as room_days, sum(c.room_cents)::int as room_cents,
             sum(c.padel_cents + c.room_cents)::int as cents
        from c join users u on u.id = c.user_id
       group by u.id, u.display_name, u.username
       order by u.id`,
    [from, to],
  );
  const total = rows.reduce(
    (a, r) => ({
      slots: a.slots + r.slots,
      padel_cents: a.padel_cents + r.padel_cents,
      room_days: a.room_days + r.room_days,
      room_cents: a.room_cents + r.room_cents,
      cents: a.cents + r.cents,
    }),
    { slots: 0, padel_cents: 0, room_days: 0, room_cents: 0, cents: 0 },
  );
  return { rows, total };
}

/** Reservas de una vivienda en un mes, con su precio: pádel agrupado por reserva y días de sala. */
export async function userMonth(userId: number, m: string) {
  const { from, to } = monthRange(m);
  const [padel, room] = await Promise.all([
    query<{
      group: number;
      day: string;
      start: number;
      slots: number;
      cents: number;
    }>(
      `select group_id as "group", day::text as day, min(start_min)::int as start, count(*)::int as slots, sum(price_cents)::int as cents
         from bookings where user_id = $1 and day >= $2 and day < $3
        group by group_id, day order by day, start`,
      [userId, from, to],
    ),
    query<{ id: number; day: string; cents: number }>(
      `select id, day::text as day, price_cents as cents from room_bookings
        where user_id = $1 and day >= $2 and day < $3 order by day`,
      [userId, from, to],
    ),
  ]);
  return {
    padel,
    room,
    slots: padel.reduce((a, r) => a + r.slots, 0),
    cents:
      padel.reduce((a, r) => a + r.cents, 0) +
      room.reduce((a, r) => a + r.cents, 0),
  };
}
