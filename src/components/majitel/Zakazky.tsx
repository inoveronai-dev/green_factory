"use client";

import Link from "next/link";
import { PlanBar, TypStitok, Zisk } from "@/components/majitel/casti";
import { InfoTip } from "@/components/InfoTip";
import { useDemo, useVypocty } from "@/context/DemoProvider";
import { eur, hodinyTabulka, obdobieZakazky } from "@/lib/format";
import { vzorecZisku } from "@/lib/vypocty";

export function Zakazky() {
  const { zakazky } = useDemo();
  const { vysledky } = useVypocty();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Zákazky</h1>
        <p className="text-stone-600">Čísla za celú zákazku od jej začiatku.</p>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-emerald-950/5">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="text-stone-500">
            <tr className="border-b border-stone-100">
              <th className="px-4 py-3 font-medium">Zákazka</th>
              <th className="px-4 py-3 font-medium">Typ</th>
              <th className="px-4 py-3 font-medium">Hodiny</th>
              <th className="px-4 py-3 font-medium">Tržba</th>
              <th className="px-4 py-3 font-medium">Náklad</th>
              <th className="px-4 py-3 font-medium">
                <span className="inline-flex items-center gap-1">Zisk / strata <InfoTip text={vzorecZisku()} /></span>
              </th>
            </tr>
          </thead>
          <tbody>
            {zakazky.map((polozka) => {
              const vysledok = vysledky.find((riadok) => riadok.zakazkaId === polozka.id);
              if (!vysledok) return null;
              const naklad = vysledok.mzdovyNaklad + vysledok.materialNakup + vysledok.strojeNaklad + vysledok.dokladyNakup + vysledok.odpadNakup + vysledok.specifickeNaklad;
              return (
                <tr key={polozka.id} className="border-b border-stone-50 last:border-0 hover:bg-emerald-50/40">
                  <td className="px-4 py-3">
                    <Link href={`/majitel/zakazky/${polozka.id}`} className="font-semibold text-emerald-900 hover:underline">
                      {polozka.nazov}
                    </Link>
                    <p className="text-xs text-stone-500">{polozka.zakaznik}</p>
                    <p className="text-xs text-stone-400">{obdobieZakazky(polozka.obdobieOd, polozka.obdobieDo)}</p>
                  </td>
                  <td className="px-4 py-3"><TypStitok typ={polozka.typ} naviac={polozka.naviac} /></td>
                  <td className="px-4 py-3">
                    <p className="mb-1 text-xs text-stone-500">{hodinyTabulka(vysledok.hodiny)} / {hodinyTabulka(polozka.planovaneHodiny)}</p>
                    <PlanBar hodnota={vysledok.percentoPlanu} />
                  </td>
                  <td className="px-4 py-3 tabular-nums">{eur(vysledok.trzba)}</td>
                  <td className="px-4 py-3 tabular-nums">{eur(naklad)}</td>
                  <td className="px-4 py-3"><Zisk suma={vysledok.zisk} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
