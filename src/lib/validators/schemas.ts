import { z } from "zod";

export const uuidSchema = z.string().uuid("Invalid identifier");

export const subjectCreateSchema = z.object({
  title: z.string().trim().min(1, "Subject title is required").max(120),
  description: z.string().trim().max(1000).optional().default(""),
  icon: z.string().trim().min(1).max(40).optional().default("book"),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a valid hex value")
    .optional()
    .default("#6366f1"),
});

export const subjectUpdateSchema = subjectCreateSchema.partial().extend({
  is_archived: z.boolean().optional(),
  sort_order: z.number().int().min(0).optional(),
});

export const topicStatusSchema = z.enum(["pending", "in_progress", "completed"]);

export const topicCreateSchema = z.object({
  subject_id: uuidSchema,
  parent_id: uuidSchema.nullable().optional().default(null),
  title: z.string().trim().min(1, "Topic title is required").max(160),
  description: z.string().trim().max(1000).optional().default(""),
  status: topicStatusSchema.optional().default("pending"),
  is_folder: z.boolean().optional().default(false),
  sort_order: z.number().int().min(0).optional().default(0),
});

export const topicUpdateSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(1000).optional(),
  parent_id: uuidSchema.nullable().optional(),
  status: topicStatusSchema.optional(),
  is_folder: z.boolean().optional(),
  sort_order: z.number().int().min(0).optional(),
});

export const noteCreateSchema = z.object({
  subject_id: uuidSchema,
  topic_id: uuidSchema.nullable().optional().default(null),
  title: z.string().trim().min(1, "Title is required").max(200).optional().default("Untitled Note"),
  content_json: z.record(z.string(), z.unknown()).optional(),
  content_text: z.string().optional().default(""),
});

export const noteUpdateSchema = z.object({
  title: z.string().trim().min(1, "Title cannot be empty").max(200).optional(),
  subject_id: uuidSchema.optional(),
  topic_id: uuidSchema.nullable().optional(),
  content_json: z.record(z.string(), z.unknown()).optional(),
  content_text: z.string().optional(),
  word_count: z.number().int().min(0).optional(),
  is_pinned: z.boolean().optional(),
});

export const drawingCreateSchema = z.object({
  subject_id: uuidSchema,
  topic_id: uuidSchema.nullable().optional().default(null),
  note_id: uuidSchema.nullable().optional().default(null),
  title: z.string().trim().min(1).max(200).optional().default("Untitled Drawing"),
  scene_data: z
    .object({
      elements: z.array(z.record(z.string(), z.unknown())).default([]),
      appState: z.record(z.string(), z.unknown()).default({}),
      files: z.record(z.string(), z.unknown()).default({}),
    })
    .optional(),
});

export const drawingUpdateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  subject_id: uuidSchema.optional(),
  topic_id: uuidSchema.nullable().optional(),
  scene_data: z
    .object({
      elements: z.array(z.record(z.string(), z.unknown())),
      appState: z.record(z.string(), z.unknown()),
      files: z.record(z.string(), z.unknown()).default({}),
    })
    .optional(),
  element_count: z.number().int().min(0).optional(),
});

export const resourceTypeSchema = z.enum([
  "website",
  "youtube",
  "pdf",
  "image",
  "screenshot",
  "other",
]);

export const resourceCreateSchema = z
  .object({
    subject_id: uuidSchema,
    topic_id: uuidSchema.nullable().optional().default(null),
    title: z.string().trim().min(1, "Title is required").max(200),
    description: z.string().trim().max(1000).optional().default(""),
    resource_type: resourceTypeSchema,
    url: z.string().trim().url("Must be a valid URL").nullable().optional().default(null),
    storage_path: z.string().trim().min(1).nullable().optional().default(null),
    file_name: z.string().trim().max(255).nullable().optional().default(null),
    file_size: z.number().int().nonnegative().nullable().optional().default(null),
    mime_type: z.string().trim().max(120).nullable().optional().default(null),
    metadata: z.record(z.string(), z.unknown()).optional().default({}),
  })
  .refine((val) => Boolean(val.url || val.storage_path), {
    message: "Either a URL or an uploaded file is required",
  });

export const favoriteToggleSchema = z.object({
  entity_type: z.enum(["subject", "topic", "note", "drawing", "resource"]),
  entity_id: uuidSchema,
});

export const progressUpdateSchema = z.object({
  last_subject_id: uuidSchema.nullable().optional(),
  last_topic_id: uuidSchema.nullable().optional(),
  last_note_id: uuidSchema.nullable().optional(),
  last_drawing_id: uuidSchema.nullable().optional(),
  last_status: topicStatusSchema.optional(),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().max(120).optional(),
  theme_preference: z.enum(["system", "light", "dark"]).optional(),
});

// ---------------------------------------------------------------------------
// Collaboration schemas (migration 002_collaboration_schema.sql)
// ---------------------------------------------------------------------------

export const permissionLevelSchema = z.enum(["viewer", "editor", "owner"]);

export const commentCreateSchema = z.object({
  content: z.string().trim().min(1, "Comment content is required").max(5000),
  parent_comment_id: uuidSchema.nullable().optional().default(null),
});

export const commentUpdateSchema = z.object({
  content: z.string().trim().min(1, "Comment content is required").max(5000).optional(),
  is_resolved: z.boolean().optional(),
});

export const sharePermissionSchema = z.enum(["viewer", "editor", "owner"]);

export const shareResourceTypeSchema = z.enum(["note", "drawing", "resource"]);

export const shareCreateSchema = z.object({
  resource_type: shareResourceTypeSchema,
  resource_id: uuidSchema,
  shared_with_user_id: uuidSchema.nullable().optional().default(null),
  shared_with_email: z.string().trim().email("Must be a valid email").nullable().optional().default(null),
  permission: sharePermissionSchema.optional().default("viewer"),
  expires_at: z.string().datetime({ offset: true }).nullable().optional().default(null),
}).refine(
  (val) => Boolean(val.shared_with_user_id || val.shared_with_email),
  { message: "Either a recipient user or an email is required" }
).refine(
  (val) => !(val.shared_with_user_id && val.shared_with_email),
  { message: "Provide either a recipient user or an email, not both" }
);

export const permissionResourceTypeSchema = z.enum(["note", "drawing", "resource", "subject", "topic"]);

export const permissionRoleSchema = z.enum(["viewer", "editor", "admin"]);

export const permissionGrantSchema = z.object({
  user_id: uuidSchema,
  resource_type: permissionResourceTypeSchema,
  resource_id: uuidSchema,
  role: permissionRoleSchema.default("viewer"),
});
