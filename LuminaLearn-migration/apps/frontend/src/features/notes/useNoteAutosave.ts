import { useCallback, useEffect, useRef, useState } from "react";
import type { JSONContent } from "@tiptap/core";
import { notesApi } from "./notes.api";
import type { Note } from "./notes.types";

export type NoteSaveState = "saved" | "saving" | "error";
type Payload = { title: string; content_json: JSONContent };

export function useNoteAutosave(noteId: string, onSaved: (note: Note) => void) {
  const [state, setState] = useState<NoteSaveState>("saved");
  const [error, setError] = useState("");
  const pending = useRef<Payload | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef<Promise<void> | null>(null);
  const onSavedRef = useRef(onSaved);
  onSavedRef.current = onSaved;

  const flush = useCallback(async (): Promise<boolean> => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (inFlight.current) await inFlight.current;
    while (pending.current) {
      const payload = pending.current;
      pending.current = null;
      setState("saving"); setError("");
      const operation = (async () => {
        try {
          const note = await notesApi.update(noteId, payload);
          onSavedRef.current(note);
        } catch (cause) {
          if (!pending.current) pending.current = payload;
          setState("error"); setError(cause instanceof Error ? cause.message : "Autosave failed.");
          return;
        }
      })();
      inFlight.current = operation;
      await operation;
      inFlight.current = null;
      if (pending.current === payload) return false;
    }
    setState("saved");
    return true;
  }, [noteId]);

  const schedule = useCallback((payload: Payload) => {
    pending.current = payload;
    setState("saving"); setError("");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { void flush(); }, 700);
  }, [flush]);

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (pending.current || inFlight.current) { event.preventDefault(); event.returnValue = ""; }
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => { window.removeEventListener("beforeunload", beforeUnload); void flush(); };
  }, [flush]);

  return { state, error, schedule, flush };
}
