"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Star,
  BookOpen,
  Layers,
  FileText,
  PenTool,
  FolderKanban,
  ArrowRight,
  Trash2,
} from "lucide-react";
import type { FavoriteEntityType } from "@/types/database";
import { useToast } from "@/components/providers/toast-provider";
import { Badge, Card } from "@/components/ui/primitives";
import { EmptyState } from "@/components/ui/modal";

export interface HydratedFavorite {
  favoriteId: string;
  entityType: FavoriteEntityType;
  entityId: string;
  title: string;
  subtitle: string;
  href: string;
}

const ICONS = {
  subject: BookOpen,
  topic: Layers,
  note: FileText,
  drawing: PenTool,
  resource: FolderKanban,
} as const;

export function FavoritesClient({
  initialItems,
}: {
  initialItems: HydratedFavorite[];
}) {
  const { toast } = useToast();
  const [items, setItems] = useState<HydratedFavorite[]>(initialItems);

  async function removeFavorite(item: HydratedFavorite) {
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity_type: item.entityType,
          entity_id: item.entityId,
        }),
      });
      if (!res.ok) throw new Error("Failed to remove favorite");
      setItems((prev) => prev.filter((i) => i.favoriteId !== item.favoriteId));
      toast({ title: "Removed from favorites", variant: "info" });
    } catch {
      toast({ title: "Could not remove favorite", variant: "error" });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Favorites</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Your starred subjects, topics, notes, whiteboards, and learning resources.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<Star className="h-6 w-6" />}
          title="No favorites yet"
          description="Click the star icon on any subject, topic, note, drawing, or resource to bookmark it here."
          action={
            <Link
              href="/learning"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white"
            >
              Browse My Learning
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const Icon = ICONS[item.entityType];
            return (
              <Card key={item.favoriteId} className="p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={item.href}
                        className="block truncate font-semibold text-sm hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        {item.title}
                      </Link>
                      <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFavorite(item)}
                    className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 cursor-pointer"
                    title="Remove from favorites"
                    aria-label="Remove from favorites"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
                  <Badge variant="amber" className="capitalize">
                    {item.entityType}
                  </Badge>
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Open
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
