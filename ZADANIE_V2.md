# Prompt pre Cursor: Denník prác – úpravy podľa klienta (verzia 2)

Uprav túto aplikáciu (kópia dema „Denník prác“) podľa požiadaviek konkrétneho klienta (záhradnícka firma). Aplikácia ostáva zatiaľ **demo bez ostrého backendu**: dáta v kóde + lokálne uloženie v prehliadači. Kód však píš tak, aby sa neskôr dal ľahko napojiť na Supabase: všetok prístup k dátam cez jednu vrstvu `src/lib/data/` (funkcie typu `getZakazky()`, `saveZapis()`), nie priamo z komponentov.

Všetko, čo dnes funguje a nie je nižšie spomenuté, **nechaj tak** (prehľad, zisk, nevyúčtované, normy, offline PWA, personalizácia cez URL, vzhľad). Všetky texty v UI po slovensky s diakritikou.

Postupuj po fázach (sekcia 14). Po každej fáze musí `npm run build` prejsť a demo musí fungovať.

---

## 1. Ukladanie dát a fotiek

- Bežné dáta ostávajú v `localStorage`.
- **Fotky (záhrady, doklady) ukladaj do IndexedDB** (knižnica `idb-keyval`), nie do localStorage, lebo je malý.
- Pred uložením fotku zmenši na max. 1600 px na dlhšej strane a skomprimuj do JPEG (kvalita 0,8).
- Fotka sa dá odfotiť priamo fotoaparátom v mobile (`<input type="file" accept="image/*" capture="environment">`) alebo vybrať z galérie.
- „Obnoviť demo“ vymaže aj fotky.

---

## 2. Zamestnanci a mzdy: fix aj hodiny, týždenne aj mesačne

Klient platí ľudí rôzne. **Hodiny sa však zapisujú vždy u každého**, aj u tých na fixe.

Pri každom zamestnancovi (Tím) nastavenie:
- **Spôsob odmeny:**
  - **Hodinová**: sadzba €/h
  - **Fixná**: pevná suma za obdobie
  - **Fix + hodiny**: pevná suma + hodinová sadzba za hodiny nad dohodnutý rozsah (napr. fix 400 € týždenne pri 40 h, každá hodina navyše 10 €)
- **Obdobie výplaty:** týždenne / mesačne
- **Nákladová sadzba pre zákazky** (koľko firmu stojí hodina tohto človeka, kvôli zisku zákaziek): pri hodinovej = sadzba × koeficient odvodov; pri fixe = (fix × koeficient odvodov) ÷ dohodnuté hodiny za obdobie. Vypočítaj automaticky, majiteľ ju môže prepísať.
- Koeficient odvodov ako doteraz (nastaviteľný, poznámka „Overte s účtovníčkou“).

Demo dáta: 6 ľudí, mix: 2 hodinoví mesační, 1 hodinový týždenný (brigádnik), 2 fixní mesační, 1 fix + hodiny týždenný.

---

## 3. Výplaty: týždeň aj mesiac

- Hore prepínač obdobia: **„Týždeň | Mesiac“** + šípky na posun (napr. „Týždeň 6. 7. – 12. 7. 2026“, „Júl 2026“).
- Tabuľka: zamestnanec, spôsob odmeny, obdobie výplaty, odpracované hodiny, dni v práci, **suma na výplatu**, stav (Čaká / Skontrolované / Vyplatené).
- Výpočet sumy:
  - Hodinová: hodiny × sadzba
  - Fixná: fix za obdobie (hodiny sa zobrazujú len informatívne)
  - Fix + hodiny: fix + (hodiny nad rozsah × sadzba)
- Zamestnanci s týždennou výplatou sa v mesačnom pohľade zobrazia ako súčet týždňov s poznámkou „vypláca sa týždenne“, aby majiteľ videl aj celý mesiac.
- Tlačidlo „Označiť ako vyplatené“ pre vybrané obdobie.
- Rozpis po dňoch ostáva.

---

## 4. Zákazky: mesačné obdobia a časti

### 4.1 Opakované zákazky s mesačným vyúčtovaním
- Pri zákazke nastavenie **„Vyúčtovanie“: mesačne / štvrťročne / po dokončení** (ak už existuje, použi ho).
- Pri mesačnom a štvrťročnom sa zákazka automaticky delí na **obdobia**: „Novákovci – január 2027“, „Novákovci – február 2027“…
- Zamestnanec vyberá stále len „Novákovci“. Zápis sa do obdobia priradí sám podľa dátumu.
- V detaile zákazky karty období: hodiny, materiál, doklady, odpad, stroje, suma a stav (Otvorené / Vyúčtované).
- Vo vyúčtovaní sa dá vybrať **jedno obdobie alebo viac naraz** (napr. „marec + apríl“) a vyúčtovať ich **spolu jednou faktúrou**. Na faktúre sú položky rozdelené podľa mesiacov s medzisúčtami.

### 4.2 Časti zákazky (rozdelenie podľa typu práce)
- Zákazka môže mať viac **častí**, napr. „Pravidelná údržba“, „Výsadba trvaliek (naviac)“, „Oprava závlahy“. Každá zákazka má predvolenú časť „Hlavná práca“.
- Majiteľ pridáva časti v detaile zákazky. Zamestnanec pri začatí práce vidí výber časti, len ak má zákazka viac ako jednu (inak sa preskočí).
- Hodiny, materiál, doklady, odpad aj stroje sa zapisujú ku konkrétnej časti.
- Na faktúre sú položky **zoskupené podľa častí** s medzisúčtom pri každej časti.

---

## 5. Zamestnanec: zápis bez povinného rozpisu

- **Povinné sú len hodiny** (začiatok a koniec na zákazke).
- Výber činností („Čo ste robili?“) je **nepovinný**.
- Obrazovka „Ako dlho ste robili jednotlivé veci?“ má výrazné tlačidlo **„Preskočiť“**. Rovnako obrazovka „Koľko ste stihli?“ (m², bm, ks).
- Ak preskočí, zápis sa uloží len s hodinami. Majiteľ v Kontrole uvidí štítok „bez rozpisu činností“ (len informácia, nie chyba).
- Normy sa počítajú len zo zápisov, kde rozpis je.
- Ostáva výber času odchodu (−15 / +15) a úprava konca dňa v Súhrne dňa.

---

## 6. Zamestnanec: odvoz odpadu

- Na bežiacej zákazke nová dlaždica **„Odvoz odpadu“**.
- Zamestnanec vyberie **typ odpadu** (Bioodpad / zeleň, Zemina, Kamene, Stavebný odpad, Iné) a **množstvo** s jednotkou podľa typu (m³, t, vlečka, big bag), tlačidlami − / +.
- Ceny za jednotku sú v Knižnici (sekcia 9), kategória „Odvoz odpadu“.
- V detaile zákazky aj na faktúre samostatná skupina **„Odvoz odpadu“**: typ, množstvo, cena, súčet. Spočítava sa za obdobie aj za celú zákazku.

---

## 7. Fotky zo zákazky

- Na bežiacej zákazke aj pri spätnom doplnení dlaždica **„Pridať fotku“**: odfotiť alebo vybrať z galérie, voliteľný krátky popis („hotový záhon pri vchode“). Viac fotiek naraz.
- Fotky sa uložia k zápisu dňa a zákazke (časti).
- **Majiteľ** ich vidí:
  - v **Kontrole** pri dni daného zamestnanca (náhľady, klik zväčší),
  - v detaile zákazky v sekcii **„Fotky“** (galéria podľa dátumu, filter podľa časti a obdobia).
- Vo **vyúčtovaní** môže majiteľ zaškrtnúť fotky, ktoré sa pridajú k faktúre ako príloha „Fotodokumentácia“ (v náhľade faktúry zobraz pod faktúrou mriežku vybraných fotiek).

---

## 8. Doklady (účtenky) s AI

Najdôležitejšia nová funkcia.

### 8.1 Pridanie dokladu
- Doklad môže pridať **majiteľ** (nová položka menu „Doklady“) aj **zamestnanec** (dlaždica „Pridať doklad“ na bežiacej zákazke + tlačidlo na Domove).
- Postup:
  1. Odfotiť doklad.
  2. **AI prečíta len celkovú sumu** (a ak sa dá, dátum a názov obchodu). Jednotlivé položky nečíta.
  3. Zobrazí sa „Suma na doklade: **87,40 €**“. Používateľ ju potvrdí alebo opraví (veľké číselné pole).
  4. **Pre ktorú zákazku?** Výber jednej alebo **viacerých zákaziek** (a voliteľne časti). Pri zamestnancovi je predvolená aktuálna zákazka.
  5. Pri viacerých zákazkách rozdelenie sumy: „Rozdeliť rovnomerne“ alebo zadať sumy ručne. Súčet musí sedieť s celkom (inak tlačidlo neaktívne s vysvetlením).
  6. Voliteľne krátka poznámka („substrát a trvalky“).
- Doklad sa uloží s fotkou, sumou, dátumom, obchodom, kto ho pridal a rozdelením.

### 8.2 AI čítanie dokladu
- API route `src/app/api/doklad/route.ts`, ktorá pošle fotku do vision modelu a vráti JSON `{ suma: number, datum?: string, obchod?: string }`.
- Použi Anthropic SDK (`@anthropic-ai/sdk`). Kľúč z premennej prostredia `ANTHROPIC_API_KEY`, model z `AI_MODEL` (predvolene `claude-haiku-5-5`).
- Prompt pre model: „Na fotke je pokladničný doklad zo slovenského obchodu. Vráť iba JSON s celkovou sumou na úhradu v eurách (pole suma, číslo s desatinnou bodkou), dátumom vo formáte YYYY-MM-DD a názvom obchodu. Jednotlivé položky nevypisuj. Ak sumu nevieš prečítať, vráť suma: null.“
- **Ak kľúč chýba** (demo), route po 1,5 s vráti simulovanú sumu, aby demo fungovalo aj bez kľúča. V UI vtedy malý štítok „ukážkové čítanie“.
- Ak AI sumu neprečíta, zobraz prázdne pole: „Nepodarilo sa prečítať, zadajte sumu ručne.“
- Bez internetu: doklad sa uloží s fotkou a stavom „Čaká na prečítanie“. Po obnovení pripojenia sa prečíta sám.
- Do `.env.example` pridaj `ANTHROPIC_API_KEY=` a `AI_MODEL=claude-haiku-5-5`.

### 8.3 Knižnica dokladov (majiteľ)
- Stránka **„Doklady“**: zoznam všetkých dokladov s náhľadom fotky, dátumom, obchodom, sumou, zákazkami, kto pridal. Filter podľa zákazky, mesiaca a „nepriradené“.
- Klik otvorí detail: veľká fotka, úprava sumy a rozdelenia.
- Doklad bez zákazky je v stave „Nepriradený“ a na Prehľade je upozornenie „2 doklady nie sú priradené k zákazke“.

### 8.4 Doklady vo vyúčtovaní
- Doklady priradené k zákazke (obdobiu, časti) sa vo vyúčtovaní zobrazia v skupine **„Materiál podľa dokladov“**: jeden riadok na doklad („Nákup Hornbach 12. 7. – substrát a trvalky“), suma.
- Pri zákazke nastavenie **prirážky na materiál z dokladov** (predvolene 0 %, napr. 10 %).
- Do nákladu zákazky (zisk) ide suma dokladu bez prirážky.
- Majiteľ môže zaškrtnúť „Priložiť fotky dokladov k faktúre“.

---

## 9. Knižnica materiálu a sadzieb (majiteľ)

Nová stránka **„Knižnica“** so záložkami:
- **Materiál**: názov, kategória (Rastliny – Trvalky / Kríky / Stromy, Substrát, Mulč, Kameň, Dlažba, Trávnik, Hnojivá, Iné), jednotka, nákupná cena, predajná cena. Pridať, upraviť, archivovať. Vyhľadávanie.
- **Odvoz odpadu**: typ, jednotka, cena za jednotku (nákup aj predaj).
- **Stroje**: názov, jednotka (MH alebo hodina), **nákladová sadzba** (nafta, servis) a **fakturačná sadzba** pre zákazníka (napr. Avant: náklad 18 €/MH, fakturácia 35 €/MH).
- **Špecifické práce**: práce účtované inak než hodinou, napr. „Pokládka trávneho koberca – 4,50 €/m²“, „Výsadba trvalky – 1,20 €/ks“, „Frézovanie – 3,50 €/m²“. Majiteľ ich pridá do zákazky (časti) s množstvom. Zamestnanec ich vie zakliknúť pri zápise (nepovinne).

Zamestnanec pri „Materiál“ vyberá z tejto knižnice (vyhľadávanie + kategórie + − / +).

---

## 10. Stroje vo vyúčtovaní

- Použitie stroja zapísané pri zákazke (MH alebo hodiny) sa vo vyúčtovaní zobrazí v skupine **„Stroje“**: „Avant – 6,5 MH × 35 € = 227,50 €“.
- Majiteľ môže pri zákazke vypnúť účtovanie stroja zákazníkovi (napr. pri pevnej cene). Náklad sa do zisku započíta vždy.

---

## 11. Vyúčtovanie (faktúra): všetko rozdelené

Náhľad faktúry má skupiny v tomto poradí, každá so svojím medzisúčtom (zobraz len neprázdne):
1. **Práca** (hodiny × fakturačná sadzba, po ľuďoch alebo spolu – prepínač)
2. **Špecifické práce** (m², ks…)
3. **Materiál** (z knižnice, po položkách)
4. **Rastliny** (trvalky, kríky, stromy – samostatne)
5. **Materiál podľa dokladov**
6. **Stroje**
7. **Odvoz odpadu**

Ak má zákazka viac častí, skupiny sú pod každou časťou. Ak sa účtuje viac mesiacov naraz, je navyše delenie podľa mesiacov.

Na konci: základ, DPH 23 %, spolu. Pod faktúrou voliteľne fotodokumentácia a fotky dokladov.
Tlačidlá: „Stiahnuť PDF“, „Export do Excelu“, „Označiť ako vyúčtované“ (označí aj vybrané obdobia).

---

## 12. Kalendár a dopĺňanie zákaziek („plastelína s pravidlami“)

### 12.1 Zamestnanec – Môj kalendár
- Na Domove tlačidlo **„Môj kalendár“** (nahrádza „Doplniť iný deň“).
- Mesačný kalendár: pri každom dni farebné bodky so zákazkami, kde v ten deň bol. Dnešok zvýraznený.
- Klik na deň: zoznam zápisov dňa (zákazka, čas, činnosti, fotky, materiál, odpad, doklady) a stav (Rozpracované / Odoslané / Schválené).
- Pri každej zákazke v dni tlačidlo **„Doplniť“**: pridať čas, činnosti, fotku, materiál, odpad, doklad.
- Tlačidlo **„Pokračovať dnes“** pri zákazke z kalendára: založí dnešný zápis na rovnakú zákazku (a časť) s tou istou partiou. Netreba hľadať zákazku znova.
- Na Domove sekcia **„Naposledy“**: posledné 3 zákazky, na ktorých bol, s tlačidlom „Pokračovať“.

### 12.2 Pravidlá
- Dopĺňať sa dá najviac **14 dní dozadu** (nastaviteľné majiteľom). Budúce dni nie.
- Čas sa nesmie prekrývať s iným zápisom toho istého človeka (chyba s vysvetlením, s ktorým zápisom).
- Kým deň nie je schválený, zamestnanec ho môže voľne upravovať.
- **Schválený deň**: zmena sa nepremietne hneď, ale vytvorí **„Žiadosť o zmenu“**, ktorú majiteľ uvidí v Kontrole (pôvodne vs. nové, Schváliť / Zamietnuť).
- Každá zmena sa zapíše do histórie zápisu (kto, kedy, čo zmenil). Majiteľ ju vidí v detaile.

### 12.3 Majiteľ – Kalendár
- Nová stránka **„Kalendár“**: mesačný aj týždenný pohľad, filter podľa zamestnanca a zákazky.
- Klik na deň a zamestnanca: detail zápisov, úprava, pridanie zápisu za zamestnanca, presun zápisu na inú zákazku alebo časť.
- Majiteľ nemá obmedzenie 14 dní, ale aj jeho zmeny sa zapisujú do histórie.

---

## 13. Voľno aj na časť dňa

- „Nahlásiť voľno“ má tri možnosti: **Celý deň**, **Viac dní** (od – do), **Časť dňa** (dátum + od – do, po 15 min, napr. „10. 7., 12:00 – 16:00“).
- Voliteľný dôvod (nepovinné, voľný text).
- Majiteľ vidí voľno v Tíme, v Kalendári aj v Upozorneniach („Jana – 10. 7. od 12:00 nebude“).

---

## 14. Poradie práce (fázy)

1. Dátový model a dátová vrstva (`src/lib/data/`), nové typy: Zamestnanec (odmena), Zákazka (obdobia, časti, vyúčtovanie, prirážka), Zápis (nepovinný rozpis, fotky, odpad, história), Doklad, Knižnica (materiál, odpad, stroje, špecifické práce), Voľno, Žiadosť o zmenu. Demo dáta prerob podľa nich.
2. Knižnica + stroje + odpad.
3. Zamestnanec: nepovinný rozpis, odpad, fotky, doklady, kalendár, Naposledy, Pokračovať, voľno na časť dňa.
4. Doklady s AI (API route + knižnica dokladov).
5. Zákazky: obdobia, časti, detail s fotkami a dokladmi.
6. Vyúčtovanie so skupinami, viac období naraz, fotky.
7. Výplaty týždeň/mesiac, typy odmeny.
8. Majiteľ: Kalendár, Žiadosti o zmenu v Kontrole, upozornenia (nepriradené doklady, voľno).
9. Kontrola: všetky čísla musia navzájom sedieť (výplaty, zisk, nevyúčtované, faktúry), `npm run build` bez chýb, zamestnanecký pohľad pohodlný na 375 px.

V README doplň: premenné prostredia, ako demo funguje bez AI kľúča a zoznam nových funkcií.
