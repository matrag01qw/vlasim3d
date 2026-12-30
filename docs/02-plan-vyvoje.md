# Plán vývoje

Plán je rozdělen do fází po sobě jdoucích iteracích. Každá fáze končí něčím,
co lze spustit a prohlížet v prohlížeči (princip „vibe codingu“ – malého,
viditelného pokroku).

---

## Fáze 0 – Rozhodnutí a příprava (1–2 dny)

**Cíl:** mít vybranou technologii, připravený repozitář a funkční „skořápku“.

- [x] Založit adresář `docs` a sepsat cíl + plán (tento dokument).
- [x] Rozhodnout technologickou volbu (viz [03 – Technologie](03-technologie.md)):
      **three.js + Vite + TypeScript** + offline pipeline s GDAL/PDAL;
      kotvou je souřadnicový systém EPSG:5514 (S-JTSK). Rozhodnuto 2026-12-30.
- [x] Inicializovat projekt: Vite + TypeScript skořápka přímo v kořeni repozitáře,
      hotovo 2026-12-30 (`npm run dev` i `npm run build` ověřeny).
- [x] Nastavit strukturu adresářů (vytvořeno):
  ```
  /public/data/        # zpracovaná data (GeoJSON, dlaždice, modely)
  /src/                # aplikační kód
  /tools/              # skripty na stažení a zpracování dat
  /data/raw/           # stažená surová data (v .gitignore)
  /docs/               # dokumentace
  ```
- [x] Git: `.gitignore` (node_modules, dist, data/raw), commit + push.
- [x] **Výstup:** prázdná scéna three.js s orbit kamerou a oblohou, spuštění
      `npm run dev` funguje. (Dočasná zelená podlaha s mřížkou; mesh terénu
      z DMR 5G dodá fáze 1a.)

## Fáze 1a – Prototyp 500 × 500 m kolem zámku (2–3 dny) ⭐

**Cíl:** ověřit nejtěžší technická rizika na malé oblasti, než vznikne
architektura celého města (viz [03 – Technologie](03-technologie.md),
sekce „První implementační krok“).

- [x] Inicializovat Vite + TS skořápku s three.js scénou a orbit kamerou
      (realizováno v rámci fáze 0, hotovo 2026-12-30).
- [ ] Výřez **DMR 5G** (LAZ) kolem hradu/zámku → TIN interpolace → DEM (EPSG:5514)
      → mesh terénu v lokálním ROS.
- [ ] Výřez OSM budov (pozor: i budovy zadané jako **multipolygon relace**)
      → extruse v klientovi; dostupné tagy výšky/barvy/tvaru střechy,
      základna budovy v nejnižším bodě terénu pod půdorysem.
- [ ] Výřez ortofota ČÚZK (~1 m/px, offline stažení) → textura terénu.
- [ ] Ověřit: žádné ~100 m posunuty mezi OSM a ČÚZK vrstvami (převod přes GDAL
      s towgs84), rotace severu sítě (~8°) vs. zeměpisný sever, kolmé stěny
      budov, budovy „sedí“ na terénu i na ortofotu.
- [ ] **Výstup:** malá, ale geodeticky věrná scéna; rozhodnutí o CRS a pipeline
      potvrzena nebo opravena.

## Fáze 1 – Datový pipeline: OpenStreetMap (3–5 dní)

**Cíl:** automatizovaně stáhnout a zpracovat data OSM pro celé město.

- [ ] Definovat bounding box / polygon města Vlašim (přes Nominatim / Overpass).
- [ ] Stažení přes **Overpass API** přímo HTTP dotazem z TS skriptu
      (`tools/fetch-osm.ts`): budovy (way i relace/multipolygony!), cesty,
      vodstvo, zeleň, POI (obchody/sluzby) – viz opravený dotaz v doc 04.
- [ ] Zpracování do GeoJSONu (`tools/osm-to-geojson.ts`): převod WGS84 →
      EPSG:5514 → lokální ROS (střed = Žižkovo náměstí) přes GDAL, generalizace.
- [ ] Výšky budov: primárně z DMP OK (povrch − terén nad půdorysem); fallback
      `height` → `levels × 3 m` → odhad podle typu/plochy; volitelně podlaží z RÚIAN.
- [ ] Uložení zpracovaného datasetu do `/public/data/` (+ verze, datum, metadata).
- [ ] **Výstup:** v konzoli viditelné počty prvků; data připravená k vykreslení.

## Fáze 2 – Terén (DMR 5G) a ortofoto z ČÚZK (3–5 dní)

**Cíl:** reliéf krajiny odpovídající realitě (rozšíření prototypu z Fáze 1a
na celé město).

- [ ] Stáhnout DMR 5G (LAZ, S-JTSK) pro bbox města; zpracovat přes **PDAL**
      → DEM rastr (mřížka 5–10 m); fallback: Copernicus DEM GLO-30.
- [ ] Převést DEM na mesh terénu (`tools/dem-to-mesh.ts`).
- [ ] Silnice, vodu a zeleň pro v1 vykreslit **do textury terénu**
      (rastrová kompozice) – odpadne z-fighting a propadání do svahu.
- [ ] Ortofoto ČÚZK (~1 m/px pro město, ~20 cm/px jen výřez centra) jako
      přepínač „realistický / stylizovaný“ režim.
- [ ] **Výstup:** ostroh se zámkem nad Blanicí, údolí Blanice, zámecký park –
      terén sedí s daty z Fáze 1.

## Fáze 3 – Budovy a ulice ve 3D (4–6 dní)

**Cíl:** město vypadá jako město.

- [ ] Vytvořit 3D geometrii budov z obrysů + výšek (ExtrudeGeometry; šikmé
      střechy stylizovaně tam, kde `building:levels`/typ dovoluje).
- [ ] Materiály a barvy podle funkce budovy (bydlení, občanská vybavenost,
      průmysl, hrad/zámek).
- [ ] Silnice/chodníky: v1 jako součást textury terénu; samostatné 3D pásky
      (šířka podle třídy, mosty) až dle potřeby stylu.
- [ ] Výkon: sloučená geometrie per část města (`mergeGeometries`/`BatchedMesh`),
      vertex atribut `buildingId` pro picking. Dlaždice/LOD/DRACO přidat jen
      pokud měření ukáže potřebu (mimo rozpočet v1).
- [ ] **Výstup:** let kamerou nad zástavbou, budovy sedí na terénu i do ulic.

## Fáze 4 – Interaktivita a UI (4–6 dní)

**Cíl:** uživatel se v modelu orientuje a něco zjistí.

- [ ] Klik na budovu/POI → info panel (název, adresa, typ, zdroje).
- [ ] Vyhledávání adres a míst (RÚIAN/adresy ČÚZK + názvy z OSM), teleport kamery.
- [ ] Záložky známých míst: zámek Vlašim, kostel sv. Jiljí, nádraží,
      Žižkovo náměstí, vodojem.
- [ ] Mini mapa / compass, přepínač vrstev (budovy, silnice, POI, terén).
- [ ] **Výstup:** ovladatelný prohlížeč města s hledáním.

## Fáze 5 – Dominanty podle fotek (Wiki Commons) (průběžně, 5+ dní)

**Cíl:** známá místa jsou k poznání.

- [ ] Vybrat a stáhnout referenční fotky dominant z Wikimedia Commons
      (evidence licence do `docs/zdroje-fotek.md`).
- [ ] Vytvořit zjednodušené 3D modely (glTF) klíčových staveb:
      **hrad/zámek Vlašim** (gotický hrad přestavěný na zámek – jeden objekt),
      **kostel sv. Jiljí**, **vodojem** (+ další dle chuti).
- [ ] Načíst glTF do scény, umístit na správné souřadnice, sladit měřítko.
- [ ] **Výstup:** dominanty viditelné a rozpoznatelné.

## Fáze 6 – Polish a release v1 (3–5 dní)

- [ ] Den/noc, mlha, stíny, antialiasing, výkonové profily.
- [ ] Úvodní obrazovka s atribucemi licencí (OSM ODbL, ČÚZK CC BY 4.0, Commons).
- [ ] Optimalizace velikosti a načítání (gzip/brotli, dlaždice, lazy loading).
- [ ] Nasazení na statický hosting (GitHub Pages / Netlify).
- [ ] README s návodem: jak spustit, jak aktualizovat data.
- [ ] **Výstup:** veřejně dostupný odkaz, splněná Definition of Done.

## Fáze 7+ – Volitelná rozšíření (backlog)

- Režim „průvodce“ s trasami (historická procházka, cyklostezky).
- Počasí, roční období, podkladové mapové dlaždice.
- Hry/úkol: „najdi 10 obchodů“, fotokvíz podle Commons.
- Doplňkové vrstvy: KAD, POPIS, MHD spoje.
- Přepnutí na CesiumJS pro plynulý globální povrch (pokud porostou nároky).

---

## Principy práce

1. **Malé kroky, vždy spustitelný výstup** – každá fáze končí něčím viditelným.
2. **Data odděleně od kódu** – surová data se nesahají do Gitu, zpracované
   versionovaně nebo generované skriptem.
3. **Licence na očích** – atribuce se řeší od začátku, ne na konci.
4. **Znovupoužitelné nástroje** – pipeline (Fáze 1–2) má jít spustit znovu pro
   obnovení dat i pro jiné město.
