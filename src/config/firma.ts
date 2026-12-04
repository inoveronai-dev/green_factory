import type { FirmaNastavenie } from "@/lib/types";

export const predvolenaFirma: FirmaNastavenie = {
  nazov: "Green Factory s.r.o.",
  majitel: "Michal Benček",
  region: "",
  adresa: "",
  ico: "",
  dic: "",
  icDph: "",
  iban: "",
  email: "",
  telefon: "",
  platitelDph: true,
};

export function doplnFirmu(data?: Partial<FirmaNastavenie> | null): FirmaNastavenie {
  return { ...predvolenaFirma, ...(data ?? {}) };
}
