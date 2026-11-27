import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/server";
import { fetchCategoriesAndMenus, insertMenu } from "@/lib/supabase/queries";
import { validateMenuPayload } from "@/lib/validators";

export async function GET() {
  const { error, status, supabase } = await requireAdmin();
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  try {
    const data = await fetchCategoriesAndMenus(supabase);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal mengambil data menu dari database." },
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

  const validation = validateMenuPayload(body, { partial: false });
  if (!validation.valid) {
    return NextResponse.json(
      { error: validation.errors[0], details: validation.errors },
      { status: 400 }
    );
  }

  try {
    const data = await insertMenu(supabase, validation.data);
    return NextResponse.json(
      { menu: data, message: "Menu berhasil ditambahkan." },
      { status: 201 }
    );
  } catch (err) {
    const isDuplicate = err.code === "23505";
    return NextResponse.json(
      {
        error: isDuplicate
          ? "Menu dengan nama tersebut sudah ada di kategori ini."
          : err.message || "Gagal menambahkan menu baru.",
      },
      { status: isDuplicate ? 409 : 500 }
    );
  }
}
