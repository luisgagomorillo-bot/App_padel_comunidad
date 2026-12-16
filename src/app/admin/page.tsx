import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { getSettings, nowMadrid, formatDay, hh, isPast } from "@/lib/schedule";
import { Flash } from "@/lib/messages";
import { createUserAction, resetPasswordAction, deleteUserAction, saveSettingsAction, cancelAction } from "../actions";
import { Header } from "../header";
import { SubmitButton } from "../ui";

const input =
  "w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20";
const card = "rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200";

export default async function Admin({ searchParams }: PageProps<"/admin">) {
  const admin = await requireAdmin();
  const { e, ok } = (await searchParams) as { e?: string; ok?: string };
  const today = nowMadrid().day;

  const [settings, users, upcoming] = await Promise.all([
    getSettings(),
    query<{ id: number; username: string; display_name: string; is_admin: boolean }>(
      "select id, username, display_name, is_admin from users order by is_admin desc, username",
    ),
    query<{ id: number; day: string; hour: number; display_name: string }>(
      `select b.id, b.day::text as day, b.hour, u.display_name
         from bookings b join users u on u.id = b.user_id
        where b.day >= $1 order by b.day, b.hour limit 100`,
      [today],
    ),
  ]);
  const future = upcoming.filter((b) => !isPast(b.day, b.hour));

  return (
    <>
      <Header user={admin} />
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <h1 className="text-xl font-bold">Administración</h1>
        <Flash e={e} ok={ok} />

        <section className={card}>
          <h2 className="mb-3 font-semibold">Dar de alta una vivienda</h2>
          <form action={createUserAction} className="grid gap-3 sm:grid-cols-4">
            <input name="username" required placeholder="Usuario (p. ej. 3B)" className={input} />
            <input name="display_name" placeholder="Nombre visible (p. ej. 3º B)" className={input} />
            <input name="password" required minLength={6} placeholder="Contraseña inicial" className={input} />
            <SubmitButton>Crear</SubmitButton>
          </form>
          <p className="mt-2 text-xs text-stone-500">
            Comparte el usuario y la contraseña con la vivienda. Podrán cambiar la contraseña en &quot;Mi cuenta&quot;.
          </p>
        </section>

        <section className={card}>
          <h2 className="mb-3 font-semibold">Viviendas ({users.filter((u) => !u.is_admin).length})</h2>
          <ul className="divide-y divide-stone-100">
            {users.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="font-medium">{u.display_name}</span>{" "}
                  <span className="text-sm text-stone-500">@{u.username}</span>
                  {u.is_admin && <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-xs text-emerald-800">admin</span>}
                </div>
                <div className="flex items-center gap-2">
                  <form action={resetPasswordAction} className="flex gap-1">
                    <input type="hidden" name="id" value={u.id} />
                    <input name="password" required minLength={6} placeholder="Nueva contraseña" className={`${input} w-36`} />
                    <SubmitButton variant="ghost" className="px-3 py-1.5">
                      Cambiar
                    </SubmitButton>
                  </form>
                  {u.id !== admin.id && (
                    <form action={deleteUserAction}>
                      <input type="hidden" name="id" value={u.id} />
                      <SubmitButton variant="danger" className="px-3 py-1.5" confirm={`¿Eliminar ${u.display_name} y todas sus reservas?`}>
                        Borrar
                      </SubmitButton>
                    </form>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className={card}>
          <h2 className="mb-3 font-semibold">Próximas reservas</h2>
          {future.length === 0 ? (
            <p className="text-sm text-stone-500">No hay reservas.</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {future.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-2 py-2">
                  <Link href={`/?d=${b.day}`} className="text-sm hover:underline">
                    <span className="inline-block first-letter:uppercase">{formatDay(b.day, { weekday: "short", day: "numeric", month: "short" })}</span>{" "}
                    · {hh(b.hour)}–{hh(b.hour + 1)} · <strong>{b.display_name}</strong>
                  </Link>
                  <form action={cancelAction}>
                    <input type="hidden" name="id" value={b.id} />
                    <input type="hidden" name="from" value="admin" />
                    <SubmitButton variant="danger" className="px-3 py-1.5" confirm={`¿Anular la reserva de ${b.display_name}?`}>
                      Anular
                    </SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={card}>
          <h2 className="mb-3 font-semibold">Horario de la pista</h2>
          <form action={saveSettingsAction} className="grid grid-cols-2 gap-3 sm:grid-cols-5 sm:items-end">
            {(
              [
                ["open_hour", "Abre"],
                ["close_hour", "Cierra"],
                ["lunch_start", "Comida desde"],
                ["lunch_end", "Comida hasta"],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className="block text-sm">
                <span className="font-medium">{label}</span>
                <select name={k} defaultValue={settings[k]} className={`${input} mt-1`}>
                  {Array.from({ length: 25 }, (_, h) => (
                    <option key={h} value={h}>
                      {hh(h)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <SubmitButton>Guardar</SubmitButton>
          </form>
          <p className="mt-2 text-xs text-stone-500">Para quitar la franja de comida, pon la misma hora en &quot;desde&quot; y &quot;hasta&quot;.</p>
        </section>
      </main>
    </>
  );
}
