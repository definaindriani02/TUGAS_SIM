"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function LogoutPage() {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    async function performLogout() {
      try {
        await fetch("/api/auth/logout", { method: "POST" });
      } finally {
        if (active) {
          router.replace("/login");
          router.refresh();
        }
      }
    }
    performLogout();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F8FAF8] text-[#263238]">
      <Loader2 className="h-7 w-7 animate-spin text-[#2E7D32]" />
      <p className="text-sm font-medium text-slate-600">
        Mengakhiri sesi admin...
      </p>
    </div>
  );
}
