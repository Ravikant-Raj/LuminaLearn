import { supabase } from "../../supabase";
import { invalidateUserCache, readThrough } from "../../api-cache";
import type { JSONContent } from "@tiptap/core";
import type { Note, NoteDetailData, NotesListData } from "./notes.types";

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!supabase) throw new Error("Supabase is not configured. Check the frontend environment file.");
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error("Your session expired. Sign in again.");
  const url = `${API_URL}/api/notes${path}`;
  const load = async () => {
    const response = await fetch(url, { ...init, headers: { Authorization: `Bearer ${session.access_token}`, ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "The notes request failed.");
    return data as T;
  };
  if ((init.method ?? "GET").toUpperCase() === "GET") return readThrough(session.user.id, url, load, path === "/" || path.startsWith("/?") ? 10_000 : 20_000);
  const result = await load();
  invalidateUserCache(session.user.id);
  return result;
}

const emptyDoc: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };

export const notesApi = {
  list: (filters: { subjectId?: string; topicId?: string } = {}) => { const params = new URLSearchParams(); if (filters.subjectId) params.set("subjectId", filters.subjectId); if (filters.topicId) params.set("topicId", filters.topicId); const query = params.toString(); return request<NotesListData>(query ? `/?${query}` : "/"); },
  get: (id: string) => request<NoteDetailData>(`/${id}`),
  create: async (input: { subject_id: string; topic_id: string | null; title: string }) => (await request<{ note: Note }>("/", { method: "POST", body: JSON.stringify({ ...input, content_json: emptyDoc }) })).note,
  update: async (id: string, input: { title?: string; content_json?: JSONContent; is_pinned?: boolean }) => (await request<{ note: Note }>(`/${id}`, { method: "PATCH", body: JSON.stringify(input) })).note,
  delete: (id: string) => request<{ deleted: true }>(`/${id}`, { method: "DELETE" }),
  toggleFavorite: async (id: string) => (await request<{ favorited: boolean }>(`/${id}/favorite`, { method: "POST" })).favorited,
};
