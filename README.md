# Denník prác

Klikateľné predajné demo pre malé záhradnícke firmy. Bez backendu, všetko beží na ukážkových dátach v prehliadači.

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

## Personalizácia

Názov firmy, meno majiteľa a región sa dajú zmeniť v adrese. Uložia sa do prehliadača, aby pri preklikávaní ostali.

```text
http://localhost:3000/?firma=Rudbeckia&majitel=Júlia&region=Orava
```

Predvolene je firma **Green Factory s.r.o.**, majiteľ **Michal**. Región je prázdny a na úvode sa zobrazí, až keď je v adrese.

Tlačidlo **Obnoviť demo** v pätičke vráti zápisy, schválenia, vyúčtovanie aj názov firmy a zmaže uložené fotky. Čo je v adrese (`firma`, `majitel`, `region`), ostane. Ostatné sa vráti na predvolené.

Dáta ostávajú v prehliadači. Bežný stav je v `localStorage`, fotky v IndexedDB. Všetok prístup ide cez `src/lib/data/`, aby sa neskôr dal napojiť Supabase.

## Čítanie dokladov

Skopírujte `.env.example` do `.env.local` a doplňte kľúč:

```text
ANTHROPIC_API_KEY=
AI_MODEL=claude-haiku-5-5
```

`ANTHROPIC_API_KEY` je kľúč k Claude. `AI_MODEL` je model, predvolene `claude-haiku-5-5`. Bez kľúča demo po nahratí dokladu po chvíli ukáže ukážkovú sumu a označí ju ako ukážkové čítanie. Offline sa fotka uloží so stavom „Čaká na prečítanie“ a prečíta sa po návrate online.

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
