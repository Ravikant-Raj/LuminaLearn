import { Router, type NextFunction, type Request, type RequestHandler, type Response } from "express";
import { requireAuth } from "../../middleware/require-auth.js";
import { NotesRepository } from "./notes.repository.js";
import { NotesError, NotesService } from "./notes.service.js";

const router = Router();
const asyncRoute = (handler: RequestHandler): RequestHandler => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};
const serviceFor = (req: Request) => {
  if (!req.auth) throw new Error("Authenticated notes route has no user context.");
  return new NotesService(new NotesRepository(req.auth.supabase, req.auth.user));
};
const routeId = (req: Request) => {
  const value = req.params.id;
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
};
const bodyObject = (value: unknown) => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};

router.use(requireAuth);

router.get("/", asyncRoute(async (req, res) => {
  const result = await serviceFor(req).list({ subjectId: typeof req.query.subjectId === "string" ? req.query.subjectId : undefined, topicId: typeof req.query.topicId === "string" ? req.query.topicId : undefined });
  res.json(result);
}));

router.post("/", asyncRoute(async (req, res) => {
  const note = await serviceFor(req).create(bodyObject(req.body));
  res.status(201).json({ note });
}));

router.get("/:id", asyncRoute(async (req, res) => {
  res.json(await serviceFor(req).get(routeId(req)));
}));

router.patch("/:id", asyncRoute(async (req, res) => {
  const note = await serviceFor(req).update(routeId(req), bodyObject(req.body));
  res.json({ note });
}));

router.delete("/:id", asyncRoute(async (req, res) => {
  await serviceFor(req).delete(routeId(req));
  res.json({ deleted: true });
}));

router.post("/:id/favorite", asyncRoute(async (req, res) => {
  const favorited = await serviceFor(req).toggleFavorite(routeId(req));
  res.json({ favorited });
}));

router.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof NotesError) return res.status(error.statusCode).json({ error: error.message });
  console.error("Notes request failed", error);
  return res.status(500).json({ error: "Could not complete the notes request." });
});

export default router;
