import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import { requireAdmin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }) {
  const { error, profile } = await requireAdmin();

  if (error || !profile) {
    redirect("/login");
  }

  return <AppShell profile={profile}>{children}</AppShell>;
}
