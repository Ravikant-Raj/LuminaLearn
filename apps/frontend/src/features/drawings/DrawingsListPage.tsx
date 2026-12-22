import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, FileText, PenTool, Plus, Search, Shapes, Star, Trash2, X } from "lucide-react";
import { drawingsApi } from "./drawings.api";
import type { Drawing, DrawingsListData } from "./drawings.types";
import "./DrawingSchemaNotice.css";

function relativeDate(value: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  const days = Math.floor(minutes / 1440); return days < 7 ? `${days}d ago` : new Date(value).toLocaleDateString();
}

export function DrawingsListPage() {
  const navigate = useNavigate(); const [params] = useSearchParams();
  const linkedNoteId = params.get("noteId") ?? "";
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [data, setData] = useState<DrawingsListData | null>(null);
  const [query, setQuery] = useState(""); const [subjectFilter, setSubjectFilter] = useState("all");
  const [open, setOpen] = useState(false); const [title, setTitle] = useState(""); const [subjectId, setSubjectId] = useState(""); const [topicId, setTopicId] = useState(""); const [noteId, setNoteId] = useState(linkedNoteId);
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");

  async function load() {
    setError("");
    try { const result = await drawingsApi.list(linkedNoteId ? { noteId: linkedNoteId } : {}); setData(result); setLoadedFor(linkedNoteId); setSubjectId((current) => current || result.notes.find((note) => note.id === linkedNoteId)?.subject_id || result.subjects[0]?.id || ""); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not load drawings."); }
  }
  useEffect(() => { void load(); }, [linkedNoteId]);
  useEffect(() => { const note = data?.notes.find((item) => item.id === linkedNoteId); if (note) { setSubjectId(note.subject_id); setTopicId(note.topic_id ?? ""); setNoteId(note.id); } }, [data, linkedNoteId]);

  const visibleData = loadedFor === linkedNoteId ? data : null;
  const noteLinkingAvailable = visibleData?.noteLinkingAvailable ?? true;
  const visibleDrawings = visibleData?.drawings ?? [];
  const visibleFiltered = visibleDrawings.filter((drawing) => { const q = query.trim().toLowerCase(); return (subjectFilter === "all" || drawing.subject_id === subjectFilter) && (!q || drawing.title.toLowerCase().includes(q)); });
  const topics = useMemo(() => visibleData?.topics.filter((item) => item.subject_id === subjectId) ?? [], [visibleData, subjectId]);
  const notes = useMemo(() => visibleData?.notes.filter((item) => item.subject_id === subjectId && item.topic_id === (topicId || null)) ?? [], [visibleData, subjectId, topicId]);

  function openCreate() {
    const linkedNote = data?.notes.find((note) => note.id === linkedNoteId);
    setTitle(""); setSubjectId(linkedNote?.subject_id ?? data?.subjects[0]?.id ?? ""); setTopicId(linkedNote?.topic_id ?? ""); setNoteId(data?.noteLinkingAvailable ? linkedNote?.id ?? "" : ""); setOpen(true);
  }
  async function createDrawing(event: FormEvent) {
    event.preventDefault(); if (!subjectId) return;
    setBusy(true); setError("");
    try { const drawing = await drawingsApi.create({ subject_id: subjectId, topic_id: topicId || null, ...(noteLinkingAvailable && noteId ? { note_id: noteId } : {}), title: title.trim() || "Untitled Drawing" }); navigate(`/drawings/${drawing.id}`); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not create drawing."); }
    finally { setBusy(false); }
  }
  async function toggleFavorite(id: string) {
    if (!data) return; const was = data.favoriteIds.includes(id);
    setData({ ...data, favoriteIds: was ? data.favoriteIds.filter((value) => value !== id) : [...data.favoriteIds, id] });
    try { const favorite = await drawingsApi.toggleFavorite(id); setData((current) => current ? { ...current, favoriteIds: favorite ? [...new Set([...current.favoriteIds, id])] : current.favoriteIds.filter((value) => value !== id) } : current); }
    catch (err) { setData((current) => current ? { ...current, favoriteIds: was ? [...current.favoriteIds, id] : current.favoriteIds.filter((value) => value !== id) } : current); setError(err instanceof Error ? err.message : "Could not update favorite."); }
  }
  async function remove(drawing: Drawing) {
    if (!window.confirm(`Delete “${drawing.title}”?`)) return;
    try { await drawingsApi.delete(drawing.id); setData((current) => current ? { ...current, drawings: current.drawings.filter((item) => item.id !== drawing.id), favoriteIds: current.favoriteIds.filter((id) => id !== drawing.id) } : current); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not delete drawing."); }
  }

  return <div className="drawings-page">
    <div className="notes-heading"><div><h1>My Drawings</h1><p>Sketch flowcharts and architecture diagrams in an editable canvas.</p></div><button className="button primary" onClick={openCreate}><Plus size={16}/> New Drawing</button></div>
    {linkedNoteId && <div className="drawing-context"><FileText size={15}/> Showing drawings linked to a note. <Link to="/notes">Open notes</Link></div>}
    {visibleData && !noteLinkingAvailable && <div className="drawing-schema-info" role="status"><FileText size={15}/><span>Drawings and autosave are ready. Linking drawings to notes is unavailable until the Supabase migration <code>003_note_drawings.sql</code> is applied.</span></div>}
    <div className="notes-filters"><label className="learning-search"><Search size={15}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search drawings by title…"/></label><select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)} aria-label="Filter drawings by subject"><option value="all">All subjects</option>{data?.subjects.map((subject) => <option value={subject.id} key={subject.id}>{subject.title}</option>)}</select></div>
    {error && <div className="learning-error" role="alert">{error}<button onClick={() => setError("")} aria-label="Dismiss error"><X size={15}/></button></div>}
    {!visibleData ? <div className="learning-loading">Loading drawings…</div> : visibleFiltered.length === 0 ? <div className="learning-empty"><div><PenTool size={21}/></div><h2>{visibleDrawings.length ? "No matching drawings" : visibleData.subjects.length ? "No diagrams yet" : "Create a subject first"}</h2><p>{visibleDrawings.length ? "Try another title or subject filter." : "Create a whiteboard to visualize concepts, data flows, or architectures."}</p>{visibleData.subjects.length ? <button className="button primary" onClick={openCreate}><Plus size={15}/> Create drawing</button> : <button className="button primary" onClick={() => navigate("/learning")}>Go to My Learning <ArrowRight size={14}/></button>}</div> : <div className="drawings-grid">{visibleFiltered.map((drawing) => {
      const subject = visibleData.subjects.find((item) => item.id === drawing.subject_id); const topic = visibleData.topics.find((item) => item.id === drawing.topic_id); const note = visibleData.notes.find((item) => item.id === drawing.note_id);
      return <article className="drawing-card" key={drawing.id}><button className="drawing-open" onClick={() => navigate(`/drawings/${drawing.id}`)}><span className="drawing-preview"><Shapes size={26}/><small>{drawing.element_count} canvas elements</small></span><b>{drawing.title}</b></button><div className="drawing-card-meta"><div>{subject && <span style={{ color: subject.color, backgroundColor: `${subject.color}22` }}>{subject.title}</span>}{topic && <small>{topic.title}</small>}{note && <small className="drawing-note-tag"><FileText size={11}/>{note.title}</small>}</div><small>{relativeDate(drawing.last_edited_at)}</small></div><div className="drawing-card-actions"><button className={visibleData.favoriteIds.includes(drawing.id) ? "favorite active" : "favorite"} onClick={() => void toggleFavorite(drawing.id)} aria-label="Toggle drawing favorite"><Star size={14}/></button><button className="quiet-action danger" onClick={() => void remove(drawing)} aria-label="Delete drawing"><Trash2 size={14}/></button></div></article>;
    })}</div>}
    {open && <div className="learning-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}><section className="learning-dialog" role="dialog" aria-modal="true" aria-labelledby="create-drawing-title"><header><div><h2 id="create-drawing-title">Create new drawing</h2><p>Choose where this canvas belongs. You can link it to a note.</p></div><button className="quiet-action" onClick={() => setOpen(false)} aria-label="Close dialog"><X size={17}/></button></header><form onSubmit={createDrawing}><label>Drawing title<input autoFocus value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Event-driven architecture"/></label><label>Subject<select required value={subjectId} onChange={(event) => { setSubjectId(event.target.value); setTopicId(""); setNoteId(""); }}>{data?.subjects.map((subject) => <option value={subject.id} key={subject.id}>{subject.title}</option>)}</select></label><label>Topic (optional)<select value={topicId} onChange={(event) => { setTopicId(event.target.value); setNoteId(""); }}><option value="">General subject drawing</option>{topics.map((topic) => <option value={topic.id} key={topic.id}>{topic.title}</option>)}</select></label><label>Attach to note (optional)<select disabled={!noteLinkingAvailable} value={noteId} onChange={(event) => setNoteId(event.target.value)}><option value="">No linked note</option>{notes.map((note) => <option value={note.id} key={note.id}>{note.title}</option>)}</select></label>{!noteLinkingAvailable && <p className="drawing-link-help">You can still create this drawing. Note links will be available after the Supabase migration is applied.</p>}{error && <p className="form-error">{error}</p>}<footer><button type="button" className="button secondary" onClick={() => setOpen(false)}>Cancel</button><button className="button primary" disabled={!subjectId || busy}>{busy ? "Creating…" : "Create canvas"}</button></footer></form></section></div>}
  </div>;
}
