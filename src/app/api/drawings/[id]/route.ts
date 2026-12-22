import { NextResponse } from "next/server";
import { parseBody, requireAuth } from "@/lib/api/auth";
import { drawingUpdateSchema, uuidSchema } from "@/lib/validators/schemas";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid drawing ID" }, { status: 400 });
  }

  const { data, error: dbError } = await supabase
    .from("drawings")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (dbError) {
    return NextResponse.json({ error: "Drawing not found" }, { status: 404 });
  }
  return NextResponse.json({ drawing: data });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid drawing ID" }, { status: 400 });
  }

  const parsed = await parseBody(request, drawingUpdateSchema);
  if (parsed.error || !parsed.data) return parsed.error!;

  const updates: Record<string, unknown> = {
    ...parsed.data,
    last_edited_at: new Date().toISOString(),
  };

  if (parsed.data.scene_data && parsed.data.element_count === undefined) {
    updates.element_count = parsed.data.scene_data.elements.filter(
      (el) => !el.isDeleted
    ).length;
  }

  const { data, error: dbError } = await supabase
    .from("drawings")
    .update(updates)
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ drawing: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid drawing ID" }, { status: 400 });
  }

  const { error: dbError } = await supabase
    .from("drawings")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ deleted: true });
}
