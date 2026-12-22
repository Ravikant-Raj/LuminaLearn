import { NextResponse } from "next/server";
import { parseBody, requireAuth } from "@/lib/api/auth";
import { favoriteToggleSchema } from "@/lib/validators/schemas";

const COLUMN_BY_TYPE = {
  subject: "subject_id",
  topic: "topic_id",
  note: "note_id",
  drawing: "drawing_id",
  resource: "resource_id",
} as const;

export async function GET() {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { data, error: dbError } = await supabase
    .from("favorites")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ favorites: data ?? [] });
}

export async function POST(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const parsed = await parseBody(request, favoriteToggleSchema);
  if (parsed.error || !parsed.data) return parsed.error!;

  const { entity_type, entity_id } = parsed.data;
  const col = COLUMN_BY_TYPE[entity_type];

  const { data: existing } = await supabase
    .from("favorites")
    .select("id")
    .eq("user_id", user.id)
    .eq("entity_type", entity_type)
    .eq(col, entity_id)
    .maybeSingle();

  if (existing) {
    const { error: delError } = await supabase
      .from("favorites")
      .delete()
      .eq("id", existing.id)
      .eq("user_id", user.id);

    if (delError) {
      return NextResponse.json({ error: delError.message }, { status: 500 });
    }
    return NextResponse.json({ favorited: false });
  }

  const { error: insError } = await supabase.from("favorites").insert({
    user_id: user.id,
    entity_type,
    [col]: entity_id,
  });

  if (insError) {
    return NextResponse.json({ error: insError.message }, { status: 500 });
  }
  return NextResponse.json({ favorited: true }, { status: 201 });
}
