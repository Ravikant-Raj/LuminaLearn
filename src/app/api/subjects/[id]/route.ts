import { NextResponse } from "next/server";
import { parseBody, requireAuth } from "@/lib/api/auth";
import { subjectUpdateSchema, uuidSchema } from "@/lib/validators/schemas";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid subject ID" }, { status: 400 });
  }

  const { data, error: dbError } = await supabase
    .from("subjects")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (dbError) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 });
  }
  return NextResponse.json({ subject: data });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid subject ID" }, { status: 400 });
  }

  const parsed = await parseBody(request, subjectUpdateSchema);
  if (parsed.error || !parsed.data) return parsed.error!;

  const { data, error: dbError } = await supabase
    .from("subjects")
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ subject: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid subject ID" }, { status: 400 });
  }

  const { error: dbError } = await supabase
    .from("subjects")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ deleted: true });
}
