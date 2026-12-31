# Technologie – výběr a zdůvodnění

> Verze 2 – po prověření oponenturou. Klíčové změny: sjednocení souřadnicového
> systému na S-JTSK (EPSG:5514), oprava neexistujících názvů nástrojů,
> DMR 5G/DMP OK místo „DMT“, usazování vrstev na terén, realistický výkonový
> rozpočet a prototyp jako první krok.

## Doporučená volba (primární cesta)

Klient používá **three.js + Vite + TypeScript**, prototypová data se připravují
**offline** a aplikace se nasazuje na statický hosting. Aktuální implementace
pokrývá prototypový výřez 500 × 500 m; rozšíření na celé město je plánované.

| Vrstva | Nástroj | Proč |
|---|---|---|
| 3D vykreslování | [three.js](https://threejs.org/) | nejrozšířenější WebGL knihovna, obrovská ekosystéma (OrbitControls, GLTFLoader, BatchedMesh, stíny, mlha), svoboda pro „vibe coding“ – AI asistent three.js ovládá velmi dobře |
| Build / dev server | [Vite](https://vitejs.dev/) | okamžitý HMR, jednoduchá konfigurace, statický build ideální na GitHub Pages |
| Jazyk | TypeScript klient, Python pipeline | Python wheels zjednodušují práci s LAZ, souřadnicemi, geometriemi a rastry; spouštění přes `npm run phase1a` |
| Geodata (klient) | GeoJSON a JSON | klient načítá zpracované soubory z `public/data/prototype/`; generalizace zatím není implementována |
| Převody souřadnic | PyProj (`pyproj.Transformer`) | EPSG registry a `always_xy`; OSM WGS84 se převádí do EPSG:5514 |
| Pipeline – vektor | Python XML, Shapely a Overpass HTTP | převod OSM budov (ways i multipolygon relací), ořez a lokální GeoJSON |
| Pipeline – terén | `laspy` + SciPy (TIN interpolace) | DMR 5G LAZ v S-JTSK se převádí na pravidelnou výškovou mřížku |
| Pipeline – rastr | Rasterio (GDAL wheels) | ortofoto ČÚZK WMS se reprojektuje do EPSG:5514 bez samostatné instalace GDAL |
| 3D modely dominant | datový JSON + parametrická geometrie three.js | křídla a věže lze upravovat bez Blenderu; později lze doplnit glTF |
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
   - Python pipeline používá PyProj/PROJ EPSG registry a převod WGS84 →
     EPSG:5514 s `always_xy`; ruční definice `proj4` se nepoužívá.
2. **Lokální ROS pro three.js:** od souřadnic EPSG:5514 se odečte střed
   výřezu. V datech budov X = E − E₀ a lokální Z = −(N − N₀); ve scéně
   Three.js je výška osa Y. Terénní výšky jsou relativní k minimu DEM (`baseZ`).
   Měřítko je 1:1.
3. **Orientace:** osa −Z scény je síťový sever EPSG:5514, ne zeměpisný.
   Ve Vlašimi je zeměpisný sever v síti pootočen o konvergenci poledníků
   **7,47° na východ**; pipeline hodnotu počítá přes PROJ a zapisuje do
   `origin.gridNorthRotationDeg`. Korekci potřebují jen zeměpisné azimuty
   (OSM `roof:direction`, kompas, poloha slunce), ne půdorysy a ortofoto,
   které jsou v EPSG:5514 nativně.
4. Výškový systém: **Bpv** (Balt po vyrovnání); rozdíl vůči
   ETRS89/CDV není pro hru podstatný, ale uvést v metadata.

## Terén a výšky budov

- **Podklad terénu: DMR 5G** (digitální model reliéfu 5. generace) – TIN
  distribuovaný jako **LAZ** bodové mračno v S-JTSK. Pipeline: `laspy`
  načte body po blocích, SciPy interpoluje TIN → pravidelný DEM → mesh.
  Prototyp používá výřez 500 × 500 m s krokem 2 m. Rasterio (GDAL wheels)
  reprojektuje ortofoto ČÚZK.
  (Starší názvy produktů „DMT5E/DMT10E/DMR AI“ v dokumentaci nepoužívat.)
- **Výšky budov:** prototyp používá OSM `height` nebo `building:levels`
  (přibližně 3 m na podlaží), jinak předpokládá 2 podlaží. DMP OK ani RÚIAN
  zatím pipeline nepoužívá; jejich zapojení je budoucí vylepšení.
- **Střechy a barvy:** zachovávají se dostupné OSM tagy `roof:*`,
  `building:colour` a `building:material`. Při chybějícím `roof:colour`
  pipeline vypočte medián RGB pixelů ortofota uvnitř (lehce zúženého)
  půdorysu. Jde o orientační odhad, který může obsahovat stíny nebo okolní
  povrchy. Renderer zobrazuje podporované jednoduché tvary; známé nízké
  obytné budovy do 9 m bez tagu dostanou stylizovanou sedlovou střechu,
  vyšší budovy plochou. Fasáda používá `building:colour`, jinak méně sytý
  odstín barvy střechy.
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
  Prototyp zatím vytváří pro každou budovu vlastní materiály a 1–3 meshe
  (2–4 draw cally); pro 245 budov to stačí, pro ~4 600 budov celé obce ne.
  Sloučení je proto prvním úkolem fáze 2.
- Klik na budovu (info panel): do vertex atributu uložit `buildingId` a při
  raycastu ho číst z trefeného vrcholu; u `BatchedMesh` je picking snazší.
- Extruzi obrysů necháváme **na klientovi** (`buildings.ts`): pro toto město
  je to v řádu ms, udržíme variabilitu (podlaží, barvy) bez velkých GLB.
  Princip tedy zní: *„pipeline připraví čistá data; klient dělá lehkou
  geometrickou práci (extruze, barvy), těžké převody a řezy probíhají offline.“*

## Architektura aplikace

```
┌─────────────────────────────────────────────┐
│ src/main.ts             – renderer, kamera, načtení prototypu │
│ src/navigation.ts       – vodorovný a svislý posun kamery     │
│ src/layers/terrain.ts   – mesh terénu + ortofoto textura     │
│ src/layers/buildings.ts – OSM obrysy, výšky, střechy, barvy   │
│ src/layers/landmarks.ts – parametrické modely dominant       │
│ src/geo/coords.ts       – pomocný převod EPSG:5514 → ROS       │
│ tools/phase1a.py        – stažení a zpracování dat prototypu   │
│ tests/test_phase1a.py   – offline testy datové pipeline       │
│ tests/test_landmarks.py – kontrola půdorysů dominant vůči OSM │
└─────────────────────────────────────────────┘
        ▲ načítá
/public/data/landmarks.json   (ručně tvořené dominanty)
/public/data/prototype/{metadata.json,buildings.geojson,terrain.json,orthophoto.jpg}
        ▲ generuje Python pipeline (laspy, SciPy, PyProj, Rasterio, Shapely)
/tools/phase1a.py
```

## Klíčová technická rozhodnutí (shrnutí)

1. **EPSG:5514 jako kotva projektu** (data ČÚZK nativně; OSM se v prototypu
   převádí přes PyProj; lokální ROS = posun o střed výřezu).
2. **Offline pipeline, online jen statika**: stahování i přepočty (včetně
   ortofota) běží předem; prohlížeč nic nestahuje z WMS.
3. **Jazyk podle role:** TypeScript pro webový klient; Python pro offline
   geodata pipeline, kterou spouští `npm run phase1a`.
4. **Prototypový terén = DMR 5G přes TIN interpolaci; výšky budov = OSM
   `height`/`building:levels` nebo jednoduchý odhad.** DMP OK a RÚIAN nejsou
   zatím implementovány.
5. **V1 záměrně jednodušší**: „stylized city“, silnice/voda/zeleň v textuře
   terénu, žádné tiles/LOD/DRACO/turf na klientu.
6. **Státní 3D model budov se střechami (ZMVP, LoD2)** zatím není zdrojem
   prototypu; dostupné OSM tagy a jednoduché výchozí tvary vytvářejí jen
   stylizované střechy.
7. **Dominanty:** `landmarks.json` definuje kotvu v EPSG:5514 a parametrická
   křídla (osa, šířka, výška, valbová střecha, okna, vikýře) a mnohoboké
   věže (patra, římsy, hodiny, báň/kužel). Valby mají jednotný sklon, takže
   se střechy sousedních křídel protínají v nárožích a úžlabích. Vykreslovač
   usazuje model na DMR 5G a skryje nahrazené OSM budovy; zámek Vlašim je
   první stylizovaný příklad. Postup práce s předlohami popisuje
   [05 – Modelování dominant](05-modelovani-dominant.md).

## Implementační krok 1a: prototyp 500 × 500 m (hotovo)

Než stavět celou architekturu, udělat **vertikální řez** na malé oblasti
kolem hradu/zámku:

- výřez DMR 5G → mesh terénu (`laspy` + SciPy),
- výřez OSM budov (včetně multipolygon relací!) → extruse,
- výřez ortofota → textura terénu a pomocný odhad barev střech,
- vše v EPSG:5514 → lokální ROS; půdorysy a ortofoto ověřit v půdorysném
  pohledu.

Prototyp je implementovaný a spustitelný přes `npm run dev`; příprava dat je
popsaná v `tools/README.md`. Půdorysy se shodují s ortofotem v půdorysném
pohledu a orientace severu je určena konvergencí poledníků. Přesné výšky
a realistické střechy zůstávají omezeními; rozšíření na celé město a další
vrstvy jsou plánované.

## Odkazy na reference

- Příklady „3D cities“ postavené na OSM: KenneyNL city samples,
  `osmbuildings`, Cesium OSM Buildings, **OSM2World** (OSM → glTF včetně
  střech) – inspirace vzhledem i jako referenční generátor.
- Three.js examples a dokumentace: `mergeGeometries` (BufferGeometryUtils),
  `BatchedMesh`, `webgl_loader_gltf`.
- ČÚZK: DMR 5G / DMP OK metadata na geoportal.cuzk.cz (POZOR: DMP 1G končí
  1. 1. 2027); služba Orthophoto; RÚIAN (róian.cuzk.cz).
- zememeric.cz – informace o ZMVP (státní 3D model budov, LoD2).
