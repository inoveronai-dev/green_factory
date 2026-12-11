"use client";

import Link from "next/link";
import { useState } from "react";
import { Briefcase } from "lucide-react";
import { PlanBar, TypStitok, Zisk } from "@/components/majitel/casti";
import { Prazdny } from "@/components/Prazdny";
import { InfoTip } from "@/components/InfoTip";
import { Button } from "@/components/ui/button";
import { useDemo, useVypocty } from "@/context/DemoProvider";
import { noveId } from "@/lib/data";
import { UdrzbaForm } from "@/components/majitel/UdrzbaForm";
import { datum, eur, hodinyTabulka, obdobieZakazky } from "@/lib/format";
import type { TypZakazky, VyuctovanieRezim, Zakazka } from "@/lib/types";
import { prazdnaUdrzba, terminUdrzby } from "@/lib/planovanie";
import { dnes, vzorecZisku } from "@/lib/vypocty";

export function Zakazky() {
  const demo = useDemo();
  const { zakazky } = demo;
  const { vysledky } = useVypocty();
  const [nova, setNova] = useState(false);
  const [lenUdrzby, setLenUdrzby] = useState(false);
  const dnesIso = dnes();
  const zoznam = lenUdrzby ? zakazky.filter((polozka) => polozka.udrzba?.zapnuta) : zakazky;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Zákazky</h1>
          <p className="text-stone-600">Čísla za celú zákazku od jej začiatku.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant={lenUdrzby ? "default" : "outline"} onClick={() => setLenUdrzby((hodnota) => !hodnota)}>Pravidelné údržby</Button>
          <Button onClick={() => setNova((hodnota) => !hodnota)}>Nová zákazka</Button>
        </div>
      </div>
      {nova ? <NovaZakazka onHotovo={() => setNova(false)} /> : null}
      {!zakazky.length ? <Prazdny ikona={Briefcase} text="Zatiaľ žiadne zákazky." akcia="Nová zákazka" onClick={() => setNova(true)} /> : null}
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-emerald-950/5">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="text-stone-500">
            <tr className="border-b border-stone-100">
              <th className="px-4 py-3 font-medium">Zákazka</th>
              <th className="px-4 py-3 font-medium">Typ</th>
              <th className="px-4 py-3 font-medium">Naposledy</th>
              <th className="px-4 py-3 font-medium">Na rade</th>
              <th className="px-4 py-3 font-medium">Hodiny</th>
              <th className="px-4 py-3 font-medium">Tržba</th>
              <th className="px-4 py-3 font-medium">Náklad</th>
              <th className="px-4 py-3 font-medium">
                <span className="inline-flex items-center gap-1">Zisk / strata <InfoTip text={vzorecZisku()} /></span>
              </th>
            </tr>
          </thead>
          <tbody>
            {zoznam.map((polozka) => {
              const vysledok = vysledky.find((riadok) => riadok.zakazkaId === polozka.id);
              if (!vysledok) return null;
              const termin = terminUdrzby(polozka, demo.zapisy, dnesIso, demo.plany);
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
                  <td className="px-4 py-3 text-stone-600">{termin.posledny ? datum(termin.posledny) : "–"}</td>
                  <td className="px-4 py-3">
                    {termin.dalsi ? (
                      <span className={termin.meskanie > 0 ? "font-semibold text-red-700" : ""}>
                        {datum(termin.dalsi)}
                        {termin.meskanie > 0 ? ` · meškanie ${termin.meskanie} ${termin.meskanie === 1 ? "deň" : termin.meskanie < 5 ? "dni" : "dní"}` : ""}
                      </span>
                    ) : "–"}
                  </td>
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

function NovaZakazka({ onHotovo }: { onHotovo: () => void }) {
  const { ulozZakazku } = useDemo();
  const [nazov, setNazov] = useState("");
  const [zakaznik, setZakaznik] = useState("");
  const [adresa, setAdresa] = useState("");
  const [typ, setTyp] = useState<TypZakazky>("udrzba");
  const [hodiny, setHodiny] = useState(40);
  const [cena, setCena] = useState(0);
  const [vyuctovanie, setVyuctovanie] = useState<VyuctovanieRezim>("mesacne");
  const [prirazka, setPrirazka] = useState(0);
  const [stroje, setStroje] = useState(false);
  const [udrzba, setUdrzba] = useState(prazdnaUdrzba);
  const pole = "mt-1 h-11 w-full rounded-xl px-3 font-normal ring-1 ring-stone-200 outline-none";

  function uloz(event: React.FormEvent) {
    event.preventDefault();
    if (!nazov.trim()) return;
    const mesiac = dnes().slice(0, 7);
    const zaznam: Zakazka = {
      id: noveId("zak"),
      nazov: nazov.trim(),
      nazovKratky: nazov.trim(),
      zakaznik: zakaznik.trim() || nazov.trim(),
      adresa: adresa.trim(),
      typ,
      stav: "prebieha",
      planovaneHodiny: hodiny,
      zmluvnaCena: typ === "realizacia" || typ === "mesto" ? cena : undefined,
      cenaZaM2: typ === "m2" ? cena : undefined,
      vymeraM2: typ === "m2" ? 1 : undefined,
      materialVCene: false,
      pripraveneNaVyuctovanie: true,
      obdobieOd: mesiac,
      obdobieDo: mesiac,
      historia: { praca: {}, rezia: {}, materialNakup: 0, materialPredaj: 0, strojeMH: 0 },
      vyuctovanie,
      prirazkaDokladov: prirazka,
      casti: [{ id: "hlavna", nazov: "Hlavná práca" }],
      uctovatStroje: stroje,
      udrzba,
    };
    ulozZakazku(zaznam);
    onHotovo();
  }

  return (
    <form onSubmit={uloz} className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5 sm:grid-cols-2">
      <label className="text-sm font-semibold">Názov<input required value={nazov} onChange={(event) => setNazov(event.target.value)} className={pole} /></label>
      <label className="text-sm font-semibold">Zákazník<input value={zakaznik} onChange={(event) => setZakaznik(event.target.value)} className={pole} /></label>
      <label className="text-sm font-semibold sm:col-span-2">Adresa<input value={adresa} onChange={(event) => setAdresa(event.target.value)} className={pole} /></label>
      <label className="text-sm font-semibold">Typ
        <select value={typ} onChange={(event) => setTyp(event.target.value as TypZakazky)} className={pole}>
          <option value="udrzba">Údržba na hodiny</option>
          <option value="realizacia">Realizácia, pevná cena</option>
          <option value="m2">Na m²</option>
          <option value="mesto">Mesto / firma</option>
        </select>
      </label>
      <label className="text-sm font-semibold">Plánované hodiny<input type="number" min={0} value={hodiny} onChange={(event) => setHodiny(Number(event.target.value))} className={pole} /></label>
      {typ !== "udrzba" ? <label className="text-sm font-semibold">Cena €<input type="number" min={0} value={cena} onChange={(event) => setCena(Number(event.target.value))} className={pole} /></label> : null}
      <label className="text-sm font-semibold">Vyúčtovanie
        <select value={vyuctovanie} onChange={(event) => setVyuctovanie(event.target.value as VyuctovanieRezim)} className={pole}>
          <option value="mesacne">Mesačne</option>
          <option value="stvrtrocne">Štvrťročne</option>
          <option value="po_dokonceni">Po dokončení</option>
        </select>
      </label>
      <label className="text-sm font-semibold">Prirážka na doklady %<input type="number" min={0} value={prirazka} onChange={(event) => setPrirazka(Number(event.target.value))} className={pole} /></label>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={stroje} onChange={(event) => setStroje(event.target.checked)} />Účtovať stroje</label>
      <div className="sm:col-span-2"><UdrzbaForm hodnota={udrzba} onChange={setUdrzba} /></div>
      <div className="sm:col-span-2"><Button type="submit">Uložiť zákazku</Button></div>
    </form>
  );
}
