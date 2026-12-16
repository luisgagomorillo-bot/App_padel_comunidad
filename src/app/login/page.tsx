import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { loginAction } from "../actions";
import { Flash } from "@/lib/messages";
import { SubmitButton } from "../ui";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await currentUser()) redirect("/");
  const { e } = (await searchParams) as { e?: string };

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5 py-10">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-emerald-900 text-2xl text-lime-300 shadow-lg">
          ●
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Pista de pádel</h1>
        <p className="mt-1 text-sm text-stone-600">Reservas para vecinos de la comunidad</p>
      </div>

      <form action={loginAction} className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
        <Flash e={e} />
        <label className="block">
          <span className="text-sm font-medium">Vivienda / usuario</span>
          <input
            name="username"
            required
            autoComplete="username"
            autoCapitalize="none"
            placeholder="p. ej. 3B"
            className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Contraseña</span>
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
          />
        </label>
        <SubmitButton className="w-full">Entrar</SubmitButton>
      </form>
      <p className="mt-6 text-center text-xs text-stone-500">
        ¿No tienes acceso? Pídeselo a la administración de la comunidad.
      </p>
    </main>
  );
}
