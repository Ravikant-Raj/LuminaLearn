import { lazy, Suspense } from "react";
import { useParams } from "react-router-dom";
import { DrawingsListPage } from "./DrawingsListPage";

const DrawingEditorPage = lazy(() => import("./DrawingEditorPage").then((module) => ({ default: module.DrawingEditorPage })));

export function DrawingsRoutes() {
  const { drawingId } = useParams();
  return drawingId ? <Suspense fallback={<div className="learning-loading">Loading drawing canvas…</div>}><DrawingEditorPage key={drawingId}/></Suspense> : <DrawingsListPage/>;
}
