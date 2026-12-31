# Datové zdroje a jejich získání

Přehled konkrétních zdrojů, způsobů stažení a licenčních povinností.
Vše je připraveno tak, aby pipeline šel spustit opakovaně (obnova dat).

---

## 1. OpenStreetMap (budovy, ulice, obchody) – licence ODbL

**Co potřebujeme:** budovy (`building=*`), cesty (`highway=*`), vodstvo
(`natural=water`, `waterway=*`), zeleň (`landuse`, `leisure`), POI
(`shop=*`, `amenity=*`, `tourism=*`), hranice města (`boundary=administrative`).

**Jak stáhnout:**

- **Overpass API** – dotaz na bbox/polygon Vlašimi:
  - `https://overpass-api.de/api/interpreter` (záložní instance:
    `overpass.kumi.systems`)
  - Příklad dotazu (QL) – zahrnuje i **relace/multipolygony** (řada budov a
    velké objekty jsou v OSM jako relace!), vodstvo i zeleň:
    ```ql
    [out:json][timeout:180];
    area["name"="Vlašim"]["admin_level"~"7|8"];
    (
      nwr(area)["building"];                      // budovy: body, cesty i relace
      wr(area)["highway"];                        // silnice, chodníky
      wr(area)["waterway"|"natural"="water"];     // Blanice, rybníky
      wr(area)["landuse"="grass"|leisure"="park"]; // zeleň
      wr(area)["landuse"="forest"];
      node(area)["shop"|"amenity"|"tourism"];     // POI
      relation(area)["boundary"="administrative"];
    );
    out body geom;
    >;   // doplní členy relací (uzly/cesty multipolygonů)
    out skel qt;
    ```
    Pozn.: pro správné složení multipolygonů je nejjednodušší použít
    `out geom` + knihovnu, která relace rekonstruuje (případně `osmium
    export --complete-relations`).
- Alternativně hotové extrakty: **Geofabrik** region `czech-republic`
  (`https://download.geofabrik.de/europe/czech-republic.html`) – velké, ale
  vhodné pro první stažení; řezání pak `osmium` / `geopandas`.
- Hranice obce: přes Nominatim (`https://nominatim.openstreetmap.org`) –
  respektujte usage policy (User-Agent, 1 req/s).

**Zpracování:** viz fáze 2 a 3 plánu. Výsledkem `buildings.geojson`, `roads.geojson`,
`poi.geojson`, `water.geojson`, `green.geojson` v lokálních souřadnicích.

**Implementováno pro prototyp 1a:** `tools/phase1a.py` stáhne přes Overpass
budovy v XML i s uzly a členy multipolygon relací. Budovy se reprojektují
WGS84 → EPSG:5514 přes PyProj, oříznou se na prototypový výřez a uloží jako
`public/data/prototype/buildings.geojson`. Přenáší se dostupné `height`,
`building:levels`, `building:colour`, `building:material` a vybrané tagy
`roof:*`. Chybějící barva střechy se odhaduje mediánem pixelů ortofota uvnitř
lehce zúženého půdorysu. Jde o vizuální odhad, ne o spolehlivě rozpoznanou
barvu střechy; kolmý snímek neposkytuje barvu fasády.

**Atribuce:** při publikaci aplikace je potřeba uvést „© přispěvatelé
OpenStreetMap, licence ODbL“ viditelně v UI a v souboru
`/public/data/ATTRIBUTION.txt`. Obojí je v prototypu doplněné (patička
v `index.html`, spolu s atribucí ČÚZK). Upravená data dokumentovat
v `ATTRIBUTION.txt`; zpřístupněná jsou pod licencí ODbL.

## 2. ČÚZK – terén a povrch (DMR 5G, DMP OK) – CC BY 4.0

**Pro prototyp:** digitální model reliéfu **DMR 5G** jako podklad terénu.
Digitální model povrchu **DMP OK** by mohl v budoucnu zpřesnit výšky budov
(povrch − terén nad půdorysem), v aktuální pipeline se ale nepoužívá.

**Jak získat:**

- **DMR 5G** je TIN distribuovaný jako bodové mračno **LAZ v S-JTSK
  (EPSG:5514)**, výšky Bpv – *ne* GeoTIFF. Prototyp vybírá mapové listy
  z ATOM indexu ČÚZK a stahuje LAZ ZIPy z OpenZU. `laspy` načítá body po
  blocích, SciPy je interpoluje metodou Delaunay TIN do pravidelné mřížky.
  Není potřeba samostatná instalace PDAL/GDAL.
- **DMP OK** (Open Data KE) může být budoucím zdrojem výšek; nahrazuje starší
  DMP 1G, který se od
  1. 1. 2027 neposkytuje a je na většině území zastaralý.
- Portal **geoportal.cuzk.cz** – metadata a služby (WMS/WFS); ověřit si
  aktuální produkty ve vybraném roce (starší označení „DMT5E/DMT10E“ apod.
  neodpovídají dnešní nabídce).
- **Fallback (pokud přístup k ČÚZK datům bude složitý):**
  - Copernicus DEM GLO-30 (volně),
  - Open Topo Data API.
  V takovém případě v atribuci uvést skutečný zdroj + ČÚZK pro ostatní vrstvy.

**Zpracování:** LAZ → `laspy` + SciPy TIN interpolace → DEM (EPSG:5514) →
mesh terénu (`src/layers/terrain.ts`). Prototypový výřez má krok mřížky 2 m;
výškový systém Bpv se zaznamenává v metadatech.

## 3. ČÚZK – ortofotomapy – CC BY 4.0

- Prototyp stahuje výřez z WMS Orthophoto ČÚZK do 800 × 800 px v EPSG:4326
  a převádí ho Rasteriem do EPSG:5514 jako texturu 500 × 500 px (přibližně
  1 m/px). Surový obrázek se ukládá do ignorovaného `data/raw/phase1a/`,
  zpracovaný do `public/data/prototype/orthophoto.jpg`.
- Pro celé město bude nutné výstup dělit na menší textury/dlaždice; 20 cm/px
  je vhodné pouze pro malý výřez kvůli limitům WebGL textur a paměti.
- Použití v prototypu: textura terénu a pomocný zdroj pro odhad barev střech;
  také referenční podklad pro kontrolu půdorysného usazení. Barvy fasád z něj
  odvodit nelze.

## 4. ČÚZK – adresy (RÚIAN) – CC BY 4.0

- **RÚIAN** (ruian.cuzk.cz) – CSV/XML exporty: adresy, části obce, KO.
- Pro vyhledávání stačí zjednodušený index: název + souřadnice + část obce.
- Propojení s OSM budovami přes nearest-point matching (turf).

## 5. Wikimedia Commons – fotky dominant

- Hledání: `https://commons.wikimedia.org` – „Vlašim zámek“, „hrad Vlašim“,
  „kostel sv. Jiljí Vlašim“.
- Pro každý použitý snímek evidovat: název souboru, autora, licenci, odkaz
  → soubor [zdroje-fotek.md](zdroje-fotek.md) (tabulka).
- Většina fotek bývá CC BY-SA 3.0/4.0 – při pouhém *napodobování vzhledu*
  (transformative work) stačí uvést inspiraci; při použití fotek jako textur
  postupovat podle licence (autor + nárok úprav).

## Úložiště dat v repozitáři

```
/public/data/
  ATTRIBUTION.txt          # zdroje, licence a úpravy dat
  landmarks.json           # ručně tvořené modely dominant (pipeline je negeneruje)
  prototype/               # generováno pipeline
    metadata.json          # bbox, EPSG:5514 počátek, azimut severu, zdroje a parametry
    buildings.geojson      # OSM budovy a odhadované roofColor
    terrain.json           # výšková mřížka DMR 5G
    orthophoto.jpg         # ortofoto jako textura terénu
```

Surová stažená data (`data/raw/phase1a/`) jsou mimo Git (`.gitignore`).
`npm run phase1a` ukládá jejich zpracované výstupy do
`public/data/prototype/`; návod včetně obnovy cache je v `tools/README.md`.

## Aktualizace dat

- Prototypová data OSM i ČÚZK lze obnovit příkazem `npm run phase1a`;
  `--force` vynutí stažení i existujících surových souborů.
- OSM: obnovovat podle potřeby, s ohledem na pravidla Overpass API.
- ČÚZK: DMR 5G se mění zřídka; ortofoto se aktualizuje podle vydání ČÚZK.
- RÚIAN: adresa se nemění často; aktualizace 1× čtvrtletně.
