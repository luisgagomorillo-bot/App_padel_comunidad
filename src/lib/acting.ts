import "server-only";
import { query } from "./db";
import type { User } from "./auth";

export type Vivienda = { id: number; display_name: string };

/** Todas las viviendas (sin la cuenta de administración), para reservar en su nombre. */
export const listViviendas = () =>
  query<Vivienda>(
    "select id, display_name from users where not is_admin order by id",
  );

/**
 * Vivienda en cuyo nombre reserva la administración (`para` en la URL o en el formulario).
 * Solo vale para administradores y para viviendas que existen; si no, null (reserva para sí).
 */
export async function actingFor(
  user: User,
  para: unknown,
): Promise<User | null> {
  const id = Number(para);
  if (!user.is_admin || !Number.isInteger(id) || id <= 0 || id === user.id)
    return null;
  const [u] = await query<User>(
    "select id, username, display_name, is_admin from users where id = $1 and not is_admin",
    [id],
  );
  return u ?? null;
}
