import "dotenv/config";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { createClient } from "@supabase/supabase-js";
import learningRouter from "./features/learning/learning.routes.js";
import notesRouter from "./features/notes/notes.routes.js";
import drawingsRouter from "./features/drawings/drawings.routes.js";
import resourcesRouter from "./features/resources/resources.routes.js";
import workspaceRouter from "./features/workspace/workspace.routes.js";

const app = express();
const port = Number(process.env.PORT ?? 4000);
const frontendOrigin = process.env.FRONTEND_ORIGIN ?? "http://localhost:5173";
const configuredRequestThreshold = Number(process.env.API_MAX_IN_FLIGHT ?? 80);
const requestThreshold = Number.isFinite(configuredRequestThreshold) && configuredRequestThreshold > 0 ? Math.floor(configuredRequestThreshold) : 80;
let inFlightRequests = 0;
app.use(cors({ origin: frontendOrigin, credentials: true }));
app.use(express.json({ limit: "20mb" }));
app.use("/api", (req, res, next) => {
  res.setHeader("Vary", "Authorization");
  res.setHeader("Cache-Control", req.method === "GET" ? "private, max-age=5, stale-while-revalidate=10" : "no-store");
  if (req.path === "/health") return next();
  if (inFlightRequests >= requestThreshold) {
    res.setHeader("Retry-After", "1");
    return res.status(503).json({ error: "The learning API is busy. Please retry shortly." });
  }
  inFlightRequests += 1;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    inFlightRequests = Math.max(0, inFlightRequests - 1);
  };
  res.once("finish", release);
  res.once("close", release);
  return next();
});
app.use("/api/learning", learningRouter);
app.use("/api/notes", notesRouter);
app.use("/api/drawings", drawingsRouter);
app.use("/api/resources", resourcesRouter);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "luminalearn-api" });
});

app.get("/api/auth/session", async (req, res, next) => {
  try {
    const auth = req.header("authorization");
    const token = auth?.startsWith("Bearer ") ? auth.slice(7) : "";
    if (!token) return res.status(401).json({ error: "Unauthorized" });
    const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) return res.status(503).json({ error: "Supabase is not configured" });
    const supabase = createClient(url, anonKey, { auth: { persistSession: false } });
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return res.status(401).json({ error: "Unauthorized" });
    return res.json({ user: { id: data.user.id, email: data.user.email } });
  } catch (error) { return next(error); }
});

app.get("/api/dashboard", async (req, res, next) => {
  try {
    const auth = req.header("authorization");
    const token = auth?.startsWith("Bearer ") ? auth.slice(7) : "";
    if (!token) return res.status(401).json({ error: "Unauthorized" });
    const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) return res.status(503).json({ error: "Supabase is not configured" });
    const supabase = createClient(url, anonKey, {
      auth: { persistSession: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      console.warn("Dashboard session rejected by Supabase", {
        status: authError?.status,
        code: authError?.code,
        message: authError?.message,
      });
      return res.status(401).json({ error: "Session expired or belongs to another Supabase project. Sign in again." });
    }
    const [profile, subjects, topics, notes, drawings, progress] = await Promise.all([
      supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
      supabase.from("subjects").select("id", { count: "exact", head: true }).eq("user_id", user.id),
      supabase.from("topics").select("id, title, subject_id, status, updated_at, last_accessed_at").eq("user_id", user.id),
      supabase.from("notes").select("id", { count: "exact", head: true }).eq("user_id", user.id),
      supabase.from("drawings").select("id", { count: "exact", head: true }).eq("user_id", user.id),
      supabase.from("learning_progress").select("last_subject_id, last_topic_id, last_note_id").eq("user_id", user.id).maybeSingle(),
    ]);
    const topicRows = topics.data ?? [];
    const recentTopicRows = [...topicRows]
      .sort((left, right) => (right.last_accessed_at ?? right.updated_at ?? "").localeCompare(left.last_accessed_at ?? left.updated_at ?? ""))
      .slice(0, 6);
    const subjectIds = [...new Set(recentTopicRows.map((topic) => topic.subject_id))];
    const subjectResult = subjectIds.length
      ? await supabase.from("subjects").select("id,title").in("id", subjectIds)
      : { data: [] as { id: string; title: string }[], error: null };
    const subjectNames = Object.fromEntries((subjectResult.data ?? []).map((subject) => [subject.id, subject.title]));
    const completed = topicRows.filter((topic) => topic.status === "completed").length;
    return res.json({
      name: profile.data?.full_name || user.user_metadata?.full_name || user.email?.split("@")[0] || "Learner",
      stats: { subjects: subjects.count ?? 0, topics: topicRows.length, notes: notes.count ?? 0, drawings: drawings.count ?? 0, completed, completionRate: topicRows.length ? Math.round((completed / topicRows.length) * 100) : 0 },
      recentTopics: recentTopicRows.map((topic) => ({ ...topic, subjectTitle: subjectNames[topic.subject_id] ?? "Subject" })),
      continuePath: progress.data?.last_topic_id && progress.data?.last_subject_id
        ? `/learning/${progress.data.last_subject_id}/${progress.data.last_topic_id}`
        : progress.data?.last_note_id ? `/notes/${progress.data.last_note_id}` : "/learning",
    });
  } catch (error) { return next(error); }
});

app.use("/api", workspaceRouter);

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const bodyError = error as { type?: string; status?: number; statusCode?: number };
  if (bodyError.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body contains invalid JSON." });
  }
  if (bodyError.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body exceeds the 20 MB limit." });
  }
  if (bodyError.type === "encoding.unsupported" || bodyError.type === "charset.unsupported") {
    return res.status(415).json({ error: "Request body encoding is not supported." });
  }
  console.error("API request failed", error);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(port, () => console.log(`LuminaLearn API listening on http://localhost:${port}`));
