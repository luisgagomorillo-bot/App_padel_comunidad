import Link from "next/link";
import {
  UserCheck,
  Receipt,
  ChevronRight,
  ChevronDown,
  Wallet,
} from "lucide-react";
import { monthLines, sumAccount } from "@/lib/ledger";
import { currentMonth, monthLabel, monthSummary } from "@/lib/billing";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import {
  getSettings,
  nowMadrid,
  formatDay,
  hh,
  isPast,
  AHEAD_OPTIONS,
  aheadLabel,
  euros,
  tm,
  dur,
  MAX_SLOTS_OPTIONS,
  ROOM_DAYS_OPTIONS,
  roomDaysLabel,
} from "@/lib/schedule";
import { Flash } from "@/lib/messages";
import {
  resetPasswordAction,
  deleteUserAction,
  saveSettingsAction,
  cancelAction,
} from "../../actions";
import { cancelRoomAction } from "../../room-actions";
import {
  approveAction,
  rejectAction,
  bulkDeleteAction,
  saveReportAction,
  sendReportNowAction,
} from "./actions";
import { getReportSettings, reportMonth } from "@/lib/report";
import { mailConfigured, mailFrom } from "@/lib/mail";
import { BulkBar, RowCheck } from "./bulk";
import { ImportForm, InviteButton, PendingLinks } from "./links";
import { Screen } from "../../chrome";
import { SubmitButton } from "../../ui";

const input =
  "w-full rounded-xl bg-surface px-3 py-2.5 text-sm outline-none ring-1 ring-transparent focus:bg-white focus:ring-brand";
const card = "rounded-2xl bg-white p-5";

type Row = {
  id: number;
  username: string;
  display_name: string;
  is_admin: boolean;
  activated: boolean;
  approved: boolean;
  email: string | null;
  contact_name: string | null;
  registered_at: string | null;
};

const STATUS = {
  active: { label: "Activa", cls: "bg-brand-soft text-brand-dark" },
  pending: { label: "Pendiente", cls: "bg-accent-soft text-[#c2410c]" },
  free: { label: "Sin registrar", cls: "bg-surface text-muted" },
};
const statusOf = (u: Row) =>
  !u.activated ? STATUS.free : !u.approved ? STATUS.pending : STATUS.active;

export default async function Admin({ searchParams }: PageProps<"/admin">) {
  const admin = await requireAdmin();
  const { e, ok } = (await searchParams) as { e?: string; ok?: string };
  // Las secciones de poco uso van plegadas; se abren solas si el aviso es suyo.
  const openSettings = e === "horario" || e === "precio" || ok === "horario";
  const openHomes =
    ["clave", "borrado", "borradas", "creado"].includes(ok ?? "") ||
    ["corta", "tuyo", "usuario", "existe"].includes(e ?? "");
  const openReport =
    ["extractoguardado", "extractoenviado"].includes(ok ?? "") ||
    ["emails", "nocorreo", "correo", "sindestino"].includes(e ?? "");
  const report = await getReportSettings();
  const repMonth = reportMonth();
  const today = nowMadrid().day;

  const month = currentMonth();
  const [settings, users, upcoming, bill] = await Promise.all([
    getSettings(),
    query<Row>(
      `select id, username, display_name, is_admin, activated, approved, email, contact_name, registered_at::text
         from users order by is_admin desc, id`,
    ),
    query<{
      id: number;
      day: string;
      start: number;
      slots: number;
      display_name: string;
    }>(
      `select b.group_id as id, b.day::text as day, min(b.start_min)::int as start, count(*)::int as slots, u.display_name
         from bookings b join users u on u.id = b.user_id
        where b.day >= $1 group by b.group_id, b.day, u.display_name order by b.day, start limit 100`,
      [today],
    ),
    monthSummary(month),
  ]);
  const owedTotal = sumAccount(await monthLines()).owed;
  const roomNext = await query<{ id: number; day: string; who: string }>(
    `select r.id, r.day::text as day, u.display_name as who
       from room_bookings r join users u on u.id = r.user_id
      where r.day >= $1 order by r.day limit 60`,
    [today],
  );
  const future = upcoming.filter((b) => !isPast(b.day, b.start));
  const requests = users.filter((u) => u.activated && !u.approved);
  const homes = users.filter((u) => !u.is_admin);
  const unregistered = homes.filter((u) => !u.activated).length;

  return (
    <Screen title="Administración" sheetClass="bg-surface">
      <div className="space-y-5">
        <Flash e={e} ok={ok} />

        {requests.length > 0 && (
          <section className={`${card} ring-2 ring-accent`}>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold">
              <UserCheck className="size-5 text-accent" /> Solicitudes de
              registro ({requests.length})
            </h2>
            <ul className="space-y-3">
              {requests.map((u) => (
                <li key={u.id} className="rounded-xl bg-surface p-3">
                  <p className="font-bold">{u.display_name}</p>
                  <p className="text-sm text-muted">
                    {u.contact_name ?? `@${u.username}`}
                    {u.email && ` · ${u.email}`}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <form action={approveAction}>
                      <input type="hidden" name="id" value={u.id} />
                      <SubmitButton className="rounded-full px-4 py-1.5">
                        Aprobar
                      </SubmitButton>
                    </form>
                    <form action={rejectAction}>
                      <input type="hidden" name="id" value={u.id} />
                      <SubmitButton
                        variant="danger"
                        className="rounded-full px-4 py-1.5"
                        confirm={`¿Rechazar la solicitud de ${u.display_name}? La vivienda volverá a quedar libre.`}
                      >
                        Rechazar
                      </SubmitButton>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <Link
          href="/admin/cuentas"
          className={`${card} flex items-center gap-4`}
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-red-50 text-red-600">
            <Wallet className="size-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-extrabold">
              Cuentas de las viviendas
            </span>
            <span className="block text-sm text-muted">
              Acumulado e historial · pendiente de cobro{" "}
              <strong className={owedTotal > 0 ? "text-red-600" : "text-ink"}>
                {euros(owedTotal)}
              </strong>
            </span>
          </span>
          <ChevronRight className="size-5 text-ink" />
        </Link>

        <Link
          href="/admin/cobros"
          className={`${card} flex items-center gap-4`}
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
            <Receipt className="size-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-extrabold">Cobros del mes</span>
            <span className="block text-sm text-muted">
              {monthLabel(month)} ·{" "}
              <strong className="text-ink">{euros(bill.total.cents)}</strong>
            </span>
          </span>
          <ChevronRight className="size-5 text-ink" />
        </Link>

        <section className={card}>
          <h2 className="mb-3 text-lg font-extrabold">
            Próximas reservas de pádel
          </h2>
          {future.length === 0 ? (
            <p className="text-sm text-muted">No hay reservas.</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {future.map((b) => (
                <li
                  key={b.id}
                  className="flex items-center justify-between gap-2 py-2"
                >
                  <Link
                    href={`/reservar?d=${b.day}`}
                    className="text-sm hover:underline"
                  >
                    <span className="inline-block first-letter:uppercase">
                      {formatDay(b.day, {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}
                    </span>{" "}
                    · {tm(b.start)}–{tm(b.start + b.slots * 30)} ·{" "}
                    <strong>{b.display_name}</strong>
                  </Link>
                  <form action={cancelAction}>
                    <input type="hidden" name="id" value={b.id} />
                    <input type="hidden" name="from" value="admin" />
                    <SubmitButton
                      variant="danger"
                      className="px-3 py-1.5"
                      confirm={`¿Anular la reserva de ${b.display_name}?`}
                    >
                      Anular
                    </SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={card}>
          <h2 className="mb-3 text-lg font-extrabold">
            Próximas reservas de la sala
          </h2>
          {roomNext.length === 0 ? (
            <p className="text-sm text-muted">No hay reservas.</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {roomNext.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-2 py-2"
                >
                  <Link
                    href={`/sala?m=${r.day.slice(0, 7)}&d=${r.day}`}
                    className="text-sm hover:underline"
                  >
                    <span className="inline-block first-letter:uppercase">
                      {formatDay(r.day, {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}
                    </span>{" "}
                    · <strong>{r.who}</strong>
                  </Link>
                  <form action={cancelRoomAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="from" value="admin" />
                    <SubmitButton
                      variant="danger"
                      className="px-3 py-1.5"
                      confirm={`¿Anular la reserva de la sala de ${r.who}?`}
                    >
                      Anular
                    </SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>

        <Fold
          title={`Viviendas (${homes.length})`}
          hint={`${homes.filter((u) => u.activated && u.approved).length} activa(s) · ${unregistered} sin registrar · invitaciones y contraseñas`}
          open={openHomes}
        >
          <PendingLinks count={unregistered} />
          <div className="mt-2">
            <BulkBar action={bulkDeleteAction} />
          </div>
          <ul className="mt-2 divide-y divide-stone-100">
            {users.map((u) => {
              const st = statusOf(u);
              return (
                <li key={u.id} className="space-y-2 py-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {!u.is_admin && (
                      <RowCheck id={u.id} label={u.display_name} />
                    )}
                    <span className="font-bold">{u.display_name}</span>
                    <span className="text-sm text-muted">@{u.username}</span>
                    {u.is_admin ? (
                      <span className="rounded bg-ink px-1.5 py-0.5 text-xs font-semibold text-white">
                        admin
                      </span>
                    ) : (
                      <span
                        className={`rounded px-1.5 py-0.5 text-xs font-semibold ${st.cls}`}
                      >
                        {st.label}
                      </span>
                    )}
                    {(u.contact_name || u.email) && (
                      <span className="w-full truncate text-xs text-muted">
                        {[u.contact_name, u.email].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-start gap-2">
                    {!u.is_admin && <InviteButton id={u.id} />}
                    <form action={resetPasswordAction} className="flex gap-1">
                      <input type="hidden" name="id" value={u.id} />
                      <input
                        name="password"
                        required
                        minLength={6}
                        placeholder="Nueva contraseña"
                        className={`${input} w-40`}
                      />
                      <SubmitButton variant="ghost" className="px-3 py-1.5">
                        Poner
                      </SubmitButton>
                    </form>
                    {u.id !== admin.id && (
                      <form action={deleteUserAction}>
                        <input type="hidden" name="id" value={u.id} />
                        <SubmitButton
                          variant="danger"
                          className="px-3 py-1.5"
                          confirm={`¿Eliminar ${u.display_name} y todas sus reservas?`}
                        >
                          Borrar
                        </SubmitButton>
                      </form>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Fold>

        <Fold
          title="Añadir viviendas"
          hint="Importar la lista de viviendas que pueden registrarse"
        >
          <p className="mb-3 text-sm text-muted">
            Solo las viviendas que añadas aquí pueden registrarse. Cada una
            puede tener una única cuenta.
          </p>
          <ImportForm />
        </Fold>

        <Fold
          title="Extracto mensual por correo"
          hint={
            report.to.length
              ? `Se envía solo el día 1 a las 8:00 a ${report.to.join(", ")}`
              : "Pon el correo de la administradora para activarlo"
          }
          open={openReport}
        >
          {!mailConfigured() && (
            <p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              Falta conectar el Gmail de la comunidad: añade{" "}
              <strong>GMAIL_USER</strong> y <strong>GMAIL_APP_PASSWORD</strong>{" "}
              en las variables de entorno de Vercel.
            </p>
          )}
          <p className="mb-3 text-sm text-muted">
            El día 1 de cada mes se envía el extracto del mes anterior: lo que
            ha consumido cada vivienda, lo pendiente de meses anteriores y el
            total a cobrar, con los Excel adjuntos.
            {mailConfigured() && (
              <>
                {" "}
                Sale desde <strong className="text-ink">{mailFrom()}</strong>.
              </>
            )}
          </p>
          <form action={saveReportAction} className="space-y-3">
            <label className="block text-sm">
              <span className="font-medium">Correo de la administradora</span>
              <input
                name="report_to"
                type="text"
                inputMode="email"
                autoCapitalize="none"
                defaultValue={report.to.join(", ")}
                placeholder="administradora@ejemplo.com"
                className={`${input} mt-1`}
              />
            </label>
            <label className="block text-sm">
              <span className="font-medium">Enviar copia a (opcional)</span>
              <input
                name="report_cc"
                type="text"
                inputMode="email"
                autoCapitalize="none"
                defaultValue={report.cc.join(", ")}
                placeholder="tu@correo.com, presidencia@correo.com"
                className={`${input} mt-1`}
              />
              <span className="mt-1 block text-xs text-muted">
                Varios correos separados por comas.
              </span>
            </label>
            <SubmitButton className="w-full rounded-full">Guardar</SubmitButton>
          </form>
          <div className="mt-4 border-t border-stone-100 pt-4">
            <p className="mb-2 text-sm text-muted">
              {report.last
                ? `Último extracto enviado: ${monthLabel(report.last)}${
                    report.lastAt
                      ? ` (el ${new Date(report.lastAt).toLocaleDateString("es-ES", { timeZone: "Europe/Madrid" })})`
                      : ""
                  }.`
                : "Todavía no se ha enviado ningún extracto."}
            </p>
            <form action={sendReportNowAction}>
              <SubmitButton
                variant="ghost"
                className="w-full rounded-full"
                confirm={`¿Enviar ahora el extracto de ${monthLabel(repMonth).toLowerCase()} a ${report.to.join(", ") || "la administradora"}?`}
              >
                Enviar ahora el extracto de {monthLabel(repMonth).toLowerCase()}
              </SubmitButton>
            </form>
          </div>
        </Fold>

        <Fold
          title="Ajustes de reservas"
          hint="Horario, comida, antelación, máximos y precios"
          open={openSettings}
        >
          <form action={saveSettingsAction} className="grid grid-cols-2 gap-3">
            <h3 className="col-span-2 font-extrabold">Pista de pádel</h3>
            {(
              [
                ["open_hour", "Abre"],
                ["close_hour", "Cierra"],
                ["lunch_start", "Comida desde"],
                ["lunch_end", "Comida hasta"],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className="block text-sm">
                <span className="font-medium">{label}</span>
                <select
                  name={k}
                  defaultValue={settings[k]}
                  className={`${input} mt-1`}
                >
                  {Array.from({ length: 25 }, (_, h) => (
                    <option key={h} value={h}>
                      {hh(h)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <label className="col-span-2 block text-sm">
              <span className="font-medium">
                Antelación máxima para reservar
              </span>
              <select
                name="max_ahead"
                defaultValue={settings.max_ahead}
                className={`${input} mt-1`}
              >
                {AHEAD_OPTIONS.map((h) => (
                  <option key={h} value={h}>
                    {aheadLabel(h)}
                  </option>
                ))}
              </select>
            </label>
            <label className="col-span-2 block text-sm">
              <span className="font-medium">Máximo por vivienda y día</span>
              <select
                name="max_slots"
                defaultValue={settings.max_slots}
                className={`${input} mt-1`}
              >
                {MAX_SLOTS_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {dur(n)}
                  </option>
                ))}
              </select>
            </label>
            <label className="col-span-2 block text-sm">
              <span className="font-medium">Precio por media hora (€)</span>
              <input
                name="price"
                inputMode="decimal"
                required
                defaultValue={(settings.slot_price_cents / 100).toLocaleString(
                  "es-ES",
                )}
                className={`${input} mt-1`}
              />
              <span className="mt-1 block text-xs text-muted">
                Un cambio de precio solo afecta a las reservas nuevas.
              </span>
            </label>
            <h3 className="col-span-2 mt-2 border-t border-stone-100 pt-3 font-extrabold">
              Sala de la comunidad
            </h3>
            <label className="block text-sm">
              <span className="font-medium">Precio por día (€)</span>
              <input
                name="room_price"
                inputMode="decimal"
                required
                defaultValue={(settings.room_price_cents / 100).toLocaleString(
                  "es-ES",
                )}
                className={`${input} mt-1`}
              />
            </label>
            <label className="block text-sm">
              <span className="font-medium">Antelación máxima</span>
              <select
                name="room_max_days"
                defaultValue={settings.room_max_days}
                className={`${input} mt-1`}
              >
                {ROOM_DAYS_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {roomDaysLabel(d)}
                  </option>
                ))}
              </select>
            </label>
            <SubmitButton className="col-span-2 rounded-full">
              Guardar
            </SubmitButton>
          </form>
          <p className="mt-2 text-xs text-muted">
            Para quitar la franja de comida, pon la misma hora en «desde» y
            «hasta».
          </p>
        </Fold>
      </div>
    </Screen>
  );
}

/** Sección plegable: menos opciones a la vista, se despliega en el mismo sitio. */
function Fold({
  title,
  hint,
  open,
  children,
}: {
  title: string;
  hint?: string;
  open?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details open={open} className={`${card} group`}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-extrabold">{title}</span>
          {hint && <span className="block text-sm text-muted">{hint}</span>}
        </span>
        <ChevronDown className="size-5 shrink-0 text-ink transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="pt-3">{children}</div>
    </details>
  );
}
