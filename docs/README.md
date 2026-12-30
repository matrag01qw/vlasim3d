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

## Stav projektu

- **Hotovo:** fáze 0 a datový/rendererový řez fáze 1a pro oblast 500 × 500 m
  kolem zámku. Aplikace zobrazuje DMR 5G, OSM budovy a ortofoto ČÚZK;
  budovy mají odhadované výšky, barvy střech z ortofota a stylizované střechy.
- **Aktuální stav:** prototyp fáze 1a je spustitelný přes `npm run dev`.
  Postup stahování a zpracování dat popisuje [návod k nástrojům](../tools/README.md).
- **Omezení:** tvar střech a barvy fasád nejsou v OSM plošně dostupné.
  Známé nízké obytné budovy proto dostávají stylizovanou sedlovou střechu
  a fasáda méně sytý odstín barvy odhadnuté střechy; výšky jsou odhadované z OSM,
  nikoli z DMP OK. Pokrytí celého města, další vrstvy a UI ještě nejsou hotové.
- **Další krok:** ověřit a vylepšit vzhled prototypu a poté rozšířit datovou
  pipeline na celé město.

## Krátká rekapitulace zdrojů a licencí

- Budovy, ulice a obchody: © přispěvatelé OpenStreetMap, licence ODbL
- Výšky terénu a ortofoto: © ČÚZK, licence CC BY 4.0
  (data jsou pro hru upravená)
- Známější budovy se podle fotek z Wikimedia Commons teprve plánují;
  evidence použitých snímků a licencí bude vedena v `docs/zdroje-fotek.md`.
