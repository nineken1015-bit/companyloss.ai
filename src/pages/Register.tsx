import { useState, type FormEvent } from "react";
import { DocumentImport } from "../components/documents/DocumentImport";
import { PageTitle } from "../components/ui";
import type { Evidence } from "../documents/types";
import { BUSINESS_TYPES } from "../data/businessTypes";
import { mnt } from "../lib/format";
import { navigate } from "../lib/router";
import { actions, useStore } from "../lib/storage";
import { COMPONENT_FIELDS, toNumber, validateCompany, type FormErrors, type FormValues } from "../lib/validation";
import type { Company, CompanyInput } from "../types";

const EMPTY: FormValues = { name: "", businessType: "", revenue: "", expenses: "", employees: "", rent: "", salaries: "", inventory: "", marketing: "", other: "" };

const SAMPLE: FormValues = { name: "Жишээ кофе шоп", businessType: "food", revenue: "32,000,000", expenses: "29,800,000", employees: "7", rent: "4,800,000", salaries: "9,500,000", inventory: "11,200,000", marketing: "1,600,000", other: "1,400,000" };

const FIELDS: { key: keyof CompanyInput; label: string; hint?: string }[] = [
  { key: "rent", label: "Сарын түрээс" },
  { key: "salaries", label: "Сарын цалин", hint: "Нийгмийн даатгал, урамшууллыг оруулна." },
  { key: "inventory", label: "Бараа материалын зардал", hint: "Сард худалдан авдаг бараа, түүхий эд." },
  { key: "marketing", label: "Маркетингийн зардал" },
  { key: "other", label: "Бусад зардал", hint: "Цахилгаан, тээвэр, интернэт, зээлийн хүү гэх мэт." },
];

const group = (s: string) => {
  const digits = s.replace(/[,\s₮]/g, "");
  return /^\d+$/.test(digits) ? Number(digits).toLocaleString("en-US") : s;
};

const toForm = (c: Company): FormValues =>
  Object.fromEntries(Object.keys(EMPTY).map((k) => {
    const v = c[k as keyof CompanyInput];
    return [k, typeof v === "number" ? v.toLocaleString("en-US") : v];
  })) as FormValues;

export function Register() {
  const { companies, activeCompanyId } = useStore();
  // Демо компанийг засахгүй
  const own = companies.filter((c) => !c.demo);
  const initial = own.find((c) => c.id === activeCompanyId);
  const [editing, setEditing] = useState(initial?.id ?? "");
  const [values, setValues] = useState<FormValues>(initial ? toForm(initial) : EMPTY);
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);
  const [evidence, setEvidence] = useState<Evidence[]>();
  const [importKey, setImportKey] = useState(0);

  const select = (id: string) => {
    setEditing(id);
    const company = own.find((c) => c.id === id);
    setValues(company ? toForm(company) : EMPTY);
    setErrors({});
    setEvidence(undefined);
    setImportKey((k) => k + 1);
  };
  const change = (key: keyof FormValues, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const sum = COMPONENT_FIELDS.reduce((a, k) => a + (toNumber(values[k]) || 0), 0);
  const total = toNumber(values.expenses) || 0;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = validateCompany(values);
    setErrors(result.errors);
    if (!result.data) {
      const first = Object.keys(result.errors)[0];
      document.getElementById(`field-${first}`)?.focus();
      return;
    }
    const id = editing ? actions.updateCompany(editing, result.data, evidence) : actions.addCompany(result.data, evidence);
    setBusy(true);
    navigate(`dashboard-${await actions.analyze(id)}`);
  };

  const field = (key: keyof CompanyInput, label: string, hint?: string, money = true) => (
    <div key={key}>
      <label htmlFor={`field-${key}`} className="mb-1.5 block text-sm font-bold">{label}{money && " (₮)"}</label>
      <input id={`field-${key}`} className={`input num ${errors[key] ? "input-error" : ""}`} value={values[key]}
        inputMode={key === "name" ? "text" : "numeric"} autoComplete="off" maxLength={key === "name" ? 80 : 20}
        onChange={(e) => change(key, e.target.value)}
        onBlur={() => money && setValues((v) => ({ ...v, [key]: group(v[key]) }))}
        aria-invalid={!!errors[key]} aria-describedby={`note-${key}`} />
      <p id={`note-${key}`} className={`mt-1 text-xs ${errors[key] ? "font-semibold text-loss" : "text-muted"}`}>{errors[key] ?? hint}</p>
    </div>
  );

  return (
    <>
      <PageTitle title="Бизнесийн бүртгэл" sub="Сүүлийн сарын эсвэл дундаж нэг сарын тоогоо оруулна уу.">
        <button type="button" className="btn-secondary" onClick={() => { setEditing(""); setValues(SAMPLE); setErrors({}); }}>Жишээ өгөгдөл бөглөх</button>
      </PageTitle>
      <form onSubmit={submit} onKeyDown={(e) => { if (e.key === "Enter" && e.target instanceof HTMLInputElement && !e.target.id.startsWith("field-")) e.preventDefault(); }} noValidate className="max-w-4xl space-y-4">
        {own.length > 0 && (
          <div className="card">
            <label htmlFor="pick" className="mb-1.5 block text-sm font-bold">Бүртгэлтэй компани</label>
            <select id="pick" className="input" value={editing} onChange={(e) => select(e.target.value)}>
              <option value="">Шинэ компани бүртгэх</option>
              {own.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
        <DocumentImport key={importKey} onApply={(r) => {
          setValues((v) => ({ ...v, ...r.form }));
          setEvidence(r.evidence);
          setErrors({});
        }} />
        <fieldset className="card grid gap-4 sm:grid-cols-2">
          <legend className="sr-only">Үндсэн мэдээлэл</legend>
          {field("name", "Компанийн нэр", undefined, false)}
          <div>
            <label htmlFor="field-businessType" className="mb-1.5 block text-sm font-bold">Бизнесийн төрөл</label>
            <select id="field-businessType" className={`input ${errors.businessType ? "input-error" : ""}`} value={values.businessType} onChange={(e) => change("businessType", e.target.value)} aria-invalid={!!errors.businessType}>
              <option value="">Сонгох</option>
              {BUSINESS_TYPES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <p className="mt-1 text-xs font-semibold text-loss">{errors.businessType}</p>
          </div>
          {field("revenue", "Сарын орлого")}
          {field("expenses", "Сарын нийт зарлага", "Доорх бүх зардлыг багтаасан дүн.")}
          {field("employees", "Ажилтны тоо", "Ганцаараа ажилладаг бол 0.", false)}
        </fieldset>
        <fieldset className="card">
          <legend className="sr-only">Зардлын задаргаа</legend>
          <h2 className="mb-4 text-lg font-extrabold">Зардлын задаргаа</h2>
          <div className="grid gap-4 sm:grid-cols-2">{FIELDS.map((f) => field(f.key, f.label, f.hint))}</div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-mist p-4 text-sm">
            <p className="num">
              Задаргааны нийлбэр: <b>{mnt(sum)}</b>
              {total > sum && <span className="text-muted">. Ангилагдаагүй {mnt(total - sum)}</span>}
              {total > 0 && sum > total && <span className="font-semibold text-loss">. Нийт зарлагаас {mnt(sum - total)}-өөр их байна</span>}
            </p>
            <button type="button" className="btn-secondary" disabled={!sum} onClick={() => change("expenses", sum.toLocaleString("en-US"))}>Нийлбэрийг нийт зарлага болгох</button>
          </div>
        </fieldset>
        {Object.values(errors).some(Boolean) && <p role="alert" className="font-semibold text-loss">Улаанаар тэмдэглэсэн талбаруудыг засна уу.</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full !text-base sm:w-auto">{busy ? "Тооцоолж байна" : "Хадгалаад шинжилгээ хийх"}</button>
      </form>
    </>
  );
}
