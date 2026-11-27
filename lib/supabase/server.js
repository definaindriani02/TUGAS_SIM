import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export function hasSupabaseServerConfig() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export async function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Konfigurasi Supabase belum diatur pada environment variables."
    );
  }

  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Dipanggil dari Server Component; cookie akan disegarkan oleh proxy.
        }
      },
    },
  });
}

export async function requireAdmin() {
  if (!hasSupabaseServerConfig()) {
    return {
      error: "Konfigurasi Supabase belum diatur.",
      status: 503,
      supabase: null,
      user: null,
      profile: null,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: "Sesi login tidak ditemukan atau telah berakhir.",
      status: 401,
      supabase,
      user: null,
      profile: null,
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .eq("role", "admin")
    .single();

  if (profileError || !profile) {
    return {
      error: "Akun ini tidak memiliki otorisasi Admin.",
      status: 403,
      supabase,
      user,
      profile: null,
    };
  }

  return {
    error: null,
    status: 200,
    supabase,
    user,
    profile,
  };
}
