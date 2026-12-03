"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Banknote,
  CheckCircle2,
  ClipboardList,
  Database,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Search,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { ORDER_CHANNELS, PAYMENT_METHODS } from "@/lib/constants";
import {
  formatRupiah,
  jakartaDateTimeInputToIso,
  toJakartaDateTimeInputValue,
} from "@/lib/format";
import MenuIllustration from "./MenuIllustration";
import { useToast } from "./ToastProvider";
import WarungMascot from "./WarungMascot";

function PosMenuSkeleton() {
  return (
    <div className="space-y-3">
      <div className="card-surface flex items-center gap-3 px-4 py-3">
        <WarungMascot mood="thinking" size="xs" />
        <p className="text-xs font-semibold text-[#173D32]/75">
          Memuat daftar menu untuk kasir...
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="card-surface flex animate-pulse items-center gap-3 p-4">
          <div className="h-11 w-11 rounded-xl bg-[#E6E1D6]" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-20 rounded bg-[#E6E1D6]" />
            <div className="h-4 w-3/4 rounded bg-[#E6E1D6]" />
            <div className="h-4 w-24 rounded bg-[#F0ECE1]" />
          </div>
        </div>
      ))}
    </div>
    </div>
  );
}

export default function PosTransactionClient() {
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [menus, setMenus] = useState([]);
  const [loadingMenus, setLoadingMenus] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");

  const [cart, setCart] = useState([]);
  const [orderChannel, setOrderChannel] = useState("Datang langsung");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [transactionAtInput, setTransactionAtInput] = useState(() =>
    toJakartaDateTimeInputValue(new Date())
  );
  const [notes, setNotes] = useState("");

  const [saving, setSaving] = useState(false);
  const [lastSavedTx, setLastSavedTx] = useState(null);

  const loadMenus = useCallback(async () => {
    setLoadingMenus(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/menus", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memuat daftar menu.");
      }
      setCategories(data.categories || []);
      setMenus(data.menus || []);
    } catch (err) {
      setErrorMsg(err.message || "Gagal memuat daftar menu.");
    } finally {
      setLoadingMenus(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/menus", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          throw new Error(data.error || "Gagal memuat daftar menu.");
        }
        setCategories(data.categories || []);
        setMenus(data.menus || []);
        setErrorMsg("");
      } catch (err) {
        if (active) setErrorMsg(err.message || "Gagal memuat daftar menu.");
      } finally {
        if (active) setLoadingMenus(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menus
      .filter((menu) => {
        if (selectedCategory !== "ALL" && menu.category_id !== selectedCategory) {
          return false;
        }
        if (q) {
          return (
            menu.name.toLowerCase().includes(q) ||
            menu.categories?.name?.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (a.is_available !== b.is_available) {
          return a.is_available ? -1 : 1;
        }
        const orderA = a.categories?.sort_order ?? 99;
        const orderB = b.categories?.sort_order ?? 99;
        if (orderA !== orderB) return orderA - orderB;
        return a.name.localeCompare(b.name);
      });
  }, [menus, search, selectedCategory]);

  const cartQtyMap = useMemo(() => {
    const map = new Map();
    for (const item of cart) {
      map.set(item.menu_id, item.quantity);
    }
    return map;
  }, [cart]);

  const totalAmount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cart]);

  const totalItemsCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  function addToCart(menu) {
    if (!menu.is_available) {
      showToast(`Menu "${menu.name}" sedang tidak tersedia.`, "error");
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.menu_id === menu.id);
      if (existing) {
        return prev.map((item) =>
          item.menu_id === menu.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          menu_id: menu.id,
          name: menu.name,
          categoryName: menu.categories?.name || "",
          price: Number(menu.price),
          quantity: 1,
        },
      ];
    });
  }

  function updateQuantity(menuId, nextQty) {
    const parsed = Number(nextQty);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setCart((prev) => prev.filter((item) => item.menu_id !== menuId));
      return;
    }
    const cleanQty = Math.floor(parsed);
    setCart((prev) =>
      prev.map((item) =>
        item.menu_id === menuId ? { ...item, quantity: cleanQty } : item
      )
    );
  }

  function removeItem(menuId) {
    setCart((prev) => prev.filter((item) => item.menu_id !== menuId));
  }

  function resetForm() {
    setCart([]);
    setNotes("");
    setOrderChannel("Datang langsung");
    setPaymentMethod("Cash");
    setTransactionAtInput(toJakartaDateTimeInputValue(new Date()));
  }

  async function handleSubmitTransaction(e) {
    e.preventDefault();

    if (cart.length === 0) {
      showToast("Pilih minimal satu menu sebelum menyimpan transaksi.", "error");
      return;
    }

    const hasInvalidQty = cart.some(
      (item) => !Number.isInteger(item.quantity) || item.quantity <= 0
    );
    if (hasInvalidQty) {
      showToast("Jumlah setiap menu harus berupa angka bulat positif.", "error");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        order_channel: orderChannel,
        payment_method: paymentMethod,
        transaction_at: jakartaDateTimeInputToIso(transactionAtInput),
        notes: notes.trim(),
        items: cart.map((item) => ({
          menu_id: item.menu_id,
          quantity: item.quantity,
        })),
      };

      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan transaksi.");
      }

      setLastSavedTx(data.transaction);
      showToast(
        data.message || "Transaksi penjualan berhasil disimpan.",
        "success"
      );
      resetForm();
    } catch (err) {
      showToast(err.message || "Gagal menyimpan transaksi.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={`space-y-5 ${cart.length > 0 ? "pb-24 lg:pb-0" : ""}`}>
      {/* Page Header */}
      <div className="flex flex-col gap-3 rounded-3xl border border-[#E6E1D6] bg-gradient-to-br from-white via-white to-[#F7F5EF] p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-[#173D32] sm:text-xl">
            Kasir &amp; Pencatatan Transaksi
          </h2>
          <p className="text-xs text-[#26352D]/70 sm:text-sm">
            Pilih menu dari katalog, atur jumlah pesanan, lalu catat pembayaran
            Cash atau QRIS.
          </p>
        </div>

        <Link
          href="/riwayat"
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#E6E1D6] bg-[#F7F5EF] px-4 py-2 text-xs font-bold text-[#173D32] transition hover:-translate-y-0.5 hover:bg-[#ebe6da] sm:text-sm"
        >
          <ClipboardList className="h-4 w-4 text-[#287A46]" />
          <span>Riwayat Transaksi</span>
        </Link>
      </div>

      {lastSavedTx && (
        <div className="animate-bar-up flex flex-col gap-3 rounded-2xl border border-[#CBE3D4] bg-gradient-to-r from-[#EAF4EE] to-[#F4FAF6] px-4 py-3 text-sm text-[#173D32] shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <WarungMascot mood="happy" size="xs" className="shrink-0" />
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#287A46]" />
              <span>
                Transaksi <strong>{lastSavedTx.transaction_code}</strong> senilai{" "}
                <strong>{formatRupiah(lastSavedTx.total_amount)}</strong> (
                {lastSavedTx.order_channel} • {lastSavedTx.payment_method})
                berhasil dicatat.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLastSavedTx(null)}
            className="w-fit rounded-lg px-2.5 py-1 text-xs font-bold underline hover:bg-white/60"
          >
            Tutup
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Main Menu Selection Area */}
        <div className="space-y-4 lg:col-span-7 xl:col-span-8">
          <div className="card-surface space-y-3 p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#26352D]/45" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari menu yang dipesan (misal: Ayam Geprek, Pecel, Teh)..."
                className="w-full rounded-xl border border-[#E6E1D6] bg-[#F7F5EF]/60 py-2.5 pl-10 pr-4 text-sm text-[#26352D] outline-none transition focus:border-[#287A46] focus:bg-white focus:ring-2 focus:ring-[#287A46]/15"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategory("ALL")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 ${
                  selectedCategory === "ALL"
                    ? "bg-gradient-to-r from-[#173D32] to-[#235847] text-white shadow-sm"
                    : "bg-[#F7F5EF] text-[#26352D] hover:-translate-y-0.5 hover:bg-[#EAF4EE] hover:text-[#173D32]"
                }`}
              >
                Semua Menu ({menus.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 ${
                    selectedCategory === cat.id
                      ? "bg-gradient-to-r from-[#173D32] to-[#235847] text-white shadow-sm"
                      : "bg-[#F7F5EF] text-[#26352D] hover:-translate-y-0.5 hover:bg-[#EAF4EE] hover:text-[#173D32]"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {loadingMenus ? (
            <PosMenuSkeleton />
          ) : errorMsg ? (
            <div className="card-surface flex flex-col items-center justify-center gap-3 p-10 text-center">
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
          ) : menus.length === 0 ? (
            <div className="card-surface flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
              <WarungMascot mood="idle" size="md" speech="Belum ada menu" />
              <div className="flex items-center gap-2 text-[#D88955]">
                <Database className="h-4 w-4" />
                <p className="text-sm font-bold text-[#173D32]">
                  Menu Belum Tersedia
                </p>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-[#26352D]/70">
                Jalankan <code>supabase/seed.sql</code> di Supabase SQL Editor
                atau tambahkan menu terlebih dahulu pada halaman Data Menu.
              </p>
              <Link
                href="/menu"
                className="rounded-xl bg-[#287A46] px-4 py-2 text-xs font-bold text-white hover:bg-[#1f6137]"
              >
                Buka Halaman Data Menu
              </Link>
            </div>
          ) : filteredMenus.length === 0 ? (
            <div className="card-surface py-12 text-center text-sm text-[#26352D]/65">
              Menu tidak ditemukan untuk kata kunci tersebut.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredMenus.map((menu) => {
                const qtyInCart = cartQtyMap.get(menu.id) || 0;
                return (
                  <button
                    key={menu.id}
                    type="button"
                    disabled={!menu.is_available}
                    onClick={() => addToCart(menu)}
                    className={`card-surface group relative flex flex-col justify-between p-4 text-left transition-all duration-200 ${
                      menu.is_available
                        ? "hover:-translate-y-1 hover:border-[#287A46] hover:shadow-lg active:scale-[0.98]"
                        : "cursor-not-allowed opacity-55"
                    } ${
                      qtyInCart > 0
                        ? "border-[#287A46] bg-gradient-to-br from-[#EAF4EE]/55 to-white ring-2 ring-[#287A46]/25"
                        : ""
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <MenuIllustration
                        name={menu.name}
                        categoryName={menu.categories?.name}
                        compact
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="sticker-badge inline-flex rounded-full bg-[#EAF4EE] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#287A46]">
                            {menu.categories?.name || "-"}
                          </span>
                          {qtyInCart > 0 && (
                            <span className="sticker-badge inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D88955] px-1.5 text-[11px] font-bold text-white shadow-xs">
                              {qtyInCart}x
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-sm font-bold leading-snug text-[#173D32]">
                          {menu.name}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-[#E6E1D6]/70 pt-2.5">
                      <span className="text-sm font-extrabold tabular-nums text-[#287A46]">
                        {formatRupiah(menu.price)}
                      </span>
                      {menu.is_available ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#EAF4EE] px-2.5 py-1 text-[11px] font-bold text-[#173D32] transition-all duration-200 group-hover:scale-105 group-hover:bg-[#287A46] group-hover:text-white group-hover:shadow-xs">
                          <Plus className="h-3 w-3 transition-transform duration-200 group-hover:rotate-90" />
                          Tambah
                        </span>
                      ) : (
                        <span className="sticker-badge rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-600">
                          Habis
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Order Cart Side Panel */}
        <div id="pos-cart-panel" className="lg:col-span-5 xl:col-span-4">
          <form
            onSubmit={handleSubmitTransaction}
            className="card-surface sticky top-20 space-y-5 p-5 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#E6E1D6] pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#173D32] text-white">
                  <ShoppingBag className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#173D32]">
                    Keranjang Pesanan
                  </h3>
                  <p className="text-[11px] text-[#26352D]/60">
                    {totalItemsCount} item dipilih
                  </p>
                </div>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs font-bold text-[#B85D2B] hover:underline"
                >
                  Kosongkan
                </button>
              )}
            </div>

            {/* Cart Items */}
            {cart.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#E6E1D6] bg-[#F7F5EF] px-4 py-6 text-center">
                <WarungMascot mood="idle" size="sm" />
                <p className="text-sm font-bold text-[#173D32]">
                  Belum ada item pesanan
                </p>
                <p className="text-xs text-[#26352D]/65">
                  Ketuk kartu menu untuk memasukkannya ke keranjang.
                </p>
              </div>
            ) : (
              <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {cart.map((item) => {
                  const subtotal = item.price * item.quantity;
                  return (
                    <div
                      key={item.menu_id}
                      className="rounded-2xl border border-[#E6E1D6] bg-[#F7F5EF]/70 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#173D32]">
                            {item.name}
                          </p>
                          <p className="text-xs text-[#26352D]/65">
                            {formatRupiah(item.price)} / porsi
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.menu_id)}
                          className="rounded-lg p-1 text-[#26352D]/45 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Hapus ${item.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-xl border border-[#E6E1D6] bg-white">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.menu_id, item.quantity - 1)
                            }
                            className="p-1.5 text-[#173D32] hover:bg-[#F7F5EF]"
                            aria-label="Kurangi jumlah"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) =>
                              updateQuantity(item.menu_id, e.target.value)
                            }
                            aria-label={`Jumlah ${item.name}`}
                            className="w-11 border-x border-[#E6E1D6] py-1 text-center text-xs font-bold text-[#173D32] outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.menu_id, item.quantity + 1)
                            }
                            className="p-1.5 text-[#173D32] hover:bg-[#F7F5EF]"
                            aria-label="Tambah jumlah"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <p className="text-sm font-extrabold tabular-nums text-[#287A46]">
                          {formatRupiah(subtotal)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Channel & Payment Options */}
            <div className="space-y-3.5 border-t border-[#E6E1D6] pt-4">
              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#26352D]/60">
                  Kanal Pesanan
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                  {ORDER_CHANNELS.map((channel) => {
                    const active = orderChannel === channel;
                    return (
                      <button
                        key={channel}
                        type="button"
                        onClick={() => setOrderChannel(channel)}
                        className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                          active
                            ? "border-[#173D32] bg-[#173D32] text-white shadow-xs"
                            : "border-[#E6E1D6] bg-white text-[#26352D] hover:bg-[#F7F5EF]"
                        }`}
                      >
                        {channel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#26352D]/60">
                  Metode Pembayaran (Manual)
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {PAYMENT_METHODS.map((method) => {
                    const active = paymentMethod === method;
                    const Icon = method === "Cash" ? Banknote : QrCode;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition ${
                          active
                            ? method === "Cash"
                              ? "border-[#287A46] bg-[#EAF4EE] text-[#173D32] ring-1 ring-[#287A46]"
                              : "border-[#D88955] bg-[#FDF1E8] text-[#9C4E22] ring-1 ring-[#D88955]"
                            : "border-[#E6E1D6] bg-white text-[#26352D] hover:bg-[#F7F5EF]"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{method}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="tx-datetime"
                  className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#26352D]/60"
                >
                  Tanggal &amp; Waktu (WIB)
                </label>
                <input
                  id="tx-datetime"
                  type="datetime-local"
                  required
                  value={transactionAtInput}
                  onChange={(e) => setTransactionAtInput(e.target.value)}
                  className="w-full rounded-xl border border-[#E6E1D6] bg-white px-3.5 py-2 text-sm text-[#26352D] outline-none focus:border-[#287A46]"
                />
              </div>

              <div>
                <label
                  htmlFor="tx-notes"
                  className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#26352D]/60"
                >
                  Catatan (Opsional)
                </label>
                <textarea
                  id="tx-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Sambal dipisah, es teh manis 2"
                  className="w-full rounded-xl border border-[#E6E1D6] bg-white px-3.5 py-2 text-sm text-[#26352D] outline-none focus:border-[#287A46]"
                />
              </div>
            </div>

            {/* Total & Save CTA */}
            <div className="rounded-2xl bg-[#173D32] p-4 text-white">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-medium text-emerald-100/75">
                    Total Tagihan ({totalItemsCount} item)
                  </p>
                  <p className="text-2xl font-extrabold tabular-nums text-white">
                    {formatRupiah(totalAmount)}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="text-emerald-100/80">{orderChannel}</p>
                  <p className="font-bold text-[#D88955]">{paymentMethod}</p>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving || cart.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D88955] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#c57845] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                <span>
                  {saving ? "Menyimpan Transaksi..." : "Simpan Transaksi"}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Floating Summary Bar for narrower screens */}
      {cart.length > 0 && (
        <div className="no-print animate-bar-up fixed inset-x-3 bottom-3 z-30 lg:hidden sm:inset-x-6">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#287A46]/30 bg-[#173D32]/95 px-4 py-3 text-white shadow-2xl ring-1 ring-white/10 backdrop-blur-md">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-100/85">
                <span className="inline-flex items-center rounded-full bg-white/15 px-2 py-0.5 font-bold text-white">
                  {totalItemsCount} item
                </span>
                <span className="truncate">
                  {orderChannel} • {paymentMethod}
                </span>
              </div>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums text-white">
                {formatRupiah(totalAmount)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                document
                  .getElementById("pos-cart-panel")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#D88955] px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-[#c57845] active:scale-[0.98]"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Lihat Keranjang</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
