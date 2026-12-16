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

export type HomeCharge = {
  user_id: number;
  display_name: string;
  username: string;
  hours: number;
  cents: number;
};

/** Resumen del mes por vivienda (solo las que han reservado). */
export async function monthSummary(m: string) {
  const { from, to } = monthRange(m);
  const rows = await query<HomeCharge>(
    `select u.id as user_id, u.display_name, u.username, count(*)::int as hours, sum(b.price_cents)::int as cents
       from bookings b join users u on u.id = b.user_id
      where b.day >= $1 and b.day < $2
      group by u.id, u.display_name, u.username
      order by u.id`,
    [from, to],
  );
  const total = rows.reduce(
    (a, r) => ({ hours: a.hours + r.hours, cents: a.cents + r.cents }),
    { hours: 0, cents: 0 },
  );
  return { rows, total };
}

/** Reservas de una vivienda en un mes, con su precio. */
export async function userMonth(userId: number, m: string) {
  const { from, to } = monthRange(m);
  const rows = await query<{
    id: number;
    day: string;
    hour: number;
    price_cents: number;
  }>(
    `select id, day::text as day, hour, price_cents from bookings
      where user_id = $1 and day >= $2 and day < $3 order by day, hour`,
    [userId, from, to],
  );
  return { rows, cents: rows.reduce((a, r) => a + r.price_cents, 0) };
}
