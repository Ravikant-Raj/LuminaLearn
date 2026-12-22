import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import Color from "@tiptap/extension-color";
import { TextStyle } from "@tiptap/extension-text-style";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import { TableKit } from "@tiptap/extension-table";
import Image from "@tiptap/extension-image";
import LinkExtension from "@tiptap/extension-link";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Placeholder from "@tiptap/extension-placeholder";
import { createLowlight } from "lowlight";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import python from "highlight.js/lib/languages/python";
import json from "highlight.js/lib/languages/json";
import bash from "highlight.js/lib/languages/bash";
import sql from "highlight.js/lib/languages/sql";
import { ArrowLeft, CloudCheck, CloudOff, LoaderCircle, PenTool, Pin, Save, Sparkles, Star, Trash2, X } from "lucide-react";
import { notesApi } from "./notes.api";
import { drawingsApi } from "../drawings/drawings.api";
import { NoteEditorToolbar } from "./NoteEditorToolbar";
import { useNoteAutosave } from "./useNoteAutosave";
import type { Note, NoteDetailData } from "./notes.types";
import "./NoteDrawing.css";

const lowlight = createLowlight();
lowlight.register({ javascript, typescript, python, json, bash, sql });
lowlight.registerAlias({ javascript: ["js", "jsx"], typescript: ["ts", "tsx"] });
const EMPTY_CONTENT = { type: "doc", content: [{ type: "paragraph" }] };

export function NoteEditorPage({ noteId }: { noteId: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState<NoteDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [title, setTitle] = useState("");
  const [pinned, setPinned] = useState(false);
  const [favorited, setFavorited] = useState(false);
  const [wordCount, setWordCount] = useState(0);
  const [pendingTitle, setPendingTitle] = useState("");
  const [removeBusy, setRemoveBusy] = useState(false);
  const [drawingDialog, setDrawingDialog] = useState(false);
  const [drawingTitle, setDrawingTitle] = useState("");
  const [drawingBusy, setDrawingBusy] = useState(false);
  const [drawingError, setDrawingError] = useState("");
  const appliedDrawingPreview = useRef("");
  const pendingDrawingPreview = useRef<string | null>(null);
  const titleRef = useRef("");
  const saveNoteState = useCallback((note: Note) => {
    setTitle(note.title); titleRef.current = note.title; setPinned(note.is_pinned); setWordCount(note.word_count);
    setData((current) => current ? { ...current, note } : current);
  }, []);
  const { state: saveState, error: saveError, schedule, flush } = useNoteAutosave(noteId, saveNoteState);

  useEffect(() => {
    let active = true;
    setLoading(true); setLoadError("");
    void notesApi.get(noteId).then((result) => {
      if (!active) return;
      setData(result); setTitle(result.note.title); titleRef.current = result.note.title; setPinned(result.note.is_pinned); setFavorited(result.favorited); setWordCount(result.note.word_count);
    }).catch((error: unknown) => { if (active) setLoadError(error instanceof Error ? error.message : "Could not open note."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [noteId]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ codeBlock: false, link: false, underline: false }),
      Underline,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      TableKit.configure({ table: { resizable: true } }),
      Image.configure({ inline: false, allowBase64: true }),
      LinkExtension.configure({ openOnClick: false, autolink: true, linkOnPaste: true }),
      CodeBlockLowlight.configure({ lowlight }),
      Placeholder.configure({ placeholder: "Start writing your notes, code snippets, tables, or checklists…" }),
    ],
    content: data?.note.content_json ?? EMPTY_CONTENT,
    editorProps: {
      attributes: { class: "tiptap-editor" },
      handleDOMEvents: {
        click: (_view, event) => {
          if (!(event.target instanceof Element)) return false;
          const href = event.target.closest<HTMLAnchorElement>('a[href^="/drawings/"]')?.getAttribute("href");
          if (!href) return false;
          event.preventDefault();
          const drawingUrl = new URL(href, window.location.origin);
          if (!drawingUrl.searchParams.has("returnTo")) drawingUrl.searchParams.set("returnTo", `/notes/${noteId}`);
          navigate(`${drawingUrl.pathname}${drawingUrl.search}`, { state: { returnTo: `/notes/${noteId}` } });
          return true;
        },
      },
    },
    onUpdate: ({ editor: current }) => {
      schedule({ title: titleRef.current.trim() || "Untitled Note", content_json: current.getJSON() });
      const plain = current.getText({ blockSeparator: " " });
      setWordCount(plain.trim() ? plain.trim().split(/\s+/u).length : 0);
    },
  }, [data?.note.id]);

  useEffect(() => {
    const state = location.state as { drawingPreviewToken?: unknown } | null;
    const previewToken = typeof state?.drawingPreviewToken === "string" ? state.drawingPreviewToken : new URLSearchParams(location.search).get("drawingPreview");
    if (!editor || !data || !previewToken || !/^[0-9a-f-]{36}$/i.test(previewToken) || appliedDrawingPreview.current === previewToken) return;
    let preview: { id?: unknown; title?: unknown; dataUrl?: unknown };
    try { preview = JSON.parse(sessionStorage.getItem(`lumina-drawing-preview:${previewToken}`) ?? "null") as typeof preview; }
    catch { setDrawingError("The drawing preview could not be read. Reopen the canvas and save it to the note again."); return; }
    if (!preview || typeof preview.id !== "string" || !/^[0-9a-f-]{36}$/i.test(preview.id) || typeof preview.dataUrl !== "string" || !preview.dataUrl.startsWith("data:image/png;base64,")) return;
    appliedDrawingPreview.current = previewToken;
    pendingDrawingPreview.current = previewToken;
    const previewId = preview.id;
    const titleText = typeof preview.title === "string" && preview.title.trim() ? preview.title.trim() : "Drawing";
    const dataUrl = preview.dataUrl;
    const card = {
      type: "blockquote",
      content: [
        { type: "paragraph", content: [{ type: "text", text: titleText, marks: [{ type: "bold" }] }] },
        { type: "image", attrs: { src: dataUrl, alt: titleText, title: titleText } },
        { type: "paragraph", content: [{ type: "text", text: "Open editable canvas", marks: [{ type: "link", attrs: { href: `/drawings/${previewId}?returnTo=${encodeURIComponent(`/notes/${noteId}`)}` } }] }] },
      ],
    };
    let placeholder: { from: number; to: number } | null = null;
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name !== "blockquote") return;
      let matchesDrawing = false;
      node.descendants((child) => {
        if (child.type.name === "text" && child.marks.some((mark) => mark.type.name === "link" && typeof mark.attrs.href === "string" && mark.attrs.href.startsWith(`/drawings/${previewId}`))) matchesDrawing = true;
      });
      if (matchesDrawing) { placeholder = { from: pos, to: pos + node.nodeSize }; return false; }
    });
    const insert = editor.chain().focus();
    if (placeholder) insert.insertContentAt(placeholder, card);
    else insert.insertContentAt(editor.state.doc.content.size, card);
    insert.run();
    void flush().then((saved) => {
      if (saved) {
        sessionStorage.removeItem(`lumina-drawing-preview:${previewToken}`);
        pendingDrawingPreview.current = null;
        navigate(location.pathname, { replace: true, state: null });
      }
      else setDrawingError("The drawing preview is in the note but could not be saved yet. Use Retry save.");
    });
  }, [data, editor, flush, location.pathname, location.search, location.state, navigate]);

  const handleTitleChange = (value: string) => {
    setTitle(value); titleRef.current = value;
    if (editor) schedule({ title: value.trim() || "Untitled Note", content_json: editor.getJSON() });
  };

  async function retrySave() {
    setLoadError("");
    const saved = await flush();
    const previewToken = pendingDrawingPreview.current;
    if (saved && previewToken) {
      sessionStorage.removeItem(`lumina-drawing-preview:${previewToken}`);
      pendingDrawingPreview.current = null;
      navigate(location.pathname, { replace: true, state: null });
    }
  }

  async function createDrawingInNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || !data || drawingBusy) return;
    setDrawingBusy(true); setDrawingError("");
    const cleanTitle = drawingTitle.trim() || `${title.trim() || "Untitled Note"} — Drawing`;
    try {
      if (!await flush()) throw new Error("Save the current note changes before creating a drawing, then try again.");
      let drawing;
      try {
        drawing = await drawingsApi.create({ subject_id: data.note.subject_id, topic_id: data.note.topic_id, note_id: noteId, title: cleanTitle });
      } catch (error) {
        if (!(error instanceof Error) || !error.message.includes("migration 003_note_drawings.sql")) throw error;
        drawing = await drawingsApi.create({ subject_id: data.note.subject_id, topic_id: data.note.topic_id, title: cleanTitle });
      }
      const returnTo = `/notes/${noteId}`;
      const drawingHref = `/drawings/${drawing.id}?returnTo=${encodeURIComponent(returnTo)}`;
      const inserted = editor.chain().focus().insertContent({
        type: "blockquote",
        content: [
          { type: "paragraph", content: [{ type: "text", text: `Drawing: ${drawing.title}`, marks: [{ type: "bold" }] }] },
          { type: "paragraph", content: [{ type: "text", text: "Open editable drawing canvas", marks: [{ type: "link", attrs: { href: drawingHref } }] }] },
        ],
      }).run();
      if (!inserted) throw new Error("Could not add the drawing card to this note. Please try again.");
      if (!await flush()) throw new Error("The drawing was created, but its link could not be saved in this note. Use Retry save, then try again.");
      setDrawingDialog(false); setDrawingTitle("");
      navigate(drawingHref, { state: { returnTo } });
    } catch (error) {
      setDrawingError(error instanceof Error ? error.message : "Could not create the drawing.");
    } finally { setDrawingBusy(false); }
  }

  async function togglePin() {
    const next = !pinned; setPinned(next);
    try { const note = await notesApi.update(noteId, { is_pinned: next }); saveNoteState(note); }
    catch (error) { setPinned(!next); setLoadError(error instanceof Error ? error.message : "Could not update pin."); }
  }

  async function toggleFavorite() {
    const previous = favorited; setFavorited(!previous);
    try { setFavorited(await notesApi.toggleFavorite(noteId)); }
    catch (error) { setFavorited(previous); setLoadError(error instanceof Error ? error.message : "Could not update favorite."); }
  }

  async function removeNote() {
    if (!window.confirm(`Delete “${title}”?`)) return;
    setRemoveBusy(true);
    try { await notesApi.delete(noteId); navigate("/notes", { replace: true }); }
    catch (error) { setLoadError(error instanceof Error ? error.message : "Could not delete note."); setRemoveBusy(false); }
  }

  if (loading) return <div className="learning-loading">Opening your note…</div>;
  if (!data) return <div className="notes-page"><Link className="back-link" to="/notes"><ArrowLeft size={15}/> My Notes</Link><div className="learning-error">{loadError || "Note not found."}</div></div>;

  return <div className="note-editor-page">
    <div className="note-editor-topbar"><Link className="back-link" to="/notes" onClick={(event) => { event.preventDefault(); void flush().then((saved) => { if (saved) navigate("/notes"); else setLoadError("Could not save the latest change. Retry before leaving the note."); }); }}><ArrowLeft size={15}/> All notes</Link><div className={`save-indicator ${saveState}`}>{saveState === "saving" ? <LoaderCircle size={14} className="spin"/> : saveState === "error" ? <CloudOff size={14}/> : <CloudCheck size={14}/>}<span>{saveState === "saving" ? "Saving" : saveState === "error" ? "Save failed" : "Saved"}</span></div><div className="editor-top-actions"><button className={pinned ? "editor-top-button active" : "editor-top-button"} onClick={() => void togglePin()} aria-label={pinned ? "Unpin note" : "Pin note"}><Pin size={15}/></button><button className={favorited ? "editor-top-button active" : "editor-top-button"} onClick={() => void toggleFavorite()} aria-label={favorited ? "Remove from favorites" : "Add to favorites"}><Star size={15}/></button><button className="editor-top-button danger" onClick={() => void removeNote()} disabled={removeBusy} aria-label="Delete note"><Trash2 size={15}/></button></div></div>
    {(loadError || saveError) && <div className="learning-error" role="alert">{saveError || loadError}<button onClick={() => void retrySave()} className="retry-save"><Save size={13}/> Retry save</button></div>}
    <div className="note-breadcrumb"><Link to="/learning">{data.subject?.title ?? "Subject"}</Link>{data.topic && <><span>/</span><Link to={`/learning/${data.subject?.id}`}>{data.topic.title}</Link></>}<span>·</span><span>{wordCount} words</span></div>
    <input className="note-title-input" value={title} maxLength={200} onChange={(event) => handleTitleChange(event.target.value)} placeholder="Untitled Note" aria-label="Note title"/>
    <div className="note-editor-frame">{editor && <><div className="note-editor-tools-heading"><span>Formatting and drawing tools</span><button type="button" className="note-draw-button" onClick={() => { setDrawingTitle(`${title.trim() || "Untitled Note"} — Drawing`); setDrawingError(""); setDrawingDialog(true); }}><PenTool size={15}/> Draw in note</button></div><NoteEditorToolbar editor={editor} onCreateDrawing={() => { setDrawingTitle(`${title.trim() || "Untitled Note"} — Drawing`); setDrawingError(""); setDrawingDialog(true); }}/></>}<EditorContent editor={editor}/></div>
    <div className="note-editor-foot"><span>{saveState === "saved" ? "Your changes are saved automatically." : saveState === "saving" ? "Saving your latest changes…" : "Changes are waiting to be saved."}</span><Link to="/ai"><Sparkles size={14}/> Study this note with AI</Link></div>
    {drawingDialog && <div className="learning-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !drawingBusy) setDrawingDialog(false); }}><section className="learning-dialog note-drawing-dialog" role="dialog" aria-modal="true" aria-labelledby="note-drawing-title"><header><div><h2 id="note-drawing-title">Add a drawing to this note</h2><p>Your drawing title and canvas link will be saved here.</p></div><button type="button" className="quiet-action" onClick={() => setDrawingDialog(false)} disabled={drawingBusy} aria-label="Close drawing dialog"><X size={16}/></button></header><form onSubmit={(event) => void createDrawingInNote(event)}><label>Drawing title<input autoFocus maxLength={200} value={drawingTitle} onChange={(event) => setDrawingTitle(event.target.value)} placeholder="e.g. System architecture"/></label><p className="note-drawing-help">We’ll create an editable canvas for this note, insert a linked drawing card, and open the canvas for you.</p>{drawingError && <p className="form-error" role="alert">{drawingError}</p>}<footer><button type="button" className="button secondary" onClick={() => setDrawingDialog(false)} disabled={drawingBusy}>Cancel</button><button type="submit" className="button primary" disabled={drawingBusy}>{drawingBusy ? <><LoaderCircle size={14} className="spin"/> Creating…</> : "Create drawing"}</button></footer></form></section></div>}
  </div>;
}
