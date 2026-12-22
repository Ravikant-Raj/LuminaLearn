import { NextResponse } from "next/server";
import { parseBody, requireAuth } from "@/lib/api/auth";
import { getDescendantIds } from "@/lib/utils";
import { topicUpdateSchema, uuidSchema } from "@/lib/validators/schemas";
import type { Topic } from "@/types/database";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid topic ID" }, { status: 400 });
  }

  const { data, error: dbError } = await supabase
    .from("topics")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (dbError) {
    return NextResponse.json({ error: "Topic not found" }, { status: 404 });
  }
  return NextResponse.json({ topic: data });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid topic ID" }, { status: 400 });
  }

  const parsed = await parseBody(request, topicUpdateSchema);
  if (parsed.error || !parsed.data) return parsed.error!;

  const { data: existing, error: fetchErr } = await supabase
    .from("topics")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "Topic not found" }, { status: 404 });
  }

  // Prevent circular hierarchy when reparenting
  if (parsed.data.parent_id !== undefined && parsed.data.parent_id !== null) {
    const { data: siblingTopics } = await supabase
      .from("topics")
      .select("*")
      .eq("subject_id", existing.subject_id)
      .eq("user_id", user.id);

    const descendants = getDescendantIds((siblingTopics ?? []) as Topic[], id);
    if (descendants.has(parsed.data.parent_id)) {
      return NextResponse.json(
        { error: "Cannot move a topic inside itself or its subtopics" },
        { status: 400 }
      );
    }
  }

  const updatePayload: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.status) {
    updatePayload.completed_at =
      parsed.data.status === "completed" ? new Date().toISOString() : null;
  }

  const { data, error: dbError } = await supabase
    .from("topics")
    .update(updatePayload)
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ topic: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid topic ID" }, { status: 400 });
  }

  const { error: dbError } = await supabase
    .from("topics")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ deleted: true });
}
