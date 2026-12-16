import { requireUser } from "@/lib/auth";
import { Flash } from "@/lib/messages";
import { changePasswordAction } from "../actions";
import { Header } from "../header";
import { SubmitButton } from "../ui";

const input =
  "mt-1 w-full rounded-xl border border-stone-300 px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20";

export default async function Cuenta({ searchParams }: PageProps<"/cuenta">) {
  const user = await requireUser();
  const { e, ok } = (await searchParams) as { e?: string; ok?: string };
  return (
    <>
      <Header user={user} />
      <main className="mx-auto max-w-md space-y-4 px-4 py-6">
        <h1 className="text-xl font-bold">Mi cuenta · {user.display_name}</h1>
        <Flash e={e} ok={ok} />
        <form action={changePasswordAction} className="space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
          <h2 className="font-semibold">Cambiar contraseña</h2>
          <label className="block">
            <span className="text-sm font-medium">Contraseña actual</span>
            <input name="current" type="password" required autoComplete="current-password" className={input} />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Nueva contraseña</span>
            <input name="next" type="password" required minLength={6} autoComplete="new-password" className={input} />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Repite la nueva contraseña</span>
            <input name="confirm" type="password" required minLength={6} autoComplete="new-password" className={input} />
          </label>
          <SubmitButton>Guardar</SubmitButton>
        </form>
      </main>
    </>
  );
}
