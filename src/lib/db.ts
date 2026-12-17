import "server-only";
import bcrypt from "bcryptjs";

/**
 * Acceso a base de datos.
 * - Con DATABASE_URL (producción: Neon, Supabase, etc.) usa Postgres real.
 * - Sin DATABASE_URL (desarrollo local) usa PGlite, un Postgres embebido que guarda en .data/
 */

type Row = Record<string, unknown>;
type Db = { query: (text: string, params?: unknown[]) => Promise<Row[]> };

const g = globalThis as unknown as { __padelDb?: Promise<Db> };

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    const sql = postgres(url, { max: 5, prepare: false });
    return {
      query: async (text, params = []) =>
        (await sql.unsafe(text, params as never[])) as unknown as Row[],
    };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { mkdirSync } = await import("node:fs");
  const dir = process.env.PGLITE_DIR ?? ".data/pglite";
  mkdirSync(dir, { recursive: true });
  const pg = new PGlite(dir);
  return {
    query: async (text, params = []) =>
      (await pg.query<Row>(text, params)).rows,
  };
}

const SCHEMA = `
create table if not exists users (
  id serial primary key,
  username text not null unique,
  display_name text not null,
  password_hash text not null,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists sessions (
  token_hash text primary key,
  user_id integer not null references users(id) on delete cascade,
  expires_at timestamptz not null
);
create table if not exists bookings (
  id serial primary key,
  user_id integer not null references users(id) on delete cascade,
  day date not null,
  hour integer not null,
  created_at timestamptz not null default now(),
  constraint bookings_slot_unique unique (day, hour),
  constraint bookings_one_per_day unique (user_id, day)
);
create table if not exists settings (
  key text primary key,
  value text not null
);
alter table users add column if not exists email text;
alter table users add column if not exists activated boolean not null default true;
alter table users add column if not exists invite_hash text;
alter table users add column if not exists invite_expires timestamptz;
alter table users add column if not exists approved boolean not null default true;
alter table users add column if not exists contact_name text;
alter table users add column if not exists registered_at timestamptz;
create unique index if not exists users_username_lower on users (lower(username));
alter table bookings add column if not exists price_cents integer not null default 200;
alter table bookings add column if not exists start_min integer;
alter table bookings add column if not exists group_id integer;
alter table bookings drop constraint if exists bookings_one_per_day;
alter table bookings drop constraint if exists bookings_slot_unique;
alter table bookings alter column hour drop not null;
insert into bookings (user_id, day, hour, created_at, price_cents, start_min, group_id)
  select user_id, day, hour, created_at, price_cents / 2, hour * 60 + 30, -id from bookings where start_min is null;
update bookings set start_min = hour * 60, group_id = -id, price_cents = price_cents - price_cents / 2 where start_min is null;
alter table bookings alter column start_min set not null;
alter table bookings alter column group_id set not null;
create unique index if not exists bookings_slot_unique2 on bookings (day, start_min);
create index if not exists bookings_group on bookings (group_id);
create index if not exists bookings_user_day on bookings (user_id, day);
create sequence if not exists booking_group_seq;
create table if not exists payments (
  id serial primary key,
  user_id integer not null references users(id) on delete cascade,
  month text not null,
  cents integer not null,
  paid_at timestamptz not null default now(),
  constraint payments_user_month unique (user_id, month)
);
create table if not exists room_bookings (
  id serial primary key,
  user_id integer not null references users(id) on delete cascade,
  day date not null unique,
  price_cents integer not null,
  created_at timestamptz not null default now()
);
insert into settings (key, value) values
  ('open_hour', '9'), ('close_hour', '22'), ('lunch_start', '14'), ('lunch_end', '15'), ('max_ahead', '168'), ('price_cents', '200'), ('slot_price_cents', '100'), ('max_slots', '3'), ('room_price_cents', '1000'), ('room_max_days', '31')
on conflict (key) do nothing;
`;

async function init(): Promise<Db> {
  const db = await connect();
  for (const stmt of SCHEMA.split(";")
    .map((s) => s.trim())
    .filter(Boolean)) {
    await db.query(stmt);
  }
  const admins = await db.query("select 1 from users where is_admin limit 1");
  if (admins.length === 0) {
    const password = process.env.ADMIN_PASSWORD ?? "admin1234";
    await db.query(
      "insert into users (username, display_name, password_hash, is_admin) values ($1, $2, $3, true) on conflict (username) do nothing",
      ["admin", "Administración", await bcrypt.hash(password, 10)],
    );
    if (!process.env.ADMIN_PASSWORD) {
      console.warn(
        "[padel] Creado usuario 'admin' con contraseña 'admin1234'. ¡Cámbiala al entrar!",
      );
    }
  }
  return db;
}

export function db(): Promise<Db> {
  if (!g.__padelDb) {
    g.__padelDb = init().catch((e) => {
      g.__padelDb = undefined;
      throw e;
    });
  }
  return g.__padelDb;
}

export async function query<T = Row>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  return (await (await db()).query(text, params)) as T[];
}

export function isUniqueViolation(e: unknown, constraint?: string): boolean {
  const err = e as {
    code?: string;
    constraint?: string;
    constraint_name?: string;
    message?: string;
  };
  if (err?.code !== "23505") return false;
  if (!constraint) return true;
  const name = err.constraint ?? err.constraint_name ?? err.message ?? "";
  return name.includes(constraint);
}
