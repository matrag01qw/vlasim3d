# Zpracovaná data pro scénu

`prototype/` je výstup vertikálního prototypu fáze 1a:

- `metadata.json` – střed, EPSG:5514 počátek, zdroje a ověřovací stav,
- `buildings.geojson` – lokální OSM budovy včetně dostupných tagů výšky,
  barvy/materiálu budovy a střechy a tvaru střechy; chybějící barva střechy
  se odhaduje mediánem pixelů ortofota uvnitř půdorysu. Nízké budovy bez
  tagu tvaru dostávají stylizovanou sedlovou střechu, vyšší plochou.
  Fasáda používá `building:colour`, pokud je dostupná; jinak odvozuje méně
  sytý odstín z barvy střechy.
- `terrain.json` – pravidelná DMR 5G mřížka lokálních výšek,
- `orthophoto.jpg` – ortofoto reprojektované na výřez terénu.
