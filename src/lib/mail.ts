import "server-only";
import nodemailer from "nodemailer";

/**
 * Envío de correo con el Gmail de la comunidad.
 * GMAIL_USER: la dirección de Gmail. GMAIL_APP_PASSWORD: su "contraseña de aplicación" (16 letras).
 */
export const mailConfigured = () =>
  Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);

export const mailFrom = () => process.env.GMAIL_USER ?? "";

export async function sendMail(msg: {
  to: string[];
  cc?: string[];
  subject: string;
  html: string;
  text: string;
  attachments?: { filename: string; content: string }[];
}) {
  if (!mailConfigured()) throw new Error("mail-not-configured");
  // En local, MAIL_DUMP=<carpeta> guarda el correo como .eml en vez de enviarlo.
  const dump = process.env.MAIL_DUMP;
  const transport = dump
    ? nodemailer.createTransport({ streamTransport: true, buffer: true })
    : nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.GMAIL_USER,
          pass: process.env.GMAIL_APP_PASSWORD!.replace(/\s+/g, ""),
        },
      });
  const info = await transport.sendMail({
    from: { name: "Mahonia Comunidad", address: mailFrom() },
    to: msg.to,
    cc: msg.cc?.length ? msg.cc : undefined,
    subject: msg.subject,
    html: msg.html,
    text: msg.text,
    attachments: msg.attachments?.map((a) => ({
      ...a,
      contentType: "text/csv; charset=utf-8",
    })),
  });
  if (dump && "message" in info) {
    const { writeFile } = await import("node:fs/promises");
    await writeFile(`${dump}/correo-${Date.now()}.eml`, info.message as Buffer);
  }
}
