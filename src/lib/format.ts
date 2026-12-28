export const mnt = (n: number) => `${n < 0 ? "−" : ""}₮${Math.round(Math.abs(n)).toLocaleString("en-US")}`;

export function mntShort(n: number) {
  const a = Math.abs(n), s = n < 0 ? "−" : "";
  if (a >= 1e9) return `${s}₮${+(a / 1e9).toFixed(1)} тэрбум`;
  if (a >= 1e6) return `${s}₮${+(a / 1e6).toFixed(1)} сая`;
  if (a >= 1e3) return `${s}₮${Math.round(a / 1e3)} мянга`;
  return `${s}₮${Math.round(a)}`;
}

export const pct = (n: number) => `${n < 0 ? "−" : ""}${Math.abs(n).toFixed(1)}%`;

export function date(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function healthLabel(score: number) {
  if (score >= 75) return { text: "Эрүүл", tone: "gain" as const };
  if (score >= 50) return { text: "Анхаарах шаардлагатай", tone: "warn" as const };
  return { text: "Эрсдэлтэй", tone: "loss" as const };
}

export function riskLabel(risk: number) {
  if (risk < 30) return { text: "Бага", tone: "gain" as const };
  if (risk < 60) return { text: "Дунд", tone: "warn" as const };
  return { text: "Өндөр", tone: "loss" as const };
}
