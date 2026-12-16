import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Marca de la app: pala de Pádel Mahonia + nombre. */
export function PaddleMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="16 6 72 88" className={className} aria-hidden>
      <path
        d="M23 89 L28.5 33 C30 19 39 11 52 11 L63 11 C77 11 84 21 83 33 C81.5 51 66 61 47 69 C40 72 35 78 30 85 C28.5 88 26 89 23 89 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <g fill="currentColor">
        {[[53, 27], [61.5, 27], [70, 27], [49, 35.5], [57.5, 35.5], [66, 35.5], [74.5, 35.5], [53, 44], [61.5, 44], [70, 44]].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.6" />
        ))}
      </g>
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-3 text-[#ede6d8] ${className}`}>
      <PaddleMark />
      <span className="leading-none">
        <span className="block text-[11px] font-medium tracking-[0.42em]">PÁDEL</span>
        <span className="mt-1 block text-[21px] font-medium tracking-[0.2em]">MAHONIA</span>
      </span>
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
