"use client";

import {
  BrickWall,
  CalendarOff,
  Check,
  ChevronLeft,
  CloudRain,
  Coffee,
  Flower2,
  LayoutGrid,
  Leaf,
  MapPin,
  Minus,
  MoreHorizontal,
  Package,
  Plus,
  Scissors,
  Search,
  Sparkles,
  Tractor,
  Trees,
  Truck,
  Users,
  Waves,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  prazdneRozpracovane,
  useDemo,
  type KrokZamestnanca,
  type Rozpracovane,
} from "@/context/DemoProvider";
import {
  cinnosti,
  material,
  menoLudi,
  planDnes,
  skupinyMaterialu,
  zakazka,
  zakazky,
  zamestnanci,
  zobrazAdresu,
} from "@/data/demo";
import { cas, datum, denVTyzdniVelky, minutyAkoText } from "@/lib/format";
import type { BlokPrace, CinnostDef } from "@/lib/types";
import { casZMinut, DEMO_TERAZ, DNES, hodinyZMinut, minutyCasu, trvanieMinuty } from "@/lib/vypocty";
import { cn } from "@/lib/utils";

const ikony: Record<string, typeof Leaf> = {
  scissors: Scissors,
  leaf: Leaf,
  flower: Flower2,
  brick: BrickWall,
  grid: LayoutGrid,
  trees: Trees,
  waves: Waves,
  sparkles: Sparkles,
  more: MoreHorizontal,
};

function posun(hodnota: string, delta: number) {
  return casZMinut(Math.min(20 * 60, Math.max(6 * 60, minutyCasu(hodnota) + delta)));
}

function rezia(stav: Rozpracovane) {
  return stav.cestaMin + stav.dovozMin + stav.nakladanieMin + stav.prestojMin;
}

function cielMinut(stav: Rozpracovane) {
  return Math.max(0, trvanieMinuty(stav.od, stav.doCasu, stav.prestavkaMin) - rezia(stav));
}

function sucetRozdelenia(stav: Rozpracovane) {
  return stav.cinnosti.reduce((suma, id) => suma + (stav.rozdelenie[id] ?? 0), 0);
}

function blokZoStavu(stav: Rozpracovane): BlokPrace {
  return {
    zakazkaId: stav.zakazkaId ?? planDnes.zakazkaId,
    cinnosti: stav.cinnosti
      .filter((id) => (stav.rozdelenie[id] ?? 0) > 0)
      .map((id) => ({
        cinnostId: id,
        minuty: stav.rozdelenie[id] ?? 0,
        ...(cinnosti.find((polozka) => polozka.id === id)?.mnozstvo
          ? { mnozstvo: stav.mnozstva[id] ?? 0 }
          : {}),
        ...(id === "ine" && stav.vlastnyText ? { vlastnyNazov: stav.vlastnyText } : {}),
      })),
    material: stav.material.filter((polozka) => polozka.mnozstvo > 0),
    stroje: stav.pouzitStroj ? [{ strojId: "avant", mhOd: stav.mhOd, mhDo: stav.mhDo }] : [],
    cestaMin: stav.cestaMin,
    dovozMin: stav.dovozMin,
    nakladanieMin: stav.nakladanieMin,
    prestojMin: stav.prestojMin,
  };
}

function potrebneMnozstva(stav: Rozpracovane) {
  return stav.cinnosti.filter((id) => {
    const definicia = cinnosti.find((polozka) => polozka.id === id);
    return definicia?.mnozstvo && (stav.rozdelenie[id] ?? 0) > 0;
  });
}

export function ZamestnanecApp() {
  const demo = useDemo();
  const stav = demo.rozpracovane;
  const nastav = demo.nastavRozpracovane;
  const [hladanie, setHladanie] = useState("");
  const [volnoOd, setVolnoOd] = useState("2026-07-20");
  const [volnoDo, setVolnoDo] = useState("2026-07-20");

  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector("[data-dennik-scroll]")?.scrollTo(0, 0);
  }, [stav.krok]);

  function krok(dalsi: KrokZamestnanca) {
    nastav((aktual) => ({ ...aktual, krok: dalsi }));
  }

  function spatDomov() {
    nastav(prazdneRozpracovane());
  }

  return (
    <div className="flex min-h-full flex-col bg-[#f6faf7] text-[18px] text-stone-900">
      <AppLista />
      {stav.krok === "domov" && <Domov />}
      {stav.krok === "kde" && <Kde />}
      {stav.krok === "kto" && <Kto />}
      {stav.krok === "odkedy" && <Odkedy />}
      {stav.krok === "praca" && <Praca />}
      {stav.krok === "cinnosti" && <VyberCinnosti />}
      {stav.krok === "material" && <VyberMaterial />}
      {stav.krok === "stroj" && <VyberStroj />}
      {stav.krok === "odchodCas" && <OdchodCas />}
      {stav.krok === "odchod" && <Odchod />}
      {stav.krok === "mnozstva" && <Mnozstva />}
      {stav.krok === "po" && <PoZakazke />}
      {stav.krok === "koniec" && <KoniecDna />}
      {stav.krok === "koniecCas" && <KoniecCas />}
      {stav.krok === "odoslane" && <Odoslane onDomov={spatDomov} />}
      {stav.krok === "mesiac" && <MojMesiac />}
      {stav.krok === "doplnit" && <DoplnitDen />}
      {stav.krok === "volno" && <NahlasitVolno />}
    </div>
  );

  function AppLista() {
    return (
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-emerald-950/5 bg-[#f6faf7]/95 px-4 py-3 backdrop-blur">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Leaf className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-base font-semibold leading-tight text-emerald-950">Denník prác</span>
            <span className="block truncate text-xs text-stone-500">{demo.firma.nazov}</span>
          </span>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-semibold text-white">
          MA
        </span>
      </div>
    );
  }

  function Spat({ na, text = "Späť" }: { na: KrokZamestnanca; text?: string }) {
    return (
      <button type="button" onClick={() => krok(na)} className="mb-3 inline-flex items-center gap-1 text-base font-semibold text-emerald-800">
        <ChevronLeft className="h-5 w-5" />
        {text}
      </button>
    );
  }

  function Domov() {
    const plan = zakazka(planDnes.zakazkaId);
    const odoslany = demo.zapisy.find((zapis) => zapis.datum === DNES && zapis.zapisal === "marek" && zapis.do);
    return (
      <div className="flex flex-1 flex-col px-4 py-5">
        <p className="text-base text-stone-500">{denVTyzdniVelky(DNES)} {datum(DNES)}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Dobré ráno, Marek 👋</h1>
        <button
          type="button"
          onClick={() => demo.setOffline(!demo.offline)}
          className="mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-stone-600 ring-1 ring-stone-200"
        >
          {demo.offline ? <WifiOff className="h-4 w-4" /> : <Wifi className="h-4 w-4" />}
          {demo.offline ? "Bez signálu – uloží sa a odošle neskôr" : "Signál je v poriadku"}
        </button>
        {odoslany ? (
          <section className="mt-5 rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
            <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Dnes je odoslané</p>
            <h2 className="mt-1 text-2xl font-semibold leading-tight">Majiteľ to skontroluje</h2>
            <p className="mt-2 text-base text-stone-600">
              {zakazka(odoslany.bloky[0]?.zakazkaId)?.nazovKratky}
              {odoslany.do ? ` · ${cas(odoslany.od)}–${cas(odoslany.do)}` : ""}
            </p>
          </section>
        ) : (
          <section className="mt-5 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-950/5">
            <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Dnes máš naplánované</p>
            <h2 className="mt-1 text-2xl font-semibold leading-tight">{plan?.nazov}</h2>
            <p className="mt-2 flex items-start gap-2 text-base text-stone-600">
              <MapPin className="mt-1 h-4 w-4 shrink-0" />
              {plan ? zobrazAdresu(plan.adresa, demo.firma.region) : ""}
            </p>
            <p className="mt-2 flex items-center gap-2 text-base text-stone-600">
              <Users className="h-4 w-4" />
              S tebou ide {menoLudi(planDnes.kolegovia)}
            </p>
          </section>
        )}
        <Button size="xl" className="mt-5 w-full" variant={odoslany ? "outline" : "default"} onClick={() => krok("kde")}>
          {odoslany ? "Začať ďalšiu zákazku" : "Začať prácu"}
        </Button>
        <div className="mt-3 grid gap-2">
          <Button variant="outline" size="lg" className="w-full" onClick={() => krok("doplnit")}>Doplniť iný deň</Button>
          <Button variant="outline" size="lg" className="w-full" onClick={() => krok("mesiac")}>Môj mesiac</Button>
          <Button variant="outline" size="lg" className="w-full" onClick={() => krok("volno")}>Nahlásiť voľno</Button>
        </div>
      </div>
    );
  }

  function Kde() {
    const zoznam = zakazky.filter((polozka) => {
      const text = `${polozka.nazov} ${polozka.zakaznik} ${polozka.adresa}`.toLowerCase();
      return text.includes(hladanie.toLowerCase());
    });
    const planovana = zoznam.find((polozka) => polozka.id === planDnes.zakazkaId);
    const ostatne = zoznam.filter((polozka) => polozka.id !== planDnes.zakazkaId);
    const karty = planovana ? [planovana, ...ostatne] : ostatne;

    return (
      <div className="px-4 py-5">
        <Spat na={stav.hotove.length ? "po" : "domov"} />
        <h1 className="text-3xl font-semibold">Kde ste?</h1>
        <label className="mt-4 flex items-center gap-2 rounded-2xl bg-white px-3 ring-1 ring-stone-200">
          <Search className="h-5 w-5 text-stone-400" />
          <input
            value={hladanie}
            onChange={(event) => setHladanie(event.target.value)}
            placeholder="Hľadať podľa mena"
            className="h-14 w-full bg-transparent text-[18px] outline-none"
          />
        </label>
        <div className="mt-4 grid gap-3">
          {karty.map((polozka) => {
            const plan = polozka.id === planDnes.zakazkaId;
            const vybrata = stav.zakazkaId === polozka.id;
            return (
              <button
                key={polozka.id}
                type="button"
                onClick={() => nastav((aktual) => ({ ...aktual, zakazkaId: polozka.id, krok: "kto" }))}
                className={cn(
                  "min-h-20 rounded-2xl bg-white p-4 text-left ring-1",
                  plan || vybrata ? "ring-2 ring-emerald-600" : "ring-stone-200",
                )}
              >
                {plan ? <span className="text-sm font-semibold text-emerald-700">Dnes v pláne</span> : null}
                <span className="block text-xl font-semibold leading-tight">{polozka.nazov}</span>
                <span className="mt-1 block text-base text-stone-500">{zobrazAdresu(polozka.adresa, demo.firma.region)}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  function Kto() {
    const kolegovia = zamestnanci.filter((osoba) => osoba.id !== "marek");
    return (
      <div className="flex min-h-full flex-col px-4 py-5">
        <Spat na="kde" />
        <h1 className="text-3xl font-semibold">Kto je s tebou?</h1>
        <p className="mt-2 text-base text-stone-600">Zapíšeš za celú partiu, ostatní nemusia nič.</p>
        <div className="mt-5 grid grid-cols-3 gap-3">
          {kolegovia.map((osoba) => {
            const zapnute = stav.ludia.includes(osoba.id);
            return (
              <button
                key={osoba.id}
                type="button"
                onClick={() =>
                  nastav((aktual) => ({
                    ...aktual,
                    ludia: zapnute
                      ? aktual.ludia.filter((id) => id !== osoba.id)
                      : [...aktual.ludia, osoba.id],
                  }))
                }
                className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-2xl bg-white ring-1 ring-stone-200"
              >
                <span
                  className={cn(
                    "flex h-16 w-16 items-center justify-center rounded-full text-lg font-semibold text-white",
                    zapnute ? "ring-4 ring-emerald-200" : "opacity-80",
                  )}
                  style={{ background: osoba.farba }}
                >
                  {osoba.iniciály}
                </span>
                <span className="text-base font-semibold">{osoba.meno}</span>
              </button>
            );
          })}
        </div>
        <Button size="xl" className="mt-6 w-full" onClick={() => krok("odkedy")}>
          Ďalej
        </Button>
      </div>
    );
  }

  function Odkedy() {
    const druha = stav.hotove.length > 0;
    return (
      <div className="px-4 py-5">
        <Spat na={druha ? "kde" : "kto"} />
        <h1 className="text-3xl font-semibold">{druha ? "Od kedy do kedy?" : "Odkedy?"}</h1>
        <p className="mt-3 text-center text-5xl font-semibold tracking-tight">{cas(stav.od)}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button size="lg" variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, od: posun(aktual.od, -15) }))}>
            −15 min
          </Button>
          <Button size="lg" variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, od: posun(aktual.od, 15) }))}>
            +15 min
          </Button>
        </div>
        {druha ? (
          <>
            <p className="mt-6 text-center text-base text-stone-500">Dokedy</p>
            <p className="text-center text-4xl font-semibold">{cas(stav.doCasu)}</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Button size="lg" variant="outline" onClick={() => nastav((a) => ({ ...a, doCasu: posun(a.doCasu, -15) }))}>−15 min</Button>
              <Button size="lg" variant="outline" onClick={() => nastav((a) => ({ ...a, doCasu: posun(a.doCasu, 15) }))}>+15 min</Button>
            </div>
          </>
        ) : (
          <p className="mt-4 text-center text-base text-stone-500">Minúty idú po 15. Iné sa zadať nedajú.</p>
        )}
        <Button
          size="xl"
          className="mt-6 w-full"
          onClick={() => {
            nastav((aktual) => {
              const prvy = aktual.hotove.length === 0;
              const od = prvy ? aktual.od : aktual.od;
              const doCasu = prvy
                ? minutyCasu(od) < minutyCasu(DEMO_TERAZ)
                  ? DEMO_TERAZ
                  : posun(od, 120)
                : minutyCasu(aktual.doCasu) > minutyCasu(od)
                  ? aktual.doCasu
                  : posun(od, 60);
              demo.nastavTerenMarek({
                zakazkaId: aktual.zakazkaId ?? planDnes.zakazkaId,
                ludia: aktual.ludia,
                od,
              });
              return { ...aktual, od, doCasu, prvyOd: aktual.prvyOd ?? od, krok: "praca" };
            });
          }}
        >
          {minutyCasu(stav.od) === minutyCasu(stav.aktualnyOd) ? `Teraz (${cas(stav.aktualnyOd)})` : `Začať o ${cas(stav.od)}`}
        </Button>
      </div>
    );
  }

  function Praca() {
    const nazov = zakazka(stav.zakazkaId ?? "")?.nazov ?? "Zákazka";
    const trvanie = Math.max(0, trvanieMinuty(stav.od, stav.doCasu, 0));
    const rychle = [
      { kluc: "cestaMin" as const, nazov: "Cesta", ikona: Truck },
      { kluc: "dovozMin" as const, nazov: "Dovoz materiálu", ikona: Package },
      { kluc: "prestavkaMin" as const, nazov: "Prestávka", ikona: Coffee },
      { kluc: "prestojMin" as const, nazov: "Prestoj (počasie)", ikona: CloudRain },
    ];
    return (
      <div className="px-4 py-5">
        <p className="text-base text-stone-500">Na zákazke</p>
        <p className="text-4xl font-semibold tracking-tight">{minutyAkoText(trvanie)}</p>
        <h1 className="mt-1 text-2xl font-semibold leading-tight">{nazov}</h1>
        {stav.hotove.length === 0 ? (
          <p className="mt-2 text-sm text-stone-500">Aby ste nemuseli čakať, ukážkový čas je {cas(DEMO_TERAZ)}.</p>
        ) : null}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <VelkaVolba ikona={Scissors} nazov="Čo robíte?" na={() => krok("cinnosti")} pocet={stav.cinnosti.length} />
          <VelkaVolba ikona={Package} nazov="Materiál" na={() => krok("material")} pocet={stav.material.filter((p) => p.mnozstvo > 0).length} />
          <VelkaVolba ikona={Tractor} nazov="Stroj" na={() => krok("stroj")} pocet={stav.pouzitStroj ? 1 : 0} />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {rychle.map((polozka) => {
            const Ikona = polozka.ikona;
            const minuty = stav[polozka.kluc];
            return (
              <button
                key={polozka.kluc}
                type="button"
                onClick={() => nastav((aktual) => ({ ...aktual, [polozka.kluc]: aktual[polozka.kluc] + 15 }))}
                className="flex min-h-16 items-center gap-2 rounded-2xl bg-white px-3 text-left ring-1 ring-stone-200"
              >
                <Ikona className="h-5 w-5 text-emerald-700" />
                <span>
                  <span className="block text-base font-semibold leading-tight">{polozka.nazov}</span>
                  <span className="text-sm text-stone-500">{minuty ? minutyAkoText(minuty) : "+15 min"}</span>
                </span>
              </button>
            );
          })}
        </div>
        <Button
          size="xl"
          className="mt-5 w-full"
          onClick={() =>
            nastav((aktual) => {
              const navrh = Math.max(minutyCasu(aktual.od), minutyCasu(DEMO_TERAZ));
              const doCasu = casZMinut(navrh);
              return { ...aktual, doCasu, aktualnyDo: DEMO_TERAZ, krok: "odchodCas" };
            })
          }
        >
          Odchádzame zo zákazky
        </Button>
      </div>
    );
  }

  function OdchodCas() {
    const neskor = minutyCasu(stav.doCasu) > minutyCasu(stav.od);
    return (
      <div className="px-4 py-5">
        <Spat na="praca" />
        <h1 className="text-3xl font-semibold">Kedy ste odišli?</h1>
        <p className="mt-3 text-center text-5xl font-semibold tracking-tight">{cas(stav.doCasu)}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button
            size="lg"
            variant="outline"
            disabled={!neskor}
            onClick={() =>
              nastav((aktual) => ({
                ...aktual,
                doCasu: casZMinut(Math.max(minutyCasu(aktual.od), minutyCasu(aktual.doCasu) - 15)),
              }))
            }
          >
            −15 min
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => nastav((aktual) => ({ ...aktual, doCasu: posun(aktual.doCasu, 15) }))}
          >
            +15 min
          </Button>
        </div>
        <p className="mt-4 text-center text-base text-stone-500">Minúty idú po 15. Skôr ako začiatok sa zadať nedá.</p>
        <Button
          size="xl"
          className="mt-6 w-full"
          onClick={() => nastav((aktual) => pripravOdchod(aktual))}
        >
          {minutyCasu(stav.doCasu) === minutyCasu(stav.aktualnyDo)
            ? `Teraz (${cas(stav.aktualnyDo)})`
            : `Odišli sme o ${cas(stav.doCasu)}`}
        </Button>
      </div>
    );
  }

  function VyberCinnosti() {
    return (
      <div className="px-4 py-5">
        <Spat na="praca" />
        <h1 className="text-3xl font-semibold">Čo robíte?</h1>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {cinnosti.map((polozka) => {
            const Ikona = ikony[polozka.ikona] ?? Leaf;
            const zapnute = stav.cinnosti.includes(polozka.id);
            return (
              <button
                key={polozka.id}
                type="button"
                onClick={() =>
                  nastav((aktual) => ({
                    ...aktual,
                    cinnosti: zapnute
                      ? aktual.cinnosti.filter((id) => id !== polozka.id)
                      : [...aktual.cinnosti, polozka.id],
                  }))
                }
                className={cn(
                  "flex min-h-24 flex-col items-start justify-center gap-2 rounded-2xl px-3 text-left",
                  zapnute ? "bg-emerald-600 text-white" : "bg-white ring-1 ring-stone-200",
                )}
              >
                <Ikona className="h-6 w-6" />
                <span className="text-lg font-semibold leading-tight">{polozka.nazov}</span>
              </button>
            );
          })}
        </div>
        {stav.cinnosti.includes("ine") ? (
          <input
            value={stav.vlastnyText}
            onChange={(event) => nastav((aktual) => ({ ...aktual, vlastnyText: event.target.value }))}
            placeholder="Čo presne?"
            className="mt-3 h-14 w-full rounded-2xl bg-white px-4 text-[18px] ring-1 ring-stone-200 outline-none"
          />
        ) : null}
        <Button size="xl" className="mt-5 w-full" onClick={() => krok("praca")}>
          Hotovo
        </Button>
      </div>
    );
  }

  function VyberMaterial() {
    return (
      <div className="px-4 py-5">
        <Spat na="praca" />
        <h1 className="text-3xl font-semibold">Materiál</h1>
        <div className="mt-4 space-y-5">
          {skupinyMaterialu.map((skupina) => {
            const polozky = material.filter((polozka) => polozka.skupina === skupina);
            const podskupiny = [...new Set(polozky.map((polozka) => polozka.podskupina).filter(Boolean))];
            return (
              <section key={skupina}>
                <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">{skupina}</h2>
                {podskupiny.length > 1
                  ? podskupiny.map((pod) => (
                      <SkupinaMaterialu
                        key={pod}
                        nazov={pod ?? ""}
                        polozky={polozky.filter((polozka) => polozka.podskupina === pod)}
                      />
                    ))
                  : (
                    <div className="mt-2 space-y-2">
                      {polozky.map((polozka) => (
                        <RiadokMaterialu key={polozka.id} id={polozka.id} nazov={polozka.nazov} jednotka={polozka.jednotka} />
                      ))}
                    </div>
                  )}
              </section>
            );
          })}
        </div>
        <Button size="xl" className="mt-5 w-full" onClick={() => krok("praca")}>Hotovo</Button>
      </div>
    );
  }

  function SkupinaMaterialu({
    nazov,
    polozky,
  }: {
    nazov: string;
    polozky: { id: string; nazov: string; jednotka: string }[];
  }) {
    return (
      <div className="mt-2">
        <p className="text-base font-semibold text-emerald-800">{nazov}</p>
        <div className="mt-2 space-y-2">
          {polozky.map((polozka) => (
            <RiadokMaterialu key={polozka.id} id={polozka.id} nazov={polozka.nazov} jednotka={polozka.jednotka} />
          ))}
        </div>
      </div>
    );
  }

  function RiadokMaterialu({ id, nazov, jednotka }: { id: string; nazov: string; jednotka: string }) {
    const mnozstvo = stav.material.find((polozka) => polozka.polozkaId === id)?.mnozstvo ?? 0;
    const krokMnozstva = jednotka === "t" ? 0.5 : 1;
    function nastavMnozstvo(dalsie: number) {
      nastav((aktual) => {
        const bez = aktual.material.filter((polozka) => polozka.polozkaId !== id);
        const hodnota = Math.max(0, Math.round(dalsie * 10) / 10);
        return {
          ...aktual,
          material: hodnota > 0 ? [...bez, { polozkaId: id, mnozstvo: hodnota }] : bez,
        };
      });
    }
    return (
      <div className="flex min-h-14 items-center gap-2 rounded-2xl bg-white px-3 ring-1 ring-stone-200">
        <span className="flex-1 text-base font-semibold leading-tight">{nazov}</span>
        <button type="button" aria-label="Menej" onClick={() => nastavMnozstvo(mnozstvo - krokMnozstva)} className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100">
          <Minus className="h-5 w-5" />
        </button>
        <span className="w-16 text-center text-base font-semibold">
          {mnozstvo ? `${mnozstvo.toLocaleString("sk-SK")} ${jednotka}` : jednotka}
        </span>
        <button type="button" aria-label="Viac" onClick={() => nastavMnozstvo(mnozstvo + krokMnozstva)} className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white">
          <Plus className="h-5 w-5" />
        </button>
      </div>
    );
  }

  function VyberStroj() {
    return (
      <div className="px-4 py-5">
        <Spat na="praca" />
        <h1 className="text-3xl font-semibold">Stroj</h1>
        <button
          type="button"
          onClick={() => nastav((aktual) => ({ ...aktual, pouzitStroj: !aktual.pouzitStroj }))}
          className={cn(
            "mt-4 flex min-h-20 w-full items-center gap-3 rounded-2xl px-4 text-left",
            stav.pouzitStroj ? "bg-emerald-600 text-white" : "bg-white ring-1 ring-stone-200",
          )}
        >
          <Tractor className="h-7 w-7" />
          <span>
            <span className="block text-xl font-semibold">Avant</span>
            <span className="text-base opacity-80">Zapíš motohodiny</span>
          </span>
        </button>
        {stav.pouzitStroj ? (
          <div className="mt-4 grid gap-3">
            <StavMotohodin nazov="Na začiatku" hodnota={stav.mhOd} onChange={(mhOd) => nastav((a) => ({ ...a, mhOd }))} />
            <StavMotohodin nazov="Na konci" hodnota={stav.mhDo} onChange={(mhDo) => nastav((a) => ({ ...a, mhDo }))} />
          </div>
        ) : null}
        <Button size="xl" className="mt-5 w-full" onClick={() => krok("praca")}>Hotovo</Button>
      </div>
    );
  }

  function Odchod() {
    const ciel = cielMinut(stav);
    const suma = sucetRozdelenia(stav);
    const sedi = stav.cinnosti.length
      ? suma === ciel && stav.cinnosti.every((id) => (stav.rozdelenie[id] ?? 0) >= 15)
      : ciel === 0;
    const zostava = ciel - suma;
    return (
      <div className="px-4 py-5">
        <Spat na="odchodCas" />
        <h1 className="text-3xl font-semibold leading-tight">Ako dlho ste robili jednotlivé veci?</h1>
        <p className={cn("mt-3 text-lg font-semibold", sedi ? "text-emerald-700" : "text-stone-700")}>
          {minutyAkoText(Math.min(suma, ciel))} z {minutyAkoText(ciel)} {sedi ? "✓" : ""}
        </p>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-stone-200">
          <div className="h-full rounded-full bg-emerald-600" style={{ width: `${ciel ? Math.min(100, (suma / ciel) * 100) : 0}%` }} />
        </div>
        {stav.cinnosti.length > 1 ? (
          <button
            type="button"
            className="mt-3 text-base font-semibold text-emerald-800"
            onClick={() => nastav((aktual) => ({ ...aktual, rozdelenie: rozdelRovnomerne(aktual.cinnosti, cielMinut(aktual)) }))}
          >
            Rozdeliť rovnomerne
          </button>
        ) : null}
        <div className="mt-4 space-y-3">
          {stav.cinnosti.map((id) => {
            const definicia = cinnosti.find((polozka) => polozka.id === id);
            const minuty = stav.rozdelenie[id] ?? 0;
            return (
              <div key={id} className="rounded-2xl bg-white p-3 ring-1 ring-stone-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{id === "ine" && stav.vlastnyText ? stav.vlastnyText : definicia?.nazov}</span>
                  <span>{minutyAkoText(minuty)}</span>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  <Button size="sm" variant="outline" onClick={() => posunCinnost(id, -15)}>−15</Button>
                  <Button size="sm" variant="outline" onClick={() => posunCinnost(id, 15)}>+15</Button>
                  <Button size="sm" variant="outline" onClick={() => posunCinnost(id, 60)}>+1 h</Button>
                  <Button size="sm" variant="secondary" onClick={() => nastav((aktual) => doplnZvysok(aktual, id))}>Zvyšok</Button>
                </div>
              </div>
            );
          })}
        </div>
        {!stav.cinnosti.length ? (
          <p className="mt-4 text-base text-stone-600">Najprv vyberte, čo ste robili.</p>
        ) : null}
        <Button size="xl" className="mt-5 w-full" disabled={!sedi} onClick={() => pokracujZOdchodu()}>
          Potvrdiť
        </Button>
        {!sedi ? (
          <p className="mt-2 text-center text-base text-stone-500">
            {zostava > 0 ? `Ešte zostáva rozdeliť ${minutyAkoText(zostava)}.` : "Čas činností je dlhší ako čas na zákazke."}
          </p>
        ) : null}
      </div>
    );
  }

  function posunCinnost(id: string, delta: number) {
    nastav((aktual) => ({
      ...aktual,
      rozdelenie: {
        ...aktual.rozdelenie,
        [id]: Math.max(0, (aktual.rozdelenie[id] ?? 0) + delta),
      },
    }));
  }

  function pokracujZOdchodu() {
    nastav((aktual) => ({
      ...aktual,
      krok: potrebneMnozstva(aktual).length ? "mnozstva" : "po",
    }));
  }

  function Mnozstva() {
    const ids = potrebneMnozstva(stav);
    return (
      <div className="px-4 py-5">
        <Spat na="odchod" />
        <h1 className="text-3xl font-semibold">Koľko ste stihli?</h1>
        <div className="mt-4 space-y-3">
          {ids.map((id) => {
            const definicia = cinnosti.find((polozka) => polozka.id === id) as CinnostDef;
            const jednotka = definicia.mnozstvo?.jednotka ?? "";
            const hodnota = stav.mnozstva[id] ?? definicia.mnozstvo?.navrch ?? 0;
            const krokMnozstva = jednotka === "m²" ? 10 : 1;
            return (
              <div key={id} className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
                <p className="font-semibold">{definicia.mnozstvo?.otazka}</p>
                <p className="text-base text-stone-500">{definicia.nazov}</p>
                <div className="mt-3 flex items-center justify-between">
                  <button type="button" className="flex h-14 w-14 items-center justify-center rounded-2xl bg-stone-100" onClick={() => nastav((a) => ({ ...a, mnozstva: { ...a.mnozstva, [id]: Math.max(0, hodnota - krokMnozstva) } }))}>
                    <Minus />
                  </button>
                  <span className="text-3xl font-semibold">{hodnota.toLocaleString("sk-SK")} {jednotka}</span>
                  <button type="button" className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white" onClick={() => nastav((a) => ({ ...a, mnozstva: { ...a.mnozstva, [id]: hodnota + krokMnozstva } }))}>
                    <Plus />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <Button size="xl" className="mt-5 w-full" onClick={() => krok("po")}>Potvrdiť</Button>
      </div>
    );
  }

  function PoZakazke() {
    return (
      <div className="px-4 py-5">
        <h1 className="text-3xl font-semibold">Zákazka je zapísaná</h1>
        <p className="mt-2 text-base text-stone-600">{zakazka(stav.zakazkaId ?? "")?.nazov}</p>
        <Button size="xl" className="mt-6 w-full" onClick={() => ulozitBlokA("koniec")}>Ukončiť deň</Button>
        <Button size="lg" variant="outline" className="mt-3 w-full" onClick={() => ulozitBlokA("kde")}>Ďalšia zákazka</Button>
      </div>
    );
  }

  function ulozitBlokA(ciel: "koniec" | "kde") {
    nastav((aktual) => {
      const blok = blokZoStavu(aktual);
      const hotove = [...aktual.hotove, blok];
      if (ciel === "koniec") {
        return { ...aktual, hotove, krok: "koniec" };
      }
      const dalsiOd = aktual.doCasu;
      return {
        ...prazdneRozpracovane(),
        krok: "kde",
        datum: aktual.datum,
        ludia: aktual.ludia,
        od: dalsiOd,
        aktualnyOd: dalsiOd,
        doCasu: posun(dalsiOd, 120),
        aktualnyDo: posun(dalsiOd, 120),
        hotove,
        prestavkyDna: aktual.prestavkyDna + aktual.prestavkaMin,
        prvyOd: aktual.prvyOd,
      };
    });
  }

  function KoniecDna() {
    const bloky = stav.krok === "koniec" ? [...stav.hotove] : stav.hotove;
    const pouzite = bloky.length ? bloky : [blokZoStavu(stav)];
    const od = stav.prvyOd ?? stav.od;
    const prestavka = stav.prestavkyDna + stav.prestavkaMin;
    const hodiny = stav.doCasu
      ? hodinyZMinut(Math.max(0, trvanieMinuty(od, stav.doCasu, prestavka)))
      : 0;
    return (
      <div className="px-4 py-5">
        <h1 className="text-3xl font-semibold">Súhrn dňa</h1>
        <p className="mt-1 text-base text-stone-500">{denVTyzdniVelky(stav.datum)} {datum(stav.datum)}</p>
        <ol className="mt-5 space-y-3 border-l-2 border-emerald-200 pl-4">
          <li>
            <p className="text-sm text-stone-500">{cas(od)}</p>
            <p className="font-semibold">Začiatok</p>
          </li>
          {pouzite.map((blok, index) => (
            <li key={`${blok.zakazkaId}-${index}`}>
              <p className="font-semibold">{zakazka(blok.zakazkaId)?.nazovKratky}</p>
              <p className="text-base text-stone-600">
                {blok.cinnosti.map((cinnost) => cinnost.vlastnyNazov || cinnosti.find((polozka) => polozka.id === cinnost.cinnostId)?.nazov).filter(Boolean).join(", ") || "Práca"}
                {" · "}
                {minutyAkoText(blok.cinnosti.reduce((suma, cinnost) => suma + cinnost.minuty, 0) + blok.cestaMin + blok.dovozMin + blok.nakladanieMin + blok.prestojMin)}
              </p>
            </li>
          ))}
          {prestavka > 0 ? (
            <li>
              <p className="font-semibold">Prestávka</p>
              <p className="text-base text-stone-600">{minutyAkoText(prestavka)}</p>
            </li>
          ) : null}
          <li>
            <button
              type="button"
              className="text-left"
              onClick={() =>
                nastav((aktual) => ({
                  ...aktual,
                  aktualnyDo: aktual.doCasu,
                  krok: "koniecCas",
                }))
              }
            >
              <p className="text-sm font-semibold text-emerald-800 underline decoration-emerald-300 underline-offset-2">
                {cas(stav.doCasu)}
              </p>
              <p className="font-semibold">Koniec · spolu {minutyAkoText(hodiny * 60)}</p>
              <p className="text-sm text-stone-500">Upraviť čas konca</p>
            </button>
          </li>
        </ol>
        <p className="mt-4 text-base text-stone-600">Partia: Marek{stav.ludia.length ? `, ${menoLudi(stav.ludia)}` : ""}</p>
        <Button size="xl" className="mt-5 w-full" onClick={odoslat}>
          Odoslať na kontrolu
        </Button>
      </div>
    );
  }

  function KoniecCas() {
    const od = stav.prvyOd ?? stav.od;
    const neskor = minutyCasu(stav.doCasu) > minutyCasu(od);
    return (
      <div className="px-4 py-5">
        <Spat na="koniec" />
        <h1 className="text-3xl font-semibold">Kedy ste skončili?</h1>
        <p className="mt-3 text-center text-5xl font-semibold tracking-tight">{cas(stav.doCasu)}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button
            size="lg"
            variant="outline"
            disabled={!neskor}
            onClick={() =>
              nastav((aktual) => ({
                ...aktual,
                doCasu: casZMinut(Math.max(minutyCasu(od), minutyCasu(aktual.doCasu) - 15)),
              }))
            }
          >
            −15 min
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => nastav((aktual) => ({ ...aktual, doCasu: posun(aktual.doCasu, 15) }))}
          >
            +15 min
          </Button>
        </div>
        <p className="mt-4 text-center text-base text-stone-500">Minúty idú po 15. Skôr ako začiatok dňa sa zadať nedá.</p>
        <Button size="xl" className="mt-6 w-full" onClick={() => krok("koniec")}>
          {minutyCasu(stav.doCasu) === minutyCasu(stav.aktualnyDo)
            ? `Teraz (${cas(stav.aktualnyDo)})`
            : `Koniec o ${cas(stav.doCasu)}`}
        </Button>
      </div>
    );
  }

  function odoslat() {
    const bloky = stav.hotove.length ? stav.hotove : [blokZoStavu(stav)];
    const od = stav.prvyOd ?? stav.od;
    const prestavka = stav.prestavkyDna + stav.prestavkaMin;
    demo.pridatZapis({
      id: `z-demo-${stav.datum}-marek`,
      datum: stav.datum,
      ludia: ["marek", ...stav.ludia.filter((id) => id !== "marek")],
      zapisal: "marek",
      stav: "na_kontrolu",
      od,
      do: stav.doCasu,
      prestavkaMin: prestavka,
      bloky,
    });
    demo.nastavTerenMarek("hotovo");
    nastav((aktual) => ({ ...aktual, krok: "odoslane" }));
  }

  function MojMesiac() {
    const moje = demo.zapisy.filter((zapis) => zapis.ludia.includes("marek") && zapis.datum >= "2026-07-01" && zapis.datum <= DNES && zapis.do);
    const tyzdne = [
      { nazov: "1.–5. 7.", od: "2026-07-01", do: "2026-07-05" },
      { nazov: "6.–12. 7.", od: "2026-07-06", do: "2026-07-12" },
      { nazov: "13.–19. 7.", od: "2026-07-13", do: "2026-07-19" },
    ];
    const chybapiatok = !demo.zapisy.some((zapis) => zapis.datum === "2026-07-10" && zapis.ludia.includes("marek"));
    return (
      <div className="px-4 py-5">
        <Spat na="domov" />
        <h1 className="text-3xl font-semibold">Môj mesiac</h1>
        <p className="mt-1 text-base text-stone-500">Júl 2026</p>
        <div className="mt-4 space-y-3">
          {tyzdne.map((tyzden) => {
            const hodiny = moje
              .filter((zapis) => zapis.datum >= tyzden.od && zapis.datum <= tyzden.do && zapis.do)
              .reduce((suma, zapis) => suma + hodinyZMinut(trvanieMinuty(zapis.od, zapis.do!, zapis.prestavkaMin)), 0);
            return (
              <div key={tyzden.nazov} className="flex items-center justify-between rounded-2xl bg-white px-4 py-4 ring-1 ring-stone-200">
                <span className="font-semibold">{tyzden.nazov}</span>
                <span>{minutyAkoText(hodiny * 60)}</span>
              </div>
            );
          })}
        </div>
        {chybapiatok ? (
          <div className="mt-4 rounded-2xl bg-orange-50 p-4 text-orange-950 ring-1 ring-orange-200">
            <p className="font-semibold">Chýba ti zápis za piatok 10. 7.</p>
            <Button className="mt-3 w-full" size="lg" onClick={() => krok("doplnit")}>Doplniť</Button>
          </div>
        ) : null}
      </div>
    );
  }

  function DoplnitDen() {
    const jana = demo.zapisy.find((zapis) => zapis.id === "z-0710-jana");
    const uzMa = demo.zapisy.some((zapis) => zapis.id === "z-0710-marek");
    const dni = Array.from({ length: 13 }, (_, index) => `2026-07-${(index + 1).toString().padStart(2, "0")}`).filter(
      (den) => !demo.zapisy.some((zapis) => zapis.datum === den && zapis.ludia.includes("marek")),
    );
    return (
      <div className="px-4 py-5">
        <Spat na="domov" />
        <h1 className="text-3xl font-semibold">Doplniť iný deň</h1>
        {jana && !uzMa ? (
          <section className="mt-4 rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
            <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">Skopírovať deň od kolegu</p>
            <p className="mt-1 font-semibold">Jana zapísala piatok 10. 7.</p>
            <p className="text-base text-stone-600">Novákovci, kosenie a obruba. Stačí potvrdiť.</p>
            <Button
              size="lg"
              className="mt-3 w-full"
              onClick={() => {
                demo.pridatZapis({
                  ...jana,
                  id: "z-0710-marek",
                  ludia: ["marek"],
                  zapisal: "marek",
                  stav: "na_kontrolu",
                  bloky: jana.bloky.map((blok) => ({
                    ...blok,
                    cinnosti: blok.cinnosti.map((cinnost) => ({ ...cinnost })),
                    material: blok.material.map((polozka) => ({ ...polozka })),
                    stroje: blok.stroje.map((stroj) => ({ ...stroj })),
                  })),
                });
                demo.ukazToast("Piatok je doplnený a čaká na kontrolu");
                krok("domov");
              }}
            >
              Použiť Janin deň
            </Button>
          </section>
        ) : null}
        <div className="mt-4 grid gap-2">
          {dni.map((den) => (
            <button
              key={den}
              type="button"
              onClick={() =>
                nastav({
                  ...prazdneRozpracovane(),
                  krok: "kde",
                  datum: den,
                  od: "7:30",
                  doCasu: "15:30",
                })
              }
              className="min-h-14 rounded-2xl bg-white px-4 text-left font-semibold ring-1 ring-stone-200"
            >
              {denVTyzdniVelky(den)} {datum(den)}
              {den === "2026-07-10" ? <span className="mt-0.5 block text-sm font-medium text-orange-700">Chýba zápis</span> : null}
            </button>
          ))}
        </div>
      </div>
    );
  }

  function NahlasitVolno() {
    const od = volnoOd;
    const dokedy = volnoDo;
    const setOd = setVolnoOd;
    const setDokedy = setVolnoDo;
    const moznosti = Array.from({ length: 17 }, (_, index) => {
      const den = 15 + index;
      return `2026-07-${den.toString().padStart(2, "0")}`;
    });
    return (
      <div className="px-4 py-5">
        <Spat na="domov" />
        <h1 className="text-3xl font-semibold">Nahlásiť voľno</h1>
        <label className="mt-4 block text-base font-semibold">
          Od
          <select value={od} onChange={(event) => setOd(event.target.value)} className="mt-1 h-14 w-full rounded-2xl bg-white px-3 text-[18px] ring-1 ring-stone-200">
            {moznosti.map((den) => (
              <option key={den} value={den}>{denVTyzdniVelky(den)} {datum(den)}</option>
            ))}
          </select>
        </label>
        <label className="mt-3 block text-base font-semibold">
          Do
          <select value={dokedy} onChange={(event) => setDokedy(event.target.value)} className="mt-1 h-14 w-full rounded-2xl bg-white px-3 text-[18px] ring-1 ring-stone-200">
            {moznosti.map((den) => (
              <option key={den} value={den}>{denVTyzdniVelky(den)} {datum(den)}</option>
            ))}
          </select>
        </label>
        <Button
          size="xl"
          className="mt-5 w-full"
          onClick={() => {
            const odDna = od <= dokedy ? od : dokedy;
            const doDna = od <= dokedy ? dokedy : od;
            demo.pridatVolno({ id: `v-marek-${odDna}`, zamestnanecId: "marek", od: odDna, do: doDna });
            krok("domov");
          }}
        >
          <CalendarOff className="h-5 w-5" />
          Nahlásiť voľno
        </Button>
      </div>
    );
  }
}

function Odoslane({ onDomov }: { onDomov: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <div className="dennik-pop flex h-24 w-24 items-center justify-center rounded-full bg-emerald-600 text-white">
        <Check className="h-12 w-12" />
      </div>
      <h1 className="mt-6 text-3xl font-semibold">Odoslané ✓</h1>
      <p className="mt-2 text-lg text-stone-600">Majiteľ to skontroluje.</p>
      <Button size="xl" className="mt-8 w-full" onClick={onDomov}>Späť domov</Button>
    </div>
  );
}

function VelkaVolba({
  ikona: Ikona,
  nazov,
  na,
  pocet,
}: {
  ikona: typeof Leaf;
  nazov: string;
  na: () => void;
  pocet: number;
}) {
  return (
    <button type="button" onClick={na} className="flex min-h-28 flex-col items-start justify-between rounded-2xl bg-white p-4 text-left ring-1 ring-stone-200">
      <Ikona className="h-7 w-7 text-emerald-700" />
      <span className="text-lg font-semibold leading-tight">
        {nazov}
        {pocet ? <span className="ml-2 text-emerald-700">{pocet}</span> : null}
      </span>
    </button>
  );
}

function StavMotohodin({
  nazov,
  hodnota,
  onChange,
}: {
  nazov: string;
  hodnota: number;
  onChange: (hodnota: number) => void;
}) {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
      <p className="font-semibold">{nazov}</p>
      <div className="mt-2 flex items-center justify-between">
        <button type="button" className="flex h-14 w-14 items-center justify-center rounded-2xl bg-stone-100" onClick={() => onChange(Math.max(0, hodnota - 0.5))}>
          <Minus />
        </button>
        <span className="text-2xl font-semibold">{hodnota.toLocaleString("sk-SK")} MH</span>
        <button type="button" className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white" onClick={() => onChange(hodnota + 0.5)}>
          <Plus />
        </button>
      </div>
    </div>
  );
}

function pripravOdchod(stav: Rozpracovane): Rozpracovane {
  const rozdelenie = { ...stav.rozdelenie };
  const mnozstva = { ...stav.mnozstva };
  for (const id of stav.cinnosti) {
    if (rozdelenie[id] == null) rozdelenie[id] = 0;
    const definicia = cinnosti.find((polozka) => polozka.id === id);
    if (definicia?.mnozstvo && mnozstva[id] == null) mnozstva[id] = definicia.mnozstvo.navrch;
  }
  return { ...stav, krok: "odchod", rozdelenie, mnozstva };
}

function rozdelRovnomerne(ids: string[], ciel: number) {
  const kvota = Math.floor(ciel / ids.length / 15) * 15;
  const rozdelenie: Record<string, number> = {};
  ids.forEach((id, index) => {
    rozdelenie[id] = index === ids.length - 1 ? ciel - kvota * (ids.length - 1) : kvota;
  });
  return rozdelenie;
}

function doplnZvysok(stav: Rozpracovane, id: string) {
  const ciel = cielMinut(stav);
  const ostatne = stav.cinnosti.reduce((suma, iny) => suma + (iny === id ? 0 : stav.rozdelenie[iny] ?? 0), 0);
  return {
    ...stav,
    rozdelenie: { ...stav.rozdelenie, [id]: Math.max(0, ciel - ostatne) },
  };
}
