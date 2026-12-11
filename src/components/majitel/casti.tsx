import { InfoTip } from "@/components/InfoTip";
import { nazovTypu, stylTypu } from "@/lib/popisy";
import { eur, percento } from "@/lib/format";
import type { TypZakazky } from "@/lib/types";
import { tonPlanu, type ObdobieZakazky } from "@/lib/vypocty";
import { cn } from "@/lib/utils";

export function TypStitok({ typ, naviac }: { typ: TypZakazky; naviac?: boolean }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", stylTypu[typ])}>{nazovTypu[typ]}</span>
      {naviac ? <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-800">Naviac práce</span> : null}
    </span>
  );
}

export function Zisk({ suma, className }: { suma: number; className?: string }) {
  const kladne = suma >= 0;
  return (
    <span className={cn("font-semibold tabular-nums", kladne ? "text-emerald-700" : "text-red-600", className)}>
      {kladne ? "+" : ""}
      {eur(suma)}
    </span>
  );
}

export function PlanBar({ hodnota }: { hodnota: number }) {
  const ton = tonPlanu(hodnota);
  return (
    <div className="min-w-28">
      <div className="mb-1 flex justify-between text-xs text-stone-500">
        <span>{percento(hodnota)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-stone-100">
        <div
          className={cn(
            "h-full rounded-full",
            ton === "bad" ? "bg-red-500" : ton === "warn" ? "bg-orange-500" : "bg-emerald-500",
          )}
          style={{ width: `${Math.min(100, Math.max(4, hodnota * 100))}%` }}
        />
      </div>
    </div>
  );
}

export function PrepinacObdobia({
  obdobie,
  onChange,
}: {
  obdobie: ObdobieZakazky;
  onChange: (hodnota: ObdobieZakazky) => void;
}) {
  const volby: { id: ObdobieZakazky; nazov: string }[] = [
    { id: "jul", nazov: "Júl 2026" },
    { id: "cela", nazov: "Od začiatku zákazky" },
  ];
  return (
    <div className="inline-flex rounded-full bg-white p-1 shadow-sm ring-1 ring-emerald-950/10">
      {volby.map((volba) => (
        <button
          key={volba.id}
          type="button"
          onClick={() => onChange(volba.id)}
          className={cn(
            "rounded-full px-4 py-2 text-sm font-semibold",
            obdobie === volba.id ? "bg-emerald-600 text-white" : "text-stone-600 hover:text-emerald-900",
          )}
        >
          {volba.nazov}
        </button>
      ))}
    </div>
  );
}

export function CisloKarta({
  nazov,
  hodnota,
  popis,
  ton = "neutral",
  info,
  href,
  riadky,
  doplnok,
}: {
  nazov: string;
  hodnota: string;
  popis?: string;
  ton?: "neutral" | "ok" | "warn" | "bad";
  info?: string;
  href?: string;
  riadky?: string[];
  doplnok?: string;
}) {
  const obsah = (
    <div
      className={cn(
        "h-full rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-950/5",
        ton === "bad" && "ring-red-200",
        ton === "warn" && "ring-orange-200",
        href && "transition hover:-translate-y-0.5",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-stone-500">{nazov}</p>
        {info ? <InfoTip text={info} /> : null}
      </div>
      <p
        className={cn(
          "mt-2 text-3xl font-semibold tracking-tight",
          ton === "bad" && "text-red-600",
          ton === "ok" && "text-emerald-700",
          ton === "warn" && "text-orange-700",
        )}
      >
        {hodnota}
      </p>
      {popis ? <p className="mt-1 text-sm text-stone-500">{popis}</p> : null}
      {riadky?.length ? (
        <ul className="mt-2 space-y-1 text-sm text-stone-600">
          {riadky.map((riadok) => <li key={riadok}>{riadok}</li>)}
        </ul>
      ) : null}
      {doplnok ? <p className="mt-2 text-xs text-stone-500">{doplnok}</p> : null}
    </div>
  );
  if (!href) return obsah;
  return (
    <a href={href} className="block h-full">
      {obsah}
    </a>
  );
}
