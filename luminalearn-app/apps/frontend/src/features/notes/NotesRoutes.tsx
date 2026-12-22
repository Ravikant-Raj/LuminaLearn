import { Component, lazy, Suspense, type ErrorInfo, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { NoteListPage } from "./NoteListPage";

const NoteEditorPage = lazy(() => import("./NoteEditorPage").then((module) => ({ default: module.NoteEditorPage })));

class NoteRouteBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error("Note editor failed to render", error, info.componentStack); }
  render() {
    if (this.state.error) return <div className="notes-page"><Link className="back-link" to="/notes"><ArrowLeft size={15}/> My Notes</Link><section className="note-route-error"><div><h1>This note could not be opened</h1><p>The note content could not be displayed safely. Your saved note is still in your account.</p>{import.meta.env.DEV && <pre>{this.state.error.message}</pre>}<div><button className="button secondary" onClick={() => this.setState({ error: null })}><RotateCcw size={14}/> Try again</button><Link className="button primary" to="/notes">Back to notes</Link></div></div></section></div>;
    return this.props.children;
  }
}

export function NotesRoutes() {
  const { noteId } = useParams();
  return noteId ? <NoteRouteBoundary key={noteId}><Suspense fallback={<div className="learning-loading">Loading note editor…</div>}><NoteEditorPage noteId={noteId}/></Suspense></NoteRouteBoundary> : <NoteRouteBoundary><NoteListPage/></NoteRouteBoundary>;
}
