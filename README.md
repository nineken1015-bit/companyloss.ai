<<<<<<< HEAD
# CompanyLoss AI

Монголын бизнес эрхлэгчдэд санхүүгийн алдагдал, далд зардал, үр ашиггүй ажиллагааг илрүүлэх вэб MVP.
React 19, TypeScript, Tailwind CSS 3, Lucide, Recharts, Vite.

## Суулгах

Node.js 20.19+ (эсвэл 22.12+) хэрэгтэй.

```bash
npm install
npm run dev          # http://localhost:5173
```

| Команд | Үүрэг |
|---|---|
| `npm run build` | `dist/` хавтсанд production build |
| `npm run preview` | build-ийг локал дээр шалгах |
| `npm run build:single` | бүх зүйл нэг `dist/index.html` файлд |
| `npm test` | тооцоолол, оролтын шалгалтын тест |
| `npm run typecheck` | TypeScript шалгалт |

**Байршуулах:** `dist/` хавтсыг Vercel, Netlify, Cloudflare Pages, Nginx зэрэг статик хостинг руу хуулна. Hash routing тул сервер дээр нэмэлт тохиргоо шаардахгүй.

**Админ:** `#admin`, демо код `1234`.

## Бүтэц

```
src/
  pages/        Нүүр, бүртгэл, оношилгоо, самбар, тайлан, түүх, админ, нууцлал
  components/   UI, график, толгой цэс
  data/         асуулга (28), ангиллын жин, бизнесийн төрөл ба жишиг, демо өгөгдөл
  engine/       calculations.ts (тоон тооцоо), rules.ts (дүрмийн зөвлөмж), тест
  services/ai/  AnalysisProvider интерфэйс: дүрэм ба Claude
  lib/          localStorage, router, PDF, формат, шалгалт
server/         Claude API прокси серверийн жишээ
```

## Тооцооллын арга

| Үзүүлэлт | Томьёо |
|---|---|
| Ангиллын эрсдэл | Σ(жин × оноо) ÷ Σ(жин × дээд оноо) × 100 |
| Эрсдэлийн оноо | ангиллын эрсдэлийн жигнэсэн дундаж |
| Маржингийн эрсдэл | ≥20% → 10, 0% → 70, ≤−20% → 100 |
| Эрүүл мэндийн оноо | 100 − (0.7 × эрсдэлийн оноо + 0.3 × маржингийн эрсдэл) |
| Алдагдал | суурь дүн × ангиллын дээд коэффициент × эрсдэл |
| Нөхөх боломж | алдагдлын 35–65% |

> **Чухал:** коэффициент (`LEAK_RATES`), салбарын жишиг (`data/businessTypes.ts`), асуултын жин нь **таамаг утга**.
> Бодит хэрэглэгчдэд гаргахаас өмнө санхүүгийн мэргэжилтнээр хянуулж, бодит өгөгдлөөр тохируулна уу.

## Claude API холбох

Одоо AI холбогдоогүй. Бүх зөвлөмж `engine/rules.ts`-ээс гарна.

1. `npm i express @anthropic-ai/sdk && npm i -D tsx @types/express`
2. `ANTHROPIC_API_KEY=... npx tsx server/claude-proxy.example.ts`
3. `.env.local`:
   ```
   VITE_AI_PROVIDER=claude
   VITE_AI_ENDPOINT=/api/analyze
   ```
4. `vite.config.ts`-ийн буцаах объектод: `server: { proxy: { "/api": "http://localhost:8787" } }`
5. `npm run dev`

Тоог үргэлж апп өөрөө тооцно, Claude зөвхөн тайлбар, зөвлөмж бичнэ. Алдаа гарвал дүрмийн зөвлөмж рүү шилжинэ. Компанийн нэрийг илгээхгүй.
Прокси жишээг энэ төсөлд ажиллуулж шалгаагүй. Нууцлалын хуудас болон нүүрний текстийг AI холбохдоо шинэчилнэ (өгөгдөл гадагш илгээгдэх болно).

## Production-д гаргахаас өмнө

- Бодит backend, өгөгдлийн сан, хэрэглэгчийн нэвтрэлт (localStorage нь зөвхөн нэг хөтөчид хадгална).
- Админ хэсгийг серверийн эрхээр хамгаалах. Одоогийн PIN нь хамгаалалт биш.
- AI прокси дээр нэвтрэлт, rate limit, оролтын шалгалт.
- Төлбөрийн систем (үнийн багц одоогоор зөвхөн харагдана).
- Нууцлалын бодлогыг хуульчаар хянуулах.
"# companyloss.ai" 
=======
# companyloss.ai
AI-powered company risk and loss assessment platform.
>>>>>>> 7f7a5d32cec4dbe2c87ac356ae27e493a42d83d9
# CompanyLoss AI

AI-powered company risk and loss assessment platform.

## About
CompanyLoss AI helps businesses identify risks, estimate potential losses, and make better decisions.

## Technology
- React
- TypeScript
- Vite
- Tailwind CSS
