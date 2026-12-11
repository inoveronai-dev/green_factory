import type { BlokPrace, FotkaZaznam, JednotkaOdpadu } from "@/lib/types";
import { dnes, terazZaokruhlene } from "@/lib/vypocty";

export type KrokZamestnanca =
  | "domov"
  | "kde"
  | "cast"
  | "kto"
  | "odkedy"
  | "praca"
  | "cinnosti"
  | "material"
  | "stroj"
  | "odpad"
  | "fotka"
  | "doklad"
  | "specificke"
  | "odchodCas"
  | "odchod"
  | "mnozstva"
  | "po"
  | "koniec"
  | "koniecCas"
  | "odoslane"
  | "mesiac"
  | "doplnit"
  | "kalendar"
  | "den"
  | "doplnenie"
  | "doplnenieCas"
  | "doplnenieUprava"
  | "volno"
  | "ulohaHotovo"
  | "dalsia"
  | "suhrnPlanu";

export interface Rozpracovane {
  krok: KrokZamestnanca;
  datum: string;
  zakazkaId: string | null;
  castId: string | null;
  ludia: string[];
  od: string;
  doCasu: string;
  cinnosti: string[];
  vlastnyText: string;
  material: { polozkaId: string; mnozstvo: number }[];
  odpad: { odpadId: string; mnozstvo: number; jednotka?: JednotkaOdpadu }[];
  fotky: FotkaZaznam[];
  specificke: { pracaId: string; mnozstvo: number }[];
  bezRozpisu: boolean;
  pouzitStroj: boolean;
  strojId: string;
  mhOd: number;
  mhDo: number;
  cestaMin: number;
  dovozMin: number;
  nakladanieMin: number;
  prestojMin: number;
  prestavkaMin: number;
  rozdelenie: Record<string, number>;
  mnozstva: Record<string, number>;
  aktualnyOd: string;
  aktualnyDo: string;
  hotove: BlokPrace[];
  prestavkyDna: number;
  prvyOd: string | null;
  doplnaZapisId: string | null;
  denKalendara: string | null;
  /** Úloha z plánu dňa, ktorú zamestnanec práve plní. */
  planUlohaId: string | null;
  poznamkaPlanu: string;
}

export function prazdneRozpracovane(): Rozpracovane {
  const teraz = terazZaokruhlene();
  return {
    krok: "domov",
    datum: dnes(),
    zakazkaId: null,
    castId: "hlavna",
    ludia: [],
    od: teraz,
    doCasu: teraz,
    cinnosti: [],
    vlastnyText: "",
    material: [],
    odpad: [],
    fotky: [],
    specificke: [],
    bezRozpisu: false,
    pouzitStroj: false,
    strojId: "avant",
    mhOd: 2306,
    mhDo: 2308,
    cestaMin: 0,
    dovozMin: 0,
    nakladanieMin: 0,
    prestojMin: 0,
    prestavkaMin: 0,
    rozdelenie: {},
    mnozstva: {},
    aktualnyOd: teraz,
    aktualnyDo: teraz,
    hotove: [],
    prestavkyDna: 0,
    prvyOd: null,
    doplnaZapisId: null,
    denKalendara: null,
    planUlohaId: null,
    poznamkaPlanu: "",
  };
}
