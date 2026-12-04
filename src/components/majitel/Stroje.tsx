"use client";

import { useDemo } from "@/context/DemoProvider";
import { NAKLAD_AVANT, zamestnanec } from "@/lib/data";
import { cislo, datum, eur, mh } from "@/lib/format";
import { jeVJuli, strojProblemy } from "@/lib/vypocty";

export function Stroje() {
  const { zapisy } = useDemo();
  const problemy = strojProblemy(zapisy);
  const citania = zapisy
    .flatMap((zapis) =>
      zapis.bloky.flatMap((blok) =>
        blok.stroje.map((stroj) => ({
          ...stroj,
          datum: zapis.datum,
          ludia: zapis.ludia,
          stav: zapis.stav,
          platne: stroj.mhDo > stroj.mhOd,
        })),
      ),
    )
    .sort((a, b) => a.datum.localeCompare(b.datum));

  const julove = citania.filter((citanie) => citanie.platne && jeVJuli(citanie.datum) && citanie.stav === "schvalene");
  const spoluMh = julove.reduce((suma, citanie) => suma + (citanie.mhDo - citanie.mhOd), 0);
  const kto = new Map<string, number>();
  for (const citanie of julove) {
    for (const id of citanie.ludia) kto.set(id, (kto.get(id) ?? 0) + (citanie.mhDo - citanie.mhOd) / citanie.ludia.length);
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Stroje</h1>
        <p className="text-stone-600">Motohodiny skracujeme ako MH. Náklad Avant je {eur(NAKLAD_AVANT)} / MH, nafta a servis.</p>
      </div>
      {problemy.map((problem) => (
        <p key={problem.zapisId} className="rounded-2xl bg-orange-50 px-4 py-3 text-sm font-medium text-orange-950">
          Stav {cislo(problem.mhDo, 0)} je menší ako predchádzajúci {cislo(problem.predchadzajuce, 0)}. Skontrolujte.
        </p>
      ))}
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
        <h2 className="text-xl font-semibold">Avant</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-emerald-50 p-4">
            <p className="text-sm text-emerald-800">Tento mesiac</p>
            <p className="text-2xl font-semibold">{mh(spoluMh)}</p>
          </div>
          <div className="rounded-2xl bg-stone-50 p-4">
            <p className="text-sm text-stone-500">Náklad na MH</p>
            <p className="text-2xl font-semibold">{eur(NAKLAD_AVANT)}</p>
          </div>
          <div className="rounded-2xl bg-stone-50 p-4">
            <p className="text-sm text-stone-500">Náklad v tomto mesiaci</p>
            <p className="text-2xl font-semibold">{eur(spoluMh * NAKLAD_AVANT)}</p>
          </div>
        </div>
        <h3 className="mt-5 font-semibold">Kto stroj používal</h3>
        <ul className="mt-2 text-sm">
          {[...kto.entries()].map(([id, hodiny]) => (
            <li key={id} className="flex justify-between py-1">
              <span>{zamestnanec(id)?.meno}</span>
              <span>{mh(hodiny)}</span>
            </li>
          ))}
        </ul>
        <h3 className="mt-5 font-semibold">História zápisov</h3>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-stone-500">
              <tr>
                <th className="py-2 font-medium">Dátum</th>
                <th className="py-2 font-medium">Kto</th>
                <th className="py-2 font-medium">Od</th>
                <th className="py-2 font-medium">Do</th>
                <th className="py-2 font-medium">Rozdiel</th>
              </tr>
            </thead>
            <tbody>
              {citania.map((citanie, index) => {
                const rozdiel = citanie.mhDo - citanie.mhOd;
                return (
                  <tr key={`${citanie.datum}-${index}`} className={rozdiel < 0 ? "bg-orange-50 text-orange-950" : ""}>
                    <td className="py-2">{datum(citanie.datum)}</td>
                    <td className="py-2">{citanie.ludia.map((id) => zamestnanec(id)?.meno).join(", ")}</td>
                    <td className="py-2">{cislo(citanie.mhOd, citanie.mhOd % 1 ? 1 : 0)}</td>
                    <td className="py-2">{cislo(citanie.mhDo, citanie.mhDo % 1 ? 1 : 0)}</td>
                    <td className="py-2">{rozdiel < 0 ? "chyba" : mh(rozdiel)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
