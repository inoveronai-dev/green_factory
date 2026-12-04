# Zadanie v4: Green Factory – z dema skutočná aplikácia (zatiaľ bez Supabase)

Aplikácia už nemá vyzerať ako predajné demo, ale ako skutočná aplikácia firmy Green Factory s.r.o. Supabase pripojíme neskôr, preto **všetok prístup k dátam nechaj v `src/lib/data/`** a pripravuj kód tak, aby sa neskôr dala vymeniť len táto vrstva (a prihlásenie). Zatiaľ dáta ostávajú v prehliadači (localStorage + IndexedDB pre fotky).

Po každej časti `npm run build` musí prejsť.

---

## 1. Prihlasovacia obrazovka namiesto úvodnej stránky

- Úvodnú stránku „Denník prác pre … / Dnes / S aplikáciou“ **úplne odstráň**.
- Na adrese `/` je prihlasovacia obrazovka:
  - Hore logo `public/brand/greenfactory-logo.png` a pod ním „Denník prác“.
  - Nadpis „Kto sa prihlasuje?“
  - Prvá, výrazná karta: **„Michal Benček“**, pod ním „Administrátor“. Klik prihlási ako majiteľ a otvorí `/majitel`.
  - Pod tým nadpis „Zamestnanci“ a zoznam aktívnych zamestnancov ako veľké karty s iniciálami (avatar), menom a pozíciou. Klik prihlási ako zamestnanec a otvorí `/zamestnanec`.
  - Žiadne heslo ani kód. Len klik.
  - Ak zatiaľ nie sú žiadni zamestnanci, text „Zamestnancov pridá administrátor v časti Tím.“
- Obrazovka musí dobre vyzerať na mobile (zamestnanci) aj na počítači.

## 2. Prihlásenie a odhlásenie

- Prihlásený používateľ sa uloží do localStorage (`aktualnyPouzivatel`: id, meno, rola `admin` / `zamestnanec`). Po zatvorení a otvorení aplikácie ostane prihlásený.
- Prihlásenie rieš v jednom súbore `src/lib/auth.ts` (funkcie `prihlas`, `odhlas`, `aktualnyPouzivatel`), aby sa neskôr dal vymeniť za Supabase Auth.
- **Ochrana stránok:**
  - Neprihlásený → vždy presmeruj na `/`.
  - Zamestnanec nesmie otvoriť `/majitel/...` → presmeruj na `/zamestnanec`.
  - Zamestnanec v aplikácii vidí a zapisuje **len za seba** (a za partiu, keď zapisuje za viacerých). Domov, Môj kalendár a Môj mesiac ukazujú jeho dáta.
- **Odhlásenie:**
  - Zamestnanec: klik na avatar v hornom pruhu otvorí malé menu s menom a tlačidlom „Odhlásiť sa“.
  - Administrátor: dole v ľavom menu meno „Michal Benček“ a „Odhlásiť sa“.
- Administrátor má v menu aj položku **„Zapísať moju prácu“**, ktorá otvorí zamestnanecký pohľad za neho (Michal Benček je zároveň v zozname ľudí, ktorých možno pridať do partie, bez mzdy).

## 3. Odstrániť všetko „demo“

Odstráň z celej aplikácie:
- prepínač „Pohľad zamestnanca | Pohľad majiteľa“ a plávajúce tlačidlo „Prepnúť pohľad“,
- tlačidlo „Obnoviť demo“ a texty „Ukážkové dáta pre …“, „Nič sa neposiela na server“,
- text „Aby ste nemuseli čakať, ukážkový čas je 9:45“,
- personalizáciu cez URL (`?firma=`, `?majitel=`),
- štítok „Ukážkové údaje“ na faktúre (údaje firmy pôjdu z Nastavení, bod 5).

## 4. Skutočný dátum a čas

- Aplikácia už nesmie mať pevný „dnes = 14. 7. 2026“. Všade použi **aktuálny dátum a čas** zariadenia.
- „Teraz“ pri začatí a ukončení práce = aktuálny čas zaokrúhlený na najbližších 15 minút.
- Čas na bežiacej zákazke („Na zákazke 2 h 15 min“) beží podľa skutočného času.
- Prehľad, Výplaty, Kalendár, Vyúčtovanie a obdobia sa predvolene otvoria na **aktuálny mesiac a týždeň**.
- Pravidlo „najviac 14 dní dozadu“ sa počíta od skutočného dneška.

## 5. Nastavenia (len administrátor)

Nová položka menu **„Nastavenia“**:
- **Údaje firmy** pre faktúru: názov (predvolene „Green Factory s.r.o.“), adresa, IČO, DIČ, IČ DPH, IBAN, e-mail, telefón, platiteľ DPH áno/nie (ak nie, faktúra bez DPH). Faktúra berie údaje odtiaľto.
- **Pravidlá:** koľko dní dozadu môžu zamestnanci dopĺňať (predvolene 14).
- **Dáta:**
  - Tlačidlo **„Vymazať ukážkové dáta a začať naostro“**: potvrdzovacie okno („Vymažú sa všetky zákazky, zápisy, doklady, fotky, voľná a ukážkoví zamestnanci. Knižnica materiálu, odpadu, strojov a prác ostane. Toto sa nedá vrátiť.“). Po potvrdení ostane len administrátor Michal Benček, knižnica a údaje firmy.
  - Tlačidlo **„Nahrať ukážkové dáta“** (pre prípad prezentácie), tiež s potvrdením.
  - Tlačidlo **„Stiahnuť zálohu (JSON)“**: export všetkých dát (bez fotiek) do súboru, a **„Obnoviť zo zálohy“**. Toto je poistka, kým nie je Supabase.

## 6. Správa ľudí a zákaziek (aby sa dalo začať od nuly)

- **Tím:** tlačidlo „Pridať zamestnanca“ (meno, pozícia, typ TPP/brigáda, spôsob odmeny, obdobie výplaty, sadzby, koeficient). Úprava existujúceho, „Deaktivovať“ (zmizne z prihlasovania aj výberu partie, ale história ostane).
- **Zákazky:** tlačidlo „Nová zákazka“ (názov, zákazník, adresa, typ – údržba na hodiny / realizácia pevná cena / na m² / mesto-firma, plánované hodiny, cena pri pevnej cene, vyúčtovanie mesačne/štvrťročne/po dokončení, prirážka na doklady, účtovať stroje). Úprava a „Ukončiť zákazku“ (zmizne zo zoznamu u zamestnancov). Časti zákazky sa pridávajú v detaile ako doteraz.
- **Plánovanie na deň** (jednoduché): v Kalendári administrátora pri dni tlačidlo „Naplánovať“ – vyber zákazku a ľudí. Zamestnanec to uvidí na Domove v karte „Dnes máš naplánované“. Ak nič naplánované nie je, karta sa nezobrazí.

## 7. Prázdne stavy

Po vymazaní dát musí každá obrazovka vyzerať dobre aj bez dát. Pridaj jednoduché prázdne stavy s ikonou, jednou vetou a tlačidlom na ďalší krok, napr.:
- Zákazky: „Zatiaľ žiadne zákazky.“ + „Nová zákazka“
- Tím: „Zatiaľ žiadni zamestnanci.“ + „Pridať zamestnanca“
- Kontrola: „Všetko je skontrolované ✓“
- Výplaty, Vyúčtovanie, Doklady, Kalendár, Normy („Normy sa začnú počítať, keď zamestnanci zapíšu prvé činnosti s množstvom.“), Prehľad (nuly namiesto chýb, žiadne prázdne grafy – vtedy text)
- Zamestnanec – Domov bez zákaziek: „Zatiaľ nemáš žiadne zákazky. Administrátor ich pridá.“
Nikde nesmie vypadnúť chyba ani `NaN`, `undefined` či delenie nulou.

## 8. Ukážkové dáta

- Ukážkové dáta presuň do `src/lib/data/ukazkove.ts`. Pri prvom spustení sa nahrajú (aby som mohol aplikáciu ukázať), ale od vymazania v Nastaveniach sa už samy nenahrajú.
- Ukážkové dátumy posuň relatívne k dnešku (napr. „pred 3 dňami“), aby po nahratí sedeli s aktuálnym mesiacom.

## 9. Kontrola na konci

1. Prihlásiť sa ako Michal Benček → prejsť všetky stránky.
2. Odhlásiť sa, prihlásiť ako zamestnanec → zapísať deň → odhlásiť.
3. Prihlásiť ako Michal Benček → vidieť zápis v Kontrole, schváliť, skontrolovať Výplaty a zákazku.
4. Nastavenia → vymazať ukážkové dáta → pridať zamestnanca a zákazku → prihlásiť sa ako on a zapísať prácu. Všetko musí fungovať bez chýb.
5. `npm run build` bez chýb. Napíš mi zoznam zmien.

**Poznámka:** kým nie je Supabase, dáta sú uložené len v prehliadači jedného zariadenia. Do README pridaj túto poznámku a krátky plán, čo sa pri napojení Supabase vymení (dátová vrstva, `auth.ts`, fotky do Supabase Storage).
