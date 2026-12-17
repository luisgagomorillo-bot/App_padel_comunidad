import Link from "next/link";
import {
  CalendarPlus,
  CalendarCheck,
  ScrollText,
  Sofa,
  ArrowRight,
  Clock,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { nowMadrid, formatDay, tm, dur } from "@/lib/schedule";
import { getDaySlots, getUpcoming } from "@/lib/slots";
import { roomUpcoming } from "@/lib/room";
import { Flash } from "@/lib/messages";
import { Screen, SectionTitle } from "../chrome";
import { InstallCard } from "./install";

const ACTIONS = [
  { href: "/reservar", label: "Pista de pádel", Icon: CalendarPlus },
  { href: "/sala", label: "Sala comunidad", Icon: Sofa },
  { href: "/perfil/reservas", label: "Mis reservas", Icon: CalendarCheck },
  { href: "/perfil/normas", label: "Normas", Icon: ScrollText },
];

type Next = {
  key: string;
  day: string;
  sort: string;
  title: string;
  detail: string;
  href: string;
  room: boolean;
};

export default async function Home({ searchParams }: PageProps<"/">) {
  const user = await requireUser();
  const { e, ok } = (await searchParams) as { e?: string; ok?: string };
  const today = nowMadrid().day;
  const [padel, room, { slots }] = await Promise.all([
    getUpcoming(user.id, today),
    roomUpcoming(user.id, today),
    getDaySlots(today, user),
  ]);

  const next: Next[] = [
    ...padel.map((b) => ({
      key: `p${b.group}`,
      day: b.day,
      sort: `${b.day} ${String(b.start).padStart(4, "0")}`,
      title: `${tm(b.start)}–${tm(b.start + b.slots * 30)}`,
      detail: `Pista de pádel · ${dur(b.slots)}`,
      href: `/reservar?d=${b.day}`,
      room: false,
    })),
    ...room.map((r) => ({
      key: `r${r.id}`,
      day: r.day,
      sort: `${r.day} 0000`,
      title: "Todo el día",
      detail: "Sala de la comunidad",
      href: `/sala?m=${r.day.slice(0, 7)}&d=${r.day}`,
      room: true,
    })),
  ]
    .sort((a, b) => a.sort.localeCompare(b.sort))
    .slice(0, 3);
  const freeToday = slots.filter((s) => s.state === "free");

  return (
    <Screen
      right={
        <Link
          href="/perfil"
          className="max-w-[45%] truncate rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold text-white"
        >
          {user.display_name}
        </Link>
      }
    >
      <Flash e={e} ok={ok} />

      <SectionTitle>
        {next.length ? "Tus próximas reservas" : "No olvides"}
      </SectionTitle>
      {next.length ? (
        <ul className="space-y-2.5">
          {next.map((n) => (
            <li key={n.key}>
              <Link
                href={n.href}
                className={`flex items-center gap-4 rounded-2xl p-4 transition active:scale-[0.99] ${n.room ? "bg-brand-soft" : "bg-accent-soft"}`}
              >
                <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-white text-center leading-none">
                  <span>
                    <span
                      className={`block text-[11px] font-bold uppercase ${n.room ? "text-brand" : "text-accent"}`}
                    >
                      {formatDay(n.day, { month: "short" }).replace(".", "")}
                    </span>
                    <span className="block text-xl font-extrabold">
                      {formatDay(n.day, { day: "numeric" })}
                    </span>
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-bold first-letter:uppercase">
                    {n.day === today
                      ? "Hoy"
                      : formatDay(n.day, { weekday: "long" })}
                    , {n.title}
                  </span>
                  <span className="block text-sm text-muted">{n.detail}</span>
                </span>
                <ArrowRight className="size-5 text-ink" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Link href="/reservar" className="rounded-2xl bg-accent-soft p-4">
            <CalendarPlus className="size-6 text-accent" />
            <span className="mt-3 block font-bold">Pista de pádel</span>
            <span className="block text-sm text-muted">
              Reserva por medias horas
            </span>
          </Link>
          <Link href="/sala" className="rounded-2xl bg-brand-soft p-4">
            <Sofa className="size-6 text-brand" />
            <span className="mt-3 block font-bold">Sala de la comunidad</span>
            <span className="block text-sm text-muted">Reserva por días</span>
          </Link>
        </div>
      )}

      <InstallCard />

      <div className="mt-8 grid grid-cols-4 gap-2">
        {ACTIONS.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex flex-col items-center gap-2 text-center"
          >
            <span className="grid size-[68px] place-items-center rounded-full bg-brand-soft text-brand-dark transition group-active:scale-95">
              <Icon className="size-7" strokeWidth={1.8} />
            </span>
            <span className="text-[13px] font-medium leading-tight">
              {label}
            </span>
          </Link>
        ))}
      </div>

      <div className="-mx-5 mt-9 bg-gradient-to-b from-brand-soft/70 to-transparent px-5 pb-2 pt-6">
        <div className="flex items-end justify-between">
          <div>
            <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
              Hoy
            </span>
            <h2 className="mt-2 text-[22px] font-extrabold tracking-tight">
              Pádel libre
            </h2>
          </div>
          <Link
            href={`/reservar?d=${today}`}
            aria-label="Ver el día completo"
            className="grid size-11 place-items-center rounded-full bg-white shadow-sm"
          >
            <ArrowRight className="size-5" />
          </Link>
        </div>
        {freeToday.length === 0 ? (
          <p className="mt-3 text-muted">
            No quedan huecos libres hoy. Mira otros días.
          </p>
        ) : (
          <div className="no-scrollbar -mx-5 mt-4 flex gap-3 overflow-x-auto px-5 pb-2">
            {freeToday.map((s) => (
              <Link
                key={s.min}
                href={`/reservar?d=${today}#m${s.min}`}
                className="flex shrink-0 items-center gap-2 rounded-2xl bg-white px-4 py-3 font-semibold shadow-sm"
              >
                <Clock className="size-4 text-brand" />
                {tm(s.min)}
              </Link>
            ))}
          </div>
        )}
      </div>
    </Screen>
  );
}
