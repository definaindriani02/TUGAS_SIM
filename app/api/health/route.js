import { NextResponse } from "next/server";
import { hasSupabaseServerConfig } from "@/lib/supabase/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "Warung Uleg Bu Watik",
    supabaseConfigured: hasSupabaseServerConfig(),
  });
}
