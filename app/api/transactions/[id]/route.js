import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/server";
import {
  fetchTransactionById,
  removeTransaction,
  updateTransactionAtomic,
} from "@/lib/supabase/queries";
import { isValidUuid, validateTransactionPayload } from "@/lib/validators";

export async function GET(_request, context) {
  const { error, status, supabase } = await requireAdmin();
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "ID transaksi tidak valid." }, { status: 400 });
  }

  const transaction = await fetchTransactionById(supabase, id);
  if (!transaction) {
    return NextResponse.json(
      { error: "Transaksi tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json({ transaction });
}

export async function PATCH(request, context) {
  const { error, status, supabase } = await requireAdmin();
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "ID transaksi tidak valid." }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const validation = validateTransactionPayload(body, { isEdit: true });
  if (!validation.valid) {
    return NextResponse.json(
      { error: validation.errors[0], details: validation.errors },
      { status: 400 }
    );
  }

  try {
    const data = await updateTransactionAtomic(supabase, id, validation.data);
    return NextResponse.json({
      transaction: data,
      message: `Transaksi ${data?.transaction_code || ""} berhasil diperbarui.`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal memperbarui transaksi." },
      { status: 400 }
    );
  }
}

export async function DELETE(_request, context) {
  const { error, status, supabase } = await requireAdmin();
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "ID transaksi tidak valid." }, { status: 400 });
  }

  try {
    await removeTransaction(supabase, id);
    return NextResponse.json({ message: "Transaksi berhasil dihapus." });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal menghapus transaksi." },
      { status: 500 }
    );
  }
}
