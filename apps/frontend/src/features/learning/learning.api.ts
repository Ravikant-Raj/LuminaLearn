import { supabase } from "../../supabase";
import { invalidateUserCache, readThrough } from "../../api-cache";
import type { Subject, SubjectListResponse, SubjectWorkspace, Topic, TopicStatus } from "./learning.types";

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!supabase) throw new Error("Supabase is not configured. Check the frontend environment file.");
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error("Your session expired. Sign in again.");
  const url = `${API_URL}/api/learning${path}`;
  const load = async () => {
    const response = await fetch(url, { ...init, headers: { Authorization: `Bearer ${session.access_token}`, ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers } });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "The learning request failed.");
    return result as T;
  };
  if ((init.method ?? "GET").toUpperCase() === "GET") return readThrough(session.user.id, url, load, path.endsWith("/workspace") ? 8_000 : 15_000);
  const result = await load();
  invalidateUserCache(session.user.id);
  return result;
}

export const learningApi = {
  listSubjects: () => request<SubjectListResponse>("/subjects"),
  createSubject: async (input: { title: string; description: string; color: string }) => (await request<{ subject: Subject }>("/subjects", { method: "POST", body: JSON.stringify(input) })).subject,
  updateSubject: async (id: string, input: { title: string; description: string; color: string }) => (await request<{ subject: Subject }>(`/subjects/${id}`, { method: "PATCH", body: JSON.stringify(input) })).subject,
  deleteSubject: (id: string) => request<{ subject: { id: string } }>(`/subjects/${id}`, { method: "DELETE" }),
  toggleSubjectFavorite: async (id: string) => (await request<{ favorited: boolean }>(`/subjects/${id}/favorite`, { method: "POST" })).favorited,
  getWorkspace: (id: string) => request<SubjectWorkspace>(`/subjects/${id}/workspace`),
  createTopic: async (input: { subject_id: string; parent_id: string | null; title: string; description: string; status: TopicStatus; is_folder: boolean }) => (await request<{ topic: Topic }>("/topics", { method: "POST", body: JSON.stringify(input) })).topic,
  updateTopic: async (id: string, input: Partial<Pick<Topic, "parent_id" | "title" | "description" | "status" | "is_folder">>) => (await request<{ topic: Topic }>(`/topics/${id}`, { method: "PATCH", body: JSON.stringify(input) })).topic,
  deleteTopic: (id: string) => request<{ topic: { id: string } }>(`/topics/${id}`, { method: "DELETE" }),
  toggleTopicFavorite: async (id: string) => (await request<{ favorited: boolean }>(`/topics/${id}/favorite`, { method: "POST" })).favorited,
};
