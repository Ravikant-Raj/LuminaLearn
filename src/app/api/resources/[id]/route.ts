import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { uuidSchema } from "@/lib/validators/schemas";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid resource ID" }, { status: 400 });
  }

  const { data: existing, error: fetchErr } = await supabase
    .from("resources")
    .select("id, storage_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "Resource not found" }, { status: 404 });
  }

  if (existing.storage_path) {
    await supabase.storage.from("learning-resources").remove([existing.storage_path]);
  }

  const { error: dbError } = await supabase
    .from("resources")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ deleted: true });
}
