import SettingsClient from "@/components/SettingsClient";
import { requireAdmin } from "@/lib/supabase/server";

export const metadata = {
  title: "Pengaturan | Warung Uleg Bu Watik",
};

export default async function PengaturanPage() {
  const { profile, user } = await requireAdmin();

  return (
    <SettingsClient
      initialProfile={{
        ...profile,
        email: profile?.email || user?.email || "",
      }}
    />
  );
}
