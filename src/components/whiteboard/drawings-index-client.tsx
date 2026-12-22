"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PenTool, Plus, Search, ArrowRight, Shapes } from "lucide-react";
import type { Drawing, Subject, Topic } from "@/types/database";
import { formatRelativeDate } from "@/lib/utils";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Badge, Card, Input, Select } from "@/components/ui/primitives";
import { EmptyState, Modal } from "@/components/ui/modal";

export function DrawingsIndexClient({
  initialDrawings,
  subjects,
  topics,
}: {
  initialDrawings: Drawing[];
  subjects: Subject[];
  topics: Topic[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [drawings, setDrawings] = useState<Drawing[]>(initialDrawings);
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSubjectId, setNewSubjectId] = useState(subjects[0]?.id ?? "");
  const [newTopicId, setNewTopicId] = useState("");
  const [creating, setCreating] = useState(false);

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const topicMap = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics]);
  const topicsForSelected = useMemo(
    () => topics.filter((t) => t.subject_id === newSubjectId),
    [topics, newSubjectId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return drawings.filter((d) => {
      if (subjectFilter !== "all" && d.subject_id !== subjectFilter) return false;
      if (!q) return true;
      return d.title.toLowerCase().includes(q);
    });
  }, [drawings, query, subjectFilter]);

  async function handleCreateDrawing(e: React.FormEvent) {
    e.preventDefault();
    if (!newSubjectId) {
      toast({
        title: "Create a subject first",
        description: "Every drawing belongs to a subject.",
        variant: "error",
      });
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/drawings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject_id: newSubjectId,
          topic_id: newTopicId || null,
          title: newTitle.trim() || "Untitled Drawing",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create drawing");
      setDrawings((prev) => [data.drawing, ...prev]);
      setCreateOpen(false);
      router.push(`/drawings/${data.drawing.id}`);
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Could not create drawing",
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
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">My Drawings</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Interactive Excalidraw flowcharts and architecture diagrams saved as editable scenes.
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
          New Drawing
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search drawings..."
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
          icon={<PenTool className="h-6 w-6" />}
          title={drawings.length === 0 ? "No diagrams yet" : "No matching drawings"}
          description={
            subjects.length === 0
              ? "Create a subject first, then sketch flowcharts and system architectures."
              : "Create a whiteboard to visualize concepts, data flows, or architectures."
          }
          action={
            subjects.length > 0 ? (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                Create First Drawing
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
          {filtered.map((drawing) => {
            const subj = subjectMap.get(drawing.subject_id);
            const topic = drawing.topic_id ? topicMap.get(drawing.topic_id) : undefined;
            return (
              <Link key={drawing.id} href={`/drawings/${drawing.id}`}>
                <Card className="h-full p-5 flex flex-col justify-between hover:border-zinc-300 dark:hover:border-zinc-700 transition">
                  <div>
                    <div className="mb-3 flex h-24 items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/50 text-zinc-400">
                      <div className="flex flex-col items-center gap-1 text-xs">
                        <Shapes className="h-6 w-6 text-indigo-500" />
                        <span>{drawing.element_count} canvas elements</span>
                      </div>
                    </div>
                    <h2 className="font-semibold text-base line-clamp-1">{drawing.title}</h2>
                  </div>

                  <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {subj && <Badge variant="amber">{subj.title}</Badge>}
                      {topic && (
                        <span className="truncate text-[11px] text-zinc-500">{topic.title}</span>
                      )}
                    </div>
                    <span className="shrink-0 text-[11px] text-zinc-400 inline-flex items-center gap-1">
                      {formatRelativeDate(drawing.last_edited_at)}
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
        title="Create New Drawing"
      >
        <form onSubmit={handleCreateDrawing} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Drawing Title</label>
            <Input
              autoFocus
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., Microservices Event Architecture"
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
              <option value="">General subject drawing</option>
              {topicsForSelected.map((t) => (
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
              Create &amp; Open Canvas
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
