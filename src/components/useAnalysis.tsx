import { navigate } from "../lib/router";
import { actions, latestAnalysis, useStore } from "../lib/storage";
import { Empty } from "./ui";

/** URL дахь id, эсвэл идэвхтэй компанийн сүүлийн шинжилгээг сонгоно */
export function useAnalysis(analysisId: string | null) {
  const state = useStore();
  const byId = state.analyses.find((a) => a.id === analysisId);
  const fallbackCompany = state.activeCompanyId ?? state.analyses[0]?.companyId ?? null;
  const analysis = byId ?? latestAnalysis(state, fallbackCompany);
  const companyId = analysis?.companyId ?? fallbackCompany;
  return { state, analysis, company: state.companies.find((c) => c.id === companyId) };
}

export function CompanyPicker({ value, page }: { value: string; page: string }) {
  const state = useStore();
  return (
    <select aria-label="Компани сонгох" className="input !w-auto max-w-full !text-sm font-bold" value={value}
      onChange={(e) => { actions.setActive(e.target.value); navigate(page); }}>
      {state.companies.map((c) => <option key={c.id} value={c.id}>{c.name}{c.demo ? " (демо)" : ""}</option>)}
    </select>
  );
}

export function NoAnalysis({ companyId, companyName }: { companyId?: string; companyName?: string }) {
  return (
    <Empty title="Шинжилгээ алга байна"
      text={companyName ? `“${companyName}” компани оношилгоогоо дуусгаагүй байна.` : "Бизнесээ бүртгэж оношилгоонд хариулбал үр дүн энд гарна."}
      action={<button type="button" className="btn-primary" onClick={() => navigate(companyId ? `diagnostic-${companyId}` : "register")}>{companyId ? "Оношилгоо үргэлжлүүлэх" : "Шинжилгээ эхлэх"}</button>} />
  );
}
