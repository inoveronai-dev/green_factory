"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/context/DemoProvider";
import { kategorijeMaterialu, jednotkyOdpadu, noveId } from "@/lib/data";
import { eur } from "@/lib/format";
import type { JednotkaOdpadu, JednotkaStroja, KategoriaMaterialu, MaterialPolozka, OdpadSadzba, SpecifickaPraca, StrojDef, TypOdpadu } from "@/lib/types";

type Zalozka = "material" | "odpad" | "stroje" | "prace" | "cinnosti";

const zalozky: { id: Zalozka; nazov: string }[] = [
  { id: "material", nazov: "Materiál" },
  { id: "odpad", nazov: "Odvoz odpadu" },
  { id: "stroje", nazov: "Stroje" },
  { id: "prace", nazov: "Špecifické práce" },
  { id: "cinnosti", nazov: "Činnosti" },
];

function skupinaKategorie(kategoria: KategoriaMaterialu): { skupina: string; podskupina?: string } {
  if (kategoria === "rastliny-trvalky") return { skupina: "Rastliny", podskupina: "Trvalky" };
  if (kategoria === "rastliny-kriky") return { skupina: "Rastliny", podskupina: "Kríky" };
  if (kategoria === "rastliny-stromy") return { skupina: "Rastliny", podskupina: "Stromy" };
  const nazov = kategorijeMaterialu.find((polozka) => polozka.id === kategoria)?.nazov ?? "Iné";
  return { skupina: nazov };
}

export function Kniznica() {
  const [zalozka, setZalozka] = useState<Zalozka>("material");
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Knižnica</h1>
        <p className="text-stone-600">Materiál, odvoz odpadu, stroje a práce, ktoré sa účtujú inak než hodinou.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {zalozky.map((polozka) => (
          <button
            key={polozka.id}
            type="button"
            onClick={() => setZalozka(polozka.id)}
            className={`rounded-full px-3 py-2 text-sm font-semibold ${zalozka === polozka.id ? "bg-emerald-600 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200"}`}
          >
            {polozka.nazov}
          </button>
        ))}
      </div>
      {zalozka === "material" ? <MaterialTab /> : null}
      {zalozka === "odpad" ? <OdpadTab /> : null}
      {zalozka === "stroje" ? <StrojeTab /> : null}
      {zalozka === "prace" ? <PraceTab /> : null}
      {zalozka === "cinnosti" ? <CinnostiTab /> : null}
    </div>
  );
}

function CinnostiTab() {
  const demo = useDemo();
  const [nazov, setNazov] = useState("");
  return (
    <div className="space-y-3">
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!nazov.trim()) return;
          demo.pridajCinnost({ id: noveId("cin"), nazov: nazov.trim(), ikona: "leaf" });
          setNazov("");
        }}
      >
        <input value={nazov} onChange={(event) => setNazov(event.target.value)} placeholder="Nová činnosť" className="h-11 min-w-48 flex-1 rounded-xl px-3 ring-1 ring-stone-200 outline-none" />
        <Button type="submit">Pridať činnosť</Button>
      </form>
      <ul className="divide-y divide-stone-100 rounded-2xl bg-white shadow-sm ring-1 ring-emerald-950/5">
        {demo.cinnosti.map((polozka) => (
          <li key={polozka.id} className="px-4 py-3 text-sm font-semibold">{polozka.nazov}</li>
        ))}
      </ul>
    </div>
  );
}

function Pole({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-semibold text-stone-700">
      {label}
      <div className="mt-1">{children}</div>
    </label>
  );
}

const vstup = "h-11 w-full rounded-xl bg-white px-3 text-sm ring-1 ring-stone-200 outline-none";

function MaterialTab() {
  const demo = useDemo();
  const [hladanie, setHladanie] = useState("");
  const [uprava, setUprava] = useState<MaterialPolozka | null>(null);
  const zoznam = demo.material.filter((polozka) => {
    if (polozka.archivovana) return false;
    return polozka.nazov.toLowerCase().includes(hladanie.trim().toLowerCase());
  });

  function uloz(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const kategoria = String(data.get("kategoria")) as KategoriaMaterialu;
    const nakup = Number(data.get("nakup")) || 0;
    const predaj = Number(data.get("predaj")) || 0;
    const { skupina, podskupina } = skupinaKategorie(kategoria);
    const polozka: MaterialPolozka = {
      id: uprava?.id ?? noveId("mat"),
      nazov: String(data.get("nazov") || "Nový materiál"),
      kategoria,
      skupina,
      podskupina,
      jednotka: String(data.get("jednotka") || "ks"),
      nakup,
      predaj,
      prirazka: nakup > 0 ? predaj / nakup - 1 : 0,
    };
    demo.ulozMaterial(polozka);
    setUprava(null);
    event.currentTarget.reset();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
      <div className="space-y-3">
        <input value={hladanie} onChange={(event) => setHladanie(event.target.value)} placeholder="Hľadať materiál" className={vstup} />
        <ul className="divide-y divide-stone-100 rounded-2xl bg-white shadow-sm ring-1 ring-emerald-950/5">
          {zoznam.map((polozka) => (
            <li key={polozka.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <div>
                <p className="font-semibold">{polozka.nazov}</p>
                <p className="text-stone-500">
                  {kategorijeMaterialu.find((kategoria) => kategoria.id === polozka.kategoria)?.nazov} · {polozka.jednotka}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-stone-600">nákup {eur(polozka.nakup)} · predaj {eur(polozka.predaj)}</span>
                <Button size="sm" variant="outline" onClick={() => setUprava(polozka)}>Upraviť</Button>
                <Button size="sm" variant="ghost" onClick={() => demo.ulozMaterial({ ...polozka, archivovana: true })}>Archivovať</Button>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <form key={uprava?.id ?? "novy"} onSubmit={uloz} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-950/5">
        <h2 className="font-semibold">{uprava ? "Upraviť materiál" : "Pridať materiál"}</h2>
        <Pole label="Názov"><input name="nazov" defaultValue={uprava?.nazov} required className={vstup} /></Pole>
        <Pole label="Kategória">
          <select name="kategoria" defaultValue={uprava?.kategoria ?? "ine"} className={vstup}>
            {kategorijeMaterialu.map((kategoria) => (
              <option key={kategoria.id} value={kategoria.id}>{kategoria.nazov}</option>
            ))}
          </select>
        </Pole>
        <Pole label="Jednotka"><input name="jednotka" defaultValue={uprava?.jednotka ?? "ks"} className={vstup} /></Pole>
        <Pole label="Nákupná cena"><input name="nakup" type="number" min="0" step="0.01" defaultValue={uprava?.nakup ?? 0} className={vstup} /></Pole>
        <Pole label="Predajná cena"><input name="predaj" type="number" min="0" step="0.01" defaultValue={uprava?.predaj ?? 0} className={vstup} /></Pole>
        <Button type="submit" className="w-full">{uprava ? "Uložiť" : "Pridať"}</Button>
        {uprava ? <Button type="button" variant="ghost" className="w-full" onClick={() => setUprava(null)}>Zrušiť úpravu</Button> : null}
      </form>
    </div>
  );
}

function OdpadTab() {
  const demo = useDemo();
  const [uprava, setUprava] = useState<OdpadSadzba | null>(null);

  function uloz(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const polozka: OdpadSadzba = {
      id: uprava?.id ?? noveId("odpad"),
      typ: String(data.get("typ")) as TypOdpadu,
      nazov: String(data.get("nazov") || "Odpad"),
      jednotka: String(data.get("jednotka")) as JednotkaOdpadu,
      nakup: Number(data.get("nakup")) || 0,
      predaj: Number(data.get("predaj")) || 0,
    };
    demo.ulozOdpad(polozka);
    setUprava(null);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
      <ul className="divide-y divide-stone-100 rounded-2xl bg-white shadow-sm ring-1 ring-emerald-950/5">
        {demo.odpad.filter((polozka) => !polozka.archivovana).map((polozka) => (
          <li key={polozka.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <div>
              <p className="font-semibold">{polozka.nazov}</p>
              <p className="text-stone-500">{jednotkyOdpadu.find((jednotka) => jednotka.id === polozka.jednotka)?.nazov}</p>
            </div>
            <div className="flex items-center gap-3">
              <span>nákup {eur(polozka.nakup)} · predaj {eur(polozka.predaj)}</span>
              <Button size="sm" variant="outline" onClick={() => setUprava(polozka)}>Upraviť</Button>
              <Button size="sm" variant="ghost" onClick={() => demo.ulozOdpad({ ...polozka, archivovana: true })}>Archivovať</Button>
            </div>
          </li>
        ))}
      </ul>
      <form key={uprava?.id ?? "novy-odpad"} onSubmit={uloz} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-950/5">
        <h2 className="font-semibold">{uprava ? "Upraviť sadzbu" : "Pridať typ odpadu"}</h2>
        <Pole label="Názov"><input name="nazov" defaultValue={uprava?.nazov} required className={vstup} /></Pole>
        <Pole label="Typ">
          <select name="typ" defaultValue={uprava?.typ ?? "ine"} className={vstup}>
            <option value="bio">Bioodpad / zeleň</option>
            <option value="zemina">Zemina</option>
            <option value="kamene">Kamene</option>
            <option value="stavebny">Stavebný odpad</option>
            <option value="ine">Iné</option>
          </select>
        </Pole>
        <Pole label="Jednotka">
          <select name="jednotka" defaultValue={uprava?.jednotka ?? "m3"} className={vstup}>
            {jednotkyOdpadu.map((jednotka) => (
              <option key={jednotka.id} value={jednotka.id}>{jednotka.nazov}</option>
            ))}
          </select>
        </Pole>
        <Pole label="Nákup za jednotku"><input name="nakup" type="number" min="0" step="0.01" defaultValue={uprava?.nakup ?? 0} className={vstup} /></Pole>
        <Pole label="Predaj za jednotku"><input name="predaj" type="number" min="0" step="0.01" defaultValue={uprava?.predaj ?? 0} className={vstup} /></Pole>
        <Button type="submit" className="w-full">Uložiť</Button>
      </form>
    </div>
  );
}

function StrojeTab() {
  const demo = useDemo();
  const [uprava, setUprava] = useState<StrojDef | null>(null);

  function uloz(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const naklad = Number(data.get("naklad")) || 0;
    const polozka: StrojDef = {
      id: uprava?.id ?? noveId("stroj"),
      nazov: String(data.get("nazov") || "Stroj"),
      jednotka: String(data.get("jednotka")) as JednotkaStroja,
      nakladNaMH: naklad,
      nakladovaSadzba: naklad,
      fakturacnaSadzba: Number(data.get("faktura")) || 0,
    };
    demo.ulozStroj(polozka);
    setUprava(null);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
      <ul className="divide-y divide-stone-100 rounded-2xl bg-white shadow-sm ring-1 ring-emerald-950/5">
        {demo.stroje.filter((polozka) => !polozka.archivovana).map((polozka) => (
          <li key={polozka.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <div>
              <p className="font-semibold">{polozka.nazov}</p>
              <p className="text-stone-500">{polozka.jednotka === "mh" ? "Motohodina" : "Hodina"}</p>
            </div>
            <div className="flex items-center gap-3">
              <span>náklad {eur(polozka.nakladovaSadzba)} · fakturácia {eur(polozka.fakturacnaSadzba)}</span>
              <Button size="sm" variant="outline" onClick={() => setUprava(polozka)}>Upraviť</Button>
              <Button size="sm" variant="ghost" onClick={() => demo.ulozStroj({ ...polozka, archivovana: true })}>Archivovať</Button>
            </div>
          </li>
        ))}
      </ul>
      <form key={uprava?.id ?? "novy-stroj"} onSubmit={uloz} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-950/5">
        <h2 className="font-semibold">{uprava ? "Upraviť stroj" : "Pridať stroj"}</h2>
        <Pole label="Názov"><input name="nazov" defaultValue={uprava?.nazov} required className={vstup} /></Pole>
        <Pole label="Jednotka">
          <select name="jednotka" defaultValue={uprava?.jednotka ?? "mh"} className={vstup}>
            <option value="mh">MH</option>
            <option value="hodina">Hodina</option>
          </select>
        </Pole>
        <Pole label="Nákladová sadzba"><input name="naklad" type="number" min="0" step="0.01" defaultValue={uprava?.nakladovaSadzba ?? 0} className={vstup} /></Pole>
        <Pole label="Fakturačná sadzba"><input name="faktura" type="number" min="0" step="0.01" defaultValue={uprava?.fakturacnaSadzba ?? 0} className={vstup} /></Pole>
        <Button type="submit" className="w-full">Uložiť</Button>
      </form>
    </div>
  );
}

function PraceTab() {
  const demo = useDemo();
  const [uprava, setUprava] = useState<SpecifickaPraca | null>(null);

  function uloz(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const polozka: SpecifickaPraca = {
      id: uprava?.id ?? noveId("praca"),
      nazov: String(data.get("nazov") || "Práca"),
      jednotka: String(data.get("jednotka") || "ks"),
      cena: Number(data.get("cena")) || 0,
    };
    demo.ulozSpecificku(polozka);
    setUprava(null);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
      <ul className="divide-y divide-stone-100 rounded-2xl bg-white shadow-sm ring-1 ring-emerald-950/5">
        {demo.specificke.filter((polozka) => !polozka.archivovana).map((polozka) => (
          <li key={polozka.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <div>
              <p className="font-semibold">{polozka.nazov}</p>
              <p className="text-stone-500">{eur(polozka.cena)} / {polozka.jednotka}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setUprava(polozka)}>Upraviť</Button>
              <Button size="sm" variant="ghost" onClick={() => demo.ulozSpecificku({ ...polozka, archivovana: true })}>Archivovať</Button>
            </div>
          </li>
        ))}
      </ul>
      <form key={uprava?.id ?? "nova-praca"} onSubmit={uloz} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-950/5">
        <h2 className="font-semibold">{uprava ? "Upraviť prácu" : "Pridať prácu"}</h2>
        <Pole label="Názov"><input name="nazov" defaultValue={uprava?.nazov} required className={vstup} /></Pole>
        <Pole label="Jednotka"><input name="jednotka" defaultValue={uprava?.jednotka ?? "m²"} className={vstup} /></Pole>
        <Pole label="Cena za jednotku"><input name="cena" type="number" min="0" step="0.01" defaultValue={uprava?.cena ?? 0} className={vstup} /></Pole>
        <Button type="submit" className="w-full">Uložiť</Button>
      </form>
    </div>
  );
}
