import { createClient } from "@/lib/supabase/server";
import { NotesIndexClient } from "@/components/editor/notes-index-client";
import type { Note, Subject, Topic } from "@/types/database";

export default async function NotesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [notesRes, subjectsRes, topicsRes] = await Promise.all([
    supabase
      .from("notes")
      .select("*")
      .eq("user_id", user.id)
      .order("is_pinned", { ascending: false })
      .order("last_edited_at", { ascending: false }),
    supabase
      .from("subjects")
      .select("*")
      .eq("user_id", user.id)
      .order("title", { ascending: true }),
    supabase
      .from("topics")
      .select("*")
      .eq("user_id", user.id)
      .order("title", { ascending: true }),
  ]);

  return (
    <NotesIndexClient
      initialNotes={(notesRes.data ?? []) as Note[]}
      subjects={(subjectsRes.data ?? []) as Subject[]}
      topics={(topicsRes.data ?? []) as Topic[]}
    />
  );
}
