"use client";

import Link from "next/link";
import { useState } from "react";
import { InfoTip } from "@/components/InfoTip";
import { NahladFotky, Zvacsenina } from "@/components/NahladFotky";
import { Button } from "@/components/ui/button";
import { TypStitok, Zisk } from "@/components/majitel/casti";
import { useDemo, useVypocty } from "@/context/DemoProvider";
import { cinnosti, klucObdobia, noveId, obdobiaZakazky, obdobieIdPreDatum, zamestnanec, zobrazAdresu } from "@/lib/data";
import { cas, datum, eur, eurZnak, hodinyAMinuty, hodinyTabulka, mh, mnozstvoText, obdobieZakazky } from "@/lib/format";
import { zostavFakturu } from "@/lib/faktura";
import { UdrzbaForm } from "@/components/majitel/UdrzbaForm";
import { prazdnaUdrzba, priemernyCasNavstevy } from "@/lib/planovanie";
import type { Odberatel, Zakazka } from "@/lib/types";
import { blokMinuty, hodinyZMinut, sadzbaOdpadu, vzorecTrzby, vzorecZisku } from "@/lib/vypocty";

export function ZakazkaDetail({ id }: { id: string }) {
  const { zapisy, firma, zakazky, material } = useDemo();
  const [filterCast, setFilterCast] = useState("vsetky");
  const [filterObdobie, setFilterObdobie] = useState("vsetky");
  const [novaCast, setNovaCast] = useState("");
  const [zvacsena, setZvacsena] = useState<string | null>(null);
  const { vysledky } = useVypocty();
  const zakazka = zakazky.find((polozka) => polozka.id === id);
  const vysledok = vysledky.find((polozka) => polozka.zakazkaId === id);

  if (!zakazka || !vysledok) {
    return (
      <div className="rounded-2xl bg-white p-8">
        <p>Zákazku sme nenašli.</p>
        <Link href="/majitel/zakazky" className="mt-3 inline-block font-semibold text-emerald-800">Späť na zákazky</Link>
      </div>
    );
  }

  const maxCinnost = Math.max(1, ...vysledok.cinnosti.map((cinnost) => cinnost.minuty));
  const zapisane = zapisy
    .filter((zapis) => zapis.bloky.some((blok) => blok.zakazkaId === id))
    .sort((a, b) => a.datum.localeCompare(b.datum));
  const odvody = vysledok.mzdovyNaklad - vysledok.hrubaMzda;

  const kroky = [
    { nazov: "Tržba", suma: vysledok.trzba, text: vzorecTrzby(zakazka.typ) },
    { nazov: "Hrubé mzdy za prácu na zákazke", suma: -vysledok.hrubaMzdaPraca, text: "Odpracované hodiny činností × hodinová mzda. Bez cesty a bez odvodov." },
    { nazov: "Hrubé mzdy za réžiu", suma: -vysledok.hrubaMzdaRezia, text: "Cesta, dovoz materiálu, nakladanie a prestoj. Zákazníkovi sa neúčtuje, do nákladu áno." },
    { nazov: "Odvody zamestnávateľa", suma: -odvody, text: "Hrubá mzda × (koeficient − 1). TPP 1,35, brigáda 1,10. Overte s účtovníčkou." },
    { nazov: "Materiál v nákupnej cene", suma: -vysledok.materialNakup, text: "Do zisku ide nákup, nie predajná cena." },
    { nazov: "Nákupy podľa dokladov", suma: -vysledok.dokladyNakup, text: "Suma dokladov bez prirážky. Prirážka ostáva v tržbe." },
    { nazov: "Odvoz odpadu (náklad)", suma: -vysledok.odpadNakup, text: "Nákupná cena odvozu z knižnice." },
    ...(vysledok.specifickeNaklad
      ? [{ nazov: "Špecifické práce (náklad)", suma: -vysledok.specifickeNaklad, text: "Náklad špecifických prác, ak ho knižnica má." }]
      : []),
    { nazov: "Stroje", suma: -vysledok.strojeNaklad, text: `${mh(vysledok.strojeMH)} × 18 €. Nafta a servis.` },
  ];

  return (
    <div className="space-y-5">
      <Link href="/majitel/zakazky" className="text-sm font-semibold text-emerald-800">← Zákazky</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <TypStitok typ={zakazka.typ} naviac={zakazka.naviac} />
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{zakazka.nazov}</h1>
          <p className="text-stone-600">{zakazka.zakaznik} · {zobrazAdresu(zakazka.adresa, firma.region)}</p>
          <p className="mt-1 text-sm text-stone-500">
            Čísla za celú zákazku od jej začiatku · {obdobieZakazky(zakazka.obdobieOd, zakazka.obdobieDo)}
          </p>
        </div>
        <div className="rounded-2xl bg-white px-5 py-4 text-right shadow-sm ring-1 ring-emerald-950/5">
          <p className="inline-flex items-center gap-1 text-sm text-stone-500">
            Zisk zákazky <InfoTip text={vzorecZisku()} />
          </p>
          <Zisk suma={vysledok.zisk} className="block text-3xl" />
        </div>
      </div>

      <NastavenieZakazky
        zakazkaId={zakazka.id}
        novaCast={novaCast}
        setNovaCast={setNovaCast}
      />
      <ObdobiaKarty zakazkaId={zakazka.id} />
      <FotkyZakazky
        zakazkaId={zakazka.id}
        filterCast={filterCast}
        filterObdobie={filterObdobie}
        setFilterCast={setFilterCast}
        setFilterObdobie={setFilterObdobie}
        onFotka={setZvacsena}
      />
      {zvacsena ? <Zvacsenina id={zvacsena} popis="Fotka zo zákazky" onZavri={() => setZvacsena(null)} /> : null}

      {zakazka.id === "kovac" ? (
        <section className="rounded-2xl bg-red-50 p-5 ring-1 ring-red-100">
          <p className="text-sm font-semibold uppercase tracking-wide text-red-700">Čo by ste videli bez aplikácie</p>
          <p className="mt-2 text-xl font-semibold leading-snug text-red-950">
            Bez odvodov a réžie to vyzerá na zisk {eurZnak(vysledok.naivnyZisk)}. V skutočnosti: {eurZnak(vysledok.zisk)}.
          </p>
          <p className="mt-2 text-sm text-red-900/80">
            Papier ukáže len tržbu, hrubé mzdy za prácu v záhrade a materiál. Cesta, nakladanie, odvody a stroj v ňom nie sú.
          </p>
        </section>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
          <h2 className="font-semibold">Hodiny podľa ľudí</h2>
          <ul className="mt-3 divide-y divide-stone-100">
            {vysledok.ludia.map((osoba) => (
              <li key={osoba.id} className="flex items-center justify-between py-2 text-sm">
                <span>{zamestnanec(osoba.id)?.meno}</span>
                <span className="text-stone-600">
                  {hodinyTabulka(osoba.hodinyPraca + osoba.hodinyRezia)} · náklad {eur(osoba.mzdovyNaklad)}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
          <h2 className="font-semibold">Hodiny podľa činností</h2>
          <ul className="mt-3 space-y-2">
            {vysledok.cinnosti
              .slice()
              .sort((a, b) => b.minuty - a.minuty)
              .map((cinnost) => {
                const definicia = cinnosti.find((polozka) => polozka.id === cinnost.cinnostId);
                const jednotka = definicia?.mnozstvo?.jednotka;
                return (
                <li key={cinnost.cinnostId}>
                  <div className="flex justify-between text-sm">
                    <span>{definicia?.nazov}</span>
                    <span>
                      {hodinyAMinuty(cinnost.minuty / 60)}
                      {jednotka && cinnost.mnozstvo ? ` · ${mnozstvoText(cinnost.mnozstvo, jednotka)}` : ""}
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-stone-100">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(cinnost.minuty / maxCinnost) * 100}%` }} />
                  </div>
                </li>
                );
              })}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
        <h2 className="font-semibold">Výpočet zisku krok za krokom</h2>
        <ol className="mt-3 divide-y divide-stone-100">
          {kroky.map((krok) => (
            <li key={krok.nazov} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="inline-flex items-center gap-1">{krok.nazov} <InfoTip text={krok.text} /></span>
              <span className="tabular-nums">{eurZnak(krok.suma)}</span>
            </li>
          ))}
          <li className="flex items-center justify-between py-3 text-base font-semibold">
            <span>Zisk</span>
            <Zisk suma={vysledok.zisk} />
          </li>
        </ol>
        <p className="text-xs text-stone-500">
          Réžia {hodinyTabulka(vysledok.hodinyRezia)} je v mzdách, nie vo faktúre. Materiál predaj {eur(vysledok.materialPredaj)}.
        </p>
      </section>

      {vysledok.material.length ? (
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
          <h2 className="font-semibold">Materiál</h2>
          <ul className="mt-2 text-sm">
            {vysledok.material.map((polozka) => {
              const katalog = material.find((riadok) => riadok.id === polozka.polozkaId);
              return (
                <li key={polozka.polozkaId} className="flex justify-between py-1">
                  <span>{katalog?.nazov} · {katalog ? mnozstvoText(polozka.mnozstvo, katalog.jednotka) : polozka.mnozstvo}</span>
                  <span>nákup {eur(polozka.nakup)}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
        <h2 className="font-semibold">Časová os zápisov</h2>
        <ol className="mt-3 space-y-3">
          {zapisane.map((zapis) => (
            <li key={zapis.id} className="border-l-2 border-emerald-200 pl-3 text-sm">
              <p className="font-semibold">
                {datum(zapis.datum)} · {cas(zapis.od)}{zapis.do ? `–${cas(zapis.do)}` : " – bez konca"} · {zapis.ludia.map((id) => zamestnanec(id)?.meno).join(", ")}
              </p>
              <p className="text-stone-600">
                {zapis.bloky
                  .filter((blok) => blok.zakazkaId === id)
                  .map((blok) => blok.cinnosti.map((cinnost) => cinnost.vlastnyNazov || cinnosti.find((polozka) => polozka.id === cinnost.cinnostId)?.nazov).join(", "))
                  .join(" · ")}
                {" · "}
                {hodinyAMinuty(zapis.bloky.filter((blok) => blok.zakazkaId === id).reduce((suma, blok) => suma + blokMinuty(blok), 0) / 60)}
              </p>
              <p className="text-xs text-stone-400">{zapis.stav === "schvalene" ? "Schválené" : "Na kontrolu"}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function NastavenieZakazky({
  zakazkaId,
  novaCast,
  setNovaCast,
}: {
  zakazkaId: string;
  novaCast: string;
  setNovaCast: (hodnota: string) => void;
}) {
  const demo = useDemo();
  const zakazka = demo.zakazky.find((polozka) => polozka.id === zakazkaId);
  if (!zakazka) return null;
  function uloz(dalsia: Partial<Zakazka>) {
    demo.ulozZakazku({ ...zakazka!, ...dalsia });
  }
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
      <h2 className="font-semibold">Nastavenie zákazky</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">Názov
          <input value={zakazka.nazov} onChange={(event) => uloz({ nazov: event.target.value, nazovKratky: event.target.value })} className="mt-1 h-11 w-full rounded-xl px-2 font-normal ring-1 ring-stone-200" />
        </label>
        <label className="text-sm font-semibold">Zákazník
          <input value={zakazka.zakaznik} onChange={(event) => uloz({ zakaznik: event.target.value })} className="mt-1 h-11 w-full rounded-xl px-2 font-normal ring-1 ring-stone-200" />
        </label>
        <OdberatelPole zakazka={zakazka} onChange={uloz} />
        <label className="text-sm font-semibold sm:col-span-2">Adresa
          <input value={zakazka.adresa} onChange={(event) => uloz({ adresa: event.target.value })} className="mt-1 h-11 w-full rounded-xl px-2 font-normal ring-1 ring-stone-200" />
        </label>
        <label className="text-sm font-semibold">Plánované hodiny
          <input type="number" min={0} value={zakazka.planovaneHodiny} onChange={(event) => uloz({ planovaneHodiny: Number(event.target.value) })} className="mt-1 h-11 w-full rounded-xl px-2 font-normal ring-1 ring-stone-200" />
        </label>
        <label className="text-sm font-semibold">Vyúčtovanie
          <select value={zakazka.vyuctovanie} onChange={(event) => uloz({ vyuctovanie: event.target.value as Zakazka["vyuctovanie"] })} className="mt-1 h-11 w-full rounded-xl px-2 font-normal ring-1 ring-stone-200">
            <option value="mesacne">Mesačne</option>
            <option value="stvrtrocne">Štvrťročne</option>
            <option value="po_dokonceni">Po dokončení</option>
          </select>
        </label>
        <label className="text-sm font-semibold">Prirážka na doklady %
          <input type="number" min="0" step="1" value={zakazka.prirazkaDokladov} onChange={(event) => uloz({ prirazkaDokladov: Number(event.target.value) })} className="mt-1 h-11 w-full rounded-xl px-2 font-normal ring-1 ring-stone-200" />
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
          <input type="checkbox" checked={zakazka.uctovatStroje} onChange={(event) => uloz({ uctovatStroje: event.target.checked })} />
          Účtovať stroje zákazníkovi
        </label>
      </div>
      <UdrzbaForm hodnota={zakazka.udrzba ?? prazdnaUdrzba()} onChange={(udrzba) => uloz({ udrzba })} />
      {zakazka.udrzba?.zapnuta ? <PriemerNavstevy zakazkaId={zakazka.id} obvykly={zakazka.udrzba.obvyklyCasMin} /> : null}
      {zakazka.stav === "hotovo" ? (
        <p className="mt-3 text-sm font-semibold text-stone-500">Zákazka je ukončená a zamestnancom sa nezobrazuje.</p>
      ) : (
        <Button type="button" variant="outline" className="mt-3" onClick={() => uloz({ stav: "hotovo" })}>Ukončiť zákazku</Button>
      )}
      <div className="mt-4">
        <p className="text-sm font-semibold">Časti</p>
        <ul className="mt-2 text-sm">
          {zakazka.casti.map((cast) => <li key={cast.id}>{cast.nazov}</li>)}
        </ul>
        <div className="mt-2 flex gap-2">
          <input value={novaCast} onChange={(event) => setNovaCast(event.target.value)} placeholder="Nová časť" className="h-11 flex-1 rounded-xl px-3 ring-1 ring-stone-200 outline-none" />
          <Button
            type="button"
            onClick={() => {
              if (!novaCast.trim()) return;
              uloz({ casti: [...zakazka.casti, { id: noveId("cast"), nazov: novaCast.trim() }] });
              setNovaCast("");
            }}
          >
            Pridať časť
          </Button>
        </div>
      </div>
    </section>
  );
}

function OdberatelPole({ zakazka, onChange }: { zakazka: Zakazka; onChange: (dalsia: Partial<Zakazka>) => void }) {
  const demo = useDemo();
  const [novy, setNovy] = useState("");
  return (
    <label className="text-sm font-semibold sm:col-span-2">Odberateľ
      <div className="mt-1 flex flex-wrap gap-2">
        <select
          value={zakazka.odberatelId ?? ""}
          onChange={(event) => onChange({ odberatelId: event.target.value || undefined })}
          className="h-11 min-w-48 flex-1 rounded-xl px-2 font-normal ring-1 ring-stone-200"
        >
          <option value="">— rovnaký ako zákazník —</option>
          {demo.odberatelia.map((odberatel) => (
            <option key={odberatel.id} value={odberatel.id}>{odberatel.nazov}</option>
          ))}
        </select>
        <input value={novy} onChange={(event) => setNovy(event.target.value)} placeholder="Nový odberateľ" className="h-11 min-w-40 flex-1 rounded-xl px-2 font-normal ring-1 ring-stone-200" />
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (!novy.trim()) return;
            const zaznam: Odberatel = { id: noveId("odb"), nazov: novy.trim(), adresa: "" };
            demo.ulozOdberatela(zaznam);
            onChange({ odberatelId: zaznam.id });
            setNovy("");
          }}
        >
          Pridať
        </Button>
      </div>
    </label>
  );
}

function PriemerNavstevy({ zakazkaId, obvykly }: { zakazkaId: string; obvykly: number }) {
  const demo = useDemo();
  const priemer = priemernyCasNavstevy(zakazkaId, demo.zapisy);
  if (priemer == null) return null;
  return (
    <p className="mt-3 text-sm text-stone-600">
      Priemerný skutočný čas návštevy: <span className="font-semibold">{hodinyAMinuty(priemer / 60)}</span>
      {" "}(obvyklý {hodinyAMinuty(obvykly / 60)}).
    </p>
  );
}

function ObdobiaKarty({ zakazkaId }: { zakazkaId: string }) {
  const demo = useDemo();
  const zakazka = demo.zakazky.find((polozka) => polozka.id === zakazkaId);
  if (!zakazka) return null;
  const datumy = demo.zapisy.filter((zapis) => zapis.bloky.some((blok) => blok.zakazkaId === zakazkaId)).map((zapis) => zapis.datum);
  const obdobia = obdobiaZakazky(zakazka, datumy);
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">Obdobia</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {obdobia.map((obdobie) => {
          const bloky = demo.zapisy.flatMap((zapis) =>
            zapis.bloky
              .filter((blok) => blok.zakazkaId === zakazkaId && obdobieIdPreDatum(zakazka.vyuctovanie, zapis.datum) === obdobie.id)
              .map((blok) => ({ blok, zapis })),
          );
          const hodiny = bloky.reduce((suma, { blok, zapis }) => suma + hodinyZMinut(blokMinuty(blok)) * zapis.ludia.length, 0);
          const materialEur = bloky.reduce((suma, { blok }) => suma + blok.material.reduce((riadky, polozka) => {
            const katalog = demo.material.find((riadok) => riadok.id === polozka.polozkaId);
            return riadky + polozka.mnozstvo * (katalog?.predaj ?? 0);
          }, 0), 0);
          const doklady = demo.doklady.filter((doklad) => doklad.rozdelenie.some((podiel) => podiel.zakazkaId === zakazkaId) && obdobieIdPreDatum(zakazka.vyuctovanie, doklad.datum) === obdobie.id);
          const dokladyEur = doklady.reduce((suma, doklad) => suma + doklad.rozdelenie.filter((podiel) => podiel.zakazkaId === zakazkaId).reduce((riadky, podiel) => riadky + podiel.suma, 0), 0);
          const odpadEur = bloky.reduce((suma, { blok }) => suma + (blok.odpad ?? []).reduce((riadky, polozka) => {
            const definicia = sadzbaOdpadu(demo.odpad, polozka.odpadId, polozka.jednotka);
            return riadky + polozka.mnozstvo * (definicia?.predaj ?? 0);
          }, 0), 0);
          const stroje = bloky.reduce((suma, { blok }) => suma + blok.stroje.reduce((mhSuma, stroj) => suma + Math.max(0, stroj.mhDo - stroj.mhOd), 0), 0);
          const faktura = zostavFakturu({
            zakazka,
            zapisy: demo.zapisy,
            obdobia: [obdobie.id],
            zamestnanci: demo.zamestnanci,
            material: demo.material,
            odpad: demo.odpad,
            stroje: demo.stroje,
            specificke: demo.specificke,
            doklady: demo.doklady,
            pracaSpolu: true,
          });
          const vyuctovane = demo.vyuctovaneObdobia.includes(klucObdobia(zakazkaId, obdobie.id)) || demo.vyuctovane.includes(zakazkaId);
          return (
            <article key={obdobie.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-950/5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">{zakazka.nazovKratky} – {obdobie.nazov}</h3>
                <span className={vyuctovane ? "text-emerald-700" : "text-stone-500"}>{vyuctovane ? "Vyúčtované" : "Otvorené"}</span>
              </div>
              <p className="mt-2 text-sm text-stone-600">Hodiny {hodinyTabulka(hodiny)} · materiál {eur(materialEur)} · doklady {eur(dokladyEur)} · odpad {eur(odpadEur)} · stroje {mh(stroje)}</p>
              <p className="mt-1 font-semibold">Suma {eur(faktura.zaklad)}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function FotkyZakazky({
  zakazkaId,
  filterCast,
  filterObdobie,
  setFilterCast,
  setFilterObdobie,
  onFotka,
}: {
  zakazkaId: string;
  filterCast: string;
  filterObdobie: string;
  setFilterCast: (hodnota: string) => void;
  setFilterObdobie: (hodnota: string) => void;
  onFotka: (id: string) => void;
}) {
  const demo = useDemo();
  const zakazka = demo.zakazky.find((polozka) => polozka.id === zakazkaId);
  if (!zakazka) return null;
  const fotky = demo.zapisy.flatMap((zapis) =>
    zapis.bloky.flatMap((blok) => {
      if (blok.zakazkaId !== zakazkaId) return [];
      const obdobie = obdobieIdPreDatum(zakazka.vyuctovanie, zapis.datum);
      if (filterObdobie !== "vsetky" && obdobie !== filterObdobie) return [];
      if (filterCast !== "vsetky" && (blok.castId ?? "hlavna") !== filterCast) return [];
      return (blok.fotky ?? []).map((fotka) => ({ fotka, datum: zapis.datum }));
    }),
  );
  const datumy = demo.zapisy.filter((zapis) => zapis.bloky.some((blok) => blok.zakazkaId === zakazkaId)).map((zapis) => zapis.datum);
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
      <h2 className="font-semibold">Fotky</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <select value={filterCast} onChange={(event) => setFilterCast(event.target.value)} className="h-10 rounded-xl px-2 ring-1 ring-stone-200">
          <option value="vsetky">Všetky časti</option>
          {zakazka.casti.map((cast) => <option key={cast.id} value={cast.id}>{cast.nazov}</option>)}
        </select>
        <select value={filterObdobie} onChange={(event) => setFilterObdobie(event.target.value)} className="h-10 rounded-xl px-2 ring-1 ring-stone-200">
          <option value="vsetky">Všetky obdobia</option>
          {obdobiaZakazky(zakazka, datumy).map((obdobie) => <option key={obdobie.id} value={obdobie.id}>{obdobie.nazov}</option>)}
        </select>
      </div>
      {fotky.length ? (
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {fotky.map(({ fotka, datum: denFotky }) => (
            <button key={fotka.id} type="button" onClick={() => onFotka(fotka.id)} className="text-left">
              <NahladFotky id={fotka.id} alt={fotka.popis || "Fotka"} className="aspect-square w-full rounded-xl object-cover" />
              <span className="mt-1 block text-xs text-stone-500">{datum(denFotky)} {fotka.popis}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-sm text-stone-500">Zatiaľ bez fotiek.</p>
      )}
      <h3 className="mt-5 font-semibold">Doklady</h3>
      <ul className="mt-2 text-sm">
        {demo.doklady.filter((doklad) => doklad.rozdelenie.some((podiel) => podiel.zakazkaId === zakazkaId)).map((doklad) => (
          <li key={doklad.id} className="flex justify-between py-1">
            <span>{doklad.obchod || "Doklad"} · {datum(doklad.datum)} {doklad.poznamka}</span>
            <span>{doklad.suma == null ? "—" : eur(doklad.suma)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
