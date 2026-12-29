---
name: vraag-toevoegen
description: Een vraagsoort (generator) toevoegen of wijzigen in src/js/topics/ van wiskunde-fit: de stappen, de velden van een vraag, de veldhulpen in shared.js (F, RF, orFields, drawLine), valkuilen (traps), seed, v-controle, vingerafdrukken en de T-notatie. Gebruik bij elke wijziging aan een vraagsoort of generator.
---

De regels voor iedereen staan in AGENTS.md (Regels). Dit is de werkwijze voor een vraagsoort.

# Een vraag toevoegen

1. Schrijf in het juiste bestand in `src/js/topics/` een functie die een vraag teruggeeft. Bedenk eerst het antwoord en maak daar de vraag bij, zodat de getallen altijd mooi uitkomen. Haal al het toeval uit `ri`, `nz`, `pick`, `coin` en `shuffle` in `math.js`, nooit uit `Math.random`. Kies je opnieuw als de getallen niet mooi uitkomen, gebruik dan `until(maak, klopt)` uit `math.js` en schrijf geen eigen lus (`do … while`, `for (;;)`) of aanroep van de generator zelf. `maak` doet de keuzes van één ronde en geeft de uitkomst, en `klopt` bevat geen toeval. Zo kan het tellen van de verschillende vragen een afgekeurde keuze overslaan. Dan maakt dezelfde seed steeds dezelfde vraag, en `npm test` controleert dat. Faalt een vraag in de test, dan staat de link naar precies die vraag in de melding.
2. Zet de functie in de lijst `skills` onderaan het bestand, met het eerstvolgende vrije nummer: `[66, 'Naam van de vraagsoort', mijnFunctie]`.
   Is het extra stof voor wie meer wil, zoals de uitdagende route van het boek, zet er dan `'uitdaging'` achter: `[66, 'Naam', mijnFunctie, 'uitdaging']`. Zo'n uitdaging krijgt het label Uitdaging, telt niet mee voor de voortgang van het onderwerp en komt alleen als de leerling hem zelf kiest, met de chip, `?soort=` of het vinkje bij de paragraaf in het boek. Zet "Uitdaging" dus niet in de naam. Een onderwerp heeft altijd ook een gewone vraagsoort.
3. Zet hetzelfde nummer in `tests/vraagsoort-ids.js`: `66: 'mijnFunctie'`.
4. Draai `npm test`. De test vindt de nieuwe vraag vanzelf en zegt welk nummer vrij is.
5. Draai `npm run vragen-tellen`. Dat telt hoeveel verschillende vragen de nieuwe vraagsoort maakt en zet dat in `data/vragen-tellen.json`, voor de pagina Zo maken we de vragen. `npm test` faalt als een generator is veranderd en het tellen niet is bijgewerkt. Met nummers erachter telt het alleen die soorten, zoals `npm run vragen-tellen -- 66 67`. Stopt een vraagsoort, haal dan haar regel zelf uit `data/vragen-tellen.json` en `tests/vragen-tellen-stempels.json`.
6. Draai `node scripts/vingerafdrukken.js`. Dat bewaart een vingerafdruk van de vraag bij een paar vaste seeds in `tests/vingerafdrukken.json`. Doe dat ook als een vraagsoort stopt.

Een gedeelde link bevat alleen de vraagsoort en de seed. Geeft dezelfde seed later een andere vraag, dan ziet wie de link opent iets anders dan de leerling die hem deelde. Daarom faalt `npm test` als de getallen in de vraag of de antwoorden bij dezelfde seed veranderen. Andere woorden, een hint, een uitwerking of de opmaak van een figuur mogen gewoon. Het script werkt een veranderde vingerafdruk niet vanzelf bij. Moeten de getallen of antwoorden echt anders, geef de vraagsoort dan eerst een versie in de link. Die bestaat nog niet: bouw hem de eerste keer dat dit nodig is ([#60](https://github.com/angrymrt/wiskunde-fit/issues/60)). Werk daarna de vingerafdruk bij met het nummer erbij, zoals `node scripts/vingerafdrukken.js 17`.

Een eenvoudig voorbeeld:

```js
function s15value() {
  const a = pick([-3, 2, 4]);
  const b = nz(-9, 9);
  const x = nz(-8, 8);
  const y = a * x + b;
  return {
    q: T(`Gegeven is f(x) = ${lin(a, b)}. Bereken f(${x}).`),
    fields: [F(`f(${x}) =`, y)],
    hint: T(`Vul x = ${x} in.`),
    steps: [`f(${x}) = ${plug(a, x, b)} = ${y}`],
    v: () => a * x + b === y,
  };
}
```

## Velden van een vraag

| Veld       | Verplicht   | Betekenis                                                                                                                             |
| ---------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `q`        | ja          | De vraag als HTML, meestal gemaakt met `T(...)`                                                                                       |
| `fields`   | of `mc`     | Invoervelden, zie hieronder                                                                                                           |
| `mc`       | of `fields` | Meerkeuze, gemaakt met `MC([goed, fout, fout], 0)`; de keuzes worden geschud. Een keuze mag ook een figuur zijn, zie hieronder        |
| `hint`     | ja          | Tekst, wordt automatisch omgezet met `T`                                                                                              |
| `steps`    | ja          | De uitwerking: tekst voor `T`, of `H(html)` voor kant-en-klare HTML                                                                   |
| `v`        | aanbevolen  | Controlefunctie, moet `true` geven                                                                                                    |
| `fig`      | nee         | Figuur als SVG-tekst, uit `graph(...)` of `geo(...)`; `graph` tekent ook parabolen                                                    |
| `traps`    | nee         | Valkuilen met gerichte feedback: `[{ id: 'naam', f: (waarden) => boolean, m: 'bericht' }]`; de waarden staan in de ingevulde volgorde |
| `line`     | nee         | De lijn `{ a, b }` bij een tekenvraag: elk paar punten erop is goed                                                                   |
| `parabola` | nee         | De parabool `{ a, b, c }` bij een tekenvraag: de top precies, en elk ander punt erop is goed                                          |
| `compact`  | nee         | Smalle velden, voor een formule of punt op één regel                                                                                  |

Een figuur uit `graph(...)`, `geo(...)` of `angleFig(...)` maakt zelf een beschrijving voor een schermlezer, met de gemarkeerde punten, de lengtes, de rechte hoeken en de hoeken met boogjes. Zo is de vraag ook te maken als je de figuur niet ziet. Hebben de punten geen zichtbare naam, geef `geo` dan een eigen `desc`. `npm test` controleert dat alles wat in de figuur geschreven staat ook in de beschrijving staat.

`graph` tekent naast lijnen (`lines`) ook parabolen, met `curves: [{ abc: [a, b, c], name: 'f' }]` voor y = ax² + bx + c, met a niet 0. Net als bij een lijn is `c` de kleur (1, 2 of 3) en `at` de x waar de naam staat. Het werkt ook met `sketch: true`, `xs`, `ys`, `xn` en `yn`. De beschrijving noemt dal- of bergparabool, de top en de snijpunten met de assen die in beeld liggen. Bij een schets zegt die alleen waar ze liggen, zoals "De top ligt links van de y-as en onder de x-as", want getallen staan er niet in.

Een andere vloeiende kromme geef je als functie: `curves: [{ f: (x) => 12 / x, name: 'k' }]`, in de getallen van de assen (#104). Waar de functie geen getal geeft of buiten `yr` komt, stopt de kromme. De beschrijving zegt of hij stijgt, daalt of op en neer gaat, met de hoogste en laagste punten of de roosterpunten erbij. Bij `coords: false` staan die er niet in. Met `zeg` geef je een eigen zin. Begint `yr` boven 0, dan tekent `graph` een scheurlijn in de verticale as.

`intervalLijn({ xr, delen, dicht })` in `figures.js` tekent de oplossing van een ongelijkheid op een getallenlijn (#386): een streepje en een getal bij elk geheel getal van `xr`, en boven de lijn in kleur de stukken uit `delen`, zoals `[{ tot: -3 }, { van: 2 }]` voor x < −3 ∨ x > 2 en `[{ van: -1, tot: 4 }]` voor −1 < x < 4. Een grens krijgt een open bolletje, en een stuk zonder `van` of `tot` loopt met een pijl door. Met `dicht: true` zijn de bolletjes dicht, alleen als foute keuze bij meerkeuze. Gebruik hem in de uitwerking na `Uit de figuur volgt:`, met `H(...)`. Zie Ongelijkheden en grafieken.

Voor getallen en breuken staan er twee figuren in `getalfiguren.js` (niet in `figures.js`, want dat laadt bij elk eerste bezoek mee). De opties staan bij de functies. Een rechthoekige driehoek mag niet scherper zijn dan 8 tegen 1 tussen de rechthoekszijden (een hoek tussen ongeveer 7,2° en 82,8°): `goniTri` geeft anders een Error, want de figuur wordt dan te plat om te lezen. Een label bij een hoekboogje blijft altijd bij zijn eigen hoekpunt, ook als het bij een scherpe hoek (onder ongeveer 15°) een lijn raakt.

- `breukFig({ kind, n, on })`: een vorm in `n` gelijke delen, waarvan de delen in `on` gekleurd zijn (nummers vanaf 0, of een getal k voor de eerste k delen; ze hoeven niet naast elkaar te liggen). `kind` is `'cirkel'` (taartpunten, met de klok mee vanaf boven), `'vierkant'` of `'rechthoek'` in stroken (met `flat: true` onder elkaar), `'strook'`, of `'rooster'` met `rows` en `cols` in plaats van `n`. De beschrijving noemt welke delen gekleurd zijn met hun plek, maar niet hoeveel en nooit de breuk: de leerling telt zelf, net als wie de figuur ziet. Met `count: true` zegt ze alleen hoeveel delen gekleurd zijn, voor een figuur die geen vraag is.
- `getallenlijn({ xr, step, pts, arrows })`: een lijn van `xr[0]` tot `xr[1]` met een streepje per `step` (standaard 1) en de getallen eronder, met het minteken −. Punten zijn `{ x, label: 'A' }`, ook tussen twee streepjes; geef `t: '−2 1/2'` als de beschrijving het getal anders moet noemen. Pijlen boven de lijn zijn `{ from, to, t: '+4' }`, voor optellen en aftrekken; de eerste pijl staat het laagst. Met `coords: false` noemt de beschrijving geen getallen bij de punten en pijlen, alleen de volgorde en de richting, zoals bij `graph`. Standaard past de lijn op een telefoon; houd het bij hoogstens ongeveer 20 streepjes.

Voor goniometrie staan er figuren in `gonifiguren.js` (#360), ook niet in `figures.js`. Ze zijn op schaal, de namen en maten zoeken zelf een plek waar ze niets raken, en de beschrijving noemt alleen wat in de figuur staat. Een label dat leeg is, staat niet in de figuur en niet in de beschrijving: zo verklapt de figuur nooit wat gevraagd is. De opties staan bij de functies.

- `goniTri({ L, recht, maten, hoeken, stand, labels, boog })`: een rechthoekige driehoek met de rechte hoek bij `recht` (standaard de laatste letter van `L`). `maten` zijn twee zijden, of één zijde met een hoek in `hoeken`, alleen voor de vorm. `stand` 0-11 kiest de stand: de rechte hoek in elke hoek, gespiegeld, of met de schuine zijde horizontaal. Bijvoorbeeld `goniTri({ L: 'PQR', recht: 'Q', maten: { PR: 12.5, PQ: 7 }, stand: ri(0, 11), labels: { PR: '12,5 cm', QR: 'x' }, boog: { at: 'P', t: '34°' } })`.
- `gelijkbenigFig({ L, top, voet, basis, been, basishoek, stand, loodlijn, labels, boog })`: een gelijkbenige driehoek met de loodlijn uit de top, gestippeld of getrokken, en een streepje op de benen. Een deel van de tophoek is `{ at: 'C', p: 'A', q: 'D', t: 'x°' }`.
- `hoogteFig({ L, voet, hoeken, stand, hoogte, labels, boog })`: een driehoek met de hoogtelijn uit `L[2]`; met een stompe hoek bij de basis ligt het voetpunt op het gestippelde verlengde.
- `goniFig({ pts, lijnen, stippel, rechts, bogen, zijden, streepjes, desc })`: de figuur waar ze op bouwen, voor een eigen figuur zoals twee driehoeken achter elkaar.

Voor lengtes, omtrek, oppervlakte en inhoud staat er `maatFig` in `maatfiguren.js` (#453), ook niet in `figures.js`. Het tekent gekleurde veelhoeken op schaal, met gaten, stippellijnen, namen van delen (I, II) en een maat bij een zijde of aan een maatlijn, of op roosterpapier met `rooster: true`. De figuur is met de maten erbij hoogstens 230 px breed, zodat hij op een scherm van 320 px niet krimpt. Geef zelf een `desc`; `randZin(punten)` beschrijft de rand zijde voor zijde. Een punt `[x, y, r]` komt na een cirkelboog met straal r (tegen de klok in, of met de klok mee bij `r < 0`), en `cirkel(x, y, r)` geeft een hele cirkel (#454). `randPunten(p, n)` maakt van de bogen korte lijnstukken, zodat `v` een omtrek of oppervlakte zonder π kan nameten. Voegt een onderwerp een eigen vorm toe, laat `tests/maatfiguren.test.js` dan ook die vragen nakijken op maten die elkaar of een lijn raken.

Een keuze bij meerkeuze mag een figuur zijn, bijvoorbeeld om een schets te kiezen. De keuzes staan dan naast elkaar zolang ze passen, en de beschrijving van de figuur is de naam van de keuze voor een schermlezer. Geef de schets dus een `label` als `'Schets'` in plaats van de standaardtekst, maak de schetsen klein met `u: 16`, en zorg dat de beschrijvingen van de keuzes verschillen:

```js
const sketch = (abc) =>
  graph({ xr: [-4, 4], yr: [-4, 4], u: 16, sketch: true, curves: [{ abc }], label: 'Schets' });
return {
  q: T(`Welke schets hoort bij y = x^2 - 2?`),
  mc: MC([sketch([1, 0, -2]), sketch([-1, 0, 2]), sketch([1, 2, 0])], 0),
  // ...
};
```

Een valkuil bij zo'n vraag krijgt de SVG-tekst van de gekozen keuze. De vingerafdruk telt een figuur als keuze niet mee, net als de figuur van de vraag.

Een lopende proeftoets wordt als JSON in de browser bewaard. Alles wat nodig is om een vraag na te kijken moet dus gegevens zijn en geen functie. `npm test` controleert dat.

Elke valkuil heeft een `id` die de fout beschrijft, in kleine letters met streepjes, zoals `breuk-omgedraaid`. Die is uniek binnen de vraag. Dezelfde fout in een andere variant van de vraagsoort krijgt dezelfde `id`. Wijzig een `id` liever niet, want de site telt hoe vaak elke valkuil voorkomt, en een nieuwe naam begint weer bij nul.

De functie `f` krijgt de ingevulde getallen, en bij meerkeuze de tekst van de gekozen keuze. Als tweede argument krijgt hij wat de leerling typte, als tekst; dat is alleen nodig als de vorm telt, zoals 7/2 tegenover 3 1/2. De getallen staan in de volgorde waarin ze zijn ingevuld, ook bij een groep velden die zonder volgorde wordt nagekeken. Een valkuil bij zo'n groep kijkt dus zelf naar alle velden van de groep, bijvoorbeeld met `v.slice(0, 2).includes(...)`. Het goede antwoord mag nooit in een valkuil vallen, ook niet in één veld, want dan krijgt een leerling een melding over een veld dat goed is. `npm test` controleert dat, bij een groep voor elke volgorde van de goede antwoorden. `flipTrap` kijkt per veld en past dus niet bij een groep. Voor een omgedraaide verhouding is er `flipTrap(velden, { 0: fout getal })` in `topics/shared.js`.

Veldhulpen in `topics/shared.js`:

- `F(label, antwoord, achterLabel)` maakt een exact veld. Breuken uit `Q(...)` mogen als antwoord.
- `RF(label, antwoord, decimalen, achterLabel)` maakt een veld dat afronden alleen toestaat als het antwoord niet precies uitkomt. Zet `needRound(velden)` achter de vraag voor de zin "Rond af op ...". Alleen het goed afgeronde getal is goed, dus niet meer decimalen dan gevraagd. Zo'n vraag krijgt vanzelf de valkuilen `te-veel-decimalen` en `verkeerd-afgerond` (`roundTraps` in `answers.js`). Met 0 decimalen rond je af op gehelen, met −3 op duizendtallen en met −6 op miljoenen; de zin en de valkuilen noemen dat dan zo. Een leerling mag duizendtallen met een spatie typen, zoals 16 100.
- `SF(label, uitkomst, marge, achterLabel)` maakt een veld voor een schatting (#269): goed is elk getal dat hoogstens `marge` van de precieze uitkomst afligt. Noem in de uitwerking de schatting met ronde getallen, de uitkomst en de grenzen uit `schatGrenzen(uitkomst, marge)` in `answers.js`: die zijn naar binnen afgerond, zodat elk getal ertussen echt goed is. De uitslag van de proeftoets toont dezelfde grenzen. Zie Een uitkomst schatten in `rekenhulp-en-schatten.js`.
- `orFields([-2, 9])` maakt de velden voor `x = −2 ∨ x = 9`. De leerling mag de oplossingen in elke volgorde invullen. Met `orFields([a, b], { n: 2 })` rondt elk veld af zoals bij `RF`, en met `{ xn: 't' }` heet de onbekende `t`. Zet de oplossingen van klein naar groot: zo staan ze in de uitslag als de leerling niets invult.
- `{ sel: ['<', '>'], a: '<', pre: 'x' }` maakt een keuzelijst. Is meer dan één keuze goed, zet de andere dan in `ook`, zoals `{ sel: [...], a: '∠ASD', ook: ['∠DSA'] }` (#374). De uitslag toont `a`.
- `drawLine(a, b, punt1, punt2)` geeft alles voor een vraag waarin de leerling een lijn tekent: het rooster, de velden, het nakijken en de feedback. Elk paar punten op de lijn is goed. Tikken op het rooster vult dezelfde velden als typen, zodat de vraag ook zonder muis of scherm werkt. Gebruik in de uitwerking `lineTable(...)`: de methode tekent een lijn altijd via een tabel.
- `drawParabola([a, b, c], top, punt2, punt3, valkuilen)` doet hetzelfde voor een parabool y = ax² + bx + c. De leerling zet de top en nog twee punten in het rooster, en ziet de parabool door die drie punten. De top moet precies kloppen; elk ander punt op de parabool is goed, dus punt2 en punt3 zijn een voorbeeld. Zet de top en de voorbeeldpunten binnen het rooster (`inGrid`). Geef de valkuilen voor de top mee als laatste argument, zodat ze in de goede volgorde staan. Laat in de uitwerking de grafiek zien met `parabolaFig(...)`.

Welke Rekenhulp een vraag krijgt, zegt `rek` bij de vraag of bij het onderwerp (`rekNiveau` in `ui/question-form.js`): `'uitgebreid'` (standaard), `'simpel'`, `false` als het rekenen zelf de stof is, of voor goniometrie (#359) `'tan'`, `'sin'` of `'cos'` (die toets en zijn inverse, met √, x² en ANS) en `'goni'` (sin, cos en tan met 2nd voor de inverse, en ANS) als de leerling moet kiezen. Geef een vraag alleen de toetsen die hij nodig heeft.

Een veld met een breuk als antwoord kan `vorm` krijgen, dan telt ook hoe de leerling de breuk schrijft: `{ ...F('', Q(7, 2)), vorm: 'gemengd' }`. Met `vorm: 'vereenvoudigd'` moet de breuk zo ver mogelijk vereenvoudigd zijn: 7/2 en 3 1/2 zijn goed, 14/4, 1 2/4 en 2 3/2 niet, en een heel getal staat zonder breuk (4, niet 8/2 of 4/1). Met `'gemengd'` moeten bovendien de helen eruit (3 1/2), en met `'onecht'` binnen de breuk (7/2). Een kommagetal is dan altijd fout, ook 3,5 bij 7/2. De goede waarde in de verkeerde vorm is fout en krijgt vanzelf een valkuil (`vormTraps` in `answers.js`): `breuk-niet-vereenvoudigd`, `heel-getal-als-breuk`, `helen-niet-eruit`, `helen-niet-binnen-de-breuk`, `gemengd-getal-te-grote-breuk`, `nul-helen` of `kommagetal-bij-breuk`. Die vallen alleen als alle velden de goede waarde hebben. Zonder `vorm` is elke schrijfwijze van de goede waarde goed, zoals altijd.

Een veld voor een **uitdrukking** (#304) laat de leerling een herleid antwoord zelf typen, zoals `12a^3b^6`, `2a/(3c)`, `6√3` of `(3y + 4x)/(xy)`. Maak het met `UF(tekst ervoor, antwoord, opties)` uit `uitdrukking.js` en zet de vraag in `metUitdrukking(q)`. Dat bestand laadt alleen met de onderwerpen die het importeren, zoals `berekening.js`. Het antwoord schrijf je zoals een leerling het typt, en herleid zoals in het boek, anders geeft `UF` een fout. Het veld kijkt na of het antwoord als uitdrukking gelijk is aan het goede antwoord (in elke volgorde, exact, ook met breuken en wortels) en of het herleid is. Is het gelijk maar niet herleid, dan is het fout en zegt een valkuil wat er nog moet, zoals `nog-haakjes`, `gelijksoortige-termen`, `breuk-niet-vereenvoudigd` of `wortel-factor-te-klein` (de lijst staat in `NIET_HERLEID`). Een onechte breuk als getal is goed, net als een gemengd getal en een kommagetal: `7/3x`, `2 1/3x` en `2⅓x` zijn hetzelfde. `1x` en `x^1` zijn ook goed.

| Optie             | Betekenis                                                                                       |
| ----------------- | ----------------------------------------------------------------------------------------------- |
| `letters`         | De letters op de Rekenhulp, zoals `'xy'`. Standaard de letters in het antwoord.                 |
| `breuk: 'een'`    | Het antwoord moet één breuk zijn: `(3x + 2)/6` en niet `1/2x + 1/3`.                            |
| `breuk: 'ervoor'` | Een breuk met een getal als noemer staat vóór de letter: `1/8x` en niet `x/8`.                  |
| `wortelUitNoemer` | Met `true` mag er geen wortel in de noemer staan: `5/6√2` en niet `5/(3√2)`. Standaard mag het. |
| `links`           | De letter links van `=` bij een formule, zoals `y`. Die mag de leerling erbij typen.            |
| `topvorm`         | De naam van de functie, zoals `'g(x)'`, bij een formule als a(x − p)² + q. Zie hieronder.       |
| `exponent`        | De letter die als exponent mag, zoals `'t'`, bij een formule als b · g^t. Zie hieronder.        |
| `kort`            | Met `true` mag een term geen maalpunt en geen 1 voor de letter hebben: `3ab`, niet `3a · b`.    |

Zonder `product` of `links` is het veld een vak met meer regels (#319): de leerling mag tussenstappen schrijven, elk op een eigen regel of met `=` ertussen, en de laatste stap is het antwoord. Nakijken en valkuilen kijken alleen naar die laatste stap. Is het antwoord fout, dan zet `metUitdrukking` vóór de melding van de valkuil in welke stap het misging, en valt anders de valkuil `stap-fout`. Daar hoeft een generator niets voor te doen. Een letter met `=` aan het begin van een regel, zoals `y =`, is geen stap, als er nog iets achter komt.

Een veld met `links` is een **formule** (#336) en is één regel, geen vak met stappen. De berekening typt de leerling in het tabblad Stappen van de Rekenhulp, dat zo’n vraag wel heeft. Reken je er a of b uit met een vergelijking, geef de vraag dan ook `tussenstappen` (zie hieronder), met de onbekende a of b. Neem over zet daar `5x + 49` of `y = 5x + 49` in het veld, en niet `b = 49`.

Met `product: true` moet het antwoord een product van twee factoren zijn, zoals `(x + 2)(x − 9)` of `x(2x − 7)` (#337): elke factor is de letter zelf of iets van de eerste graad tussen haakjes, met hele getallen. Het veld is dan één regel. De volgorde maakt niet uit. Is het gelijk maar geen product, dan valt de valkuil `geen-product` of `andere-factoren`. Voor een valkuil op de getallen geeft `factorGetallen(tekst, letter)` de p en q van `(x + p)(x + q)`. Zo'n vraag houdt het tabblad Stappen, en met `stappenKnop: true` staat de knop Typ je tussenstappen onder het veld, zonder dat de site de regels nakijkt.

Met `topvorm: 'g(x)'` (samen met `links: 'y'`) moet het antwoord een formule als a(x − p)² + q zijn, zoals `2(x + 3)^2 - 5` (#339): een getal keer één kwadraat, x vooraan tussen de haakjes en hoogstens één getal erachter. De leerling mag `y =` of `g(x) =` erbij typen. Is het gelijk maar niet in die vorm, dan valt een valkuil uit `NIET_TOPVORM`, zoals `uitgeschreven` of `q-niet-samen`, of een uit `NIET_HERLEID`, zoals `plus-en-min`. Voor een valkuil op de getallen geeft `topGetallen(tekst)` de p en q. Schrijf een half in het antwoord als `1/2`, niet als `{1/2}`, zoals `vertexForm` doet.

Met `exponent: 't'` (samen met `links: 'N'` en `letters: 't'`) is het antwoord een formule als b · g^t, zoals `40 · 1,5^t` (#104). Alleen dan leest het veld een letter na `^`. Goed zijn b · g^t en g^t · b, met b en g elk als één getal. Zo'n veld kent geen valkuil met `als`: `groeiGetallen(tekst)` geeft de getallen `b` en `g`, of `fout` met een reden uit `NIET_GROEI`. In `exponentiele-groei.js` zet `formuleVraag` dat allemaal klaar, met valkuilen die de getallen b en g krijgen.

Een valkuil bij een uitdrukking geef je een foute uitdrukking in `als` in plaats van een `f`. Hij valt als het antwoord daaraan gelijk is, in elke volgorde en schrijfwijze. `als` mag ook een lijst zijn, en `veld` is het nummer van het veld (standaard het eerste met een uitdrukking). `metUitdrukking` maakt er een gewone valkuil van; `npm test` faalt als een valkuil geen `f` heeft.

```js
import { UF, U, metUitdrukking, invullen } from '../uitdrukking.js';

function s240product() {
  // Vanaf 3 is p + q nooit p · q, en e + f nooit e · f: dan is een valkuil nooit het goede antwoord.
  const [p, q] = [ri(3, 5), ri(2, 5)];
  const [e, f] = [ri(3, 6), ri(2, 6)];
  const antwoord = `${p * q}a^${e + f}`;
  return metUitdrukking({
    q: T(`Herleid ${p}a^${e} * ${q}a^${f}.`),
    fields: [UF('', antwoord)],
    traps: [
      { id: 'exponenten-keer', als: `${p * q}a^${e * f}`, m: 'Bij keer tel je de exponenten op.' },
      { id: 'getallen-opgeteld', als: `${p + q}a^${e + f}`, m: 'De getallen doe je keer.' },
    ],
    hint: 'Doe de getallen keer en tel de exponenten op.',
    steps: [H(U(`${p}a^${e} · ${q}a^${f} = ${p * q}a^${e + f}`))],
    // Vul a = 2 in, in de opgave en in het antwoord: zo rekent v anders dan de generator.
    v: () => invullen(`${p}a^${e} · ${q}a^${f}`, { a: 2 }) === invullen(antwoord, { a: 2 }),
  });
}
```

Geef `v` met `invullen(tekst, { a: 2 })` uit `uitdrukking.js` een getal voor elke letter (een heel getal), in de opgave en in het antwoord, en vergelijk. Zonder wortel is dat precies. Een valkuil met `als` mag het goede antwoord niet zijn: kies de getallen zo dat hij altijd anders is, zoals hierboven. `U(tekst)` zet een uitdrukking om naar HTML, voor de uitwerking met `H(...)`. Een rij met `=` zet elk deel apart, zoals hierboven. `T` kan dat niet, want `a^3b^6` wordt daar één macht `3b`. Tekst eromheen zet je er zelf bij, zoals `H(`${T('Dus')} ${U('12a^7')}`)`, want voor `U` is een woord een product van letters. Zo leest het veld wat de leerling typt:

- Letters, haakjes en wortels achter elkaar zijn keer: `12a^3b^6`, `2(x + 3)`, `3√2`. Een getal staat vooraan, `a2` is niet te lezen.
- Een breuk van twee hele getallen zonder spatie rond de streep is één getal: `2/3a` is ⅔a en `7/3x` is 7/3 · x. Een gemengd getal is `2 1/3`. Wat achter een andere `/` of `:` staat, hoort helemaal bij de noemer: `2a/3c` is 2a/(3c). Voor 1/(3x) zijn haakjes nodig, want `1/3x` is ⅓x. Onder het veld ziet de leerling hoe de site het leest, en `metUitdrukking` zet zelf de valkuil `breuk-voor-letter`, die valt als `1/3x` fout is maar 1/(3x) goed zou zijn.
- `^` met een heel getal tot 40, ook `²` en `³`. `√` met een getal of iets tussen haakjes, zonder letters, ook getypt als `wortel` of `sqrt`. Hoofdletters worden kleine letters. Keer als `*`, `·` of `×`, delen als `/` of `:`, en de min ook als `−`.

Lost de leerling zelf een vergelijking op of herleidt hij er een, geef de vraag dan een vak voor **tussenstappen** (#393): `tussenstappen: TS([[a, b, c]])` met `TS` uit `tussenstappen.js`. Daarin staat de vergelijking uit de vraag als ax² + bx + c = 0, dus links min rechts, met a = 0 bij een lineaire vergelijking. Een vergelijking met alleen x³ en een getal geef je als `TS([[a, 0, 0, d]])` voor ax³ + d = 0 (#104); dan leest de site ook een derdemachtswortel, zoals `x = ∛-10`, en heeft het tabblad een toets ∛. Een derdegraadsvergelijking met ook x² of x kan niet. Heeft de vraag meer vergelijkingen, zoals f(x) = 0 en f(x) = g(x), geef ze dan allemaal; met `TS([...], 't')` heet de onbekende t. Bij een ongelijkheid geef je de bijbehorende vergelijking. Het vak staat in het tabblad Stappen van de Rekenhulp (de vraag moet dus een Rekenhulp hebben, geen `rek: false`), is niet verplicht en telt niet mee. Dat tabblad heeft elke vraag met een Rekenhulp als vak voor tussenstappen (#32), behalve een vraag met een veld voor een uitdrukking; met `tussenstappen` kijkt de site de regels ook na en staat er onder de velden een knop Typ je tussenstappen. Neem over zet de laatste regel letterlijk in de velden waarvan de tekst ervoor eindigt op de naam en `=`, zoals `pre: '∨ x ='` of `pre: 'f(x) = g(x) geeft x ='` (`stapNaam` in `ui/question-form.js`). Geef een veld voor de onbekende dus zo'n `pre`, zoals `orFields` doet; een veld zonder, zoals een coördinaat, vult Neem over niet. Is het antwoord fout, dan zet de site vóór de feedback in welke regel het misging: de eerste regel met een oplossing die niet bij de vraag hoort. Een regel die de site niet zeker kan beoordelen, zoals `D = 25`, rekent hij nooit fout. `tests/tussenstappen.test.js` kijkt na dat geen regel van de uitwerking en niet de goede oplossingen fout heten; zet een nieuwe vraagsoort met het vak in `MET_VAK` daar.

Een veld kan ook `label` krijgen, de naam voor een schermlezer als de tekst ernaast niet genoeg zegt, en `br: true` om op een nieuwe regel te beginnen. Velden met dezelfde `grp`, zoals `grp: 'x'`, vormen een groep die zonder volgorde wordt nagekeken: elk ingevuld getal mag bij een antwoord van de groep horen dat nog niet is gebruikt. Twee keer hetzelfde getal is dus één goed veld en één fout veld, tenzij de antwoorden ook gelijk zijn. Een groep heeft 2 tot 4 velden met getallen, en kan niet bij een keuzelijst of tekenvraag. In de uitslag staat bij een fout veld het antwoord dat nog over is (`matchFields` in `answers.js`). Meestal is `orFields` genoeg.

## T-notatie

`T(tekst)` uit `typeset.js` zet gewone tekst om naar wiskundezetting. Geef het geen HTML.

| Je schrijft                  | Resultaat                                                  |
| ---------------------------- | ---------------------------------------------------------- |
| `y = ax + b`                 | Losse letters, `ax`, `bx` en hoofdletters als `AB` cursief |
| `{3/4}`                      | Breuk                                                      |
| `{1 1/2}`                    | Gemengd getal                                              |
| `{DE/AB}`                    | Breuk met letters                                          |
| `8*-4`                       | `8·−4`, met een korte negatieve min                        |
| `√45`, `∛20`, `∛-8`, `∛x`    | Wortel en derdemachtswortel, met een streep                |
| `∛[{27/8}]`, `√[16 + 9]`     | Een wortel over een breuk of over meer dan één getal       |
| `AC^2`, `rc_k`               | Superscript en subscript                                   |
| `x-as`, `F-hoeken`, `0-punt` | Koppelteken blijft staan, geen minteken                    |

Een min zonder spatie direct voor een getal, breuk `{...}` of letter, aan het begin of na een spatie, rekenteken of `(`, is een negatieve min: `8 - -3`, `4 * -2`, `-x^2`, `(-3)^2`, `{-2 1/3}`. Een negatieve breuk schrijf je als `-{3/4}`, met de min vóór de breuk; `fr` doet dat ook. `{-3/4}` zet de min in de teller, alleen voor als dat de bedoeling is. Die is korter, zoals in het boek (klasse `nmin` in `styles.css`). Een aftrekmin schrijf je met spaties eromheen, `a - b`. Beide worden het teken −, zodat een schermlezer "min" zegt.

Een term met uitleg in een popup schrijf je als `{{id|woord}}`, met het `id` uit `woorden.js`. Schrijf `{{=id|woord}}` op de plek waar de term wordt uitgelegd, in het onderwerp dat bij `onderwerp` staat. Op de pagina van dat onderwerp krijgt de term geen popup, want de lijst "Woorden in dit onderwerp" onder de uitleg legt hem uit. Op andere pagina's en bij het oefenen krijgt hij wel een popup, met "Meer uitleg" naar die lijst. Een term is nooit zichtbaar in de proeftoets.

Let op: een losse letter wordt altijd als variabele gezet, dus schrijf `meter` in plaats van `m`. Bij een andere letter dan x, zoals `a` gevolgd door `s`, zet je `​` ertussen. Anders wordt het het woord "as".

Handige hulpen uit `math.js` zijn `lin(a, b, 'x')` voor een nette formule zonder `+ -3`, `fr(q)` voor een breuk in T-notatie, `d(x)` voor een getal met komma en `ap(x)` voor `= 3,5` of `≈ 3,5`.
