"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  House,
  CalendarDays,
  Sofa,
  CircleUserRound,
  ShieldCheck,
} from "lucide-react";

export function BottomNav({
  isAdmin,
  pending,
}: {
  isAdmin: boolean;
  pending: number;
}) {
  const path = usePathname();
  const items = [
    { href: "/", label: "Inicio", Icon: House, active: path === "/" },
    {
      href: "/reservar",
      label: "Pádel",
      Icon: CalendarDays,
      active: path.startsWith("/reservar"),
    },
    {
      href: "/sala",
      label: "Sala",
      Icon: Sofa,
      active: path.startsWith("/sala"),
    },
    {
      href: "/perfil",
      label: "Perfil",
      Icon: CircleUserRound,
      active: path.startsWith("/perfil"),
    },
    ...(isAdmin
      ? [
          {
            href: "/admin",
            label: "Admin",
            Icon: ShieldCheck,
            active: path.startsWith("/admin"),
          },
        ]
      : []),
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="flex w-full max-w-md items-center justify-around rounded-full border border-white/60 bg-white/85 p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.12)] backdrop-blur-xl">
        {items.map(({ href, label, Icon, active }) => (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-0.5 rounded-full py-2 text-[12px] font-semibold transition ${
              active ? "bg-stone-100 text-brand" : "text-ink"
            }`}
          >
            <span className="relative">
              <Icon
                className="size-6"
                strokeWidth={active ? 2.4 : 1.8}
                fill={active ? "currentColor" : "none"}
                fillOpacity={active ? 0.15 : 0}
              />
              {href === "/admin" && pending > 0 && (
                <span className="absolute -right-2 -top-1 grid size-[18px] place-items-center rounded-full bg-accent text-[10px] font-bold text-white">
                  {pending}
                </span>
              )}
            </span>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
