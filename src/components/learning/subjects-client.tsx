"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BookOpen,
  Plus,
  Search,
  Star,
  Pencil,
  Trash2,
  ArrowRight,
  FolderOpen,
} from "lucide-react";
import type { Subject } from "@/types/database";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, Input, Textarea } from "@/components/ui/primitives";
import { EmptyState, Modal } from "@/components/ui/modal";
import { cn, formatRelativeDate } from "@/lib/utils";

const SUBJECT_COLORS = [
  "#6366f1",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#ef4444",
  "#14b8a6",
];

export function SubjectsClient({
  initialSubjects,
  initialFavoriteIds,
  topicCounts,
}: {
  initialSubjects: Subject[];
  initialFavoriteIds: string[];
  topicCounts: Record<string, { total: number; completed: number }>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [subjects, setSubjects] = useState<Subject[]>(initialSubjects);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set(initialFavoriteIds));
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(SUBJECT_COLORS[0]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (searchParams.get("newSubject") === "1") {
      openCreateModal();
    }
  }, [searchParams]);

  function openCreateModal() {
    setEditing(null);
    setTitle("");
    setDescription("");
    setColor(SUBJECT_COLORS[0]);
    setModalOpen(true);
  }

  function openEditModal(subject: Subject) {
    setEditing(subject);
    setTitle(subject.title);
    setDescription(subject.description);
    setColor(subject.color);
    setModalOpen(true);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
    );
  }, [subjects, query]);

  async function handleSaveSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const endpoint = editing ? `/api/subjects/${editing.id}` : "/api/subjects";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          color,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save subject");

      if (editing) {
        setSubjects((prev) => prev.map((s) => (s.id === editing.id ? data.subject : s)));
        toast({ title: "Subject updated", variant: "success" });
      } else {
        setSubjects((prev) => [...prev, data.subject]);
        toast({ title: "Subject created", variant: "success" });
      }
      setModalOpen(false);
      router.refresh();
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Could not save subject",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteSubject(subject: Subject) {
    if (
      !window.confirm(
        `Delete "${subject.title}"? This will also delete all topics, notes, drawings, and resources inside it.`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/subjects/${subject.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      setSubjects((prev) => prev.filter((s) => s.id !== subject.id));
      toast({ title: "Subject deleted", variant: "info" });
      router.refresh();
    } catch (err) {
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Could not delete subject",
        variant: "error",
      });
    }
  }

  async function toggleFavorite(subjectId: string) {
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entity_type: "subject", entity_id: subjectId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to toggle favorite");
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (data.favorited) next.add(subjectId);
        else next.delete(subjectId);
        return next;
      });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Could not update favorite",
        variant: "error",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">My Learning</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Organize unlimited subjects, nested topics, subtopics, and knowledge areas.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          New Subject
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-400" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search subjects..."
          className="pl-10"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title={subjects.length === 0 ? "Create your first subject" : "No matching subjects"}
          description={
            subjects.length === 0
              ? "Start with a subject like Programming, System Design, or Artificial Intelligence."
              : "Try adjusting your search filter."
          }
          action={
            subjects.length === 0 ? (
              <Button onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                Create Subject
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((subject) => {
            const counts = topicCounts[subject.id] ?? { total: 0, completed: 0 };
            const pct =
              counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0;
            const isFav = favoriteIds.has(subject.id);

            return (
              <Card
                key={subject.id}
                className="group flex flex-col justify-between p-5 hover:border-zinc-300 dark:hover:border-zinc-700 transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/learning/${subject.id}`}
                      className="flex items-center gap-3 min-w-0"
                    >
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                        style={{ backgroundColor: subject.color }}
                      >
                        <FolderOpen className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                          {subject.title}
                        </h2>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          Updated {formatRelativeDate(subject.updated_at)}
                        </p>
                      </div>
                    </Link>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleFavorite(subject.id)}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                        aria-label="Toggle favorite"
                      >
                        <Star
                          className={cn(
                            "h-4 w-4",
                            isFav && "fill-amber-400 text-amber-400"
                          )}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(subject)}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                        aria-label="Edit subject"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSubject(subject)}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 cursor-pointer"
                        aria-label="Delete subject"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400 min-h-[2.5rem]">
                    {subject.description || "No description added yet."}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3">
                  <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                    <span>
                      {counts.completed}/{counts.total} topics completed
                    </span>
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: subject.color }}
                    />
                  </div>
                  <Link
                    href={`/learning/${subject.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline pt-1"
                  >
                    Open subject workspace
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Subject" : "Create New Subject"}
        description="Group related topics, subtopics, notes, diagrams, and resources."
      >
        <form onSubmit={handleSaveSubject} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Subject Title</label>
            <Input
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., System Design, Artificial Intelligence, React"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Description</label>
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will you learn in this subject?"
            />
          </div>
          <div>
            <label className="mb-2 block text-xs font-medium">Accent Color</label>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={cn(
                    "h-7 w-7 rounded-full transition cursor-pointer",
                    color === c && "ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-zinc-900"
                  )}
                  style={{ backgroundColor: c }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              {editing ? "Save Changes" : "Create Subject"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
