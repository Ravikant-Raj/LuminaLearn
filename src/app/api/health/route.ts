/**
 * Health check used by deployment smoke tests and uptime monitoring.
 * Performs a lightweight Supabase round-trip instead of guessing endpoints.
 */

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const checks: Record<string, { status: "healthy" | "unhealthy"; detail?: string }> = {};
  let healthy = true;

  checks.config = isSupabaseConfigured()
    ? { status: "healthy" }
    : { status: "unhealthy", detail: "Supabase environment variables are missing" };

  if (isSupabaseConfigured()) {
    const startedAt = Date.now();
    try {
      const supabase = await createClient();
      // Cheap authenticated probe: an empty select still exercises auth + RLS.
      const { error } = await supabase.from("subjects").select("id", { count: "exact", head: true });

      if (error) {
        checks.database = { status: "unhealthy", detail: error.message };
      } else {
        checks.database = {
          status: "healthy",
          detail: `subjects probe in ${Date.now() - startedAt}ms`,
        };
      }
    } catch (err) {
      checks.database = {
        status: "unhealthy",
        detail: err instanceof Error ? err.message : "Unknown error",
      };
    }
  } else {
    checks.database = { status: "unhealthy", detail: "skipped (not configured)" };
  }

  healthy = Object.values(checks).every((check) => check.status === "healthy");

  return NextResponse.json(
    {
      status: healthy ? "healthy" : "unhealthy",
      timestamp: new Date().toISOString(),
      checks,
    },
    {
      status: healthy ? 200 : 503,
      headers: { "Cache-Control": "no-cache, no-store, must-revalidate" },
    }
  );
}