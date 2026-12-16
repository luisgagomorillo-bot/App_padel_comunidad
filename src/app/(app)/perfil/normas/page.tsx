import {
  Euro,
  Clock,
  UtensilsCrossed,
  Home,
  CalendarRange,
  XCircle,
  Lock,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getSettings, hh, aheadLabel, euros } from "@/lib/schedule";
import { Screen } from "../../../chrome";

export default async function Normas() {
  await requireUser();
  const s = await getSettings();
  const rules = [
    {
      Icon: Clock,
      title: "Horario",
      text: `La pista se reserva por horas, de ${hh(s.open_hour)} a ${hh(s.close_hour)}.`,
    },
    ...(s.lunch_end > s.lunch_start
      ? [
          {
            Icon: UtensilsCrossed,
            title: "Hora de comida",
            text: `De ${hh(s.lunch_start)} a ${hh(s.lunch_end)} no se puede reservar.`,
          },
        ]
      : []),
    {
      Icon: Home,
      title: "1 hora por vivienda y día",
      text: "Cada vivienda puede reservar como máximo una hora al día.",
    },
    s.max_ahead === 0
      ? {
          Icon: CalendarRange,
          title: "Sin límite de antelación",
          text: "Puedes reservar cualquier día futuro mientras la hora esté libre.",
        }
      : {
          Icon: CalendarRange,
          title: `Hasta ${aheadLabel(s.max_ahead)} de antelación`,
          text: `Solo puedes reservar horas que empiecen dentro de ${s.max_ahead === 168 ? "la próxima semana" : `las próximas ${s.max_ahead} horas`}: cada hora se abre ${s.max_ahead === 168 ? "una semana" : `${s.max_ahead} horas`} antes de empezar.`,
        },
    {
      Icon: Euro,
      title: `${euros(s.price_cents)} por hora`,
      text: "Cada reserva se cobra a la vivienda en el recibo mensual de la comunidad. Las reservas canceladas no se cobran.",
    },
    {
      Icon: XCircle,
      title: "Cancelaciones",
      text: "Cancela si no vas a ir para que otro vecino pueda usar la pista. Se puede cancelar hasta que empiece la hora; una vez empezada ya no se puede cancelar.",
    },
    {
      Icon: Lock,
      title: "Cuenta personal",
      text: "No compartas tu contraseña con personas ajenas a tu vivienda.",
    },
  ];
  return (
    <Screen title="Normas de la pista" back="/perfil" sheetClass="bg-surface">
      <ul className="space-y-3">
        {rules.map(({ Icon, title, text }) => (
          <li key={title} className="flex gap-4 rounded-2xl bg-white p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-dark">
              <Icon className="size-5" />
            </span>
            <span>
              <span className="block font-bold">{title}</span>
              <span className="block text-muted">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </Screen>
  );
}
