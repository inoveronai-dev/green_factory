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

Predvolene je firma **Zelený dvor s.r.o.**, majiteľ **Peter**. Región je prázdny a na úvode sa zobrazí, až keď je v adrese.

Tlačidlo **Obnoviť demo** v pätičke vráti zápisy, schválenia, vyúčtovanie aj názov firmy. Čo je v adrese (`firma`, `majitel`, `region`), ostane. Ostatné sa vráti na predvolené.

## Nasadenie

Projekt je pripravený na Vercel. Stačí ho pripojiť k repozitáru a nasadiť. Backend ani databáza netreba.
