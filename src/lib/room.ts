import "server-only";
import { query } from "./db";
import { addDays, nowMadrid, type Settings } from "./schedule";

/** Sala de la comunidad: se reserva por días completos, una reserva por día. */
export type RoomDay = { id: number; user_id: number; who: string };

export function roomLastDay(s: Settings) {
  return addDays(nowMadrid().day, s.room_max_days);
}

/** Reservas de la sala entre dos días (incluidos), indexadas por día. */
export async function roomBookings(from: string, to: string) {
  const rows = await query<RoomDay & { day: string }>(
    `select r.id, r.user_id, r.day::text as day, u.display_name as who
       from room_bookings r join users u on u.id = r.user_id
      where r.day >= $1 and r.day <= $2`,
    [from, to],
  );
  return new Map(rows.map((r) => [r.day, r]));
}

export type RoomBooking = { id: number; day: string; cents: number };

/** Próximas reservas de sala de una vivienda (desde hoy). */
export async function roomUpcoming(userId: number, today: string) {
  return query<RoomBooking>(
    `select id, day::text as day, price_cents as cents from room_bookings
      where user_id = $1 and day >= $2 order by day limit 30`,
    [userId, today],
  );
}
