import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { euros, dur } from "@/lib/schedule";
import { monthLines, sumAccount, monthStatus } from "@/lib/ledger";
import { currentMonth, monthLabel } from "@/lib/billing";
import { Flash } from "@/lib/messages";
import { markPaidAction, unmarkPaidAction } from "../../actions";
import { Screen } from "../../../../chrome";
import { SubmitButton } from "../../../../ui";
import { AccountCards, TONE } from "../ui";

export default async function CuentaVivienda({
  params,
  searchParams,
}: PageProps<"/admin/cuentas/[id]">) {
  await requireAdmin();
  const id = Number((await params).id);
  const { ok } = (await searchParams) as { ok?: string };
  const [u] = await query<{ display_name: string; username: string }>(
    "select display_name, username from users where id = $1",
    [Number.isInteger(id) ? id : 0],
  );
  if (!u) notFound();
  const lines = await monthLines(id);
  const current = currentMonth();

  return (
    <Screen
      title={u.display_name}
      back="/admin/cuentas"
      sheetClass="bg-surface"
    >
      <Flash ok={ok} />
      <p className="mb-4 text-sm text-muted">@{u.username}</p>
      <AccountCards a={sumAccount(lines)} />

      <h2 className="mb-2 mt-6 text-lg font-extrabold">Historial por meses</h2>
      {lines.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-muted">
          Sin movimientos.
        </p>
      ) : (
        <ul className="space-y-3">
          {lines.map((l) => {
            const st = monthStatus(l, current);
            const what = [
              l.slots ? `Pádel ${dur(l.slots)}` : "",
              l.room_days
                ? `Sala ${l.room_days} ${l.room_days === 1 ? "día" : "días"}`
                : "",
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <li key={l.month} className="rounded-2xl bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold">{monthLabel(l.month)}</p>
                    <p className="text-sm text-muted">{what || "—"}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${TONE[st.tone]}`}
                  >
                    {st.label}
                  </span>
                </div>
                <p className="mt-2 text-sm tabular-nums">
                  Disfrutado <strong>{euros(l.used)}</strong> · Pagado{" "}
                  <strong>{euros(l.paid)}</strong>
                  {l.booked > 0 && (
                    <span className="text-muted">
                      {" "}
                      · Reservado {euros(l.booked)}
                    </span>
                  )}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {st.owed > 0 && (
                    <form action={markPaidAction}>
                      <input type="hidden" name="id" value={id} />
                      <input type="hidden" name="month" value={l.month} />
                      <SubmitButton
                        className="rounded-full px-4 py-2"
                        confirm={`¿Marcar ${monthLabel(l.month)} como pagado (${euros(l.used)})?`}
                      >
                        Marcar pagado · {euros(st.owed)}
                      </SubmitButton>
                    </form>
                  )}
                  {l.paid > 0 && (
                    <form action={unmarkPaidAction}>
                      <input type="hidden" name="id" value={id} />
                      <input type="hidden" name="month" value={l.month} />
                      <SubmitButton
                        variant="ghost"
                        className="rounded-full px-4 py-2"
                        confirm="¿Deshacer el pago de este mes?"
                      >
                        Deshacer pago
                      </SubmitButton>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Screen>
  );
}
