"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { JSONContent } from "@tiptap/core";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import Color from "@tiptap/extension-color";
import { TextStyle } from "@tiptap/extension-text-style";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import { TableKit } from "@tiptap/extension-table";
import ImageExtension from "@tiptap/extension-image";
import LinkExtension from "@tiptap/extension-link";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Placeholder from "@tiptap/extension-placeholder";
import { common, createLowlight } from "lowlight";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Highlighter,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  CheckSquare,
  Code2,
  Quote,
  Table as TableIcon,
  Image as ImageIcon,
  Link2,
  Minus,
  Undo2,
  Redo2,
  CloudCheck,
  CloudOff,
  Loader2,
  Pin,
  Trash2,
  Plus,
  Star,
  PenTool,
} from "lucide-react";
import type { Drawing, Note } from "@/types/database";
import { cn, countWords, extractPlainTextFromTiptap } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/primitives";
import { NoteStudyPanel } from "./note-study-panel";

const lowlight = createLowlight(common);

type SaveState = "idle" | "saving" | "saved" | "error";

interface EditorProps {
  note: Note;
  userId: string;
  initialFavorited?: boolean;
  initialDrawings?: Drawing[];
  noteDrawingMigrationMissing?: boolean;
  onSaved?: (updated: Note) => void;
  onDeleted?: (noteId: string) => void;
}

function ToolbarBtn({
  active,
  onClick,
  title,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-lg transition cursor-pointer",
        active
          ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300"
          : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
      )}
    >
      {children}
    </button>
  );
}

export function TiptapNoteEditor(props: EditorProps) {
  return <TiptapNoteEditorInner key={props.note.id} {...props} />;
}

function TiptapNoteEditorInner({
  note,
  userId,
  initialFavorited = false,
  initialDrawings = [],
  noteDrawingMigrationMissing = false,
  onSaved,
  onDeleted,
}: EditorProps) {
  const { toast } = useToast();
  const [title, setTitle] = useState(note.title);
  const [isPinned, setIsPinned] = useState(note.is_pinned);
  const [favorited, setFavorited] = useState(initialFavorited);
  const [linkedDrawings, setLinkedDrawings] = useState(initialDrawings);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [lastSavedAt, setLastSavedAt] = useState<string>(note.last_edited_at);
  const [wordCount, setWordCount] = useState<number>(note.word_count);
  const [noteText, setNoteText] = useState(note.content_text);
  const [textColor, setTextColor] = useState("#4338ca");
  const [highlightColor, setHighlightColor] = useState("#fde047");
  const [drawingHref, setDrawingHref] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);

  const pendingPayloadRef = useRef<{
    title: string;
    content_json: Record<string, unknown>;
    content_text: string;
    word_count: number;
  } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveInFlightRef = useRef<Promise<void> | null>(null);

  const flushSave = useCallback(
    async (overridePayload?: {
      title: string;
      content_json: Record<string, unknown>;
      content_text: string;
      word_count: number;
    }) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      if (saveInFlightRef.current) {
        await saveInFlightRef.current;
        return;
      }

      let payload = overridePayload ?? pendingPayloadRef.current;
      if (!payload) return;

      while (payload) {
        pendingPayloadRef.current = null;
        setSaveState("saving");
        setErrorMsg(null);

        const currentPayload = payload;
        const saveRequest = (async () => {
        try {
        const res = await fetch(`/api/notes/${note.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(currentPayload),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Autosave failed");
        }
        setSaveState(pendingPayloadRef.current ? "saving" : "saved");
        setLastSavedAt(data.note.last_edited_at);
        onSaved?.(data.note);
        } catch (err) {
        if (!pendingPayloadRef.current) pendingPayloadRef.current = currentPayload;
        setSaveState("error");
        setErrorMsg(err instanceof Error ? err.message : "Network error while saving");
        }
        })();

        saveInFlightRef.current = saveRequest;
        await saveRequest;
        saveInFlightRef.current = null;

        const latestPayload = pendingPayloadRef.current;
        if (latestPayload && latestPayload !== currentPayload) {
          payload = latestPayload;
        } else {
          payload = null;
        }
      }
    },
    [note.id, onSaved]
  );

  const scheduleAutosave = useCallback(
    (nextTitle: string, json: Record<string, unknown>) => {
      const plain = extractPlainTextFromTiptap(json);
      const words = countWords(plain);
      setWordCount(words);
      setNoteText(plain);

      pendingPayloadRef.current = {
        title: nextTitle.trim() || "Untitled Note",
        content_json: json,
        content_text: plain,
        word_count: words,
      };
      setSaveState("saving");

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        void flushSave();
      }, 850);
    },
    [flushSave]
  );

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        codeBlock: false,
        link: false,
        underline: false,
      }),
      Underline,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      TableKit.configure({
        table: { resizable: true },
      }),
      ImageExtension.configure({
        inline: false,
        allowBase64: true,
      }),
      LinkExtension.configure({
        openOnClick: false,
        autolink: true,
      }),
      CodeBlockLowlight.configure({
        lowlight,
      }),
      Placeholder.configure({
        placeholder:
          "Start writing your notes, code snippets, tables, or checklists...",
      }),
    ],
    content: note.content_json,
    editorProps: {
      attributes: {
        class: "tiptap-editor",
      },
    },
    onUpdate: ({ editor: ed }) => {
      const json = ed.getJSON() as Record<string, unknown>;
      scheduleAutosave(title, json);
    },
  });

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (pendingPayloadRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (noteDrawingMigrationMissing) return;
    const refreshLinkedDrawings = async () => {
      try {
        const response = await fetch(`/api/drawings?noteId=${note.id}`, { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        setLinkedDrawings(data.drawings ?? []);
      } catch {
        // Keep the last known drawings visible when the network is unavailable.
      }
    };
    window.addEventListener("focus", refreshLinkedDrawings);
    return () => window.removeEventListener("focus", refreshLinkedDrawings);
  }, [note.id, noteDrawingMigrationMissing]);

  function handleTitleChange(val: string) {
    setTitle(val);
    if (editor) {
      scheduleAutosave(val, editor.getJSON() as Record<string, unknown>);
    }
  }

  async function handleTogglePin() {
    const nextPinned = !isPinned;
    setIsPinned(nextPinned);
    try {
      const res = await fetch(`/api/notes/${note.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_pinned: nextPinned }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onSaved?.(data.note);
    } catch {
      setIsPinned(!nextPinned);
      toast({ title: "Could not update pin state", variant: "error" });
    }
  }

  async function handleToggleFavorite() {
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entity_type: "note", entity_id: note.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setFavorited(Boolean(data.favorited));
    } catch {
      toast({ title: "Could not update favorite", variant: "error" });
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete note "${title || "Untitled Note"}"?`)) return;
    try {
      const res = await fetch(`/api/notes/${note.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete note");
      toast({ title: "Note deleted", variant: "info" });
      onDeleted?.(note.id);
    } catch (err) {
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Could not delete note",
        variant: "error",
      });
    }
  }

  function handleApplyLink(e: React.FormEvent) {
    e.preventDefault();
    if (!editor) return;
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().unsetLink().run();
    } else {
      editor.chain().focus().extendMarkRange("link").setLink({ href: trimmed }).run();
    }
    setLinkModalOpen(false);
    setLinkUrl("");
  }

  function insertTopicLink(topic: { id: string; subject_id: string; title: string }) {
    editor?.chain().focus().insertContent({
      type: "text",
      text: topic.title,
      marks: [{ type: "link", attrs: { href: `/learning/${topic.subject_id}/${topic.id}` } }],
    }).run();
  }

  function insertTextFromResearch(text: string) {
    const inline = (raw: string): JSONContent[] => {
      const result: JSONContent[] = [];
      const tokens = raw.split(/(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*)/g).filter(Boolean);
      for (const token of tokens) {
        const strong = token.startsWith("**") || token.startsWith("__");
        const italic = !strong && token.startsWith("*") && token.endsWith("*");
        const code = token.startsWith("`") && token.endsWith("`");
        result.push({
          type: "text",
          text: strong || italic || code ? token.slice(strong ? 2 : 1, strong ? -2 : -1) : token,
          ...(strong || italic || code
            ? { marks: [{ type: strong ? "bold" : italic ? "italic" : "code" }] }
            : {}),
        });
      }
      return result;
    };

    const lines = text.replace(/\r/g, "").split("\n");
    const nodes: JSONContent[] = [];
    let index = 0;
    while (index < lines.length) {
      const line = lines[index].trim();
      if (!line) { index += 1; continue; }

      if (line.startsWith("```")) {
        const language = line.slice(3).trim() || null;
        const code: string[] = [];
        index += 1;
        while (index < lines.length && !lines[index].trim().startsWith("```")) code.push(lines[index++]);
        if (index < lines.length) index += 1;
        nodes.push({ type: "codeBlock", attrs: { language }, content: [{ type: "text", text: code.join("\n") }] });
        continue;
      }

      const heading = line.match(/^(#{1,3})\s+(.+)$/);
      if (heading) {
        nodes.push({ type: "heading", attrs: { level: heading[1].length }, content: inline(heading[2]) });
        index += 1;
        continue;
      }

      const listMatch = line.match(/^([-*+]\s+|\d+[.)]\s+)(.+)$/);
      if (listMatch) {
        const ordered = /^\d/.test(listMatch[1]);
        const items: JSONContent[] = [];
        while (index < lines.length) {
          const match = lines[index].trim().match(/^([-*+]\s+|\d+[.)]\s+)(.+)$/);
          if (!match || /^\d/.test(match[1]) !== ordered) {
            if (!lines[index].trim()) {
              let next = index;
              while (next < lines.length && !lines[next].trim()) next += 1;
              const upcoming = lines[next]?.trim() ?? "";
              if (/^([-*+]\s+|\d+[.)]\s+)/.test(upcoming)) { index = next; continue; }
            }
            break;
          }
          const itemParts = [match[2]];
          index += 1;
          while (index < lines.length && lines[index].trim() && !/^([-*+]\s+|\d+[.)]\s+|#{1,3}\s|```)/.test(lines[index].trim())) itemParts.push(lines[index++].trim());
          items.push({
            type: "listItem",
            content: itemParts.map((part) => ({ type: "paragraph", content: inline(part) })),
          });
          while (index < lines.length && !lines[index].trim()) index += 1;
        }
        nodes.push({ type: ordered ? "orderedList" : "bulletList", content: items });
        continue;
      }

      if (line.startsWith(">")) {
        nodes.push({ type: "blockquote", content: [{ type: "paragraph", content: inline(line.replace(/^>\s?/, "")) }] });
        index += 1;
        continue;
      }
      if (/^([-*_])\1\1+$/.test(line.replace(/\s/g, ""))) {
        nodes.push({ type: "horizontalRule" });
        index += 1;
        continue;
      }

      const paragraph = [line];
      index += 1;
      while (index < lines.length && lines[index].trim() && !/^(#{1,3}\s|[-*+]\s|\d+[.)]\s|>|```)/.test(lines[index].trim())) paragraph.push(lines[index++].trim());
      nodes.push({ type: "paragraph", content: inline(paragraph.join(" ")) });
    }

    if (nodes.length > 0) {
      editor?.chain().focus().insertContent(nodes).run();
      void flushSave();
    }
  }

  async function handleCreateDrawing() {
    if (noteDrawingMigrationMissing) {
      toast({
        title: "Database update required",
        description: "Run migration 003_note_drawings.sql in Supabase to attach drawings to notes.",
        variant: "error",
      });
      return;
    }
    try {
      const response = await fetch("/api/drawings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject_id: note.subject_id,
          topic_id: note.topic_id,
          note_id: note.id,
          title: `${title.trim() || "Untitled Note"} — Drawing ${linkedDrawings.length + 1}`,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create drawing");
      setLinkedDrawings((current) => [...current, data.drawing]);
      setDrawingHref(`/drawings/${data.drawing.id}`);
      editor?.chain().focus().insertContent({
        type: "text",
        text: `Open drawing: ${data.drawing.title}`,
        marks: [{ type: "link", attrs: { href: `/drawings/${data.drawing.id}` } }],
      }).run();
      toast({ title: "Drawing added to this note", variant: "success" });
    } catch (err) {
      toast({
        title: "Could not create drawing",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    }
  }

  function handleInsertImageUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!editor || !imageUrl.trim()) return;
    editor.chain().focus().setImage({ src: imageUrl.trim() }).run();
    setImageModalOpen(false);
    setImageUrl("");
  }

  async function handleUploadImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    setUploadingImage(true);
    try {
      const supabase = createClient();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${userId}/${note.id}/${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage
        .from("note-assets")
        .upload(path, file, { upsert: false });

      if (uploadError) throw uploadError;

      const { data: signed, error: signErr } = await supabase.storage
        .from("note-assets")
        .createSignedUrl(path, 60 * 60 * 24 * 30);

      if (signErr || !signed?.signedUrl) {
        throw signErr || new Error("Could not generate image URL");
      }

      editor.chain().focus().setImage({ src: signed.signedUrl, alt: file.name }).run();
      setImageModalOpen(false);
      toast({ title: "Image uploaded", variant: "success" });
    } catch (err) {
      toast({
        title: "Upload failed",
        description: err instanceof Error ? err.message : "Could not upload image",
        variant: "error",
      });
    } finally {
      setUploadingImage(false);
    }
  }

  if (!editor) {
    return (
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13151b] p-8 text-center text-sm text-zinc-500">
        Loading editor...
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/90 bg-white dark:bg-[#13151b] shadow-xs overflow-hidden">
      {/* Top Status & Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 dark:border-zinc-800 px-4 sm:px-6 py-3 bg-zinc-50/70 dark:bg-zinc-900/40">
        <div className="flex items-center gap-3 text-xs">
          {saveState === "saving" && (
            <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Saving...
            </span>
          )}
          {saveState === "saved" && (
            <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
              <CloudCheck className="h-3.5 w-3.5" />
              Saved{" "}
              {new Date(lastSavedAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          )}
          {saveState === "error" && (
            <button
              type="button"
              onClick={() => void flushSave()}
              className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-medium hover:underline cursor-pointer"
            >
              <CloudOff className="h-3.5 w-3.5" />
              {errorMsg || "Error saving"} · Retry
            </button>
          )}
          <span className="text-zinc-400">·</span>
          <span className="text-zinc-500 dark:text-zinc-400">{wordCount} words</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleFavorite}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 cursor-pointer"
            title="Favorite note"
          >
            <Star className={cn("h-4 w-4", favorited && "fill-amber-400 text-amber-400")} />
          </button>
          <button
            type="button"
            onClick={handleTogglePin}
            className={cn(
              "rounded-lg p-1.5 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 cursor-pointer",
              isPinned ? "text-indigo-600 dark:text-indigo-400" : "text-zinc-500"
            )}
            title={isPinned ? "Unpin note" : "Pin note"}
          >
            <Pin className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => void handleCreateDrawing()}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/10"
            title="Create an Excalidraw drawing linked to this note"
          >
            <PenTool className="h-3.5 w-3.5" /> Drawing
          </button>
          {drawingHref && (
            <a
              href={drawingHref}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg px-2 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-200/60 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Open drawing
            </a>
          )}
          {onDeleted && (
            <button
              type="button"
              onClick={handleDelete}
              className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 cursor-pointer"
              title="Delete note"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-zinc-200/80 dark:border-zinc-800 px-3 sm:px-5 py-2 bg-white dark:bg-[#13151b] sticky top-14 z-10">
        <ToolbarBtn
          title="Heading 1"
          active={editor.isActive("heading", { level: 1 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          <Heading1 className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Heading 2"
          active={editor.isActive("heading", { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Heading 3"
          active={editor.isActive("heading", { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 className="h-4 w-4" />
        </ToolbarBtn>

        <div className="mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-800" />

        <ToolbarBtn
          title="Bold"
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Italic"
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Underline"
          active={editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Highlight"
          active={editor.isActive("highlight")}
          onClick={() => editor.chain().focus().toggleHighlight().run()}
        >
          <Highlighter className="h-4 w-4" />
        </ToolbarBtn>
        <label className="inline-flex h-8 items-center gap-1 rounded-lg px-1.5 text-[10px] text-zinc-500" title="Selected text color">
          Text
          <input
            aria-label="Text color"
            type="color"
            value={textColor}
            onChange={(event) => {
              const color = event.target.value;
              setTextColor(color);
              editor.chain().focus().setColor(color).run();
            }}
            className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
          />
        </label>
        <label className="inline-flex h-8 items-center gap-1 rounded-lg px-1.5 text-[10px] text-zinc-500" title="Selected highlight color">
          Mark
          <input
            aria-label="Highlight color"
            type="color"
            value={highlightColor}
            onChange={(event) => {
              const color = event.target.value;
              setHighlightColor(color);
              editor.chain().focus().setHighlight({ color }).run();
            }}
            className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
          />
        </label>

        <div className="mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-800" />

        <ToolbarBtn
          title="Bullet List"
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Numbered List"
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Checklist"
          active={editor.isActive("taskList")}
          onClick={() => editor.chain().focus().toggleTaskList().run()}
        >
          <CheckSquare className="h-4 w-4" />
        </ToolbarBtn>

        <div className="mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-800" />

        <ToolbarBtn
          title="Code Block"
          active={editor.isActive("codeBlock")}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        >
          <Code2 className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Quote Section"
          active={editor.isActive("blockquote")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Section Divider"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        >
          <Minus className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Insert Table"
          active={editor.isActive("table")}
          onClick={() =>
            editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
        >
          <TableIcon className="h-4 w-4" />
        </ToolbarBtn>
        {editor.isActive("table") && (
          <div className="flex items-center gap-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => editor.chain().focus().addRowAfter().run()}
              className="px-1.5 py-0.5 hover:text-indigo-600 cursor-pointer"
            >
              +Row
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().addColumnAfter().run()}
              className="px-1.5 py-0.5 hover:text-indigo-600 cursor-pointer"
            >
              +Col
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().deleteTable().run()}
              className="px-1.5 py-0.5 text-rose-500 cursor-pointer"
            >
              Del
            </button>
          </div>
        )}

        <ToolbarBtn
          title="Add Hyperlink"
          active={editor.isActive("link")}
          onClick={() => {
            setLinkUrl(editor.getAttributes("link").href ?? "");
            setLinkModalOpen(true);
          }}
        >
          <Link2 className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn title="Insert Image" onClick={() => setImageModalOpen(true)}>
          <ImageIcon className="h-4 w-4" />
        </ToolbarBtn>

        <div className="mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-800" />

        <ToolbarBtn title="Undo" onClick={() => editor.chain().focus().undo().run()}>
          <Undo2 className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn title="Redo" onClick={() => editor.chain().focus().redo().run()}>
          <Redo2 className="h-4 w-4" />
        </ToolbarBtn>
      </div>

      {/* Document and note-specific study tools */}
      <div className="grid gap-5 p-4 sm:p-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 px-1 py-2 sm:px-4 sm:py-4">
        {noteDrawingMigrationMissing && (
          <div role="status" className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <strong className="block">Drawing links need a database update</strong>
            <span className="mt-1 block">Run <code>supabase/migrations/003_note_drawings.sql</code> in your Supabase SQL Editor, then reload this note.</span>
          </div>
        )}
        <input
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder="Untitled Note"
          className="mb-4 w-full bg-transparent text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-300 dark:placeholder:text-zinc-700 focus:outline-none"
        />
        <EditorContent editor={editor} />
        {linkedDrawings.length > 0 && (
          <section className="mt-7 border-t border-zinc-200 pt-5 dark:border-zinc-800" aria-labelledby="note-drawings-title">
            <h2 id="note-drawings-title" className="mb-3 text-sm font-semibold">Drawings in this note</h2>
            <div className="space-y-3">
              {linkedDrawings.map((drawing, index) => (
                <a
                  key={drawing.id}
                  href={`/drawings/${drawing.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 transition hover:border-indigo-300 hover:bg-indigo-50/60 dark:border-zinc-800 dark:bg-zinc-900/50 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/5"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">{index + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">Drawing {index + 1}: {drawing.title}</span>
                    <span className="mt-0.5 block text-xs text-zinc-500">{drawing.element_count} canvas elements · Open editable drawing</span>
                  </span>
                  <PenTool className="h-4 w-4 shrink-0 text-indigo-500" />
                </a>
              ))}
            </div>
          </section>
        )}
      </div>
      <div className="xl:sticky xl:top-28 xl:self-start">
        <NoteStudyPanel
          noteTitle={title}
          noteText={noteText}
          onInsertTopic={insertTopicLink}
          onInsertText={insertTextFromResearch}
        />
      </div>
      </div>

      {/* Link Modal */}
      <Modal
        open={linkModalOpen}
        onClose={() => setLinkModalOpen(false)}
        title="Insert Hyperlink"
      >
        <form onSubmit={handleApplyLink} className="space-y-4">
          <Input
            type="url"
            autoFocus
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setLinkModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Apply Link</Button>
          </div>
        </form>
      </Modal>

      {/* Image Modal */}
      <Modal
        open={imageModalOpen}
        onClose={() => setImageModalOpen(false)}
        title="Insert Image"
        description="Upload an image to secure cloud storage or paste an external image URL."
      >
        <div className="space-y-5">
          <div>
            <label className="mb-2 block text-xs font-medium">Upload Image File</label>
            <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 px-4 py-5 text-sm text-zinc-600 dark:text-zinc-400 hover:border-indigo-500 cursor-pointer transition">
              <Plus className="h-4 w-4" />
              <span>{uploadingImage ? "Uploading..." : "Choose PNG, JPG, GIF, or WebP"}</span>
              <input
                type="file"
                accept="image/*"
                disabled={uploadingImage}
                onChange={handleUploadImageFile}
                className="hidden"
              />
            </label>
          </div>

          <form
            onSubmit={handleInsertImageUrl}
            className="space-y-3 border-t border-zinc-200 dark:border-zinc-800 pt-4"
          >
            <label className="block text-xs font-medium">Or paste image URL</label>
            <Input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setImageModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!imageUrl.trim()}>
                Insert Image
              </Button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
}
