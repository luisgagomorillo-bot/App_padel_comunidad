import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { BottomNav } from "./nav";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const pending = user.is_admin
    ? Number(
        (
          await query<{ n: number }>(
            "select count(*)::int as n from users where activated and not approved",
          )
        )[0]?.n ?? 0,
      )
    : 0;
  return (
    <>
      {children}
      <BottomNav isAdmin={user.is_admin} pending={pending} />
    </>
  );
}
