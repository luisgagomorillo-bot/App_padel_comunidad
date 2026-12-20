import { currentUser } from "@/lib/auth";
import { cuentasCsv } from "@/lib/csv";
import { nowMadrid } from "@/lib/schedule";

/** Cuentas acumuladas por vivienda, para Excel en español. */
export async function GET() {
  const user = await currentUser();
  if (!user?.is_admin) return new Response("No autorizado", { status: 403 });
  return new Response(await cuentasCsv(), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cuentas-comunidad-${nowMadrid().day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
