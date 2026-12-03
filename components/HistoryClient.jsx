"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ClipboardList,
  Edit3,
  Eye,
  Minus,
  Plus,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  CHANNEL_BADGE_STYLES,
  ORDER_CHANNELS,
  PAYMENT_BADGE_STYLES,
  PAYMENT_METHODS,
} from "@/lib/constants";
import {
  formatDateTime,
  formatRupiah,
  jakartaDateTimeInputToIso,
  toJakartaDateTimeInputValue,
} from "@/lib/format";
import ConfirmModal from "./ConfirmModal";
import { useToast } from "./ToastProvider";
import WarungMascot from "./WarungMascot";

function HistorySkeleton() {
  return (
    <div className="card-surface space-y-3 p-5">
      <div className="flex items-center gap-3 pb-1">
        <WarungMascot mood="thinking" size="xs" />
        <p className="text-xs font-semibold text-[#173D32]/75">
          Memuat riwayat transaksi...
        </p>
      </div>
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="h-12 w-full animate-pulse rounded-xl bg-[#F0ECE1]"
        />
      ))}
    </div>
  );
}

export default function HistoryClient() {
  const { showToast } = useToast();

  const [transactions, setTransactions] = useState([]);
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [channelFilter, setChannelFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");

  const [detailTx, setDetailTx] = useState(null);
  const [editTx, setEditTx] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [selectedAddMenuId, setSelectedAddMenuId] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      if (channelFilter) params.set("channel", channelFilter);
      if (paymentFilter) params.set("paymentMethod", paymentFilter);

      const res = await fetch(`/api/transactions?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memuat riwayat transaksi.");
      }
      setTransactions(data.transactions || []);
    } catch (err) {
      setErrorMsg(err.message || "Gagal memuat riwayat transaksi.");
    } finally {
      setLoading(false);
    }
  }, [search, startDate, endDate, channelFilter, paymentFilter]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    if (channelFilter) params.set("channel", channelFilter);
    if (paymentFilter) params.set("paymentMethod", paymentFilter);

    (async () => {
      try {
        const res = await fetch(`/api/transactions?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          throw new Error(data.error || "Gagal memuat riwayat transaksi.");
        }
        setTransactions(data.transactions || []);
        setErrorMsg("");
      } catch (err) {
        if (active) {
          setErrorMsg(err.message || "Gagal memuat riwayat transaksi.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [search, startDate, endDate, channelFilter, paymentFilter]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/menus", { cache: "no-store" });
        if (res.ok && active) {
          const data = await res.json();
          if (active) setMenus(data.menus || []);
        }
      } catch {
        // Optional sampai admin menambah item saat edit
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  function resetFilters() {
    setSearch("");
    setStartDate("");
    setEndDate("");
    setChannelFilter("");
    setPaymentFilter("");
  }

  function openEditModal(tx) {
    setEditTx(tx);
    setEditForm({
      order_channel: tx.order_channel,
      payment_method: tx.payment_method,
      transaction_at_input: toJakartaDateTimeInputValue(tx.transaction_at),
      notes: tx.notes || "",
      items: (tx.transaction_items || []).map((item) => ({
        item_id: item.id,
        menu_id: item.menu_id,
        name: item.menu_name_snapshot,
        unit_price: Number(item.unit_price_snapshot),
        quantity: Number(item.quantity),
      })),
    });
    const firstAvailable = menus.find((m) => m.is_available);
    setSelectedAddMenuId(firstAvailable?.id || menus[0]?.id || "");
  }

  function updateEditItemQty(index, nextQty) {
    const parsed = Number(nextQty);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setEditForm((prev) => ({
        ...prev,
        items: prev.items.filter((_, i) => i !== index),
      }));
      return;
    }
    const cleanQty = Math.floor(parsed);
    setEditForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, quantity: cleanQty } : item
      ),
    }));
  }

  function handleAddMenuToEdit() {
    if (!selectedAddMenuId || !editForm) return;
    const menu = menus.find((m) => m.id === selectedAddMenuId);
    if (!menu) return;

    setEditForm((prev) => {
      const existingIdx = prev.items.findIndex(
        (item) => !item.item_id && item.menu_id === menu.id
      );
      if (existingIdx >= 0) {
        return {
          ...prev,
          items: prev.items.map((item, idx) =>
            idx === existingIdx
              ? { ...item, quantity: item.quantity + 1 }
              : item
          ),
        };
      }
      return {
        ...prev,
        items: [
          ...prev.items,
          {
            item_id: null,
            menu_id: menu.id,
            name: menu.name,
            unit_price: Number(menu.price),
            quantity: 1,
          },
        ],
      };
    });
  }

  const editTotal = useMemo(() => {
    if (!editForm) return 0;
    return editForm.items.reduce(
      (sum, item) => sum + item.unit_price * item.quantity,
      0
    );
  }, [editForm]);

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editTx || !editForm) return;

    if (editForm.items.length === 0) {
      showToast("Transaksi harus memiliki minimal satu item pesanan.", "error");
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/transactions/${editTx.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_channel: editForm.order_channel,
          payment_method: editForm.payment_method,
          transaction_at: jakartaDateTimeInputToIso(
            editForm.transaction_at_input
          ),
          notes: editForm.notes.trim(),
          items: editForm.items.map((item) => ({
            item_id: item.item_id,
            menu_id: item.menu_id,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memperbarui transaksi.");
      }
      showToast(data.message || "Transaksi berhasil diperbarui.", "success");
      setEditTx(null);
      setEditForm(null);
      await loadTransactions();
    } catch (err) {
      showToast(err.message || "Gagal memperbarui transaksi.", "error");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/transactions/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menghapus transaksi.");
      }
      setTransactions((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      showToast(
        `Transaksi ${deleteTarget.transaction_code} berhasil dihapus.`,
        "success"
      );
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.message || "Gagal menghapus transaksi.", "error");
    } finally {
      setDeleting(false);
    }
  }

  const filteredSummaryTotal = useMemo(() => {
    return transactions.reduce(
      (sum, tx) => sum + (Number(tx.total_amount) || 0),
      0
    );
  }, [transactions]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-3xl border border-[#E6E1D6] bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-[#173D32]">
            Riwayat Transaksi Penjualan
          </h2>
          <p className="mt-1 text-xs text-[#26352D]/70 sm:text-sm">
            Cari, filter berdasarkan tanggal/kanal/pembayaran, tinjau detail,
            edit, atau hapus catatan transaksi.
          </p>
        </div>

        <Link
          href="/transaksi"
          className="inline-flex w-fit items-center gap-2 rounded-2xl bg-[#287A46] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1f6137]"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Transaksi Baru</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="card-surface space-y-3 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#26352D]/45" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari ID transaksi, nama menu, atau catatan..."
              className="w-full rounded-xl border border-[#E6E1D6] bg-[#F7F5EF]/50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#287A46] focus:bg-white focus:ring-2 focus:ring-[#287A46]/15"
            />
          </div>

          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Tanggal mulai"
            className="rounded-xl border border-[#E6E1D6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#287A46]"
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="Tanggal selesai"
            className="rounded-xl border border-[#E6E1D6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#287A46]"
          />

          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            aria-label="Filter kanal pesanan"
            className="rounded-xl border border-[#E6E1D6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#287A46]"
          >
            <option value="">Semua Kanal</option>
            {ORDER_CHANNELS.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              aria-label="Filter metode pembayaran"
              className="rounded-xl border border-[#E6E1D6] bg-white px-3 py-2 text-sm outline-none focus:border-[#287A46]"
            >
              <option value="">Semua Pembayaran</option>
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>

            {(search ||
              startDate ||
              endDate ||
              channelFilter ||
              paymentFilter) && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E1D6] bg-[#F7F5EF] px-3 py-2 text-xs font-semibold text-[#173D32] hover:bg-[#ebe6da]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Filter</span>
              </button>
            )}
          </div>

          <div className="rounded-full bg-[#EAF4EE] px-3.5 py-1 text-xs font-medium text-[#173D32]">
            Menampilkan <strong>{transactions.length}</strong> transaksi • Total:{" "}
            <strong className="text-[#287A46]">
              {formatRupiah(filteredSummaryTotal)}
            </strong>
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <HistorySkeleton />
      ) : errorMsg ? (
        <div className="card-surface flex flex-col items-center justify-center gap-3 p-10 text-center">
          <p className="text-sm font-semibold text-red-600">{errorMsg}</p>
          <button
            type="button"
            onClick={loadTransactions}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E6E1D6] bg-white px-4 py-2 text-sm font-semibold text-[#173D32] hover:bg-[#F7F5EF]"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Coba Lagi</span>
          </button>
        </div>
      ) : transactions.length === 0 ? (
        <div className="card-surface flex flex-col items-center justify-center gap-2.5 py-16 text-center">
          <WarungMascot mood="idle" size="md" speech="Belum ada nota" />
          <p className="text-sm font-bold text-[#173D32]">
            Belum ada data transaksi
          </p>
          <p className="text-xs text-[#26352D]/65">
            Catat transaksi baru melalui halaman Kasir atau sesuaikan filter.
          </p>
        </div>
      ) : (
        <div className="card-surface overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E6E1D6] bg-[#F7F5EF] text-[11px] font-bold uppercase tracking-wider text-[#26352D]/65">
                <tr>
                  <th className="px-4 py-3.5">ID Transaksi</th>
                  <th className="px-4 py-3.5">Tanggal</th>
                  <th className="px-4 py-3.5">Kanal Pesanan</th>
                  <th className="px-4 py-3.5">Detail Pesanan</th>
                  <th className="px-4 py-3.5">Pembayaran</th>
                  <th className="px-4 py-3.5">Total</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E1D6]">
                {transactions.map((tx) => {
                  const itemsSummary = (tx.transaction_items || [])
                    .map((i) => `${i.menu_name_snapshot} (${i.quantity}x)`)
                    .join(", ");

                  return (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-[#F7F5EF]/55"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold text-[#173D32]">
                        {tx.transaction_code}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#26352D]/75">
                        {formatDateTime(tx.transaction_at)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`sticker-badge inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            CHANNEL_BADGE_STYLES[tx.order_channel] ||
                            "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          {tx.order_channel}
                        </span>
                      </td>
                      <td className="max-w-xs px-4 py-3.5">
                        <p className="line-clamp-2 text-xs font-medium text-[#26352D]">
                          {itemsSummary || "-"}
                        </p>
                        {tx.notes && (
                          <p className="mt-0.5 truncate text-[11px] italic text-[#26352D]/55">
                            Catatan: {tx.notes}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`sticker-badge inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                            PAYMENT_BADGE_STYLES[tx.payment_method] ||
                            "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          {tx.payment_method}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-extrabold tabular-nums text-[#287A46]">
                        {formatRupiah(tx.total_amount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailTx(tx)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#E6E1D6] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#173D32] hover:bg-[#F7F5EF]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Detail</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(tx)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#E6E1D6] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#173D32] hover:bg-[#F7F5EF]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(tx)}
                            className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-[#E6E1D6] lg:hidden">
            {transactions.map((tx) => (
              <div key={tx.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-[#173D32]">
                      {tx.transaction_code}
                    </p>
                    <p className="text-xs text-[#26352D]/65">
                      {formatDateTime(tx.transaction_at)}
                    </p>
                  </div>
                  <p className="text-sm font-extrabold tabular-nums text-[#287A46]">
                    {formatRupiah(tx.total_amount)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      CHANNEL_BADGE_STYLES[tx.order_channel] || ""
                    }`}
                  >
                    {tx.order_channel}
                  </span>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      PAYMENT_BADGE_STYLES[tx.payment_method] || ""
                    }`}
                  >
                    {tx.payment_method}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[#26352D]/80">
                  {(tx.transaction_items || [])
                    .map((i) => `${i.menu_name_snapshot} (${i.quantity}x)`)
                    .join(", ")}
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setDetailTx(tx)}
                    className="rounded-xl border border-[#E6E1D6] bg-white px-3 py-1.5 text-xs font-semibold text-[#173D32]"
                  >
                    Detail
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(tx)}
                    className="rounded-xl border border-[#E6E1D6] bg-white px-3 py-1.5 text-xs font-semibold text-[#173D32]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(tx)}
                    className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#173D32]/45 p-4 backdrop-blur-[2px]">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E6E1D6] bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E6E1D6] pb-3">
              <div>
                <p className="font-mono text-xs font-bold text-[#287A46]">
                  {detailTx.transaction_code}
                </p>
                <h3 className="text-lg font-extrabold text-[#173D32]">
                  Detail Transaksi
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailTx(null)}
                className="rounded-xl p-1.5 text-[#26352D]/50 hover:bg-[#F7F5EF]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-3 rounded-2xl bg-[#F7F5EF] p-4 text-xs">
              <div>
                <p className="text-[#26352D]/60">Tanggal &amp; Waktu</p>
                <p className="mt-0.5 font-bold text-[#173D32]">
                  {formatDateTime(detailTx.transaction_at)}
                </p>
              </div>
              <div>
                <p className="text-[#26352D]/60">Kanal Pesanan</p>
                <p className="mt-0.5 font-bold text-[#173D32]">
                  {detailTx.order_channel}
                </p>
              </div>
              <div>
                <p className="text-[#26352D]/60">Metode Pembayaran</p>
                <p className="mt-0.5 font-bold text-[#173D32]">
                  {detailTx.payment_method}
                </p>
              </div>
              <div>
                <p className="text-[#26352D]/60">Total Transaksi</p>
                <p className="mt-0.5 font-extrabold text-[#287A46]">
                  {formatRupiah(detailTx.total_amount)}
                </p>
              </div>
              {detailTx.notes && (
                <div className="col-span-2">
                  <p className="text-[#26352D]/60">Catatan</p>
                  <p className="mt-0.5 text-[#173D32]">{detailTx.notes}</p>
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#E6E1D6]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5EF] text-[#26352D]/70">
                  <tr>
                    <th className="px-3.5 py-2.5">Menu</th>
                    <th className="px-3.5 py-2.5 text-right">Harga</th>
                    <th className="px-3.5 py-2.5 text-center">Qty</th>
                    <th className="px-3.5 py-2.5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E1D6]">
                  {(detailTx.transaction_items || []).map((item) => (
                    <tr key={item.id}>
                      <td className="px-3.5 py-2.5 font-semibold text-[#173D32]">
                        {item.menu_name_snapshot}
                      </td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums text-[#26352D]/75">
                        {formatRupiah(item.unit_price_snapshot)}
                      </td>
                      <td className="px-3.5 py-2.5 text-center font-bold">
                        {item.quantity}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-bold tabular-nums text-[#287A46]">
                        {formatRupiah(item.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailTx(null)}
                className="rounded-xl bg-[#173D32] px-5 py-2 text-sm font-semibold text-white hover:bg-[#123128]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editTx && editForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#173D32]/45 p-4 backdrop-blur-[2px]">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#E6E1D6] bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E6E1D6] pb-3">
              <div>
                <p className="font-mono text-xs font-bold text-[#287A46]">
                  {editTx.transaction_code}
                </p>
                <h3 className="text-lg font-extrabold text-[#173D32]">
                  Edit Transaksi
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditTx(null);
                  setEditForm(null);
                }}
                className="rounded-xl p-1.5 text-[#26352D]/50 hover:bg-[#F7F5EF]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#26352D]/70">
                    Kanal Pesanan
                  </label>
                  <select
                    value={editForm.order_channel}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        order_channel: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#E6E1D6] bg-white px-3 py-2 text-sm outline-none focus:border-[#287A46]"
                  >
                    {ORDER_CHANNELS.map((ch) => (
                      <option key={ch} value={ch}>
                        {ch}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#26352D]/70">
                    Metode Pembayaran
                  </label>
                  <select
                    value={editForm.payment_method}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        payment_method: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#E6E1D6] bg-white px-3 py-2 text-sm outline-none focus:border-[#287A46]"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#26352D]/70">
                    Waktu Transaksi (WIB)
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={editForm.transaction_at_input}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        transaction_at_input: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#E6E1D6] px-3 py-2 text-sm outline-none focus:border-[#287A46]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#26352D]/70">
                  Catatan
                </label>
                <input
                  type="text"
                  value={editForm.notes}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="Catatan tambahan..."
                  className="w-full rounded-xl border border-[#E6E1D6] px-3 py-2 text-sm outline-none focus:border-[#287A46]"
                />
              </div>

              <div className="space-y-2.5 rounded-2xl border border-[#E6E1D6] bg-[#F7F5EF] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#173D32]">
                    Daftar Item Pesanan
                  </p>
                  <p className="text-[11px] text-[#26352D]/65">
                    Harga item lama tetap mengikuti snapshot historis.
                  </p>
                </div>

                {editForm.items.length === 0 ? (
                  <p className="py-3 text-center text-xs font-semibold text-red-600">
                    Minimal harus ada 1 item pesanan.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {editForm.items.map((item, idx) => (
                      <div
                        key={`${item.item_id || item.menu_id}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E1D6] bg-white px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-[#173D32]">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[#26352D]/65">
                            {formatRupiah(item.unit_price)} / porsi
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center rounded-lg border border-[#E6E1D6]">
                            <button
                              type="button"
                              onClick={() =>
                                updateEditItemQty(idx, item.quantity - 1)
                              }
                              className="p-1 text-[#173D32] hover:bg-[#F7F5EF]"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-8 text-center text-xs font-bold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateEditItemQty(idx, item.quantity + 1)
                              }
                              className="p-1 text-[#173D32] hover:bg-[#F7F5EF]"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <span className="w-20 text-right text-xs font-bold tabular-nums text-[#287A46]">
                            {formatRupiah(item.unit_price * item.quantity)}
                          </span>

                          <button
                            type="button"
                            onClick={() => updateEditItemQty(idx, 0)}
                            className="rounded-lg p-1 text-[#26352D]/45 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {menus.length > 0 && (
                  <div className="flex gap-2 pt-2">
                    <select
                      value={selectedAddMenuId}
                      onChange={(e) => setSelectedAddMenuId(e.target.value)}
                      className="flex-1 rounded-xl border border-[#E6E1D6] bg-white px-3 py-2 text-xs outline-none focus:border-[#287A46]"
                    >
                      {menus.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({formatRupiah(m.price)})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleAddMenuToEdit}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#EAF4EE] px-3 py-2 text-xs font-bold text-[#173D32] hover:bg-[#d8ecdf]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Tambah Item</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-3 border-t border-[#E6E1D6] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs text-[#26352D]/65">Total Baru</p>
                  <p className="text-lg font-extrabold text-[#287A46]">
                    {formatRupiah(editTotal)}
                  </p>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditTx(null);
                      setEditForm(null);
                    }}
                    disabled={savingEdit}
                    className="rounded-xl border border-[#E6E1D6] px-4 py-2 text-sm font-semibold text-[#26352D] hover:bg-[#F7F5EF]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit || editForm.items.length === 0}
                    className="rounded-xl bg-[#287A46] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1f6137] disabled:opacity-50"
                  >
                    {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Transaksi?"
        description={`Transaksi ${deleteTarget?.transaction_code} senilai ${formatRupiah(
          deleteTarget?.total_amount || 0
        )} akan dihapus permanen dan langsung memperbarui dashboard serta laporan penjualan.`}
        confirmLabel="Hapus Transaksi"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
