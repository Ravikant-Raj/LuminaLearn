export interface DrawingScene {
  elements: Array<Record<string, unknown>>;
  appState: Record<string, unknown>;
  files: Record<string, unknown>;
}
export interface Drawing {
  id: string;
  subject_id: string;
  topic_id: string | null;
  note_id: string | null;
  title: string;
  scene_data: DrawingScene;
  element_count: number;
  last_edited_at: string;
}
export interface DrawingSubject { id: string; title: string; color: string; }
export interface DrawingTopic { id: string; subject_id: string; title: string; parent_id: string | null; }
export interface DrawingNote { id: string; subject_id: string; topic_id: string | null; title: string; }
export interface DrawingsListData { drawings: Drawing[]; subjects: DrawingSubject[]; topics: DrawingTopic[]; notes: DrawingNote[]; favoriteIds: string[]; noteLinkingAvailable: boolean; }
export interface DrawingDetailData { drawing: Drawing; subject: DrawingSubject | null; topic: Pick<DrawingTopic, "id" | "subject_id" | "title"> | null; favorited: boolean; }
