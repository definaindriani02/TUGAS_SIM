import { NextResponse } from "next/server";
import { createClient, hasSupabaseServerConfig } from "@/lib/supabase/server";

export async function POST() {
  try {
    if (hasSupabaseServerConfig()) {
      const supabase = await createClient();
      await supabase.auth.signOut();
    }
    return NextResponse.json({ message: "Berhasil logout." });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal melakukan logout." },
      { status: 500 }
    );
  }
}
