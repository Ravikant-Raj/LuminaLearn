export type TopicStatus = "pending" | "in_progress" | "completed";

export interface Subject {
  id: string;
  title: string;
  description: string;
  color: string;
  icon: string;
  created_at: string;
  updated_at: string;
}

export interface Topic {
  id: string;
  subject_id: string;
  parent_id: string | null;
  title: string;
  description: string;
  status: TopicStatus;
  is_folder: boolean;
  sort_order: number;
  updated_at: string;
}

export interface SubjectListResponse {
  subjects: Subject[];
  topicCounts: Record<string, { total: number; completed: number }>;
  favoriteIds: string[];
}

export interface SubjectWorkspace {
  subject: Subject;
  topics: Topic[];
  favoriteTopicIds: string[];
  stats: { notes: number; drawings: number; resources: number };
}
