export function eur(suma: number): string {
  return new Intl.NumberFormat("sk-SK", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(zaokruhli(suma));
}

export function cislo(n: number, desatiny = 0): string {
  return zaokruhli(n, desatiny).toLocaleString("sk-SK", {
    minimumFractionDigits: desatiny,
    maximumFractionDigits: desatiny,
  });
}

export function zaokruhli(n: number, desatiny = 2): number {
  const faktor = 10 ** desatiny;
  return Math.round((n + Number.EPSILON) * faktor) / faktor;
}

export function datum(iso: string): string {
  const [rok, mesiac, den] = iso.split("-").map(Number);
  return `${den}. ${mesiac}. ${rok}`;
}

export function datumKratky(iso: string): string {
  const [, mesiac, den] = iso.split("-").map(Number);
  return `${den}. ${mesiac}.`;
}

export function cas(hodnota: string): string {
  const [hodiny, minuty] = hodnota.split(":");
  return `${Number(hodiny)}:${minuty}`;
}

export function hodinyAMinuty(hodiny: number): string {
  const spolu = Math.round(hodiny * 60);
  return minutyAkoText(spolu);
}

export function minutyAkoText(minuty: number): string {
  const znamienko = minuty < 0 ? "−" : "";
  const abs = Math.abs(Math.round(minuty));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  if (h === 0) return `${znamienko}${m} min`;
  if (m === 0) return `${znamienko}${h} h`;
  return `${znamienko}${h} h ${m} min`;
}

export function eurZnak(suma: number): string {
  const cele = Math.abs(suma - Math.round(suma)) < 0.001;
  const telo = cele
    ? `${Math.abs(Math.round(suma)).toLocaleString("sk-SK")} €`
    : eur(Math.abs(suma));
  if (suma > 0) return `+${telo}`;
  if (suma < 0) return `−${telo}`;
  return telo;
}

export function hodinyTabulka(hodiny: number): string {
  const zaokruhlene = zaokruhli(hodiny, 2);
  const text = zaokruhlene.toLocaleString("sk-SK", {
    minimumFractionDigits: Number.isInteger(zaokruhlene) ? 0 : 1,
    maximumFractionDigits: 2,
  });
  return `${text} h`;
}

export function percento(podiel: number, soZnamienkom = false): string {
  const cele = Math.round(podiel * 100);
  const znamienko = soZnamienkom && cele > 0 ? "+" : "";
  return `${znamienko}${cele.toLocaleString("sk-SK")} %`;
}

export function mnozstvoText(mnozstvo: number, jednotka: string): string {
  const zaokruhlene = zaokruhli(mnozstvo, 1);
  const desatiny = Number.isInteger(zaokruhlene) ? 0 : 1;
  return `${cislo(zaokruhlene, desatiny)} ${jednotka}`;
}

/** Slovenské skloňovanie počtov: 0/5+ → tretí tvar, 1 → prvý, 2–4 → druhý. */
export function sklonuj(pocet: number, jedna: string, dveAzStyri: string, petAViac: string): string {
  if (pocet === 1) return jedna;
  if (pocet >= 2 && pocet <= 4) return dveAzStyri;
  return petAViac;
}

export function textUloh(pocet: number): string {
  return `${pocet} ${sklonuj(pocet, "úloha", "úlohy", "úloh")}`;
}

export function textCakajucichDni(pocet: number): string {
  if (pocet === 1) return "1 deň čaká";
  if (pocet >= 2 && pocet <= 4) return `${pocet} dni čakajú`;
  return `${pocet} ${sklonuj(pocet, "deň", "dni", "dní")} čaká`;
}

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

/** Obdobie zákazky z "2026-03" a "2026-07" → "marec – júl 2026". */
export function obdobieZakazky(od: string, dokedy: string): string {
  const [rokOd, mesiacOd] = od.split("-").map(Number);
  const [rokDo, mesiacDo] = dokedy.split("-").map(Number);
  const nazovOd = MESIACE[(mesiacOd || 1) - 1];
  const nazovDo = MESIACE[(mesiacDo || 1) - 1];
  if (rokOd === rokDo && mesiacOd === mesiacDo) return `${nazovOd} ${rokDo}`;
  if (rokOd === rokDo) return `${nazovOd} – ${nazovDo} ${rokDo}`;
  return `${nazovOd} ${rokOd} – ${nazovDo} ${rokDo}`;
}

export function denVTyzdni(iso: string): string {
  const [rok, mesiac, den] = iso.split("-").map(Number);
  const datumUtc = new Date(Date.UTC(rok, mesiac - 1, den));
  return [
    "nedeľa",
    "pondelok",
    "utorok",
    "streda",
    "štvrtok",
    "piatok",
    "sobota",
  ][datumUtc.getUTCDay()];
}

export function denVTyzdniVelky(iso: string): string {
  const nazov = denVTyzdni(iso);
  return nazov.charAt(0).toUpperCase() + nazov.slice(1);
}

export function mh(hodnota: number): string {
  return `${cislo(hodnota, hodnota % 1 === 0 ? 0 : 1)} MH`;
}
