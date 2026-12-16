import "server-only";
import { query } from "./db";
import {
  getSettings,
  hours,
  isLunch,
  isPast,
  isTooFar,
  opensAt,
  type Settings,
} from "./schedule";
import type { User } from "./auth";

export type Slot =
  | { hour: number; state: "free" }
  | { hour: number; state: "lunch" }
  | { hour: number; state: "past" }
  | { hour: number; state: "later"; opens: { day: string; hour: number } } // aún fuera de la antelación permitida
  | { hour: number; state: "blocked" } // libre, pero la vivienda ya tiene su hora ese día
  | { hour: number; state: "mine"; id: number; started: boolean }
  | { hour: number; state: "taken"; id: number; who: string };

export async function getDaySlots(
  day: string,
  user: User,
): Promise<{ settings: Settings; slots: Slot[] }> {
  const [settings, bookings] = await Promise.all([
    getSettings(),
    query<{ id: number; user_id: number; hour: number; display_name: string }>(
      `select b.id, b.user_id, b.hour, u.display_name
         from bookings b join users u on u.id = b.user_id where b.day = $1`,
      [day],
    ),
  ]);
  const byHour = new Map(bookings.map((b) => [b.hour, b]));
  const hasMine = bookings.some((b) => b.user_id === user.id);

  const slots = hours(settings).map((hour): Slot => {
    const b = byHour.get(hour);
    if (isLunch(hour, settings)) return { hour, state: "lunch" };
    if (b && b.user_id === user.id)
      return { hour, state: "mine", id: b.id, started: isPast(day, hour) };
    if (b) return { hour, state: "taken", id: b.id, who: b.display_name };
    if (isPast(day, hour)) return { hour, state: "past" };
    if (hasMine) return { hour, state: "blocked" };
    if (isTooFar(day, hour, settings))
      return { hour, state: "later", opens: opensAt(day, hour, settings) };
    return { hour, state: "free" };
  });
  return { settings, slots };
}

export async function getUpcoming(userId: number, today: string) {
  const rows = await query<{ id: number; day: string; hour: number }>(
    `select id, day::text as day, hour from bookings
      where user_id = $1 and day >= $2 order by day, hour limit 30`,
    [userId, today],
  );
  return rows.filter((b) => !isPast(b.day, b.hour));
}
