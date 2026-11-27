import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/server";
import {
  createTransactionAtomic,
  fetchTransactionsList,
} from "@/lib/supabase/queries";
import { validateTransactionPayload } from "@/lib/validators";

export async function GET(request) {
  const { error, status, supabase } = await requireAdmin();
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  const { searchParams } = new URL(request.url);
  try {
    const transactions = await fetchTransactionsList(supabase, {
      search: searchParams.get("search") || "",
      startDate: searchParams.get("startDate") || "",
      endDate: searchParams.get("endDate") || "",
      channel: searchParams.get("channel") || "",
      paymentMethod: searchParams.get("paymentMethod") || "",
    });
    return NextResponse.json({ transactions });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal memuat riwayat transaksi." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const { error, status, supabase } = await requireAdmin();
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const validation = validateTransactionPayload(body, { isEdit: false });
  if (!validation.valid) {
    return NextResponse.json(
      { error: validation.errors[0], details: validation.errors },
      { status: 400 }
    );
  }

  try {
    const data = await createTransactionAtomic(supabase, validation.data);
    return NextResponse.json(
      {
        transaction: data,
        message: `Transaksi ${data?.transaction_code || ""} berhasil disimpan.`,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal menyimpan transaksi." },
      { status: 400 }
    );
  }
}
