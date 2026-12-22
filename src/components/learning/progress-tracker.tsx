"use client";

import { useEffect } from "react";
import type { TopicStatus } from "@/types/database";

export function ContinueLearningTracker({
  subjectId,
  topicId,
  noteId,
  drawingId,
  status,
}: {
  subjectId?: string | null;
  topicId?: string | null;
  noteId?: string | null;
  drawingId?: string | null;
  status?: TopicStatus;
}) {
  useEffect(() => {
    const payload: Record<string, unknown> = {};
    if (subjectId !== undefined) payload.last_subject_id = subjectId;
    if (topicId !== undefined) payload.last_topic_id = topicId;
    if (noteId !== undefined) payload.last_note_id = noteId;
    if (drawingId !== undefined) payload.last_drawing_id = drawingId;
    if (status !== undefined) payload.last_status = status;

    if (Object.keys(payload).length === 0) return;

    fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => {
      // Non-blocking background sync
    });
  }, [subjectId, topicId, noteId, drawingId, status]);

  return null;
}
