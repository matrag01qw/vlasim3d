# Plán vývoje

Plán je rozdělen do fází po sobě jdoucích iteracích. Každá fáze končí něčím,
co lze spustit a prohlížet v prohlížeči (princip „vibe codingu“ – malého,
viditelného pokroku).

---

## Fáze 0 – Rozhodnutí a příprava (1–2 dny)

**Cíl:** mít vybranou technologii, připravený repozitář a funkční „skořápku“.

- [x] Založit adresář `docs` a sepsat cíl + plán (tento dokument).
- [x] Rozhodnout technologickou volbu (viz [03 – Technologie](03-technologie.md)):
      klient **three.js + Vite + TypeScript**, offline datová pipeline v Pythonu;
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
- [x] **Výstup:** spustitelná scéna three.js s orbit kamerou a oblohou,
      původně s pomocnou mřížkou. Terén a vrstvy dodává prototyp fáze 1a.

## Fáze 1a – Prototyp 500 × 500 m kolem zámku (2–3 dny) ⭐

**Cíl:** ověřit nejtěžší technická rizika na malé oblasti, než vznikne
architektura celého města (viz [03 – Technologie](03-technologie.md),
sekce „První implementační krok“).

- [x] Inicializovat Vite + TypeScript scénu s orbit kamerou (fáze 0).
- [x] Stáhnout DMR 5G LAZ mapové listy z indexu ATOM ČÚZK/OpenZU, oříznout
      bodová data k výřezu a interpolovat DEM přes `laspy` + SciPy TIN.
- [x] Načíst OSM budovy z Overpass včetně multipolygon relací, převést
      WGS84 → EPSG:5514 přes PyProj a uložit lokální GeoJSON.
- [x] Stáhnout ortofoto ČÚZK přes WMS, reprojektovat na EPSG:5514 a použít
      jako texturu terénu.
- [x] Vykreslit terén a budovy; výšku základu budovy vzorkovat z terénu.
      Dostupné OSM tagy pro výšku, barvy a tvary střech doplnit odhadem;
      nízkým budovám bez tagu se přidává stylizovaná sedlová střecha.
- [x] Ověřit vzájemné umístění půdorysů a ortofota v aktuálním výřezu.
- [ ] Zkalibrovat orientaci lokálního severu vůči zeměpisnému severu a dále
      ověřit výškové/obrazové usazení; přesnost střech je zatím stylizovaná.
- [x] **Výstup:** spustitelný prototyp 500 × 500 m, data v
      `public/data/prototype/`, stažení a zpracování popisuje `tools/README.md`.

Prototyp fáze 1a je hotov; nezačaté položky níže se týkají rozšíření na celé
město nebo funkcí, které prototyp zatím nemá.

## Fáze 1 – Datový pipeline: OpenStreetMap (3–5 dní)

**Stav:** OSM stahování a převod budov fungují pro prototyp 1a. Zbývá rozšířit
pipeline na celé město a přidat další vrstvy.

- [ ] Definovat bounding box / polygon města Vlašim (přes Nominatim / Overpass).
- [ ] Stažení přes **Overpass API** HTTP dotazem z Python nástroje:
      budovy (way i relace/multipolygony!), cesty,
      vodstvo, zeleň, POI (obchody/sluzby) – viz opravený dotaz v doc 04.
- [ ] Rozšířit současný převod budov do lokálního GeoJSONu na všechny vrstvy
      města; převod souřadnic provádí PyProj, následně případně přidat
      generalizaci.
- [ ] Výšky budov: primárně z DMP OK (povrch − terén nad půdorysem); fallback
      `height` → `levels × 3 m` → odhad podle typu/plochy; volitelně podlaží z RÚIAN.
- [ ] Uložení zpracovaného datasetu do `/public/data/` (+ verze, datum, metadata).
- [ ] **Výstup:** v konzoli viditelné počty prvků; data připravená k vykreslení.

## Fáze 2 – Terén (DMR 5G) a ortofoto z ČÚZK (3–5 dní)

**Stav:** DMR 5G a ortofoto jsou zpracovány pro prototypový výřez.
Následující úkoly rozšiřují pokrytí a zlepšují vrstvy pro celé město.

- [ ] Stáhnout DMR 5G (LAZ, S-JTSK) pro bbox města; zpracovat přes
      `laspy` + SciPy TIN
      → DEM rastr (mřížka 5–10 m); fallback: Copernicus DEM GLO-30.
- [ ] Rozšířit generování DEM a mesh terénu na celé území.
- [ ] Silnice, vodu a zeleň pro v1 vykreslit **do textury terénu**
      (rastrová kompozice) – odpadne z-fighting a propadání do svahu.
- [ ] Ortofoto ČÚZK (~1 m/px pro město, ~20 cm/px jen výřez centra) jako
      přepínač „realistický / stylizovaný“ režim.
- [ ] **Výstup:** ostroh se zámkem nad Blanicí, údolí Blanice, zámecký park –
      terén sedí s daty z Fáze 1.

## Fáze 3 – Budovy a ulice ve 3D (4–6 dní)

**Cíl:** město vypadá jako město.

- [x] Pro prototyp vytvořit 3D geometrii budov z obrysů a odhadovaných výšek;
      nízké budovy mají stylizované sedlové střechy a barvy z ortofota.
- [ ] Rozšířit vykreslení budov na celoměstská data a ladit materiály,
      střechy a výšky podle kvality dostupných dat.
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
- [x] Vytvořit parametrický stylizovaný model **Vlašimského zámku** v
      `public/data/prototype/landmarks.json`, umístit jej v EPSG:5514 a
      skrýt nahrazené OSM budovy. Výšky a tvary jsou přibližný odhad.
- [x] Zpřesnit model zámku podle ortofota ČÚZK a šikmé letecké fotografie
      (celý areál včetně zadního nádvoří, východního křídla a obou věží).
- [x] Stylizovaný model **Vlašimské brány** (vstup do zámeckého parku)
      s průjezdem a čtyřmi věžičkami s cimbuřím.
- [x] Stylizovaný model **kostela sv. Jiljí**.
- [x] Stylizovaný model **Husova sboru**.
- [ ] Doplnit evidované referenční fotografie; následně stejným
      datovým formátem vytvořit model **vodojemu** (+ další dle chuti).
- [x] Zapsat postup tvorby a kontroly půdorysu dominant do
      [05 – Modelování dominant](05-modelovani-dominant.md).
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
