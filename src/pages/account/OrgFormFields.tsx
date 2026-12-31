import { BUSINESS_TYPES } from "../../data/businessTypes";
import { COMPANY_SIZES, type OrgForm } from "../../org/api";
import { Field } from "./shared";

export const EMPTY_ORG: OrgForm = { name: "", registration_number: "", country: "Монгол", industry: "", company_email: "", company_size: "1-10" };

export function OrgFormFields({ value, onChange }: { value: OrgForm; onChange: (v: OrgForm) => void }) {
  const set = (k: keyof OrgForm) => ({ value: value[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({ ...value, [k]: e.target.value }) });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Байгууллагын нэр" required minLength={2} maxLength={120} {...set("name")} />
      <Field label="Регистрийн дугаар (заавал биш)" maxLength={40} {...set("registration_number")} />
      <Field label="Улс" required minLength={2} maxLength={60} {...set("country")} />
      <Field label="Салбар" required minLength={2} maxLength={80} list="industries" {...set("industry")} />
      <datalist id="industries">{BUSINESS_TYPES.map((b) => <option key={b.id} value={b.name} />)}</datalist>
      <Field label="Байгууллагын имэйл" type="email" required maxLength={254} {...set("company_email")} />
      <label className="block text-sm font-bold">Ажилтны тоо
        <select className="input mt-1.5 font-normal" {...set("company_size")}>{COMPANY_SIZES.map((s) => <option key={s}>{s}</option>)}</select>
      </label>
    </div>
  );
}
