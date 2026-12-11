# Zadanie v5: Rýchle plánovanie dňa (požiadavka pána Benčeka)

Klient (Green Factory) chce **večer rýchlo vyklikať prácu na ďalší deň**: klikne na deň, vyberie ľudí, pridá im niekoľko úloh (zákaziek) s orientačným časom, a zamestnanci to ráno uvidia v aplikácii ako plán dňa. Po dokončení každej úlohy do nej doplnia skutočný čas, odpad, materiál a pod. Všetko sa potom spočíta do zákaziek ako doteraz.

Väčšinu práce tvoria **pravidelné údržby** (každý týždeň alebo každé 2 týždne), pri ktorých za jeden deň stihnú viac lokalít, napr. Tomáš a Ľuboš: kosenie Nitra – Lužianky, Chrenová, Zobor. Každá lokalita je samostatná zákazka.

Všetko ostatné nechaj tak. Dátová vrstva ostáva v `src/lib/data/`. Po každej časti `npm run build` musí prejsť.

---

## 1. Pravidelná údržba pri zákazke

V detaile zákazky (a vo formulári „Nová zákazka“) nová sekcia **„Pravidelná údržba“**:
- Zapnúť / vypnúť.
- **Opakovanie:** každý týždeň / každé 2 týždne / každé 3 týždne / mesačne.
- **Obvyklý čas práce:** napr. 1 h 30 min (po 15 min).
- **Obvyklé úkony:** výber z činností (Kosenie, Hrabanie, Strihanie, Odburinenie, Vyfúkanie, Odvoz trávy…) – zaškrtávacie čipy. Majiteľ si vie pridať vlastný úkon (uloží sa do Knižnice → Činnosti, nová záložka).
- **Obvyklá partia** (nepovinné): ľudia, ktorí tam zvyčajne chodia.
- Poznámka pre partiu (napr. „kľúč od brány u suseda“).

V zozname Zákazky filter **„Pravidelné údržby“** a pri každej stĺpec „Naposledy“ a „Na rade“ (dátum ďalšej návštevy podľa opakovania).

## 2. Plánovanie (majiteľ) – nová hlavná obrazovka

Položka menu **„Plánovanie“** (hneď pod Prehľadom). Nahrádza plánovanie v Kalendári (Kalendár ostáva na prezeranie histórie).

### 2.1 Týždenný pohľad
- Stĺpce = dni (Po – Ne), predvolene aktuálny týždeň, šípky na posun. Zajtrajší deň zvýraznený.
- V každom dni karty **partií** (napr. „Tomáš, Ľuboš“) a pod nimi zoznam úloh (názov zákazky + čas).
- Pri dni súčet naplánovaných hodín a počet úloh.
- Klik na deň otvorí **Plán dňa** (bočný panel na počítači, celá obrazovka na mobile).

### 2.2 Plán dňa – postup za pár klikov
1. **Pridať partiu** → klik na ľudí (čipy s menami) → „Hotovo“. V jednom dni môže byť viac partií.
2. Pri partii **pridať úlohy**:
   - Vyhľadávacie pole + zoznam zákaziek. Navrchu sekcia **„Na rade“** – pravidelné údržby, ktoré podľa opakovania pripadajú na tento deň alebo sú po termíne (červeným „meškanie 3 dni“). Ďalej „Naposledy použité“, potom všetky.
   - **Zaškrtnúť viac zákaziek naraz** a „Pridať“ (napr. Lužianky, Chrenová, Zobor jedným krokom).
   - Každá pridaná úloha sa predvyplní **obvyklým časom a obvyklými úkonmi** zo zákazky.
3. Pri každej úlohe sa dá rýchlo upraviť:
   - **čas:** trvanie (−15 / +15 min) alebo presne od – do,
   - **úkony:** čipy (zaškrtnúť / odškrtnúť, pridať iný),
   - poznámka.
4. Poradie úloh: šípky hore/dole (na počítači aj ťahanie myšou).
5. Tlačidlo **„Rozložiť do dňa“**: začiatok a koniec dňa (predvolene **7:30 – 16:00**, nastaviteľné v Nastaveniach), voliteľne prestávka (predvolene 30 min o 11:30) a čas na presun medzi lokalitami (predvolene 15 min). Aplikácia úlohy zoradí za sebou a doplní časy od – do. Pruh ukazuje, či sa všetko zmestí („7 h 45 min z 8 h – zmestí sa“ / „chýba 45 min“).
6. **Uložiť plán**. Zamestnanci ho hneď vidia (po napojení Supabase aj na svojich telefónoch).

### 2.3 Zrýchlenia
- **„Kopírovať z minulého týždňa“** (pri dni aj pri celom týždni): skopíruje partie a úlohy z rovnakého dňa pred 7 alebo 14 dňami.
- **„Opakovať“** pri partii s úlohami: každý týždeň / každé 2 týždne do zvoleného dátumu. Opakované plány sa dajú pri konkrétnom dni upraviť bez zmeny ostatných.
- **„Vyplniť pravidelné údržby“** pri dni: navrhne partiu (obvyklú) a všetky údržby „Na rade“ v ten deň; majiteľ len potvrdí alebo odškrtne.
- Presun úlohy na iný deň: tlačidlo „Presunúť“ (napr. kvôli počasiu).

## 3. Zamestnanec – Plán dňa

### 3.1 Domov
- Namiesto jednej karty „Dnes máš naplánované“ zoznam **„Plán na dnes“**: úlohy v poradí, pri každej čas (napr. 7:30 – 9:00), zákazka, adresa (klik otvorí mapu), úkony, poznámka a s kým ide. Stav: Čaká / Prebieha / Hotovo.
- Pod tým rozbaľovacie **„Zajtra“** – aby si večer pozreli plán na ďalší deň.
- Ak plán nie je, Domov vyzerá ako doteraz („Začať prácu“).

### 3.2 Splnenie úlohy
- Pri úlohe tlačidlo **„Začať“** – spustí zápis už **predvyplnený** (zákazka, partia, úkony). Netreba nič vyberať.
- Počas práce rovnaké dlaždice ako doteraz (fotka, odpad, materiál, doklad…).
- **„Hotovo“**: krátky formulár na jednej obrazovke:
  - čas od – do (predvyplnený, −15 / +15),
  - úkony (predvyplnené zaškrtnuté, dá sa zmeniť),
  - odvoz odpadu (rýchle − / +),
  - poznámka, fotka.
  Potom automaticky ponúkne **ďalšiu úlohu** z plánu („Ďalej: Chrenová – Začať“).
- Zamestnanec môže úlohu aj **doplniť neskôr** (napr. večer všetky naraz): pri každej úlohe „Doplniť“ s rovnakým formulárom.
- Nenaplánovaná práca ide ako doteraz cez „Začať prácu“.
- „Ukončiť deň“ ukáže súhrn všetkých úloh dňa a „Odoslať na kontrolu“ ako doteraz.

## 4. Majiteľ – plán vs. skutočnosť

- V Kontrole pri každej úlohe: „naplánované 1 h 30 min · skutočne 1 h 45 min“ (rozdiel nad 15 min oranžovo).
- Úlohy z plánu, ktoré nikto nezapísal, sa na druhý deň zobrazia v Upozorneniach: „Zobor – 12. 3. naplánované, nezapísané“.
- Pri zákazke s pravidelnou údržbou v detaile: priemerný skutočný čas návštevy (pomôže upraviť obvyklý čas).

## 5. Spočítanie

- Každá úloha sa zapisuje do svojej zákazky a mesačného obdobia (ako doteraz), takže sa hodiny, odpad, materiál a doklady sčítavajú pri každej lokalite zvlášť.
- **Spoločné vyúčtovanie:** pri zákazke pole **„Odberateľ“** (výber z odberateľov alebo nový). Vo Vyúčtovaní možnosť „Podľa odberateľa“: jedna faktúra za všetky jeho zákazky (lokality) za zvolené obdobie, rozdelená podľa lokalít s medzisúčtami. (Ak má každá lokalita iného zákazníka, funguje to ako doteraz.)

## 6. Demo dáta

- Ľudia: doplň „Ľuboš“ (TPP, hodinová).
- 6 pravidelných údržieb v Nitre a okolí: „Údržba – Lužianky“, „Údržba – Chrenová“, „Údržba – Zobor“, „Údržba – Klokočina“, „Údržba – Párovské Háje“, „Údržba – Mlynárce“, s opakovaním 1 alebo 2 týždne, obvyklým časom 1 – 2 h a úkonmi. Tri z nich s rovnakým odberateľom „Mesto (ukážka)“.
- Na zajtrajší deň hotový plán: Tomáš + Ľuboš – Lužianky, Chrenová, Zobor, rozložené 7:30 – 16:00.
- Na dnešok plán pre prihláseného zamestnanca s jednou úlohou Hotovo, jednou Prebieha a jednou Čaká.

## 7. Kontrola na konci

1. Ako Michal Benček: Plánovanie → zajtra → pridať partiu Tomáš + Ľuboš → pridať 3 zákazky naraz → upraviť čas pri jednej → „Rozložiť do dňa“ → uložiť. Celé to musí ísť do 1 minúty.
2. Odhlásiť, prihlásiť ako Tomáš → vidieť „Zajtra“ s 3 úlohami → na dnešnom pláne Začať → Hotovo s odpadom → ďalšia úloha.
3. Ako Michal Benček → Kontrola (plán vs. skutočnosť) → schváliť → zákazky a vyúčtovanie podľa odberateľa.
4. Všetko na mobile (375 px) aj na počítači. `npm run build` bez chýb. Napíš mi zoznam zmien.
