import { useCallback, useEffect, useRef, useState } from "react";
import { drawingsApi } from "./drawings.api";
import type { DrawingScene } from "./drawings.types";

type SavePayload = { title: string; scene: DrawingScene; version: number };
type SaveStatus = "saved" | "saving" | "pending" | "error";

function normalizeScene(scene: DrawingScene): DrawingScene {
  const appState = { ...scene.appState };
  delete appState.collaborators;
  delete appState.toast;
  return { elements: scene.elements, appState, files: scene.files };
}

export function useDrawingAutosave(id: string, initialTitle: string, initialScene: DrawingScene) {
  const normalizedInitialScene = normalizeScene(initialScene);
  const [title, setTitleState] = useState(initialTitle);
  const [scene, setSceneState] = useState(normalizedInitialScene);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const titleRef = useRef(initialTitle);
  const sceneRef = useRef(normalizedInitialScene);
  const savedRef = useRef(JSON.stringify({ title: initialTitle, scene: normalizedInitialScene }));
  const statusRef = useRef<SaveStatus>("saved");
  const versionRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightRef = useRef<Promise<boolean> | null>(null);
  const mountedRef = useRef(true);

  const updateStatus = useCallback((next: SaveStatus) => {
    statusRef.current = next;
    if (mountedRef.current) setStatus(next);
  }, []);

  const flush = useCallback(async (): Promise<boolean> => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    while (true) {
      if (inFlightRef.current) {
        const succeeded = await inFlightRef.current;
        if (!succeeded) return false;
        continue;
      }

      const payload: SavePayload = {
        title: titleRef.current.trim() || "Untitled Drawing",
        scene: sceneRef.current,
        version: versionRef.current,
      };
      const snapshot = JSON.stringify({ title: payload.title, scene: payload.scene });
      if (snapshot === savedRef.current) { updateStatus("saved"); return true; }

      updateStatus("saving");
      const operation = drawingsApi.update(id, { title: payload.title, scene_data: payload.scene })
        .then(() => {
          savedRef.current = snapshot;
          return true;
        })
        .catch(() => {
          updateStatus("error");
          return false;
        });
      inFlightRef.current = operation;
      const succeeded = await operation;
      if (inFlightRef.current === operation) inFlightRef.current = null;
      if (!succeeded) return false;
      if (payload.version === versionRef.current && snapshot === JSON.stringify({ title: titleRef.current.trim() || "Untitled Drawing", scene: sceneRef.current })) {
        updateStatus("saved");
        return true;
      }
      updateStatus("pending");
    }
  }, [id, updateStatus]);

  const schedule = useCallback(() => {
    versionRef.current += 1;
    updateStatus("pending");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => { timerRef.current = null; void flush(); }, 1_000);
  }, [flush, updateStatus]);

  const setTitle = useCallback((value: string) => { titleRef.current = value; setTitleState(value); schedule(); }, [schedule]);
  const setScene = useCallback((next: DrawingScene) => {
    const normalized = normalizeScene(next);
    if (JSON.stringify(normalized) === JSON.stringify(sceneRef.current)) return;
    sceneRef.current = normalized;
    setSceneState(normalized);
    schedule();
  }, [schedule]);

  useEffect(() => {
    mountedRef.current = true;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (statusRef.current === "pending" || statusRef.current === "saving" || statusRef.current === "error") {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      mountedRef.current = false;
      window.removeEventListener("beforeunload", onBeforeUnload);
      if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
      // Flush on in-app route changes too. Browser unloads are guarded above.
      void flush();
    };
  }, [flush]);

  return { title, setTitle, scene, setScene, status, flush, retry: () => void flush() };
}
