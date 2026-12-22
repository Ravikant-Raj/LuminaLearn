"use client";

import dynamic from "next/dynamic";
import type { Drawing } from "@/types/database";

const ExcalidrawInner = dynamic(
  () => import("./excalidraw-inner").then((mod) => mod.ExcalidrawInner),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[70vh] min-h-[480px] items-center justify-center rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13151b] text-sm text-zinc-500">
        Loading Excalidraw whiteboard...
      </div>
    ),
  }
);

export function ExcalidrawCanvas(props: {
  drawing: Drawing;
  initialFavorited?: boolean;
  onSaved?: (updated: Drawing) => void;
  onDeleted?: (drawingId: string) => void;
}) {
  return <ExcalidrawInner {...props} />;
}
