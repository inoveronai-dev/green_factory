"use client";

import { RotateCcw } from "lucide-react";
import { useDemo } from "@/context/DemoProvider";

export function DemoFooter() {
  const { reset, firma } = useDemo();
  return (
    <footer className="border-t border-emerald-950/5 px-4 py-6">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 text-left sm:flex-row sm:items-center">
        <p className="text-sm text-stone-500">
          Ukážkové dáta pre {firma.nazov}, júl 2026. Nič sa neposiela na server.
        </p>
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-11 items-center gap-2 rounded-full border border-stone-200 bg-white px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50"
        >
          <RotateCcw className="h-4 w-4" />
          Obnoviť demo
        </button>
      </div>
    </footer>
  );
}
