import { useParams } from "react-router-dom";
import { SubjectListPage } from "./SubjectListPage";
import { SubjectWorkspacePage } from "./SubjectWorkspacePage";

export function LearningRoutes() {
  const { subjectId } = useParams();
  return subjectId ? <SubjectWorkspacePage subjectId={subjectId} /> : <SubjectListPage />;
}
