import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { SubjectInput, TopicInput, TopicPatch } from "./learning.types.js";

export class LearningRepository {
  constructor(private readonly db: SupabaseClient, private readonly user: User) {}

  async listSubjects() {
    const [subjects, topics, favorites] = await Promise.all([
      this.db.from("subjects").select("*").eq("user_id", this.user.id).order("sort_order").order("created_at"),
      this.db.from("topics").select("id,subject_id,status").eq("user_id", this.user.id),
      this.db.from("favorites").select("subject_id").eq("user_id", this.user.id).eq("entity_type", "subject").not("subject_id", "is", null),
    ]);
    if (subjects.error) throw subjects.error;
    if (topics.error) throw topics.error;
    if (favorites.error) throw favorites.error;
    const topicCounts: Record<string, { total: number; completed: number }> = {};
    for (const topic of topics.data ?? []) {
      const count = topicCounts[topic.subject_id] ??= { total: 0, completed: 0 };
      count.total += 1;
      if (topic.status === "completed") count.completed += 1;
    }
    return { subjects: subjects.data ?? [], topicCounts, favoriteIds: (favorites.data ?? []).map((item) => item.subject_id) };
  }

  async getSubject(subjectId: string) {
    const { data, error } = await this.db.from("subjects").select("*").eq("id", subjectId).eq("user_id", this.user.id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async createSubject(input: SubjectInput) {
    const { data, error } = await this.db.from("subjects").insert({ ...input, user_id: this.user.id }).select().single();
    if (error) throw error;
    return data;
  }

  async updateSubject(subjectId: string, input: Partial<SubjectInput>) {
    const { data, error } = await this.db.from("subjects").update(input).eq("id", subjectId).eq("user_id", this.user.id).select().maybeSingle();
    if (error) throw error;
    return data;
  }

  async deleteSubject(subjectId: string) {
    const { data, error } = await this.db.from("subjects").delete().eq("id", subjectId).eq("user_id", this.user.id).select("id").maybeSingle();
    if (error) throw error;
    return data;
  }

  async getWorkspace(subjectId: string) {
    const [subject, topics, favorites, notes, drawings, resources] = await Promise.all([
      this.getSubject(subjectId),
      this.db.from("topics").select("*").eq("subject_id", subjectId).eq("user_id", this.user.id).order("sort_order").order("created_at"),
      this.db.from("favorites").select("topic_id").eq("user_id", this.user.id).eq("entity_type", "topic").not("topic_id", "is", null),
      this.db.from("notes").select("id", { count: "exact", head: true }).eq("subject_id", subjectId).eq("user_id", this.user.id),
      this.db.from("drawings").select("id", { count: "exact", head: true }).eq("subject_id", subjectId).eq("user_id", this.user.id),
      this.db.from("resources").select("id", { count: "exact", head: true }).eq("subject_id", subjectId).eq("user_id", this.user.id),
    ]);
    if (!subject) return null;
    for (const result of [topics, favorites, notes, drawings, resources]) if (result.error) throw result.error;
    return { subject, topics: topics.data ?? [], favoriteTopicIds: (favorites.data ?? []).map((item) => item.topic_id), stats: { notes: notes.count ?? 0, drawings: drawings.count ?? 0, resources: resources.count ?? 0 } };
  }

  async createTopic(input: TopicInput) {
    const { data, error } = await this.db.from("topics").insert({ ...input, user_id: this.user.id, last_accessed_at: new Date().toISOString(), completed_at: input.status === "completed" ? new Date().toISOString() : null }).select().single();
    if (error) throw error;
    return data;
  }

  async getTopic(topicId: string) {
    const { data, error } = await this.db.from("topics").select("*").eq("id", topicId).eq("user_id", this.user.id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async updateTopic(topicId: string, input: TopicPatch) {
    const patch = { ...input, ...(input.status ? { completed_at: input.status === "completed" ? new Date().toISOString() : null } : {}) };
    const { data, error } = await this.db.from("topics").update(patch).eq("id", topicId).eq("user_id", this.user.id).select().maybeSingle();
    if (error) throw error;
    return data;
  }

  async deleteTopic(topicId: string) {
    const { data, error } = await this.db.from("topics").delete().eq("id", topicId).eq("user_id", this.user.id).select("id").maybeSingle();
    if (error) throw error;
    return data;
  }

  async toggleFavorite(entityType: "subject" | "topic", entityId: string) {
    const column = entityType === "subject" ? "subject_id" : "topic_id";
    const { data: existing, error: readError } = await this.db.from("favorites").select("id").eq("user_id", this.user.id).eq("entity_type", entityType).eq(column, entityId).maybeSingle();
    if (readError) throw readError;
    if (existing) {
      const { error } = await this.db.from("favorites").delete().eq("id", existing.id).eq("user_id", this.user.id);
      if (error) throw error;
      return false;
    }
    const { error } = await this.db.from("favorites").insert({ user_id: this.user.id, entity_type: entityType, [column]: entityId });
    if (error) throw error;
    return true;
  }
}
