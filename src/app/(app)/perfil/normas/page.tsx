import {
  Euro,
  Clock,
  UtensilsCrossed,
  Home,
  CalendarRange,
  XCircle,
  Lock,
  Sofa,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import {
  getSettings,
  hh,
  aheadLabel,
  euros,
  dur,
  roomDaysLabel,
} from "@/lib/schedule";
import { Screen } from "../../../chrome";

export default async function Normas() {
  await requireUser();
  const s = await getSettings();
  const ahead = s.max_ahead === 168 ? "una semana" : `${s.max_ahead} horas`;
  const rules = [
    {
      Icon: Clock,
      title: "Horario",
      text: `La pista se reserva por medias horas, de ${hh(s.open_hour)} a ${hh(s.close_hour)}. Puedes reservar 30 min, 1 h o 1 h 30 seguidas.`,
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
      title: `Máximo ${dur(s.max_slots)} por vivienda y día`,
      text: `Cada vivienda puede reservar como máximo ${dur(s.max_slots)} al día, sumando todas sus reservas de ese día.`,
    },
    {
      Icon: CalendarRange,
      title: `Hasta ${aheadLabel(s.max_ahead)} de antelación`,
      text: `Cada media hora se puede reservar desde ${ahead} antes de que empiece.`,
    },
    {
      Icon: Euro,
      title: `${euros(s.slot_price_cents)} la media hora`,
      text: `${euros(s.slot_price_cents * 2)} la hora. Cada reserva se cobra a la vivienda en el recibo mensual de la comunidad. Las reservas canceladas no se cobran.`,
    },
    {
      Icon: XCircle,
      title: "Cancelaciones",
      text: "Cancela si no vas a ir para que otro vecino pueda usar la pista. Se puede cancelar hasta que empiece la reserva; una vez empezada ya no se puede cancelar.",
    },
    {
      Icon: Sofa,
      title: "Sala de la comunidad",
      text: `Se reserva por días completos, a ${euros(s.room_price_cents)} el día, con hasta ${roomDaysLabel(s.room_max_days)} de antelación. Se puede cancelar hasta el día anterior.`,
    },
    {
      Icon: Lock,
      title: "Cuenta personal",
      text: "No compartas tu contraseña con personas ajenas a tu vivienda.",
    },
  ];
  return (
    <Screen title="Normas" back="/perfil" sheetClass="bg-surface">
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
