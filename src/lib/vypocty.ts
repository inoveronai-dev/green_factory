import { indexPondelok } from "@/lib/data/obdobia";
import { nakladNaHodinu } from "@/lib/data/odmena";
import { cas, zaokruhli } from "@/lib/format";
import type {
  Doklad,
  OdpadSadzba,
  SpecifickaPraca,
  BlokPrace,
  CinnostDef,
  DennyZapis,
  DenVyplaty,
  Faktura,
  MaterialPolozka,
  NormaVysledok,
  NormaZaklad,
  StrojDef,
  StrojProblem,
  Vyplata,
  VysledokZakazky,
  Zakazka,
  Zamestnanec,
} from "@/lib/types";

export type ObdobieZakazky = "jul" | "cela";

export const DPH = 0.23;
export const CHYBA_MH_PRAH = 15;

function dveCifry(cislo: number): string {
  return cislo.toString().padStart(2, "0");
}

/** Dnešný dátum zariadenia vo formáte RRRR-MM-DD. */
export function dnes(): string {
  const datum = new Date();
  return `${datum.getFullYear()}-${dveCifry(datum.getMonth() + 1)}-${dveCifry(datum.getDate())}`;
}

/** Aktuálny čas zaokrúhlený na najbližších 15 minút. */
export function terazZaokruhlene(): string {
  const datum = new Date();
  let minuty = datum.getHours() * 60 + datum.getMinutes();
  minuty = Math.round(minuty / 15) * 15;
  if (minuty >= 24 * 60) minuty = 23 * 60 + 45;
  return casZMinut(minuty);
}

export function aktualnyMesiac(datum = new Date()): { rok: number; mesiac: number; od: string; do: string } {
  const rok = datum.getFullYear();
  const mesiac = datum.getMonth() + 1;
  const posledny = new Date(rok, mesiac, 0).getDate();
  const od = `${rok}-${dveCifry(mesiac)}-01`;
  return { rok, mesiac, od, do: `${rok}-${dveCifry(mesiac)}-${dveCifry(posledny)}` };
}

export function minutyCasu(cas: string): number {
  const [hodiny, minuty] = cas.split(":").map(Number);
  return hodiny * 60 + minuty;
}

export function casZMinut(minuty: number): string {
  const cele = Math.max(0, minuty);
  const hodiny = Math.floor(cele / 60);
  const zvysok = cele % 60;
  return `${hodiny}:${zvysok.toString().padStart(2, "0")}`;
}

export function zaokruhliNa15(minuty: number): number {
  return Math.round(minuty / 15) * 15;
}

export function trvanieMinuty(od: string, koniec: string, prestavkaMin: number): number {
  return minutyCasu(koniec) - minutyCasu(od) - prestavkaMin;
}

export function hodinyZMinut(minuty: number): number {
  return minuty / 60;
}

export function hrubaMzda(hodiny: number, sadzba: number): number {
  return zaokruhli(hodiny * sadzba);
}

export function mzdovyNaklad(hruba: number, koeficient: number): number {
  return zaokruhli(hruba * koeficient);
}

export function nakladStroja(mh: number, nakladNaMH: number): number {
  return zaokruhli(mh * nakladNaMH);
}

/** Cena odpadu podľa zvolenej jednotky. Ak knižnica jednotku nepozná, vráti null. */
export function sadzbaOdpadu(katalog: OdpadSadzba[], odpadId: string, jednotka?: string): OdpadSadzba | null {
  const zaklad = katalog.find((polozka) => polozka.id === odpadId);
  if (!zaklad) return null;
  const ciel = jednotka || zaklad.jednotka;
  if (ciel === zaklad.jednotka) return zaklad;
  return (
    katalog.find((polozka) => !polozka.archivovana && polozka.typ === zaklad.typ && polozka.jednotka === ciel) ??
    katalog.find((polozka) => !polozka.archivovana && polozka.jednotka === ciel) ??
    null
  );
}

export function cenaMaterialu(mnozstvo: number, nakup: number, prirazka: number) {
  const nakupSpolu = zaokruhli(mnozstvo * nakup);
  const predajSpolu = zaokruhli(mnozstvo * nakup * (1 + prirazka));
  return { nakup: nakupSpolu, predaj: predajSpolu };
}

export function normaHodinyNaJednotku(sucetHodin: number, sucetMnozstva: number): number {
  if (sucetMnozstva <= 0) return 0;
  return sucetHodin / sucetMnozstva;
}

/** Záznam patrí do aktuálneho mesiaca zariadenia. Názov ostal z dema. */
export function jeVJuli(datum: string): boolean {
  const mesiac = aktualnyMesiac();
  return datum >= mesiac.od && datum <= mesiac.do;
}

export function reziaMinuty(blok: BlokPrace): number {
  return blok.cestaMin + blok.dovozMin + blok.nakladanieMin + blok.prestojMin;
}

export function pracaMinuty(blok: BlokPrace): number {
  const zCinnosti = blok.cinnosti.reduce((suma, cinnost) => suma + cinnost.minuty, 0);
  if (blok.bezRozpisu) return blok.pracaMin ?? zCinnosti;
  return zCinnosti > 0 ? zCinnosti : (blok.pracaMin ?? 0);
}

export function blokJeBezRozpisu(blok: BlokPrace): boolean {
  return Boolean(blok.bezRozpisu) || (blok.cinnosti.length === 0 && (blok.pracaMin ?? 0) > 0);
}

export function blokMinuty(blok: BlokPrace): number {
  return pracaMinuty(blok) + reziaMinuty(blok);
}

export function zapisJeUzatvoreny(zapis: DennyZapis): zapis is DennyZapis & { do: string } {
  return zapis.do !== null;
}

export function prekryvajuSa(a: DennyZapis, b: DennyZapis): boolean {
  if (!a.do || !b.do || a.datum !== b.datum) return false;
  const a0 = minutyCasu(a.od);
  const a1 = minutyCasu(a.do);
  const b0 = minutyCasu(b.od);
  const b1 = minutyCasu(b.do);
  return a0 < b1 && b0 < a1 && a.ludia.some((id) => b.ludia.includes(id));
}

export function strojProblemy(zapisy: DennyZapis[]): StrojProblem[] {
  const citania: StrojProblem[] = [];
  const zoradene = [...zapisy].sort((a, b) => a.datum.localeCompare(b.datum) || a.od.localeCompare(b.od));
  let posledneKoncove: number | null = null;

  for (const zapis of zoradene) {
    for (const blok of zapis.bloky) {
      for (const stroj of blok.stroje) {
        if (posledneKoncove !== null && stroj.mhDo < posledneKoncove) {
          citania.push({
            zapisId: zapis.id,
            datum: zapis.datum,
            strojId: stroj.strojId,
            mhOd: stroj.mhOd,
            mhDo: stroj.mhDo,
            predchadzajuce: posledneKoncove,
            ludia: zapis.ludia,
          });
        } else if (stroj.mhDo >= (posledneKoncove ?? 0)) {
          posledneKoncove = stroj.mhDo;
        }
      }
    }
  }
  return citania;
}

export function upozorneniaZapisu(
  zapis: DennyZapis,
  zapisy: DennyZapis[],
  cinnosti: CinnostDef[],
  problemy: StrojProblem[],
  nazovZakazky: (id: string) => string = (id) => id,
): string[] {
  const texty: string[] = [];
  if (!zapis.do) {
    texty.push("Chýba koniec dňa.");
  }
  for (const iny of zapisy) {
    if (iny.id === zapis.id || !iny.do) continue;
    if (prekryvajuSa(zapis, iny)) {
      const nazvy = [...new Set(iny.bloky.map((blok) => nazovZakazky(blok.zakazkaId)))].join(", ");
      texty.push(`Prekrýva sa so zápisom ${cas(iny.od)}–${cas(iny.do)} (${nazvy}).`);
    }
  }
  if (problemy.some((problem) => problem.zapisId === zapis.id)) {
    texty.push("Motohodiny klesli. Skontrolujte zápis stroja.");
  }
  return texty;
}

function prazdnyVysledok(zakazka: Zakazka): VysledokZakazky {
  return {
    zakazkaId: zakazka.id,
    hodiny: 0,
    hodinyPraca: 0,
    hodinyRezia: 0,
    percentoPlanu: 0,
    hrubaMzdaPraca: 0,
    hrubaMzdaRezia: 0,
    hrubaMzda: 0,
    mzdovyNaklad: 0,
    materialNakup: 0,
    materialPredaj: 0,
    dokladyNakup: 0,
    dokladyPredaj: 0,
    odpadNakup: 0,
    odpadPredaj: 0,
    specifickePredaj: 0,
    specifickeNaklad: 0,
    strojeMH: 0,
    strojeNaklad: 0,
    strojeTrzba: 0,
    trzba: 0,
    zisk: 0,
    naivnyZisk: 0,
    ludia: [],
    cinnosti: [],
    material: [],
  };
}

function najdiOsobu(vysledok: VysledokZakazky, id: string) {
  let osoba = vysledok.ludia.find((polozka) => polozka.id === id);
  if (!osoba) {
    osoba = {
      id,
      hodinyPraca: 0,
      hodinyRezia: 0,
      hrubaPraca: 0,
      hrubaRezia: 0,
      mzdovyNaklad: 0,
      trzbaPraca: 0,
    };
    vysledok.ludia.push(osoba);
  }
  return osoba;
}

function pridajHodinyOsoby(
  vysledok: VysledokZakazky,
  zamestnanec: Zamestnanec,
  hodinyPraca: number,
  hodinyRezia: number,
  fakturovatPracu: boolean,
) {
  const osoba = najdiOsobu(vysledok, zamestnanec.id);
  const hrubaPraca = hodinyPraca * zamestnanec.hodinovaMzda;
  const hrubaRezia = hodinyRezia * zamestnanec.hodinovaMzda;
  osoba.hodinyPraca += hodinyPraca;
  osoba.hodinyRezia += hodinyRezia;
  osoba.hrubaPraca += hrubaPraca;
  osoba.hrubaRezia += hrubaRezia;
  osoba.mzdovyNaklad += (hodinyPraca + hodinyRezia) * nakladNaHodinu(zamestnanec);
  if (fakturovatPracu) {
    osoba.trzbaPraca += hodinyPraca * zamestnanec.fakturacnaSadzba;
  }
}

export function vypocitajZakazky(
  zakazky: Zakazka[],
  zapisy: DennyZapis[],
  zamestnanci: Zamestnanec[],
  materialKatalog: MaterialPolozka[],
  stroje: StrojDef[],
  obdobie: ObdobieZakazky = "cela",
  doklady: Doklad[] = [],
  odpadKatalog: OdpadSadzba[] = [],
  specifickeKatalog: SpecifickaPraca[] = [],
): VysledokZakazky[] {
  const ludia = new Map(zamestnanci.map((osoba) => [osoba.id, osoba]));
  const katalog = new Map(materialKatalog.map((polozka) => [polozka.id, polozka]));
  const praceMapa = new Map(specifickeKatalog.map((polozka) => [polozka.id, polozka]));
  const strojeMapa = new Map(stroje.map((polozka) => [polozka.id, polozka]));
  const sadzbaStroja = stroje.find((polozka) => polozka.id === "avant")?.nakladovaSadzba ?? stroje[0]?.nakladNaMH ?? 18;
  const vysledky = new Map(zakazky.map((zakazka) => [zakazka.id, prazdnyVysledok(zakazka)]));
  const vybrane = obdobie === "jul" ? zapisy.filter((zapis) => jeVJuli(zapis.datum)) : zapisy;

  for (const zapis of vybrane) {
    if (zapis.stav !== "schvalene" || !zapis.do) continue;
    for (const blok of zapis.bloky) {
      const vysledok = vysledky.get(blok.zakazkaId);
      if (!vysledok) continue;
      const pracaH = hodinyZMinut(pracaMinuty(blok));
      const reziaH = hodinyZMinut(reziaMinuty(blok));
      for (const id of zapis.ludia) {
        const zamestnanec = ludia.get(id);
        if (!zamestnanec) continue;
        pridajHodinyOsoby(vysledok, zamestnanec, pracaH, reziaH, true);
      }
      for (const cinnost of blok.cinnosti) {
        const existujuca = vysledok.cinnosti.find((polozka) => polozka.cinnostId === cinnost.cinnostId);
        if (existujuca) {
          existujuca.minuty += cinnost.minuty;
          existujuca.mnozstvo += cinnost.mnozstvo ?? 0;
        } else {
          vysledok.cinnosti.push({
            cinnostId: cinnost.cinnostId,
            minuty: cinnost.minuty,
            mnozstvo: cinnost.mnozstvo ?? 0,
          });
        }
      }
      for (const polozka of blok.material) {
        const definicia = katalog.get(polozka.polozkaId);
        if (!definicia) continue;
        const ceny = cenaMaterialu(polozka.mnozstvo, definicia.nakup, definicia.prirazka);
        const existujuca = vysledok.material.find((riadok) => riadok.polozkaId === polozka.polozkaId);
        if (existujuca) {
          existujuca.mnozstvo += polozka.mnozstvo;
          existujuca.nakup += ceny.nakup;
          existujuca.predaj += ceny.predaj;
        } else {
          vysledok.material.push({
            polozkaId: polozka.polozkaId,
            mnozstvo: polozka.mnozstvo,
            nakup: ceny.nakup,
            predaj: ceny.predaj,
          });
        }
      }
      for (const stroj of blok.stroje) {
        if (stroj.mhDo > stroj.mhOd) {
          const hodiny = stroj.mhDo - stroj.mhOd;
          vysledok.strojeMH += hodiny;
          const definicia = strojeMapa.get(stroj.strojId);
          vysledok.strojeTrzba += hodiny * (definicia?.fakturacnaSadzba ?? 35);
        }
      }
      for (const polozka of blok.odpad ?? []) {
        const definicia = sadzbaOdpadu(odpadKatalog, polozka.odpadId, polozka.jednotka);
        if (!definicia) continue;
        vysledok.odpadNakup += polozka.mnozstvo * definicia.nakup;
        vysledok.odpadPredaj += polozka.mnozstvo * definicia.predaj;
      }
      for (const polozka of blok.specificke ?? []) {
        const definicia = praceMapa.get(polozka.pracaId);
        if (!definicia) continue;
        vysledok.specifickePredaj += polozka.mnozstvo * definicia.cena;
      }
    }
  }

  for (const doklad of doklady) {
    if (doklad.suma == null || doklad.stav === "caka_na_precitanie") continue;
    if (obdobie === "jul" && !jeVJuli(doklad.datum)) continue;
    for (const podiel of doklad.rozdelenie) {
      const vysledok = vysledky.get(podiel.zakazkaId);
      const zakazkaPolozka = zakazky.find((polozka) => polozka.id === podiel.zakazkaId);
      if (!vysledok || !zakazkaPolozka) continue;
      const prirazka = zakazkaPolozka.prirazkaDokladov / 100;
      vysledok.dokladyNakup += podiel.suma;
      vysledok.dokladyPredaj += podiel.suma * (1 + prirazka);
    }
  }

  for (const zakazka of zakazky) {
    const vysledok = vysledky.get(zakazka.id)!;
    if (obdobie === "cela") {
      for (const [id, hodiny] of Object.entries(zakazka.historia.praca)) {
        const zamestnanec = ludia.get(id);
        if (zamestnanec && hodiny) pridajHodinyOsoby(vysledok, zamestnanec, hodiny, 0, true);
      }
      for (const [id, hodiny] of Object.entries(zakazka.historia.rezia)) {
        const zamestnanec = ludia.get(id);
        if (zamestnanec && hodiny) pridajHodinyOsoby(vysledok, zamestnanec, 0, hodiny, true);
      }
      vysledok.materialNakup += zakazka.historia.materialNakup;
      vysledok.materialPredaj += zakazka.historia.materialPredaj;
      vysledok.strojeMH += zakazka.historia.strojeMH;
    }

    vysledok.hodinyPraca = zaokruhli(
      vysledok.ludia.reduce((suma, osoba) => suma + osoba.hodinyPraca, 0),
      4,
    );
    vysledok.hodinyRezia = zaokruhli(
      vysledok.ludia.reduce((suma, osoba) => suma + osoba.hodinyRezia, 0),
      4,
    );
    vysledok.hodiny = zaokruhli(vysledok.hodinyPraca + vysledok.hodinyRezia, 4);
    vysledok.hrubaMzdaPraca = zaokruhli(vysledok.ludia.reduce((suma, osoba) => suma + osoba.hrubaPraca, 0));
    vysledok.hrubaMzdaRezia = zaokruhli(vysledok.ludia.reduce((suma, osoba) => suma + osoba.hrubaRezia, 0));
    vysledok.hrubaMzda = zaokruhli(vysledok.hrubaMzdaPraca + vysledok.hrubaMzdaRezia);
    vysledok.mzdovyNaklad = zaokruhli(vysledok.ludia.reduce((suma, osoba) => suma + osoba.mzdovyNaklad, 0));
    const materialZapisov = vysledok.material.reduce(
      (suma, polozka) => ({ nakup: suma.nakup + polozka.nakup, predaj: suma.predaj + polozka.predaj }),
      { nakup: 0, predaj: 0 },
    );
    vysledok.materialNakup = zaokruhli(vysledok.materialNakup + materialZapisov.nakup);
    vysledok.materialPredaj = zaokruhli(vysledok.materialPredaj + materialZapisov.predaj);
    vysledok.strojeMH = zaokruhli(vysledok.strojeMH, 2);
    vysledok.strojeNaklad = nakladStroja(vysledok.strojeMH, sadzbaStroja);
    vysledok.strojeTrzba = zaokruhli(vysledok.strojeTrzba);
    vysledok.dokladyNakup = zaokruhli(vysledok.dokladyNakup);
    vysledok.dokladyPredaj = zaokruhli(vysledok.dokladyPredaj);
    vysledok.odpadNakup = zaokruhli(vysledok.odpadNakup);
    vysledok.odpadPredaj = zaokruhli(vysledok.odpadPredaj);
    vysledok.specifickePredaj = zaokruhli(vysledok.specifickePredaj);
    vysledok.specifickeNaklad = zaokruhli(vysledok.specifickeNaklad);
    const trzbaZaklad = trzbaZakazky(zakazka, vysledok);
    const trzbaStrojov = zakazka.uctovatStroje ? vysledok.strojeTrzba : 0;
    vysledok.trzba = zaokruhli(trzbaZaklad + vysledok.dokladyPredaj + vysledok.odpadPredaj + trzbaStrojov + vysledok.specifickePredaj);
    vysledok.zisk = zaokruhli(
      vysledok.trzba -
        vysledok.mzdovyNaklad -
        vysledok.materialNakup -
        vysledok.dokladyNakup -
        vysledok.odpadNakup -
        vysledok.specifickeNaklad -
        vysledok.strojeNaklad,
    );
    vysledok.naivnyZisk = zaokruhli(vysledok.trzba - vysledok.hrubaMzdaPraca - vysledok.materialNakup);
    vysledok.percentoPlanu = zakazka.planovaneHodiny
      ? vysledok.hodiny / zakazka.planovaneHodiny
      : 0;
    for (const osoba of vysledok.ludia) {
      osoba.hodinyPraca = zaokruhli(osoba.hodinyPraca, 4);
      osoba.hodinyRezia = zaokruhli(osoba.hodinyRezia, 4);
      osoba.hrubaPraca = zaokruhli(osoba.hrubaPraca);
      osoba.hrubaRezia = zaokruhli(osoba.hrubaRezia);
      osoba.mzdovyNaklad = zaokruhli(osoba.mzdovyNaklad);
      osoba.trzbaPraca = zaokruhli(osoba.trzbaPraca);
    }
  }

  return zakazky.map((zakazka) => vysledky.get(zakazka.id)!);
}

export function trzbaZakazky(zakazka: Zakazka, vysledok: VysledokZakazky): number {
  let trzba = 0;
  if (zakazka.typ === "udrzba") {
    trzba = vysledok.ludia.reduce((suma, osoba) => suma + osoba.trzbaPraca, 0);
    if (!zakazka.materialVCene) trzba += vysledok.materialPredaj;
  } else if (zakazka.typ === "realizacia" || zakazka.typ === "mesto") {
    trzba = zakazka.zmluvnaCena ?? 0;
  } else if (zakazka.typ === "m2") {
    trzba = (zakazka.vymeraM2 ?? 0) * (zakazka.cenaZaM2 ?? 0);
  } else if (zakazka.typ === "bm") {
    trzba = (zakazka.vymeraBm ?? 0) * (zakazka.cenaZaBm ?? 0);
  }
  return zaokruhli(trzba);
}

export function cerpaneDni(zakazkaId: string, zapisy: DennyZapis[]): number {
  const dni = new Map<string, number>();
  for (const zapis of zapisy) {
    if (!zapis.do || zapis.stav === "na_kontrolu") continue;
    const minuty = zapis.bloky
      .filter((blok) => blok.zakazkaId === zakazkaId)
      .reduce((suma, blok) => suma + blokMinuty(blok), 0);
    if (minuty <= 0) continue;
    const hodiny = hodinyZMinut(minuty);
    const podiel = hodiny < 6 ? 0.5 : 1;
    dni.set(zapis.datum, Math.max(dni.get(zapis.datum) ?? 0, podiel));
  }
  return [...dni.values()].reduce((suma, podiel) => suma + podiel, 0);
}

export function vypocitajVyplaty(zamestnanci: Zamestnanec[], zapisy: DennyZapis[]): Vyplata[] {
  return zamestnanci.map((zamestnanec) => {
    const dniRozpis: DenVyplaty[] = [];
    for (const zapis of zapisy) {
      if (!jeVJuli(zapis.datum) || !zapis.ludia.includes(zamestnanec.id)) continue;
      const hodiny = zapis.do
        ? hodinyZMinut(trvanieMinuty(zapis.od, zapis.do, zapis.prestavkaMin))
        : 0;
      dniRozpis.push({
        datum: zapis.datum,
        hodiny,
        zakazky: zapis.bloky.map((blok) => blok.zakazkaId),
        stav: zapis.stav,
      });
    }
    dniRozpis.sort((a, b) => a.datum.localeCompare(b.datum));
    const schvalene = dniRozpis.filter((den) => den.stav === "schvalene");
    const hodiny = zaokruhli(
      schvalene.reduce((suma, den) => suma + den.hodiny, 0),
      4,
    );
    return {
      zamestnanecId: zamestnanec.id,
      hodiny,
      hrubaMzda: hrubaMzda(hodiny, zamestnanec.hodinovaMzda),
      dni: new Set(schvalene.map((den) => den.datum)).size,
      caka: dniRozpis.some((den) => den.stav !== "schvalene"),
      dniRozpis,
      sposob: zamestnanec.odmena.sposob,
      obdobie: zamestnanec.odmena.obdobie,
      stavVyplaty: dniRozpis.some((den) => den.stav !== "schvalene") ? "caka" : "skontrolovane",
      poznamka: "",
    };
  });
}

/** Júlové tržby za prácu a fakturovaný materiál mínus mzdový náklad, materiál a stroje. */
export function ziskZaJul(
  zakazkyZoznam: Zakazka[],
  zapisy: DennyZapis[],
  zamestnanci: Zamestnanec[],
  materialKatalog: MaterialPolozka[],
  strojeZoznam: StrojDef[],
  doklady: Doklad[] = [],
  odpadKatalog: OdpadSadzba[] = [],
  specifickeKatalog: SpecifickaPraca[] = [],
): { trzba: number; naklad: number; zisk: number; mzdovyNaklad: number; materialNakup: number; strojeNaklad: number } {
  const ludia = new Map(zamestnanci.map((osoba) => [osoba.id, osoba]));
  const katalog = new Map(materialKatalog.map((polozka) => [polozka.id, polozka]));
  const praceMapa = new Map(specifickeKatalog.map((polozka) => [polozka.id, polozka]));
  const zakazkyMap = new Map(zakazkyZoznam.map((polozka) => [polozka.id, polozka]));
  const sadzbaStroja = strojeZoznam.find((polozka) => polozka.id === "avant")?.nakladovaSadzba ?? strojeZoznam[0]?.nakladNaMH ?? 18;
  let trzba = 0;
  let mzdovy = 0;
  let materialNakup = 0;
  let strojeSpolu = 0;
  let odpadNakup = 0;
  let odpadPredaj = 0;

  for (const zapis of zapisy) {
    if (!jeVJuli(zapis.datum) || zapis.stav !== "schvalene" || !zapis.do) continue;
    for (const blok of zapis.bloky) {
      const zakazkaPolozka = zakazkyMap.get(blok.zakazkaId);
      if (!zakazkaPolozka) continue;
      const pracaH = hodinyZMinut(pracaMinuty(blok));
      const reziaH = hodinyZMinut(reziaMinuty(blok));
      for (const id of zapis.ludia) {
        const osoba = ludia.get(id);
        if (!osoba) continue;
        mzdovy += (pracaH + reziaH) * nakladNaHodinu(osoba);
        trzba += pracaH * osoba.fakturacnaSadzba;
      }
      for (const polozka of blok.material) {
        const definicia = katalog.get(polozka.polozkaId);
        if (!definicia) continue;
        const ceny = cenaMaterialu(polozka.mnozstvo, definicia.nakup, definicia.prirazka);
        materialNakup += ceny.nakup;
        if (!zakazkaPolozka.materialVCene) trzba += ceny.predaj;
      }
      for (const stroj of blok.stroje) {
        if (stroj.mhDo > stroj.mhOd) {
          const hodiny = stroj.mhDo - stroj.mhOd;
          strojeSpolu += hodiny;
          if (zakazkaPolozka.uctovatStroje) {
            const definicia = strojeZoznam.find((polozka) => polozka.id === stroj.strojId);
            trzba += hodiny * (definicia?.fakturacnaSadzba ?? 35);
          }
        }
      }
      for (const polozka of blok.odpad ?? []) {
        const definicia = sadzbaOdpadu(odpadKatalog, polozka.odpadId, polozka.jednotka);
        if (!definicia) continue;
        odpadNakup += polozka.mnozstvo * definicia.nakup;
        odpadPredaj += polozka.mnozstvo * definicia.predaj;
      }
      for (const polozka of blok.specificke ?? []) {
        const definicia = praceMapa.get(polozka.pracaId);
        if (!definicia) continue;
        trzba += polozka.mnozstvo * definicia.cena;
      }
    }
  }

  let dokladyNakup = 0;
  let dokladyPredaj = 0;
  for (const doklad of doklady) {
    if (doklad.suma == null || !jeVJuli(doklad.datum)) continue;
    for (const podiel of doklad.rozdelenie) {
      const zakazkaPolozka = zakazkyMap.get(podiel.zakazkaId);
      if (!zakazkaPolozka) continue;
      dokladyNakup += podiel.suma;
      dokladyPredaj += podiel.suma * (1 + zakazkaPolozka.prirazkaDokladov / 100);
    }
  }

  const strojeNaklad = nakladStroja(strojeSpolu, sadzbaStroja);
  const mzdovyNakladSpolu = zaokruhli(mzdovy);
  const materialSpolu = zaokruhli(materialNakup + odpadNakup + dokladyNakup);
  const trzbaSpolu = zaokruhli(trzba + odpadPredaj + dokladyPredaj);
  const naklad = zaokruhli(mzdovyNakladSpolu + materialSpolu + strojeNaklad);
  return {
    trzba: trzbaSpolu,
    naklad,
    zisk: zaokruhli(trzbaSpolu - naklad),
    mzdovyNaklad: mzdovyNakladSpolu,
    materialNakup: materialSpolu,
    strojeNaklad,
  };
}

export function vypocitajNormy(zaklad: NormaZaklad[], zapisy: DennyZapis[] = []): NormaVysledok[] {
  const doplnene = zaklad.map((norma) => ({ ...norma }));
  for (const zapis of zapisy) {
    if (zapis.stav !== "schvalene" || zapis.id.startsWith("z-0")) continue;
    for (const blok of zapis.bloky) {
      if (blokJeBezRozpisu(blok)) continue;
      for (const cinnost of blok.cinnosti) {
        if (cinnost.mnozstvo == null || cinnost.mnozstvo <= 0) continue;
        const norma = doplnene.find((polozka) => polozka.cinnostId === cinnost.cinnostId);
        if (!norma) continue;
        norma.sucetHodin += cinnost.minuty / 60;
        norma.sucetMnozstva += cinnost.mnozstvo;
        norma.pocetMerani += 1;
      }
    }
  }
  return doplnene.map((norma) => {
    const naJednotku = normaHodinyNaJednotku(norma.sucetHodin, norma.sucetMnozstva);
    const normaHodiny = zaokruhli(naJednotku * norma.zaklad, 4);
    const rozdiel = norma.povodnyOdhadHodin
      ? (normaHodiny - norma.povodnyOdhadHodin) / norma.povodnyOdhadHodin
      : 0;
    return {
      ...norma,
      normaHodiny,
      rozdiel,
      maloDat: norma.pocetMerani < CHYBA_MH_PRAH,
      podcenenie: Math.round(rozdiel * 100) > 20,
    };
  });
}

export function hodinyPonuky(mnozstvo: number, norma: NormaVysledok): number {
  if (norma.sucetMnozstva <= 0) return 0;
  return (mnozstvo * norma.sucetHodin) / norma.sucetMnozstva;
}

export interface VypocetPonuky {
  hodiny: number;
  cenaPrace: number;
  material: number;
  marza: number;
  bezDph: number;
  dph: number;
  sDph: number;
  polozky: { nazov: string; hodiny: number; maloDat: boolean }[];
}

export function odporucanaCena(vstup: {
  polozky: { norma: NormaVysledok; mnozstvo: number }[];
  material: number;
  fakturacnaSadzba: number;
  marzaPodiel: number;
}): VypocetPonuky {
  const polozky = vstup.polozky
    .filter((polozka) => polozka.mnozstvo > 0)
    .map((polozka) => ({
      nazov: polozka.norma.nazov,
      hodiny: hodinyPonuky(polozka.mnozstvo, polozka.norma),
      maloDat: polozka.norma.maloDat,
    }));
  const hodiny = polozky.reduce((suma, polozka) => suma + polozka.hodiny, 0);
  const cenaPrace = zaokruhli(hodiny * vstup.fakturacnaSadzba);
  const material = zaokruhli(vstup.material);
  const marza = zaokruhli((cenaPrace + material) * vstup.marzaPodiel);
  const bezDph = zaokruhli(cenaPrace + material + marza);
  const dph = zaokruhli(bezDph * DPH);
  return {
    hodiny,
    cenaPrace,
    material,
    marza,
    bezDph,
    dph,
    sDph: zaokruhli(bezDph + dph),
    polozky,
  };
}

export function fakturaZakazky(
  zakazka: Zakazka,
  zapisy: DennyZapis[],
  zamestnanci: Zamestnanec[],
  cinnosti: CinnostDef[],
  materialKatalog: MaterialPolozka[],
): Faktura {
  const ludia = new Map(zamestnanci.map((osoba) => [osoba.id, osoba]));
  const katalog = new Map(materialKatalog.map((polozka) => [polozka.id, polozka]));
  const riadky: Faktura["riadky"] = [];

  if (zakazka.typ === "udrzba") {
    const hodiny = new Map<string, number>();
    for (const zapis of zapisy) {
      if (zapis.stav !== "schvalene" || !zapis.do || !jeVJuli(zapis.datum)) continue;
      for (const blok of zapis.bloky) {
        if (blok.zakazkaId !== zakazka.id) continue;
        const praca = hodinyZMinut(pracaMinuty(blok));
        for (const id of zapis.ludia) {
          hodiny.set(id, (hodiny.get(id) ?? 0) + praca);
        }
      }
    }
    for (const [id, pocet] of hodiny) {
      const osoba = ludia.get(id);
      if (!osoba || pocet <= 0) continue;
      const spolu = zaokruhli(pocet * osoba.fakturacnaSadzba);
      riadky.push({
        nazov: `Práca, ${osoba.meno}`,
        mnozstvo: `${zaokruhli(pocet, 2).toLocaleString("sk-SK")} h × ${osoba.fakturacnaSadzba.toLocaleString("sk-SK")} €`,
        cena: osoba.fakturacnaSadzba,
        spolu,
      });
    }
  } else if (zakazka.typ === "m2") {
    const vymera = zakazka.vymeraM2 ?? 0;
    const cena = zakazka.cenaZaM2 ?? 0;
    riadky.push({
      nazov: zakazka.nazov,
      mnozstvo: `${vymera.toLocaleString("sk-SK")} m² × ${cena.toLocaleString("sk-SK")} €`,
      cena,
      spolu: zaokruhli(vymera * cena),
    });
  } else if (zakazka.typ === "bm") {
    const vymera = zakazka.vymeraBm ?? 0;
    const cena = zakazka.cenaZaBm ?? 0;
    riadky.push({
      nazov: zakazka.nazov,
      mnozstvo: `${vymera.toLocaleString("sk-SK")} bm × ${cena.toLocaleString("sk-SK")} €`,
      cena,
      spolu: zaokruhli(vymera * cena),
    });
  } else {
    riadky.push({
      nazov: zakazka.naviac ? "Naviac práce" : "Zmluvná cena",
      mnozstvo: "1",
      cena: zakazka.zmluvnaCena ?? 0,
      spolu: zaokruhli(zakazka.zmluvnaCena ?? 0),
    });
  }

  if (!zakazka.materialVCene) {
    const material = new Map<string, number>();
    for (const zapis of zapisy) {
      if (zapis.stav !== "schvalene" || !jeVJuli(zapis.datum)) continue;
      for (const blok of zapis.bloky) {
        if (blok.zakazkaId !== zakazka.id) continue;
        for (const polozka of blok.material) {
          material.set(polozka.polozkaId, (material.get(polozka.polozkaId) ?? 0) + polozka.mnozstvo);
        }
      }
    }
    for (const [id, mnozstvo] of material) {
      const polozka = katalog.get(id);
      if (!polozka) continue;
      const jednotkova = zaokruhli(polozka.nakup * (1 + polozka.prirazka));
      riadky.push({
        nazov: polozka.nazov,
        mnozstvo: `${mnozstvo.toLocaleString("sk-SK")} ${polozka.jednotka} × ${jednotkova.toLocaleString("sk-SK")} €`,
        cena: jednotkova,
        spolu: zaokruhli(mnozstvo * jednotkova),
      });
    }
  }

  if (zakazka.naviac) {
    const existujePraca = riadky.some((riadok) => riadok.nazov.startsWith("Práca"));
    if (!existujePraca) {
      const cinnost = cinnosti.find((polozka) => polozka.id === "ine");
      if (cinnost) {
        /* riadky práce pribudnú vyššie, ak sú hodiny */
      }
    }
  }

  const zaklad = zaokruhli(riadky.reduce((suma, riadok) => suma + riadok.spolu, 0));
  const dph = zaokruhli(zaklad * DPH);
  return { zakazkaId: zakazka.id, riadky, zaklad, dph, spolu: zaokruhli(zaklad + dph), obdobia: [], fotky: [], doklady: [] };
}

export function upravCasZapisu(zapis: DennyZapis, od: string, koniec: string): DennyZapis {
  const ciel = Math.max(0, zaokruhliNa15(trvanieMinuty(od, koniec, zapis.prestavkaMin)));
  const bloky = zapis.bloky.map((blok) => ({
    ...blok,
    cinnosti: blok.cinnosti.map((cinnost) => ({ ...cinnost })),
  }));
  const aktualne = () => bloky.reduce((suma, blok) => suma + blokMinuty(blok), 0);
  let ochrana = 0;
  while (aktualne() > ciel && ochrana < 400) {
    ochrana += 1;
    let najlepsi: { blok: BlokPrace; index: number; minuty: number } | null = null;
    for (const blok of bloky) {
      blok.cinnosti.forEach((cinnost, index) => {
        if (cinnost.minuty >= 15 && (!najlepsi || cinnost.minuty > najlepsi.minuty)) {
          najlepsi = { blok, index, minuty: cinnost.minuty };
        }
      });
    }
    if (!najlepsi) break;
    const zvoleny = najlepsi as { blok: BlokPrace; index: number; minuty: number };
    zvoleny.blok.cinnosti[zvoleny.index].minuty -= 15;
  }
  const rozdiel = ciel - aktualne();
  if (rozdiel > 0 && bloky[0]) {
    const posledna = bloky[0].cinnosti[bloky[0].cinnosti.length - 1];
    if (posledna) posledna.minuty += rozdiel;
    else bloky[0].cinnosti.push({ cinnostId: "upratovanie", minuty: rozdiel });
  }
  return { ...zapis, od, do: koniec, bloky };
}

export function juloveHodiny(zapisy: DennyZapis[], lenSchvalene = false): number {
  return zapisy.reduce((suma, zapis) => {
    if (!jeVJuli(zapis.datum) || !zapis.do) return suma;
    if (lenSchvalene && zapis.stav !== "schvalene") return suma;
    return suma + zapis.ludia.length * hodinyZMinut(trvanieMinuty(zapis.od, zapis.do, zapis.prestavkaMin));
  }, 0);
}

export function tyzdneVMesiaci(rok: number, mesiac: number): { nazov: string; od: string; do: string }[] {
  const posledny = new Date(rok, mesiac, 0).getDate();
  const vysledok: { nazov: string; od: string; do: string }[] = [];
  let den = 1;
  while (den <= posledny) {
    const od = `${rok}-${dveCifry(mesiac)}-${dveCifry(den)}`;
    const doDna = Math.min(posledny, den + (6 - indexPondelok(od)));
    const dokedy = `${rok}-${dveCifry(mesiac)}-${dveCifry(doDna)}`;
    vysledok.push({
      nazov: den === doDna ? `${den}. ${mesiac}.` : `${den}.–${doDna}. ${mesiac}.`,
      od,
      do: dokedy,
    });
    den = doDna + 1;
  }
  return vysledok;
}

export function hodinyPoTyzdnoch(zapisy: DennyZapis[]) {
  const mesiac = aktualnyMesiac();
  const tyzdne = tyzdneVMesiaci(mesiac.rok, mesiac.mesiac);
  return tyzdne.map((tyzden) => {
    const hodiny = zapisy.reduce((suma, zapis) => {
      if (zapis.datum < tyzden.od || zapis.datum > tyzden.do || !zapis.do) return suma;
      return suma + zapis.ludia.length * hodinyZMinut(trvanieMinuty(zapis.od, zapis.do, zapis.prestavkaMin));
    }, 0);
    return { nazov: tyzden.nazov, hodiny: zaokruhli(hodiny, 1) };
  });
}

export function tonPlanu(percentoPlanu: number): "ok" | "warn" | "bad" {
  if (percentoPlanu > 1) return "bad";
  if (percentoPlanu > 0.9) return "warn";
  return "ok";
}

export function vzorecZisku(): string {
  return "Zisk = tržba − mzdový náklad (hrubá mzda × odvody, vrátane cesty, dovozu a nakladania) − materiál v nákupnej cene − stroje (MH × 18 €).";
}

export function vzorecTrzby(typ: Zakazka["typ"]): string {
  if (typ === "udrzba") return "Tržba = odpracované hodiny na zákazke × fakturačná sadzba každého človeka + materiál s prirážkou. Cesta a nakladanie sa zákazníkovi neúčtujú.";
  if (typ === "realizacia") return "Tržba = zmluvná cena. Naviac práce je samostatná zákazka.";
  if (typ === "m2") return "Tržba = skutočná výmera × cena za m². Materiál je v cene.";
  if (typ === "bm") return "Tržba = výmera v bežných metroch × cena za bm.";
  return "Tržba = dohodnutá časť ročnej ponuky za toto obdobie.";
}
