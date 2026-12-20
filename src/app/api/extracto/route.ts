import { reportMonth, sendReport } from "@/lib/report";

/**
 * Envío automático del extracto mensual a la administradora (día 1, 8:00 hora de Madrid).
 * Lo llama el programador de Vercel con la clave CRON_SECRET; cualquier otra llamada se rechaza.
 * No repite un mes ya enviado, aunque llegue dos veces.
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`)
    return new Response("No autorizado", { status: 401 });
  const month = reportMonth();
  try {
    const res = await sendReport(month);
    console.log(`extracto ${month}: ${res.status}`);
    return Response.json(res);
  } catch (err) {
    console.error(`extracto ${month}: error`, err);
    return new Response("Error al enviar", { status: 500 });
  }
}
