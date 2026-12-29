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
  - Příklad dotazu (QL):
    ```ql
    area["name"="Vlašim"]["admin_level"~"7|8"];
    (
      way(area)["building"];
      way(area)["highway"];
      node(area)["shop"];
      node(area)["amenity"];
      relation(area)["boundary"="administrative"];
    );
    out body geom;
    ```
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

## 2. ČÚZK – výšky terénu (DMT/CHM) – CC BY 4.0

**Co potřebujeme:** digitální model terénu (DMT5E/DMT10E nebo DMR AI) pro
bbox Vlašimi; ideálně i CHM (model povrchu) pro kontrolu výšek budov.

**Jak získat:**

- **Datový sklad ZABAGED® / DMT** přes ArcGIS REST / WMS služby ČÚZK:
  `https://services.cuzk.cz/arcgis/rest/services/` (vyhledat vrstvu DMT/DMR).
- Portal **geoportal.cuzk.cz** – prohlížeč a služby (WMS `DMT_ZABAGE`, atd.).
- Stažení dlaždic: `gdal2tiles` / `rasterio` přes WMS/WCS, nebo hotové rastrové
  výstupky, pokud jsou ke stažení.
- **Fallback (pokud přístup k ČÚZK datům bude složitý):**
  - Copernicus DEM GLO-30 (volně),
  - Mapzen/Sentinel terrain tiles (terain-RGB used in MapLibre/Cesium),
  - Open Topo Data API.
  V takovém případě v atribuci uvést skutečný zdroj + ČÚZK pro ostatní vrstvy.

**Zpracování:** GeoTIFF → heightmap → trojúhelníkový mesh (`tools/dem-to-mesh.py`
přes `rasterio` + numpy, export do binary bufferu nebo GLB).

## 3. ČÚZK – ortofotomapy – CC BY 4.0

- WMS služba Orthophoto (geoportal ČÚZK); dlaždice přes `gdal` v zoomech ~16–18
  jen pro bbox města (~ desítky MB po JPEG kompresi).
- Použití: texturová vrstva terénu/střech v „realistickém“ módu; referenční
  podklad pro ruční modelování dominant.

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
  metadata.json            # bbox, verze zdrojů, datum expirace
  buildings.geojson
  roads.geojson
  poi.geojson
  water.geojson
  green.geojson
  terrain.bin | terrain.glb
  landmarks/hrad.glb, zamek.glb, kostel.glb
```

Surová stažená data (`/data-raw/`) jsou mimo Git (`.gitignore`); pipeline je umí
znovu stáhnout a zpracovat.

## Aktualizace dat

- OSM: znovu spustit Overpass dotaz (doporučeně 1× měsíčně), diff nepotřebujeme.
- ČÚZK: DMT se mění zřídka; orthophoto 1× ročně dle vydání.
- RÚIAN: adresa se nemění často; aktualizace 1× čtvrtletně.
