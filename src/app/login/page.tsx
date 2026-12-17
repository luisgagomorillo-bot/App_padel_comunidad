import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { loginAction } from "../actions";
import { Flash } from "@/lib/messages";
import { SubmitButton } from "../ui";
import { Logo } from "../chrome";

const input =
  "mt-1.5 w-full rounded-xl bg-surface px-4 py-3.5 text-[16px] outline-none ring-1 ring-transparent focus:bg-white focus:ring-brand";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await currentUser()) redirect("/");
  const { e, ok } = (await searchParams) as { e?: string; ok?: string };

  return (
    <div className="flex min-h-dvh flex-col bg-brand">
      <header className="px-6 pb-14 pt-[max(3.5rem,env(safe-area-inset-top))]">
        <Logo />
        <p className="mt-6 text-[28px] font-extrabold leading-tight text-white">
          Reserva la pista de pádel
          <br />y la sala de tu comunidad
        </p>
      </header>
      <main className="-mt-6 flex-1 rounded-t-[28px] bg-white px-6 pb-10 pt-8">
        <form action={loginAction} className="mx-auto max-w-sm space-y-4">
          <h1 className="text-[22px] font-extrabold tracking-tight">Entrar</h1>
          <Flash e={e} ok={ok} />
          <label className="block">
            <span className="text-sm font-semibold">Usuario</span>
            <input
              name="username"
              required
              autoComplete="username"
              autoCapitalize="none"
              placeholder="Tu nombre de usuario"
              className={input}
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold">Contraseña</span>
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className={input}
            />
          </label>
          <SubmitButton className="w-full rounded-full py-3.5 text-base">
            Entrar
          </SubmitButton>
          <Link
            href="/registro"
            className="block w-full rounded-full py-3.5 text-center text-base font-bold text-brand ring-1 ring-brand/30"
          >
            Registrar mi vivienda
          </Link>
        </form>
      </main>
    </div>
  );
}
