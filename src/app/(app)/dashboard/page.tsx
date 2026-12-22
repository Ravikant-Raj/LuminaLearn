import Link from "next/link";
import {
  BookOpen,
  Layers,
  FileText,
  PenTool,
  Star,
  ArrowRight,
  Clock,
  CheckCircle2,
  FolderKanban,
  PlayCircle,
  Plus,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatRelativeDate } from "@/lib/utils";
import { Badge, Card } from "@/components/ui/primitives";
import { EmptyState } from "@/components/ui/modal";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [
    profileRes,
    subjectsRes,
    topicsRes,
    notesRes,
    drawingsRes,
    resourcesRes,
    progressRes,
    favTopicsRes,
  ] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase
      .from("subjects")
      .select("id, title, color, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("topics")
      .select("id, subject_id, title, status, last_accessed_at, updated_at")
      .eq("user_id", user.id)
      .order("last_accessed_at", { ascending: false, nullsFirst: false }),
    supabase
      .from("notes")
      .select("id, subject_id, topic_id, title, word_count, last_edited_at")
      .eq("user_id", user.id)
      .order("last_edited_at", { ascending: false }),
    supabase
      .from("drawings")
      .select("id, title, element_count, last_edited_at")
      .eq("user_id", user.id)
      .order("last_edited_at", { ascending: false }),
    supabase
      .from("resources")
      .select("id, subject_id, topic_id, title, resource_type, url, file_name, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase.from("learning_progress").select("*").eq("user_id", user.id).maybeSingle(),
    supabase
      .from("favorites")
      .select("topic_id")
      .eq("user_id", user.id)
      .eq("entity_type", "topic")
      .not("topic_id", "is", null)
      .limit(6),
  ]);

  const subjects = subjectsRes.data ?? [];
  const topics = topicsRes.data ?? [];
  const notes = notesRes.data ?? [];
  const drawings = drawingsRes.data ?? [];
  const resources = resourcesRes.data ?? [];
  const progress = progressRes.data;

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const topicMap = new Map(topics.map((t) => [t.id, t]));
  const noteMap = new Map(notes.map((n) => [n.id, n]));

  const completedTopics = topics.filter((t) => t.status === "completed").length;
  const inProgressTopics = topics.filter((t) => t.status === "in_progress").length;
  const pendingTopics = topics.filter((t) => t.status === "pending").length;
  const completionRate =
    topics.length > 0 ? Math.round((completedTopics / topics.length) * 100) : 0;

  const recentTopics = topics.slice(0, 5);
  const favTopicIds = new Set((favTopicsRes.data ?? []).map((f) => f.topic_id));
  const favoriteTopics = topics.filter((t) => favTopicIds.has(t.id));

  const lastSubject = progress?.last_subject_id
    ? subjectMap.get(progress.last_subject_id)
    : undefined;
  const lastTopic = progress?.last_topic_id ? topicMap.get(progress.last_topic_id) : undefined;
  const lastNote = progress?.last_note_id ? noteMap.get(progress.last_note_id) : undefined;

  const displayName =
    profileRes.data?.full_name ||
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Learner";

  const continueHref = lastTopic
    ? `/learning/${lastTopic.subject_id}/${lastTopic.id}`
    : lastNote
      ? `/notes/${lastNote.id}`
      : lastSubject
        ? `/learning/${lastSubject.id}`
        : "/learning";

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome back, {displayName}
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Track your progress, resume recent topics, and organize everything you learn.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/learning?newSubject=1"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 transition shadow-xs"
          >
            <Plus className="h-4 w-4" />
            New Subject
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total Subjects",
            value: subjects.length,
            icon: BookOpen,
            accent: "text-indigo-600 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-500/15",
            href: "/learning",
          },
          {
            label: "Topics & Subtopics",
            value: topics.length,
            icon: Layers,
            accent: "text-sky-600 bg-sky-50 dark:text-sky-400 dark:bg-sky-500/15",
            href: "/learning",
          },
          {
            label: "Rich Notes",
            value: notes.length,
            icon: FileText,
            accent: "text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-500/15",
            href: "/notes",
          },
          {
            label: "Whiteboard Drawings",
            value: drawings.length,
            icon: PenTool,
            accent: "text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-500/15",
            href: "/drawings",
          },
        ].map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="p-5 hover:border-zinc-300 dark:hover:border-zinc-700 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {stat.label}
                </span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.accent}`}>
                  <stat.icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold tracking-tight">{stat.value}</p>
            </Card>
          </Link>
        ))}
      </div>

      {/* Continue Learning + Learning Progress */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                <PlayCircle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold">Continue Learning</h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Synchronized across all your devices
                </p>
              </div>
            </div>
            {progress?.last_visited_at && (
              <Badge variant="indigo">
                <Clock className="h-3 w-3" />
                {formatRelativeDate(progress.last_visited_at)}
              </Badge>
            )}
          </div>

          {lastSubject || lastTopic || lastNote ? (
            <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  {lastSubject && <span>{lastSubject.title}</span>}
                  {lastSubject && lastTopic && <span>/</span>}
                  {lastTopic && (
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                      {lastTopic.title}
                    </span>
                  )}
                </div>
                {lastNote && (
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                    Last note: {lastNote.title}
                  </p>
                )}
                <div className="flex items-center gap-2 pt-0.5">
                  <Badge
                    variant={
                      progress?.last_status === "completed"
                        ? "emerald"
                        : progress?.last_status === "in_progress"
                          ? "indigo"
                          : "default"
                    }
                  >
                    {(progress?.last_status ?? "in_progress").replace("_", " ")}
                  </Badge>
                </div>
              </div>

              <Link
                href={continueHref}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 transition"
              >
                Resume session
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <EmptyState
              icon={<PlayCircle className="h-6 w-6" />}
              title="No active session yet"
              description="Open a subject, topic, or note and your place will automatically sync for seamless continuation."
              action={
                <Link
                  href="/learning"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  Explore My Learning
                </Link>
              }
            />
          )}
        </Card>

        <Card className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold">Learning Progress</h2>
              <span className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
                {completionRate}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500 transition-all"
                style={{ width: `${completionRate}%` }}
              />
            </div>

            <div className="mt-5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Completed
                </span>
                <span className="font-semibold">{completedTopics}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                  <Clock className="h-3.5 w-3.5 text-indigo-500" />
                  In Progress
                </span>
                <span className="font-semibold">{inProgressTopics}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                  <Layers className="h-3.5 w-3.5 text-zinc-400" />
                  Pending
                </span>
                <span className="font-semibold">{pendingTopics}</span>
              </div>
            </div>
          </div>

          <Link
            href="/learning"
            className="mt-6 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Manage topic statuses
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Card>
      </div>

      {/* Bottom 3 columns: Recent Topics, Favorite Topics, Recent Resources */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recently Accessed Topics */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Recently Accessed Topics</h2>
            <Link
              href="/learning"
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View all
            </Link>
          </div>
          {recentTopics.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 py-6 text-center">
              No topics created yet.
            </p>
          ) : (
            <div className="space-y-2">
              {recentTopics.map((topic) => {
                const subj = subjectMap.get(topic.subject_id);
                return (
                  <Link
                    key={topic.id}
                    href={`/learning/${topic.subject_id}/${topic.id}`}
                    className="flex items-center justify-between rounded-xl border border-zinc-100 dark:border-zinc-800/80 px-3 py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{topic.title}</p>
                      <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                        {subj?.title ?? "Subject"} ·{" "}
                        {formatRelativeDate(topic.last_accessed_at ?? topic.updated_at)}
                      </p>
                    </div>
                    <Badge
                      variant={
                        topic.status === "completed"
                          ? "emerald"
                          : topic.status === "in_progress"
                            ? "indigo"
                            : "default"
                      }
                    >
                      {topic.status === "in_progress" ? "active" : topic.status}
                    </Badge>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>

        {/* Favorite Topics */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold flex items-center gap-1.5">
              <Star className="h-4 w-4 text-amber-500" />
              Favorite Topics
            </h2>
            <Link
              href="/favorites"
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View all
            </Link>
          </div>
          {favoriteTopics.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 py-6 text-center">
              Star any topic to pin it here for quick access.
            </p>
          ) : (
            <div className="space-y-2">
              {favoriteTopics.map((topic) => {
                const subj = subjectMap.get(topic.subject_id);
                return (
                  <Link
                    key={topic.id}
                    href={`/learning/${topic.subject_id}/${topic.id}`}
                    className="flex items-center justify-between rounded-xl border border-zinc-100 dark:border-zinc-800/80 px-3 py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{topic.title}</p>
                      <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                        {subj?.title ?? "Subject"}
                      </p>
                    </div>
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 shrink-0" />
                  </Link>
                );
              })}
            </div>
          )}
        </Card>

        {/* Recently Uploaded Resources */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold flex items-center gap-1.5">
              <FolderKanban className="h-4 w-4 text-indigo-500" />
              Recent Resources
            </h2>
            <Link
              href="/resources"
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View all
            </Link>
          </div>
          {resources.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 py-6 text-center">
              Save URLs, YouTube videos, PDFs, or images to see them here.
            </p>
          ) : (
            <div className="space-y-2">
              {resources.map((res) => (
                <Link
                  key={res.id}
                  href="/resources"
                  className="flex items-center justify-between rounded-xl border border-zinc-100 dark:border-zinc-800/80 px-3 py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{res.title}</p>
                    <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                      {res.file_name || res.url || res.resource_type}
                    </p>
                  </div>
                  <Badge>{res.resource_type}</Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
