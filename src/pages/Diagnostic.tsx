import { Check, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { Empty, PageTitle } from "../components/ui";
import { CATEGORIES } from "../data/categories";
import { navigate } from "../lib/router";
import { actions, useStore } from "../lib/storage";

export function Diagnostic({ companyId }: { companyId: string | null }) {
  const { companies, questions, drafts, activeCompanyId } = useStore();
  const company = companies.find((c) => c.id === (companyId ?? activeCompanyId));
  const [step, setStep] = useState(0);
  const [showMissing, setShowMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!company)
    return <Empty title="Эхлээд бизнесээ бүртгэнэ үү" text="Оношилгоо таны орлого, зардалд тулгуурлана." action={<button type="button" className="btn-primary" onClick={() => navigate("register")}>Бүртгүүлэх</button>} />;

  const answers = drafts[company.id] ?? {};
  const active = questions.filter((q) => q.active);
  const groups = CATEGORIES.map((c) => ({ ...c, items: active.filter((q) => q.category === c.id) })).filter((g) => g.items.length);
  const current = groups[Math.min(step, groups.length - 1)];
  const answered = active.filter((q) => answers[q.id] !== undefined).length;
  const offset = groups.slice(0, step).reduce((a, g) => a + g.items.length, 0);
  const last = step >= groups.length - 1;

  const goTo = (i: number) => { setStep(i); setShowMissing(false); window.scrollTo({ top: 0 }); };

  const next = async () => {
    const missing = current.items.find((q) => answers[q.id] === undefined);
    if (missing) {
      setShowMissing(true);
      document.getElementById(missing.id)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!last) return goTo(step + 1);
    const incomplete = groups.findIndex((g) => g.items.some((q) => answers[q.id] === undefined));
    if (incomplete >= 0) { goTo(incomplete); setShowMissing(true); return; }
    setBusy(true);
    setError("");
    try {
      const id = await actions.completeAnalysis(company.id);
      navigate(`dashboard-${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Алдаа гарлаа. Дахин оролдоно уу.");
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Бизнесийн оношилгоо" sub={`${company.name}. Одоогийн бодит байдалд хамгийн ойр хариултыг сонгоно уу.`} />
      <div className="mb-5">
        <div className="mb-2 flex justify-between text-sm font-bold"><span>{answered} / {active.length} хариулсан</span><span>{Math.round((answered / active.length) * 100)}%</span></div>
        <div className="h-2 rounded-full bg-line" role="progressbar" aria-valuenow={answered} aria-valuemin={0} aria-valuemax={active.length}>
          <div className="h-full rounded-full bg-violet transition-all duration-500" style={{ width: `${(answered / active.length) * 100}%` }} />
        </div>
        <nav className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Ангиллууд">
          {groups.map((g, i) => {
            const done = g.items.every((q) => answers[q.id] !== undefined);
            return (
              <button key={g.id} type="button" onClick={() => goTo(i)} aria-current={i === step ? "step" : undefined}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${i === step ? "border-navy bg-navy text-white" : "border-line bg-white text-muted"}`}>
                {done && <Check size={13} aria-hidden />}{g.short}
              </button>
            );
          })}
        </nav>
      </div>

      <div key={current.id} className="animate-rise space-y-4">
        <h2 className="text-xl font-extrabold">{current.name}</h2>
        {current.items.map((q, i) => (
          <fieldset key={q.id} id={q.id} className={`card ${showMissing && answers[q.id] === undefined ? "!border-loss" : ""}`}>
            <legend className="sr-only">{q.text}</legend>
            <p className="font-bold" aria-hidden>{offset + i + 1}. {q.text}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {q.options.map((o, index) => (
                <label key={index} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-violet ${answers[q.id] === index ? "border-violet bg-violet-soft font-semibold" : "border-line hover:border-violet"}`}>
                  <input type="radio" name={q.id} className="h-4 w-4 accent-violet" checked={answers[q.id] === index} onChange={() => actions.answer(company.id, q.id, index)} />
                  {o.label}
                </label>
              ))}
            </div>
            {showMissing && answers[q.id] === undefined && <p className="mt-2 text-sm font-semibold text-loss">Нэг хариулт сонгоно уу.</p>}
          </fieldset>
        ))}
      </div>

      {error && <p role="alert" className="mt-4 font-semibold text-loss">{error}</p>}
      <div className="mt-6 flex justify-between gap-3">
        <button type="button" className="btn-secondary" onClick={() => (step ? goTo(step - 1) : navigate("register"))}>Буцах</button>
        <button type="button" className="btn-primary" onClick={next} disabled={busy}>
          {busy && <LoaderCircle size={17} className="animate-spin" aria-hidden />}
          {busy ? "Тооцоолж байна" : last ? "Тайлан гаргах" : "Дараагийн хэсэг"}
        </button>
      </div>
    </div>
  );
}
