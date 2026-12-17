"use server";

import { redirect } from "next/navigation";
import { query, isUniqueViolation } from "@/lib/db";
import { hash, hashPassword, startSession } from "@/lib/auth";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME = /^[\p{L}\p{N}._-](?:[\p{L}\p{N} ._-]{1,28})[\p{L}\p{N}._-]$/u;

/** Nombre de usuario libre elegido por el vecino (espacios repetidos se quedan en uno). */
function readUsername(f: FormData) {
  return str(f, "username").replace(/\s+/g, " ");
}

/** ¿Lo tiene ya otra cuenta? (sin distinguir mayúsculas) */
async function usernameTaken(username: string, exceptId: number) {
  const rows = await query(
    "select 1 from users where lower(username) = lower($1) and id <> $2",
    [username, exceptId],
  );
  return rows.length > 0;
}

function back(path: string, params: Record<string, string>): never {
  redirect(`${path}?${new URLSearchParams(params)}`);
}

/** Un vecino reclama su vivienda: queda pendiente hasta que la administración la apruebe. */
export async function registerAction(f: FormData) {
  const id = Number(str(f, "vivienda"));
  const password = String(f.get("password") ?? "");
  const email = str(f, "email").toLowerCase();
  const username = readUsername(f);
  if (!Number.isInteger(id) || id <= 0) back("/registro", { e: "invalida" });
  if (!USERNAME.test(username)) back("/registro", { e: "nombreusuario" });
  if (await usernameTaken(username, id))
    back("/registro", { e: "usuariotomado" });
  if (password.length < 6) back("/registro", { e: "corta" });
  if (password !== String(f.get("confirm") ?? ""))
    back("/registro", { e: "distintas" });
  if (email && !EMAIL.test(email)) back("/registro", { e: "email" });

  // Solo se puede reclamar una vivienda sin cuenta: la condición "not activated" lo garantiza aunque dos personas lo intenten a la vez.
  let rows: unknown[];
  try {
    rows = await query(
      `update users set username = $5, password_hash = $1, email = $2, contact_name = $3, activated = true, approved = false,
              registered_at = now(), invite_hash = null, invite_expires = null
        where id = $4 and not activated and not is_admin returning id`,
      [
        await hashPassword(password),
        email || null,
        str(f, "contact_name").slice(0, 80) || null,
        id,
        username,
      ],
    );
  } catch (e) {
    if (isUniqueViolation(e)) back("/registro", { e: "usuariotomado" });
    throw e;
  }
  if (rows.length === 0) back("/registro", { e: "ocupadaviv" });
  back("/login", { ok: "registrado" });
}

/** Enlace personal enviado por la administración: crea la contraseña y entra directamente (sin aprobación). */
export async function acceptInviteAction(f: FormData) {
  const token = str(f, "token");
  const password = String(f.get("password") ?? "");
  const here = `/bienvenida/${encodeURIComponent(token)}`;
  const username = readUsername(f);
  if (!USERNAME.test(username)) back(here, { e: "nombreusuario" });
  const [inv] = await query<{ id: number }>(
    "select id from users where invite_hash = $1 and invite_expires > now()",
    [hash(token)],
  );
  if (!inv) back("/login", { e: "enlace" });
  if (await usernameTaken(username, inv.id)) back(here, { e: "usuariotomado" });
  if (password.length < 6) back(here, { e: "corta" });
  if (password !== String(f.get("confirm") ?? ""))
    back(here, { e: "distintas" });
  let u: { id: number } | undefined;
  try {
    [u] = await query<{ id: number }>(
      `update users set username = $3, password_hash = $1, activated = true, approved = true, invite_hash = null, invite_expires = null
        where invite_hash = $2 and invite_expires > now() returning id`,
      [await hashPassword(password), hash(token), username],
    );
  } catch (e) {
    if (isUniqueViolation(e)) back(here, { e: "usuariotomado" });
    throw e;
  }
  if (!u) back("/login", { e: "enlace" });
  await query("delete from sessions where user_id = $1", [u.id]);
  await startSession(u.id);
  back("/", { ok: "bienvenida" });
}
