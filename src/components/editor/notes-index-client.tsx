"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Plus, Search, Pin, ArrowRight } from "lucide-react";
import type { Note, Subject, Topic } from "@/types/database";
import { formatRelativeDate } from "@/lib/utils";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Badge, Card, Input, Select } from "@/components/ui/primitives";
import { EmptyState, Modal } from "@/components/ui/modal";

export function NotesIndexClient({
  initialNotes,
  subjects,
  topics,
}: {
  initialNotes: Note[];
  subjects: Subject[];
  topics: Topic[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [notes, setNotes] = useState<Note[]>(initialNotes);
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSubjectId, setNewSubjectId] = useState(subjects[0]?.id ?? "");
  const [newTopicId, setNewTopicId] = useState("");
  const [creating, setCreating] = useState(false);

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const topicMap = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics]);

  const topicsForSelectedSubject = useMemo(
    () => topics.filter((t) => t.subject_id === newSubjectId),
    [topics, newSubjectId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      if (subjectFilter !== "all" && n.subject_id !== subjectFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content_text.toLowerCase().includes(q)
      );
    });
  }, [notes, query, subjectFilter]);

  async function handleCreateNote(e: React.FormEvent) {
    e.preventDefault();
    if (!newSubjectId) {
      toast({
        title: "Create a subject first",
        description: "Every note belongs to a subject.",
        variant: "error",
      });
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject_id: newSubjectId,
          topic_id: newTopicId || null,
          title: newTitle.trim() || "Untitled Note",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create note");
      setNotes((prev) => [data.note, ...prev]);
      setCreateOpen(false);
      router.push(`/notes/${data.note.id}`);
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Could not create note",
        variant: "error",
      });
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">My Notes</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Rich Notion-style notes with tables, code highlighting, checklists, and cloud autosave.
          </p>
        </div>
        <Button
          onClick={() => {
            setNewTitle("");
            setNewSubjectId(subjects[0]?.id ?? "");
            setNewTopicId("");
            setCreateOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Note
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes by title or content..."
            className="pl-10"
          />
        </div>
        <Select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="sm:w-52"
        >
          <option value="all">All subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title={notes.length === 0 ? "No notes written yet" : "No matching notes"}
          description={
            subjects.length === 0
              ? "Create a subject in My Learning first, then start writing rich notes."
              : "Create your first note to capture concepts, code snippets, and summaries."
          }
          action={
            subjects.length > 0 ? (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                Write First Note
              </Button>
            ) : (
              <Link
                href="/learning"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white"
              >
                Go to My Learning
              </Link>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((note) => {
            const subj = subjectMap.get(note.subject_id);
            const topic = note.topic_id ? topicMap.get(note.topic_id) : undefined;
            return (
              <Link key={note.id} href={`/notes/${note.id}`}>
                <Card className="h-full p-5 flex flex-col justify-between hover:border-zinc-300 dark:hover:border-zinc-700 transition">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-semibold text-base line-clamp-1">{note.title}</h2>
                      {note.is_pinned && (
                        <Pin className="h-4 w-4 text-indigo-500 shrink-0" />
                      )}
                    </div>
                    <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400 line-clamp-3 min-h-[3rem]">
                      {note.content_text || "Empty note — click to start writing."}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {subj && <Badge variant="indigo">{subj.title}</Badge>}
                      {topic && (
                        <span className="truncate text-[11px] text-zinc-500">{topic.title}</span>
                      )}
                    </div>
                    <span className="shrink-0 text-[11px] text-zinc-400 inline-flex items-center gap-1">
                      {formatRelativeDate(note.last_edited_at)}
                      <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Note"
      >
        <form onSubmit={handleCreateNote} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Note Title</label>
            <Input
              autoFocus
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., JavaScript Event Loop & Microtasks"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Subject</label>
            <Select
              required
              value={newSubjectId}
              onChange={(e) => {
                setNewSubjectId(e.target.value);
                setNewTopicId("");
              }}
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Topic (Optional)</label>
            <Select value={newTopicId} onChange={(e) => setNewTopicId(e.target.value)}>
              <option value="">General subject note</option>
              {topicsForSelectedSubject.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creating}>
              Create &amp; Open Editor
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
