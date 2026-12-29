# Vlašim 3D

Interaktivní 3D model města **Vlašim** (střední Čechy) běžící v prohlížeči –
postavený na otevřených datech a tvořený cestou „vibe codingu“ (iterativní vývoj
s AI asistentem).

## Cíl

Vytvořit geograficky věrný, prozkoumatelný 3D model města: terén podle dat ČÚZK,
budovy a ulice z OpenStreetMap, klikací objekty s informacemi, vyhledávání adres
a ručně dotvořené dominanty (zámek Vlašim, kostel sv. Jiljí...) podle fotek
z Wikimedia Commons.

Podrobněji: [docs/01-cil.md](docs/01-cil.md), plán vývoje:
[docs/02-plan-vyvoje.md](docs/02-plan-vyvoje.md).

## Technologie

Plánovaně **three.js + Vite + TypeScript**, data zpracovávaná offline skripty
(Overpass API pro OSM, DMR 5G/ortofoto ČÚZK, zpracování přes GDAL/PDAL), dominanty jako glTF modely.
Rozbor voleb: [docs/03-technologie.md](docs/03-technologie.md).

## Data a licence

- **Budovy, ulice a obchody:** © přispěvatelé [OpenStreetMap](https://www.openstreetmap.org/copyright), licence **ODbL**
- **Výšky terénu, letecké snímky a adresy:** © [ČÚZK](https://www.cuzk.cz), licence **CC BY 4.0** (data jsou pro hru upravená)
- **Reference pro dotvoření známých budov:** fotky z [Wikimedia Commons](https://commons.wikimedia.org) (atribuce dle konkrétního souboru)

Podrobnosti ke zdrojům a jejich stažení: [docs/04-datove-zdroje.md](docs/04-datove-zdroje.md).

## Stav projektu

Aktuálně je dokončena fáze 0 (rozhodnutí o technologii: three.js + Vite +
TypeScript) a připravuje se prototyp 500 × 500 m kolem zámku (fáze 1a).
Datový pipeline teprve vznikne – postup je sledován v checklistech
v `docs/02-plan-vyvoje.md`.

## Struktura

```
docs/    dokumentace: cíl, plán, technologie, datové zdroje
```
