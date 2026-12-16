"use client";

import { useFormStatus } from "react-dom";

const VARIANTS = {
  primary: "bg-emerald-800 text-white hover:bg-emerald-900",
  ghost: "bg-white text-stone-700 ring-1 ring-stone-300 hover:bg-stone-50",
  danger: "bg-white text-red-700 ring-1 ring-red-200 hover:bg-red-50",
};

export function SubmitButton({
  children,
  className = "",
  variant = "primary",
  confirm,
}: {
  children: React.ReactNode;
  className?: string;
  variant?: keyof typeof VARIANTS;
  confirm?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
    >
      {pending ? "…" : children}
    </button>
  );
}
