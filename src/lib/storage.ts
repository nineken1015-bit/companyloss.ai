import { useSyncExternalStore } from "react";
import { stillValid } from "../documents/review";
import type { Evidence } from "../documents/types";
import { buildDemo } from "../data/demo";
import { calculate } from "../engine/calculations";
import { buildNarrative } from "../engine/rules";
import { generateNarrative } from "../services/ai";
import type { Analysis, Company, CompanyInput } from "../types";
import { uid } from "./format";

export interface State {
  companies: Company[];
  analyses: Analysis[];
  activeCompanyId: string | null;
}

const KEY = "companyloss-ai:v1";

function initialState(): State {
  return { ...buildDemo(), activeCompanyId: null };
}

/** Өмнөх хувилбарын тайланг шинэ тооцооллоор дахин бодож, хуучин талбаруудыг хаяна */
function upgrade(a: Analysis): Analysis {
  if (a.metrics.categories.some((c) => c.id === "rent")) return a;
  const metrics = calculate(a.input);
  const { id, companyId, createdAt, input, demo, evidence } = a;
  return { id, companyId, createdAt, input, demo, evidence, metrics, narrative: buildNarrative(input, metrics) };
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as State;
      if (Array.isArray(s.companies) && Array.isArray(s.analyses))
        return { companies: s.companies, analyses: s.analyses.map(upgrade), activeCompanyId: s.activeCompanyId };
    }
  } catch {
    /* эвдэрсэн эсвэл хаалттай хадгалалт: демо өгөгдлөөс эхэлнэ */
  }
  return initialState();
}

let state = load();
let saveFailed = false;
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    saveFailed = false;
  } catch {
    saveFailed = true;
  }
  listeners.forEach((l) => l());
}

// Өөр таб дээрх өөрчлөлтийг авна
window.addEventListener("storage", (e) => {
  if (e.key === KEY) {
    state = load();
    listeners.forEach((l) => l());
  }
});

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useStore = () => useSyncExternalStore(subscribe, () => state);
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => saveFailed);

export const actions = {
  addCompany(input: CompanyInput, evidence: Evidence[] = []) {
    const company: Company = { ...input, id: uid(), createdAt: new Date().toISOString(), evidence: stillValid(evidence, input) };
    set({ companies: [...state.companies, company], activeCompanyId: company.id });
    return company.id;
  },
  updateCompany(id: string, input: CompanyInput, evidence?: Evidence[]) {
    set({
      companies: state.companies.map((c) => (c.id === id ? { ...c, ...input, evidence: stillValid(evidence ?? c.evidence ?? [], input) } : c)),
      activeCompanyId: id,
    });
    return id;
  },
  setActive(id: string | null) {
    set({ activeCompanyId: id });
  },
  async analyze(companyId: string) {
    const company = state.companies.find((c) => c.id === companyId);
    if (!company) throw new Error("Компани олдсонгүй");
    const { id: _id, createdAt: _at, demo: _demo, evidence, ...input } = company;
    const metrics = calculate(input);
    const narrative = await generateNarrative({ input, metrics });
    const analysis: Analysis = { id: uid(), companyId, createdAt: new Date().toISOString(), input, metrics, narrative, evidence };
    set({ analyses: [...state.analyses, analysis], activeCompanyId: companyId });
    return analysis.id;
  },
  deleteAnalysis(id: string) {
    set({ analyses: state.analyses.filter((a) => a.id !== id) });
  },
  deleteCompany(id: string) {
    set({
      companies: state.companies.filter((c) => c.id !== id),
      analyses: state.analyses.filter((a) => a.companyId !== id),
      activeCompanyId: state.activeCompanyId === id ? null : state.activeCompanyId,
    });
  },
  resetAll() {
    set(initialState());
  },
};

export const latestAnalysis = (s: State, companyId: string | null) =>
  s.analyses.filter((a) => a.companyId === companyId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
