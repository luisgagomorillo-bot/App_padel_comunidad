import { requireUser } from "@/lib/auth";
import { Flash } from "@/lib/messages";
import { changePasswordAction } from "../../../actions";
import { Screen } from "../../../chrome";
import { SubmitButton } from "../../../ui";

const input =
  "mt-1.5 w-full rounded-xl bg-surface px-4 py-3 text-[16px] outline-none ring-1 ring-transparent focus:bg-white focus:ring-brand";

export default async function Contrasena({
  searchParams,
}: PageProps<"/perfil/contrasena">) {
  await requireUser();
  const { e, ok } = (await searchParams) as { e?: string; ok?: string };
  return (
    <Screen title="Contraseña" back="/perfil">
      <div className="space-y-4">
        <Flash e={e} ok={ok} />
        <form action={changePasswordAction} className="space-y-4">
          <label className="block">
            <span className="text-sm font-semibold">Contraseña actual</span>
            <input
              name="current"
              type="password"
              required
              autoComplete="current-password"
              className={input}
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold">Nueva contraseña</span>
            <input
              name="next"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              className={input}
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold">
              Repite la nueva contraseña
            </span>
            <input
              name="confirm"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              className={input}
            />
          </label>
          <SubmitButton className="w-full rounded-full py-3.5 text-base">
            Guardar
          </SubmitButton>
        </form>
      </div>
    </Screen>
  );
}
