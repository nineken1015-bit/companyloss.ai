import { Shell } from "./components/Shell";
import { useRoute } from "./lib/router";
import { Admin } from "./pages/admin/Admin";
import { Dashboard } from "./pages/Dashboard";
import { Diagnostic } from "./pages/Diagnostic";
import { HistoryPage } from "./pages/History";
import { Landing } from "./pages/Landing";
import { Privacy } from "./pages/Privacy";
import { Register } from "./pages/Register";
import { Report } from "./pages/Report";

import type { JSX } from "react";

export default function App() {
  const { page, param } = useRoute();
  const pages: Record<string, JSX.Element> = {
    register: <Register />,
    diagnostic: <Diagnostic key={param} companyId={param} />,
    dashboard: <Dashboard key={param} analysisId={param} />,
    report: <Report key={param} analysisId={param} />,
    history: <HistoryPage />,
    admin: <Admin />,
    privacy: <Privacy />,
  };
  return pages[page] ? <Shell page={page}>{pages[page]}</Shell> : <Landing />;
}
