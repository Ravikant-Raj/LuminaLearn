import test from "node:test";
import assert from "node:assert/strict";
import {
  drawingCreateSchema,
  favoriteToggleSchema,
  noteCreateSchema,
  resourceCreateSchema,
  subjectCreateSchema,
  topicCreateSchema,
} from "../src/lib/validators/schemas.ts";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

test("subjectCreateSchema validates required title and hex color", () => {
  const ok = subjectCreateSchema.safeParse({
    title: "System Design",
    description: "Distributed systems notes",
    color: "#6366f1",
  });
  assert.equal(ok.success, true);

  const badColor = subjectCreateSchema.safeParse({
    title: "System Design",
    color: "blue",
  });
  assert.equal(badColor.success, false);
});

test("topicCreateSchema validates subject_id and status enum", () => {
  const ok = topicCreateSchema.safeParse({
    subject_id: VALID_UUID,
    title: "Load Balancing",
    status: "in_progress",
  });
  assert.equal(ok.success, true);

  const badStatus = topicCreateSchema.safeParse({
    subject_id: VALID_UUID,
    title: "Load Balancing",
    status: "invalid_status",
  });
  assert.equal(badStatus.success, false);
});

test("resourceCreateSchema requires either url or storage_path", () => {
  const missingBoth = resourceCreateSchema.safeParse({
    subject_id: VALID_UUID,
    title: "Missing source",
    resource_type: "website",
  });
  assert.equal(missingBoth.success, false);

  const withUrl = resourceCreateSchema.safeParse({
    subject_id: VALID_UUID,
    title: "React Docs",
    resource_type: "website",
    url: "https://react.dev",
  });
  assert.equal(withUrl.success, true);
});

test("note, drawing, and favorite schemas accept valid payloads", () => {
  assert.equal(
    noteCreateSchema.safeParse({ subject_id: VALID_UUID, title: "Hooks" }).success,
    true
  );
  assert.equal(
    drawingCreateSchema.safeParse({ subject_id: VALID_UUID, title: "Architecture" })
      .success,
    true
  );
  assert.equal(
    favoriteToggleSchema.safeParse({ entity_type: "topic", entity_id: VALID_UUID })
      .success,
    true
  );
});
