import { zaokruhli } from "@/lib/format";
import type { Odmena, Zamestnanec } from "@/lib/types";

/** Nákladová sadzba za hodinu už vrátane odvodov. */
export function vypocitanaNakladovaSadzba(odmena: Pick<Odmena, "sposob" | "sadzba" | "fix" | "dohodnuteHodiny">, koeficient: number): number {
  if (odmena.sposob === "hodinova") return zaokruhli(odmena.sadzba * koeficient, 4);
  const hodiny = odmena.dohodnuteHodiny > 0 ? odmena.dohodnuteHodiny : 1;
  return zaokruhli((odmena.fix * koeficient) / hodiny, 4);
}

export function nakladNaHodinu(zamestnanec: Zamestnanec): number {
  return zamestnanec.odmena.nakladovaSadzba;
}

export function aplikujNakladovuSadzbu(odmena: Odmena, koeficient: number): Odmena {
  if (odmena.nakladovaRucne) return odmena;
  return { ...odmena, nakladovaSadzba: vypocitanaNakladovaSadzba(odmena, koeficient) };
}
