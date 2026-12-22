import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { uuidSchema } from "@/lib/validators/schemas";

type Params = { params: Promise<{ permissionId: string }> };

export async function DELETE(_request: Request, context: Params) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { permissionId } = await context.params;
  if (!uuidSchema.safeParse(permissionId).success) {
    return NextResponse.json({ error: "Invalid permission ID" }, { status: 400 });
  }

  const { data: permission, error: loadError } = await supabase
    .from("permissions")
    .select("id, granted_by_user_id, revoked_at")
    .eq("id", permissionId)
    .single();

  if (loadError || !permission) {
    return NextResponse.json({ error: "Permission not found" }, { status: 404 });
  }

  if (permission.granted_by_user_id !== user.id) {
    return NextResponse.json({ error: "Only the granter can revoke access" }, { status: 403 });
  }

  if (permission.revoked_at) {
    return NextResponse.json({ revoked: true });
  }

  const { error: dbError } = await supabase
    .from("permissions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", permissionId);

  if (dbError) return NextResponse.json({ error: dbError.message }, { status: 500 });

  return NextResponse.json({ revoked: true });
}