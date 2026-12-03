"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PlusCircle,
  Settings,
  ShoppingBag,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useToast } from "./ToastProvider";
import FloatingHelperChip from "./FloatingHelperChip";

const NAV_SECTIONS = [
  {
    title: "MENU UTAMA",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/transaksi", label: "Transaksi Penjualan", icon: ShoppingBag },
      { href: "/riwayat", label: "Riwayat Transaksi", icon: ClipboardList },
      { href: "/menu", label: "Data Menu", icon: UtensilsCrossed },
    ],
  },
  {
    title: "ANALISIS",
    items: [{ href: "/laporan", label: "Laporan Penjualan", icon: BarChart3 }],
  },
  {
    title: "PREFERENSI",
    items: [{ href: "/pengaturan", label: "Pengaturan", icon: Settings }],
  },
];

const ALL_ITEMS = NAV_SECTIONS.flatMap((s) => s.items);

export default function AppShell({ profile, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const warungName = profile?.warung_name || "Warung Uleg Bu Watik";
  const warungAddress = profile?.warung_address || "Ngaliyan, Semarang";
  const adminName = profile?.full_name || "Bu Watik";
  const adminInitials = adminName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const activeNav =
    ALL_ITEMS.find((item) => pathname.startsWith(item.href)) || ALL_ITEMS[0];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        throw new Error("Gagal keluar dari sistem.");
      }
      showToast("Berhasil logout dari akun admin.", "info");
      router.push("/login");
      router.refresh();
    } catch (err) {
      showToast(err.message || "Terjadi kesalahan saat logout.", "error");
      setLoggingOut(false);
    }
  }

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-[#F7F5EF] text-[#26352D]">
      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-[#173D32]/50 backdrop-blur-[2px] transition-opacity lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar (Dark Forest Green - Fixed on Desktop & Drawer on Mobile) */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex flex-col bg-[#173D32] text-white shadow-2xl transition-all duration-300 ease-out lg:translate-x-0 ${
          mobileOpen ? "translate-x-0 w-72" : "-translate-x-full w-72"
        } ${collapsed ? "lg:w-20" : "lg:w-72"}`}
      >
        {/* Brand Header */}
        <div className="relative flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-5">
          <Link
            href="/dashboard"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 overflow-hidden ${collapsed ? "lg:justify-center lg:w-full" : ""
              }`}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#287A46] to-[#1D5A34] text-white shadow-md ring-1 ring-white/20">
              <UtensilsCrossed className="h-5 w-5 text-[#F7F5EF]" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight text-white">
                  {warungName}
                </p>
                <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-medium text-emerald-100/75">
                  <MapPin className="h-3 w-3 shrink-0 text-[#D88955]" />
                  <span>{warungAddress}</span>
                </p>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-xl p-1.5 text-emerald-100/80 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Tutup navigasi"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Desktop Collapse Button */}
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            title={collapsed ? "Perluas Sidebar" : "Ciutkan Sidebar"}
            aria-label={collapsed ? "Perluas Sidebar" : "Ciutkan Sidebar"}
            className="absolute -right-3.5 top-7 hidden h-7 w-7 items-center justify-center rounded-full border border-[#E6E1D6] bg-white text-[#173D32] shadow-md transition hover:scale-105 hover:bg-[#F7F5EF] lg:flex"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Navigation Sections */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overflow-x-hidden px-3 py-5">
          {NAV_SECTIONS.map((section, sectionIdx) => (
            <div key={section.title}>
              {sectionIdx > 0 && (
                <div className="mb-4 border-t border-white/10" />
              )}
              {!collapsed ? (
                <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-100/50">
                  {section.title}
                </p>
              ) : (
                <div className="mb-2 hidden text-center text-[9px] font-bold tracking-widest text-emerald-100/40 lg:block">
                  •
                </div>
              )}

              <nav className="space-y-1.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname.startsWith(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={`group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${collapsed ? "lg:justify-center lg:px-0" : ""
                        } ${isActive
                          ? "bg-[#287A46] text-white shadow-sm ring-1 ring-white/15"
                          : "text-emerald-50/80 hover:translate-x-0.5 hover:bg-white/10 hover:text-white"
                        }`}
                    >
                      {isActive && (
                        <span
                          className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-[#D88955]"
                          aria-hidden="true"
                        />
                      )}
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 transition-transform duration-150 group-hover:scale-105 ${isActive
                          ? "text-[#F7F5EF]"
                          : "text-emerald-100/70 group-hover:text-white"
                          }`}
                      />
                      {!collapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        {/* Admin Profile & Logout Footer */}
        <div className="shrink-0 border-t border-white/10 bg-[#123128] p-3.5">
          <div
            className={`mb-3 flex items-center gap-3 rounded-xl bg-white/5 p-2.5 ring-1 ring-white/10 ${collapsed ? "lg:justify-center lg:p-2" : ""
              }`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D88955] text-xs font-bold text-white shadow-sm">
              {adminInitials || "BW"}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  {adminName}
                </p>
                <p className="truncate text-[11px] font-medium text-emerald-100/70">
                  Admin / Pemilik
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title={collapsed ? "Logout" : undefined}
            className={`flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-emerald-50 transition hover:border-[#D88955]/60 hover:bg-[#D88955] hover:text-white disabled:opacity-60 ${collapsed ? "lg:px-0" : ""
              }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && (
              <span>{loggingOut ? "Keluar..." : "Keluar dari Akun"}</span>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div
        className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-300 ease-out ${
          collapsed ? "lg:pl-20" : "lg:pl-72"
        }`}
      >
        {/* Top Navbar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E6E1D6] bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-[#E6E1D6] bg-white p-2 text-[#173D32] shadow-xs hover:bg-[#F7F5EF] lg:hidden"
              aria-label="Buka navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-[#173D32] sm:text-lg">
                  {activeNav.label}
                </h1>
                <span className="sticker-badge hidden rounded-full bg-[#F7F5EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#287A46] ring-1 ring-[#E6E1D6] sm:inline-block">
                  POS Internal
                </span>
              </div>
              <p className="hidden text-xs text-[#26352D]/65 sm:block">
                {warungName} • {warungAddress}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {pathname !== "/transaksi" && (
              <Link
                href="/transaksi"
                className="inline-flex items-center gap-2 rounded-xl bg-[#287A46] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1f6137] sm:text-sm"
              >
                <PlusCircle className="h-4 w-4" />
                <span className="hidden sm:inline">Catat Transaksi</span>
                <span className="sm:hidden">Kasir</span>
              </Link>
            )}
            <Link
              href="/logout"
              className="hidden items-center gap-1.5 rounded-xl border border-[#E6E1D6] bg-[#F7F5EF] px-3 py-2 text-xs font-semibold text-[#26352D] transition hover:bg-[#ece7db] sm:inline-flex"
              title="Logout"
            >
              <LogOut className="h-3.5 w-3.5 text-[#D88955]" />
              <span>Logout</span>
            </Link>
          </div>
        </header>

        <main className="animate-page-in flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-24">
          {children}
        </main>
      </div>

      <FloatingHelperChip warungName={warungName} />
    </div>
  );
}
