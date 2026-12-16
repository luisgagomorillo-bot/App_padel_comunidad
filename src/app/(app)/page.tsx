import Link from "next/link";
import {
  CalendarPlus,
  CalendarCheck,
  ScrollText,
  CircleUserRound,
  ArrowRight,
  Clock,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { nowMadrid, formatDay, tm, dur } from "@/lib/schedule";
import { getDaySlots, getUpcoming } from "@/lib/slots";
import { Flash } from "@/lib/messages";
import { Screen, SectionTitle } from "../chrome";
import { InstallCard } from "./install";

const ACTIONS = [
  { href: "/reservar", label: "Reservar pista", Icon: CalendarPlus },
  { href: "/perfil/reservas", label: "Mis reservas", Icon: CalendarCheck },
  { href: "/perfil/normas", label: "Normas", Icon: ScrollText },
  { href: "/perfil", label: "Mi perfil", Icon: CircleUserRound },
];

export default async function Home({ searchParams }: PageProps<"/">) {
  const user = await requireUser();
  const { e, ok } = (await searchParams) as { e?: string; ok?: string };
  const today = nowMadrid().day;
  const [upcoming, { slots }] = await Promise.all([
    getUpcoming(user.id, today),
    getDaySlots(today, user),
  ]);
  const next = upcoming[0];
  const freeToday = slots.filter((s) => s.state === "free");

  return (
    <Screen
      right={
        <Link
          href="/perfil"
          className="rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold text-white"
        >
          {user.display_name}
        </Link>
      }
    >
      <Flash e={e} ok={ok} />

      <SectionTitle>{next ? "Tu próximo partido" : "No olvides"}</SectionTitle>
      {next ? (
        <Link
          href={`/reservar?d=${next.day}`}
          className="flex items-center gap-4 rounded-2xl bg-accent-soft p-4 transition active:scale-[0.99]"
        >
          <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-white text-center leading-none">
            <span>
              <span className="block text-[11px] font-bold uppercase text-accent">
                {formatDay(next.day, { month: "short" }).replace(".", "")}
              </span>
              <span className="block text-xl font-extrabold">
                {formatDay(next.day, { day: "numeric" })}
              </span>
            </span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[17px] font-bold first-letter:uppercase">
              {next.day === today
                ? "Hoy"
                : formatDay(next.day, { weekday: "long" })}
              , {tm(next.start)}–{tm(next.start + next.slots * 30)}
            </span>
            <span className="block text-sm text-muted">
              Pista de pádel · {dur(next.slots)}
            </span>
          </span>
          <ArrowRight className="size-5 text-ink" />
        </Link>
      ) : (
        <Link
          href="/reservar"
          className="flex items-center gap-4 rounded-2xl bg-surface p-4"
        >
          <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-white">
            <CalendarPlus className="size-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[17px]">
              Aún no tienes ninguna reserva
            </span>
            <span className="block text-sm text-muted">
              Reserva tu pista en segundos
            </span>
          </span>
          <ArrowRight className="size-5" />
        </Link>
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
              Libre hoy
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
            No quedan huecos libres hoy. Mira otros días en Reservar.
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
