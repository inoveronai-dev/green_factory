"use client";

import Link from "next/link";
import { InfoTip } from "@/components/InfoTip";
import { TypStitok, Zisk } from "@/components/majitel/casti";
import { useDemo, useVypocty } from "@/context/DemoProvider";
import { cinnosti, material, zakazky, zamestnanec, zobrazAdresu } from "@/data/demo";
import { cas, datum, eur, eurZnak, hodinyAMinuty, hodinyTabulka, mh, mnozstvoText, obdobieZakazky } from "@/lib/format";
import { blokMinuty, vzorecTrzby, vzorecZisku } from "@/lib/vypocty";

export function ZakazkaDetail({ id }: { id: string }) {
  const { zapisy, firma } = useDemo();
  const { vysledky } = useVypocty();
  const zakazka = zakazky.find((polozka) => polozka.id === id);
  const vysledok = vysledky.find((polozka) => polozka.zakazkaId === id);

  if (!zakazka || !vysledok) {
    return (
      <div className="rounded-2xl bg-white p-8">
        <p>Zákazku sme nenašli.</p>
        <Link href="/majitel/zakazky" className="mt-3 inline-block font-semibold text-emerald-800">Späť na zákazky</Link>
      </div>
    );
  }

  const maxCinnost = Math.max(1, ...vysledok.cinnosti.map((cinnost) => cinnost.minuty));
  const zapisane = zapisy
    .filter((zapis) => zapis.bloky.some((blok) => blok.zakazkaId === id))
    .sort((a, b) => a.datum.localeCompare(b.datum));
  const odvody = vysledok.mzdovyNaklad - vysledok.hrubaMzda;

  const kroky = [
    { nazov: "Tržba", suma: vysledok.trzba, text: vzorecTrzby(zakazka.typ) },
    { nazov: "Hrubé mzdy za prácu na zákazke", suma: -vysledok.hrubaMzdaPraca, text: "Odpracované hodiny činností × hodinová mzda. Bez cesty a bez odvodov." },
    { nazov: "Hrubé mzdy za réžiu", suma: -vysledok.hrubaMzdaRezia, text: "Cesta, dovoz materiálu, nakladanie a prestoj. Zákazníkovi sa neúčtuje, do nákladu áno." },
    { nazov: "Odvody zamestnávateľa", suma: -odvody, text: "Hrubá mzda × (koeficient − 1). TPP 1,35, brigáda 1,10. Overte s účtovníčkou." },
    { nazov: "Materiál v nákupnej cene", suma: -vysledok.materialNakup, text: "Do zisku ide nákup, nie predajná cena." },
    { nazov: "Stroje", suma: -vysledok.strojeNaklad, text: `${mh(vysledok.strojeMH)} × 18 €. Nafta a servis.` },
  ];

  return (
    <div className="space-y-5">
      <Link href="/majitel/zakazky" className="text-sm font-semibold text-emerald-800">← Zákazky</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <TypStitok typ={zakazka.typ} naviac={zakazka.naviac} />
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{zakazka.nazov}</h1>
          <p className="text-stone-600">{zakazka.zakaznik} · {zobrazAdresu(zakazka.adresa, firma.region)}</p>
          <p className="mt-1 text-sm text-stone-500">
            Čísla za celú zákazku od jej začiatku · {obdobieZakazky(zakazka.obdobieOd, zakazka.obdobieDo)}
          </p>
        </div>
        <div className="rounded-2xl bg-white px-5 py-4 text-right shadow-sm ring-1 ring-emerald-950/5">
          <p className="inline-flex items-center gap-1 text-sm text-stone-500">
            Zisk zákazky <InfoTip text={vzorecZisku()} />
          </p>
          <Zisk suma={vysledok.zisk} className="block text-3xl" />
        </div>
      </div>

      {zakazka.id === "kovac" ? (
        <section className="rounded-2xl bg-red-50 p-5 ring-1 ring-red-100">
          <p className="text-sm font-semibold uppercase tracking-wide text-red-700">Čo by ste videli bez aplikácie</p>
          <p className="mt-2 text-xl font-semibold leading-snug text-red-950">
            Bez odvodov a réžie to vyzerá na zisk {eurZnak(vysledok.naivnyZisk)}. V skutočnosti: {eurZnak(vysledok.zisk)}.
          </p>
          <p className="mt-2 text-sm text-red-900/80">
            Papier ukáže len tržbu, hrubé mzdy za prácu v záhrade a materiál. Cesta, nakladanie, odvody a stroj v ňom nie sú.
          </p>
        </section>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
          <h2 className="font-semibold">Hodiny podľa ľudí</h2>
          <ul className="mt-3 divide-y divide-stone-100">
            {vysledok.ludia.map((osoba) => (
              <li key={osoba.id} className="flex items-center justify-between py-2 text-sm">
                <span>{zamestnanec(osoba.id)?.meno}</span>
                <span className="text-stone-600">
                  {hodinyTabulka(osoba.hodinyPraca + osoba.hodinyRezia)} · náklad {eur(osoba.mzdovyNaklad)}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
          <h2 className="font-semibold">Hodiny podľa činností</h2>
          <ul className="mt-3 space-y-2">
            {vysledok.cinnosti
              .slice()
              .sort((a, b) => b.minuty - a.minuty)
              .map((cinnost) => {
                const definicia = cinnosti.find((polozka) => polozka.id === cinnost.cinnostId);
                const jednotka = definicia?.mnozstvo?.jednotka;
                return (
                <li key={cinnost.cinnostId}>
                  <div className="flex justify-between text-sm">
                    <span>{definicia?.nazov}</span>
                    <span>
                      {hodinyAMinuty(cinnost.minuty / 60)}
                      {jednotka && cinnost.mnozstvo ? ` · ${mnozstvoText(cinnost.mnozstvo, jednotka)}` : ""}
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-stone-100">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(cinnost.minuty / maxCinnost) * 100}%` }} />
                  </div>
                </li>
                );
              })}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
        <h2 className="font-semibold">Výpočet zisku krok za krokom</h2>
        <ol className="mt-3 divide-y divide-stone-100">
          {kroky.map((krok) => (
            <li key={krok.nazov} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="inline-flex items-center gap-1">{krok.nazov} <InfoTip text={krok.text} /></span>
              <span className="tabular-nums">{eurZnak(krok.suma)}</span>
            </li>
          ))}
          <li className="flex items-center justify-between py-3 text-base font-semibold">
            <span>Zisk</span>
            <Zisk suma={vysledok.zisk} />
          </li>
        </ol>
        <p className="text-xs text-stone-500">
          Réžia {hodinyTabulka(vysledok.hodinyRezia)} je v mzdách, nie vo faktúre. Materiál predaj {eur(vysledok.materialPredaj)}.
        </p>
      </section>

      {vysledok.material.length ? (
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
          <h2 className="font-semibold">Materiál</h2>
          <ul className="mt-2 text-sm">
            {vysledok.material.map((polozka) => {
              const katalog = material.find((riadok) => riadok.id === polozka.polozkaId);
              return (
                <li key={polozka.polozkaId} className="flex justify-between py-1">
                  <span>{katalog?.nazov} · {katalog ? mnozstvoText(polozka.mnozstvo, katalog.jednotka) : polozka.mnozstvo}</span>
                  <span>nákup {eur(polozka.nakup)}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
        <h2 className="font-semibold">Časová os zápisov</h2>
        <ol className="mt-3 space-y-3">
          {zapisane.map((zapis) => (
            <li key={zapis.id} className="border-l-2 border-emerald-200 pl-3 text-sm">
              <p className="font-semibold">
                {datum(zapis.datum)} · {cas(zapis.od)}{zapis.do ? `–${cas(zapis.do)}` : " – bez konca"} · {zapis.ludia.map((id) => zamestnanec(id)?.meno).join(", ")}
              </p>
              <p className="text-stone-600">
                {zapis.bloky
                  .filter((blok) => blok.zakazkaId === id)
                  .map((blok) => blok.cinnosti.map((cinnost) => cinnost.vlastnyNazov || cinnosti.find((polozka) => polozka.id === cinnost.cinnostId)?.nazov).join(", "))
                  .join(" · ")}
                {" · "}
                {hodinyAMinuty(zapis.bloky.filter((blok) => blok.zakazkaId === id).reduce((suma, blok) => suma + blokMinuty(blok), 0) / 60)}
              </p>
              <p className="text-xs text-stone-400">{zapis.stav === "schvalene" ? "Schválené" : "Na kontrolu"}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
