import { useSyncExternalStore } from "react";
import { buildDemo } from "../data/demo";
import { DEFAULT_QUESTIONS } from "../data/questions";
import { calculate } from "../engine/calculations";
import { generateNarrative } from "../services/ai";
import type { Analysis, Company, CompanyInput, Question } from "../types";
import { uid } from "./format";

export interface State {
  companies: Company[];
  analyses: Analysis[];
  questions: Question[];
  activeCompanyId: string | null;
  drafts: Record<string, Record<string, number>>;
}

const KEY = "companyloss-ai:v1";

function initialState(): State {
  return { ...buildDemo(DEFAULT_QUESTIONS), questions: DEFAULT_QUESTIONS, activeCompanyId: null, drafts: {} };
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as State;
      if (Array.isArray(s.companies) && Array.isArray(s.analyses) && Array.isArray(s.questions))
        return { ...s, drafts: s.drafts ?? {} };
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
  addCompany(input: CompanyInput) {
    const company: Company = { ...input, id: uid(), createdAt: new Date().toISOString() };
    set({ companies: [...state.companies, company], activeCompanyId: company.id });
    return company.id;
  },
  updateCompany(id: string, input: CompanyInput) {
    set({
      companies: state.companies.map((c) => (c.id === id ? { ...c, ...input } : c)),
      activeCompanyId: id,
    });
    return id;
  },
  setActive(id: string | null) {
    set({ activeCompanyId: id });
  },
  answer(companyId: string, questionId: string, option: number) {
    set({ drafts: { ...state.drafts, [companyId]: { ...state.drafts[companyId], [questionId]: option } } });
  },
  async completeAnalysis(companyId: string) {
    const company = state.companies.find((c) => c.id === companyId);
    if (!company) throw new Error("Компани олдсонгүй");
    const { id: _id, createdAt: _at, demo: _demo, ...input } = company;
    const questions = state.questions.filter((q) => q.active);
    const answers = state.drafts[companyId] ?? {};
    if (questions.some((q) => answers[q.id] === undefined)) throw new Error("Бүх асуултад хариулна уу");
    const metrics = calculate(input, questions, answers);
    const narrative = await generateNarrative({ input, metrics, questions, answers });
    const analysis: Analysis = {
      id: uid(), companyId, createdAt: new Date().toISOString(), input, answers,
      answeredCount: questions.length, metrics, narrative, donePlan: [],
    };
    const drafts = { ...state.drafts };
    delete drafts[companyId];
    set({ analyses: [...state.analyses, analysis], drafts, activeCompanyId: companyId });
    return analysis.id;
  },
  togglePlan(analysisId: string, key: string) {
    set({
      analyses: state.analyses.map((a) =>
        a.id !== analysisId ? a : { ...a, donePlan: a.donePlan.includes(key) ? a.donePlan.filter((k) => k !== key) : [...a.donePlan, key] },
      ),
    });
  },
  deleteAnalysis(id: string) {
    set({ analyses: state.analyses.filter((a) => a.id !== id) });
  },
  deleteCompany(id: string) {
    const drafts = { ...state.drafts };
    delete drafts[id];
    set({
      companies: state.companies.filter((c) => c.id !== id),
      analyses: state.analyses.filter((a) => a.companyId !== id),
      activeCompanyId: state.activeCompanyId === id ? null : state.activeCompanyId,
      drafts,
    });
  },
  saveQuestion(question: Question) {
    const exists = state.questions.some((q) => q.id === question.id);
    set({ questions: exists ? state.questions.map((q) => (q.id === question.id ? question : q)) : [...state.questions, question] });
  },
  deleteQuestion(id: string) {
    set({ questions: state.questions.filter((q) => q.id !== id) });
  },
  resetQuestions() {
    set({ questions: DEFAULT_QUESTIONS });
  },
  resetAll() {
    set(initialState());
  },
};

export const latestAnalysis = (s: State, companyId: string | null) =>
  s.analyses.filter((a) => a.companyId === companyId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
