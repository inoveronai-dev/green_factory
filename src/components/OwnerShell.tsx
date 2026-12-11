"use client";

import {
  BookOpen,
  Briefcase,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  LogOut,
  PenLine,
  Receipt,
  Ruler,
  Settings,
  Tractor,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDemo } from "@/context/DemoProvider";
import { cn } from "@/lib/utils";

const polozky = [
  { href: "/majitel", nazov: "Prehľad", ikona: LayoutDashboard },
  { href: "/majitel/planovanie", nazov: "Plánovanie", ikona: CalendarRange },
  { href: "/majitel/kontrola", nazov: "Na kontrolu", ikona: ClipboardCheck, kluc: "kontrola" },
  { href: "/majitel/zakazky", nazov: "Zákazky", ikona: Briefcase },
  { href: "/majitel/vyuctovanie", nazov: "Vyúčtovanie", ikona: FileText, kluc: "faktury" },
  { href: "/majitel/vyplaty", nazov: "Výplaty", ikona: Wallet },
  { href: "/majitel/normy", nazov: "Moje normy", ikona: Ruler },
  { href: "/majitel/stroje", nazov: "Stroje", ikona: Tractor },
  { href: "/majitel/kniznica", nazov: "Knižnica", ikona: BookOpen },
  { href: "/majitel/doklady", nazov: "Doklady", ikona: Receipt },
  { href: "/majitel/kalendar", nazov: "Kalendár", ikona: CalendarDays },
  { href: "/majitel/tim", nazov: "Tím", ikona: Users },
  { href: "/majitel/nastavenia", nazov: "Nastavenia", ikona: Settings },
] as const;

export function OwnerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { zapisy, vyuctovane, zakazky, odhlasit } = useDemo();
  const kontrola = zapisy.filter((zapis) => zapis.stav === "na_kontrolu").length;
  const faktury = zakazky.filter(
    (zakazka) => zakazka.pripraveneNaVyuctovanie && !vyuctovane.includes(zakazka.id),
  ).length;
  const odznaky: Record<string, number> = { kontrola, faktury };

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 md:flex-row md:py-6">
      <nav className="flex gap-2 overflow-x-auto md:min-h-[calc(100vh-6rem)] md:w-56 md:shrink-0 md:flex-col md:overflow-visible">
        {polozky.map((polozka) => {
          const aktivna =
            polozka.href === "/majitel" ? pathname === "/majitel" : pathname.startsWith(polozka.href);
          const Ikona = polozka.ikona;
          const pocet = "kluc" in polozka ? odznaky[polozka.kluc] : 0;
          return (
            <Link
              key={polozka.href}
              href={polozka.href}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-semibold",
                aktivna ? "bg-emerald-600 text-white" : "bg-white text-stone-700 ring-1 ring-emerald-950/5 hover:bg-emerald-50",
              )}
            >
              <Ikona className="h-4 w-4" />
              <span className="flex-1">{polozka.nazov}</span>
              {pocet > 0 ? (
                <span className={cn("rounded-full px-2 py-0.5 text-xs", aktivna ? "bg-white/20" : "bg-orange-100 text-orange-800")}>
                  {pocet}
                </span>
              ) : null}
            </Link>
          );
        })}
        <Link href="/zamestnanec" className="flex shrink-0 items-center gap-2 rounded-2xl bg-white px-3 py-2.5 text-sm font-semibold text-stone-700 ring-1 ring-emerald-950/5 hover:bg-emerald-50">
          <PenLine className="h-4 w-4" />
          Zapísať moju prácu
        </Link>
        <div className="mt-auto hidden rounded-2xl bg-white px-3 py-3 ring-1 ring-emerald-950/5 md:block">
          <p className="font-semibold">Michal Benček</p>
          <button type="button" onClick={odhlasit} className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-emerald-800">
            <LogOut className="h-4 w-4" />
            Odhlásiť sa
          </button>
        </div>
        <button type="button" onClick={odhlasit} className="flex shrink-0 items-center gap-2 rounded-2xl bg-white px-3 py-2.5 text-sm font-semibold text-stone-700 ring-1 ring-emerald-950/5 md:hidden">
          <LogOut className="h-4 w-4" />
          Odhlásiť sa
        </button>
      </nav>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
