import { Banknote, Check, ClipboardList, EyeOff, FileDown, Gauge, LineChart, Target } from "lucide-react";
import { useState } from "react";
import { LeakFlow } from "../components/LeakFlow";
import { Logo, Modal } from "../components/ui";
import { navigate } from "../lib/router";

const FEATURES = [
  { icon: EyeOff, title: "Далд зардлыг илрүүлнэ", text: "Задаргаанд ороогүй мөнгө, жишгээс өндөр зардал, шалгах шаардлагатай эрсдэлт цэгүүдийг жагсаана." },
  { icon: Banknote, title: "Алдагдлыг төгрөгөөр тооцно", text: "Ангилал бүрийн боломжит алдагдал, хэмнэлтийг томьёотой нь хамт харуулна." },
  { icon: Gauge, title: "Эрүүл мэндийн оноо", text: "7 чиглэлээр 0–100 оноо өгч хамгийн сул талыг тодруулна." },
  { icon: Target, title: "30 хоногийн төлөвлөгөө", text: "Долоо хоног бүрийн хийх ажлыг гаргаж, гүйцэтгэлээ тэмдэглэнэ." },
  { icon: LineChart, title: "Явцаа харьцуулна", text: "Тайлангийн түүх хадгалагдаж, оноо хэрхэн өөрчлөгдөж буйг харуулна." },
  { icon: FileDown, title: "PDF ба хэвлэх", text: "Тайлангаа татаж авч нягтлан, түншүүддээ танилцуулна." },
];

const STEPS = [
  { title: "Бизнесээ бүртгэ", text: "Орлого, зарлага, ажилтны тоо зэрэг үндсэн тоогоо оруулна." },
  { title: "Оношилгоонд хариул", text: "28 асуулт. Ойролцоогоор 7–10 минут." },
  { title: "Үр дүнгээ хар", text: "Самбар дээр тоо, графикаар алдагдлаа харна." },
  { title: "Төлөвлөгөөг хэрэгжүүл", text: "Тайлангийн зөвлөмжийг 30 хоногт гүйцэтгэж, дахин оношилно." },
];

const PLANS = [
  { name: "Эхлэл", price: "₮0", period: "", items: ["Бүрэн оношилгоо", "Тайлан ба PDF", "Төхөөрөмж дээрх түүх"], cta: "Үнэгүй эхлэх", ready: true },
  { name: "Бизнес", price: "₮49,000", period: "/сар", items: ["AI-ийн дэлгэрэнгүй тайлбар", "Үүлэн хадгалалт", "Сар бүрийн харьцуулалт"], cta: "Төлөвлөгөөг үзэх", ready: false },
  { name: "Байгууллага", price: "₮149,000", period: "/сар", items: ["Олон салбар, хэрэглэгч", "Нягтлангийн хандалт", "Нэгтгэсэн тайлан"], cta: "Төлөвлөгөөг үзэх", ready: false },
];

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

export function Landing() {
  const [plan, setPlan] = useState<string | null>(null);
  return (
    <div className="bg-white">
      <div className="bg-navy text-white">
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4">
          <Logo light />
          <nav className="hidden gap-6 text-sm font-semibold text-white/80 md:flex">
            <button type="button" className="hover:text-white" onClick={() => scrollTo("features")}>Боломжууд</button>
            <button type="button" className="hover:text-white" onClick={() => scrollTo("how")}>Хэрхэн ажилладаг</button>
            <button type="button" className="hover:text-white" onClick={() => scrollTo("pricing")}>Үнэ</button>
          </nav>
          <button type="button" className="btn bg-white/10 text-white hover:bg-white/20" onClick={() => navigate("dashboard")}>Демо үзэх</button>
        </header>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-8 lg:grid-cols-[1fr_1.05fr] lg:pt-14">
          <div>
            <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl lg:text-[3.4rem]">Таны бизнес хаана мөнгөө алдаж байна вэ?</h1>
            <p className="mt-5 max-w-xl text-lg text-white/80">
              CompanyLoss AI таны санхүүгийн тоо, өдөр тутмын ажиллагааг шинжилж далд зардал, үр ашиггүй үйл ажиллагаа, ашгаа өсгөх боломжийг харуулна.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" className="btn-primary !px-7 !text-base" onClick={() => navigate("register")}>Үнэгүй шинжилгээ эхлэх</button>
              <button type="button" className="btn border border-white/25 text-white hover:bg-white/10" onClick={() => scrollTo("how")}>Хэрхэн ажилладаг вэ</button>
            </div>
            <p className="mt-4 text-sm text-white/60">Бүртгэлийн хураамжгүй. Мэдээлэл зөвхөн таны төхөөрөмжид хадгалагдана.</p>
          </div>
          <LeakFlow />
        </section>
      </div>

      <section id="features" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-3xl font-extrabold tracking-tight">Тоон дээр суурилсан шийдвэр гарга</h2>
        <p className="mt-2 max-w-2xl text-muted">Худалдаа, хоол, үйлчилгээ, үйлдвэрлэл, барилга, тээвэр гээд бүх төрлийн бизнест.</p>
        <ul className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="border-t-2 border-navy pt-4">
              <Icon className="text-violet" aria-hidden />
              <h3 className="mt-3 text-lg font-bold">{title}</h3>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="how" className="bg-mist">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-3xl font-extrabold tracking-tight">Хэрхэн ажилладаг вэ</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="card">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-navy font-extrabold text-white">{i + 1}</span>
                <h3 className="mt-4 font-bold">{s.title}</h3>
                <p className="mt-1 text-sm text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 flex max-w-3xl gap-2 text-sm text-muted">
            <ClipboardList className="shrink-0" size={18} aria-hidden />
            Одоогийн хувилбар тоог томьёогоор тооцож, зөвлөмжийг урьдчилан бичсэн дүрмээр сонгодог. AI загвар хараахан холбогдоогүй.
          </p>
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-3xl font-extrabold tracking-tight">Үнэ</h2>
        <p className="mt-2 text-muted">Төлбөртэй багцууд бэлтгэгдэж байгаа. Үнэ нь урьдчилсан бөгөөд одоогоор төлбөр авахгүй.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {PLANS.map((p) => (
            <article key={p.name} className={`card flex flex-col ${p.ready ? "!border-2 !border-violet" : ""}`}>
              <h3 className="font-bold">{p.name}</h3>
              <p className="num mt-2 text-3xl font-extrabold">{p.price}<span className="text-base font-semibold text-muted">{p.period}</span></p>
              <ul className="my-5 flex-1 space-y-2 text-sm">
                {p.items.map((i) => <li key={i} className="flex gap-2"><Check size={18} className="shrink-0 text-violet" aria-hidden />{i}</li>)}
              </ul>
              <button type="button" className={p.ready ? "btn-primary" : "btn-secondary"} onClick={() => (p.ready ? navigate("register") : setPlan(p.name))}>{p.cta}</button>
            </article>
          ))}
        </div>
      </section>

      <footer className="bg-navy text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5 px-4 py-10">
          <div><Logo light /><p className="mt-2 text-sm text-white/60">Монголын бизнес эрхлэгчдэд зориулсан алдагдлын оношилгоо.</p></div>
          <nav className="flex flex-wrap gap-5 text-sm text-white/80">
            <button type="button" className="hover:text-white" onClick={() => navigate("register")}>Шинжилгээ эхлэх</button>
            <button type="button" className="hover:text-white" onClick={() => navigate("privacy")}>Нууцлал ба нөхцөл</button>
            <button type="button" className="hover:text-white" onClick={() => navigate("admin")}>Админ</button>
          </nav>
          <p className="w-full text-xs text-white/50">© {new Date().getFullYear()} CompanyLoss AI. Тайлан нь мэргэжлийн аудит, санхүүгийн зөвлөгөөг орлохгүй.</p>
        </div>
      </footer>

      {plan && (
        <Modal title={`“${plan}” багц`} onClose={() => setPlan(null)}>
          <p className="text-muted">Энэ багц хараахан нээгдээгүй, төлбөрийн систем холбогдоогүй. Одоогоор үнэгүй хувилбарын бүх боломжийг ашиглах боломжтой.</p>
          <button type="button" className="btn-primary mt-5" onClick={() => navigate("register")}>Үнэгүй хувилбараар эхлэх</button>
        </Modal>
      )}
    </div>
  );
}
