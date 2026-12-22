"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  FolderKanban,
  Plus,
  Search,
  Globe,
  Video,
  FileText,
  Image as ImageIcon,
  Camera,
  ExternalLink,
  Trash2,
  Star,
  Upload,
  Play,
} from "lucide-react";
import type { Resource, ResourceType, Subject, Topic } from "@/types/database";
import { cn, extractYouTubeId, formatBytes, formatRelativeDate } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Badge, Card, Input, Select, Textarea } from "@/components/ui/primitives";
import { EmptyState, Modal } from "@/components/ui/modal";

const TYPE_ICONS: Record<ResourceType, typeof Globe> = {
  website: Globe,
  youtube: Video,
  pdf: FileText,
  image: ImageIcon,
  screenshot: Camera,
  other: FolderKanban,
};

export function ResourcesClient({
  userId,
  initialResources,
  subjects,
  topics,
  initialFavoriteIds,
  lockedSubjectId,
  lockedTopicId,
}: {
  userId: string;
  initialResources: Resource[];
  subjects: Subject[];
  topics: Topic[];
  initialFavoriteIds: string[];
  lockedSubjectId?: string;
  lockedTopicId?: string;
}) {
  const { toast } = useToast();
  const [resources, setResources] = useState<Resource[]>(initialResources);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set(initialFavoriteIds));
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | ResourceType>("all");
  const [subjectFilter, setSubjectFilter] = useState(lockedSubjectId ?? "all");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState<"link" | "file">("link");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [resourceType, setResourceType] = useState<ResourceType>("website");
  const [url, setUrl] = useState("");
  const [subjectId, setSubjectId] = useState(lockedSubjectId ?? subjects[0]?.id ?? "");
  const [topicId, setTopicId] = useState(lockedTopicId ?? "");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // YouTube / Image preview modal
  const [previewResource, setPreviewResource] = useState<Resource | null>(null);

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const topicMap = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics]);
  const availableTopics = useMemo(
    () => topics.filter((t) => t.subject_id === subjectId),
    [topics, subjectId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources.filter((r) => {
      if (typeFilter !== "all" && r.resource_type !== typeFilter) return false;
      if (subjectFilter !== "all" && r.subject_id !== subjectFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        (r.url ?? "").toLowerCase().includes(q) ||
        (r.file_name ?? "").toLowerCase().includes(q)
      );
    });
  }, [resources, query, typeFilter, subjectFilter]);

  function openAddModal() {
    setMode("link");
    setTitle("");
    setDescription("");
    setResourceType("website");
    setUrl("");
    setSelectedFile(null);
    setSubjectId(lockedSubjectId ?? subjects[0]?.id ?? "");
    setTopicId(lockedTopicId ?? "");
    setModalOpen(true);
  }

  async function handleSaveResource(e: React.FormEvent) {
    e.preventDefault();
    if (!subjectId) {
      toast({
        title: "Subject required",
        description: "Create a subject first before saving resources.",
        variant: "error",
      });
      return;
    }

    setSubmitting(true);
    try {
      let storagePath: string | null = null;
      let fileName: string | null = null;
      let fileSize: number | null = null;
      let mimeType: string | null = null;
      let finalType = resourceType;

      if (mode === "file") {
        if (!selectedFile) {
          throw new Error("Please select a file to upload");
        }
        const supabase = createClient();
        const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        storagePath = `${userId}/${subjectId}/${Date.now()}-${safeName}`;
        const { error: uploadError } = await supabase.storage
          .from("learning-resources")
          .upload(storagePath, selectedFile, { upsert: false });

        if (uploadError) throw uploadError;

        fileName = selectedFile.name;
        fileSize = selectedFile.size;
        mimeType = selectedFile.type || null;

        if (selectedFile.type === "application/pdf") {
          finalType = "pdf";
        } else if (finalType !== "screenshot" && selectedFile.type.startsWith("image/")) {
          finalType = "image";
        }
      } else {
        if (!url.trim()) throw new Error("Please enter a valid URL");
        if (extractYouTubeId(url.trim())) {
          finalType = "youtube";
        }
      }

      const res = await fetch("/api/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject_id: subjectId,
          topic_id: topicId || null,
          title: title.trim() || fileName || url.trim(),
          description: description.trim(),
          resource_type: finalType,
          url: mode === "link" ? url.trim() : null,
          storage_path: storagePath,
          file_name: fileName,
          file_size: fileSize,
          mime_type: mimeType,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save resource");

      setResources((prev) => [data.resource, ...prev]);
      setModalOpen(false);
      toast({ title: "Resource saved", variant: "success" });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Could not save resource",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(resource: Resource) {
    if (!window.confirm(`Delete "${resource.title}"?`)) return;
    try {
      const res = await fetch(`/api/resources/${resource.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      setResources((prev) => prev.filter((r) => r.id !== resource.id));
      toast({ title: "Resource deleted", variant: "info" });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Could not delete resource",
        variant: "error",
      });
    }
  }

  async function toggleFavorite(resourceId: string) {
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entity_type: "resource", entity_id: resourceId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (data.favorited) next.add(resourceId);
        else next.delete(resourceId);
        return next;
      });
    } catch {
      toast({ title: "Could not update favorite", variant: "error" });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {lockedTopicId ? "Topic Resources" : "Saved Resources"}
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Store website links, YouTube lectures, PDFs, images, and screenshots.
          </p>
        </div>
        <Button onClick={openAddModal}>
          <Plus className="h-4 w-4" />
          Add Resource
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search resources..."
            className="pl-10"
          />
        </div>
        <Select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as "all" | ResourceType)}
          className="sm:w-44"
        >
          <option value="all">All types</option>
          <option value="website">Websites</option>
          <option value="youtube">YouTube Videos</option>
          <option value="pdf">PDF Documents</option>
          <option value="image">Images</option>
          <option value="screenshot">Screenshots</option>
        </Select>
        {!lockedSubjectId && (
          <Select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="sm:w-48"
          >
            <option value="all">All subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </Select>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-6 w-6" />}
          title={resources.length === 0 ? "No resources saved yet" : "No matching resources"}
          description={
            subjects.length === 0
              ? "Create a subject first, then attach links, videos, PDFs, and screenshots."
              : "Save helpful articles, YouTube tutorials, PDFs, or reference images."
          }
          action={
            subjects.length > 0 ? (
              <Button onClick={openAddModal}>
                <Plus className="h-4 w-4" />
                Save First Resource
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
          {filtered.map((res) => {
            const Icon = TYPE_ICONS[res.resource_type] ?? FolderKanban;
            const subj = subjectMap.get(res.subject_id);
            const topic = res.topic_id ? topicMap.get(res.topic_id) : undefined;
            const ytId =
              (res.metadata?.youtube_id as string | undefined) ||
              (res.url ? extractYouTubeId(res.url) : null);
            const isFav = favoriteIds.has(res.id);
            const openHref = res.signed_url || res.url || "#";

            return (
              <Card key={res.id} className="p-5 flex flex-col justify-between gap-4">
                <div>
                  {ytId && (
                    <button
                      type="button"
                      onClick={() => setPreviewResource(res)}
                      className="group relative mb-3 block w-full overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 cursor-pointer"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                        alt={res.title}
                        className="h-36 w-full object-cover group-hover:scale-105 transition"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-600 text-white shadow-lg">
                          <Play className="h-4 w-4 fill-white ml-0.5" />
                        </div>
                      </div>
                    </button>
                  )}

                  {(res.resource_type === "image" || res.resource_type === "screenshot") &&
                    res.signed_url && (
                      <button
                        type="button"
                        onClick={() => setPreviewResource(res)}
                        className="mb-3 block w-full overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 cursor-pointer"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={res.signed_url}
                          alt={res.title}
                          className="h-36 w-full object-cover hover:scale-105 transition"
                        />
                      </button>
                    )}

                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h3 className="truncate font-semibold text-sm">{res.title}</h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleFavorite(res.id)}
                        className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                        aria-label="Favorite resource"
                      >
                        <Star
                          className={cn("h-3.5 w-3.5", isFav && "fill-amber-400 text-amber-400")}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(res)}
                        className="rounded-lg p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 cursor-pointer"
                        aria-label="Delete resource"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {res.description && (
                    <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
                      {res.description}
                    </p>
                  )}

                  {res.file_size && (
                    <p className="mt-1.5 text-[11px] text-zinc-400">
                      {res.file_name} · {formatBytes(res.file_size)}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Badge>{res.resource_type}</Badge>
                    {subj && !lockedSubjectId && (
                      <span className="truncate text-[11px] text-zinc-500">{subj.title}</span>
                    )}
                    {topic && !lockedTopicId && (
                      <span className="truncate text-[11px] text-zinc-400">· {topic.title}</span>
                    )}
                  </div>

                  <a
                    href={openHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Open
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <p className="text-[10px] text-zinc-400 -mt-2">
                  Added {formatRelativeDate(res.created_at)}
                </p>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Resource Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Learning Resource"
        description="Save an external URL, YouTube video, PDF, image, or screenshot."
      >
        <form onSubmit={handleSaveResource} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("link");
                setResourceType("website");
              }}
              className={cn(
                "rounded-lg py-1.5 text-xs font-medium transition cursor-pointer",
                mode === "link"
                  ? "bg-white dark:bg-zinc-800 shadow-xs text-zinc-900 dark:text-zinc-100"
                  : "text-zinc-500"
              )}
            >
              Website / YouTube Link
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("file");
                setResourceType("pdf");
              }}
              className={cn(
                "rounded-lg py-1.5 text-xs font-medium transition cursor-pointer",
                mode === "file"
                  ? "bg-white dark:bg-zinc-800 shadow-xs text-zinc-900 dark:text-zinc-100"
                  : "text-zinc-500"
              )}
            >
              Upload PDF / Image
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">Title</label>
            <Input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Designing Data-Intensive Applications Ch. 5"
            />
          </div>

          {mode === "link" ? (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-medium">URL</label>
                <Input
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... or https://..."
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium">Type</label>
                <Select
                  value={resourceType}
                  onChange={(e) => setResourceType(e.target.value as ResourceType)}
                >
                  <option value="website">Website / Article</option>
                  <option value="youtube">YouTube Video</option>
                  <option value="other">Other External Resource</option>
                </Select>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-medium">Upload File</label>
                <label className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 px-4 py-5 text-xs text-zinc-500 hover:border-indigo-500 cursor-pointer">
                  <Upload className="h-5 w-5 text-indigo-500" />
                  <span>
                    {selectedFile ? selectedFile.name : "Select PDF, PNG, JPG, WebP, or GIF (max 25MB)"}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf,image/*"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                    className="hidden"
                  />
                </label>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium">Category</label>
                <Select
                  value={resourceType}
                  onChange={(e) => setResourceType(e.target.value as ResourceType)}
                >
                  <option value="pdf">PDF Document</option>
                  <option value="image">Image</option>
                  <option value="screenshot">Screenshot</option>
                </Select>
              </div>
            </>
          )}

          {!lockedSubjectId && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium">Subject</label>
                <Select
                  value={subjectId}
                  onChange={(e) => {
                    setSubjectId(e.target.value);
                    setTopicId("");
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
                <Select value={topicId} onChange={(e) => setTopicId(e.target.value)}>
                  <option value="">Subject level</option>
                  {availableTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium">Notes / Description</label>
            <Textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Why is this resource useful?"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Save Resource
            </Button>
          </div>
        </form>
      </Modal>

      {/* Media Preview Modal */}
      <Modal
        open={Boolean(previewResource)}
        onClose={() => setPreviewResource(null)}
        title={previewResource?.title ?? "Preview"}
        maxWidthClass="max-w-3xl"
      >
        {previewResource && (
          <div className="space-y-3">
            {previewResource.url && extractYouTubeId(previewResource.url) ? (
              <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
                <iframe
                  className="h-full w-full"
                  src={`https://www.youtube.com/embed/${extractYouTubeId(previewResource.url)}`}
                  title={previewResource.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : previewResource.signed_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewResource.signed_url}
                alt={previewResource.title}
                className="max-h-[70vh] w-full rounded-xl object-contain bg-zinc-100 dark:bg-zinc-900"
              />
            ) : null}
          </div>
        )}
      </Modal>
    </div>
  );
}
