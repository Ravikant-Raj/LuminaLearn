import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { NoteInput, NotePatch } from "./notes.types.js";

export class NotesRepository {
  constructor(private readonly db: SupabaseClient, private readonly user: User) {}

  async list(filters: { subjectId?: string; topicId?: string }) {
    let noteQuery = this.db.from("notes").select("*").eq("user_id", this.user.id).order("is_pinned", { ascending: false }).order("last_edited_at", { ascending: false });
    if (filters.subjectId) noteQuery = noteQuery.eq("subject_id", filters.subjectId);
    if (filters.topicId) noteQuery = noteQuery.eq("topic_id", filters.topicId);
    const [notes, subjects, topics, favorites] = await Promise.all([
      noteQuery,
      this.db.from("subjects").select("id,title,color").eq("user_id", this.user.id).order("title"),
      this.db.from("topics").select("id,subject_id,title,parent_id").eq("user_id", this.user.id).order("title"),
      this.db.from("favorites").select("note_id").eq("user_id", this.user.id).eq("entity_type", "note").not("note_id", "is", null),
    ]);
    for (const result of [notes, subjects, topics, favorites]) if (result.error) throw result.error;
    return { notes: notes.data ?? [], subjects: subjects.data ?? [], topics: topics.data ?? [], favoriteIds: (favorites.data ?? []).map((item) => item.note_id) };
  }

  async get(noteId: string) {
    const { data, error } = await this.db.from("notes").select("*").eq("id", noteId).eq("user_id", this.user.id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async create(input: NoteInput, text: string) {
    const { data, error } = await this.db.from("notes").insert({ ...input, user_id: this.user.id, content_text: text, word_count: wordCount(text), last_edited_at: new Date().toISOString() }).select().single();
    if (error) throw error;
    return data;
  }

  async update(noteId: string, patch: NotePatch, text?: string) {
    const updates: Record<string, unknown> = { ...patch, last_edited_at: new Date().toISOString() };
    if (text !== undefined) { updates.content_text = text; updates.word_count = wordCount(text); }
    const { data, error } = await this.db.from("notes").update(updates).eq("id", noteId).eq("user_id", this.user.id).select().maybeSingle();
    if (error) throw error;
    return data;
  }

  async delete(noteId: string) {
    const { data, error } = await this.db.from("notes").delete().eq("id", noteId).eq("user_id", this.user.id).select("id").maybeSingle();
    if (error) throw error;
    return data;
  }

  async getSubject(subjectId: string) {
    const { data, error } = await this.db.from("subjects").select("id,title,color").eq("id", subjectId).eq("user_id", this.user.id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async getTopic(topicId: string) {
    const { data, error } = await this.db.from("topics").select("id,subject_id,title").eq("id", topicId).eq("user_id", this.user.id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async isFavorite(noteId: string) {
    const { data, error } = await this.db.from("favorites").select("id").eq("user_id", this.user.id).eq("entity_type", "note").eq("note_id", noteId).maybeSingle();
    if (error) throw error;
    return Boolean(data);
  }

  async toggleFavorite(noteId: string) {
    const { data: existing, error: readError } = await this.db.from("favorites").select("id").eq("user_id", this.user.id).eq("entity_type", "note").eq("note_id", noteId).maybeSingle();
    if (readError) throw readError;
    if (existing) {
      const { error } = await this.db.from("favorites").delete().eq("id", existing.id).eq("user_id", this.user.id);
      if (error) throw error;
      return false;
    }
    const { error } = await this.db.from("favorites").insert({ user_id: this.user.id, entity_type: "note", note_id: noteId });
    if (error) throw error;
    return true;
  }
}

function wordCount(value: string) { return value.trim() ? value.trim().split(/\s+/u).length : 0; }
