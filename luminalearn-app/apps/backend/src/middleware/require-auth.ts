import type { RequestHandler } from "express";
import { createClient } from "@supabase/supabase-js";

export const requireAuth: RequestHandler = async (req, res, next) => {
  try {
    const token = req.header("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return res.status(401).json({ error: "Authentication required" });
    const url = process.env.SUPABASE_URL;
    const anonKey = process.env.SUPABASE_ANON_KEY;
    if (!url || !anonKey) return res.status(503).json({ error: "Supabase is not configured" });
    const supabase = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return res.status(401).json({ error: "Session expired. Sign in again." });
    req.auth = { user: data.user, supabase };
    return next();
  } catch (error) {
    return next(error);
  }
};
