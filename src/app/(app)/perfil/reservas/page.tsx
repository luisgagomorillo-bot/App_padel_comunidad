import Link from "next/link";
import { CalendarPlus, Sofa } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { nowMadrid, formatDay, tm, dur, euros } from "@/lib/schedule";
import { getUpcoming } from "@/lib/slots";
import { roomUpcoming } from "@/lib/room";
import { Flash } from "@/lib/messages";
import { cancelAction } from "../../../actions";
import { cancelRoomAction } from "../../../room-actions";
import { Screen, SectionTitle } from "../../../chrome";
import { SubmitButton } from "../../../ui";

export default async function MisReservas({
  searchParams,
}: PageProps<"/perfil/reservas">) {
  const user = await requireUser();
  const { e, ok } = (await searchParams) as { e?: string; ok?: string };
  const today = nowMadrid().day;
  const [padel, room] = await Promise.all([
    getUpcoming(user.id, today),
    roomUpcoming(user.id, today),
  ]);

  return (
    <Screen title="Mis reservas" back="/perfil" sheetClass="bg-surface">
      <Flash e={e} ok={ok} />

      <SectionTitle>Pista de pádel</SectionTitle>
      {padel.length === 0 ? (
        <Empty href="/reservar" label="Reservar pista" Icon={CalendarPlus} />
      ) : (
        <ul className="space-y-3">
          {padel.map((b) => (
            <Item
              key={b.group}
              day={b.day}
              href={`/reservar?d=${b.day}`}
              tone="accent"
              detail={`${tm(b.start)}–${tm(b.start + b.slots * 30)} · ${dur(b.slots)} · ${euros(b.cents)}`}
            >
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
            </Item>
          ))}
        </ul>
      )}

      <SectionTitle>Sala de la comunidad</SectionTitle>
      {room.length === 0 ? (
        <Empty href="/sala" label="Reservar sala" Icon={Sofa} />
      ) : (
        <ul className="space-y-3">
          {room.map((r) => (
            <Item
              key={r.id}
              day={r.day}
              href={`/sala?m=${r.day.slice(0, 7)}&d=${r.day}`}
              tone="brand"
              detail={`Día completo · ${euros(r.cents)}`}
            >
              {r.day > today ? (
                <form action={cancelRoomAction}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="from" value="perfil" />
                  <SubmitButton
                    variant="danger"
                    className="rounded-full px-3.5 py-1.5"
                    confirm="¿Cancelar la reserva de la sala?"
                  >
                    Cancelar
                  </SubmitButton>
                </form>
              ) : (
                <span className="text-sm font-semibold text-muted">Hoy</span>
              )}
            </Item>
          ))}
        </ul>
      )}
    </Screen>
  );
}

function Empty({
  href,
  label,
  Icon,
}: {
  href: string;
  label: string;
  Icon: typeof Sofa;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4">
      <span className="text-muted">No tienes reservas pendientes.</span>
      <Link
        href={href}
        className="inline-flex shrink-0 items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-bold text-white"
      >
        <Icon className="size-4" /> {label}
      </Link>
    </div>
  );
}

function Item({
  day,
  href,
  tone,
  detail,
  children,
}: {
  day: string;
  href: string;
  tone: "accent" | "brand";
  detail: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-4 rounded-2xl bg-white p-4">
      <span
        className={`grid size-14 shrink-0 place-items-center rounded-xl text-center leading-none ${tone === "accent" ? "bg-accent-soft" : "bg-brand-soft"}`}
      >
        <span>
          <span
            className={`block text-[11px] font-bold uppercase ${tone === "accent" ? "text-accent" : "text-brand"}`}
          >
            {formatDay(day, { month: "short" }).replace(".", "")}
          </span>
          <span className="block text-xl font-extrabold">
            {formatDay(day, { day: "numeric" })}
          </span>
        </span>
      </span>
      <Link href={href} className="min-w-0 flex-1">
        <span className="block font-bold first-letter:uppercase">
          {formatDay(day, { weekday: "long" })}
        </span>
        <span className="block text-muted">{detail}</span>
      </Link>
      {children}
    </li>
  );
}
