import "server-only";
import { query } from "./db";
import { nowMadrid } from "./schedule";

/**
 * Cuenta de cada vivienda, mes a mes.
 * - reservado: reservas que aún no han empezado (se pueden cancelar, no se deben todavía).
 * - disfrutado: reservas ya empezadas o días de sala ya llegados. Es lo que se cobra.
 * - pagado: lo que la administración ha marcado como cobrado ese mes.
 * - debe = disfrutado − pagado.
 */
export type MonthLine = {
  user_id: number;
  month: string;
  slots: number;
  room_days: number;
  booked: number; // céntimos aún no disfrutados
  used: number; // céntimos ya disfrutados
  paid: number; // céntimos pagados
};

export type Account = {
  booked: number;
  used: number;
  paid: number;
  owed: number;
};

/** Líneas mensuales (de una vivienda o de todas). */
export async function monthLines(userId?: number): Promise<MonthLine[]> {
  const now = nowMadrid();
  return query<MonthLine>(
    `with c as (
        select user_id, to_char(day, 'YYYY-MM') as month, 1 as slots, 0 as room_days,
               case when day < $1::date or (day = $1::date and start_min <= $2) then 0 else price_cents end as booked,
               case when day < $1::date or (day = $1::date and start_min <= $2) then price_cents else 0 end as used
          from bookings
        union all
        select user_id, to_char(day, 'YYYY-MM'), 0, 1,
               case when day <= $1::date then 0 else price_cents end,
               case when day <= $1::date then price_cents else 0 end
          from room_bookings
      ),
      m as (
        select user_id, month, sum(slots)::int as slots, sum(room_days)::int as room_days,
               sum(booked)::int as booked, sum(used)::int as used
          from c group by user_id, month
      )
      select coalesce(m.user_id, p.user_id) as user_id, coalesce(m.month, p.month) as month,
             coalesce(m.slots, 0) as slots, coalesce(m.room_days, 0) as room_days,
             coalesce(m.booked, 0) as booked, coalesce(m.used, 0) as used, coalesce(p.cents, 0) as paid
        from m full outer join payments p on p.user_id = m.user_id and p.month = m.month
       where ($3::int is null or coalesce(m.user_id, p.user_id) = $3::int)
       order by month desc`,
    [now.day, now.min, userId ?? null],
  );
}

export function sumAccount(lines: MonthLine[]): Account {
  const a = lines.reduce(
    (t, l) => ({
      booked: t.booked + l.booked,
      used: t.used + l.used,
      paid: t.paid + l.paid,
    }),
    { booked: 0, used: 0, paid: 0 },
  );
  return { ...a, owed: a.used - a.paid };
}

/** Estado de un mes: en curso, pagado o con importe pendiente. */
export function monthStatus(l: MonthLine, current: string) {
  const owed = l.used - l.paid;
  if (l.used === 0 && l.paid === 0)
    return { label: "Sin consumo", tone: "muted" as const, owed };
  if (owed <= 0)
    return {
      label: owed < 0 ? "A favor" : "Pagado",
      tone: "ok" as const,
      owed,
    };
  if (l.month >= current)
    return { label: "En curso", tone: "muted" as const, owed };
  return { label: "Pendiente", tone: "due" as const, owed };
}

/** Cuentas de todas las viviendas con algún movimiento, ordenadas por lo que deben. */
export async function allAccounts() {
  const [lines, users] = await Promise.all([
    monthLines(),
    query<{ id: number; display_name: string; username: string }>(
      "select id, display_name, username from users",
    ),
  ]);
  const byUser = new Map<number, MonthLine[]>();
  for (const l of lines)
    byUser.set(l.user_id, [...(byUser.get(l.user_id) ?? []), l]);
  const names = new Map(users.map((u) => [u.id, u]));
  const rows = [...byUser.entries()]
    .filter(([id]) => names.has(id))
    .map(([id, ls]) => {
      const u = names.get(id)!;
      return {
        id,
        display_name: u.display_name,
        username: u.username,
        ...sumAccount(ls),
        months: ls,
      };
    })
    .sort((a, b) => b.owed - a.owed || a.id - b.id);
  return { rows, total: sumAccount(lines) };
}
