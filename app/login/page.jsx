"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  MapPin,
  ShieldCheck,
  UtensilsCrossed,
} from "lucide-react";
import { createClient, hasSupabaseConfig } from "@/lib/supabase/client";
import { useToast } from "@/components/ToastProvider";
import WarungMascot from "@/components/WarungMascot";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const supabaseReady = hasSupabaseConfig();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg("");

    if (!supabaseReady) {
      setErrorMsg(
        "Konfigurasi Supabase belum diatur. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY terlebih dahulu."
      );
      return;
    }

    if (!email.trim() || !password) {
      setErrorMsg("Email dan kata sandi wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data?.user) {
        setErrorMsg("Email atau kata sandi salah.");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError) {
        await supabase.auth.signOut();
        setErrorMsg(
          "Gagal memverifikasi profil Admin. Periksa kebijakan akses tabel profiles."
        );
        return;
      }

      if (!profile || profile.role !== "admin") {
        await supabase.auth.signOut();
        setErrorMsg(
          "Akun ini belum terdaftar sebagai Admin pada tabel profiles."
        );
        return;
      }

      showToast("Selamat datang, Admin!", "success");
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setErrorMsg("Terjadi gangguan saat mencoba masuk. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-[#F7F5EF] text-[#26352D]">
      {/* Left Brand Showcase (Desktop) */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-[#173D32] p-12 text-white lg:flex">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#287A46]/30 blur-2xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-[#D88955]/20 blur-2xl"
          aria-hidden="true"
        />

        <div className="relative flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#287A46] shadow-lg ring-1 ring-white/20">
            <UtensilsCrossed className="h-6 w-6 text-[#F7F5EF]" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">
              Warung Uleg Bu Watik
            </p>
            <p className="flex items-center gap-1 text-xs text-emerald-100/80">
              <MapPin className="h-3.5 w-3.5 text-[#D88955]" />
              Ngaliyan, Semarang
            </p>
          </div>
        </div>

        <div className="relative max-w-md space-y-5">
          <div className="inline-flex items-center gap-4 rounded-3xl border border-white/15 bg-white/10 p-3.5 pr-5 shadow-lg backdrop-blur-xs">
            <WarungMascot
              mood={loading ? "thinking" : errorMsg ? "warning" : "idle"}
              size="md"
              className="shrink-0"
            />
            <div className="space-y-1.5">
              <span className="sticker-badge inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-emerald-100 ring-1 ring-white/20">
                <ShieldCheck className="h-3.5 w-3.5 text-[#D88955]" />
                Sistem POS &amp; Keuangan Internal
              </span>
              <p className="text-xs font-medium text-emerald-100/85">
                {loading
                  ? "Sedang memeriksa akun Admin..."
                  : errorMsg
                    ? "Ups, cek kembali email atau sandi ya."
                    : "Siap mencatat pesanan Warung Uleg!"}
              </p>
            </div>
          </div>
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight">
            Kelola pesanan, pemasukan Cash &amp; QRIS, dan laporan harian dalam
            satu tempat.
          </h2>
          <p className="text-sm leading-relaxed text-emerald-100/80">
            Mencatat transaksi datang langsung, WhatsApp, GrabFood, GoFood, dan
            ShopeeFood secara rapi, akurat, dan siap dipantau kapan saja.
          </p>
        </div>

        <p className="relative text-xs text-emerald-100/60">
          © {new Date().getFullYear()} Warung Uleg Bu Watik • Akses Khusus Admin
        </p>
      </div>

      {/* Right Login Form */}
      <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="card-surface p-7 sm:p-9">
            <div className="mb-7 flex flex-col items-center text-center lg:items-start lg:text-left">
              <div className="mb-3 lg:hidden">
                <WarungMascot
                  mood={loading ? "thinking" : errorMsg ? "warning" : "idle"}
                  size="sm"
                />
              </div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#173D32] sm:text-2xl">
                Masuk ke Sistem Admin
              </h1>
              <p className="mt-1 text-xs font-medium text-[#26352D]/70 sm:text-sm">
                Warung Uleg Bu Watik • Ngaliyan, Semarang
              </p>
            </div>

            {!supabaseReady && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#F0CBB0] bg-[#FDF1E8] p-3.5 text-xs text-[#9C4E22]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Konfigurasi Supabase belum diisi</p>
                  <p className="mt-0.5 leading-relaxed">
                    Salin <code>.env.example</code> menjadi{" "}
                    <code>.env.local</code> dan masukkan URL &amp; Anon Key
                    project Supabase Anda.
                  </p>
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                role="alert"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-sm font-semibold text-[#26352D]"
                >
                  Email Admin
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#26352D]/45" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@warunguleg.com"
                    className="w-full rounded-xl border border-[#E6E1D6] bg-white py-2.5 pl-10 pr-4 text-sm text-[#26352D] outline-none transition focus:border-[#287A46] focus:ring-2 focus:ring-[#287A46]/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-sm font-semibold text-[#26352D]"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#26352D]/45" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#E6E1D6] bg-white py-2.5 pl-10 pr-11 text-sm text-[#26352D] outline-none transition focus:border-[#287A46] focus:ring-2 focus:ring-[#287A46]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#26352D]/50 hover:text-[#26352D]"
                    aria-label={
                      showPassword
                        ? "Sembunyikan kata sandi"
                        : "Lihat kata sandi"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#287A46] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1f6137] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" />
                <span>{loading ? "Memverifikasi..." : "Masuk ke Dashboard"}</span>
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-[#26352D]/60">
              Akses internal khusus pemilik/admin. Pendaftaran akun publik
              dinonaktifkan.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
