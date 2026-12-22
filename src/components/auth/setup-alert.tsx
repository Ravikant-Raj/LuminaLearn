import { AlertTriangle } from "lucide-react";

export function SupabaseSetupAlert() {
  return (
    <div className="mb-5 rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-4 text-left text-xs text-amber-900 dark:text-amber-200">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
        <div>
          <p className="font-semibold">Supabase configuration required</p>
          <p className="mt-1 leading-relaxed opacity-90">
            Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
            <code className="font-mono">.env.local</code> (or <code className="font-mono">.env</code>),
            restart <code className="font-mono">npm run dev</code>, and run{" "}
            <code className="font-mono">supabase/migrations/001_initial_schema.sql</code> in the
            Supabase SQL Editor.
          </p>
        </div>
      </div>
    </div>
  );
}
