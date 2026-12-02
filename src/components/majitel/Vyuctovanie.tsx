"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/context/DemoProvider";
import { sidloFirmy } from "@/config/firma";
import { cinnosti, material, zakazky, zamestnanci, zobrazAdresu } from "@/data/demo";
import { datum, eur } from "@/lib/format";
import { DPH, DNES, fakturaZakazky } from "@/lib/vypocty";

export function Vyuctovanie() {
  const demo = useDemo();
  const pripravene = zakazky.filter(
    (zakazka) => zakazka.pripraveneNaVyuctovanie && !demo.vyuctovane.includes(zakazka.id),
  );
  const [vybrata, setVybrata] = useState(pripravene[0]?.id ?? "");
  const zakazka = pripravene.find((polozka) => polozka.id === vybrata) ?? pripravene[0];

  if (!pripravene.length || !zakazka) {
    return (
      <div className="rounded-2xl bg-emerald-50 px-6 py-16 text-center">
        <p className="text-3xl font-semibold text-emerald-800">Všetko vyúčtované ✓</p>
      </div>
    );
  }

  const faktura = fakturaZakazky(zakazka, demo.zapisy, zamestnanci, cinnosti, material);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Vyúčtovanie</h1>
        <p className="text-stone-600">Údržba za júl, hotové práce a naviac práce. DPH {Math.round(DPH * 100)} %.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {pripravene.map((polozka) => (
          <button
            key={polozka.id}
            type="button"
            onClick={() => setVybrata(polozka.id)}
            className={`rounded-full px-3 py-2 text-sm font-semibold ${polozka.id === zakazka.id ? "bg-emerald-600 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200"}`}
          >
            {polozka.nazovKratky}
          </button>
        ))}
      </div>
      <article className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-emerald-950/5 sm:p-8">
        <div className="flex flex-wrap justify-between gap-4">
          <div>
            <p className="text-lg font-semibold">{demo.firma.nazov}</p>
            <p className="text-sm text-stone-500">IČO {sidloFirmy.ico} · DIČ {sidloFirmy.dic}</p>
            <p className="text-xs text-stone-400">Ukážkové údaje</p>
          </div>
          <div className="text-sm text-stone-600 sm:text-right">
            <p className="font-semibold text-stone-900">Faktúra</p>
            <p>{datum(DNES)}</p>
            <p>Odberateľ: {zakazka.zakaznik}</p>
            <p>{zobrazAdresu(zakazka.adresa, demo.firma.region)}</p>
          </div>
        </div>
        <table className="mt-6 w-full text-sm">
          <thead className="text-left text-stone-500">
            <tr className="border-b border-stone-200">
              <th className="py-2 font-medium">Položka</th>
              <th className="py-2 font-medium">Množstvo</th>
              <th className="py-2 text-right font-medium">Spolu</th>
            </tr>
          </thead>
          <tbody>
            {faktura.riadky.map((riadok) => (
              <tr key={riadok.nazov + riadok.mnozstvo} className="border-b border-stone-100">
                <td className="py-2">{riadok.nazov}</td>
                <td className="py-2 text-stone-600">{riadok.mnozstvo}</td>
                <td className="py-2 text-right tabular-nums">{eur(riadok.spolu)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-4 ml-auto max-w-xs space-y-1 text-sm">
          <p className="flex justify-between"><span>Základ</span><span>{eur(faktura.zaklad)}</span></p>
          <p className="flex justify-between"><span>DPH {Math.round(DPH * 100)} %</span><span>{eur(faktura.dph)}</span></p>
          <p className="flex justify-between text-lg font-semibold"><span>Spolu</span><span>{eur(faktura.spolu)}</span></p>
        </div>
        <p className="mt-4 text-xs text-stone-400">IBAN {sidloFirmy.iban}</p>
      </article>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => demo.ukazToast("Pripravené")}>Stiahnuť PDF</Button>
        <Button variant="outline" onClick={() => demo.ukazToast("Pripravené")}>Export do Excelu</Button>
        <Button onClick={() => demo.oznacitVyuctovane(zakazka.id)}>Označiť ako vyúčtované</Button>
      </div>
    </div>
  );
}
