import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ExcalidrawCanvas } from "@/components/whiteboard/excalidraw-canvas";
import { ContinueLearningTracker } from "@/components/learning/progress-tracker";
import type { Drawing } from "@/types/database";

export default async function DrawingDetailPage({
  params,
}: {
  params: Promise<{ drawingId: string }>;
}) {
  const { drawingId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: drawing } = await supabase
    .from("drawings")
    .select("*")
    .eq("id", drawingId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!drawing) notFound();

  const [subjectRes, topicRes, favRes] = await Promise.all([
    supabase.from("subjects").select("id, title").eq("id", drawing.subject_id).maybeSingle(),
    drawing.topic_id
      ? supabase.from("topics").select("id, title").eq("id", drawing.topic_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("favorites")
      .select("id")
      .eq("user_id", user.id)
      .eq("entity_type", "drawing")
      .eq("drawing_id", drawingId)
      .maybeSingle(),
  ]);

  return (
    <div className="space-y-4">
      <ContinueLearningTracker
        subjectId={drawing.subject_id}
        topicId={drawing.topic_id}
        drawingId={drawing.id}
      />

      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <Link
          href={
            topicRes.data
              ? `/learning/${drawing.subject_id}/${topicRes.data.id}`
              : subjectRes.data
                ? `/learning/${subjectRes.data.id}`
                : "/drawings"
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
              href={`/learning/${drawing.subject_id}/${topicRes.data.id}`}
              className="hover:underline"
            >
              {topicRes.data.title}
            </Link>
          </>
        )}
      </div>

      <ExcalidrawCanvas
        drawing={drawing as Drawing}
        initialFavorited={Boolean(favRes.data)}
      />
    </div>
  );
}
