export interface Amount {
  /** null: тоо мөн боловч утгыг нь итгэлтэй тогтоох боломжгүй */
  value: number | null;
  /** Нүдэнд бичигдсэн нэгж (сая, мянга). Байхгүй бол 1 */
  multiplier: number;
  foreign?: string;
}

const UNITS: [RegExp, number][] = [
  [/(тэрбум|billion)/i, 1e9],
  [/(сая|million)/i, 1e6],
  [/(мянган|мянга|мян\.?|thousand)/i, 1e3],
];

export function parseAmount(input: string): Amount | null {
  let s = input.replace(/[\u00a0\u2009\u202f]/g, " ").trim();
  if (!s || s.length > 40) return null;

  const foreign = /(\$|usd|eur|€|cny|¥|rub|₽)/i.exec(s)?.[1];
  if (foreign) s = s.replace(foreign, " ");
  s = s.replace(/(₮|төгрөг\S*|төг\.?|mnt)/gi, " ").trim();

  let multiplier = 1;
  for (const [pattern, factor] of UNITS) {
    const match = new RegExp(`(?<=\\d\\s*)${pattern.source}\\s*$`, "i").exec(s);
    if (match) {
      multiplier = factor;
      s = s.slice(0, match.index).trim();
      break;
    }
  }

  let sign = 1;
  if (/^\(.*\)$/.test(s)) { sign = -1; s = s.slice(1, -1).trim(); }
  if (/^[-−]/.test(s)) { sign *= -1; s = s.slice(1).trim(); }
  if (!/^\d/.test(s) || /^0\d/.test(s)) return null;

  let plain: string | null = null;
  if (/^\d+$/.test(s)) plain = s;
  else if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) plain = s.replace(/,/g, "");
  else if (/^\d{1,3}( \d{3})+([.,]\d{1,2})?$/.test(s)) plain = s.replace(/ /g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3}){2,}(,\d{1,2})?$/.test(s)) plain = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d+[.,]\d{1,2}$/.test(s)) plain = s.replace(",", ".");
  else if (/^\d{1,3}\.\d{3}$/.test(s)) return { value: null, multiplier, foreign }; // 1.250 = 1250 эсвэл 1.25?
  if (plain === null) return null;

  return { value: sign * Number(plain) * multiplier, multiplier, foreign };
}

/** Баримт, хүснэгтийн толгойд бичсэн нэгж: "(мянган төгрөгөөр)" */
export function declaredUnit(text: string): number | null {
  const m = /(?:(тэрбум)|(сая)|(мянган|мянга|мян\.?))\s*(?:төгрөг|төг|₮)|in (billions|millions|thousands)/i.exec(text);
  if (!m) return null;
  const word = m[4]?.toLowerCase();
  if (m[1] || word === "billions") return 1e9;
  if (m[2] || word === "millions") return 1e6;
  return 1e3;
}
