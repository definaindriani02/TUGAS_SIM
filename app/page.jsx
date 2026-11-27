import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/server";

export default async function HomePage() {
  const { error } = await requireAdmin();
  if (error) {
    redirect("/login");
  }
  redirect("/dashboard");
}
