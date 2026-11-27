"use client";

import { useState } from "react";
import { KeyRound, Save, ShieldCheck, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "./ToastProvider";

export default function SettingsClient({ initialProfile }) {
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(
    initialProfile?.full_name || "Bu Watik"
  );
  const [warungName, setWarungName] = useState(
    initialProfile?.warung_name || "Warung Uleg Bu Watik"
  );
  const [warungAddress, setWarungAddress] = useState(
    initialProfile?.warung_address || "Ngaliyan, Semarang"
  );
  const [phone, setPhone] = useState(initialProfile?.phone || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!fullName.trim() || !warungName.trim() || !warungAddress.trim()) {
      showToast("Nama admin, nama warung, dan alamat wajib diisi.", "error");
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          warung_name: warungName.trim(),
          warung_address: warungAddress.trim(),
          phone: phone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan pengaturan.");
      }
      showToast(data.message || "Pengaturan profil disimpan.", "success");
    } catch (err) {
      showToast(err.message || "Gagal menyimpan pengaturan.", "error");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast("Kata sandi baru minimal 6 karakter.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Konfirmasi kata sandi tidak cocok.", "error");
      return;
    }

    setSavingPassword(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        throw new Error(error.message || "Gagal memperbarui kata sandi.");
      }
      setNewPassword("");
      setConfirmPassword("");
      showToast("Kata sandi admin berhasil diperbarui.", "success");
    } catch (err) {
      showToast(err.message || "Gagal memperbarui kata sandi.", "error");
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-3xl border border-[#E6E1D6] bg-white p-6 shadow-xs">
        <h2 className="text-xl font-extrabold tracking-tight text-[#173D32]">
          Pengaturan Sistem &amp; Profil Warung
        </h2>
        <p className="mt-1 text-xs text-[#26352D]/70 sm:text-sm">
          Perbarui identitas Warung Uleg Bu Watik dan keamanan akun Admin.
        </p>
      </div>

      {/* Info Akun */}
      <div className="card-surface flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF4EE] text-[#287A46]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#173D32]">
              {initialProfile?.email || "-"}
            </p>
            <p className="text-xs text-[#26352D]/65">
              Role Aktif:{" "}
              <span className="font-bold text-[#287A46]">Admin / Pemilik</span>{" "}
              • Akses Penuh Internal
            </p>
          </div>
        </div>
        <span className="inline-flex w-fit items-center rounded-full bg-[#EAF4EE] px-3.5 py-1 text-xs font-bold text-[#173D32]">
          Terautentikasi Supabase
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleSaveProfile} className="card-surface space-y-4 p-6">
          <div className="flex items-center gap-2 border-b border-[#E6E1D6] pb-3">
            <Store className="h-5 w-5 text-[#287A46]" />
            <h3 className="text-base font-bold text-[#173D32]">
              Profil Warung &amp; Admin
            </h3>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-[#26352D]">
              Nama Admin / Pemilik
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-[#E6E1D6] px-3.5 py-2.5 text-sm outline-none focus:border-[#287A46]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-[#26352D]">
              Nama Usaha
            </label>
            <input
              type="text"
              required
              value={warungName}
              onChange={(e) => setWarungName(e.target.value)}
              className="w-full rounded-xl border border-[#E6E1D6] px-3.5 py-2.5 text-sm outline-none focus:border-[#287A46]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-[#26352D]">
              Alamat / Lokasi
            </label>
            <input
              type="text"
              required
              value={warungAddress}
              onChange={(e) => setWarungAddress(e.target.value)}
              className="w-full rounded-xl border border-[#E6E1D6] px-3.5 py-2.5 text-sm outline-none focus:border-[#287A46]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-[#26352D]">
              Nomor WhatsApp / Telepon
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="w-full rounded-xl border border-[#E6E1D6] px-3.5 py-2.5 text-sm outline-none focus:border-[#287A46]"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#287A46] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1f6137] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{savingProfile ? "Menyimpan..." : "Simpan Pengaturan"}</span>
          </button>
        </form>

        <form
          onSubmit={handleChangePassword}
          className="card-surface space-y-4 p-6"
        >
          <div className="flex items-center gap-2 border-b border-[#E6E1D6] pb-3">
            <KeyRound className="h-5 w-5 text-[#D88955]" />
            <h3 className="text-base font-bold text-[#173D32]">
              Ubah Kata Sandi Admin
            </h3>
          </div>

          <p className="text-xs leading-relaxed text-[#26352D]/65">
            Gunakan kata sandi yang kuat minimal 6 karakter untuk menjaga
            keamanan catatan keuangan warung.
          </p>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-[#26352D]">
              Kata Sandi Baru
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full rounded-xl border border-[#E6E1D6] px-3.5 py-2.5 text-sm outline-none focus:border-[#287A46]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-[#26352D]">
              Konfirmasi Kata Sandi Baru
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi kata sandi baru"
              className="w-full rounded-xl border border-[#E6E1D6] px-3.5 py-2.5 text-sm outline-none focus:border-[#287A46]"
            />
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#287A46] bg-[#EAF4EE] px-4 py-2.5 text-sm font-bold text-[#173D32] transition hover:bg-[#dceee3] disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4 text-[#287A46]" />
            <span>
              {savingPassword ? "Memperbarui..." : "Perbarui Kata Sandi"}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
