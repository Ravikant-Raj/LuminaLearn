import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, BookOpen, FolderOpen, Pencil, Plus, Search, Star, Trash2, X } from "lucide-react";
import { learningApi } from "./learning.api";
import type { Subject, SubjectListResponse } from "./learning.types";

const COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#ef4444", "#14b8a6"];
const EMPTY_FORM = { title: "", description: "", color: COLORS[0] };

export function SubjectListPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<SubjectListResponse | null>(null);
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function load() {
    setError("");
    try { setData(await learningApi.listSubjects()); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not load subjects."); }
  }
  useEffect(() => { void load(); }, []);
  useEffect(() => {
    if (params.get("newSubject") === "1") {
      openCreate();
      params.delete("newSubject");
      setParams(params, { replace: true });
    }
  }, [params, setParams]);

  const subjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.subjects ?? []).filter((item) => !q || item.title.toLowerCase().includes(q) || item.description.toLowerCase().includes(q));
  }, [data, query]);

  function openCreate() { setEditing(null); setForm(EMPTY_FORM); setDialog(true); }
  function openEdit(subject: Subject) { setEditing(subject); setForm({ title: subject.title, description: subject.description ?? "", color: subject.color }); setDialog(true); }

  async function saveSubject(event: FormEvent) {
    event.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true); setError("");
    try {
      const subject = editing ? await learningApi.updateSubject(editing.id, form) : await learningApi.createSubject(form);
      setData((current) => {
        if (!current) return current;
        return editing
          ? { ...current, subjects: current.subjects.map((item) => item.id === subject.id ? subject : item) }
          : { ...current, subjects: [...current.subjects, subject], topicCounts: { ...current.topicCounts, [subject.id]: { total: 0, completed: 0 } } };
      });
      setDialog(false);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save subject."); }
    finally { setSaving(false); }
  }

  async function removeSubject(subject: Subject) {
    if (!window.confirm(`Delete “${subject.title}”? Its topics and related content may also be removed.`)) return;
    setBusyId(subject.id);
    try {
      await learningApi.deleteSubject(subject.id);
      setData((current) => current ? { ...current, subjects: current.subjects.filter((item) => item.id !== subject.id) } : current);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not delete subject."); }
    finally { setBusyId(null); }
  }

  async function toggleFavorite(subjectId: string) {
    if (!data) return;
    const wasFavorite = data.favoriteIds.includes(subjectId);
    setData({ ...data, favoriteIds: wasFavorite ? data.favoriteIds.filter((id) => id !== subjectId) : [...data.favoriteIds, subjectId] });
    try { const actual = await learningApi.toggleSubjectFavorite(subjectId); setData((current) => current ? { ...current, favoriteIds: actual ? [...new Set([...current.favoriteIds, subjectId])] : current.favoriteIds.filter((id) => id !== subjectId) } : current); }
    catch (err) { setData((current) => current ? { ...current, favoriteIds: wasFavorite ? [...current.favoriteIds, subjectId] : current.favoriteIds.filter((id) => id !== subjectId) } : current); setError(err instanceof Error ? err.message : "Could not update favorite."); }
  }

  return <div className="learning-page">
    <div className="learning-heading"><div><h1>My Learning</h1><p>Organize subjects, nested topics, and the knowledge you build.</p></div><button className="button primary" onClick={openCreate}><Plus size={16}/> New Subject</button></div>
    <label className="learning-search"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search subjects…"/><kbd>⌘K</kbd></label>
    {error && <div className="learning-error" role="alert">{error}<button onClick={() => setError("")} aria-label="Dismiss error"><X size={15}/></button></div>}
    {!data ? <div className="learning-loading">Loading your subjects…</div> : subjects.length === 0 ? <div className="learning-empty"><div><BookOpen size={22}/></div><h2>{data.subjects.length ? "No matching subjects" : "Create your first subject"}</h2><p>{data.subjects.length ? "Try a different search term." : "Start with Programming, System Design, or any topic you want to learn."}</p>{data.subjects.length === 0 && <button className="button primary" onClick={openCreate}><Plus size={15}/> Create Subject</button>}</div> : <div className="subject-grid">{subjects.map((subject) => {
      const counts = data.topicCounts[subject.id] ?? { total: 0, completed: 0 };
      const percent = counts.total ? Math.round(counts.completed / counts.total * 100) : 0;
      return <article className="subject-card" key={subject.id}>
        <div className="subject-card-head"><button className="subject-open" onClick={() => navigate(`/learning/${subject.id}`)}><span className="subject-icon" style={{ backgroundColor: subject.color }}><FolderOpen size={18}/></span><span className="subject-title"><b>{subject.title}</b><small>{new Date(subject.updated_at).toLocaleDateString()}</small></span></button><div className="subject-actions"><button className={data.favoriteIds.includes(subject.id) ? "favorite active" : "favorite"} onClick={() => void toggleFavorite(subject.id)} aria-label="Toggle subject favorite"><Star size={16}/></button><button className="quiet-action" onClick={() => openEdit(subject)} aria-label="Edit subject"><Pencil size={14}/></button><button className="quiet-action danger" onClick={() => void removeSubject(subject)} disabled={busyId === subject.id} aria-label="Delete subject"><Trash2 size={14}/></button></div></div>
        <p className="subject-description">{subject.description || "No description added yet."}</p>
        <div className="subject-progress"><div><span>{counts.completed}/{counts.total} topics completed</span><b>{percent}%</b></div><div className="progress-track"><span style={{ width: `${percent}%`, backgroundColor: subject.color }}/></div></div>
        <button className="subject-link" onClick={() => navigate(`/learning/${subject.id}`)}>Open subject workspace <ArrowRight size={14}/></button>
      </article>;
    })}</div>}
    {dialog && <div className="learning-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(false); }}><section className="learning-dialog" role="dialog" aria-modal="true" aria-labelledby="subject-dialog-title"><header><div><h2 id="subject-dialog-title">{editing ? "Edit subject" : "Create new subject"}</h2><p>Group related topics and study material.</p></div><button className="quiet-action" onClick={() => setDialog(false)} aria-label="Close dialog"><X size={17}/></button></header><form onSubmit={saveSubject}><label>Subject title<input autoFocus required maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. System Design"/></label><label>Description<textarea rows={3} maxLength={1000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="What will you learn in this subject?"/></label><fieldset><legend>Accent color</legend><div className="color-options">{COLORS.map((color) => <button type="button" key={color} className={form.color === color ? "color-choice selected" : "color-choice"} style={{ backgroundColor: color }} onClick={() => setForm({ ...form, color })} aria-label={`Select ${color}`}/>)}</div></fieldset>{error && <p className="form-error">{error}</p>}<footer><button type="button" className="button secondary" onClick={() => setDialog(false)}>Cancel</button><button type="submit" className="button primary" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Create subject"}</button></footer></form></section></div>}
  </div>;
}
