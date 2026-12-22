import { LearningRepository } from "./learning.repository.js";
import type { SubjectInput, TopicInput, TopicPatch, TopicStatus } from "./learning.types.js";

export class LearningError extends Error {
  constructor(message: string, readonly statusCode = 400) { super(message); }
}

const TOPIC_STATUSES = new Set<TopicStatus>(["pending", "in_progress", "completed"]);
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function text(value: unknown, label: string, maxLength: number, required = false) {
  if (typeof value !== "string") {
    if (required) throw new LearningError(`${label} is required.`);
    return "";
  }
  const result = value.trim();
  if (required && !result) throw new LearningError(`${label} is required.`);
  if (result.length > maxLength) throw new LearningError(`${label} must be ${maxLength} characters or fewer.`);
  return result;
}

export class LearningService {
  constructor(private readonly repository: LearningRepository) {}

  listSubjects() { return this.repository.listSubjects(); }

  createSubject(body: Record<string, unknown>) {
    const title = text(body.title, "Subject title", 120, true);
    const description = text(body.description, "Description", 1000);
    const color = body.color === undefined ? "#6366f1" : text(body.color, "Color", 7, true);
    if (!HEX_COLOR.test(color)) throw new LearningError("Color must be a valid hex value.");
    return this.repository.createSubject({ title, description, color });
  }

  async updateSubject(id: string, body: Record<string, unknown>) {
    if (!UUID.test(id)) throw new LearningError("Invalid subject ID.");
    const existing = await this.repository.getSubject(id);
    if (!existing) throw new LearningError("Subject not found.", 404);
    const patch: Partial<SubjectInput> = {};
    if (body.title !== undefined) patch.title = text(body.title, "Subject title", 120, true);
    if (body.description !== undefined) patch.description = text(body.description, "Description", 1000);
    if (body.color !== undefined) {
      patch.color = text(body.color, "Color", 7, true);
      if (!HEX_COLOR.test(patch.color)) throw new LearningError("Color must be a valid hex value.");
    }
    if (Object.keys(patch).length === 0) throw new LearningError("Provide at least one field to update.");
    return this.repository.updateSubject(id, patch);
  }

  async deleteSubject(id: string) {
    if (!UUID.test(id)) throw new LearningError("Invalid subject ID.");
    const deleted = await this.repository.deleteSubject(id);
    if (!deleted) throw new LearningError("Subject not found.", 404);
    return deleted;
  }

  async getWorkspace(id: string) {
    if (!UUID.test(id)) throw new LearningError("Invalid subject ID.");
    const workspace = await this.repository.getWorkspace(id);
    if (!workspace) throw new LearningError("Subject not found.", 404);
    return workspace;
  }

  async createTopic(body: Record<string, unknown>) {
    const subjectId = text(body.subject_id, "Subject ID", 36, true);
    if (!UUID.test(subjectId)) throw new LearningError("Invalid subject ID.");
    const title = text(body.title, "Topic title", 160, true);
    const description = text(body.description, "Description", 1000);
    const parentId = body.parent_id === null || body.parent_id === undefined || body.parent_id === "" ? null : text(body.parent_id, "Parent ID", 36, true);
    if (parentId && !UUID.test(parentId)) throw new LearningError("Invalid parent topic ID.");
    const status = body.status === undefined ? "pending" : body.status;
    if (typeof status !== "string" || !TOPIC_STATUSES.has(status as TopicStatus)) throw new LearningError("Invalid topic status.");
    if (body.is_folder !== undefined && typeof body.is_folder !== "boolean") throw new LearningError("is_folder must be true or false.");
    const subject = await this.repository.getSubject(subjectId);
    if (!subject) throw new LearningError("Subject not found.", 404);
    if (parentId) {
      const parent = await this.repository.getTopic(parentId);
      if (!parent || parent.subject_id !== subjectId) throw new LearningError("Parent topic must belong to this subject.");
    }
    return this.repository.createTopic({ subject_id: subjectId, parent_id: parentId, title, description, status: status as TopicStatus, is_folder: body.is_folder === true });
  }

  async updateTopic(id: string, body: Record<string, unknown>) {
    if (!UUID.test(id)) throw new LearningError("Invalid topic ID.");
    const topic = await this.repository.getTopic(id);
    if (!topic) throw new LearningError("Topic not found.", 404);
    const patch: TopicPatch = {};
    if (body.title !== undefined) patch.title = text(body.title, "Topic title", 160, true);
    if (body.description !== undefined) patch.description = text(body.description, "Description", 1000);
    if (body.status !== undefined) {
      if (typeof body.status !== "string" || !TOPIC_STATUSES.has(body.status as TopicStatus)) throw new LearningError("Invalid topic status.");
      patch.status = body.status as TopicStatus;
    }
    if (body.is_folder !== undefined) {
      if (typeof body.is_folder !== "boolean") throw new LearningError("is_folder must be true or false.");
      patch.is_folder = body.is_folder;
    }
    if (body.parent_id !== undefined) {
      const parentId = body.parent_id === null || body.parent_id === "" ? null : text(body.parent_id, "Parent ID", 36, true);
      if (parentId && !UUID.test(parentId)) throw new LearningError("Invalid parent topic ID.");
      if (parentId === id) throw new LearningError("A topic cannot be its own parent.");
      if (parentId) {
        const parent = await this.repository.getTopic(parentId);
        if (!parent || parent.subject_id !== topic.subject_id) throw new LearningError("Parent topic must belong to this subject.");
        let ancestor = parent;
        const visited = new Set<string>();
        while (ancestor) {
          if (ancestor.id === id) throw new LearningError("Moving this topic would create a cycle.");
          if (!ancestor.parent_id || visited.has(ancestor.parent_id)) break;
          visited.add(ancestor.parent_id);
          const next = await this.repository.getTopic(ancestor.parent_id);
          if (!next) break;
          ancestor = next;
        }
      }
      patch.parent_id = parentId;
    }
    if (Object.keys(patch).length === 0) throw new LearningError("Provide at least one field to update.");
    return this.repository.updateTopic(id, patch);
  }

  async deleteTopic(id: string) {
    if (!UUID.test(id)) throw new LearningError("Invalid topic ID.");
    const deleted = await this.repository.deleteTopic(id);
    if (!deleted) throw new LearningError("Topic not found.", 404);
    return deleted;
  }

  async toggleFavorite(type: "subject" | "topic", id: string) {
    if (!UUID.test(id)) throw new LearningError("Invalid item ID.");
    const owned = type === "subject" ? await this.repository.getSubject(id) : await this.repository.getTopic(id);
    if (!owned) throw new LearningError(`${type === "subject" ? "Subject" : "Topic"} not found.`, 404);
    return this.repository.toggleFavorite(type, id);
  }
}
