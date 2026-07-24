import { Navigate } from "react-router-dom";

/** Legacy `/deep-research` → Research Hub investigate tab (live Deep Research panel) */
const DeepResearchPage = () => {
  return <Navigate to="/research?tab=investigate" replace />;
};

export default DeepResearchPage;
