import { useState } from "react";
import { mnt, mntShort } from "../lib/format";

/** Нүүрний гол дүрслэл: орлого хаашаа урсаж, хаана алдагдаж байгааг харуулна (жишээ өгөгдөл). */
const REVENUE = 48_500_000;
const PARTS = [
  { id: "goods", name: "Түүхий эд", value: 17_300_000, color: "#2F6FEB", note: "Хаягдал, тооллогын зөрүү энд нуугддаг." },
  { id: "salary", name: "Цалин", value: 14_200_000, color: "#4C7DF0", note: "Ачаалалтай нийцээгүй ээлж сул зогсолт үүсгэдэг." },
  { id: "rent", name: "Түрээс", value: 7_500_000, color: "#6C8FF2", note: "Орлогын 15%. Дахин хэлэлцэх боломжийг шалгана." },
  { id: "other", name: "Маркетинг, бусад", value: 4_500_000, color: "#93ADF5", note: "Үр дүн нь хэмжигддэггүй буст, захиалгат төлбөр." },
  { id: "leak", name: "Далд алдагдал", value: 2_900_000, color: "#C9363F", note: "Зогсоож болох хэсэг. Таны бизнест хэд вэ?" },
  { id: "profit", name: "Ашиг", value: 2_100_000, color: "#0E7A5A", note: "Алдагдлыг багасгавал энэ хэсэг өснө." },
];

export function LeakFlow() {
  const [active, setActive] = useState("leak");
  const part = PARTS.find((p) => p.id === active)!;
  return (
    <figure className="rounded-2xl bg-white p-5 text-navy sm:p-6">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-bold">Жишээ кафегийн нэг сарын орлого</span>
        <span className="num text-xl font-extrabold">{mnt(REVENUE)}</span>
      </figcaption>
      <div className="mt-4 flex h-16 overflow-hidden rounded-xl" aria-hidden>
        {PARTS.map((p) => (
          <div key={p.id} onMouseEnter={() => setActive(p.id)} onClick={() => setActive(p.id)}
            className="cursor-pointer border-r-2 border-white transition-opacity last:border-0"
            style={{ width: `${(p.value / REVENUE) * 100}%`, background: p.color, opacity: active === p.id ? 1 : 0.72 }} />
        ))}
      </div>
      <div className="relative h-7" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="absolute top-0 h-2.5 w-2 animate-drip rounded-full bg-loss" style={{ left: `${90 + i * 0.4 - 1}%`, animationDelay: `${i * 0.6}s` }} />
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {PARTS.map((p) => (
          <li key={p.id}>
            <button type="button" aria-pressed={active === p.id} onClick={() => setActive(p.id)} onMouseEnter={() => setActive(p.id)}
              className={`w-full rounded-lg border px-2.5 py-2 text-left transition ${active === p.id ? "border-navy bg-mist" : "border-transparent hover:bg-mist"}`}>
              <span className="flex items-center gap-1.5 text-xs text-muted"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} />{p.name}</span>
              <span className="num block text-sm font-bold">{mntShort(p.value)}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 min-h-[3rem] border-t border-line pt-3 text-sm text-muted" aria-live="polite">{part.note}</p>
    </figure>
  );
}
