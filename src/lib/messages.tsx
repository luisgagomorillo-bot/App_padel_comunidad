import { CircleAlert, CircleCheck } from "lucide-react";
// Mensajes que se muestran tras una acción (se pasan por la URL como código, nunca como texto libre).
export const ERRORS: Record<string, string> = {
  emails: "Revisa los correos: alguno no es una dirección válida.",
  nocorreo:
    "Falta conectar el Gmail de la comunidad (GMAIL_USER y GMAIL_APP_PASSWORD en Vercel).",
  correo:
    "No se pudo enviar el correo. Revisa el Gmail de la comunidad y su contraseña de aplicación.",
  sindestino: "Pon antes el correo de la administradora y guarda.",
  credenciales: "Usuario o contraseña incorrectos.",
  pendiente:
    "Tu registro está pendiente de aprobación por la administración. Te avisarán cuando esté listo.",
  ocupadaviv:
    "Esa vivienda ya tiene cuenta o una solicitud pendiente. Si es la tuya, habla con la administración.",
  email: "El email no es válido.",
  enlace:
    "El enlace no es válido o ha caducado. Pide uno nuevo a la administración.",
  invalida: "Reserva no válida.",
  horario: "Esa hora está fuera del horario de la pista.",
  comida: "En la franja de la comida no se puede reservar.",
  pasada: "Esa hora ya ha pasado.",
  precio: "Precio no válido: revisa los importes.",
  antelacion:
    "Todavía no se puede reservar esa hora: estás fuera de la antelación permitida.",
  yatienes:
    "Con eso tu vivienda pasaría del máximo diario de reserva. Elige menos tiempo u otro día.",
  ocupada: "Vaya, alguien acaba de reservar esa hora.",
  noexiste: "Esa reserva ya no existe.",
  salaocupada: "Vaya, la sala ya está reservada ese día.",
  salalejos:
    "Ese día todavía no se puede reservar: queda fuera de la antelación permitida.",
  salahoy:
    "La reserva de la sala solo se puede cancelar hasta el día anterior.",
  noestuya: "Solo puedes cancelar tus propias reservas.",
  yaempezada: "No se puede cancelar una reserva que ya ha empezado.",
  actual: "La contraseña actual no es correcta.",
  corta: "La contraseña debe tener al menos 6 caracteres.",
  distintas: "Las contraseñas nuevas no coinciden.",
  usuario:
    "Usuario no válido: usa letras, números, punto, guion o guion bajo (sin espacios).",
  existe: "Ya existe un usuario con ese nombre.",
  nombreusuario:
    "Elige un nombre de usuario de 3 a 30 caracteres: letras, números, espacios, punto, guion o guion bajo.",
  usuariotomado: "Ese nombre de usuario ya está cogido. Prueba con otro.",
  tuyo: "No puedes borrar tu propia cuenta de administración.",
};

export const OKS: Record<string, string> = {
  extractoguardado: "Correos del extracto guardados.",
  extractoenviado: "Extracto enviado a la administradora.",
  pagado: "Mes marcado como pagado.",
  despagado: "Pago deshecho: el mes vuelve a quedar pendiente.",
  salareservada:
    "¡Sala reservada! Se cobrará en el recibo mensual de la comunidad.",
  reservada: "¡Reserva hecha! Se cobrará en el recibo mensual de la comunidad.",
  reservadapara:
    "Reserva hecha a nombre de la vivienda: se cargará en su recibo mensual.",
  cancelada: "Reserva cancelada.",
  "1": "Contraseña cambiada.",
  creado: "Vivienda dada de alta.",
  clave: "Contraseña restablecida.",
  borrado: "Vivienda eliminada (y sus reservas).",
  borradas: "Viviendas marcadas eliminadas.",
  horario: "Ajustes guardados.",
  aprobado: "Vivienda aprobada. Ya puede entrar y reservar.",
  rechazado:
    "Solicitud rechazada. La vivienda vuelve a estar libre para registrarse.",
  registrado:
    "¡Solicitud enviada! La administración la revisará y podrás entrar en cuanto la apruebe.",
  bienvenida: "¡Contraseña creada! Ya puedes reservar.",
};

export function Flash({ e, ok }: { e?: string; ok?: string }) {
  const err = e && ERRORS[e];
  const good = ok && OKS[ok];
  if (!err && !good) return null;
  const Icon = err ? CircleAlert : CircleCheck;
  return (
    <div
      role="status"
      className={`animate-pop flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold ${
        err ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"
      }`}
    >
      <Icon className="mt-px size-5 shrink-0" />
      <span>{err || good}</span>
    </div>
  );
}
