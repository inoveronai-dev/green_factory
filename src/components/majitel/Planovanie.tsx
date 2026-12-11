"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/context/DemoProvider";
import { noveId, posunDen, tyzdenObdobie, zakazka } from "@/lib/data";
import { cas, datum, datumKratky, denVTyzdni, denVTyzdniVelky, minutyAkoText, textUloh } from "@/lib/format";
import {
  jeNaRade,
  naplanovaneOkolo,
  rozlozDoDna,
  skopirujPartie,
  terminUdrzby,
  ulohaMimoPracovnehoCasu,
  vydrzDna,
} from "@/lib/planovanie";
import type { DennyPlan, PlanPartia, PlanUloha, StavPlanUlohy } from "@/lib/types";
import { dnes, minutyCasu, trvanieMinuty } from "@/lib/vypocty";
import { cn } from "@/lib/utils";

const DNI = ["Po", "Ut", "St", "Št", "Pi", "So", "Ne"];

function stavText(stav: StavPlanUlohy) {
  if (stav === "hotovo") return "Hotovo";
  if (stav === "prebieha") return "Prebieha";
  return "Čaká";
}

function stavTrieda(stav: StavPlanUlohy) {
  if (stav === "hotovo") return "bg-emerald-100 text-emerald-800";
  if (stav === "prebieha") return "bg-orange-100 text-orange-900";
  return "bg-stone-100 text-stone-600";
}

function stavBodka(stav: StavPlanUlohy) {
  if (stav === "hotovo") return "bg-emerald-500";
  if (stav === "prebieha") return "bg-orange-500";
  return "bg-stone-400";
}

export function Planovanie() {
  const demo = useDemo();
  const [kurz, setKurz] = useState(() => dnes());
  const [den, setDen] = useState<string | null>(null);
  const tyzden = tyzdenObdobie(kurz);
  const dni = Array.from({ length: 7 }, (_, index) => posunDen(tyzden.od, index));
  const zajtra = posunDen(dnes(), 1);

  function planDna(iso: string) {
    return demo.plany.find((plan) => plan.datum === iso);
  }

  function kopirujTyzden(posun: number) {
    for (const iso of dni) {
      const zdroj = planDna(posunDen(iso, -posun));
      if (!zdroj?.partie.length) continue;
      demo.ulozDennyPlan({ datum: iso, partie: skopirujPartie(zdroj.partie, noveId) });
    }
    demo.ukazToast("Týždeň je skopírovaný");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Plánovanie</h1>
          <p className="text-stone-600">Večer vyklikáte prácu na ďalší deň. Partia ju ráno uvidí v mobile.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => kopirujTyzden(7)}>Kopírovať z minulého týždňa</Button>
          <Button variant="outline" onClick={() => kopirujTyzden(14)}>Spred 14 dní</Button>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Predchádzajúci týždeň" onClick={() => setKurz(posunDen(kurz, -7))} className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-stone-200"><ChevronLeft className="h-4 w-4" /></button>
        <p className="font-semibold">{tyzden.nazov}</p>
        <button type="button" aria-label="Ďalší týždeň" onClick={() => setKurz(posunDen(kurz, 7))} className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-stone-200"><ChevronRight className="h-4 w-4" /></button>
      </div>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-7">
        {dni.map((iso, index) => {
          const plan = planDna(iso);
          const ulohy = plan?.partie.flatMap((partia) => partia.ulohy) ?? [];
          const vydrz = vydrzDna(ulohy, demo.nastavenia);
          return (
            <button
              key={iso}
              type="button"
              onClick={() => setDen(iso)}
              className={cn(
                "flex min-h-36 flex-col rounded-2xl bg-white p-2 text-left ring-1 ring-stone-200",
                iso === zajtra && "bg-orange-50 ring-2 ring-orange-400",
                den === iso && "ring-2 ring-emerald-700",
              )}
            >
              <p className="text-xs font-semibold text-stone-500">{DNI[index]} {Number(iso.slice(8))}.{Number(iso.slice(5, 7))}.</p>
              <p className="mt-1 text-xs text-stone-500">
                {textUloh(ulohy.length)}
                {ulohy.length ? ` · ${minutyAkoText(vydrz.praca)}${vydrz.presuny ? " (+ presuny)" : ""}` : ""}
              </p>
              <div className="mt-2 flex-1 space-y-2">
                {plan?.partie.map((partia) => (
                  <div key={partia.id} className="rounded-xl bg-emerald-50 px-2 py-1.5">
                    <p className="text-xs font-semibold text-emerald-900">{partia.ludia.map((id) => demo.zamestnanci.find((osoba) => osoba.id === id)?.meno).filter(Boolean).join(", ") || "Partia"}</p>
                    {partia.ulohy.map((uloha) => (
                      <p key={uloha.id} className="mt-0.5 flex items-start gap-1.5 text-xs text-stone-700">
                        <span className={cn("mt-1 h-1.5 w-1.5 shrink-0 rounded-full", stavBodka(uloha.stav))} aria-label={stavText(uloha.stav)} />
                        <span className="leading-snug break-words">{zakazka(uloha.zakazkaId)?.nazovKratky}</span>
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            </button>
          );
        })}
      </div>
      {den ? (
        <PlanDnaPanel
          den={den}
          onZavri={() => setDen(null)}
          ulozeny={planDna(den)}
        />
      ) : null}
    </div>
  );
}

function PlanDnaPanel({ den, onZavri, ulozeny }: { den: string; onZavri: () => void; ulozeny?: DennyPlan }) {
  const demo = useDemo();
  const [plan, setPlan] = useState<DennyPlan>(() => ulozeny ?? { datum: den, partie: [] });
  const [pridavam, setPridavam] = useState(false);
  const [ludia, setLudia] = useState<string[]>([]);
  const [vyplnit, setVyplnit] = useState(false);
  const vydrz = useMemo(() => {
    const ulohy = plan.partie.flatMap((partia) => partia.ulohy);
    return vydrzDna(ulohy, demo.nastavenia);
  }, [plan, demo.nastavenia]);

  function ulozPartie(partie: PlanPartia[]) {
    setPlan({ datum: den, partie });
  }

  function kopirujDen(posun: number) {
    const zdroj = demo.plany.find((polozka) => polozka.datum === posunDen(den, -posun));
    if (!zdroj?.partie.length) {
      demo.ukazToast("V ten deň plán nebol");
      return;
    }
    ulozPartie(skopirujPartie(zdroj.partie, noveId));
  }

  function odstranPartiu(partiaId: string) {
    const partia = plan.partie.find((polozka) => polozka.id === partiaId);
    if (!partia) return;
    if (partia.ulohy.length && !window.confirm(`Odstrániť partiu ${partia.ludia.map((id) => demo.zamestnanci.find((osoba) => osoba.id === id)?.meno).filter(Boolean).join(", ") || ""} s ${textUloh(partia.ulohy.length)}?`)) {
      return;
    }
    ulozPartie(plan.partie.filter((polozka) => polozka.id !== partiaId));
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-stone-50 p-4 lg:static lg:z-auto lg:overflow-visible lg:rounded-2xl lg:bg-white lg:p-5 lg:shadow-sm lg:ring-1 lg:ring-emerald-950/5">
      <div className="mx-auto max-w-lg lg:max-w-none">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold">{denVTyzdniVelky(den)} {datum(den)}</h2>
            <p className={cn("mt-1 text-sm font-semibold", vydrz.rozdiel >= 0 ? "text-emerald-800" : "text-red-700")}>{vydrz.text}</p>
          </div>
          <button type="button" onClick={onZavri} className="rounded-full bg-white px-3 py-2 text-sm font-semibold ring-1 ring-stone-200 lg:bg-stone-100">Zavrieť</button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => kopirujDen(7)}>Kopírovať spred 7 dní</Button>
          <Button size="sm" variant="outline" onClick={() => kopirujDen(14)}>Spred 14 dní</Button>
          <Button size="sm" variant="outline" onClick={() => setVyplnit(true)}>Vyplniť pravidelné údržby</Button>
          <Button size="sm" onClick={() => setPridavam(true)}>Pridať partiu</Button>
        </div>
        {pridavam ? (
          <VyberLudi
            ludia={ludia}
            onToggle={(id) => setLudia((aktual) => aktual.includes(id) ? aktual.filter((polozka) => polozka !== id) : [...aktual, id])}
            onHotovo={() => {
              if (!ludia.length) return;
              ulozPartie([...plan.partie, { id: noveId("partia"), ludia, ulohy: [] }]);
              setLudia([]);
              setPridavam(false);
            }}
          />
        ) : null}
        {vyplnit ? (
          <VyplnitUdrzby
            den={den}
            onZrusit={() => setVyplnit(false)}
            onPotvrdit={(partie) => {
              ulozPartie([...plan.partie, ...partie]);
              setVyplnit(false);
            }}
          />
        ) : null}
        <div className="mt-4 space-y-4">
          {plan.partie.map((partia) => (
            <PartiaKarta
              key={partia.id}
              den={den}
              partia={partia}
              onChange={(dalsia) => ulozPartie(plan.partie.map((polozka) => polozka.id === partia.id ? dalsia : polozka))}
              onOdstranPartiu={() => odstrannPartiuSafe(partia)}
              onPresun={(uloha, ciel) => {
                const bez = plan.partie.map((polozka) => polozka.id === partia.id
                  ? { ...polozka, ulohy: polozka.ulohy.filter((riadok) => riadok.id !== uloha.id) }
                  : polozka);
                ulozPartie(bez);
                demo.ulozDennyPlan({ datum: den, partie: bez });
                const existujuci = demo.plany.find((polozka) => polozka.datum === ciel);
                const cielPartia: PlanPartia = existujuci?.partie.find((polozka) => rovnaky(polozka.ludia, partia.ludia))
                  ?? { id: noveId("partia"), ludia: partia.ludia, ulohy: [] };
                const noveUlohy = [...cielPartia.ulohy, { ...uloha, id: noveId("uloha"), stav: "caka" as const, zapisId: undefined }];
                const partie = existujuci
                  ? existujuci.partie.some((polozka) => polozka.id === cielPartia.id)
                    ? existujuci.partie.map((polozka) => polozka.id === cielPartia.id ? { ...polozka, ulohy: noveUlohy } : polozka)
                    : [...existujuci.partie, { ...cielPartia, ulohy: noveUlohy }]
                  : [{ ...cielPartia, ulohy: noveUlohy }];
                demo.ulozDennyPlan({ datum: ciel, partie });
                demo.ukazToast("Úloha je presunutá");
              }}
            />
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => ulozPartie(plan.partie.map((partia) => ({ ...partia, ulohy: rozlozDoDna(partia.ulohy, demo.nastavenia) })))}
          >
            Rozložiť do dňa
          </Button>
          <Button onClick={() => { demo.ulozDennyPlan(plan); demo.ukazToast("Plán je uložený"); }}>Uložiť plán</Button>
        </div>
      </div>
    </div>
  );

  function odstrannPartiuSafe(partia: PlanPartia) {
    odstranPartiu(partia.id);
  }
}

function rovnaky(a: string[], b: string[]) {
  return a.length === b.length && [...a].sort().join() === [...b].join();
}

function VyberLudi({ ludia, onToggle, onHotovo }: { ludia: string[]; onToggle: (id: string) => void; onHotovo: () => void }) {
  const demo = useDemo();
  return (
    <div className="mt-3 rounded-2xl bg-white p-3 ring-1 ring-stone-200">
      <p className="text-sm font-semibold">Kto ide</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {demo.zamestnanci.filter((osoba) => osoba.aktivny !== false).map((osoba) => (
          <button key={osoba.id} type="button" onClick={() => onToggle(osoba.id)} className={cn("rounded-full px-3 py-1.5 text-sm font-semibold", ludia.includes(osoba.id) ? "bg-emerald-700 text-white" : "bg-stone-100")}>
            {osoba.meno}
          </button>
        ))}
      </div>
      <Button className="mt-3" size="sm" disabled={!ludia.length} onClick={onHotovo}>Hotovo</Button>
    </div>
  );
}

function VyplnitUdrzby({ den, onZrusit, onPotvrdit }: { den: string; onZrusit: () => void; onPotvrdit: (partie: PlanPartia[]) => void }) {
  const demo = useDemo();
  const naRade = demo.zakazky.filter((polozka) => polozka.stav !== "hotovo" && jeNaRade(polozka, demo.zapisy, den, demo.plany));
  const [vybrane, setVybrane] = useState<string[]>(naRade.map((polozka) => polozka.id));
  return (
    <div className="mt-3 rounded-2xl bg-white p-3 ring-1 ring-stone-200">
      <p className="text-sm font-semibold">Pravidelné údržby na rade</p>
      <div className="mt-2 space-y-1">
        {naRade.map((polozka) => (
          <label key={polozka.id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={vybrane.includes(polozka.id)} onChange={(event) => setVybrane((aktual) => event.target.checked ? [...aktual, polozka.id] : aktual.filter((id) => id !== polozka.id))} />
            {polozka.nazovKratky}
            <span className="text-stone-500">{polozka.udrzba?.partia.map((id) => demo.zamestnanci.find((osoba) => osoba.id === id)?.meno).filter(Boolean).join(", ")}</span>
          </label>
        ))}
        {!naRade.length ? <p className="text-sm text-stone-500">V tento deň nie je žiadna údržba po termíne.</p> : null}
      </div>
      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="outline" onClick={onZrusit}>Zrušiť</Button>
        <Button
          size="sm"
          disabled={!vybrane.length}
          onClick={() => {
            const skupiny = new Map<string, PlanPartia>();
            for (const id of vybrane) {
              const polozka = naRade.find((zakazkaDen) => zakazkaDen.id === id);
              if (!polozka?.udrzba) continue;
              const kluc = [...polozka.udrzba.partia].sort().join(",");
              const partia = skupiny.get(kluc) ?? { id: noveId("partia"), ludia: polozka.udrzba.partia, ulohy: [] };
              partia.ulohy.push(ulohaZoZakazky(polozka.id, polozka.udrzba.obvyklyCasMin, polozka.udrzba.ukony, polozka.udrzba.poznamka));
              skupiny.set(kluc, partia);
            }
            onPotvrdit([...skupiny.values()]);
          }}
        >
          Potvrdiť
        </Button>
      </div>
    </div>
  );
}

function ulohaZoZakazky(zakazkaId: string, trvanieMin: number, ukony: string[], poznamka: string): PlanUloha {
  return {
    id: noveId("uloha"),
    zakazkaId,
    trvanieMin: trvanieMin || 60,
    od: null,
    do: null,
    ukony: [...ukony],
    poznamka,
    stav: "caka",
  };
}

function PartiaKarta({
  den,
  partia,
  onChange,
  onPresun,
  onOdstranPartiu,
}: {
  den: string;
  partia: PlanPartia;
  onChange: (dalsia: PlanPartia) => void;
  onPresun: (uloha: PlanUloha, ciel: string) => void;
  onOdstranPartiu: () => void;
}) {
  const demo = useDemo();
  const [pridavam, setPridavam] = useState(false);
  const [opakovat, setOpakovat] = useState(false);
  const [krok, setKrok] = useState<7 | 14>(7);
  const [dokedy, setDokedy] = useState(posunDen(den, 28));
  const mena = partia.ludia.map((id) => demo.zamestnanci.find((osoba) => osoba.id === id)?.meno).filter(Boolean).join(", ");

  function posun(index: number, smer: -1 | 1) {
    const ciel = index + smer;
    if (ciel < 0 || ciel >= partia.ulohy.length) return;
    const ulohy = [...partia.ulohy];
    const [presunuta] = ulohy.splice(index, 1);
    ulohy.splice(ciel, 0, presunuta);
    onChange({ ...partia, ulohy });
  }

  function pusti(index: number, id: string) {
    const odkial = partia.ulohy.findIndex((uloha) => uloha.id === id);
    if (odkial < 0 || odkial === index) return;
    const ulohy = [...partia.ulohy];
    const [presunuta] = ulohy.splice(odkial, 1);
    ulohy.splice(index, 0, presunuta);
    onChange({ ...partia, ulohy });
  }

  function odstrannUlohu(uloha: PlanUloha) {
    const pred = partia;
    onChange({ ...partia, ulohy: partia.ulohy.filter((riadok) => riadok.id !== uloha.id) });
    demo.ukazToast("Úloha je odstránená", {
      akcia: "Späť",
      ms: 5000,
      onAkcia: () => onChange(pred),
    });
  }

  return (
    <section className="rounded-2xl bg-white p-3 ring-1 ring-emerald-950/10 lg:bg-stone-50">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">{mena || "Partia"}</h3>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setPridavam((hodnota) => !hodnota)}>Pridať úlohy</Button>
          <Button size="sm" variant="outline" onClick={() => setOpakovat((hodnota) => !hodnota)}>Opakovať</Button>
          <Button size="sm" variant="outline" onClick={onOdstranPartiu}>Odstrániť partiu</Button>
        </div>
      </div>
      {pridavam ? (
        <VyberZakaziek
          den={den}
          uzSu={partia.ulohy.map((uloha) => uloha.zakazkaId)}
          onPridat={(ids) => {
            const nove = ids.map((id) => {
              const polozka = demo.zakazky.find((zakazkaDen) => zakazkaDen.id === id);
              return ulohaZoZakazky(id, polozka?.udrzba?.obvyklyCasMin ?? 60, polozka?.udrzba?.ukony ?? [], polozka?.udrzba?.poznamka ?? "");
            });
            onChange({ ...partia, ulohy: [...partia.ulohy, ...nove] });
            setPridavam(false);
          }}
        />
      ) : null}
      {opakovat ? (
        <form
          className="mt-3 flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            let cursor = posunDen(den, krok);
            while (cursor <= dokedy) {
              const existujuci = demo.plany.find((polozka) => polozka.datum === cursor);
              const kopia = skopirujPartie([partia], noveId)[0];
              demo.ulozDennyPlan({
                datum: cursor,
                partie: [...(existujuci?.partie ?? []), kopia],
              });
              cursor = posunDen(cursor, krok);
            }
            setOpakovat(false);
            demo.ukazToast("Opakovanie je uložené");
          }}
        >
          <select value={krok} onChange={(event) => setKrok(Number(event.target.value) as 7 | 14)} className="h-10 rounded-xl bg-white px-2 ring-1 ring-stone-200">
            <option value={7}>každý týždeň</option>
            <option value={14}>každé 2 týždne</option>
          </select>
          <input type="date" value={dokedy} onChange={(event) => setDokedy(event.target.value)} className="h-10 rounded-xl bg-white px-2 ring-1 ring-stone-200" />
          <Button type="submit" size="sm">Uložiť opakovanie</Button>
        </form>
      ) : null}
      <div className="mt-3 space-y-2">
        {partia.ulohy.map((uloha, index) => (
          <UlohaRiadok
            key={uloha.id}
            uloha={uloha}
            onChange={(dalsia) => onChange({ ...partia, ulohy: partia.ulohy.map((polozka) => polozka.id === uloha.id ? dalsia : polozka) })}
            onHore={() => posun(index, -1)}
            onDole={() => posun(index, 1)}
            onPresun={(ciel) => onPresun(uloha, ciel)}
            onOdstran={() => odstrannUlohu(uloha)}
            onTah={() => uloha.id}
            onPust={(id) => pusti(index, id)}
          />
        ))}
      </div>
    </section>
  );
}

function VyberZakaziek({ den, uzSu, onPridat }: { den: string; uzSu: string[]; onPridat: (ids: string[]) => void }) {
  const demo = useDemo();
  const [hladanie, setHladanie] = useState("");
  const [vybrane, setVybrane] = useState<string[]>([]);
  const otvorene = demo.zakazky.filter((polozka) => polozka.stav !== "hotovo" && !uzSu.includes(polozka.id));
  const naRade = otvorene.filter((polozka) => jeNaRade(polozka, demo.zapisy, den, demo.plany));
  const nedavno = useMemo(() => {
    const ids = [...demo.plany].sort((a, b) => b.datum.localeCompare(a.datum)).flatMap((plan) => plan.partie.flatMap((partia) => partia.ulohy.map((uloha) => uloha.zakazkaId)));
    return [...new Set(ids)].filter((id) => otvorene.some((polozka) => polozka.id === id) && !naRade.some((polozka) => polozka.id === id)).slice(0, 6);
  }, [demo.plany, otvorene, naRade]);
  const text = hladanie.trim().toLowerCase();
  const filtruj = (polozka: { nazov: string; nazovKratky: string }) => !text || polozka.nazov.toLowerCase().includes(text) || polozka.nazovKratky.toLowerCase().includes(text);

  function prepinac(id: string) {
    setVybrane((aktual) => aktual.includes(id) ? aktual.filter((polozka) => polozka !== id) : [...aktual, id]);
  }

  function potvrdPridanie() {
    const konflikty = vybrane
      .map((id) => {
        const naplanovane = naplanovaneOkolo(id, demo.plany, den, 3);
        const polozka = demo.zakazky.find((zakazkaDen) => zakazkaDen.id === id);
        return naplanovane && polozka ? { id, naplanovane, nazov: polozka.nazovKratky } : null;
      })
      .filter(Boolean) as { id: string; naplanovane: string; nazov: string }[];
    for (const konflikt of konflikty) {
      const denNazov = denVTyzdni(konflikt.naplanovane);
      if (!window.confirm(`${konflikt.nazov} sú už naplánované na ${denNazov} ${datumKratky(konflikt.naplanovane)} Pridať aj tak?`)) {
        return;
      }
    }
    onPridat(vybrane);
  }

  function sekcia(nazov: string, ids: typeof otvorene, ukazNaplanovane = false) {
    const zoznam = ids.filter(filtruj);
    if (!zoznam.length) return null;
    return (
      <div className="mt-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{nazov}</p>
        {zoznam.map((polozka) => {
          const naRadePolozka = jeNaRade(polozka, demo.zapisy, den, demo.plany);
          const naplanovane = ukazNaplanovane ? naplanovaneOkolo(polozka.id, demo.plany, den, 3) : null;
          return (
            <label key={polozka.id} className="mt-1 flex flex-wrap items-center gap-2 text-sm">
              <input type="checkbox" checked={vybrane.includes(polozka.id)} onChange={() => prepinac(polozka.id)} />
              <span className="font-semibold">{polozka.nazovKratky}</span>
              {naRadePolozka ? <Meskanie den={den} zakazkaId={polozka.id} /> : null}
              {naplanovane ? <span className="text-stone-400">naplánované {datumKratky(naplanovane)}</span> : null}
            </label>
          );
        })}
      </div>
    );
  }

  const ostatne = otvorene.filter((polozka) => !naRade.some((ina) => ina.id === polozka.id) && !nedavno.includes(polozka.id));
  return (
    <div className="mt-3 rounded-xl bg-white p-3 ring-1 ring-stone-200">
      <input value={hladanie} onChange={(event) => setHladanie(event.target.value)} placeholder="Hľadať zákazku" className="h-11 w-full rounded-xl px-3 ring-1 ring-stone-200 outline-none" />
      {sekcia("Na rade", naRade)}
      {sekcia("Naposledy použité", nedavno.map((id) => otvorene.find((polozka) => polozka.id === id)!).filter(Boolean), true)}
      {sekcia("Všetky", ostatne, true)}
      <Button className="mt-3" size="sm" disabled={!vybrane.length} onClick={potvrdPridanie}>Pridať</Button>
    </div>
  );
}

function Meskanie({ den, zakazkaId }: { den: string; zakazkaId: string }) {
  const demo = useDemo();
  const polozka = demo.zakazky.find((zakazkaDen) => zakazkaDen.id === zakazkaId);
  if (!polozka) return null;
  const termin = terminUdrzby(polozka, demo.zapisy, den, demo.plany);
  if (termin.meskanie <= 0) return null;
  return <span className="font-semibold text-red-700">meškanie {termin.meskanie} {termin.meskanie === 1 ? "deň" : "dni"}</span>;
}

function UlohaRiadok({
  uloha,
  onChange,
  onHore,
  onDole,
  onPresun,
  onOdstran,
  onTah,
  onPust,
}: {
  uloha: PlanUloha;
  onChange: (dalsia: PlanUloha) => void;
  onHore: () => void;
  onDole: () => void;
  onPresun: (ciel: string) => void;
  onOdstran: () => void;
  onTah: () => string;
  onPust: (id: string) => void;
}) {
  const demo = useDemo();
  const [presun, setPresun] = useState(false);
  const [ciel, setCiel] = useState(posunDen(dnes(), 1));
  const [iny, setIny] = useState(false);
  const polozka = zakazka(uloha.zakazkaId);
  const mimo = ulohaMimoPracovnehoCasu(uloha, demo.nastavenia);
  const zapis = uloha.zapisId ? demo.zapisy.find((polozkaZapis) => polozkaZapis.id === uloha.zapisId) : undefined;
  const skutocne = zapis?.do ? trvanieMinuty(zapis.od, zapis.do, zapis.prestavkaMin) : null;

  return (
    <article
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", onTah());
      }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        onPust(event.dataTransfer.getData("text/plain"));
      }}
      className={cn("rounded-xl bg-white p-3 ring-1 ring-stone-200", mimo && "ring-orange-300")}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">{polozka?.nazov ?? "Zákazka"}</p>
            <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", stavTrieda(uloha.stav))}>{stavText(uloha.stav)}</span>
          </div>
          <p className="text-sm text-stone-500">
            {uloha.od && uloha.do ? `${cas(uloha.od)} – ${cas(uloha.do)}` : minutyAkoText(uloha.trvanieMin)}
            {uloha.stav === "hotovo" && skutocne != null ? ` · skutočne ${minutyAkoText(skutocne)}` : ""}
          </p>
          {mimo ? <p className="text-xs font-semibold text-orange-700">mimo pracovného času</p> : null}
        </div>
        <div className="flex gap-1">
          <button type="button" aria-label="Vyššie" onClick={onHore} className="flex h-9 w-9 items-center justify-center rounded-lg bg-stone-100"><ChevronUp className="h-4 w-4" /></button>
          <button type="button" aria-label="Nižšie" onClick={onDole} className="flex h-9 w-9 items-center justify-center rounded-lg bg-stone-100"><ChevronDown className="h-4 w-4" /></button>
          <button type="button" aria-label="Odstrániť" onClick={onOdstran} className="flex h-9 w-9 items-center justify-center rounded-lg bg-stone-100 text-stone-600"><Trash2 className="h-4 w-4" /></button>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => onChange({ ...uloha, trvanieMin: Math.max(15, uloha.trvanieMin - 15) })}>−15 min</Button>
        <span className="text-sm font-semibold">{minutyAkoText(uloha.trvanieMin)}</span>
        <Button size="sm" variant="outline" onClick={() => onChange({ ...uloha, trvanieMin: uloha.trvanieMin + 15 })}>+15 min</Button>
        <label className="text-xs font-semibold">Od
          <input value={uloha.od ?? ""} onChange={(event) => onChange({ ...uloha, od: event.target.value || null, trvanieMin: event.target.value && uloha.do ? Math.max(15, minutyCasu(uloha.do) - minutyCasu(event.target.value)) : uloha.trvanieMin })} className="ml-1 h-9 w-20 rounded-lg px-2 ring-1 ring-stone-200" />
        </label>
        <label className="text-xs font-semibold">Do
          <input value={uloha.do ?? ""} onChange={(event) => onChange({ ...uloha, do: event.target.value || null, trvanieMin: uloha.od && event.target.value ? Math.max(15, minutyCasu(event.target.value) - minutyCasu(uloha.od)) : uloha.trvanieMin })} className="ml-1 h-9 w-20 rounded-lg px-2 ring-1 ring-stone-200" />
        </label>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {demo.cinnosti.filter((cinnost) => cinnost.id !== "ine").map((cinnost) => {
          const zapnute = uloha.ukony.includes(cinnost.id);
          return (
            <button key={cinnost.id} type="button" onClick={() => onChange({ ...uloha, ukony: zapnute ? uloha.ukony.filter((id) => id !== cinnost.id) : [...uloha.ukony, cinnost.id] })} className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", zapnute ? "bg-emerald-700 text-white" : "bg-stone-100")}>
              {cinnost.nazov}
            </button>
          );
        })}
        <button type="button" onClick={() => setIny((hodnota) => !hodnota)} className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold">Iný úkon</button>
      </div>
      {iny ? (
        <form
          className="mt-2 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const nazov = String(data.get("nazov") ?? "").trim();
            if (!nazov) return;
            const id = noveId("cin");
            demo.pridajCinnost({ id, nazov, ikona: "leaf" });
            onChange({ ...uloha, ukony: [...uloha.ukony, id] });
            setIny(false);
          }}
        >
          <input name="nazov" placeholder="Názov úkonu" className="h-9 flex-1 rounded-lg px-2 text-sm ring-1 ring-stone-200" />
          <Button type="submit" size="sm">Pridať</Button>
        </form>
      ) : null}
      <input value={uloha.poznamka} onChange={(event) => onChange({ ...uloha, poznamka: event.target.value })} placeholder="Poznámka" className="mt-2 h-10 w-full rounded-lg px-2 text-sm ring-1 ring-stone-200 outline-none" />
      <div className="mt-2">
        {presun ? (
          <div className="flex flex-wrap items-center gap-2">
            <input type="date" value={ciel} onChange={(event) => setCiel(event.target.value)} className="h-9 rounded-lg px-2 ring-1 ring-stone-200" />
            <Button size="sm" onClick={() => onPresun(ciel)}>Presunúť</Button>
          </div>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setPresun(true)}>Presunúť</Button>
        )}
      </div>
    </article>
  );
}
