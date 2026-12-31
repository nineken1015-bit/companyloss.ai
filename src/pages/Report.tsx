import { Download, LoaderCircle, Printer, RotateCcw } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { SaveToAccount } from "../components/SaveToAccount";
import { Badge, Logo, PageTitle, SourceBadge } from "../components/ui";
import { CompanyPicker, NoAnalysis, useAnalysis } from "../components/useAnalysis";
import { fieldName } from "../documents/fields";
import { businessType } from "../data/businessTypes";
import { categoryName } from "../data/categories";
import { date, healthLabel, mnt, pct, riskLabel } from "../lib/format";
import { downloadPdf } from "../lib/pdf";
import { navigate } from "../lib/router";
import { actions } from "../lib/storage";
import type { Analysis, Finding } from "../types";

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

  if (!analysis || !company)
    return (
      <>
        {company && <div className="mb-6 flex justify-center"><CompanyPicker value={company.id} page="report" /></div>}
        <NoAnalysis companyId={company?.id} companyName={company?.name} />
      </>
    );

  return (
    <ReportView key={analysis.id} analysis={analysis} title="Шинжилгээний тайлан" sub="Тайлан энэ төхөөрөмжийн түүхэнд хадгалагдсан."
      before={<CompanyPicker value={company.id} page="report" />}
      actions={<>
        <SaveToAccount analysis={analysis} />
        <button type="button" className="btn-secondary" onClick={() => navigate("history")}>Түүх</button>
        {!company.demo && <button type="button" className="btn-secondary" onClick={() => { actions.setActive(company.id); navigate("register"); }}><RotateCcw size={17} />Тоогоо шинэчлэх</button>}
      </>} />
  );
}

export function ReportView({ analysis, title, sub, before, actions: extra }: { analysis: Analysis; title: string; sub: string; before?: ReactNode; actions?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
        <PageTitle title={title} sub={sub}>
          {before}
          <button type="button" className="btn-primary" onClick={pdf} disabled={busy}>
            {busy ? <LoaderCircle size={17} className="animate-spin" /> : <Download size={17} />}PDF татах
          </button>
          {!("claude" in window) && <button type="button" className="btn-secondary" onClick={() => window.print()}><Printer size={17} />Хэвлэх</button>}
          {extra}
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
            <thead><tr className="border-b border-line text-left text-muted"><th className="py-2">Ангилал</th><th className="py-2 text-right">Эрсдэл</th><th className="py-2 text-right">Илүү дүн, сард</th></tr></thead>
            <tbody>
              {m.categories.map((c) => (
                <tr key={c.id} className="border-b border-line last:border-0">
                  <td className="py-2 pr-2">{categoryName(c.id)}</td>
                  <td className="num py-2 text-right">{c.applicable ? c.risk : "—"}</td>
                  <td className="num py-2 text-right font-bold">{c.applicable ? mnt(c.loss) : "—"}</td>
                </tr>
              ))}
              <tr><td className="pt-2 font-extrabold">Нийт</td><td /><td className="num pt-2 text-right font-extrabold text-loss">{mnt(m.totalLoss)}</td></tr>
            </tbody>
          </table>
          <p className="mt-3 text-xs text-muted">Илүү дүн нь салбарын таамаг жишгээс давсан ба ангилагдаагүй зардал. Нөхөх боломж нь түүний 35–65%. Баталгаатай дүн биш.</p>
        </Block>

        <Block title="Санхүүгийн эрсдэлийн үнэлгээ" source={n.source}><p>{n.riskAssessment}</p></Block>
        <Block title="Алдагдлын гол шалтгаан" source={n.source}><Findings items={n.causes} /></Block>
        <Block title="Далд зардал" source={n.source}>
          <Findings items={n.hiddenExpenses} empty="Далд зардлын тодорхой шинж илрээгүй." />
        </Block>
        <Block title="Санал болгох сайжруулалт" source={n.source}><Findings items={n.improvements} /></Block>
        {!!analysis.evidence?.length && (
          <Block title="Баримтаас баталгаажуулсан утга">
            <ul className="divide-y divide-line text-sm">
              {analysis.evidence.map((e) => (
                <li key={e.field} className="py-2">
                  <div className="flex flex-wrap justify-between gap-x-4">
                    <b>{fieldName(e.field)}</b>
                    <span className="num font-bold">{typeof e.value === "number" ? mnt(e.value) : e.value}</span>
                  </div>
                  <p className="break-words text-xs text-muted">
                    {e.months > 1 && typeof e.documentValue === "number" && `${mnt(e.documentValue)} ÷ ${e.months} сар. `}{e.source}
                  </p>
                </li>
              ))}
            </ul>
          </Block>
        )}
        <p data-pdf-block className="px-1 pb-3 text-xs leading-relaxed text-muted">
          {n.source === "rules" ? "Энэ тайлангийн зөвлөмжийг урьдчилан бичсэн дүрмээр сонгосон. AI загвар ашиглаагүй." : "Зөвлөмжийг Claude AI үүсгэсэн тул алдаатай байж болно. Шалгаж хэрэглэнэ үү."} Мэргэжлийн аудит, санхүүгийн зөвлөгөөг орлохгүй.
        </p>
      </div>
    </>
  );
}
