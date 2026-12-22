import { NextResponse } from "next/server";
import { parseBody, requireAuth } from "@/lib/api/auth";
import { topicCreateSchema, uuidSchema } from "@/lib/validators/schemas";

export async function GET(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { searchParams } = new URL(request.url);
  const subjectId = searchParams.get("subjectId");

  let query = supabase
    .from("topics")
    .select("*")
    .eq("user_id", user.id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (subjectId) {
    if (!uuidSchema.safeParse(subjectId).success) {
      return NextResponse.json({ error: "Invalid subjectId" }, { status: 400 });
    }
    query = query.eq("subject_id", subjectId);
  }

  const { data, error: dbError } = await query;
  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ topics: data ?? [] });
}

export async function POST(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const parsed = await parseBody(request, topicCreateSchema);
  if (parsed.error || !parsed.data) return parsed.error!;

  const { subject_id, parent_id, title, description, status, is_folder, sort_order } =
    parsed.data;

  // Verify subject belongs to user
  const { data: subject } = await supabase
    .from("subjects")
    .select("id")
    .eq("id", subject_id)
    .eq("user_id", user.id)
    .single();

  if (!subject) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 });
  }

  if (parent_id) {
    const { data: parentTopic } = await supabase
      .from("topics")
      .select("id, subject_id")
      .eq("id", parent_id)
      .eq("user_id", user.id)
      .single();

    if (!parentTopic || parentTopic.subject_id !== subject_id) {
      return NextResponse.json(
        { error: "Parent topic must belong to the same subject" },
        { status: 400 }
      );
    }
  }

  const { data, error: dbError } = await supabase
    .from("topics")
    .insert({
      user_id: user.id,
      subject_id,
      parent_id,
      title,
      description,
      status,
      is_folder,
      sort_order,
      completed_at: status === "completed" ? new Date().toISOString() : null,
      last_accessed_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ topic: data }, { status: 201 });
}
