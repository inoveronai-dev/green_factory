# Zadanie v3: Green Factory – branding a opravy

Aplikácia je pre klienta **Green Factory s.r.o.** Najprv sprav branding (časť A), potom opravy (časť B). Po každej časti `npm run build` musí prejsť. Všetko ostatné nechaj tak, ako je.

---

## A. Branding Green Factory

Logá sú už v projekte:
- `public/brand/greenfactory-logo.png` – celé logo (ikona + nápis „GreenFactory“), priehľadné pozadie
- `public/brand/greenfactory-icon.png` – len ikona (domček, rýľ, lístky), štvorcová, priehľadné pozadie

1. **Názov firmy** všade „Green Factory s.r.o.“ (predvolené hodnoty v `src/config/firma.ts`): hlavička, pozdrav, faktúra, pätička, texty „Ukážkové dáta pre …“. Meno majiteľa predvolene „Michal“. Odstráň všade „Zelený dvor“.
2. **Logo:**
   - Hlavička majiteľa (ľavý horný roh) aj úvodná stránka: celé logo `greenfactory-logo.png`, výška cca 36 px, pod ním malým písmom „Denník prác“.
   - Zamestnanecký pohľad (horný pruh aplikácie): ikona `greenfactory-icon.png` (cca 36 × 36 px) a vedľa text „Denník prác“, pod ním „Green Factory“.
   - Hlavička faktúry: celé logo vľavo hore namiesto textu názvu firmy.
   - Favicon a ikona PWA (manifest, apple-touch-icon): vygeneruj z `greenfactory-icon.png` (192 × 192 a 512 × 512, biele pozadie). Názov PWA „Green Factory – Denník prác“, krátky názov „Green Factory“.
3. **Farby podľa loga** (uprav Tailwind tému / CSS premenné, nemeň rozloženie):
   - Hlavná zelená (tlačidlá, aktívne položky menu): `#0A8A3A`
   - Tmavá zelená (nadpisy, hover, tmavé prvky): `#135A2B`
   - Oranžový akcent (odznaky „Na kontrolu“, upozornenia – len kde už je oranžová): `#F29222`
   - Limetkový akcent (jemné zvýraznenia, napr. dnešný deň v kalendári): `#D2D92B` (len ako pozadie s nízkou sýtosťou, nie na text)
   - Svetlé zelené pozadia ostávajú jemné (napr. `#EEF6EF`).
4. Titulok stránky (`<title>`) „Green Factory – Denník prác“.

---

## B. Opravy a doplnky

### B1. Zisk zákazky musí sedieť
- Vo „Výpočte zisku krok za krokom“ chýbajú riadky **„Nákupy podľa dokladov“** a **„Odvoz odpadu (náklad)“**. Výsledný zisk ich už odpočítava, ale riadky nie sú zobrazené, takže súčet riadkov nesedí (Novákovci: riadky dávajú 811,47 €, zisk ukazuje 724,07 €). Pridaj ich, aj riadok pre špecifické práce, ak majú náklad.
- Stĺpec **„Náklad“** v tabuľke Zákazky musí obsahovať aj doklady a odpad, aby platilo Tržba − Náklad = Zisk pri každej zákazke.

### B2. Obdobia zákazky
- V karte obdobia ukazuj **človekohodiny** (súčet hodín všetkých ľudí), rovnako ako „Hodiny podľa ľudí“. Teraz obdobia ukazujú 45 h, ale ľudia spolu 82,5 h.
- Namiesto „materiál 12“ (súčet kusov a vriec, nedáva zmysel) ukazuj **hodnotu materiálu v €**. Rovnako doklady a odpad v €.

### B3. Zamestnanec – rozpis činností
- Ak zamestnanec **nevybral žiadnu činnosť**, obrazovku „Ako dlho ste robili jednotlivé veci?“ úplne preskoč.
- Po preskočení rozpisu sa v Súhrne dňa ukazuje „Novákovci · Práca · 0 min“. Má ukazovať skutočný čas na zákazke (napr. „2 h 15 min“) a časť zákazky („Pravidelná údržba“).

### B4. Všetko zapísané musí byť vidieť
V **Súhrne dňa** (zamestnanec) aj v **Kontrole** (majiteľ) zobraz pri zákazke všetko, čo sa k nej v ten deň zapísalo:
- časť zákazky,
- odvoz odpadu (napr. „Bioodpad 2 m³“),
- materiál, stroje, špecifické práce,
- doklady (suma + náhľad fotky),
- fotky (náhľady, klik zväčší, popis).
Teraz sa napr. odpad ukáže až v zákazke a vo faktúre, ale v Kontrole nie.

### B5. „Doplniť“ v kalendári
Teraz „Doplniť“ spustí celé začatie práce (Kto je s tebou?, Odkedy?). Má otvoriť **existujúci zápis** s ponukou:
- Pridať fotku
- Pridať materiál
- Pridať odvoz odpadu
- Pridať doklad
- Pridať čas (nový blok na tej istej zákazke, len výber času od – do)
- Upraviť čas začiatku a konca
Partia a zákazka sa preberú zo zápisu. Pri schválenom dni sa zmena uloží ako **Žiadosť o zmenu** (ako je v zadaní v2).

### B6. Fotky na faktúre
Vo Vyúčtovaní chýba možnosť priložiť **fotky zo zákazky** (fotodokumentácia). Pridaj zoznam fotiek zvoleného obdobia so zaškrtávaním a pod faktúrou mriežku vybraných fotiek „Fotodokumentácia“. (Fotky dokladov ostávajú samostatnou voľbou.)

### B7. Demo dáta – ukázať nové funkcie
Aby majiteľ pri prvom otvorení videl všetko, doplň do demo dát:
- 4 – 6 ukážkových fotiek zo zákaziek (vygeneruj jednoduché zelené zástupné obrázky s textom napr. „Záhon pri vchode“ a ulož ich ako súbory do `public/demo/`), pri Novákovcoch a Horváthovcoch, s popisom.
- Aspoň jeden deň v Kontrole s fotkou, odpadom a dokladom.
- 1 **Žiadosť o zmenu** v Kontrole (Jana si opravila koniec dňa 10. 7. z 15:30 na 16:00).
- Pri Novákovcoch zápisy aj v častiach „Výsadba trvaliek (naviac)“ (špecifická práca „Výsadba trvalky 1,20 €/ks“) a „Oprava závlahy“, aby faktúra ukázala rozdelenie na časti.
- Jeden zápis stroja Avant pri Novákovcoch, aby sa na faktúre ukázala skupina Stroje.

### B8. Stroje – chybné demo dáta
Zápis 6. 7. 2026 má 2 266 → 2 300 = 34 MH za jeden deň (nemožné), preto je mesiac 43,5 MH. Oprav: 6. 7. 2 266 → 2 274 (8 MH), 7. 7. 2 274 → 2 268 (ostane ako chyba), 13. 7. 2 274 → 2 280 (6 MH).

### B9. Výplaty – týždenní ľudia v mesačnom pohľade
Martin (fix 280 €/týždeň) má v júli 1 400 € = 5 týždňov fixu, hoci demo „dnes“ je 14. 7. V mesačnom pohľade počítaj len týždne do dnešného dňa a pridaj riadok „Odhad za celý mesiac: …“ menším písmom.

### B10. Drobnosti
- **Kalendár majiteľa:** pri zápise ukazuj zákazku aj ľudí, napr. „Novákovci · Marek, Jana“. Voľno na časť dňa ukazuj s časom: „Jana 12:00–16:00“.
- **Odvoz odpadu (zamestnanec):** zobrazuj aj nulu („0 m³“). Jednotku nech si zamestnanec vie zmeniť pri každom type (m³ / t / vlečka / big bag); ceny v knižnici sú za jednotku, pri inej jednotke použi cenu tej jednotky, ak je v knižnici, inak upozorni majiteľa v Kontrole.
- **Faktúra:** pri odpade uvádzaj jednotku („2 m³ × 18 €“). Pri doklade nezobrazuj množstvo „1“, len popis a sumu.
- **Voľno:** dátum vyberať cez kalendár (date picker) na ľubovoľný budúci deň, nie len zoznam do konca mesiaca.
- **Plávajúce tlačidlo „Prepnúť pohľad“** prekrýva „Obnoviť demo“. Posuň ho vyššie, alebo „Obnoviť demo“ zarovnaj doľava.
- **Prehľad:** kartu „Pripravené na vyúčtovanie (3)“ nahraď kartou **„Nevyúčtované“** so sumou v € (schválené, ešte nevyúčtované práce, materiál, doklady, odpad a stroje) a pod ňou 3 zákazky s najväčšou sumou.

### B11. AI čítanie dokladov
Kód nechaj. Do README pridaj návod: na Verceli v Settings → Environment Variables pridať `ANTHROPIC_API_KEY` (a voliteľne `AI_MODEL`), potom Redeploy. Kým kľúč chýba, aplikácia ukazuje ukážkovú sumu so štítkom „ukážkové čítanie“.

---

Na konci skontroluj, že čísla v Prehľade, Zákazkách, Vyúčtovaní a Výplatách navzájom sedia, a napíš mi zoznam toho, čo si zmenil.
