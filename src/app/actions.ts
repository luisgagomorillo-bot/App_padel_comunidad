"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query, isUniqueViolation } from "@/lib/db";
import {
  login as doLogin,
  logout as doLogout,
  requireUser,
  requireAdmin,
  hashPassword,
  checkPassword,
} from "@/lib/auth";
import {
  SLOT,
  getSettings,
  isValidDay,
  isPast,
  isLunch,
  isTooFar,
  AHEAD_OPTIONS,
  MAX_SLOTS_OPTIONS,
  ROOM_DAYS_OPTIONS,
} from "@/lib/schedule";
import { actingFor } from "@/lib/acting";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function back(path: string, params: Record<string, string>): never {
  const qs = new URLSearchParams(params).toString();
  redirect(qs ? `${path}?${qs}` : path);
}

/* ---------- Sesión ---------- */

export async function loginAction(f: FormData) {
  const res = await doLogin(
    str(f, "username"),
    String(f.get("password") ?? ""),
  );
  if (res === "pending") back("/login", { e: "pendiente" });
  if (res === "bad") {
    await new Promise((r) => setTimeout(r, 700)); // frena intentos de fuerza bruta
    back("/login", { e: "credenciales" });
  }
  redirect("/");
}

export async function logoutAction() {
  await doLogout();
  redirect("/login");
}

export async function changePasswordAction(f: FormData) {
  const user = await requireUser();
  const current = String(f.get("current") ?? "");
  const next = String(f.get("next") ?? "");
  const [row] = await query<{ password_hash: string }>(
    "select password_hash from users where id = $1",
    [user.id],
  );
  if (!row || !(await checkPassword(current, row.password_hash)))
    back("/perfil/contrasena", { e: "actual" });
  if (next.length < 6) back("/perfil/contrasena", { e: "corta" });
  if (next !== String(f.get("confirm") ?? ""))
    back("/perfil/contrasena", { e: "distintas" });
  await query("update users set password_hash = $1 where id = $2", [
    await hashPassword(next),
    user.id,
  ]);
  back("/perfil/contrasena", { ok: "1" });
}

/* ---------- Reservas ---------- */

export async function bookAction(f: FormData) {
  const user = await requireUser();
  // La administración puede reservar en nombre de una vivienda: se aplican las mismas normas a esa vivienda.
  const who = (await actingFor(user, str(f, "para"))) ?? user;
  const para: Record<string, string> =
    who.id === user.id ? {} : { para: String(who.id) };
  const day = str(f, "day");
  const start = Number(str(f, "start"));
  const n = Number(str(f, "n"));
  if (
    !isValidDay(day) ||
    !Number.isInteger(start) ||
    start % SLOT !== 0 ||
    !Number.isInteger(n) ||
    n < 1
  )
    back("/reservar", { ...para, e: "invalida" });

  const s = await getSettings();
  const mins = Array.from({ length: n }, (_, i) => start + i * SLOT);
  if (n > s.max_slots) back("/reservar", { ...para, d: day, e: "yatienes" });
  for (const m of mins) {
    if (m < s.open_hour * 60 || m + SLOT > s.close_hour * 60)
      back("/reservar", { ...para, d: day, e: "horario" });
    if (isLunch(m, s)) back("/reservar", { ...para, d: day, e: "comida" });
    if (isPast(day, m)) back("/reservar", { ...para, d: day, e: "pasada" });
  }
  if (isTooFar(day, start, s))
    back("/reservar", { ...para, d: day, e: "antelacion" });

  // Cupo diario por vivienda: lo ya reservado ese día + lo nuevo no puede pasar del máximo.
  const [{ used }] = await query<{ used: number }>(
    "select count(*)::int as used from bookings where user_id = $1 and day = $2",
    [who.id, day],
  );
  if (used + n > s.max_slots)
    back("/reservar", { ...para, d: day, e: "yatienes" });

  let group = 0;
  try {
    // Todas las franjas en una sola sentencia: o se reservan todas o ninguna (índice único día+franja).
    const rows = await query<{ group_id: number }>(
      `with g as (select nextval('booking_group_seq')::int as id)
       insert into bookings (user_id, day, hour, start_min, group_id, price_cents)
       select $1, $2, m / 60, m, g.id, $4 from g, unnest($3::int[]) as m
       returning group_id`,
      [who.id, day, mins, s.slot_price_cents],
    );
    group = rows[0]?.group_id ?? 0;
  } catch (e) {
    if (isUniqueViolation(e))
      back("/reservar", { ...para, d: day, e: "ocupada" });
    throw e;
  }
  revalidatePath("/", "layout");
  back("/reservar", {
    ...para,
    d: day,
    g: String(group),
    ok: who.id === user.id ? "reservada" : "reservadapara",
  });
}

export async function cancelAction(f: FormData) {
  const user = await requireUser();
  const group = Number(str(f, "id"));
  const day = str(f, "day");
  const [b] = await query<{ user_id: number; day: string; start: number }>(
    "select min(user_id) as user_id, min(day)::text as day, min(start_min)::int as start from bookings where group_id = $1 having count(*) > 0",
    [group],
  );
  const from = str(f, "from");
  const to =
    from === "admin"
      ? "/admin"
      : from === "perfil"
        ? "/perfil/reservas"
        : from === "reservar"
          ? "/reservar"
          : "/";
  const para = str(f, "para");
  const keepDay = (p: Record<string, string>) =>
    to === "/reservar" && day ? { ...(para ? { para } : {}), d: day, ...p } : p;
  if (!b) back(to, keepDay({ e: "noexiste" }));
  if (b.user_id !== user.id && !user.is_admin)
    back(to, keepDay({ e: "noestuya" }));
  if (isPast(b.day, b.start) && !user.is_admin)
    back(to, keepDay({ e: "yaempezada" }));
  await query("delete from bookings where group_id = $1", [group]);
  revalidatePath("/", "layout");
  back(to, keepDay({ ok: "cancelada" }));
}

/* ---------- Administración ---------- */

export async function createUserAction(f: FormData) {
  await requireAdmin();
  const username = str(f, "username");
  const display = str(f, "display_name") || username;
  const password = String(f.get("password") ?? "");
  if (!/^[\p{L}\p{N}._-]{1,30}$/u.test(username))
    back("/admin", { e: "usuario" });
  if (password.length < 6) back("/admin", { e: "corta" });
  try {
    await query(
      "insert into users (username, display_name, password_hash) values ($1, $2, $3)",
      [username, display, await hashPassword(password)],
    );
  } catch (e) {
    if (isUniqueViolation(e)) back("/admin", { e: "existe" });
    throw e;
  }
  back("/admin", { ok: "creado" });
}

export async function resetPasswordAction(f: FormData) {
  await requireAdmin();
  const id = Number(str(f, "id"));
  const password = String(f.get("password") ?? "");
  if (password.length < 6) back("/admin", { e: "corta" });
  await query(
    "update users set password_hash = $1, activated = true, approved = true, invite_hash = null where id = $2",
    [await hashPassword(password), id],
  );
  await query("delete from sessions where user_id = $1", [id]);
  back("/admin", { ok: "clave" });
}

export async function deleteUserAction(f: FormData) {
  const admin = await requireAdmin();
  const id = Number(str(f, "id"));
  if (id === admin.id) back("/admin", { e: "tuyo" });
  await query("delete from users where id = $1", [id]);
  back("/admin", { ok: "borrado" });
}

export async function saveSettingsAction(f: FormData) {
  await requireAdmin();
  const v = {
    open_hour: Number(str(f, "open_hour")),
    close_hour: Number(str(f, "close_hour")),
    lunch_start: Number(str(f, "lunch_start")),
    lunch_end: Number(str(f, "lunch_end")),
  };
  const okRange = Object.values(v).every(
    (n) => Number.isInteger(n) && n >= 0 && n <= 24,
  );
  if (!okRange || v.open_hour >= v.close_hour || v.lunch_start > v.lunch_end)
    back("/admin", { e: "horario" });
  const ahead = Number(str(f, "max_ahead"));
  if (!(AHEAD_OPTIONS as readonly number[]).includes(ahead))
    back("/admin", { e: "horario" });
  const maxSlots = Number(str(f, "max_slots"));
  if (!(MAX_SLOTS_OPTIONS as readonly number[]).includes(maxSlots))
    back("/admin", { e: "horario" });
  // Precio de media hora en euros ("1", "1,5", "1.50") → céntimos. Solo afecta a las reservas nuevas.
  const price = Math.round(Number(str(f, "price").replace(",", ".")) * 100);
  if (!Number.isInteger(price) || price < 0 || price > 100_00)
    back("/admin", { e: "precio" });
  const roomPrice = Math.round(
    Number(str(f, "room_price").replace(",", ".")) * 100,
  );
  if (!Number.isInteger(roomPrice) || roomPrice < 0 || roomPrice > 1000_00)
    back("/admin", { e: "precio" });
  const roomDays = Number(str(f, "room_max_days"));
  if (!(ROOM_DAYS_OPTIONS as readonly number[]).includes(roomDays))
    back("/admin", { e: "horario" });
  for (const [k, val] of Object.entries({
    ...v,
    max_ahead: ahead,
    slot_price_cents: price,
    max_slots: maxSlots,
    room_price_cents: roomPrice,
    room_max_days: roomDays,
  })) {
    await query(
      "insert into settings (key, value) values ($2, $1) on conflict (key) do update set value = excluded.value",
      [String(val), k],
    );
  }
  revalidatePath("/");
  revalidatePath("/", "layout");
  back("/admin", { ok: "horario" });
}
