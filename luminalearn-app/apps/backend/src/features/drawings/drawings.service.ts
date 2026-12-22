import { DrawingsRepository } from "./drawings.repository.js";
import type { DrawingInput, DrawingPatch, SceneData } from "./drawings.types.js";

export class DrawingsError extends Error {
  constructor(message: string, readonly statusCode = 400) { super(message); }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMPTY_SCENE: SceneData = { elements: [], appState: {}, files: {} };

function text(value: unknown, label: string, max: number, fallback = "") {
  if (value === undefined && fallback) return fallback;
  if (typeof value !== "string") throw new DrawingsError(`${label} is required.`);
  const result = value.trim();
  if (!result) throw new DrawingsError(`${label} is required.`);
  if (result.length > max) throw new DrawingsError(`${label} must be ${max} characters or fewer.`);
  return result;
}

function scene(value: unknown): SceneData {
  if (value === undefined) return EMPTY_SCENE;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new DrawingsError("Scene data must be an object.");
  const data = value as Record<string, unknown>;
  if (!Array.isArray(data.elements)) throw new DrawingsError("Scene elements must be an array.");
  for (const key of ["appState", "files"] as const) if (data[key] !== undefined && (!data[key] || typeof data[key] !== "object" || Array.isArray(data[key]))) throw new DrawingsError(`Scene ${key} must be an object.`);
  return { elements: data.elements as Array<Record<string, unknown>>, appState: (data.appState as Record<string, unknown> | undefined) ?? {}, files: (data.files as Record<string, unknown> | undefined) ?? {} };
}

export class DrawingsService {
  constructor(private readonly repository: DrawingsRepository) {}

  async list(filters: { subjectId?: string; topicId?: string; noteId?: string }) {
    for (const [label, id] of [["subject", filters.subjectId], ["topic", filters.topicId], ["note", filters.noteId]] as const) if (id && !UUID.test(id)) throw new DrawingsError(`Invalid ${label} ID.`);
    try { return await this.repository.list(filters); }
    catch (error) { throw mapSchemaError(error); }
  }

  async get(id: string) {
    if (!UUID.test(id)) throw new DrawingsError("Invalid drawing ID.");
    const drawing = await this.repository.get(id);
    if (!drawing) throw new DrawingsError("Drawing not found.", 404);
    const [subject, topic, favorited] = await Promise.all([this.repository.getSubject(drawing.subject_id), drawing.topic_id ? this.repository.getTopic(drawing.topic_id) : Promise.resolve(null), this.repository.isFavorite(id)]);
    return { drawing, subject, topic, favorited };
  }

  async create(body: Record<string, unknown>) {
    const subjectId = text(body.subject_id, "Subject ID", 36);
    if (!UUID.test(subjectId)) throw new DrawingsError("Invalid subject ID.");
    const topicId = body.topic_id === null || body.topic_id === undefined || body.topic_id === "" ? null : text(body.topic_id, "Topic ID", 36);
    const noteId = body.note_id === null || body.note_id === undefined || body.note_id === "" ? null : text(body.note_id, "Note ID", 36);
    if (topicId && !UUID.test(topicId)) throw new DrawingsError("Invalid topic ID.");
    if (noteId && !UUID.test(noteId)) throw new DrawingsError("Invalid note ID.");
    const title = text(body.title, "Drawing title", 200, "Untitled Drawing");
    const sceneData = scene(body.scene_data);
    if (!await this.repository.getSubject(subjectId)) throw new DrawingsError("Subject not found.", 404);
    if (topicId) {
      const topic = await this.repository.getTopic(topicId);
      if (!topic || topic.subject_id !== subjectId) throw new DrawingsError("Topic must belong to the selected subject.");
    }
    if (noteId) {
      const note = await this.repository.getNote(noteId);
      if (!note || note.subject_id !== subjectId || note.topic_id !== topicId) throw new DrawingsError("Note must belong to the same subject and topic.");
    }
    try { return await this.repository.create({ subject_id: subjectId, topic_id: topicId, note_id: noteId, title, scene_data: sceneData }); }
    catch (error) { throw mapSchemaError(error); }
  }

  async update(id: string, body: Record<string, unknown>) {
    if (!UUID.test(id)) throw new DrawingsError("Invalid drawing ID.");
    const current = await this.repository.get(id);
    if (!current) throw new DrawingsError("Drawing not found.", 404);
    const patch: DrawingPatch = {};
    if (body.title !== undefined) patch.title = text(body.title, "Drawing title", 200);
    if (body.scene_data !== undefined) patch.scene_data = scene(body.scene_data);
    if (body.subject_id !== undefined) {
      const subjectId = text(body.subject_id, "Subject ID", 36);
      if (!UUID.test(subjectId) || !await this.repository.getSubject(subjectId)) throw new DrawingsError("Subject not found.", 404);
      patch.subject_id = subjectId;
    }
    if (body.topic_id !== undefined) patch.topic_id = body.topic_id === null || body.topic_id === "" ? null : text(body.topic_id, "Topic ID", 36);
    if (body.note_id !== undefined) patch.note_id = body.note_id === null || body.note_id === "" ? null : text(body.note_id, "Note ID", 36);
    const subjectId = patch.subject_id ?? current.subject_id;
    const topicId = patch.topic_id === undefined ? current.topic_id : patch.topic_id;
    const noteId = patch.note_id === undefined ? current.note_id : patch.note_id;
    if (topicId) {
      if (!UUID.test(topicId)) throw new DrawingsError("Invalid topic ID.");
      const topic = await this.repository.getTopic(topicId);
      if (!topic || topic.subject_id !== subjectId) throw new DrawingsError("Topic must belong to the selected subject.");
    }
    if (noteId) {
      if (!UUID.test(noteId)) throw new DrawingsError("Invalid note ID.");
      const note = await this.repository.getNote(noteId);
      if (!note || note.subject_id !== subjectId || note.topic_id !== topicId) throw new DrawingsError("Note must belong to the same subject and topic.");
    }
    if (!Object.keys(patch).length) throw new DrawingsError("Provide at least one field to update.");
    let drawing;
    try { drawing = await this.repository.update(id, patch); }
    catch (error) { throw mapSchemaError(error); }
    if (!drawing) throw new DrawingsError("Drawing not found.", 404);
    return drawing;
  }

  async delete(id: string) {
    if (!UUID.test(id)) throw new DrawingsError("Invalid drawing ID.");
    if (!await this.repository.delete(id)) throw new DrawingsError("Drawing not found.", 404);
  }

  async toggleFavorite(id: string) {
    if (!UUID.test(id)) throw new DrawingsError("Invalid drawing ID.");
    if (!await this.repository.get(id)) throw new DrawingsError("Drawing not found.", 404);
    return this.repository.toggleFavorite(id);
  }
}

function mapSchemaError(error: unknown): unknown {
  const err = error as { code?: string; message?: string };
  if ((err.code === "42703" || err.code === "PGRST204" || err.code === "PGRST200") && /note_id|drawings.*notes/i.test(err.message ?? "")) return new DrawingsError("Note-linked drawings need database migration 003_note_drawings.sql. Apply that migration in Supabase first.", 503);
  return error;
}
