"use client";

import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";

const VARIANTS = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  dark: "bg-ink text-white hover:bg-black",
  ghost: "bg-white text-ink ring-1 ring-stone-300 hover:bg-stone-50",
  danger: "bg-white text-red-600 ring-1 ring-red-200 hover:bg-red-50",
};

/** Estado oculto: el contenido y el indicador de carga se cruzan con escala y desenfoque. */
const HIDDEN = "scale-75 opacity-0 blur-[3px]";

export function SubmitButton({
  children,
  className = "",
  variant = "primary",
  confirm,
  name,
  value,
}: {
  children: React.ReactNode;
  className?: string;
  variant?: keyof typeof VARIANTS;
  confirm?: string;
  name?: string;
  value?: string | number;
}) {
  const { pending, data } = useFormStatus();
  // En formularios con varios botones (p. ej. duraciones) solo gira el que se ha pulsado.
  const mine = pending && (!name || data?.get(name) === String(value));
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      aria-busy={mine}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={`${className.includes("rounded") ? "" : "rounded-xl"} relative min-h-11 px-4 py-2.5 text-sm font-bold transition active:scale-[0.97] disabled:cursor-wait ${pending && !mine ? "opacity-50" : ""} ${VARIANTS[variant]} ${className}`}
    >
      <span
        className={`${className.includes("flex-col") ? "flex flex-col items-center" : "inline-block"} transition duration-200 ease-out ${mine ? HIDDEN : ""}`}
      >
        {children}
      </span>
      <span
        aria-hidden
        className={`absolute inset-0 grid place-items-center transition duration-200 ease-out ${mine ? "" : HIDDEN}`}
      >
        <LoaderCircle className="size-5 animate-spin" />
      </span>
    </button>
  );
}
