# Zadanie v6: Opravy plánovania (po kontrole v5)

Plánovanie funguje, toto sú opravy po teste. Všetko ostatné nechaj tak. Po každom bode `npm run build` musí prejsť.

## 1. „Na rade“ musí brať do úvahy plán
Teraz sa pri pridávaní úloh na nedeľu 13. 12. ukazujú Lužianky, Chrenová a Zobor ako „meškanie 1 deň“, hoci sú už naplánované na sobotu 12. 12. Párovské Háje a Mlynárce (dnes v pláne, jedna už Hotovo) sú tiež „Na rade“.
- Termín ďalšej návštevy počítaj od **poslednej návštevy alebo naplánovanej úlohy** (čo je neskôr).
- Zákazka naplánovaná v okolí ±3 dni od zvoleného dňa sa nemá ukazovať v „Na rade“. V zozname „Všetky“ pri nej sivý text „naplánované 12. 12.“.
- Ak ju majiteľ aj tak pridá, upozornenie: „Lužianky sú už naplánované na sobotu 12. 12. Pridať aj tak?“

## 2. „Rozložiť do dňa“ bez prázdnych dier
Teraz: Chrenová končí 10:30, Zobor (1 h 30 min) sa posunie až na 12:00, takže medzi 10:45 a 11:30 je 45 minút nič.
- Prestávku vlož **medzi úlohy** na miesto najbližšie k nastavenému času (11:30), nie ako pevný blok. Zobor teda 10:45 – 12:15, prestávka 12:15 – 12:45, ďalšia úloha od 13:00.
- Rovnaké pravidlo použi aj v ukážkových dátach, aby sa plán vždy zhodoval s tým, čo vyrobí tlačidlo.
- Ak sa úlohy nezmestia do konca dňa, posledné úlohy označ oranžovo „mimo pracovného času“.

## 3. Odstránenie
V Pláne dňa chýba možnosť odstrániť:
- pri úlohe tlačidlo **„Odstrániť“** (ikona koša), bez potvrdenia, s krátkou možnosťou „Späť“ (toast 5 s),
- pri partii **„Odstrániť partiu“** (s potvrdením, ak má úlohy).

## 4. Súčty času
Pri dni v týždni je „4 h 15 min“, v detaile „4 h 45 min z 8 h“ (rozdiel sú presuny). Zjednoť: v detaile „4 h 15 min práce + 30 min presuny = 4 h 45 min z 8 h“, v týždni „4 h 15 min (+ presuny)“.

## 5. Majiteľ vidí priebeh dňa
- V Pláne dňa a v týždni pri každej úlohe stav: Čaká / Prebieha / Hotovo (a skutočný čas pri Hotovo). Majiteľ tak cez deň vidí, kde partia je, ešte pred „Ukončiť deň“.
- Na Prehľade v „Dnes v teréne“: „Tomáš, Ľuboš – Mlynárce (3. z 3), od 12:00“.

## 6. Formulár Hotovo – viac druhov odpadu
Teraz je v ňom len „Odvoz bioodpadu“. Nech ostane ako prvý (najčastejší), ale pod ním odkaz „Iný odpad“, ktorý rozbalí ostatné typy (zemina, kamene, stavebný, iné) s rovnakými − / +.

## 7. Ukážkové dáta – nesúlad
Klokočina 11. 12.: „9:00 koniec · 1 h 30 min“, ale „skutočne 1 h 45 min“ a „súčet blokov 1 h 45 min“. Oprav na 7:30 – 9:15 (1 h 45 min), aby to sedelo, a plán nechaj 7:30 – 9:30.

## 8. Drobnosti
- Skloňovanie: „0 úloh“, „1 úloha“, „2 – 4 úlohy“, „5 a viac úloh“ (aj „dní“, „hodín“ všade, kde sa počíta).
- Vyúčtovanie: obdobie zobrazuj ako „December 2026“, nie „2026-12“.
- Prihlasovacia obrazovka: logo väčšie (výška cca 56 px), aby bolo dobre vidieť.
- Týždenný pohľad: prázdne dni majú text dole v strede karty – zarovnaj dátum hore ako pri ostatných dňoch.

Na konci napíš zoznam zmien.
