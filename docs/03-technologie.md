# Technologie – výběr a zdůvodnění

> Verze 2 – po prověření oponenturou. Klíčové změny: sjednocení souřadnicového
> systému na S-JTSK (EPSG:5514), oprava neexistujících názvů nástrojů,
> DMR 5G/DMP OK místo „DMT“, usazování vrstev na terén, realistický výkonový
> rozpočet a prototyp jako první krok.

## Doporučená volba (primární cesta)

**three.js + Vite + TypeScript**, data předzpracovaná **offline** do GeoJSON/glTF/GLB,
nasazení na statickém hostingu. Prohlížeč data hlavně načítá a vykresluje;
jemné přepočty (extruze obrysů, barvy) provádět může – pro město této velikosti
to odpovídá výkonu.

| Vrstva | Nástroj | Proč |
|---|---|---|
| 3D vykreslování | [three.js](https://threejs.org/) | nejrozšířenější WebGL knihovna, obrovská ekosystéma (OrbitControls, GLTFLoader, BatchedMesh, stíny, mlha), svoboda pro „vibe coding“ – AI asistent three.js ovládá velmi dobře |
| Build / dev server | [Vite](https://vitejs.dev/) | okamžitý HMR, jednoduchá konfigurace, statický build ideální na GitHub Pages |
| Jazyk | TypeScript (klient i pipeline) | jeden jazyk pro celý projekt; sdílené typy mezi `/tools` a `/src`; pipeline volá externí CLI nástroje (GDAL, PDAL) |
| Geodata (klient) | geojson (nativní JSON) | klient data jen čte; generalizaci i řezy děláme offline, `turf` na klientu zatím nepotřebujeme |
| Převory souřadnic | primárně **GDAL** (`ogr2ogr`/`gdalwarp`), `proj4` jako záloha/ověření | viz kapitola Souřadnice níže – s EPSG:5514 je třeba opatrnosti (proj4 definice vyžaduje `+towgs84`) |
| Pipeline – vektor | GDAL/OGR; Overpass dotazy posílané přímo přes HTTP (žádný npm balíček `overpass-api` neexistuje); volitelně Python `osmnx`/`geopandas` pro rychlé experimenty | konverze formátů, řezání, atribuce |
| Pipeline – terén | `laspy` + SciPy (TIN interpolace) + Rasterio (GeoTIFF) | DMR 5G se distribuuje jako bodové mračno LAZ v S-JTSK; Python wheels umožňují přípravu dat bez samostatné instalace GDAL/PDAL |
| Pipeline – rastr | GDAL (`gdal_translate`, `gdalwarp`) | ortofoto WMS → dlaždice/přepočet na EPSG:5514 |
| 3D modely dominant | Blender + export glTF (`.glb`) | standard pro ruční modely |
| Hosting | GitHub Pages / Netlify | statická data, žádný backend potřeba |

### Alternativy a proč (zatím) ne

Kritéria výběru: (a) svoboda volného letu a vlastních modelů, (b) malá váha a
jednoduché nasazení, (c) dobrá podpora v LLM tréninkových datech („vibe coding“),
(d) zvládnutí českých geodetických dat.

- **CesiumJS** – glob + terrain „z krabice“, výborný GIS. Těžší start, složitější
  customizace vzhledu, pomalejší iterace. Zvažte, pokud porostou nároky na glob.
- **MapLibre GL JS (3D)** – hotové mapové vrstvy, terrain-RGB dlaždice, extruze
  budov i vlastní three.js vrstva přes custom layer. Rychlý start, ale omezená
  svoboda ve „hře“ (volný kamera režim nízko nad střechami, vlastní osvětlení).
  Dobrý kandidát na podkladovou mapu vedle three.js scény.
- **Babylon.js** – rovnocenné three.js, silnější engine API; pro AI-asistovaný
  vývoj je three.js v tréninkových datech častější.
- **OSM2World** – open-source generátor přímo z OSM dat do glTF (včetně střech
  podle `building:*`). Skvělý jako srovnávací render / kontrola výsledků
  pipeline; vlastní stylizace je omezená. Zařadit jako referenční nástroj.
- **Unreal/Unity (web export)** – na tento úkol neúměrná váha.

## Souřadnicový systém (zásadní rozhodnutí)

Pozor: **Web Mercator (EPSG:3857) nelze použít jako „lokální metry“** – na
49,8° s. š. je vodorovné měřítko asi 1,55× zvětšené proti skutečnosti, kdežto
výšky (metry) nikoli → krajina by byla roztažená o ~55 %.

Rozhodnutí:

1. **Referenční CRS pipeline = EPSG:5514 (S-JTSK / Krovak East North).**
   Je to nativní zobrazení dat ČÚZK (DMR 5G, DMP OK, ortofoto, RÚIAN);
   předejdeme zbytečným převodům a posunům.
   - `proj4` potřebuje definici **včetně parametrů `+towgs84`** (body-shift
     WGS84 ↔ S-JTSK), jinak budou OSM (WGS84) a ČÚZK data proti sobě posunutá
     řádově ~100 m. Raději převádět přes GDAL s ověřeným registrem EPSG.
2. **Lokální ROS pro three.js**: z EPSG:5514 odečíst počátek (střed =
   Žižkovo náměstí) → X, Y (metry, osa Y podél severu sítě), Z = výška Bpv.
   Měřítko 1:1, bez deformací.
3. **Ostočení sítě**: Krovak má soustavu oproti zeměpisnému severu pootočenou
   (ve Vlašimi cca o 8°). Kompas i směr slunce (azimut) musí tuto rotaci
   zohlednit – uložit konstantu do `coords.ts` a ověřit proti orientaci
   známých objektů na ortofotu.
4. Výškový systém: **Bpv** (balvodičská výškový systém); rozdíl vůči
   ETRS89/CDV není pro hru podstatný, ale uvést v metadata.

## Terén a výšky budov

- **Podklad terénu: DMR 5G** (digitální model reliéfu 5. generace) – TIN
  distribuovaný jako **LAZ** bodové mračno v S-JTSK. Pipeline: `laspy`
  načte body po blocích, SciPy interpoluje TIN → pravidelný DEM → mesh.
  Rasterio (GDAL wheels) zpracuje ortofoto.
  (Starší názvy produktů „DMT5E/DMT10E/DMR AI“ v dokumentaci nepoužívat.)
- **Výšky budov:** primárně **DMP OK** (digitální model povrchu; starší
  DMP 1G je na většině území zastaralý a od 1. 1. 2027 se neposkytuje) –
  výška budovy ≈ (model povrchu − terén) nad půdorysem. Fallback:
  `height`/`levels × 3 m` z OSM, případně počet podlaží z RÚIAN (nevyplněno
  všude).
- **Usazení vrstev na terén** (nejpracnější geometrická část):
  - Silnice, vodu i zeleň pro v1 **vykreslit přímo do textury terénu**
    (rastrová kompozice) – odpadne z-fighting i propadání hran cest do svahu.
    Samostatné 3D pásky vozovek až později, pokud to styl bude vyžadovat.
  - Budovy: základ desky umístit v **nejnižším bodě terénu pod půdorysem**
    (vynoření na svahu), ne v průměru – jinak budou „létat“ nebo se zařezávat.
  - Ortofoto jako textura terénu: také offline, v EPSG:5514, sladěno s meshí.

## Výkonový rozpočet (realističtí čísla pro v1)

Město cca 5 × 5 km:

- terénní mesh: mřížka **5–10 m** → 250–500 tisíc trojúhelníků (2m rastr =
  12,5 mil. trojúhelníků je zbytečně moc);
- ortofoto: rozlišení **~1 m/px** (20 cm/px by na 5 km bylo 25 000 px na
  stranu – nad limit WebGL textur i paměti); detail ~20 cm/px jen pro výřez
  centra (~1 × 1 km) jako samostatná textura;
- budovy: jednotná materiálová sada, sloučená geometrie;
- cíl: prvních ~50 MB dat, načtení do ~5 s na běžném notebooku, 60 fps.

Dlaždicování, LOD, DRACO kompresi a `turf` na klientu **do v1 nezařazovat** –
až když měření (`renderer.info`, Chrome performance) ukáže potřebu.

## Renderování budov a picking

- Unikátní půdorysy → **instancing se nehodí**; použít **sloučenou geometrii**
  per část města (`BufferGeometryUtils.mergeGeometries`) nebo `BatchedMesh`.
- Klik na budovu (info panel): do vertex atributu uložit `buildingId` a při
  raycastu ho číst z trefeného vrcholu; u `BatchedMesh` je picking snazší.
- Extruzi obrysů necháváme **na klientovi** (`buildings.ts`): pro toto město
  je to v řádu ms, udržíme variabilitu (podlaží, barvy) bez velkých GLB.
  Princip tedy zní: *„pipeline připraví čistá data; klient dělá lehkou
  geometrickou práci (extruze, barvy), těžké převody a řezy probíhají offline.“*

## Architektura aplikace

```
┌─────────────────────────────────────────────┐
│ src/main.ts             – bootstrap scény   │
│ src/scene/              – renderer, kamera, │
│                           světlo, obloha    │
│ src/layers/terrain.ts   – mesh z DEM        │
│                         (+ textura s cestami/vodou/zelění) │
│ src/layers/buildings.ts – extruse obrysů,   │
│                           vertex attribute buildingId      │
│ src/layers/water.ts     – vodní plochy (jen pokud 3D)     │
│ src/layers/poi.ts       – značky obchodů    │
│ src/layers/landmarks.ts – glTF dominant     │
│ src/ui/                 – info panel, hledání, přepínače, atribuce │
│ src/geo/coords.ts       – EPSG:5514 ↔ lokální ROS, rotace severu │
└─────────────────────────────────────────────┘
        ▲ načítá
/public/data/*.geojson, *.glb, terrain.bin, textures/
        ▲ generují (TypeScript skripty + GDAL/PDAL CLI)
/tools/fetch-osm.ts, dem-to-mesh.ts, orthophoto.ts, normalize.ts
```

## Klíčová technická rozhodnutí (shrnutí)

1. **EPSG:5514 jako kotva celého projektu** (data ČÚZK nativně; OSM převádět
   přes GDAL s towgs84; lokální ROS = posun o střed Žižkova nám.).
2. **Offline pipeline, online jen statika**: stahování i přepočty (včetně
   ortofota) běží předem; prohlížeč nic nestahuje z WMS.
3. **Jeden jazyk**: TypeScript pro klient i nástroje; externí nástroje (GDAL, PDAL,
   Blender) volané ze skriptů. Python `geopandas/osmnx` jen jako volitelná
   záložní cesta pro rychlé experimenty.
4. **Terén = DMR 5G přes TIN interpolaci; výšky budov = DMP OK minus terén** (fallback
   levels z OSM, RÚIAN).
5. **V1 záměrně jednodušší**: „stylized city“, silnice/voda/zeleň v textuře
   terénu, žádné tiles/LOD/DRACO/turf na klientu.
6. **Státní 3D model budov se střechami (ZMVP, LoD2)** od ČÚZK pro v1
   nečekáme – celorepubliková hotovost se plánuje do konce 2029; šikmé
   střechy řešíme stylizovaně z OSM tagů.

## První implementační krok: prototyp 500 × 500 m

Než stavět celou architekturu, udělat **vertikální řez** na malé oblasti
kolem hradu/zámku:

- výřez DMR 5G → mesh terénu (`laspy` + SciPy),
- výřez OSM budov (včetně multipolygon relací!) → extruse,
- výřez ortofota → textura,
- vše v EPSG:5514 → lokální ROS; ověřit vzájemné usazení (žádný ~100 m posun,
  budovy sedí na terénu, orientace severu).

Tím se ověří body (souřadnice, terén/výšky, usazení vrstev) dřív, než vznikne
zbytek kódu. Viz Fáze 1a v plánu vývoje.

## Odkazy na reference

- Příklady „3D cities“ postavené na OSM: KenneyNL city samples,
  `osmbuildings`, Cesium OSM Buildings, **OSM2World** (OSM → glTF včetně
  střech) – inspirace vzhledem i jako referenční generátor.
- Three.js examples a dokumentace: `mergeGeometries` (BufferGeometryUtils),
  `BatchedMesh`, `webgl_loader_gltf`.
- ČÚZK: DMR 5G / DMP OK metadata na geoportal.cuzk.cz (POZOR: DMP 1G končí
  1. 1. 2027); služba Orthophoto; RÚIAN (róian.cuzk.cz).
- zememeric.cz – informace o ZMVP (státní 3D model budov, LoD2).
