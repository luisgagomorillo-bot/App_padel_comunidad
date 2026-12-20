import "server-only";
import { monthSummary } from "./billing";
import { allAccounts } from "./ledger";

/* Hojas CSV para Excel en español: separador ";", coma decimal y BOM para los acentos. */

const finish = (lines: string[]) => "\uFEFF" + lines.join("\r\n") + "\r\n";

/** Lo que se cobra en un mes, por vivienda (pádel + sala). */
export async function cobrosCsv(month: string) {
  const { rows, total } = await monthSummary(month);

  const cell = (v: string) =>
    /[";\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  const hours = (slots: number) => String(slots / 2).replace(".", ",");
  const money = (c: number) => (c / 100).toFixed(2).replace(".", ",");
  const lines = [
    [
      "Vivienda",
      "Usuario",
      "Pádel (horas)",
      "Pádel (€)",
      "Sala (días)",
      "Sala (€)",
      "Total (€)",
    ],
    ...rows.map((r) => [
      r.display_name,
      r.username,
      hours(r.slots),
      money(r.padel_cents),
      String(r.room_days),
      money(r.room_cents),
      money(r.cents),
    ]),
    [
      "TOTAL",
      "",
      hours(total.slots),
      money(total.padel_cents),
      String(total.room_days),
      money(total.room_cents),
      money(total.cents),
    ],
  ].map((l) => l.map(cell).join(";"));

  return finish(lines);
}

/** Cuentas acumuladas por vivienda: disfrutado, pagado, lo que debe y meses con deuda. */
export async function cuentasCsv() {
  const { rows, total } = await allAccounts();
  const cell = (v: string) =>
    /[";\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  const money = (c: number) => (c / 100).toFixed(2).replace(".", ",");
  const pendingMonths = (r: (typeof rows)[number]) =>
    r.months
      .filter((m) => m.used - m.paid > 0)
      .map((m) => m.month)
      .sort()
      .join(" ");
  const lines = [
    [
      "Vivienda",
      "Usuario",
      "Disfrutado (€)",
      "Pagado (€)",
      "Debe (€)",
      "Reservado futuro (€)",
      "Meses con deuda",
    ],
    ...rows.map((r) => [
      r.display_name,
      r.username,
      money(r.used),
      money(r.paid),
      money(r.owed),
      money(r.booked),
      pendingMonths(r),
    ]),
    [
      "TOTAL",
      "",
      money(total.used),
      money(total.paid),
      money(total.owed),
      money(total.booked),
      "",
    ],
  ].map((l) => l.map(cell).join(";"));
  return finish(lines);
}
