"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/context/DemoProvider";
import { zakazka } from "@/lib/data";
import { datum, eur, hodinyTabulka } from "@/lib/format";
import { nazovObdobiaVyplaty, nazovOdmeny } from "@/lib/popisy";
import { dnes } from "@/lib/vypocty";
import { posunRozsah, rozsahMesiaca, rozsahTyzdna, vypocitajVyplatyObdobia, type RozsahVyplaty } from "@/lib/vyplataObdobie";

const stavy = {
  caka: "Čaká",
  skontrolovane: "Skontrolované",
  vyplatene: "Vyplatené",
} as const;

export function Vyplaty() {
  const demo = useDemo();
  const [rezim, setRezim] = useState<"tyzden" | "mesiac">("mesiac");
  const [rozsah, setRozsah] = useState<RozsahVyplaty>(() => {
    const teraz = new Date();
    return rozsahMesiaca(teraz.getFullYear(), teraz.getMonth() + 1);
  });
  const [vybraty, setVybraty] = useState(demo.zamestnanci[0]?.id ?? "");
  const vyplaty = vypocitajVyplatyObdobia(demo.zamestnanci, demo.zapisy, rozsah, demo.vyplatyStav);
  const osoba = demo.zamestnanci.find((polozka) => polozka.id === vybraty) ?? demo.zamestnanci[0];
  const vyplata = vyplaty.find((polozka) => polozka.zamestnanecId === osoba?.id);

  function nastavRezim(dalsi: "tyzden" | "mesiac") {
    setRezim(dalsi);
    setRozsah(
      dalsi === "mesiac"
        ? rozsahMesiaca(new Date().getFullYear(), new Date().getMonth() + 1)
        : rozsahTyzdna(dnes()),
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Výplaty</h1>
          <p className="text-stone-600">Suma podľa spôsobu odmeny. Hodiny sa zapisujú pri každom.</p>
        </div>
        <Button
          onClick={() => {
            for (const riadok of vyplaty) {
              if (riadok.stavVyplaty === "skontrolovane") {
                demo.nastavVyplatu(`${rozsah.kluc}:${riadok.zamestnanecId}`, "vyplatene");
              }
            }
          }}
        >
          Označiť ako vyplatené
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-white p-1 ring-1 ring-stone-200">
          <button type="button" onClick={() => nastavRezim("tyzden")} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${rezim === "tyzden" ? "bg-emerald-600 text-white" : ""}`}>Týždeň</button>
          <button type="button" onClick={() => nastavRezim("mesiac")} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${rezim === "mesiac" ? "bg-emerald-600 text-white" : ""}`}>Mesiac</button>
        </div>
        <button type="button" aria-label="Predchádzajúce obdobie" onClick={() => setRozsah((aktual) => posunRozsah(aktual, -1))} className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-stone-200"><ChevronLeft className="h-4 w-4" /></button>
        <p className="min-w-48 text-center font-semibold">{rozsah.nazov}</p>
        <button type="button" aria-label="Ďalšie obdobie" onClick={() => setRozsah((aktual) => posunRozsah(aktual, 1))} className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-stone-200"><ChevronRight className="h-4 w-4" /></button>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-emerald-950/5">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="text-stone-500">
            <tr className="border-b border-stone-100">
              <th className="px-4 py-3 font-medium">Zamestnanec</th>
              <th className="px-4 py-3 font-medium">Spôsob odmeny</th>
              <th className="px-4 py-3 font-medium">Obdobie výplaty</th>
              <th className="px-4 py-3 font-medium">Hodiny</th>
              <th className="px-4 py-3 font-medium">Dni v práci</th>
              <th className="px-4 py-3 font-medium">Suma na výplatu</th>
              <th className="px-4 py-3 font-medium">Stav</th>
            </tr>
          </thead>
          <tbody>
            {demo.zamestnanci.map((clovek) => {
              const riadok = vyplaty.find((polozka) => polozka.zamestnanecId === clovek.id);
              if (!riadok) return null;
              return (
                <tr key={clovek.id} onClick={() => setVybraty(clovek.id)} className={`cursor-pointer border-b border-stone-50 last:border-0 ${clovek.id === osoba?.id ? "bg-emerald-50" : "hover:bg-stone-50"}`}>
                  <td className="px-4 py-3 font-semibold">{clovek.meno}</td>
                  <td className="px-4 py-3">{nazovOdmeny[riadok.sposob]}</td>
                  <td className="px-4 py-3">{nazovObdobiaVyplaty[riadok.obdobie]}</td>
                  <td className="px-4 py-3">{hodinyTabulka(riadok.hodiny)}</td>
                  <td className="px-4 py-3">{riadok.dni}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">
                    {riadok.poznamka === "vypláca sa mesačne" ? "—" : eur(riadok.hrubaMzda)}
                    {riadok.poznamka ? <span className="mt-0.5 block text-xs font-normal text-stone-500">{riadok.poznamka}</span> : null}
                    {riadok.odhadMesiaca != null ? <span className="mt-0.5 block text-xs font-normal text-stone-500">Odhad za celý mesiac: {eur(riadok.odhadMesiaca)}</span> : null}
                  </td>
                  <td className="px-4 py-3">{stavy[riadok.stavVyplaty]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {vyplata && osoba ? (
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
          <h2 className="text-lg font-semibold">{osoba.meno} po dňoch</h2>
          <p className="text-sm text-stone-500">
            {nazovOdmeny[osoba.odmena.sposob]}
            {osoba.odmena.sposob === "hodinova" ? ` · ${eur(osoba.odmena.sadzba)} / h` : ""}
            {osoba.odmena.sposob !== "hodinova" ? ` · fix ${eur(osoba.odmena.fix)}` : ""}
            {osoba.odmena.sposob === "fix_hodiny" ? ` · nad ${osoba.odmena.dohodnuteHodiny} h ešte ${eur(osoba.odmena.sadzba)} / h` : ""}
          </p>
          <ul className="mt-3 divide-y divide-stone-100 text-sm">
            {vyplata.dniRozpis.map((den, index) => (
              <li key={`${den.datum}-${index}`} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>{datum(den.datum)}</span>
                <span className="text-stone-500">{[...new Set(den.zakazky)].map((id) => zakazka(id)?.nazovKratky).join(", ")}</span>
                <span>{den.hodiny ? hodinyTabulka(den.hodiny) : "bez konca"}</span>
                <span className={den.stav === "schvalene" ? "text-emerald-700" : "text-orange-700"}>{den.stav === "schvalene" ? "Schválené" : "Čaká"}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
