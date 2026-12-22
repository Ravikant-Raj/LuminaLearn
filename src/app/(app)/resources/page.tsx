import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ResourcesClient } from "@/components/resources/resources-client";
import type { Resource, Subject, Topic } from "@/types/database";

export default async function ResourcesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [resourcesRes, subjectsRes, topicsRes, favRes] = await Promise.all([
    supabase
      .from("resources")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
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
    <ResourcesClient
      userId={user.id}
      initialResources={signedResources}
      subjects={(subjectsRes.data ?? []) as Subject[]}
      topics={(topicsRes.data ?? []) as Topic[]}
      initialFavoriteIds={(favRes.data ?? []).map((f) => f.resource_id as string)}
    />
  );
}
