import { LogOut, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { authApi } from "../../auth/api";
import { useAuth } from "../../auth/AuthProvider";
import { Badge, Modal, PageTitle } from "../../components/ui";
import { navigate } from "../../lib/router";
import { orgApi } from "../../org/api";
import { ROLE_NAMES } from "../../org/permissions";
import { EMPTY_ORG, OrgFormFields } from "./OrgFormFields";
import { ReportList } from "./ReportList";
import { ErrorText, Spinner, useAction, useLoad } from "./shared";

export function Account({ userId }: { userId: string }) {
  const { user } = useAuth();
  const orgs = useLoad(() => orgApi.myOrgs(userId), [userId]);
  const reports = useLoad(() => orgApi.reports(null), [userId]);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY_ORG);
  const { busy, error, run } = useAction();

  const create = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => navigate(`org-${await orgApi.create(form)}`));
  };

  return (
    <>
      <PageTitle title="Миний самбар" sub={user?.email}>
        <button type="button" className="btn-primary" onClick={() => navigate("register")}>Шинэ шинжилгээ</button>
        <button type="button" className="btn-secondary" onClick={() => run(async () => { await authApi.signOut(); navigate("home"); })}><LogOut size={17} />Гарах</button>
      </PageTitle>

      <section className="card mb-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold">Байгууллагууд</h2>
          <button type="button" className="btn-secondary" onClick={() => setCreating(true)}><Plus size={17} />Байгууллага үүсгэх</button>
        </div>
        <ErrorText>{orgs.error}</ErrorText>
        {!orgs.data ? !orgs.error && <Spinner /> : !orgs.data.length ? <p className="text-muted">Та байгууллагад нэгдээгүй байна. Шинээр үүсгэх эсвэл урилга хүлээн авна уу.</p> : (
          <ul className="divide-y divide-line">
            {orgs.data.map(({ role, organization: o }) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div><p className="font-bold">{o.name} <Badge tone="violet">{ROLE_NAMES[role]}</Badge></p><p className="text-sm text-muted">{o.industry}</p></div>
                <button type="button" className="btn-secondary" onClick={() => navigate(`org-${o.id}`)}>Нээх</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="mb-3 text-lg font-extrabold">Хувийн тайлангууд</h2>
        <ErrorText>{reports.error}</ErrorText>
        {reports.data ? <ReportList rows={reports.data.rows} canDelete={() => true} onChange={reports.reload} /> : !reports.error && <Spinner />}
      </section>

      {creating && (
        <Modal title="Байгууллага үүсгэх" onClose={() => setCreating(false)}>
          <form onSubmit={create}>
            <OrgFormFields value={form} onChange={setForm} />
            <p className="mt-3 text-sm text-muted">Лого нэмэхийг үүсгэсний дараа тохиргооноос хийнэ.</p>
            <ErrorText>{error}</ErrorText>
            <button type="submit" className="btn-primary mt-4" disabled={busy}>Үүсгэх</button>
          </form>
        </Modal>
      )}
    </>
  );
}
