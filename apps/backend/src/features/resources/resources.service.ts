import { ResourcesRepository } from "./resources.repository.js";
export class ResourcesError extends Error { constructor(message: string, readonly statusCode = 400) { super(message); } }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TYPES = new Set(["website", "youtube", "pdf", "image", "screenshot", "other"]);
export class ResourcesService {
  constructor(private readonly repository: ResourcesRepository, private readonly userId: string) {}
  async list(filters: { subjectId?: string; topicId?: string }) { for (const value of Object.values(filters)) if (value && !UUID.test(value)) throw new ResourcesError("Invalid filter ID."); return this.repository.list(filters); }
  async create(body: Record<string, unknown>) {
    const subjectId = body.subject_id; const topicId = body.topic_id ?? null; const type = body.resource_type; const title = typeof body.title === "string" ? body.title.trim() : "";
    if (typeof subjectId !== "string" || !UUID.test(subjectId)) throw new ResourcesError("Choose a valid subject.");
    if (topicId !== null && (typeof topicId !== "string" || !UUID.test(topicId))) throw new ResourcesError("Choose a valid topic.");
    if (typeof type !== "string" || !TYPES.has(type)) throw new ResourcesError("Choose a supported resource type.");
    if (!title || title.length > 200) throw new ResourcesError("Title is required (200 characters max).");
    if (typeof body.storage_path === "string" && !body.storage_path.startsWith(`${this.userId}/`)) throw new ResourcesError("Invalid storage path.", 403);
    if (typeof body.url === "string" && body.url && !/^https?:\/\//i.test(body.url)) throw new ResourcesError("Resource links must start with http:// or https://.");
    if (!await this.repository.subjectExists(subjectId)) throw new ResourcesError("Subject not found.", 404);
    if (typeof topicId === "string") { const row = await this.repository.topic(topicId); if (!row || row.subject_id !== subjectId) throw new ResourcesError("Topic must belong to the selected subject."); }
    return this.repository.create({ subject_id: subjectId, topic_id: topicId, title, description: typeof body.description === "string" ? body.description.slice(0, 4000) : "", resource_type: type, url: body.url || null, storage_path: body.storage_path || null, file_name: body.file_name || null, file_size: body.file_size || null, mime_type: body.mime_type || null, metadata: body.metadata && typeof body.metadata === "object" ? body.metadata : {} });
  }
  async delete(id: string) { if (!UUID.test(id)) throw new ResourcesError("Invalid resource ID."); const row = await this.repository.delete(id); if (!row) throw new ResourcesError("Resource not found.", 404); return row; }
  async toggleFavorite(id: string) { if (!UUID.test(id)) throw new ResourcesError("Invalid resource ID."); if (!await this.repository.get(id)) throw new ResourcesError("Resource not found.", 404); return this.repository.toggleFavorite(id); }
}
