"use client";

import { useMemo, useState } from "react";
import { Receipt } from "lucide-react";
import { DokladFormular } from "@/components/DokladFormular";
import { Prazdny } from "@/components/Prazdny";
import { NahladFotky, Zvacsenina } from "@/components/NahladFotky";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/context/DemoProvider";
import { nazovMesiaca } from "@/lib/data";
import { datum, eur } from "@/lib/format";
import type { Doklad } from "@/lib/types";

export function Doklady() {
  const demo = useDemo();
  const [zakazkaId, setZakazkaId] = useState("vsetky");
  const [mesiac, setMesiac] = useState("vsetky");
  const [lenNepriradene, setLenNepriradene] = useState(false);
  const [vybraty, setVybraty] = useState<string | null>(null);
  const [novy, setNovy] = useState(false);
  const [fotka, setFotka] = useState<string | null>(null);

  const mesiace = useMemo(() => {
    return [...new Set(demo.doklady.map((doklad) => doklad.datum.slice(0, 7)))].sort();
  }, [demo.doklady]);

  const zoznam = demo.doklady.filter((doklad) => {
    if (lenNepriradene && doklad.stav !== "nepriradeny" && doklad.rozdelenie.length > 0) return false;
    if (zakazkaId !== "vsetky" && !doklad.rozdelenie.some((podiel) => podiel.zakazkaId === zakazkaId)) return false;
    if (mesiac !== "vsetky" && !doklad.datum.startsWith(mesiac)) return false;
    return true;
  });
  const detail = demo.doklady.find((doklad) => doklad.id === vybraty);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Doklady</h1>
          <p className="text-stone-600">Účtenky s fotkou, sumou a rozdelením na zákazky.</p>
        </div>
        <Button onClick={() => setNovy(true)}>Pridať doklad</Button>
      </div>
      {!demo.doklady.length && !novy ? <Prazdny ikona={Receipt} text="Zatiaľ žiadne doklady." akcia="Pridať doklad" onClick={() => setNovy(true)} /> : null}
      {novy ? (
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-950/5">
          <DokladFormular
            kto="majitel"
            onZrusit={() => setNovy(false)}
            onHotovo={(doklad) => {
              demo.ulozDoklad(doklad);
              setNovy(false);
              demo.ukazToast("Doklad je uložený");
            }}
          />
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <select value={zakazkaId} onChange={(event) => setZakazkaId(event.target.value)} className="h-11 rounded-xl bg-white px-3 ring-1 ring-stone-200">
          <option value="vsetky">Všetky zákazky</option>
          {demo.zakazky.map((polozka) => <option key={polozka.id} value={polozka.id}>{polozka.nazovKratky}</option>)}
        </select>
        <select value={mesiac} onChange={(event) => setMesiac(event.target.value)} className="h-11 rounded-xl bg-white px-3 ring-1 ring-stone-200">
          <option value="vsetky">Všetky mesiace</option>
          {mesiace.map((id) => {
            const [rok, mesiacCislo] = id.split("-").map(Number);
            return <option key={id} value={id}>{nazovMesiaca(rok, mesiacCislo)}</option>;
          })}
        </select>
        <button type="button" onClick={() => setLenNepriradene((hodnota) => !hodnota)} className={`rounded-full px-3 py-2 text-sm font-semibold ${lenNepriradene ? "bg-orange-600 text-white" : "bg-white ring-1 ring-stone-200"}`}>
          Nepriradené
        </button>
      </div>
      <ul className="grid gap-3">
        {zoznam.map((doklad) => (
          <li key={doklad.id}>
            <button type="button" onClick={() => setVybraty(doklad.id)} className="flex w-full gap-3 rounded-2xl bg-white p-3 text-left shadow-sm ring-1 ring-emerald-950/5">
              {doklad.fotkaId ? (
                <NahladFotky id={doklad.fotkaId} alt={doklad.obchod || "Doklad"} className="h-20 w-20 rounded-xl object-cover" />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-stone-100 text-xs text-stone-500">bez fotky</div>
              )}
              <span>
                <span className="block font-semibold">{doklad.obchod || "Doklad"} · {doklad.suma == null ? "bez sumy" : eur(doklad.suma)}</span>
                <span className="block text-sm text-stone-500">{datum(doklad.datum)} · {doklad.pridal === "majitel" ? "Majiteľ" : demo.zamestnanci.find((osoba) => osoba.id === doklad.pridal)?.meno ?? doklad.pridal}</span>
                <span className="block text-sm text-stone-600">
                  {doklad.stav === "nepriradeny" ? "Nepriradený" : doklad.stav === "caka_na_precitanie" ? "Čaká na prečítanie" : doklad.rozdelenie.map((podiel) => demo.zakazky.find((polozka) => polozka.id === podiel.zakazkaId)?.nazovKratky).filter(Boolean).join(", ")}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {detail ? <Detail doklad={detail} onZavri={() => setVybraty(null)} onFotka={setFotka} /> : null}
      {fotka ? <Zvacsenina id={fotka} popis="Doklad" onZavri={() => setFotka(null)} /> : null}
    </div>
  );
}

function Detail({ doklad, onZavri, onFotka }: { doklad: Doklad; onZavri: () => void; onFotka: (id: string) => void }) {
  const demo = useDemo();
  const [suma, setSuma] = useState(doklad.suma == null ? "" : String(doklad.suma).replace(".", ","));
  const [vybrane, setVybrane] = useState(doklad.rozdelenie.map((podiel) => podiel.zakazkaId));
  const [sumy, setSumy] = useState<Record<string, string>>(Object.fromEntries(doklad.rozdelenie.map((podiel) => [podiel.zakazkaId, String(podiel.suma).replace(".", ",")])));

  function uloz() {
    const cislo = Number(suma.replace(",", "."));
    const rozdelenie = vybrane.map((id) => ({
      zakazkaId: id,
      castId: doklad.rozdelenie.find((podiel) => podiel.zakazkaId === id)?.castId ?? demo.zakazky.find((polozka) => polozka.id === id)?.casti[0]?.id ?? "hlavna",
      suma: vybrane.length === 1 ? cislo : Number(sumy[id]?.replace(",", ".")) || 0,
    }));
    demo.ulozDoklad({
      ...doklad,
      suma: Number.isFinite(cislo) ? cislo : null,
      rozdelenie,
      stav: rozdelenie.length ? "priradeny" : "nepriradeny",
    });
    demo.ukazToast("Doklad je upravený");
    onZavri();
  }

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-xl font-semibold">{doklad.obchod || "Doklad"}</h2>
        <Button variant="ghost" onClick={onZavri}>Zavrieť</Button>
      </div>
      {doklad.fotkaId ? (
        <button type="button" onClick={() => onFotka(doklad.fotkaId!)} className="mt-3 block">
          <NahladFotky id={doklad.fotkaId} alt="Doklad" className="max-h-80 rounded-2xl object-contain" />
        </button>
      ) : null}
      <label className="mt-4 block text-sm font-semibold">Suma
        <input value={suma} onChange={(event) => setSuma(event.target.value)} className="mt-1 h-14 w-full rounded-2xl px-3 text-2xl ring-1 ring-stone-200 outline-none" />
      </label>
      <div className="mt-3 grid gap-2">
        {demo.zakazky.map((polozka) => {
          const zapnute = vybrane.includes(polozka.id);
          return (
            <label key={polozka.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={zapnute} onChange={() => setVybrane((aktual) => zapnute ? aktual.filter((id) => id !== polozka.id) : [...aktual, polozka.id])} />
              {polozka.nazovKratky}
              {zapnute && vybrane.length > 1 ? (
                <input value={sumy[polozka.id] ?? ""} onChange={(event) => setSumy((aktual) => ({ ...aktual, [polozka.id]: event.target.value }))} className="ml-auto h-9 w-24 rounded-lg px-2 ring-1 ring-stone-200" />
              ) : null}
            </label>
          );
        })}
      </div>
      <Button className="mt-4" onClick={uloz}>Uložiť rozdelenie</Button>
    </section>
  );
}
