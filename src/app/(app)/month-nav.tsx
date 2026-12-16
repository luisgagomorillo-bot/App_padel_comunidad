import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { monthLabel, shiftMonth } from "@/lib/billing";

/** Selector de mes: ‹ Diciembre de 2026 › (no deja pasar del mes actual). */
export function MonthNav({
  base,
  month,
  current,
}: {
  base: string;
  month: string;
  current: string;
}) {
  const next = shiftMonth(month, 1);
  const btn = "grid size-10 place-items-center rounded-full bg-white shadow-sm";
  return (
    <div className="flex items-center justify-between gap-3">
      <Link
        href={`${base}?m=${shiftMonth(month, -1)}`}
        className={btn}
        aria-label="Mes anterior"
      >
        <ChevronLeft className="size-5" />
      </Link>
      <span className="text-lg font-extrabold">{monthLabel(month)}</span>
      {next <= current ? (
        <Link
          href={`${base}?m=${next}`}
          className={btn}
          aria-label="Mes siguiente"
        >
          <ChevronRight className="size-5" />
        </Link>
      ) : (
        <span className={`${btn} opacity-30`}>
          <ChevronRight className="size-5" />
        </span>
      )}
    </div>
  );
}
