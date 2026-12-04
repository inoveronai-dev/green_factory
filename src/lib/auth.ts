import type { Zamestnanec } from "@/lib/types";

export type RolaPouzivatela = "admin" | "zamestnanec";

export interface Pouzivatel {
  id: string;
  meno: string;
  rola: RolaPouzivatela;
}

const KLUC = "aktualnyPouzivatel";

export const ADMIN_ID = "michal";

export const administrator: Zamestnanec = {
  id: ADMIN_ID,
  meno: "Michal Benček",
  iniciály: "MB",
  pohlavie: "muz",
  typ: "tpp",
  rola: "Administrátor",
  hodinovaMzda: 0,
  koeficientOdvodov: 1,
  fakturacnaSadzba: 0,
  farba: "#135A2B",
  aktivny: true,
  odmena: {
    sposob: "hodinova",
    obdobie: "mesacne",
    sadzba: 0,
    fix: 0,
    dohodnuteHodiny: 0,
    nakladovaSadzba: 0,
    nakladovaRucne: true,
  },
};

export const adminPouzivatel: Pouzivatel = {
  id: ADMIN_ID,
  meno: "Michal Benček",
  rola: "admin",
};

export function aktualnyPouzivatel(): Pouzivatel | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KLUC);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<Pouzivatel>;
    if (!data.id || !data.meno || (data.rola !== "admin" && data.rola !== "zamestnanec")) return null;
    return { id: data.id, meno: data.meno, rola: data.rola };
  } catch {
    return null;
  }
}

export function prihlas(pouzivatel: Pouzivatel) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KLUC, JSON.stringify(pouzivatel));
}

export function odhlas() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KLUC);
}
