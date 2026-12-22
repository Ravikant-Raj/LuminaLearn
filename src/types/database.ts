export type ThemePreference = "system" | "light" | "dark";
export type TopicStatus = "pending" | "in_progress" | "completed";
export type ResourceType = "website" | "youtube" | "pdf" | "image" | "screenshot" | "other";
export type FavoriteEntityType = "subject" | "topic" | "note" | "drawing" | "resource";

export interface Profile {
  id: string;
  email: string | null;
  full_name: string;
  avatar_url: string | null;
  theme_preference: ThemePreference;
  created_at: string;
  updated_at: string;
}

export interface Subject {
  id: string;
  user_id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  sort_order: number;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Topic {
  id: string;
  user_id: string;
  subject_id: string;
  parent_id: string | null;
  title: string;
  description: string;
  status: TopicStatus;
  is_folder: boolean;
  sort_order: number;
  completed_at: string | null;
  last_accessed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TopicNode extends Topic {
  children: TopicNode[];
  depth: number;
}

export interface TiptapDocument {
  type: "doc";
  content?: Array<Record<string, unknown>>;
}

export interface Note {
  id: string;
  user_id: string;
  subject_id: string;
  topic_id: string | null;
  title: string;
  content_json: TiptapDocument;
  content_text: string;
  word_count: number;
  is_pinned: boolean;
  last_edited_at: string;
  created_at: string;
  updated_at: string;
}

export interface ExcalidrawSceneData {
  elements: Array<Record<string, unknown>>;
  appState: Record<string, unknown>;
  files: Record<string, unknown>;
}

export interface Drawing {
  id: string;
  user_id: string;
  subject_id: string;
  topic_id: string | null;
  note_id: string | null;
  title: string;
  scene_data: ExcalidrawSceneData;
  element_count: number;
  last_edited_at: string;
  created_at: string;
  updated_at: string;
}

export interface Resource {
  id: string;
  user_id: string;
  subject_id: string;
  topic_id: string | null;
  title: string;
  description: string;
  resource_type: ResourceType;
  url: string | null;
  storage_path: string | null;
  file_name: string | null;
  file_size: number | null;
  mime_type: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  signed_url?: string | null;
}

export interface LearningProgress {
  id: string;
  user_id: string;
  last_subject_id: string | null;
  last_topic_id: string | null;
  last_note_id: string | null;
  last_drawing_id: string | null;
  last_visited_at: string;
  last_status: TopicStatus;
  updated_at: string;
}

export interface Favorite {
  id: string;
  user_id: string;
  entity_type: FavoriteEntityType;
  subject_id: string | null;
  topic_id: string | null;
  note_id: string | null;
  drawing_id: string | null;
  resource_id: string | null;
  created_at: string;
}

export interface SearchResultItem {
  id: string;
  entity_type: FavoriteEntityType;
  title: string;
  subtitle: string;
  href: string;
  updated_at: string;
}
