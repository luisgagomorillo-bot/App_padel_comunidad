import { currentUser } from "@/lib/auth";
import { allAccounts } from "@/lib/ledger";
import { nowMadrid } from "@/lib/schedule";

/** Cuentas acumuladas por vivienda, para Excel en español. */
export async function GET() {
  const user = await currentUser();
  if (!user?.is_admin) return new Response("No autorizado", { status: 403 });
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
  return new Response("\uFEFF" + lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cuentas-comunidad-${nowMadrid().day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
