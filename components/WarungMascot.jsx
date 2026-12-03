"use client";

/**
 * Maskot Warung Uleg Bu Watik: karakter cobek batu hangat & ulekan kayu yang ramah.
 * Mendukung ekspresi reaktif: "idle" | "happy" | "warning" | "thinking"
 */
export default function WarungMascot({
  mood = "idle",
  size = "md",
  speech = "",
  className = "",
}) {
  const sizeClasses = {
    xs: "h-10 w-10",
    sm: "h-14 w-14",
    md: "h-20 w-20",
    lg: "h-24 w-24",
    xl: "h-28 w-28",
  };

  const motionClass =
    mood === "happy"
      ? "animate-mascot-celebrate"
      : mood === "warning"
        ? "animate-mascot-nudge"
        : "animate-mascot-float";

  const auraClass =
    mood === "happy"
      ? "bg-[#287A46]/20 ring-2 ring-[#287A46]/25"
      : mood === "warning"
        ? "bg-[#D88955]/25 ring-2 ring-[#D88955]/35"
        : mood === "thinking"
          ? "bg-emerald-200/35 ring-1 ring-[#287A46]/20"
          : "bg-[#D88955]/15 ring-1 ring-[#E6E1D6]/80";

  return (
    <div className={`inline-flex flex-col items-center gap-1.5 ${className}`}>
      <div
        className={`relative flex items-center justify-center rounded-full p-1.5 transition-all duration-300 ${auraClass}`}
      >
        <svg
          viewBox="0 0 120 120"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`${sizeClasses[size] || sizeClasses.md} ${motionClass} select-none drop-shadow-sm`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="cobekBody" x1="20" y1="54" x2="100" y2="104" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#5E6A63" />
              <stop offset="55%" stopColor="#3E4B44" />
              <stop offset="100%" stopColor="#26352D" />
            </linearGradient>
            <linearGradient id="cobekRim" x1="16" y1="44" x2="104" y2="66" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#85928B" />
              <stop offset="100%" stopColor="#526058" />
            </linearGradient>
            <linearGradient id="sambalGlow" x1="30" y1="48" x2="90" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E59866" />
              <stop offset="100%" stopColor="#C86D3B" />
            </linearGradient>
            <linearGradient id="ulekanWood" x1="68" y1="16" x2="98" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E8B48A" />
              <stop offset="100%" stopColor="#B86B3B" />
            </linearGradient>
          </defs>

          {/* Soft Ground Shadow */}
          <ellipse cx="60" cy="106" rx="34" ry="6" fill="#173D32" fillOpacity="0.14" />

          {/* Fresh Green Leaf Garnish */}
          <path
            d="M27 45C20 38 19 28 27 24C34 29 35 39 27 45Z"
            fill="#287A46"
          />
          <path
            d="M27 44C26 37 26 32 27 26"
            stroke="#EAF4EE"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {/* Tiny Red Chili Accent */}
          <path
            d="M36 47C33 41 37 33 44 33C42 39 40 45 36 47Z"
            fill="#D9534F"
          />
          <path
            d="M44 33C45 30 47 29 49 29"
            stroke="#287A46"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Wooden Ulekan (Pestle) */}
          <g className={mood === "happy" ? "origin-[78px_52px] -rotate-6 transition-transform duration-300" : ""}>
            <path
              d="M66 54C64 50 67 44 73 41L86 24C89 20 95 20 98 24C101 27 100 33 96 36L79 49C75 54 69 57 66 54Z"
              fill="url(#ulekanWood)"
              stroke="#8F4F28"
              strokeWidth="2"
            />
            <circle cx="92" cy="28" r="2.5" fill="#F7E4D4" fillOpacity="0.65" />
          </g>

          {/* Cobek Bowl Body */}
          <path
            d="M18 58C18 82 35 99 60 99C85 99 102 82 102 58H18Z"
            fill="url(#cobekBody)"
          />

          {/* Cobek Rim */}
          <ellipse cx="60" cy="56" rx="44" ry="13" fill="url(#cobekRim)" />
          <ellipse cx="60" cy="56" rx="35" ry="9" fill="url(#sambalGlow)" />

          {/* Subtle Sambal Texture Dots */}
          <circle cx="48" cy="55" r="1.6" fill="#F7E4D4" fillOpacity="0.6" />
          <circle cx="62" cy="53" r="1.4" fill="#A6441E" fillOpacity="0.55" />
          <circle cx="55" cy="58" r="1.3" fill="#287A46" fillOpacity="0.7" />

          {/* Face on the Cobek Front */}
          {/* Cheeks */}
          <ellipse
            cx="39"
            cy="78"
            rx="5"
            ry="3"
            fill={mood === "warning" ? "#F0A875" : "#E89872"}
            fillOpacity={mood === "happy" ? "0.75" : "0.5"}
          />
          <ellipse
            cx="81"
            cy="78"
            rx="5"
            ry="3"
            fill={mood === "warning" ? "#F0A875" : "#E89872"}
            fillOpacity={mood === "happy" ? "0.75" : "0.5"}
          />

          {/* Eyes based on mood */}
          {mood === "happy" ? (
            <>
              <path
                d="M41 73C43 69 48 69 50 73"
                stroke="#F7F5EF"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M70 73C72 69 77 69 79 73"
                stroke="#F7F5EF"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </>
          ) : mood === "warning" ? (
            <>
              <path d="M40 67L49 70" stroke="#F7E4D4" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M80 67L71 70" stroke="#F7E4D4" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="45" cy="74" r="3.4" fill="#F7F5EF" />
              <circle cx="75" cy="74" r="3.4" fill="#F7F5EF" />
              <circle cx="45.5" cy="74" r="1.6" fill="#173D32" />
              <circle cx="75.5" cy="74" r="1.6" fill="#173D32" />
            </>
          ) : mood === "thinking" ? (
            <>
              <circle cx="45" cy="73" r="3.6" fill="#F7F5EF" />
              <circle cx="75" cy="73" r="3.6" fill="#F7F5EF" />
              <circle cx="46.5" cy="72" r="1.7" fill="#173D32" />
              <circle cx="76.5" cy="72" r="1.7" fill="#173D32" />
            </>
          ) : (
            <g className="animate-mascot-blink origin-[60px_73px]">
              <circle cx="45" cy="73" r="3.8" fill="#F7F5EF" />
              <circle cx="75" cy="73" r="3.8" fill="#F7F5EF" />
              <circle cx="45.8" cy="72.5" r="1.7" fill="#173D32" />
              <circle cx="75.8" cy="72.5" r="1.7" fill="#173D32" />
              <circle cx="44.2" cy="71.2" r="0.9" fill="#FFFFFF" />
              <circle cx="74.2" cy="71.2" r="0.9" fill="#FFFFFF" />
            </g>
          )}

          {/* Mouth based on mood */}
          {mood === "happy" ? (
            <path
              d="M52 79C54 86 66 86 68 79Z"
              fill="#F7F5EF"
            />
          ) : mood === "warning" ? (
            <ellipse
              cx="60"
              cy="82"
              rx="4"
              ry="3"
              fill="#F7F5EF"
            />
          ) : mood === "thinking" ? (
            <path
              d="M55 81C58 79.5 62 79.5 65 81"
              stroke="#F7F5EF"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M52 79C55 84 65 84 68 79"
              stroke="#F7F5EF"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          )}

          {/* Mood Sparkles / Alert Accents */}
          {mood === "happy" && (
            <>
              <path
                d="M17 32L19 27L21 32L26 34L21 36L19 41L17 36L12 34L17 32Z"
                fill="#D88955"
              />
              <path
                d="M101 38L102.5 34L104 38L108 39.5L104 41L102.5 45L101 41L97 39.5L101 38Z"
                fill="#287A46"
              />
            </>
          )}

          {mood === "warning" && (
            <g>
              <circle cx="100" cy="36" r="8" fill="#FDF1E8" stroke="#D88955" strokeWidth="1.5" />
              <path d="M100 32V37" stroke="#B85D2B" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="100" cy="40" r="1.2" fill="#B85D2B" />
            </g>
          )}
        </svg>
      </div>

      {speech && (
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold shadow-xs transition-all duration-200 ${
            mood === "happy"
              ? "border-[#CBE3D4] bg-[#EAF4EE] text-[#173D32]"
              : mood === "warning"
                ? "border-[#F0CBB0] bg-[#FDF1E8] text-[#9C4E22]"
                : "border-[#E6E1D6] bg-white/95 text-[#173D32]"
          }`}
        >
          {speech}
        </span>
      )}
    </div>
  );
}
