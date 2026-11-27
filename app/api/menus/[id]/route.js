import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/server";
import { patchMenu, removeMenu } from "@/lib/supabase/queries";
import { isValidUuid, validateMenuPayload } from "@/lib/validators";

export async function PATCH(request, context) {
  const { error, status, supabase } = await requireAdmin();
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "ID menu tidak valid." }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const validation = validateMenuPayload(body, { partial: true });
  if (!validation.valid || Object.keys(validation.data).length === 0) {
    return NextResponse.json(
      {
        error: validation.errors[0] || "Tidak ada perubahan yang dikirim.",
      },
      { status: 400 }
    );
  }

  try {
    const data = await patchMenu(supabase, id, validation.data);
    return NextResponse.json({ menu: data, message: "Menu berhasil diperbarui." });
  } catch (err) {
    const isDuplicate = err.code === "23505";
    return NextResponse.json(
      {
        error: isDuplicate
          ? "Menu dengan nama tersebut sudah ada di kategori ini."
          : err.message || "Gagal memperbarui menu.",
      },
      { status: isDuplicate ? 409 : 500 }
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
    return NextResponse.json({ error: "ID menu tidak valid." }, { status: 400 });
  }

  try {
    await removeMenu(supabase, id);
    return NextResponse.json({ message: "Menu berhasil dihapus." });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal menghapus menu." },
      { status: 500 }
    );
  }
}
