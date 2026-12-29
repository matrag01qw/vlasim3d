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

- **Aktuální fáze:** 0 – dokumentace a rozhodování (dokumenty `docs/` právě vytvořeny)
- **Další krok:** potvrdit technologickou volbu a inicializovat Vite + three.js skořápku
  (podle Fáze 0 v plánu vývoje)

## Krátká rekapitulace zdrojů a licencí

- Budovy, ulice a obchody: © přispěvatelé OpenStreetMap, licence ODbL
- Výšky terénu, letecké snímky a adresy: © ČÚZK, licence CC BY 4.0
  (data jsou pro hru upravená)
- Známější budovy dotvořeny podle fotek z Wikimedia Commons (evidence licencí
  bude vedena v `docs/zdroje-fotek.md`)
