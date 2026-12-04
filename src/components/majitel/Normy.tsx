"use client";

import { useMemo, useState } from "react";
import { Ruler } from "lucide-react";
import { Prazdny } from "@/components/Prazdny";
import { FAKTURACNA_SADZBA_PONUKY } from "@/lib/data";
import { useDemo, useVypocty } from "@/context/DemoProvider";
import { eur, hodinyTabulka } from "@/lib/format";
import { hodinyPonuky } from "@/lib/vypocty";

export function Normy() {
  const demo = useDemo();
  const { normy } = useVypocty();
  const maZapisaneMnozstvo = demo.zapisy.some((zapis) =>
    zapis.bloky.some((blok) => blok.cinnosti.some((polozka) => (polozka.mnozstvo ?? 0) > 0)),
  );
  const [mnozstva, setMnozstva] = useState<Record<string, number>>({
    kosenie: 800,
    obruba: 40,
    vysadba: 30,
  });

  const odhad = useMemo(() => {
    const hodiny = normy.reduce(
      (suma, norma) => suma + hodinyPonuky(mnozstva[norma.cinnostId] ?? 0, norma),
      0,
    );
    return {
      hodiny,
      cenaPrace: hodiny * FAKTURACNA_SADZBA_PONUKY,
    };
  }, [normy, mnozstva]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Koľko čo priemerne trvá</h1>
        <p className="mt-1 text-stone-600">Priemer zo zápisov vašich zamestnancov.</p>
      </div>
      {!maZapisaneMnozstvo ? (
        <Prazdny ikona={Ruler} text="Normy sa začnú počítať, keď zamestnanci zapíšu prvé činnosti s množstvom." />
      ) : null}
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-emerald-950/5">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="text-stone-500">
            <tr className="border-b border-stone-100">
              <th className="px-4 py-3 font-medium">Činnosť</th>
              <th className="px-4 py-3 font-medium">Priemerne trvá</th>
              <th className="px-4 py-3 font-medium">Počet zápisov</th>
            </tr>
          </thead>
          <tbody>
            {normy.map((norma) => (
              <tr key={norma.cinnostId} className="border-b border-stone-50">
                <td className="px-4 py-3 font-semibold">{norma.nazov}</td>
                <td className="px-4 py-3">{textPriemeru(norma.normaHodiny, norma.jednotkaPopis, norma.zobrazMinuty)}</td>
                <td className="px-4 py-3">{norma.pocetMerani}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
          <h2 className="text-lg font-semibold">Koľko to približne potrvá?</h2>
          <div className="mt-4 space-y-2">
            {normy.map((norma) => (
              <label key={norma.cinnostId} className="flex items-center justify-between gap-3 text-sm">
                <span>
                  {norma.nazov}
                  <span className="block text-xs font-normal text-stone-500">{norma.jednotka}</span>
                </span>
                <input
                  type="number"
                  min={0}
                  value={mnozstva[norma.cinnostId] ?? 0}
                  onChange={(event) =>
                    setMnozstva((stav) => ({ ...stav, [norma.cinnostId]: Number(event.target.value) || 0 }))
                  }
                  className="h-11 w-28 rounded-xl bg-stone-50 px-3 text-right ring-1 ring-stone-200"
                />
              </label>
            ))}
          </div>
        </div>
        <div className="rounded-2xl bg-emerald-700 p-5 text-white">
          <p className="text-4xl font-semibold leading-tight">Približne {hodinyTabulka(odhad.hodiny)} práce</p>
          <p className="mt-3 text-base text-emerald-100">
            pri sadzbe {FAKTURACNA_SADZBA_PONUKY} €/h ≈ {eur(odhad.cenaPrace)} za prácu
          </p>
        </div>
      </section>

      <section className="flex items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Pripravujeme</p>
          <h2 className="text-xl font-semibold">Ponuka z fotiek obhliadky (AI)</h2>
          <p className="text-sm text-stone-600">Z fotiek záhrady vznikne návrh výmer a cien podľa vašich noriem.</p>
        </div>
        <span className="rounded-full bg-stone-100 px-3 py-1 text-sm font-semibold text-stone-600">Čoskoro</span>
      </section>
    </div>
  );
}

function textPriemeru(hodiny: number, jednotkaPopis: string, minuty?: boolean) {
  if (minuty) return `${Math.round(hodiny * 60)} min na ${jednotkaPopis === "ks" ? "1 ks" : jednotkaPopis}`;
  const text = hodiny.toLocaleString("sk-SK", { maximumFractionDigits: 2 });
  if (jednotkaPopis === "bm") return `${text} h na 1 bm`;
  if (jednotkaPopis === "ks") return `${text} h na 1 ks`;
  return `${text} h na ${jednotkaPopis}`;
}
