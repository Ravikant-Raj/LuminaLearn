"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FileCode2,
  Plus,
  Pencil,
  Trash2,
  Star,
  CheckCircle2,
  Circle,
  Clock,
  FolderInput,
} from "lucide-react";
import type { Topic, TopicNode, TopicStatus } from "@/types/database";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/primitives";

const STATUS_ICON = {
  pending: Circle,
  in_progress: Clock,
  completed: CheckCircle2,
} as const;

export function TopicTree({
  nodes,
  subjectId,
  favoriteIds,
  onAddSubtopic,
  onEditTopic,
  onMoveTopic,
  onDeleteTopic,
  onCycleStatus,
  onToggleFavorite,
}: {
  nodes: TopicNode[];
  subjectId: string;
  favoriteIds: Set<string>;
  onAddSubtopic: (parentTopic: Topic) => void;
  onEditTopic: (topic: Topic) => void;
  onMoveTopic: (topic: Topic) => void;
  onDeleteTopic: (topic: Topic) => void;
  onCycleStatus: (topic: Topic) => void;
  onToggleFavorite: (topicId: string) => void;
}) {
  return (
    <div className="space-y-1">
      {nodes.map((node) => (
        <TopicTreeRow
          key={node.id}
          node={node}
          subjectId={subjectId}
          favoriteIds={favoriteIds}
          onAddSubtopic={onAddSubtopic}
          onEditTopic={onEditTopic}
          onMoveTopic={onMoveTopic}
          onDeleteTopic={onDeleteTopic}
          onCycleStatus={onCycleStatus}
          onToggleFavorite={onToggleFavorite}
        />
      ))}
    </div>
  );
}

function TopicTreeRow({
  node,
  subjectId,
  favoriteIds,
  onAddSubtopic,
  onEditTopic,
  onMoveTopic,
  onDeleteTopic,
  onCycleStatus,
  onToggleFavorite,
}: {
  node: TopicNode;
  subjectId: string;
  favoriteIds: Set<string>;
  onAddSubtopic: (parentTopic: Topic) => void;
  onEditTopic: (topic: Topic) => void;
  onMoveTopic: (topic: Topic) => void;
  onDeleteTopic: (topic: Topic) => void;
  onCycleStatus: (topic: Topic) => void;
  onToggleFavorite: (topicId: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children.length > 0;
  const StatusIcon = STATUS_ICON[node.status as TopicStatus];
  const isFav = favoriteIds.has(node.id);

  return (
    <div>
      <div
        className="group flex items-center justify-between gap-2 rounded-xl border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900/60 px-2.5 py-2 transition"
        style={{ paddingLeft: `${node.depth * 20 + 10}px` }}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {hasChildren ? (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="rounded-md p-0.5 text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 cursor-pointer"
              aria-label={expanded ? "Collapse subtopics" : "Expand subtopics"}
            >
              {expanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>
          ) : (
            <span className="w-5 shrink-0" />
          )}

          <button
            type="button"
            onClick={() => onCycleStatus(node)}
            title={`Status: ${node.status.replace("_", " ")} (click to change)`}
            className="shrink-0 cursor-pointer"
          >
            <StatusIcon
              className={cn(
                "h-4 w-4 transition",
                node.status === "completed" && "text-emerald-500",
                node.status === "in_progress" && "text-indigo-500",
                node.status === "pending" && "text-zinc-400 hover:text-zinc-600"
              )}
            />
          </button>

          {node.is_folder || hasChildren ? (
            <Folder className="h-4 w-4 shrink-0 text-amber-500" />
          ) : (
            <FileCode2 className="h-4 w-4 shrink-0 text-zinc-400" />
          )}

          <Link
            href={`/learning/${subjectId}/${node.id}`}
            className={cn(
              "truncate text-sm font-medium hover:text-indigo-600 dark:hover:text-indigo-400 transition",
              node.status === "completed" && "line-through text-zinc-500 dark:text-zinc-400"
            )}
          >
            {node.title}
          </Link>

          {node.is_folder && (
            <Badge className="hidden sm:inline-flex text-[10px]">Folder</Badge>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onToggleFavorite(node.id)}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 cursor-pointer"
            title="Favorite topic"
            aria-label="Favorite topic"
          >
            <Star className={cn("h-3.5 w-3.5", isFav && "fill-amber-400 text-amber-400")} />
          </button>
          <button
            type="button"
            onClick={() => onAddSubtopic(node)}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-200/60 hover:text-indigo-600 dark:hover:bg-zinc-800 dark:hover:text-indigo-400 cursor-pointer"
            title="Add subtopic"
            aria-label="Add subtopic"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMoveTopic(node)}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-200/60 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
            title="Move / Reorganize topic"
            aria-label="Move topic"
          >
            <FolderInput className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onEditTopic(node)}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-200/60 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
            title="Rename / Edit topic"
            aria-label="Edit topic"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteTopic(node)}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 cursor-pointer"
            title="Delete topic"
            aria-label="Delete topic"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {hasChildren && expanded && (
        <div className="mt-0.5">
          {node.children.map((child) => (
            <TopicTreeRow
              key={child.id}
              node={child}
              subjectId={subjectId}
              favoriteIds={favoriteIds}
              onAddSubtopic={onAddSubtopic}
              onEditTopic={onEditTopic}
              onMoveTopic={onMoveTopic}
              onDeleteTopic={onDeleteTopic}
              onCycleStatus={onCycleStatus}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
}
