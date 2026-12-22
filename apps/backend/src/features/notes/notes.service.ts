import { NotesRepository } from "./notes.repository.js";
import type { NoteDocument, NoteInput, NotePatch } from "./notes.types.js";

export class NotesError extends Error {
  constructor(message: string, readonly statusCode = 400) { super(message); }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMPTY_DOC: NoteDocument = { type: "doc", content: [{ type: "paragraph" }] };

function getText(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  if (Array.isArray(value)) return value.map(getText).filter(Boolean).join(" ");
  const node = value as Record<string, unknown>;
  const ownText = node.type === "text" && typeof node.text === "string" ? node.text : "";
  const childText = getText(node.content);
  return [ownText, childText].filter(Boolean).join(" ");
}

function readText(value: unknown, label: string, max: number, required = false) {
  if (typeof value !== "string") { if (required) throw new NotesError(`${label} is required.`); return ""; }
  const result = value.trim();
  if (required && !result) throw new NotesError(`${label} is required.`);
  if (result.length > max) throw new NotesError(`${label} must be ${max} characters or fewer.`);
  return result;
}

function document(value: unknown): NoteDocument {
  if (value === undefined) return EMPTY_DOC;
  if (!value || typeof value !== "object" || Array.isArray(value) || (value as NoteDocument).type !== "doc") throw new NotesError("Note content must be a valid editor document.");
  return value as NoteDocument;
}

export class NotesService {
  constructor(private readonly repository: NotesRepository) {}

  list(filters: { subjectId?: string; topicId?: string }) {
    for (const [label, id] of [["Subject", filters.subjectId], ["Topic", filters.topicId]] as const) if (id && !UUID.test(id)) throw new NotesError(`Invalid ${label.toLowerCase()} ID.`);
    return this.repository.list(filters);
  }

  async get(id: string) {
    if (!UUID.test(id)) throw new NotesError("Invalid note ID.");
    const note = await this.repository.get(id);
    if (!note) throw new NotesError("Note not found.", 404);
    const [subject, topic, favorited] = await Promise.all([this.repository.getSubject(note.subject_id), note.topic_id ? this.repository.getTopic(note.topic_id) : Promise.resolve(null), this.repository.isFavorite(id)]);
    return { note, subject, topic, favorited };
  }

  async create(body: Record<string, unknown>) {
    const subjectId = readText(body.subject_id, "Subject ID", 36, true);
    if (!UUID.test(subjectId)) throw new NotesError("Invalid subject ID.");
    const topicId = body.topic_id === null || body.topic_id === undefined || body.topic_id === "" ? null : readText(body.topic_id, "Topic ID", 36, true);
    if (topicId && !UUID.test(topicId)) throw new NotesError("Invalid topic ID.");
    const title = readText(body.title ?? "Untitled Note", "Title", 200, true);
    const content = document(body.content_json);
    const subject = await this.repository.getSubject(subjectId);
    if (!subject) throw new NotesError("Subject not found.", 404);
    if (topicId) {
      const topic = await this.repository.getTopic(topicId);
      if (!topic || topic.subject_id !== subjectId) throw new NotesError("Topic must belong to the selected subject.");
    }
    return this.repository.create({ subject_id: subjectId, topic_id: topicId, title, content_json: content }, getText(content));
  }

  async update(id: string, body: Record<string, unknown>) {
    if (!UUID.test(id)) throw new NotesError("Invalid note ID.");
    const current = await this.repository.get(id);
    if (!current) throw new NotesError("Note not found.", 404);
    const patch: NotePatch = {};
    if (body.title !== undefined) patch.title = readText(body.title, "Title", 200, true);
    if (body.is_pinned !== undefined) {
      if (typeof body.is_pinned !== "boolean") throw new NotesError("is_pinned must be true or false.");
      patch.is_pinned = body.is_pinned;
    }
    if (body.subject_id !== undefined) {
      const subjectId = readText(body.subject_id, "Subject ID", 36, true);
      if (!UUID.test(subjectId) || !await this.repository.getSubject(subjectId)) throw new NotesError("Subject not found.", 404);
      patch.subject_id = subjectId;
    }
    if (body.topic_id !== undefined) {
      const topicId = body.topic_id === null || body.topic_id === "" ? null : readText(body.topic_id, "Topic ID", 36, true);
      if (topicId && !UUID.test(topicId)) throw new NotesError("Invalid topic ID.");
      const subjectId = patch.subject_id ?? current.subject_id;
      if (topicId) {
        const topic = await this.repository.getTopic(topicId);
        if (!topic || topic.subject_id !== subjectId) throw new NotesError("Topic must belong to the selected subject.");
      }
      patch.topic_id = topicId;
    } else if (patch.subject_id && current.topic_id) {
      const currentTopic = await this.repository.getTopic(current.topic_id);
      if (!currentTopic || currentTopic.subject_id !== patch.subject_id) patch.topic_id = null;
    }
    let text: string | undefined;
    if (body.content_json !== undefined) {
      patch.content_json = document(body.content_json);
      text = getText(patch.content_json);
    }
    if (!Object.keys(patch).length) throw new NotesError("Provide at least one field to update.");
    const note = await this.repository.update(id, patch, text);
    if (!note) throw new NotesError("Note not found.", 404);
    return note;
  }

  async delete(id: string) {
    if (!UUID.test(id)) throw new NotesError("Invalid note ID.");
    const note = await this.repository.delete(id);
    if (!note) throw new NotesError("Note not found.", 404);
  }

  async toggleFavorite(id: string) {
    if (!UUID.test(id)) throw new NotesError("Invalid note ID.");
    if (!await this.repository.get(id)) throw new NotesError("Note not found.", 404);
    return this.repository.toggleFavorite(id);
  }
}
