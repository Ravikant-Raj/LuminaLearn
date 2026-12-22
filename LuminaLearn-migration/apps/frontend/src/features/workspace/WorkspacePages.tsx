import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Bot, ExternalLink, FileText, FolderKanban, Globe, LoaderCircle, Plus, Search, ShieldAlert, Sparkles, Star, Trash2, Upload, Video, X } from "lucide-react";
import { supabase } from "../../supabase";
import { workspaceApi, type Resource, type SearchResult } from "./workspace.api";
import { getPuterText, loadPuter } from "./puter";

export function ResourcesPage() {
  const [data,setData]=useState<Awaited<ReturnType<typeof workspaceApi.resources>>|null>(null); const [error,setError]=useState(""); const [q,setQ]=useState(""); const [filter,setFilter]=useState("all"); const [open,setOpen]=useState(false); const [busy,setBusy]=useState(false);
  const [title,setTitle]=useState("");const [description,setDescription]=useState("");const [url,setUrl]=useState("");const [subject,setSubject]=useState("");const [topic,setTopic]=useState("");const [file,setFile]=useState<File|null>(null);
  async function load(){try{setData(await workspaceApi.resources())}catch(e){setError(e instanceof Error?e.message:"Could not load resources.")}} useEffect(()=>{void load()},[]);
  const topics=data?.topics.filter(x=>x.subject_id===subject)??[]; const results=useMemo(()=>data?.resources.filter(x=>(filter==="all"||x.resource_type===filter)&&(!q||`${x.title} ${x.description} ${x.url??""} ${x.file_name??""}`.toLowerCase().includes(q.toLowerCase())))??[],[data,filter,q]);
  async function save(e:FormEvent){e.preventDefault();if(!subject)return;setBusy(true);setError("");let storage_path:string|null=null;try{if(file){if(!supabase)throw new Error("Supabase is not configured.");const {data:{user}}=await supabase.auth.getUser();if(!user)throw new Error("Sign in again.");storage_path=`${user.id}/${subject}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;const {error:uploadError}=await supabase.storage.from("learning-resources").upload(storage_path,file);if(uploadError)throw uploadError;}const yt=url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/);const type=file?(file.type==="application/pdf"?"pdf":file.type.startsWith("image/")?"image":"other"):yt?"youtube":"website";const resource=await workspaceApi.createResource({subject_id:subject,topic_id:topic||null,title:title.trim()||file?.name||url,description:description.trim(),resource_type:type,url:file?null:url,storage_path,file_name:file?.name??null,file_size:file?.size??null,mime_type:file?.type??null,metadata:yt?{youtube_id:yt[1]}:{}});setData(d=>d?{...d,resources:[resource,...d.resources]}:d);setOpen(false);setFile(null);setTitle("");setUrl("");}catch(e){if(storage_path)await supabase?.storage.from("learning-resources").remove([storage_path]);setError(e instanceof Error?e.message:"Could not save resource.")}finally{setBusy(false)}}
  async function remove(item:Resource){if(!confirm(`Delete “${item.title}”?`))return;try{await workspaceApi.deleteResource(item.id);setData(d=>d?{...d,resources:d.resources.filter(x=>x.id!==item.id),favoriteIds:d.favoriteIds.filter(id=>id!==item.id)}:d)}catch(e){setError(e instanceof Error?e.message:"Could not delete resource.")}}
  async function favorite(id:string){if(!data)return;const previous=data.favoriteIds.includes(id);setData({...data,favoriteIds:previous?data.favoriteIds.filter(x=>x!==id):[...data.favoriteIds,id]});try{const value=await workspaceApi.toggleFavorite("resource",id);setData(d=>d?{...d,favoriteIds:value?[...new Set([...d.favoriteIds,id])]:d.favoriteIds.filter(x=>x!==id)}:d)}catch(e){setData(d=>d?{...d,favoriteIds:previous?[...d.favoriteIds,id]:d.favoriteIds.filter(x=>x!==id)}:d);setError(e instanceof Error?e.message:"Could not update favorite.")}}
  const Icon=({type}:{type:string})=>type==="youtube"?<Video size={18}/>:type==="pdf"?<FileText size={18}/>:type==="website"?<Globe size={18}/>:<FolderKanban size={18}/>;
  return <section className="workspace-page"><div className="notes-heading"><div><h1>Saved Resources</h1><p>Keep useful links and files close to the topics you’re learning.</p></div><button className="button primary" onClick={()=>{setSubject(data?.subjects[0]?.id??"");setTopic("");setOpen(true)}}><Plus size={15}/> Add resource</button></div>{error&&<p className="learning-error">{error}</p>}<div className="notes-filters"><label className="learning-search"><Search size={15}/><input placeholder="Search resources…" value={q} onChange={e=>setQ(e.target.value)}/></label><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All types</option>{["website","youtube","pdf","image","screenshot","other"].map(x=><option key={x}>{x}</option>)}</select></div>{!data?<p className="learning-loading">Loading resources…</p>:results.length?<div className="resource-grid">{results.map(item=><article className="resource-card" key={item.id}><div className="resource-icon"><Icon type={item.resource_type}/></div><div className="resource-copy"><b>{item.title}</b><p>{item.description||item.url||item.file_name||"Saved learning resource"}</p><small>{data.subjects.find(x=>x.id===item.subject_id)?.title} · {item.resource_type}</small></div><div className="resource-actions"><button className={data.favoriteIds.includes(item.id)?"favorite active":"favorite"} onClick={()=>void favorite(item.id)} aria-label="Toggle favorite"><Star size={14}/></button><button className="quiet-action danger" onClick={()=>void remove(item)} aria-label="Delete"><Trash2 size={14}/></button>{(item.signed_url||item.url)&&<a className="quiet-action" target="_blank" rel="noreferrer" href={item.signed_url||item.url||""} aria-label="Open resource"><ExternalLink size={14}/></a>}</div></article>)}</div>:<div className="learning-empty"><FolderKanban/><h2>{data.resources.length?"No matching resources":"Save your first resource"}</h2><p>Store a helpful link, video, PDF, or image with your learning material.</p><button className="button primary" onClick={()=>setOpen(true)}><Plus size={15}/> Add resource</button></div>}{open&&<div className="learning-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false)}}><section className="learning-dialog" role="dialog" aria-modal="true"><header><div><h2>Save a resource</h2><p>Attach it to a subject and optionally a topic.</p></div><button className="quiet-action" onClick={()=>setOpen(false)}><X size={16}/></button></header><form onSubmit={save}><label>Subject<select required value={subject} onChange={e=>{setSubject(e.target.value);setTopic("")}}>{data?.subjects.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label><label>Topic<select value={topic} onChange={e=>setTopic(e.target.value)}><option value="">No topic</option>{topics.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label><label>Title<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Resource title" maxLength={200}/></label><label>Link<input type="url" value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://…"/></label><label>Description<textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3}/></label><label className="resource-upload"><Upload size={15}/> Upload file<input type="file" accept=".pdf,image/*" onChange={e=>setFile(e.target.files?.[0]??null)}/>{file&&<small>{file.name}</small>}</label><footer><button type="button" className="button secondary" onClick={()=>setOpen(false)}>Cancel</button><button className="button primary" disabled={busy||!subject||(!url&&!file)}>{busy?"Saving…":"Save resource"}</button></footer></form></section></div>}</section>;
}

export function FavoritesPage(){const [items,setItems]=useState<Awaited<ReturnType<typeof workspaceApi.favorites>>|null>(null);const [error,setError]=useState("");useEffect(()=>{workspaceApi.favorites().then(setItems).catch(e=>setError(e instanceof Error?e.message:"Could not load favorites."))},[]);async function remove(item:NonNullable<typeof items>[number]){try{await workspaceApi.toggleFavorite(item.entityType,item.entityId);setItems(current=>current?.filter(x=>x.favoriteId!==item.favoriteId)??[])}catch(e){setError(e instanceof Error?e.message:"Could not remove favorite.")}}return <section className="workspace-page"><div className="notes-heading"><div><h1>Favorites</h1><p>Your bookmarked subjects, topics, notes, drawings, and resources.</p></div></div>{error&&<p className="learning-error">{error}</p>}{!items?<p className="learning-loading">Loading favorites…</p>:items.length?<div className="favorite-grid">{items.map(item=><article className="favorite-card" key={item.favoriteId}><span><Star size={17}/></span><Link to={item.href}><b>{item.title}</b><small>{item.subtitle}</small></Link><button className="quiet-action danger" onClick={()=>void remove(item)} aria-label="Remove favorite"><X size={15}/></button></article>)}</div>:<div className="learning-empty"><Star/><h2>No favorites yet</h2><p>Use the star on a subject, note, drawing, or resource to save it here.</p><Link className="button secondary" to="/learning">Browse learning</Link></div>}</section>}

export function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = setTimeout(() => {
      if (!query.trim()) { setResults([]); setBusy(false); return; }
      setBusy(true);
      void workspaceApi.search(query).then((nextResults) => {
        if (active) setResults(nextResults);
      }).catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Search failed.");
      }).finally(() => {
        if (active) setBusy(false);
      });
    }, 220);
    return () => { active = false; clearTimeout(timer); };
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return <div className="search-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="search-dialog" role="dialog" aria-modal="true" aria-label="Search your workspace">
      <label><Search size={18}/><input autoFocus value={query} onChange={(event) => { setQuery(event.target.value); setError(""); }} placeholder="Search notes, topics, drawings, resources…"/><kbd>ESC</kbd></label>
      {busy && <div className="search-state"><LoaderCircle className="spin" size={16}/> Searching…</div>}
      {error && <div className="search-state error">{error}</div>}
      {!busy && results.map((item) => <Link key={`${item.entity_type}-${item.id}`} to={item.href} onClick={onClose}>
        <span className="search-result-icon">{item.entity_type === "note" ? <FileText size={16}/> : item.entity_type === "subject" || item.entity_type === "topic" ? <BookOpen size={16}/> : item.entity_type === "drawing" ? <Sparkles size={16}/> : <FolderKanban size={16}/>}</span>
        <span><b>{item.title}</b><small>{item.subtitle}</small></span><small>{item.entity_type}</small>
      </Link>)}
      {query && !busy && !results.length && !error && <div className="search-state">No results found.</div>}
    </section>
  </div>;
}

export function AiPage(){const [ready,setReady]=useState(false);const [connected,setConnected]=useState(false);const [account,setAccount]=useState("");const [dialog,setDialog]=useState(false);const [busy,setBusy]=useState(false);const [summary,setSummary]=useState("");const [question,setQuestion]=useState("");const [answer,setAnswer]=useState("");const [error,setError]=useState("");const [truncated,setTruncated]=useState(false);useEffect(()=>{let active=true;void loadPuter().then(puter=>{if(!active)return;setReady(true);if(puter.auth.isSignedIn())puter.auth.getUser().then(u=>{if(active){setConnected(true);setAccount(u.username_display||u.username||"Puter account")}})}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Puter could not load.")});return()=>{active=false}},[]);
  async function run(){setError("");if(!window.puter){setError("Puter is not available. Reload and try again.");return}setBusy(true);try{if(!window.puter.auth.isSignedIn()){setDialog(true);return}const data=await workspaceApi.aiContext();if(!data.context.trim())throw new Error("Add a subject or note before asking for a workspace summary.");const result=await window.puter.ai.chat(`Create a useful, accurate learning summary from the user's private learning workspace data below. Organize it into an overall summary, key ideas grouped by subject, progress and unfinished topics, connections between ideas, and three suggested next study actions. Do not invent facts.\n\nWORKSPACE DATA:\n${data.context}`);const text=getPuterText(result);if(!text)throw new Error("Puter returned an empty summary.");setSummary(text);setTruncated(data.truncated)}catch(e){setError(e instanceof Error?e.message:"Could not create summary.")}finally{setBusy(false)}}
  async function connect(){setError("");setBusy(true);try{await window.puter?.auth.signIn();const u=await window.puter?.auth.getUser();setConnected(true);setAccount(u?.username_display||u?.username||"Puter account");setDialog(false)}catch(e){setError(e instanceof Error?e.message:"Could not connect to Puter.")}finally{setBusy(false)}}
  async function askTopic(event:FormEvent){event.preventDefault();if(!question.trim())return;if(!connected){setDialog(true);return}setBusy(true);setError("");setAnswer("");try{const result=await window.puter!.ai.chat(`Explain this learning topic clearly for a student. Start with a plain-language definition, then explain key ideas, give a practical example, list common misunderstandings, and suggest three review questions. Be accurate and say when context is missing.\n\nTOPIC: ${question.trim()}`);const text=getPuterText(result);if(!text)throw new Error("Puter returned an empty explanation.");setAnswer(text)}catch(e){setError(e instanceof Error?e.message:"Could not explain the topic.")}finally{setBusy(false)}}
  return <section className="workspace-page ai-page"><div className="notes-heading"><div><span className="ai-eyebrow"><Bot size={15}/> Learning assistant</span><h1>AI learning assistant</h1><p>Ask about a topic or summarize your saved learning workspace.</p></div></div><article className="ai-connect-card"><div><h2>Puter AI</h2><p>{connected?`Connected as ${account}`:"Use your Puter account for topic explanations and summaries."}</p></div>{connected?<button className="button secondary" onClick={()=>{void window.puter?.auth.signOut();setConnected(false);setAccount("")}}>Disconnect</button>:<button className="button primary" disabled={!ready} onClick={()=>setDialog(true)}>{ready?"Log in with Puter AI":"Loading Puter…"}</button>}</article><article className="ai-summary-card"><h2>Learn about a topic</h2><p>Ask a question and get a structured explanation you can use while making notes.</p><form className="ai-question-form" onSubmit={askTopic}><input value={question} onChange={e=>setQuestion(e.target.value)} placeholder="What would you like to understand?"/><button className="button primary" disabled={!ready||busy||!question.trim()}>{busy?<LoaderCircle className="spin" size={15}/>:<Sparkles size={15}/>} Explain this topic</button></form>{answer&&<div className="ai-summary-result"><h3>Topic explanation</h3><div className="ai-summary-text">{answer}</div></div>}</article><article className="ai-summary-card"><h2>Summarize my learning workspace</h2><p>AI can combine subjects, topics, note text, drawing titles, and saved resource descriptions.</p><button className="button primary" disabled={!ready||busy} onClick={()=>{if(!connected){setDialog(true);return}void run()}}>{busy?<LoaderCircle className="spin" size={15}/>:<Sparkles size={15}/>} {busy?"Working…":"Create my summary"}</button>{error&&<p className="learning-error">{error}</p>}{summary&&<div className="ai-summary-result"><div><h3>Your learning summary</h3><button className="button secondary" disabled={busy} onClick={()=>void run()}>Refresh</button></div>{truncated&&<p className="ai-truncated">Your workspace is large, so only the first portion was sent to Puter.</p>}<div className="ai-summary-text">{summary}</div></div>}</article>{dialog&&<div className="learning-overlay" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setDialog(false)}}><section className="learning-dialog" role="dialog" aria-modal="true"><span className="ai-eyebrow"><ShieldAlert size={17}/> Privacy and third-party service</span><h2>Puter is a third-party service</h2><p>Continuing opens Puter authentication, which is separate from your LuminaLearn account.</p><p className="ai-consent">Your topic question is sent to Puter AI. Workspace summaries also send your subjects, topics, note text, drawing titles, and resource descriptions to Puter for processing. Continue only if you agree.</p><footer><button className="button secondary" onClick={()=>setDialog(false)} disabled={busy}>Cancel</button><button className="button primary" onClick={()=>void connect()} disabled={busy}>{busy?"Connecting…":"Continue to Puter"}</button></footer></section></div>}</section>}

export function SettingsPage() {
  const [profile, setProfile] = useState<{ email: string | null; full_name: string; theme_preference: "system" | "light" | "dark" } | null>(null);
  const [name, setName] = useState("");
  const [theme, setTheme] = useState("system");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [message, setMessage] = useState("");

  async function loadProfile() {
    setProfileLoading(true);
    setProfileError("");
    try {
      const result = await workspaceApi.profile();
      setProfile(result);
      setName(result.full_name);
      setTheme(result.theme_preference);
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : "Could not load your settings.");
    } finally {
      setProfileLoading(false);
    }
  }

  useEffect(() => { void loadProfile(); }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!profile) return;
    setBusy(true);
    setMessage("");
    try {
      await workspaceApi.updateProfile({ full_name: name.trim(), theme_preference: theme });
      const resolvedTheme = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
      document.documentElement.classList.toggle("dark", resolvedTheme === "dark");
      localStorage.setItem("luminalearn-theme", resolvedTheme);
      setMessage("Settings saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save settings.");
    } finally {
      setBusy(false);
    }
  }

  async function updatePassword(event: FormEvent) {
    event.preventDefault();
    if (password.length < 6 || password !== confirm) {
      setMessage(password.length < 6 ? "Password must be at least 6 characters." : "Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase!.auth.updateUser({ password });
      if (error) throw error;
      setPassword("");
      setConfirm("");
      setMessage("Password updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update password.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="workspace-page settings-page">
    <div className="notes-heading"><div><h1>Settings</h1><p>Manage your profile, workspace appearance, and account security.</p></div></div>
    {message && <p className="learning-error" role="status">{message}</p>}
    {profileError && <div className="learning-error" role="alert">{profileError}<button className="button secondary" onClick={() => void loadProfile()} disabled={profileLoading}>{profileLoading ? "Loading…" : "Retry"}</button></div>}
    <form className="settings-card" onSubmit={(event) => void save(event)}>
      <h2>Profile &amp; Appearance</h2>
      <label>Email<input disabled value={profile?.email ?? ""}/></label>
      <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" disabled={!profile}/></label>
      <label>Theme preference<select value={theme} onChange={(event) => setTheme(event.target.value)} disabled={!profile}><option value="system">System default</option><option value="light">Light mode</option><option value="dark">Dark mode</option></select></label>
      <button className="button primary" disabled={busy || profileLoading || !profile}>{profileLoading ? "Loading settings…" : "Save preferences"}</button>
    </form>
    <form className="settings-card" onSubmit={(event) => void updatePassword(event)}>
      <h2>Account security</h2>
      <label>New password<input type="password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters"/></label>
      <label>Confirm password<input type="password" minLength={6} required value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="Repeat password"/></label>
      <button className="button secondary" disabled={busy}>Update password</button>
    </form>
  </section>;
}
