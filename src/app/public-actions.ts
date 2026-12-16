"use server";

import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { hash, hashPassword, startSession } from "@/lib/auth";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function back(path: string, params: Record<string, string>): never {
  redirect(`${path}?${new URLSearchParams(params)}`);
}

/** Un vecino reclama su vivienda: queda pendiente hasta que la administración la apruebe. */
export async function registerAction(f: FormData) {
  const id = Number(str(f, "vivienda"));
  const password = String(f.get("password") ?? "");
  const email = str(f, "email").toLowerCase();
  if (!Number.isInteger(id) || id <= 0) back("/registro", { e: "invalida" });
  if (password.length < 6) back("/registro", { e: "corta" });
  if (password !== String(f.get("confirm") ?? "")) back("/registro", { e: "distintas" });
  if (email && !EMAIL.test(email)) back("/registro", { e: "email" });

  // Solo se puede reclamar una vivienda sin cuenta: la condición "not activated" lo garantiza aunque dos personas lo intenten a la vez.
  const rows = await query(
    `update users set password_hash = $1, email = $2, contact_name = $3, activated = true, approved = false,
            registered_at = now(), invite_hash = null, invite_expires = null
      where id = $4 and not activated and not is_admin returning id`,
    [await hashPassword(password), email || null, str(f, "contact_name").slice(0, 80) || null, id],
  );
  if (rows.length === 0) back("/registro", { e: "ocupadaviv" });
  back("/login", { ok: "registrado" });
}

/** Enlace personal enviado por la administración: crea la contraseña y entra directamente (sin aprobación). */
export async function acceptInviteAction(f: FormData) {
  const token = str(f, "token");
  const password = String(f.get("password") ?? "");
  const here = `/bienvenida/${encodeURIComponent(token)}`;
  if (password.length < 6) back(here, { e: "corta" });
  if (password !== String(f.get("confirm") ?? "")) back(here, { e: "distintas" });
  const [u] = await query<{ id: number }>(
    `update users set password_hash = $1, activated = true, approved = true, invite_hash = null, invite_expires = null
      where invite_hash = $2 and invite_expires > now() returning id`,
    [await hashPassword(password), hash(token)],
  );
  if (!u) back("/login", { e: "enlace" });
  await query("delete from sessions where user_id = $1", [u.id]);
  await startSession(u.id);
  back("/", { ok: "bienvenida" });
}
