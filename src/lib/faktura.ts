import { obdobieIdPreDatum, obdobiaZakazky } from "@/lib/data/obdobia";
import { datum, zaokruhli } from "@/lib/format";
import type {
  DennyZapis,
  Doklad,
  Faktura,
  FakturaCast,
  FakturaRiadok,
  FakturaSkupina,
  MaterialPolozka,
  OdpadSadzba,
  SpecifickaPraca,
  StrojDef,
  Zakazka,
  Zamestnanec,
} from "@/lib/types";
import { DPH, hodinyZMinut, pracaMinuty, sadzbaOdpadu } from "@/lib/vypocty";

const nazvyJednotiekOdpadu: Record<string, string> = { m3: "m³", t: "t", vlecka: "vlečka", bigbag: "big bag" };

function jeRastlina(kategoria: string) {
  return kategoria.startsWith("rastliny");
}

function skupina(nazov: string, riadky: FakturaRiadok[]): FakturaSkupina | null {
  if (!riadky.length) return null;
  return { nazov, riadky, medzisucet: zaokruhli(riadky.reduce((suma, riadok) => suma + riadok.spolu, 0)) };
}

export function zostavFakturu(vstup: {
  zakazka: Zakazka;
  zapisy: DennyZapis[];
  obdobia: string[];
  zamestnanci: Zamestnanec[];
  material: MaterialPolozka[];
  odpad: OdpadSadzba[];
  stroje: StrojDef[];
  specificke: SpecifickaPraca[];
  doklady: Doklad[];
  pracaSpolu: boolean;
  platitelDph?: boolean;
}): Faktura {
  const { zakazka } = vstup;
  const vybrane = new Set(vstup.obdobia);
  const ludia = new Map(vstup.zamestnanci.map((osoba) => [osoba.id, osoba]));
  const katalog = new Map(vstup.material.map((polozka) => [polozka.id, polozka]));
  const odpadMapa = new Map(vstup.odpad.map((polozka) => [polozka.id, polozka]));
  const strojeMapa = new Map(vstup.stroje.map((polozka) => [polozka.id, polozka]));
  const praceMapa = new Map(vstup.specificke.map((polozka) => [polozka.id, polozka]));
  const datumy = vstup.zapisy.filter((zapis) => zapis.bloky.some((blok) => blok.zakazkaId === zakazka.id)).map((zapis) => zapis.datum);
  const obdobia = obdobiaZakazky(zakazka, datumy).filter((obdobie) => vybrane.has(obdobie.id));
  const casti = zakazka.casti.length ? zakazka.casti : [{ id: "hlavna", nazov: "Hlavná práca" }];

  const bloky = vstup.zapisy.flatMap((zapis) => {
    if (zapis.stav !== "schvalene" || !zapis.do) return [];
    const obdobie = obdobieIdPreDatum(zakazka.vyuctovanie, zapis.datum);
    if (!vybrane.has(obdobie)) return [];
    return zapis.bloky
      .filter((blok) => blok.zakazkaId === zakazka.id)
      .map((blok) => ({ blok, zapis, obdobie }));
  });

  const fakturaObdobia = obdobia.map((obdobie, indexObdobia) => {
    const castiFaktury: FakturaCast[] = casti.map((cast) => {
      const relevantne = bloky.filter((polozka) => polozka.obdobie === obdobie.id && (polozka.blok.castId ?? "hlavna") === cast.id);
      const hodinyLudi = new Map<string, number>();
      const material = new Map<string, number>();
      const specificke = new Map<string, number>();
      const odpad = new Map<string, { id: string; jednotka: string; mnozstvo: number }>();
      const stroje = new Map<string, number>();
      for (const { blok, zapis } of relevantne) {
        const hodiny = hodinyZMinut(pracaMinuty(blok));
        for (const id of zapis.ludia) hodinyLudi.set(id, (hodinyLudi.get(id) ?? 0) + hodiny);
        for (const polozka of blok.material) material.set(polozka.polozkaId, (material.get(polozka.polozkaId) ?? 0) + polozka.mnozstvo);
        for (const polozka of blok.specificke ?? []) specificke.set(polozka.pracaId, (specificke.get(polozka.pracaId) ?? 0) + polozka.mnozstvo);
        for (const polozka of blok.odpad ?? []) {
          const definicia = odpadMapa.get(polozka.odpadId);
          const jednotka = polozka.jednotka ?? definicia?.jednotka ?? "";
          const kluc = `${polozka.odpadId}:${jednotka}`;
          const stav = odpad.get(kluc) ?? { id: polozka.odpadId, jednotka, mnozstvo: 0 };
          stav.mnozstvo += polozka.mnozstvo;
          odpad.set(kluc, stav);
        }
        for (const stroj of blok.stroje) {
          if (stroj.mhDo > stroj.mhOd) stroje.set(stroj.strojId, (stroje.get(stroj.strojId) ?? 0) + (stroj.mhDo - stroj.mhOd));
        }
      }

      const praca: FakturaRiadok[] = [];
      if (zakazka.typ === "udrzba") {
        if (vstup.pracaSpolu) {
          let hodiny = 0;
          let spolu = 0;
          for (const [id, pocet] of hodinyLudi) {
            const osoba = ludia.get(id);
            if (!osoba || pocet <= 0) continue;
            hodiny += pocet;
            spolu += pocet * osoba.fakturacnaSadzba;
          }
          if (hodiny > 0) {
            praca.push({
              nazov: "Práca",
              mnozstvo: `${zaokruhli(hodiny, 2).toLocaleString("sk-SK")} h`,
              cena: zaokruhli(spolu / hodiny),
              spolu: zaokruhli(spolu),
            });
          }
        } else {
          for (const [id, pocet] of hodinyLudi) {
            const osoba = ludia.get(id);
            if (!osoba || pocet <= 0) continue;
            praca.push({
              nazov: `Práca, ${osoba.meno}`,
              mnozstvo: `${zaokruhli(pocet, 2).toLocaleString("sk-SK")} h × ${osoba.fakturacnaSadzba.toLocaleString("sk-SK")} €`,
              cena: osoba.fakturacnaSadzba,
              spolu: zaokruhli(pocet * osoba.fakturacnaSadzba),
            });
          }
        }
      } else if (indexObdobia === 0 && cast.id === casti[0]?.id) {
        if (zakazka.typ === "m2") {
          const vymera = zakazka.vymeraM2 ?? 0;
          const cena = zakazka.cenaZaM2 ?? 0;
          praca.push({ nazov: zakazka.nazov, mnozstvo: `${vymera.toLocaleString("sk-SK")} m² × ${cena.toLocaleString("sk-SK")} €`, cena, spolu: zaokruhli(vymera * cena) });
        } else if (zakazka.typ === "bm") {
          const vymera = zakazka.vymeraBm ?? 0;
          const cena = zakazka.cenaZaBm ?? 0;
          praca.push({ nazov: zakazka.nazov, mnozstvo: `${vymera.toLocaleString("sk-SK")} bm × ${cena.toLocaleString("sk-SK")} €`, cena, spolu: zaokruhli(vymera * cena) });
        } else {
          praca.push({ nazov: zakazka.naviac ? "Naviac práce" : "Zmluvná cena", mnozstvo: "1", cena: zakazka.zmluvnaCena ?? 0, spolu: zaokruhli(zakazka.zmluvnaCena ?? 0) });
        }
      }

      const specifickeRiadky: FakturaRiadok[] = [];
      for (const [id, mnozstvo] of specificke) {
        const definicia = praceMapa.get(id);
        if (!definicia || mnozstvo <= 0) continue;
        specifickeRiadky.push({
          nazov: definicia.nazov,
          mnozstvo: `${mnozstvo.toLocaleString("sk-SK")} ${definicia.jednotka} × ${definicia.cena.toLocaleString("sk-SK")} €`,
          cena: definicia.cena,
          spolu: zaokruhli(mnozstvo * definicia.cena),
        });
      }

      const materialRiadky: FakturaRiadok[] = [];
      const rastliny: FakturaRiadok[] = [];
      if (!zakazka.materialVCene) {
        for (const [id, mnozstvo] of material) {
          const polozka = katalog.get(id);
          if (!polozka) continue;
          const riadok: FakturaRiadok = {
            nazov: polozka.nazov,
            mnozstvo: `${mnozstvo.toLocaleString("sk-SK")} ${polozka.jednotka} × ${polozka.predaj.toLocaleString("sk-SK")} €`,
            cena: polozka.predaj,
            spolu: zaokruhli(mnozstvo * polozka.predaj),
          };
          if (jeRastlina(polozka.kategoria)) rastliny.push(riadok);
          else materialRiadky.push(riadok);
        }
      }

      const dokladyRiadky: FakturaRiadok[] = vstup.doklady.flatMap((doklad) => {
        if (doklad.suma == null) return [];
        return doklad.rozdelenie
          .filter((podiel) => podiel.zakazkaId === zakazka.id && (podiel.castId ?? "hlavna") === cast.id)
          .filter(() => obdobieIdPreDatum(zakazka.vyuctovanie, doklad.datum) === obdobie.id)
          .map((podiel) => {
            const sPrirazkou = zaokruhli(podiel.suma * (1 + zakazka.prirazkaDokladov / 100));
            const poznamka = doklad.poznamka ? ` – ${doklad.poznamka}` : "";
            return {
              nazov: `Nákup ${doklad.obchod || "doklad"} ${datum(doklad.datum)}${poznamka}`,
              mnozstvo: zakazka.prirazkaDokladov ? `prirážka ${zakazka.prirazkaDokladov} %` : "",
              cena: sPrirazkou,
              spolu: sPrirazkou,
              fotkaId: doklad.fotkaId ?? undefined,
            };
          });
      });

      const strojeRiadky: FakturaRiadok[] = [];
      if (zakazka.uctovatStroje) {
        for (const [id, mnozstvo] of stroje) {
          const definicia = strojeMapa.get(id);
          if (!definicia || mnozstvo <= 0) continue;
          const jednotka = definicia.jednotka === "mh" ? "MH" : "h";
          strojeRiadky.push({
            nazov: definicia.nazov,
            mnozstvo: `${zaokruhli(mnozstvo, 1).toLocaleString("sk-SK")} ${jednotka} × ${definicia.fakturacnaSadzba.toLocaleString("sk-SK")} €`,
            cena: definicia.fakturacnaSadzba,
            spolu: zaokruhli(mnozstvo * definicia.fakturacnaSadzba),
          });
        }
      }

      const odpadRiadky: FakturaRiadok[] = [];
      for (const polozka of odpad.values()) {
        const definicia = sadzbaOdpadu(vstup.odpad, polozka.id, polozka.jednotka);
        if (!definicia || polozka.mnozstvo <= 0) continue;
        const jednotka = nazvyJednotiekOdpadu[polozka.jednotka] ?? polozka.jednotka;
        odpadRiadky.push({
          nazov: definicia.nazov,
          mnozstvo: `${polozka.mnozstvo.toLocaleString("sk-SK")} ${jednotka} × ${definicia.predaj.toLocaleString("sk-SK")} €`,
          cena: definicia.predaj,
          spolu: zaokruhli(polozka.mnozstvo * definicia.predaj),
        });
      }

      const skupiny = [
        skupina("Práca", praca),
        skupina("Špecifické práce", specifickeRiadky),
        skupina("Materiál", materialRiadky),
        skupina("Rastliny", rastliny),
        skupina("Materiál podľa dokladov", dokladyRiadky),
        skupina("Stroje", strojeRiadky),
        skupina("Odvoz odpadu", odpadRiadky),
      ].filter((polozka): polozka is FakturaSkupina => Boolean(polozka));

      return {
        castId: cast.id,
        nazov: cast.nazov,
        skupiny,
        medzisucet: zaokruhli(skupiny.reduce((suma, polozka) => suma + polozka.medzisucet, 0)),
      };
    }).filter((cast) => cast.skupiny.length > 0);

    return {
      obdobieId: obdobie.id,
      nazov: obdobie.nazov,
      casti: castiFaktury,
      medzisucet: zaokruhli(castiFaktury.reduce((suma, cast) => suma + cast.medzisucet, 0)),
    };
  });

  const riadky = fakturaObdobia.flatMap((obdobie) => obdobie.casti.flatMap((cast) => cast.skupiny.flatMap((skupinaRiadkov) => skupinaRiadkov.riadky)));
  const zaklad = zaokruhli(riadky.reduce((suma, riadok) => suma + riadok.spolu, 0));
  const dph = zaokruhli(zaklad * (vstup.platitelDph === false ? 0 : DPH));
  const fotky = bloky.flatMap(({ blok }) => (blok.fotky ?? []).filter((fotka) => fotka.kFakture));
  const doklady = vstup.doklady.filter((doklad) => doklad.prilozitKFakture && doklad.rozdelenie.some((podiel) => podiel.zakazkaId === zakazka.id));
  return {
    zakazkaId: zakazka.id,
    riadky,
    zaklad,
    dph,
    spolu: zaokruhli(zaklad + dph),
    obdobia: fakturaObdobia,
    fotky,
    doklady,
  };
}

export function exportExcel(faktura: Faktura, nazov: string) {
  const riadky = ["Obdobie;Časť;Skupina;Položka;Množstvo;Spolu"];
  for (const obdobie of faktura.obdobia) {
    for (const cast of obdobie.casti) {
      for (const skupinaRiadkov of cast.skupiny) {
        for (const riadok of skupinaRiadkov.riadky) {
          riadky.push([obdobie.nazov, cast.nazov, skupinaRiadkov.nazov, riadok.nazov, riadok.mnozstvo, String(riadok.spolu).replace(".", ",")].join(";"));
        }
        riadky.push(["", "", skupinaRiadkov.nazov, "Medzisúčet", "", String(skupinaRiadkov.medzisucet).replace(".", ",")].join(";"));
      }
    }
  }
  riadky.push(`;;;;Základ;${String(faktura.zaklad).replace(".", ",")}`);
  riadky.push(`;;;;DPH;${String(faktura.dph).replace(".", ",")}`);
  riadky.push(`;;;;Spolu;${String(faktura.spolu).replace(".", ",")}`);
  const blob = new Blob([`\uFEFF${riadky.join("\n")}`], { type: "text/csv;charset=utf-8" });
  const odkaz = document.createElement("a");
  odkaz.href = URL.createObjectURL(blob);
  odkaz.download = `${nazov}.csv`;
  odkaz.click();
  URL.revokeObjectURL(odkaz.href);
}
