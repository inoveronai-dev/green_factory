"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { InfoTip } from "@/components/InfoTip";
import { useDemo, useVypocty } from "@/context/DemoProvider";
import { nazovPomeru } from "@/lib/popisy";
import { zakazka, zamestnanci } from "@/data/demo";
import { datum, eur, hodinyTabulka } from "@/lib/format";

export function Vyplaty() {
  const demo = useDemo();
  const { vyplaty } = useVypocty();
  const [vybraty, setVybraty] = useState(zamestnanci[0].id);
  const osoba = zamestnanci.find((polozka) => polozka.id === vybraty) ?? zamestnanci[0];
  const vyplata = vyplaty.find((polozka) => polozka.zamestnanecId === osoba.id);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Výplaty</h1>
          <p className="text-stone-600">Júl 2026, len zo schválených dní. Hrubá mzda = hodiny × sadzba.</p>
        </div>
        <Button variant="outline" onClick={() => demo.ukazToast("Pripravené")}>Export pre účtovníčku</Button>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-emerald-950/5">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-stone-500">
            <tr className="border-b border-stone-100">
              <th className="px-4 py-3 font-medium">Zamestnanec</th>
              <th className="px-4 py-3 font-medium">Typ</th>
              <th className="px-4 py-3 font-medium">Hodiny</th>
              <th className="px-4 py-3 font-medium">Sadzba</th>
              <th className="px-4 py-3 font-medium">
                <span className="inline-flex items-center gap-1">Hrubá mzda <InfoTip text="Hrubá mzda = odpracované schválené hodiny × hodinová mzda." /></span>
              </th>
              <th className="px-4 py-3 font-medium">Dni v práci</th>
              <th className="px-4 py-3 font-medium">Stav</th>
            </tr>
          </thead>
          <tbody>
            {zamestnanci.map((clovek) => {
              const riadok = vyplaty.find((polozka) => polozka.zamestnanecId === clovek.id);
              if (!riadok) return null;
              return (
                <tr
                  key={clovek.id}
                  onClick={() => setVybraty(clovek.id)}
                  className={`cursor-pointer border-b border-stone-50 last:border-0 ${clovek.id === osoba.id ? "bg-emerald-50" : "hover:bg-stone-50"}`}
                >
                  <td className="px-4 py-3 font-semibold">{clovek.meno}</td>
                  <td className="px-4 py-3">{nazovPomeru[clovek.typ]}</td>
                  <td className="px-4 py-3">{hodinyTabulka(riadok.hodiny)}</td>
                  <td className="px-4 py-3">{eur(clovek.hodinovaMzda)}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">{eur(riadok.hrubaMzda)}</td>
                  <td className="px-4 py-3">{riadok.dni}</td>
                  <td className="px-4 py-3">
                    <span className={riadok.caka ? "text-orange-700" : "text-emerald-700"}>
                      {riadok.caka ? "Čaká" : "Skontrolované"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {vyplata ? (
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
          <h2 className="text-lg font-semibold">{osoba.meno} po dňoch</h2>
          <p className="text-sm text-stone-500">Dni v práci slúžia na cestovné a stravné. Koeficient odvodov {osoba.koeficientOdvodov.toLocaleString("sk-SK")}.</p>
          <ul className="mt-3 divide-y divide-stone-100 text-sm">
            {vyplata.dniRozpis.map((den, index) => (
              <li key={`${den.datum}-${index}`} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>{datum(den.datum)}</span>
                <span className="text-stone-500">{[...new Set(den.zakazky)].map((id) => zakazka(id)?.nazovKratky).join(", ")}</span>
                <span>{den.hodiny ? hodinyTabulka(den.hodiny) : "bez konca"}</span>
                <span className={den.stav === "schvalene" ? "text-emerald-700" : "text-orange-700"}>
                  {den.stav === "schvalene" ? "Schválené" : "Čaká"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
