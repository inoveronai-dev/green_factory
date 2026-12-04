"use client";

import { useMemo, useState } from "react";
import { NahladFotky } from "@/components/NahladFotky";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/context/DemoProvider";
import { Prazdny } from "@/components/Prazdny";
import { FileText } from "lucide-react";
import { klucObdobia, obdobiaZakazky, obdobieIdPreDatum, zobrazAdresu } from "@/lib/data";
import { datum, eur } from "@/lib/format";
import { exportExcel, zostavFakturu } from "@/lib/faktura";
import { DPH, dnes } from "@/lib/vypocty";

export function Vyuctovanie() {
  const demo = useDemo();
  const pripravene = demo.zakazky.filter(
    (zakazka) => zakazka.pripraveneNaVyuctovanie && !demo.vyuctovane.includes(zakazka.id),
  );
  const [vybrata, setVybrata] = useState(pripravene[0]?.id ?? "");
  const zakazka = pripravene.find((polozka) => polozka.id === vybrata) ?? pripravene[0];
  const obdobia = useMemo(() => {
    if (!zakazka) return [];
    const datumy = demo.zapisy.filter((zapis) => zapis.bloky.some((blok) => blok.zakazkaId === zakazka.id)).map((zapis) => zapis.datum);
    return obdobiaZakazky(zakazka, datumy);
  }, [zakazka, demo.zapisy]);
  const [vybrane, setVybrane] = useState<string[]>(obdobia[0] ? [obdobia[0].id] : []);
  const [pracaSpolu, setPracaSpolu] = useState(false);
  const [prilozitDoklady, setPrilozitDoklady] = useState(false);

  if (!demo.zakazky.length) {
    return <Prazdny ikona={FileText} text="Zatiaľ žiadne zákazky." akcia="Nová zákazka" href="/majitel/zakazky" />;
  }
  if (!pripravene.length || !zakazka) {
    return (
      <div className="rounded-2xl bg-emerald-50 px-6 py-16 text-center">
        <p className="text-3xl font-semibold text-emerald-800">Všetko vyúčtované ✓</p>
      </div>
    );
  }

  const aktivne = vybrane.length ? vybrane : obdobia.map((obdobie) => obdobie.id);
  const faktura = zostavFakturu({
    zakazka,
    zapisy: demo.zapisy,
    obdobia: aktivne,
    zamestnanci: demo.zamestnanci,
    material: demo.material,
    odpad: demo.odpad,
    stroje: demo.stroje,
    specificke: demo.specificke,
    doklady: prilozitDoklady ? demo.doklady.map((doklad) => ({ ...doklad, prilozitKFakture: true })) : demo.doklady,
    pracaSpolu,
    platitelDph: demo.firma.platitelDph,
  });
  const viacCasti = zakazka.casti.length > 1;
  const viacObdobi = aktivne.length > 1;

  function prepnitObdobie(id: string) {
    setVybrane((aktual) => {
      const zaklad = aktual.length ? aktual : obdobia.map((obdobie) => obdobie.id);
      return zaklad.includes(id) ? zaklad.filter((polozka) => polozka !== id) : [...zaklad, id];
    });
  }

  function oznacitFotku(zapisId: string, blokIndex: number, fotkaId: string) {
    const zapis = demo.zapisy.find((polozka) => polozka.id === zapisId);
    if (!zapis) return;
    demo.pridatZapis({
      ...zapis,
      bloky: zapis.bloky.map((blok, index) =>
        index === blokIndex
          ? { ...blok, fotky: (blok.fotky ?? []).map((fotka) => (fotka.id === fotkaId ? { ...fotka, kFakture: !fotka.kFakture } : fotka)) }
          : blok,
      ),
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Vyúčtovanie</h1>
        <p className="text-stone-600">Jedno obdobie alebo viac naraz, jedna faktúra.{demo.firma.platitelDph ? ` DPH ${Math.round(DPH * 100)} %.` : " Bez DPH."}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {pripravene.map((polozka) => (
          <button
            key={polozka.id}
            type="button"
            onClick={() => {
              setVybrata(polozka.id);
              setVybrane([]);
            }}
            className={`rounded-full px-3 py-2 text-sm font-semibold ${polozka.id === zakazka.id ? "bg-emerald-600 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200"}`}
          >
            {polozka.nazovKratky}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {obdobia.map((obdobie) => {
          const kluc = klucObdobia(zakazka.id, obdobie.id);
          const hotove = demo.vyuctovaneObdobia.includes(kluc);
          const zapnute = aktivne.includes(obdobie.id);
          return (
            <button key={obdobie.id} type="button" onClick={() => prepnitObdobie(obdobie.id)} className={`rounded-full px-3 py-2 text-sm font-semibold ${zapnute ? "bg-emerald-800 text-white" : "bg-white ring-1 ring-stone-200"}`}>
              {obdobie.nazov}{hotove ? " · vyúčtované" : ""}
            </button>
          );
        })}
        <button type="button" onClick={() => setPracaSpolu((hodnota) => !hodnota)} className="rounded-full bg-white px-3 py-2 text-sm font-semibold ring-1 ring-stone-200">
          Práca: {pracaSpolu ? "spolu" : "po ľuďoch"}
        </button>
        <label className="flex items-center gap-2 rounded-full bg-white px-3 py-2 text-sm font-semibold ring-1 ring-stone-200">
          <input type="checkbox" checked={prilozitDoklady} onChange={(event) => setPrilozitDoklady(event.target.checked)} />
          Priložiť fotky dokladov k faktúre
        </label>
      </div>
      <article id="faktura-nahled" className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-emerald-950/5 sm:p-8">
        <div className="flex flex-wrap justify-between gap-4">
          <div>
            <img src="/brand/greenfactory-logo.png" alt={demo.firma.nazov} className="h-9 w-auto" />
            <p className="mt-2 text-sm font-semibold text-stone-800">{demo.firma.nazov}</p>
            {demo.firma.adresa ? <p className="text-sm text-stone-500">{demo.firma.adresa}</p> : null}
            <p className="text-sm text-stone-500">
              {[demo.firma.ico && `IČO ${demo.firma.ico}`, demo.firma.dic && `DIČ ${demo.firma.dic}`, demo.firma.icDph && `IČ DPH ${demo.firma.icDph}`].filter(Boolean).join(" · ")}
            </p>
            {demo.firma.iban ? <p className="text-sm text-stone-500">{demo.firma.iban}</p> : null}
          </div>
          <div className="text-sm text-stone-600 sm:text-right">
            <p className="font-semibold text-stone-900">Faktúra</p>
            <p>{datum(dnes())}</p>
            <p>Odberateľ: {zakazka.zakaznik}</p>
            <p>{zobrazAdresu(zakazka.adresa, demo.firma.region)}</p>
          </div>
        </div>
        {faktura.obdobia.map((obdobie) => (
          <section key={obdobie.obdobieId} className="mt-6">
            {viacObdobi ? <h2 className="text-lg font-semibold">{obdobie.nazov}</h2> : null}
            {obdobie.casti.map((cast) => (
              <div key={cast.castId} className="mt-3">
                {viacCasti ? <h3 className="font-semibold text-emerald-900">{cast.nazov}</h3> : null}
                {cast.skupiny.map((skupina) => (
                  <div key={skupina.nazov} className="mt-3">
                    <p className="text-sm font-semibold uppercase tracking-wide text-stone-500">{skupina.nazov}</p>
                    <table className="w-full text-sm">
                      <tbody>
                        {skupina.riadky.map((riadok) => (
                          <tr key={riadok.nazov + riadok.mnozstvo} className="border-b border-stone-100">
                            <td className="py-2">{riadok.nazov}</td>
                            <td className="py-2 text-stone-600">{riadok.mnozstvo}</td>
                            <td className="py-2 text-right tabular-nums">{eur(riadok.spolu)}</td>
                          </tr>
                        ))}
                        <tr>
                          <td className="py-2 font-semibold" colSpan={2}>Medzisúčet</td>
                          <td className="py-2 text-right font-semibold tabular-nums">{eur(skupina.medzisucet)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ))}
                {viacCasti ? <p className="mt-2 text-right text-sm font-semibold">Časť spolu {eur(cast.medzisucet)}</p> : null}
              </div>
            ))}
            {viacObdobi ? <p className="mt-2 text-right font-semibold">{obdobie.nazov}: {eur(obdobie.medzisucet)}</p> : null}
          </section>
        ))}
        <div className="mt-4 ml-auto max-w-xs space-y-1 text-sm">
          <p className="flex justify-between"><span>Základ</span><span>{eur(faktura.zaklad)}</span></p>
          {demo.firma.platitelDph ? <p className="flex justify-between"><span>DPH {Math.round(DPH * 100)} %</span><span>{eur(faktura.dph)}</span></p> : <p className="text-stone-500">Nie sme platitelia DPH</p>}
          <p className="flex justify-between text-base font-semibold"><span>Spolu</span><span>{eur(faktura.spolu)}</span></p>
        </div>
        {faktura.fotky.length ? (
          <div className="mt-6">
            <h2 className="font-semibold">Fotodokumentácia</h2>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {faktura.fotky.map((fotka) => (
                <NahladFotky key={fotka.id} id={fotka.id} alt={fotka.popis || "Fotodokumentácia"} className="aspect-square w-full rounded-xl object-cover" />
              ))}
            </div>
          </div>
        ) : null}
        {prilozitDoklady ? (
          <div className="mt-6">
            <h2 className="font-semibold">Fotky dokladov</h2>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {demo.doklady.filter((doklad) => doklad.fotkaId && doklad.rozdelenie.some((podiel) => podiel.zakazkaId === zakazka.id)).map((doklad) => (
                <NahladFotky key={doklad.id} id={doklad.fotkaId!} alt={doklad.obchod || "Doklad"} className="aspect-square w-full rounded-xl object-cover" />
              ))}
            </div>
          </div>
        ) : null}
      </article>
      <FotkyNaVyber zakazkaId={zakazka.id} vyuctovanie={zakazka.vyuctovanie} obdobia={aktivne} onPrepnut={oznacitFotku} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => window.print()}>Stiahnuť PDF</Button>
        <Button variant="outline" onClick={() => exportExcel(faktura, `faktura-${zakazka.id}`)}>Export do Excelu</Button>
        <Button
          variant="secondary"
          onClick={() => {
            const kluce = aktivne.map((id) => klucObdobia(zakazka.id, id));
            demo.oznacitObdobia(kluce);
            const vsetky = obdobia.every((obdobie) => [...demo.vyuctovaneObdobia, ...kluce].includes(klucObdobia(zakazka.id, obdobie.id)));
            if (vsetky || zakazka.vyuctovanie === "po_dokonceni") demo.oznacitVyuctovane(zakazka.id);
          }}
        >
          Označiť ako vyúčtované
        </Button>
      </div>
    </div>
  );
}

function FotkyNaVyber({
  zakazkaId,
  vyuctovanie,
  obdobia,
  onPrepnut,
}: {
  zakazkaId: string;
  vyuctovanie: "mesacne" | "stvrtrocne" | "po_dokonceni";
  obdobia: string[];
  onPrepnut: (zapisId: string, blokIndex: number, fotkaId: string) => void;
}) {
  const { zapisy } = useDemo();
  const vybrane = new Set(obdobia);
  const fotky = zapisy.flatMap((zapis) => {
    if (!vybrane.has(obdobieIdPreDatum(vyuctovanie, zapis.datum))) return [];
    return zapis.bloky.flatMap((blok, index) =>
      blok.zakazkaId === zakazkaId ? (blok.fotky ?? []).map((fotka) => ({ fotka, zapisId: zapis.id, index })) : [],
    );
  });
  if (!fotky.length) return null;
  return (
    <section className="rounded-2xl bg-white p-4 ring-1 ring-emerald-950/5">
      <h2 className="font-semibold">Fotky k faktúre</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {fotky.map(({ fotka, zapisId, index }) => (
          <label key={fotka.id} className="block text-sm">
            <NahladFotky id={fotka.id} alt={fotka.popis || "Fotka"} className="aspect-square w-full rounded-xl object-cover" />
            <span className="mt-1 flex items-center gap-2">
              <input type="checkbox" checked={Boolean(fotka.kFakture)} onChange={() => onPrepnut(zapisId, index, fotka.id)} />
              {fotka.popis || "Priložiť"}
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}
