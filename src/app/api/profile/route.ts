import { NextResponse } from "next/server";
import { parseBody, requireAuth } from "@/lib/api/auth";
import { profileUpdateSchema } from "@/lib/validators/schemas";

export async function GET() {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { data, error: dbError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({
    profile: data ?? {
      id: user.id,
      email: user.email ?? null,
      full_name: (user.user_metadata?.full_name as string | undefined) ?? "",
      avatar_url: (user.user_metadata?.avatar_url as string | undefined) ?? null,
      theme_preference: "system",
    },
  });
}

export async function PATCH(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const parsed = await parseBody(request, profileUpdateSchema);
  if (parsed.error || !parsed.data) return parsed.error!;

  const { data, error: dbError } = await supabase
    .from("profiles")
    .upsert(
      {
        id: user.id,
        email: user.email ?? null,
        ...parsed.data,
      },
      { onConflict: "id" }
    )
    .select()
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ profile: data });
}
