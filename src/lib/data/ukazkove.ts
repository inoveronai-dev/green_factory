import { administrator } from "@/lib/auth";
import { dniMedzi, posunDen } from "@/lib/data/obdobia";
import { trvanieMinuty, blokMinuty, dnes } from "@/lib/vypocty";
import type {
  BlokPrace,
  CinnostDef,
  DennyPlan,
  DennyZapis,
  KategoriaMaterialu,
  MaterialPolozka,
  NormaZaklad,
  Odberatel,
  Odmena,
  PlanDna,
  StrojDef,
  TerenZaznam,
  Volno,
  ZiadostOZmenu,
  Zakazka,
  Zamestnanec,
} from "@/lib/types";

export const FAKTURACNA_SADZBA_PONUKY = 26;
export const MARZA_PONUKY = 0.1;
export const USATRENY_CAS = 14;
export const NAKLAD_AVANT = 18;

function hodinovaOdmena(sadzba: number, obdobie: Odmena["obdobie"], koeficient: number): Odmena {
  return {
    sposob: "hodinova",
    obdobie,
    sadzba,
    fix: 0,
    dohodnuteHodiny: obdobie === "tyzdenne" ? 40 : 160,
    nakladovaSadzba: Math.round(sadzba * koeficient * 100) / 100,
    nakladovaRucne: false,
  };
}

export const zamestnanci: Zamestnanec[] = [
  administrator,
  { id: "marek", meno: "Marek", iniciály: "MA", pohlavie: "muz", typ: "tpp", rola: "Záhradník", hodinovaMzda: 9, koeficientOdvodov: 1.35, fakturacnaSadzba: 26, farba: "#059669", odmena: hodinovaOdmena(9, "mesacne", 1.35) },
  { id: "jana", meno: "Jana", iniciály: "JA", pohlavie: "zena", typ: "tpp", rola: "Záhradníčka", hodinovaMzda: 9, koeficientOdvodov: 1.35, fakturacnaSadzba: 26, farba: "#0f766e", odmena: hodinovaOdmena(9, "mesacne", 1.35) },
  { id: "tomas", meno: "Tomáš", iniciály: "TO", pohlavie: "muz", typ: "tpp", rola: "Záhradník", hodinovaMzda: 10, koeficientOdvodov: 1.35, fakturacnaSadzba: 27, farba: "#0369a1", odmena: { sposob: "fixna", obdobie: "mesacne", sadzba: 0, fix: 1600, dohodnuteHodiny: 160, nakladovaSadzba: 13.5, nakladovaRucne: false } },
  { id: "peter", meno: "Peter", iniciály: "PE", pohlavie: "muz", typ: "tpp", rola: "Vedúci partie", hodinovaMzda: 11, koeficientOdvodov: 1.35, fakturacnaSadzba: 28, farba: "#4338ca", odmena: { sposob: "fixna", obdobie: "mesacne", sadzba: 0, fix: 1760, dohodnuteHodiny: 160, nakladovaSadzba: 14.85, nakladovaRucne: false } },
  { id: "lucia", meno: "Lucia", iniciály: "LU", pohlavie: "zena", typ: "brigada", rola: "Brigádnička", hodinovaMzda: 7, koeficientOdvodov: 1.1, fakturacnaSadzba: 25, farba: "#c2410c", odmena: hodinovaOdmena(7, "tyzdenne", 1.1) },
  { id: "martin", meno: "Martin", iniciály: "MR", pohlavie: "muz", typ: "brigada", rola: "Brigádnik", hodinovaMzda: 7, koeficientOdvodov: 1.1, fakturacnaSadzba: 25, farba: "#be185d", odmena: { sposob: "fix_hodiny", obdobie: "tyzdenne", sadzba: 10, fix: 280, dohodnuteHodiny: 40, nakladovaSadzba: 7.7, nakladovaRucne: false } },
  { id: "lubos", meno: "Ľuboš", iniciály: "ĽU", pohlavie: "muz", typ: "tpp", rola: "Záhradník", hodinovaMzda: 9.5, koeficientOdvodov: 1.35, fakturacnaSadzba: 26, farba: "#0d9488", odmena: hodinovaOdmena(9.5, "mesacne", 1.35) },
];

export const odberateliaPovodne: Odberatel[] = [
  { id: "odb-mesto", nazov: "Mesto (ukážka)", adresa: "Štefánikova trieda 60, Nitra" },
];

const bezHistorie = {
  praca: {},
  rezia: {},
  materialNakup: 0,
  materialPredaj: 0,
  strojeMH: 0,
};

type ZakazkaBezNoveho = Omit<Zakazka, "vyuctovanie" | "prirazkaDokladov" | "casti" | "uctovatStroje">;

const ukonyUdrzby = ["kosenie", "hrabanie", "vyfukanie", "odvoz-travy"];
const partiaUdrzby = ["tomas", "lubos"];

function udrzbaZakazka(
  id: string,
  nazov: string,
  kratky: string,
  adresa: string,
  opakovanie: "tyzden" | "2tyzdne",
  casMin: number,
  odberatelId?: string,
): ZakazkaBezNoveho {
  return {
    id,
    nazov,
    nazovKratky: kratky,
    zakaznik: odberatelId ? "Mesto (ukážka)" : nazov.replace("Údržba – ", ""),
    adresa,
    odberatelId,
    typ: "udrzba",
    stav: "prebieha",
    planovaneHodiny: 80,
    materialVCene: false,
    pripraveneNaVyuctovanie: true,
    obdobieOd: "2026-03",
    obdobieDo: "2026-07",
    historia: { ...bezHistorie },
    udrzba: {
      zapnuta: true,
      opakovanie,
      obvyklyCasMin: casMin,
      ukony: ukonyUdrzby,
      partia: partiaUdrzby,
      poznamka: "",
    },
  };
}

function dokonciZakazku(
  zakazka: ZakazkaBezNoveho,
  doplnok: Partial<Pick<Zakazka, "vyuctovanie" | "prirazkaDokladov" | "casti" | "uctovatStroje">> = {},
): Zakazka {
  return {
    ...zakazka,
    vyuctovanie: doplnok.vyuctovanie ?? "po_dokonceni",
    prirazkaDokladov: doplnok.prirazkaDokladov ?? 0,
    casti: doplnok.casti ?? [{ id: "hlavna", nazov: "Hlavná práca" }],
    uctovatStroje: doplnok.uctovatStroje ?? zakazka.typ === "udrzba",
  };
}

const zakazkyNedokoncene: ZakazkaBezNoveho[] = [
  {
    id: "novakovci",
    nazov: "Údržba záhrady – Novákovci",
    nazovKratky: "Novákovci",
    zakaznik: "Rodina Nováková",
    adresa: "Brezová 18",
    typ: "udrzba",
    stav: "prebieha",
    planovaneHodiny: 110,
    materialVCene: false,
    pripraveneNaVyuctovanie: true,
    obdobieOd: "2026-06",
    obdobieDo: "2026-07",
    historia: { ...bezHistorie },
  },
  {
    id: "mesto",
    nazov: "Údržba parku – Mesto",
    nazovKratky: "Park mesta",
    zakaznik: "Mestský úrad",
    adresa: "Mestský park",
    typ: "mesto",
    stav: "prebieha",
    planovaneHodiny: 100,
    zmluvnaCena: 3480,
    materialVCene: true,
    pripraveneNaVyuctovanie: false,
    obdobieOd: "2026-03",
    obdobieDo: "2026-07",
    historia: {
      praca: { peter: 8, marek: 8, jana: 6 },
      rezia: { peter: 6, marek: 5 },
      materialNakup: 180,
      materialPredaj: 0,
      strojeMH: 4,
    },
  },
  {
    id: "horvath",
    nazov: "Realizácia záhrady – Horváthovci",
    nazovKratky: "Realizácia Horváthovci",
    zakaznik: "Horváthovci",
    adresa: "Pod hájom 7",
    typ: "realizacia",
    stav: "prebieha",
    planovaneHodiny: 400,
    zmluvnaCena: 15000,
    materialVCene: true,
    pripraveneNaVyuctovanie: false,
    obdobieOd: "2026-03",
    obdobieDo: "2026-07",
    historia: {
      praca: { peter: 170, tomas: 160 },
      rezia: { peter: 16, tomas: 17 },
      materialNakup: 7900,
      materialPredaj: 0,
      strojeMH: 62,
    },
  },
  {
    id: "kovac",
    nazov: "Trávnik a terénne úpravy – Kováčovci",
    nazovKratky: "Terénne úpravy Kováčovci",
    zakaznik: "Kováčovci",
    adresa: "Záhradná 4",
    typ: "m2",
    stav: "prebieha",
    planovaneHodiny: 32,
    planovaneDni: 3,
    vymeraM2: 100,
    cenaZaM2: 5,
    materialVCene: true,
    pripraveneNaVyuctovanie: false,
    obdobieOd: "2026-06",
    obdobieDo: "2026-07",
    historia: { ...bezHistorie },
  },
  {
    id: "lipova",
    nazov: "Obruby a záhony – bytový dom Lipová",
    nazovKratky: "Lipová",
    zakaznik: "SVB Lipová",
    adresa: "Lipová 12",
    typ: "bm",
    stav: "prebieha",
    planovaneHodiny: 48,
    vymeraBm: 80,
    cenaZaBm: 22,
    materialVCene: false,
    pripraveneNaVyuctovanie: false,
    obdobieOd: "2026-06",
    obdobieDo: "2026-07",
    historia: { ...bezHistorie },
  },
  {
    id: "benko",
    nazov: "Výsadba ovocného sadu – Benkovci",
    nazovKratky: "Sad Benkovci",
    zakaznik: "Benkovci",
    adresa: "Sadová 2",
    typ: "realizacia",
    stav: "prebieha",
    planovaneHodiny: 96,
    zmluvnaCena: 6400,
    materialVCene: true,
    pripraveneNaVyuctovanie: false,
    obdobieOd: "2026-04",
    obdobieDo: "2026-07",
    historia: {
      praca: { peter: 28, lucia: 12 },
      rezia: { peter: 4 },
      materialNakup: 860,
      materialPredaj: 0,
      strojeMH: 6,
    },
  },
  {
    id: "agro",
    nazov: "Kosenie areálu – firma Agro Servis",
    nazovKratky: "Agro Servis",
    zakaznik: "Agro Servis s.r.o.",
    adresa: "Priemyselná 5",
    typ: "udrzba",
    stav: "prebieha",
    planovaneHodiny: 80,
    materialVCene: false,
    pripraveneNaVyuctovanie: false,
    obdobieOd: "2026-06",
    obdobieDo: "2026-07",
    historia: { ...bezHistorie },
  },
  {
    id: "simko",
    nazov: "Čistenie jazierka – Šimkovci",
    nazovKratky: "Jazierko Šimkovci",
    zakaznik: "Šimkovci",
    adresa: "Pri jazierku 1",
    typ: "udrzba",
    stav: "hotovo",
    planovaneHodiny: 20,
    materialVCene: false,
    pripraveneNaVyuctovanie: true,
    obdobieOd: "2026-07",
    obdobieDo: "2026-07",
    historia: { ...bezHistorie },
  },
  {
    id: "bartos",
    nazov: "Strihanie živých plotov – Bartošovci",
    nazovKratky: "Bartošovci",
    zakaznik: "Bartošovci",
    adresa: "Hlavná 22",
    typ: "udrzba",
    stav: "prebieha",
    planovaneHodiny: 28,
    materialVCene: false,
    pripraveneNaVyuctovanie: false,
    obdobieOd: "2026-07",
    obdobieDo: "2026-07",
    historia: { ...bezHistorie },
  },
  {
    id: "schody",
    nazov: "Naviac práce: schody – Horváthovci",
    nazovKratky: "Schody Horváthovci",
    zakaznik: "Horváthovci",
    adresa: "Pod hájom 7",
    typ: "udrzba",
    stav: "hotovo",
    planovaneHodiny: 4,
    materialVCene: false,
    pripraveneNaVyuctovanie: true,
    naviac: true,
    obdobieOd: "2026-07",
    obdobieDo: "2026-07",
    historia: { ...bezHistorie },
  },
  udrzbaZakazka("udrzba-luzianky", "Údržba – Lužianky", "Lužianky", "Hlavná 12, Lužianky", "tyzden", 90, "odb-mesto"),
  udrzbaZakazka("udrzba-chrenova", "Údržba – Chrenová", "Chrenová", "Chrenová 45, Nitra", "tyzden", 75, "odb-mesto"),
  udrzbaZakazka("udrzba-zobor", "Údržba – Zobor", "Zobor", "Pod Zoborom 8, Nitra", "tyzden", 90, "odb-mesto"),
  udrzbaZakazka("udrzba-klokocina", "Údržba – Klokočina", "Klokočina", "Na Hopku 3, Nitra", "2tyzdne", 120),
  udrzbaZakazka("udrzba-parovske", "Údržba – Párovské Háje", "Párovské Háje", "Párovské Háje 22, Nitra", "2tyzdne", 105),
  udrzbaZakazka("udrzba-mlynarce", "Údržba – Mlynárce", "Mlynárce", "Mlynárce 7, Nitra", "tyzden", 60),
];

export const zakazky: Zakazka[] = zakazkyNedokoncene.map((zakazka) => {
  if (zakazka.id === "novakovci") {
    return dokonciZakazku(zakazka, {
      vyuctovanie: "mesacne",
      prirazkaDokladov: 0,
      casti: [
        { id: "hlavna", nazov: "Pravidelná údržba" },
        { id: "vysadba", nazov: "Výsadba trvaliek (naviac)" },
        { id: "zavlaha", nazov: "Oprava závlahy" },
      ],
    });
  }
  if (zakazka.id === "mesto") return dokonciZakazku(zakazka, { vyuctovanie: "stvrtrocne", uctovatStroje: false });
  if (zakazka.id === "agro") return dokonciZakazku(zakazka, { vyuctovanie: "mesacne", prirazkaDokladov: 10 });
  if (zakazka.id.startsWith("udrzba-")) return dokonciZakazku(zakazka, { vyuctovanie: "mesacne" });
  return dokonciZakazku(zakazka);
});

export const cinnosti: CinnostDef[] = [
  { id: "kosenie", nazov: "Kosenie", ikona: "scissors", mnozstvo: { jednotka: "m²", otazka: "Koľko m² ste pokosili?", navrch: 200 } },
  { id: "hrabanie", nazov: "Hrabanie lístia", ikona: "leaf", mnozstvo: { jednotka: "m²", otazka: "Koľko m² ste pohrabali?", navrch: 150 } },
  { id: "vysadba", nazov: "Výsadba", ikona: "flower", mnozstvo: { jednotka: "ks", otazka: "Koľko kusov ste vysadili?", navrch: 15 } },
  { id: "obruba", nazov: "Obruba", ikona: "brick", mnozstvo: { jednotka: "bm", otazka: "Koľko bežných metrov obruby?", navrch: 12 } },
  { id: "travnik", nazov: "Trávnik", ikona: "grid", mnozstvo: { jednotka: "m²", otazka: "Koľko m² trávnika?", navrch: 40 } },
  { id: "strihanie", nazov: "Strihanie", ikona: "trees", mnozstvo: { jednotka: "bm", otazka: "Koľko bežných metrov plota?", navrch: 20 } },
  { id: "odburinenie", nazov: "Odburinenie", ikona: "leaf" },
  { id: "vyfukanie", nazov: "Vyfúkanie", ikona: "wind" },
  { id: "odvoz-travy", nazov: "Odvoz trávy", ikona: "truck" },
  { id: "jazierko", nazov: "Jazierko", ikona: "waves" },
  { id: "upratovanie", nazov: "Upratovanie", ikona: "sparkles" },
  { id: "ine", nazov: "Iné", ikona: "more" },
];

export const normyZaklad: NormaZaklad[] = [
  { cinnostId: "kosenie", nazov: "Kosenie", jednotkaPopis: "100 m²", jednotka: "m²", zaklad: 100, povodnyOdhadHodin: 0.7, sucetHodin: 162, sucetMnozstva: 18000, pocetMerani: 64 },
  { cinnostId: "obruba", nazov: "Obruba z dlažby", jednotkaPopis: "bm", jednotka: "bm", zaklad: 1, povodnyOdhadHodin: 0.3, sucetHodin: 54, sucetMnozstva: 120, pocetMerani: 12 },
  { cinnostId: "vysadba", nazov: "Výsadba trvaliek", jednotkaPopis: "ks", jednotka: "ks", zaklad: 1, povodnyOdhadHodin: 5 / 60, sucetHodin: 30, sucetMnozstva: 300, pocetMerani: 18, zobrazMinuty: true },
  { cinnostId: "travnik", nazov: "Pokládka trávnika (koberec)", jednotkaPopis: "10 m²", jednotka: "m²", zaklad: 10, povodnyOdhadHodin: 0.8, sucetHodin: 40, sucetMnozstva: 500, pocetMerani: 9 },
  { cinnostId: "hrabanie", nazov: "Hrabanie lístia", jednotkaPopis: "100 m²", jednotka: "m²", zaklad: 100, povodnyOdhadHodin: 0.5, sucetHodin: 60, sucetMnozstva: 10000, pocetMerani: 22 },
  { cinnostId: "strihanie", nazov: "Strihanie živého plota", jednotkaPopis: "bm", jednotka: "bm", zaklad: 1, povodnyOdhadHodin: 0.1, sucetHodin: 60, sucetMnozstva: 400, pocetMerani: 15 },
];

function kategoriaMaterialu(polozka: { id: string; skupina: string; podskupina?: string }): KategoriaMaterialu {
  if (polozka.id === "hnojivo") return "hnojiva";
  if (polozka.podskupina === "Trvalky") return "rastliny-trvalky";
  if (polozka.podskupina === "Kríky") return "rastliny-kriky";
  if (polozka.podskupina === "Stromy") return "rastliny-stromy";
  if (polozka.skupina === "Substrát") return "substrat";
  if (polozka.skupina === "Mulč") return "mulc";
  if (polozka.skupina === "Kameň") return "kamen";
  if (polozka.skupina === "Dlažba") return "dlazba";
  if (polozka.skupina === "Trávnik") return "travnik";
  return "ine";
}

const materialNedokoncene: Omit<MaterialPolozka, "kategoria" | "predaj">[] = [
  { id: "trvalky", nazov: "Trvalky", skupina: "Rastliny", podskupina: "Trvalky", jednotka: "ks", nakup: 3.5, prirazka: 0.3 },
  { id: "okrasne-travy", nazov: "Okrasné trávy", skupina: "Rastliny", podskupina: "Trvalky", jednotka: "ks", nakup: 4.2, prirazka: 0.3 },
  { id: "levandula", nazov: "Levanduľa", skupina: "Rastliny", podskupina: "Trvalky", jednotka: "ks", nakup: 2.8, prirazka: 0.3 },
  { id: "ruze", nazov: "Krovité ruže", skupina: "Rastliny", podskupina: "Kríky", jednotka: "ks", nakup: 8, prirazka: 0.3 },
  { id: "tuje", nazov: "Tuja smaragd", skupina: "Rastliny", podskupina: "Kríky", jednotka: "ks", nakup: 12, prirazka: 0.3 },
  { id: "kriky", nazov: "Okrasné kríky", skupina: "Rastliny", podskupina: "Kríky", jednotka: "ks", nakup: 6.5, prirazka: 0.3 },
  { id: "strom", nazov: "Listnatý strom", skupina: "Rastliny", podskupina: "Stromy", jednotka: "ks", nakup: 28, prirazka: 0.3 },
  { id: "ovocny", nazov: "Ovocný stromček", skupina: "Rastliny", podskupina: "Stromy", jednotka: "ks", nakup: 18, prirazka: 0.3 },
  { id: "substrat", nazov: "Záhradný substrát", skupina: "Substrát", jednotka: "vrece", nakup: 8, prirazka: 0.3 },
  { id: "kompost-v", nazov: "Kompost vrecovaný", skupina: "Substrát", jednotka: "vrece", nakup: 5, prirazka: 0.3 },
  { id: "kompost-t", nazov: "Kompost voľne ložený", skupina: "Substrát", jednotka: "t", nakup: 50, prirazka: 0.3 },
  { id: "mulc", nazov: "Mulčovacia kôra", skupina: "Mulč", jednotka: "vrece", nakup: 4.5, prirazka: 0.3 },
  { id: "kamen", nazov: "Lomový kameň", skupina: "Kameň", jednotka: "t", nakup: 45, prirazka: 0.3 },
  { id: "strk", nazov: "Riečne štrky", skupina: "Kameň", jednotka: "t", nakup: 38, prirazka: 0.3 },
  { id: "dlazba", nazov: "Zámková dlažba", skupina: "Dlažba", jednotka: "m²", nakup: 14, prirazka: 0.3 },
  { id: "obrubnik", nazov: "Záhradný obrubník", skupina: "Dlažba", jednotka: "bm", nakup: 3.2, prirazka: 0.3 },
  { id: "koberec", nazov: "Trávny koberec", skupina: "Trávnik", jednotka: "m²", nakup: 2.2, prirazka: 0.3 },
  { id: "osivo", nazov: "Trávne osivo", skupina: "Trávnik", jednotka: "kg", nakup: 4, prirazka: 0.3 },
  { id: "hnojivo", nazov: "Hnojivo", skupina: "Trávnik", jednotka: "kg", nakup: 2.5, prirazka: 0.3 },
  { id: "textilia", nazov: "Textília proti burine", skupina: "Mulč", jednotka: "m²", nakup: 0.8, prirazka: 0.3 },
];

export const material: MaterialPolozka[] = materialNedokoncene.map((polozka) => ({
  ...polozka,
  kategoria: kategoriaMaterialu(polozka),
  predaj: Math.round(polozka.nakup * (1 + polozka.prirazka) * 100) / 100,
}));

export const skupinyMaterialu = ["Rastliny", "Substrát", "Mulč", "Kameň", "Dlažba", "Trávnik", "Hnojivá", "Iné"];

export const stroje: StrojDef[] = [
  { id: "avant", nazov: "Avant", jednotka: "mh", nakladNaMH: NAKLAD_AVANT, nakladovaSadzba: NAKLAD_AVANT, fakturacnaSadzba: 35 },
  { id: "krovinorez", nazov: "Krovinorez", jednotka: "hodina", nakladNaMH: 4, nakladovaSadzba: 4, fakturacnaSadzba: 8 },
];

export const planDnes: PlanDna = {
  zamestnanecId: "marek",
  zakazkaId: "novakovci",
  kolegovia: ["jana"],
};

export const dnesVTerene: TerenZaznam[] = [
  { id: "teren-peter", ludia: ["peter"], zakazkaId: "mesto", od: "7:00", datum: "2026-07-14" },
  { id: "teren-tomas", ludia: ["tomas"], zakazkaId: "horvath", od: "7:30", datum: "2026-07-14" },
  { id: "teren-martin", ludia: ["martin"], zakazkaId: "agro", od: "8:00", datum: "2026-07-14" },
  { id: "teren-plan", ludia: ["marek", "jana"], zakazkaId: "novakovci", od: null, plan: true, datum: "2026-07-14" },
];

export const volnoPovodne: Volno[] = [
  { id: "v-lucia", zamestnanecId: "lucia", typ: "viac_dni", od: "2026-07-16", do: "2026-07-17", dovod: "Dovolenka" },
  { id: "v-jana-cast", zamestnanecId: "jana", typ: "cast_dna", od: "2026-07-20", do: "2026-07-20", casOd: "12:00", casDo: "16:00", dovod: "Lekár" },
];

type CinnostVstup = [string, number, number?];

interface BlokVstup {
  z: string;
  cast?: string;
  c?: CinnostVstup[];
  ine?: { min: number; nazov: string };
  cesta?: number;
  dovoz?: number;
  nakladanie?: number;
  prestoj?: number;
  mat?: [string, number][];
  mh?: [number, number];
  odpad?: [string, number][];
  specificke?: [string, number][];
  fotky?: { id: string; popis: string; kFakture?: boolean }[];
}

function den(vstup: {
  id: string;
  datum: string;
  ludia: string[];
  zapisal?: string;
  stav?: DennyZapis["stav"];
  od: string;
  do: string | null;
  prestavka?: number;
  bloky: BlokVstup[];
}): DennyZapis {
  const bloky: BlokPrace[] = vstup.bloky.map((blok) => ({
    zakazkaId: blok.z,
    cinnosti: [
      ...(blok.c ?? []).map(([cinnostId, minuty, mnozstvo]) => ({
        cinnostId,
        minuty,
        ...(mnozstvo != null ? { mnozstvo } : {}),
      })),
      ...(blok.ine ? [{ cinnostId: "ine", minuty: blok.ine.min, vlastnyNazov: blok.ine.nazov }] : []),
    ],
    material: (blok.mat ?? []).map(([polozkaId, mnozstvo]) => ({ polozkaId, mnozstvo })),
    stroje: blok.mh ? [{ strojId: "avant", mhOd: blok.mh[0], mhDo: blok.mh[1] }] : [],
    odpad: (blok.odpad ?? []).map(([odpadId, mnozstvo]) => ({ odpadId, mnozstvo })),
    fotky: (blok.fotky ?? []).map((fotka) => ({
      id: fotka.id,
      popis: fotka.popis,
      vytvorena: "2026-07-14T08:00:00.000Z",
      kFakture: fotka.kFakture,
    })),
    specificke: (blok.specificke ?? []).map(([pracaId, mnozstvo]) => ({ pracaId, mnozstvo })),
    castId: blok.cast ?? "hlavna",
    cestaMin: blok.cesta ?? 0,
    dovozMin: blok.dovoz ?? 0,
    nakladanieMin: blok.nakladanie ?? 0,
    prestojMin: blok.prestoj ?? 0,
  }));
  const zapis: DennyZapis = {
    id: vstup.id,
    datum: vstup.datum,
    ludia: vstup.ludia,
    zapisal: vstup.zapisal ?? vstup.ludia[0],
    stav: vstup.stav ?? "schvalene",
    od: vstup.od,
    do: vstup.do,
    prestavkaMin: vstup.prestavka ?? 0,
    bloky,
    historia: [],
  };
  if (zapis.do) {
    const net = trvanieMinuty(zapis.od, zapis.do, zapis.prestavkaMin);
    const suma = bloky.reduce((spolu, blok) => spolu + blokMinuty(blok), 0);
    if (suma !== net) {
      throw new Error(`Zápis ${zapis.id}: súčet blokov ${suma} min ≠ čistý čas ${net} min`);
    }
  }
  return zapis;
}

export const zapisyPovodne: DennyZapis[] = [
  den({
    id: "z-0629-nov", datum: "2026-06-29", ludia: ["marek", "jana"], od: "7:30", do: "15:30", prestavka: 30,
    bloky: [{ z: "novakovci", c: [["kosenie", 180, 400], ["hrabanie", 90, 200], ["strihanie", 60, 20], ["upratovanie", 30]], cesta: 60, nakladanie: 30, mat: [["trvalky", 12]] }],
  }),
  den({
    id: "z-0629-hor", datum: "2026-06-29", ludia: ["peter", "tomas"], od: "7:00", do: "15:30", prestavka: 30,
    bloky: [{ z: "horvath", c: [["vysadba", 180, 30], ["obruba", 150, 10], ["travnik", 60, 15]], cesta: 60, nakladanie: 30, mat: [["ruze", 6], ["substrat", 4]], fotky: [{ id: "demo-trvalky", popis: "Výsadba trvaliek", kFakture: true }] }],
  }),
  den({
    id: "z-0629-agro", datum: "2026-06-29", ludia: ["lucia", "martin"], od: "8:00", do: "14:30", prestavka: 30,
    bloky: [{ z: "agro", c: [["kosenie", 300, 3000]], cesta: 60 }],
  }),
  den({
    id: "z-0630-kov", datum: "2026-06-30", ludia: ["tomas"], od: "7:00", do: "17:30", prestavka: 30,
    bloky: [{ z: "kovac", c: [["travnik", 360, 40], ["upratovanie", 120]], cesta: 60, nakladanie: 60, mat: [["koberec", 50]], mh: [2256, 2256.5] }],
  }),
  den({
    id: "z-0630-lip", datum: "2026-06-30", ludia: ["marek", "jana"], od: "7:30", do: "14:00", prestavka: 30,
    bloky: [{ z: "lipova", c: [["obruba", 240, 16], ["vysadba", 60, 24]], cesta: 60, mat: [["obrubnik", 16], ["trvalky", 24]] }],
  }),
  den({
    id: "z-0630-ben", datum: "2026-06-30", ludia: ["peter"], od: "7:00", do: "15:30", prestavka: 30,
    bloky: [{ z: "benko", c: [["vysadba", 360, 20], ["upratovanie", 60]], cesta: 60, mat: [["ovocny", 8]] }],
  }),
  den({
    id: "z-0630-mes", datum: "2026-06-30", ludia: ["lucia", "martin"], od: "8:00", do: "15:00", prestavka: 30,
    bloky: [{ z: "mesto", c: [["kosenie", 180, 900], ["hrabanie", 120, 500], ["upratovanie", 30]], cesta: 60 }],
  }),
  den({
    id: "z-0701-kov", datum: "2026-07-01", ludia: ["tomas"], od: "7:00", do: "17:30", prestavka: 30,
    bloky: [{ z: "kovac", c: [["travnik", 300, 30], ["upratovanie", 180]], cesta: 60, dovoz: 60, mat: [["substrat", 10], ["kompost-v", 12]], mh: [2256.5, 2257] }],
  }),
  den({
    id: "z-0701-nov", datum: "2026-07-01", ludia: ["marek", "jana"], od: "7:30", do: "15:30", prestavka: 30,
    bloky: [
      { z: "novakovci", c: [["kosenie", 200, 450], ["hrabanie", 70, 180], ["upratovanie", 30]], cesta: 60, nakladanie: 30, mat: [["trvalky", 15], ["mulc", 6]], fotky: [{ id: "demo-travnik", popis: "Pokosený trávnik", kFakture: true }] },
      { z: "novakovci", cast: "vysadba", c: [["vysadba", 60, 15]], specificke: [["trvalka-ks", 15]], fotky: [{ id: "demo-zahon", popis: "Záhon pri vchode" }] },
    ],
  }),
  den({
    id: "z-0701-hor", datum: "2026-07-01", ludia: ["peter"], od: "7:00", do: "15:30", prestavka: 30,
    bloky: [{ z: "horvath", c: [["obruba", 240, 18], ["vysadba", 150, 16]], cesta: 60, nakladanie: 30, mat: [["dlazba", 8]] }],
  }),
  den({
    id: "z-0701-agro", datum: "2026-07-01", ludia: ["lucia", "martin"], od: "8:00", do: "14:30", prestavka: 30,
    bloky: [{ z: "agro", c: [["kosenie", 300, 2800]], cesta: 60 }],
  }),
  den({
    id: "z-0702-kov", datum: "2026-07-02", ludia: ["tomas"], od: "7:00", do: "11:00",
    bloky: [{ z: "kovac", c: [["travnik", 180, 20], ["upratovanie", 60]], mh: [2257, 2257.5] }],
  }),
  den({
    id: "z-0702-sch", datum: "2026-07-02", ludia: ["tomas"], od: "12:00", do: "16:00",
    bloky: [{ z: "schody", ine: { min: 210, nazov: "Betónové schody" }, cesta: 30, mat: [["kamen", 0.4]] }],
  }),
  den({
    id: "z-0702-bar", datum: "2026-07-02", ludia: ["marek", "jana"], od: "7:30", do: "14:30", prestavka: 30,
    bloky: [{ z: "bartos", c: [["strihanie", 330, 50]], cesta: 60 }],
  }),
  den({
    id: "z-0702-ben", datum: "2026-07-02", ludia: ["peter", "lucia"], od: "7:00", do: "15:30", prestavka: 30,
    bloky: [{ z: "benko", c: [["vysadba", 330, 18], ["upratovanie", 90]], cesta: 60, mat: [["ovocny", 6]] }],
  }),
  den({
    id: "z-0702-agro", datum: "2026-07-02", ludia: ["martin"], od: "8:00", do: "13:00",
    bloky: [{ z: "agro", c: [["kosenie", 240, 1500]], cesta: 60 }],
  }),
  den({
    id: "z-0703-mes", datum: "2026-07-03", ludia: ["marek", "jana", "peter"], od: "7:00", do: "15:00", prestavka: 30,
    bloky: [{ z: "mesto", c: [["kosenie", 180, 1200], ["hrabanie", 150, 700], ["upratovanie", 60]], cesta: 60 }],
  }),
  den({
    id: "z-0703-hor", datum: "2026-07-03", ludia: ["tomas"], od: "7:00", do: "15:30", prestavka: 30,
    bloky: [{ z: "horvath", c: [["vysadba", 200, 22], ["travnik", 150, 25], ["upratovanie", 70]], cesta: 60, mh: [2257.5, 2266] }],
  }),
  den({
    id: "z-0703-sim", datum: "2026-07-03", ludia: ["lucia", "martin"], od: "8:00", do: "13:00",
    bloky: [{ z: "simko", c: [["jazierko", 240]], cesta: 60 }],
  }),
  den({
    id: "z-0706-nov", datum: "2026-07-06", ludia: ["marek", "jana"], od: "7:30", do: "15:30", prestavka: 30,
    bloky: [{ z: "novakovci", c: [["kosenie", 180, 380], ["strihanie", 90, 18], ["hrabanie", 60, 150], ["upratovanie", 30]], cesta: 60, nakladanie: 30 }],
  }),
  den({
    id: "z-0706-hor", datum: "2026-07-06", ludia: ["peter", "tomas"], od: "7:00", do: "15:30", prestavka: 30,
    bloky: [{ z: "horvath", c: [["obruba", 200, 14], ["vysadba", 190, 20]], cesta: 60, nakladanie: 30, mat: [["ruze", 4], ["mulc", 10]], mh: [2266, 2274], fotky: [{ id: "demo-horvath", popis: "Záhon u Horváthovcov" }] }],
  }),
  den({
    id: "z-0706-agro", datum: "2026-07-06", ludia: ["lucia", "martin"], od: "8:00", do: "14:30", prestavka: 30,
    bloky: [{ z: "agro", c: [["kosenie", 300, 3200]], cesta: 60 }],
  }),
  den({
    id: "z-0707-hor", datum: "2026-07-07", ludia: ["peter", "tomas"], od: "7:00", do: "15:30", prestavka: 30,
    bloky: [{ z: "horvath", c: [["travnik", 180, 30], ["vysadba", 180, 12], ["upratovanie", 60]], cesta: 60, mh: [2274, 2268] }],
  }),
  den({
    id: "z-0707-nov", datum: "2026-07-07", ludia: ["marek", "jana"], od: "7:30", do: "15:30", prestavka: 30,
    bloky: [{ z: "novakovci", c: [["kosenie", 210, 500], ["hrabanie", 90, 220], ["upratovanie", 60]], cesta: 60, nakladanie: 30 }],
  }),
  den({
    id: "z-0707-mes", datum: "2026-07-07", ludia: ["lucia", "martin"], od: "8:00", do: "15:00", prestavka: 30,
    bloky: [{ z: "mesto", c: [["kosenie", 200, 1000], ["hrabanie", 100, 400], ["upratovanie", 30]], cesta: 60 }],
  }),
  den({
    id: "z-0708-agro", datum: "2026-07-08", ludia: ["lucia"], zapisal: "lucia", stav: "na_kontrolu", od: "8:00", do: "15:00", prestavka: 30,
    bloky: [{ z: "agro", c: [["kosenie", 300, 2600]], cesta: 60, nakladanie: 30 }],
  }),
  den({
    id: "z-0708-lip", datum: "2026-07-08", ludia: ["marek", "jana", "martin"], od: "7:30", do: "14:00", prestavka: 30,
    bloky: [{ z: "lipova", c: [["obruba", 210, 14], ["vysadba", 90, 18]], cesta: 60, mat: [["obrubnik", 14], ["trvalky", 18]] }],
  }),
  den({
    id: "z-0708-hor", datum: "2026-07-08", ludia: ["peter", "tomas"], od: "7:00", do: "15:30", prestavka: 30,
    bloky: [{ z: "horvath", c: [["obruba", 270, 16], ["upratovanie", 120]], cesta: 60, nakladanie: 30 }],
  }),
  den({
    id: "z-0709-tomas", datum: "2026-07-09", ludia: ["tomas"], zapisal: "tomas", stav: "na_kontrolu", od: "7:00", do: null, prestavka: 30,
    bloky: [{ z: "horvath", c: [["vysadba", 180, 10]], cesta: 30 }],
  }),
  den({
    id: "z-0709-bar", datum: "2026-07-09", ludia: ["marek", "jana"], od: "7:30", do: "13:30", prestavka: 30,
    bloky: [{ z: "bartos", c: [["strihanie", 270, 36]], cesta: 60 }],
  }),
  den({
    id: "z-0709-ben", datum: "2026-07-09", ludia: ["peter"], od: "7:00", do: "15:30", prestavka: 30,
    bloky: [{ z: "benko", c: [["vysadba", 330, 16], ["upratovanie", 90]], cesta: 60, mat: [["ovocny", 4]] }],
  }),
  den({
    id: "z-0709-sim", datum: "2026-07-09", ludia: ["lucia", "martin"], od: "8:00", do: "12:30",
    bloky: [{ z: "simko", c: [["jazierko", 210]], cesta: 60 }],
  }),
  den({
    id: "z-0710-jana", datum: "2026-07-10", ludia: ["jana"], zapisal: "jana", od: "7:30", do: "15:30", prestavka: 30,
    bloky: [{ z: "novakovci", c: [["kosenie", 180, 320], ["obruba", 90, 8], ["hrabanie", 60, 100], ["upratovanie", 30]], cesta: 60, nakladanie: 30 }],
  }),
  den({
    id: "z-0710-mes", datum: "2026-07-10", ludia: ["peter", "lucia", "martin"], od: "7:00", do: "15:00", prestavka: 30,
    bloky: [{ z: "mesto", c: [["kosenie", 180, 800], ["hrabanie", 150, 400], ["upratovanie", 60]], cesta: 60 }],
  }),
  den({
    id: "z-0713-nov", datum: "2026-07-13", ludia: ["marek", "jana"], od: "7:30", do: "15:30", prestavka: 30,
    bloky: [
      { z: "novakovci", c: [["kosenie", 140, 360], ["hrabanie", 80, 160], ["upratovanie", 50]], cesta: 60, nakladanie: 60, mh: [2280, 2282] },
      { z: "novakovci", cast: "zavlaha", c: [["upratovanie", 60]], fotky: [{ id: "demo-zavlaha", popis: "Oprava závlahy" }] },
    ],
  }),
  den({
    id: "z-0713-jana", datum: "2026-07-13", ludia: ["jana"], zapisal: "jana", stav: "na_kontrolu", od: "14:00", do: "16:30",
    bloky: [{ z: "bartos", c: [["strihanie", 120, 16]], cesta: 30, odpad: [["bio", 2]], fotky: [{ id: "demo-zahon", popis: "Záhon pri vchode" }] }],
  }),
  den({
    id: "z-0713-peter", datum: "2026-07-13", ludia: ["peter"], zapisal: "peter", stav: "na_kontrolu", od: "7:00", do: "15:30", prestavka: 30,
    bloky: [{ z: "benko", c: [["vysadba", 360, 12], ["upratovanie", 60]], cesta: 60, mh: [2274, 2280] }],
  }),
  den({
    id: "z-0713-agro", datum: "2026-07-13", ludia: ["martin"], od: "8:00", do: "13:30",
    bloky: [{ z: "agro", c: [["kosenie", 270, 1800]], cesta: 60 }],
  }),
  den({
    id: "z-0713-tomas", datum: "2026-07-13", ludia: ["tomas"], od: "7:00", do: "12:00",
    bloky: [{ z: "horvath", c: [["vysadba", 180, 8], ["upratovanie", 60]], cesta: 60 }],
  }),
];

export const ziadostiPovodne: ZiadostOZmenu[] = (() => {
  const povodny = structuredClone(zapisyPovodne.find((zapis) => zapis.id === "z-0710-jana")!);
  const novy = structuredClone(povodny);
  novy.do = "16:00";
  return [
    {
      id: "ziadost-jana-0710",
      zapisId: povodny.id,
      zamestnanecId: "jana",
      kedy: "2026-07-10T16:05:00.000Z",
      povodny,
      novy,
      stav: "caka",
    },
  ];
})();

export function zamestnanec(id: string) {
  return zamestnanci.find((osoba) => osoba.id === id);
}

export function zakazka(id: string) {
  return zakazky.find((polozka) => polozka.id === id);
}

export function menoLudi(ids: string[]) {
  return ids.map((id) => zamestnanec(id)?.meno ?? id).join(", ");
}

export function zobrazAdresu(adresa: string, region: string) {
  return region ? `${adresa}, ${region}` : adresa;
}

/** Deň, ku ktorému sú ukážkové dátumy napísané. Po nahratí sa posunú na dnešok. */
export const UKAZKOVY_DNES = "2026-07-14";

/** Minulé návštevy údržieb, aby „Na rade“ sedelo na zajtra / dnes. */
export const zapisyUdrzbyPovodne: DennyZapis[] = [
  {
    id: "z-udrzba-minule",
    datum: "2026-07-08",
    od: "7:30",
    do: "15:30",
    prestavkaMin: 30,
    ludia: ["tomas", "lubos"],
    zapisal: "tomas",
    stav: "schvalene",
    bloky: [
      { zakazkaId: "udrzba-luzianky", castId: "hlavna", cinnosti: [{ cinnostId: "kosenie", minuty: 90 }], material: [], stroje: [], fotky: [], pracaMin: 90, cestaMin: 0, dovozMin: 0, nakladanieMin: 0, prestojMin: 0 },
      { zakazkaId: "udrzba-chrenova", castId: "hlavna", cinnosti: [{ cinnostId: "kosenie", minuty: 75 }], material: [], stroje: [], fotky: [], pracaMin: 75, cestaMin: 0, dovozMin: 0, nakladanieMin: 0, prestojMin: 0 },
      { zakazkaId: "udrzba-zobor", castId: "hlavna", cinnosti: [{ cinnostId: "kosenie", minuty: 90 }], material: [], stroje: [], fotky: [], pracaMin: 90, cestaMin: 0, dovozMin: 0, nakladanieMin: 0, prestojMin: 0 },
    ],
  },
  {
    id: "z-udrzba-dnes-hotovo",
    datum: "2026-07-14",
    od: "7:30",
    do: "9:15",
    prestavkaMin: 0,
    ludia: ["tomas", "lubos"],
    zapisal: "tomas",
    stav: "na_kontrolu",
    bloky: [
      { zakazkaId: "udrzba-klokocina", castId: "hlavna", cinnosti: [{ cinnostId: "kosenie", minuty: 105 }], material: [], stroje: [], fotky: [], pracaMin: 105, cestaMin: 0, dovozMin: 0, nakladanieMin: 0, prestojMin: 0 },
    ],
  },
];

export const planyPovodne: DennyPlan[] = [
  {
    datum: "2026-07-14",
    partie: [
      {
        id: "partia-dnes",
        ludia: ["tomas", "lubos"],
        ulohy: [
          {
            id: "uloha-dnes-1",
            zakazkaId: "udrzba-klokocina",
            trvanieMin: 120,
            od: "7:30",
            do: "9:30",
            ukony: ukonyUdrzby,
            poznamka: "",
            stav: "hotovo",
            zapisId: "z-udrzba-dnes-hotovo",
          },
          {
            id: "uloha-dnes-2",
            zakazkaId: "udrzba-parovske",
            trvanieMin: 105,
            od: "9:45",
            do: "11:30",
            ukony: ukonyUdrzby,
            poznamka: "",
            stav: "prebieha",
          },
          {
            id: "uloha-dnes-3",
            zakazkaId: "udrzba-mlynarce",
            trvanieMin: 60,
            od: "12:15",
            do: "13:15",
            ukony: ukonyUdrzby,
            poznamka: "Kľúč od brány u suseda",
            stav: "caka",
          },
        ],
      },
    ],
  },
  {
    datum: "2026-07-15",
    partie: [
      {
        id: "partia-zajtra",
        ludia: ["tomas", "lubos"],
        ulohy: [
          {
            id: "uloha-zajtra-1",
            zakazkaId: "udrzba-luzianky",
            trvanieMin: 90,
            od: "7:30",
            do: "9:00",
            ukony: ukonyUdrzby,
            poznamka: "",
            stav: "caka",
          },
          {
            id: "uloha-zajtra-2",
            zakazkaId: "udrzba-chrenova",
            trvanieMin: 75,
            od: "9:15",
            do: "10:30",
            ukony: ukonyUdrzby,
            poznamka: "",
            stav: "caka",
          },
          {
            id: "uloha-zajtra-3",
            zakazkaId: "udrzba-zobor",
            trvanieMin: 90,
            od: "10:45",
            do: "12:15",
            ukony: ukonyUdrzby,
            poznamka: "",
            stav: "caka",
          },
        ],
      },
    ],
  },
];

export function posunUkazkovyDatum(iso: string, dnesIso = dnes()): string {
  return posunDen(iso, dniMedzi(UKAZKOVY_DNES, dnesIso));
}

function posunMesiac(rokMesiac: string, dnesIso: string): string {
  const [rok, mesiac] = rokMesiac.split("-").map(Number);
  const [rokDnes, mesiacDnes] = dnesIso.slice(0, 7).split("-").map(Number);
  const rozdiel = rok * 12 + mesiac - (2026 * 12 + 7);
  const ciel = rokDnes * 12 + mesiacDnes + rozdiel;
  const vysledokRok = Math.floor((ciel - 1) / 12);
  const vysledokMesiac = ((ciel - 1) % 12) + 1;
  return `${vysledokRok}-${vysledokMesiac.toString().padStart(2, "0")}`;
}

/** Posunie dátumy a mesiace ukážky tak, aby „dnes“ ukážky sedel s dneškom zariadenia. */
export function posunUkazkove<T>(data: T, dnesIso = dnes()): T {
  const sDatumami = JSON.stringify(data).replace(/"(\d{4}-\d{2}-\d{2})(T[^"]*)?"/g, (_zhoda, den: string, cas: string | undefined) => {
    return `"${posunUkazkovyDatum(den, dnesIso)}${cas ?? ""}"`;
  });
  const sMesiacmi = sDatumami.replace(/"(20\d{2}-\d{2})"/g, (_zhoda, mesiac: string) => `"${posunMesiac(mesiac, dnesIso)}"`);
  return JSON.parse(sMesiacmi) as T;
}
