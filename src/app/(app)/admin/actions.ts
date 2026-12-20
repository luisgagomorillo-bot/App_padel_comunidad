"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin, hashPassword } from "@/lib/auth";
import { query, isUniqueViolation } from "@/lib/db";
import { createInvite, type Invite } from "@/lib/invites";
import { monthLines } from "@/lib/ledger";
import { mailConfigured } from "@/lib/mail";
import {
  isEmail,
  parseEmails,
  reportMonth,
  sendReport,
  setSetting,
} from "@/lib/report";

export type ImportState = {
  created: Invite[];
  skipped: { line: string; reason: string }[];
  error?: string;
} | null;

const USERNAME = /^[\p{L}\p{N}._-]{1,30}$/u;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Una línea por vivienda: usuario; nombre visible; email  (separado por ; , o tabulador, p. ej. pegado desde Excel). */
export async function importUsersAction(
  _prev: ImportState,
  f: FormData,
): Promise<ImportState> {
  await requireAdmin();
  const lines = String(f.get("data") ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0)
    return { created: [], skipped: [], error: "Pega al menos una vivienda." };
  if (lines.length > 500)
    return {
      created: [],
      skipped: [],
      error: "Máximo 500 viviendas de una vez.",
    };

  const created: Invite[] = [];
  const skipped: { line: string; reason: string }[] = [];

  for (const line of lines) {
    const cols = line.split(/\t|;|,/).map((c) => c.trim());
    if (/^(usuario|vivienda|user)$/i.test(cols[0])) continue; // cabecera
    const email = cols.find((c) => c.includes("@")) ?? null;
    const rest = cols.filter((c) => c && c !== email);
    const username = (rest[0] ?? "").replace(/\s+/g, "");
    const display = rest[1] || rest[0] || "";

    if (!USERNAME.test(username)) {
      skipped.push({ line, reason: "Usuario no válido" });
      continue;
    }
    if (email && !EMAIL.test(email)) {
      skipped.push({ line, reason: "Email no válido" });
      continue;
    }
    // Contraseña aleatoria que nadie conoce: la vivienda pondrá la suya con su enlace.
    const unusable = await hashPassword(randomBytes(24).toString("base64url"));
    try {
      const [u] = await query<{ id: number }>(
        `insert into users (username, display_name, password_hash, email, activated)
         values ($1, $2, $3, $4, false) returning id`,
        [username, display, unusable, email?.toLowerCase() ?? null],
      );
      const inv = await createInvite(u.id);
      if (inv) created.push(inv);
    } catch (e) {
      if (isUniqueViolation(e)) skipped.push({ line, reason: "Ya existe" });
      else throw e;
    }
  }
  return { created, skipped };
}

export type LinkState = { invite?: Invite; error?: string } | null;

export async function inviteLinkAction(
  _prev: LinkState,
  f: FormData,
): Promise<LinkState> {
  await requireAdmin();
  const invite = await createInvite(Number(f.get("id")));
  return invite ? { invite } : { error: "No se pudo generar el enlace." };
}

export type BulkLinksState = { invites: Invite[] } | null;

/** Genera enlaces nuevos para todas las viviendas que aún no han creado su contraseña. */
export async function pendingLinksAction(): Promise<BulkLinksState> {
  await requireAdmin();
  const rows = await query<{ id: number }>(
    "select id from users where not activated and not is_admin order by username",
  );
  const invites: Invite[] = [];
  for (const r of rows) {
    const i = await createInvite(r.id);
    if (i) invites.push(i);
  }
  return { invites };
}

function done(params: Record<string, string>): never {
  redirect(`/admin?${new URLSearchParams(params)}`);
}

export async function approveAction(f: FormData) {
  await requireAdmin();
  await query(
    "update users set approved = true where id = $1 and not is_admin",
    [Number(f.get("id"))],
  );
  done({ ok: "aprobado" });
}

/** Rechaza una solicitud: la vivienda vuelve a quedar libre para registrarse. */
export async function rejectAction(f: FormData) {
  await requireAdmin();
  const id = Number(f.get("id"));
  const unusable = await hashPassword(randomBytes(24).toString("base64url"));
  await query(
    `update users set password_hash = $1, email = null, contact_name = null, registered_at = null,
            activated = false, approved = true where id = $2 and not is_admin and not approved`,
    [unusable, id],
  );
  await query("delete from sessions where user_id = $1", [id]);
  done({ ok: "rechazado" });
}

/** Borra de golpe las viviendas marcadas (nunca la cuenta de administración). */
export async function bulkDeleteAction(f: FormData) {
  await requireAdmin();
  const ids = f
    .getAll("ids")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0);
  if (ids.length > 0) {
    await query(
      "delete from users where id = any($1::int[]) and not is_admin",
      [ids],
    );
  }
  done({ ok: "borradas" });
}

/** Marca como pagado lo disfrutado por una vivienda en un mes (si luego disfruta más, queda pendiente la diferencia). */
export async function markPaidAction(f: FormData) {
  await requireAdmin();
  const id = Number(f.get("id"));
  const month = String(f.get("month") ?? "");
  if (!Number.isInteger(id) || !/^\d{4}-\d{2}$/.test(month))
    redirect("/admin/cuentas");
  const line = (await monthLines(id)).find((l) => l.month === month);
  const cents = line?.used ?? 0;
  await query(
    `insert into payments (user_id, month, cents) values ($1, $2, $3)
     on conflict (user_id, month) do update set cents = excluded.cents, paid_at = now()`,
    [id, month, cents],
  );
  revalidatePath("/", "layout");
  redirect(`/admin/cuentas/${id}?ok=pagado`);
}

/** Deshace el pago de un mes. */
export async function unmarkPaidAction(f: FormData) {
  await requireAdmin();
  const id = Number(f.get("id"));
  const month = String(f.get("month") ?? "");
  await query("delete from payments where user_id = $1 and month = $2", [
    id,
    month,
  ]);
  revalidatePath("/", "layout");
  redirect(`/admin/cuentas/${id}?ok=despagado`);
}

/* ---------- Extracto mensual por correo ---------- */

export async function saveReportAction(f: FormData) {
  await requireAdmin();
  const to = parseEmails(String(f.get("report_to") ?? ""));
  const cc = parseEmails(String(f.get("report_cc") ?? ""));
  if (![...to, ...cc].every(isEmail)) redirect("/admin?e=emails");
  await setSetting("report_to", to.join(", "));
  await setSetting("report_cc", cc.join(", "));
  redirect("/admin?ok=extractoguardado");
}

/** Envía ya el extracto del mes pasado (aunque se haya enviado antes). */
export async function sendReportNowAction() {
  await requireAdmin();
  if (!mailConfigured()) redirect("/admin?e=nocorreo");
  let res: Awaited<ReturnType<typeof sendReport>>;
  try {
    res = await sendReport(reportMonth(), true);
  } catch (err) {
    console.error("extracto", err);
    redirect("/admin?e=correo");
  }
  if (res.status === "sin-destinatario") redirect("/admin?e=sindestino");
  redirect("/admin?ok=extractoenviado");
}
