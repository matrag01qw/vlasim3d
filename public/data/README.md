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
- `landmarks.json` – ručně sestavené dominanty v EPSG:5514; jejich díly
  (křídla a věže) se skládají parametricky a `hideBuildingIds` skryje
  nahrazené OSM budovy. Soubor slouží jako vzor pro další vlastní modely.

Výška zámeckých křídel je odhadnutá na přibližně 12 m včetně střechy,
věž je vyšší. Model je stylizovaný a jeho geometrie není přesným zaměřením
skutečné stavby.
