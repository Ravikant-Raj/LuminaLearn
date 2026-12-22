"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Star,
  Plus,
  FileText,
  PenTool,
  FolderKanban,
  Layers,
  ExternalLink,
  CheckCircle2,
  Clock,
  Circle,
} from "lucide-react";
import type {
  Drawing,
  Note,
  Resource,
  Subject,
  Topic,
  TopicStatus,
} from "@/types/database";
import { cn, formatRelativeDate } from "@/lib/utils";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Badge, Card, Input, Select, Textarea } from "@/components/ui/primitives";
import { EmptyState, Modal } from "@/components/ui/modal";
import { TiptapNoteEditor } from "@/components/editor/tiptap-note-editor";
import { ExcalidrawCanvas } from "@/components/whiteboard/excalidraw-canvas";
import { ResourcesClient } from "@/components/resources/resources-client";
import { ContinueLearningTracker } from "./progress-tracker";

type WorkspaceTab = "notes" | "drawings" | "resources" | "subtopics";

export function TopicWorkspaceClient({
  userId,
  subject,
  topic: initialTopic,
  parentTopic,
  initialSubtopics,
  initialNotes,
  initialDrawings,
  initialResources,
  initialFavorited,
  initialResourceFavoriteIds,
}: {
  userId: string;
  subject: Subject;
  topic: Topic;
  parentTopic: Topic | null;
  initialSubtopics: Topic[];
  initialNotes: Note[];
  initialDrawings: Drawing[];
  initialResources: Resource[];
  initialFavorited: boolean;
  initialResourceFavoriteIds: string[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [topic, setTopic] = useState<Topic>(initialTopic);
  const [favorited, setFavorited] = useState(initialFavorited);
  const [tab, setTab] = useState<WorkspaceTab>("notes");

  const [subtopics, setSubtopics] = useState<Topic[]>(initialSubtopics);
  const [notes, setNotes] = useState<Note[]>(initialNotes);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(
    initialNotes[0]?.id ?? null
  );
  const [drawings, setDrawings] = useState<Drawing[]>(initialDrawings);
  const [activeDrawingId, setActiveDrawingId] = useState<string | null>(
    initialDrawings[0]?.id ?? null
  );

  // Subtopic modal
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [subTitle, setSubTitle] = useState("");
  const [subDesc, setSubDesc] = useState("");
  const [creatingSub, setCreatingSub] = useState(false);

  const [creatingNote, setCreatingNote] = useState(false);
  const [creatingDrawing, setCreatingDrawing] = useState(false);

  const activeNote = notes.find((n) => n.id === activeNoteId) ?? null;
  const activeDrawing = drawings.find((d) => d.id === activeDrawingId) ?? null;

  async function handleStatusChange(nextStatus: TopicStatus) {
    const prev = topic.status;
    setTopic((t) => ({ ...t, status: nextStatus }));
    try {
      const res = await fetch(`/api/topics/${topic.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setTopic(data.topic);
      await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          last_subject_id: subject.id,
          last_topic_id: topic.id,
          last_status: nextStatus,
        }),
      });
      toast({ title: `Marked as ${nextStatus.replace("_", " ")}`, variant: "success" });
    } catch {
      setTopic((t) => ({ ...t, status: prev }));
      toast({ title: "Could not update status", variant: "error" });
    }
  }

  async function handleToggleFavorite() {
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entity_type: "topic", entity_id: topic.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setFavorited(Boolean(data.favorited));
    } catch {
      toast({ title: "Could not update favorite", variant: "error" });
    }
  }

  async function handleCreateNote() {
    setCreatingNote(true);
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject_id: subject.id,
          topic_id: topic.id,
          title: `${topic.title} — Note ${notes.length + 1}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create note");
      setNotes((prev) => [data.note, ...prev]);
      setActiveNoteId(data.note.id);
      setTab("notes");
      toast({ title: "Note created", variant: "success" });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Could not create note",
        variant: "error",
      });
    } finally {
      setCreatingNote(false);
    }
  }

  async function handleCreateDrawing() {
    setCreatingDrawing(true);
    try {
      const res = await fetch("/api/drawings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject_id: subject.id,
          topic_id: topic.id,
          title: `${topic.title} — Diagram ${drawings.length + 1}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create drawing");
      setDrawings((prev) => [data.drawing, ...prev]);
      setActiveDrawingId(data.drawing.id);
      setTab("drawings");
      toast({ title: "Whiteboard created", variant: "success" });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Could not create drawing",
        variant: "error",
      });
    } finally {
      setCreatingDrawing(false);
    }
  }

  async function handleCreateSubtopic(e: React.FormEvent) {
    e.preventDefault();
    if (!subTitle.trim()) return;
    setCreatingSub(true);
    try {
      const res = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject_id: subject.id,
          parent_id: topic.id,
          title: subTitle.trim(),
          description: subDesc.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create subtopic");
      setSubtopics((prev) => [...prev, data.topic]);
      setSubModalOpen(false);
      setSubTitle("");
      setSubDesc("");
      toast({ title: "Subtopic created", variant: "success" });
      router.refresh();
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Could not create subtopic",
        variant: "error",
      });
    } finally {
      setCreatingSub(false);
    }
  }

  return (
    <div className="space-y-6">
      <ContinueLearningTracker
        subjectId={subject.id}
        topicId={topic.id}
        noteId={activeNote?.id ?? null}
        drawingId={activeDrawing?.id ?? null}
        status={topic.status}
      />

      {/* Breadcrumbs & Title */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 mb-2">
            <Link
              href={`/learning/${subject.id}`}
              className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100 font-medium"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {subject.title}
            </Link>
            {parentTopic && (
              <>
                <span>/</span>
                <Link
                  href={`/learning/${subject.id}/${parentTopic.id}`}
                  className="hover:underline"
                >
                  {parentTopic.title}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="text-zinc-800 dark:text-zinc-200 font-medium">
              {topic.title}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{topic.title}</h1>
          {topic.description && (
            <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400 max-w-2xl">
              {topic.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            value={topic.status}
            onChange={(e) => handleStatusChange(e.target.value as TopicStatus)}
            className="w-40 h-9"
            aria-label="Topic learning status"
          >
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={handleToggleFavorite}
          >
            <Star
              className={cn(
                "h-4 w-4",
                favorited && "fill-amber-400 text-amber-400"
              )}
            />
            {favorited ? "Favorited" : "Favorite"}
          </Button>
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
        {[
          { id: "notes" as const, label: "Notes", count: notes.length, icon: FileText },
          { id: "drawings" as const, label: "Whiteboards", count: drawings.length, icon: PenTool },
          { id: "resources" as const, label: "Resources", count: initialResources.length, icon: FolderKanban },
          { id: "subtopics" as const, label: "Subtopics", count: subtopics.length, icon: Layers },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition cursor-pointer",
                active
                  ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                  : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800/70"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
              <Badge variant={active ? "indigo" : "default"}>{item.count}</Badge>
            </button>
          );
        })}
      </div>

      {/* NOTES TAB */}
      {tab === "notes" && (
        <div className="grid gap-5 lg:grid-cols-4">
          <Card className="p-3.5 space-y-3 h-fit">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Topic Notes
              </h2>
              <Button size="sm" onClick={handleCreateNote} loading={creatingNote}>
                <Plus className="h-3.5 w-3.5" />
                New
              </Button>
            </div>

            {notes.length === 0 ? (
              <p className="text-xs text-zinc-500 py-4 text-center">
                No notes yet. Click New to start writing.
              </p>
            ) : (
              <div className="space-y-1.5">
                {notes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setActiveNoteId(n.id)}
                    className={cn(
                      "w-full rounded-xl px-3 py-2 text-left transition cursor-pointer",
                      activeNote?.id === n.id
                        ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                        : "hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
                    )}
                  >
                    <p className="truncate text-sm font-medium">{n.title}</p>
                    <p className="text-[11px] text-zinc-400">
                      {n.word_count} words · {formatRelativeDate(n.last_edited_at)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </Card>

          <div className="lg:col-span-3 space-y-3">
            {activeNote ? (
              <>
                <div className="flex justify-end">
                  <Link
                    href={`/notes/${activeNote.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Open full-screen editor
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
                <TiptapNoteEditor
                  note={activeNote}
                  userId={userId}
                  onSaved={(updated) => {
                    setNotes((prev) =>
                      prev.map((n) => (n.id === updated.id ? updated : n))
                    );
                  }}
                  onDeleted={(deletedId) => {
                    setNotes((prev) => {
                      const remaining = prev.filter((n) => n.id !== deletedId);
                      setActiveNoteId(remaining[0]?.id ?? null);
                      return remaining;
                    });
                  }}
                />
              </>
            ) : (
              <EmptyState
                icon={<FileText className="h-6 w-6" />}
                title="Write your first note for this topic"
                description="Capture structured explanations, syntax-highlighted code snippets, tables, and checklists."
                action={
                  <Button onClick={handleCreateNote} loading={creatingNote}>
                    <Plus className="h-4 w-4" />
                    Create Note
                  </Button>
                }
              />
            )}
          </div>
        </div>
      )}

      {/* DRAWINGS TAB */}
      {tab === "drawings" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {drawings.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setActiveDrawingId(d.id)}
                  className={cn(
                    "rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer",
                    activeDrawing?.id === d.id
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                      : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  )}
                >
                  {d.title} ({d.element_count})
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {activeDrawing && (
                <Link
                  href={`/drawings/${activeDrawing.id}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline mr-2"
                >
                  Full-screen canvas
                  <ExternalLink className="h-3 w-3" />
                </Link>
              )}
              <Button onClick={handleCreateDrawing} loading={creatingDrawing}>
                <Plus className="h-4 w-4" />
                New Whiteboard
              </Button>
            </div>
          </div>

          {activeDrawing ? (
            <ExcalidrawCanvas
              drawing={activeDrawing}
              onSaved={(updated) => {
                setDrawings((prev) =>
                  prev.map((d) => (d.id === updated.id ? updated : d))
                );
              }}
              onDeleted={(deletedId) => {
                setDrawings((prev) => {
                  const remaining = prev.filter((d) => d.id !== deletedId);
                  setActiveDrawingId(remaining[0]?.id ?? null);
                  return remaining;
                });
              }}
            />
          ) : (
            <EmptyState
              icon={<PenTool className="h-6 w-6" />}
              title="No diagrams in this topic yet"
              description="Sketch flowcharts, system architectures, and mind maps using Excalidraw."
              action={
                <Button onClick={handleCreateDrawing} loading={creatingDrawing}>
                  <Plus className="h-4 w-4" />
                  Create Whiteboard
                </Button>
              }
            />
          )}
        </div>
      )}

      {/* RESOURCES TAB */}
      {tab === "resources" && (
        <ResourcesClient
          userId={userId}
          initialResources={initialResources}
          subjects={[subject]}
          topics={[topic]}
          initialFavoriteIds={initialResourceFavoriteIds}
          lockedSubjectId={subject.id}
          lockedTopicId={topic.id}
        />
      )}

      {/* SUBTOPICS TAB */}
      {tab === "subtopics" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Subtopics under {topic.title}</h2>
            <Button onClick={() => setSubModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Subtopic
            </Button>
          </div>

          {subtopics.length === 0 ? (
            <EmptyState
              icon={<Layers className="h-6 w-6" />}
              title="No subtopics yet"
              description="Break this topic down into smaller, focused subtopics."
              action={
                <Button onClick={() => setSubModalOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Create Subtopic
                </Button>
              }
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {subtopics.map((sub) => (
                <Link
                  key={sub.id}
                  href={`/learning/${subject.id}/${sub.id}`}
                >
                  <Card className="p-4 hover:border-zinc-300 dark:hover:border-zinc-700 transition">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm truncate">{sub.title}</span>
                      {sub.status === "completed" ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                      ) : sub.status === "in_progress" ? (
                        <Clock className="h-4 w-4 text-indigo-500 shrink-0" />
                      ) : (
                        <Circle className="h-4 w-4 text-zinc-400 shrink-0" />
                      )}
                    </div>
                    {sub.description && (
                      <p className="mt-1.5 text-xs text-zinc-500 line-clamp-2">
                        {sub.description}
                      </p>
                    )}
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create Subtopic Modal */}
      <Modal
        open={subModalOpen}
        onClose={() => setSubModalOpen(false)}
        title={`Add Subtopic under "${topic.title}"`}
      >
        <form onSubmit={handleCreateSubtopic} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Subtopic Title</label>
            <Input
              required
              autoFocus
              value={subTitle}
              onChange={(e) => setSubTitle(e.target.value)}
              placeholder="e.g., Microtasks vs Macrotasks"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Description</label>
            <Textarea
              rows={2}
              value={subDesc}
              onChange={(e) => setSubDesc(e.target.value)}
              placeholder="Optional summary..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setSubModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creatingSub}>
              Create Subtopic
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
