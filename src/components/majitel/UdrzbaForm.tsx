"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/context/DemoProvider";
import { noveId } from "@/lib/data";
import { minutyAkoText } from "@/lib/format";
import { nazovOpakovania, prazdnaUdrzba } from "@/lib/planovanie";
import type { OpakovanieUdrzby, PravidelnaUdrzba } from "@/lib/types";

const kroky = [15, 30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240];

export function UdrzbaForm({
  hodnota,
  onChange,
}: {
  hodnota: PravidelnaUdrzba;
  onChange: (dalsia: PravidelnaUdrzba) => void;
}) {
  const demo = useDemo();
  const [vlastny, setVlastny] = useState("");
  const aktivni = demo.zamestnanci.filter((osoba) => osoba.aktivny !== false);

  function pridajUkon() {
    const nazov = vlastny.trim();
    if (!nazov) return;
    const id = noveId("cin");
    demo.pridajCinnost({ id, nazov, ikona: "leaf" });
    onChange({ ...hodnota, ukony: [...hodnota.ukony, id] });
    setVlastny("");
  }

  return (
    <div className="mt-4 rounded-xl bg-emerald-50/60 p-3">
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input
          type="checkbox"
          checked={hodnota.zapnuta}
          onChange={(event) => onChange({ ...hodnota, zapnuta: event.target.checked })}
        />
        Pravidelná údržba
      </label>
      {hodnota.zapnuta ? (
        <div className="mt-3 grid gap-3">
          <label className="text-sm font-semibold">Opakovanie
            <select
              value={hodnota.opakovanie}
              onChange={(event) => onChange({ ...hodnota, opakovanie: event.target.value as OpakovanieUdrzby })}
              className="mt-1 h-11 w-full rounded-xl bg-white px-2 font-normal ring-1 ring-stone-200"
            >
              {(["tyzden", "2tyzdne", "3tyzdne", "mesiac"] as const).map((id) => (
                <option key={id} value={id}>{nazovOpakovania(id)}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold">Obvyklý čas práce
            <select
              value={hodnota.obvyklyCasMin}
              onChange={(event) => onChange({ ...hodnota, obvyklyCasMin: Number(event.target.value) })}
              className="mt-1 h-11 w-full rounded-xl bg-white px-2 font-normal ring-1 ring-stone-200"
            >
              {kroky.map((minuty) => <option key={minuty} value={minuty}>{minutyAkoText(minuty)}</option>)}
            </select>
          </label>
          <div>
            <p className="text-sm font-semibold">Obvyklé úkony</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {demo.cinnosti.filter((polozka) => polozka.id !== "ine").map((polozka) => {
                const zapnute = hodnota.ukony.includes(polozka.id);
                return (
                  <button
                    key={polozka.id}
                    type="button"
                    onClick={() => onChange({
                      ...hodnota,
                      ukony: zapnute ? hodnota.ukony.filter((id) => id !== polozka.id) : [...hodnota.ukony, polozka.id],
                    })}
                    className={`rounded-full px-3 py-1.5 text-sm font-semibold ${zapnute ? "bg-emerald-700 text-white" : "bg-white ring-1 ring-stone-200"}`}
                  >
                    {polozka.nazov}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                value={vlastny}
                onChange={(event) => setVlastny(event.target.value)}
                placeholder="Vlastný úkon"
                className="h-11 flex-1 rounded-xl bg-white px-3 text-sm ring-1 ring-stone-200 outline-none"
              />
              <Button type="button" variant="outline" onClick={pridajUkon}>Pridať úkon</Button>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold">Obvyklá partia</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {aktivni.map((osoba) => {
                const zapnute = hodnota.partia.includes(osoba.id);
                return (
                  <button
                    key={osoba.id}
                    type="button"
                    onClick={() => onChange({
                      ...hodnota,
                      partia: zapnute ? hodnota.partia.filter((id) => id !== osoba.id) : [...hodnota.partia, osoba.id],
                    })}
                    className={`rounded-full px-3 py-1.5 text-sm font-semibold ${zapnute ? "bg-emerald-700 text-white" : "bg-white ring-1 ring-stone-200"}`}
                  >
                    {osoba.meno}
                  </button>
                );
              })}
            </div>
          </div>
          <label className="text-sm font-semibold">Poznámka pre partiu
            <input
              value={hodnota.poznamka}
              onChange={(event) => onChange({ ...hodnota, poznamka: event.target.value })}
              placeholder="kľúč od brány u suseda"
              className="mt-1 h-11 w-full rounded-xl bg-white px-3 font-normal ring-1 ring-stone-200 outline-none"
            />
          </label>
        </div>
      ) : null}
    </div>
  );
}

export { prazdnaUdrzba };
