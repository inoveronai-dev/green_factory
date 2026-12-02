export type TypZamestnanca = "tpp" | "brigada";
export type TypZakazky = "udrzba" | "realizacia" | "m2" | "bm" | "mesto";
export type StavZakazky = "prebieha" | "hotovo";
export type StavZapisu = "schvalene" | "na_kontrolu";

export type Pohlavie = "muz" | "zena";

export interface Zamestnanec {
  id: string;
  meno: string;
  iniciály: string;
  pohlavie: Pohlavie;
  typ: TypZamestnanca;
  rola: string;
  hodinovaMzda: number;
  koeficientOdvodov: number;
  fakturacnaSadzba: number;
  farba: string;
}

export interface HistoriaNakladov {
  praca: Record<string, number>;
  rezia: Record<string, number>;
  materialNakup: number;
  materialPredaj: number;
  strojeMH: number;
}

export interface Zakazka {
  id: string;
  nazov: string;
  nazovKratky: string;
  zakaznik: string;
  adresa: string;
  typ: TypZakazky;
  stav: StavZakazky;
  planovaneHodiny: number;
  planovaneDni?: number;
  zmluvnaCena?: number;
  cenaZaM2?: number;
  vymeraM2?: number;
  cenaZaBm?: number;
  vymeraBm?: number;
  materialVCene: boolean;
  pripraveneNaVyuctovanie: boolean;
  naviac?: boolean;
  /** Mesiac začiatku zákazky, napr. "2026-03". */
  obdobieOd: string;
  /** Mesiac konca / aktuálneho stavu, napr. "2026-07". */
  obdobieDo: string;
  historia: HistoriaNakladov;
}

export interface CinnostDef {
  id: string;
  nazov: string;
  ikona: string;
  mnozstvo?: {
    jednotka: string;
    otazka: string;
    navrch: number;
  };
}

export interface NormaZaklad {
  cinnostId: string;
  nazov: string;
  jednotkaPopis: string;
  jednotka: string;
  zaklad: number;
  povodnyOdhadHodin: number;
  sucetHodin: number;
  sucetMnozstva: number;
  pocetMerani: number;
  zobrazMinuty?: boolean;
}

export interface MaterialPolozka {
  id: string;
  nazov: string;
  skupina: string;
  podskupina?: string;
  jednotka: string;
  nakup: number;
  prirazka: number;
}

export interface StrojDef {
  id: string;
  nazov: string;
  nakladNaMH: number;
}

export interface CinnostZapis {
  cinnostId: string;
  minuty: number;
  mnozstvo?: number;
  vlastnyNazov?: string;
}

export interface MaterialZapis {
  polozkaId: string;
  mnozstvo: number;
}

export interface StrojZapis {
  strojId: string;
  mhOd: number;
  mhDo: number;
}

export interface BlokPrace {
  zakazkaId: string;
  cinnosti: CinnostZapis[];
  material: MaterialZapis[];
  stroje: StrojZapis[];
  cestaMin: number;
  dovozMin: number;
  nakladanieMin: number;
  prestojMin: number;
}

export interface DennyZapis {
  id: string;
  datum: string;
  ludia: string[];
  zapisal: string;
  stav: StavZapisu;
  od: string;
  do: string | null;
  prestavkaMin: number;
  bloky: BlokPrace[];
}

export interface Volno {
  id: string;
  zamestnanecId: string;
  od: string;
  do: string;
}

export interface TerenZaznam {
  id: string;
  ludia: string[];
  zakazkaId: string;
  od: string | null;
  plan?: boolean;
}

export interface PlanDna {
  zamestnanecId: string;
  zakazkaId: string;
  kolegovia: string[];
}

export interface FirmaNastavenie {
  nazov: string;
  majitel: string;
  region: string;
}

export interface OsobaNaZakazke {
  id: string;
  hodinyPraca: number;
  hodinyRezia: number;
  hrubaPraca: number;
  hrubaRezia: number;
  mzdovyNaklad: number;
  trzbaPraca: number;
}

export interface VysledokZakazky {
  zakazkaId: string;
  hodiny: number;
  hodinyPraca: number;
  hodinyRezia: number;
  percentoPlanu: number;
  hrubaMzdaPraca: number;
  hrubaMzdaRezia: number;
  hrubaMzda: number;
  mzdovyNaklad: number;
  materialNakup: number;
  materialPredaj: number;
  strojeMH: number;
  strojeNaklad: number;
  trzba: number;
  zisk: number;
  naivnyZisk: number;
  ludia: OsobaNaZakazke[];
  cinnosti: { cinnostId: string; minuty: number; mnozstvo: number }[];
  material: {
    polozkaId: string;
    mnozstvo: number;
    nakup: number;
    predaj: number;
  }[];
}

export interface DenVyplaty {
  datum: string;
  hodiny: number;
  zakazky: string[];
  stav: StavZapisu;
}

export interface Vyplata {
  zamestnanecId: string;
  hodiny: number;
  hrubaMzda: number;
  dni: number;
  caka: boolean;
  dniRozpis: DenVyplaty[];
}

export interface NormaVysledok extends NormaZaklad {
  normaHodiny: number;
  rozdiel: number;
  maloDat: boolean;
  podcenenie: boolean;
}

export interface StrojProblem {
  zapisId: string;
  datum: string;
  strojId: string;
  mhOd: number;
  mhDo: number;
  predchadzajuce: number;
  ludia: string[];
}

export interface FakturaRiadok {
  nazov: string;
  mnozstvo: string;
  cena: number;
  spolu: number;
}

export interface Faktura {
  zakazkaId: string;
  riadky: FakturaRiadok[];
  zaklad: number;
  dph: number;
  spolu: number;
}
