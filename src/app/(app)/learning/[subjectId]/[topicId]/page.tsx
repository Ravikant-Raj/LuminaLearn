import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TopicWorkspaceClient } from "@/components/learning/topic-workspace-client";
import type { Drawing, Note, Resource, Subject, Topic } from "@/types/database";

export default async function TopicDetailPage({
  params,
}: {
  params: Promise<{ subjectId: string; topicId: string }>;
}) {
  const { subjectId, topicId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [subjectRes, topicRes] = await Promise.all([
    supabase
      .from("subjects")
      .select("*")
      .eq("id", subjectId)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("topics")
      .select("*")
      .eq("id", topicId)
      .eq("subject_id", subjectId)
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (!subjectRes.data || !topicRes.data) {
    notFound();
  }

  const topic = topicRes.data as Topic;

  const [
    parentRes,
    subtopicsRes,
    notesRes,
    drawingsRes,
    resourcesRes,
    topicFavRes,
    resFavsRes,
  ] = await Promise.all([
    topic.parent_id
      ? supabase
          .from("topics")
          .select("*")
          .eq("id", topic.parent_id)
          .eq("user_id", user.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("topics")
      .select("*")
      .eq("parent_id", topicId)
      .eq("user_id", user.id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("notes")
      .select("*")
      .eq("topic_id", topicId)
      .eq("user_id", user.id)
      .order("is_pinned", { ascending: false })
      .order("last_edited_at", { ascending: false }),
    supabase
      .from("drawings")
      .select("*")
      .eq("topic_id", topicId)
      .eq("user_id", user.id)
      .order("last_edited_at", { ascending: false }),
    supabase
      .from("resources")
      .select("*")
      .eq("topic_id", topicId)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("favorites")
      .select("id")
      .eq("user_id", user.id)
      .eq("entity_type", "topic")
      .eq("topic_id", topicId)
      .maybeSingle(),
    supabase
      .from("favorites")
      .select("resource_id")
      .eq("user_id", user.id)
      .eq("entity_type", "resource")
      .not("resource_id", "is", null),
  ]);

  const rawResources = (resourcesRes.data ?? []) as Resource[];
  const signedResources = await Promise.all(
    rawResources.map(async (item) => {
      if (!item.storage_path) return item;
      const { data: signed } = await supabase.storage
        .from("learning-resources")
        .createSignedUrl(item.storage_path, 3600);
      return { ...item, signed_url: signed?.signedUrl ?? null };
    })
  );

  return (
    <TopicWorkspaceClient
      userId={user.id}
      subject={subjectRes.data as Subject}
      topic={topic}
      parentTopic={(parentRes.data as Topic) ?? null}
      initialSubtopics={(subtopicsRes.data ?? []) as Topic[]}
      initialNotes={(notesRes.data ?? []) as Note[]}
      initialDrawings={(drawingsRes.data ?? []) as Drawing[]}
      initialResources={signedResources}
      initialFavorited={Boolean(topicFavRes.data)}
      initialResourceFavoriteIds={(resFavsRes.data ?? []).map(
        (f) => f.resource_id as string
      )}
    />
  );
}
