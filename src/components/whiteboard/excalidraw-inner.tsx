"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Excalidraw } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import { useTheme } from "@/components/providers/theme-provider";
import {
  CloudCheck,
  CloudOff,
  Loader2,
  Save,
  Star,
  Trash2,
} from "lucide-react";
import type { Drawing } from "@/types/database";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";

type SaveState = "idle" | "saving" | "saved" | "error";

function sanitizeAppState(appState: Record<string, unknown> | undefined) {
  if (!appState || typeof appState !== "object") return {};
  const copy = { ...appState };
  delete copy.collaborators;
  return copy;
}

export function ExcalidrawInner({
  drawing,
  initialFavorited = false,
  onSaved,
  onDeleted,
}: {
  drawing: Drawing;
  initialFavorited?: boolean;
  onSaved?: (updated: Drawing) => void;
  onDeleted?: (drawingId: string) => void;
}) {
  const { resolvedTheme } = useTheme();
  const { toast } = useToast();

  const [title, setTitle] = useState(drawing.title);
  const [favorited, setFavorited] = useState(initialFavorited);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [lastSavedAt, setLastSavedAt] = useState(drawing.last_edited_at);
  const [elementCount, setElementCount] = useState(drawing.element_count);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const initialScene = useMemo(
    () => ({
      elements: Array.isArray(drawing.scene_data?.elements)
        ? drawing.scene_data.elements
        : [],
      appState: sanitizeAppState(drawing.scene_data?.appState),
      files:
        drawing.scene_data?.files && typeof drawing.scene_data.files === "object"
          ? drawing.scene_data.files
          : {},
    }),
    [drawing.scene_data]
  );

  const latestSceneRef = useRef(initialScene);
  const latestTitleRef = useRef(drawing.title);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirtyRef = useRef(false);

  const persistDrawing = useCallback(async () => {
    dirtyRef.current = false;
    setSaveState("saving");
    setErrorMsg(null);
    const activeElements = latestSceneRef.current.elements.filter(
      (el) => !el.isDeleted
    ).length;

    try {
      const res = await fetch(`/api/drawings/${drawing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: latestTitleRef.current.trim() || "Untitled Drawing",
          scene_data: latestSceneRef.current,
          element_count: activeElements,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save drawing");
      setSaveState("saved");
      setLastSavedAt(data.drawing.last_edited_at);
      setElementCount(data.drawing.element_count);
      onSaved?.(data.drawing);
    } catch (err) {
      dirtyRef.current = true;
      setSaveState("error");
      setErrorMsg(err instanceof Error ? err.message : "Save failed");
    }
  }, [drawing.id, onSaved]);

  const scheduleSave = useCallback(() => {
    dirtyRef.current = true;
    setSaveState("saving");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      void persistDrawing();
    }, 1200);
  }, [persistDrawing]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleToggleFavorite() {
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entity_type: "drawing", entity_id: drawing.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setFavorited(Boolean(data.favorited));
    } catch {
      toast({ title: "Could not update favorite", variant: "error" });
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete drawing "${title || "Untitled Drawing"}"?`)) return;
    try {
      const res = await fetch(`/api/drawings/${drawing.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete drawing");
      toast({ title: "Drawing deleted", variant: "info" });
      onDeleted?.(drawing.id);
    } catch (err) {
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Could not delete drawing",
        variant: "error",
      });
    }
  }

  return (
    <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/90 bg-white dark:bg-[#13151b] shadow-xs overflow-hidden">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 px-4 py-3 bg-zinc-50/70 dark:bg-zinc-900/40">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              latestTitleRef.current = e.target.value;
              scheduleSave();
            }}
            placeholder="Untitled Drawing"
            className="min-w-[180px] flex-1 bg-transparent text-base sm:text-lg font-semibold text-zinc-900 dark:text-zinc-100 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          {saveState === "saving" && (
            <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Saving...
            </span>
          )}
          {saveState === "saved" && (
            <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
              <CloudCheck className="h-3.5 w-3.5" />
              Saved{" "}
              {new Date(lastSavedAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          )}
          {saveState === "error" && (
            <button
              type="button"
              onClick={() => void persistDrawing()}
              className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-medium hover:underline cursor-pointer"
            >
              <CloudOff className="h-3.5 w-3.5" />
              {errorMsg || "Error"} · Retry
            </button>
          )}
          <span className="text-zinc-400">·</span>
          <span className="text-zinc-500 dark:text-zinc-400">{elementCount} elements</span>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void persistDrawing()}
          >
            <Save className="h-3.5 w-3.5" />
            Save
          </Button>
          <button
            type="button"
            onClick={handleToggleFavorite}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 cursor-pointer"
            title="Favorite drawing"
          >
            <Star className={cn("h-4 w-4", favorited && "fill-amber-400 text-amber-400")} />
          </button>
          {onDeleted && (
            <button
              type="button"
              onClick={handleDelete}
              className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 cursor-pointer"
              title="Delete drawing"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Excalidraw Interactive Canvas */}
      <div className="h-[72vh] min-h-[520px] w-full relative">
        <Excalidraw
          key={drawing.id}
          theme={resolvedTheme === "dark" ? "dark" : "light"}
          initialData={{
            elements: initialScene.elements as never,
            appState: {
              ...initialScene.appState,
              theme: resolvedTheme === "dark" ? "dark" : "light",
            } as never,
            files: initialScene.files as never,
          }}
          onChange={(elements, appState, files) => {
            const nextElements = elements as unknown as Array<Record<string, unknown>>;
            const prevJson = JSON.stringify(latestSceneRef.current.elements);
            const nextJson = JSON.stringify(nextElements);
            latestSceneRef.current = {
              elements: nextElements,
              appState: sanitizeAppState(appState as unknown as Record<string, unknown>),
              files: (files ?? {}) as unknown as Record<string, unknown>,
            };
            if (prevJson !== nextJson) {
              scheduleSave();
            }
          }}
        />
      </div>
    </div>
  );
}
