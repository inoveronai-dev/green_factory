# Zadanie v7: Drobnosti pred ukázaním klientovi

Všetko ostatné nechaj tak. Na konci `npm run build` a zoznam zmien.

1. **Skloňovanie mesiacov:** „v december 2026“ → „v decembri 2026“ (Prehľad: nadpis, Odpracované hodiny, Kto koľko pracoval). Pre všetky mesiace použi tvar 6. pádu (v januári, vo februári, v marci, v apríli, v máji, v júni, v júli, v auguste, v septembri, v októbri, v novembri, v decembri). „Zisk za december“ ostáva.
2. **Pozdrav:** „Dobrý deň, Michal Benček.“ → „Dobrý deň, Michal.“ (krstné meno, ako pri zamestnancoch).
3. **Nevyúčtované (Prehľad):** zákazky s pevnou cenou (realizácie) sa teraz počítajú celou sumou (Horváthovci 15 000 €, Benkovci 6 400 €), hoci ešte nie sú dokončené. Počítaj ich do „Nevyúčtované“ až keď sú označené ako dokončené. Rozpracované realizácie ukáž pod kartou menším riadkom: „+ rozpracované realizácie: 21 400 €“.
4. **Kto koľko pracoval:** nezobrazuj ľudí s 0 h (napr. Michal Benček).
5. **Upozornenie „nezapísal piatok“:** upozorňuj len na dni, ktoré už skončili (nie na dnešok), a len na pracovné dni, keď mal človek niečo naplánované alebo bežne pracuje.
6. **Týždeň v Plánovaní:** v úzkych stĺpcoch sa stav úlohy oreže („Klokočina · …“). Namiesto textu stavu daj pred názov farebnú bodku (sivá = Čaká, oranžová = Prebieha, zelená = Hotovo) a názov nech sa zalomí na dva riadky, ak je dlhý.
7. Pri prvom načítaní v6 odstráň starý kľúč `dennik-prac-stav-v5` z localStorage (a v budúcnosti vždy predchádzajúce verzie).
