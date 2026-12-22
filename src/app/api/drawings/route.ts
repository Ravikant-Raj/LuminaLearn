import { NextResponse } from "next/server";
import { parseBody, requireAuth } from "@/lib/api/auth";
import { drawingCreateSchema, uuidSchema } from "@/lib/validators/schemas";

export async function GET(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { searchParams } = new URL(request.url);
  const subjectId = searchParams.get("subjectId");
  const topicId = searchParams.get("topicId");
  const noteId = searchParams.get("noteId");

  let query = supabase
    .from("drawings")
    .select("*")
    .eq("user_id", user.id)
    .order("last_edited_at", { ascending: false });

  if (subjectId) {
    if (!uuidSchema.safeParse(subjectId).success) {
      return NextResponse.json({ error: "Invalid subjectId" }, { status: 400 });
    }
    query = query.eq("subject_id", subjectId);
  }
  if (topicId) {
    if (!uuidSchema.safeParse(topicId).success) {
      return NextResponse.json({ error: "Invalid topicId" }, { status: 400 });
    }
    query = query.eq("topic_id", topicId);
  }
  if (noteId) {
    if (!uuidSchema.safeParse(noteId).success) {
      return NextResponse.json({ error: "Invalid noteId" }, { status: 400 });
    }
    query = query.eq("note_id", noteId);
  }

  const { data, error: dbError } = await query;
  if (dbError) {
    const noteLinkColumnMissing = Boolean(noteId) &&
      (dbError.code === "42703" || dbError.code === "PGRST204" || /note_id/i.test(dbError.message));
    return NextResponse.json(
      {
        error: noteLinkColumnMissing
          ? "Note-linked drawings need database migration 003_note_drawings.sql. Run it in your Supabase SQL Editor, then refresh this note."
          : "Could not load drawings.",
      },
      { status: noteLinkColumnMissing ? 503 : 500 }
    );
  }
  return NextResponse.json({ drawings: data ?? [] });
}

export async function POST(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const parsed = await parseBody(request, drawingCreateSchema);
  if (parsed.error || !parsed.data) return parsed.error!;

  const sceneData = parsed.data.scene_data ?? {
    elements: [],
    appState: {},
    files: {},
  };

  if (parsed.data.note_id) {
    const { data: note } = await supabase
      .from("notes")
      .select("id, subject_id, topic_id")
      .eq("id", parsed.data.note_id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!note || note.subject_id !== parsed.data.subject_id || note.topic_id !== parsed.data.topic_id) {
      return NextResponse.json({ error: "Note must belong to the same subject and topic." }, { status: 400 });
    }
  }

  const { data, error: dbError } = await supabase
    .from("drawings")
    .insert({
      user_id: user.id,
      subject_id: parsed.data.subject_id,
      topic_id: parsed.data.topic_id,
      note_id: parsed.data.note_id,
      title: parsed.data.title,
      scene_data: sceneData,
      element_count: Array.isArray(sceneData.elements) ? sceneData.elements.length : 0,
      last_edited_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ drawing: data }, { status: 201 });
}
