import { requireUser } from "@/lib/auth";
import { BottomNav } from "./nav";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <>
      {children}
      <BottomNav isAdmin={user.is_admin} />
    </>
  );
}
