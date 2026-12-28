import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Badge, Confirm, Modal } from "../../components/ui";
import { CATEGORIES, categoryName } from "../../data/categories";
import { uid } from "../../lib/format";
import { actions, useStore } from "../../lib/storage";
import type { CategoryId, Question } from "../../types";

export const MIN_QUESTIONS = 25;

/** Асуулгын бүтэц эвдрэхээс сэргийлнэ */
export function questionSetError(questions: Question[]) {
  const active = questions.filter((q) => q.active);
  if (active.length < MIN_QUESTIONS) return `Идэвхтэй асуулт ${MIN_QUESTIONS}-аас цөөн болж болохгүй.`;
  const empty = CATEGORIES.find((c) => !active.some((q) => q.category === c.id));
  if (empty) return `“${empty.name}” ангилалд дор хаяж нэг идэвхтэй асуулт байх ёстой.`;
  return "";
}

const blank = (): Question => ({
  id: `q${uid()}`, category: "financial", text: "", weight: 2, active: true,
  options: [0, 1, 2, 3].map((points) => ({ label: "", points })), cause: "", advice: "", action: "", hiddenCost: "",
});

function Editor({ initial, onClose }: { initial: Question; onClose: () => void }) {
  const { questions } = useStore();
  const [q, setQ] = useState(initial);
  const [error, setError] = useState("");
  const set = (patch: Partial<Question>) => setQ((v) => ({ ...v, ...patch }));
  const setOption = (i: number, patch: Partial<Question["options"][number]>) =>
    set({ options: q.options.map((o, j) => (i === j ? { ...o, ...patch } : o)) });

  const save = (e: FormEvent) => {
    e.preventDefault();
    if ([q.text, q.cause, q.advice, q.action, ...q.options.map((o) => o.label)].some((s) => !s.trim()))
      return setError("Асуулт, 4 хариулт, шалтгаан, зөвлөмж, ажлыг бүгдийг нь бөглөнө үү.");
    const points = q.options.map((o) => o.points);
    if (!points.includes(0) || Math.max(...points) === 0) return setError("Нэг хариулт 0 оноотой, дор хаяж нэг нь 0-ээс их оноотой байх ёстой.");
    const next = questions.some((x) => x.id === q.id) ? questions.map((x) => (x.id === q.id ? q : x)) : [...questions, q];
    const problem = questionSetError(next);
    if (problem) return setError(problem);
    actions.saveQuestion({ ...q, hiddenCost: q.hiddenCost?.trim() || undefined });
    onClose();
  };

  const textField = (label: string, key: "text" | "cause" | "advice" | "action" | "hiddenCost") => (
    <label className="block text-sm font-bold">{label}
      <textarea className="input mt-1 !min-h-0 font-normal" rows={2} value={q[key] ?? ""} onChange={(e) => set({ [key]: e.target.value })} />
    </label>
  );

  return (
    <Modal title={initial.text ? "Асуулт засах" : "Шинэ асуулт"} onClose={onClose}>
      <form onSubmit={save} noValidate className="space-y-3">
        {textField("Асуулт", "text")}
        <div className="grid grid-cols-[2fr_1fr] gap-3">
          <label className="text-sm font-bold">Ангилал
            <select className="input mt-1 font-normal" value={q.category} onChange={(e) => set({ category: e.target.value as CategoryId })}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="text-sm font-bold">Жин
            <select className="input mt-1 font-normal" value={q.weight} onChange={(e) => set({ weight: Number(e.target.value) })}>
              {[1, 2, 3].map((w) => <option key={w}>{w}</option>)}
            </select>
          </label>
        </div>
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-bold">Хариултууд ба эрсдэлийн оноо (0 = сайн, 3 = муу)</legend>
          {q.options.map((o, i) => (
            <div key={i} className="grid grid-cols-[1fr_5rem] gap-2">
              <input className="input" aria-label={`Хариулт ${i + 1}`} value={o.label} onChange={(e) => setOption(i, { label: e.target.value })} />
              <select className="input" aria-label={`Хариулт ${i + 1}-ийн оноо`} value={o.points} onChange={(e) => setOption(i, { points: Number(e.target.value) })}>
                {[0, 1, 2, 3].map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
          ))}
        </fieldset>
        {textField("Алдагдлын шалтгаан (муу хариулсан үед)", "cause")}
        {textField("Зөвлөмж", "advice")}
        {textField("30 хоногийн төлөвлөгөөний ажил", "action")}
        {textField("Далд зардал (заавал биш)", "hiddenCost")}
        <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" className="h-4 w-4 accent-violet" checked={q.active} onChange={(e) => set({ active: e.target.checked })} />Идэвхтэй</label>
        {error && <p role="alert" className="text-sm font-semibold text-loss">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>Болих</button><button type="submit" className="btn-primary">Хадгалах</button></div>
      </form>
    </Modal>
  );
}

export function QuestionManager() {
  const { questions } = useStore();
  const [editing, setEditing] = useState<Question | null>(null);
  const [removing, setRemoving] = useState<Question | null>(null);
  const [resetting, setResetting] = useState(false);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");

  const guard = (next: Question[], apply: () => void) => {
    const problem = questionSetError(next);
    setError(problem);
    if (!problem) apply();
  };

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <select aria-label="Ангиллаар шүүх" className="input !w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">Бүх ангилал ({questions.length})</option>
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <div className="flex gap-2">
          <button type="button" className="btn-secondary" onClick={() => setResetting(true)}>Анхны асуулт сэргээх</button>
          <button type="button" className="btn-primary" onClick={() => setEditing(blank())}><Plus size={17} />Асуулт нэмэх</button>
        </div>
      </div>
      <p className="mb-3 text-sm text-muted">{questions.filter((q) => q.active).length} идэвхтэй. Өөрчлөлт шинэ шинжилгээнд үйлчилнэ, хадгалсан тайлан өөрчлөгдөхгүй.</p>
      {error && <p role="alert" className="mb-3 rounded-xl bg-loss-soft p-3 text-sm font-semibold text-loss">{error}</p>}
      <ul className="space-y-2">
        {questions.filter((q) => filter === "all" || q.category === filter).map((q) => (
          <li key={q.id} className="card flex flex-wrap items-center justify-between gap-3 !py-4">
            <div className="min-w-0 flex-1 basis-64">
              <p className={`font-bold ${q.active ? "" : "text-muted"}`}>{q.text}</p>
              <p className="mt-1 flex flex-wrap gap-2"><Badge tone="violet">{categoryName(q.category)}</Badge><Badge>Жин {q.weight}</Badge>{!q.active && <Badge tone="warn">Идэвхгүй</Badge>}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn-secondary" onClick={() => guard(questions.map((x) => (x.id === q.id ? { ...x, active: !x.active } : x)), () => actions.saveQuestion({ ...q, active: !q.active }))}>{q.active ? "Идэвхгүй болгох" : "Идэвхжүүлэх"}</button>
              <button type="button" className="btn-secondary !px-3" aria-label="Засах" onClick={() => setEditing(q)}><Pencil size={16} /></button>
              <button type="button" className="btn-danger !px-3" aria-label="Устгах" onClick={() => guard(questions.filter((x) => x.id !== q.id), () => setRemoving(q))}><Trash2 size={16} /></button>
            </div>
          </li>
        ))}
      </ul>
      {editing && <Editor initial={editing} onClose={() => setEditing(null)} />}
      {removing && <Confirm title="Асуулт устгах" message={`“${removing.text}” асуултыг устгах уу?`} confirmLabel="Устгах" onConfirm={() => actions.deleteQuestion(removing.id)} onClose={() => setRemoving(null)} />}
      {resetting && <Confirm title="Анхны асуулт сэргээх" message="Нэмсэн, зассан бүх асуулт устаж, анхны 28 асуулт сэргэнэ." confirmLabel="Сэргээх" onConfirm={() => { actions.resetQuestions(); setError(""); }} onClose={() => setResetting(false)} />}
    </section>
  );
}
