"use client";

import { useState } from "react";
import { InfoTip } from "@/components/InfoTip";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/context/DemoProvider";
import { aplikujNakladovuSadzbu } from "@/lib/data";
import { nazovObdobiaVyplaty, nazovOdmeny, nazovPomeru } from "@/lib/popisy";
import { cas, datumKratky, eur } from "@/lib/format";
import type { Odmena, Zamestnanec } from "@/lib/types";
import { cn } from "@/lib/utils";

const NAZVY = ["Po", "Ut", "St", "Št", "Pi", "So", "Ne"];

export function Tim() {
  const demo = useDemo();
  const { volno, zamestnanci } = demo;
  const [vybraty, setVybraty] = useState<string | null>(null);
  const osoba = zamestnanci.find((polozka) => polozka.id === vybraty);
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
              <tr key={osoba.id} onClick={() => setVybraty(osoba.id)} className="cursor-pointer border-b border-stone-50 last:border-0 hover:bg-emerald-50">
                <td className="px-4 py-3">
                  <p className="font-semibold">{osoba.meno}</p>
                  <p className="text-xs text-stone-500">{osoba.rola}</p>
                </td>
                <td className="px-4 py-3">{nazovPomeru[osoba.typ]} · {nazovOdmeny[osoba.odmena.sposob]} · {nazovObdobiaVyplaty[osoba.odmena.obdobie]}</td>
                <td className="px-4 py-3">{eur(osoba.odmena.nakladovaSadzba)} / h</td>
                <td className="px-4 py-3">{osoba.koeficientOdvodov.toLocaleString("sk-SK")}</td>
                <td className="px-4 py-3">{eur(osoba.fakturacnaSadzba)} / h</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-stone-500">Overte s účtovníčkou. Kliknutím na človeka upravíte odmenu. Nákladová sadzba sa pri hodinovej počíta ako sadzba × koeficient, pri fixe ako (fix × koeficient) ÷ dohodnuté hodiny.</p>
      {osoba ? <EditorOdmeny key={osoba.id} osoba={osoba} onUloz={(dalsia) => demo.ulozZamestnanca(dalsia)} /> : null}
      <label className="flex max-w-xs items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-sm font-semibold ring-1 ring-emerald-950/5">
        Dopĺňať dozadu (dní)
        <input
          type="number"
          min={1}
          max={60}
          value={demo.nastavenia.maxDniSpat}
          onChange={(event) => demo.nastavNastavenia({ maxDniSpat: Number(event.target.value) || 14 })}
          className="h-10 w-20 rounded-xl px-2 text-right ring-1 ring-stone-200"
        />
      </label>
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
                    {zamestnanci.find((clovek) => clovek.id === zaznam.zamestnanecId)?.meno}: {datumKratky(zaznam.od)}
                    {zaznam.typ === "cast_dna" && zaznam.casOd ? ` ${cas(zaznam.casOd)}–${cas(zaznam.casDo ?? zaznam.casOd)}` : zaznam.od === zaznam.do ? "" : ` – ${datumKratky(zaznam.do)}`}
                    {zaznam.dovod ? ` · ${zaznam.dovod}` : ""}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function EditorOdmeny({ osoba, onUloz }: { osoba: Zamestnanec; onUloz: (osoba: Zamestnanec) => void }) {
  const [odmena, setOdmena] = useState<Odmena>(osoba.odmena);
  const [koeficient, setKoeficient] = useState(osoba.koeficientOdvodov);
  const [fakturacia, setFakturacia] = useState(osoba.fakturacnaSadzba);
  const vypocitana = aplikujNakladovuSadzbu({ ...odmena, nakladovaRucne: false }, koeficient).nakladovaSadzba;

  function zmen(dalsia: Partial<Odmena>) {
    setOdmena((aktual) => {
      return aplikujNakladovuSadzbu({ ...aktual, ...dalsia, nakladovaRucne: false }, koeficient);
    });
  }

  return (
    <form
      className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        const hodinova = odmena.sposob === "hodinova" ? odmena.sadzba : odmena.dohodnuteHodiny ? odmena.fix / odmena.dohodnuteHodiny : osoba.hodinovaMzda;
        onUloz({ ...osoba, odmena, koeficientOdvodov: koeficient, fakturacnaSadzba: fakturacia, hodinovaMzda: Math.round(hodinova * 100) / 100 });
      }}
    >
      <h2 className="sm:col-span-2 text-lg font-semibold">{osoba.meno}</h2>
      <label className="text-sm font-semibold">Spôsob odmeny
        <select value={odmena.sposob} onChange={(event) => zmen({ sposob: event.target.value as Odmena["sposob"] })} className="mt-1 h-11 w-full rounded-xl px-2 font-normal ring-1 ring-stone-200">
          <option value="hodinova">Hodinová</option>
          <option value="fixna">Fixná</option>
          <option value="fix_hodiny">Fix + hodiny</option>
        </select>
      </label>
      <label className="text-sm font-semibold">Obdobie výplaty
        <select value={odmena.obdobie} onChange={(event) => zmen({ obdobie: event.target.value as Odmena["obdobie"] })} className="mt-1 h-11 w-full rounded-xl px-2 font-normal ring-1 ring-stone-200">
          <option value="tyzdenne">Týždenne</option>
          <option value="mesacne">Mesačne</option>
        </select>
      </label>
      <label className="text-sm font-semibold">Sadzba €/h
        <input type="number" min="0" step="0.01" value={odmena.sadzba} onChange={(event) => zmen({ sadzba: Number(event.target.value) })} className="mt-1 h-11 w-full rounded-xl px-2 font-normal ring-1 ring-stone-200" />
      </label>
      <label className="text-sm font-semibold">Fix za obdobie
        <input type="number" min="0" step="0.01" value={odmena.fix} onChange={(event) => zmen({ fix: Number(event.target.value) })} className="mt-1 h-11 w-full rounded-xl px-2 font-normal ring-1 ring-stone-200" />
      </label>
      <label className="text-sm font-semibold">Dohodnuté hodiny
        <input type="number" min="1" step="1" value={odmena.dohodnuteHodiny} onChange={(event) => zmen({ dohodnuteHodiny: Number(event.target.value) })} className="mt-1 h-11 w-full rounded-xl px-2 font-normal ring-1 ring-stone-200" />
      </label>
      <label className="text-sm font-semibold">Koeficient odvodov
        <input type="number" min="1" step="0.01" value={koeficient} onChange={(event) => { const dalsi = Number(event.target.value); setKoeficient(dalsi); setOdmena((aktual) => aplikujNakladovuSadzbu(aktual, dalsi)); }} className="mt-1 h-11 w-full rounded-xl px-2 font-normal ring-1 ring-stone-200" />
      </label>
      <label className="text-sm font-semibold">Fakturačná sadzba
        <input type="number" min="0" step="0.01" value={fakturacia} onChange={(event) => setFakturacia(Number(event.target.value))} className="mt-1 h-11 w-full rounded-xl px-2 font-normal ring-1 ring-stone-200" />
      </label>
      <label className="text-sm font-semibold">Nákladová sadzba
        <input
          type="number"
          min="0"
          step="0.01"
          value={odmena.nakladovaSadzba}
          onChange={(event) => setOdmena((aktual) => ({ ...aktual, nakladovaSadzba: Number(event.target.value), nakladovaRucne: true }))}
          className="mt-1 h-11 w-full rounded-xl px-2 font-normal ring-1 ring-stone-200"
        />
      </label>
      <p className="text-sm text-stone-500 sm:col-span-2">Vypočítaná sadzba je {eur(vypocitana)} / h. Keď ju prepíšete, ostane ručná, kým nezmeníte sadzbu, fix alebo koeficient.</p>
      <Button type="submit" className="sm:col-span-2">Uložiť odmenu</Button>
    </form>
  );
}
