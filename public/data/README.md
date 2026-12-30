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
- `landmarks.json` – ručně sestavené dominanty v EPSG:5514; `shell` převezme
  přesný půdorys vybrané OSM budovy a díly `components` (křídla a věže)
  popisují stylizovanou skladbu. Nahrazené budovy se skryjí, aby se model
  neduplikoval. Postup a kontrola jsou v
  [05 – Modelování dominant](../../docs/05-modelovani-dominant.md).

Výška zámeckých křídel je odhadnutá na přibližně 12–13 m včetně střechy,
hodinová věž dosahuje zhruba 21 m. Výšky jsou odhady z referenční fotografie,
nikoli zaměřené hodnoty.
