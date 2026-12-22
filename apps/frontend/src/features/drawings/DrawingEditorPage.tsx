import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, FileText, LoaderCircle, Save, Star, Trash2, ImagePlus } from "lucide-react";
import { exportToBlob } from "@excalidraw/excalidraw";
import { drawingsApi } from "./drawings.api";
import { useDrawingAutosave } from "./useDrawingAutosave";
import type { DrawingDetailData } from "./drawings.types";

const DrawingCanvas = lazy(() => import("./DrawingCanvas").then((module) => ({ default: module.DrawingCanvas })));
const EMPTY_SCENE = { elements: [], appState: {}, files: {} };

export function DrawingEditorPage() {
  const { drawingId = "" } = useParams(); const navigate = useNavigate(); const location = useLocation();
  const stateReturnTo = (location.state as { returnTo?: unknown } | null)?.returnTo;
  const queryReturnTo = new URLSearchParams(location.search).get("returnTo");
  const requestedReturnTo = typeof stateReturnTo === "string" ? stateReturnTo : queryReturnTo;
  const returnToFromLocation = typeof requestedReturnTo === "string" && /^\/notes\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestedReturnTo) ? requestedReturnTo : undefined;
  const [data, setData] = useState<DrawingDetailData | null>(null); const [error, setError] = useState(""); const [favorited, setFavorited] = useState(false); const [busy, setBusy] = useState(false);
  useEffect(() => { let live = true; drawingsApi.get(drawingId).then((result) => { if (live) { setData(result); setFavorited(result.favorited); } }).catch((err) => { if (live) setError(err instanceof Error ? err.message : "Could not load drawing."); }); return () => { live = false; }; }, [drawingId]);
  if (error && !data) return <div className="drawing-editor-error"><p>{error}</p><Link to="/drawings">Back to drawings</Link></div>;
  if (!data) return <div className="learning-loading"><LoaderCircle className="spin" size={18}/> Loading drawing…</div>;
  const returnTo = returnToFromLocation ?? (data.drawing.note_id ? `/notes/${data.drawing.note_id}` : undefined);
  return <DrawingEditor key={data.drawing.id} data={data} favorited={favorited} setFavorited={setFavorited} navigate={navigate} returnTo={returnTo} />;
}

function DrawingEditor({ data, favorited, setFavorited, navigate, returnTo }: { data: DrawingDetailData; favorited: boolean; setFavorited: (value: boolean) => void; navigate: ReturnType<typeof useNavigate>; returnTo?: string }) {
  const drawing = data.drawing; const autosave = useDrawingAutosave(drawing.id, drawing.title, drawing.scene_data ?? EMPTY_SCENE);
  const [addingToNote, setAddingToNote] = useState(false);
  const [drawingError, setDrawingError] = useState("");
  const [dark, setDark] = useState(document.documentElement.classList.contains("dark"));
  useEffect(() => { const observer = new MutationObserver(() => setDark(document.documentElement.classList.contains("dark"))); observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); return () => observer.disconnect(); }, []);
  async function toggleFavorite() { try { const next = await drawingsApi.toggleFavorite(drawing.id); setFavorited(next); } catch {} }
  async function remove() { if (!window.confirm(`Delete “${autosave.title}”?`)) return; try { await drawingsApi.delete(drawing.id); navigate("/drawings", { replace: true }); } catch {} }
  async function addDrawingToNote() {
    if (!returnTo || addingToNote) return;
    setAddingToNote(true); setDrawingError("");
    try {
      const scene = autosave.scene;
      const activeElements = scene.elements.filter((element) => element.isDeleted !== true);
      if (!activeElements.length) throw new Error("Draw something on the canvas before adding it to your note.");
      if (!await autosave.flush()) throw new Error("The drawing could not be saved. Retry the save before returning to your note.");
      const blob = await exportToBlob({ elements: activeElements as never, appState: scene.appState as never, files: scene.files as never, mimeType: "image/png", maxWidthOrHeight: 1400, exportPadding: 28 });
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not prepare the drawing preview."));
        reader.onerror = () => reject(new Error("Could not prepare the drawing preview."));
        reader.readAsDataURL(blob);
      });
      const previewToken = crypto.randomUUID();
      sessionStorage.setItem(`lumina-drawing-preview:${previewToken}`, JSON.stringify({ id: drawing.id, title: autosave.title.trim() || drawing.title, dataUrl }));
      const destination = `${returnTo}?drawingPreview=${encodeURIComponent(previewToken)}`;
      navigate(destination, { state: { drawingPreviewToken: previewToken, returnTo } });
    } catch (error) {
      setDrawingError(error instanceof Error ? error.message : "Could not add the drawing to your note.");
    } finally { setAddingToNote(false); }
  }
  const saveLabel = autosave.status === "saving" ? "Saving…" : autosave.status === "pending" ? "Changes pending" : autosave.status === "error" ? "Save failed · retry" : "All changes saved";
  return <div className="drawing-editor-page"><div className="drawing-editor-toolbar"><div className="drawing-title-area">{returnTo ? <button type="button" className="quiet-action" onClick={() => void addDrawingToNote()} aria-label="Save drawing and return to note" disabled={addingToNote}><ArrowLeft size={17}/></button> : <Link className="quiet-action" to="/drawings" aria-label="Back to drawings"><ArrowLeft size={17}/></Link>}<input aria-label="Drawing title" value={autosave.title} maxLength={200} onChange={(event) => autosave.setTitle(event.target.value)} /><span className={`drawing-save-state ${autosave.status}`} onClick={autosave.status === "error" ? autosave.retry : undefined}>{autosave.status === "saving" ? <LoaderCircle className="spin" size={14}/> : <Save size={14}/>} {saveLabel}</span></div><div className="drawing-editor-actions">{returnTo && <button className="button primary" onClick={() => void addDrawingToNote()} disabled={addingToNote}><ImagePlus size={15}/>{addingToNote ? "Saving preview…" : "Save drawing to note"}</button>}{(drawing.note_id || returnTo) && <Link to={returnTo ?? `/notes/${drawing.note_id}`} className="button secondary"><FileText size={15}/> Open note</Link>}<button className={favorited ? "favorite active" : "favorite"} onClick={() => void toggleFavorite()} aria-label="Toggle favorite"><Star size={15}/></button><button className="quiet-action danger" onClick={() => void remove()} aria-label="Delete drawing"><Trash2 size={15}/></button></div></div>{drawingError && <div className="learning-error" role="alert">{drawingError}</div>}<div className="drawing-breadcrumb"><span>{data.subject?.title ?? "Subject"}</span>{data.topic && <><span>/</span><span>{data.topic.title}</span></>}{(drawing.note_id || returnTo) && <><span>/</span><Link to={returnTo ?? `/notes/${drawing.note_id}`}>Linked note</Link></>}</div><Suspense fallback={<div className="drawing-canvas-loading"><LoaderCircle className="spin"/> Preparing drawing canvas…</div>}><DrawingCanvas drawingId={drawing.id} scene={autosave.scene} dark={dark} onSceneChange={autosave.setScene}/></Suspense></div>;
}
