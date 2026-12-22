import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BookOpen,
  FileText,
  PenTool,
  FolderKanban,
  Sparkles,
  ArrowRight,
  Search,
  Cloud,
} from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        redirect("/dashboard");
      }
    } catch {
      // Fall through to landing page if session check fails
    }
  }

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#0b0c10] text-zinc-900 dark:text-zinc-100">
      <header className="border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/70 dark:bg-[#0b0c10]/70 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">LuminaLearn</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-xl px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800 transition"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition shadow-xs"
            >
              Get started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300 mb-6">
            <Cloud className="h-3.5 w-3.5" />
            Cloud-synced across every device
          </div>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-zinc-900 dark:text-white leading-[1.1]">
            Your unified workspace for deep learning and visual thinking
          </h1>
          <p className="mt-6 text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Combine structured subjects and nested topics, Notion-style rich notes, editable
            Excalidraw architecture diagrams, and curated learning resources in one private space.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition shadow-sm"
            >
              Create free workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-6 py-3 text-sm font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
            >
              Sign in to continue
            </Link>
          </div>
        </div>

        <div className="mt-20 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: BookOpen,
              title: "Subjects & Nested Topics",
              desc: "Organize unlimited subjects with multi-level subtopics, folders, favorites, and completion tracking.",
            },
            {
              icon: FileText,
              title: "Tiptap Rich Notes",
              desc: "Write with headings, tables, checklists, highlighted text, syntax-highlighted code, and instant autosave.",
            },
            {
              icon: PenTool,
              title: "Editable Excalidraw Canvas",
              desc: "Sketch flowcharts and system architectures stored as editable scene data — never flat screenshots.",
            },
            {
              icon: FolderKanban,
              title: "Learning Resources Hub",
              desc: "Save website links, YouTube lectures, PDFs, and screenshots linked directly to any topic.",
            },
            {
              icon: Search,
              title: "Instant Global Search",
              desc: "Jump across subjects, topics, note contents, drawings, and resources with Cmd+K.",
            },
            {
              icon: Cloud,
              title: "Continue Learning Sync",
              desc: "Pick up on your laptop, tablet, or phone from the exact subject, topic, and note you last edited.",
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-[#13151b] p-6 shadow-xs"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                <feature.icon className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold">{feature.title}</h2>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {feature.desc}
              </p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
