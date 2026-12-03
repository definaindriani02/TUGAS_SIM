"use client";

import {
  Coffee,
  CupSoda,
  Drumstick,
  Flame,
  Salad,
  Soup,
  Utensils,
  UtensilsCrossed,
} from "lucide-react";

function resolveFoodVisual(name = "", categoryName = "") {
  const n = name.toLowerCase();
  const c = categoryName.toLowerCase();

  if (n.includes("soto")) {
    return {
      Icon: Soup,
      bg: "from-[#FDF1E8] to-[#F9E3D0]",
      accent: "text-[#B85D2B]",
      badge: "bg-white/85 text-[#B85D2B]",
      label: "Soto Hangat",
    };
  }
  if (n.includes("geprek") && (n.includes("jumbo") || c.includes("jumbo"))) {
    return {
      Icon: Flame,
      bg: "from-[#FCE8DF] to-[#F7D1BE]",
      accent: "text-[#B64823]",
      badge: "bg-white/85 text-[#B64823]",
      label: "Paket Jumbo",
    };
  }
  if (n.includes("geprek") || n.includes("ayam")) {
    return {
      Icon: Drumstick,
      bg: "from-[#FBEFE6] to-[#F5DEC9]",
      accent: "text-[#9C5225]",
      badge: "bg-white/85 text-[#9C5225]",
      label: "Ayam Geprek",
    };
  }
  if (n.includes("pecel") || n.includes("gado") || n.includes("tahu")) {
    return {
      Icon: Salad,
      bg: "from-[#E8F3EC] to-[#D2E8DA]",
      accent: "text-[#173D32]",
      badge: "bg-white/85 text-[#287A46]",
      label: "Menu Ulegan",
    };
  }
  if (n.includes("gorengan") || n.includes("perkedel")) {
    return {
      Icon: Utensils,
      bg: "from-[#FBF2E1] to-[#F4E1BF]",
      accent: "text-[#9A631A]",
      badge: "bg-white/85 text-[#9A631A]",
      label: "Lauk Tambahan",
    };
  }
  if (n.includes("kopi")) {
    return {
      Icon: Coffee,
      bg: "from-[#EFECE6] to-[#E2DDD2]",
      accent: "text-[#4E3A2A]",
      badge: "bg-white/85 text-[#4E3A2A]",
      label: "Minuman Kopi",
    };
  }
  if (n.includes("teh") || n.includes("jeruk") || c.includes("minuman")) {
    return {
      Icon: CupSoda,
      bg: "from-[#E7F4F1] to-[#CFE9E3]",
      accent: "text-[#175B4B]",
      badge: "bg-white/85 text-[#175B4B]",
      label: "Minuman Segar",
    };
  }
  if (c.includes("paket")) {
    return {
      Icon: UtensilsCrossed,
      bg: "from-[#E8F3EC] to-[#D6EAD9]",
      accent: "text-[#287A46]",
      badge: "bg-white/85 text-[#173D32]",
      label: "Paket Hemat",
    };
  }

  return {
    Icon: UtensilsCrossed,
    bg: "from-[#F1EFE7] to-[#E6E1D6]",
    accent: "text-[#173D32]",
    badge: "bg-white/85 text-[#26352D]",
    label: categoryName || "Menu Warung",
  };
}

export default function MenuIllustration({
  name,
  categoryName,
  compact = false,
}) {
  const { Icon, bg, accent, badge, label } = resolveFoodVisual(
    name,
    categoryName
  );

  if (compact) {
    return (
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${bg} ${accent} ring-1 ring-black/5 transition-transform duration-200 group-hover:scale-105`}
      >
        <Icon className="h-5 w-5" />
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-28 w-full items-center justify-center overflow-hidden rounded-t-2xl bg-gradient-to-br ${bg}`}
    >
      {/* Subtle decorative pattern */}
      <div
        className="pointer-events-none absolute -right-5 -top-5 h-24 w-24 rounded-full bg-white/30"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-6 -left-4 h-20 w-20 rounded-full bg-white/25"
        aria-hidden="true"
      />

      <div
        className={`relative flex h-14 w-14 items-center justify-center rounded-2xl bg-white/85 shadow-sm backdrop-blur-xs transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 ${accent}`}
      >
        <Icon className="h-7 w-7" />
      </div>

      <span
        className={`sticker-badge absolute bottom-2.5 left-3 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide shadow-xs ${badge}`}
      >
        {label}
      </span>
    </div>
  );
}
