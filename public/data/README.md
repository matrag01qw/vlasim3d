# Zpracovaná data pro scénu

- `ATTRIBUTION.txt` – zdroje, licence a popis úprav dat (je veřejně dostupný
  i z aplikace),
- `landmarks.json` – ručně tvořené modely dominant (viz níže), sdílené všemi
  výřezy; pipeline je negeneruje ani nepřepisuje,
- `prototype/` – generovaný výstup vertikálního prototypu fáze 1a.

## `prototype/`


- `metadata.json` – střed, EPSG:5514 počátek, azimut zeměpisného severu
  v síti (`origin.gridNorthRotationDeg`), zdroje a ověřovací stav,
- `buildings.geojson` – lokální OSM budovy včetně dostupných tagů výšky,
  barvy/materiálu budovy a střechy a tvaru střechy; chybějící barva střechy
  se odhaduje mediánem pixelů ortofota uvnitř půdorysu. Nízké budovy bez
  tagu tvaru dostávají stylizovanou sedlovou střechu, vyšší plochou.
  Fasáda používá `building:colour`, pokud je dostupná; jinak odvozuje méně
  sytý odstín z barvy střechy.
- `terrain.json` – pravidelná DMR 5G mřížka lokálních výšek,
- `orthophoto.jpg` – ortofoto reprojektované na výřez terénu.

## `landmarks.json`

Ručně sestavené dominanty. Kotva je v EPSG:5514 a díly `components` (křídla
zadaná osou `from`/`to` a šířkou, volitelně s průjezdem `passage` na obou
čelech, polygonálním závěrem `apse` na konci `to` nebo stupňovitým štítem
`steppedGable`, barevnými pásy `trims`, portikem s balkonem `portico`, nápisem
`sign`, tenkými kvádry `slabs` (lizény, stříšky, kolektory), jedním zaobleným
nárožím `rounded`, vykonzolovaným patrem `elevated` a šambránami oken
`frameColor`/`frameWidth`; mnohoboké věže s patry a střechou `cone`, `bell`,
`pyramid` nebo `crenellated`, případně s lucernou, cibulkou
`capShape: "onion"`, dvěma makovicemi `finialSpacing` nebo jednotlivými dveřmi
a okny `openings`) jsou v metrech od kotvy jako [na východ, na sever].
Nahrazené OSM budovy (`hideBuildingIds`) se skryjí, aby se model neduplikoval.
Postup a kontrola jsou v
[05 – Modelování dominant](../../docs/05-modelovani-dominant.md), předlohy
v [zdrojích fotek](../../docs/zdroje-fotek.md).

Zámecká křídla mají odhadem 13–13,5 m k okapu (3 podlaží) a valbové střechy
se sklonem 45°, východní křídla 2 podlaží, vnější jižní křídlo zadního nádvoří
je jen přízemní (asi 4 m k okapu); hodinová věž má s bání a lucernou
zhruba 34 m nad nádvořím. Vlašimská brána (vstup do zámeckého parku) má
přízemí s průjezdem asi 6 m, patro do 10,5 m a čtyři věžičky s cimbuřím
zhruba 14 m. Kostel sv. Jiljí má loď s okapem asi 9 m a hřebenem 17 m,
nižší kněžiště a hranolovou věž s bání, lucernou a cibulkou kolem 30 m.
Husův sbor má loď s okapem asi 8 m a hřebenem 14 m a hodinovou věž se
špicí kolem 28 m. Kulturní dům Blaník má okap asi 8 m, hřeben 14 m, zadní
sál 16 m a nárožní věžičku se špicí kolem 18 m. Domov mládeže má okap asi
12 m a hřeben 17 m, poliklinika okap 8–9 m a hřeben asi 13 m. Památník
padlým (Husovo nám. 472) má okap asi 8,5 m, hřeben 11 m a věžičku s
makovicemi kolem 14 m. Výšky a barvy jsou odhady z referenčních fotografií,
nikoli zaměřené hodnoty.
