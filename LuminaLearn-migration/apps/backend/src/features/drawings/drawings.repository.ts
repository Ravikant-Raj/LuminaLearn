import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { DrawingInput, DrawingPatch, SceneData } from "./drawings.types.js";

export class DrawingsRepository {
  constructor(private readonly db: SupabaseClient, private readonly user: User) {}

  async list(filters: { subjectId?: string; topicId?: string; noteId?: string }) {
    const [noteLinkProbe, subjects, topics, notes, favorites] = await Promise.all([
      this.db.from("drawings").select("note_id").limit(0),
      this.db.from("subjects").select("id,title,color").eq("user_id", this.user.id).order("title"),
      this.db.from("topics").select("id,subject_id,title,parent_id").eq("user_id", this.user.id).order("title"),
      this.db.from("notes").select("id,subject_id,topic_id,title").eq("user_id", this.user.id).order("title"),
      this.db.from("favorites").select("drawing_id").eq("user_id", this.user.id).eq("entity_type", "drawing").not("drawing_id", "is", null),
    ]);

    const noteLinkingAvailable = !noteLinkProbe.error;
    if (noteLinkProbe.error && !isMissingNoteLinkColumn(noteLinkProbe.error)) throw noteLinkProbe.error;
    for (const result of [subjects, topics, notes, favorites]) if (result.error) throw result.error;

    let drawingRows: Array<Record<string, unknown>> = [];
    // A note-scoped view cannot be fulfilled without the optional column. Return an empty
    // result for that filter, while the general drawing workspace remains available.
    if (noteLinkingAvailable || !filters.noteId) {
      let query = this.db.from("drawings").select("*").eq("user_id", this.user.id).order("last_edited_at", { ascending: false });
      if (filters.subjectId) query = query.eq("subject_id", filters.subjectId);
      if (filters.topicId) query = query.eq("topic_id", filters.topicId);
      if (filters.noteId) query = query.eq("note_id", filters.noteId);
      const drawings = await query;
      if (drawings.error) {
        if (!isMissingNoteLinkColumn(drawings.error)) throw drawings.error;
        drawingRows = [];
      } else {
        drawingRows = (drawings.data ?? []) as unknown as Array<Record<string, unknown>>;
      }
    }

    return { drawings: drawingRows.map((drawing) => ({ ...drawing, note_id: drawing.note_id ?? null })), subjects: subjects.data ?? [], topics: topics.data ?? [], notes: notes.data ?? [], favoriteIds: (favorites.data ?? []).map((item) => item.drawing_id), noteLinkingAvailable };
  }

  async get(id: string) {
    const { data, error } = await this.db.from("drawings").select("*").eq("id", id).eq("user_id", this.user.id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async getSubject(id: string) {
    const { data, error } = await this.db.from("subjects").select("id,title,color").eq("id", id).eq("user_id", this.user.id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async getTopic(id: string) {
    const { data, error } = await this.db.from("topics").select("id,subject_id,title").eq("id", id).eq("user_id", this.user.id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async getNote(id: string) {
    const { data, error } = await this.db.from("notes").select("id,subject_id,topic_id,title").eq("id", id).eq("user_id", this.user.id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async create(input: DrawingInput) {
    const { note_id, ...drawing } = input;
    const row = { ...drawing, user_id: this.user.id, element_count: activeCount(input.scene_data), last_edited_at: new Date().toISOString(), ...(note_id ? { note_id } : {}) };
    const { data, error } = await this.db.from("drawings").insert(row).select().single();
    if (error) throw error;
    return data;
  }

  async update(id: string, patch: DrawingPatch) {
    const updates: Record<string, unknown> = { ...patch, last_edited_at: new Date().toISOString() };
    if (patch.scene_data) updates.element_count = activeCount(patch.scene_data);
    const { data, error } = await this.db.from("drawings").update(updates).eq("id", id).eq("user_id", this.user.id).select().maybeSingle();
    if (error) throw error;
    return data;
  }

  async delete(id: string) {
    const { data, error } = await this.db.from("drawings").delete().eq("id", id).eq("user_id", this.user.id).select("id").maybeSingle();
    if (error) throw error;
    return data;
  }

  async isFavorite(id: string) {
    const { data, error } = await this.db.from("favorites").select("id").eq("user_id", this.user.id).eq("entity_type", "drawing").eq("drawing_id", id).maybeSingle();
    if (error) throw error;
    return Boolean(data);
  }

  async toggleFavorite(id: string) {
    const { data: existing, error: readError } = await this.db.from("favorites").select("id").eq("user_id", this.user.id).eq("entity_type", "drawing").eq("drawing_id", id).maybeSingle();
    if (readError) throw readError;
    if (existing) {
      const { error } = await this.db.from("favorites").delete().eq("id", existing.id).eq("user_id", this.user.id);
      if (error) throw error;
      return false;
    }
    const { error } = await this.db.from("favorites").insert({ user_id: this.user.id, entity_type: "drawing", drawing_id: id });
    if (error) throw error;
    return true;
  }
}

function activeCount(scene: SceneData) { return scene.elements.filter((element) => element.isDeleted !== true).length; }

function isMissingNoteLinkColumn(error: unknown) {
  const value = error as { code?: string; message?: string; details?: string; hint?: string };
  const text = `${value.message ?? ""} ${value.details ?? ""} ${value.hint ?? ""}`;
  return ["42703", "PGRST204", "PGRST200"].includes(value.code ?? "") && /note_id|drawings.*notes/i.test(text);
}
