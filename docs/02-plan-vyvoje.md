# Plán vývoje

Plán je rozdělen do fází po sobě jdoucích iteracích. Každá fáze končí něčím,
co lze spustit a prohlížet v prohlížeči (princip „vibe codingu“ – malého,
viditelného pokroku).

> **Revize 2026-12-31.** Po prototypu 1a se práce soustředila na dominanty
> (8 modelů), zatímco rozšíření na celé město nezačalo. Plán byl proto
> přeuspořádán: nejdřív krátce dořešit dluhy veřejné verze (atribuce,
> evidence předloh), pak celé město (výkon, terén, ortofoto, budovy)
> a teprve potom věrnost vrstev a UI. Dominanty pokračují průběžně.
> Původní fáze 1 (OSM) a 2 (terén) byly sloučeny do fáze 2, protože se
> rozšiřují společně stejnou pipeline.

| Fáze | Obsah | Stav |
|---|---|---|
| 0 | Rozhodnutí, skořápka, nasazení | hotovo |
| 1a | Prototyp 500 × 500 m kolem zámku | hotovo |
| 1b | Dluhy veřejné verze prototypu | **další krok** |
| 2 | Celé město – základ (výkon, terén, ortofoto, budovy) | čeká |
| 3 | Věrnost města – výšky budov a plošné vrstvy | čeká |
| 4 | Interaktivita a UI | čeká |
| 5 | Dominanty podle fotek | průběžně, 8 modelů hotovo |
| 6 | Polish a release v1 | nasazení hotovo |
| 7+ | Volitelná rozšíření | backlog |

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
- [x] Automatické nasazení na GitHub Pages při každém pushi do `main`
      (`.github/workflows/deploy-pages.yml`).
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
- [x] Orientace severu: síť EPSG:5514 je vůči zeměpisnému severu pootočená
      o konvergenci poledníků. Pipeline zapisuje azimut zeměpisného severu
      do `origin.gridNorthRotationDeg` (ve Vlašimi **7,47°** na východ);
      osa −Z scény je síťový sever. Použití ve vrstvách viz fáze 1b.
- [x] **Výstup:** spustitelný prototyp 500 × 500 m, data v
      `public/data/prototype/`, stažení a zpracování popisuje `tools/README.md`.

Výšky budov a tvary střech zůstávají stylizovaným odhadem (viz fáze 3).

## Fáze 1b – Dluhy veřejné verze prototypu (1–2 dny) ← další krok

**Cíl:** veřejně nasazená verze splňuje licenční povinnosti a data jsou
připravena na rozšíření bez přepisování ručně tvořeného obsahu.

- [ ] Viditelná atribuce v UI: „© přispěvatelé OpenStreetMap, ODbL“ a
      „© ČÚZK, CC BY 4.0, upraveno“ (stačí trvalý řádek / odkaz „O projektu“).
      Aplikace je veřejná na GitHub Pages, atribuce je tedy povinná už teď.
- [ ] `public/data/ATTRIBUTION.txt` se zdroji a popisem úprav dat.
- [ ] `docs/zdroje-fotek.md`: pro každou z 8 dominant uvést předlohy
      (soubor/odkaz, autor, licence; i vlastní nebo jiné než Commons fotky).
- [ ] Azimut severu použít všude, kde vstupuje zeměpisný směr: OSM
      `roof:direction` (v prototypu zatím žádná budova nemá), budoucí
      kompas a poloha slunce. Azimuty v `landmarks.json` jsou síťové
      (odměřené z půdorysů v EPSG:5514) a korekci nepotřebují.
- [ ] Oddělit ručně tvořená data od generovaných: `landmarks.json` přesunout
      z `public/data/prototype/` do sdíleného umístění (např.
      `public/data/landmarks.json`), aby ho používal prototyp i celé město.
- [ ] **Výstup:** nasazená verze s atribucí; evidence předloh dominant.

## Fáze 2 – Celé město: základ (5–8 dní)

**Cíl:** celé město se stejnými vrstvami jako prototyp (terén, ortofoto,
budovy, dominanty), plynule v prohlížeči. Obec Vlašim má v OSM asi
**4 600 budov** (prototyp 245), proto je výkon první úkol, ne poslední.

- [ ] **Výkon před škálováním:** dnes má každá OSM budova vlastní materiály
      a 1–3 meshe, tj. 2–4 draw cally (u celého města přes 10 000). Budovy sloučit
      (`mergeGeometries` / `BatchedMesh`) se sdílenými materiály, barvu
      předávat vertex atributem a přidat atribut `buildingId` pro picking.
      Změřit `renderer.info` a FPS na prototypu před a po.
- [ ] Vymezit území: hranice obce Vlašim z OSM (`admin_level=8`) a obálka
      (~5 × 5 km) v EPSG:5514; zapsat do metadat.
- [ ] Zobecnit `tools/phase1a.py` na parametrizovanou pipeline (obálka,
      výstupní adresář), aby šel prototyp dál vygenerovat jako regresní
      vzorek. Testy rozšířit o skládání více mapových listů.
- [ ] Terén: DMR 5G ze všech dotčených mapových listů, mřížka **5 m**
      (~1 mil. bodů). Uložit binárně (např. Uint16 v cm + `baseZ`), ne jako
      JSON čísel – dnešní formát by měl ~18 MB. Mesh rozdělit na části
      odpovídající dlaždicím ortofota. Fallback: Copernicus DEM GLO-30.
- [ ] Ortofoto ~1 m/px v dlaždicích max. 2048 px (např. 3 × 3), stahovat
      z WMS rovnou v `EPSG:5514`, aby odpadla reprojekce.
- [ ] Budovy OSM z celé obálky stávajícím převodem (multipolygony, tagy,
      odhad barvy střechy z ortofota); dominanty dál skrývají své OSM budovy.
- [ ] Metadata: datum stažení zdrojů, verze datasetu, počty prvků.
- [ ] **Výstup:** celé město při ~60 fps a načtení do ~5 s na běžném
      notebooku; naměřené hodnoty zapsat do [03 – Technologie](03-technologie.md).
      Dlaždice/LOD/DRACO jen pokud měření ukáže potřebu.

## Fáze 3 – Věrnost města: výšky budov a plošné vrstvy (4–6 dní)

**Cíl:** město vypadá jako Vlašim, ne jako obecná zástavba.

- [ ] Výšky budov z **DMP OK** (povrch − terén nad půdorysem, např. vysoký
      percentil); fallback `height` → `building:levels × 3 m` → odhad podle
      typu/plochy. V prototypu nemá žádná budova `height` a jen 125 z 245
      má `building:levels`, takže tento krok má největší vizuální přínos.
      (Starší DMP 1G se od 1. 1. 2027 neposkytuje.)
- [ ] Silnice, vodu a zeleň z OSM vykreslit **do textury terénu**
      (rastrová kompozice) – odpadne z-fighting a propadání do svahu.
      Přepínač „realistický (ortofoto) / stylizovaný“ režim.
- [ ] Materiály a barvy podle funkce budovy (bydlení, občanská vybavenost,
      průmysl).
- [ ] Volitelně detail ortofota ~20 cm/px jen pro centrum (~1 × 1 km).
- [ ] **Výstup:** ostroh se zámkem nad Blanicí, údolí Blanice, zámecký park
      a zástavba s věrohodnými výškami; ulice čitelné z ptačí perspektivy.

## Fáze 4 – Interaktivita a UI (4–6 dní)

**Cíl:** uživatel se v modelu orientuje a něco zjistí.

- [ ] Klik na budovu/dominantu → info panel (název, adresa, typ, zdroje).
- [ ] POI z OSM (obchody, služby) jako klikací značky s názvem a typem.
- [ ] Záložky s přeletem kamery: zámek Vlašim, Vlašimská brána,
      kostel sv. Jiljí, Husův sbor, KD Blaník, Žižkovo náměstí, nádraží.
- [ ] Vyhledávání adres (RÚIAN) a míst (názvy z OSM), teleport kamery.
- [ ] Kompas (podle azimutu severu z metadat), přepínač vrstev.
- [ ] **Výstup:** ovladatelný prohlížeč města s hledáním.

## Fáze 5 – Dominanty podle fotek (průběžně)

**Cíl:** známá místa jsou k poznání. Postup a kontrola jsou v
[05 – Modelování dominant](05-modelovani-dominant.md).

- [x] Parametrický formát `landmarks.json` (křídla, věže, doplňky), usazení
      v EPSG:5514, skrývání nahrazených OSM budov a testy půdorysu
      v `tests/test_landmarks.py`.
- [x] **Vlašimský zámek** (celý areál včetně zadního nádvoří a obou věží).
- [x] **Vlašimská brána**, **kostel sv. Jiljí**, **Husův sbor**.
- [x] **KD Blaník**, **Domov mládeže** (Husovo nám. 325), **poliklinika**
      (Husovo nám. 47), **Památník padlým** (Husovo nám. 472).
- [ ] Před dalšími modely rozdělit `src/layers/landmarks.ts`
      (~1 600 řádků) na moduly podle typu dílu (křídla, věže, doplňky).
- [ ] Další modely až s daty fáze 2 (dnes jsou všechny ve výřezu
      prototypu): vodojem, nádraží, případně železniční viadukt.
- [ ] Kritérium výběru: stavba rozpoznatelná z dálky nebo orientační bod.
      Běžné domy řeší obecné budovy (fáze 3), ne ruční modely.
- [ ] Každý nový model: záznam v `docs/zdroje-fotek.md` a test půdorysu.
- [ ] **Výstup:** dominanty viditelné a rozpoznatelné.

## Fáze 6 – Polish a release v1 (3–5 dní)

- [x] Nasazení na statický hosting (GitHub Pages, automaticky z `main`).
- [ ] Obrazovka „O projektu“ s úplnými atribucemi (OSM, ČÚZK, Commons).
- [ ] Den/noc s polohou slunce podle skutečného severu, stíny, mlha,
      výkonové profily.
- [ ] Optimalizace načítání (komprese, postupné načítání dlaždic,
      rozdělení JS balíku – dnes 557 kB, 146 kB gzip).
- [ ] README: aktualizace dat pro celé město.
- [ ] **Výstup:** veřejně dostupný odkaz, splněná Definition of Done.

## Fáze 7+ – Volitelná rozšíření (backlog)

- Režim „průvodce“ s trasami (historická procházka, cyklostezky).
- Počasí, roční období, podkladové mapové dlaždice.
- Hry/úkol: „najdi 10 obchodů“, fotokvíz podle Commons.
- Doplňkové vrstvy: KAD, POPIS, MHD spoje.
- Samostatné 3D silnice a mosty (šířka podle třídy).
- Střechy ze státního 3D modelu budov ZMVP (LoD2), bude-li dostupný.
- Přepnutí na CesiumJS pro plynulý globální povrch (pokud porostou nároky).

---

## Principy práce

1. **Malé kroky, vždy spustitelný výstup** – každá fáze končí něčím viditelným.
2. **Data odděleně od kódu** – surová data se nesahají do Gitu, zpracované
   versionovaně nebo generované skriptem.
3. **Licence na očích** – atribuce se řeší od začátku, ne na konci.
4. **Znovupoužitelné nástroje** – pipeline (fáze 2–3) má jít spustit znovu pro
   obnovení dat i pro jiné město.
5. **Nejdřív měřit, pak škálovat** – před zvětšením dat ověřit výkon
   (`renderer.info`, FPS, velikost dat) a výsledek zapsat.
