import "server-only";
import { headers } from "next/headers";
import { randomBytes } from "node:crypto";
import { query } from "./db";
import { hash } from "./auth";

export const INVITE_DAYS = 14;

export type Invite = {
  id: number;
  username: string;
  display_name: string;
  email: string | null;
  link: string;
};

async function baseUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Crea (o renueva) el enlace personal para que una vivienda ponga su contraseña. */
export async function createInvite(userId: number): Promise<Invite | null> {
  const token = randomBytes(24).toString("base64url");
  const expires = new Date(Date.now() + INVITE_DAYS * 86400_000).toISOString();
  const [u] = await query<{
    id: number;
    username: string;
    display_name: string;
    email: string | null;
  }>(
    `update users set invite_hash = $1, invite_expires = $2 where id = $3 and not is_admin
     returning id, username, display_name, email`,
    [hash(token), expires, userId],
  );
  if (!u) return null;
  return { ...u, link: `${await baseUrl()}/bienvenida/${token}` };
}

export async function findInvite(token: string) {
  const [u] = await query<{
    id: number;
    username: string;
    display_name: string;
  }>(
    "select id, username, display_name from users where invite_hash = $1 and invite_expires > now()",
    [hash(token)],
  );
  return u ?? null;
}
