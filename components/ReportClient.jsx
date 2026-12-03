"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  Award,
  Banknote,
  CalendarRange,
  Download,
  Printer,
  QrCode,
  Receipt,
  RefreshCw,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDateTime, formatRupiah, getJakartaDateKey } from "@/lib/format";
import { escapeCsvCell } from "@/lib/validators";
import { useToast } from "./ToastProvider";
import WarungMascot from "./WarungMascot";

const REPORT_FILTERS = [
  { id: "today", label: "Hari Ini" },
  { id: "week", label: "Minggu Ini" },
  { id: "month", label: "Bulan Ini" },
  { id: "custom", label: "Rentang Tanggal Khusus" },
];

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

function ReportSkeleton() {
  return (
    <div className="space-y-6">
      <div className="card-surface flex items-center gap-3 px-5 py-3.5">
        <WarungMascot mood="thinking" size="xs" />
        <p className="text-xs font-semibold text-[#173D32]/75">
          Menghitung rekap laporan penjualan...
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="card-surface h-24 animate-pulse p-4" />
        ))}
      </div>
      <div className="card-surface h-72 animate-pulse p-5" />
    </div>
  );
}

export default function ReportClient() {
  const { showToast } = useToast();
  const todayKey = getJakartaDateKey();

  const [period, setPeriod] = useState("month");
  const [customStart, setCustomStart] = useState(todayKey);
  const [customEnd, setCustomEnd] = useState(todayKey);

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const mounted = useSyncExternalStore(
    () => () => { },
    () => true,
    () => false
  );

  const loadReport = useCallback(async () => {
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
      const res = await fetch(`/api/analytics?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal memuat laporan penjualan.");
      }
      setReport(json);
    } catch (err) {
      setErrorMsg(err.message || "Gagal memuat laporan penjualan.");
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
        const res = await fetch(`/api/analytics?${params.toString()}`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          throw new Error(json.error || "Gagal memuat laporan penjualan.");
        }
        setReport(json);
        setErrorMsg("");
      } catch (err) {
        if (active) {
          setErrorMsg(err.message || "Gagal memuat laporan penjualan.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [period, customStart, customEnd]);

  function handleExportCsv() {
    if (!report) return;

    const kpis = report.kpis;
    const dailyRecap = report.recaps?.dailyRecap || [];
    const menuSales = report.recaps?.menuSales || [];
    const channelSales = report.recaps?.channelSales || [];

    const lines = [
      ["LAPORAN PENJUALAN WARUNG ULEG BU WATIK"],
      [
        "Periode",
        `${report.range?.startDate || "-"} s/d ${report.range?.endDate || "-"}`,
      ],
      ["Total Pemasukan", kpis.totalIncome],
      ["Jumlah Transaksi", kpis.totalTransactionsCount],
      ["Pemasukan Cash", kpis.cashIncome],
      ["Pemasukan QRIS", kpis.qrisIncome],
      [
        "Menu Terlaris",
        kpis.topMenu ? `${kpis.topMenu.name} (${kpis.topMenu.quantity}x)` : "-",
      ],
      [],
      ["REKAP PENJUALAN PER TANGGAL"],
      ["Tanggal", "Jumlah Transaksi", "Cash", "QRIS", "Total Pemasukan"],
      ...dailyRecap.map((row) => [
        row.dateKey,
        row.transactionCount,
        row.cashIncome,
        row.qrisIncome,
        row.totalIncome,
      ]),
      [],
      ["PENJUALAN BERDASARKAN KANAL PESANAN"],
      ["Kanal Pesanan", "Jumlah Transaksi", "Total Pemasukan"],
      ...channelSales.map((row) => [
        row.channel,
        row.transactionCount,
        row.totalIncome,
      ]),
      [],
      ["REKAP PENJUALAN PER MENU"],
      ["Nama Menu", "Jumlah Terjual", "Total Pemasukan"],
      ...menuSales.map((row) => [row.name, row.quantity, row.totalIncome]),
    ];

    const csvContent =
      "\uFEFF" +
      lines
        .map((cols) => cols.map((cell) => escapeCsvCell(cell)).join(","))
        .join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-warung-uleg-${report.range?.startDate || todayKey
      }.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast("File CSV laporan penjualan berhasil diunduh.", "success");
  }

  function handlePrint() {
    window.print();
  }

  const kpis = report?.kpis;
  const dailySeries = report?.charts?.dailySeries || [];
  const dailyRecap = report?.recaps?.dailyRecap || [];
  const menuSales = report?.recaps?.menuSales || [];
  const channelSales = report?.recaps?.channelSales || [];

  return (
    <div className="space-y-6">
      {/* Print-Only Header */}
      <div className="hidden print-only border-b border-slate-300 pb-4">
        <h1 className="text-xl font-bold text-black">
          LAPORAN PENJUALAN — WARUNG ULEG BU WATIK
        </h1>
        <p className="text-xs text-slate-700">
          Ngaliyan, Semarang • Periode: {report?.range?.startDate || "-"} s/d{" "}
          {report?.range?.endDate || "-"} • Dicetak:{" "}
          {formatDateTime(new Date().toISOString())}
        </p>
      </div>

      {/* Screen Header & Actions */}
      <div className="no-print flex flex-col gap-3 rounded-3xl border border-[#E6E1D6] bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-[#173D32]">
            Laporan &amp; Rekap Penjualan
          </h2>
          <p className="mt-1 text-xs text-[#26352D]/70 sm:text-sm">
            Analisis pemasukan, metode pembayaran, penjualan per kanal pesanan,
            serta ekspor CSV dan cetak laporan.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={loading || !report}
            className="inline-flex items-center gap-2 rounded-xl border border-[#287A46] bg-[#EAF4EE] px-4 py-2.5 text-xs font-bold text-[#173D32] transition hover:bg-[#dceee3] disabled:opacity-50 sm:text-sm"
          >
            <Download className="h-4 w-4 text-[#287A46]" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            disabled={loading || !report}
            className="inline-flex items-center gap-2 rounded-xl bg-[#173D32] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#123128] disabled:opacity-50 sm:text-sm"
          >
            <Printer className="h-4 w-4 text-[#D88955]" />
            <span>Cetak Laporan</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="no-print card-surface space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {REPORT_FILTERS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-150 ${
                  period === opt.id
                    ? "bg-gradient-to-r from-[#173D32] to-[#235847] text-white shadow-sm"
                    : "bg-[#F7F5EF] text-[#26352D] hover:-translate-y-0.5 hover:bg-[#EAF4EE] hover:text-[#173D32]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {report?.range?.startDate && (
            <p className="text-xs font-medium text-[#26352D]/70">
              Periode:{" "}
              <span className="font-bold text-[#173D32]">
                {report.range.startDate}
              </span>{" "}
              s/d{" "}
              <span className="font-bold text-[#173D32]">
                {report.range.endDate}
              </span>
            </p>
          )}
        </div>

        {period === "custom" && (
          <div className="flex flex-wrap items-center gap-3 border-t border-[#E6E1D6] pt-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#173D32]">
              <CalendarRange className="h-4 w-4 text-[#287A46]" />
              <span>Rentang Tanggal:</span>
            </div>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded-xl border border-[#E6E1D6] px-3 py-1.5 text-sm outline-none focus:border-[#287A46]"
            />
            <span className="text-xs text-[#26352D]/60">s/d</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded-xl border border-[#E6E1D6] px-3 py-1.5 text-sm outline-none focus:border-[#287A46]"
            />
            {customStart > customEnd && (
              <span className="text-xs font-semibold text-red-600">
                Tanggal awal tidak boleh melebihi tanggal akhir.
              </span>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <ReportSkeleton />
      ) : errorMsg ? (
        <div className="card-surface flex flex-col items-center justify-center gap-3 p-10 text-center">
          <p className="text-sm font-semibold text-red-600">{errorMsg}</p>
          <button
            type="button"
            onClick={loadReport}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E6E1D6] bg-white px-4 py-2 text-sm font-semibold text-[#173D32] hover:bg-[#F7F5EF]"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Coba Lagi</span>
          </button>
        </div>
      ) : (
        <>
          {/* Summary KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="card-surface p-4">
              <div className="flex items-center justify-between text-xs font-bold text-[#26352D]/60">
                <span>Total Pemasukan</span>
                <Wallet className="h-4 w-4 text-[#287A46]" />
              </div>
              <p className="mt-2 text-xl font-extrabold tabular-nums text-[#287A46]">
                {formatRupiah(kpis?.totalIncome || 0)}
              </p>
            </div>

            <div className="card-surface p-4">
              <div className="flex items-center justify-between text-xs font-bold text-[#26352D]/60">
                <span>Jumlah Transaksi</span>
                <Receipt className="h-4 w-4 text-[#173D32]" />
              </div>
              <p className="mt-2 text-xl font-extrabold tabular-nums text-[#173D32]">
                {kpis?.totalTransactionsCount || 0}
              </p>
            </div>

            <div className="card-surface p-4">
              <div className="flex items-center justify-between text-xs font-bold text-[#26352D]/60">
                <span>Pemasukan Cash</span>
                <Banknote className="h-4 w-4 text-[#287A46]" />
              </div>
              <p className="mt-2 text-xl font-extrabold tabular-nums text-[#173D32]">
                {formatRupiah(kpis?.cashIncome || 0)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#26352D]/60">
                {kpis?.cashCount || 0} transaksi
              </p>
            </div>

            <div className="card-surface p-4">
              <div className="flex items-center justify-between text-xs font-bold text-[#26352D]/60">
                <span>Pemasukan QRIS</span>
                <QrCode className="h-4 w-4 text-[#D88955]" />
              </div>
              <p className="mt-2 text-xl font-extrabold tabular-nums text-[#173D32]">
                {formatRupiah(kpis?.qrisIncome || 0)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#26352D]/60">
                {kpis?.qrisCount || 0} transaksi
              </p>
            </div>

            <div className="card-surface p-4">
              <div className="flex items-center justify-between text-xs font-bold text-[#26352D]/60">
                <span>Menu Terlaris</span>
                <Award className="h-4 w-4 text-[#D88955]" />
              </div>
              <p className="mt-2 truncate text-sm font-extrabold text-[#173D32]">
                {kpis?.topMenu ? kpis.topMenu.name : "-"}
              </p>
              <p className="text-xs font-bold text-[#287A46]">
                {kpis?.topMenu ? `${kpis.topMenu.quantity} porsi` : "0 porsi"}
              </p>
            </div>
          </div>

          {/* Visual Sales Charts in Report */}
          <div className="no-print grid gap-6 lg:grid-cols-12">
            <div className="card-surface p-5 lg:col-span-7">
              <div className="mb-4">
                <h3 className="text-base font-bold text-[#173D32]">
                  Grafik Penjualan Harian
                </h3>
                <p className="text-xs text-[#26352D]/65">
                  Perbandingan Cash dan QRIS per tanggal pada periode terpilih
                </p>
              </div>
              {dailySeries.length === 0 ? (
                <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-[#E6E1D6] bg-[#F7F5EF]/60 text-xs text-[#26352D]/60">
                  Belum ada data penjualan pada periode ini.
                </div>
              ) : (
                <div className="h-64 w-full">
                  {mounted && (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dailySeries}>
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
                          width={52}
                        />
                        <Tooltip content={<RupiahTooltip />} />
                        <Bar
                          dataKey="cashIncome"
                          name="Cash"
                          stackId="a"
                          fill="#287A46"
                        />
                        <Bar
                          dataKey="qrisIncome"
                          name="QRIS"
                          stackId="a"
                          fill="#D88955"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              )}
            </div>

            <div className="card-surface p-5 lg:col-span-5">
              <div className="mb-4">
                <h3 className="text-base font-bold text-[#173D32]">
                  Grafik Penjualan per Kanal
                </h3>
                <p className="text-xs text-[#26352D]/65">
                  Kontribusi pemasukan dari tiap kanal pesanan
                </p>
              </div>
              <div className="h-64 w-full">
                {mounted && (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={channelSales}
                      layout="vertical"
                      margin={{ left: 10, right: 16 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E6E1D6" />
                      <XAxis
                        type="number"
                        tickFormatter={(val) =>
                          val >= 1000 ? `${Math.round(val / 1000)}rb` : val
                        }
                        tick={{ fontSize: 11, fill: "#57655E" }}
                      />
                      <YAxis
                        dataKey="channel"
                        type="category"
                        width={98}
                        tick={{ fontSize: 11, fill: "#173D32" }}
                      />
                      <Tooltip content={<RupiahTooltip />} />
                      <Bar dataKey="totalIncome" name="Pemasukan" radius={[0, 6, 6, 0]}>
                        {channelSales.map((entry, idx) => (
                          <Cell
                            key={entry.channel}
                            fill={idx % 2 === 0 ? "#173D32" : "#287A46"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Channel & Daily Recap Tables */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="card-surface overflow-hidden lg:col-span-5">
              <div className="border-b border-[#E6E1D6] px-5 py-4">
                <h3 className="text-base font-bold text-[#173D32]">
                  Rekap per Kanal Pesanan
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F7F5EF] text-[11px] font-bold uppercase text-[#26352D]/65">
                    <tr>
                      <th className="px-4 py-3">Kanal</th>
                      <th className="px-4 py-3 text-center">Nota</th>
                      <th className="px-4 py-3 text-right">Pemasukan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E1D6]">
                    {channelSales.map((row) => (
                      <tr key={row.channel}>
                        <td className="px-4 py-3 font-semibold text-[#173D32]">
                          {row.channel}
                        </td>
                        <td className="px-4 py-3 text-center tabular-nums text-[#26352D]/75">
                          {row.transactionCount}
                        </td>
                        <td className="px-4 py-3 text-right font-extrabold tabular-nums text-[#287A46]">
                          {formatRupiah(row.totalIncome)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card-surface overflow-hidden lg:col-span-7">
              <div className="border-b border-[#E6E1D6] px-5 py-4">
                <h3 className="text-base font-bold text-[#173D32]">
                  Rekap Penjualan per Tanggal
                </h3>
              </div>
              {dailyRecap.length === 0 ? (
                <p className="p-8 text-center text-sm text-[#26352D]/60">
                  Tidak ada transaksi pada periode ini.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F7F5EF] text-[11px] font-bold uppercase text-[#26352D]/65">
                      <tr>
                        <th className="px-4 py-3">Tanggal</th>
                        <th className="px-4 py-3 text-center">Nota</th>
                        <th className="px-4 py-3 text-right">Cash</th>
                        <th className="px-4 py-3 text-right">QRIS</th>
                        <th className="px-4 py-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E1D6]">
                      {dailyRecap.map((row) => (
                        <tr key={row.dateKey}>
                          <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#173D32]">
                            {row.label}
                          </td>
                          <td className="px-4 py-3 text-center tabular-nums text-[#26352D]/75">
                            {row.transactionCount}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-[#26352D]">
                            {formatRupiah(row.cashIncome)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-[#26352D]">
                            {formatRupiah(row.qrisIncome)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-extrabold tabular-nums text-[#287A46]">
                            {formatRupiah(row.totalIncome)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Menu Sales Recap */}
          <div className="card-surface overflow-hidden">
            <div className="border-b border-[#E6E1D6] px-5 py-4">
              <h3 className="text-base font-bold text-[#173D32]">
                Rekap Penjualan per Menu (Urut dari Menu Terlaris)
              </h3>
            </div>
            {menuSales.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#26352D]/60">
                Belum ada penjualan menu pada periode ini.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F7F5EF] text-[11px] font-bold uppercase text-[#26352D]/65">
                    <tr>
                      <th className="px-5 py-3">#</th>
                      <th className="px-5 py-3">Nama Menu</th>
                      <th className="px-5 py-3 text-center">Jumlah Terjual</th>
                      <th className="px-5 py-3 text-right">Total Pemasukan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E1D6]">
                    {menuSales.map((item, idx) => (
                      <tr key={item.name}>
                        <td className="px-5 py-3 text-xs font-bold text-[#26352D]/45">
                          {idx + 1}
                        </td>
                        <td className="px-5 py-3 font-semibold text-[#173D32]">
                          {item.name}
                          {idx === 0 && (
                            <span className="sticker-badge ml-2 inline-flex rounded-full border border-[#F0CBB0] bg-[#FDF1E8] px-2.5 py-0.5 text-[10px] font-bold text-[#B85D2B]">
                              Terlaris
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-center font-bold tabular-nums text-[#173D32]">
                          {item.quantity} porsi
                        </td>
                        <td className="px-5 py-3 text-right font-extrabold tabular-nums text-[#287A46]">
                          {formatRupiah(item.totalIncome)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
