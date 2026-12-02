import type { Doklad, OdpadSadzba, SpecifickaPraca } from "@/lib/types";

export const odpadPovodny: OdpadSadzba[] = [
  { id: "bio", typ: "bio", nazov: "Bioodpad / zeleň", jednotka: "m3", nakup: 12, predaj: 18 },
  { id: "zemina", typ: "zemina", nazov: "Zemina", jednotka: "t", nakup: 15, predaj: 22 },
  { id: "kamene", typ: "kamene", nazov: "Kamene", jednotka: "t", nakup: 20, predaj: 30 },
  { id: "stavebny", typ: "stavebny", nazov: "Stavebný odpad", jednotka: "vlecka", nakup: 45, predaj: 65 },
  { id: "ine-odpad", typ: "ine", nazov: "Iné", jednotka: "bigbag", nakup: 8, predaj: 14 },
];

export const specifickePovodne: SpecifickaPraca[] = [
  { id: "koberec", nazov: "Pokládka trávneho koberca", jednotka: "m²", cena: 4.5 },
  { id: "trvalka-ks", nazov: "Výsadba trvalky", jednotka: "ks", cena: 1.2 },
  { id: "frezovanie", nazov: "Frézovanie", jednotka: "m²", cena: 3.5 },
];

export const dokladyPovodne: Doklad[] = [
  {
    id: "dok-hornbach",
    fotkaId: null,
    suma: 87.4,
    datum: "2026-07-12",
    obchod: "Hornbach",
    poznamka: "substrát a trvalky",
    pridal: "marek",
    vytvoreny: "2026-07-12T16:10:00.000Z",
    stav: "priradeny",
    rozdelenie: [{ zakazkaId: "novakovci", castId: "hlavna", suma: 87.4 }],
    ukazkoveCitanie: true,
  },
  {
    id: "dok-volny",
    fotkaId: null,
    suma: 24.9,
    datum: "2026-07-11",
    obchod: "Obi",
    poznamka: "",
    pridal: "peter",
    vytvoreny: "2026-07-11T18:00:00.000Z",
    stav: "nepriradeny",
    rozdelenie: [],
  },
  {
    id: "dok-jana-odpad",
    fotkaId: "demo-doklad",
    suma: 36,
    datum: "2026-07-13",
    obchod: "Zberný dvor",
    poznamka: "bioodpad",
    pridal: "jana",
    vytvoreny: "2026-07-13T16:40:00.000Z",
    stav: "priradeny",
    rozdelenie: [{ zakazkaId: "bartos", castId: "hlavna", suma: 36 }],
  },
];

export const kategorijeMaterialu: { id: import("@/lib/types").KategoriaMaterialu; nazov: string }[] = [
  { id: "rastliny-trvalky", nazov: "Rastliny – Trvalky" },
  { id: "rastliny-kriky", nazov: "Rastliny – Kríky" },
  { id: "rastliny-stromy", nazov: "Rastliny – Stromy" },
  { id: "substrat", nazov: "Substrát" },
  { id: "mulc", nazov: "Mulč" },
  { id: "kamen", nazov: "Kameň" },
  { id: "dlazba", nazov: "Dlažba" },
  { id: "travnik", nazov: "Trávnik" },
  { id: "hnojiva", nazov: "Hnojivá" },
  { id: "ine", nazov: "Iné" },
];

export const jednotkyOdpadu: { id: import("@/lib/types").JednotkaOdpadu; nazov: string }[] = [
  { id: "m3", nazov: "m³" },
  { id: "t", nazov: "t" },
  { id: "vlecka", nazov: "vlečka" },
  { id: "bigbag", nazov: "big bag" },
];
