export type TopicStatus = "pending" | "in_progress" | "completed";

export interface SubjectInput {
  title: string;
  description: string;
  color: string;
}

export interface TopicInput {
  subject_id: string;
  parent_id: string | null;
  title: string;
  description: string;
  status: TopicStatus;
  is_folder: boolean;
}

export interface TopicPatch {
  parent_id?: string | null;
  title?: string;
  description?: string;
  status?: TopicStatus;
  is_folder?: boolean;
}
