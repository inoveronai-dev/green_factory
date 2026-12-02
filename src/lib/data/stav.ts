import {
  cinnosti,
  dnesVTerene,
  material,
  normyZaklad,
  planDnes,
  skupinyMaterialu,
  stroje,
  volnoPovodne,
  zakazky,
  zamestnanci,
  zapisyPovodne,
  ziadostiPovodne,
  zobrazAdresu,
  FAKTURACNA_SADZBA_PONUKY,
  MARZA_PONUKY,
  USATRENY_CAS,
  NAKLAD_AVANT,
} from "@/data/demo";
import { prazdneRozpracovane, type Rozpracovane } from "@/lib/rozpracovane";
import type {
  DennyZapis,
  Doklad,
  MaterialPolozka,
  Nastavenia,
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

export const ULOZISKO = "dennik-prac-stav-v3";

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
}

export function pociatocnyStav(): AppStav {
  return {
    zapisy: structuredClone(zapisyPovodne),
    volno: structuredClone(volnoPovodne),
    vyuctovane: [],
    vyuctovaneObdobia: [],
    offline: false,
    teren: structuredClone(dnesVTerene),
    rozpracovane: prazdneRozpracovane(),
    doklady: structuredClone(dokladyPovodne),
    zamestnanci: structuredClone(zamestnanci),
    zakazky: structuredClone(zakazky),
    material: structuredClone(material),
    odpad: structuredClone(odpadPovodny),
    stroje: structuredClone(stroje),
    specificke: structuredClone(specifickePovodne),
    ziadosti: structuredClone(ziadostiPovodne),
    vyplatyStav: {},
    nastavenia: { maxDniSpat: 14 },
  };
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
    zamestnanci: aktualny.zamestnanci.map((polozka) => (polozka.id === osoba.id ? osoba : polozka)),
  }));
}

export function saveZakazka(zaznam: Zakazka) {
  zmenStav((aktualny) => ({
    ...aktualny,
    zakazky: aktualny.zakazky.map((polozka) => (polozka.id === zaznam.id ? zaznam : polozka)),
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
  };
}

export function zlucUlozene(raw: string): AppStav {
  const zaklad = pociatocnyStav();
  try {
    const data = JSON.parse(raw) as Partial<AppStav>;
    return {
      ...zaklad,
      ...data,
      rozpracovane: { ...prazdneRozpracovane(), ...(data.rozpracovane ?? {}) },
      nastavenia: { ...zaklad.nastavenia, ...(data.nastavenia ?? {}) },
      zamestnanci: data.zamestnanci?.length ? data.zamestnanci : zaklad.zamestnanci,
      zakazky: data.zakazky?.length ? data.zakazky : zaklad.zakazky,
      material: data.material?.length ? data.material : zaklad.material,
      zapisy: data.zapisy?.length ? data.zapisy : zaklad.zapisy,
    };
  } catch {
    return zaklad;
  }
}

export {
  cinnosti,
  normyZaklad,
  planDnes,
  skupinyMaterialu,
  zobrazAdresu,
  FAKTURACNA_SADZBA_PONUKY,
  MARZA_PONUKY,
  USATRENY_CAS,
  NAKLAD_AVANT,
};
