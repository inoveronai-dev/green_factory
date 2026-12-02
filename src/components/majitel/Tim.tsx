"use client";

import { InfoTip } from "@/components/InfoTip";
import { useDemo } from "@/context/DemoProvider";
import { zamestnanci } from "@/data/demo";
import { nazovPomeru } from "@/lib/popisy";
import { datumKratky, eur } from "@/lib/format";
import { cn } from "@/lib/utils";

const NAZVY = ["Po", "Ut", "St", "Št", "Pi", "So", "Ne"];

export function Tim() {
  const { volno } = useDemo();
  const prvyDen = 2;
  const bunky = [...Array.from({ length: prvyDen }, () => null), ...Array.from({ length: 31 }, (_, index) => index + 1)];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Tím</h1>
        <p className="text-stone-600">Nákladová sadzba je mzda. Fakturačná sadzba je to, čo účtujete zákazníkovi.</p>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-emerald-950/5">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="text-stone-500">
            <tr className="border-b border-stone-100">
              <th className="px-4 py-3 font-medium">Zamestnanec</th>
              <th className="px-4 py-3 font-medium">Typ</th>
              <th className="px-4 py-3 font-medium">Nákladová sadzba</th>
              <th className="px-4 py-3 font-medium">
                <span className="inline-flex items-center gap-1">
                  Koeficient odvodov
                  <InfoTip text="Mzdový náklad firmy = hrubá mzda × koeficient. Overte s účtovníčkou." />
                </span>
              </th>
              <th className="px-4 py-3 font-medium">Fakturačná sadzba</th>
            </tr>
          </thead>
          <tbody>
            {zamestnanci.map((osoba) => (
              <tr key={osoba.id} className="border-b border-stone-50 last:border-0">
                <td className="px-4 py-3">
                  <p className="font-semibold">{osoba.meno}</p>
                  <p className="text-xs text-stone-500">{osoba.rola}</p>
                </td>
                <td className="px-4 py-3">{nazovPomeru[osoba.typ]}</td>
                <td className="px-4 py-3">{eur(osoba.hodinovaMzda)} / h</td>
                <td className="px-4 py-3">{osoba.koeficientOdvodov.toLocaleString("sk-SK")}</td>
                <td className="px-4 py-3">{eur(osoba.fakturacnaSadzba)} / h</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-stone-500">Overte s účtovníčkou. V deme je TPP 1,35 a brigáda 1,10.</p>
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
        <h2 className="text-lg font-semibold">Voľno v júli</h2>
        <div className="mt-4 grid grid-cols-7 gap-2 text-center text-sm">
          {NAZVY.map((nazov) => (
            <div key={nazov} className="text-xs font-semibold text-stone-400">{nazov}</div>
          ))}
          {bunky.map((den, index) => {
            if (!den) return <div key={`prazdne-${index}`} />;
            const iso = `2026-07-${den.toString().padStart(2, "0")}`;
            const ludia = volno.filter((zaznam) => iso >= zaznam.od && iso <= zaznam.do);
            return (
              <div key={iso} className={cn("min-h-16 rounded-xl p-1", ludia.length ? "bg-orange-50 ring-1 ring-orange-200" : "bg-stone-50")}>
                <div className="text-xs text-stone-500">{den}</div>
                {ludia.map((zaznam) => (
                  <div key={zaznam.id} className="truncate text-xs font-semibold text-orange-800">
                    {zamestnanci.find((osoba) => osoba.id === zaznam.zamestnanecId)?.meno}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        <ul className="mt-4 text-sm text-stone-600">
          {volno.map((zaznam) => (
            <li key={zaznam.id}>
              {zamestnanci.find((osoba) => osoba.id === zaznam.zamestnanecId)?.meno}: {datumKratky(zaznam.od)} – {datumKratky(zaznam.do)}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
