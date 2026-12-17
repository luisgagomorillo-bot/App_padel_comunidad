import { currentUser } from "@/lib/auth";
import { currentMonth, isMonth, monthSummary } from "@/lib/billing";

/** CSV para Excel en español: separador ";", coma decimal y BOM para los acentos. */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user?.is_admin) return new Response("No autorizado", { status: 403 });
  const m = new URL(req.url).searchParams.get("m");
  const month = isMonth(m) ? m : currentMonth();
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

  return new Response("\uFEFF" + lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cobros-comunidad-${month}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
