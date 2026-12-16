import Link from "next/link";
import type { User } from "@/lib/auth";
import { logoutAction } from "./actions";

export function Header({ user }: { user: User }) {
  return (
    <header className="bg-emerald-900 text-white">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-bold tracking-tight">
          <span className="grid size-8 place-items-center rounded-lg bg-lime-300 text-emerald-900">●</span>
          Pádel
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          {user.is_admin && (
            <Link href="/admin" className="rounded-lg px-2.5 py-1.5 hover:bg-white/10">
              Admin
            </Link>
          )}
          <Link href="/cuenta" className="rounded-lg px-2.5 py-1.5 hover:bg-white/10">
            {user.display_name}
          </Link>
          <form action={logoutAction}>
            <button className="rounded-lg px-2.5 py-1.5 text-emerald-200 hover:bg-white/10">Salir</button>
          </form>
        </nav>
      </div>
    </header>
  );
}
