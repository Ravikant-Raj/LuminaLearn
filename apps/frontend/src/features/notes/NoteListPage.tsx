import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, FileText, Pin, Plus, Search, Star, Trash2, X } from "lucide-react";
import { notesApi } from "./notes.api";
import type { Note, NotesListData } from "./notes.types";

function relativeDate(value: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60); if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24); return days < 7 ? `${days}d ago` : new Date(value).toLocaleDateString();
}

export function NoteListPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const topicFilter = params.get("topicId") ?? "";
  const [data, setData] = useState<NotesListData | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const loadVersion = useRef(0);

  async function load() {
    const requestVersion = ++loadVersion.current;
    setError("");
    try {
      const result = await notesApi.list(topicFilter ? { topicId: topicFilter } : {});
      if (requestVersion !== loadVersion.current) return;
      setData(result);
      setLoadedFor(topicFilter);
      const topic = result.topics.find((item) => item.id === topicFilter);
      setSubjectId((current) => topic?.subject_id ?? (current || result.subjects[0]?.id || ""));
      setTopicId(topicFilter);
    } catch (err) {
      if (requestVersion === loadVersion.current) setError(err instanceof Error ? err.message : "Could not load notes.");
    }
  }
  useEffect(() => {
    void load();
    return () => { loadVersion.current += 1; };
  }, [topicFilter]);

  const visibleData = loadedFor === topicFilter ? data : null;
  const selectedTopic = visibleData?.topics.find((topic) => topic.id === topicFilter);
  const topicsForSubject = useMemo(() => visibleData?.topics.filter((topic) => topic.subject_id === subjectId) ?? [], [visibleData, subjectId]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (visibleData?.notes ?? []).filter((note) => (subjectFilter === "all" || note.subject_id === subjectFilter) && (!q || note.title.toLowerCase().includes(q) || note.content_text.toLowerCase().includes(q)));
  }, [visibleData, query, subjectFilter]);

  function openCreate() { setTitle(""); setSubjectId(selectedTopic?.subject_id ?? visibleData?.subjects[0]?.id ?? ""); setTopicId(selectedTopic?.id ?? ""); setCreateOpen(true); }
  async function createNote(event: FormEvent) {
    event.preventDefault(); if (!subjectId) return;
    setBusy(true); setError("");
    try {
      const note = await notesApi.create({ subject_id: subjectId, topic_id: topicId || null, title: title.trim() || "Untitled Note" });
      setCreateOpen(false); navigate(`/notes/${note.id}`);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not create note."); }
    finally { setBusy(false); }
  }

  async function togglePin(note: Note) {
    if (!data) return;
    setData({ ...data, notes: data.notes.map((item) => item.id === note.id ? { ...item, is_pinned: !item.is_pinned } : item) });
    try { await notesApi.update(note.id, { is_pinned: !note.is_pinned }); }
    catch (err) { setData((current) => current ? { ...current, notes: current.notes.map((item) => item.id === note.id ? { ...item, is_pinned: note.is_pinned } : item) } : current); setError(err instanceof Error ? err.message : "Could not pin note."); }
  }

  async function toggleFavorite(noteId: string) {
    if (!data) return;
    const had = data.favoriteIds.includes(noteId);
    setData({ ...data, favoriteIds: had ? data.favoriteIds.filter((id) => id !== noteId) : [...data.favoriteIds, noteId] });
    try { const isFavorite = await notesApi.toggleFavorite(noteId); setData((current) => current ? { ...current, favoriteIds: isFavorite ? [...new Set([...current.favoriteIds, noteId])] : current.favoriteIds.filter((id) => id !== noteId) } : current); }
    catch (err) { setData((current) => current ? { ...current, favoriteIds: had ? [...current.favoriteIds, noteId] : current.favoriteIds.filter((id) => id !== noteId) } : current); setError(err instanceof Error ? err.message : "Could not update favorite."); }
  }

  async function remove(note: Note) {
    if (!window.confirm(`Delete “${note.title}”?`)) return;
    try { await notesApi.delete(note.id); setData((current) => current ? { ...current, notes: current.notes.filter((item) => item.id !== note.id), favoriteIds: current.favoriteIds.filter((id) => id !== note.id) } : current); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not delete note."); }
  }

  return <div className="notes-page">
    <div className="notes-heading"><div><h1>{selectedTopic ? `${selectedTopic.title} notes` : "My Notes"}</h1><p>{selectedTopic ? "Notes attached to this topic and its study material." : "Rich notes with formatting, tables, code, checklists, and cloud autosave."}</p>{selectedTopic && <Link className="note-topic-back" to={`/learning/${selectedTopic.subject_id}/${selectedTopic.id}`}>Back to topic</Link>}</div><button className="button primary" onClick={openCreate}><Plus size={16}/> New Note</button></div>
    <div className="notes-filters"><label className="learning-search"><Search size={15}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search notes by title or content…"/></label><select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)} aria-label="Filter notes by subject"><option value="all">All subjects</option>{data?.subjects.map((subject) => <option value={subject.id} key={subject.id}>{subject.title}</option>)}</select></div>
    {error && <div className="learning-error" role="alert">{error}<button onClick={() => setError("")} aria-label="Dismiss error"><X size={15}/></button></div>}
    {!visibleData ? <div className="learning-loading">Loading your notes…</div> : filtered.length === 0 ? <div className="learning-empty"><div><FileText size={21}/></div><h2>{visibleData.notes.length ? "No matching notes" : selectedTopic ? "No notes for this topic yet" : visibleData.subjects.length ? "Your notes start here" : "Create a subject first"}</h2><p>{visibleData.notes.length ? "Try a different search or subject filter." : selectedTopic ? "Create a note here and it will be attached directly to this topic." : visibleData.subjects.length ? "Create a note to capture what you are learning." : "Every note is organized under a subject."}</p>{visibleData.subjects.length ? <button className="button primary" onClick={openCreate}><Plus size={15}/> Create Note</button> : <button className="button primary" onClick={() => navigate("/learning")}>Go to My Learning <ArrowRight size={14}/></button>}</div> : <div className="notes-grid">{filtered.map((note) => {
      const subject = visibleData.subjects.find((item) => item.id === note.subject_id);
      const topic = visibleData.topics.find((item) => item.id === note.topic_id);
      return <article className="note-card" key={note.id}><button className="note-card-open" onClick={() => navigate(`/notes/${note.id}`)}><div className="note-card-title"><h2>{note.title}</h2>{note.is_pinned && <Pin size={14}/>}</div><p>{note.content_text || "Empty note — click to start writing."}</p></button><div className="note-card-footer"><div className="note-tags">{subject && <span style={{ backgroundColor: `${subject.color}22`, color: subject.color }}>{subject.title}</span>}{topic && <small>{topic.title}</small>}</div><div className="note-card-actions"><button className={visibleData.favoriteIds.includes(note.id) ? "favorite active" : "favorite"} onClick={() => void toggleFavorite(note.id)} aria-label="Toggle favorite"><Star size={14}/></button><button className={note.is_pinned ? "favorite active" : "favorite"} onClick={() => void togglePin(note)} aria-label={note.is_pinned ? "Unpin note" : "Pin note"}><Pin size={14}/></button><button className="quiet-action danger" onClick={() => void remove(note)} aria-label="Delete note"><Trash2 size={14}/></button><small>{relativeDate(note.last_edited_at)}</small></div></div></article>;
    })}</div>}
    {createOpen && <div className="learning-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreateOpen(false); }}><section className="learning-dialog" role="dialog" aria-modal="true" aria-labelledby="new-note-title"><header><div><h2 id="new-note-title">Create new note</h2><p>Choose a subject and optionally attach a topic.</p></div><button className="quiet-action" onClick={() => setCreateOpen(false)} aria-label="Close dialog"><X size={17}/></button></header><form onSubmit={createNote}><label>Note title<input autoFocus value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. JavaScript event loop"/></label><label>Subject<select required value={subjectId} onChange={(event) => { setSubjectId(event.target.value); setTopicId(""); }}>{data?.subjects.map((subject) => <option value={subject.id} key={subject.id}>{subject.title}</option>)}</select></label><label>Topic (optional)<select value={topicId} onChange={(event) => setTopicId(event.target.value)}><option value="">General subject note</option>{topicsForSubject.map((topic) => <option value={topic.id} key={topic.id}>{topic.title}</option>)}</select></label>{error && <p className="form-error">{error}</p>}<footer><button type="button" className="button secondary" onClick={() => setCreateOpen(false)}>Cancel</button><button type="submit" className="button primary" disabled={busy || !subjectId}>{busy ? "Creating…" : "Create and open"}</button></footer></form></section></div>}
  </div>;
}
