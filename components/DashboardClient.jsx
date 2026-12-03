"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  Banknote,
  CalendarDays,
  CalendarRange,
  Info,
  PlusCircle,
  QrCode,
  Receipt,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatLongDate,
  formatRupiah,
  getJakartaDateKey,
  getJakartaGreeting,
} from "@/lib/format";
import MenuIllustration from "./MenuIllustration";
import WarungMascot from "./WarungMascot";

const PERIOD_OPTIONS = [
  { id: "today", label: "Hari Ini" },
  { id: "7days", label: "7 Hari Terakhir" },
  { id: "month", label: "Bulan Ini" },
  { id: "all", label: "Semua Waktu" },
  { id: "custom", label: "Rentang Khusus" },
];

const PAYMENT_COLORS = {
  Cash: "#287A46",
  QRIS: "#D88955",
};

function RupiahTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-[#E6E1D6] bg-white px-3.5 py-2.5 text-xs shadow-lg">
      {label && <p className="mb-1 font-bold text-[#173D32]">{label}</p>}
      {payload.map((entry) => (
        <p key={entry.name} className="font-semibold text-[#287A46]">
          {entry.name}: {formatRupiah(entry.value)}
        </p>
      ))}
    </div>
  );
}

function TrendBadge({ pct, suffix }) {
  if (pct === null || pct === undefined) return null;
  const positive = pct >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${
        positive
          ? "bg-[#EAF4EE] text-[#287A46]"
          : "bg-[#FDF1E8] text-[#B85D2B]"
      }`}
    >
      {positive ? (
        <ArrowUpRight className="h-3 w-3" />
      ) : (
        <ArrowDownRight className="h-3 w-3" />
      )}
      {positive ? `+${pct}%` : `${pct}%`} {suffix}
    </span>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="card-surface flex items-center gap-3.5 px-5 py-3.5">
        <WarungMascot mood="thinking" size="xs" />
        <p className="text-xs font-semibold text-[#173D32]/80">
          Menyiapkan ringkasan pemasukan Warung Uleg...
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="card-surface animate-pulse p-5">
            <div className="flex justify-between">
              <div className="h-3.5 w-28 rounded bg-[#E6E1D6]" />
              <div className="h-10 w-10 rounded-xl bg-[#E6E1D6]" />
            </div>
            <div className="mt-4 h-7 w-36 rounded bg-[#E6E1D6]" />
            <div className="mt-2 h-3 w-24 rounded bg-[#F0ECE1]" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card-surface h-80 animate-pulse p-5 lg:col-span-8" />
        <div className="card-surface h-80 animate-pulse p-5 lg:col-span-4" />
      </div>
    </div>
  );
}

export default function DashboardClient({ adminName = "Bu Watik" }) {
  const todayKey = getJakartaDateKey();
  const [period, setPeriod] = useState("month");
  const [customStart, setCustomStart] = useState(todayKey);
  const [customEnd, setCustomEnd] = useState(todayKey);

  const [data, setData] = useState(null);
  const [menuStatus, setMenuStatus] = useState({ total: null, unavailable: 0 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const greeting = getJakartaGreeting();
  const currentDateLabel = formatLongDate();

  const loadAnalytics = useCallback(async () => {
    if (
      period === "custom" &&
      (!customStart || !customEnd || customStart > customEnd)
    ) {
      return;
    }

    setLoading(true);
    setErrorMsg("");
    try {
      const params = new URLSearchParams({ period });
      if (period === "custom") {
        params.set("startDate", customStart);
        params.set("endDate", customEnd);
      }
      const [analyticsRes, menusRes] = await Promise.all([
        fetch(`/api/analytics?${params.toString()}`, { cache: "no-store" }),
        fetch("/api/menus", { cache: "no-store" }),
      ]);
      const json = await analyticsRes.json();
      if (!analyticsRes.ok) {
        throw new Error(json.error || "Gagal memuat data dashboard.");
      }
      setData(json);

      if (menusRes.ok) {
        const menusJson = await menusRes.json();
        const menuList = menusJson.menus || [];
        setMenuStatus({
          total: menuList.length,
          unavailable: menuList.filter((m) => !m.is_available).length,
        });
      }
    } catch (err) {
      setErrorMsg(err.message || "Gagal memuat data dashboard.");
    } finally {
      setLoading(false);
    }
  }, [period, customStart, customEnd]);

  useEffect(() => {
    if (
      period === "custom" &&
      (!customStart || !customEnd || customStart > customEnd)
    ) {
      return;
    }

    let active = true;
    const params = new URLSearchParams({ period });
    if (period === "custom") {
      params.set("startDate", customStart);
      params.set("endDate", customEnd);
    }

    (async () => {
      try {
        const [analyticsRes, menusRes] = await Promise.all([
          fetch(`/api/analytics?${params.toString()}`, { cache: "no-store" }),
          fetch("/api/menus", { cache: "no-store" }),
        ]);
        const json = await analyticsRes.json();
        if (!active) return;
        if (!analyticsRes.ok) {
          throw new Error(json.error || "Gagal memuat data dashboard.");
        }
        setData(json);
        setErrorMsg("");

        if (menusRes.ok) {
          const menusJson = await menusRes.json();
          if (active) {
            const menuList = menusJson.menus || [];
            setMenuStatus({
              total: menuList.length,
              unavailable: menuList.filter((m) => !m.is_available).length,
            });
          }
        }
      } catch (err) {
        if (active) setErrorMsg(err.message || "Gagal memuat data dashboard.");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [period, customStart, customEnd]);

  const kpis = data?.kpis;
  const dailySeries = data?.charts?.dailySeries || [];
  const monthlySeries = data?.charts?.monthlySeries || [];
  const paymentComparison = data?.charts?.paymentComparison || [];
  const topMenus = data?.recaps?.topMenus || [];
  const maxMenuQty = topMenus.length > 0 ? topMenus[0].quantity : 1;

  const hasPaymentData = paymentComparison.some((p) => p.value > 0);
  const totalPaymentValue = (kpis?.cashIncome || 0) + (kpis?.qrisIncome || 0);
  const cashPct =
    totalPaymentValue > 0
      ? Math.round(((kpis?.cashIncome || 0) / totalPaymentValue) * 100)
      : 0;
  const qrisPct = totalPaymentValue > 0 ? 100 - cashPct : 0;

  return (
    <div className="space-y-6">
      {/* Hero Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#173D32] via-[#1C4A3D] to-[#287A46] p-6 text-white shadow-lg sm:p-7">
        <div
          className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-white/10 blur-xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-14 right-24 h-40 w-40 rounded-full bg-[#D88955]/25 blur-xl"
          aria-hidden="true"
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="w-fit shrink-0 self-start rounded-2xl border border-white/15 bg-white/10 p-2 shadow-inner backdrop-blur-xs sm:self-auto sm:rounded-3xl sm:p-2.5">
              <WarungMascot
                mood={
                  loading
                    ? "thinking"
                    : (kpis?.todayTransactionsCount || 0) > 0
                      ? "happy"
                      : "idle"
                }
                size="md"
              />
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="sticker-badge inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-100 ring-1 ring-white/15">
                  <CalendarDays className="h-3.5 w-3.5 text-[#D88955]" />
                  <span>{currentDateLabel}</span>
                </div>
                <span className="sticker-badge inline-flex items-center gap-1 rounded-full bg-[#D88955]/25 px-2.5 py-0.5 text-[11px] font-bold text-[#FCE8D5] ring-1 ring-[#D88955]/40">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F7B988]" />
                  Pantauan Harian
                </span>
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {greeting}, {adminName}!
              </h2>
              <p className="max-w-xl text-xs leading-relaxed text-emerald-100/85 sm:text-sm">
                Pantau pemasukan harian, performa pembayaran Cash &amp; QRIS, dan
                menu favorit pelanggan Warung Uleg Bu Watik secara langsung.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/transaksi"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#D88955] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#c57845] hover:shadow-lg active:scale-[0.98]"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Catat Transaksi</span>
            </Link>
            <Link
              href="/laporan"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white backdrop-blur-xs transition hover:-translate-y-0.5 hover:bg-white/20"
            >
              <span>Lihat Laporan</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Contextual Notifications */}
      {!loading && menuStatus.total === 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#F0CBB0] bg-[#FDF1E8] p-4 text-sm text-[#9C4E22] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#D88955]" />
            <div>
              <p className="font-bold">Data menu di Supabase masih kosong</p>
              <p className="mt-0.5 text-xs leading-relaxed">
                Jalankan file <code>supabase/seed.sql</code> di Supabase SQL
                Editor untuk mengisi 5 kategori &amp; 16 menu awal, atau tambahkan
                menu di halaman Data Menu.
              </p>
            </div>
          </div>
          <Link
            href="/menu"
            className="w-fit shrink-0 rounded-xl bg-[#D88955] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#c57845]"
          >
            Buka Data Menu
          </Link>
        </div>
      )}

      {!loading && menuStatus.total > 0 && menuStatus.unavailable > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6E1D6] bg-white px-4 py-3 text-xs text-[#26352D]">
          <div className="flex items-center gap-2.5">
            <Info className="h-4 w-4 shrink-0 text-[#D88955]" />
            <span>
              Terdapat <strong>{menuStatus.unavailable} menu</strong> berstatus{" "}
              <em>Tidak Tersedia</em> saat ini.
            </span>
          </div>
          <Link
            href="/menu"
            className="font-bold text-[#287A46] hover:underline"
          >
            Kelola Menu
          </Link>
        </div>
      )}

      {/* Period Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#E6E1D6] bg-white p-1.5 shadow-xs">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-150 ${
                period === opt.id
                  ? "bg-gradient-to-r from-[#173D32] to-[#235847] text-white shadow-sm"
                  : "text-[#26352D] hover:-translate-y-0.5 hover:bg-[#F7F5EF]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {data?.range?.startDate && (
          <p className="text-xs font-medium text-[#26352D]/70">
            Periode aktif:{" "}
            <span className="font-bold text-[#173D32]">
              {data.range.startDate}
            </span>{" "}
            s/d{" "}
            <span className="font-bold text-[#173D32]">
              {data.range.endDate}
            </span>
          </p>
        )}
      </div>

      {period === "custom" && (
        <div className="card-surface flex flex-wrap items-center gap-3 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#173D32]">
            <CalendarRange className="h-4 w-4 text-[#287A46]" />
            <span>Pilih Rentang Tanggal:</span>
          </div>
          <input
            type="date"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="rounded-xl border border-[#E6E1D6] bg-white px-3 py-1.5 text-sm outline-none focus:border-[#287A46]"
          />
          <span className="text-xs text-[#26352D]/60">s/d</span>
          <input
            type="date"
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="rounded-xl border border-[#E6E1D6] bg-white px-3 py-1.5 text-sm outline-none focus:border-[#287A46]"
          />
          {customStart > customEnd && (
            <span className="text-xs font-semibold text-red-600">
              Tanggal awal tidak boleh melebihi tanggal akhir.
            </span>
          )}
        </div>
      )}

      {loading ? (
        <DashboardSkeleton />
      ) : errorMsg ? (
        <div className="card-surface flex flex-col items-center justify-center gap-3 p-12 text-center">
          <p className="text-sm font-semibold text-red-600">{errorMsg}</p>
          <button
            type="button"
            onClick={loadAnalytics}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E6E1D6] bg-white px-4 py-2 text-sm font-semibold text-[#173D32] hover:bg-[#F7F5EF]"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Muat Ulang</span>
          </button>
        </div>
      ) : (
        <>
          {/* 6 KPI Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {/* Pemasukan Hari Ini */}
            <div className="card-surface card-surface-hover p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#26352D]/60">
                    Pemasukan Hari Ini
                  </p>
                  <p className="mt-2.5 text-2xl font-extrabold tabular-nums text-[#173D32]">
                    {formatRupiah(kpis?.todayIncome || 0)}
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF4EE] text-[#287A46]">
                  <Wallet className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#26352D]/70">
                  {kpis?.todayTransactionsCount || 0} transaksi hari ini
                </span>
                <TrendBadge
                  pct={kpis?.todayVsYesterdayPct}
                  suffix="vs kemarin"
                />
              </div>
            </div>

            {/* Pemasukan Bulan Ini */}
            <div className="card-surface card-surface-hover p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#26352D]/60">
                    Pemasukan Bulan Ini
                  </p>
                  <p className="mt-2.5 text-2xl font-extrabold tabular-nums text-[#287A46]">
                    {formatRupiah(kpis?.monthIncome || 0)}
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF4EE] text-[#173D32]">
                  <TrendingUp className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#26352D]/70">
                  Akumulasi bulan berjalan
                </span>
                <TrendBadge
                  pct={kpis?.monthVsLastMonthPct}
                  suffix="vs bulan lalu"
                />
              </div>
            </div>

            {/* Jumlah Transaksi */}
            <div className="card-surface card-surface-hover p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#26352D]/60">
                    Jumlah Transaksi
                  </p>
                  <p className="mt-2.5 text-2xl font-extrabold tabular-nums text-[#173D32]">
                    {kpis?.totalTransactionsCount || 0}{" "}
                    <span className="text-sm font-semibold text-[#26352D]/60">
                      nota
                    </span>
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F7F5EF] text-[#173D32] ring-1 ring-[#E6E1D6]">
                  <Receipt className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-[#26352D]/70">
                <span>Periode terpilih</span>
                <span className="font-semibold text-[#287A46]">
                  Hari ini: {kpis?.todayTransactionsCount || 0} nota
                </span>
              </div>
            </div>

            {/* Pemasukan Cash */}
            <div className="card-surface card-surface-hover p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#26352D]/60">
                    Pemasukan Cash
                  </p>
                  <p className="mt-2.5 text-2xl font-extrabold tabular-nums text-[#173D32]">
                    {formatRupiah(kpis?.cashIncome || 0)}
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF4EE] text-[#287A46]">
                  <Banknote className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-[#26352D]/70">
                <span>{kpis?.cashCount || 0} transaksi tunai</span>
                {totalPaymentValue > 0 && (
                  <span className="rounded-full bg-[#EAF4EE] px-2 py-0.5 font-bold text-[#287A46]">
                    {cashPct}%
                  </span>
                )}
              </div>
            </div>

            {/* Pemasukan QRIS */}
            <div className="card-surface card-surface-hover p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#26352D]/60">
                    Pemasukan QRIS
                  </p>
                  <p className="mt-2.5 text-2xl font-extrabold tabular-nums text-[#173D32]">
                    {formatRupiah(kpis?.qrisIncome || 0)}
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FDF1E8] text-[#D88955]">
                  <QrCode className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-[#26352D]/70">
                <span>{kpis?.qrisCount || 0} transaksi QRIS</span>
                {totalPaymentValue > 0 && (
                  <span className="rounded-full bg-[#FDF1E8] px-2 py-0.5 font-bold text-[#B85D2B]">
                    {qrisPct}%
                  </span>
                )}
              </div>
            </div>

            {/* Menu Terlaris */}
            <div className="card-surface card-surface-hover p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#26352D]/60">
                    Menu Terlaris
                  </p>
                  {kpis?.topMenu ? (
                    <p className="mt-2.5 truncate text-lg font-extrabold text-[#173D32]">
                      {kpis.topMenu.name}
                    </p>
                  ) : (
                    <p className="mt-2.5 text-lg font-bold text-[#26352D]/45">
                      Belum ada transaksi
                    </p>
                  )}
                </div>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FDF1E8] text-[#D88955]">
                  <Award className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 text-xs">
                {kpis?.topMenu ? (
                  <span className="font-bold text-[#287A46]">
                    {kpis.topMenu.quantity} porsi terjual •{" "}
                    {formatRupiah(kpis.topMenu.totalIncome)}
                  </span>
                ) : (
                  <span className="text-[#26352D]/55">
                    Catat pesanan pertama untuk melihat peringkat menu
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Empty State if zero transactions across selected period */}
          {(kpis?.totalTransactionsCount || 0) === 0 && (
            <div className="card-surface flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <WarungMascot
                mood="idle"
                size="md"
                speech="Siap mencatat transaksi!"
              />
              <h3 className="text-base font-bold text-[#173D32]">
                Belum Ada Catatan Transaksi pada Periode Ini
              </h3>
              <p className="max-w-md text-xs leading-relaxed text-[#26352D]/70 sm:text-sm">
                Seluruh angka pemasukan dan grafik akan terisi otomatis secara
                real-time begitu transaksi penjualan dicatat melalui kasir.
              </p>
              <Link
                href="/transaksi"
                className="mt-1 inline-flex items-center gap-2 rounded-xl bg-[#287A46] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1f6137]"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Mulai Catat Transaksi</span>
              </Link>
            </div>
          )}

          {/* Charts Row 1 */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Daily Income Chart */}
            <div className="card-surface p-6 lg:col-span-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#173D32]">
                    Grafik Pemasukan Harian
                  </h3>
                  <p className="text-xs text-[#26352D]/65">
                    Tren total pemasukan penjualan per hari pada periode terpilih
                  </p>
                </div>
                <span className="rounded-full bg-[#EAF4EE] px-3.5 py-1 text-xs font-bold text-[#287A46]">
                  Total: {formatRupiah(kpis?.totalIncome || 0)}
                </span>
              </div>

              {dailySeries.length === 0 ? (
                <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-[#E6E1D6] bg-[#F7F5EF]/60 text-xs font-medium text-[#26352D]/60">
                  Belum ada data harian untuk ditampilkan.
                </div>
              ) : (
                <div className="h-72 w-full">
                  {mounted && (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={dailySeries}
                        margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="forestIncomeGrad"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="#287A46"
                              stopOpacity={0.32}
                            />
                            <stop
                              offset="95%"
                              stopColor="#287A46"
                              stopOpacity={0.02}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E6E1D6" />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: "#57655E" }}
                        />
                        <YAxis
                          tickFormatter={(val) =>
                            val >= 1000 ? `${Math.round(val / 1000)}rb` : val
                          }
                          tick={{ fontSize: 11, fill: "#57655E" }}
                          width={56}
                        />
                        <Tooltip content={<RupiahTooltip />} />
                        <Area
                          type="monotone"
                          dataKey="totalIncome"
                          name="Pemasukan"
                          stroke="#173D32"
                          strokeWidth={2.5}
                          fill="url(#forestIncomeGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              )}
            </div>

            {/* Cash vs QRIS Comparison */}
            <div className="card-surface p-6 lg:col-span-4">
              <div className="mb-5">
                <h3 className="text-base font-bold text-[#173D32]">
                  Perbandingan Cash &amp; QRIS
                </h3>
                <p className="text-xs text-[#26352D]/65">
                  Komposisi pemasukan berdasarkan metode pembayaran
                </p>
              </div>

              {!hasPaymentData ? (
                <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-[#E6E1D6] bg-[#F7F5EF]/60 text-xs font-medium text-[#26352D]/60">
                  Belum ada data Cash maupun QRIS.
                </div>
              ) : (
                <div className="h-72 w-full">
                  {mounted && (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={paymentComparison}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="45%"
                          innerRadius={54}
                          outerRadius={84}
                          paddingAngle={4}
                        >
                          {paymentComparison.map((entry) => (
                            <Cell
                              key={entry.name}
                              fill={PAYMENT_COLORS[entry.name] || "#287A46"}
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<RupiahTooltip />} />
                        <Legend verticalAlign="bottom" height={36} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Monthly Income Chart */}
            <div className="card-surface p-6 lg:col-span-7">
              <div className="mb-5">
                <h3 className="text-base font-bold text-[#173D32]">
                  Grafik Pemasukan Bulanan
                </h3>
                <p className="text-xs text-[#26352D]/65">
                  Perbandingan omzet antarbulan sepanjang pencatatan
                </p>
              </div>

              {monthlySeries.length === 0 ? (
                <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-[#E6E1D6] bg-[#F7F5EF]/60 text-xs font-medium text-[#26352D]/60">
                  Belum ada transaksi bulanan yang tercatat.
                </div>
              ) : (
                <div className="h-72 w-full">
                  {mounted && (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={monthlySeries}
                        margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E6E1D6" />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: "#57655E" }}
                        />
                        <YAxis
                          tickFormatter={(val) =>
                            val >= 1000 ? `${Math.round(val / 1000)}rb` : val
                          }
                          tick={{ fontSize: 11, fill: "#57655E" }}
                          width={56}
                        />
                        <Tooltip content={<RupiahTooltip />} />
                        <Bar
                          dataKey="totalIncome"
                          name="Pemasukan"
                          fill="#287A46"
                          radius={[8, 8, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              )}
            </div>

            {/* Top Selling Menus Leaderboard */}
            <div className="card-surface p-6 lg:col-span-5">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#173D32]">
                    Peringkat Menu Terlaris
                  </h3>
                  <p className="text-xs text-[#26352D]/65">
                    Menu paling banyak dipesan pada periode ini
                  </p>
                </div>
                <Link
                  href="/laporan"
                  className="text-xs font-bold text-[#287A46] hover:underline"
                >
                  Detail →
                </Link>
              </div>

              {topMenus.length === 0 ? (
                <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-[#E6E1D6] bg-[#F7F5EF]/60 text-xs font-medium text-[#26352D]/60">
                  Belum ada data penjualan menu.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {topMenus.map((item, idx) => {
                    const widthPct = Math.max(
                      8,
                      Math.round((item.quantity / maxMenuQty) * 100)
                    );
                    return (
                      <div key={item.name} className="flex items-center gap-3">
                        <MenuIllustration name={item.name} compact />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="truncate font-bold text-[#173D32]">
                              #{idx + 1} {item.name}
                            </span>
                            <span className="shrink-0 font-bold text-[#287A46]">
                              {item.quantity}x
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F7F5EF]">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  idx === 0 ? "bg-[#D88955]" : "bg-[#287A46]"
                                }`}
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                            <span className="shrink-0 text-[11px] font-semibold tabular-nums text-[#26352D]/70">
                              {formatRupiah(item.totalIncome)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
