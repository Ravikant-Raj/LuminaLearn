import { NextResponse } from "next/server";
import { parseBody, requireAuth } from "@/lib/api/auth";
import { commentCreateSchema, uuidSchema } from "@/lib/validators/schemas";

type Params = { params: Promise<{ noteId: string }> };

export async function GET(_request: Request, context: Params) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { noteId } = await context.params;
  if (!uuidSchema.safeParse(noteId).success) {
    return NextResponse.json({ error: "Invalid note ID" }, { status: 400 });
  }

  const { data: note, error: noteError } = await supabase
    .from("notes")
    .select("id, user_id, is_public")
    .eq("id", noteId)
    .single();

  if (noteError || !note) {
    return NextResponse.json({ error: "Note not found" }, { status: 404 });
  }

  const isOwner = note.user_id === user.id;
  if (!isOwner && !note.is_public) {
    const { data: grant } = await supabase
      .from("permissions")
      .select("id")
      .eq("user_id", user.id)
      .eq("resource_type", "note")
      .eq("resource_id", noteId)
      .is("revoked_at", null)
      .maybeSingle();

    if (!grant) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const { data: comments, error: dbError } = await supabase
    .from("comments")
    .select(
      "id, note_id, user_id, parent_comment_id, content, is_resolved, resolved_by_user_id, resolved_at, created_at, updated_at"
    )
    .eq("note_id", noteId)
    .order("created_at", { ascending: true });

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ comments: comments ?? [] });
}

export async function POST(request: Request, context: Params) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { noteId } = await context.params;
  if (!uuidSchema.safeParse(noteId).success) {
    return NextResponse.json({ error: "Invalid note ID" }, { status: 400 });
  }

  const parsed = await parseBody(request, commentCreateSchema);
  if (parsed.error || !parsed.data) return parsed.error!;

  const { data: note, error: noteError } = await supabase
    .from("notes")
    .select("id, user_id, is_public")
    .eq("id", noteId)
    .single();

  if (noteError || !note) {
    return NextResponse.json({ error: "Note not found" }, { status: 404 });
  }

  const isOwner = note.user_id === user.id;
  let canComment = isOwner || note.is_public;

  if (!isOwner) {
    const { data: grant } = await supabase
      .from("permissions")
      .select("role")
      .eq("user_id", user.id)
      .eq("resource_type", "note")
      .eq("resource_id", noteId)
      .is("revoked_at", null)
      .maybeSingle();

    canComment = note.is_public || grant?.role === "editor" || grant?.role === "admin";
  }

  if (!canComment) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (parsed.data.parent_comment_id) {
    const { data: parent } = await supabase
      .from("comments")
      .select("id, note_id")
      .eq("id", parsed.data.parent_comment_id)
      .eq("note_id", noteId)
      .maybeSingle();

    if (!parent) {
      return NextResponse.json({ error: "Parent comment not found on this note" }, { status: 400 });
    }
  }

  const { data, error: dbError } = await supabase
    .from("comments")
    .insert({
      note_id: noteId,
      user_id: user.id,
      content: parsed.data.content,
      parent_comment_id: parsed.data.parent_comment_id,
    })
    .select()
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ comment: data }, { status: 201 });
}