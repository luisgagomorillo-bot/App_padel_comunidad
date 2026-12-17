import {
  Receipt,
  CalendarCheck,
  KeyRound,
  ScrollText,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { nowMadrid, euros } from "@/lib/schedule";
import { currentMonth, userMonth } from "@/lib/billing";
import { getUpcoming } from "@/lib/slots";
import { roomUpcoming } from "@/lib/room";
import { logoutAction } from "../../actions";
import { Screen, SectionTitle, MenuCard, MenuRow } from "../../chrome";
import { InstallRow } from "../install";

export default async function Perfil() {
  const user = await requireUser();
  const today = nowMadrid().day;
  const [padel, room, spent] = await Promise.all([
    getUpcoming(user.id, today),
    roomUpcoming(user.id, today),
    userMonth(user.id, currentMonth()),
  ]);
  const upcoming = [...padel, ...room];
  const initials = user.display_name
    .replace(/[^\p{L}\p{N}]/gu, "")
    .slice(0, 3)
    .toUpperCase();

  return (
    <Screen title="Perfil" sheetClass="bg-surface">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="truncate text-[30px] font-extrabold tracking-tight">
            {user.display_name}
          </h2>
          <p className="text-[17px] text-muted">
            {user.is_admin ? "Administración" : "Vivienda"} · @{user.username}
          </p>
        </div>
        <span className="grid size-[72px] shrink-0 place-items-center rounded-full bg-brand text-xl font-extrabold text-white">
          {initials}
        </span>
      </div>

      <SectionTitle>Tu cuenta</SectionTitle>
      <MenuCard>
        <MenuRow
          href="/perfil/reservas"
          icon={<CalendarCheck className="size-6" strokeWidth={1.6} />}
          title="Mis reservas"
          subtitle={
            upcoming.length
              ? `${upcoming.length} próxima${upcoming.length > 1 ? "s" : ""}`
              : "No tienes reservas pendientes"
          }
        />
        <MenuRow
          href="/perfil/gastos"
          icon={<Receipt className="size-6" strokeWidth={1.6} />}
          title="Mis gastos"
          subtitle={`Este mes: ${euros(spent.cents)}`}
        />
        <MenuRow
          href="/perfil/contrasena"
          icon={<KeyRound className="size-6" strokeWidth={1.6} />}
          title="Contraseña"
          subtitle="Cambia tu contraseña de acceso"
        />
        {user.is_admin && (
          <MenuRow
            href="/admin"
            icon={<ShieldCheck className="size-6" strokeWidth={1.6} />}
            title="Administración"
            subtitle="Viviendas, reservas y horario"
          />
        )}
      </MenuCard>

      <SectionTitle>Ayuda</SectionTitle>
      <MenuCard>
        <MenuRow
          href="/perfil/normas"
          icon={<ScrollText className="size-6" strokeWidth={1.6} />}
          title="Normas"
          subtitle="Pádel, sala, precios y cancelaciones"
        />
        <InstallRow />
      </MenuCard>

      <form action={logoutAction} className="mt-7">
        <button className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-4 text-[17px] font-semibold text-red-600">
          <LogOut className="size-5" /> Cerrar sesión
        </button>
      </form>
    </Screen>
  );
}
