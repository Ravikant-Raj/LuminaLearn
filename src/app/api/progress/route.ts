import { NextResponse } from "next/server";
import { parseBody, requireAuth } from "@/lib/api/auth";
import { progressUpdateSchema } from "@/lib/validators/schemas";

export async function GET() {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { data, error: dbError } = await supabase
    .from("learning_progress")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ progress: data ?? null });
}

export async function POST(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const parsed = await parseBody(request, progressUpdateSchema);
  if (parsed.error || !parsed.data) return parsed.error!;

  const now = new Date().toISOString();

  if (parsed.data.last_topic_id) {
    await supabase
      .from("topics")
      .update({ last_accessed_at: now })
      .eq("id", parsed.data.last_topic_id)
      .eq("user_id", user.id);
  }

  const { data, error: dbError } = await supabase
    .from("learning_progress")
    .upsert(
      {
        user_id: user.id,
        ...parsed.data,
        last_visited_at: now,
      },
      { onConflict: "user_id" }
    )
    .select()
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ progress: data });
}
