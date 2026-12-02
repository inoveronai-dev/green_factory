"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { firmaPodlaUrl, nacitajFirmu, predvolenaFirma, ulozFirmu, zmazUlozenuFirmu } from "@/config/firma";
import { obrazokNaText, precitajSumuDokladu } from "@/lib/citanieDokladu";
import { zapisDoHistorie } from "@/lib/data/pravidla";
import {
  getStav,
  nacitajFotku,
  nahradStav,
  normyZaklad,
  pociatocnyStav,
  serializuj,
  subscribe,
  ULOZISKO,
  zlucUlozene,
  zmazVsetkyFotky,
  zmenStav,
} from "@/lib/data";
import { prazdneRozpracovane, type KrokZamestnanca, type Rozpracovane } from "@/lib/rozpracovane";
import type {
  DennyZapis,
  Doklad,
  FirmaNastavenie,
  MaterialPolozka,
  Nastavenia,
  OdpadSadzba,
  SpecifickaPraca,
  StrojDef,
  TerenZaznam,
  Volno,
  Zakazka,
  Zamestnanec,
  ZiadostOZmenu,
} from "@/lib/types";
import { strojProblemy, upravCasZapisu, vypocitajNormy, vypocitajZakazky, ziskZaJul } from "@/lib/vypocty";
import { rozsahMesiaca, vypocitajVyplatyObdobia } from "@/lib/vyplataObdobie";

export { prazdneRozpracovane };
export type { KrokZamestnanca, Rozpracovane };

interface DemoData {
  firma: FirmaNastavenie;
  zapisy: DennyZapis[];
  volno: Volno[];
  vyuctovane: string[];
  vyuctovaneObdobia: string[];
  offline: boolean;
  teren: TerenZaznam[];
  rozpracovane: Rozpracovane;
  doklady: Doklad[];
  zamestnanci: Zamestnanec[];
  zakazky: Zakazka[];
  material: MaterialPolozka[];
  odpad: OdpadSadzba[];
  stroje: StrojDef[];
  specificke: SpecifickaPraca[];
  ziadosti: ZiadostOZmenu[];
  vyplatyStav: Record<string, "caka" | "skontrolovane" | "vyplatene">;
  nastavenia: Nastavenia;
  toast: string | null;
  ukazToast: (text: string) => void;
  reset: () => void;
  setOffline: (hodnota: boolean) => void;
  schvalit: (id: string) => void;
  schvalitBezChyb: (ids: string[]) => void;
  upravZapis: (id: string, od: string, koniec: string) => void;
  pridatZapis: (zapis: DennyZapis) => void;
  oznacitVyuctovane: (id: string) => void;
  oznacitObdobia: (kluce: string[]) => void;
  pridatVolno: (zaznam: Volno) => void;
  ulozZamestnanca: (osoba: Zamestnanec) => void;
  ulozZakazku: (zakazka: Zakazka) => void;
  ulozDoklad: (doklad: Doklad) => void;
  ulozMaterial: (polozka: MaterialPolozka) => void;
  ulozOdpad: (polozka: OdpadSadzba) => void;
  ulozStroj: (polozka: StrojDef) => void;
  ulozSpecificku: (polozka: SpecifickaPraca) => void;
  ulozZiadost: (ziadost: ZiadostOZmenu) => void;
  nastavVyplatu: (kluc: string, stavVyplaty: "caka" | "skontrolovane" | "vyplatene") => void;
  nastavNastavenia: (dalsie: Nastavenia) => void;
  nastavRozpracovane: (dalsie: Rozpracovane | ((stav: Rozpracovane) => Rozpracovane)) => void;
  nastavTerenMarek: (
    zaznam: { zakazkaId: string; ludia: string[]; od: string } | "plan" | "hotovo",
  ) => void;
}

const DemoContext = createContext<DemoData | null>(null);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [firma, setFirma] = useState<FirmaNastavenie>(predvolenaFirma);
  const [toast, setToast] = useState<string | null>(null);
  const [nacitane, setNacitane] = useState(false);
  const [revizia, setRevizia] = useState(0);
  const precitane = useRef(new Set<string>());

  const ukazToast = useCallback((text: string) => {
    setToast(text);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const casovac = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(casovac);
  }, [toast]);

  useEffect(() => subscribe(() => setRevizia((hodnota) => hodnota + 1)), []);

  useEffect(() => {
    setFirma(nacitajFirmu(window.location.search));
    try {
      const raw = window.localStorage.getItem(ULOZISKO);
      if (raw) nahradStav(zlucUlozene(raw), true);
    } catch {
      /* poškodený záznam necháme na pôvodných dátach */
    }
    setNacitane(true);
    setRevizia((hodnota) => hodnota + 1);
  }, []);

  useEffect(() => {
    if (!nacitane) return;
    window.localStorage.setItem(ULOZISKO, JSON.stringify(serializuj(getStav())));
  }, [nacitane, revizia]);

  useEffect(() => {
    document.title = "Green Factory – Denník prác";
  }, [firma.nazov]);

  useEffect(() => {
    if (!nacitane || getStav().offline) return;
    const cakajuce = getStav().doklady.filter(
      (doklad) => doklad.stav === "caka_na_precitanie" && doklad.fotkaId && !precitane.current.has(doklad.id),
    );
    for (const doklad of cakajuce) {
      precitane.current.add(doklad.id);
      const fotkaId = doklad.fotkaId;
      if (!fotkaId) continue;
      void (async () => {
        const blob = await nacitajFotku(fotkaId);
        if (!blob) return;
        const vysledok = await precitajSumuDokladu(await obrazokNaText(blob));
        zmenStav((aktualny) => ({
          ...aktualny,
          doklady: aktualny.doklady.map((polozka) => {
            if (polozka.id !== doklad.id || polozka.stav !== "caka_na_precitanie") return polozka;
            const suma = vysledok.suma;
            return {
              ...polozka,
              suma: suma ?? polozka.suma,
              datum: vysledok.datum || polozka.datum,
              obchod: vysledok.obchod || polozka.obchod,
              ukazkoveCitanie: Boolean(vysledok.ukazkove),
              stav: suma == null ? polozka.stav : polozka.rozdelenie.length ? "priradeny" : "nepriradeny",
            };
          }),
        }));
      })();
    }
  }, [nacitane, revizia]);

  const reset = useCallback(() => {
    void zmazVsetkyFotky();
    window.localStorage.removeItem(ULOZISKO);
    nahradStav(pociatocnyStav());
    zmazUlozenuFirmu();
    const zUrl = firmaPodlaUrl(window.location.search);
    setFirma(zUrl);
    const parametre = new URLSearchParams(window.location.search);
    if (parametre.get("firma") || parametre.get("majitel") || parametre.get("region")) {
      ulozFirmu(zUrl);
    }
    setToast("Demo je obnovené");
  }, []);

  const schvalit = useCallback((id: string) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      zapisy: aktualny.zapisy.map((zapis) => (zapis.id === id ? { ...zapis, stav: "schvalene" } : zapis)),
    }));
    setToast("Deň je schválený");
  }, []);

  const schvalitBezChyb = useCallback((ids: string[]) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      zapisy: aktualny.zapisy.map((zapis) => (ids.includes(zapis.id) ? { ...zapis, stav: "schvalene" } : zapis)),
    }));
    setToast(ids.length ? `Schválené: ${ids.length}` : "Bez chýb niet čo schváliť");
  }, []);

  const upravZapis = useCallback((id: string, od: string, koniec: string) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      zapisy: aktualny.zapisy.map((zapis) =>
        zapis.id === id ? zapisDoHistorie(upravCasZapisu(zapis, od, koniec), "Majiteľ", `Upravil čas na ${od}–${koniec}`) : zapis,
      ),
    }));
    setToast("Zápis je upravený");
  }, []);

  const pridatZapis = useCallback((zapis: DennyZapis) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      zapisy: [zapis, ...aktualny.zapisy.filter((polozka) => polozka.id !== zapis.id)],
    }));
  }, []);

  const oznacitVyuctovane = useCallback((id: string) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      vyuctovane: aktualny.vyuctovane.includes(id) ? aktualny.vyuctovane : [...aktualny.vyuctovane, id],
    }));
    setToast("Označené ako vyúčtované");
  }, []);

  const oznacitObdobia = useCallback((kluce: string[]) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      vyuctovaneObdobia: [...new Set([...aktualny.vyuctovaneObdobia, ...kluce])],
    }));
    setToast("Označené ako vyúčtované");
  }, []);

  const pridatVolno = useCallback((zaznam: Volno) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      volno: [...aktualny.volno.filter((polozka) => polozka.id !== zaznam.id), zaznam],
    }));
    setToast("Voľno je nahlásené");
  }, []);

  const ulozZamestnanca = useCallback((osoba: Zamestnanec) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      zamestnanci: aktualny.zamestnanci.map((polozka) => (polozka.id === osoba.id ? osoba : polozka)),
    }));
    setToast("Údaje sú uložené");
  }, []);

  const ulozZakazku = useCallback((zakazka: Zakazka) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      zakazky: aktualny.zakazky.map((polozka) => (polozka.id === zakazka.id ? zakazka : polozka)),
    }));
  }, []);

  const ulozDoklad = useCallback((doklad: Doklad) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      doklady: [doklad, ...aktualny.doklady.filter((polozka) => polozka.id !== doklad.id)],
    }));
  }, []);

  const ulozMaterial = useCallback((polozka: MaterialPolozka) => {
    zmenStav((aktualny) => {
      const existuje = aktualny.material.some((riadok) => riadok.id === polozka.id);
      return {
        ...aktualny,
        material: existuje
          ? aktualny.material.map((riadok) => (riadok.id === polozka.id ? polozka : riadok))
          : [...aktualny.material, polozka],
      };
    });
  }, []);

  const ulozOdpad = useCallback((polozka: OdpadSadzba) => {
    zmenStav((aktualny) => {
      const existuje = aktualny.odpad.some((riadok) => riadok.id === polozka.id);
      return {
        ...aktualny,
        odpad: existuje ? aktualny.odpad.map((riadok) => (riadok.id === polozka.id ? polozka : riadok)) : [...aktualny.odpad, polozka],
      };
    });
  }, []);

  const ulozStroj = useCallback((polozka: StrojDef) => {
    zmenStav((aktualny) => {
      const existuje = aktualny.stroje.some((riadok) => riadok.id === polozka.id);
      return {
        ...aktualny,
        stroje: existuje ? aktualny.stroje.map((riadok) => (riadok.id === polozka.id ? polozka : riadok)) : [...aktualny.stroje, polozka],
      };
    });
  }, []);

  const ulozSpecificku = useCallback((polozka: SpecifickaPraca) => {
    zmenStav((aktualny) => {
      const existuje = aktualny.specificke.some((riadok) => riadok.id === polozka.id);
      return {
        ...aktualny,
        specificke: existuje
          ? aktualny.specificke.map((riadok) => (riadok.id === polozka.id ? polozka : riadok))
          : [...aktualny.specificke, polozka],
      };
    });
  }, []);

  const ulozZiadost = useCallback((ziadost: ZiadostOZmenu) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      ziadosti: [ziadost, ...aktualny.ziadosti.filter((polozka) => polozka.id !== ziadost.id)],
    }));
  }, []);

  const nastavVyplatu = useCallback((kluc: string, stavVyplaty: "caka" | "skontrolovane" | "vyplatene") => {
    zmenStav((aktualny) => ({
      ...aktualny,
      vyplatyStav: { ...aktualny.vyplatyStav, [kluc]: stavVyplaty },
    }));
    setToast(stavVyplaty === "vyplatene" ? "Označené ako vyplatené" : "Stav výplaty je upravený");
  }, []);

  const nastavNastavenia = useCallback((dalsie: Nastavenia) => {
    zmenStav((aktualny) => ({ ...aktualny, nastavenia: dalsie }));
  }, []);

  const nastavRozpracovane = useCallback(
    (dalsie: Rozpracovane | ((aktualny: Rozpracovane) => Rozpracovane)) => {
      zmenStav((aktualny) => ({
        ...aktualny,
        rozpracovane: typeof dalsie === "function" ? dalsie(aktualny.rozpracovane) : dalsie,
      }));
    },
    [],
  );

  const nastavTerenMarek = useCallback(
    (zaznam: { zakazkaId: string; ludia: string[]; od: string } | "plan" | "hotovo") => {
      zmenStav((aktualny) => {
        const bez = aktualny.teren.filter((polozka) => polozka.id !== "teren-marek" && polozka.id !== "teren-plan");
        if (zaznam === "hotovo") return { ...aktualny, teren: bez };
        if (zaznam === "plan") {
          return {
            ...aktualny,
            teren: [...bez, { id: "teren-plan", ludia: ["marek", "jana"], zakazkaId: "novakovci", od: null, plan: true }],
          };
        }
        return {
          ...aktualny,
          teren: [
            ...bez,
            {
              id: "teren-marek",
              ludia: ["marek", ...zaznam.ludia.filter((id) => id !== "marek")],
              zakazkaId: zaznam.zakazkaId,
              od: zaznam.od,
            },
          ],
        };
      });
    },
    [],
  );

  const setOffline = useCallback((hodnota: boolean) => {
    zmenStav((aktualny) => ({ ...aktualny, offline: hodnota }));
  }, []);

  const stav = getStav();
  const hodnota = useMemo<DemoData>(
    () => ({
      firma,
      zapisy: stav.zapisy,
      volno: stav.volno,
      vyuctovane: stav.vyuctovane,
      vyuctovaneObdobia: stav.vyuctovaneObdobia,
      offline: stav.offline,
      teren: stav.teren,
      rozpracovane: stav.rozpracovane,
      doklady: stav.doklady,
      zamestnanci: stav.zamestnanci,
      zakazky: stav.zakazky,
      material: stav.material,
      odpad: stav.odpad,
      stroje: stav.stroje,
      specificke: stav.specificke,
      ziadosti: stav.ziadosti,
      vyplatyStav: stav.vyplatyStav,
      nastavenia: stav.nastavenia,
      toast,
      ukazToast,
      reset,
      setOffline,
      schvalit,
      schvalitBezChyb,
      upravZapis,
      pridatZapis,
      oznacitVyuctovane,
      oznacitObdobia,
      pridatVolno,
      ulozZamestnanca,
      ulozZakazku,
      ulozDoklad,
      ulozMaterial,
      ulozOdpad,
      ulozStroj,
      ulozSpecificku,
      ulozZiadost,
      nastavVyplatu,
      nastavNastavenia,
      nastavRozpracovane,
      nastavTerenMarek,
    }),
    [
      firma,
      stav,
      toast,
      ukazToast,
      reset,
      setOffline,
      schvalit,
      schvalitBezChyb,
      upravZapis,
      pridatZapis,
      oznacitVyuctovane,
      oznacitObdobia,
      pridatVolno,
      ulozZamestnanca,
      ulozZakazku,
      ulozDoklad,
      ulozMaterial,
      ulozOdpad,
      ulozStroj,
      ulozSpecificku,
      ulozZiadost,
      nastavVyplatu,
      nastavNastavenia,
      nastavRozpracovane,
      nastavTerenMarek,
      revizia,
    ],
  );

  return (
    <DemoContext.Provider value={hodnota}>
      {children}
      {toast ? (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-stone-900 px-4 py-2 text-sm text-white shadow-lg">
          {toast}
        </div>
      ) : null}
    </DemoContext.Provider>
  );
}

export function useDemo() {
  const kontext = useContext(DemoContext);
  if (!kontext) throw new Error("useDemo musí byť vnútri DemoProvider");
  return kontext;
}

export function useVypocty() {
  const { zapisy, zakazky, zamestnanci, material, stroje, doklady, odpad, specificke, vyplatyStav } = useDemo();
  return useMemo(() => {
    const vysledky = vypocitajZakazky(zakazky, zapisy, zamestnanci, material, stroje, "cela", doklady, odpad, specificke);
    const vyplaty = vypocitajVyplatyObdobia(zamestnanci, zapisy, rozsahMesiaca(2026, 7), vyplatyStav);
    const normy = vypocitajNormy(normyZaklad, zapisy);
    const problemy = strojProblemy(zapisy);
    const julovyZisk = ziskZaJul(zakazky, zapisy, zamestnanci, material, stroje, doklady, odpad, specificke);
    return { vysledky, vyplaty, normy, problemy, julovyZisk };
  }, [zapisy, zakazky, zamestnanci, material, stroje, doklady, odpad, specificke, vyplatyStav]);
}
