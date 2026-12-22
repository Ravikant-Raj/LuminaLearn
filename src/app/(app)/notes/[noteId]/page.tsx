import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { TiptapNoteEditor } from "@/components/editor/tiptap-note-editor";
import { ContinueLearningTracker } from "@/components/learning/progress-tracker";
import type { Note } from "@/types/database";

export default async function NoteDetailPage({
  params,
}: {
  params: Promise<{ noteId: string }>;
}) {
  const { noteId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: note } = await supabase
    .from("notes")
    .select("*")
    .eq("id", noteId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!note) notFound();

  const [subjectRes, topicRes, favRes, drawingsRes] = await Promise.all([
    supabase.from("subjects").select("id, title").eq("id", note.subject_id).maybeSingle(),
    note.topic_id
      ? supabase.from("topics").select("id, title").eq("id", note.topic_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("favorites")
      .select("id")
      .eq("user_id", user.id)
      .eq("entity_type", "note")
      .eq("note_id", noteId)
      .maybeSingle(),
    supabase
      .from("drawings")
      .select("*")
      .eq("user_id", user.id)
      .eq("note_id", noteId)
      .order("created_at", { ascending: true }),
  ]);

  return (
    <div className="space-y-4">
      <ContinueLearningTracker
        subjectId={note.subject_id}
        topicId={note.topic_id}
        noteId={note.id}
      />

      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <Link
          href={
            topicRes.data
              ? `/learning/${note.subject_id}/${topicRes.data.id}`
              : subjectRes.data
                ? `/learning/${subjectRes.data.id}`
                : "/notes"
          }
          className="inline-flex items-center gap-1.5 font-medium hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </Link>
        {subjectRes.data && (
          <>
            <span>/</span>
            <Link href={`/learning/${subjectRes.data.id}`} className="hover:underline">
              {subjectRes.data.title}
            </Link>
          </>
        )}
        {topicRes.data && (
          <>
            <span>/</span>
            <Link
              href={`/learning/${note.subject_id}/${topicRes.data.id}`}
              className="hover:underline"
            >
              {topicRes.data.title}
            </Link>
          </>
        )}
      </div>

      <TiptapNoteEditor
        note={note as Note}
        userId={user.id}
        initialFavorited={Boolean(favRes.data)}
        initialDrawings={drawingsRes.data ?? []}
        noteDrawingMigrationMissing={Boolean(
          drawingsRes.error &&
          (drawingsRes.error.code === "42703" || /note_id/i.test(drawingsRes.error.message))
        )}
      />
    </div>
  );
}
