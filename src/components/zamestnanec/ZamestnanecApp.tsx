"use client";

import {
  BrickWall,
  CalendarDays,
  CalendarOff,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Coffee,
  Flower2,
  ImagePlus,
  LayoutGrid,
  Leaf,
  MapPin,
  Minus,
  MoreHorizontal,
  Package,
  Plus,
  Receipt,
  Ruler,
  Scissors,
  Search,
  Sparkles,
  Tractor,
  Trash2,
  Trees,
  Truck,
  Users,
  Waves,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useEffect, useState } from "react";
import { DokladFormular } from "@/components/DokladFormular";
import { NahladFotky, Zvacsenina } from "@/components/NahladFotky";
import { Button } from "@/components/ui/button";
import {
  prazdneRozpracovane,
  useDemo,
  type KrokZamestnanca,
  type Rozpracovane,
} from "@/context/DemoProvider";
import { cinnosti, dniMesiaca, indexPondelok, jednotkyOdpadu, kategorijeMaterialu, menoLudi, nazovMesiaca, noveId, posunDen, ulozFotku, zakazka, zmensiFotku, zobrazAdresu } from "@/lib/data";
import { chybaZapisuZamestnanca, zapisDoHistorie } from "@/lib/data/pravidla";
import { cas, datum, denVTyzdniVelky, eur, minutyAkoText } from "@/lib/format";
import { ulohyCloveka } from "@/lib/planovanie";
import type { BlokPrace, CinnostDef, DennyZapis, FotkaZaznam, JednotkaOdpadu, PlanUloha } from "@/lib/types";
import { aktualnyMesiac, blokMinuty, casZMinut, dnes, hodinyZMinut, minutyCasu, terazZaokruhlene, trvanieMinuty, tyzdneVMesiaci } from "@/lib/vypocty";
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
  const cinnostiZapis = stav.bezRozpisu
    ? []
    : stav.cinnosti
        .filter((id) => (stav.rozdelenie[id] ?? 0) > 0)
        .map((id) => ({
          cinnostId: id,
          minuty: stav.rozdelenie[id] ?? 0,
          ...(cinnosti.find((polozka) => polozka.id === id)?.mnozstvo && (stav.mnozstva[id] ?? 0) > 0
            ? { mnozstvo: stav.mnozstva[id] }
            : {}),
          ...(id === "ine" && stav.vlastnyText ? { vlastnyNazov: stav.vlastnyText } : {}),
        }));
  const bezRozpisu = stav.bezRozpisu || cinnostiZapis.length === 0;
  return {
    zakazkaId: stav.zakazkaId ?? "",
    castId: stav.castId ?? "hlavna",
    cinnosti: cinnostiZapis,
    material: stav.material.filter((polozka) => polozka.mnozstvo > 0),
    stroje: stav.pouzitStroj ? [{ strojId: stav.strojId || "avant", mhOd: stav.mhOd, mhDo: stav.mhDo }] : [],
    odpad: stav.odpad.filter((polozka) => polozka.mnozstvo > 0),
    fotky: stav.fotky,
    specificke: stav.specificke.filter((polozka) => polozka.mnozstvo > 0),
    bezRozpisu,
    pracaMin: bezRozpisu ? cielMinut(stav) : undefined,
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
  const zakazky = demo.zakazky;
  const zamestnanci = demo.zamestnanci;
  const material = demo.material.filter((polozka) => !polozka.archivovana);
  const nastav = demo.nastavRozpracovane;
  const [hladanie, setHladanie] = useState("");
  const [hladanieMaterialu, setHladanieMaterialu] = useState("");
  const [volnoOd, setVolnoOd] = useState(() => posunDen(dnes(), 1));
  const [volnoDo, setVolnoDo] = useState(() => posunDen(dnes(), 1));
  const [typVolna, setTypVolna] = useState<"den" | "viac_dni" | "cast_dna">("den");
  const [casVolnaOd, setCasVolnaOd] = useState("12:00");
  const [casVolnaDo, setCasVolnaDo] = useState("16:00");
  const [dovodVolna, setDovodVolna] = useState("");
  const [mesiacKal, setMesiacKal] = useState(() => {
    const mesiac = aktualnyMesiac();
    return { rok: mesiac.rok, mesiac: mesiac.mesiac };
  });
  const [menu, setMenu] = useState(false);
  const [casTeraz, setCasTeraz] = useState(() => terazZaokruhlene());
  const [popisFotky, setPopisFotky] = useState("");
  const [navratDokladu, setNavratDokladu] = useState<KrokZamestnanca>("domov");
  const [jednotkyOdpad, setJednotkyOdpad] = useState<Record<string, JednotkaOdpadu>>({});
  const [zvacsena, setZvacsena] = useState<string | null>(null);
  const [zajtraOtvorene, setZajtraOtvorene] = useState(false);
  const [dalsiaUloha, setDalsiaUloha] = useState<{ uloha: PlanUloha; ludia: string[] } | null>(null);

  const ja = demo.pouzivatel;
  const jaId = ja?.id ?? "";
  const jaMeno = ja?.meno ?? "";
  const jaInic = demo.zamestnanci.find((osoba) => osoba.id === jaId)?.iniciály ?? "–";
  const aktivni = demo.zamestnanci.filter((osoba) => osoba.aktivny !== false);
  const dnesIso = dnes();
  const mojPlan = demo.teren.find((zaznam) => zaznam.plan && zaznam.ludia.includes(jaId) && (zaznam.datum ?? dnesIso) === dnesIso);
  const planDnes = ulohyCloveka(demo.plany.find((plan) => plan.datum === dnesIso), jaId);
  const planZajtra = ulohyCloveka(demo.plany.find((plan) => plan.datum === posunDen(dnesIso, 1)), jaId);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector("[data-dennik-scroll]")?.scrollTo(0, 0);
  }, [stav.krok]);

  useEffect(() => {
    const casovac = window.setInterval(() => setCasTeraz(terazZaokruhlene()), 15000);
    return () => window.clearInterval(casovac);
  }, []);

  function krok(dalsi: KrokZamestnanca) {
    nastav((aktual) => ({ ...aktual, krok: dalsi }));
  }

  function pripojKZapisu(popis: string, uprava: (zapis: DennyZapis) => DennyZapis) {
    const povodny = demo.zapisy.find((zapis) => zapis.id === stav.doplnaZapisId);
    if (!povodny) {
      krok("den");
      return;
    }
    const novy = zapisDoHistorie(uprava({ ...povodny, bloky: povodny.bloky.map((blok) => ({ ...blok })) }), jaMeno, popis);
    if (povodny.stav === "schvalene") {
      demo.ulozZiadost({
        id: `ziadost-${Date.now().toString(36)}`,
        zapisId: povodny.id,
        zamestnanecId: jaId,
        kedy: new Date().toISOString(),
        povodny,
        novy,
        stav: "caka",
      });
      demo.ukazToast("Deň je schválený. Žiadosť o zmenu čaká na majiteľa.");
    } else {
      demo.pridatZapis(novy);
      demo.ukazToast("Zápis je doplnený");
    }
    nastav((aktual) => ({ ...aktual, fotky: [], material: [], odpad: [], krok: "doplnenie" }));
  }

  function spatDomov() {
    nastav(prazdneRozpracovane());
  }

  function zacatUlohu(uloha: PlanUloha, ludia: string[], doplnit = false) {
    const teraz = terazZaokruhlene();
    const od = uloha.od ?? teraz;
    const doCasu = uloha.do ?? casZMinut(minutyCasu(od) + Math.max(15, uloha.trvanieMin));
    if (uloha.stav === "caka") demo.nastavUlohu(dnesIso, uloha.id, { stav: "prebieha" });
    nastav({
      ...prazdneRozpracovane(),
      krok: doplnit ? "ulohaHotovo" : "praca",
      datum: dnesIso,
      zakazkaId: uloha.zakazkaId,
      castId: "hlavna",
      ludia: ludia.filter((id) => id !== jaId),
      cinnosti: [...uloha.ukony],
      od,
      doCasu,
      aktualnyOd: od,
      aktualnyDo: doCasu,
      planUlohaId: uloha.id,
      poznamkaPlanu: uloha.poznamka,
      bezRozpisu: uloha.ukony.length === 0,
    });
  }

  function ukoncitDen() {
    nastav({ ...prazdneRozpracovane(), krok: "suhrnPlanu", datum: dnesIso });
  }

  function ulozSplnenuUlohu() {
    const minuty = Math.max(15, trvanieMinuty(stav.od, stav.doCasu, 0));
    const podiel = stav.cinnosti.length ? Math.max(15, Math.floor(minuty / stav.cinnosti.length / 15) * 15) : 0;
    const cinnostiZapis = stav.cinnosti.map((id, index) => ({
      cinnostId: id,
      minuty: index === stav.cinnosti.length - 1 ? Math.max(15, minuty - podiel * (stav.cinnosti.length - 1)) : podiel,
    }));
    const zapis: DennyZapis = {
      id: noveId("z"),
      datum: stav.datum,
      ludia: [jaId, ...stav.ludia.filter((id) => id !== jaId)],
      zapisal: jaId,
      stav: "rozpracovane",
      od: stav.od,
      do: stav.doCasu,
      prestavkaMin: 0,
      bloky: [{
        zakazkaId: stav.zakazkaId ?? "",
        castId: stav.castId ?? "hlavna",
        cinnosti: cinnostiZapis,
        material: [],
        stroje: [],
        odpad: stav.odpad.filter((polozka) => polozka.mnozstvo > 0),
        fotky: stav.fotky,
        specificke: [],
        bezRozpisu: cinnostiZapis.length === 0,
        pracaMin: cinnostiZapis.length === 0 ? minuty : undefined,
        cestaMin: 0,
        dovozMin: 0,
        nakladanieMin: 0,
        prestojMin: 0,
      }],
      historia: stav.poznamkaPlanu ? [{ id: noveId("h"), kedy: new Date().toISOString(), kto: jaMeno, popis: stav.poznamkaPlanu }] : [],
    };
    demo.pridatZapis(zapis);
    if (stav.planUlohaId) {
      demo.nastavUlohu(stav.datum, stav.planUlohaId, { stav: "hotovo", zapisId: zapis.id, od: stav.od, do: stav.doCasu });
    }
    const zostava = ulohyCloveka(demo.plany.find((plan) => plan.datum === stav.datum), jaId)
      .find((riadok) => riadok.uloha.id !== stav.planUlohaId && riadok.uloha.stav !== "hotovo");
    if (zostava) {
      setDalsiaUloha({ uloha: zostava.uloha, ludia: zostava.ludia });
      nastav({ ...prazdneRozpracovane(), krok: "dalsia" });
    } else {
      nastav(prazdneRozpracovane());
    }
  }

  return (
    <div className="flex min-h-full flex-col bg-[#eef6ef] text-[18px] text-stone-900">
      <AppLista />
      {stav.krok === "domov" && <Domov />}
      {stav.krok === "kde" && <Kde />}
      {stav.krok === "cast" && <VyberCasti />}
      {stav.krok === "kto" && <Kto />}
      {stav.krok === "odkedy" && <Odkedy />}
      {stav.krok === "praca" && <Praca />}
      {stav.krok === "cinnosti" && <VyberCinnosti />}
      {stav.krok === "material" && <VyberMaterial />}
      {stav.krok === "stroj" && <VyberStroj />}
      {stav.krok === "odpad" && <VyberOdpad />}
      {stav.krok === "fotka" && <PridatFotku />}
      {stav.krok === "doklad" && <PridatDoklad />}
      {stav.krok === "specificke" && <VyberSpecificke />}
      {stav.krok === "odchodCas" && <OdchodCas />}
      {stav.krok === "odchod" && <Odchod />}
      {stav.krok === "mnozstva" && <Mnozstva />}
      {stav.krok === "po" && <PoZakazke />}
      {stav.krok === "koniec" && <KoniecDna />}
      {stav.krok === "koniecCas" && <KoniecCas />}
      {stav.krok === "odoslane" && <Odoslane onDomov={spatDomov} />}
      {stav.krok === "mesiac" && <MojMesiac />}
      {stav.krok === "kalendar" && <MojKalendar />}
      {stav.krok === "den" && <DenKalendara />}
      {stav.krok === "doplnit" && <DoplnitDen />}
      {stav.krok === "volno" && <NahlasitVolno />}
      {stav.krok === "ulohaHotovo" && <UlohaHotovo />}
      {stav.krok === "dalsia" && <DalsiaUloha />}
      {stav.krok === "suhrnPlanu" && <SuhrnPlanu />}
      {stav.krok === "doplnenie" && <Doplnenie />}
      {stav.krok === "doplnenieCas" && <DoplnenieCas />}
      {stav.krok === "doplnenieUprava" && <DoplnenieUprava />}
      {zvacsena ? <Zvacsenina id={zvacsena} popis="Fotka zo zákazky" onZavri={() => setZvacsena(null)} /> : null}
    </div>
  );

  function AppLista() {
    return (
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-emerald-950/5 bg-[#eef6ef]/95 px-4 py-3 backdrop-blur">
        <div className="flex min-w-0 items-center gap-2.5">
          <img src="/brand/greenfactory-icon.png" alt="" className="h-9 w-9 shrink-0 object-contain" />
          <span className="min-w-0">
            <span className="block text-base font-semibold leading-tight text-emerald-950">Denník prác</span>
            <span className="block truncate text-xs text-stone-500">Green Factory</span>
          </span>
        </div>
        <div className="relative">
          <button type="button" onClick={() => setMenu((hodnota) => !hodnota)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-semibold text-white">
            {jaInic}
          </button>
          {menu ? (
            <div className="absolute right-0 top-12 z-20 w-52 rounded-2xl bg-white p-3 text-left shadow-lg ring-1 ring-stone-200">
              <p className="font-semibold">{jaMeno}</p>
              <button type="button" onClick={() => demo.odhlasit()} className="mt-2 w-full rounded-xl bg-stone-100 px-3 py-2 text-left text-base font-semibold">
                Odhlásiť sa
              </button>
            </div>
          ) : null}
        </div>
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

  function PlanZoznam({ nadpis, riadky, daSaZacat }: { nadpis: string; riadky: { ludia: string[]; uloha: PlanUloha }[]; daSaZacat: boolean }) {
    const stavText = { caka: "Čaká", prebieha: "Prebieha", hotovo: "Hotovo" } as const;
    return (
      <section className="mt-5">
        {nadpis ? <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">{nadpis}</p> : null}
        <div className="mt-2 space-y-2">
          {riadky.map(({ uloha, ludia }) => {
            const polozka = zakazka(uloha.zakazkaId);
            const kolegovia = ludia.filter((id) => id !== jaId);
            return (
              <article key={uloha.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-950/5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-xl font-semibold leading-tight">{polozka?.nazovKratky ?? polozka?.nazov}</h2>
                  <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", uloha.stav === "hotovo" ? "bg-emerald-100 text-emerald-800" : uloha.stav === "prebieha" ? "bg-orange-100 text-orange-800" : "bg-stone-100 text-stone-600")}>{stavText[uloha.stav]}</span>
                </div>
                <p className="mt-1 text-base text-stone-600">{uloha.od && uloha.do ? `${cas(uloha.od)} – ${cas(uloha.do)}` : minutyAkoText(uloha.trvanieMin)}</p>
                {polozka?.adresa ? (
                  <a href={`https://maps.google.com/?q=${encodeURIComponent(polozka.adresa)}`} target="_blank" rel="noreferrer" className="mt-1 flex items-start gap-2 text-base text-emerald-800">
                    <MapPin className="mt-1 h-4 w-4 shrink-0" />
                    {zobrazAdresu(polozka.adresa, demo.firma.region)}
                  </a>
                ) : null}
                {uloha.ukony.length ? <p className="mt-1 text-sm text-stone-600">{uloha.ukony.map((id) => demo.cinnosti.find((cinnost) => cinnost.id === id)?.nazov).filter(Boolean).join(", ")}</p> : null}
                {uloha.poznamka ? <p className="mt-1 text-sm text-stone-500">{uloha.poznamka}</p> : null}
                {kolegovia.length ? <p className="mt-1 text-sm text-stone-600">S tebou ide {menoLudi(kolegovia)}</p> : null}
                {daSaZacat && uloha.stav !== "hotovo" ? (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button onClick={() => zacatUlohu(uloha, ludia, false)}>{uloha.stav === "prebieha" ? "Pokračovať" : "Začať"}</Button>
                    <Button variant="outline" onClick={() => zacatUlohu(uloha, ludia, true)}>Doplniť</Button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  function UlohaHotovo() {
    const polozka = zakazka(stav.zakazkaId ?? "");
    const [inyOdpad, setInyOdpad] = useState(false);
    function mnozstvoOdpadu(id: string) {
      return stav.odpad.find((riadok) => riadok.odpadId === id)?.mnozstvo ?? 0;
    }
    function nastavOdpadId(id: string, jednotka: typeof demo.odpad[number]["jednotka"] | undefined, dalsie: number) {
      nastav((aktual) => {
        const bez = aktual.odpad.filter((riadok) => riadok.odpadId !== id);
        return {
          ...aktual,
          odpad: dalsie > 0 ? [...bez, { odpadId: id, mnozstvo: dalsie, ...(jednotka ? { jednotka } : {}) }] : bez,
        };
      });
    }
    const bio = mnozstvoOdpadu("bio");
    const ostatnyOdpad = demo.odpad.filter((polozka) => !polozka.archivovana && polozka.id !== "bio");
    return (
      <div className="px-4 py-5">
        <Spat na="praca" />
        <h1 className="text-3xl font-semibold">Hotovo</h1>
        <p className="mt-1 text-base text-stone-600">{polozka?.nazov}</p>
        <p className="mt-4 text-center text-3xl font-semibold">{cas(stav.od)} – {cas(stav.doCasu)}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, od: casZMinut(Math.max(5 * 60, minutyCasu(aktual.od) - 15)) }))}>Začiatok −15</Button>
          <Button variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, od: casZMinut(minutyCasu(aktual.od) + 15) }))}>Začiatok +15</Button>
          <Button variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, doCasu: casZMinut(Math.max(minutyCasu(aktual.od) + 15, minutyCasu(aktual.doCasu) - 15)) }))}>Koniec −15</Button>
          <Button variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, doCasu: casZMinut(minutyCasu(aktual.doCasu) + 15) }))}>Koniec +15</Button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {demo.cinnosti.filter((cinnost) => cinnost.id !== "ine").map((cinnost) => {
            const zapnute = stav.cinnosti.includes(cinnost.id);
            return (
              <button
                key={cinnost.id}
                type="button"
                onClick={() => nastav((aktual) => ({
                  ...aktual,
                  cinnosti: zapnute ? aktual.cinnosti.filter((id) => id !== cinnost.id) : [...aktual.cinnosti, cinnost.id],
                }))}
                className={cn("rounded-full px-3 py-1.5 text-sm font-semibold", zapnute ? "bg-emerald-700 text-white" : "bg-white ring-1 ring-stone-200")}
              >
                {cinnost.nazov}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-white px-3 py-2 ring-1 ring-stone-200">
          <span className="font-semibold">Odvoz bioodpadu</span>
          <span className="flex items-center gap-2">
            <button type="button" className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100" onClick={() => nastavOdpadId("bio", "m3", Math.max(0, bio - 1))}><Minus /></button>
            <span className="w-16 text-center text-sm font-semibold">{bio ? `${bio} m³` : "0"}</span>
            <button type="button" className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white" onClick={() => nastavOdpadId("bio", "m3", bio + 1)}><Plus /></button>
          </span>
        </div>
        <button type="button" className="mt-2 text-sm font-semibold text-emerald-800" onClick={() => setInyOdpad((hodnota) => !hodnota)}>
          {inyOdpad ? "Skryť iný odpad" : "Iný odpad"}
        </button>
        {inyOdpad ? (
          <div className="mt-2 space-y-2">
            {ostatnyOdpad.map((polozka) => {
              const mnozstvo = mnozstvoOdpadu(polozka.id);
              const jednotkaText = polozka.jednotka === "m3" ? "m³" : polozka.jednotka === "vlecka" ? "vl." : polozka.jednotka === "bigbag" ? "bb" : polozka.jednotka;
              return (
                <div key={polozka.id} className="flex items-center justify-between rounded-2xl bg-white px-3 py-2 ring-1 ring-stone-200">
                  <span className="font-semibold">{polozka.nazov}</span>
                  <span className="flex items-center gap-2">
                    <button type="button" className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100" onClick={() => nastavOdpadId(polozka.id, polozka.jednotka, Math.max(0, mnozstvo - 1))}><Minus /></button>
                    <span className="w-16 text-center text-sm font-semibold">{mnozstvo ? `${mnozstvo} ${jednotkaText}` : "0"}</span>
                    <button type="button" className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white" onClick={() => nastavOdpadId(polozka.id, polozka.jednotka, mnozstvo + 1)}><Plus /></button>
                  </span>
                </div>
              );
            })}
          </div>
        ) : null}
        <input value={stav.poznamkaPlanu} onChange={(event) => nastav((aktual) => ({ ...aktual, poznamkaPlanu: event.target.value }))} placeholder="Poznámka" className="mt-3 h-14 w-full rounded-2xl bg-white px-4 ring-1 ring-stone-200 outline-none" />
        <label className="mt-3 flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-white font-semibold ring-1 ring-stone-200">
          <Camera className="h-5 w-5" /> Pridať fotku
          <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(event) => void pridajFotky(event.target.files)} />
        </label>
        <Button size="xl" className="mt-5 w-full" onClick={ulozSplnenuUlohu}>Uložiť a ďalej</Button>
      </div>
    );
  }

  function SuhrnPlanu() {
    const moje = demo.zapisy.filter((zapis) => zapis.datum === dnesIso && (zapis.zapisal === jaId || zapis.ludia.includes(jaId)));
    return (
      <div className="px-4 py-5">
        <Spat na="domov" />
        <h1 className="text-3xl font-semibold">Súhrn dňa</h1>
        <div className="mt-4 space-y-2">
          {moje.map((zapis) => (
            <article key={zapis.id} className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
              <p className="font-semibold">{zapis.bloky.map((blok) => zakazka(blok.zakazkaId)?.nazovKratky).filter(Boolean).join(", ")}</p>
              <p className="text-sm text-stone-600">{cas(zapis.od)}{zapis.do ? ` – ${cas(zapis.do)}` : ""}</p>
            </article>
          ))}
          {!moje.length ? <p className="text-stone-600">Dnes ešte nie je zapísaná úloha.</p> : null}
        </div>
        <Button
          size="xl"
          className="mt-5 w-full"
          disabled={!moje.some((zapis) => zapis.stav === "rozpracovane")}
          onClick={() => {
            for (const zapis of moje.filter((polozka) => polozka.stav === "rozpracovane")) {
              demo.pridatZapis({ ...zapis, stav: "na_kontrolu" });
            }
            nastav({ ...prazdneRozpracovane(), krok: "odoslane" });
          }}
        >
          Odoslať na kontrolu
        </Button>
      </div>
    );
  }

  function DalsiaUloha() {
    if (!dalsiaUloha) return null;
    const polozka = zakazka(dalsiaUloha.uloha.zakazkaId);
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <h1 className="text-3xl font-semibold">Ďalej: {polozka?.nazovKratky}</h1>
        <p className="mt-2 text-lg text-stone-600">{dalsiaUloha.uloha.od && dalsiaUloha.uloha.do ? `${cas(dalsiaUloha.uloha.od)} – ${cas(dalsiaUloha.uloha.do)}` : minutyAkoText(dalsiaUloha.uloha.trvanieMin)}</p>
        <Button size="xl" className="mt-8 w-full" onClick={() => zacatUlohu(dalsiaUloha.uloha, dalsiaUloha.ludia, false)}>Začať</Button>
        <Button size="lg" variant="outline" className="mt-2 w-full" onClick={spatDomov}>Späť na plán</Button>
      </div>
    );
  }

  function Domov() {
    const plan = mojPlan ? zakazka(mojPlan.zakazkaId) : undefined;
    const odoslany = demo.zapisy.find((zapis) => zapis.datum === dnesIso && zapis.zapisal === jaId && zapis.do);
    const maZakazky = zakazky.some((polozka) => polozka.stav !== "hotovo");
    const hodina = new Date().getHours();
    const pozdrav = hodina < 11 ? "Dobré ráno" : hodina < 18 ? "Dobrý deň" : "Dobrý večer";
    return (
      <div className="flex flex-1 flex-col px-4 py-5">
        <p className="text-base text-stone-500">{denVTyzdniVelky(dnesIso)} {datum(dnesIso)}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{pozdrav}, {jaMeno.split(" ")[0]} 👋</h1>
        <button
          type="button"
          onClick={() => demo.setOffline(!demo.offline)}
          className="mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-stone-600 ring-1 ring-stone-200"
        >
          {demo.offline ? <WifiOff className="h-4 w-4" /> : <Wifi className="h-4 w-4" />}
          {demo.offline ? "Bez signálu – uloží sa a odošle neskôr" : "Signál je v poriadku"}
        </button>
        {!maZakazky ? (
          <section className="mt-5 rounded-2xl bg-white p-4 ring-1 ring-emerald-950/5">
            <p className="text-lg font-semibold">Zatiaľ nemáš žiadne zákazky. Administrátor ich pridá.</p>
          </section>
        ) : planDnes.length ? (
          <PlanZoznam nadpis="Plán na dnes" riadky={planDnes} daSaZacat />
        ) : odoslany ? (
          <section className="mt-5 rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
            <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Dnes je odoslané</p>
            <h2 className="mt-1 text-2xl font-semibold leading-tight">Majiteľ to skontroluje</h2>
            <p className="mt-2 text-base text-stone-600">
              {zakazka(odoslany.bloky[0]?.zakazkaId)?.nazovKratky}
              {odoslany.do ? ` · ${cas(odoslany.od)}–${cas(odoslany.do)}` : ""}
            </p>
          </section>
        ) : plan ? (
          <section className="mt-5 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-950/5">
            <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Dnes máš naplánované</p>
            <h2 className="mt-1 text-2xl font-semibold leading-tight">{plan.nazov}</h2>
            <p className="mt-2 flex items-start gap-2 text-base text-stone-600">
              <MapPin className="mt-1 h-4 w-4 shrink-0" />
              {zobrazAdresu(plan.adresa, demo.firma.region)}
            </p>
            {mojPlan && mojPlan.ludia.some((id) => id !== jaId) ? (
              <p className="mt-2 flex items-center gap-2 text-base text-stone-600">
                <Users className="h-4 w-4" />
                S tebou ide {menoLudi(mojPlan.ludia.filter((id) => id !== jaId))}
              </p>
            ) : null}
          </section>
        ) : null}
        {planZajtra.length ? (
          <section className="mt-3 rounded-2xl bg-white ring-1 ring-stone-200">
            <button type="button" onClick={() => setZajtraOtvorene((hodnota) => !hodnota)} className="flex w-full items-center justify-between px-4 py-3 text-left font-semibold">
              Zajtra
              <span className="text-sm text-stone-500">{planZajtra.length}</span>
            </button>
            {zajtraOtvorene ? <div className="space-y-2 px-3 pb-3"><PlanZoznam nadpis="" riadky={planZajtra} daSaZacat={false} /></div> : null}
          </section>
        ) : null}
        {planDnes.some((riadok) => riadok.uloha.stav === "hotovo") ? (
          <Button size="lg" variant="outline" className="mt-3 w-full" onClick={ukoncitDen}>Ukončiť deň</Button>
        ) : null}
        {maZakazky ? (
          <Button size="xl" className="mt-5 w-full" variant={odoslany ? "outline" : "default"} onClick={() => krok("kde")}>
            {odoslany ? "Začať ďalšiu zákazku" : "Začať prácu"}
          </Button>
        ) : null}
        <div className="mt-3 grid gap-2">
          <Button variant="outline" size="lg" className="w-full" onClick={() => krok("kalendar")}>Môj kalendár</Button>
          <Button variant="outline" size="lg" className="w-full" onClick={() => krok("mesiac")}>Môj mesiac</Button>
          <Button variant="outline" size="lg" className="w-full" onClick={() => { setNavratDokladu("domov"); krok("doklad"); }}>Pridať doklad</Button>
          <Button variant="outline" size="lg" className="w-full" onClick={() => krok("volno")}>Nahlásiť voľno</Button>
        </div>
        <Naposledy />
      </div>
    );
  }

  function Naposledy() {
    const videne = new Set<string>();
    const posledne = demo.zapisy
      .filter((zapis) => zapis.ludia.includes(jaId))
      .slice()
      .sort((a, b) => b.datum.localeCompare(a.datum) || b.od.localeCompare(a.od))
      .flatMap((zapis) => zapis.bloky.map((blok) => ({ zapis, blok })))
      .filter(({ blok }) => {
        if (videne.has(blok.zakazkaId)) return false;
        videne.add(blok.zakazkaId);
        return true;
      })
      .slice(0, 3);
    if (!posledne.length) return null;
    return (
      <section className="mt-6">
        <h2 className="text-lg font-semibold">Naposledy</h2>
        <div className="mt-2 grid gap-2">
          {posledne.map(({ zapis, blok }) => (
            <div key={blok.zakazkaId} className="flex items-center justify-between gap-2 rounded-2xl bg-white px-3 py-3 ring-1 ring-stone-200">
              <div>
                <p className="font-semibold leading-tight">{zakazka(blok.zakazkaId)?.nazovKratky}</p>
                <p className="text-sm text-stone-500">{datum(zapis.datum)}</p>
              </div>
              <Button
                size="sm"
                onClick={() =>
                  nastav({
                    ...prazdneRozpracovane(),
                    krok: "odkedy",
                    datum: dnesIso,
                    zakazkaId: blok.zakazkaId,
                    castId: blok.castId ?? "hlavna",
                    ludia: zapis.ludia.filter((id) => id !== jaId),
                  })
                }
              >
                Pokračovať
              </Button>
            </div>
          ))}
        </div>
      </section>
    );
  }

  function Kde() {
    const zoznam = zakazky.filter((polozka) => {
      if (polozka.stav === "hotovo") return false;
      const text = `${polozka.nazov} ${polozka.zakaznik} ${polozka.adresa}`.toLowerCase();
      return text.includes(hladanie.toLowerCase());
    });
    const planovana = zoznam.find((polozka) => polozka.id === mojPlan?.zakazkaId);
    const ostatne = zoznam.filter((polozka) => polozka.id !== mojPlan?.zakazkaId);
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
          {!karty.length ? <p className="text-base text-stone-600">Zatiaľ nemáš žiadne zákazky. Administrátor ich pridá.</p> : null}
          {karty.map((polozka) => {
            const plan = polozka.id === mojPlan?.zakazkaId;
            const vybrata = stav.zakazkaId === polozka.id;
            return (
              <button
                key={polozka.id}
                type="button"
                onClick={() =>
                  nastav((aktual) => ({
                    ...aktual,
                    zakazkaId: polozka.id,
                    castId: polozka.casti[0]?.id ?? "hlavna",
                    krok: polozka.casti.length > 1 ? "cast" : "kto",
                  }))
                }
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

  function VyberCasti() {
    const polozka = zakazka(stav.zakazkaId ?? "");
    const casti = polozka?.casti ?? [];
    return (
      <div className="px-4 py-5">
        <Spat na="kde" />
        <h1 className="text-3xl font-semibold">Ktorá časť?</h1>
        <p className="mt-2 text-base text-stone-600">{polozka?.nazovKratky}</p>
        <div className="mt-4 grid gap-3">
          {casti.map((cast) => (
            <button
              key={cast.id}
              type="button"
              onClick={() => nastav((aktual) => ({ ...aktual, castId: cast.id, krok: "kto" }))}
              className={cn(
                "min-h-16 rounded-2xl bg-white px-4 text-left text-lg font-semibold ring-1",
                stav.castId === cast.id ? "ring-2 ring-emerald-600" : "ring-stone-200",
              )}
            >
              {cast.nazov}
            </button>
          ))}
        </div>
      </div>
    );
  }

  function Kto() {
    const kolegovia = aktivni.filter((osoba) => osoba.id !== jaId);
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
              const od = aktual.od;
              const teraz = terazZaokruhlene();
              const doCasu = prvy
                ? minutyCasu(od) < minutyCasu(teraz)
                  ? teraz
                  : posun(od, 15)
                : minutyCasu(aktual.doCasu) > minutyCasu(od)
                  ? aktual.doCasu
                  : posun(od, 60);
              demo.nastavTeren({
                zakazkaId: aktual.zakazkaId ?? mojPlan?.zakazkaId ?? "",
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
    const koniecBehu = minutyCasu(casTeraz) > minutyCasu(stav.od) ? casTeraz : stav.od;
    const trvanie = Math.max(0, trvanieMinuty(stav.od, koniecBehu, 0));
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
        <div className="mt-5 grid grid-cols-2 gap-3">
          <VelkaVolba ikona={Scissors} nazov="Čo robíte?" na={() => krok("cinnosti")} pocet={stav.cinnosti.length} />
          <VelkaVolba ikona={Package} nazov="Materiál" na={() => krok("material")} pocet={stav.material.filter((p) => p.mnozstvo > 0).length} />
          <VelkaVolba ikona={Tractor} nazov="Stroj" na={() => krok("stroj")} pocet={stav.pouzitStroj ? 1 : 0} />
          <VelkaVolba ikona={Trash2} nazov="Odvoz odpadu" na={() => krok("odpad")} pocet={stav.odpad.filter((p) => p.mnozstvo > 0).length} />
          <VelkaVolba ikona={Camera} nazov="Pridať fotku" na={() => krok("fotka")} pocet={stav.fotky.length} />
          <VelkaVolba ikona={Receipt} nazov="Pridať doklad" na={() => { setNavratDokladu("praca"); krok("doklad"); }} pocet={0} />
          <VelkaVolba ikona={Ruler} nazov="Špecifické práce" na={() => krok("specificke")} pocet={stav.specificke.filter((p) => p.mnozstvo > 0).length} />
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
          onClick={() => {
            if (stav.planUlohaId) {
              nastav((aktual) => ({ ...aktual, krok: "ulohaHotovo" }));
              return;
            }
            nastav((aktual) => {
              const navrh = Math.max(minutyCasu(aktual.od) + 15, minutyCasu(terazZaokruhlene()));
              const doCasu = casZMinut(navrh);
              return { ...aktual, doCasu, aktualnyDo: terazZaokruhlene(), krok: "odchodCas" };
            });
          }}
        >
          {stav.planUlohaId ? "Hotovo" : "Odchádzame zo zákazky"}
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
    const text = hladanieMaterialu.trim().toLowerCase();
    const filtrovane = material.filter((polozka) => polozka.nazov.toLowerCase().includes(text));
    return (
      <div className="px-4 py-5">
        <Spat na={stav.doplnaZapisId ? "doplnenie" : "praca"} />
        <h1 className="text-3xl font-semibold">Materiál</h1>
        <label className="mt-4 flex items-center gap-2 rounded-2xl bg-white px-3 ring-1 ring-stone-200">
          <Search className="h-5 w-5 text-stone-400" />
          <input
            value={hladanieMaterialu}
            onChange={(event) => setHladanieMaterialu(event.target.value)}
            placeholder="Hľadať v knižnici"
            className="h-14 w-full bg-transparent text-[18px] outline-none"
          />
        </label>
        <div className="mt-4 space-y-5">
          {kategorijeMaterialu.map((kategoria) => {
            const polozky = filtrovane.filter((polozka) => polozka.kategoria === kategoria.id);
            if (!polozky.length) return null;
            return (
              <section key={kategoria.id}>
                <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">{kategoria.nazov}</h2>
                <div className="mt-2 space-y-2">
                  {polozky.map((polozka) => (
                    <RiadokMaterialu key={polozka.id} id={polozka.id} nazov={polozka.nazov} jednotka={polozka.jednotka} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
        <Button size="xl" className="mt-5 w-full" onClick={() => {
          if (!stav.doplnaZapisId) {
            krok("praca");
            return;
          }
          pripojKZapisu("Pridal materiál", (zapis) => ({
            ...zapis,
            bloky: zapis.bloky.map((blok, index) => index === 0
              ? { ...blok, material: [...blok.material, ...stav.material.filter((polozka) => polozka.mnozstvo > 0)] }
              : blok),
          }));
        }}>Hotovo</Button>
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
          <p className="mt-4 text-base text-stone-600">Činnosti sú nepovinné. Hodiny sa uložia aj bez rozpisu.</p>
        ) : null}
        <Button
          size="xl"
          variant="outline"
          className="mt-5 w-full border-2 border-emerald-700 text-emerald-900"
          onClick={() => nastav((aktual) => ({ ...aktual, bezRozpisu: true, cinnosti: [], krok: "po" }))}
        >
          Preskočiť
        </Button>
        <Button size="xl" className="mt-3 w-full" disabled={!sedi} onClick={() => pokracujZOdchodu()}>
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
        <Button
          size="xl"
          variant="outline"
          className="mt-5 w-full border-2 border-emerald-700 text-emerald-900"
          onClick={() => nastav((aktual) => ({ ...aktual, mnozstva: {}, krok: "po" }))}
        >
          Preskočiť
        </Button>
        <Button size="xl" className="mt-3 w-full" onClick={() => krok("po")}>Potvrdiť</Button>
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
          {pouzite.map((blok, index) => {
            const cast = zakazka(blok.zakazkaId)?.casti.find((polozka) => polozka.id === (blok.castId ?? "hlavna"))?.nazov;
            const nazvy = blok.cinnosti.map((cinnost) => cinnost.vlastnyNazov || cinnosti.find((polozka) => polozka.id === cinnost.cinnostId)?.nazov).filter(Boolean);
            return (
            <li key={`${blok.zakazkaId}-${index}`}>
              <p className="font-semibold">{zakazka(blok.zakazkaId)?.nazovKratky}{cast ? ` · ${cast}` : ""}</p>
              <p className="text-base text-stone-600">{nazvy.length ? nazvy.join(", ") : "Práca"} · {minutyAkoText(blokMinuty(blok))}</p>
              {blok.material.length ? <p className="text-base text-stone-600">Materiál: {blok.material.map((polozka) => {
                const katalog = demo.material.find((riadok) => riadok.id === polozka.polozkaId);
                return `${katalog?.nazov ?? "Materiál"} ${polozka.mnozstvo} ${katalog?.jednotka ?? ""}`;
              }).join(", ")}</p> : null}
              {(blok.odpad ?? []).length ? <p className="text-base text-stone-600">Odvoz: {(blok.odpad ?? []).map((polozka) => textOdpadu(polozka.odpadId, polozka.mnozstvo, polozka.jednotka, demo.odpad)).join(", ")}</p> : null}
              {blok.stroje.length ? <p className="text-base text-stone-600">Stroje: {blok.stroje.map((stroj) => `${demo.stroje.find((riadok) => riadok.id === stroj.strojId)?.nazov ?? "Stroj"} ${stroj.mhDo - stroj.mhOd} MH`).join(", ")}</p> : null}
              {(blok.specificke ?? []).length ? <p className="text-base text-stone-600">Špecifické: {(blok.specificke ?? []).map((polozka) => `${demo.specificke.find((riadok) => riadok.id === polozka.pracaId)?.nazov ?? "Práca"} ${polozka.mnozstvo}`).join(", ")}</p> : null}
              {(blok.fotky ?? []).length ? (
                <div className="mt-2 flex gap-2">
                  {blok.fotky?.map((fotka) => (
                    <button key={fotka.id} type="button" onClick={() => setZvacsena(fotka.id)}>
                      <NahladFotky id={fotka.id} alt={fotka.popis || "Fotka"} className="h-16 w-16 rounded-lg object-cover" />
                    </button>
                  ))}
                </div>
              ) : null}
            </li>
            );
          })}
          {demo.doklady.filter((doklad) => doklad.datum === stav.datum && pouzite.some((blok) => doklad.rozdelenie.some((podiel) => podiel.zakazkaId === blok.zakazkaId))).map((doklad) => (
            <li key={doklad.id}>
              <p className="font-semibold">Doklad {doklad.obchod || ""} {doklad.suma == null ? "" : eur(doklad.suma)}</p>
              {doklad.fotkaId ? (
                <button type="button" className="mt-2" onClick={() => setZvacsena(doklad.fotkaId)}>
                  <NahladFotky id={doklad.fotkaId} alt="Doklad" className="h-16 w-16 rounded-lg object-cover" />
                </button>
              ) : null}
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
        <p className="mt-4 text-base text-stone-600">Partia: {jaMeno}{stav.ludia.length ? `, ${menoLudi(stav.ludia)}` : ""}</p>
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
    const ludia = [jaId, ...stav.ludia.filter((id) => id !== jaId)];
    const zaklad = {
      id: stav.doplnaZapisId ?? `z-${stav.datum}-${jaId}-${Date.now().toString(36)}`,
      datum: stav.datum,
      ludia,
      zapisal: jaId,
      stav: "na_kontrolu" as const,
      od,
      do: stav.doCasu,
      prestavkaMin: prestavka,
      bloky,
    };
    const povodny = stav.doplnaZapisId ? demo.zapisy.find((zapis) => zapis.id === stav.doplnaZapisId) : undefined;
    const novy = zapisDoHistorie(
      povodny
        ? { ...povodny, ...zaklad, id: povodny.id, stav: povodny.stav, bloky: [...povodny.bloky, ...bloky], historia: povodny.historia }
        : zaklad,
      jaMeno,
      povodny ? "Doplnil zápis" : "Odoslal zápis",
    );
    const chyba = chybaZapisuZamestnanca(
      novy,
      demo.zapisy.filter((zapis) => zapis.id !== novy.id),
      demo.nastavenia.maxDniSpat,
      (id) => zakazka(id)?.nazovKratky ?? id,
    );
    if (chyba) {
      demo.ukazToast(chyba);
      return;
    }
    if (povodny?.stav === "schvalene") {
      demo.ulozZiadost({
        id: `ziadost-${Date.now().toString(36)}`,
        zapisId: povodny.id,
        zamestnanecId: jaId,
        kedy: new Date().toISOString(),
        povodny,
        novy,
        stav: "caka",
      });
      demo.ukazToast("Deň je schválený. Žiadosť o zmenu čaká na majiteľa.");
    } else {
      demo.pridatZapis(novy);
      demo.ukazToast("Zápis je odoslaný");
    }
    if (stav.datum === dnesIso) demo.nastavTeren("hotovo");
    nastav((aktual) => ({ ...aktual, krok: "odoslane" }));
  }

  function MojMesiac() {
    const mesiac = aktualnyMesiac();
    const moje = demo.zapisy.filter((zapis) => zapis.ludia.includes(jaId) && zapis.datum >= mesiac.od && zapis.datum <= dnesIso && zapis.do);
    const tyzdne = tyzdneVMesiaci(mesiac.rok, mesiac.mesiac).filter((tyzden) => tyzden.od <= dnesIso);
    const chybaDen = dniMesiaca(mesiac.rok, mesiac.mesiac).find((den) => den <= dnesIso && denVTyzdniVelky(den) !== "Sobota" && denVTyzdniVelky(den) !== "Nedeľa" && !demo.zapisy.some((zapis) => zapis.datum === den && zapis.ludia.includes(jaId) && zapis.do));
    return (
      <div className="px-4 py-5">
        <Spat na="domov" />
        <h1 className="text-3xl font-semibold">Môj mesiac</h1>
        <p className="mt-1 text-base text-stone-500">{nazovMesiaca(mesiac.rok, mesiac.mesiac)}</p>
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
        {chybaDen ? (
          <div className="mt-4 rounded-2xl bg-orange-50 p-4 text-orange-950 ring-1 ring-orange-200">
            <p className="font-semibold">Chýba ti zápis za {denVTyzdniVelky(chybaDen).toLowerCase()} {datum(chybaDen)}.</p>
            <Button className="mt-3 w-full" size="lg" onClick={() => krok("doplnit")}>Doplniť</Button>
          </div>
        ) : null}
      </div>
    );
  }

  function DoplnitDen() {
    const dni = Array.from({ length: demo.nastavenia.maxDniSpat + 1 }, (_, index) => posunDen(dnesIso, -index))
      .filter((den) => !demo.zapisy.some((zapis) => zapis.datum === den && zapis.ludia.includes(jaId) && zapis.do));
    return (
      <div className="px-4 py-5">
        <Spat na="domov" />
        <h1 className="text-3xl font-semibold">Doplniť iný deň</h1>
        <p className="mt-2 text-base text-stone-600">Najviac {demo.nastavenia.maxDniSpat} dní dozadu.</p>
        <div className="mt-4 grid gap-2">
          {dni.length ? dni.map((den) => (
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
            </button>
          )) : <p className="text-base text-stone-500">V tomto rozsahu nemáš žiadny deň bez zápisu.</p>}
        </div>
      </div>
    );
  }

  function VyberOdpad() {
    const zoznam = demo.odpad.filter((polozka) => !polozka.archivovana);
    function nastavMnozstvo(id: string, dalsie: number, jednotka: JednotkaOdpadu) {
      nastav((aktual) => {
        const bez = aktual.odpad.filter((polozka) => polozka.odpadId !== id);
        const hodnota = Math.max(0, Math.round(dalsie * 10) / 10);
        return { ...aktual, odpad: hodnota > 0 ? [...bez, { odpadId: id, mnozstvo: hodnota, jednotka }] : bez };
      });
    }
    return (
      <div className="px-4 py-5">
        <Spat na={stav.doplnaZapisId ? "doplnenie" : "praca"} />
        <h1 className="text-3xl font-semibold">Odvoz odpadu</h1>
        <div className="mt-4 space-y-2">
          {zoznam.map((polozka) => {
            const riadok = stav.odpad.find((zaznam) => zaznam.odpadId === polozka.id);
            const mnozstvo = riadok?.mnozstvo ?? 0;
            const jednotkaId = riadok?.jednotka ?? jednotkyOdpad[polozka.id] ?? polozka.jednotka;
            const jednotka = jednotkyOdpadu.find((zaznam) => zaznam.id === jednotkaId)?.nazov ?? jednotkaId;
            const krokMnozstva = jednotkaId === "t" ? 0.5 : 1;
            return (
              <div key={polozka.id} className="flex min-h-14 flex-wrap items-center gap-2 rounded-2xl bg-white px-3 py-2 ring-1 ring-stone-200">
                <span className="min-w-28 flex-1 font-semibold leading-tight">{polozka.nazov}</span>
                <select
                  value={jednotkaId}
                  onChange={(event) => {
                    const dalsia = event.target.value as JednotkaOdpadu;
                    setJednotkyOdpad((aktual) => ({ ...aktual, [polozka.id]: dalsia }));
                    if (mnozstvo > 0) nastavMnozstvo(polozka.id, mnozstvo, dalsia);
                  }}
                  className="h-11 rounded-xl bg-stone-50 px-2 text-sm ring-1 ring-stone-200"
                >
                  {jednotkyOdpadu.map((moznost) => <option key={moznost.id} value={moznost.id}>{moznost.nazov}</option>)}
                </select>
                <button type="button" aria-label="Menej" className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100" onClick={() => nastavMnozstvo(polozka.id, mnozstvo - krokMnozstva, jednotkaId)}><Minus /></button>
                <span className="w-24 text-center text-sm font-semibold">{mnozstvo.toLocaleString("sk-SK")} {jednotka}</span>
                <button type="button" aria-label="Viac" className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white" onClick={() => nastavMnozstvo(polozka.id, mnozstvo + krokMnozstva, jednotkaId)}><Plus /></button>
              </div>
            );
          })}
        </div>
        <Button size="xl" className="mt-5 w-full" onClick={() => {
          if (!stav.doplnaZapisId) {
            krok("praca");
            return;
          }
          pripojKZapisu("Pridal odvoz odpadu", (zapis) => ({
            ...zapis,
            bloky: zapis.bloky.map((blok, index) => index === 0
              ? { ...blok, odpad: [...(blok.odpad ?? []), ...stav.odpad.filter((polozka) => polozka.mnozstvo > 0)] }
              : blok),
          }));
        }}>Hotovo</Button>
      </div>
    );
  }

  async function pridajFotky(subory: FileList | null) {
    if (!subory?.length) return;
    const nove: FotkaZaznam[] = [];
    for (const subor of subory) {
      const id = noveId("foto");
      const jpeg = await zmensiFotku(subor);
      await ulozFotku(id, jpeg);
      nove.push({ id, popis: popisFotky, vytvorena: new Date().toISOString() });
    }
    nastav((aktual) => ({ ...aktual, fotky: [...aktual.fotky, ...nove] }));
    setPopisFotky("");
  }

  function PridatFotku() {
    return (
      <div className="px-4 py-5">
        <Spat na={stav.doplnaZapisId ? "doplnenie" : "praca"} />
        <h1 className="text-3xl font-semibold">Pridať fotku</h1>
        <input
          value={popisFotky}
          onChange={(event) => setPopisFotky(event.target.value)}
          placeholder="hotový záhon pri vchode"
          className="mt-4 h-14 w-full rounded-2xl bg-white px-4 ring-1 ring-stone-200 outline-none"
        />
        <div className="mt-3 grid gap-2">
          <label className="flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-emerald-600 font-semibold text-white">
            <Camera className="h-5 w-5" /> Odfotiť
            <input type="file" accept="image/*" capture="environment" multiple className="sr-only" onChange={(event) => void pridajFotky(event.target.files)} />
          </label>
          <label className="flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-white font-semibold ring-1 ring-stone-200">
            <ImagePlus className="h-5 w-5" /> Vybrať z galérie
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(event) => void pridajFotky(event.target.files)} />
          </label>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {stav.fotky.map((fotka) => (
            <NahladFotky key={fotka.id} id={fotka.id} alt={fotka.popis || "Fotka zo zákazky"} className="aspect-square w-full rounded-xl object-cover" />
          ))}
        </div>
        <Button size="xl" className="mt-5 w-full" onClick={() => {
          if (!stav.doplnaZapisId) {
            krok("praca");
            return;
          }
          pripojKZapisu("Pridal fotku", (zapis) => ({
            ...zapis,
            bloky: zapis.bloky.map((blok, index) => index === 0
              ? { ...blok, fotky: [...(blok.fotky ?? []), ...stav.fotky] }
              : blok),
          }));
        }}>Hotovo</Button>
      </div>
    );
  }

  function PridatDoklad() {
    return (
      <div className="px-4 py-5">
        <DokladFormular
          kto={jaId}
          predvolenaZakazkaId={stav.zakazkaId}
          predvolenaCastId={stav.castId}
          onZrusit={() => krok(navratDokladu)}
          onHotovo={(doklad) => {
            demo.ulozDoklad(doklad);
            demo.ukazToast(doklad.stav === "caka_na_precitanie" ? "Doklad čaká na prečítanie" : "Doklad je uložený");
            krok(navratDokladu);
          }}
        />
      </div>
    );
  }

  function VyberSpecificke() {
    const zoznam = demo.specificke.filter((polozka) => !polozka.archivovana);
    function nastavMnozstvo(id: string, dalsie: number) {
      nastav((aktual) => {
        const bez = aktual.specificke.filter((polozka) => polozka.pracaId !== id);
        const hodnota = Math.max(0, dalsie);
        return { ...aktual, specificke: hodnota > 0 ? [...bez, { pracaId: id, mnozstvo: hodnota }] : bez };
      });
    }
    return (
      <div className="px-4 py-5">
        <Spat na="praca" />
        <h1 className="text-3xl font-semibold">Špecifické práce</h1>
        <p className="mt-2 text-base text-stone-600">Nepovinné. Účtujú sa inak než hodinou.</p>
        <div className="mt-4 space-y-2">
          {zoznam.map((polozka) => {
            const mnozstvo = stav.specificke.find((riadok) => riadok.pracaId === polozka.id)?.mnozstvo ?? 0;
            return (
              <div key={polozka.id} className="flex min-h-14 items-center gap-2 rounded-2xl bg-white px-3 ring-1 ring-stone-200">
                <span className="flex-1 font-semibold leading-tight">{polozka.nazov}</span>
                <button type="button" className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100" onClick={() => nastavMnozstvo(polozka.id, mnozstvo - 1)}><Minus /></button>
                <span className="w-16 text-center text-sm font-semibold">{mnozstvo ? `${mnozstvo} ${polozka.jednotka}` : polozka.jednotka}</span>
                <button type="button" className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white" onClick={() => nastavMnozstvo(polozka.id, mnozstvo + 1)}><Plus /></button>
              </div>
            );
          })}
        </div>
        <Button size="xl" className="mt-5 w-full" onClick={() => krok("praca")}>Hotovo</Button>
      </div>
    );
  }

  function posunMesiac(smer: number) {
    setMesiacKal((aktual) => {
      const datumMesiaca = new Date(Date.UTC(aktual.rok, aktual.mesiac - 1 + smer, 1));
      return { rok: datumMesiaca.getUTCFullYear(), mesiac: datumMesiaca.getUTCMonth() + 1 };
    });
  }

  function MojKalendar() {
    const dni = dniMesiaca(mesiacKal.rok, mesiacKal.mesiac);
    const prazdne = indexPondelok(dni[0] ?? `${mesiacKal.rok}-01-01`);
    const moje = demo.zapisy.filter((zapis) => zapis.ludia.includes(jaId));
    return (
      <div className="px-4 py-5">
        <Spat na="domov" />
        <div className="flex items-center justify-between gap-2">
          <button type="button" aria-label="Predchádzajúci mesiac" onClick={() => posunMesiac(-1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-white ring-1 ring-stone-200"><ChevronLeft /></button>
          <h1 className="text-2xl font-semibold">{nazovMesiaca(mesiacKal.rok, mesiacKal.mesiac)}</h1>
          <button type="button" aria-label="Ďalší mesiac" onClick={() => posunMesiac(1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-white ring-1 ring-stone-200"><ChevronRight /></button>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs font-semibold text-stone-400">
          {["Po", "Ut", "St", "Št", "Pi", "So", "Ne"].map((nazov) => <div key={nazov}>{nazov}</div>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: prazdne }, (_, index) => <div key={`p-${index}`} />)}
          {dni.map((den) => {
            const zakazkyDna = [...new Set(moje.filter((zapis) => zapis.datum === den).flatMap((zapis) => zapis.bloky.map((blok) => blok.zakazkaId)))];
            const jeDnes = den === dnesIso;
            return (
              <button
                key={den}
                type="button"
                onClick={() => nastav((aktual) => ({ ...aktual, denKalendara: den, krok: "den" }))}
                className={cn("flex min-h-14 flex-col items-center rounded-xl py-1 text-sm text-emerald-950", jeDnes ? "dnes-pozadie font-semibold ring-1 ring-emerald-800" : "bg-white ring-1 ring-stone-200")}
              >
                {Number(den.slice(8))}
                <span className="mt-1 flex gap-0.5">
                  {zakazkyDna.slice(0, 3).map((id) => (
                    <span key={id} className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  function DenKalendara() {
    const den = stav.denKalendara ?? dnesIso;
    const zapisyDna = demo.zapisy.filter((zapis) => zapis.datum === den && zapis.ludia.includes(jaId));
    function stavText(hodnota: string) {
      if (hodnota === "schvalene") return "Schválené";
      if (hodnota === "rozpracovane") return "Rozpracované";
      return "Odoslané";
    }
    return (
      <div className="px-4 py-5">
        <Spat na="kalendar" />
        <h1 className="text-3xl font-semibold">{denVTyzdniVelky(den)} {datum(den)}</h1>
        <div className="mt-4 grid gap-3">
          {zapisyDna.length ? zapisyDna.map((zapis) => (
            <article key={zapis.id} className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
              <p className="text-sm font-semibold text-emerald-800">{stavText(zapis.stav)}</p>
              <p className="font-semibold">{cas(zapis.od)}{zapis.do ? `–${cas(zapis.do)}` : ""}</p>
              {zapis.bloky.map((blok, index) => (
                <div key={`${blok.zakazkaId}-${index}`} className="mt-2">
                  <p className="font-semibold">{zakazka(blok.zakazkaId)?.nazovKratky}</p>
                  <p className="text-sm text-stone-600">
                    {blok.bezRozpisu ? "bez rozpisu činností" : blok.cinnosti.map((cinnost) => cinnost.vlastnyNazov || cinnosti.find((polozka) => polozka.id === cinnost.cinnostId)?.nazov).filter(Boolean).join(", ") || "Práca"}
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-1">
                    {(blok.fotky ?? []).map((fotka) => (
                      <NahladFotky key={fotka.id} id={fotka.id} alt={fotka.popis || "Fotka"} className="aspect-square w-full rounded-lg object-cover" />
                    ))}
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button size="sm" onClick={() => nastav((aktual) => ({ ...aktual, doplnaZapisId: zapis.id, datum: den, zakazkaId: blok.zakazkaId, castId: blok.castId ?? "hlavna", ludia: zapis.ludia.filter((id) => id !== jaId), fotky: [], material: [], odpad: [], krok: "doplnenie" }))}>Doplniť</Button>
                    <Button size="sm" variant="outline" onClick={() => nastav({ ...prazdneRozpracovane(), krok: "odkedy", datum: dnesIso, zakazkaId: blok.zakazkaId, castId: blok.castId ?? "hlavna", ludia: zapis.ludia.filter((id) => id !== jaId) })}>Pokračovať dnes</Button>
                  </div>
                </div>
              ))}
            </article>
          )) : (
            <p className="text-stone-600">V tento deň nemáš zápis.</p>
          )}
        </div>
        {den <= dnesIso ? (
          <Button className="mt-4 w-full" size="lg" onClick={() => nastav((aktual) => ({ ...prazdneRozpracovane(), krok: "kde", datum: den, doplnaZapisId: null }))}>Pridať zápis</Button>
        ) : (
          <p className="mt-4 text-sm text-stone-500">Budúce dni sa zapísať nedajú.</p>
        )}
      </div>
    );
  }

  function Doplnenie() {
    const zapis = demo.zapisy.find((polozka) => polozka.id === stav.doplnaZapisId);
    if (!zapis) return null;
    const blok = zapis.bloky[0];
    return (
      <div className="px-4 py-5">
        <Spat na="den" />
        <h1 className="text-3xl font-semibold">Doplniť zápis</h1>
        <p className="mt-2 text-base text-stone-600">
          {zakazka(blok?.zakazkaId)?.nazovKratky} · {cas(zapis.od)}{zapis.do ? `–${cas(zapis.do)}` : ""} · {menoLudi(zapis.ludia)}
        </p>
        <div className="mt-4 grid gap-2">
          <Button size="lg" variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, fotky: [], krok: "fotka" }))}>Pridať fotku</Button>
          <Button size="lg" variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, material: [], krok: "material" }))}>Pridať materiál</Button>
          <Button size="lg" variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, odpad: [], krok: "odpad" }))}>Pridať odvoz odpadu</Button>
          <Button size="lg" variant="outline" onClick={() => { setNavratDokladu("doplnenie"); krok("doklad"); }}>Pridať doklad</Button>
          <Button size="lg" variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, od: zapis.do ?? zapis.od, doCasu: posun(zapis.do ?? zapis.od, 60), krok: "doplnenieCas" }))}>Pridať čas</Button>
          <Button size="lg" variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, od: zapis.od, doCasu: zapis.do ?? "15:30", krok: "doplnenieUprava" }))}>Upraviť čas začiatku a konca</Button>
        </div>
      </div>
    );
  }

  function DoplnenieCas() {
    const neskor = minutyCasu(stav.doCasu) > minutyCasu(stav.od);
    return (
      <div className="px-4 py-5">
        <Spat na="doplnenie" />
        <h1 className="text-3xl font-semibold">Pridať čas</h1>
        <p className="mt-2 text-base text-stone-600">Nový blok na tej istej zákazke. Partia ostáva.</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="text-base font-semibold">Od
            <input value={stav.od} readOnly className="mt-1 h-14 w-full rounded-2xl bg-white px-3 text-center text-2xl ring-1 ring-stone-200" />
          </label>
          <label className="text-base font-semibold">Do
            <input value={stav.doCasu} readOnly className="mt-1 h-14 w-full rounded-2xl bg-white px-3 text-center text-2xl ring-1 ring-stone-200" />
          </label>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, od: casZMinut(Math.max(5 * 60, minutyCasu(aktual.od) - 15)) }))}>Začiatok −15</Button>
          <Button variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, od: posun(aktual.od, 15) }))}>Začiatok +15</Button>
          <Button variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, doCasu: casZMinut(Math.max(minutyCasu(aktual.od) + 15, minutyCasu(aktual.doCasu) - 15)) }))}>Koniec −15</Button>
          <Button variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, doCasu: posun(aktual.doCasu, 15) }))}>Koniec +15</Button>
        </div>
        <Button
          size="xl"
          className="mt-5 w-full"
          disabled={!neskor}
          onClick={() => {
            const minuty = trvanieMinuty(stav.od, stav.doCasu, 0);
            pripojKZapisu("Pridal čas", (zapis) => {
              const zakazkaId = zapis.bloky[0]?.zakazkaId ?? stav.zakazkaId ?? "novakovci";
              const castId = zapis.bloky[0]?.castId ?? "hlavna";
              return {
                ...zapis,
                od: minutyCasu(stav.od) < minutyCasu(zapis.od) ? stav.od : zapis.od,
                do: zapis.do && minutyCasu(stav.doCasu) > minutyCasu(zapis.do) ? stav.doCasu : zapis.do,
                bloky: [...zapis.bloky, {
                  zakazkaId,
                  castId,
                  cinnosti: [],
                  material: [],
                  stroje: [],
                  odpad: [],
                  fotky: [],
                  specificke: [],
                  bezRozpisu: true,
                  pracaMin: minuty,
                  cestaMin: 0,
                  dovozMin: 0,
                  nakladanieMin: 0,
                  prestojMin: 0,
                }],
              };
            });
          }}
        >
          Uložiť čas
        </Button>
      </div>
    );
  }

  function DoplnenieUprava() {
    const neskor = minutyCasu(stav.doCasu) > minutyCasu(stav.od);
    return (
      <div className="px-4 py-5">
        <Spat na="doplnenie" />
        <h1 className="text-3xl font-semibold">Upraviť čas</h1>
        <p className="mt-4 text-center text-3xl font-semibold">{cas(stav.od)} – {cas(stav.doCasu)}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, od: casZMinut(Math.max(5 * 60, minutyCasu(aktual.od) - 15)) }))}>Začiatok −15</Button>
          <Button variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, od: posun(aktual.od, 15) }))}>Začiatok +15</Button>
          <Button variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, doCasu: casZMinut(Math.max(minutyCasu(aktual.od) + 15, minutyCasu(aktual.doCasu) - 15)) }))}>Koniec −15</Button>
          <Button variant="outline" onClick={() => nastav((aktual) => ({ ...aktual, doCasu: posun(aktual.doCasu, 15) }))}>Koniec +15</Button>
        </div>
        <Button size="xl" className="mt-5 w-full" disabled={!neskor} onClick={() => pripojKZapisu("Upravil čas začiatku a konca", (zapis) => ({ ...zapis, od: stav.od, do: stav.doCasu }))}>
          Uložiť čas
        </Button>
      </div>
    );
  }

  function NahlasitVolno() {
    const najblizsi = posunDen(dnesIso, 1);
    const casy = Array.from({ length: 56 }, (_, index) => casZMinut(6 * 60 + index * 15));
    return (
      <div className="px-4 py-5">
        <Spat na="domov" />
        <h1 className="text-3xl font-semibold">Nahlásiť voľno</h1>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {([
            ["den", "Celý deň"],
            ["viac_dni", "Viac dní"],
            ["cast_dna", "Časť dňa"],
          ] as const).map(([id, nazov]) => (
            <button key={id} type="button" onClick={() => setTypVolna(id)} className={cn("min-h-14 rounded-2xl px-2 text-sm font-semibold", typVolna === id ? "bg-emerald-600 text-white" : "bg-white ring-1 ring-stone-200")}>{nazov}</button>
          ))}
        </div>
        <label className="mt-4 block text-base font-semibold">
          {typVolna === "viac_dni" ? "Od" : "Dátum"}
          <input type="date" min={najblizsi} value={volnoOd} onChange={(event) => setVolnoOd(event.target.value)} className="mt-1 h-14 w-full rounded-2xl bg-white px-3 text-[18px] ring-1 ring-stone-200" />
        </label>
        {typVolna === "viac_dni" ? (
          <label className="mt-3 block text-base font-semibold">
            Do
            <input type="date" min={volnoOd || najblizsi} value={volnoDo} onChange={(event) => setVolnoDo(event.target.value)} className="mt-1 h-14 w-full rounded-2xl bg-white px-3 text-[18px] ring-1 ring-stone-200" />
          </label>
        ) : null}
        {typVolna === "cast_dna" ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <label className="text-base font-semibold">Od
              <select value={casVolnaOd} onChange={(event) => setCasVolnaOd(event.target.value)} className="mt-1 h-14 w-full rounded-2xl bg-white px-3 ring-1 ring-stone-200">{casy.map((hodnota) => <option key={hodnota}>{hodnota}</option>)}</select>
            </label>
            <label className="text-base font-semibold">Do
              <select value={casVolnaDo} onChange={(event) => setCasVolnaDo(event.target.value)} className="mt-1 h-14 w-full rounded-2xl bg-white px-3 ring-1 ring-stone-200">{casy.map((hodnota) => <option key={hodnota}>{hodnota}</option>)}</select>
            </label>
          </div>
        ) : null}
        <label className="mt-3 block text-base font-semibold">Dôvod (nepovinné)
          <input value={dovodVolna} onChange={(event) => setDovodVolna(event.target.value)} className="mt-1 h-14 w-full rounded-2xl bg-white px-3 font-normal ring-1 ring-stone-200 outline-none" />
        </label>
        <Button
          size="xl"
          className="mt-5 w-full"
          onClick={() => {
            const odDna = typVolna === "viac_dni" && volnoOd > volnoDo ? volnoDo : volnoOd;
            const doDna = typVolna === "viac_dni" ? (volnoOd > volnoDo ? volnoOd : volnoDo) : volnoOd;
            demo.pridatVolno({
              id: `v-${jaId}-${odDna}-${typVolna}`,
              zamestnanecId: jaId,
              typ: typVolna,
              od: odDna,
              do: doDna,
              casOd: typVolna === "cast_dna" ? casVolnaOd : undefined,
              casDo: typVolna === "cast_dna" ? casVolnaDo : undefined,
              dovod: dovodVolna || undefined,
            });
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

function textOdpadu(id: string, mnozstvo: number, jednotka: string | undefined, katalog: { id: string; nazov: string; jednotka: string }[]) {
  const definicia = katalog.find((polozka) => polozka.id === id);
  const kod = jednotka ?? definicia?.jednotka ?? "";
  const nazovJednotky = kod === "m3" ? "m³" : kod === "vlecka" ? "vlečka" : kod === "bigbag" ? "big bag" : kod;
  return `${definicia?.nazov ?? "Odpad"} ${mnozstvo.toLocaleString("sk-SK")} ${nazovJednotky}`;
}

function pripravOdchod(stav: Rozpracovane): Rozpracovane {
  if (!stav.cinnosti.length) {
    return { ...stav, bezRozpisu: true, cinnosti: [], rozdelenie: {}, krok: "po" };
  }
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
