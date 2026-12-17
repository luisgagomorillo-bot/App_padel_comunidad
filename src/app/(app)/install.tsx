"use client";

import { useState, useSyncExternalStore } from "react";
import {
  Download,
  Share,
  SquarePlus,
  EllipsisVertical,
  X,
  ChevronRight,
  Smartphone,
} from "lucide-react";

type PromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};

// El evento de instalación de Android/Chrome puede llegar antes de que se monte el botón: lo guardamos globalmente.
let deferred: PromptEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as PromptEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    localStorage.setItem("padel-installed", "1");
    listeners.forEach((l) => l());
  });
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

type Env = {
  standalone: boolean;
  ios: boolean;
  canPrompt: boolean;
  dismissed: boolean;
};
let cached: Env | null = null;
function snapshot(): Env {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    localStorage.getItem("padel-installed") === "1";
  const ios =
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const dismissed = localStorage.getItem("padel-install-dismissed") === "1";
  const next = { standalone, ios, canPrompt: deferred !== null, dismissed };
  if (
    !cached ||
    (Object.keys(next) as (keyof Env)[]).some((k) => cached![k] !== next[k])
  )
    cached = next;
  return cached;
}
const serverSnapshot: Env = {
  standalone: true,
  ios: false,
  canPrompt: false,
  dismissed: true,
}; // en servidor no se muestra nada

function useInstall() {
  const env = useSyncExternalStore(subscribe, snapshot, () => serverSnapshot);
  const [help, setHelp] = useState(false);
  async function install() {
    if (deferred) {
      await deferred.prompt();
      await deferred.userChoice;
      deferred = null;
      listeners.forEach((l) => l());
    } else {
      setHelp(true);
    }
  }
  return { env, help, setHelp, install };
}

/** Tarjeta para Inicio: se puede cerrar y no vuelve a salir. */
export function InstallCard() {
  const { env, help, setHelp, install } = useInstall();
  if (env.standalone || env.dismissed) return null;
  return (
    <>
      <div className="mt-4 flex items-center gap-4 rounded-2xl bg-ink p-4 text-white">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/10">
          <Smartphone className="size-6" />
        </span>
        <button onClick={install} className="min-w-0 flex-1 text-left">
          <span className="block font-bold">Instala la app en tu móvil</span>
          <span className="block text-sm text-white/70">
            Ábrela desde la pantalla de inicio, sin navegador
          </span>
        </button>
        <button
          aria-label="No mostrar más"
          onClick={() => {
            localStorage.setItem("padel-install-dismissed", "1");
            listeners.forEach((l) => l());
          }}
          className="-m-2 grid size-11 shrink-0 place-items-center self-start rounded-full text-white/60 hover:text-white"
        >
          <X className="size-5" />
        </button>
      </div>
      {help && <InstallHelp ios={env.ios} onClose={() => setHelp(false)} />}
    </>
  );
}

/** Fila de menú para Perfil (siempre visible salvo si ya está instalada). */
export function InstallRow() {
  const { env, help, setHelp, install } = useInstall();
  if (env.standalone) return null;
  return (
    <>
      <li>
        <button
          onClick={install}
          className="flex w-full items-center gap-4 px-5 py-4 text-left transition active:bg-stone-50"
        >
          <Download className="size-6" strokeWidth={1.6} />
          <span className="min-w-0 flex-1">
            <span className="block text-[17px]">Instalar app</span>
            <span className="block truncate text-sm text-muted">
              Añádela a la pantalla de inicio
            </span>
          </span>
          <ChevronRight className="size-5" />
        </button>
      </li>
      {help && <InstallHelp ios={env.ios} onClose={() => setHelp(false)} />}
    </>
  );
}

function InstallHelp({ ios, onClose }: { ios: boolean; onClose: () => void }) {
  const steps = ios
    ? [
        {
          Icon: Share,
          text: (
            <>
              Pulsa el botón <b>Compartir</b> de Safari (el cuadrado con la
              flecha hacia arriba, abajo o arriba de la pantalla).
            </>
          ),
        },
        {
          Icon: SquarePlus,
          text: (
            <>
              Desliza hacia abajo y elige <b>Añadir a pantalla de inicio</b>.
            </>
          ),
        },
        {
          Icon: Download,
          text: (
            <>
              Pulsa <b>Añadir</b>. Ya tendrás el icono de Mahonia Comunidad con
              el resto de tus apps.
            </>
          ),
        },
      ]
    : [
        {
          Icon: EllipsisVertical,
          text: (
            <>
              Abre el menú del navegador (los <b>tres puntos ⋮</b>, arriba a la
              derecha).
            </>
          ),
        },
        {
          Icon: SquarePlus,
          text: (
            <>
              Pulsa <b>Instalar aplicación</b> o{" "}
              <b>Añadir a pantalla de inicio</b>.
            </>
          ),
        },
        {
          Icon: Download,
          text: (
            <>
              Confirma con <b>Instalar</b>. Ya tendrás el icono de Mahonia
              Comunidad con el resto de tus apps.
            </>
          ),
        },
      ];
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cómo instalar la app"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[28px] bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:rounded-[28px]"
      >
        <div className="mb-5 flex items-start justify-between">
          <h2 className="text-[22px] font-extrabold tracking-tight">
            Instalar en {ios ? "iPhone" : "tu móvil"}
          </h2>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-full bg-surface p-1.5"
          >
            <X className="size-5" />
          </button>
        </div>
        <ol className="space-y-4">
          {steps.map(({ Icon, text }, i) => (
            <li key={i} className="flex items-start gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-dark">
                <Icon className="size-5" />
              </span>
              <span className="pt-0.5 text-[16px] leading-snug">
                <span className="font-bold text-brand">{i + 1}. </span>
                {text}
              </span>
            </li>
          ))}
        </ol>
        {ios && (
          <p className="mt-5 rounded-xl bg-surface p-3 text-sm text-muted">
            Si no ves la opción, abre este enlace en <b>Safari</b>: desde otras
            apps (WhatsApp, Instagram…) no siempre aparece.
          </p>
        )}
        <button
          onClick={onClose}
          className="mt-6 w-full rounded-full bg-brand py-3.5 font-bold text-white"
        >
          Entendido
        </button>
      </div>
    </div>
  );
}
