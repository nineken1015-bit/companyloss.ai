import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { CountBars } from "../../components/charts";
import { Badge, Confirm, PageTitle } from "../../components/ui";
import { BUSINESS_TYPES, businessType } from "../../data/businessTypes";
import { CATEGORIES } from "../../data/categories";
import { date, healthLabel, mnt } from "../../lib/format";
import { navigate } from "../../lib/router";
import { actions, latestAnalysis, useStore } from "../../lib/storage";
import { QuestionManager } from "./QuestionManager";

/** АНХААР: энэ нь зөвхөн демо түгжээ. Бодит хамгаалалтыг сервер талд хийнэ. */
const DEMO_PIN = "1234";
const FLAG = "companyloss-ai:admin";
const unlocked = () => { try { return sessionStorage.getItem(FLAG) === "1"; } catch { return false; } };

const TABS = [["stats", "Статистик"], ["companies", "Компаниуд"], ["analyses", "Шинжилгээнүүд"], ["questions", "Асуулга"]] as const;

export function Admin() {
  const state = useStore();
  const [open, setOpen] = useState(unlocked);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("stats");
  const [query, setQuery] = useState("");
  const [confirm, setConfirm] = useState<{ title: string; message: string; run: () => void } | null>(null);

  if (!open) {
    const login = (e: FormEvent) => {
      e.preventDefault();
      if (pin !== DEMO_PIN) return setError("Код буруу байна.");
      try { sessionStorage.setItem(FLAG, "1"); } catch { /* хадгалахгүй */ }
      setOpen(true);
    };
    return (
      <form onSubmit={login} className="card mx-auto max-w-sm">
        <h1 className="text-xl font-extrabold">Админ самбар</h1>
        <p className="mt-1 text-sm text-muted">Демо код: <b>{DEMO_PIN}</b>. Энэ нь бодит хамгаалалт биш.</p>
        <label htmlFor="pin" className="mb-1.5 mt-4 block text-sm font-bold">Нэвтрэх код</label>
        <input id="pin" type="password" inputMode="numeric" className="input" value={pin} onChange={(e) => { setPin(e.target.value); setError(""); }} />
        {error && <p role="alert" className="mt-1 text-sm font-semibold text-loss">{error}</p>}
        <button type="submit" className="btn-primary mt-4 w-full">Нэвтрэх</button>
      </form>
    );
  }

  const latest = state.companies.flatMap((c) => latestAnalysis(state, c.id) ?? []);
  const average = (values: number[]) => (values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0);
  const match = (name: string) => name.toLowerCase().includes(query.trim().toLowerCase());
  const nameOf = (id: string) => state.companies.find((c) => c.id === id)?.name ?? "Тодорхойгүй";
  const view = (companyId: string, analysisId: string) => { actions.setActive(companyId); navigate(`report-${analysisId}`); };

  const companies = state.companies.filter((c) => match(c.name));
  const analyses = state.analyses.filter((a) => match(nameOf(a.companyId))).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      <PageTitle title="Админ самбар" sub="Энэ хөтөч дээр хадгалагдсан өгөгдөл.">
        <button type="button" className="btn-secondary" onClick={() => setConfirm({ title: "Өгөгдөл шинэчлэх", message: "Бүх компани, тайлан, асуулгын өөрчлөлт устаж, демо өгөгдөл сэргэнэ.", run: actions.resetAll })}>Демо төлөвт буцаах</button>
        <button type="button" className="btn-secondary" onClick={() => { try { sessionStorage.removeItem(FLAG); } catch { /* */ } setOpen(false); setPin(""); }}>Гарах</button>
      </PageTitle>
      <div role="tablist" className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => { setTab(id); setQuery(""); }}
            className={`shrink-0 border-b-2 px-4 py-2.5 text-sm font-bold ${tab === id ? "border-violet text-violet" : "border-transparent text-muted"}`}>{label}</button>
        ))}
      </div>

      {tab === "stats" && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              ["Бүртгэлтэй компани", state.companies.length],
              ["Дууссан шинжилгээ", state.analyses.length],
              ["Дундаж эрүүл мэндийн оноо", latest.length ? average(latest.map((a) => a.metrics.healthScore)) : "—"],
              ["Нийт боломжит алдагдал, сард", mnt(latest.reduce((s, a) => s + a.metrics.totalLoss, 0))],
            ].map(([label, value]) => (
              <div key={label} className="card"><p className="text-sm text-muted">{label}</p><p className="num mt-1 break-words text-2xl font-extrabold">{value}</p></div>
            ))}
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <section className="card min-w-0">
              <h2 className="mb-2 font-extrabold">Бизнесийн төрлөөр</h2>
              <CountBars label="Компани" data={BUSINESS_TYPES.map((t) => ({ name: t.name.split(",")[0], value: state.companies.filter((c) => c.businessType === t.id).length })).filter((d) => d.value)} />
            </section>
            <section className="card min-w-0">
              <h2 className="mb-2 font-extrabold">Ангиллын дундаж эрсдэл</h2>
              <CountBars label="Эрсдэл" data={CATEGORIES.map((c) => ({ name: c.short, value: average(latest.flatMap((a) => a.metrics.categories.filter((x) => x.id === c.id && x.applicable).map((x) => x.risk))) }))} />
            </section>
          </div>
          <p className="mt-3 text-xs text-muted">Дундаж, нийлбэрийг компани бүрийн хамгийн сүүлийн шинжилгээгээр тооцсон.</p>
        </>
      )}

      {(tab === "companies" || tab === "analyses") && (
        <>
          <input type="search" className="input mb-3 max-w-sm" placeholder="Компанийн нэрээр хайх" aria-label="Компанийн нэрээр хайх" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="card overflow-x-auto !p-2">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-line">
                  {(tab === "companies" ? ["Компани", "Төрөл", "Орлого, сард", "Ажилтан", "Бүртгэсэн", ""] : ["Компани", "Огноо", "Оноо", "Эрсдэл", "Алдагдал, сард", ""]).map((h, i) => <th key={i} className="th">{h}</th>)}
                </tr>
              </thead>
              <tbody className="num">
                {tab === "companies" && companies.map((c) => {
                  const a = latestAnalysis(state, c.id);
                  return (
                    <tr key={c.id} className="border-b border-line last:border-0">
                      <td className="td font-bold">{c.name} {c.demo && <Badge tone="warn">Демо</Badge>}</td>
                      <td className="td">{businessType(c.businessType).name}</td>
                      <td className="td">{mnt(c.revenue)}</td>
                      <td className="td">{c.employees}</td>
                      <td className="td">{date(c.createdAt).slice(0, 10)}</td>
                      <td className="td"><div className="flex justify-end gap-2">
                        {a ? <button type="button" className="btn-secondary" onClick={() => view(c.id, a.id)}>Тайлан</button> : <span className="self-center text-xs text-muted">Шинжилгээгүй</span>}
                        <button type="button" className="btn-danger !px-3" aria-label={`${c.name} устгах`} onClick={() => setConfirm({ title: "Компани устгах", message: `“${c.name}” компани, түүний бүх тайланг устгах уу?`, run: () => actions.deleteCompany(c.id) })}><Trash2 size={16} /></button>
                      </div></td>
                    </tr>
                  );
                })}
                {tab === "analyses" && analyses.map((a) => (
                  <tr key={a.id} className="border-b border-line last:border-0">
                    <td className="td font-bold">{nameOf(a.companyId)}</td>
                    <td className="td">{date(a.createdAt)}</td>
                    <td className="td"><Badge tone={healthLabel(a.metrics.healthScore).tone}>{a.metrics.healthScore}</Badge></td>
                    <td className="td">{a.metrics.riskScore}</td>
                    <td className="td">{mnt(a.metrics.totalLoss)}</td>
                    <td className="td"><div className="flex justify-end gap-2">
                      <button type="button" className="btn-secondary" onClick={() => view(a.companyId, a.id)}>Тайлан</button>
                      <button type="button" className="btn-danger !px-3" aria-label="Шинжилгээ устгах" onClick={() => setConfirm({ title: "Шинжилгээ устгах", message: "Энэ шинжилгээг устгах уу?", run: () => actions.deleteAnalysis(a.id) })}><Trash2 size={16} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!(tab === "companies" ? companies : analyses).length && <p className="p-6 text-center text-muted">Илэрц олдсонгүй.</p>}
          </div>
        </>
      )}

      {tab === "questions" && <QuestionManager />}
      {confirm && <Confirm title={confirm.title} message={confirm.message} confirmLabel="Тийм, үргэлжлүүлэх" onConfirm={confirm.run} onClose={() => setConfirm(null)} />}
    </>
  );
}
