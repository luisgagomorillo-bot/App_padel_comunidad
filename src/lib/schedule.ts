import "server-only";
import { query } from "./db";

export const TZ = "Europe/Madrid";

/** max_ahead: horas máximas de antelación para reservar (0 = sin límite). */
export type Settings = {
  open_hour: number;
  close_hour: number;
  lunch_start: number;
  lunch_end: number;
  max_ahead: number;
  /** Precio de una hora de pista, en céntimos. */
  price_cents: number;
};

export const AHEAD_OPTIONS = [24, 48, 72, 96, 168] as const;
export function aheadLabel(h: number) {
  if (h === 0) return "Sin límite";
  if (h === 168) return "1 semana";
  return `${h} horas`;
}

export async function getSettings(): Promise<Settings> {
  const rows = await query<{ key: string; value: string }>(
    "select key, value from settings",
  );
  const m = Object.fromEntries(rows.map((r) => [r.key, Number(r.value)]));
  return {
    open_hour: m.open_hour ?? 9,
    close_hour: m.close_hour ?? 22,
    lunch_start: m.lunch_start ?? 14,
    lunch_end: m.lunch_end ?? 16,
    max_ahead: m.max_ahead ?? 168,
    price_cents: m.price_cents ?? 200,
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
  return {
    day: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
  };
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

export function formatDay(
  day: string,
  opts: Intl.DateTimeFormatOptions = {
    weekday: "long",
    day: "numeric",
    month: "long",
  },
) {
  return new Intl.DateTimeFormat("es-ES", { ...opts, timeZone: "UTC" }).format(
    new Date(`${day}T12:00:00Z`),
  );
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

/** Horas desde la hora en curso hasta el inicio de la franja. */
export function hoursAhead(day: string, hour: number) {
  const now = nowMadrid();
  const days = Math.round(
    (Date.parse(`${day}T12:00:00Z`) - Date.parse(`${now.day}T12:00:00Z`)) /
      86_400_000,
  );
  return days * 24 + hour - now.hour;
}

/** ¿Está la franja más allá de la antelación permitida? */
export function isTooFar(day: string, hour: number, s: Settings) {
  return s.max_ahead > 0 && hoursAhead(day, hour) > s.max_ahead;
}

/** Último día en el que hay alguna franja reservable (null = sin límite). */
export function lastBookableDay(s: Settings): string | null {
  if (s.max_ahead === 0) return null;
  const now = nowMadrid();
  return addDays(now.day, Math.floor((now.hour + s.max_ahead) / 24));
}

/** Cuándo se abre una franja: su inicio menos la antelación máxima. */
export function opensAt(day: string, hour: number, s: Settings) {
  const t = hour - s.max_ahead;
  const off = Math.floor(t / 24);
  return { day: addDays(day, off), hour: t - off * 24 };
}

/** 200 → "2 €", 250 → "2,50 €" */
export function euros(cents: number) {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
}
