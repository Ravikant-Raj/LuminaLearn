export type NoteDocument = Record<string, unknown>;
export interface NoteInput { subject_id: string; topic_id: string | null; title: string; content_json: NoteDocument; }
export interface NotePatch { subject_id?: string; topic_id?: string | null; title?: string; content_json?: NoteDocument; is_pinned?: boolean; }
