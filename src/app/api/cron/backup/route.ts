/**
 * Scheduled backup verification job (Vercel Cron).
 *
 * Important: a Next.js route cannot create a Supabase database dump or write it
 * to S3 — that is handled by the Supabase platform (Dashboard > Database >
 * Backups / PITR). See `docs/database/backup-and-disaster-recovery.md`.
 *
 * This endpoint therefore verifies that the *prerequisites for recovery* hold:
 * the database is reachable and the expected schema is present. Failures are
 * reported (and optionally whispered to Slack) so a broken backup surface is
 * noticed before a restore is actually needed.
 */

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Tables that must exist and be queryable after migrations. */
const EXPECTED_TABLES = [
  "profiles",
  "subjects",
  "topics",
  "notes",
  "drawings",
  "resources",
  "learning_progress",
  "favorites",
  "comments",
  "shares",
  "permissions",
  "activity_logs",
  "audit_logs",
] as const;

function isAuthorized(request: Request): boolean {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;
  return request.headers.get("authorization") === `Bearer ${expected}`;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { status: "failed", error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  const startedAt = Date.now();
  const problems: string[] = [];
  let reachable = 0;

  try {
    const supabase = await createClient();

    // Probe every expected table. RLS still applies (no user session in a cron
    // context), so this asserts schema availability rather than row counts.
    await Promise.all(
      EXPECTED_TABLES.map(async (table) => {
        const { error } = await supabase
          .from(table)
          .select("*", { head: true, count: "exact" })
          .limit(1);

        if (error) problems.push(`${table}: ${error.message}`);
        else reachable += 1;
      })
    );

    const status = problems.length === 0 ? "verified" : "degraded";
    const report = {
      status,
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      tablesExpected: EXPECTED_TABLES.length,
      tablesReachable: reachable,
      problems,
      note: "Supabase platform manages the actual database snapshots (Backups / PITR).",
    };

    await notifySlack(report);

    return NextResponse.json(report, { status: status === "verified" ? 200 : 503 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    await notifySlack({ status: "failed", error: message });
    return NextResponse.json({ status: "failed", error: message }, { status: 500 });
  }
}

async function notifySlack(report: Record<string, unknown>): Promise<void> {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL;
  if (!webhookUrl) return;

  const failed = report.status !== "verified";
  const text = failed
    ? `:warning: LuminaLearn backup verification *${String(report.status)}*\n\`\`\`${JSON.stringify(
        report.problems ?? report.error,
        null,
        2
      )}\`\`\``
    : `:white_check_mark: LuminaLearn backup verification passed (${report.tablesReachable}/${report.tablesExpected} tables in ${report.durationMs}ms)`;

  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
  } catch {
    // Notification failure must never fail the verification itself.
  }
}