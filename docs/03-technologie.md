# Technologie – výběr a zdůvodnění

## Doporučená volba (primární cesta)

**three.js + Vite + TypeScript**, data předzpracovaná offline do GeoJSON/glTF.

| Vrstva | Nástroj | Proč |
|---|---|---|
| 3D vykreslování | [three.js](https://threejs.org/) | nejrozšířenější WebGL knihovna, obrovská ekosystéma (OrbitControls, GLTFLoader, instancing, stíny, mlha), svoboda pro „vibe coding“ – AI asistent three.js ovládá velmi dobře |
| Build / dev server | [Vite](https://vitejs.dev/) | okamžitý HMR, jednoduchá konfigurace, statický build ideální na GitHub Pages |
| Jazyk | TypeScript | typování datových struktur (OSM prvky, dlaždice) se při práci s geody hodí |
| Geodata (klient) | geojson (nativní JSON), případně `@turf/turf` | turf pro generalizaci, plochy, buffer; na klientu jen čtení |
| Geodata (pipeline) | Python (`osmnx`, `geopandas`, `rasterio`) nebo Node (`overpass-api`, `@mapbox/geostats`) | Overpass dotazy, převory souřadnic (EPSG:4326 → lokální metry přes `proj4`), DEM→mesh |
| 3D modely dominant | Blender + export glTF (`.glb`) | standard pro ruční modely, DRACO komprese |
| Textury/střechy | ČÚZK ortofoto dlaždice (WMS) | realistický podklad přepnutelný |
| Hosting | GitHub Pages / Netlify | statická data, žádný backend potřeba |

### Alternativy a proč (zatím) ne

- **CesiumJS** – zvládne celý glob + terén z heightmap „z krabice“, výborné pro
  GIS. Nevýhody: těžší (initial load), složitější customizace vzhledu, pomalejší
  iterace vibe codingem. Zvažte, pokud budete chtít později „celá Země“.
- **MapLibre GL JS (3D extrude)** – hotové mapové vrstvy, rychlé start.
  Nevýhoda: omezená svoboda ve 3D (terén skrze terrain-RGB dlaždice, vlastní
  modely hůře). Dobré jako podkladová mapa vedle three.js scény.
- **Babylon.js** – rovnocenné three.js, silnější „engine“ API. Volba dle chuti;
  pro AI-asistovaný vývoj je three.js častější v tréninkových datech.
- **Unreal/Unity (web export)** – přes váhu pro tento úkol neúměrné.

## Architektura aplikace

```
┌─────────────────────────────────────────────┐
│ src/main.ts            – bootstrap scény    │
│ src/scene/             – renderer, kamera,  │
│                          světlo, obloha     │
│ src/layers/terrain.ts  – mesh z DEM         │
│ src/layers/buildings.ts– extruse obrysů     │
│ src/layers/roads.ts    – pásky cest         │
│ src/layers/water.ts    – Blanice, rybníky   │
│ src/layers/poi.ts      – značky obchodů     │
│ src/layers/landmarks.ts– glTF dominanty     │
│ src/ui/                – info panel, vyhledávání, přepínače vrstev, atribuce │
│ src/geo/coords.ts      – WGS84 ↔ lokální ROS│
└─────────────────────────────────────────────┘
        ▲ načítá
/public/data/*.geojson, *.glb, dlaždice
        ▲ generuje
/tools/fetch-osm.* , /tools/dem-to-mesh.*, /tools/normalize.*
```

Klíčové technické rozhodnutí:

1. **Lokální souřadnicový systém**: vše přepočítat z WGS84 na metry
   (pseudomercator nebo lokální rovnoměrné zobrazení) se středem ve Vlašimi;
   three.js pracuje v metrech, kamera ~ stovky m nad městem.
2. **Offline pipeline, online jen statika**: data se zpracují skripty do
   kompaktních souborů (GeoJSON + glb); prohlížeč nic nepřepočítává.
3. **Výkon**: budovy jako instanced mesh nebo sloučená geometrie per čtvrt;
   dlaždicování (tiles) pokud dataset povyroste; `DracoLoader` pro glTF.
4. **Styl**: záměrně „stylized city“ (barvy podle funkcí) s možností přepnutí
   na ortofoto texturu – hezčí výsledek než holé šedé kvádry.

## Odkazy na reference

- Příklady „3D cities“ postavené na OSM: KenneyNL city samples,
  `osmbuildings`, Cesium OSM Buildings, Project Remplace – inspirace vzhledem.
- Three.js examples: `webgl_instancing_performance`, `webgl_loader_gltf`.
