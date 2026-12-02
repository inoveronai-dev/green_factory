"use client";

import { Camera, ImagePlus } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/context/DemoProvider";
import { noveId, ulozFotku, zmensiFotku } from "@/lib/data";
import { obrazokNaText, precitajSumuDokladu } from "@/lib/citanieDokladu";
import { eur } from "@/lib/format";
import type { Doklad, RozdelenieDokladu } from "@/lib/types";

interface Citanie {
  suma: number | null;
  datum?: string;
  obchod?: string;
  ukazkove?: boolean;
}

export function DokladFormular({
  kto,
  predvolenaZakazkaId,
  predvolenaCastId,
  onHotovo,
  onZrusit,
}: {
  kto: string;
  predvolenaZakazkaId?: string | null;
  predvolenaCastId?: string | null;
  onHotovo: (doklad: Doklad) => void;
  onZrusit: () => void;
}) {
  const demo = useDemo();
  const [fotkaId, setFotkaId] = useState<string | null>(null);
  const [nacitava, setNacitava] = useState(false);
  const [citanie, setCitanie] = useState<Citanie | null>(null);
  const [sumaText, setSumaText] = useState("");
  const [obchod, setObchod] = useState("");
  const [datum, setDatum] = useState(demo.rozpracovane.datum || "2026-07-14");
  const [poznamka, setPoznamka] = useState("");
  const [vybrane, setVybrane] = useState<string[]>(predvolenaZakazkaId ? [predvolenaZakazkaId] : []);
  const [casti, setCasti] = useState<Record<string, string>>(
    predvolenaZakazkaId ? { [predvolenaZakazkaId]: predvolenaCastId || "hlavna" } : {},
  );
  const [sumy, setSumy] = useState<Record<string, string>>({});
  const [krok, setKrok] = useState<"fotka" | "suma" | "zakazky">("fotka");

  const suma = Number(sumaText.replace(",", "."));
  const sumaOk = Number.isFinite(suma) && suma >= 0 && sumaText.trim() !== "";
  const sucet = vybrane.reduce((spolu, id) => spolu + (Number(sumy[id]?.replace(",", ".")) || 0), 0);
  const sedi = vybrane.length <= 1 || Math.abs(sucet - suma) < 0.01;

  const vysvetlenie = useMemo(() => {
    if (vybrane.length <= 1) return "";
    if (!sumaOk) return "Najprv potvrďte sumu.";
    return `Súčet ${sucet.toLocaleString("sk-SK", { minimumFractionDigits: 2 })} € musí sedieť s celkom ${suma.toLocaleString("sk-SK", { minimumFractionDigits: 2 })} €.`;
  }, [vybrane.length, sumaOk, sucet, suma]);

  async function vyberSubor(subor: File | undefined) {
    if (!subor) return;
    setNacitava(true);
    const id = noveId("foto");
    const jpeg = await zmensiFotku(subor);
    await ulozFotku(id, jpeg);
    setFotkaId(id);
    if (demo.offline || !navigator.onLine) {
      setCitanie(null);
      setKrok("suma");
      setNacitava(false);
      return;
    }
    try {
      const text = await obrazokNaText(jpeg);
      const vysledok = await precitajSumuDokladu(text);
      setCitanie(vysledok);
      setSumaText(vysledok.suma == null ? "" : String(vysledok.suma).replace(".", ","));
      if (vysledok.obchod) setObchod(vysledok.obchod);
      if (vysledok.datum) setDatum(vysledok.datum);
    } catch {
      setCitanie({ suma: null });
    }
    setKrok("suma");
    setNacitava(false);
  }

  function rozdelRovnomerne() {
    if (!sumaOk || vybrane.length === 0) return;
    const podiel = Math.round((suma / vybrane.length) * 100) / 100;
    const dalsie: Record<string, string> = {};
    vybrane.forEach((id, index) => {
      const hodnota = index === vybrane.length - 1 ? Math.round((suma - podiel * (vybrane.length - 1)) * 100) / 100 : podiel;
      dalsie[id] = String(hodnota).replace(".", ",");
    });
    setSumy(dalsie);
  }

  function uloz() {
    const rozdelenie: RozdelenieDokladu[] =
      vybrane.length === 0
        ? []
        : vybrane.length === 1
          ? [{ zakazkaId: vybrane[0], castId: casti[vybrane[0]] || "hlavna", suma }]
          : vybrane.map((id) => ({
              zakazkaId: id,
              castId: casti[id] || "hlavna",
              suma: Number(sumy[id]?.replace(",", ".")) || 0,
            }));
    const caka = !sumaOk && (demo.offline || citanie == null);
    const doklad: Doklad = {
      id: noveId("dok"),
      fotkaId,
      suma: sumaOk ? suma : null,
      datum,
      obchod,
      poznamka,
      pridal: kto,
      vytvoreny: new Date().toISOString(),
      stav: caka ? "caka_na_precitanie" : rozdelenie.length ? "priradeny" : "nepriradeny",
      rozdelenie,
      ukazkoveCitanie: Boolean(citanie?.ukazkove),
    };
    onHotovo(doklad);
  }

  return (
    <div className="space-y-4">
      <button type="button" onClick={onZrusit} className="text-base font-semibold text-emerald-800">Späť</button>
      <h1 className="text-3xl font-semibold">Pridať doklad</h1>
      {krok === "fotka" ? (
        <div className="grid gap-3">
          <p className="text-stone-600">Odfotíte doklad alebo ho vyberiete z galérie. Prečítame len celkovú sumu.</p>
          <label className="flex min-h-16 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 text-lg font-semibold text-white">
            <Camera className="h-5 w-5" /> Odfotiť
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(event) => void vyberSubor(event.target.files?.[0])} />
          </label>
          <label className="flex min-h-16 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white px-4 text-lg font-semibold ring-1 ring-stone-200">
            <ImagePlus className="h-5 w-5" /> Vybrať z galérie
            <input type="file" accept="image/*" className="sr-only" onChange={(event) => void vyberSubor(event.target.files?.[0])} />
          </label>
          {nacitava ? <p className="text-stone-500">Čítam doklad…</p> : null}
        </div>
      ) : null}
      {krok === "suma" ? (
        <div className="space-y-3">
          {nacitava ? <p>Čítam doklad…</p> : null}
          {citanie?.ukazkove ? (
            <p className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-900">ukážkové čítanie</p>
          ) : null}
          {demo.offline ? (
            <p className="rounded-2xl bg-orange-50 px-3 py-2 text-sm text-orange-950">Bez internetu. Doklad sa uloží a prečíta sa po pripojení.</p>
          ) : null}
          {citanie && citanie.suma == null && !demo.offline ? (
            <p className="text-stone-600">Nepodarilo sa prečítať, zadajte sumu ručne.</p>
          ) : (
            <p className="text-lg">Suma na doklade: <strong>{sumaOk ? eur(suma) : "—"}</strong></p>
          )}
          <input
            inputMode="decimal"
            value={sumaText}
            onChange={(event) => setSumaText(event.target.value)}
            placeholder="0,00"
            className="h-20 w-full rounded-2xl bg-white text-center text-4xl font-semibold ring-1 ring-stone-200 outline-none"
          />
          <label className="block text-sm font-semibold">Obchod
            <input value={obchod} onChange={(event) => setObchod(event.target.value)} className="mt-1 h-12 w-full rounded-2xl bg-white px-3 text-base font-normal ring-1 ring-stone-200 outline-none" />
          </label>
          <label className="block text-sm font-semibold">Dátum
            <input type="date" value={datum} onChange={(event) => setDatum(event.target.value)} className="mt-1 h-12 w-full rounded-2xl bg-white px-3 text-base font-normal ring-1 ring-stone-200 outline-none" />
          </label>
          <Button size="xl" className="w-full" disabled={!demo.offline && !sumaOk} onClick={() => setKrok("zakazky")}>Ďalej</Button>
        </div>
      ) : null}
      {krok === "zakazky" ? (
        <div className="space-y-3">
          <p className="font-semibold">Pre ktorú zákazku?</p>
          <div className="grid gap-2">
            {demo.zakazky.filter((polozka) => polozka.stav === "prebieha" || vybrane.includes(polozka.id)).map((polozka) => {
              const zapnute = vybrane.includes(polozka.id);
              return (
                <div key={polozka.id} className="rounded-2xl bg-white p-3 ring-1 ring-stone-200">
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={zapnute}
                      onChange={() => {
                        setVybrane((aktual) => (zapnute ? aktual.filter((id) => id !== polozka.id) : [...aktual, polozka.id]));
                        setCasti((aktual) => ({ ...aktual, [polozka.id]: aktual[polozka.id] ?? polozka.casti[0]?.id ?? "hlavna" }));
                      }}
                    />
                    {polozka.nazovKratky}
                  </label>
                  {zapnute && polozka.casti.length > 1 ? (
                    <select
                      value={casti[polozka.id] ?? polozka.casti[0]?.id}
                      onChange={(event) => setCasti((aktual) => ({ ...aktual, [polozka.id]: event.target.value }))}
                      className="mt-2 h-11 w-full rounded-xl bg-stone-50 px-2"
                    >
                      {polozka.casti.map((cast) => (
                        <option key={cast.id} value={cast.id}>{cast.nazov}</option>
                      ))}
                    </select>
                  ) : null}
                  {zapnute && vybrane.length > 1 ? (
                    <input
                      inputMode="decimal"
                      value={sumy[polozka.id] ?? ""}
                      onChange={(event) => setSumy((aktual) => ({ ...aktual, [polozka.id]: event.target.value }))}
                      placeholder="Suma €"
                      className="mt-2 h-11 w-full rounded-xl bg-stone-50 px-3 outline-none"
                    />
                  ) : null}
                </div>
              );
            })}
          </div>
          {vybrane.length > 1 ? (
            <Button type="button" variant="outline" onClick={rozdelRovnomerne}>Rozdeliť rovnomerne</Button>
          ) : null}
          <label className="block text-sm font-semibold">Poznámka
            <input value={poznamka} onChange={(event) => setPoznamka(event.target.value)} placeholder="substrát a trvalky" className="mt-1 h-12 w-full rounded-2xl bg-white px-3 font-normal ring-1 ring-stone-200 outline-none" />
          </label>
          <Button size="xl" className="w-full" disabled={!sedi || (!demo.offline && !sumaOk)} onClick={uloz}>Uložiť doklad</Button>
          {!sedi ? <p className="text-center text-sm text-stone-500">{vysvetlenie}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
