import type { CategoryId } from "../types";

export const CATEGORIES: { id: CategoryId; name: string; short: string; weight: number }[] = [
  { id: "financial", name: "Санхүүгийн удирдлага", short: "Санхүү", weight: 0.2 },
  { id: "sales", name: "Борлуулалтын гүйцэтгэл", short: "Борлуулалт", weight: 0.17 },
  { id: "employee", name: "Ажилтны бүтээмж", short: "Ажилтан", weight: 0.13 },
  { id: "inventory", name: "Бараа материалын удирдлага", short: "Бараа", weight: 0.13 },
  { id: "marketing", name: "Маркетингийн үр ашиг", short: "Маркетинг", weight: 0.12 },
  { id: "operations", name: "Үйл ажиллагааны зардал", short: "Зардал", weight: 0.15 },
  { id: "retention", name: "Үйлчлүүлэгч тогтоон барих", short: "Үйлчлүүлэгч", weight: 0.1 },
];

export const categoryName = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!.name;
