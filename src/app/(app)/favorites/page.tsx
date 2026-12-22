import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  FavoritesClient,
  type HydratedFavorite,
} from "@/components/favorites/favorites-client";

export default async function FavoritesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [favsRes, subjectsRes, topicsRes, notesRes, drawingsRes, resourcesRes] =
    await Promise.all([
      supabase
        .from("favorites")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase.from("subjects").select("id, title, description").eq("user_id", user.id),
      supabase.from("topics").select("id, subject_id, title, status").eq("user_id", user.id),
      supabase.from("notes").select("id, title, word_count").eq("user_id", user.id),
      supabase.from("drawings").select("id, title, element_count").eq("user_id", user.id),
      supabase.from("resources").select("id, title, resource_type").eq("user_id", user.id),
    ]);

  const subjectMap = new Map((subjectsRes.data ?? []).map((s) => [s.id, s]));
  const topicMap = new Map((topicsRes.data ?? []).map((t) => [t.id, t]));
  const noteMap = new Map((notesRes.data ?? []).map((n) => [n.id, n]));
  const drawingMap = new Map((drawingsRes.data ?? []).map((d) => [d.id, d]));
  const resourceMap = new Map((resourcesRes.data ?? []).map((r) => [r.id, r]));

  const hydrated: HydratedFavorite[] = [];

  for (const fav of favsRes.data ?? []) {
    if (fav.entity_type === "subject" && fav.subject_id) {
      const s = subjectMap.get(fav.subject_id);
      if (s) {
        hydrated.push({
          favoriteId: fav.id,
          entityType: "subject",
          entityId: s.id,
          title: s.title,
          subtitle: s.description || "Subject",
          href: `/learning/${s.id}`,
        });
      }
    } else if (fav.entity_type === "topic" && fav.topic_id) {
      const t = topicMap.get(fav.topic_id);
      if (t) {
        hydrated.push({
          favoriteId: fav.id,
          entityType: "topic",
          entityId: t.id,
          title: t.title,
          subtitle: `Topic · ${t.status.replace("_", " ")}`,
          href: `/learning/${t.subject_id}/${t.id}`,
        });
      }
    } else if (fav.entity_type === "note" && fav.note_id) {
      const n = noteMap.get(fav.note_id);
      if (n) {
        hydrated.push({
          favoriteId: fav.id,
          entityType: "note",
          entityId: n.id,
          title: n.title,
          subtitle: `${n.word_count} words`,
          href: `/notes/${n.id}`,
        });
      }
    } else if (fav.entity_type === "drawing" && fav.drawing_id) {
      const d = drawingMap.get(fav.drawing_id);
      if (d) {
        hydrated.push({
          favoriteId: fav.id,
          entityType: "drawing",
          entityId: d.id,
          title: d.title,
          subtitle: `${d.element_count} canvas elements`,
          href: `/drawings/${d.id}`,
        });
      }
    } else if (fav.entity_type === "resource" && fav.resource_id) {
      const r = resourceMap.get(fav.resource_id);
      if (r) {
        hydrated.push({
          favoriteId: fav.id,
          entityType: "resource",
          entityId: r.id,
          title: r.title,
          subtitle: r.resource_type.toUpperCase(),
          href: `/resources`,
        });
      }
    }
  }

  return <FavoritesClient initialItems={hydrated} />;
}
