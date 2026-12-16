import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { Flash } from "@/lib/messages";
import { registerAction } from "../public-actions";
import { SubmitButton } from "../ui";
import { Logo } from "../chrome";

const input =
  "mt-1.5 w-full rounded-xl bg-surface px-4 py-3.5 text-[16px] outline-none ring-1 ring-transparent focus:bg-white focus:ring-brand";

export default async function Registro({ searchParams }: PageProps<"/registro">) {
  if (await currentUser()) redirect("/");
  const { e } = (await searchParams) as { e?: string };
  const free = await query<{ id: number; username: string; display_name: string }>(
    "select id, username, display_name from users where not activated and not is_admin order by username",
  );

  return (
    <div className="flex min-h-dvh flex-col bg-brand">
      <header className="px-6 pb-12 pt-[max(3rem,env(safe-area-inset-top))]">
        <Logo />
        <p className="mt-5 text-[26px] font-extrabold leading-tight text-white">Registra tu vivienda</p>
        <p className="mt-1 text-white/75">Una cuenta por vivienda. La administración la aprobará.</p>
      </header>
      <main className="-mt-6 flex-1 rounded-t-[28px] bg-white px-6 pb-10 pt-8">
        <div className="mx-auto max-w-sm space-y-4">
          <Flash e={e} />
          {free.length === 0 ? (
            <p className="rounded-2xl bg-surface p-5 text-center text-muted">
              Ahora mismo no hay viviendas pendientes de registro. Si la tuya no aparece, habla con la administración.
            </p>
          ) : (
            <form action={registerAction} className="space-y-4">
              <label className="block">
                <span className="text-sm font-semibold">Tu vivienda</span>
                <select name="vivienda" required defaultValue="" className={input}>
                  <option value="" disabled>
                    Elige tu vivienda…
                  </option>
                  {free.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.display_name === v.username ? v.display_name : `${v.display_name} (usuario: ${v.username})`}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-xs text-muted">Solo aparecen las viviendas que aún no tienen cuenta.</span>
              </label>
              <label className="block">
                <span className="text-sm font-semibold">Tu nombre</span>
                <input name="contact_name" required maxLength={80} autoComplete="name" placeholder="Nombre y apellido" className={input} />
              </label>
              <label className="block">
                <span className="text-sm font-semibold">
                  Email <span className="font-normal text-muted">(opcional)</span>
                </span>
                <input name="email" type="email" autoComplete="email" className={input} />
              </label>
              <label className="block">
                <span className="text-sm font-semibold">Contraseña</span>
                <input name="password" type="password" required minLength={6} autoComplete="new-password" className={input} />
              </label>
              <label className="block">
                <span className="text-sm font-semibold">Repite la contraseña</span>
                <input name="confirm" type="password" required minLength={6} autoComplete="new-password" className={input} />
              </label>
              <SubmitButton className="w-full rounded-full py-3.5 text-base">Solicitar acceso</SubmitButton>
              <p className="text-center text-xs text-muted">
                Para entrar usarás el código de tu vivienda como usuario y esta contraseña.
              </p>
            </form>
          )}
          <p className="text-center text-sm">
            <Link href="/login" className="font-semibold text-brand">
              Ya tengo cuenta · Entrar
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
