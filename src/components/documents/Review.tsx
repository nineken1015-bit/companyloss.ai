import { Check, X } from "lucide-react";
import { useState } from "react";
import { fieldName, NUMERIC_FIELDS, NUMERIC_IDS } from "../../documents/fields";
import { checkTotals, summarize } from "../../documents/reconcile";
import { apply, candidateSource, decisionNumber, format, initialDecisions, sourceText, type Decision } from "../../documents/review";
import type { Extraction, FieldId, NumericFieldId } from "../../documents/types";
import { Badge, type Tone } from "../ui";

type Applied = ReturnType<typeof apply>;

const STATUS: Record<string, { text: string; tone: Tone }> = {
  missing: { text: "Олдсонгүй", tone: "plain" },
  found: { text: "Олдсон", tone: "violet" },
  duplicate: { text: "Давхардсан, ижил утга", tone: "warn" },
  conflict: { text: "Зөрүүтэй утгууд", tone: "loss" },
  unreadable: { text: "Утга тодорхойгүй", tone: "loss" },
};

export function Review({ extraction, onApply }: { extraction: Extraction; onApply: (result: Applied) => void }) {
  const [decisions, setDecisions] = useState(() => initialDecisions(extraction));
  const [months, setMonths] = useState<number | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [applied, setApplied] = useState(false);

  const set = (id: FieldId, patch: Partial<Decision>) => {
    setDecisions((d) => ({ ...d, [id]: { ...d[id], ...patch } }));
    setApplied(false);
    setErrors([]);
  };

  const values = Object.fromEntries(
    NUMERIC_IDS.filter((id) => decisions[id].status !== "rejected").map((id) => [id, decisionNumber(decisions[id])]),
  ) as Partial<Record<NumericFieldId, number | null>>;
  const totals = checkTotals(values);
  const suggested = [...new Set(extraction.texts.flatMap((t) => t.months ?? []))];
  const missing = [
    ...(["companyName", "period"] as const).filter((id) => !extraction.texts.some((t) => t.field === id)),
    ...NUMERIC_IDS.filter((id) => !extraction.candidates.some((c) => c.field === id)),
  ];
  const confirmed = Object.values(decisions).filter((d) => d.status === "confirmed").length;

  const controls = (id: FieldId) => (
    <div className="flex gap-1.5">
      <button type="button" aria-pressed={decisions[id].status === "confirmed"} disabled={!decisions[id].text.trim()}
        onClick={() => set(id, { status: decisions[id].status === "confirmed" ? "pending" : "confirmed" })}
        className={`btn !px-3 border ${decisions[id].status === "confirmed" ? "border-gain bg-gain text-white" : "border-line bg-white"}`}>
        <Check size={15} aria-hidden />Батлах
      </button>
      <button type="button" aria-pressed={decisions[id].status === "rejected"}
        onClick={() => set(id, { status: decisions[id].status === "rejected" ? "pending" : "rejected" })}
        className={`btn !px-3 border ${decisions[id].status === "rejected" ? "border-loss bg-loss text-white" : "border-line bg-white"}`}>
        <X size={15} aria-hidden />Татгалзах
      </button>
    </div>
  );

  const editor = (id: FieldId) => (
    <input className="input num !w-full sm:!w-56" aria-label={`${fieldName(id)} утга`} value={decisions[id].text} placeholder="Гараар бичих"
      inputMode={id === "companyName" || id === "period" ? "text" : "numeric"}
      onChange={(e) => set(id, { text: e.target.value, status: "pending", edited: true })} />
  );

  return (
    <div className="space-y-4">
      {extraction.warnings.length + totals.length > 0 && (
        <ul role="alert" className="space-y-1 rounded-xl bg-warn-soft p-4 text-sm text-warn">
          {[...extraction.warnings, ...totals].map((w, i) => <li key={i}>{w}</li>)}
        </ul>
      )}

      <div className="rounded-xl bg-mist p-4">
        <label htmlFor="months" className="block text-sm font-bold">Баримтын дүн хэдэн сарынх вэ?</label>
        <select id="months" className="input mt-1.5 !w-auto max-w-full" value={months ?? ""} onChange={(e) => { setMonths(Number(e.target.value) || null); setApplied(false); setErrors([]); }}>
          <option value="">Сонгоно уу</option>
          {[...new Set([1, 3, 6, 9, 12, ...suggested])].sort((a, b) => a - b).map((m) => <option key={m} value={m}>{m} сар</option>)}
        </select>
        <p className="mt-1.5 text-xs text-muted">
          Тооцоолол сарын дүн ашигладаг тул орлого, зардлыг энэ тоонд хуваана. Хөрөнгө, өр, зээл хуваагдахгүй.
          {suggested.length > 0 && ` Баримтаас харахад ${suggested.join(" эсвэл ")} сар байж магадгүй.`}
        </p>
      </div>

      <ul className="space-y-3">
        {(["companyName", "period"] as const).map((id) => {
          const found = extraction.texts.filter((t) => t.field === id);
          if (!found.length) return null;
          return (
            <li key={id} className="rounded-xl border border-line p-4">
              <p className="mb-2 flex flex-wrap items-center gap-2 font-bold">{fieldName(id)}
                <Badge tone={found[0].confidence === "high" ? "gain" : "warn"}>{found[0].confidence === "high" ? "Нэр яг таарсан" : "Шалгах шаардлагатай"}</Badge></p>
              <div className="flex flex-wrap items-center justify-between gap-2">{editor(id)}{controls(id)}</div>
              <ul className="mt-2 space-y-0.5 text-xs text-muted">
                {found.slice(0, 5).map((t, i) => <li key={i}>
                  <button type="button" className="text-left underline" onClick={() => set(id, { text: t.value, source: sourceText(t.file, t.location), status: "pending", edited: false })}>{t.value}</button>: {sourceText(t.file, t.location)}
                </li>)}
              </ul>
            </li>
          );
        })}

        {NUMERIC_IDS.map((id) => {
          const s = summarize(extraction.candidates, id);
          if (!s.candidates.length) return null;
          const d = decisions[id];
          const readable = s.candidates.filter((c) => c.value !== null);
          return (
            <li key={id} className={`rounded-xl border p-4 ${d.status === "confirmed" ? "border-gain" : "border-line"}`}>
              <p className="mb-2 flex flex-wrap items-center gap-2 font-bold">{fieldName(id)}
                <Badge tone={STATUS[s.status].tone}>{STATUS[s.status].text}</Badge>
                <Badge tone={s.candidates.every((c) => c.confidence === "high") && s.value !== null ? "gain" : "warn"}>
                  {s.candidates.every((c) => c.confidence === "high") && s.value !== null ? "Итгэл өндөр" : "Шалгах шаардлагатай"}
                </Badge>
                {!NUMERIC_FIELDS[id].form && <Badge>Зөвхөн мэдээлэл</Badge>}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">{editor(id)}{controls(id)}</div>
              <ul className="mt-2 max-h-52 space-y-1.5 overflow-y-auto text-xs">
                {s.candidates.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-baseline gap-x-2 border-t border-line pt-1.5">
                    <button type="button" disabled={c.value === null} className="num font-bold text-violet underline disabled:text-muted disabled:no-underline"
                      onClick={() => set(id, { text: format(c.value!), source: candidateSource(c), status: "pending", edited: false })}>
                      {c.value === null ? c.raw : format(c.value)}
                    </button>
                    <span className="text-muted">“{c.label}”{c.column ? `, багана “${c.column}”` : ""}. {candidateSource(c)}</span>
                    {c.notes.map((note) => <span key={note} className="w-full text-warn">{note}</span>)}
                  </li>
                ))}
              </ul>
              {/* Нэг мөрийн хэд хэдэн багана (өмнөх/тайлант үе)-ыг нэмэх санал тавихгүй */}
              {readable.length > 1 && s.status === "conflict" && new Set(readable.map((c) => `${c.file}|${c.location.sheet}|${c.location.page}|${c.location.table}|${c.location.row}|${c.location.paragraph}`)).size === readable.length && (
                <button type="button" className="btn-secondary mt-2 !text-xs" onClick={() => set(id, {
                  text: format(readable.reduce((a, c) => a + c.value!, 0)),
                  source: `${readable.length} мөрийн нийлбэр: ${readable.map(candidateSource).join(" | ")}`,
                  status: "pending", edited: false,
                })}>Бүх мөрийг нэмэх (гүйлгээний жагсаалт бол)</button>
              )}
            </li>
          );
        })}
      </ul>

      {missing.length > 0 && (
        <details className="rounded-xl border border-line p-4" open>
          <summary className="cursor-pointer font-bold">Баримтаас олдоогүй ({missing.length})</summary>
          <p className="mt-2 text-sm text-muted">{missing.map(fieldName).join(", ")}.</p>
          <p className="mt-1 text-xs text-muted">Тооцоололд хэрэгтэй талбарыг доорх маягтад өөрөө бөглөнө. Олдоогүй утгыг 0 гэж тооцохгүй.</p>
        </details>
      )}
      {(extraction.unrecognized > 0 || extraction.emptyLabels.length > 0) && (
        <p className="text-xs text-muted">
          {extraction.unrecognized > 0 && `Тоотой ${extraction.unrecognized} мөрийн утга танигдаагүй тул ашиглаагүй. `}
          {extraction.emptyLabels.length > 0 && `Нэр нь байгаа ч дүнгүй мөр: ${extraction.emptyLabels.slice(0, 5).map((e) => `“${e.label}”`).join(", ")}.`}
        </p>
      )}

      {errors.map((e) => <p key={e} role="alert" className="text-sm font-semibold text-loss">{e}</p>)}
      <button type="button" className="btn-primary" disabled={!confirmed} onClick={() => {
        const result = apply(decisions, months);
        setErrors(result.errors);
        if (result.errors.length) return;
        onApply(result);
        setApplied(true);
      }}>Баталсан {confirmed} утгыг маягтад оруулах</button>
      {applied && <p role="status" className="text-sm font-semibold text-gain">Маягтад орууллаа. Доорх талбаруудыг шалгаад дутууг нь бөглөнө үү.</p>}
    </div>
  );
}
