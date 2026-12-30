import type { FieldId, NumericFieldId } from "./types";

interface FieldDef {
  name: string;
  /** flow: тайлант хугацааны дүн (сард шилжүүлнэ). balance: тухайн өдрийн үлдэгдэл. */
  kind: "flow" | "balance";
  /** Тооцооллын маягтын талбар. Байхгүй бол зөвхөн мэдээлэл. */
  form?: "revenue" | "expenses" | "rent" | "salaries" | "inventory" | "marketing" | "other";
  terms: string[];
  /** Ийм нэр яг таарсан ч хүн шалгах ёстой */
  weak?: string[];
}

export const NUMERIC_FIELDS: Record<NumericFieldId, FieldDef> = {
  revenue: { name: "Орлого", kind: "flow", form: "revenue", terms: ["борлуулалтын орлого", "нийт орлого", "орлогын дүн", "борлуулалтын цэвэр орлого", "орлого", "total revenue", "sales revenue", "net sales", "revenue", "turnover"], weak: ["борлуулалт", "sales", "total income"] },
  expenses: { name: "Нийт зарлага", kind: "flow", form: "expenses", terms: ["нийт зардал", "нийт зарлага", "зардлын дүн", "зарлагын дүн", "total expenses", "total costs"], weak: ["зардал", "зарлага", "expenses"] },
  operatingExpenses: { name: "Үйл ажиллагааны зардал", kind: "flow", terms: ["үйл ажиллагааны зардал", "үйл ажиллагааны нийт зардал", "operating expenses", "opex", "operating costs"] },
  salaries: { name: "Цалин", kind: "flow", form: "salaries", terms: ["цалингийн зардал", "цалин хөлс", "цалин хөлсний зардал", "ажиллагсдын цалин", "цалин", "salaries", "salary expense", "salaries and wages", "wages", "payroll"] },
  rent: { name: "Түрээс", kind: "flow", form: "rent", terms: ["түрээсийн зардал", "түрээсийн төлбөр", "түрээс", "rent expense", "rental expense", "rent"] },
  inventory: { name: "Бараа материалын зардал", kind: "flow", form: "inventory", terms: ["бараа материалын зардал", "түүхий эдийн зардал", "бараа материалын худалдан авалт", "түүхий эд материал", "inventory costs", "inventory purchases", "material costs", "purchases"], weak: ["борлуулсан бүтээгдэхүүний өртөг", "борлуулалтын өртөг", "cost of goods sold", "cost of sales", "cogs", "бараа материал", "inventory"] },
  marketing: { name: "Маркетинг", kind: "flow", form: "marketing", terms: ["маркетингийн зардал", "зар сурталчилгааны зардал", "сурталчилгааны зардал", "зар сурталчилгаа", "маркетинг", "marketing expenses", "marketing expense", "advertising", "advertising expense", "marketing"] },
  other: { name: "Бусад зардал", kind: "flow", form: "other", terms: ["бусад зардал", "бусад зарлага", "other expenses", "other costs"] },
  assets: { name: "Хөрөнгө", kind: "balance", terms: ["нийт хөрөнгө", "хөрөнгийн нийт дүн", "хөрөнгийн дүн", "total assets"] },
  liabilities: { name: "Өр төлбөр", kind: "balance", terms: ["нийт өр төлбөр", "өр төлбөрийн нийт дүн", "өр төлбөрийн дүн", "өр төлбөр", "total liabilities", "liabilities"] },
  loans: { name: "Зээл", kind: "balance", terms: ["банкны зээл", "зээлийн үлдэгдэл", "богино хугацаат зээл", "урт хугацаат зээл", "зээл", "loans", "bank loans", "borrowings", "short-term loans", "long-term loans"] },
  cashFlow: { name: "Мөнгөн урсгал", kind: "flow", terms: ["цэвэр мөнгөн гүйлгээ", "мөнгөн гүйлгээний цэвэр дүн", "мөнгөн урсгал", "бүх цэвэр мөнгөн гүйлгээ", "net cash flow", "cash flow", "net change in cash"] },
  profit: { name: "Ашиг (алдагдал)", kind: "flow", terms: ["цэвэр ашиг", "цэвэр алдагдал", "цэвэр ашиг алдагдал", "тайлант үеийн цэвэр ашиг", "татварын дараах ашиг", "ашиг алдагдал", "net profit", "net income", "net loss", "profit and loss", "profit/loss"] },
};

export const NUMERIC_IDS = Object.keys(NUMERIC_FIELDS) as NumericFieldId[];
export const fieldName = (id: FieldId) => (id === "companyName" ? "Компанийн нэр" : id === "period" ? "Тайлант хугацаа" : NUMERIC_FIELDS[id].name);

export function normalizeLabel(text: string) {
  return text
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/^\s*(?:\d+(?:\.\d+)*\s*[.)]?|[ivx]+[.)])\s+/, "")
    .replace(/[:;*"“”]/g, " ")
    .replace(/[.,–—-]+\s*$/, "")
    .replace(/(^|\s)[–—](\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Эдгээр үг орсон бол хэсэгчлэн таарсныг хүлээж авахгүй (өглөг, авлага, төсөв гэх мэт) */
const VETO = /(татвар|авлага|өглөг|урьдчил|хойшлогдсон|хуримтлагдсан|өмнөх|төлөвлө|төсөв|хувь|өсөлт|бусад|бус |receivable|payable|accrued|prepaid|deferred|accumulated|budget|forecast|rate|growth|tax|other| per )/;
const EXPENSE_FIELDS: NumericFieldId[] = ["expenses", "operatingExpenses", "salaries", "rent", "inventory", "marketing", "other"];

export function matchField(text: string): { field: NumericFieldId; strong: boolean; term: string } | null {
  const label = normalizeLabel(text);
  if (!label || label.length > 80) return null;
  let best: { field: NumericFieldId; strong: boolean; term: string; score: number } | null = null;
  for (const field of NUMERIC_IDS) {
    const def = NUMERIC_FIELDS[field];
    for (const [terms, weak] of [[def.terms, false], [def.weak ?? [], true]] as const) {
      for (const term of terms) {
        const exact = label === term;
        if (!exact) {
          if (!label.startsWith(`${term} `) && !label.endsWith(` ${term}`)) continue;
          if (label.split(" ").length > term.split(" ").length + 3) continue;
          const rest = ` ${label.replace(term, " ")} `;
          if (VETO.test(rest)) continue;
          if (EXPENSE_FIELDS.includes(field) && /(орлого|income|revenue)/.test(rest)) continue;
          if (field === "revenue" && /(зардал|зарлага|өртөг|cost|expense)/.test(rest)) continue;
        }
        const score = (exact ? 1000 : 0) + term.length;
        if (!best || score > best.score) best = { field, strong: exact && !weak, term, score };
      }
    }
  }
  return best;
}
