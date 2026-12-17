"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query, isUniqueViolation } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings, isValidDay, nowMadrid } from "@/lib/schedule";
import { roomLastDay } from "@/lib/room";
import { actingFor } from "@/lib/acting";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function back(path: string, params: Record<string, string>): never {
  redirect(`${path}?${new URLSearchParams(params)}`);
}

/** Reserva la sala un día completo (sin límite por vivienda). */
export async function bookRoomAction(f: FormData) {
  const user = await requireUser();
  const who = (await actingFor(user, str(f, "para"))) ?? user;
  const para: Record<string, string> =
    who.id === user.id ? {} : { para: String(who.id) };
  const day = str(f, "day");
  if (!isValidDay(day)) back("/sala", { ...para, e: "invalida" });
  const at = { ...para, m: day.slice(0, 7), d: day };
  const s = await getSettings();
  if (day < nowMadrid().day) back("/sala", { ...at, e: "pasada" });
  if (day > roomLastDay(s)) back("/sala", { ...at, e: "salalejos" });
  try {
    await query(
      "insert into room_bookings (user_id, day, price_cents) values ($1, $2, $3)",
      [who.id, day, s.room_price_cents],
    );
  } catch (e) {
    if (isUniqueViolation(e)) back("/sala", { ...at, e: "salaocupada" });
    throw e;
  }
  revalidatePath("/", "layout");
  back("/sala", {
    ...at,
    ok: who.id === user.id ? "salareservada" : "reservadapara",
  });
}

/** Cancela una reserva de sala: la vivienda hasta el día anterior; la administración siempre. */
export async function cancelRoomAction(f: FormData) {
  const user = await requireUser();
  const id = Number(str(f, "id"));
  const from = str(f, "from");
  const [r] = await query<{ user_id: number; day: string }>(
    "select user_id, day::text as day from room_bookings where id = $1",
    [id],
  );
  const to =
    from === "admin"
      ? "/admin"
      : from === "perfil"
        ? "/perfil/reservas"
        : "/sala";
  const para = str(f, "para");
  const at = (p: Record<string, string>) =>
    to === "/sala" && r
      ? { ...(para ? { para } : {}), m: r.day.slice(0, 7), d: r.day, ...p }
      : p;
  if (!r) back(to, { e: "noexiste" });
  if (r.user_id !== user.id && !user.is_admin) back(to, at({ e: "noestuya" }));
  if (r.day <= nowMadrid().day && !user.is_admin)
    back(to, at({ e: "salahoy" }));
  await query("delete from room_bookings where id = $1", [id]);
  revalidatePath("/", "layout");
  back(to, at({ ok: "cancelada" }));
}
