import type { CompanyInput } from "../types";

export type FormValues = Record<keyof CompanyInput, string>;
export type FormErrors = Partial<Record<keyof CompanyInput, string>>;

export const MONEY_FIELDS = ["revenue", "expenses", "rent", "salaries", "inventory", "marketing", "other"] as const;
export const COMPONENT_FIELDS = ["rent", "salaries", "inventory", "marketing", "other"] as const;
const MAX = 1_000_000_000_000;

/** Зөвхөн цифр үлдээнэ (таслал, зай, ₮ тэмдгийг арилгана). Хасах тэмдэг хадгална. */
export const toNumber = (s: string) => {
  const cleaned = s.replace(/[,\s₮]/g, "");
  return /^-?\d+$/.test(cleaned) ? Number(cleaned) : NaN;
};

export function validateCompany(v: FormValues): { errors: FormErrors; data?: CompanyInput } {
  const errors: FormErrors = {};
  const name = v.name.trim();
  if (name.length < 2 || name.length > 80) errors.name = "Компанийн нэрийг 2–80 тэмдэгтээр бичнэ үү.";
  if (!v.businessType) errors.businessType = "Бизнесийн төрлөө сонгоно уу.";

  const n = {} as Record<(typeof MONEY_FIELDS)[number], number>;
  for (const key of MONEY_FIELDS) {
    const value = toNumber(v[key]);
    n[key] = value;
    if (v[key].trim() === "") errors[key] = "Энэ талбарыг бөглөнө үү. Зардалгүй бол 0 гэж бичнэ.";
    else if (Number.isNaN(value)) errors[key] = "Зөвхөн бүхэл тоо оруулна уу.";
    else if (value < 0) errors[key] = "Дүн сөрөг байж болохгүй.";
    else if (value > MAX) errors[key] = "Дүн хэт их байна. Нэг их наядаас бага байх ёстой.";
  }
  if (!errors.revenue && n.revenue === 0) errors.revenue = "Сарын орлого 0-ээс их байх ёстой.";
  if (!errors.expenses && n.expenses === 0) errors.expenses = "Сарын зарлага 0-ээс их байх ёстой.";

  const employees = toNumber(v.employees);
  if (Number.isNaN(employees) || employees < 0 || employees > 100_000)
    errors.employees = "Ажилтны тоог 0–100,000 хооронд бүхэл тоогоор оруулна уу.";
  else if (employees > 0 && n.salaries === 0 && !errors.salaries)
    errors.salaries = "Ажилтантай бол сарын цалингийн дүнг оруулна уу.";

  if (!errors.expenses && COMPONENT_FIELDS.every((k) => !errors[k])) {
    const sum = COMPONENT_FIELDS.reduce((a, k) => a + n[k], 0);
    if (sum > n.expenses)
      errors.expenses = `Нийт зарлага нь задаргааны нийлбэрээс (₮${sum.toLocaleString("en-US")}) бага байж болохгүй.`;
  }

  if (Object.keys(errors).length) return { errors };
  return { errors, data: { name, businessType: v.businessType, employees, ...n } };
}
