import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function requireAuth() {
  if (!isSupabaseConfigured()) {
    return {
      error: NextResponse.json(
        { error: "Supabase is not configured. Add credentials to .env.local." },
        { status: 503 }
      ),
      supabase: null,
      user: null,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      supabase: null,
      user: null,
    };
  }

  return { error: null, supabase, user };
}

export async function parseBody<T>(request: Request, schema: ZodType<T>) {
  try {
    const raw = await request.json();
    const data = schema.parse(raw);
    return { data, error: null };
  } catch (err) {
    if (err instanceof ZodError) {
      return {
        data: null,
        error: NextResponse.json(
          { error: err.issues[0]?.message ?? "Validation failed", issues: err.issues },
          { status: 400 }
        ),
      };
    }
    return {
      data: null,
      error: NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 }),
    };
  }
}
