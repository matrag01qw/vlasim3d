# Plán vývoje

Plán je rozdělen do fází po sobě jdoucích iteracích. Každá fáze končí něčím,
co lze spustit a prohlížet v prohlížeči (princip „vibe codingu“ – malého,
viditelného pokroku).

---

## Fáze 0 – Rozhodnutí a příprava (1–2 dny)

**Cíl:** mít vybranou technologii, připravený repozitář a funkční „skořápku“.

- [x] Založit adresář `docs` a sepsat cíl + plán (tento dokument).
- [ ] Rozhodnout technologickou volbu (viz [03 – Technologie](03-technologie.md)):
      předvolba **three.js + Vite + TypeScript**.
- [ ] Inicializovat projekt: `npm create vite@latest vlasim-3d -- --template vanilla-ts`.
- [ ] Nastavit strukturu adresářů:
  ```
  /public/data/        # zpracovaná data (GeoJSON, dlaždice, modely)
  /src/                # aplikační kód
  /tools/              # skripty na stažení a zpracování dat
  /docs/               # dokumentace
  ```
- [ ] Git: `.gitignore` (node_modules, raw data), první commit.
- [ ] **Výstup:** prázdná scéna three.js s orbit kamerou a oblohou, spuštění
      `npm run dev` funguje.

## Fáze 1 – Datový pipeline: OpenStreetMap (3–5 dní)

**Cíl:** automatizovaně stáhnout a zpracovat data OSM pro Vlašim.

- [ ] Definovat bounding box / polygon města Vlašim (přes Nominatim / Overpass).
- [ ] Stažení přes **Overpass API** (`tools/fetch-osm.sh` nebo Node skript):
      budovy, cesty, vodstvo, zeleně, POI (obchody/sluzby).
- [ ] Zpracování do GeoJSONu (`tools/osm-to-geojson.*`), normalizace souřadnic
      na lokální ROS (střed = Žižkovo náměstí), generalizace.
- [ ] Odhady výšek budov: `height` → `levels × 3 m` → odhad podle typu/plochy.
- [ ] Uložení zpracované datasetu do `/public/data/vlasim.geojson` (+ verze, datum).
- [ ] **Výstup:** v konzoli viditelné počty prvků; data připravená k vykreslení.

## Fáze 2 – Terén (DMT) a ortofoto z ČÚZK (3–5 dní)

**Cíl:** reliéf krajiny odpovídající realitě.

- [ ] Zjistit dostupnost DMT/CHM a ortofota ČÚZK pro lokalitu (WMS/WFS služba,
      případně stažení dlaždic); fallback: Sentinel-2 DEM / Mapzen.
- [ ] Vygenerovat výškovou dlaždici (DEM) a převést na mesh terénu
      (`tools/dem-to-mesh.*`), event. heightmap texturu.
- [ ] Umístit terén do scény; barevně rozlišit vodu, zeleň, zástavbu.
- [ ] Volitelně: ortofoto jako texturová vrstva terénu (přepínač „realistický /
      stylizovaný“ režim).
- [ ] **Výstup:** brzy viditelný ostroh se zámkem nad Blanicí, údolí Blanice,
      zámecký park.

## Fáze 3 – Budovy a ulice ve 3D (4–6 dní)

**Cíl:** město vypadá jako město.

- [ ] Vytvořit 3D geometrii budov z obrysů + výšek (ExtrudeGeometry / instancované
      kvádry; šikmé střechy tam, kde `building:levels`/typ dovoluje).
- [ ] Materiály a barvy podle funkce budovy (bydlení, občanská vybavenost,
      průmysl, hrad/zámek).
- [ ] Vykreslit silnice a chodníky (šířka podle třídy, mosty, křižovatky).
- [ ] Výkon: sloučení do batches / instancing, LOD, dlaždicování větších oblastí.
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
