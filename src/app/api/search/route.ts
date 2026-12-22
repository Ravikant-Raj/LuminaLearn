import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import type { SearchResultItem } from "@/types/database";

export async function GET(request: Request) {
  const { error, supabase, user } = await requireAuth();
  if (error || !supabase || !user) return error!;

  const { searchParams } = new URL(request.url);
  const rawQuery = (searchParams.get("q") ?? "").trim();

  if (!rawQuery) {
    return NextResponse.json({ results: [] });
  }

  const pattern = `%${rawQuery.replace(/[%_]/g, "\\$&")}%`;

  const [subjectsRes, topicsRes, notesRes, drawingsRes, resourcesRes] = await Promise.all([
    supabase
      .from("subjects")
      .select("id, title, description, updated_at")
      .eq("user_id", user.id)
      .or(`title.ilike.${pattern},description.ilike.${pattern}`)
      .limit(8),
    supabase
      .from("topics")
      .select("id, subject_id, title, description, status, updated_at")
      .eq("user_id", user.id)
      .or(`title.ilike.${pattern},description.ilike.${pattern}`)
      .limit(10),
    supabase
      .from("notes")
      .select("id, title, content_text, updated_at")
      .eq("user_id", user.id)
      .or(`title.ilike.${pattern},content_text.ilike.${pattern}`)
      .limit(10),
    supabase
      .from("drawings")
      .select("id, title, element_count, updated_at")
      .eq("user_id", user.id)
      .ilike("title", pattern)
      .limit(8),
    supabase
      .from("resources")
      .select("id, title, description, resource_type, url, updated_at")
      .eq("user_id", user.id)
      .or(`title.ilike.${pattern},description.ilike.${pattern},url.ilike.${pattern}`)
      .limit(8),
  ]);

  const results: SearchResultItem[] = [
    ...(subjectsRes.data ?? []).map((s) => ({
      id: s.id,
      entity_type: "subject" as const,
      title: s.title,
      subtitle: s.description || "Subject",
      href: `/learning/${s.id}`,
      updated_at: s.updated_at,
    })),
    ...(topicsRes.data ?? []).map((t) => ({
      id: t.id,
      entity_type: "topic" as const,
      title: t.title,
      subtitle: `Topic · ${t.status.replace("_", " ")}`,
      href: `/learning/${t.subject_id}/${t.id}`,
      updated_at: t.updated_at,
    })),
    ...(notesRes.data ?? []).map((n) => ({
      id: n.id,
      entity_type: "note" as const,
      title: n.title,
      subtitle: n.content_text ? n.content_text.slice(0, 90) : "Empty note",
      href: `/notes/${n.id}`,
      updated_at: n.updated_at,
    })),
    ...(drawingsRes.data ?? []).map((d) => ({
      id: d.id,
      entity_type: "drawing" as const,
      title: d.title,
      subtitle: `Whiteboard · ${d.element_count} elements`,
      href: `/drawings/${d.id}`,
      updated_at: d.updated_at,
    })),
    ...(resourcesRes.data ?? []).map((r) => ({
      id: r.id,
      entity_type: "resource" as const,
      title: r.title,
      subtitle: `${r.resource_type.toUpperCase()} · ${r.url || r.description || "Uploaded file"}`,
      href: `/resources?highlight=${r.id}`,
      updated_at: r.updated_at,
    })),
  ];

  results.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return NextResponse.json({ results });
}
