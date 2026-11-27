import { NextResponse } from "next/server";
import { computeAnalytics } from "@/lib/analytics";
import { requireAdmin } from "@/lib/supabase/server";
import { fetchAllTransactionsForAnalytics } from "@/lib/supabase/queries";

export async function GET(request) {
  const { error, status, supabase } = await requireAdmin();
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  const { searchParams } = new URL(request.url);
  const period = searchParams.get("period") || "month";
  const startDate = searchParams.get("startDate") || null;
  const endDate = searchParams.get("endDate") || null;

  if (period === "custom" && (!startDate || !endDate || startDate > endDate)) {
    return NextResponse.json(
      { error: "Rentang tanggal khusus tidak valid." },
      { status: 400 }
    );
  }

  try {
    const allTransactions = await fetchAllTransactionsForAnalytics(supabase);
    const analytics = computeAnalytics({
      allTransactions,
      period,
      startDate,
      endDate,
    });

    return NextResponse.json(analytics);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal menghitung laporan penjualan." },
      { status: 500 }
    );
  }
}
