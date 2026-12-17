"use client";

import { useActionState, useState } from "react";
import { Copy, Check, MessageCircle, Mail, Link2 } from "lucide-react";
import type { Invite } from "@/lib/invites";
import {
  importUsersAction,
  inviteLinkAction,
  pendingLinksAction,
  type ImportState,
  type LinkState,
  type BulkLinksState,
} from "./actions";

function message(i: Invite) {
  return (
    `Hola ${i.display_name}, ya tienes acceso a Mahonia Comunidad, la app para reservar la pista de pádel y la sala de la comunidad.\n\n` +
    `Tu usuario: ${i.username}\n` +
    `Crea tu contraseña aquí (el enlace caduca en 14 días):\n${i.link}`
  );
}

/** Enlace de una vivienda con botones para copiarlo o enviarlo por WhatsApp/email. */
export function ShareInvite({ invite }: { invite: Invite }) {
  const [copied, setCopied] = useState(false);
  const text = message(invite);
  const btn =
    "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold";
  return (
    <div className="rounded-xl bg-surface p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold">{invite.display_name}</span>
        <span className="truncate text-xs text-muted">
          {invite.email ?? "sin email"}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className={`${btn} bg-white ring-1 ring-stone-200`}
        >
          {copied ? (
            <Check className="size-3.5" />
          ) : (
            <Copy className="size-3.5" />
          )}{" "}
          {copied ? "Copiado" : "Copiar mensaje"}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noreferrer"
          className={`${btn} bg-[#25d366] text-white`}
        >
          <MessageCircle className="size-3.5" /> WhatsApp
        </a>
        {invite.email && (
          <a
            href={`mailto:${invite.email}?subject=${encodeURIComponent("Tu acceso a Mahonia Comunidad")}&body=${encodeURIComponent(text)}`}
            className={`${btn} bg-ink text-white`}
          >
            <Mail className="size-3.5" /> Email
          </a>
        )}
      </div>
    </div>
  );
}

export function ImportForm() {
  const [state, action, pending] = useActionState<ImportState, FormData>(
    importUsersAction,
    null,
  );
  return (
    <div className="space-y-3">
      <form action={action} className="space-y-3">
        <textarea
          name="data"
          rows={6}
          placeholder={"1A; 1º A; vecino1a@email.com\n1B; 1º B\n2A\n…"}
          className="w-full rounded-xl bg-surface p-3 font-mono text-sm outline-none ring-1 ring-transparent focus:bg-white focus:ring-brand"
        />
        <p className="text-xs text-muted">
          Una vivienda por línea: <b>usuario; nombre visible; email</b>. Solo el
          usuario es obligatorio. Puedes pegar las columnas directamente desde
          Excel.
        </p>
        <button
          disabled={pending}
          className="w-full rounded-full bg-brand py-3 text-sm font-bold text-white disabled:opacity-60"
        >
          {pending ? "Importando…" : "Añadir viviendas"}
        </button>
      </form>
      {state?.error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state && !state.error && (
        <div className="space-y-2">
          <p className="rounded-xl bg-brand-soft p-3 text-sm font-semibold text-brand-dark">
            {state.created.length} viviendas añadidas
            {state.skipped.length > 0 && ` · ${state.skipped.length} omitidas`}
          </p>
          {state.skipped.map((s, i) => (
            <p key={i} className="text-xs text-muted">
              Omitida «{s.line}»: {s.reason}
            </p>
          ))}
          {state.created.length > 0 && (
            <p className="text-sm text-muted">
              Ya pueden registrarse solas desde «Registrar mi vivienda», o
              envíales su enlace personal:
            </p>
          )}
          {state.created.map((i) => (
            <ShareInvite key={i.id} invite={i} />
          ))}
        </div>
      )}
    </div>
  );
}

export function InviteButton({ id }: { id: number }) {
  const [state, action, pending] = useActionState<LinkState, FormData>(
    inviteLinkAction,
    null,
  );
  return (
    <div className="w-full">
      <form action={action}>
        <input type="hidden" name="id" value={id} />
        <button
          disabled={pending}
          className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold ring-1 ring-stone-300"
        >
          <Link2 className="size-4" />{" "}
          {pending ? "…" : state?.invite ? "Nuevo enlace" : "Enlace de acceso"}
        </button>
      </form>
      {state?.invite && (
        <div className="mt-2">
          <ShareInvite invite={state.invite} />
        </div>
      )}
      {state?.error && (
        <p className="mt-1 text-xs text-red-600">{state.error}</p>
      )}
    </div>
  );
}

export function PendingLinks({ count }: { count: number }) {
  const [state, action, pending] = useActionState<BulkLinksState, FormData>(
    pendingLinksAction,
    null,
  );
  if (count === 0) return null;
  return (
    <div className="space-y-2">
      <form action={action}>
        <button
          disabled={pending}
          className="w-full rounded-full py-2.5 text-sm font-bold text-brand ring-1 ring-brand/30"
        >
          {pending
            ? "Generando…"
            : `Generar enlaces para las ${count} viviendas sin registrar`}
        </button>
      </form>
      {state?.invites.map((i) => (
        <ShareInvite key={i.id} invite={i} />
      ))}
    </div>
  );
}
