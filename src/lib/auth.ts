import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { query } from "./db";

const COOKIE = "padel_session";
const SESSION_DAYS = 60;

export type User = {
  id: number;
  username: string;
  display_name: string;
  is_admin: boolean;
};

export const hash = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export async function login(
  username: string,
  password: string,
): Promise<"ok" | "bad" | "pending"> {
  const rows = await query<User & { password_hash: string; approved: boolean }>(
    "select id, username, display_name, is_admin, password_hash, approved from users where lower(username) = lower($1)",
    [username.trim()],
  );
  const user = rows[0];
  // Comparamos siempre (aunque no exista el usuario) para no revelar qué usuarios existen por el tiempo de respuesta.
  const ok = await bcrypt.compare(
    password,
    user?.password_hash ??
      "$2b$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva",
  );
  if (!user || !ok) return "bad";
  if (!user.approved) return "pending";
  await startSession(user.id);
  return "ok";
}

export async function startSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await query(
    "insert into sessions (token_hash, user_id, expires_at) values ($1, $2, $3)",
    [hash(token), userId, expires.toISOString()],
  );
  await query("delete from sessions where expires_at < now()");
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function logout() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token)
    await query("delete from sessions where token_hash = $1", [hash(token)]);
  store.delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const rows = await query<User>(
    `select u.id, u.username, u.display_name, u.is_admin
       from sessions s join users u on u.id = s.user_id
      where s.token_hash = $1 and s.expires_at > now() and u.approved`,
    [hash(token)],
  );
  return rows[0] ?? null;
}

export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (!user.is_admin) redirect("/");
  return user;
}

export const hashPassword = (pw: string) => bcrypt.hash(pw, 10);
export const checkPassword = (pw: string, h: string) => bcrypt.compare(pw, h);
