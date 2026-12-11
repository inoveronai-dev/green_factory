import { dniMedzi, posunDen } from "@/lib/data/obdobia";
import { minutyAkoText } from "@/lib/format";
import type { CinnostDef, DennyPlan, DennyZapis, Nastavenia, OpakovanieUdrzby, PlanUloha, PravidelnaUdrzba, Zakazka } from "@/lib/types";
import { casZMinut, minutyCasu } from "@/lib/vypocty";
import { cinnosti } from "@/lib/data/ukazkove";

export const predvoleneNastavenia: Nastavenia = {
  maxDniSpat: 14,
  denOd: "7:30",
  denDo: "16:00",
  prestavkaMin: 30,
  prestavkaOd: "11:30",
  presunMin: 15,
};

export function doplnNastavenia(data?: Partial<Nastavenia> | null): Nastavenia {
  return { ...predvoleneNastavenia, ...(data ?? {}) };
}

export function prazdnaUdrzba(): PravidelnaUdrzba {
  return {
    zapnuta: false,
    opakovanie: "tyzden",
    obvyklyCasMin: 90,
    ukony: [],
    partia: [],
    poznamka: "",
  };
}

export function zoznamCinnosti(vlastne: CinnostDef[] = []): CinnostDef[] {
  const bezIne = cinnosti.filter((polozka) => polozka.id !== "ine");
  const ine = cinnosti.find((polozka) => polozka.id === "ine");
  const nove = vlastne.filter((polozka) => polozka.id !== "ine" && !bezIne.some((zaklad) => zaklad.id === polozka.id));
  return ine ? [...bezIne, ...nove, ine] : [...bezIne, ...nove];
}

export function nazovOpakovania(opakovanie: OpakovanieUdrzby): string {
  if (opakovanie === "tyzden") return "každý týždeň";
  if (opakovanie === "2tyzdne") return "každé 2 týždne";
  if (opakovanie === "3tyzdne") return "každé 3 týždne";
  return "mesačne";
}

function dniOpakovania(opakovanie: OpakovanieUdrzby): number {
  if (opakovanie === "tyzden") return 7;
  if (opakovanie === "2tyzdne") return 14;
  if (opakovanie === "3tyzdne") return 21;
  return 0;
}

export function dalsiTermin(posledny: string, opakovanie: OpakovanieUdrzby): string {
  if (opakovanie !== "mesiac") return posunDen(posledny, dniOpakovania(opakovanie));
  const [rok, mesiac, den] = posledny.split("-").map(Number);
  const dalsi = new Date(Date.UTC(rok, mesiac, 1));
  const poslednyDen = new Date(Date.UTC(dalsi.getUTCFullYear(), dalsi.getUTCMonth() + 1, 0)).getUTCDate();
  const ciel = Math.min(den, poslednyDen).toString().padStart(2, "0");
  const m = (dalsi.getUTCMonth() + 1).toString().padStart(2, "0");
  return `${dalsi.getUTCFullYear()}-${m}-${ciel}`;
}

export function poslednaNavsteva(zakazkaId: string, zapisy: DennyZapis[]): string | null {
  const data = zapisy
    .filter((zapis) => zapis.do && zapis.bloky.some((blok) => blok.zakazkaId === zakazkaId))
    .map((zapis) => zapis.datum)
    .sort();
  return data.at(-1) ?? null;
}

export function terminUdrzby(zakazka: Zakazka, zapisy: DennyZapis[], den: string) {
  if (!zakazka.udrzba?.zapnuta) return { posledny: null as string | null, dalsi: null as string | null, meskanie: 0 };
  const posledny = poslednaNavsteva(zakazka.id, zapisy);
  const dalsi = posledny ? dalsiTermin(posledny, zakazka.udrzba.opakovanie) : den;
  return { posledny, dalsi, meskanie: Math.max(0, dniMedzi(dalsi, den)) };
}

export function jeNaRade(zakazka: Zakazka, zapisy: DennyZapis[], den: string): boolean {
  const termin = terminUdrzby(zakazka, zapisy, den);
  return Boolean(zakazka.udrzba?.zapnuta && termin.dalsi && termin.dalsi <= den);
}

export function vydrzDna(ulohy: PlanUloha[], nastavenia: Nastavenia) {
  const okno = Math.max(0, minutyCasu(nastavenia.denDo) - minutyCasu(nastavenia.denOd) - nastavenia.prestavkaMin);
  const potrebne = ulohy.reduce((suma, uloha) => suma + uloha.trvanieMin, 0) + Math.max(0, ulohy.length - 1) * nastavenia.presunMin;
  const rozdiel = okno - potrebne;
  const text = rozdiel >= 0
    ? `${minutyAkoText(potrebne)} z ${minutyAkoText(okno)} – zmestí sa`
    : `chýba ${minutyAkoText(-rozdiel)}`;
  return { okno, potrebne, rozdiel, text };
}

/** Zoradí úlohy za sebou od začiatku dňa, preskočí prestávku a medzi ne vloží čas na presun. */
export function rozlozDoDna(ulohy: PlanUloha[], nastavenia: Nastavenia): PlanUloha[] {
  const prestavkaOd = minutyCasu(nastavenia.prestavkaOd);
  const prestavkaDo = prestavkaOd + Math.max(0, nastavenia.prestavkaMin);
  let cursor = minutyCasu(nastavenia.denOd);
  return ulohy.map((uloha, index) => {
    if (nastavenia.prestavkaMin > 0 && cursor < prestavkaDo && cursor + uloha.trvanieMin > prestavkaOd) {
      cursor = Math.max(cursor, prestavkaDo);
    }
    const start = cursor;
    const koniec = start + uloha.trvanieMin;
    cursor = koniec;
    if (index < ulohy.length - 1) {
      cursor += nastavenia.presunMin;
      if (nastavenia.prestavkaMin > 0 && cursor > prestavkaOd && cursor < prestavkaDo) cursor = prestavkaDo;
    }
    return { ...uloha, od: casZMinut(start), do: casZMinut(koniec) };
  });
}

export function planNaDen(plany: DennyPlan[], datum: string): DennyPlan | undefined {
  return plany.find((plan) => plan.datum === datum);
}

export function ulohyCloveka(plan: DennyPlan | undefined, zamestnanecId: string): { partiaId: string; ludia: string[]; uloha: PlanUloha }[] {
  if (!plan) return [];
  return plan.partie.flatMap((partia) =>
    partia.ludia.includes(zamestnanecId)
      ? partia.ulohy.map((uloha) => ({ partiaId: partia.id, ludia: partia.ludia, uloha }))
      : [],
  );
}

export function skopirujPartie(partie: DennyPlan["partie"], noveId: (predpona: string) => string): DennyPlan["partie"] {
  return partie.map((partia) => ({
    id: noveId("partia"),
    ludia: [...partia.ludia],
    ulohy: partia.ulohy.map((uloha) => ({
      ...uloha,
      id: noveId("uloha"),
      stav: "caka" as const,
      zapisId: undefined,
    })),
  }));
}

export function planVsSkutocnost(planovaneMin: number, skutocneMin: number) {
  const rozdiel = skutocneMin - planovaneMin;
  return {
    planovaneMin,
    skutocneMin,
    rozdiel,
    vyrazne: Math.abs(rozdiel) > 15,
    text: `naplánované ${minutyAkoText(planovaneMin)} · skutočne ${minutyAkoText(skutocneMin)}`,
  };
}

/** Úlohy z plánu, ktoré v ten deň nikto nezapísal (pre upozornenia na druhý deň). */
export function nezapisaneUlohy(plany: DennyPlan[], zapisy: DennyZapis[], den: string) {
  const plan = planNaDen(plany, den);
  if (!plan) return [] as { zakazkaId: string; datum: string }[];
  return plan.partie.flatMap((partia) =>
    partia.ulohy
      .filter((uloha) => {
        if (uloha.stav === "hotovo" || uloha.zapisId) return false;
        return !zapisy.some((zapis) =>
          zapis.datum === den
          && zapis.do
          && zapis.bloky.some((blok) => blok.zakazkaId === uloha.zakazkaId)
          && zapis.ludia.some((id) => partia.ludia.includes(id)),
        );
      })
      .map((uloha) => ({ zakazkaId: uloha.zakazkaId, datum: den })),
  );
}

export function priemernyCasNavstevy(zakazkaId: string, zapisy: DennyZapis[]): number | null {
  const minuty = zapisy
    .filter((zapis) => zapis.do && zapis.stav === "schvalene")
    .flatMap((zapis) =>
      zapis.bloky
        .filter((blok) => blok.zakazkaId === zakazkaId)
        .map((blok) => {
          const zCinnosti = blok.cinnosti.reduce((suma, cinnost) => suma + cinnost.minuty, 0);
          return blok.pracaMin ?? (zCinnosti || 0);
        }),
    )
    .filter((hodnota) => hodnota > 0);
  if (!minuty.length) return null;
  return Math.round(minuty.reduce((suma, hodnota) => suma + hodnota, 0) / minuty.length / 15) * 15;
}
