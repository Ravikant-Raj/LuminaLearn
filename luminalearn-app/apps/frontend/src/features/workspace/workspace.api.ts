import { supabase } from "../../supabase";
import { invalidateUserCache, readThrough } from "../../api-cache";
const apiUrl = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";
async function request<T>(path: string, init: RequestInit = {}): Promise<T> { if (!supabase) throw new Error("Supabase is not configured."); const { data: { session } } = await supabase.auth.getSession(); if (!session?.access_token) throw new Error("Your session expired. Sign in again."); const url = `${apiUrl}/api${path}`; const load = async () => { const response = await fetch(url, { ...init, headers: { Authorization: `Bearer ${session.access_token}`, ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers } }); const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result.error || "Request failed."); return result as T; }; if ((init.method ?? "GET").toUpperCase() === "GET") return readThrough(session.user.id, url, load, path.startsWith("/search?") ? 5_000 : 12_000); const result = await load(); invalidateUserCache(session.user.id); return result; }
export type SearchResult = { id: string; entity_type: string; title: string; subtitle: string; href: string; updated_at: string };
export type Resource = { id: string; subject_id: string; topic_id: string | null; title: string; description: string; resource_type: string; url: string | null; storage_path: string | null; file_name: string | null; file_size: number | null; signed_url: string | null; created_at: string };
export const workspaceApi = {
  search: async (q: string) => (await request<{ results: SearchResult[] }>(`/search?q=${encodeURIComponent(q)}`)).results,
  favorites: async () => (await request<{ favorites: Array<{ favoriteId: string; entityType: string; entityId: string; title: string; subtitle: string; href: string }> }>("/favorites")).favorites,
  toggleFavorite: async (entity_type: string, entity_id: string) => (await request<{ favorited: boolean }>("/favorites", { method: "POST", body: JSON.stringify({ entity_type, entity_id }) })).favorited,
  profile: async () => (await request<{ profile: { email: string | null; full_name: string; theme_preference: "system" | "light" | "dark" } }>("/profile")).profile,
  updateProfile: async (input: { full_name: string; theme_preference: string }) => (await request<{ profile: unknown }>("/profile", { method: "PATCH", body: JSON.stringify(input) })).profile,
  aiContext: () => request<{ context: string; truncated: boolean; counts: Record<string, number> }>("/ai/context"),
  resources: async () => request<{ resources: Resource[]; subjects: Array<{ id: string; title: string; color: string }>; topics: Array<{ id: string; subject_id: string; title: string }>; favoriteIds: string[] }>("/resources"),
  createResource: async (input: Record<string, unknown>) => (await request<{ resource: Resource }>("/resources", { method: "POST", body: JSON.stringify(input) })).resource,
  deleteResource: (id: string) => request<{ deleted: true }>(`/resources/${id}`, { method: "DELETE" }),
};
