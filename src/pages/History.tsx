import { Trash2 } from "lucide-react";
import { useState } from "react";
import { TrendLine } from "../components/charts";
import { Badge, Confirm, PageTitle } from "../components/ui";
import { CompanyPicker, NoAnalysis, useAnalysis } from "../components/useAnalysis";
import { date, healthLabel, mnt } from "../lib/format";
import { navigate } from "../lib/router";
import { actions } from "../lib/storage";

export function HistoryPage() {
  const { state, company } = useAnalysis(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const items = state.analyses.filter((a) => a.companyId === company?.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return (
    <>
      <PageTitle title="Тайлангийн түүх" sub="Шинжилгээ бүр энэ төхөөрөмжид хадгалагдана.">
        {company && <CompanyPicker value={company.id} page="history" />}
      </PageTitle>
      {!items.length ? <NoAnalysis companyId={company?.id} companyName={company?.name} /> : (
        <>
          {items.length > 1 && (
            <section className="card mb-4">
              <h2 className="mb-2 font-extrabold">Онооны өөрчлөлт</h2>
              <TrendLine data={items.map((a) => ({ name: date(a.createdAt).slice(5, 10), health: a.metrics.healthScore, risk: a.metrics.riskScore }))} />
              <p className="text-xs text-muted">Нил ягаан: эрүүл мэндийн оноо. Улаан тасархай: эрсдэлийн оноо.</p>
            </section>
          )}
          <ul className="space-y-3">
            {[...items].reverse().map((a) => {
              const health = healthLabel(a.metrics.healthScore);
              return (
                <li key={a.id} className="card flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="flex flex-wrap items-center gap-2 font-extrabold">{date(a.createdAt)} <Badge tone={health.tone}>{a.metrics.healthScore}/100 {health.text}</Badge>{a.demo && <Badge tone="warn">Демо</Badge>}</p>
                    <p className="num mt-1 text-sm text-muted">Ашиг {mnt(a.metrics.profit)}, боломжит алдагдал {mnt(a.metrics.totalLoss)}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" className="btn-secondary" onClick={() => navigate(`dashboard-${a.id}`)}>Самбар</button>
                    <button type="button" className="btn-primary" onClick={() => navigate(`report-${a.id}`)}>Тайлан</button>
                    <button type="button" className="btn-danger !px-3" aria-label={`${date(a.createdAt)} тайланг устгах`} onClick={() => setRemoving(a.id)}><Trash2 size={17} /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {removing && <Confirm title="Тайлан устгах" message="Энэ тайланг устгавал сэргээх боломжгүй." confirmLabel="Устгах" onConfirm={() => actions.deleteAnalysis(removing)} onClose={() => setRemoving(null)} />}
    </>
  );
}
