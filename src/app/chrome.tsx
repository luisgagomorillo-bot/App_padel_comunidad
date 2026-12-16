import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Marca de la app: pelota estilizada + nombre. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <circle cx="16" cy="16" r="15" fill="#ff7a59" />
        <path d="M5 9c6 3 8 9 6 18M27 23c-6-3-8-9-6-18" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <span className="text-[22px] font-extrabold tracking-[0.18em] text-white">PÁDEL</span>
    </span>
  );
}

/** Cabecera de color con hoja blanca redondeada debajo. */
export function Screen({
  title,
  back,
  right,
  children,
  sheetClass = "bg-white",
}: {
  title?: React.ReactNode;
  back?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  sheetClass?: string;
}) {
  return (
    <div className="min-h-dvh bg-brand">
      <header className="mx-auto flex max-w-xl items-center justify-between gap-3 px-5 pb-9 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="flex min-w-0 items-center gap-2">
          {back && (
            <Link href={back} aria-label="Volver" className="-ml-2 rounded-full p-1.5 text-white hover:bg-white/10">
              <ChevronLeft className="size-6" />
            </Link>
          )}
          {title ? <h1 className="truncate text-xl font-bold text-white">{title}</h1> : <Logo />}
        </div>
        {right}
      </header>
      <main
        className={`relative -mt-5 min-h-[calc(100dvh-4rem)] rounded-t-[28px] pb-32 ${sheetClass}`}
      >
        <div className="mx-auto max-w-xl px-5 pt-7">{children}</div>
      </main>
    </div>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 mt-7 text-[22px] font-extrabold tracking-tight first:mt-0">{children}</h2>;
}

/** Tarjeta-lista estilo menú (fila con icono, título, subtítulo y flecha). */
export function MenuCard({ children }: { children: React.ReactNode }) {
  return <ul className="divide-y divide-stone-100 overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">{children}</ul>;
}

export function MenuRow({
  href,
  icon,
  title,
  subtitle,
  tone = "default",
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  tone?: "default" | "danger";
}) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-4 px-5 py-4 transition active:bg-stone-50">
        <span className={tone === "danger" ? "text-red-600" : "text-ink"}>{icon}</span>
        <span className="min-w-0 flex-1">
          <span className={`block text-[17px] ${tone === "danger" ? "text-red-600" : ""}`}>{title}</span>
          {subtitle && <span className="block truncate text-sm text-muted">{subtitle}</span>}
        </span>
        <ChevronRight className="size-5 shrink-0 text-ink" />
      </Link>
    </li>
  );
}
