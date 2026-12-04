"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/context/DemoProvider";
import { dniMesiaca, indexPondelok, nazovMesiaca, noveId, posunDen, tyzdenObdobie, zakazka } from "@/lib/data";
import { zapisDoHistorie } from "@/lib/data/pravidla";
import { cas, datum, denVTyzdniVelky } from "@/lib/format";
import { dnes } from "@/lib/vypocty";
import type { DennyZapis } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Kalendar() {
  const demo = useDemo();
  const [rezim, setRezim] = useState<"mesiac" | "tyzden">("mesiac");
  const [kurz, setKurz] = useState(() => dnes());
  const [plan, setPlan] = useState(false);
  const [planZakazka, setPlanZakazka] = useState("");
  const [planLudia, setPlanLudia] = useState<string[]>([]);
  const [clovek, setClovek] = useState("vsetci");
  const [zakazkaId, setZakazkaId] = useState("vsetky");
  const [den, setDen] = useState<string | null>(() => dnes());
  const [osobaId, setOsobaId] = useState<string | null>(null);

  const tyzden = tyzdenObdobie(kurz);
  const [rok, mesiac] = kurz.split("-").map(Number);
  const dni = rezim === "mesiac" ? dniMesiaca(rok, mesiac) : Array.from({ length: 7 }, (_, index) => posunDen(tyzden.od, index));
  const prazdne = rezim === "mesiac" ? indexPondelok(dni[0] ?? kurz) : 0;

  const filtrovane = useMemo(() => {
    return demo.zapisy.filter((zapis) => {
      if (clovek !== "vsetci" && !zapis.ludia.includes(clovek)) return false;
      if (zakazkaId !== "vsetky" && !zapis.bloky.some((blok) => blok.zakazkaId === zakazkaId)) return false;
      return true;
    });
  }, [demo.zapisy, clovek, zakazkaId]);

  const detailZapisy = demo.zapisy.filter((zapis) => zapis.datum === den && (osobaId ? zapis.ludia.includes(osobaId) : true));

  function ulozUpravu(zapis: DennyZapis, dalsi: DennyZapis, popis: string) {
    demo.pridatZapis(zapisDoHistorie({ ...dalsi, historia: zapis.historia }, "Majiteľ", popis));
    demo.ukazToast("Zmena je v histórii");
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Kalendár</h1>
        <p className="text-stone-600">Mesačný aj týždenný pohľad. Zmeny majiteľa sa zapisujú do histórie.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setRezim("mesiac")} className={cn("rounded-full px-3 py-2 text-sm font-semibold", rezim === "mesiac" ? "bg-emerald-600 text-white" : "bg-white ring-1 ring-stone-200")}>Mesiac</button>
        <button type="button" onClick={() => setRezim("tyzden")} className={cn("rounded-full px-3 py-2 text-sm font-semibold", rezim === "tyzden" ? "bg-emerald-600 text-white" : "bg-white ring-1 ring-stone-200")}>Týždeň</button>
        <button type="button" aria-label="Dozadu" onClick={() => setKurz(posunDen(kurz, rezim === "mesiac" ? -30 : -7))} className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-stone-200"><ChevronLeft className="h-4 w-4" /></button>
        <p className="font-semibold">{rezim === "mesiac" ? nazovMesiaca(rok, mesiac) : tyzden.nazov}</p>
        <button type="button" aria-label="Dopredu" onClick={() => setKurz(posunDen(kurz, rezim === "mesiac" ? 30 : 7))} className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-stone-200"><ChevronRight className="h-4 w-4" /></button>
        <select value={clovek} onChange={(event) => setClovek(event.target.value)} className="h-10 rounded-xl bg-white px-2 ring-1 ring-stone-200">
          <option value="vsetci">Všetci</option>
          {demo.zamestnanci.map((osoba) => <option key={osoba.id} value={osoba.id}>{osoba.meno}</option>)}
        </select>
        <select value={zakazkaId} onChange={(event) => setZakazkaId(event.target.value)} className="h-10 rounded-xl bg-white px-2 ring-1 ring-stone-200">
          <option value="vsetky">Všetky zákazky</option>
          {demo.zakazky.map((polozka) => <option key={polozka.id} value={polozka.id}>{polozka.nazovKratky}</option>)}
        </select>
      </div>
      {!dni.some((iso) => filtrovane.some((zapis) => zapis.datum === iso)) ? (
        <p className="text-stone-600">V tomto období zatiaľ nie je žiadny zápis.</p>
      ) : null}
      {rezim === "mesiac" ? (
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-stone-400">
          {["Po", "Ut", "St", "Št", "Pi", "So", "Ne"].map((nazov) => <div key={nazov}>{nazov}</div>)}
        </div>
      ) : null}
      <div className={cn("grid gap-1", rezim === "mesiac" ? "grid-cols-7" : "grid-cols-1 md:grid-cols-7")}>
        {Array.from({ length: prazdne }, (_, index) => <div key={`p-${index}`} />)}
        {dni.map((iso) => {
          const zapisyDna = filtrovane.filter((zapis) => zapis.datum === iso);
          const volna = demo.volno.filter((zaznam) => iso >= zaznam.od && iso <= zaznam.do);
          return (
            <div key={iso} className={cn("min-h-24 rounded-xl p-1 text-left ring-1", iso === dnes() ? "dnes-pozadie ring-emerald-800" : "bg-white ring-stone-200", den === iso ? "ring-2 ring-emerald-700" : "")}>
              <button type="button" onClick={() => setDen(iso)} className="text-xs font-semibold text-stone-500">{rezim === "tyzden" ? denVTyzdniVelky(iso) : ""} {Number(iso.slice(8))}</button>
              {volna.map((zaznam) => (
                <p key={zaznam.id} className="truncate text-[11px] font-semibold text-orange-700">
                  {demo.zamestnanci.find((osoba) => osoba.id === zaznam.zamestnanecId)?.meno}{" "}
                  {zaznam.typ === "cast_dna" && zaznam.casOd ? `${cas(zaznam.casOd)}–${cas(zaznam.casDo ?? zaznam.casOd)}` : "voľno"}
                </p>
              ))}
              {zapisyDna.map((zapis) => (
                <button key={zapis.id} type="button" onClick={() => { setDen(iso); setOsobaId(zapis.ludia[0] ?? null); }} className="mt-1 block w-full truncate rounded-lg bg-emerald-50 px-1 text-left text-[11px] font-semibold text-emerald-900">
                  {[...new Set(zapis.bloky.map((blok) => zakazka(blok.zakazkaId)?.nazovKratky).filter(Boolean))].join(", ")}
                  {" · "}
                  {zapis.ludia.map((id) => demo.zamestnanci.find((osoba) => osoba.id === id)?.meno).join(", ")}
                </button>
              ))}
            </div>
          );
        })}
      </div>
      {den ? (
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold">{denVTyzdniVelky(den)} {datum(den)}</h2>
            <Button size="sm" variant="outline" onClick={() => { setPlan(true); setPlanZakazka(demo.zakazky.find((polozka) => polozka.stav !== "hotovo")?.id ?? ""); setPlanLudia([]); }}>Naplánovať</Button>
            <Button
              size="sm"
              onClick={() => {
                const id = noveId("z");
                const ciel = osobaId && osobaId !== "vsetci" ? osobaId : demo.zamestnanci[0].id;
                demo.pridatZapis(zapisDoHistorie({
                  id,
                  datum: den,
                  ludia: [ciel],
                  zapisal: ciel,
                  stav: "na_kontrolu",
                  od: "7:30",
                  do: "15:30",
                  prestavkaMin: 30,
                  bloky: [{ zakazkaId: demo.zakazky[0]?.id ?? "novakovci", castId: "hlavna", cinnosti: [], material: [], stroje: [], cestaMin: 0, dovozMin: 0, nakladanieMin: 0, prestojMin: 0, bezRozpisu: true, pracaMin: 450 }],
                }, "Majiteľ", "Pridal zápis"));
              }}
            >
              Pridať zápis
            </Button>
          </div>
          {plan ? (
            <form
              className="mt-4 grid gap-3 rounded-xl bg-emerald-50 p-3"
              onSubmit={(event) => {
                event.preventDefault();
                if (!planZakazka || !planLudia.length) return;
                demo.ulozPlan({ id: noveId("plan"), ludia: planLudia, zakazkaId: planZakazka, od: null, plan: true, datum: den });
                setPlan(false);
              }}
            >
              <label className="text-sm font-semibold">Zákazka
                <select value={planZakazka} onChange={(event) => setPlanZakazka(event.target.value)} className="mt-1 h-11 w-full rounded-xl bg-white px-2 font-normal ring-1 ring-stone-200">
                  {demo.zakazky.filter((polozka) => polozka.stav !== "hotovo").map((polozka) => <option key={polozka.id} value={polozka.id}>{polozka.nazov}</option>)}
                </select>
              </label>
              <div className="flex flex-wrap gap-2">
                {demo.zamestnanci.filter((osoba) => osoba.aktivny !== false).map((osoba) => (
                  <label key={osoba.id} className="flex items-center gap-2 rounded-full bg-white px-3 py-2 text-sm font-semibold">
                    <input
                      type="checkbox"
                      checked={planLudia.includes(osoba.id)}
                      onChange={(event) => setPlanLudia((aktual) => event.target.checked ? [...aktual, osoba.id] : aktual.filter((id) => id !== osoba.id))}
                    />
                    {osoba.meno}
                  </label>
                ))}
              </div>
              <Button type="submit" disabled={!planZakazka || !planLudia.length}>Uložiť plán</Button>
            </form>
          ) : null}
          <div className="mt-3 space-y-4">
            {detailZapisy.map((zapis) => (
              <article key={zapis.id} className="rounded-xl bg-stone-50 p-3">
                <p className="font-semibold">{zapis.ludia.map((id) => demo.zamestnanci.find((osoba) => osoba.id === id)?.meno).join(", ")} · {cas(zapis.od)}{zapis.do ? `–${cas(zapis.do)}` : ""}</p>
                {zapis.bloky.map((blok, index) => (
                  <div key={`${blok.zakazkaId}-${index}`} className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                    <span>{zakazka(blok.zakazkaId)?.nazovKratky}</span>
                    <select
                      value={blok.zakazkaId}
                      onChange={(event) => {
                        const bloky = zapis.bloky.map((polozka, poradie) => poradie === index ? { ...polozka, zakazkaId: event.target.value, castId: "hlavna" } : polozka);
                        ulozUpravu(zapis, { ...zapis, bloky }, "Presunul zápis na inú zákazku");
                      }}
                      className="h-9 rounded-lg bg-white px-2 ring-1 ring-stone-200"
                    >
                      {demo.zakazky.map((polozka) => <option key={polozka.id} value={polozka.id}>{polozka.nazovKratky}</option>)}
                    </select>
                    <select
                      value={blok.castId ?? "hlavna"}
                      onChange={(event) => {
                        const bloky = zapis.bloky.map((polozka, poradie) => poradie === index ? { ...polozka, castId: event.target.value } : polozka);
                        ulozUpravu(zapis, { ...zapis, bloky }, "Presunul zápis na inú časť");
                      }}
                      className="h-9 rounded-lg bg-white px-2 ring-1 ring-stone-200"
                    >
                      {(zakazka(blok.zakazkaId)?.casti ?? []).map((cast) => <option key={cast.id} value={cast.id}>{cast.nazov}</option>)}
                    </select>
                  </div>
                ))}
                {(zapis.historia ?? []).length ? (
                  <ul className="mt-2 text-xs text-stone-500">
                    {zapis.historia?.map((zmena) => <li key={zmena.id}>{zmena.kto}: {zmena.popis}</li>)}
                  </ul>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
