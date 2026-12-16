import Link from "next/link";
import { findInvite } from "@/lib/invites";
import { Flash } from "@/lib/messages";
import { acceptInviteAction } from "../../public-actions";
import { SubmitButton } from "../../ui";
import { Logo } from "../../chrome";

const input =
  "mt-1.5 w-full rounded-xl bg-surface px-4 py-3.5 text-[16px] outline-none ring-1 ring-transparent focus:bg-white focus:ring-brand";

export default async function Bienvenida({ params, searchParams }: PageProps<"/bienvenida/[token]">) {
  const { token } = await params;
  const { e } = (await searchParams) as { e?: string };
  const user = await findInvite(token);

  return (
    <div className="flex min-h-dvh flex-col bg-brand">
      <header className="px-6 pb-12 pt-[max(3rem,env(safe-area-inset-top))]">
        <Logo />
        <p className="mt-5 text-[26px] font-extrabold leading-tight text-white">
          {user ? `¡Hola, ${user.display_name}!` : "Enlace no válido"}
        </p>
      </header>
      <main className="-mt-6 flex-1 rounded-t-[28px] bg-white px-6 pb-10 pt-8">
        <div className="mx-auto max-w-sm space-y-4">
          {!user ? (
            <>
              <p className="text-muted">Este enlace no existe o ha caducado. Pide uno nuevo a la administración de la comunidad.</p>
              <Link href="/login" className="block text-center font-semibold text-brand">
                Ir a entrar
              </Link>
            </>
          ) : (
            <form action={acceptInviteAction} className="space-y-4">
              <Flash e={e} />
              <p>
                Tu usuario es <strong className="rounded-lg bg-brand-soft px-2 py-0.5 text-brand-dark">{user.username}</strong>. Crea tu
                contraseña para empezar a reservar.
              </p>
              <input type="hidden" name="token" value={token} />
              <input type="text" name="username" value={user.username} autoComplete="username" readOnly hidden />
              <label className="block">
                <span className="text-sm font-semibold">Nueva contraseña</span>
                <input name="password" type="password" required minLength={6} autoComplete="new-password" className={input} />
              </label>
              <label className="block">
                <span className="text-sm font-semibold">Repite la contraseña</span>
                <input name="confirm" type="password" required minLength={6} autoComplete="new-password" className={input} />
              </label>
              <SubmitButton className="w-full rounded-full py-3.5 text-base">Crear contraseña y entrar</SubmitButton>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
