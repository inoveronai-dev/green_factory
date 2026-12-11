"use client";

import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { doplnFirmu, predvolenaFirma } from "@/config/firma";
import { aktualnyPouzivatel, odhlas, prihlas, type Pouzivatel } from "@/lib/auth";
import { obrazokNaText, precitajSumuDokladu } from "@/lib/citanieDokladu";
import { zapisDoHistorie } from "@/lib/data/pravidla";
import {
  cistyStav,
  getStav,
  nacitajFotku,
  nahradStav,
  normyZaklad,
  serializuj,
  subscribe,
  ULOZISKO,
  vymazStareUloziska,
  vytvorUkazkovyStav,
  zlucUlozene,
  zmazVsetkyFotky,
  zmenStav,
} from "@/lib/data";
import { prazdneRozpracovane, type KrokZamestnanca, type Rozpracovane } from "@/lib/rozpracovane";
import type {
  CinnostDef,
  DennyPlan,
  DennyZapis,
  Doklad,
  FirmaNastavenie,
  Odberatel,
  PlanUloha,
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
import { zoznamCinnosti } from "@/lib/planovanie";
import { dnes, strojProblemy, upravCasZapisu, vypocitajNormy, vypocitajZakazky, ziskZaJul } from "@/lib/vypocty";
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
  plany: DennyPlan[];
  odberatelia: Odberatel[];
  cinnosti: CinnostDef[];
  pouzivatel: Pouzivatel | null;
  toast: string | null;
  toastAkcia: { popis: string; spusti: () => void } | null;
  ukazToast: (text: string, volby?: { akcia?: string; onAkcia?: () => void; ms?: number }) => void;
  prihlasit: (pouzivatel: Pouzivatel) => void;
  odhlasit: () => void;
  nastavFirmu: (firma: FirmaNastavenie) => void;
  vymazatUkazkove: () => void;
  nahratUkazkove: () => void;
  obnovitZalohu: (raw: string) => void;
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
  nastavTeren: (
    zaznam: { zakazkaId: string; ludia: string[]; od: string } | "hotovo",
  ) => void;
  ulozPlan: (zaznam: TerenZaznam) => void;
  ulozDennyPlan: (plan: DennyPlan) => void;
  nastavUlohu: (datum: string, ulohaId: string, dalsia: Partial<PlanUloha>) => void;
  pridajCinnost: (cinnost: CinnostDef) => void;
  ulozOdberatela: (odberatel: Odberatel) => void;
}

const DemoContext = createContext<DemoData | null>(null);

function Strazca({ nacitane, pouzivatel }: { nacitane: boolean; pouzivatel: Pouzivatel | null }) {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (!nacitane) return;
    if (!pouzivatel && pathname !== "/") {
      router.replace("/");
      return;
    }
    if (pouzivatel && pathname === "/") {
      router.replace(pouzivatel.rola === "admin" ? "/majitel" : "/zamestnanec");
      return;
    }
    if (pouzivatel?.rola === "zamestnanec" && pathname.startsWith("/majitel")) {
      router.replace("/zamestnanec");
    }
  }, [nacitane, pathname, pouzivatel, router]);
  return null;
}

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [pouzivatel, setPouzivatel] = useState<Pouzivatel | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [toastAkcia, setToastAkcia] = useState<{ popis: string; spusti: () => void } | null>(null);
  const [toastMs, setToastMs] = useState(2400);
  const [nacitane, setNacitane] = useState(false);
  const [revizia, setRevizia] = useState(0);
  const precitane = useRef(new Set<string>());

  const ukazToast = useCallback((text: string, volby?: { akcia?: string; onAkcia?: () => void; ms?: number }) => {
    setToast(text);
    setToastAkcia(volby?.akcia && volby.onAkcia ? { popis: volby.akcia, spusti: volby.onAkcia } : null);
    setToastMs(volby?.ms ?? (volby?.akcia ? 5000 : 2400));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const casovac = window.setTimeout(() => {
      setToast(null);
      setToastAkcia(null);
    }, toastMs);
    return () => window.clearTimeout(casovac);
  }, [toast, toastMs]);

  useEffect(() => subscribe(() => setRevizia((hodnota) => hodnota + 1)), []);

  useEffect(() => {
    try {
      vymazStareUloziska(ULOZISKO);
      const raw = window.localStorage.getItem(ULOZISKO);
      nahradStav(raw ? zlucUlozene(raw) : vytvorUkazkovyStav(), true);
    } catch {
      nahradStav(vytvorUkazkovyStav(), true);
    }
    setPouzivatel(aktualnyPouzivatel());
    setNacitane(true);
    setRevizia((hodnota) => hodnota + 1);
  }, []);

  useEffect(() => {
    if (!nacitane) return;
    window.localStorage.setItem(ULOZISKO, JSON.stringify(serializuj(getStav())));
  }, [nacitane, revizia]);

  useEffect(() => {
    document.title = "Green Factory – Denník prác";
  }, []);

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

  const prihlasit = useCallback((dalsi: Pouzivatel) => {
    prihlas(dalsi);
    setPouzivatel(dalsi);
    zmenStav((aktualny) => ({ ...aktualny, rozpracovane: prazdneRozpracovane() }));
    router.push(dalsi.rola === "admin" ? "/majitel" : "/zamestnanec");
  }, [router]);

  const odhlasit = useCallback(() => {
    odhlas();
    setPouzivatel(null);
    zmenStav((aktualny) => ({ ...aktualny, rozpracovane: prazdneRozpracovane() }));
    router.push("/");
  }, [router]);

  const nastavFirmu = useCallback((dalsia: FirmaNastavenie) => {
    zmenStav((aktualny) => ({ ...aktualny, firma: doplnFirmu(dalsia) }));
    setToast("Údaje firmy sú uložené");
  }, []);

  const vymazatUkazkove = useCallback(() => {
    const aktualny = getStav();
    void zmazVsetkyFotky();
    nahradStav(cistyStav(aktualny.firma, aktualny.nastavenia));
    setToast("Ukážkové dáta sú vymazané");
  }, []);

  const nahratUkazkove = useCallback(() => {
    const aktualny = getStav();
    void zmazVsetkyFotky();
    nahradStav(vytvorUkazkovyStav(aktualny.firma, aktualny.nastavenia));
    setToast("Ukážkové dáta sú nahraté");
  }, []);

  const obnovitZalohu = useCallback((raw: string) => {
    nahradStav(zlucUlozene(raw));
    setToast("Záloha je obnovená");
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
      zamestnanci: aktualny.zamestnanci.some((polozka) => polozka.id === osoba.id)
        ? aktualny.zamestnanci.map((polozka) => (polozka.id === osoba.id ? osoba : polozka))
        : [...aktualny.zamestnanci, osoba],
    }));
    setToast("Údaje sú uložené");
  }, []);

  const ulozZakazku = useCallback((zakazka: Zakazka) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      zakazky: aktualny.zakazky.some((polozka) => polozka.id === zakazka.id)
        ? aktualny.zakazky.map((polozka) => (polozka.id === zakazka.id ? zakazka : polozka))
        : [...aktualny.zakazky, zakazka],
    }));
    setToast("Zákazka je uložená");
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

  const nastavTeren = useCallback(
    (zaznam: { zakazkaId: string; ludia: string[]; od: string } | "hotovo") => {
      const ja = aktualnyPouzivatel()?.id;
      if (!ja) return;
      zmenStav((aktualny) => {
        const bez = aktualny.teren.filter((polozka) => polozka.id !== `teren-${ja}`);
        if (zaznam === "hotovo") return { ...aktualny, teren: bez };
        return {
          ...aktualny,
          teren: [
            ...bez,
            {
              id: `teren-${ja}`,
              ludia: [ja, ...zaznam.ludia.filter((id) => id !== ja)],
              zakazkaId: zaznam.zakazkaId,
              od: zaznam.od,
              datum: dnes(),
            },
          ],
        };
      });
    },
    [],
  );

  const ulozPlan = useCallback((zaznam: TerenZaznam) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      teren: [
        ...aktualny.teren.filter(
          (polozka) => !(polozka.plan && polozka.datum === zaznam.datum && polozka.ludia.some((id) => zaznam.ludia.includes(id))),
        ),
        zaznam,
      ],
    }));
    setToast("Deň je naplánovaný");
  }, []);

  const ulozDennyPlan = useCallback((plan: DennyPlan) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      plany: [...aktualny.plany.filter((polozka) => polozka.datum !== plan.datum), plan].sort((a, b) => a.datum.localeCompare(b.datum)),
    }));
  }, []);

  const nastavUlohu = useCallback((datum: string, ulohaId: string, dalsia: Partial<PlanUloha>) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      plany: aktualny.plany.map((plan) => plan.datum !== datum ? plan : {
        ...plan,
        partie: plan.partie.map((partia) => ({
          ...partia,
          ulohy: partia.ulohy.map((uloha) => uloha.id === ulohaId ? { ...uloha, ...dalsia } : uloha),
        })),
      }),
    }));
  }, []);

  const pridajCinnost = useCallback((cinnost: CinnostDef) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      cinnostiVlastne: [...aktualny.cinnostiVlastne.filter((polozka) => polozka.id !== cinnost.id), cinnost],
    }));
  }, []);

  const ulozOdberatela = useCallback((odberatel: Odberatel) => {
    zmenStav((aktualny) => ({
      ...aktualny,
      odberatelia: aktualny.odberatelia.some((polozka) => polozka.id === odberatel.id)
        ? aktualny.odberatelia.map((polozka) => polozka.id === odberatel.id ? odberatel : polozka)
        : [...aktualny.odberatelia, odberatel],
    }));
  }, []);

  const setOffline = useCallback((hodnota: boolean) => {
    zmenStav((aktualny) => ({ ...aktualny, offline: hodnota }));
  }, []);

  const stav = getStav();
  const hodnota = useMemo<DemoData>(
    () => ({
      firma: stav.firma ?? predvolenaFirma,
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
      plany: stav.plany ?? [],
      odberatelia: stav.odberatelia ?? [],
      cinnosti: zoznamCinnosti(stav.cinnostiVlastne ?? []),
      pouzivatel,
      toast,
      toastAkcia,
      ukazToast,
      prihlasit,
      odhlasit,
      nastavFirmu,
      vymazatUkazkove,
      nahratUkazkove,
      obnovitZalohu,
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
      nastavTeren,
      ulozPlan,
      ulozDennyPlan,
      nastavUlohu,
      pridajCinnost,
      ulozOdberatela,
    }),
    [
      stav,
      pouzivatel,
      toast,
      toastAkcia,
      ukazToast,
      prihlasit,
      odhlasit,
      nastavFirmu,
      vymazatUkazkove,
      nahratUkazkove,
      obnovitZalohu,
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
      nastavTeren,
      ulozPlan,
      ulozDennyPlan,
      nastavUlohu,
      pridajCinnost,
      ulozOdberatela,
      revizia,
    ],
  );

  return (
    <>
      <Suspense fallback={null}>
        <Strazca nacitane={nacitane} pouzivatel={pouzivatel} />
      </Suspense>
      {!nacitane ? (
        <div className="p-8 text-stone-500">Načítavam…</div>
      ) : (
    <DemoContext.Provider value={hodnota}>
      {children}
      {toast ? (
        <div className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-stone-900 px-4 py-2 text-sm text-white shadow-lg">
          <span>{toast}</span>
          {toastAkcia ? (
            <button
              type="button"
              className="font-semibold text-emerald-300 underline"
              onClick={() => {
                toastAkcia.spusti();
                setToast(null);
                setToastAkcia(null);
              }}
            >
              {toastAkcia.popis}
            </button>
          ) : null}
        </div>
      ) : null}
    </DemoContext.Provider>
      )}
    </>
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
    const teraz = new Date();
    const vyplaty = vypocitajVyplatyObdobia(zamestnanci, zapisy, rozsahMesiaca(teraz.getFullYear(), teraz.getMonth() + 1), vyplatyStav);
    const normy = vypocitajNormy(normyZaklad, zapisy);
    const problemy = strojProblemy(zapisy);
    const julovyZisk = ziskZaJul(zakazky, zapisy, zamestnanci, material, stroje, doklady, odpad, specificke);
    return { vysledky, vyplaty, normy, problemy, julovyZisk };
  }, [zapisy, zakazky, zamestnanci, material, stroje, doklady, odpad, specificke, vyplatyStav]);
}
