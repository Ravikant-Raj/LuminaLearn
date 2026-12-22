import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { TiptapDocument, Topic, TopicNode } from "@/types/database";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function extractYouTubeId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id && /^[\w-]{11}$/.test(id) ? id : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      const v = parsed.searchParams.get("v");
      if (v && /^[\w-]{11}$/.test(v)) return v;
      const parts = parsed.pathname.split("/").filter(Boolean);
      if ((parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") && parts[1]) {
        return /^[\w-]{11}$/.test(parts[1]) ? parts[1] : null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function buildTopicTree(topics: Topic[]): TopicNode[] {
  const byId = new Map<string, TopicNode>();
  const roots: TopicNode[] = [];

  for (const topic of topics) {
    byId.set(topic.id, { ...topic, children: [], depth: 0 });
  }

  for (const node of byId.values()) {
    if (node.parent_id && byId.has(node.parent_id)) {
      const parent = byId.get(node.parent_id)!;
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortRecursive = (nodes: TopicNode[], depth: number) => {
    nodes.sort((a, b) => {
      if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
      return a.created_at.localeCompare(b.created_at);
    });
    for (const node of nodes) {
      node.depth = depth;
      sortRecursive(node.children, depth + 1);
    }
  };

  sortRecursive(roots, 0);
  return roots;
}

export function getDescendantIds(topics: Topic[], rootId: string): Set<string> {
  const result = new Set<string>([rootId]);
  let added = true;
  while (added) {
    added = false;
    for (const t of topics) {
      if (t.parent_id && result.has(t.parent_id) && !result.has(t.id)) {
        result.add(t.id);
        added = true;
      }
    }
  }
  return result;
}

export function filterTopicTree(nodes: TopicNode[], query: string): TopicNode[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return nodes;

  const filterNode = (node: TopicNode): TopicNode | null => {
    const selfMatches =
      node.title.toLowerCase().includes(normalized) ||
      node.description.toLowerCase().includes(normalized);
    const filteredChildren = node.children
      .map(filterNode)
      .filter((child): child is TopicNode => child !== null);

    if (selfMatches || filteredChildren.length > 0) {
      return { ...node, children: filteredChildren };
    }
    return null;
  };

  return nodes.map(filterNode).filter((node): node is TopicNode => node !== null);
}

export function extractPlainTextFromTiptap(doc: unknown): string {
  if (!doc || typeof doc !== "object") return "";
  const chunks: string[] = [];

  const walk = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    const record = node as Record<string, unknown>;
    if (typeof record.text === "string") {
      chunks.push(record.text);
    }
    if (Array.isArray(record.content)) {
      for (const child of record.content) {
        walk(child);
      }
      if (
        record.type === "paragraph" ||
        record.type === "heading" ||
        record.type === "listItem" ||
        record.type === "taskItem" ||
        record.type === "codeBlock"
      ) {
        chunks.push("\n");
      }
    }
  };

  walk(doc as TiptapDocument);
  return chunks.join(" ").replace(/\s+\n/g, "\n").replace(/\n+/g, "\n").trim();
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** idx;
  const precision = Number.isInteger(value) || value >= 10 || idx === 0 ? 0 : 1;
  return `${value.toFixed(precision)} ${units[idx]}`;
}

export function formatRelativeDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "Never";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "Unknown";
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
