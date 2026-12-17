import Link from "next/link";
import { ChevronRight, Download } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { euros } from "@/lib/schedule";
import { allAccounts } from "@/lib/ledger";
import { Screen } from "../../../chrome";
import { AccountCards } from "./ui";

export default async function Cuentas() {
  await requireAdmin();
  const { rows, total } = await allAccounts();
  const due = rows.filter((r) => r.owed > 0).length;

  return (
    <Screen title="Cuentas" back="/admin" sheetClass="bg-surface">
      <p className="mb-4 text-sm text-muted">
        Acumulado de todos los meses. <strong className="text-ink">Debe</strong>{" "}
        = lo disfrutado menos lo pagado. Lo reservado que aún no ha llegado no
        se debe todavía.
      </p>
      <AccountCards a={total} />

      {/* Descarga de fichero: enlace normal, no navegación de la app. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a
        href="/admin/cuentas/csv"
        className="mt-5 flex items-center justify-center gap-2 rounded-full bg-brand py-3 font-bold text-white"
      >
        <Download className="size-5" /> Descargar cuentas para Excel
      </a>

      <h2 className="mb-2 mt-6 text-lg font-extrabold">
        Viviendas{" "}
        {due > 0 && (
          <span className="text-sm font-semibold text-red-600">
            · {due} con deuda
          </span>
        )}
      </h2>
      {rows.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-muted">
          Todavía no hay reservas.
        </p>
      ) : (
        <ul className="divide-y divide-stone-100 overflow-hidden rounded-2xl bg-white">
          {rows.map((r) => (
            <li key={r.id}>
              <Link
                href={`/admin/cuentas/${r.id}`}
                className="flex items-center gap-3 px-5 py-3 active:bg-stone-50"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">
                    {r.display_name}
                  </span>
                  <span className="block truncate text-sm text-muted">
                    @{r.username} · disfrutado {euros(r.used)} · pagado{" "}
                    {euros(r.paid)}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span
                    className={`block font-extrabold tabular-nums ${r.owed > 0 ? "text-red-600" : "text-brand"}`}
                  >
                    {r.owed > 0 ? euros(r.owed) : "Al día"}
                  </span>
                  {r.booked > 0 && (
                    <span className="block text-xs text-muted">
                      +{euros(r.booked)} reservado
                    </span>
                  )}
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Screen>
  );
}
