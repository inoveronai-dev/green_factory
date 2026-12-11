"use client";

import { useMemo, useState } from "react";
import { FileText } from "lucide-react";
import { NahladFotky } from "@/components/NahladFotky";
import { Prazdny } from "@/components/Prazdny";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/context/DemoProvider";
import { klucObdobia, nazovMesiaca, obdobiaZakazky, obdobieIdPreDatum, zobrazAdresu } from "@/lib/data";
import { datum, eur, zaokruhli } from "@/lib/format";
import { exportExcel, zostavFakturu } from "@/lib/faktura";
import type { Faktura, Zakazka } from "@/lib/types";
import { DPH, dnes } from "@/lib/vypocty";

export function Vyuctovanie() {
  const demo = useDemo();
  const [rezim, setRezim] = useState<"zakazka" | "odberatel">("zakazka");
  const pripravene = demo.zakazky.filter(
    (zakazka) => zakazka.pripraveneNaVyuctovanie && !demo.vyuctovane.includes(zakazka.id),
  );
  const [vybrata, setVybrata] = useState(pripravene[0]?.id ?? "");
  const [odberatelId, setOdberatelId] = useState(demo.odberatelia[0]?.id ?? "");
  const [pracaSpolu, setPracaSpolu] = useState(false);
  const [prilozitDoklady, setPrilozitDoklady] = useState(false);

  if (!demo.zakazky.length) {
    return <Prazdny ikona={FileText} text="Zatiaľ žiadne zákazky." akcia="Nová zákazka" href="/majitel/zakazky" />;
  }
  if (!pripravene.length) {
    return (
      <div className="rounded-2xl bg-emerald-50 px-6 py-16 text-center">
        <p className="text-3xl font-semibold text-emerald-800">Všetko vyúčtované ✓</p>
      </div>
    );
  }

  const zakazkyOdberatela = pripravene.filter((polozka) => polozka.odberatelId && polozka.odberatelId === odberatelId);
  const odberateliaSLokalitami = demo.odberatelia.filter((odberatel) =>
    pripravene.some((zakazka) => zakazka.odberatelId === odberatel.id),
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Vyúčtovanie</h1>
        <p className="text-stone-600">Jedno obdobie alebo viac naraz, jedna faktúra.{demo.firma.platitelDph ? ` DPH ${Math.round(DPH * 100)} %.` : " Bez DPH."}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setRezim("zakazka")} className={`rounded-full px-3 py-2 text-sm font-semibold ${rezim === "zakazka" ? "bg-emerald-600 text-white" : "bg-white ring-1 ring-stone-200"}`}>Podľa zákazky</button>
        <button type="button" onClick={() => setRezim("odberatel")} className={`rounded-full px-3 py-2 text-sm font-semibold ${rezim === "odberatel" ? "bg-emerald-600 text-white" : "bg-white ring-1 ring-stone-200"}`}>Podľa odberateľa</button>
      </div>
      {rezim === "zakazka" ? (
        <FakturaZakazky
          pripravene={pripravene}
          vybrata={vybrata}
          setVybrata={setVybrata}
          pracaSpolu={pracaSpolu}
          setPracaSpolu={setPracaSpolu}
          prilozitDoklady={prilozitDoklady}
          setPrilozitDoklady={setPrilozitDoklady}
        />
      ) : odberateliaSLokalitami.length ? (
        <FakturaOdberatela
          odberatelia={odberateliaSLokalitami}
          odberatelId={odberatelId || odberateliaSLokalitami[0].id}
          setOdberatelId={setOdberatelId}
          zakazky={zakazkyOdberatela.length ? zakazkyOdberatela : pripravene.filter((polozka) => polozka.odberatelId === (odberatelId || odberateliaSLokalitami[0].id))}
          pracaSpolu={pracaSpolu}
          setPracaSpolu={setPracaSpolu}
          prilozitDoklady={prilozitDoklady}
          setPrilozitDoklady={setPrilozitDoklady}
        />
      ) : (
        <p className="rounded-2xl bg-white p-5 text-stone-600 ring-1 ring-emerald-950/5">Zatiaľ žiadny odberateľ s viacerými lokalitami. V detaile zákazky pridajte odberateľa.</p>
      )}
    </div>
  );
}

function FakturaZakazky({
  pripravene,
  vybrata,
  setVybrata,
  pracaSpolu,
  setPracaSpolu,
  prilozitDoklady,
  setPrilozitDoklady,
}: {
  pripravene: Zakazka[];
  vybrata: string;
  setVybrata: (id: string) => void;
  pracaSpolu: boolean;
  setPracaSpolu: (hodnota: boolean | ((aktual: boolean) => boolean)) => void;
  prilozitDoklady: boolean;
  setPrilozitDoklady: (hodnota: boolean | ((aktual: boolean) => boolean)) => void;
}) {
  const demo = useDemo();
  const zakazka = pripravene.find((polozka) => polozka.id === vybrata) ?? pripravene[0];
  const obdobia = useMemo(() => {
    if (!zakazka) return [];
    const datumy = demo.zapisy.filter((zapis) => zapis.bloky.some((blok) => blok.zakazkaId === zakazka.id)).map((zapis) => zapis.datum);
    return obdobiaZakazky(zakazka, datumy);
  }, [zakazka, demo.zapisy]);
  const [vybrane, setVybrane] = useState<string[]>(obdobia[0] ? [obdobia[0].id] : []);
  if (!zakazka) return null;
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
  const odberatel = demo.odberatelia.find((polozka) => polozka.id === zakazka.odberatelId);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {pripravene.map((polozka) => (
          <button
            key={polozka.id}
            type="button"
            onClick={() => { setVybrata(polozka.id); setVybrane([]); }}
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
            <button key={obdobie.id} type="button" onClick={() => setVybrane((aktual) => {
              const zaklad = aktual.length ? aktual : obdobia.map((polozka) => polozka.id);
              return zaklad.includes(obdobie.id) ? zaklad.filter((id) => id !== obdobie.id) : [...zaklad, obdobie.id];
            })} className={`rounded-full px-3 py-2 text-sm font-semibold ${zapnute ? "bg-emerald-800 text-white" : "bg-white ring-1 ring-stone-200"}`}>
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
      <FakturaTelo
        faktura={faktura}
        odberatelNazov={odberatel?.nazov ?? zakazka.zakaznik}
        odberatelAdresa={odberatel?.adresa || zakazka.adresa}
        lokalita={null}
      />
      <FotkyNaVyber zakazkaId={zakazka.id} vyuctovanie={zakazka.vyuctovanie} obdobia={aktivne} />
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
    </>
  );
}

function FakturaOdberatela({
  odberatelia,
  odberatelId,
  setOdberatelId,
  zakazky,
  pracaSpolu,
  setPracaSpolu,
  prilozitDoklady,
  setPrilozitDoklady,
}: {
  odberatelia: { id: string; nazov: string; adresa: string }[];
  odberatelId: string;
  setOdberatelId: (id: string) => void;
  zakazky: Zakazka[];
  pracaSpolu: boolean;
  setPracaSpolu: (hodnota: boolean | ((aktual: boolean) => boolean)) => void;
  prilozitDoklady: boolean;
  setPrilozitDoklady: (hodnota: boolean | ((aktual: boolean) => boolean)) => void;
}) {
  const demo = useDemo();
  const odberatel = odberatelia.find((polozka) => polozka.id === odberatelId) ?? odberatelia[0];
  const obdobia = useMemo(() => {
    const mesiac = dnes().slice(0, 7);
    const [rok, mesiacCislo] = mesiac.split("-").map(Number);
    return [{ id: mesiac, nazov: nazovMesiaca(rok, mesiacCislo) }];
  }, []);
  const [vybrane, setVybrane] = useState<string[]>([obdobia[0].id]);
  const aktivne = vybrane.length ? vybrane : obdobia.map((obdobie) => obdobie.id);
  const faktury = zakazky.map((zakazka) => {
    const datumy = demo.zapisy.filter((zapis) => zapis.bloky.some((blok) => blok.zakazkaId === zakazka.id)).map((zapis) => zapis.datum);
    const dostupne = obdobiaZakazky(zakazka, datumy).map((obdobie) => obdobie.id);
    const zvolene = aktivne.filter((id) => dostupne.includes(id)).length ? aktivne.filter((id) => dostupne.includes(id)) : dostupne.slice(0, 1);
    return {
      zakazka,
      faktura: zostavFakturu({
        zakazka,
        zapisy: demo.zapisy,
        obdobia: zvolene,
        zamestnanci: demo.zamestnanci,
        material: demo.material,
        odpad: demo.odpad,
        stroje: demo.stroje,
        specificke: demo.specificke,
        doklady: prilozitDoklady ? demo.doklady.map((doklad) => ({ ...doklad, prilozitKFakture: true })) : demo.doklady,
        pracaSpolu,
        platitelDph: demo.firma.platitelDph,
      }),
      zvolene,
    };
  });
  const zaklad = zaokruhli(faktury.reduce((suma, riadok) => suma + riadok.faktura.zaklad, 0));
  const dph = zaokruhli(faktury.reduce((suma, riadok) => suma + riadok.faktura.dph, 0));
  const spolu = zaokruhli(zaklad + dph);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {odberatelia.map((polozka) => (
          <button key={polozka.id} type="button" onClick={() => setOdberatelId(polozka.id)} className={`rounded-full px-3 py-2 text-sm font-semibold ${polozka.id === odberatel.id ? "bg-emerald-600 text-white" : "bg-white ring-1 ring-stone-200"}`}>
            {polozka.nazov}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {obdobia.map((obdobie) => (
          <button key={obdobie.id} type="button" onClick={() => setVybrane([obdobie.id])} className={`rounded-full px-3 py-2 text-sm font-semibold ${aktivne.includes(obdobie.id) ? "bg-emerald-800 text-white" : "bg-white ring-1 ring-stone-200"}`}>
            {obdobie.nazov}
          </button>
        ))}
        <button type="button" onClick={() => setPracaSpolu((hodnota) => !hodnota)} className="rounded-full bg-white px-3 py-2 text-sm font-semibold ring-1 ring-stone-200">
          Práca: {pracaSpolu ? "spolu" : "po ľuďoch"}
        </button>
        <label className="flex items-center gap-2 rounded-full bg-white px-3 py-2 text-sm font-semibold ring-1 ring-stone-200">
          <input type="checkbox" checked={prilozitDoklady} onChange={(event) => setPrilozitDoklady(event.target.checked)} />
          Priložiť fotky dokladov
        </label>
      </div>
      <article id="faktura-nahled" className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-emerald-950/5 sm:p-8">
        <HlavickaFaktury odberatelNazov={odberatel.nazov} odberatelAdresa={odberatel.adresa} />
        {faktury.map(({ zakazka, faktura }) => (
          <section key={zakazka.id} className="mt-6 border-t border-stone-100 pt-4">
            <h2 className="text-lg font-semibold">{zakazka.nazov}</h2>
            <p className="text-sm text-stone-500">{zobrazAdresu(zakazka.adresa, demo.firma.region)}</p>
            <FakturaObsah faktura={faktura} />
            <p className="mt-2 text-right font-semibold">Lokalita spolu {eur(faktura.zaklad)}</p>
          </section>
        ))}
        <div className="mt-4 ml-auto max-w-xs space-y-1 text-sm">
          <p className="flex justify-between"><span>Základ</span><span>{eur(zaklad)}</span></p>
          {demo.firma.platitelDph ? <p className="flex justify-between"><span>DPH {Math.round(DPH * 100)} %</span><span>{eur(dph)}</span></p> : <p className="text-stone-500">Nie sme platitelia DPH</p>}
          <p className="flex justify-between text-base font-semibold"><span>Spolu</span><span>{eur(spolu)}</span></p>
        </div>
      </article>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => window.print()}>Stiahnuť PDF</Button>
        <Button
          variant="secondary"
          onClick={() => {
            for (const { zakazka, zvolene } of faktury) {
              demo.oznacitObdobia(zvolene.map((id) => klucObdobia(zakazka.id, id)));
              demo.oznacitVyuctovane(zakazka.id);
            }
          }}
        >
          Označiť ako vyúčtované
        </Button>
      </div>
    </>
  );
}

function HlavickaFaktury({ odberatelNazov, odberatelAdresa }: { odberatelNazov: string; odberatelAdresa: string }) {
  const demo = useDemo();
  return (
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
        <p>Odberateľ: {odberatelNazov}</p>
        {odberatelAdresa ? <p>{zobrazAdresu(odberatelAdresa, demo.firma.region)}</p> : null}
      </div>
    </div>
  );
}

function FakturaObsah({ faktura }: { faktura: Faktura }) {
  return (
    <>
      {faktura.obdobia.map((obdobie) => (
        <div key={obdobie.obdobieId} className="mt-3">
          {obdobie.casti.map((cast) => (
            <div key={cast.castId} className="mt-2">
              {cast.skupiny.map((skupina) => (
                <div key={skupina.nazov} className="mt-2">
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
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

function FakturaTelo({
  faktura,
  odberatelNazov,
  odberatelAdresa,
}: {
  faktura: Faktura;
  odberatelNazov: string;
  odberatelAdresa: string;
  lokalita: string | null;
}) {
  const demo = useDemo();
  return (
    <article id="faktura-nahled" className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-emerald-950/5 sm:p-8">
      <HlavickaFaktury odberatelNazov={odberatelNazov} odberatelAdresa={odberatelAdresa} />
      <FakturaObsah faktura={faktura} />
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
    </article>
  );
}

function FotkyNaVyber({
  zakazkaId,
  vyuctovanie,
  obdobia,
}: {
  zakazkaId: string;
  vyuctovanie: "mesacne" | "stvrtrocne" | "po_dokonceni";
  obdobia: string[];
}) {
  const demo = useDemo();
  const vybrane = new Set(obdobia);
  const fotky = demo.zapisy.flatMap((zapis) => {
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
              <input
                type="checkbox"
                checked={Boolean(fotka.kFakture)}
                onChange={() => {
                  const zapis = demo.zapisy.find((polozka) => polozka.id === zapisId);
                  if (!zapis) return;
                  demo.pridatZapis({
                    ...zapis,
                    bloky: zapis.bloky.map((blok, poradie) =>
                      poradie === index
                        ? { ...blok, fotky: (blok.fotky ?? []).map((polozka) => (polozka.id === fotka.id ? { ...polozka, kFakture: !polozka.kFakture } : polozka)) }
                        : blok,
                    ),
                  });
                }}
              />
              {fotka.popis || "Priložiť"}
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}
