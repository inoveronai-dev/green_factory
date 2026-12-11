"use client";

import { useState } from "react";
import { NahladFotky, Zvacsenina } from "@/components/NahladFotky";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/context/DemoProvider";
import { cinnosti, menoLudi, zakazka, zamestnanec } from "@/lib/data";
import { cas, datum, denVTyzdniVelky, eur, minutyAkoText, mnozstvoText, textCakajucichDni } from "@/lib/format";
import { planVsSkutocnost } from "@/lib/planovanie";
import { slovoZapisal } from "@/lib/popisy";
import type { DennyZapis, PlanUloha } from "@/lib/types";
import { blokJeBezRozpisu, blokMinuty, hodinyZMinut, minutyCasu, prekryvajuSa, sadzbaOdpadu, trvanieMinuty, upozorneniaZapisu, strojProblemy } from "@/lib/vypocty";
export function Kontrola() {
  const demo = useDemo();
  const problemy = strojProblemy(demo.zapisy);
  const cakajuce = demo.zapisy
    .filter((zapis) => zapis.stav === "na_kontrolu")
    .sort((a, b) => a.datum.localeCompare(b.datum) || a.od.localeCompare(b.od));
  const nazov = (id: string) => zakazka(id)?.nazovKratky ?? id;
  const ciste = cakajuce
    .filter((zapis) => upozorneniaZapisu(zapis, demo.zapisy, cinnosti, problemy, nazov).length === 0)
    .map((zapis) => zapis.id);

  if (!cakajuce.length) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-emerald-50 px-6 py-16 text-center">
          <p className="text-3xl font-semibold text-emerald-800">Všetko je skontrolované ✓</p>
          <p className="mt-2 text-stone-600">Na kontrole už nič nečaká.</p>
        </div>
        <Ziadosti />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Na kontrolu</h1>
          <p className="text-stone-600">{textCakajucichDni(cakajuce.length)} na schválenie. Schválením sa prepočítajú výplaty aj zákazky.</p>
        </div>
        <Button onClick={() => demo.schvalitBezChyb(ciste)} disabled={!ciste.length}>
          Schváliť všetko bez chýb
        </Button>
      </div>
      {cakajuce.map((zapis) => (
        <KartaKontroly key={zapis.id} zapis={zapis} />
      ))}
      <Ziadosti />
    </div>
  );
}

function Ziadosti() {
  const demo = useDemo();
  const cakajuce = demo.ziadosti.filter((ziadost) => ziadost.stav === "caka");
  if (!cakajuce.length) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Žiadosti o zmenu</h2>
      {cakajuce.map((ziadost) => (
        <article key={ziadost.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
          <p className="font-semibold">{demo.zamestnanci.find((osoba) => osoba.id === ziadost.zamestnanecId)?.meno} · {datum(ziadost.povodny.datum)}</p>
          <p className="mt-2 text-sm text-stone-600">Pôvodne {ziadost.povodny.od}–{ziadost.povodny.do ?? "bez konca"} · novo {ziadost.novy.od}–{ziadost.novy.do ?? "bez konca"}</p>
          <div className="mt-3 flex gap-2">
            <Button onClick={() => { demo.pridatZapis({ ...ziadost.novy, stav: "schvalene" }); demo.ulozZiadost({ ...ziadost, stav: "schvalena" }); }}>Schváliť</Button>
            <Button variant="outline" onClick={() => demo.ulozZiadost({ ...ziadost, stav: "zamietnuta" })}>Zamietnuť</Button>
          </div>
        </article>
      ))}
    </section>
  );
}

function KartaKontroly({ zapis }: { zapis: DennyZapis }) {
  const demo = useDemo();
  const material = demo.material;
  const [uprava, setUprava] = useState(false);
  const [od, setOd] = useState(zapis.od);
  const [koniec, setKoniec] = useState(zapis.do ?? "15:30");
  const problemy = strojProblemy(demo.zapisy);
  const meno = (id: string) => zamestnanec(id)?.meno ?? id;
  const nazov = (id: string) => zakazka(id)?.nazovKratky ?? id;
  const [fotka, setFotka] = useState<string | null>(null);
  const texty = [
    ...upozorneniaZapisu(zapis, demo.zapisy, cinnosti, problemy, nazov),
    ...zapis.bloky.flatMap((blok) =>
      (blok.odpad ?? [])
        .filter((polozka) => !sadzbaOdpadu(demo.odpad, polozka.odpadId, polozka.jednotka))
        .map(() => "Odvoz odpadu nemá cenu pre zvolenú jednotku. Skontrolujte knižnicu."),
    ),
  ];
  const bezRozpisu = zapis.bloky.some((blok) => blokJeBezRozpisu(blok));
  const iny = demo.zapisy.find((polozka) => polozka.id !== zapis.id && prekryvajuSa({ ...zapis, do: zapis.do ?? koniec }, polozka));
  const ulohyPlanu = (demo.plany.find((plan) => plan.datum === zapis.datum)?.partie ?? [])
    .flatMap((partia) => partia.ulohy.map((uloha) => ({ uloha, ludia: partia.ludia })))
    .filter((riadok) => riadok.uloha.zapisId === zapis.id || (zapis.ludia.some((id) => riadok.ludia.includes(id)) && zapis.bloky.some((blok) => blok.zakazkaId === riadok.uloha.zakazkaId)));

  return (
    <article className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-stone-500">{denVTyzdniVelky(zapis.datum)} {datum(zapis.datum)}</p>
          <h2 className="text-xl font-semibold">{menoLudi(zapis.ludia)}</h2>
          <p className="text-sm text-stone-500">{slovoZapisal(zamestnanec(zapis.zapisal)?.pohlavie)} {meno(zapis.zapisal)}</p>
          {bezRozpisu ? <p className="mt-1 inline-flex rounded-full bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-600">bez rozpisu činností</p> : null}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setUprava((hodnota) => !hodnota)}>Upraviť</Button>
          <Button onClick={() => demo.schvalit(zapis.id)}>Schváliť</Button>
        </div>
      </div>
      {texty.length ? (
        <ul className="mt-3 space-y-1">
          {texty.map((text) => (
            <li key={text} className="rounded-xl bg-orange-50 px-3 py-2 text-sm text-orange-950">{text}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm font-medium text-emerald-700">Bez upozornení</p>
      )}
      <ol className="mt-4 space-y-2 border-l-2 border-emerald-100 pl-4 text-sm">
        <li><span className="text-stone-500">{cas(zapis.od)}</span> začiatok{zapis.prestavkaMin ? `, prestávka ${minutyAkoText(zapis.prestavkaMin)}` : ""}</li>
        {zapis.bloky.map((blok, index) => {
          const planUlohy: PlanUloha | undefined = ulohyPlanu.find((riadok) => riadok.uloha.zakazkaId === blok.zakazkaId)?.uloha
            ?? ulohyPlanu[index]?.uloha;
          const porovnanie = planUlohy
            ? planVsSkutocnost(planUlohy.trvanieMin, blokMinuty(blok))
            : null;
          return (
          <li key={`${blok.zakazkaId}-${index}`}>
            <p className="font-semibold">
              {zakazka(blok.zakazkaId)?.nazov}
              {" · "}
              {zakazka(blok.zakazkaId)?.casti.find((cast) => cast.id === (blok.castId ?? "hlavna"))?.nazov ?? "Hlavná práca"}
            </p>
            {porovnanie ? (
              <p className={porovnanie.vyrazne ? "font-semibold text-orange-800" : "text-stone-500"}>
                {porovnanie.text}
              </p>
            ) : null}
            <p className="text-stone-600">
              {blok.cinnosti.map((cinnost) => {
                const definicia = cinnosti.find((polozka) => polozka.id === cinnost.cinnostId);
                const jednotka = definicia?.mnozstvo?.jednotka;
                const mnozstvo = jednotka && cinnost.mnozstvo ? ` · ${mnozstvoText(cinnost.mnozstvo, jednotka)}` : "";
                return `${cinnost.vlastnyNazov || definicia?.nazov} ${minutyAkoText(cinnost.minuty)}${mnozstvo}`;
              }).join(", ")}
              {blok.cestaMin ? ` · cesta ${minutyAkoText(blok.cestaMin)}` : ""}
              {blok.dovozMin ? ` · dovoz ${minutyAkoText(blok.dovozMin)}` : ""}
              {blok.nakladanieMin ? ` · nakladanie ${minutyAkoText(blok.nakladanieMin)}` : ""}
            </p>
            {blok.material.length ? (
              <p className="text-stone-500">
                Materiál: {blok.material.map((polozka) => {
                  const katalog = material.find((riadok) => riadok.id === polozka.polozkaId);
                  return katalog ? `${katalog.nazov} ${mnozstvoText(polozka.mnozstvo, katalog.jednotka)}` : String(polozka.mnozstvo);
                }).join(", ")}
              </p>
            ) : null}
            {(blok.odpad ?? []).length ? (
              <p className="text-stone-500">
                Odvoz: {(blok.odpad ?? []).map((polozka) => {
                  const definicia = demo.odpad.find((riadok) => riadok.id === polozka.odpadId);
                  const jednotka = polozka.jednotka ?? definicia?.jednotka;
                  const nazovJednotky = jednotka === "m3" ? "m³" : jednotka === "vlecka" ? "vlečka" : jednotka === "bigbag" ? "big bag" : jednotka;
                  return `${definicia?.nazov ?? "Odpad"} ${polozka.mnozstvo.toLocaleString("sk-SK")} ${nazovJednotky ?? ""}`;
                }).join(", ")}
              </p>
            ) : null}
            {blok.stroje.length ? (
              <p className="text-stone-500">
                Stroje: {blok.stroje.map((stroj) => `${demo.stroje.find((riadok) => riadok.id === stroj.strojId)?.nazov ?? "Stroj"} ${stroj.mhDo - stroj.mhOd} MH`).join(", ")}
              </p>
            ) : null}
            {(blok.specificke ?? []).length ? (
              <p className="text-stone-500">
                Špecifické práce: {(blok.specificke ?? []).map((polozka) => {
                  const definicia = demo.specificke.find((riadok) => riadok.id === polozka.pracaId);
                  return `${definicia?.nazov ?? "Práca"} ${polozka.mnozstvo} ${definicia?.jednotka ?? ""}`;
                }).join(", ")}
              </p>
            ) : null}
            {demo.doklady.filter((doklad) => doklad.datum === zapis.datum && doklad.rozdelenie.some((podiel) => podiel.zakazkaId === blok.zakazkaId) && (doklad.pridal === zapis.zapisal || zapis.ludia.includes(doklad.pridal))).map((doklad) => (
              <div key={doklad.id} className="mt-2 flex items-center gap-2">
                {doklad.fotkaId ? (
                  <button type="button" onClick={() => setFotka(doklad.fotkaId)}>
                    <NahladFotky id={doklad.fotkaId} alt={doklad.obchod || "Doklad"} className="h-16 w-16 rounded-lg object-cover" />
                  </button>
                ) : null}
                <span>{doklad.obchod || "Doklad"} {doklad.suma == null ? "" : eur(doklad.suma)}</span>
              </div>
            ))}
            {(blok.fotky ?? []).length ? (
              <div className="mt-2 flex gap-2">
                {blok.fotky?.map((fotkaZaznam) => (
                  <button key={fotkaZaznam.id} type="button" onClick={() => setFotka(fotkaZaznam.id)}>
                    <NahladFotky id={fotkaZaznam.id} alt={fotkaZaznam.popis || "Fotka zo zákazky"} className="h-16 w-16 rounded-lg object-cover" />
                  </button>
                ))}
              </div>
            ) : null}
          </li>
          );
        })}
        <li>
          <span className="text-stone-500">{zapis.do ? cas(zapis.do) : "—"}</span>{" "}
          {zapis.do ? `koniec · ${minutyAkoText(hodinyZMinut(trvanieMinuty(zapis.od, zapis.do, zapis.prestavkaMin)) * 60)}` : "chýba koniec"}
        </li>
      </ol>
      {uprava ? (
        <div className="mt-4 rounded-2xl bg-stone-50 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <CasovaVolba nazov="Začiatok" hodnota={od} onChange={setOd} />
            <CasovaVolba nazov="Koniec" hodnota={koniec} onChange={setKoniec} />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {!zapis.do ? (
              <Button variant="secondary" onClick={() => setKoniec("15:30")}>Doplniť koniec 15:30</Button>
            ) : null}
            {iny?.do && minutyCasu(od) < minutyCasu(iny.do) && minutyCasu(koniec) > minutyCasu(iny.do) ? (
              <Button variant="secondary" onClick={() => setOd(iny.do!)}>Posunúť začiatok na {cas(iny.do)}</Button>
            ) : null}
            <Button
              onClick={() => {
                demo.upravZapis(zapis.id, od, koniec);
                setUprava(false);
              }}
              disabled={minutyCasu(koniec) <= minutyCasu(od)}
            >
              Uložiť úpravu
            </Button>
          </div>
          <p className="mt-2 text-xs text-stone-500">Po zmene času sa činnosti dorovnajú po 15 minútach, aby deň sedel.</p>
        </div>
      ) : null}
      <p className="mt-3 text-xs text-stone-400">Súčet blokov {minutyAkoText(zapis.bloky.reduce((suma, blok) => suma + blokMinuty(blok), 0))}</p>
      {(zapis.historia ?? []).length ? (
        <ul className="mt-3 text-xs text-stone-500">
          {zapis.historia?.map((zmena) => <li key={zmena.id}>{zmena.kto} · {zmena.popis}</li>)}
        </ul>
      ) : null}
      {fotka ? <Zvacsenina id={fotka} popis="Fotka zo zákazky" onZavri={() => setFotka(null)} /> : null}
    </article>
  );
}

function CasovaVolba({ nazov, hodnota, onChange }: { nazov: string; hodnota: string; onChange: (hodnota: string) => void }) {
  function posun(delta: number) {
    const minuty = Math.min(21 * 60, Math.max(5 * 60, minutyCasu(hodnota) + delta));
    const hodiny = Math.floor(minuty / 60);
    const zvysok = minuty % 60;
    onChange(`${hodiny}:${zvysok.toString().padStart(2, "0")}`);
  }
  return (
    <div>
      <p className="text-sm font-semibold">{nazov}</p>
      <div className="mt-1 flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => posun(-15)}>−15</Button>
        <span className="w-16 text-center text-lg font-semibold">{cas(hodnota)}</span>
        <Button variant="outline" size="sm" onClick={() => posun(15)}>+15</Button>
      </div>
    </div>
  );
}
