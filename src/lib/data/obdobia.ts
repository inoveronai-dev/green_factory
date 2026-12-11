import { denVTyzdni } from "@/lib/format";
import type { ObdobieInfo, VyuctovanieRezim, Zakazka } from "@/lib/types";

const MESIACE = [
  "január",
  "február",
  "marec",
  "apríl",
  "máj",
  "jún",
  "júl",
  "august",
  "september",
  "október",
  "november",
  "december",
];

/** 6. pád: v januári / vo februári / … */
const MESIACE_V = [
  "januári",
  "februári",
  "marci",
  "apríli",
  "máji",
  "júni",
  "júli",
  "auguste",
  "septembri",
  "októbri",
  "novembri",
  "decembri",
];

export function nazovMesiaca(rok: number, mesiac: number): string {
  const nazov = MESIACE[mesiac - 1] ?? "";
  return `${nazov.charAt(0).toUpperCase()}${nazov.slice(1)} ${rok}`;
}

/** „v decembri 2026“ / „vo februári 2026“ (6. pád). */
export function nazovMesiacaV(rok: number, mesiac: number): string {
  const tvar = MESIACE_V[mesiac - 1] ?? "";
  const predlozka = mesiac === 2 ? "vo" : "v";
  return `${predlozka} ${tvar} ${rok}`;
}

/** Len názov mesiaca v 1. páde, malými: „december“. */
export function mesiacNominativ(mesiac: number): string {
  return MESIACE[mesiac - 1] ?? "";
}

export function koniecMesiaca(rokMesiac: string): string {
  const [rok, mesiac] = rokMesiac.split("-").map(Number);
  const posledny = new Date(Date.UTC(rok, mesiac, 0)).getUTCDate();
  return `${rokMesiac}-${posledny.toString().padStart(2, "0")}`;
}

export function posunDen(iso: string, dni: number): string {
  const [rok, mesiac, den] = iso.split("-").map(Number);
  const datum = new Date(Date.UTC(rok, mesiac - 1, den));
  datum.setUTCDate(datum.getUTCDate() + dni);
  const r = datum.getUTCFullYear();
  const m = (datum.getUTCMonth() + 1).toString().padStart(2, "0");
  const d = datum.getUTCDate().toString().padStart(2, "0");
  return `${r}-${m}-${d}`;
}

export function dniMedzi(od: string, dokedy: string): number {
  const [r1, m1, d1] = od.split("-").map(Number);
  const [r2, m2, d2] = dokedy.split("-").map(Number);
  const a = Date.UTC(r1, m1 - 1, d1);
  const b = Date.UTC(r2, m2 - 1, d2);
  return Math.round((b - a) / 86400000);
}

function mesiaceMedzi(od: string, dokedy: string): string[] {
  const [rokOd, mesiacOd] = od.split("-").map(Number);
  const [rokDo, mesiacDo] = dokedy.split("-").map(Number);
  const vysledok: string[] = [];
  let rok = rokOd;
  let mesiac = mesiacOd;
  while (rok < rokDo || (rok === rokDo && mesiac <= mesiacDo)) {
    vysledok.push(`${rok}-${mesiac.toString().padStart(2, "0")}`);
    mesiac += 1;
    if (mesiac > 12) {
      mesiac = 1;
      rok += 1;
    }
  }
  return vysledok;
}

export function stvrtrokZMesiaca(rokMesiac: string): string {
  const [rok, mesiac] = rokMesiac.split("-").map(Number);
  return `${rok}-Q${Math.ceil(mesiac / 3)}`;
}

export function nazovStvrtroka(id: string): string {
  const [rok, kvartal] = id.split("-Q");
  return `${kvartal}. štvrťrok ${rok}`;
}

export function hraniceStvrtroka(id: string): { od: string; do: string } {
  const [rokText, kvartalText] = id.split("-Q");
  const kvartal = Number(kvartalText);
  const odMesiaca = (kvartal - 1) * 3 + 1;
  const doMesiaca = odMesiaca + 2;
  const od = `${rokText}-${odMesiaca.toString().padStart(2, "0")}`;
  const dokedy = `${rokText}-${doMesiaca.toString().padStart(2, "0")}`;
  return { od: `${od}-01`, do: koniecMesiaca(dokedy) };
}

export function obdobiaZakazky(zakazka: Pick<Zakazka, "vyuctovanie" | "obdobieOd" | "obdobieDo">, datumy: string[] = []): ObdobieInfo[] {
  const mesiaceZapisov = datumy.map((datum) => datum.slice(0, 7));
  const od = [zakazka.obdobieOd, ...mesiaceZapisov].sort()[0] ?? zakazka.obdobieOd;
  const dokedy = [zakazka.obdobieDo, ...mesiaceZapisov].sort().at(-1) ?? zakazka.obdobieDo;
  if (zakazka.vyuctovanie === "po_dokonceni") {
    return [{ id: "cele", nazov: "Celá zákazka", od: `${od}-01`, do: koniecMesiaca(dokedy) }];
  }
  if (zakazka.vyuctovanie === "stvrtrocne") {
    const kvartaly = [...new Set(mesiaceMedzi(od, dokedy).map(stvrtrokZMesiaca))];
    return kvartaly.map((id) => {
      const hranice = hraniceStvrtroka(id);
      return { id, nazov: nazovStvrtroka(id), ...hranice };
    });
  }
  return mesiaceMedzi(od, dokedy).map((id) => {
    const [rok, mesiac] = id.split("-").map(Number);
    return { id, nazov: nazovMesiaca(rok, mesiac), od: `${id}-01`, do: koniecMesiaca(id) };
  });
}

export function obdobieIdPreDatum(rezim: VyuctovanieRezim, datum: string): string {
  if (rezim === "po_dokonceni") return "cele";
  if (rezim === "stvrtrocne") return stvrtrokZMesiaca(datum.slice(0, 7));
  return datum.slice(0, 7);
}

export function klucObdobia(zakazkaId: string, obdobieId: string): string {
  return `${zakazkaId}|${obdobieId}`;
}

/** Pondelok–nedeľa, v ktorom leží dátum. */
export function tyzdenObdobie(iso: string): { od: string; do: string; nazov: string } {
  const [rok, mesiac, den] = iso.split("-").map(Number);
  const datum = new Date(Date.UTC(rok, mesiac - 1, den));
  const denTyzdna = datum.getUTCDay();
  const posun = denTyzdna === 0 ? -6 : 1 - denTyzdna;
  const od = posunDen(iso, posun);
  const dokedy = posunDen(od, 6);
  const nazov = `Týždeň ${formatRozsah(od, dokedy)}`;
  return { od, do: dokedy, nazov };
}

function formatRozsah(od: string, dokedy: string): string {
  const [, m1, d1] = od.split("-").map(Number);
  const [r2, m2, d2] = dokedy.split("-").map(Number);
  return `${d1}. ${m1}. – ${d2}. ${m2}. ${r2}`;
}

export function jePracovnyDen(iso: string): boolean {
  const nazov = denVTyzdni(iso);
  return nazov !== "sobota" && nazov !== "nedeľa";
}

export function dniMesiaca(rok: number, mesiac: number): string[] {
  const pocet = new Date(Date.UTC(rok, mesiac, 0)).getUTCDate();
  return Array.from({ length: pocet }, (_, index) => {
    const den = (index + 1).toString().padStart(2, "0");
    return `${rok}-${mesiac.toString().padStart(2, "0")}-${den}`;
  });
}

/** 0 = pondelok … 6 = nedeľa. */
export function indexPondelok(iso: string): number {
  const [rok, mesiac, den] = iso.split("-").map(Number);
  const denTyzdna = new Date(Date.UTC(rok, mesiac - 1, den)).getUTCDay();
  return denTyzdna === 0 ? 6 : denTyzdna - 1;
}
