import { BarChart3, ClipboardCheck, FileText, History, Menu, Settings, UserRound, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useAuth } from "../auth/AuthProvider";
import { navigate } from "../lib/router";
import { useSaveFailed } from "../lib/storage";
import { Logo } from "./ui";

const LINKS = [
  { to: "register", label: "Бүртгэл", icon: ClipboardCheck },
  { to: "dashboard", label: "Хяналтын самбар", icon: BarChart3 },
  { to: "report", label: "Тайлан", icon: FileText },
  { to: "history", label: "Түүх", icon: History },
  { to: "admin", label: "Админ", icon: Settings },
];

export function Shell({ page, children }: { page: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const saveFailed = useSaveFailed();
  const { user } = useAuth();
  const links = [...LINKS, { to: user ? "account" : "login", label: user ? "Миний самбар" : "Нэвтрэх", icon: UserRound }];
  const go = (to: string) => { setOpen(false); navigate(to); };
  return (
    <div className="min-h-screen">
      <header className="no-print sticky top-0 z-20 bg-navy text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <button type="button" onClick={() => go("home")} aria-label="Нүүр хуудас"><Logo light /></button>
          <button type="button" className="rounded-lg p-2 lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Цэс">
            {open ? <X /> : <Menu />}
          </button>
          <nav className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-16 flex-col gap-1 bg-navy p-3 lg:static lg:flex lg:flex-row lg:p-0`}>
            {links.map(({ to, label, icon: Icon }) => (
              <button key={to} type="button" onClick={() => go(to)} aria-current={page === to ? "page" : undefined}
                className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${page === to ? "bg-violet text-white" : "text-white/80 hover:bg-white/10"}`}>
                <Icon size={17} aria-hidden />{label}
              </button>
            ))}
          </nav>
        </div>
      </header>
      {saveFailed && <p role="alert" className="bg-warn-soft px-4 py-2 text-center text-sm text-warn">Хөтөч өгөгдөл хадгалахыг зөвшөөрсөнгүй. Хуудсыг хаавал оруулсан мэдээлэл устна.</p>}
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
