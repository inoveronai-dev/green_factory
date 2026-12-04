"use client";

import { adminPouzivatel } from "@/lib/auth";
import { useDemo } from "@/context/DemoProvider";
import type { Pouzivatel } from "@/lib/auth";

export default function Prihlasenie() {
  const { zamestnanci, prihlasit } = useDemo();
  const ludia = zamestnanci.filter((osoba) => osoba.aktivny !== false && osoba.id !== adminPouzivatel.id);

  function vstup(pouzivatel: Pouzivatel) {
    prihlasit(pouzivatel);
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-3xl flex-col px-4 py-8 sm:py-14">
      <div className="flex flex-col items-start">
        <img src="/brand/greenfactory-logo.png" alt="Green Factory" className="h-12 w-auto" />
        <p className="mt-1 text-sm text-stone-500">Denník prác</p>
      </div>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight text-emerald-950 sm:text-4xl">Kto sa prihlasuje?</h1>
      <button
        type="button"
        onClick={() => vstup(adminPouzivatel)}
        className="mt-6 flex min-h-24 items-center gap-4 rounded-3xl bg-emerald-600 px-5 py-4 text-left text-white shadow-lg shadow-emerald-900/10"
      >
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white/15 text-xl font-semibold">MB</span>
        <span>
          <span className="block text-2xl font-semibold">Michal Benček</span>
          <span className="mt-1 block text-base text-emerald-50">Administrátor</span>
        </span>
      </button>
      <h2 className="mt-8 text-lg font-semibold text-emerald-950">Zamestnanci</h2>
      {ludia.length ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {ludia.map((osoba) => (
            <button
              key={osoba.id}
              type="button"
              onClick={() => vstup({ id: osoba.id, meno: osoba.meno, rola: "zamestnanec" })}
              className="flex min-h-24 items-center gap-4 rounded-3xl bg-white px-4 py-4 text-left shadow-sm ring-1 ring-emerald-950/5"
            >
              <span
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-lg font-semibold text-white"
                style={{ background: osoba.farba }}
              >
                {osoba.iniciály}
              </span>
              <span>
                <span className="block text-xl font-semibold">{osoba.meno}</span>
                <span className="mt-1 block text-base text-stone-500">{osoba.rola}</span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-3 rounded-2xl bg-white px-4 py-6 text-stone-600 ring-1 ring-emerald-950/5">
          Zamestnancov pridá administrátor v časti Tím.
        </p>
      )}
    </div>
  );
}
