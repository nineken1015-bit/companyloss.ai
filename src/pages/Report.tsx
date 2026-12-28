import { Download, LoaderCircle, Printer, RotateCcw } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Badge, Logo, PageTitle, SourceBadge } from "../components/ui";
import { CompanyPicker, NoAnalysis, useAnalysis } from "../components/useAnalysis";
import { businessType } from "../data/businessTypes";
import { categoryName } from "../data/categories";
import { date, healthLabel, mnt, pct, riskLabel } from "../lib/format";
import { downloadPdf } from "../lib/pdf";
import { navigate } from "../lib/router";
import { actions } from "../lib/storage";
import type { Finding } from "../types";

function Block({ title, source, children }: { title: string; source?: "calc" | "rules" | "claude"; children: ReactNode }) {
  return (
    <section data-pdf-block className="card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">{title}</h2>
        {source && <SourceBadge source={source} />}
      </div>
      {children}
    </section>
  );
}

function Findings({ items, empty }: { items: Finding[]; empty?: string }) {
  if (!items.length) return <p className="text-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-line">
      {items.map((f, i) => (
        <li key={i} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2.5 first:pt-0 last:pb-0">
          <div className="min-w-0 flex-1 basis-60"><b className="block">{f.title}</b><span className="text-sm text-muted">{f.detail}</span></div>
          {f.amount !== undefined && <span className="num font-extrabold text-loss">{mnt(f.amount)}</span>}
        </li>
      ))}
    </ul>
  );
}

export function Report({ analysisId }: { analysisId: string | null }) {
  const { analysis, company } = useAnalysis(analysisId);
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!analysis || !company)
    return (
      <>
        {company && <div className="mb-6 flex justify-center"><CompanyPicker value={company.id} page="report" /></div>}
        <NoAnalysis companyId={company?.id} companyName={company?.name} />
      </>
    );

  const { metrics: m, narrative: n, input } = analysis;
  const health = healthLabel(m.healthScore);
  const risk = riskLabel(m.riskScore);

  const pdf = async () => {
    setBusy(true);
    setError("");
    try {
      await downloadPdf(ref.current!, `CompanyLoss-${input.name.replace(/[^\p{L}\p{N}]+/gu, "-")}-${analysis.createdAt.slice(0, 10)}.pdf`);
    } catch (e) {
      console.error(e);
      setError("PDF үүсгэж чадсангүй. “Хэвлэх” товчоор PDF болгон хадгалах боломжтой.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="no-print">
        <PageTitle title="Шинжилгээний тайлан" sub="Тайлан автоматаар түүхэнд хадгалагдсан.">
          <CompanyPicker value={company.id} page="report" />
          <button type="button" className="btn-primary" onClick={pdf} disabled={busy}>
            {busy ? <LoaderCircle size={17} className="animate-spin" /> : <Download size={17} />}PDF татах
          </button>
          {!("claude" in window) && <button type="button" className="btn-secondary" onClick={() => window.print()}><Printer size={17} />Хэвлэх</button>}
          <button type="button" className="btn-secondary" onClick={() => navigate("history")}>Түүх</button>
          {!company.demo && <button type="button" className="btn-secondary" onClick={() => navigate(`diagnostic-${company.id}`)}><RotateCcw size={17} />Дахин оношлох</button>}
        </PageTitle>
        {error && <p role="alert" className="mb-4 font-semibold text-loss">{error}</p>}
      </div>

      <div ref={ref} data-pdf-root className="mx-auto max-w-3xl space-y-4">
        <header data-pdf-block className="rounded-2xl bg-navy p-6 text-white">
          <Logo light />
          <h2 className="mt-4 text-2xl font-extrabold">{input.name}</h2>
          <p className="text-sm text-white/70">{businessType(input.businessType).name}. {input.employees} ажилтан. {date(analysis.createdAt)}</p>
          {analysis.demo && <p className="mt-2 text-sm font-bold text-white">Демо тайлан: зохиомол компанийн өгөгдөл.</p>}
        </header>

        <Block title="Бизнесийн эрүүл мэнд" source="calc">
          <div className="flex flex-wrap items-center gap-6">
            <p className="num text-6xl font-extrabold">{m.healthScore}<span className="text-xl text-muted"> / 100</span></p>
            <div className="space-y-2">
              <div><Badge tone={health.tone}>{health.text}</Badge></div>
              <p className="text-sm text-muted">Эрсдэлийн оноо: <b>{m.riskScore} / 100</b> ({risk.text.toLowerCase()})</p>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm sm:grid-cols-4">
            {[["Орлого", mnt(m.revenue)], ["Зарлага", mnt(m.expenses)], ["Цэвэр ашиг", mnt(m.profit)], ["Маржин", pct(m.margin)]].map(([k, v]) => (
              <div key={k}><dt className="text-muted">{k}</dt><dd className="num font-extrabold">{v}</dd></div>
            ))}
          </dl>
        </Block>

        <Block title="Нөхөж болох боломжит дүн" source="calc">
          <p className="num text-2xl font-extrabold text-gain">Сард {mnt(m.savingsLow)} – {mnt(m.savingsHigh)}</p>
          <p className="num text-muted">Жилд {mnt(m.savingsLow * 12)} – {mnt(m.savingsHigh * 12)}</p>
          <table className="mt-4 w-full text-sm">
            <thead><tr className="border-b border-line text-left text-muted"><th className="py-2">Ангилал</th><th className="py-2 text-right">Эрсдэл</th><th className="py-2 text-right">Алдагдал, сард</th></tr></thead>
            <tbody>
              {m.categories.map((c) => (
                <tr key={c.id} className="border-b border-line last:border-0">
                  <td className="py-2 pr-2">{categoryName(c.id)}{c.kind === "opportunity" && " *"}</td>
                  <td className="num py-2 text-right">{c.applicable ? c.risk : "—"}</td>
                  <td className="num py-2 text-right font-bold">{c.applicable ? mnt(c.loss) : "—"}</td>
                </tr>
              ))}
              <tr><td className="pt-2 font-extrabold">Нийт</td><td /><td className="num pt-2 text-right font-extrabold text-loss">{mnt(m.totalLoss)}</td></tr>
            </tbody>
          </table>
          <p className="mt-3 text-xs text-muted">* Алдсан боломж (зардал биш, авч болох байсан ашиг). Нөхөх боломж нь алдагдлын 35–65%. Бүх коэффициент таамаг тул баталгаатай дүн биш.</p>
        </Block>

        <Block title="Санхүүгийн эрсдэлийн үнэлгээ" source={n.source}><p>{n.riskAssessment}</p></Block>
        <Block title="Алдагдлын гол шалтгаан" source={n.source}><Findings items={n.causes} /></Block>
        <Block title="Далд зардал" source={n.source}>
          <Findings items={n.hiddenExpenses} empty="Далд зардлын тодорхой шинж илрээгүй." />
          {n.source === "rules" && n.hiddenExpenses.some((f) => f.amount !== undefined) && <p className="mt-3 text-xs text-muted">Дүнтэй мөрүүд таны тооноос тооцоологдсон. Салбарын жишиг нь таамаг бөгөөд эдгээр дүн дээрх нийт алдагдалд нэмэгдээгүй.</p>}
        </Block>
        <Block title="Санал болгох сайжруулалт" source={n.source}><Findings items={n.improvements} /></Block>
        <Block title="30 хоногийн сайжруулах төлөвлөгөө" source={n.source}>
          <div className="space-y-4">
            {n.plan.map((w) => (
              <div key={w.week}>
                <h3 className="font-bold">{w.week}-р долоо хоног: {w.theme}</h3>
                <ul className="mt-1.5 space-y-1">
                  {w.tasks.map((task, i) => {
                    const key = `${w.week}:${i}`, done = analysis.donePlan.includes(key);
                    return (
                      <li key={key}>
                        <label className="flex cursor-pointer gap-2.5 py-1 text-sm">
                          <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-violet" checked={done} onChange={() => actions.togglePlan(analysis.id, key)} />
                          <span className={done ? "text-muted line-through" : ""}>{task}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </Block>
        <p data-pdf-block className="px-1 pb-3 text-xs leading-relaxed text-muted">
          {n.source === "rules" ? "Энэ тайлангийн зөвлөмжийг урьдчилан бичсэн дүрмээр сонгосон. AI загвар ашиглаагүй." : "Зөвлөмжийг Claude AI үүсгэсэн тул алдаатай байж болно. Шалгаж хэрэглэнэ үү."} Мэргэжлийн аудит, санхүүгийн зөвлөгөөг орлохгүй.
        </p>
      </div>
    </>
  );
}
