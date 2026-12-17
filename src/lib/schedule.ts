import "server-only";
import { query } from "./db";

export const TZ = "Europe/Madrid";

/** Las reservas van por franjas de media hora. Los tiempos se expresan en minutos desde medianoche. */
export const SLOT = 30;

export type Settings = {
  open_hour: number;
  close_hour: number;
  lunch_start: number;
  lunch_end: number;
  /** Horas máximas de antelación para reservar. */
  max_ahead: number;
  /** Precio de una franja de media hora, en céntimos. */
  slot_price_cents: number;
  /** Máximo de franjas de media hora por vivienda y día. */
  max_slots: number;
  /** Sala de la comunidad: precio por día (céntimos) y días máximos de antelación. */
  room_price_cents: number;
  room_max_days: number;
};

export const AHEAD_OPTIONS = [24, 48, 72, 96, 168] as const;
export const MAX_SLOTS_OPTIONS = [1, 2, 3, 4] as const;
export const ROOM_DAYS_OPTIONS = [7, 14, 31, 62, 92] as const;
export function roomDaysLabel(d: number) {
  return d === 7
    ? "1 semana"
    : d === 14
      ? "2 semanas"
      : d === 31
        ? "1 mes"
        : d === 62
          ? "2 meses"
          : d === 92
            ? "3 meses"
            : `${d} días`;
}

export function aheadLabel(h: number) {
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
    lunch_end: m.lunch_end ?? 15,
    max_ahead: m.max_ahead ?? 168,
    slot_price_cents: m.slot_price_cents ?? 100,
    max_slots: m.max_slots ?? 3,
    room_price_cents: m.room_price_cents ?? 1000,
    room_max_days: m.room_max_days ?? 31,
  };
}

/** Fecha (YYYY-MM-DD) y minuto del día actuales en Madrid. */
export function nowMadrid(): { day: string; hour: number; min: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  const hour = Number(parts.hour);
  return {
    day: `${parts.year}-${parts.month}-${parts.day}`,
    hour,
    min: hour * 60 + Number(parts.minute),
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

export function daysBetween(a: string, b: string) {
  return Math.round(
    (Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000,
  );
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

/** Hora en punto: 9 → "09:00" (para los ajustes de horario). */
export const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;

/** Minutos desde medianoche → "09:30". */
export const tm = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** Nº de franjas → "30 min", "1 h", "1 h 30". */
export function dur(slots: number) {
  const m = slots * SLOT;
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (m === 0) return "0 h";
  if (h === 0) return `${r} min`;
  return r ? `${h} h ${r}` : `${h} h`;
}

export function isLunch(min: number, s: Settings) {
  return min >= s.lunch_start * 60 && min < s.lunch_end * 60;
}

/** Una franja está pasada si ya ha empezado. */
export function isPast(day: string, min: number) {
  const now = nowMadrid();
  return day < now.day || (day === now.day && min <= now.min);
}

/** Inicios de todas las franjas del día (lunch incluida). */
export function slotStarts(s: Settings): number[] {
  const out: number[] = [];
  for (let m = s.open_hour * 60; m < s.close_hour * 60; m += SLOT) out.push(m);
  return out;
}

/** Minutos desde ahora hasta el inicio de la franja. */
export function minutesAhead(day: string, min: number) {
  const now = nowMadrid();
  return daysBetween(now.day, day) * 1440 + min - now.min;
}

/** ¿Está la franja más allá de la antelación permitida? */
export function isTooFar(day: string, min: number, s: Settings) {
  return minutesAhead(day, min) > s.max_ahead * 60;
}

/** Último día en el que hay alguna franja reservable. */
export function lastBookableDay(s: Settings): string {
  const now = nowMadrid();
  return addDays(now.day, Math.floor((now.min + s.max_ahead * 60) / 1440));
}

/** Cuándo se abre una franja: su inicio menos la antelación máxima. */
export function opensAt(day: string, min: number, s: Settings) {
  const t = min - s.max_ahead * 60;
  const off = Math.floor(t / 1440);
  return { day: addDays(day, off), min: t - off * 1440 };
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
