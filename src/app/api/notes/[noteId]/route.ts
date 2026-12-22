import { NextResponse } from "next/server";
import { parseBody, requireAuth } from "@/lib/api/auth";
import { countWords, extractPlainTextFromTiptap } from "@/lib/utils";
import { noteUpdateSchema, uuidSchema } from "@/lib/validators/schemas";

export async function GET(
  _request: Request,
  context: { params: Promise<{ noteId: string }> }
) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { noteId } = await context.params;
  if (!uuidSchema.safeParse(noteId).success) {
    return NextResponse.json({ error: "Invalid note ID" }, { status: 400 });
  }

  const { data, error: dbError } = await supabase
    .from("notes")
    .select("*")
    .eq("id", noteId)
    .eq("user_id", user.id)
    .single();

  if (dbError) {
    return NextResponse.json({ error: "Note not found" }, { status: 404 });
  }
  return NextResponse.json({ note: data });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ noteId: string }> }
) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { noteId } = await context.params;
  if (!uuidSchema.safeParse(noteId).success) {
    return NextResponse.json({ error: "Invalid note ID" }, { status: 400 });
  }

  const parsed = await parseBody(request, noteUpdateSchema);
  if (parsed.error || !parsed.data) return parsed.error!;

  const updates: Record<string, unknown> = {
    ...parsed.data,
    last_edited_at: new Date().toISOString(),
  };

  if (parsed.data.content_json && parsed.data.content_text === undefined) {
    const plain = extractPlainTextFromTiptap(parsed.data.content_json);
    updates.content_text = plain;
    updates.word_count = countWords(plain);
  } else if (parsed.data.content_text !== undefined && parsed.data.word_count === undefined) {
    updates.word_count = countWords(parsed.data.content_text);
  }

  const { data, error: dbError } = await supabase
    .from("notes")
    .update(updates)
    .eq("id", noteId)
    .eq("user_id", user.id)
    .select()
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ note: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ noteId: string }> }
) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { noteId } = await context.params;
  if (!uuidSchema.safeParse(noteId).success) {
    return NextResponse.json({ error: "Invalid note ID" }, { status: 400 });
  }

  const { error: dbError } = await supabase
    .from("notes")
    .delete()
    .eq("id", noteId)
    .eq("user_id", user.id);

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ deleted: true });
}
