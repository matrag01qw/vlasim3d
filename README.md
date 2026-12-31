# Vlašim 3D

Interaktivní 3D model města **Vlašim** (střední Čechy) běžící v prohlížeči –
postavený na otevřených datech a tvořený cestou „vibe codingu“ (iterativní vývoj
s AI asistentem).

**Živá verze:** <https://matrag01qw.github.io/vlasim3d/>

Aktuální prototyp fáze 1a pokrývá výřez 500 × 500 m kolem zámku: DMR 5G
terén, budovy OpenStreetMap a ortofoto ČÚZK. Budovy jsou stylizované 3D
objekty s odhadovanou výškou, barvou střechy odvozenou z ortofota a
zjednodušeným tvarem střechy. Osm dominant (zámek, Vlašimská brána, kostel
sv. Jiljí, Husův sbor, KD Blaník a další) je ručně modelováno podle fotografií.
Celoměstská data, cesty, POI a vyhledávání jsou plánované další kroky.

## Cíl

Vytvořit geograficky věrný, prozkoumatelný 3D model města: terén podle dat ČÚZK,
budovy a ulice z OpenStreetMap, klikací objekty s informacemi, vyhledávání adres
a ručně dotvořené dominanty (zámek Vlašim, kostel sv. Jiljí...) podle fotek
z Wikimedia Commons.

Podrobněji: [docs/01-cil.md](docs/01-cil.md), plán vývoje:
[docs/02-plan-vyvoje.md](docs/02-plan-vyvoje.md).

## Technologie

Klient používá **three.js + Vite + TypeScript**. Offline datová pipeline je
v Pythonu: `laspy`, SciPy, PyProj, Rasterio/GDAL wheels a Shapely; OSM data
získává přes Overpass. Podrobnosti: [docs/03-technologie.md](docs/03-technologie.md)
a [návod k přípravě dat](tools/README.md).

## Data a licence

- **Budovy, ulice a obchody:** © přispěvatelé [OpenStreetMap](https://www.openstreetmap.org/copyright), licence **ODbL**
- **Výšky terénu, letecké snímky a adresy:** © [ČÚZK](https://www.cuzk.cz), licence **CC BY 4.0** (data jsou pro hru upravená)
- **Reference pro dotvoření známých budov:** hlavně fotky z [Wikimedia Commons](https://commons.wikimedia.org); autoři a licence v [docs/zdroje-fotek.md](docs/zdroje-fotek.md)

Atribuci zobrazuje patička aplikace a soubor
[public/data/ATTRIBUTION.txt](public/data/ATTRIBUTION.txt).
Podrobnosti ke zdrojům a jejich stažení: [docs/04-datove-zdroje.md](docs/04-datove-zdroje.md).

## Stav projektu

Fáze 0, implementační prototyp fáze 1a a dluhy veřejné verze (fáze 1b) jsou
hotové, v rámci fáze 5 vzniklo osm modelů dominant. Scéna načítá vygenerovaná
data z `public/data/prototype/` a modely dominant z
`public/data/landmarks.json`; prototyp zatím není modelem celého města. Dalším
krokem je rozšířit model na celé město (fáze 2).
Stav a zbývající práci sleduje [plán vývoje](docs/02-plan-vyvoje.md).

## Ovládání

| Akce | Myš | Klávesnice |
|---|---|---|
| Otáčení | tažení levým tlačítkem | – |
| Posun po mapě | tažení pravým tlačítkem | W A S D nebo šipky |
| Nahoru / dolů | Shift + kolečko | E / Q |
| Přiblížení | kolečko | – |

Na dotykové obrazovce se jedním prstem otáčí a dvěma posouvá po mapě
a přibližuje.

## Vývoj a nasazení

```
npm install
npm run dev      # vývojový server: http://localhost:5173/vlasim3d/
npm run build    # produkční build do dist/
```

Příprava nebo obnova dat:

```
py -3 -m venv .venv
.\.venv\Scripts\python -m pip install -r tools/requirements.txt
npm run phase1a
```

Podrobný postup je v [tools/README.md](tools/README.md).

Každý push do větve `main` automaticky sestaví projekt a nasadí ho na GitHub
Pages (workflow [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml)).
Aplikace běží pod podadresářem `/vlasim3d/` (`base` ve `vite.config.ts`),
cesty k souborům v `public/` je proto potřeba skládat přes
`import.meta.env.BASE_URL`.

## Struktura

```
docs/            dokumentace: cíl, plán, technologie, datové zdroje, dominanty
src/             klient three.js (main.ts, navigace, vrstvy terénu/budov/dominant)
public/data/     data scény: landmarks.json, ATTRIBUTION.txt a generované
                 prototype/ (metadata, terén, budovy, ortofoto)
tools/           Python pipeline pro stažení a zpracování dat
tests/           offline testy pipeline a modelů dominant
data/raw/        stažená surová data (mimo Git)
```

Testy: `.\.venv\Scripts\python -m unittest discover -s tests`
