"use client";

import { useFormStatus } from "react-dom";

const VARIANTS = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  dark: "bg-ink text-white hover:bg-black",
  ghost: "bg-white text-ink ring-1 ring-stone-300 hover:bg-stone-50",
  danger: "bg-white text-red-600 ring-1 ring-red-200 hover:bg-red-50",
};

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
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={`${className.includes("rounded") ? "" : "rounded-xl"} px-4 py-2.5 text-sm font-bold transition active:scale-[0.98] disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
    >
      {pending ? "…" : children}
    </button>
  );
}
