import type { JSONContent } from "@tiptap/core";

export interface Note {
  id: string;
  subject_id: string;
  topic_id: string | null;
  title: string;
  content_json: JSONContent;
  content_text: string;
  word_count: number;
  is_pinned: boolean;
  last_edited_at: string;
}
export interface NoteSubject { id: string; title: string; color: string; }
export interface NoteTopic { id: string; subject_id: string; title: string; parent_id: string | null; }
export interface NotesListData { notes: Note[]; subjects: NoteSubject[]; topics: NoteTopic[]; favoriteIds: string[]; }
export interface NoteDetailData { note: Note; subject: NoteSubject | null; topic: Pick<NoteTopic, "id" | "subject_id" | "title"> | null; favorited: boolean; }
