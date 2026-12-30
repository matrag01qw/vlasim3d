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

**Zpracování:** viz Fáze 1 plánu. Výsledkem `buildings.geojson`, `roads.geojson`,
`poi.geojson`, `water.geojson`, `green.geojson` v lokálních souřadnicích.

**Atribuce:** „© přispěvatelé OpenStreetMap, licence ODbL“ viditelně v UI
a v souboru `/public/data/ATTRIBUTION.txt`. Upravená data (pro hru zjednodušená)
zdokumentovat; pokud je zpřístupníme ke stažení, pod licencí ODbL.

## 2. ČÚZK – terén a povrch (DMR 5G, DMP OK) – CC BY 4.0

**Co potřebujeme:** digitální model reliéfu **DMR 5G** pro bbox Vlašimi
(podklad terénu) a digitální model povrchu **DMP OK** (z něj výšky budov =
povrch − terén nad půdorysem).

**Jak získat:**

- **DMR 5G** je TIN distribuovaný jako bodové mračno **LAZ v S-JTSK
  (EPSG:5514)**, výšky Bpv – *ne* GeoTIFF. Ke stažení přes geoportal.cuzk.cz
  (Data200 / Data100 dle dostupnosti), zpracování nástrojem **PDAL**
  (`pdal translate` → raster přes `writers.gdal`), případně GDAL.
- **DMP OK** (Open Data KE) – nahrazuje starší DMP 1G, který se od
  1. 1. 2027 neposkytuje a je na většině území zastaralý.
- Portal **geoportal.cuzk.cz** – metadata a služby (WMS/WFS); ověřit si
  aktuální produkty ve vybraném roce (starší označení „DMT5E/DMT10E“ apod.
  neodpovídají dnešní nabídce).
- **Fallback (pokud přístup k ČÚZK datům bude složitý):**
  - Copernicus DEM GLO-30 (volně),
  - Open Topo Data API.
  V takovém případě v atribuci uvést skutečný zdroj + ČÚZK pro ostatní vrstvy.

**Zpracování:** LAZ → `laspy` + SciPy TIN interpolace → DEM (EPSG:5514) → mesh terénu
(`tools/dem-to-mesh.ts`, mřížka 5–10 m). Výškový systém Bpv zaznamenat
v metadatech.

## 3. ČÚZK – ortofotomapy – CC BY 4.0

- WMS služba Orthophoto (geoportal ČÚZK); dlaždice přes `gdal` stáhnout
  **offline** (pro „online jen statika“) v EPSG:5514 – rozlišení ~1 m/px
  pro celé město, ~20 cm/px jen pro výřez centra (~1 × 1 km);
  20cm/px rastr na celých 5 km by překročil limity WebGL textur.
- Použití: textura terénu/střech v „realistickém“ módu; referenční
  podklad pro ruční modelování dominant a kontrolu usazení vrstev.

## 4. ČÚZK – adresy (RÚIAN) – CC BY 4.0

- **RÚIAN** (róian.cuzk.cz) – CSV/XML exporty: adresy, části obce, KO.
- Pro vyhledávání stačí zjednodušený index: název + souřadnice + část obce.
- Propojení s OSM budovami přes nearest-point matching (turf).

## 5. Wikimedia Commons – fotky dominant

- Hledání: `https://commons.wikimedia.org` – „Vlašim zámek“, „hrad Vlašim“,
  „kostel sv. Jiljí Vlašim“.
- Pro každý použitý snímek evidovat: název souboru, autora, licenci, odkaz
  → soubor `docs/zdroje-fotek.md` (tabulka).
- Většina fotek bývá CC BY-SA 3.0/4.0 – při pouhém *napodobování vzhledu*
  (transformative work) stačí uvést inspiraci; při použití fotek jako textur
  postupovat podle licence (autor + nárok úprav).

## Úložiště dat v repozitáři

```
/public/data/
  ATTRIBUTION.txt          # licenční texty + datum stažení
  metadata.json            # bbox, EPSG:5514 počátek + rotace severu, verze zdrojů
  buildings.geojson
  roads.geojson
  poi.geojson
  water.geojson
  green.geojson
  terrain.bin | terrain.glb
  landmarks/hrad-zamek.glb, kostel-sv-jilji.glb, vodojem.glb  # hrad+zámek = jeden objekt
```

Surová stažená data (`/data-raw/`) jsou mimo Git (`.gitignore`); pipeline je umí
znovu stáhnout a zpracovat.

## Aktualizace dat

- OSM: znovu spustit Overpass dotaz (doporučeně 1× měsíčně), diff nepotřebujeme.
- ČÚZK: DMR 5G/DMP OK se mění zřídka; ortofoto 1× ročně dle vydání.
- RÚIAN: adresa se nemění často; aktualizace 1× čtvrtletně.
