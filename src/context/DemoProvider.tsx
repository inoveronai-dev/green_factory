"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { firmaPodlaUrl, nacitajFirmu, predvolenaFirma, ulozFirmu, zmazUlozenuFirmu } from "@/config/firma";
import {
  dnesVTerene,
  material,
  normyZaklad,
  planDnes,
  stroje,
  volnoPovodne,
  zakazky,
  zamestnanci,
  zapisyPovodne,
} from "@/data/demo";
import type {
  BlokPrace,
  DennyZapis,
  FirmaNastavenie,
  TerenZaznam,
  Volno,
} from "@/lib/types";
import { DEMO_TERAZ, DNES, strojProblemy, upravCasZapisu, vypocitajNormy, vypocitajVyplaty, vypocitajZakazky, ziskZaJul } from "@/lib/vypocty";

const KLUC = "dennik-prac-stav-v1";

export type KrokZamestnanca =
  | "domov"
  | "kde"
  | "kto"
  | "odkedy"
  | "praca"
  | "cinnosti"
  | "material"
  | "stroj"
  | "odchodCas"
  | "odchod"
  | "mnozstva"
  | "po"
  | "koniec"
  | "koniecCas"
  | "odoslane"
  | "mesiac"
  | "doplnit"
  | "volno";

export interface Rozpracovane {
  krok: KrokZamestnanca;
  datum: string;
  zakazkaId: string | null;
  ludia: string[];
  od: string;
  doCasu: string;
  cinnosti: string[];
  vlastnyText: string;
  material: { polozkaId: string; mnozstvo: number }[];
  pouzitStroj: boolean;
  mhOd: number;
  mhDo: number;
  cestaMin: number;
  dovozMin: number;
  nakladanieMin: number;
  prestojMin: number;
  prestavkaMin: number;
  rozdelenie: Record<string, number>;
  mnozstva: Record<string, number>;
  aktualnyOd: string;
  aktualnyDo: string;
  hotove: BlokPrace[];
  prestavkyDna: number;
  prvyOd: string | null;
}

export function prazdneRozpracovane(): Rozpracovane {
  return {
    krok: "domov",
    datum: DNES,
    zakazkaId: planDnes.zakazkaId,
    ludia: [...planDnes.kolegovia],
    od: "7:30",
    doCasu: DEMO_TERAZ,
    cinnosti: [],
    vlastnyText: "",
    material: [],
    pouzitStroj: false,
    mhOd: 2306,
    mhDo: 2308,
    cestaMin: 0,
    dovozMin: 0,
    nakladanieMin: 0,
    prestojMin: 0,
    prestavkaMin: 0,
    rozdelenie: {},
    mnozstva: {},
    aktualnyOd: "7:30",
    aktualnyDo: DEMO_TERAZ,
    hotove: [],
    prestavkyDna: 0,
    prvyOd: null,
  };
}

interface DemoData {
  firma: FirmaNastavenie;
  zapisy: DennyZapis[];
  volno: Volno[];
  vyuctovane: string[];
  offline: boolean;
  teren: TerenZaznam[];
  rozpracovane: Rozpracovane;
  toast: string | null;
  ukazToast: (text: string) => void;
  reset: () => void;
  setOffline: (hodnota: boolean) => void;
  schvalit: (id: string) => void;
  schvalitBezChyb: (ids: string[]) => void;
  upravZapis: (id: string, od: string, koniec: string) => void;
  pridatZapis: (zapis: DennyZapis) => void;
  oznacitVyuctovane: (id: string) => void;
  pridatVolno: (zaznam: Volno) => void;
  nastavRozpracovane: (dalsie: Rozpracovane | ((stav: Rozpracovane) => Rozpracovane)) => void;
  nastavTerenMarek: (
    zaznam: { zakazkaId: string; ludia: string[]; od: string } | "plan" | "hotovo",
  ) => void;
}

const DemoContext = createContext<DemoData | null>(null);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [firma, setFirma] = useState<FirmaNastavenie>(predvolenaFirma);
  const [zapisy, setZapisy] = useState<DennyZapis[]>(zapisyPovodne);
  const [volno, setVolno] = useState<Volno[]>(volnoPovodne);
  const [vyuctovane, setVyuctovane] = useState<string[]>([]);
  const [offline, setOfflineStav] = useState(false);
  const [teren, setTeren] = useState<TerenZaznam[]>(dnesVTerene);
  const [rozpracovane, setRozpracovane] = useState<Rozpracovane>(prazdneRozpracovane);
  const [toast, setToast] = useState<string | null>(null);
  const [nacitane, setNacitane] = useState(false);

  const ukazToast = useCallback((text: string) => {
    setToast(text);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const casovac = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(casovac);
  }, [toast]);

  useEffect(() => {
    setFirma(nacitajFirmu(window.location.search));
    try {
      const raw = window.localStorage.getItem(KLUC);
      if (raw) {
        const data = JSON.parse(raw) as Partial<{
          zapisy: DennyZapis[];
          volno: Volno[];
          vyuctovane: string[];
          offline: boolean;
          teren: TerenZaznam[];
          rozpracovane: Rozpracovane;
        }>;
        if (data.zapisy?.length) setZapisy(data.zapisy);
        if (data.volno) setVolno(data.volno);
        if (data.vyuctovane) setVyuctovane(data.vyuctovane);
        if (typeof data.offline === "boolean") setOfflineStav(data.offline);
        if (data.teren?.length) setTeren(data.teren);
        if (data.rozpracovane?.krok) {
          setRozpracovane({ ...prazdneRozpracovane(), ...data.rozpracovane });
        }
      }
    } catch {
      /* poškodený záznam necháme na pôvodných dátach */
    }
    setNacitane(true);
  }, []);

  useEffect(() => {
    if (!nacitane) return;
    window.localStorage.setItem(
      KLUC,
      JSON.stringify({ zapisy, volno, vyuctovane, offline, teren, rozpracovane }),
    );
  }, [nacitane, zapisy, volno, vyuctovane, offline, teren, rozpracovane]);

  useEffect(() => {
    document.title = `Denník prác · ${firma.nazov}`;
  }, [firma.nazov]);

  const reset = useCallback(() => {
    setZapisy(zapisyPovodne);
    setVolno(volnoPovodne);
    setVyuctovane([]);
    setOfflineStav(false);
    setTeren(dnesVTerene);
    setRozpracovane(prazdneRozpracovane());
    window.localStorage.removeItem(KLUC);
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
    setZapisy((stav) =>
      stav.map((zapis) => (zapis.id === id ? { ...zapis, stav: "schvalene" } : zapis)),
    );
    setToast("Deň je schválený");
  }, []);

  const schvalitBezChyb = useCallback((ids: string[]) => {
    setZapisy((stav) =>
      stav.map((zapis) => (ids.includes(zapis.id) ? { ...zapis, stav: "schvalene" } : zapis)),
    );
    setToast(ids.length ? `Schválené: ${ids.length}` : "Bez chýb niet čo schváliť");
  }, []);

  const upravZapis = useCallback((id: string, od: string, koniec: string) => {
    setZapisy((stav) =>
      stav.map((zapis) => (zapis.id === id ? upravCasZapisu(zapis, od, koniec) : zapis)),
    );
    setToast("Zápis je upravený");
  }, []);

  const pridatZapis = useCallback((zapis: DennyZapis) => {
    setZapisy((stav) => [zapis, ...stav.filter((polozka) => polozka.id !== zapis.id)]);
  }, []);

  const oznacitVyuctovane = useCallback((id: string) => {
    setVyuctovane((stav) => (stav.includes(id) ? stav : [...stav, id]));
    setToast("Označené ako vyúčtované");
  }, []);

  const pridatVolno = useCallback((zaznam: Volno) => {
    setVolno((stav) => [...stav, zaznam]);
    setToast("Voľno je nahlásené");
  }, []);

  const nastavRozpracovane = useCallback(
    (dalsie: Rozpracovane | ((stav: Rozpracovane) => Rozpracovane)) => {
      setRozpracovane((stav) => (typeof dalsie === "function" ? dalsie(stav) : dalsie));
    },
    [],
  );

  const nastavTerenMarek = useCallback(
    (zaznam: { zakazkaId: string; ludia: string[]; od: string } | "plan" | "hotovo") => {
      setTeren((stav) => {
        const bez = stav.filter((polozka) => polozka.id !== "teren-marek" && polozka.id !== "teren-plan");
        if (zaznam === "hotovo") return bez;
        if (zaznam === "plan") {
          return [
            ...bez,
            { id: "teren-plan", ludia: ["marek", "jana"], zakazkaId: "novakovci", od: null, plan: true },
          ];
        }
        return [
          ...bez,
          {
            id: "teren-marek",
            ludia: ["marek", ...zaznam.ludia.filter((id) => id !== "marek")],
            zakazkaId: zaznam.zakazkaId,
            od: zaznam.od,
          },
        ];
      });
    },
    [],
  );

  const hodnota = useMemo<DemoData>(
    () => ({
      firma,
      zapisy,
      volno,
      vyuctovane,
      offline,
      teren,
      rozpracovane,
      toast,
      ukazToast,
      reset,
      setOffline: setOfflineStav,
      schvalit,
      schvalitBezChyb,
      upravZapis,
      pridatZapis,
      oznacitVyuctovane,
      pridatVolno,
      nastavRozpracovane,
      nastavTerenMarek,
    }),
    [
      firma,
      zapisy,
      volno,
      vyuctovane,
      offline,
      teren,
      rozpracovane,
      toast,
      ukazToast,
      reset,
      schvalit,
      schvalitBezChyb,
      upravZapis,
      pridatZapis,
      oznacitVyuctovane,
      pridatVolno,
      nastavRozpracovane,
      nastavTerenMarek,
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
  const { zapisy } = useDemo();
  return useMemo(() => {
    const vysledky = vypocitajZakazky(zakazky, zapisy, zamestnanci, material, stroje, "cela");
    const vyplaty = vypocitajVyplaty(zamestnanci, zapisy);
    const normy = vypocitajNormy(normyZaklad);
    const problemy = strojProblemy(zapisy);
    const julovyZisk = ziskZaJul(zakazky, zapisy, zamestnanci, material, stroje);
    return { vysledky, vyplaty, normy, problemy, julovyZisk };
  }, [zapisy]);
}
