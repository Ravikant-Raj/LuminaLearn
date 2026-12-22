import { NextResponse } from "next/server";
import { parseBody, requireAuth } from "@/lib/api/auth";
import { subjectCreateSchema } from "@/lib/validators/schemas";

export async function GET() {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { data, error: dbError } = await supabase
    .from("subjects")
    .select("*")
    .eq("user_id", user.id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ subjects: data ?? [] });
}

export async function POST(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const parsed = await parseBody(request, subjectCreateSchema);
  if (parsed.error || !parsed.data) return parsed.error!;

  const { data, error: dbError } = await supabase
    .from("subjects")
    .insert({
      user_id: user.id,
      title: parsed.data.title,
      description: parsed.data.description,
      icon: parsed.data.icon,
      color: parsed.data.color,
    })
    .select()
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ subject: data }, { status: 201 });
}
