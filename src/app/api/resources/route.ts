import { NextResponse } from "next/server";
import { parseBody, requireAuth } from "@/lib/api/auth";
import { extractYouTubeId } from "@/lib/utils";
import { resourceCreateSchema, uuidSchema } from "@/lib/validators/schemas";
import type { Resource } from "@/types/database";

export async function GET(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { searchParams } = new URL(request.url);
  const subjectId = searchParams.get("subjectId");
  const topicId = searchParams.get("topicId");

  let query = supabase
    .from("resources")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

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

  const rows = (data ?? []) as Resource[];
  const withSignedUrls = await Promise.all(
    rows.map(async (item) => {
      if (!item.storage_path) return item;
      const { data: signed } = await supabase.storage
        .from("learning-resources")
        .createSignedUrl(item.storage_path, 3600);
      return { ...item, signed_url: signed?.signedUrl ?? null };
    })
  );

  return NextResponse.json({ resources: withSignedUrls });
}

export async function POST(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const parsed = await parseBody(request, resourceCreateSchema);
  if (parsed.error || !parsed.data) return parsed.error!;

  const metadata = { ...parsed.data.metadata };
  if (parsed.data.resource_type === "youtube" && parsed.data.url) {
    const videoId = extractYouTubeId(parsed.data.url);
    if (videoId) {
      metadata.youtube_id = videoId;
    }
  }

  // Ensure storage_path is scoped to the authenticated user's folder
  if (
    parsed.data.storage_path &&
    !parsed.data.storage_path.startsWith(`${user.id}/`)
  ) {
    return NextResponse.json({ error: "Invalid storage path" }, { status: 403 });
  }

  const { data, error: dbError } = await supabase
    .from("resources")
    .insert({
      user_id: user.id,
      subject_id: parsed.data.subject_id,
      topic_id: parsed.data.topic_id,
      title: parsed.data.title,
      description: parsed.data.description,
      resource_type: parsed.data.resource_type,
      url: parsed.data.url,
      storage_path: parsed.data.storage_path,
      file_name: parsed.data.file_name,
      file_size: parsed.data.file_size,
      mime_type: parsed.data.mime_type,
      metadata,
    })
    .select()
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  let signedUrl: string | null = null;
  if (data.storage_path) {
    const { data: signed } = await supabase.storage
      .from("learning-resources")
      .createSignedUrl(data.storage_path, 3600);
    signedUrl = signed?.signedUrl ?? null;
  }

  return NextResponse.json(
    { resource: { ...data, signed_url: signedUrl } },
    { status: 201 }
  );
}
