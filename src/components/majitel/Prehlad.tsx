"use client";

import { AlertTriangle, MapPin } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CisloKarta } from "@/components/majitel/casti";
import { useDemo, useVypocty } from "@/context/DemoProvider";
import { klucObdobia, menoLudi, mesiacNominativ, nazovMesiacaV, obdobiaZakazky, posunDen, posunUkazkovyDatum, zakazka, zamestnanec } from "@/lib/data";
import { zostavFakturu } from "@/lib/faktura";
import { cas, cislo, datumKratky, eur, hodinyTabulka, sklonuj, textCakajucichDni } from "@/lib/format";
import type { Volno, Zakazka } from "@/lib/types";
import { aktualnaUlohaPartie, nezapisaneUlohy, planNaDen } from "@/lib/planovanie";
import { aktualnyMesiac, cerpaneDni, dnes, hodinyPoTyzdnoch, jeVJuli, juloveHodiny } from "@/lib/vypocty";

function jePevnaRealizacia(zakazkaPolozka: Zakazka) {
  return zakazkaPolozka.typ === "realizacia" && zakazkaPolozka.zmluvnaCena != null;
}

function jePracovnyDen(iso: string) {
  const [rok, mesiac, den] = iso.split("-").map(Number);
  const denTyzdna = new Date(Date.UTC(rok, mesiac - 1, den)).getUTCDay();
  return denTyzdna >= 1 && denTyzdna <= 5;
}

export function Prehlad() {
  const { firma, zapisy, teren, volno, vyuctovane, vyuctovaneObdobia, zakazky, zamestnanci, doklady, material, odpad, stroje, specificke, plany } = useDemo();
  const { vysledky, vyplaty, julovyZisk } = useVypocty();
  const schvaleneHodiny = juloveHodiny(zapisy, true);
  const vsetkyHodiny = juloveHodiny(zapisy, false);
  const cakaHodiny = Math.max(0, vsetkyHodiny - schvaleneHodiny);
  const naKontrolu = zapisy.filter((zapis) => zapis.stav === "na_kontrolu").length;
  const nevyuctovane = zakazky
    .filter((polozka) => !vyuctovane.includes(polozka.id))
    .filter((polozka) => !jePevnaRealizacia(polozka) || polozka.stav === "hotovo")
    .map((polozka) => {
      const datumy = zapisy.filter((zapis) => zapis.bloky.some((blok) => blok.zakazkaId === polozka.id)).map((zapis) => zapis.datum);
      const obdobia = obdobiaZakazky(polozka, datumy)
        .map((obdobie) => obdobie.id)
        .filter((id) => !vyuctovaneObdobia.includes(klucObdobia(polozka.id, id)));
      if (!obdobia.length) return { polozka, suma: 0 };
      const faktura = zostavFakturu({
        zakazka: polozka,
        zapisy,
        obdobia,
        zamestnanci,
        material,
        odpad,
        stroje,
        specificke,
        doklady,
        pracaSpolu: true,
      });
      return { polozka, suma: faktura.zaklad };
    })
    .filter((polozka) => polozka.suma > 0)
    .sort((a, b) => b.suma - a.suma);
  const sumaNevyuctovane = nevyuctovane.reduce((suma, polozka) => suma + polozka.suma, 0);
  const sumaRozpracovaneRealizacie = zakazky
    .filter((polozka) => jePevnaRealizacia(polozka) && polozka.stav !== "hotovo" && !vyuctovane.includes(polozka.id))
    .reduce((suma, polozka) => suma + (polozka.zmluvnaCena ?? 0), 0);
  const mzdy = vyplaty.reduce((suma, vyplata) => suma + vyplata.hrubaMzda, 0);
  const horvath = vysledky.find((vysledok) => vysledok.zakazkaId === "horvath");
  const kovac = zakazky.find((polozka) => polozka.id === "kovac");
  const mesiac = aktualnyMesiac();
  const mesiacV = nazovMesiacaV(mesiac.rok, mesiac.mesiac);
  const mesiacZa = mesiacNominativ(mesiac.mesiac);
  const krstneMeno = firma.majitel.trim().split(/\s+/)[0] || firma.majitel;
  const piatokUkazky = posunUkazkovyDatum("2026-07-10");
  const tomasJe = zamestnanci.some((osoba) => osoba.id === "tomas");
  const tomasZapisal = zapisy.some((zapis) => zapis.datum === piatokUkazky && zapis.ludia.includes("tomas"));
  const tomasMalPlan = plany.some((plan) => plan.datum === piatokUkazky && plan.partie.some((partia) => partia.ludia.includes("tomas")))
    || teren.some((zaznam) => zaznam.datum === piatokUkazky && zaznam.ludia.includes("tomas"));
  const tomasNezapisalPiatok = tomasJe
    && !tomasZapisal
    && piatokUkazky < dnes()
    && jePracovnyDen(piatokUkazky)
    && tomasMalPlan;
  const graf = hodinyPoTyzdnoch(zapisy.filter((zapis) => jeVJuli(zapis.datum)));
  const grafMaData = graf.some((tyzden) => tyzden.hodiny > 0);
  const planDnes = planNaDen(plany, dnes());
  const terenZPlanu = (planDnes?.partie ?? []).map((partia) => {
    const aktualna = aktualnaUlohaPartie(partia);
    if (!aktualna) return null;
    const nazov = zakazka(aktualna.uloha.zakazkaId)?.nazovKratky ?? aktualna.uloha.zakazkaId;
    return {
      id: partia.id,
      text: `${menoLudi(partia.ludia)} – ${nazov} (${aktualna.index + 1}. z ${partia.ulohy.length})${aktualna.uloha.od ? `, od ${cas(aktualna.uloha.od)}` : ""}`,
    };
  }).filter(Boolean) as { id: string; text: string }[];
  const terenDnes = teren.filter((zaznam) => !zaznam.datum || zaznam.datum === dnes());
  const zoradeni = vyplaty
    .filter((vyplata) => vyplata.hodiny > 0)
    .slice()
    .sort((a, b) => b.hodiny - a.hodiny)
    .map((vyplata) => ({
      ...vyplata,
      meno: zamestnanec(vyplata.zamestnanecId)?.meno ?? vyplata.zamestnanecId,
    }));
  const maxHodiny = Math.max(1, ...zoradeni.map((vyplata) => vyplata.hodiny));

  const vcera = posunDen(dnes(), -1);
  const nezapisane = nezapisaneUlohy(plany, zapisy, vcera).map((uloha) => {
    const nazov = zakazka(uloha.zakazkaId)?.nazovKratky ?? uloha.zakazkaId;
    return `${nazov} – ${datumKratky(uloha.datum)} naplánované, nezapísané`;
  });
  const upozornenia = [
    horvath && horvath.percentoPlanu > 1
      ? `Realizácia Horváthovci – ${Math.round(horvath.percentoPlanu * 100)} % plánovaných hodín`
      : null,
    kovac?.planovaneDni
      ? `Terénne úpravy Kováčovci: ${kovac.planovaneDni} dni naplánované, ${cislo(cerpaneDni("kovac", zapisy), 1).replace(",0", "")} vyčerpané`
      : null,
    tomasNezapisalPiatok ? "Tomáš nezapísal piatok" : null,
    ...nezapisane,
    ...volno.map((zaznam) => textVolna(zaznam, zamestnanec(zaznam.zamestnanecId)?.meno ?? "Niekto")),
    textNepriradenych(doklady.filter((doklad) => doklad.stav === "nepriradeny" || doklad.rozdelenie.length === 0).length),
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-emerald-950">Dobrý deň, {krstneMeno}.</h1>
        <p className="mt-1 text-lg text-stone-600">Takto vyzerá {firma.nazov} {mesiacV}.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <CisloKarta
          nazov={`Odpracované hodiny ${mesiacV}`}
          hodnota={hodinyTabulka(schvaleneHodiny)}
          popis={cakaHodiny > 0 ? `${hodinyTabulka(cakaHodiny)} ešte čaká na schválenie` : "Všetko schválené"}
          info="Súčet schválených hodín v tomto mesiaci. Čas sa počíta ako koniec − začiatok − prestávky."
        />
        <CisloKarta
          nazov="Na kontrolu"
          hodnota={String(naKontrolu)}
          popis={textCakajucichDni(naKontrolu).replace(/^\d+\s/, "")}
          ton={naKontrolu ? "warn" : "ok"}
          href="/majitel/kontrola"
        />
        <CisloKarta
          nazov={`Zisk za ${mesiacZa}`}
          hodnota={eur(julovyZisk.zisk)}
          popis={`tržby ${eur(julovyZisk.trzba)} − náklady ${eur(julovyZisk.naklad)}`}
          ton={julovyZisk.zisk >= 0 ? "ok" : "bad"}
          info="Zisk za tento mesiac = tržby za prácu, materiál, špecifické práce, doklady, odpad a účtované stroje − mzdy s odvodmi − nákup materiálu, dokladov a odpadu − náklad na stroje. Počítajú sa len schválené zápisy."
        />
        <CisloKarta
          nazov="Nevyúčtované"
          hodnota={eur(sumaNevyuctovane)}
          popis="schválené práce, materiál, doklady, odpad a stroje"
          ton="ok"
          href="/majitel/vyuctovanie"
          riadky={nevyuctovane.slice(0, 3).map((polozka) => `${polozka.polozka.nazovKratky} ${eur(polozka.suma)}`)}
          doplnok={sumaRozpracovaneRealizacie > 0 ? `+ rozpracované realizácie: ${eur(sumaRozpracovaneRealizacie)}` : undefined}
        />
        <CisloKarta nazov={`Mzdy za ${mesiacZa}`} hodnota={eur(mzdy)} popis="sumy na výplatu za tento mesiac" info="Suma podľa spôsobu odmeny: hodiny × sadzba, fix za obdobie, alebo fix plus hodiny nad rozsah. Týždenné výplaty sú súčet týždňov do dneška." />
      </div>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
        <h2 className="text-lg font-semibold">Kto koľko pracoval {mesiacV}</h2>
        <ul className="mt-4 space-y-3">
          {zoradeni.map((riadok) => (
            <li key={riadok.zamestnanecId}>
              <div className="mb-1 flex items-end justify-between gap-3 text-sm">
                <span className="font-semibold">{riadok.meno}</span>
                <span className="tabular-nums text-stone-600">
                  {hodinyTabulka(riadok.hodiny)} · {riadok.dni} {sklonuj(riadok.dni, "deň", "dni", "dní")}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${Math.max(4, (riadok.hodiny / maxHodiny) * 100)}%` }}
                />
              </div>
            </li>
          ))}
          {!zoradeni.length ? <li className="text-sm text-stone-500">Zatiaľ nikto nemá schválené hodiny.</li> : null}
        </ul>
        <p className="mt-3 text-xs text-stone-500">
          Čísla sú zo schválených hodín, rovnako ako vo Výplatách. V tíme je {zamestnanci.length} ľudí.
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
          <h2 className="text-lg font-semibold">Dnes v teréne</h2>
          {terenZPlanu.length ? (
            <ul className="mt-3 divide-y divide-stone-100">
              {terenZPlanu.map((riadok) => (
                <li key={riadok.id} className="flex items-start gap-2 py-3 text-sm">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  <span className="font-semibold text-stone-800">{riadok.text}</span>
                </li>
              ))}
            </ul>
          ) : terenDnes.length ? (
            <ul className="mt-3 divide-y divide-stone-100">
              {terenDnes.map((zaznam) => (
                <li key={zaznam.id} className="flex items-start justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold">{zaznam.ludia.map((id) => zamestnanec(id)?.meno).join(" a ")}</p>
                    <p className="flex items-center gap-1 text-sm text-stone-500">
                      <MapPin className="h-3.5 w-3.5" />
                      {zakazka(zaznam.zakazkaId)?.nazov}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-emerald-800">
                    {zaznam.plan || !zaznam.od ? "v pláne" : `od ${cas(zaznam.od)}`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-stone-500">Dnes nikto nie je naplánovaný.</p>
          )}
        </section>
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
          <h2 className="text-lg font-semibold">Upozornenia</h2>
          <ul className="mt-3 space-y-2">
            {upozornenia.map((text) => (
              <li key={text} className="flex gap-2 rounded-xl bg-orange-50 px-3 py-2 text-sm text-orange-950">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
        <h2 className="text-lg font-semibold">Hodiny po týždňoch</h2>
        {grafMaData ? <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={graf}>
              <CartesianGrid stroke="#e7eeea" vertical={false} />
              <XAxis dataKey="nazov" tick={{ fill: "#57534e", fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#57534e", fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value) => [`${value} h`, "Hodiny"]} />
              <Bar dataKey="hodiny" fill="#0A8A3A" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div> : <p className="mt-3 text-stone-500">Keď schválite prvé dni, tu uvidíte hodiny po týždňoch.</p>}
      </section>
    </div>
  );
}

function textVolna(zaznam: Volno, meno: string): string {
  if (zaznam.typ === "cast_dna" && zaznam.casOd) {
    return `${meno} – ${datumKratky(zaznam.od)} od ${cas(zaznam.casOd)} nebude`;
  }
  if (zaznam.od === zaznam.do) return `${meno} – ${datumKratky(zaznam.od)} nebude`;
  return `${meno} má voľno ${datumKratky(zaznam.od)} – ${datumKratky(zaznam.do)}`;
}

function textNepriradenych(pocet: number): string | null {
  if (!pocet) return null;
  if (pocet === 1) return "1 doklad nie je priradený k zákazke";
  if (pocet < 5) return `${pocet} doklady nie sú priradené k zákazke`;
  return `${pocet} dokladov nie je priradených k zákazke`;
}
