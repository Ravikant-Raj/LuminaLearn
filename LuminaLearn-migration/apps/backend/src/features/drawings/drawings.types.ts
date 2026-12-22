export interface SceneData {
  elements: Array<Record<string, unknown>>;
  appState: Record<string, unknown>;
  files: Record<string, unknown>;
}
export interface DrawingInput { subject_id: string; topic_id: string | null; note_id: string | null; title: string; scene_data: SceneData; }
export interface DrawingPatch { title?: string; subject_id?: string; topic_id?: string | null; note_id?: string | null; scene_data?: SceneData; }
