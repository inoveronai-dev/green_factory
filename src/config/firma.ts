import type { FirmaNastavenie } from "@/lib/types";

export const predvolenaFirma: FirmaNastavenie = {
  nazov: "Green Factory s.r.o.",
  majitel: "Michal",
  region: "",
};

export const sidloFirmy = {
  ico: "12 345 678",
  dic: "1234567890",
  iban: "SK00 0000 0000 0000 0000 0000",
};

const KLUC = "dennik-prac-firma-v2";

export function nacitajFirmu(search: string): FirmaNastavenie {
  const parametre = new URLSearchParams(search);
  const zUrl = {
    nazov: parametre.get("firma")?.trim() || "",
    majitel: parametre.get("majitel")?.trim() || "",
    region: parametre.get("region")?.trim() || "",
  };
  const ulozena = precitajUlozenu();
  const vysledok: FirmaNastavenie = {
    nazov: zUrl.nazov || ulozena?.nazov || predvolenaFirma.nazov,
    majitel: zUrl.majitel || ulozena?.majitel || predvolenaFirma.majitel,
    region: zUrl.region || ulozena?.region || predvolenaFirma.region,
  };
  if (zUrl.nazov || zUrl.majitel || zUrl.region) {
    ulozFirmu(vysledok);
  }
  return vysledok;
}

function precitajUlozenu(): FirmaNastavenie | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KLUC);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<FirmaNastavenie>;
    if (!data.nazov && !data.majitel) return null;
    return {
      nazov: data.nazov || predvolenaFirma.nazov,
      majitel: data.majitel || predvolenaFirma.majitel,
      region: typeof data.region === "string" ? data.region : predvolenaFirma.region,
    };
  } catch {
    return null;
  }
}

export function ulozFirmu(firma: FirmaNastavenie) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KLUC, JSON.stringify(firma));
}

export function zmazUlozenuFirmu() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KLUC);
}

/** Názov, majiteľ a región len z adresy. Čo v adrese nie je, vráti sa na predvolené. */
export function firmaPodlaUrl(search: string): FirmaNastavenie {
  const parametre = new URLSearchParams(search);
  return {
    nazov: parametre.get("firma")?.trim() || predvolenaFirma.nazov,
    majitel: parametre.get("majitel")?.trim() || predvolenaFirma.majitel,
    region: parametre.get("region")?.trim() || "",
  };
}
