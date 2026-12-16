// Mensajes que se muestran tras una acción (se pasan por la URL como código, nunca como texto libre).
export const ERRORS: Record<string, string> = {
  credenciales: "Usuario o contraseña incorrectos.",
  invalida: "Reserva no válida.",
  horario: "Esa hora está fuera del horario de la pista.",
  comida: "En la franja de la comida no se puede reservar.",
  pasada: "Esa hora ya ha pasado.",
  yatienes: "Tu vivienda ya tiene una reserva ese día. Solo se permite 1 hora por día.",
  ocupada: "Vaya, alguien acaba de reservar esa hora.",
  noexiste: "Esa reserva ya no existe.",
  noestuya: "Solo puedes cancelar tus propias reservas.",
  yaempezada: "No se puede cancelar una reserva que ya ha empezado.",
  actual: "La contraseña actual no es correcta.",
  corta: "La contraseña debe tener al menos 6 caracteres.",
  distintas: "Las contraseñas nuevas no coinciden.",
  usuario: "Usuario no válido: usa letras, números, punto, guion o guion bajo (sin espacios).",
  existe: "Ya existe un usuario con ese nombre.",
  tuyo: "No puedes borrar tu propia cuenta de administración.",
};

export const OKS: Record<string, string> = {
  reservada: "¡Reserva hecha!",
  cancelada: "Reserva cancelada.",
  "1": "Contraseña cambiada.",
  creado: "Vivienda dada de alta.",
  clave: "Contraseña restablecida.",
  borrado: "Vivienda eliminada (y sus reservas).",
  horario: "Horario guardado.",
};

export function Flash({ e, ok }: { e?: string; ok?: string }) {
  const err = e && ERRORS[e];
  const good = ok && OKS[ok];
  if (!err && !good) return null;
  return (
    <div
      role="status"
      className={`rounded-xl px-4 py-3 text-sm font-medium ${
        err ? "bg-red-50 text-red-800 ring-1 ring-red-200" : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
      }`}
    >
      {err || good}
    </div>
  );
}
