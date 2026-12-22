import { Excalidraw } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import type { DrawingScene } from "./drawings.types";

export function DrawingCanvas({ drawingId, scene, dark, onSceneChange }: { drawingId: string; scene: DrawingScene; dark: boolean; onSceneChange: (scene: DrawingScene) => void }) {
  return <div className="drawing-canvas"><Excalidraw key={drawingId} theme={dark ? "dark" : "light"} initialData={{ elements: scene.elements as never, appState: scene.appState as never, files: scene.files as never }} onChange={(elements, appState, files) => onSceneChange({ elements: elements as unknown as Array<Record<string, unknown>>, appState: appState as unknown as Record<string, unknown>, files: files as unknown as Record<string, unknown> })} /></div>;
}
