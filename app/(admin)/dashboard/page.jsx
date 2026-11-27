import DashboardClient from "@/components/DashboardClient";
import { requireAdmin } from "@/lib/supabase/server";

export const metadata = {
  title: "Dashboard | Warung Uleg Bu Watik",
};

export default async function DashboardPage() {
  const { profile } = await requireAdmin();

  return <DashboardClient adminName={profile?.full_name || "Bu Watik"} />;
}
