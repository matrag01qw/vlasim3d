# Modelování dominant podle předlohy

Parametrický model má zachovat rozpoznatelnou **hmotovou a půdorysnou
skladbu** předlohy. Stylizace může zjednodušit materiály a detaily, nemá ale
nahrazovat skutečné rozmístění částí symetrickým nebo pravidelným modelem.

## Doporučený postup

1. Připravit vedle sebe ortofoto s vyznačenými OSM půdorysy a šikmou
   referenční fotografii. Vyznačený půdorys je kontrola polohy a tvaru;
   fotografie ukazuje výšku, střechy a věže.
2. Začít půdorysnou skicou: rozdělit stavbu na jednotlivá křídla a věže,
   zapsat jejich polohu, délku, šířku a orientaci. Zachovat otevřená
   nádvoří, zalomení, rozdílné délky a případné oddělené části. Nedoplňovat
   chybějící strany jen proto, aby celek vypadal pravidelně.
3. Kotvu a natočení vztáhnout ke skutečnému půdorysu v EPSG:5514. Pokud model
   nahrazuje OSM budovu, použít ji jako `shell.buildingId`: renderer z její
   geometrie vytvoří přesný základní plášť a potlačí duplicitní OSM extruzi.
   Křídla a věže v `components` pak definují stylizovanou nadzemní skladbu.
4. Teprve po ověření půdorysu nastavit odhadované výšky, barvy a jednoduché
   tvary střech podle fotografie. Odhady výšek označit v datové dokumentaci;
   nevydávat je za zaměřené hodnoty.
5. Zkontrolovat nejprve pohled shora proti ortofotu a obrysům: polohu každého
   křídla, otevřenost nádvoří, nesymetrii a umístění věží. Potom ověřit
   šikmý pohled proti fotografii. Pokud nesedí silueta nebo půdorys, vrátit
   se k rozmístění komponent, ne přidávat detail.

Pro zámek Vlašim je tento postup použit v
`public/data/prototype/landmarks.json`: čtyři nestejně dlouhá křídla, krátký
návratový trakt a dvě věže. Test `tests/test_landmarks.py` kontroluje kotvu,
to, že křídla odpovídají půdorysu OSM, a že věže leží v jeho obrysu. Test
nenahrazuje obrazovou kontrolu z bodu 5; předloha má přednost před estetickou
symetrií modelu.
