"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ChevronUp,
  ClipboardList,
  LayoutDashboard,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
  X,
} from "lucide-react";
import WarungMascot from "./WarungMascot";

const QUICK_LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transaksi", label: "Kasir", icon: ShoppingBag },
  { href: "/menu", label: "Data Menu", icon: UtensilsCrossed },
  { href: "/riwayat", label: "Riwayat", icon: ClipboardList },
  { href: "/laporan", label: "Laporan", icon: BarChart3 },
];

export default function FloatingHelperChip({ warungName = "Warung Uleg Bu Watik" }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isPosPage = pathname === "/transaksi";

  return (
    <div
      className={`no-print fixed right-4 z-[35] flex flex-col items-end gap-2.5 sm:right-6 ${
        isPosPage ? "bottom-24 lg:bottom-5" : "bottom-5"
      }`}
    >
      {open && (
        <div
          className="animate-bar-up w-72 rounded-3xl border border-[#E6E1D6] bg-white/95 p-4 shadow-2xl ring-1 ring-[#173D32]/5 backdrop-blur-md"
          role="dialog"
          aria-label="Pintasan cepat warung"
        >
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#E6E1D6] pb-3">
            <div className="flex items-center gap-2.5">
              <WarungMascot mood="happy" size="xs" />
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-[#173D32]">
                  {warungName}
                </p>
                <p className="text-[11px] font-medium text-[#287A46]">
                  Akses Cepat &amp; Info
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-xl p-1.5 text-[#26352D]/50 transition hover:bg-[#F7F5EF] hover:text-[#173D32]"
              aria-label="Tutup pintasan"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {QUICK_LINKS.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "border-[#287A46] bg-[#EAF4EE] text-[#173D32]"
                      : "border-[#E6E1D6] bg-[#F7F5EF]/60 text-[#26352D] hover:-translate-y-0.5 hover:border-[#CBE3D4] hover:bg-[#EAF4EE]/60 hover:text-[#173D32]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 text-[#287A46]" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="mt-3 rounded-2xl border border-[#F0CBB0]/70 bg-[#FDF1E8]/75 px-3 py-2 text-[11px] leading-relaxed text-[#9C4E22]">
            <p className="flex items-center gap-1 font-bold">
              <Sparkles className="h-3 w-3 shrink-0 text-[#D88955]" />
              Info Operasional
            </p>
            <p className="mt-0.5 text-[#26352D]/80">
              Pencatatan menggunakan waktu WIB dan pembayaran Cash / QRIS manual.
            </p>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="sticker-badge group inline-flex items-center gap-2 rounded-full border border-[#CBE3D4] bg-white/95 py-2 pl-2.5 pr-3.5 text-xs font-bold text-[#173D32] shadow-lg ring-1 ring-[#173D32]/5 backdrop-blur-md transition hover:border-[#287A46] hover:bg-[#EAF4EE]"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#173D32] to-[#287A46] text-white shadow-xs">
          <Sparkles className="h-3.5 w-3.5 text-[#F7F5EF] transition-transform duration-300 group-hover:rotate-12" />
        </span>
        <span>{open ? "Tutup" : "Akses Cepat"}</span>
        <ChevronUp
          className={`h-3.5 w-3.5 text-[#287A46] transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
    </div>
  );
}
