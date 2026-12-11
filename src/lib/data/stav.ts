import { administrator } from "@/lib/auth";
import { doplnFirmu, predvolenaFirma } from "@/config/firma";
import { prazdneRozpracovane, type Rozpracovane } from "@/lib/rozpracovane";
import { doplnNastavenia } from "@/lib/planovanie";
import type {
  CinnostDef,
  DennyPlan,
  DennyZapis,
  Doklad,
  FirmaNastavenie,
  MaterialPolozka,
  Nastavenia,
  Odberatel,
  OdpadSadzba,
  SpecifickaPraca,
  StrojDef,
  TerenZaznam,
  Volno,
  Zakazka,
  Zamestnanec,
  ZiadostOZmenu,
} from "@/lib/types";
import { dokladyPovodne, odpadPovodny, specifickePovodne } from "@/lib/data/katalogy";
import {
  dnesVTerene,
  material,
  odberateliaPovodne,
  planyPovodne,
  stroje,
  volnoPovodne,
  zakazky,
  zamestnanci,
  zapisyPovodne,
  zapisyUdrzbyPovodne,
  ziadostiPovodne,
  posunUkazkove,
} from "@/lib/data/ukazkove";

export const ULOZISKO = "dennik-prac-stav-v7";

/** Predchádzajúce verzie úložiska – pri štarte sa zmažú. */
export function vymazStareUloziska(ulozisko = ULOZISKO) {
  if (typeof window === "undefined") return;
  const naZmazanie: string[] = [];
  for (let index = 0; index < window.localStorage.length; index++) {
    const kluc = window.localStorage.key(index);
    if (kluc && kluc.startsWith("dennik-prac-stav-v") && kluc !== ulozisko) {
      naZmazanie.push(kluc);
    }
  }
  for (const kluc of naZmazanie) window.localStorage.removeItem(kluc);
}

export interface AppStav {
  zapisy: DennyZapis[];
  volno: Volno[];
  vyuctovane: string[];
  vyuctovaneObdobia: string[];
  offline: boolean;
  teren: TerenZaznam[];
  rozpracovane: Rozpracovane;
  doklady: Doklad[];
  zamestnanci: Zamestnanec[];
  zakazky: Zakazka[];
  material: MaterialPolozka[];
  odpad: OdpadSadzba[];
  stroje: StrojDef[];
  specificke: SpecifickaPraca[];
  ziadosti: ZiadostOZmenu[];
  vyplatyStav: Record<string, "caka" | "skontrolovane" | "vyplatene">;
  nastavenia: Nastavenia;
  firma: FirmaNastavenie;
  plany: DennyPlan[];
  odberatelia: Odberatel[];
  cinnostiVlastne: CinnostDef[];
}

export function cistyStav(firma: FirmaNastavenie = predvolenaFirma, nastavenia: Nastavenia = doplnNastavenia()): AppStav {
  return {
    zapisy: [],
    volno: [],
    vyuctovane: [],
    vyuctovaneObdobia: [],
    offline: false,
    teren: [],
    rozpracovane: prazdneRozpracovane(),
    doklady: [],
    zamestnanci: [structuredClone(administrator)],
    zakazky: [],
    material: structuredClone(material),
    odpad: structuredClone(odpadPovodny),
    stroje: structuredClone(stroje),
    specificke: structuredClone(specifickePovodne),
    ziadosti: [],
    vyplatyStav: {},
    nastavenia: doplnNastavenia(nastavenia),
    firma: doplnFirmu(firma),
    plany: [],
    odberatelia: [],
    cinnostiVlastne: [],
  };
}

export function vytvorUkazkovyStav(firma?: FirmaNastavenie, nastavenia?: Nastavenia): AppStav {
  const posunute = posunUkazkove({
    zapisy: [...zapisyPovodne, ...zapisyUdrzbyPovodne],
    volno: volnoPovodne,
    teren: dnesVTerene,
    doklady: dokladyPovodne,
    zamestnanci,
    zakazky,
    ziadosti: ziadostiPovodne,
    plany: planyPovodne,
    odberatelia: odberateliaPovodne,
  });
  return {
    ...cistyStav(firma, nastavenia),
    zapisy: posunute.zapisy,
    volno: posunute.volno,
    teren: posunute.teren,
    doklady: posunute.doklady,
    zamestnanci: posunute.zamestnanci,
    zakazky: posunute.zakazky,
    ziadosti: posunute.ziadosti,
    plany: posunute.plany,
    odberatelia: posunute.odberatelia,
  };
}

export function pociatocnyStav(): AppStav {
  return vytvorUkazkovyStav();
}

let stav: AppStav = pociatocnyStav();
const posluchaci = new Set<() => void>();

export function subscribe(fn: () => void) {
  posluchaci.add(fn);
  return () => {
    posluchaci.delete(fn);
  };
}

function oznám() {
  posluchaci.forEach((fn) => fn());
}

export function getStav(): AppStav {
  return stav;
}

export function nahradStav(dalsi: AppStav, ticho = false) {
  stav = dalsi;
  if (!ticho) oznám();
}

export function zmenStav(recept: (aktualny: AppStav) => AppStav) {
  stav = recept(stav);
  oznám();
  return stav;
}

export function getZakazky() {
  return stav.zakazky;
}
export function getZamestnanci() {
  return stav.zamestnanci;
}
export function getZapisy() {
  return stav.zapisy;
}
export function getDoklady() {
  return stav.doklady;
}
export function getMaterial() {
  return stav.material;
}
export function getOdpad() {
  return stav.odpad;
}
export function getStroje() {
  return stav.stroje;
}
export function getSpecificke() {
  return stav.specificke;
}
export function getVolno() {
  return stav.volno;
}
export function getZiadosti() {
  return stav.ziadosti;
}
export function getNastavenia() {
  return stav.nastavenia;
}
export function getVyuctovaneObdobia() {
  return stav.vyuctovaneObdobia;
}

export function zamestnanec(id: string) {
  return stav.zamestnanci.find((osoba) => osoba.id === id);
}
export function zakazka(id: string) {
  return stav.zakazky.find((polozka) => polozka.id === id);
}
export function menoLudi(ids: string[]) {
  return ids.map((id) => zamestnanec(id)?.meno ?? id).join(", ");
}

export function saveZapis(zapis: DennyZapis) {
  zmenStav((aktualny) => ({
    ...aktualny,
    zapisy: [zapis, ...aktualny.zapisy.filter((polozka) => polozka.id !== zapis.id)],
  }));
}

export function saveZamestnanec(osoba: Zamestnanec) {
  zmenStav((aktualny) => ({
    ...aktualny,
    zamestnanci: aktualny.zamestnanci.some((polozka) => polozka.id === osoba.id)
      ? aktualny.zamestnanci.map((polozka) => (polozka.id === osoba.id ? osoba : polozka))
      : [...aktualny.zamestnanci, osoba],
  }));
}

export function saveZakazka(zaznam: Zakazka) {
  zmenStav((aktualny) => ({
    ...aktualny,
    zakazky: aktualny.zakazky.some((polozka) => polozka.id === zaznam.id)
      ? aktualny.zakazky.map((polozka) => (polozka.id === zaznam.id ? zaznam : polozka))
      : [...aktualny.zakazky, zaznam],
  }));
}

export function saveDoklad(doklad: Doklad) {
  zmenStav((aktualny) => ({
    ...aktualny,
    doklady: [doklad, ...aktualny.doklady.filter((polozka) => polozka.id !== doklad.id)],
  }));
}

export function saveMaterial(polozka: MaterialPolozka) {
  zmenStav((aktualny) => {
    const existuje = aktualny.material.some((riadok) => riadok.id === polozka.id);
    return {
      ...aktualny,
      material: existuje
        ? aktualny.material.map((riadok) => (riadok.id === polozka.id ? polozka : riadok))
        : [...aktualny.material, polozka],
    };
  });
}

export function saveOdpad(polozka: OdpadSadzba) {
  zmenStav((aktualny) => {
    const existuje = aktualny.odpad.some((riadok) => riadok.id === polozka.id);
    return {
      ...aktualny,
      odpad: existuje ? aktualny.odpad.map((riadok) => (riadok.id === polozka.id ? polozka : riadok)) : [...aktualny.odpad, polozka],
    };
  });
}

export function saveStroj(polozka: StrojDef) {
  zmenStav((aktualny) => {
    const existuje = aktualny.stroje.some((riadok) => riadok.id === polozka.id);
    return {
      ...aktualny,
      stroje: existuje ? aktualny.stroje.map((riadok) => (riadok.id === polozka.id ? polozka : riadok)) : [...aktualny.stroje, polozka],
    };
  });
}

export function saveSpecificku(polozka: SpecifickaPraca) {
  zmenStav((aktualny) => {
    const existuje = aktualny.specificke.some((riadok) => riadok.id === polozka.id);
    return {
      ...aktualny,
      specificke: existuje
        ? aktualny.specificke.map((riadok) => (riadok.id === polozka.id ? polozka : riadok))
        : [...aktualny.specificke, polozka],
    };
  });
}

export function saveVolno(zaznam: Volno) {
  zmenStav((aktualny) => ({
    ...aktualny,
    volno: [...aktualny.volno.filter((polozka) => polozka.id !== zaznam.id), zaznam],
  }));
}

export function saveZiadost(ziadost: ZiadostOZmenu) {
  zmenStav((aktualny) => ({
    ...aktualny,
    ziadosti: [ziadost, ...aktualny.ziadosti.filter((polozka) => polozka.id !== ziadost.id)],
  }));
}

export function nastavNastavenia(dalsie: Nastavenia) {
  zmenStav((aktualny) => ({ ...aktualny, nastavenia: dalsie }));
}

export function serializuj(aktualny: AppStav) {
  return {
    zapisy: aktualny.zapisy,
    volno: aktualny.volno,
    vyuctovane: aktualny.vyuctovane,
    vyuctovaneObdobia: aktualny.vyuctovaneObdobia,
    offline: aktualny.offline,
    teren: aktualny.teren,
    rozpracovane: aktualny.rozpracovane,
    doklady: aktualny.doklady,
    zamestnanci: aktualny.zamestnanci,
    zakazky: aktualny.zakazky,
    material: aktualny.material,
    odpad: aktualny.odpad,
    stroje: aktualny.stroje,
    specificke: aktualny.specificke,
    ziadosti: aktualny.ziadosti,
    vyplatyStav: aktualny.vyplatyStav,
    nastavenia: aktualny.nastavenia,
    firma: aktualny.firma,
    plany: aktualny.plany,
    odberatelia: aktualny.odberatelia,
    cinnostiVlastne: aktualny.cinnostiVlastne,
  };
}

export function zlucUlozene(raw: string): AppStav {
  const zaklad = cistyStav();
  try {
    const data = JSON.parse(raw) as Partial<AppStav>;
    return {
      ...zaklad,
      ...data,
      firma: doplnFirmu(data.firma),
      rozpracovane: { ...prazdneRozpracovane(), ...(data.rozpracovane ?? {}) },
      nastavenia: doplnNastavenia(data.nastavenia),
      plany: data.plany ?? zaklad.plany,
      odberatelia: data.odberatelia ?? zaklad.odberatelia,
      cinnostiVlastne: data.cinnostiVlastne ?? zaklad.cinnostiVlastne,
      zamestnanci: data.zamestnanci ?? zaklad.zamestnanci,
      zakazky: data.zakazky ?? zaklad.zakazky,
      material: data.material ?? zaklad.material,
      odpad: data.odpad ?? zaklad.odpad,
      stroje: data.stroje ?? zaklad.stroje,
      specificke: data.specificke ?? zaklad.specificke,
      zapisy: data.zapisy ?? zaklad.zapisy,
      doklady: data.doklady ?? zaklad.doklady,
      volno: data.volno ?? zaklad.volno,
      teren: data.teren ?? zaklad.teren,
      ziadosti: data.ziadosti ?? zaklad.ziadosti,
    };
  } catch {
    return zaklad;
  }
}

export {
  cinnosti,
  normyZaklad,
  skupinyMaterialu,
  zobrazAdresu,
  posunUkazkovyDatum,
  FAKTURACNA_SADZBA_PONUKY,
  MARZA_PONUKY,
  USATRENY_CAS,
  NAKLAD_AVANT,
} from "@/lib/data/ukazkove";
