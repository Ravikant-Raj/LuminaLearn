import { NextResponse } from "next/server";
import { parseBody, requireAuth } from "@/lib/api/auth";
import { countWords, extractPlainTextFromTiptap } from "@/lib/utils";
import { noteCreateSchema, uuidSchema } from "@/lib/validators/schemas";

const DEFAULT_TIPTAP_DOC = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export async function GET(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { searchParams } = new URL(request.url);
  const subjectId = searchParams.get("subjectId");
  const topicId = searchParams.get("topicId");

  let query = supabase
    .from("notes")
    .select("*")
    .eq("user_id", user.id)
    .order("is_pinned", { ascending: false })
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

  const { data, error: dbError } = await query;
  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ notes: data ?? [] });
}

export async function POST(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const parsed = await parseBody(request, noteCreateSchema);
  if (parsed.error || !parsed.data) return parsed.error!;

  const contentJson = parsed.data.content_json ?? DEFAULT_TIPTAP_DOC;
  const contentText =
    parsed.data.content_text || extractPlainTextFromTiptap(contentJson);

  const { data, error: dbError } = await supabase
    .from("notes")
    .insert({
      user_id: user.id,
      subject_id: parsed.data.subject_id,
      topic_id: parsed.data.topic_id,
      title: parsed.data.title,
      content_json: contentJson,
      content_text: contentText,
      word_count: countWords(contentText),
      last_edited_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ note: data }, { status: 201 });
}
