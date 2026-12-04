"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AppHeader() {
  const pathname = usePathname();
  if (pathname === "/" || pathname.startsWith("/zamestnanec")) return null;

  return (
    <header className="sticky top-0 z-40 border-b border-emerald-950/5 bg-[#eef6ef]/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center px-4 py-3">
        <Link href="/majitel" className="flex min-w-0 flex-col items-start">
          <img src="/brand/greenfactory-logo.png" alt="Green Factory" className="h-9 w-auto" />
          <span className="mt-0.5 text-xs text-stone-500">Denník prác</span>
        </Link>
      </div>
    </header>
  );
}
