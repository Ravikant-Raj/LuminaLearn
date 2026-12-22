import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { uuidSchema } from "@/lib/validators/schemas";

type Params = { params: Promise<{ shareId: string }> };

export async function DELETE(_request: Request, context: Params) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { shareId } = await context.params;
  if (!uuidSchema.safeParse(shareId).success) {
    return NextResponse.json({ error: "Invalid share ID" }, { status: 400 });
  }

  const { data: share, error: loadError } = await supabase
    .from("shares")
    .select("id, shared_by_user_id, revoked_at")
    .eq("id", shareId)
    .single();

  if (loadError || !share) {
    return NextResponse.json({ error: "Share not found" }, { status: 404 });
  }

  if (share.shared_by_user_id !== user.id) {
    return NextResponse.json({ error: "Only the sharer can revoke access" }, { status: 403 });
  }

  if (share.revoked_at) {
    return NextResponse.json({ revoked: true });
  }

  const { error: dbError } = await supabase
    .from("shares")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", shareId);

  if (dbError) return NextResponse.json({ error: dbError.message }, { status: 500 });

  return NextResponse.json({ revoked: true });
}