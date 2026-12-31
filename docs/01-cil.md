# Cíl projektu: 3D model města Vlašimi

## Hlavní myšlenka

Vytvořit interaktivní 3D model města **Vlašim** (střední Čechy, okres Benešov) běžící
v webovém prohlížeči, a to cestou „vibe codingu“ – tedy rychlého iterativního vývoje
pomocí AI asistenta, kde se postupně skládají funkční celky z otevřených dat.

Cílem je model, který:

- **geograficky odpovídá realitě** – poloha budov, ulic, náměstí, parků i reliéfu
  terénu (Vlašim leží v mírně zvlněné krajině, městem protéká řeka Blanice,
  dominantou je gotický hrad přestavěný na zámek, stojící na ostrohu nad
  Blanicí u zámeckého parku),
- **visuálně působí jako město** – budovy mají reálné obrysy a odhadované výšky,
  terén má strukturu, silnice a chodníky jsou rozlišitelné,
- **obsahuje kontext** – popisky známých míst (zámek Vlašim, kostel sv. Jiljí,
  Žižkovo náměstí, železniční stanice...), vyhledávání adres a zobrazení obchodů
  a služeb z OpenStreetMap,
- **je hravý a prozkoumatelný** – volný let kamerou, teleport na vybraná místa,
  den/noc nebo jiné vizuální módy, později např. režim „průvodce městem“.

**Aktuální stav:** implementovaný prototyp fáze 1a pokrývá výřez 500 × 500 m
kolem zámku. Obsahuje DMR 5G, OSM budovy, ortofoto a osm ručně modelovaných
dominant; rozšíření na celé město a další funkce zůstávají cílem, nikoli
hotovou součástí prototypu.

## Datové zdroje a licence

| Data | Zdroj | Licence | Poznámka |
|---|---|---|---|
| Budovy, ulice, obchody, POI | © přispěvatelé OpenStreetMap | ODbL | primární zdroj geometrie; data jsou pro hru upravená |
| Terén a povrch (DMR 5G, DMP OK) | © ČÚZK | CC BY 4.0 | reliéf; z rozdílu povrchu a terénu i výšky budov |
| Letecké snímky | © ČÚZK (ortofotomapa) | CC BY 4.0 | textury terénu / střech, referenční podklad |
| Adresy | © ČÚZK (RÚIAN) | CC BY 4.0 | vyhledávání adres, štítky budov |
| Fotky známých budov | Wikimedia Commons | dle konkrétní licence (většinou CC BY-SA) | ruční dotvoření dominant podle fotek |

**Povinnosti plynoucí z licencí:**

- **ODbL (OSM):** v aplikaci i v repozitáři uvést atribuci
  „© přispěvatelé OpenStreetMap, licence ODbL“. Pokud s upravenými daty
  zveřejníme je jako databázi, musíme je zpřístupnit pod ODbL a zdokumentovat
  úpravy. Součásti aplikace postavené *nad* těmito daty (kód, UI) tím dotčeny
  nejsou.
- **CC BY 4.0 (ČÚZK):** uvést „© ČÚZK, licence CC BY 4.0“ a označit úpravy.
- **Wikimedia Commons:** u každé ručně modelované dominanty evidovat zdrojový
  snímek, autora a licenci (soubor `docs/zdroje-fotek.md` / metadata ve 3D modelech).
- Respektovat podmínky použití poskytovatelů (např. omezení frekvence stahování
  z Overpass API).

## Rozsah (scope)

### V rozsahu (pro první verzi modelu)

- extrakce a příprava dat pro město Vlašim a bezprostřední okolí (~5 × 5 km),
- terén z DMR 5G ČÚZK (fallback: Copernicus DEM GLO-30),
- budovy: obrysy z OSM (i multipolygon relace) + plánované výšky primárně
  z rozdílu DMP OK − DMR 5G. Prototyp fáze 1a zatím používá OSM `height` /
  `building:levels` nebo jednoduchý výchozí odhad a stylizované střechy,
- dopravní síť: třídy cest (dalnice/silnice/ulice/stezky), mosty, tunely základní,
- zeleně, vodstvo (Blanice, rybníky),
- POI obchodů a služeb jako interaktivní značky s informacemi z OSM,
- klíčové dominanty modelované ručně podle fotek z Wikimedia Commons:
  **hrad/zámek Vlašim** (gotický hrad z počátku 14. století postupně přestavěný
  na zámek – jeden objekt), **kostel sv. Jiljí**, případně další
  (vodojem, železniční viadukt, divadlo...),
- UI: navigace kamerou, hledání adresy/POI, info panel, atribuce licencí.

### Mimo rozsah (zatím)

- detailní fasádní textury všech budov,
- simulace dopravy, animované postavy,
- mobilní nativní aplikace,
- realtime streaming celého světa (jen lokální dataset Vlašimi).

## Definice hotového (Definition of Done pro release v1)

1. Model se načte v prohlížeči do ~5 s na běžném notebooku (bez GPU serveru).
2. Město je kompletně pokryté – terén + budovy + silnice v domluveném rozsahu.
3. Lze vyhledat adresu (např. „Zámek Vlašim“) a kamera na ni dolétne.
4. Známé dominanty jsou rozpoznatelné podle skutečných předloh.
5. Obchody/POI z OSM jsou klikatelné a zobrazují název a typ.
6. Atribuce OSM (ODbL), ČÚZK (CC BY 4.0) a Wikimedia Commons je viditelná v UI.
7. Repozitář obsahuje dokumentaci, jak data aktualizovat a model spustit.

## Související dokumenty

- [02 – Plán vývoje](02-plan-vyvoje.md)
- [03 – Technologie](03-technologie.md)
- [04 – Datové zdroje a jejich získání](04-datove-zdroje.md)
