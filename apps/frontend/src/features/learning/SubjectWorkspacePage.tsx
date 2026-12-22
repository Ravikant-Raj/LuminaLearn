import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, FileText, FolderKanban, FolderPlus, Layers3, PenTool, Plus, Search, Star, Trash2, X } from "lucide-react";
import { learningApi } from "./learning.api";
import type { SubjectWorkspace, Topic, TopicStatus } from "./learning.types";

const NEXT_STATUS: Record<TopicStatus, TopicStatus> = { pending: "in_progress", in_progress: "completed", completed: "pending" };
const STATUS_LABEL: Record<TopicStatus, string> = { pending: "Not started", in_progress: "In progress", completed: "Completed" };

export function SubjectWorkspacePage({ subjectId }: { subjectId: string }) {
  const [workspace, setWorkspace] = useState<SubjectWorkspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | TopicStatus>("all");
  const [dialog, setDialog] = useState(false);
  const [editing, setEditing] = useState<Topic | null>(null);
  const [parentId, setParentId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", description: "", status: "pending" as TopicStatus, is_folder: false, parent_id: "" });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true); setError("");
    try { setWorkspace(await learningApi.getWorkspace(subjectId)); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not load this subject."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [subjectId]);

  const filteredTopics = useMemo(() => {
    if (!workspace) return [];
    const q = query.trim().toLowerCase();
    const matches = workspace.topics.filter((topic) => (filter === "all" || topic.status === filter) && (!q || `${topic.title} ${topic.description}`.toLowerCase().includes(q)));
    if (!q && filter === "all") return workspace.topics;
    const byId = new Map(workspace.topics.map((topic) => [topic.id, topic]));
    const visible = new Set(matches.map((topic) => topic.id));
    for (const topic of matches) {
      let parentId = topic.parent_id;
      while (parentId && !visible.has(parentId)) {
        visible.add(parentId);
        parentId = byId.get(parentId)?.parent_id ?? null;
      }
    }
    return workspace.topics.filter((topic) => visible.has(topic.id));
  }, [workspace, query, filter]);

  function descendantsOf(topicId: string) {
    const descendants = new Set<string>();
    let changed = true;
    while (changed) {
      changed = false;
      for (const topic of workspace?.topics ?? []) {
        if ((topic.parent_id === topicId || (topic.parent_id && descendants.has(topic.parent_id))) && !descendants.has(topic.id)) { descendants.add(topic.id); changed = true; }
      }
    }
    return descendants;
  }

  function openCreate(parent: Topic | null = null) {
    setEditing(null); setParentId(parent?.id ?? null);
    setForm({ title: "", description: "", status: "pending", is_folder: false, parent_id: parent?.id ?? "" }); setDialog(true);
  }
  function openEdit(topic: Topic) {
    setEditing(topic); setParentId(null);
    setForm({ title: topic.title, description: topic.description ?? "", status: topic.status, is_folder: topic.is_folder, parent_id: topic.parent_id ?? "" }); setDialog(true);
  }

  async function saveTopic(event: FormEvent) {
    event.preventDefault(); if (!workspace || !form.title.trim()) return;
    setSaving(true); setError("");
    try {
      const topic = editing
        ? await learningApi.updateTopic(editing.id, { title: form.title.trim(), description: form.description.trim(), status: form.status, is_folder: form.is_folder, parent_id: form.parent_id || null })
        : await learningApi.createTopic({ subject_id: subjectId, parent_id: parentId, title: form.title.trim(), description: form.description.trim(), status: form.status, is_folder: form.is_folder });
      setWorkspace({ ...workspace, topics: editing ? workspace.topics.map((item) => item.id === topic.id ? topic : item) : [...workspace.topics, topic] });
      setDialog(false);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save topic."); }
    finally { setSaving(false); }
  }

  async function cycleStatus(topic: Topic) {
    if (!workspace) return;
    const previous = topic.status; const next = NEXT_STATUS[previous];
    setWorkspace({ ...workspace, topics: workspace.topics.map((item) => item.id === topic.id ? { ...item, status: next } : item) });
    try { const updated = await learningApi.updateTopic(topic.id, { status: next }); setWorkspace((current) => current ? { ...current, topics: current.topics.map((item) => item.id === updated.id ? updated : item) } : current); }
    catch (err) { setWorkspace((current) => current ? { ...current, topics: current.topics.map((item) => item.id === topic.id ? { ...item, status: previous } : item) } : current); setError(err instanceof Error ? err.message : "Could not update topic status."); }
  }

  async function toggleFavorite(topicId: string) {
    if (!workspace) return;
    const wasFavorite = workspace.favoriteTopicIds.includes(topicId);
    setWorkspace({ ...workspace, favoriteTopicIds: wasFavorite ? workspace.favoriteTopicIds.filter((id) => id !== topicId) : [...workspace.favoriteTopicIds, topicId] });
    try { const actual = await learningApi.toggleTopicFavorite(topicId); setWorkspace((current) => current ? { ...current, favoriteTopicIds: actual ? [...new Set([...current.favoriteTopicIds, topicId])] : current.favoriteTopicIds.filter((id) => id !== topicId) } : current); }
    catch (err) { setWorkspace((current) => current ? { ...current, favoriteTopicIds: wasFavorite ? [...current.favoriteTopicIds, topicId] : current.favoriteTopicIds.filter((id) => id !== topicId) } : current); setError(err instanceof Error ? err.message : "Could not update favorite."); }
  }

  async function removeTopic(topic: Topic) {
    if (!workspace || !window.confirm(`Delete “${topic.title}” and its nested subtopics?`)) return;
    try {
      await learningApi.deleteTopic(topic.id);
      const removed = descendantsOf(topic.id); removed.add(topic.id);
      setWorkspace({ ...workspace, topics: workspace.topics.filter((item) => !removed.has(item.id)), favoriteTopicIds: workspace.favoriteTopicIds.filter((id) => !removed.has(id)) });
    } catch (err) { setError(err instanceof Error ? err.message : "Could not delete topic."); }
  }

  const doneCount = workspace?.topics.filter((topic) => topic.status === "completed").length ?? 0;
  const percent = workspace?.topics.length ? Math.round(doneCount / workspace.topics.length * 100) : 0;
  if (loading) return <div className="learning-loading">Loading subject workspace…</div>;
  if (!workspace) return <div className="learning-page"><Link className="back-link" to="/learning"><ArrowLeft size={15}/> My Learning</Link><div className="learning-error">{error || "Subject not found."}</div></div>;

  const childrenByParent = new Map<string | null, Topic[]>();
  for (const topic of filteredTopics) childrenByParent.set(topic.parent_id, [...(childrenByParent.get(topic.parent_id) ?? []), topic]);
  const visibleIds = new Set(filteredTopics.map((topic) => topic.id));
  const allowedParentIds = new Set<string>();
  if (editing) {
    const descendants = descendantsOf(editing.id);
    for (const topic of workspace.topics) if (topic.id !== editing.id && !descendants.has(topic.id)) allowedParentIds.add(topic.id);
  } else {
    for (const topic of workspace.topics) allowedParentIds.add(topic.id);
  }

  const renderTopic = (topic: Topic, depth = 0): ReactNode => <div className="topic-node" key={topic.id}>
    <article className="learning-topic-row" style={{ marginLeft: `${Math.min(depth, 5) * 18}px` }}>
      <button className={`topic-status status-${topic.status}`} onClick={() => void cycleStatus(topic)} title={`Mark ${STATUS_LABEL[NEXT_STATUS[topic.status]].toLowerCase()}`} aria-label={`Status: ${STATUS_LABEL[topic.status]}. Cycle status`}>
        {topic.status === "completed" ? <Check size={14}/> : <span/>}
      </button>
      <div className="topic-main"><Link className="topic-title-link" to={`/notes?topicId=${encodeURIComponent(topic.id)}`} aria-label={`Open notes for ${topic.title}`}>{topic.title}</Link>{topic.description && <small>{topic.description}</small>}<em>{STATUS_LABEL[topic.status]}{topic.is_folder ? " · Folder" : ""}</em></div>
      <div className="topic-actions"><Link className="topic-notes-link" to={`/notes?topicId=${topic.id}`}><FileText size={13}/> Notes</Link><button className={workspace.favoriteTopicIds.includes(topic.id) ? "favorite active" : "favorite"} onClick={() => void toggleFavorite(topic.id)} aria-label="Toggle topic favorite"><Star size={15}/></button><button className="quiet-action" onClick={() => openCreate(topic)} aria-label={`Add subtopic under ${topic.title}`}><Plus size={14}/></button><button className="quiet-action" onClick={() => openEdit(topic)} aria-label={`Edit ${topic.title}`}>Edit</button><button className="quiet-action danger" onClick={() => void removeTopic(topic)} aria-label={`Delete ${topic.title}`}><Trash2 size={14}/></button></div>
    </article>
    {(childrenByParent.get(topic.id) ?? []).filter((child) => visibleIds.has(child.id)).map((child) => renderTopic(child, depth + 1))}
  </div>;

  return <div className="learning-page">
    <Link className="back-link" to="/learning"><ArrowLeft size={15}/> My Learning</Link>
    <div className="workspace-heading"><div><div className="workspace-title"><span className="subject-icon" style={{ backgroundColor: workspace.subject.color }}><Layers3 size={18}/></span><h1>{workspace.subject.title}</h1></div><p>{workspace.subject.description || "Organize this subject into topics and subtopics."}</p></div><button className="button primary" onClick={() => openCreate()}><Plus size={16}/> New topic</button></div>
    <div className="workspace-summary"><div className="summary-progress"><b>{percent}%</b><span>Complete · {doneCount} of {workspace.topics.length} topics</span><div className="progress-track"><span style={{ width: `${percent}%`, backgroundColor: workspace.subject.color }}/></div></div><div className="summary-links"><Link to="/notes"><FileText size={15}/> {workspace.stats.notes} notes</Link><Link to="/drawings"><PenTool size={15}/> {workspace.stats.drawings} drawings</Link><Link to="/resources"><FolderKanban size={15}/> {workspace.stats.resources} resources</Link></div></div>
    <div className="topic-toolbar"><label className="learning-search"><Search size={15}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search topics and subtopics"/></label><select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)} aria-label="Filter topics by status"><option value="all">All statuses</option><option value="pending">Not started</option><option value="in_progress">In progress</option><option value="completed">Completed</option></select></div>
    {error && <div className="learning-error" role="alert">{error}<button onClick={() => setError("")} aria-label="Dismiss error"><X size={15}/></button></div>}
    <section className="topic-panel"><header><div><h2>Topics</h2><p>Click the status circle to move a topic to its next stage.</p></div><button className="button secondary" onClick={() => openCreate()}><FolderPlus size={15}/> Add topic</button></header>{filteredTopics.length === 0 ? <div className="learning-empty compact"><div><Layers3 size={20}/></div><h2>{workspace.topics.length ? "No matching topics" : "No topics yet"}</h2><p>{workspace.topics.length ? "Adjust the search or status filter." : "Add the first topic for this subject. You can add subtopics from each topic row."}</p>{workspace.topics.length === 0 && <button className="button primary" onClick={() => openCreate()}><Plus size={15}/> Add topic</button>}</div> : (childrenByParent.get(null) ?? []).map((topic) => renderTopic(topic))}</section>
    {dialog && <div className="learning-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(false); }}><section className="learning-dialog" role="dialog" aria-modal="true" aria-labelledby="topic-dialog-title"><header><div><h2 id="topic-dialog-title">{editing ? "Edit topic" : parentId ? "Create subtopic" : "Create topic"}</h2><p>{parentId ? "This topic will be nested under its parent." : "Add a topic to your subject workspace."}</p></div><button className="quiet-action" onClick={() => setDialog(false)} aria-label="Close dialog"><X size={17}/></button></header><form onSubmit={saveTopic}><label>Topic title<input autoFocus required maxLength={160} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Database indexing"/></label><label>Description<textarea rows={3} maxLength={1000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Optional details"/></label>{editing && <label>Parent topic<select value={form.parent_id} onChange={(event) => setForm({ ...form, parent_id: event.target.value })}><option value="">Top level</option>{workspace.topics.filter((topic) => allowedParentIds.has(topic.id)).map((topic) => <option value={topic.id} key={topic.id}>{topic.title}</option>)}</select></label>}<div className="topic-form-grid"><label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as TopicStatus })}><option value="pending">Not started</option><option value="in_progress">In progress</option><option value="completed">Completed</option></select></label><label className="check-label"><input type="checkbox" checked={form.is_folder} onChange={(event) => setForm({ ...form, is_folder: event.target.checked })}/> Use as a folder</label></div>{error && <p className="form-error">{error}</p>}<footer><button type="button" className="button secondary" onClick={() => setDialog(false)}>Cancel</button><button type="submit" className="button primary" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Create topic"}</button></footer></form></section></div>}
  </div>;
}
