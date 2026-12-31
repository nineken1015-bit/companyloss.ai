import { AuthProvider } from "./auth/AuthProvider";
import { Shell } from "./components/Shell";
import { useRoute } from "./lib/router";
import { Account } from "./pages/account/Account";
import { AuthPage } from "./pages/account/Auth";
import { CloudReport } from "./pages/account/CloudReport";
import { Invite } from "./pages/account/Invite";
import { Organization } from "./pages/account/Organization";
import { Protected } from "./pages/account/shared";
import { Admin } from "./pages/admin/Admin";
import { Dashboard } from "./pages/Dashboard";
import { HistoryPage } from "./pages/History";
import { Landing } from "./pages/Landing";
import { Privacy } from "./pages/Privacy";
import { Register } from "./pages/Register";
import { Report } from "./pages/Report";

import type { JSX } from "react";

function Pages() {
  const { page, param } = useRoute();
  const pages: Record<string, JSX.Element> = {
    register: <Register />,
    dashboard: <Dashboard key={param} analysisId={param} />,
    report: <Report key={param} analysisId={param} />,
    history: <HistoryPage />,
    admin: <Admin />,
    privacy: <Privacy />,
    login: <AuthPage key="login" mode="login" />,
    signup: <AuthPage key="signup" mode="signup" />,
    forgot: <AuthPage key="forgot" mode="forgot" />,
    reset: <AuthPage key="reset" mode="reset" />,
    account: <Protected>{(uid) => <Account userId={uid} />}</Protected>,
    org: <Protected>{(uid) => <Organization key={param} orgId={param ?? ""} userId={uid} />}</Protected>,
    cloud: <Protected>{() => <CloudReport key={param} id={param ?? ""} />}</Protected>,
    invite: <Invite key={param} token={param ?? ""} />,
  };
  return pages[page] ? <Shell page={page}>{pages[page]}</Shell> : <Landing />;
}

export default function App() {
  return <AuthProvider><Pages /></AuthProvider>;
}
