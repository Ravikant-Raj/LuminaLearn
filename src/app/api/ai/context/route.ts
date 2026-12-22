import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";

const MAX_CONTEXT_CHARS = 48_000;

export async function GET() {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const [subjectsRes, topicsRes, notesRes, drawingsRes, resourcesRes] = await Promise.all([
    supabase
      .from("subjects")
      .select("id, title, description")
      .eq("user_id", user.id)
      .eq("is_archived", false)
      .order("sort_order")
      .limit(500),
    supabase
      .from("topics")
      .select("id, title, description, status, subject_id")
      .eq("user_id", user.id)
      .order("created_at")
      .limit(2000),
    supabase
      .from("notes")
      .select("title, content_text, subject_id, topic_id, last_edited_at")
      .eq("user_id", user.id)
      .order("last_edited_at", { ascending: false })
      .limit(500),
    supabase
      .from("drawings")
      .select("title, element_count, subject_id, topic_id")
      .eq("user_id", user.id)
      .order("last_edited_at", { ascending: false })
      .limit(500),
    supabase
      .from("resources")
      .select("title, description, resource_type, subject_id, topic_id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  const failed = [subjectsRes, topicsRes, notesRes, drawingsRes, resourcesRes].find(
    (result) => result.error
  );
  if (failed?.error) {
    return NextResponse.json({ error: "Could not load your learning content." }, { status: 500 });
  }

  const subjectTitles = new Map((subjectsRes.data ?? []).map((row) => [row.id, row.title]));
  const topicTitles = new Map((topicsRes.data ?? []).map((row) => [row.id, row.title]));
  const sections = [
    "SUBJECTS",
    ...(subjectsRes.data ?? []).map((row) => `- ${row.title}: ${row.description || ""}`),
    "TOPICS",
    ...(topicsRes.data ?? []).map(
      (row) => `- ${subjectTitles.get(row.subject_id) ?? "Subject"} / ${row.title} (${row.status}): ${row.description || ""}`
    ),
    "NOTES",
    ...(notesRes.data ?? []).map(
      (row) =>
        `- ${subjectTitles.get(row.subject_id) ?? "Subject"}${row.topic_id ? ` / ${topicTitles.get(row.topic_id) ?? "Topic"}` : ""} / ${row.title}\n${row.content_text || ""}`
    ),
    "DRAWINGS",
    ...(drawingsRes.data ?? []).map(
      (row) => `- ${subjectTitles.get(row.subject_id) ?? "Subject"}${row.topic_id ? ` / ${topicTitles.get(row.topic_id) ?? "Topic"}` : ""} / ${row.title} (${row.element_count} elements)`
    ),
    "RESOURCES",
    ...(resourcesRes.data ?? []).map(
      (row) => `- ${subjectTitles.get(row.subject_id) ?? "Subject"}${row.topic_id ? ` / ${topicTitles.get(row.topic_id) ?? "Topic"}` : ""} / ${row.title} (${row.resource_type}): ${row.description || ""}`
    ),
  ];
  const context = sections.join("\n").slice(0, MAX_CONTEXT_CHARS);

  return NextResponse.json({
    context,
    truncated: sections.join("\n").length > MAX_CONTEXT_CHARS,
    counts: {
      subjects: subjectsRes.data?.length ?? 0,
      topics: topicsRes.data?.length ?? 0,
      notes: notesRes.data?.length ?? 0,
      drawings: drawingsRes.data?.length ?? 0,
      resources: resourcesRes.data?.length ?? 0,
    },
  });
}
