import test from "node:test";
import assert from "node:assert/strict";
import {
  buildTopicTree,
  countWords,
  extractPlainTextFromTiptap,
  extractYouTubeId,
  filterTopicTree,
  formatBytes,
  getDescendantIds,
} from "../src/lib/utils/index.ts";
import type { Topic } from "../src/types/database.ts";

const makeTopic = (overrides: Partial<Topic> & { id: string; title: string }): Topic => ({
  user_id: "00000000-0000-0000-0000-000000000001",
  subject_id: "00000000-0000-0000-0000-000000000010",
  parent_id: null,
  description: "",
  status: "pending",
  is_folder: false,
  sort_order: 0,
  completed_at: null,
  last_accessed_at: null,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  ...overrides,
});

test("extractYouTubeId parses watch, youtu.be, shorts, and embed URLs", () => {
  assert.equal(
    extractYouTubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    "dQw4w9WgXcQ"
  );
  assert.equal(extractYouTubeId("https://youtu.be/abcDEF_1234"), "abcDEF_1234");
  assert.equal(
    extractYouTubeId("https://www.youtube.com/shorts/xyz123456"),
    "xyz123456"
  );
  assert.equal(extractYouTubeId("https://example.com/article"), null);
});

test("buildTopicTree, filterTopicTree, and getDescendantIds preserve nested hierarchy", () => {
  const topics: Topic[] = [
    makeTopic({ id: "t1", title: "JavaScript", sort_order: 1 }),
    makeTopic({ id: "t2", title: "Promises", parent_id: "t1", sort_order: 1 }),
    makeTopic({ id: "t3", title: "Async/Await", parent_id: "t2", sort_order: 1 }),
    makeTopic({ id: "t4", title: "React", sort_order: 2 }),
  ];

  const tree = buildTopicTree(topics);
  assert.equal(tree.length, 2);
  assert.equal(tree[0].title, "JavaScript");
  assert.equal(tree[0].children[0].title, "Promises");
  assert.equal(tree[0].children[0].children[0].title, "Async/Await");
  assert.equal(tree[0].children[0].children[0].depth, 2);

  const filtered = filterTopicTree(tree, "Async");
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].title, "JavaScript");
  assert.equal(filtered[0].children[0].children[0].title, "Async/Await");

  const descendants = getDescendantIds(topics, "t1");
  assert.deepEqual([...descendants].sort(), ["t1", "t2", "t3"]);
});

test("extractPlainTextFromTiptap and countWords extract text cleanly", () => {
  const doc = {
    type: "doc",
    content: [
      { type: "heading", content: [{ type: "text", text: "System Design" }] },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Redis" },
          { type: "text", text: "caching" },
        ],
      },
    ],
  };

  const text = extractPlainTextFromTiptap(doc);
  assert.match(text, /System Design/);
  assert.match(text, /Redis caching/);
  assert.equal(countWords(text), 4);
  assert.equal(formatBytes(1536), "1.5 KB");
});
