"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function AppHeader() {
  const pathname = usePathname();
  const zamestnanec = pathname.startsWith("/zamestnanec");
  const majitel = pathname.startsWith("/majitel");

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 border-b border-emerald-950/5 bg-[#eef6ef]/90 backdrop-blur",
          zamestnanec && "hidden lg:block",
        )}
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="flex min-w-0 flex-col items-start">
            <img src="/brand/greenfactory-logo.png" alt="Green Factory" className="h-9 w-auto" />
            <span className="mt-0.5 text-xs text-stone-500">Denník prác</span>
          </Link>
          <nav className="flex rounded-full bg-white p-1 shadow-sm ring-1 ring-emerald-950/10" aria-label="Prepínač pohľadu">
            <Link
              href="/zamestnanec"
              className={cn(
                "rounded-full px-3 py-2 text-center text-sm font-semibold sm:px-4",
                zamestnanec ? "bg-emerald-600 text-white" : "text-stone-600 hover:text-emerald-800",
              )}
            >
              Pohľad zamestnanca
            </Link>
            <Link
              href="/majitel"
              className={cn(
                "rounded-full px-3 py-2 text-center text-sm font-semibold sm:px-4",
                majitel ? "bg-emerald-600 text-white" : "text-stone-600 hover:text-emerald-800",
              )}
            >
              Pohľad majiteľa
            </Link>
          </nav>
        </div>
      </header>
      {zamestnanec ? (
        <Link
          href="/majitel"
          className="fixed bottom-24 right-4 z-50 rounded-full bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lg lg:hidden"
        >
          Prepnúť pohľad
        </Link>
      ) : null}
    </>
  );
}
