"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Search,
  Layers,
  FileText,
  PenTool,
  FolderKanban,
  CheckCircle2,
} from "lucide-react";
import type { Subject, Topic, TopicStatus } from "@/types/database";
import { buildTopicTree, filterTopicTree, getDescendantIds } from "@/lib/utils";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, Input, Select, Textarea } from "@/components/ui/primitives";
import { EmptyState, Modal } from "@/components/ui/modal";
import { TopicTree } from "./topic-tree";
import { ContinueLearningTracker } from "./progress-tracker";

const NEXT_STATUS: Record<TopicStatus, TopicStatus> = {
  pending: "in_progress",
  in_progress: "completed",
  completed: "pending",
};

export function SubjectWorkspaceClient({
  subject,
  initialTopics,
  initialFavoriteTopicIds,
  stats,
}: {
  subject: Subject;
  initialTopics: Topic[];
  initialFavoriteTopicIds: string[];
  stats: { notesCount: number; drawingsCount: number; resourcesCount: number };
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [topics, setTopics] = useState<Topic[]>(initialTopics);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(
    new Set(initialFavoriteTopicIds)
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TopicStatus>("all");

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [parentForNew, setParentForNew] = useState<Topic | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TopicStatus>("pending");
  const [isFolder, setIsFolder] = useState(false);
  const [saving, setSaving] = useState(false);

  // Move / Reorganize modal state
  const [moveTarget, setMoveTarget] = useState<Topic | null>(null);
  const [newParentId, setNewParentId] = useState<string>("");
  const [moving, setMoving] = useState(false);

  const tree = useMemo(() => {
    const statusFiltered =
      statusFilter === "all"
        ? topics
        : topics.filter((t) => t.status === statusFilter);
    const built = buildTopicTree(statusFiltered);
    return filterTopicTree(built, searchQuery);
  }, [topics, searchQuery, statusFilter]);

  const completedCount = topics.filter((t) => t.status === "completed").length;

  function openCreateTopic(parent: Topic | null = null) {
    setEditingTopic(null);
    setParentForNew(parent);
    setTitle("");
    setDescription("");
    setStatus("pending");
    setIsFolder(false);
    setFormOpen(true);
  }

  function openEditTopic(topic: Topic) {
    setEditingTopic(topic);
    setParentForNew(null);
    setTitle(topic.title);
    setDescription(topic.description);
    setStatus(topic.status);
    setIsFolder(topic.is_folder);
    setFormOpen(true);
  }

  function openMoveModal(topic: Topic) {
    setMoveTarget(topic);
    setNewParentId(topic.parent_id ?? "");
  }

  async function handleSaveTopic(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      if (editingTopic) {
        const res = await fetch(`/api/topics/${editingTopic.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
            status,
            is_folder: isFolder,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to update topic");
        setTopics((prev) =>
          prev.map((t) => (t.id === editingTopic.id ? data.topic : t))
        );
        toast({ title: "Topic updated", variant: "success" });
      } else {
        const res = await fetch("/api/topics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subject_id: subject.id,
            parent_id: parentForNew?.id ?? null,
            title: title.trim(),
            description: description.trim(),
            status,
            is_folder: isFolder,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to create topic");
        setTopics((prev) => [...prev, data.topic]);
        toast({
          title: parentForNew ? "Subtopic created" : "Topic created",
          variant: "success",
        });
      }
      setFormOpen(false);
      router.refresh();
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Could not save topic",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleMoveTopic(e: React.FormEvent) {
    e.preventDefault();
    if (!moveTarget) return;
    setMoving(true);
    try {
      const res = await fetch(`/api/topics/${moveTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parent_id: newParentId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not move topic");
      setTopics((prev) => prev.map((t) => (t.id === moveTarget.id ? data.topic : t)));
      setMoveTarget(null);
      toast({ title: "Topic reorganized", variant: "success" });
      router.refresh();
    } catch (err) {
      toast({
        title: "Move failed",
        description: err instanceof Error ? err.message : "Failed to move topic",
        variant: "error",
      });
    } finally {
      setMoving(false);
    }
  }

  async function handleDeleteTopic(topic: Topic) {
    if (
      !window.confirm(
        `Delete "${topic.title}" and any nested subtopics inside it?`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/topics/${topic.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      const removedIds = getDescendantIds(topics, topic.id);
      setTopics((prev) => prev.filter((t) => !removedIds.has(t.id)));
      toast({ title: "Topic deleted", variant: "info" });
      router.refresh();
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Could not delete topic",
        variant: "error",
      });
    }
  }

  async function handleCycleStatus(topic: Topic) {
    const nextStatus = NEXT_STATUS[topic.status];
    setTopics((prev) =>
      prev.map((t) => (t.id === topic.id ? { ...t, status: nextStatus } : t))
    );
    try {
      const res = await fetch(`/api/topics/${topic.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status");
      setTopics((prev) => prev.map((t) => (t.id === topic.id ? data.topic : t)));
    } catch (err) {
      setTopics((prev) => prev.map((t) => (t.id === topic.id ? topic : t)));
      toast({
        title: "Status update failed",
        description: err instanceof Error ? err.message : "Could not update status",
        variant: "error",
      });
    }
  }

  async function handleToggleFavorite(topicId: string) {
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entity_type: "topic", entity_id: topicId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (data.favorited) next.add(topicId);
        else next.delete(topicId);
        return next;
      });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Could not toggle favorite",
        variant: "error",
      });
    }
  }

  const invalidParents = moveTarget
    ? getDescendantIds(topics, moveTarget.id)
    : new Set<string>();

  return (
    <div className="space-y-6">
      <ContinueLearningTracker subjectId={subject.id} />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/learning"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Subjects
          </Link>
          <div className="flex items-center gap-3">
            <span
              className="h-4 w-4 rounded-md shrink-0"
              style={{ backgroundColor: subject.color }}
            />
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {subject.title}
            </h1>
          </div>
          {subject.description && (
            <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400 max-w-2xl">
              {subject.description}
            </p>
          )}
        </div>

        <Button onClick={() => openCreateTopic(null)}>
          <Plus className="h-4 w-4" />
          New Topic
        </Button>
      </div>

      {/* Subject Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-4">
        <Card className="p-4 flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Topics Done</p>
            <p className="text-base font-semibold">
              {completedCount} / {topics.length}
            </p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3">
          <FileText className="h-5 w-5 text-indigo-500 shrink-0" />
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Notes</p>
            <p className="text-base font-semibold">{stats.notesCount}</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3">
          <PenTool className="h-5 w-5 text-amber-500 shrink-0" />
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Drawings</p>
            <p className="text-base font-semibold">{stats.drawingsCount}</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3">
          <FolderKanban className="h-5 w-5 text-sky-500 shrink-0" />
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Resources</p>
            <p className="text-base font-semibold">{stats.resourcesCount}</p>
          </div>
        </Card>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter topics & subtopics..."
            className="pl-10"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "all" | TopicStatus)}
          className="sm:w-44"
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </Select>
      </div>

      {/* Topic & Subtopic Hierarchy */}
      <Card className="p-4 sm:p-5">
        {tree.length === 0 ? (
          <EmptyState
            icon={<Layers className="h-6 w-6" />}
            title={topics.length === 0 ? "No topics yet" : "No matching topics"}
            description={
              topics.length === 0
                ? "Create topics and nested subtopics (e.g., JavaScript → Variables, Functions, Promises)."
                : "Try clearing your search or status filter."
            }
            action={
              topics.length === 0 ? (
                <Button onClick={() => openCreateTopic(null)}>
                  <Plus className="h-4 w-4" />
                  Add First Topic
                </Button>
              ) : undefined
            }
          />
        ) : (
          <TopicTree
            nodes={tree}
            subjectId={subject.id}
            favoriteIds={favoriteIds}
            onAddSubtopic={(parent) => openCreateTopic(parent)}
            onEditTopic={openEditTopic}
            onMoveTopic={openMoveModal}
            onDeleteTopic={handleDeleteTopic}
            onCycleStatus={handleCycleStatus}
            onToggleFavorite={handleToggleFavorite}
          />
        )}
      </Card>

      {/* Create / Edit Topic Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={
          editingTopic
            ? "Edit Topic"
            : parentForNew
              ? `New Subtopic under "${parentForNew.title}"`
              : "New Topic"
        }
      >
        <form onSubmit={handleSaveTopic} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Title</label>
            <Input
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Promises & Async/Await"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Description</label>
            <Textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of this topic..."
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Status</label>
              <Select
                value={status}
                onChange={(e) => setStatus(e.target.value as TopicStatus)}
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </Select>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFolder}
                  onChange={(e) => setIsFolder(e.target.checked)}
                  className="h-4 w-4 rounded accent-indigo-600"
                />
                <span>Use as folder</span>
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingTopic ? "Save Changes" : "Create Topic"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Move / Reorganize Modal */}
      <Modal
        open={Boolean(moveTarget)}
        onClose={() => setMoveTarget(null)}
        title={`Move "${moveTarget?.title ?? ""}"`}
        description="Choose a new parent topic or move to the subject root."
      >
        <form onSubmit={handleMoveTopic} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Parent Topic</label>
            <Select
              value={newParentId}
              onChange={(e) => setNewParentId(e.target.value)}
            >
              <option value="">Subject Root (Top-level)</option>
              {topics
                .filter((t) => !invalidParents.has(t.id))
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setMoveTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={moving}>
              Move Topic
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
