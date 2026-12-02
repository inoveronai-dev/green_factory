import type { Pohlavie, TypZakazky, TypZamestnanca } from "@/lib/types";

export const nazovTypu: Record<TypZakazky, string> = {
  udrzba: "Údržba (na hodiny)",
  realizacia: "Realizácia (pevná cena)",
  m2: "Na m²",
  bm: "Na bm",
  mesto: "Mesto / firma (ročná ponuka)",
};

export const stylTypu: Record<TypZakazky, string> = {
  udrzba: "bg-emerald-50 text-emerald-800",
  realizacia: "bg-sky-50 text-sky-800",
  m2: "bg-amber-50 text-amber-900",
  bm: "bg-teal-50 text-teal-800",
  mesto: "bg-indigo-50 text-indigo-800",
};

export const nazovPomeru: Record<TypZamestnanca, string> = {
  tpp: "TPP",
  brigada: "Brigáda",
};

export const nazovOdmeny = {
  hodinova: "Hodinová",
  fixna: "Fixná",
  fix_hodiny: "Fix + hodiny",
} as const;

export const nazovObdobiaVyplaty = {
  tyzdenne: "Týždenne",
  mesacne: "Mesačne",
} as const;

export function slovoZapisal(pohlavie: Pohlavie | undefined): string {
  return pohlavie === "zena" ? "Zapísala" : "Zapísal";
}
