import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/server";
import { updateAdminProfile } from "@/lib/supabase/queries";
import { validateProfilePayload } from "@/lib/validators";

export async function GET() {
  const { error, status, profile, user } = await requireAdmin();
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  return NextResponse.json({
    profile: {
      ...profile,
      email: profile.email || user.email,
    },
  });
}

export async function PATCH(request) {
  const { error, status, supabase, user } = await requireAdmin();
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const validation = validateProfilePayload(body);
  if (!validation.valid) {
    return NextResponse.json(
      { error: validation.errors[0], details: validation.errors },
      { status: 400 }
    );
  }

  try {
    const data = await updateAdminProfile(supabase, user.id, validation.data);
    return NextResponse.json({
      profile: data,
      message: "Pengaturan berhasil disimpan.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal memperbarui pengaturan profil." },
      { status: 500 }
    );
  }
}
