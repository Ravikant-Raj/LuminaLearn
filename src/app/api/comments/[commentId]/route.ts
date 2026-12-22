import { NextResponse } from "next/server";
import { parseBody, requireAuth } from "@/lib/api/auth";
import { commentUpdateSchema, uuidSchema } from "@/lib/validators/schemas";

type Params = { params: Promise<{ commentId: string }> };

export async function PATCH(request: Request, context: Params) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { commentId } = await context.params;
  if (!uuidSchema.safeParse(commentId).success) {
    return NextResponse.json({ error: "Invalid comment ID" }, { status: 400 });
  }

  const parsed = await parseBody(request, commentUpdateSchema);
  if (parsed.error || !parsed.data) return parsed.error!;

  const { data: comment } = await supabase
    .from("comments")
    .select("id, user_id, note_id")
    .eq("id", commentId)
    .single();

  if (!comment) {
    return NextResponse.json({ error: "Comment not found" }, { status: 404 });
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  const authorization = await authorize(supabase, user.id, comment.note_id);

  if (parsed.data.content !== undefined) {
    if (comment.user_id !== user.id) {
      return NextResponse.json({ error: "Only the comment author can edit content" }, { status: 403 });
    }
    updates.content = parsed.data.content;
  }

  if (parsed.data.is_resolved !== undefined) {
    if (!authorization.canResolve) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    updates.is_resolved = parsed.data.is_resolved;
    updates.resolved_by_user_id = parsed.data.is_resolved ? user.id : null;
    updates.resolved_at = parsed.data.is_resolved ? new Date().toISOString() : null;
  }

  const { data, error: dbError } = await supabase
    .from("comments")
    .update(updates)
    .eq("id", commentId)
    .select()
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ comment: data });
}

export async function DELETE(_request: Request, context: Params) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { commentId } = await context.params;
  if (!uuidSchema.safeParse(commentId).success) {
    return NextResponse.json({ error: "Invalid comment ID" }, { status: 400 });
  }

  const { data: comment } = await supabase
    .from("comments")
    .select("id, user_id, note_id")
    .eq("id", commentId)
    .single();

  if (!comment) {
    return NextResponse.json({ error: "Comment not found" }, { status: 404 });
  }

  const isAuthor = comment.user_id === user.id;
  const { canResolve: canModerate } = await authorize(supabase, user.id, comment.note_id);

  if (!isAuthor && !canModerate) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { error: dbError } = await supabase.from("comments").delete().eq("id", commentId);

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}

async function authorize(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  userId: string,
  noteId: string
) {
  const { data: note } = await supabase
    .from("notes")
    .select("user_id")
    .eq("id", noteId)
    .single();

  if (note?.user_id === userId) {
    return { canResolve: true };
  }

  const { data: grant } = await supabase
    .from("permissions")
    .select("role")
    .eq("user_id", userId)
    .eq("resource_type", "note")
    .eq("resource_id", noteId)
    .is("revoked_at", null)
    .maybeSingle();

  return { canResolve: grant?.role === "admin" || grant?.role === "editor" };
}