import { createClient } from "@/lib/supabase/server";
import { DrawingsIndexClient } from "@/components/whiteboard/drawings-index-client";
import type { Drawing, Subject, Topic } from "@/types/database";

export default async function DrawingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [drawingsRes, subjectsRes, topicsRes] = await Promise.all([
    supabase
      .from("drawings")
      .select("*")
      .eq("user_id", user.id)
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
    <DrawingsIndexClient
      initialDrawings={(drawingsRes.data ?? []) as Drawing[]}
      subjects={(subjectsRes.data ?? []) as Subject[]}
      topics={(topicsRes.data ?? []) as Topic[]}
    />
  );
}
