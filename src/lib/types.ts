export type TypZamestnanca = "tpp" | "brigada";
export type TypZakazky = "udrzba" | "realizacia" | "m2" | "bm" | "mesto";
export type StavZakazky = "prebieha" | "hotovo";
export type StavZapisu = "rozpracovane" | "odoslane" | "na_kontrolu" | "schvalene";
export type Pohlavie = "muz" | "zena";

export type SposobOdmeny = "hodinova" | "fixna" | "fix_hodiny";
export type ObdobieVyplaty = "tyzdenne" | "mesacne";
export type StavVyplaty = "caka" | "skontrolovane" | "vyplatene";

export type VyuctovanieRezim = "mesacne" | "stvrtrocne" | "po_dokonceni";
export type StavObdobia = "otvorene" | "vyuctovane";

export type KategoriaMaterialu =
  | "rastliny-trvalky"
  | "rastliny-kriky"
  | "rastliny-stromy"
  | "substrat"
  | "mulc"
  | "kamen"
  | "dlazba"
  | "travnik"
  | "hnojiva"
  | "ine";

export type TypOdpadu = "bio" | "zemina" | "kamene" | "stavebny" | "ine";
export type JednotkaOdpadu = "m3" | "t" | "vlecka" | "bigbag";
export type JednotkaStroja = "mh" | "hodina";
export type TypVolna = "den" | "viac_dni" | "cast_dna";
export type StavDokladu = "priradeny" | "nepriradeny" | "caka_na_precitanie";
export type StavZiadosti = "caka" | "schvalena" | "zamietnuta";

export interface Odmena {
  sposob: SposobOdmeny;
  obdobie: ObdobieVyplaty;
  /** €/h pri hodinovej odmene a pri hodinách nad rozsah. */
  sadzba: number;
  /** Pevná suma za obdobie výplaty. */
  fix: number;
  /** Dohodnuté hodiny za obdobie výplaty. */
  dohodnuteHodiny: number;
  /** Koľko firmu stojí hodina. Už vrátane odvodov. */
  nakladovaSadzba: number;
  nakladovaRucne: boolean;
}

export interface Zamestnanec {
  id: string;
  meno: string;
  iniciály: string;
  pohlavie: Pohlavie;
  typ: TypZamestnanca;
  rola: string;
  /** Hrubá hodinová sadzba. Pri fixe je to ekvivalent fix ÷ dohodnuté hodiny. */
  hodinovaMzda: number;
  koeficientOdvodov: number;
  fakturacnaSadzba: number;
  farba: string;
  odmena: Odmena;
  /** false = neprihlasuje sa a nejde do partie. História ostáva. */
  aktivny?: boolean;
}

export interface HistoriaNakladov {
  praca: Record<string, number>;
  rezia: Record<string, number>;
  materialNakup: number;
  materialPredaj: number;
  strojeMH: number;
}

export interface CastZakazky {
  id: string;
  nazov: string;
}

export type OpakovanieUdrzby = "tyzden" | "2tyzdne" | "3tyzdne" | "mesiac";

export interface PravidelnaUdrzba {
  zapnuta: boolean;
  opakovanie: OpakovanieUdrzby;
  /** Obvyklý čas práce v minútach, krok 15. */
  obvyklyCasMin: number;
  ukony: string[];
  partia: string[];
  poznamka: string;
}

export type StavPlanUlohy = "caka" | "prebieha" | "hotovo";

export interface PlanUloha {
  id: string;
  zakazkaId: string;
  trvanieMin: number;
  od: string | null;
  do: string | null;
  ukony: string[];
  poznamka: string;
  stav: StavPlanUlohy;
  zapisId?: string;
}

export interface PlanPartia {
  id: string;
  ludia: string[];
  ulohy: PlanUloha[];
}

export interface DennyPlan {
  datum: string;
  partie: PlanPartia[];
}

export interface Odberatel {
  id: string;
  nazov: string;
  adresa: string;
}

export interface Zakazka {
  id: string;
  nazov: string;
  nazovKratky: string;
  zakaznik: string;
  adresa: string;
  /** Spoločný odberateľ, ak sa viac lokalít fakturuje spolu. */
  odberatelId?: string;
  udrzba?: PravidelnaUdrzba;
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
  vyuctovanie: VyuctovanieRezim;
  /** Prirážka na materiál z dokladov, v percentách. */
  prirazkaDokladov: number;
  casti: CastZakazky[];
  /** Či sa stroje účtujú zákazníkovi. Náklad ide do zisku vždy. */
  uctovatStroje: boolean;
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
  kategoria: KategoriaMaterialu;
  skupina: string;
  podskupina?: string;
  jednotka: string;
  nakup: number;
  predaj: number;
  prirazka: number;
  archivovana?: boolean;
}

export interface OdpadSadzba {
  id: string;
  typ: TypOdpadu;
  nazov: string;
  jednotka: JednotkaOdpadu;
  nakup: number;
  predaj: number;
  archivovana?: boolean;
}

export interface StrojDef {
  id: string;
  nazov: string;
  jednotka: JednotkaStroja;
  nakladNaMH: number;
  nakladovaSadzba: number;
  fakturacnaSadzba: number;
  archivovana?: boolean;
}

export interface SpecifickaPraca {
  id: string;
  nazov: string;
  jednotka: string;
  cena: number;
  archivovana?: boolean;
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

export interface OdpadZapis {
  odpadId: string;
  mnozstvo: number;
  jednotka?: JednotkaOdpadu;
}

export interface SpecifickaPracaZapis {
  pracaId: string;
  mnozstvo: number;
}

export interface FotkaZaznam {
  id: string;
  popis: string;
  vytvorena: string;
  /** Či ju majiteľ priloží k faktúre. */
  kFakture?: boolean;
}

export interface BlokPrace {
  zakazkaId: string;
  castId?: string;
  cinnosti: CinnostZapis[];
  material: MaterialZapis[];
  stroje: StrojZapis[];
  odpad?: OdpadZapis[];
  fotky?: FotkaZaznam[];
  specificke?: SpecifickaPracaZapis[];
  /** Práca v minútach, keď zamestnanec preskočil rozpis činností. */
  pracaMin?: number;
  bezRozpisu?: boolean;
  cestaMin: number;
  dovozMin: number;
  nakladanieMin: number;
  prestojMin: number;
}

export interface HistoriaZmeny {
  id: string;
  kedy: string;
  kto: string;
  popis: string;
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
  historia?: HistoriaZmeny[];
}

export interface Volno {
  id: string;
  zamestnanecId: string;
  typ: TypVolna;
  od: string;
  do: string;
  casOd?: string;
  casDo?: string;
  dovod?: string;
}

export interface RozdelenieDokladu {
  zakazkaId: string;
  castId?: string;
  suma: number;
}

export interface Doklad {
  id: string;
  fotkaId: string | null;
  suma: number | null;
  datum: string;
  obchod: string;
  poznamka: string;
  pridal: string;
  vytvoreny: string;
  stav: StavDokladu;
  rozdelenie: RozdelenieDokladu[];
  prilozitKFakture?: boolean;
  ukazkoveCitanie?: boolean;
}

export interface ZiadostOZmenu {
  id: string;
  zapisId: string;
  zamestnanecId: string;
  kedy: string;
  povodny: DennyZapis;
  novy: DennyZapis;
  stav: StavZiadosti;
}

export interface Nastavenia {
  maxDniSpat: number;
  /** Začiatok a koniec pracovného dňa pri rozložení plánu. */
  denOd: string;
  denDo: string;
  prestavkaMin: number;
  prestavkaOd: string;
  /** Presun medzi lokalitami, v minútach. */
  presunMin: number;
}

export interface TerenZaznam {
  id: string;
  ludia: string[];
  zakazkaId: string;
  od: string | null;
  plan?: boolean;
  /** Deň plánu. Staršie záznamy bez dátumu platia pre dnešok. */
  datum?: string;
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
  adresa: string;
  ico: string;
  dic: string;
  icDph: string;
  iban: string;
  email: string;
  telefon: string;
  platitelDph: boolean;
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
  dokladyNakup: number;
  dokladyPredaj: number;
  odpadNakup: number;
  odpadPredaj: number;
  specifickePredaj: number;
  specifickeNaklad: number;
  strojeMH: number;
  strojeNaklad: number;
  strojeTrzba: number;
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
  sposob: SposobOdmeny;
  obdobie: ObdobieVyplaty;
  stavVyplaty: StavVyplaty;
  poznamka: string;
  /** Odhad mesačnej sumy pri týždennej odmene, vrátane zvyšku mesiaca. */
  odhadMesiaca?: number;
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
  fotkaId?: string;
}

export interface FakturaSkupina {
  nazov: string;
  riadky: FakturaRiadok[];
  medzisucet: number;
}

export interface FakturaCast {
  castId: string;
  nazov: string;
  skupiny: FakturaSkupina[];
  medzisucet: number;
}

export interface FakturaObdobieBlok {
  obdobieId: string;
  nazov: string;
  casti: FakturaCast[];
  medzisucet: number;
}

export interface Faktura {
  zakazkaId: string;
  riadky: FakturaRiadok[];
  zaklad: number;
  dph: number;
  spolu: number;
  obdobia: FakturaObdobieBlok[];
  fotky: FotkaZaznam[];
  doklady: Doklad[];
}

export interface ObdobieInfo {
  id: string;
  nazov: string;
  od: string;
  do: string;
}
