import { Building2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Badge, Confirm, Empty, PageTitle } from "../../components/ui";
import { date } from "../../lib/format";
import { navigate } from "../../lib/router";
import { LOGO_TYPES, orgApi, type Member, type Org } from "../../org/api";
import { can, ROLE_NAMES, type Role } from "../../org/permissions";
import { OrgFormFields } from "./OrgFormFields";
import { ReportList } from "./ReportList";
import { ErrorText, Field, Spinner, useAction, useLoad } from "./shared";

type Tab = "overview" | "members" | "invites" | "settings";
const TABS: [Tab, string][] = [["overview", "Тойм"], ["members", "Гишүүд"], ["invites", "Урилга"], ["settings", "Тохиргоо"]];

export function Organization({ orgId, userId }: { orgId: string; userId: string }) {
  const orgs = useLoad(() => orgApi.myOrgs(userId), [userId]);
  const [tab, setTab] = useState<Tab>("overview");
  const current = orgs.data?.find((m) => m.organization.id === orgId);

  if (orgs.error) return <ErrorText>{orgs.error}</ErrorText>;
  if (!orgs.data) return <Spinner />;
  if (!current) return <Empty title="Байгууллага олдсонгүй" text="Та энэ байгууллагын гишүүн биш байна."
    action={<button type="button" className="btn-primary" onClick={() => navigate("account")}>Миний самбар</button>} />;

  const { organization: org, role } = current;
  const tabs = TABS.filter(([t]) => t !== "invites" || can.manageMembers(role));

  return (
    <>
      <PageTitle title={org.name} sub={<>Таны эрх: <b>{ROLE_NAMES[role]}</b></>}>
        {orgs.data.length > 1 && (
          <select aria-label="Байгууллага сонгох" className="input !w-auto max-w-full !text-sm font-bold" value={org.id} onChange={(e) => navigate(`org-${e.target.value}`)}>
            {orgs.data.map((m) => <option key={m.organization.id} value={m.organization.id}>{m.organization.name}</option>)}
          </select>
        )}
        <button type="button" className="btn-secondary" onClick={() => navigate("account")}>Миний самбар</button>
      </PageTitle>
      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {tabs.map(([t, label]) => <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? "btn-primary" : "btn-secondary"} onClick={() => setTab(t)}>{label}</button>)}
      </div>
      {tab === "overview" && <Overview org={org} role={role} userId={userId} />}
      {tab === "members" && <Members orgId={org.id} role={role} userId={userId} onSelfChange={orgs.reload} />}
      {tab === "invites" && can.manageMembers(role) && <Invites orgId={org.id} role={role} />}
      {tab === "settings" && <Settings key={org.id} org={org} role={role} onChange={orgs.reload} />}
    </>
  );
}

function LogoImage({ path }: { path: string | null }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let live = true;
    setUrl("");
    if (path) orgApi.logoUrl(path).then((u) => live && setUrl(u), () => {});
    return () => { live = false; };
  }, [path]);
  return url ? <img src={url} alt="Байгууллагын лого" className="h-16 w-16 rounded-xl border border-line object-contain" />
    : <span className="grid h-16 w-16 place-items-center rounded-xl bg-violet-soft text-violet-deep"><Building2 aria-hidden /></span>;
}

function Overview({ org, role, userId }: { org: Org; role: Role; userId: string }) {
  const reports = useLoad(() => orgApi.reports(org.id, 10), [org.id]);
  const members = useLoad(() => orgApi.members(org.id), [org.id]);
  return (
    <>
      <section className="card mb-4 flex flex-wrap items-center gap-6">
        <LogoImage path={org.logo_path} />
        <dl className="grid flex-1 grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {[["Нийт шинжилгээ", reports.data?.total ?? "…"], ["Гишүүд", members.data?.length ?? "…"], ["Салбар", org.industry], ["Ажилтан", org.company_size],
            ["Улс", org.country], ["Имэйл", org.company_email], ["Регистр", org.registration_number ?? "—"]].map(([k, v]) => (
            <div key={k} className="min-w-0"><dt className="text-muted">{k}</dt><dd className="break-words font-extrabold">{v}</dd></div>
          ))}
        </dl>
      </section>
      <section className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold">Сүүлийн тайлангууд</h2>
          {can.createReport(role) && <button type="button" className="btn-primary" onClick={() => navigate("register")}>Шинэ шинжилгээ</button>}
        </div>
        <ErrorText>{reports.error || members.error}</ErrorText>
        {reports.data ? <ReportList rows={reports.data.rows} canDelete={(r) => can.manageReport(role, r.created_by === userId)} onChange={reports.reload} /> : !reports.error && <Spinner />}
      </section>
    </>
  );
}

function Members({ orgId, role, userId, onSelfChange }: { orgId: string; role: Role; userId: string; onSelfChange: () => void }) {
  const members = useLoad(() => orgApi.members(orgId), [orgId]);
  const { busy, error, run } = useAction();
  const [removing, setRemoving] = useState<Member | null>(null);

  const change = (m: Member, next: Role) => run(async () => {
    await orgApi.setRole(m.id, next);
    members.reload();
    if (m.user_id === userId) onSelfChange();
  });
  const remove = (m: Member) => run(async () => {
    await orgApi.removeMember(m.id);
    if (m.user_id === userId) navigate("account");
    else members.reload();
  });

  return (
    <section className="card">
      <ErrorText>{error || members.error}</ErrorText>
      {!members.data ? !members.error && <Spinner /> : (
        <ul className="divide-y divide-line">
          {members.data.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0"><p className="font-bold">{m.profile?.full_name || m.profile?.email}{m.user_id === userId && " (та)"}</p><p className="break-all text-sm text-muted">{m.profile?.email}</p></div>
              <div className="flex gap-2">
                {can.manageMember(role, m.role)
                  ? <select aria-label={`${m.profile?.email} эрх`} className="input !w-auto !text-sm" value={m.role} disabled={busy} onChange={(e) => void change(m, e.target.value as Role)}>
                      {can.assignableRoles(role).map((r) => <option key={r} value={r}>{ROLE_NAMES[r]}</option>)}
                    </select>
                  : <Badge tone="violet">{ROLE_NAMES[m.role]}</Badge>}
                {(m.user_id === userId || can.manageMember(role, m.role)) &&
                  <button type="button" className="btn-danger" disabled={busy} onClick={() => setRemoving(m)}>{m.user_id === userId ? "Гарах" : "Хасах"}</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {removing && <Confirm title={removing.user_id === userId ? "Байгууллагаас гарах" : "Гишүүн хасах"} message={removing.profile?.email ?? ""} confirmLabel="Батлах"
        onClose={() => setRemoving(null)} onConfirm={() => void remove(removing)} />}
    </section>
  );
}

function Invites({ orgId, role }: { orgId: string; role: Role }) {
  const list = useLoad(() => orgApi.invitations(orgId), [orgId]);
  const { busy, error, run } = useAction();
  const [email, setEmail] = useState("");
  const [next, setNext] = useState<Role>("VIEWER");
  const [result, setResult] = useState<{ sent: boolean; link: string; email: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setResult(null);
    setCopied(false);
    void run(async () => {
      const r = await orgApi.invite(orgId, email.trim(), next);
      setResult({ ...r, email: email.trim() });
      setEmail("");
      list.reload();
    });
  };

  return (
    <>
      <form className="card mb-4" onSubmit={submit}>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1 basis-60"><Field label="Урих имэйл" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <label className="text-sm font-bold">Эрх
            <select className="input mt-1.5 font-normal" value={next} onChange={(e) => setNext(e.target.value as Role)}>
              {can.invitableRoles(role).map((r) => <option key={r} value={r}>{ROLE_NAMES[r]}</option>)}
            </select>
          </label>
          <button type="submit" className="btn-primary" disabled={busy}>Урих</button>
        </div>
        <ErrorText>{error}</ErrorText>
        {result && (
          <div role="status" className={`mt-4 rounded-xl p-3 text-sm ${result.sent ? "bg-gain-soft text-gain" : "bg-warn-soft text-warn"}`}>
            <p className="font-bold">{result.sent ? `Урилга ${result.email} руу илгээгдлээ.` : "Урилга үүслээ, гэхдээ имэйл илгээгдсэнгүй. Холбоосыг өөрөө дамжуулна уу."}</p>
            {!result.sent && <>
              <p className="my-2 break-all font-mono text-xs text-navy">{result.link}</p>
              <button type="button" className="btn-secondary" onClick={() => navigator.clipboard.writeText(result.link).then(() => setCopied(true), () => {})}>{copied ? "Хуулсан" : "Холбоос хуулах"}</button>
              <p className="mt-2">Холбоос дахин харагдахгүй. Зөвхөн {result.email} хаягаар баталгаажсан хүн ашиглаж чадна.</p>
            </>}
          </div>
        )}
      </form>
      <section className="card">
        <h2 className="mb-2 text-lg font-extrabold">Хүлээгдэж буй урилга</h2>
        <ErrorText>{list.error}</ErrorText>
        {!list.data ? !list.error && <Spinner /> : !list.data.length ? <p className="text-muted">Хүлээгдэж буй урилга алга.</p> : (
          <ul className="divide-y divide-line">
            {list.data.map((i) => {
              const expired = Date.parse(i.expires_at) <= Date.now();
              return (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div><p className="break-all font-bold">{i.email}</p><p className="text-sm text-muted">{ROLE_NAMES[i.role]}. {expired ? "Хугацаа дууссан" : `${date(i.expires_at)} хүртэл`}</p></div>
                  <button type="button" className="btn-danger" disabled={busy} onClick={() => run(async () => { await orgApi.cancelInvitation(i.id); list.reload(); })}>Цуцлах</button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

function Settings({ org, role, onChange }: { org: Org; role: Role; onChange: () => void }) {
  const [form, setForm] = useState({ name: org.name, registration_number: org.registration_number ?? "", country: org.country, industry: org.industry, company_email: org.company_email, company_size: org.company_size });
  const { busy, error, run } = useAction();
  const [saved, setSaved] = useState(false);
  const [logoError, setLogoError] = useState("");
  const [confirm, setConfirm] = useState(false);

  if (!can.editOrg(role)) return <section className="card text-muted">Тохиргоог зөвхөн эзэмшигч болон админ өөрчилнө.</section>;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    void run(async () => {
      await orgApi.update(org.id, { ...form, name: form.name.trim(), registration_number: form.registration_number.trim() || null });
      setSaved(true);
      onChange();
    });
  };
  const logo = (file?: File) => {
    if (!file) return;
    setLogoError("");
    if (!LOGO_TYPES[file.type] || file.size > 1024 * 1024) return setLogoError("PNG, JPG эсвэл WEBP, 1MB хүртэл зураг сонгоно уу.");
    void run(async () => { await orgApi.uploadLogo(org, file); onChange(); });
  };

  return (
    <>
      <form className="card mb-4" onSubmit={submit}>
        <OrgFormFields value={form} onChange={setForm} />
        <ErrorText>{error}</ErrorText>
        <button type="submit" className="btn-primary mt-4" disabled={busy}>Хадгалах</button>
        {saved && <span role="status" className="ml-3 text-sm font-bold text-gain">Хадгалагдлаа</span>}
      </form>
      <section className="card mb-4 flex flex-wrap items-center gap-4">
        <LogoImage path={org.logo_path} />
        <label className="text-sm font-bold">Лого (PNG, JPG, WEBP, 1MB хүртэл)
          <input type="file" accept={Object.keys(LOGO_TYPES).join(",")} className="mt-1.5 block text-sm font-normal" disabled={busy} onChange={(e) => logo(e.target.files?.[0])} />
        </label>
        <ErrorText>{logoError}</ErrorText>
      </section>
      {can.deleteOrg(role) && (
        <section className="card">
          <button type="button" className="btn-danger" disabled={busy} onClick={() => setConfirm(true)}>Байгууллагыг устгах</button>
          {confirm && <Confirm title="Байгууллагыг устгах" message={`“${org.name}” байгууллагын гишүүд, урилга, бүх тайлан устана. Сэргээх боломжгүй.`} confirmLabel="Устгах"
            onClose={() => setConfirm(false)} onConfirm={() => void run(async () => { await orgApi.remove(org); navigate("account"); })} />}
        </section>
      )}
    </>
  );
}
