import { currentUser } from "@/lib/auth";
import { currentMonth, isMonth } from "@/lib/billing";
import { cobrosCsv } from "@/lib/csv";

export async function GET(req: Request) {
  const user = await currentUser();
  if (!user?.is_admin) return new Response("No autorizado", { status: 403 });
  const m = new URL(req.url).searchParams.get("m");
  const month = isMonth(m) ? m : currentMonth();
  return new Response(await cobrosCsv(month), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cobros-comunidad-${month}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
