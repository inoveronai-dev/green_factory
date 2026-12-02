"use client";

import { Check, X } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/context/DemoProvider";

const bolesti = [
  "Ručné prepisovanie a sčítavanie hodín",
  "Neúplné zápisy, chýba čo, ako dlho, aký materiál",
  "Výplaty a faktúry počítané ručne",
  "Nacenenie odhadom, zákazky v mínuse nikto nevidí",
];

const vyhody = [
  "Partia zapíše deň za 1 minútu",
  "Výplaty a vyúčtovanie sa spočítajú samé",
  "Vidíte zisk každej zákazky",
  "Vlastné normy namiesto odhadov",
];

export default function Uvod() {
  const { firma } = useDemo();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
      <div className="max-w-3xl">
        {firma.region ? (
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">{firma.region}</p>
        ) : null}
        <h1 className={`${firma.region ? "mt-2" : ""} text-4xl font-semibold tracking-tight text-emerald-950 sm:text-5xl`}>
          Denník prác pre {firma.nazov}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-stone-600">
          Partia zapíše v mobile, vy len schválite. Výplaty, faktúry aj zisk zákaziek máte spočítané.
        </p>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <section className="rounded-2xl bg-stone-200/70 p-5 ring-1 ring-stone-300/80">
          <h2 className="text-lg font-semibold text-stone-700">Dnes</h2>
          <div className="mt-4 overflow-hidden rounded-xl bg-white/70 font-mono text-sm text-stone-600 shadow-inner">
            <div className="grid grid-cols-[72px_1fr] border-b border-stone-200 bg-stone-100 px-3 py-2 text-xs text-stone-400">
              <span>deň</span>
              <span>zápis</span>
            </div>
            {[
              ["4. 16.", "park, záhony"],
              ["Marek", "7-?? Novákovci"],
              ["po obede", "koberec u Kováčov"],
              ["Jana", "8,5 h ??"],
            ].map(([den, text]) => (
              <div key={text} className="grid grid-cols-[72px_1fr] border-b border-dashed border-stone-200 px-3 py-2 last:border-0">
                <span className="text-stone-400">{den}</span>
                <span>{text}</span>
              </div>
            ))}
          </div>
          <ul className="mt-5 space-y-3">
            {bolesti.map((text) => (
              <li key={text} className="flex gap-2 text-sm text-stone-700">
                <X className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl bg-emerald-600 p-5 text-white shadow-lg shadow-emerald-900/10">
          <h2 className="text-lg font-semibold">S aplikáciou</h2>
          <div className="mt-4 rounded-xl bg-white px-4 py-4 text-emerald-950">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Dnešný zápis</p>
            <p className="mt-1 text-lg font-semibold leading-snug">Kosenie · 2 h 15 min · Novákovci · Marek + Jana</p>
          </div>
          <ul className="mt-5 space-y-3">
            {vyhody.map((text) => (
              <li key={text} className="flex gap-2 text-sm">
                <Check className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <Button asChild size="xl" className="w-full">
          <Link href="/zamestnanec">Pozrieť ako zamestnanec</Link>
        </Button>
        <Button asChild size="xl" variant="outline" className="w-full bg-white">
          <Link href="/majitel">Pozrieť ako majiteľ</Link>
        </Button>
      </div>
    </div>
  );
}
