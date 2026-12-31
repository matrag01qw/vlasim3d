# Modelování dominant podle předlohy

Parametrický model má zachovat rozpoznatelnou **hmotovou a půdorysnou
skladbu** předlohy. Stylizace může zjednodušit materiály a detaily, nemá ale
nahrazovat skutečné rozmístění částí symetrickým nebo pravidelným modelem.

## Doporučený postup

Podklady každé dominanty zapsat do [zdrojů fotek](zdroje-fotek.md): soubor
nebo odkaz, autora a licenci. Používat snímky pod volnou licencí a vlastní
fotky.

1. Připravit vedle sebe ortofoto s vyznačenými OSM půdorysy a šikmou
   referenční fotografii. Vyznačený půdorys je kontrola polohy a tvaru;
   fotografie ukazuje výšku, střechy a věže. Ortofoto pro kontrolu stahovat
   z WMS ČÚZK přímo v `SRS=EPSG:5514` – snímek ve WGS84 je vůči půdorysům
   pootočený a zkreslený.
2. Začít půdorysnou skicou: rozdělit stavbu na jednotlivá křídla a věže,
   zapsat jejich polohu, délku, šířku a orientaci. Zachovat otevřená
   nádvoří, zalomení, rozdílné délky a případné oddělené části. Nedoplňovat
   chybějící strany jen proto, aby celek vypadal pravidelně. Areál často
   tvoří více OSM budov – všechny nahrazené uvést v `hideBuildingIds`.
3. Kotvu vztáhnout ke skutečnému půdorysu v EPSG:5514 (těžiště hlavní OSM
   budovy). Křídlo zadat osou `from`/`to` (metry od kotvy, [východ, sever])
   a šířkou; delší líce kreslit podle OSM obrysu, ne podle odhadu z fotky.
   Kruhové úseky obrysu (věže) proložit kružnicí a použít její střed a
   poloměr.
4. Teprve po ověření půdorysu nastavit odhadované výšky, barvy a jednoduché
   tvary střech podle fotografie. Odhady výšek označit v datové dokumentaci;
   nevydávat je za zaměřené hodnoty. Výšky vztahovat k terénu nádvoří
   (kotvě); části na svahu posunout `baseOffset`.
5. Na styku křídel nechat konec jednoho křídla zanořit do sousedního
   alespoň o přesah okapu (≈ 0,7 m) a nekreslit dvě stěny do stejné roviny.
   Valby se stejným sklonem se pak protnou v čistém nároží/úžlabí a nevzniká
   blikání (z-fighting).
6. Zkontrolovat nejprve pohled shora proti ortofotu a obrysům: polohu každého
   křídla, otevřenost nádvoří, nesymetrii a umístění věží. Potom ověřit
   šikmý pohled ze stejného směru, odkud je pořízena fotografie. Pokud
   nesedí silueta nebo půdorys, vrátit se k rozmístění komponent, ne
   přidávat detail.

Pro zámek Vlašim je tento postup použit v
`public/data/landmarks.json`: hlavní nádvoří obklopené třemi
třípodlažními křídly s rizalitem, zadní (jižní) nádvoří s pavilony uzavřené
přízemním vnějším křídlem, nižší východní křídlo
s vikýři, hodinová věž s bání a okrouhlá věž s kuželovou střechou. Test
`tests/test_landmarks.py` kontroluje kotvu, že každý díl stojí na
nahrazených OSM půdorysech a model je pokrývá, polohu obou věží a že
hodinová věž převyšuje střechy. Test nenahrazuje obrazovou kontrolu z bodu
6; předloha má přednost před estetickou symetrií modelu.

Stejně je zpracována **Vlašimská brána** (OSM `way/263664879`). Všechny
azimuty v tomto dokumentu i v `landmarks.json` jsou síťové (EPSG:5514,
odměřené z půdorysů); zeměpisný azimut je o 7,47° menší. Osa průjezdu
vede podle obrysu a cesty na ortofotu (azimut ≈ 114,5°), přízemí s lomeným
průjezdem, patro a čtyři okrouhlé věžičky s cimbuřím v rozích patra. Polohy
věžiček odpovídají jejich střechám na ortofotu po odečtení náklonu.

**Kostel sv. Jiljí** (OSM `way/263664142`): osa lodi má azimut ≈ 102,5°;
loď se sedlovou střechou a stupňovitým západním štítem, užší kněžiště
s polygonálním závěrem, čtyřboká věž na severovýchodě s bání a cibulkou,
předsíně, jižní přístavky a opěráky podle výstupků obrysu.

**Husův sbor** (OSM `way/263664706`): stylizovaný model s osou lodi
≈ 94°; na západě předsíň s terasou a oblé průčelí (`bay`), na bocích velká
oblouková okna (`windows`), na severu hodinová věž s jehlanovou střechou.
Výšky jsou odhadnuté z fotografií, nejde o zaměřené hodnoty.

**Kulturní dům Blaník** (OSM `way/263661151`, Komenského 22): žluté průčelí
do ulice se štítem, nápisem (`sign`) a sloupovým portikem s balkonem
(`portico`), šambrány (`frameColor`), sokl a římsy (`trims`), osmiboká
nárožní věžička, ustupující zelené severní křídlo a vyšší zadní sál.

**Domov mládeže**, Husovo nám. 325 (OSM `way/263660824`): třípodlažní
obdélník s valbovou střechou, 11 okenních os v červených svislých pásech,
kamenný sokl, vchod se stříškou a solární panel na střeše (`slabs`). Zadní
průčelí a jihovýchodní štít na fotografiích nejsou, jsou doplněné obdobně
podle viditelných stran.

**Poliklinika**, Husovo nám. 47 (OSM `way/263663237`): starší dvoupodlažní
dům s pilastry a obloukovým vchodem na západě a vyšší funkcionalistická část
s vykonzolovaným patrem (`elevated`), oblým nárožím (`rounded`), pásovými
okny a štítem na západním konci. Střechy vycházejí z ortofota ČÚZK; severní
průčelí na fotografiích není a je doplněné odhadem.

**Památník padlým**, Husovo nám. 472 (OSM `way/263661053`): dvě valbová
křídla do L, na jihovýchodním čele nápis (`sign`) a pamětní desky (`slabs`),
ve vnitřním koutě zaoblený portikus s terasou a schody (`rounded.steps`) a
osmiboká věžička se dveřmi na terasu, kulatými okénky (`openings`) a dvěma
makovicemi (`finialSpacing`). Okna na odvrácených stranách jsou doplněná
odhadem.
