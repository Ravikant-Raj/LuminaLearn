import { Router, type NextFunction, type Request, type RequestHandler, type Response } from "express";
import { requireAuth } from "../../middleware/require-auth.js";
import { LearningRepository } from "./learning.repository.js";
import { LearningError, LearningService } from "./learning.service.js";

const router = Router();
const asyncRoute = (handler: RequestHandler): RequestHandler => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};
const serviceFor = (req: Request) => {
  if (!req.auth) throw new Error("Authenticated learning route has no user context.");
  return new LearningService(new LearningRepository(req.auth.supabase, req.auth.user));
};
const routeId = (req: Request) => {
  const value = req.params.id;
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
};
const bodyObject = (value: unknown) => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};

router.use(requireAuth);

router.get("/subjects", asyncRoute(async (req, res) => {
  const data = await serviceFor(req).listSubjects();
  res.json(data);
}));

router.post("/subjects", asyncRoute(async (req, res) => {
  const subject = await serviceFor(req).createSubject(bodyObject(req.body));
  res.status(201).json({ subject });
}));

router.patch("/subjects/:id", asyncRoute(async (req, res) => {
  const subject = await serviceFor(req).updateSubject(routeId(req), bodyObject(req.body));
  res.json({ subject });
}));

router.delete("/subjects/:id", asyncRoute(async (req, res) => {
  const subject = await serviceFor(req).deleteSubject(routeId(req));
  res.json({ subject });
}));

router.get("/subjects/:id/workspace", asyncRoute(async (req, res) => {
  const workspace = await serviceFor(req).getWorkspace(routeId(req));
  res.json(workspace);
}));

router.post("/subjects/:id/favorite", asyncRoute(async (req, res) => {
  const favorited = await serviceFor(req).toggleFavorite("subject", routeId(req));
  res.json({ favorited });
}));

router.post("/topics", asyncRoute(async (req, res) => {
  const topic = await serviceFor(req).createTopic(bodyObject(req.body));
  res.status(201).json({ topic });
}));

router.patch("/topics/:id", asyncRoute(async (req, res) => {
  const topic = await serviceFor(req).updateTopic(routeId(req), bodyObject(req.body));
  res.json({ topic });
}));

router.delete("/topics/:id", asyncRoute(async (req, res) => {
  const topic = await serviceFor(req).deleteTopic(routeId(req));
  res.json({ topic });
}));

router.post("/topics/:id/favorite", asyncRoute(async (req, res) => {
  const favorited = await serviceFor(req).toggleFavorite("topic", routeId(req));
  res.json({ favorited });
}));

router.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof LearningError) return res.status(error.statusCode).json({ error: error.message });
  console.error("Learning request failed", error);
  return res.status(500).json({ error: "Could not complete the learning request." });
});

export default router;
