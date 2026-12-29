/**
 * Орлогод эзлэх зардлын жишиг хувь.
 * АНХААР: эдгээр нь MVP-ийн таамаг утга. Албан ёсны статистик биш.
 * Бодит салбарын өгөгдөл цуглуулсны дараа энд шинэчилнэ.
 */
export interface Benchmarks { rent: number; salaries: number; inventory: number; marketing: number; }

export const BUSINESS_TYPES: { id: string; name: string; bench: Benchmarks }[] = [
  { id: "retail", name: "Жижиглэн худалдаа", bench: { rent: 0.1, salaries: 0.15, inventory: 0.6, marketing: 0.04 } },
  { id: "wholesale", name: "Бөөний худалдаа", bench: { rent: 0.05, salaries: 0.1, inventory: 0.72, marketing: 0.02 } },
  { id: "food", name: "Ресторан, кафе, хоол үйлдвэрлэл", bench: { rent: 0.12, salaries: 0.25, inventory: 0.35, marketing: 0.05 } },
  { id: "service", name: "Ахуйн болон мэргэжлийн үйлчилгээ", bench: { rent: 0.12, salaries: 0.35, inventory: 0.12, marketing: 0.07 } },
  { id: "beauty", name: "Гоо сайхан, салон", bench: { rent: 0.15, salaries: 0.35, inventory: 0.15, marketing: 0.07 } },
  { id: "manufacturing", name: "Үйлдвэрлэл", bench: { rent: 0.07, salaries: 0.2, inventory: 0.45, marketing: 0.03 } },
  { id: "construction", name: "Барилга", bench: { rent: 0.04, salaries: 0.22, inventory: 0.48, marketing: 0.02 } },
  { id: "it", name: "Мэдээллийн технологи", bench: { rent: 0.08, salaries: 0.5, inventory: 0.05, marketing: 0.1 } },
  { id: "transport", name: "Тээвэр, ложистик", bench: { rent: 0.05, salaries: 0.25, inventory: 0.2, marketing: 0.02 } },
  { id: "health", name: "Эрүүл мэнд", bench: { rent: 0.1, salaries: 0.38, inventory: 0.2, marketing: 0.05 } },
  { id: "education", name: "Боловсрол, сургалт", bench: { rent: 0.15, salaries: 0.45, inventory: 0.05, marketing: 0.08 } },
  { id: "tourism", name: "Аялал жуулчлал, зочид буудал", bench: { rent: 0.12, salaries: 0.25, inventory: 0.18, marketing: 0.09 } },
  { id: "agriculture", name: "Хөдөө аж ахуй", bench: { rent: 0.05, salaries: 0.2, inventory: 0.4, marketing: 0.02 } },
  { id: "other", name: "Бусад", bench: { rent: 0.1, salaries: 0.25, inventory: 0.3, marketing: 0.05 } },
];

export const businessType = (id: string) =>
  BUSINESS_TYPES.find((t) => t.id === id) ?? BUSINESS_TYPES[BUSINESS_TYPES.length - 1];
