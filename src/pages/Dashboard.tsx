import { AlertTriangle, Banknote, Percent, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { useState } from "react";
import { CategoryRadar, ExpenseDonut, MoneyBars } from "../components/charts";
import { Badge, PageTitle, ScoreRing, SourceBadge } from "../components/ui";
import { CompanyPicker, NoAnalysis, useAnalysis } from "../components/useAnalysis";
import { CATEGORIES, categoryName } from "../data/categories";
import { date, healthLabel, mnt, pct, riskLabel } from "../lib/format";
import { navigate } from "../lib/router";

const TONE_COLOR = { gain: "#0E7A5A", warn: "#D08700", loss: "#C9363F" };

export function Dashboard({ analysisId }: { analysisId: string | null }) {
  const { analysis, company } = useAnalysis(analysisId);
  const [selected, setSelected] = useState<string | null>(null);

  if (!analysis || !company)
    return (
      <>
        {company && <div className="mb-6 flex justify-center"><CompanyPicker value={company.id} page="dashboard" /></div>}
        <NoAnalysis companyId={company?.id} companyName={company?.name} />
      </>
    );

  const { metrics: m, input } = analysis;
  const risk = riskLabel(m.riskScore);
  const health = healthLabel(m.healthScore);
  const weakest = [...m.categories].filter((c) => c.applicable).sort((a, b) => b.risk - a.risk)[0];
  const detail = m.categories.find((c) => c.id === selected) ?? weakest;

  const kpis = [
    { label: "Сарын нийт орлого", value: mnt(m.revenue), icon: Banknote },
    { label: "Сарын нийт зарлага", value: mnt(m.expenses), icon: Wallet },
    { label: "Цэвэр ашиг", value: mnt(m.profit), icon: m.profit >= 0 ? TrendingUp : TrendingDown, tone: m.profit >= 0 ? "text-gain" : "text-loss", note: "Орлого − зарлага" },
    { label: "Ашгийн маржин", value: pct(m.margin), icon: Percent, tone: m.margin >= 0 ? "" : "text-loss", note: "Ашиг ÷ орлого" },
    { label: "Боломжит алдагдал, сард", value: mnt(m.totalLoss), icon: TrendingDown, tone: "text-loss", note: "Жишгээс давсан ба ангилагдаагүй зардал" },
    { label: "Бизнесийн эрсдэлийн оноо", value: `${m.riskScore} / 100`, icon: AlertTriangle, badge: <Badge tone={risk.tone}>{risk.text} эрсдэл</Badge> },
  ];

  return (
    <>
      <PageTitle title="Хяналтын самбар" sub={<span className="flex flex-wrap items-center gap-2">{date(analysis.createdAt)}-ны шинжилгээ {analysis.demo && <Badge tone="warn">Демо өгөгдөл</Badge>} <SourceBadge source="calc" /></span>}>
        <CompanyPicker value={company.id} page="dashboard" />
        <button type="button" className="btn-primary" onClick={() => navigate(`report-${analysis.id}`)}>Тайлан үзэх</button>
      </PageTitle>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map(({ label, value, icon: Icon, tone, note, badge }) => (
          <div key={label} className="card animate-rise">
            <div className="flex items-center justify-between text-muted"><span className="text-sm font-semibold">{label}</span><Icon size={19} aria-hidden /></div>
            <p className={`num mt-2 break-words text-2xl font-extrabold ${tone ?? ""}`}>{value}</p>
            <div className="mt-1 min-h-[1.5rem] text-xs text-muted">{badge ?? note}</div>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="card min-w-0">
          <h2 className="mb-3 font-extrabold">Орлого, зарлага, ашиг</h2>
          <MoneyBars data={[
            { name: "Орлого", value: m.revenue, color: "#2F6FEB" },
            { name: "Зарлага", value: m.expenses, color: "#0B1437" },
            { name: "Ашиг", value: m.profit, color: m.profit >= 0 ? "#0E7A5A" : "#C9363F" },
            { name: "Алдагдал", value: m.totalLoss, color: "#E58A90" },
          ]} />
        </section>
        <section className="card min-w-0">
          <h2 className="mb-3 font-extrabold">Зардлын бүтэц</h2>
          <ExpenseDonut data={[
            { name: "Бараа материал", value: input.inventory },
            { name: "Цалин", value: input.salaries },
            { name: "Түрээс", value: input.rent },
            { name: "Маркетинг", value: input.marketing },
            { name: "Бусад", value: input.other },
            { name: "Ангилагдаагүй", value: m.unclassified },
          ]} />
        </section>
        <section className="card flex flex-col items-center text-center">
          <h2 className="self-start font-extrabold">Эрүүл мэндийн оноо</h2>
          <div className="my-3"><ScoreRing score={m.healthScore} color={TONE_COLOR[health.tone]} label="Эрүүл мэндийн оноо" /></div>
          <Badge tone={health.tone}>{health.text}</Badge>
          <p className="mt-3 max-w-sm text-xs text-muted">100 − эрсдэлийн оноо {m.riskScore}. Эрсдэл нь 70% маржин, 30% зардлын бүтцээс бүрдэнэ.</p>
        </section>
        <section className="card min-w-0">
          <h2 className="font-extrabold">Ангиллын гүйцэтгэл</h2>
          <p className="text-xs text-muted">Өндөр байх тусам сайн (100 − эрсдэл).</p>
          <CategoryRadar data={CATEGORIES.map((c) => ({ name: c.short, value: 100 - m.categories.find((x) => x.id === c.id)!.risk }))} />
        </section>
      </div>

      <section className="card mt-4">
        <h2 className="font-extrabold">Ангилал бүрийн алдагдал</h2>
        <p className="text-sm text-muted">Мөр дээр дарж тооцооны үндсийг харна.</p>
        <div className="mt-3 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <ul className="space-y-1">
            {m.categories.map((c) => {
              const r = riskLabel(c.risk);
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => setSelected(c.id)} aria-pressed={detail.id === c.id}
                    className={`w-full rounded-xl border p-3 text-left transition ${detail.id === c.id ? "border-violet bg-violet-soft/50" : "border-transparent hover:bg-mist"}`}>
                    <span className="flex flex-wrap justify-between gap-x-3 text-sm font-bold"><span>{categoryName(c.id)}</span><span className="num">{c.applicable ? mnt(c.loss) : "Хамаарахгүй"}</span></span>
                    <span className="mt-2 block h-2 rounded-full bg-line"><span className="block h-full rounded-full transition-all duration-700" style={{ width: `${c.risk}%`, background: TONE_COLOR[r.tone] }} /></span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="self-start rounded-xl bg-mist p-5">
            <h3 className="font-extrabold">{categoryName(detail.id)}</h3>
            {detail.applicable ? (
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-muted">Эрсдэл</dt><dd className="font-bold">{detail.risk} / 100</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Орлогод эзлэх</dt><dd className="num font-bold">{pct(detail.share * 100)}</dd></div>
                {detail.bench > 0 && <div className="flex justify-between gap-3"><dt className="text-muted">Таамаг жишиг</dt><dd className="num font-bold">{pct(detail.bench * 100)}</dd></div>}
                <div className="flex justify-between gap-3"><dt className="text-muted">Илүү дүн, сард</dt><dd className="num font-bold">{mnt(detail.loss)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Нөхөх боломж</dt><dd className="num text-right font-bold text-gain">{mnt(detail.savingsLow)} – {mnt(detail.savingsHigh)}</dd></div>
              </dl>
            ) : <p className="mt-2 text-sm text-muted">Бараа материалын зардалгүй тул нийт оноонд тооцоогүй.</p>}
          </div>
        </div>
      </section>
    </>
  );
}
