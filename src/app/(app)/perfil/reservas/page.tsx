import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { nowMadrid, formatDay, tm, dur, euros } from "@/lib/schedule";
import { getUpcoming } from "@/lib/slots";
import { Flash } from "@/lib/messages";
import { cancelAction } from "../../../actions";
import { Screen } from "../../../chrome";
import { SubmitButton } from "../../../ui";

export default async function MisReservas({
  searchParams,
}: PageProps<"/perfil/reservas">) {
  const user = await requireUser();
  const { e, ok } = (await searchParams) as { e?: string; ok?: string };
  const upcoming = await getUpcoming(user.id, nowMadrid().day);

  return (
    <Screen title="Mis reservas" back="/perfil" sheetClass="bg-surface">
      <Flash e={e} ok={ok} />
      {upcoming.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center">
          <p className="text-[17px]">No tienes reservas pendientes.</p>
          <Link
            href="/reservar"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 font-bold text-white"
          >
            <CalendarPlus className="size-5" /> Reservar pista
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {upcoming.map((b) => (
            <li
              key={b.group}
              className="flex items-center gap-4 rounded-2xl bg-white p-4"
            >
              <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-accent-soft text-center leading-none">
                <span>
                  <span className="block text-[11px] font-bold uppercase text-accent">
                    {formatDay(b.day, { month: "short" }).replace(".", "")}
                  </span>
                  <span className="block text-xl font-extrabold">
                    {formatDay(b.day, { day: "numeric" })}
                  </span>
                </span>
              </span>
              <Link href={`/reservar?d=${b.day}`} className="min-w-0 flex-1">
                <span className="block font-bold first-letter:uppercase">
                  {formatDay(b.day, { weekday: "long" })}
                </span>
                <span className="block text-muted">
                  {tm(b.start)}–{tm(b.start + b.slots * 30)} · {dur(b.slots)} ·{" "}
                  {euros(b.cents)}
                </span>
              </Link>
              <form action={cancelAction}>
                <input type="hidden" name="id" value={b.group} />
                <input type="hidden" name="from" value="perfil" />
                <SubmitButton
                  variant="danger"
                  className="rounded-full px-3.5 py-1.5"
                  confirm="¿Cancelar esta reserva?"
                >
                  Cancelar
                </SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      )}
    </Screen>
  );
}
