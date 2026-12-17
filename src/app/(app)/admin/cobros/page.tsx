import { Download } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { euros, dur } from "@/lib/schedule";
import { currentMonth, isMonth, monthSummary, shiftMonth } from "@/lib/billing";
import { Screen } from "../../../chrome";
import { MonthNav } from "../../month-nav";

export default async function Cobros({
  searchParams,
}: PageProps<"/admin/cobros">) {
  await requireAdmin();
  const { m } = (await searchParams) as { m?: string };
  const current = currentMonth();
  // Se puede consultar hasta el mes siguiente (reservas ya hechas con antelación).
  const limit = shiftMonth(current, 3);
  const month = isMonth(m) && m <= limit ? m : current;
  const { rows, total } = await monthSummary(month);

  return (
    <Screen title="Cobros" back="/admin" sheetClass="bg-surface">
      <MonthNav base="/admin/cobros" month={month} current={limit} />

      <div className="mt-5 grid grid-cols-2 gap-3 text-center">
        {[
          ["Pádel", `${euros(total.padel_cents)} · ${dur(total.slots)}`],
          [
            "Sala",
            `${euros(total.room_cents)} · ${total.room_days} ${total.room_days === 1 ? "día" : "días"}`,
          ],
          ["Viviendas", String(rows.length)],
          ["Total", euros(total.cents)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-white p-3">
            <p className="text-xs text-muted">{k}</p>
            <p className="text-lg font-extrabold tabular-nums">{v}</p>
          </div>
        ))}
      </div>

      {month >= current && (
        <p className="mt-3 text-xs text-muted">
          Mes en curso: incluye reservas que aún no se han jugado y que todavía
          se pueden cancelar.
        </p>
      )}

      {rows.length === 0 ? (
        <p className="mt-5 rounded-2xl bg-white p-6 text-center text-muted">
          No hay reservas este mes.
        </p>
      ) : (
        <>
          <a
            href={`/admin/cobros/csv?m=${month}`}
            className="mt-5 flex items-center justify-center gap-2 rounded-full bg-brand py-3 font-bold text-white"
          >
            <Download className="size-5" /> Descargar para Excel
          </a>
          <ul className="mt-4 divide-y divide-stone-100 overflow-hidden rounded-2xl bg-white">
            {rows.map((r) => (
              <li
                key={r.user_id}
                className="flex items-center justify-between gap-3 px-5 py-3"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">
                    {r.display_name}
                  </span>
                  <span className="block truncate text-sm text-muted">
                    @{r.username}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-bold tabular-nums">
                    {euros(r.cents)}
                  </span>
                  <span className="block text-sm text-muted">
                    {[
                      r.slots ? `Pádel ${dur(r.slots)}` : "",
                      r.room_days
                        ? `Sala ${r.room_days} ${r.room_days === 1 ? "día" : "días"}`
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Screen>
  );
}
