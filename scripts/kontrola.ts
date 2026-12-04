import { cinnosti, material, normyZaklad, stroje, zakazky, zamestnanci, zapisyPovodne } from "../src/lib/data/ukazkove";
import { eur, hodinyTabulka, percento } from "../src/lib/format";
import {
  cerpaneDni,
  strojProblemy,
  upozorneniaZapisu,
  vypocitajNormy,
  vypocitajVyplaty,
  vypocitajZakazky,
} from "../src/lib/vypocty";

const vysledky = vypocitajZakazky(zakazky, zapisyPovodne, zamestnanci, material, stroje);
const problemy = strojProblemy(zapisyPovodne);
const cakajuce = zapisyPovodne.filter((zapis) => zapis.stav === "na_kontrolu");
const sUpozornenim = cakajuce.filter(
  (zapis) => upozorneniaZapisu(zapis, zapisyPovodne, cinnosti, problemy).length > 0,
);

console.log("\nZÁKAZKY");
for (const zakazka of zakazky) {
  const vysledok = vysledky.find((polozka) => polozka.zakazkaId === zakazka.id)!;
  console.log(
    `${zakazka.id.padEnd(10)} ${hodinyTabulka(vysledok.hodiny).padStart(10)}  ${percento(vysledok.percentoPlanu).padStart(6)}  tržba ${eur(vysledok.trzba).padStart(12)}  náklad ${eur(vysledok.mzdovyNaklad + vysledok.materialNakup + vysledok.strojeNaklad).padStart(12)}  zisk ${eur(vysledok.zisk).padStart(12)}  naiv ${eur(vysledok.naivnyZisk).padStart(12)}`,
  );
}

const kovac = vysledky.find((polozka) => polozka.zakazkaId === "kovac")!;
console.log("\nKOVÁČ detail", {
  hodiny: kovac.hodiny,
  praca: kovac.hodinyPraca,
  rezia: kovac.hodinyRezia,
  hrubaPraca: kovac.hrubaMzdaPraca,
  hrubaRezia: kovac.hrubaMzdaRezia,
  mzdovy: kovac.mzdovyNaklad,
  material: kovac.materialNakup,
  mh: kovac.strojeMH,
  stroje: kovac.strojeNaklad,
  trzba: kovac.trzba,
  zisk: kovac.zisk,
  naivny: kovac.naivnyZisk,
  dni: cerpaneDni("kovac", zapisyPovodne),
});

console.log("\nČAKÁ", cakajuce.map((zapis) => zapis.id));
console.log(
  "UPOZORNENIA",
  cakajuce.map((zapis) => ({
    id: zapis.id,
    texty: upozorneniaZapisu(zapis, zapisyPovodne, cinnosti, problemy),
  })),
);
console.log("STROJ", problemy);

console.log("\nVÝPLATY");
for (const vyplata of vypocitajVyplaty(zamestnanci, zapisyPovodne)) {
  const osoba = zamestnanci.find((polozka) => polozka.id === vyplata.zamestnanecId)!;
  console.log(osoba.meno, hodinyTabulka(vyplata.hodiny), eur(vyplata.hrubaMzda), vyplata.dni, vyplata.caka ? "čaká" : "ok");
}

console.log("\nNORMY");
for (const norma of vypocitajNormy(normyZaklad)) {
  console.log(norma.nazov, norma.normaHodiny, Math.round(norma.rozdiel * 100), norma.podcenenie, norma.maloDat);
}

const chyby: string[] = [];
if (Math.abs(kovac.zisk - -101) > 0.02) chyby.push(`Kováč zisk ${kovac.zisk}`);
if (Math.abs(kovac.naivnyZisk - 50) > 0.02) chyby.push(`Kováč naivný ${kovac.naivnyZisk}`);
if (cakajuce.length !== 4) chyby.push(`Čaká ${cakajuce.length}`);
if (sUpozornenim.length !== 2) chyby.push(`S upozornením ${sUpozornenim.length}`);
if (!problemy.some((problem) => problem.mhDo === 2268 && problem.predchadzajuce === 2274)) {
  chyby.push("Chýba motohodinové upozornenie 2268 < 2274");
}
const horvath = vysledky.find((polozka) => polozka.zakazkaId === "horvath")!;
if (Math.abs(horvath.hodiny - 448) > 0.05) chyby.push(`Horváth hodiny ${horvath.hodiny}`);
if (!(horvath.zisk < 0)) chyby.push("Horváth nie je v mínuse");
const mesto = vysledky.find((polozka) => polozka.zakazkaId === "mesto")!;
if (mesto.percentoPlanu <= 1 || mesto.percentoPlanu > 1.08) chyby.push(`Mesto percento ${mesto.percentoPlanu}`);
if (cerpaneDni("kovac", zapisyPovodne) !== 2.5) chyby.push("Kováč dni");

if (chyby.length) {
  console.error("\nNESADÍ:");
  for (const chyba of chyby) console.error(" -", chyba);
  process.exit(1);
}
console.log("\nČísla sedia.");
