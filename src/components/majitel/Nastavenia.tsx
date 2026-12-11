"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/context/DemoProvider";
import { serializuj, getStav } from "@/lib/data";
import { dnes } from "@/lib/vypocty";
import type { FirmaNastavenie } from "@/lib/types";

export function Nastavenia() {
  const demo = useDemo();
  const [firma, setFirma] = useState<FirmaNastavenie>(demo.firma);
  const [dni, setDni] = useState(demo.nastavenia.maxDniSpat);
  const [denOd, setDenOd] = useState(demo.nastavenia.denOd);
  const [denDo, setDenDo] = useState(demo.nastavenia.denDo);
  const [prestavkaOd, setPrestavkaOd] = useState(demo.nastavenia.prestavkaOd);
  const [prestavkaMin, setPrestavkaMin] = useState(demo.nastavenia.prestavkaMin);
  const [presunMin, setPresunMin] = useState(demo.nastavenia.presunMin);

  function pole(kluc: keyof FirmaNastavenie, nazov: string, typ = "text") {
    return (
      <label className="block text-sm font-semibold">
        {nazov}
        <input
          type={typ}
          value={String(firma[kluc] ?? "")}
          onChange={(event) => setFirma((aktual) => ({ ...aktual, [kluc]: typ === "number" ? Number(event.target.value) : event.target.value }))}
          className="mt-1 h-11 w-full rounded-xl px-3 font-normal ring-1 ring-stone-200 outline-none"
        />
      </label>
    );
  }

  function stiahniZalohu() {
    const data = JSON.stringify(serializuj(getStav()), null, 2);
    const subor = new Blob([data], { type: "application/json" });
    const odkaz = document.createElement("a");
    odkaz.href = URL.createObjectURL(subor);
    odkaz.download = `dennik-zaloha-${dnes()}.json`;
    odkaz.click();
    URL.revokeObjectURL(odkaz.href);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Nastavenia</h1>
        <p className="text-stone-600">Údaje firmy idú na faktúru. Dáta sú zatiaľ len v tomto prehliadači.</p>
      </div>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
        <h2 className="text-lg font-semibold">Údaje firmy</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {pole("nazov", "Názov")}
          {pole("adresa", "Adresa")}
          {pole("ico", "IČO")}
          {pole("dic", "DIČ")}
          {pole("icDph", "IČ DPH")}
          {pole("iban", "IBAN")}
          {pole("email", "E-mail", "email")}
          {pole("telefon", "Telefón", "tel")}
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={firma.platitelDph}
            onChange={(event) => setFirma((aktual) => ({ ...aktual, platitelDph: event.target.checked }))}
          />
          Platiteľ DPH
        </label>
        <Button className="mt-4" onClick={() => demo.nastavFirmu(firma)}>Uložiť údaje firmy</Button>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
        <h2 className="text-lg font-semibold">Pravidlá</h2>
        <label className="mt-4 flex max-w-xs items-center justify-between gap-3 text-sm font-semibold">
          Dopĺňať dozadu (dní)
          <input
            type="number"
            min={1}
            max={90}
            value={dni}
            onChange={(event) => setDni(Number(event.target.value) || 14)}
            className="h-11 w-24 rounded-xl px-2 text-right ring-1 ring-stone-200"
          />
        </label>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">Začiatok dňa<input value={denOd} onChange={(event) => setDenOd(event.target.value)} className="mt-1 h-11 w-full rounded-xl px-3 font-normal ring-1 ring-stone-200" /></label>
          <label className="text-sm font-semibold">Koniec dňa<input value={denDo} onChange={(event) => setDenDo(event.target.value)} className="mt-1 h-11 w-full rounded-xl px-3 font-normal ring-1 ring-stone-200" /></label>
          <label className="text-sm font-semibold">Prestávka od<input value={prestavkaOd} onChange={(event) => setPrestavkaOd(event.target.value)} className="mt-1 h-11 w-full rounded-xl px-3 font-normal ring-1 ring-stone-200" /></label>
          <label className="text-sm font-semibold">Prestávka (min)<input type="number" min={0} step={15} value={prestavkaMin} onChange={(event) => setPrestavkaMin(Number(event.target.value) || 0)} className="mt-1 h-11 w-full rounded-xl px-3 font-normal ring-1 ring-stone-200" /></label>
          <label className="text-sm font-semibold">Presun medzi lokalitami (min)<input type="number" min={0} step={15} value={presunMin} onChange={(event) => setPresunMin(Number(event.target.value) || 0)} className="mt-1 h-11 w-full rounded-xl px-3 font-normal ring-1 ring-stone-200" /></label>
        </div>
        <Button className="mt-4" variant="outline" onClick={() => demo.nastavNastavenia({ ...demo.nastavenia, maxDniSpat: Math.max(1, dni), denOd, denDo, prestavkaOd, prestavkaMin, presunMin })}>Uložiť pravidlo</Button>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-emerald-950/5">
        <h2 className="text-lg font-semibold">Dáta</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => {
              const potvrdenie = window.confirm("Vymažú sa všetky zákazky, zápisy, doklady, fotky, voľná a ukážkoví zamestnanci. Knižnica materiálu, odpadu, strojov a prác ostane. Toto sa nedá vrátiť.");
              if (potvrdenie) demo.vymazatUkazkove();
            }}
          >
            Vymazať ukážkové dáta a začať naostro
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              const potvrdenie = window.confirm("Nahradia sa zákazky, zápisy, ľudia a doklady ukážkovými dátami. Údaje firmy ostanú.");
              if (potvrdenie) demo.nahratUkazkove();
            }}
          >
            Nahrať ukážkové dáta
          </Button>
          <Button variant="outline" onClick={stiahniZalohu}>Stiahnuť zálohu (JSON)</Button>
          <label className="inline-flex h-11 cursor-pointer items-center rounded-full border border-stone-200 bg-white px-4 text-sm font-semibold">
            Obnoviť zo zálohy
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={async (event) => {
                const subor = event.target.files?.[0];
                event.target.value = "";
                if (!subor) return;
                const potvrdenie = window.confirm("Aktuálne dáta v tomto prehliadači sa nahradia zálohou.");
                if (!potvrdenie) return;
                demo.obnovitZalohu(await subor.text());
              }}
            />
          </label>
        </div>
      </section>
    </div>
  );
}
