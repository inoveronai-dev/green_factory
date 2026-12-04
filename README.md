# Denník prác

Denník prác pre Green Factory s.r.o. Zatiaľ bez servera: prihlásenie aj dáta sú v prehliadači jedného zariadenia.

## Spustenie

```bash
npm install
npm run dev
```

Aplikácia beží na [http://localhost:3000](http://localhost:3000).

Produkčný build:

```bash
npm run build
npm start
```

## Prihlásenie a dáta

Na úvodnej obrazovke sa prihlásite kliknutím. Administrátor je Michal Benček, pod ním sú zamestnanci. Heslo nie je. Prihlásenie ostane v prehliadači.

Kým nie je Supabase, **dáta sú uložené len v prehliadači jedného zariadenia**. Bežný stav je v `localStorage`, fotky v IndexedDB. Iný počítač alebo iný prehliadač ich neuvidí. Zálohu JSON (bez fotiek) stiahnete v Nastaveniach.

Pri prvom otvorení sa nahrajú ukážkové dáta, posunuté k dnešnému dátumu. V Nastaveniach ich viete vymazať a začať naostro, alebo znova nahrať. Po vymazaní sa už samy nevrátia.

Údaje firmy na faktúru sú v Nastaveniach, nie v adrese.

## Napojenie Supabase

Všetok prístup k dátam ide cez `src/lib/data/`. Prihlásenie je v `src/lib/auth.ts`. Pri napojení Supabase sa vymení:

- dátová vrstva (`src/lib/data/`) za Supabase tabuľky a dotazy,
- `src/lib/auth.ts` za Supabase Auth,
- fotky z IndexedDB za Supabase Storage.

Obrazovky a výpočty ostanú.

## Čítanie dokladov

Skopírujte `.env.example` do `.env.local` a doplňte kľúč:

```text
ANTHROPIC_API_KEY=
AI_MODEL=claude-haiku-5-5
```

`ANTHROPIC_API_KEY` je kľúč k Claude. `AI_MODEL` je model, predvolene `claude-haiku-5-5`. Bez kľúča aplikácia po nahratí dokladu po chvíli ukáže ukážkovú sumu a označí ju ako ukážkové čítanie. Offline sa fotka uloží so stavom „Čaká na prečítanie“ a prečíta sa po návrate online.

## Čo demo ukazuje

- Knižnica materiálu, odpadu, strojov a špecifických prác.
- Zákazky s časťami a obdobiami (mesiac, štvrťrok, po dokončení).
- Zamestnanec zapisuje hodiny, voliteľný rozpis činností, odpad, fotky a doklady. Množstvo vie preskočiť.
- Kalendár zamestnanca aj majiteľa, voľno na celý deň, viac dní aj časť dňa.
- Doklady s čítaním sumy a stránka Doklady.
- Faktúra po skupinách, PDF cez tlač a export do Excelu.
- Výplaty za týždeň alebo mesiac podľa typu odmeny.
- Žiadosti o zmenu už schváleného dňa.

## Nasadenie

Projekt je pripravený na Vercel. Stačí ho pripojiť k repozitáru a nasadiť. Backend ani databáza netreba.

Aby doklady čítala naozaj AI, na Verceli otvorte **Settings → Environment Variables** a pridajte `ANTHROPIC_API_KEY`. Voliteľne pridajte aj `AI_MODEL` (predvolene `claude-haiku-5-5`). Potom spravte **Redeploy**. Kým kľúč chýba, aplikácia ukazuje ukážkovú sumu so štítkom „ukážkové čítanie“.
