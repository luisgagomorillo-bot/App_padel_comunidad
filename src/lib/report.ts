import "server-only";
import { query } from "./db";
import { currentMonth, monthLabel, monthSummary, shiftMonth } from "./billing";
import { cobrosCsv } from "./csv";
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

/** Extracto de un mes: lo que ha consumido cada vivienda (pádel y sala). Los cobros los gestiona la administradora. */
export async function buildReport(month: string) {
  const { rows, total } = await monthSummary(month);
  const label = monthLabel(month);
  const lower = label.toLowerCase();
  const subject = `Mahonia Comunidad · Reservas de ${lower}`;
  const hours = (slots: number) => `${String(slots / 2).replace(".", ",")} h`;

  const th = 'style="padding:8px 10px;text-align:right;white-space:nowrap"';
  const td = 'style="padding:6px 10px;border-bottom:1px solid #e7e9ec"';
  const tdr =
    'style="padding:6px 10px;border-bottom:1px solid #e7e9ec;text-align:right;white-space:nowrap"';
  const line = (cells: string[], bold = false) =>
    `<tr>${cells
      .map((c, k) => {
        const v = bold ? `<strong>${c}</strong>` : c;
        return `<td ${k ? tdr : td}>${v}</td>`;
      })
      .join("")}</tr>`;
  const table = rows.length
    ? `<table style="border-collapse:collapse;font-size:14px;width:100%;max-width:680px">
<thead><tr style="background:#02172d;color:#fff;text-align:left">
<th style="padding:8px 10px">Vivienda</th><th ${th}>Pádel</th><th ${th}>Pádel €</th><th ${th}>Sala</th><th ${th}>Sala €</th><th ${th}>Total</th></tr></thead>
<tbody>${rows
        .map((r) =>
          line([
            esc(r.display_name),
            r.slots ? hours(r.slots) : "—",
            r.padel_cents ? euros(r.padel_cents) : "—",
            r.room_days
              ? `${r.room_days} día${r.room_days > 1 ? "s" : ""}`
              : "—",
            r.room_cents ? euros(r.room_cents) : "—",
            `<strong>${euros(r.cents)}</strong>`,
          ]),
        )
        .join("")}</tbody>
<tfoot>${line(
        [
          "TOTAL",
          hours(total.slots),
          euros(total.padel_cents),
          `${total.room_days} día${total.room_days === 1 ? "" : "s"}`,
          euros(total.room_cents),
          euros(total.cents),
        ],
        true,
      )}</tfoot>
</table>`
    : `<p><strong>Este mes no ha habido reservas.</strong></p>`;

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;color:#0c1a2b;line-height:1.5">
<p>Hola,</p>
<p>Este es el consumo de las reservas de la comunidad (pista de pádel y sala) de <strong>${lower}</strong>, por vivienda, para incluirlo en el recibo.</p>
${table}
${rows.length ? `<p style="margin-top:16px">Se adjunta la misma tabla en una hoja para Excel.</p>` : ""}
<p style="color:#5c6878;font-size:12px">Correo automático de Mahonia Comunidad, enviado el ${nowMadrid().day.split("-").reverse().join("/")}.</p>
</div>`;

  const text = [
    `Consumo de reservas de ${lower} (pádel y sala), por vivienda:`,
    "",
    ...rows.map(
      (r) =>
        `${r.display_name}: pádel ${hours(r.slots)} (${euros(r.padel_cents)}) · sala ${r.room_days} día(s) (${euros(r.room_cents)}) · TOTAL ${euros(r.cents)}`,
    ),
    "",
    `TOTAL: ${euros(total.cents)}`,
  ].join("\n");

  return {
    subject,
    html,
    text,
    attachments: rows.length
      ? [
          {
            filename: `reservas-comunidad-${month}.csv`,
            content: await cobrosCsv(month),
          },
        ]
      : [],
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
