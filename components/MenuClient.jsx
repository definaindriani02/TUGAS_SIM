"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Database,
  Edit3,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UtensilsCrossed,
  X,
  XCircle,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";
import ConfirmModal from "./ConfirmModal";
import MenuIllustration from "./MenuIllustration";
import { useToast } from "./ToastProvider";
import WarungMascot from "./WarungMascot";

const EMPTY_FORM = {
  id: null,
  name: "",
  category_id: "",
  price: "",
  is_available: true,
};

function MenuGridSkeleton() {
  return (
    <div className="space-y-4">
      <div className="card-surface flex items-center gap-3 px-5 py-3.5">
        <WarungMascot mood="thinking" size="xs" />
        <p className="text-xs font-semibold text-[#173D32]/75">
          Menyiapkan katalog menu Warung Uleg...
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="card-surface animate-pulse overflow-hidden">
          <div className="h-28 bg-[#E6E1D6]" />
          <div className="space-y-3 p-4">
            <div className="h-4 w-20 rounded bg-[#E6E1D6]" />
            <div className="h-5 w-3/4 rounded bg-[#E6E1D6]" />
            <div className="h-6 w-24 rounded bg-[#E6E1D6]" />
            <div className="flex gap-2 pt-2">
              <div className="h-8 flex-1 rounded-xl bg-[#F0ECE1]" />
              <div className="h-8 w-16 rounded-xl bg-[#F0ECE1]" />
            </div>
          </div>
        </div>
      ))}
    </div>
    </div>
  );
}

export default function MenuClient() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [availabilityFilter, setAvailabilityFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [togglingId, setTogglingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [mascotFeedback, setMascotFeedback] = useState(null);
  const mascotTimerRef = useRef(null);

  const triggerMascotFeedback = useCallback((mood, speech) => {
    if (mascotTimerRef.current) {
      clearTimeout(mascotTimerRef.current);
    }
    setMascotFeedback({ mood, speech });
    mascotTimerRef.current = setTimeout(() => {
      setMascotFeedback(null);
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (mascotTimerRef.current) {
        clearTimeout(mascotTimerRef.current);
      }
    };
  }, []);

  const fetchMenusData = useCallback(async () => {
    try {
      const res = await fetch("/api/menus", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memuat data menu.");
      }
      setCategories(data.categories || []);
      setMenus(data.menus || []);
      setErrorMsg("");
    } catch (err) {
      setErrorMsg(err.message || "Gagal memuat data menu.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMenus = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    await fetchMenusData();
  }, [fetchMenusData]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/menus", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          throw new Error(data.error || "Gagal memuat data menu.");
        }
        setCategories(data.categories || []);
        setMenus(data.menus || []);
        setErrorMsg("");
      } catch (err) {
        if (active) setErrorMsg(err.message || "Gagal memuat data menu.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const availableCount = useMemo(
    () => menus.filter((m) => m.is_available).length,
    [menus]
  );
  const unavailableCount = menus.length - availableCount;

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menus
      .filter((item) => {
        if (selectedCategory !== "ALL" && item.category_id !== selectedCategory) {
          return false;
        }
        if (availabilityFilter === "AVAILABLE" && !item.is_available) {
          return false;
        }
        if (availabilityFilter === "UNAVAILABLE" && item.is_available) {
          return false;
        }
        if (q) {
          const nameMatch = item.name.toLowerCase().includes(q);
          const catMatch = item.categories?.name?.toLowerCase().includes(q);
          return nameMatch || catMatch;
        }
        return true;
      })
      .sort((a, b) => {
        const orderA = a.categories?.sort_order ?? 99;
        const orderB = b.categories?.sort_order ?? 99;
        if (orderA !== orderB) return orderA - orderB;
        return a.name.localeCompare(b.name);
      });
  }, [menus, search, selectedCategory, availabilityFilter]);

  function openCreateModal() {
    setFormError("");
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0]?.id || "",
    });
    setModalOpen(true);
  }

  function openEditModal(menu) {
    setFormError("");
    setForm({
      id: menu.id,
      name: menu.name,
      category_id: menu.category_id,
      price: String(menu.price),
      is_available: Boolean(menu.is_available),
    });
    setModalOpen(true);
  }

  async function handleSaveMenu(e) {
    e.preventDefault();
    setFormError("");
    const trimmedName = form.name.trim();
    const numericPrice = Number(form.price);

    if (!trimmedName) {
      setFormError("Nama menu wajib diisi.");
      return;
    }
    if (trimmedName.length > 150) {
      setFormError("Nama menu maksimal 150 karakter.");
      return;
    }
    if (!form.category_id) {
      setFormError("Kategori menu wajib dipilih.");
      return;
    }
    if (
      form.price === "" ||
      !Number.isInteger(numericPrice) ||
      numericPrice < 0
    ) {
      setFormError("Harga harus berupa bilangan bulat minimal Rp0.");
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(form.id);
      const url = isEdit ? `/api/menus/${form.id}` : "/api/menus";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          category_id: form.category_id,
          price: numericPrice,
          is_available: form.is_available,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan menu.");
      }

      showToast(
        data.message ||
          (isEdit ? "Menu berhasil diperbarui." : "Menu berhasil ditambahkan."),
        "success"
      );
      triggerMascotFeedback(
        "happy",
        isEdit ? "Menu diperbarui!" : "Menu baru siap!"
      );
      setModalOpen(false);
      await loadMenus();
    } catch (err) {
      setFormError(err.message || "Gagal menyimpan menu.");
      showToast(err.message || "Gagal menyimpan menu.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleAvailability(menu) {
    setTogglingId(menu.id);
    try {
      const res = await fetch(`/api/menus/${menu.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_available: !menu.is_available }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengubah status menu.");
      }
      setMenus((prev) => prev.map((m) => (m.id === menu.id ? data.menu : m)));
      triggerMascotFeedback(
        data.menu.is_available ? "happy" : "warning",
        data.menu.is_available ? "Menu tersedia lagi!" : "Ditandai tidak tersedia"
      );
      showToast(
        `Status "${menu.name}" diubah menjadi ${
          data.menu.is_available ? "Tersedia" : "Tidak Tersedia"
        }.`,
        "success"
      );
    } catch (err) {
      showToast(err.message || "Gagal mengubah status menu.", "error");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/menus/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menghapus menu.");
      }
      setMenus((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      showToast(`Menu "${deleteTarget.name}" berhasil dihapus.`, "success");
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.message || "Gagal menghapus menu.", "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 rounded-3xl border border-[#E6E1D6] bg-gradient-to-br from-white via-white to-[#F7F5EF] p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="hidden shrink-0 sm:block">
            <WarungMascot
              mood={
                mascotFeedback?.mood ||
                (loading || togglingId ? "thinking" : "idle")
              }
              size="sm"
              speech={mascotFeedback?.speech || ""}
            />
          </div>
          <div>
            <span className="sticker-badge inline-flex items-center gap-1.5 rounded-full bg-[#EAF4EE] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#287A46]">
              <UtensilsCrossed className="h-3.5 w-3.5" />
              Katalog Menu Warung
            </span>
            <h2 className="mt-2 text-xl font-extrabold tracking-tight text-[#173D32] sm:text-2xl">
              Manajemen Data Menu &amp; Harga
            </h2>
            <p className="mt-1 text-xs text-[#26352D]/70 sm:text-sm">
              Kelola daftar paket, menu ulegan, lauk, minuman, harga, serta status
              ketersediaan stok harian.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          disabled={categories.length === 0}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#287A46] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#1f6137] hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Menu</span>
        </button>
      </div>

      {/* Menu Summary Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="card-surface p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#26352D]/55">
            Total Menu
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#173D32]">
            {menus.length}
          </p>
        </div>
        <div className="card-surface p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#26352D]/55">
            Tersedia
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#287A46]">
            {availableCount}
          </p>
        </div>
        <div className="card-surface p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#26352D]/55">
            Tidak Tersedia
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#D88955]">
            {unavailableCount}
          </p>
        </div>
        <div className="card-surface p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#26352D]/55">
            Kategori
          </p>
          <p className="mt-1.5 flex items-center gap-1.5 text-2xl font-extrabold text-[#173D32]">
            <Layers className="h-5 w-5 text-[#287A46]" />
            {categories.length}
          </p>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="card-surface space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#26352D]/45" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama menu atau kategori..."
              className="w-full rounded-xl border border-[#E6E1D6] bg-[#F7F5EF]/50 py-2.5 pl-10 pr-4 text-sm text-[#26352D] outline-none transition focus:border-[#287A46] focus:bg-white focus:ring-2 focus:ring-[#287A46]/15"
            />
          </div>

          <select
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            aria-label="Filter status ketersediaan"
            className="rounded-xl border border-[#E6E1D6] bg-white px-3.5 py-2.5 text-sm font-medium text-[#26352D] outline-none focus:border-[#287A46]"
          >
            <option value="ALL">Semua Status</option>
            <option value="AVAILABLE">Tersedia</option>
            <option value="UNAVAILABLE">Tidak Tersedia</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("ALL")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 ${
              selectedCategory === "ALL"
                ? "bg-gradient-to-r from-[#173D32] to-[#235847] text-white shadow-sm"
                : "bg-[#F7F5EF] text-[#26352D] hover:-translate-y-0.5 hover:bg-[#EAF4EE] hover:text-[#173D32]"
            }`}
          >
            Semua ({menus.length})
          </button>
          {categories.map((cat) => {
            const count = menus.filter((m) => m.category_id === cat.id).length;
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 ${
                  active
                    ? "bg-gradient-to-r from-[#173D32] to-[#235847] text-white shadow-sm"
                    : "bg-[#F7F5EF] text-[#26352D] hover:-translate-y-0.5 hover:bg-[#EAF4EE] hover:text-[#173D32]"
                }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Content States */}
      {loading ? (
        <MenuGridSkeleton />
      ) : errorMsg ? (
        <div className="card-surface flex flex-col items-center justify-center gap-3 p-12 text-center">
          <p className="text-sm font-semibold text-red-600">{errorMsg}</p>
          <button
            type="button"
            onClick={loadMenus}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E6E1D6] bg-white px-4 py-2 text-sm font-semibold text-[#173D32] hover:bg-[#F7F5EF]"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Coba Lagi</span>
          </button>
        </div>
      ) : categories.length === 0 ? (
        <div className="card-surface flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
          <WarungMascot mood="idle" size="md" speech="Kategori masih kosong" />
          <div className="flex items-center gap-2 text-[#D88955]">
            <Database className="h-4 w-4" />
            <h3 className="text-base font-bold text-[#173D32]">
              Kategori &amp; Menu Awal Belum Diisi di Supabase
            </h3>
          </div>
          <p className="max-w-lg text-xs leading-relaxed text-[#26352D]/75 sm:text-sm">
            Tabel database sudah terhubung, tetapi belum ada data kategori atau
            menu. Jalankan isi file <code>supabase/seed.sql</code> melalui{" "}
            <strong>Supabase SQL Editor</strong> untuk mengisi 5 kategori dan 16
            menu awal Warung Uleg Bu Watik, lalu klik Muat Ulang.
          </p>
          <button
            type="button"
            onClick={loadMenus}
            className="mt-1 inline-flex items-center gap-2 rounded-xl bg-[#287A46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1f6137]"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Muat Ulang Data Menu</span>
          </button>
        </div>
      ) : filteredMenus.length === 0 ? (
        <div className="card-surface flex flex-col items-center justify-center gap-2.5 py-16 text-center">
          <WarungMascot mood="thinking" size="md" speech="Belum ketemu nih" />
          <p className="text-sm font-bold text-[#173D32]">
            {menus.length === 0
              ? "Belum ada menu pada database"
              : "Tidak ada menu yang sesuai filter"}
          </p>
          <p className="max-w-md text-xs text-[#26352D]/65">
            {menus.length === 0
              ? "Jalankan supabase/seed.sql di Supabase SQL Editor atau klik Tambah Menu."
              : "Ubah kata kunci pencarian atau pilih kategori lain."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredMenus.map((menu) => (
            <div
              key={menu.id}
              className={`card-surface card-surface-hover group flex flex-col justify-between overflow-hidden ${
                !menu.is_available ? "opacity-80" : ""
              }`}
            >
              <div>
                <div className="relative">
                  <MenuIllustration
                    name={menu.name}
                    categoryName={menu.categories?.name}
                  />
                  <span
                    className={`sticker-badge absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-xs ${
                      menu.is_available
                        ? "bg-[#173D32] text-white"
                        : "bg-slate-700 text-white"
                    }`}
                  >
                    {menu.is_available ? (
                      <CheckCircle2 className="h-3 w-3 text-emerald-300" />
                    ) : (
                      <XCircle className="h-3 w-3 text-amber-300" />
                    )}
                    {menu.is_available ? "Tersedia" : "Habis"}
                  </span>
                </div>

                <div className="p-4">
                  <span className="inline-flex rounded-full bg-[#EAF4EE] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#287A46]">
                    {menu.categories?.name || "-"}
                  </span>
                  <h3 className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug text-[#173D32]">
                    {menu.name}
                  </h3>
                  <p className="mt-2 text-lg font-extrabold tabular-nums text-[#287A46]">
                    {formatRupiah(menu.price)}
                  </p>
                </div>
              </div>

              <div className="border-t border-[#E6E1D6] bg-[#F7F5EF]/50 px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleAvailability(menu)}
                    disabled={togglingId === menu.id}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      menu.is_available
                        ? "border-[#CBE3D4] bg-[#EAF4EE] text-[#173D32] hover:bg-[#dceee3]"
                        : "border-[#F0CBB0] bg-[#FDF1E8] text-[#A85B2A] hover:bg-[#fae4d3]"
                    }`}
                  >
                    {togglingId === menu.id
                      ? "Menyimpan..."
                      : menu.is_available
                        ? "Tandai Habis"
                        : "Aktifkan"}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(menu)}
                      className="rounded-xl border border-[#E6E1D6] bg-white p-2 text-[#173D32] transition hover:bg-[#F7F5EF]"
                      aria-label={`Edit ${menu.name}`}
                      title="Edit Menu"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(menu)}
                      className="rounded-xl border border-red-200 bg-red-50 p-2 text-red-700 transition hover:bg-red-100"
                      aria-label={`Hapus ${menu.name}`}
                      title="Hapus Menu"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Tambah / Edit Menu */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#173D32]/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-lg rounded-3xl border border-[#E6E1D6] bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between border-b border-[#E6E1D6] pb-3.5">
              <div>
                <h3 className="text-lg font-extrabold text-[#173D32]">
                  {form.id ? "Edit Menu" : "Tambah Menu Baru"}
                </h3>
                <p className="text-xs text-[#26352D]/65">
                  Pastikan nama menu, kategori, dan harga sudah benar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl p-1.5 text-[#26352D]/50 hover:bg-[#F7F5EF] hover:text-[#173D32]"
                aria-label="Tutup form menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveMenu} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#26352D]">
                  Nama Menu
                </label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Contoh: Nasi Pecel"
                  className="w-full rounded-xl border border-[#E6E1D6] px-3.5 py-2.5 text-sm outline-none focus:border-[#287A46] focus:ring-2 focus:ring-[#287A46]/15"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#26352D]">
                  Kategori
                </label>
                <select
                  required
                  value={form.category_id}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      category_id: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#E6E1D6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#287A46] focus:ring-2 focus:ring-[#287A46]/15"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#26352D]">
                  Harga (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  required
                  value={form.price}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, price: e.target.value }))
                  }
                  placeholder="11000"
                  className="w-full rounded-xl border border-[#E6E1D6] px-3.5 py-2.5 text-sm outline-none focus:border-[#287A46] focus:ring-2 focus:ring-[#287A46]/15"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#E6E1D6] bg-[#F7F5EF] px-4 py-3">
                <input
                  type="checkbox"
                  checked={form.is_available}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      is_available: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded accent-[#287A46]"
                />
                <span className="text-sm font-semibold text-[#173D32]">
                  Menu tersedia untuk dijual
                </span>
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="rounded-xl border border-[#E6E1D6] px-4 py-2.5 text-sm font-semibold text-[#26352D] hover:bg-[#F7F5EF]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#287A46] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1f6137] disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan Menu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Menu?"
        description={`Menu "${deleteTarget?.name}" akan dihapus dari katalog. Catatan transaksi lama tetap aman karena menggunakan snapshot harga historis.`}
        confirmLabel="Hapus Menu"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
