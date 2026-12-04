import { nazovMesiaca, posunDen, tyzdenObdobie } from "@/lib/data/obdobia";
import { zaokruhli } from "@/lib/format";
import type { DennyZapis, StavVyplaty, Vyplata, Zamestnanec } from "@/lib/types";
import { dnes, hodinyZMinut, trvanieMinuty } from "@/lib/vypocty";

export interface RozsahVyplaty {
  typ: "tyzden" | "mesiac";
  od: string;
  do: string;
  nazov: string;
  kluc: string;
}

export function rozsahTyzdna(iso: string): RozsahVyplaty {
  const tyzden = tyzdenObdobie(iso);
  return { typ: "tyzden", od: tyzden.od, do: tyzden.do, nazov: tyzden.nazov, kluc: `tyzden:${tyzden.od}` };
}

export function rozsahMesiaca(rok: number, mesiac: number): RozsahVyplaty {
  const od = `${rok}-${mesiac.toString().padStart(2, "0")}-01`;
  const posledny = new Date(Date.UTC(rok, mesiac, 0)).getUTCDate();
  const dokedy = `${rok}-${mesiac.toString().padStart(2, "0")}-${posledny.toString().padStart(2, "0")}`;
  return { typ: "mesiac", od, do: dokedy, nazov: nazovMesiaca(rok, mesiac), kluc: `mesiac:${od.slice(0, 7)}` };
}

export function posunRozsah(rozsah: RozsahVyplaty, smer: number): RozsahVyplaty {
  if (rozsah.typ === "tyzden") return rozsahTyzdna(posunDen(rozsah.od, smer * 7));
  const [rok, mesiac] = rozsah.od.split("-").map(Number);
  const datum = new Date(Date.UTC(rok, mesiac - 1 + smer, 1));
  return rozsahMesiaca(datum.getUTCFullYear(), datum.getUTCMonth() + 1);
}

function dniVRozsahu(zapisy: DennyZapis[], osobaId: string, od: string, dokedy: string) {
  return zapisy
    .filter((zapis) => zapis.ludia.includes(osobaId) && zapis.datum >= od && zapis.datum <= dokedy)
    .map((zapis) => ({
      datum: zapis.datum,
      hodiny: zapis.do ? hodinyZMinut(trvanieMinuty(zapis.od, zapis.do, zapis.prestavkaMin)) : 0,
      zakazky: zapis.bloky.map((blok) => blok.zakazkaId),
      stav: zapis.stav,
    }))
    .sort((a, b) => a.datum.localeCompare(b.datum));
}

function sumaZaTyzden(osoba: Zamestnanec, hodiny: number): number {
  const odmena = osoba.odmena;
  if (odmena.sposob === "hodinova") return zaokruhli(hodiny * odmena.sadzba);
  if (odmena.sposob === "fixna") return zaokruhli(odmena.fix);
  const navyse = Math.max(0, hodiny - odmena.dohodnuteHodiny);
  return zaokruhli(odmena.fix + navyse * odmena.sadzba);
}

function tyzdneVMesiaci(od: string, dokedy: string, hodinyPodlaTyzdna: Map<string, number>, doplnitPrazdne: boolean, lenDoDnes: boolean) {
  const tyzdne = new Map(hodinyPodlaTyzdna);
  if (doplnitPrazdne) {
    let pondelok = tyzdenObdobie(od).od;
    while (pondelok <= dokedy) {
      if (!lenDoDnes || pondelok <= dnes()) {
        if (!tyzdne.has(pondelok)) tyzdne.set(pondelok, 0);
      }
      pondelok = posunDen(pondelok, 7);
    }
  }
  if (lenDoDnes) {
    for (const pondelok of [...tyzdne.keys()]) {
      if (pondelok > dnes()) tyzdne.delete(pondelok);
    }
  }
  return tyzdne;
}

function sumaZaMesiac(osoba: Zamestnanec, hodiny: number, zapisy: DennyZapis[], od: string, dokedy: string): { suma: number; poznamka: string; odhad: number | null } {
  const odmena = osoba.odmena;
  if (odmena.obdobie === "tyzdenne") {
    const tyzdne = new Map<string, number>();
    for (const zapis of zapisy) {
      if (!zapis.ludia.includes(osoba.id) || !zapis.do || zapis.stav !== "schvalene") continue;
      if (zapis.datum < od || zapis.datum > dokedy || zapis.datum > dnes()) continue;
      const tyzden = tyzdenObdobie(zapis.datum).od;
      const hodinyDna = hodinyZMinut(trvanieMinuty(zapis.od, zapis.do, zapis.prestavkaMin));
      tyzdne.set(tyzden, (tyzdne.get(tyzden) ?? 0) + hodinyDna);
    }
    const vsetkyHodiny = new Map<string, number>();
    for (const zapis of zapisy) {
      if (!zapis.ludia.includes(osoba.id) || !zapis.do || zapis.stav !== "schvalene") continue;
      if (zapis.datum < od || zapis.datum > dokedy) continue;
      const tyzden = tyzdenObdobie(zapis.datum).od;
      const hodinyDna = hodinyZMinut(trvanieMinuty(zapis.od, zapis.do, zapis.prestavkaMin));
      vsetkyHodiny.set(tyzden, (vsetkyHodiny.get(tyzden) ?? 0) + hodinyDna);
    }
    const fix = odmena.sposob === "fixna" || odmena.sposob === "fix_hodiny";
    const doDnes = tyzdneVMesiaci(od, dokedy, tyzdne, fix, true);
    const celyMesiac = tyzdneVMesiaci(od, dokedy, vsetkyHodiny, fix, false);
    const suma = [...doDnes.values()].reduce((spolu, hodinyTyzdna) => spolu + sumaZaTyzden(osoba, hodinyTyzdna), 0);
    const odhad = [...celyMesiac.values()].reduce((spolu, hodinyTyzdna) => spolu + sumaZaTyzden(osoba, hodinyTyzdna), 0);
    return { suma: zaokruhli(suma), poznamka: "vypláca sa týždenne", odhad: zaokruhli(odhad) };
  }
  if (odmena.sposob === "hodinova") return { suma: zaokruhli(hodiny * odmena.sadzba), poznamka: "", odhad: null };
  if (odmena.sposob === "fixna") return { suma: zaokruhli(odmena.fix), poznamka: "", odhad: null };
  const navyse = Math.max(0, hodiny - odmena.dohodnuteHodiny);
  return { suma: zaokruhli(odmena.fix + navyse * odmena.sadzba), poznamka: "", odhad: null };
}

export function vypocitajVyplatyObdobia(
  zamestnanci: Zamestnanec[],
  zapisy: DennyZapis[],
  rozsah: RozsahVyplaty,
  vyplatyStav: Record<string, StavVyplaty>,
): Vyplata[] {
  return zamestnanci.map((osoba) => {
    const dniRozpis = dniVRozsahu(zapisy, osoba.id, rozsah.od, rozsah.do);
    const schvalene = dniRozpis.filter((den) => den.stav === "schvalene");
    const hodiny = zaokruhli(schvalene.reduce((suma, den) => suma + den.hodiny, 0), 4);
    const caka = dniRozpis.some((den) => den.stav !== "schvalene");
    let hrubaMzda = 0;
    let poznamka = "";
    let odhadMesiaca: number | undefined;
    if (rozsah.typ === "tyzden" && osoba.odmena.obdobie === "mesacne") {
      poznamka = "vypláca sa mesačne";
      hrubaMzda = 0;
    } else if (rozsah.typ === "tyzden") {
      hrubaMzda = sumaZaTyzden(osoba, hodiny);
    } else {
      const mesiac = sumaZaMesiac(osoba, hodiny, zapisy, rozsah.od, rozsah.do);
      hrubaMzda = mesiac.suma;
      poznamka = mesiac.poznamka;
      if (mesiac.odhad != null) odhadMesiaca = mesiac.odhad;
    }
    const kluc = `${rozsah.kluc}:${osoba.id}`;
    const ulozeny = vyplatyStav[kluc];
    const stavVyplaty: StavVyplaty = caka ? "caka" : ulozeny === "vyplatene" ? "vyplatene" : "skontrolovane";
    return {
      zamestnanecId: osoba.id,
      hodiny,
      hrubaMzda,
      dni: new Set(schvalene.map((den) => den.datum)).size,
      caka,
      dniRozpis,
      sposob: osoba.odmena.sposob,
      obdobie: osoba.odmena.obdobie,
      stavVyplaty,
      poznamka,
      odhadMesiaca,
    };
  });
}
