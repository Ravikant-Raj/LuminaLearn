import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { SubjectsClient } from "@/components/learning/subjects-client";
import type { Subject } from "@/types/database";

export default async function LearningPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [subjectsRes, topicsRes, favRes] = await Promise.all([
    supabase
      .from("subjects")
      .select("*")
      .eq("user_id", user.id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase.from("topics").select("id, subject_id, status").eq("user_id", user.id),
    supabase
      .from("favorites")
      .select("subject_id")
      .eq("user_id", user.id)
      .eq("entity_type", "subject")
      .not("subject_id", "is", null),
  ]);

  const topicCounts: Record<string, { total: number; completed: number }> = {};
  for (const t of topicsRes.data ?? []) {
    if (!topicCounts[t.subject_id]) {
      topicCounts[t.subject_id] = { total: 0, completed: 0 };
    }
    topicCounts[t.subject_id].total += 1;
    if (t.status === "completed") {
      topicCounts[t.subject_id].completed += 1;
    }
  }

  return (
    <Suspense fallback={<div className="text-sm text-zinc-500">Loading subjects...</div>}>
      <SubjectsClient
        initialSubjects={(subjectsRes.data ?? []) as Subject[]}
        initialFavoriteIds={(favRes.data ?? []).map((f) => f.subject_id as string)}
        topicCounts={topicCounts}
      />
    </Suspense>
  );
}
