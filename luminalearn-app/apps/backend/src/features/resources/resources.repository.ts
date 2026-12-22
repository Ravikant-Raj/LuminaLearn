import type { SupabaseClient, User } from "@supabase/supabase-js";
export class ResourcesRepository {
  constructor(private readonly db: SupabaseClient, private readonly user: User) {}
  async list(filters: { subjectId?: string; topicId?: string }) {
    let query = this.db.from("resources").select("*").eq("user_id", this.user.id).order("created_at", { ascending: false });
    if (filters.subjectId) query = query.eq("subject_id", filters.subjectId);
    if (filters.topicId) query = query.eq("topic_id", filters.topicId);
    const [resources, subjects, topics, favorites] = await Promise.all([query, this.db.from("subjects").select("id,title,color").eq("user_id", this.user.id).order("title"), this.db.from("topics").select("id,subject_id,title,parent_id").eq("user_id", this.user.id).order("title"), this.db.from("favorites").select("resource_id").eq("user_id", this.user.id).eq("entity_type", "resource").not("resource_id", "is", null)]);
    for (const result of [resources, subjects, topics, favorites]) if (result.error) throw result.error;
    return { resources: resources.data ?? [], subjects: subjects.data ?? [], topics: topics.data ?? [], favoriteIds: (favorites.data ?? []).map((item) => item.resource_id) };
  }
  async get(id: string) { const { data, error } = await this.db.from("resources").select("*").eq("id", id).eq("user_id", this.user.id).maybeSingle(); if (error) throw error; return data; }
  async subjectExists(id: string) { const { data, error } = await this.db.from("subjects").select("id").eq("id", id).eq("user_id", this.user.id).maybeSingle(); if (error) throw error; return Boolean(data); }
  async topic(id: string) { const { data, error } = await this.db.from("topics").select("id,subject_id").eq("id", id).eq("user_id", this.user.id).maybeSingle(); if (error) throw error; return data; }
  async create(input: Record<string, unknown>) { const { data, error } = await this.db.from("resources").insert({ ...input, user_id: this.user.id }).select().single(); if (error) throw error; return data; }
  async delete(id: string) { const { data, error } = await this.db.from("resources").delete().eq("id", id).eq("user_id", this.user.id).select("id,storage_path").maybeSingle(); if (error) throw error; return data; }
  async toggleFavorite(id: string) {
    const { data, error } = await this.db.from("favorites").select("id").eq("user_id", this.user.id).eq("entity_type", "resource").eq("resource_id", id).maybeSingle(); if (error) throw error;
    if (data) { const { error: removeError } = await this.db.from("favorites").delete().eq("id", data.id); if (removeError) throw removeError; return false; }
    const { error: addError } = await this.db.from("favorites").insert({ user_id: this.user.id, entity_type: "resource", resource_id: id }); if (addError) throw addError; return true;
  }
}
