import { Calculator, Droplet, Sparkles, ListChecks, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet text-white">
        <Droplet size={19} fill="currentColor" aria-hidden />
      </span>
      <span className={`text-lg font-extrabold tracking-tight ${light ? "text-white" : "text-navy"}`}>CompanyLoss AI</span>
    </span>
  );
}

const TONES = {
  gain: "bg-gain-soft text-gain",
  warn: "bg-warn-soft text-warn",
  loss: "bg-loss-soft text-loss",
  violet: "bg-violet-soft text-violet-deep",
  plain: "bg-mist text-muted",
};
export type Tone = keyof typeof TONES;

export function Badge({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${TONES[tone]}`}>{children}</span>;
}

/** Тооцоолсон дүн ба зөвлөмжийг ялгаж харуулах тэмдэг */
export function SourceBadge({ source }: { source: "calc" | "rules" | "claude" }) {
  if (source === "calc") return <Badge><Calculator size={13} aria-hidden />Тооцоолсон дүн</Badge>;
  if (source === "claude") return <Badge tone="violet"><Sparkles size={13} aria-hidden />Claude AI-ийн зөвлөмж</Badge>;
  return <Badge tone="violet"><ListChecks size={13} aria-hidden />Автомат зөвлөмж (дүрэмд суурилсан)</Badge>;
}

export function PageTitle({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
        {sub && <p className="mt-1.5 max-w-2xl text-muted">{sub}</p>}
      </div>
      {children && <div className="no-print flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose(); }} aria-label={title}
      className="w-[min(40rem,calc(100vw-2rem))] animate-rise rounded-2xl p-0 text-navy backdrop:bg-navy/60">
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
        <h2 className="text-lg font-extrabold">{title}</h2>
        <button type="button" className="btn-secondary !px-2.5" onClick={onClose} aria-label="Хаах"><X size={18} /></button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

export function Confirm({ title, message, confirmLabel, onConfirm, onClose }: { title: string; message: string; confirmLabel: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-muted">{message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onClose}>Болих</button>
        <button type="button" className="btn-danger" onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}

export function Empty({ title, text, action }: { title: string; text: string; action: ReactNode }) {
  return (
    <div className="card mx-auto max-w-lg text-center">
      <h2 className="text-xl font-extrabold">{title}</h2>
      <p className="mx-auto mt-2 text-muted">{text}</p>
      <div className="mt-5 flex justify-center gap-2">{action}</div>
    </div>
  );
}

export function ScoreRing({ score, color, label }: { score: number; color: string; label: string }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 128 128" className="h-36 w-36" role="img" aria-label={`${label}: ${score} / 100`}>
      <circle cx="64" cy="64" r={r} fill="none" stroke="#E1E5F2" strokeWidth="12" />
      <circle cx="64" cy="64" r={r} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} transform="rotate(-90 64 64)" />
      <text x="64" y="66" textAnchor="middle" fontSize="34" fontWeight="800" fill="#0B1437">{score}</text>
      <text x="64" y="86" textAnchor="middle" fontSize="12" fill="#545E82">/ 100</text>
    </svg>
  );
}
