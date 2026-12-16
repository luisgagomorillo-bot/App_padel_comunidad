import "server-only";
import { query } from "./db";

export const TZ = "Europe/Madrid";

export type Settings = { open_hour: number; close_hour: number; lunch_start: number; lunch_end: number };

export async function getSettings(): Promise<Settings> {
  const rows = await query<{ key: string; value: string }>("select key, value from settings");
  const m = Object.fromEntries(rows.map((r) => [r.key, Number(r.value)]));
  return {
    open_hour: m.open_hour ?? 9,
    close_hour: m.close_hour ?? 22,
    lunch_start: m.lunch_start ?? 14,
    lunch_end: m.lunch_end ?? 16,
  };
}

/** Fecha (YYYY-MM-DD) y hora actuales en Madrid. */
export function nowMadrid(): { day: string; hour: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

export function isValidDay(day: string | undefined | null): day is string {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const d = new Date(`${day}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === day;
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function formatDay(day: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) {
  return new Intl.DateTimeFormat("es-ES", { ...opts, timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
}

export const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;

export function isLunch(hour: number, s: Settings) {
  return hour >= s.lunch_start && hour < s.lunch_end;
}

/** Una franja está pasada si ya ha empezado. */
export function isPast(day: string, hour: number) {
  const now = nowMadrid();
  return day < now.day || (day === now.day && hour <= now.hour);
}

export function hours(s: Settings): number[] {
  const out: number[] = [];
  for (let h = s.open_hour; h < s.close_hour; h++) out.push(h);
  return out;
}
