import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SubjectWorkspaceClient } from "@/components/learning/subject-workspace-client";
import type { Subject, Topic } from "@/types/database";

export default async function SubjectDetailPage({
  params,
}: {
  params: Promise<{ subjectId: string }>;
}) {
  const { subjectId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: subject } = await supabase
    .from("subjects")
    .select("*")
    .eq("id", subjectId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!subject) {
    notFound();
  }

  const [topicsRes, favRes, notesCountRes, drawingsCountRes, resourcesCountRes] =
    await Promise.all([
      supabase
        .from("topics")
        .select("*")
        .eq("subject_id", subjectId)
        .eq("user_id", user.id)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("favorites")
        .select("topic_id")
        .eq("user_id", user.id)
        .eq("entity_type", "topic")
        .not("topic_id", "is", null),
      supabase
        .from("notes")
        .select("id", { count: "exact", head: true })
        .eq("subject_id", subjectId)
        .eq("user_id", user.id),
      supabase
        .from("drawings")
        .select("id", { count: "exact", head: true })
        .eq("subject_id", subjectId)
        .eq("user_id", user.id),
      supabase
        .from("resources")
        .select("id", { count: "exact", head: true })
        .eq("subject_id", subjectId)
        .eq("user_id", user.id),
    ]);

  return (
    <SubjectWorkspaceClient
      subject={subject as Subject}
      initialTopics={(topicsRes.data ?? []) as Topic[]}
      initialFavoriteTopicIds={(favRes.data ?? []).map((f) => f.topic_id as string)}
      stats={{
        notesCount: notesCountRes.count ?? 0,
        drawingsCount: drawingsCountRes.count ?? 0,
        resourcesCount: resourcesCountRes.count ?? 0,
      }}
    />
  );
}
