import { dniMedzi } from "@/lib/data/obdobia";
import type { DennyZapis } from "@/lib/types";
import { dnes, prekryvajuSa } from "@/lib/vypocty";

export function chybaZapisuZamestnanca(
  zapis: DennyZapis,
  ostatne: DennyZapis[],
  maxDniSpat: number,
  nazovZakazky: (id: string) => string,
): string | null {
  if (zapis.datum > dnes()) return "Budúci deň sa zapísať nedá.";
  if (dniMedzi(zapis.datum, dnes()) > maxDniSpat) {
    return `Dopĺňať sa dá najviac ${maxDniSpat} dní dozadu.`;
  }
  if (!zapis.do) return null;
  for (const iny of ostatne) {
    if (iny.id === zapis.id || !iny.do) continue;
    if (!prekryvajuSa(zapis, iny)) continue;
    const nazvy = [...new Set(iny.bloky.map((blok) => nazovZakazky(blok.zakazkaId)))].join(", ");
    return `Čas sa prekrýva so zápisom ${iny.od}–${iny.do} (${nazvy}).`;
  }
  return null;
}

export function zapisDoHistorie(zapis: DennyZapis, kto: string, popis: string): DennyZapis {
  return {
    ...zapis,
    historia: [
      ...(zapis.historia ?? []),
      { id: `h-${Date.now().toString(36)}`, kedy: new Date().toISOString(), kto, popis },
    ],
  };
}
