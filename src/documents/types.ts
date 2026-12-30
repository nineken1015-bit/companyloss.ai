export type FieldId =
  | "companyName" | "period"
  | "revenue" | "expenses" | "operatingExpenses" | "salaries" | "rent" | "inventory" | "marketing" | "other"
  | "assets" | "liabilities" | "loans" | "cashFlow" | "profit";

export type NumericFieldId = Exclude<FieldId, "companyName" | "period">;

export interface Location { sheet?: string; page?: number; row?: number; cell?: string; table?: number; paragraph?: number }

export interface Cell {
  text: string;
  /** Excel-ийн тоон нүд. Текстээс уншсан тоонд хоосон. */
  number?: number;
  ref?: string;
}

export interface Row { location: Location; cells: Cell[] }

export interface ReadResult { rows: Row[]; warnings: string[] }

/** high: нэр яг таарсан. review: хүн заавал шалгана. */
export type Confidence = "high" | "review";

export interface Candidate {
  id: string;
  field: NumericFieldId;
  value: number | null;
  /** Баримт дээр бичигдсэн хэлбэр */
  raw: string;
  label: string;
  column?: string;
  file: string;
  location: Location;
  confidence: Confidence;
  notes: string[];
}

export interface TextFinding { field: "companyName" | "period"; value: string; file: string; location: Location; confidence: Confidence; months?: number }

export interface Extraction {
  candidates: Candidate[];
  texts: TextFinding[];
  /** Нэр нь танигдсан ч утга нь уншигдаагүй мөрүүд */
  emptyLabels: { field: NumericFieldId; label: string; file: string; location: Location }[];
  /** Тоотой ч аль үзүүлэлт болох нь танигдаагүй мөрийн тоо */
  unrecognized: number;
  warnings: string[];
}

export interface Evidence {
  field: FieldId;
  /** Баримтаас баталгаажуулсан дүн (хугацааны хуваалтаас өмнө) */
  documentValue: number | string;
  /** Апп-д хэрэглэсэн дүн */
  value: number | string;
  months: number;
  source: string;
  edited: boolean;
}

export class DocumentError extends Error {
  constructor(public code: "type" | "size" | "empty" | "corrupt" | "password" | "ocr" | "limit" | "timeout", message: string) {
    super(message);
    this.name = "DocumentError";
  }
}
