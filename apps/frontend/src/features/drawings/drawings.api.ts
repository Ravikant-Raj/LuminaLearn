import { supabase } from "../../supabase";
import { invalidateUserCache, readThrough } from "../../api-cache";
import type { Drawing, DrawingDetailData, DrawingScene, DrawingsListData } from "./drawings.types";

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!supabase) throw new Error("Supabase is not configured. Check the frontend environment file.");
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error("Your session expired. Sign in again.");
  const url = `${API_URL}/api/drawings${path}`;
  const load = async () => {
    const response = await fetch(url, { ...init, headers: { Authorization: `Bearer ${session.access_token}`, ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers } });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "The drawings request failed.");
    return result as T;
  };
  if ((init.method ?? "GET").toUpperCase() === "GET") return readThrough(session.user.id, url, load, path === "/" || path.startsWith("/?") ? 10_000 : 20_000);
  const result = await load();
  invalidateUserCache(session.user.id);
  return result;
}

export const drawingsApi = {
  list: (filters: { subjectId?: string; topicId?: string; noteId?: string } = {}) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ subjectId: filters.subjectId, topicId: filters.topicId, noteId: filters.noteId })) if (value) params.set(key, value);
    const query = params.toString();
    return request<DrawingsListData>(query ? `/?${query}` : "/");
  },
  get: (id: string) => request<DrawingDetailData>(`/${id}`),
  create: async (input: { subject_id: string; topic_id: string | null; note_id?: string; title: string }) => (await request<{ drawing: Drawing }>("/", { method: "POST", body: JSON.stringify(input) })).drawing,
  update: async (id: string, input: { title?: string; scene_data?: DrawingScene }) => (await request<{ drawing: Drawing }>(`/${id}`, { method: "PATCH", body: JSON.stringify(input) })).drawing,
  delete: (id: string) => request<{ deleted: true }>(`/${id}`, { method: "DELETE" }),
  toggleFavorite: async (id: string) => (await request<{ favorited: boolean }>(`/${id}/favorite`, { method: "POST" })).favorited,
};
