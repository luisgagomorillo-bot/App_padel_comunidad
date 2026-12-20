import "server-only";
import { query } from "./db";
import { currentMonth, monthLabel, monthSummary, shiftMonth } from "./billing";
import { monthLines } from "./ledger";
import { cobrosCsv, cuentasCsv } from "./csv";
import { sendMail } from "./mail";
import { euros, nowMadrid } from "./schedule";

/** Ajustes del extracto mensual (texto, aparte de los ajustes numéricos de reservas). */
export type ReportSettings = {
  to: string[]; // administradora
  cc: string[]; // copias (p. ej. presidencia)
  last: string | null; // último mes enviado (YYYY-MM)
  lastAt: string | null; // cuándo se envió
};

const KEYS = ["report_to", "report_cc", "report_last", "report_last_at"];

export const parseEmails = (s: string) =>
  s
    .split(/[\s,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

export const isEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

export async function getReportSettings(): Promise<ReportSettings> {
  const rows = await query<{ key: string; value: string }>(
    "select key, value from settings where key = any($1::text[])",
    [KEYS],
  );
  const m = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    to: parseEmails(m.report_to ?? ""),
    cc: parseEmails(m.report_cc ?? ""),
    last: m.report_last ?? null,
    lastAt: m.report_last_at ?? null,
  };
}

export async function setSetting(key: string, value: string) {
  await query(
    "insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value",
    [key, value],
  );
}

/** Mes que toca enviar: el anterior al actual. */
export const reportMonth = () => shiftMonth(currentMonth(), -1);

type Row = {
  name: string;
  month: number; // consumo del mes del extracto
  before: number; // pendiente de meses anteriores
  total: number; // total a cobrar
};

/** Extracto de un mes: consumo del mes + lo pendiente de meses anteriores, por vivienda. */
export async function buildReport(month: string) {
  const [lines, summary, users] = await Promise.all([
    monthLines(),
    monthSummary(month),
    query<{ id: number; display_name: string }>(
      "select id, display_name from users where not is_admin order by id",
    ),
  ]);
  const rows: Row[] = [];
  for (const u of users) {
    const mine = lines.filter((l) => l.user_id === u.id && l.month <= month);
    const owe = (l: (typeof mine)[number]) => l.used - l.paid;
    const thisMonth = mine
      .filter((l) => l.month === month)
      .reduce((a, l) => a + owe(l), 0);
    const before = mine
      .filter((l) => l.month < month)
      .reduce((a, l) => a + owe(l), 0);
    if (thisMonth !== 0 || before !== 0)
      rows.push({
        name: u.display_name,
        month: thisMonth,
        before,
        total: thisMonth + before,
      });
  }
  const sum = (k: keyof Omit<Row, "name">) =>
    rows.reduce((a, r) => a + r[k], 0);
  const totals = {
    month: sum("month"),
    before: sum("before"),
    total: sum("total"),
  };
  const label = monthLabel(month);
  const subject = `Mahonia Comunidad · Cobros de reservas de ${label.toLowerCase()}`;

  const td = 'style="padding:6px 10px;border-bottom:1px solid #e7e9ec"';
  const tdr =
    'style="padding:6px 10px;border-bottom:1px solid #e7e9ec;text-align:right;white-space:nowrap"';
  const table = rows.length
    ? `<table style="border-collapse:collapse;font-size:14px;width:100%;max-width:640px">
<thead><tr style="background:#02172d;color:#fff;text-align:left">
<th style="padding:8px 10px">Vivienda</th><th style="padding:8px 10px;text-align:right">${label}</th><th style="padding:8px 10px;text-align:right">Meses anteriores</th><th style="padding:8px 10px;text-align:right">A cobrar</th></tr></thead>
<tbody>${rows
        .map(
          (r) =>
            `<tr><td ${td}>${esc(r.name)}</td><td ${tdr}>${euros(r.month)}</td><td ${tdr}>${r.before ? `<strong style="color:#b42318">${euros(r.before)}</strong>` : "—"}</td><td ${tdr}><strong>${euros(r.total)}</strong></td></tr>`,
        )
        .join("")}</tbody>
<tfoot><tr><td ${td}><strong>TOTAL</strong></td><td ${tdr}><strong>${euros(totals.month)}</strong></td><td ${tdr}><strong>${euros(totals.before)}</strong></td><td ${tdr}><strong>${euros(totals.total)}</strong></td></tr></tfoot>
</table>`
    : `<p>Este mes no hay nada que cobrar.</p>`;

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;color:#0c1a2b;line-height:1.5">
<p>Hola,</p>
<p>Este es el extracto de las reservas de la comunidad (pista de pádel y sala) de <strong>${label.toLowerCase()}</strong>, para incluir en el recibo de cada vivienda.</p>
<p>La columna <em>Meses anteriores</em> recoge importes de meses pasados que aún constan como no cobrados. <strong>A cobrar</strong> es el total para el recibo.</p>
${table}
<p style="margin-top:16px">Se adjuntan dos hojas para Excel: el detalle del mes (horas de pádel y días de sala por vivienda) y las cuentas acumuladas de todas las viviendas.</p>
<p style="color:#5c6878;font-size:12px">Consumo total del mes, incluido lo ya cobrado: pádel ${summary.total.slots / 2} h · ${euros(summary.total.padel_cents)} · sala ${summary.total.room_days} día(s) · ${euros(summary.total.room_cents)}<br>Correo automático de Mahonia Comunidad, enviado el ${nowMadrid().day.split("-").reverse().join("/")}.</p>
</div>`;

  const text = [
    `Extracto de reservas de ${label.toLowerCase()} (pádel y sala), para el recibo de cada vivienda.`,
    "",
    ...rows.map(
      (r) =>
        `${r.name}: ${label} ${euros(r.month)} · anteriores ${euros(r.before)} · A COBRAR ${euros(r.total)}`,
    ),
    "",
    `TOTAL A COBRAR: ${euros(totals.total)}`,
  ].join("\n");

  const [cobros, cuentas] = await Promise.all([cobrosCsv(month), cuentasCsv()]);
  return {
    subject,
    html,
    text,
    rows,
    totals,
    attachments: [
      { filename: `cobros-comunidad-${month}.csv`, content: cobros },
      {
        filename: `cuentas-comunidad-${nowMadrid().day}.csv`,
        content: cuentas,
      },
    ],
  };
}

/**
 * Envía el extracto del mes a la administradora (con copia).
 * Sin `force`, no repite un mes ya enviado (el envío automático puede llegar dos veces).
 */
export async function sendReport(month: string, force = false) {
  const s = await getReportSettings();
  if (!s.to.length) return { status: "sin-destinatario" as const };
  if (!force && s.last && s.last >= month)
    return { status: "ya-enviado" as const };
  const r = await buildReport(month);
  await sendMail({
    to: s.to,
    cc: s.cc,
    subject: r.subject,
    html: r.html,
    text: r.text,
    attachments: r.attachments,
  });
  await setSetting("report_last", month);
  await setSetting("report_last_at", new Date().toISOString());
  return { status: "enviado" as const };
}

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
}
