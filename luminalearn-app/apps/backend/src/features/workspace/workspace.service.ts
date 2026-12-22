import { WorkspaceRepository } from "./workspace.repository.js";
export class WorkspaceError extends Error { constructor(message: string, readonly statusCode = 400) { super(message); } }
export class WorkspaceService {
  constructor(private readonly repository: WorkspaceRepository) {}
  getProfile() { return this.repository.profile(); }
  async updateProfile(body: Record<string, unknown>) { const input: Record<string, unknown> = {}; if (body.full_name !== undefined) { if (typeof body.full_name !== "string" || body.full_name.length > 120) throw new WorkspaceError("Name must be 120 characters or fewer."); input.full_name = body.full_name.trim(); } if (body.theme_preference !== undefined) { if (!["system", "light", "dark"].includes(String(body.theme_preference))) throw new WorkspaceError("Theme preference must be system, light, or dark."); input.theme_preference = body.theme_preference; } if (!Object.keys(input).length) throw new WorkspaceError("Provide profile fields to update."); return this.repository.updateProfile(input); }
  favorites() { return this.repository.favorites(); }
  async toggleFavorite(body: Record<string, unknown>) { const type = body.entity_type; const id = body.entity_id; if (typeof type !== "string" || typeof id !== "string") throw new WorkspaceError("Favorite type and ID are required."); if (!/^[0-9a-f-]{36}$/i.test(id)) throw new WorkspaceError("Invalid favorite ID."); try { return await this.repository.toggleFavorite(type, id); } catch (error) { if (error instanceof Error && error.message.includes("Unsupported")) throw new WorkspaceError(error.message); if (error instanceof Error && error.message.includes("not found")) throw new WorkspaceError(error.message, 404); throw error; } }
  search(query: string) { if (query.length > 200) throw new WorkspaceError("Search query is too long."); return this.repository.search(query); }
  aiContext() { return this.repository.aiContext(); }
}
