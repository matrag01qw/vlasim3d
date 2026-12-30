# Skripty pro stažení a zpracování dat

## Fáze 1a

Pipeline používá index ATOM ČÚZK k výběru mapových listů DMR 5G, stáhne
příslušné LAZ ZIPy přímo z OpenZU, stáhne budovy OSM v XML (včetně členů
multipolygon relací), ortofoto WMS a lokálně je převede na data scény.
Používá dostupné OSM tagy pro výšku, barvu a tvar střechy; pokud barva
střechy chybí, zkusí ji odhadnout z ortofota uvnitř půdorysu budovy.
Barvu fasády vezme z `building:colour`, pokud je vyplněná; jinak použije
méně sytý odstín barvy střechy. Známým nízkým obytným budovám (do 9 m)
bez známého tvaru střechy přidá jednoduchou sedlovou střechu; vyšší budovy
ponechá ploché.
Jde o stylizované zobrazení, ne rekonstrukci skutečných střech a fasád.
Výstupy jsou ukládány do `public/data/prototype/`; surové soubory zůstávají
v ignorovaném `data/raw/phase1a/`.

```bash
py -3 -m venv .venv
.\.venv\Scripts\python -m pip install -r tools/requirements.txt
npm ci
npm run phase1a
npm run dev
```

Výchozí střed určuje Nominatim dotazem „Zámek Vlašim, Vlašim, Česko“ a
vypíše nalezené souřadnice před stahováním. Pokud je potřeba střed upravit:

```bash
npm run phase1a -- --center-lat 49.705 --center-lon 14.898 --size 500
```

Volitelně lze vynechat ortofoto (`--skip-orthophoto`), změnit krok terénu
(`--spacing 2`) nebo znovu stáhnout i existující surové soubory (`--force`).
Příklad souřadnic výše si před použitím ověř.

Při obnově dat skript znovu vytvoří zpracované soubory v
`public/data/prototype/`. Pokud chceš obnovit i uložené zdroje (například
ortofoto v `data/raw/phase1a/orthophoto.jpg`), použij `--force`; tím se
znovu stáhnou všechny surové vstupy. Není-li potřeba obnovit DMR/OSM,
lze smazat jen tento soubor ortofota a spustit `npm run phase1a`.

Stačí Windows Python 3.11+, Node.js 22+ a Git. Závislosti se instalují z
PyPI wheelů do lokální `.venv`; není potřeba Conda ani samostatná instalace
GDAL/PDAL. Příprava dat může pár minut trvat; celý LAZ list se stáhne, ale
v paměti se zpracovává jen výřez. Data se získávají z veřejných služeb ČÚZK
a OpenStreetMap, žádný API klíč není potřeba. Při používání jiného příkazu
Pythonu než `py -3` spusť instalaci přes stejný interpret, kterým budeš
spouštět pipeline.

Při kontrole nebo úpravě downloaderu spusť offline testy:

```bash
python -m unittest discover -s tests
```
