# Dokumentace projektu – 3D model Vlašimi

Interaktivní 3D model města Vlašim běžící v prohlížeči, postavený metodou
„vibe codingu“ z otevřených dat.

## Obsah

| Dokument | Popis |
|---|---|
| [01 – Cíl](01-cil.md) | Vize, rozsah, datové zdroje s licencemi, Definition of Done |
| [02 – Plán vývoje](02-plan-vyvoje.md) | Fáze 0–7+ s úkoly a výstupy, principy práce |
| [03 – Technologie](03-technologie.md) | Volba three.js + Vite + TS, alternativy, architektura |
| [04 – Datové zdroje](04-datove-zdroje.md) | Overpass/OSM, ČÚZK (DMR 5G/DMP OK, ortofoto, RÚIAN), Wikimedia Commons |
| [05 – Modelování dominant](05-modelovani-dominant.md) | Postup modelování dominant podle předloh, popis hotových modelů |

## Stav projektu

- **Hotovo:** fáze 0 a datový/rendererový řez fáze 1a pro oblast 500 × 500 m
  kolem zámku. Aplikace zobrazuje DMR 5G, OSM budovy a ortofoto ČÚZK;
  budovy mají odhadované výšky, barvy střech z ortofota a stylizované střechy.
  Z fáze 5 je hotových osm parametrických modelů dominant v okolí zámku
  a Husova náměstí. Aplikace se automaticky nasazuje na GitHub Pages.
- **Aktuální stav:** prototyp je spustitelný přes `npm run dev`.
  Postup stahování a zpracování dat popisuje [návod k nástrojům](../tools/README.md).
- **Omezení:** tvar střech a barvy fasád nejsou v OSM plošně dostupné.
  Známé nízké obytné budovy proto dostávají stylizovanou sedlovou střechu
  a fasáda méně sytý odstín barvy odhadnuté střechy; výšky jsou odhadované z OSM,
  nikoli z DMP OK. Pokrytí celého města, další vrstvy a UI ještě nejsou hotové.
  Veřejná verze zatím nemá v UI atribuci zdrojů.
- **Další krok:** fáze 1b (atribuce v UI, evidence předloh dominant), potom
  rozšíření na celé město (fáze 2) – viz [plán vývoje](02-plan-vyvoje.md).

## Krátká rekapitulace zdrojů a licencí

- Budovy, ulice a obchody: © přispěvatelé OpenStreetMap, licence ODbL
- Výšky terénu a ortofoto: © ČÚZK, licence CC BY 4.0
  (data jsou pro hru upravená)
- Dominanty jsou modelované podle fotografií; evidence použitých snímků
  a licencí zatím chybí a bude vedena v `docs/zdroje-fotek.md` (fáze 1b).
