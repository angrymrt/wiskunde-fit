# Sitemap: de informatiearchitectuur van de site

Dit bestand wordt gemaakt door `scripts/sitemap-md.js` uit `src/js/routes.js` en `src/js/pages.js`. Wijzig het niet met de hand: draai `node scripts/sitemap-md.js`. `npm test` faalt als het niet meer klopt.

211 adressen in totaal, waarvan 123 vooraf gebouwd en in `sitemap.xml`. De rest is een schil met `noindex`.

## De adresboom

```mermaid
flowchart LR
  home["<b>Home</b><br/>/"]
  kies["<b>Kies uit je boek</b><br/>/methode-indeling"]
  mapping["<b>Methode-indeling</b><br/>/methode-indeling/‹methode-indeling›"]
  hoofdstuk["<b>Hoofdstuk</b><br/>/methode-indeling/‹methode-indeling›/hoofdstuk-‹n›"]
  domain["<b>Domein (7)</b><br/>/‹domein›"]
  topic["<b>Onderwerp, uitleg (83)</b><br/>/‹onderwerp›"]
  topicoefen["<b>Onderwerp, oefenen</b><br/>/‹onderwerp›/oefenen"]
  stof["<b>Mijn stof</b><br/>/mijn-stof"]
  stofoefen["<b>Mijn stof, oefenen</b><br/>/mijn-stof/oefenen"]
  toets["<b>Proeftoets</b><br/>/proeftoets"]
  toetsres["<b>Uitslag</b><br/>/proeftoets/uitslag"]
  toetsklaar["<b>Ingeleverd</b><br/>/proeftoets/klaar"]
  info["<b>Informatie</b><br/>/over<br/>/privacy<br/>/contact<br/>/cijfers<br/>/zo-maken-we-vragen"]
  home --> domain --> topic --> topicoefen
  stof --> kies --> mapping --> hoofdstuk
  home --> stof --> stofoefen
  home --> toets --> toetsres --> toetsklaar
  home --> info
```

In elk blokje staat de soort pagina dik en daaronder het adres. De pijlen volgen de weg die een bezoeker meestal loopt, niet het adres: een onderwerp staat direct onder `/` (het adres bevat geen domein). De domeinen met al hun onderwerpen staan onderaan. Elk onderwerp heeft twee adressen: de uitleg (`/<onderwerp>`) en het oefenscherm (`/<onderwerp>/oefenen`).

## Soorten pagina

| Soort | Adres | Aantal | In sitemap.xml | Scherm |
| --- | --- | --- | --- | --- |
| Home | `/` | 1 | ja | ui/home.js |
| Domein | `/<domein>` | 7 | ja | ui/home.js |
| Onderwerp, met uitleg | `/<onderwerp>` | 83 | ja | ui/topic.js |
| Onderwerp, oefenen | `/<onderwerp>/oefenen` | 83 | nee, noindex | ui/topic.js, ui/question-form.js |
| Kies uit je boek | `/methode-indeling` | 1 | ja | ui/stof.js |
| Methode-indeling | `/methode-indeling/<methode-indeling>` | 4 | ja | ui/stof.js |
| Hoofdstuk | `/methode-indeling/<methode-indeling>/hoofdstuk-<n>` | 22 | ja | ui/stof.js |
| Mijn stof | `/mijn-stof, /mijn-stof/oefenen` | 2 | nee, noindex | ui/stof.js |
| Proeftoets | `/proeftoets, /proeftoets/uitslag, /proeftoets/klaar` | 3 | nee, noindex | ui/exam.js |
| Informatie | `/over, /privacy, /contact, /cijfers, /zo-maken-we-vragen` | 5 | ja | ui/layout.js, ui/cijfers.js, ui/vragen.js |
| Pagina niet gevonden | `(elk ander adres)` | 1 | nee, noindex | ui/layout.js |

Hoofdmenu: Home (/), Mijn stof (/mijn-stof), Proeftoets (/proeftoets). Per menupunt:

- Menu home: 174 pagina’s
- Menu stof: 29 pagina’s
- Zonder menupunt: 5 pagina’s
- Menu toets: 3 pagina’s

## Doorklikken

Drie diagrammen met dezelfde blokjes. Een pijl betekent dat het ene scherm naar het andere linkt. Het oefenscherm van een onderwerp is `/<onderwerp>/oefenen`.

### Navigatie, zodra je stof koos

De gewone toestand. Links op de pagina zelf: kaarten, lijsten en knoppen. Niet getekend: het hoofdmenu (Home, Mijn stof, Proeftoets) en de voet (over, privacy, contact, cijfers, zo-maken-we-vragen) staan op elke pagina. Dit staat met de hand in `DOORKLIKKEN` in het script. De ruit "Boek gekozen?" is `bookPath()` in `stof.js`: de knop "Kies uit je boek" gaat naar de lijst met boeken, of direct naar je methode-indeling als je al een boek koos.

```mermaid
flowchart LR
  home["<b>Home</b><br/>/"]
  domain["<b>Domein</b><br/>/‹domein›"]
  topic["<b>Onderwerp, uitleg</b><br/>/‹onderwerp›"]
  topicoefen["<b>Onderwerp, oefenen</b><br/>/‹onderwerp›/oefenen"]
  kies["<b>Kies uit je boek</b><br/>/methode-indeling"]
  mapping["<b>Methode-indeling</b><br/>/methode-indeling/‹methode-indeling›"]
  hoofdstuk["<b>Hoofdstuk</b><br/>/methode-indeling/‹methode-indeling›/hoofdstuk-‹n›"]
  stof["<b>Mijn stof</b><br/>/mijn-stof"]
  stofoefen["<b>Mijn stof, oefenen</b><br/>/mijn-stof/oefenen"]
  toets["<b>Proeftoets</b><br/>/proeftoets"]
  toetsres["<b>Uitslag</b><br/>/proeftoets/uitslag"]
  boek{"<b>Boek gekozen?</b>"}
  home -->|kaarten per domein| domain
  domain -->|lijst met onderwerpen| topic
  home -->|lijst met onderwerpen| topic
  topic -->|voorkennis en vervolg| topic
  topic -->|knop Oefenen| topicoefen
  topic -->|Dit onderwerp wordt behandeld in| hoofdstuk
  topic -->|Dit onderwerp wordt behandeld in| mapping
  kies -->|lijst met boeken| mapping
  home -->|Verder met mijn stof| stof
  toets -->|Wijzig mijn stof| stof
  stof -->|knop Kies uit je boek| boek
  mapping -->|Hoofdstuk details| hoofdstuk
  hoofdstuk -->|onderwerp per paragraaf| topic
  hoofdstuk -->|knop Zet in Mijn stof en oefen| stof
  hoofdstuk -->|vorig en volgend hoofdstuk| hoofdstuk
  stof -->|gekozen stof| topic
  stof -->|knop Oefenen| stofoefen
  toets -->|inleveren| toetsres
  toetsres -->|oefen wat je miste| topicoefen
  boek -->|nee| kies
  boek -->|ja| mapping
```

### Navigatie, zolang je nog geen stof koos

Alleen wat er in deze toestand bij komt. De andere links zijn zoals hierboven. Een gestippelde, doorgestreepte pijl is een link die dan juist weg is: "Verder met mijn stof" op Home en "Wijzig mijn stof" op Proeftoets. Mijn stof toont ook geen gekozen stof.

```mermaid
flowchart LR
  home["<b>Home</b><br/>/"]
  kies["<b>Kies uit je boek</b><br/>/methode-indeling"]
  mapping["<b>Methode-indeling</b><br/>/methode-indeling/‹methode-indeling›"]
  stof["<b>Mijn stof</b><br/>/mijn-stof"]
  toets["<b>Proeftoets</b><br/>/proeftoets"]
  boek{"<b>Boek gekozen?</b>"}
  home -->|knop Oefen voor je toets: kies uit je boek| boek
  home -.->|<s>Verder met mijn stof</s>| stof
  toets -->|knop Kies uit je boek| boek
  toets -->|knop Kies op onderwerp| stof
  toets -.->|<s>Wijzig mijn stof</s>| stof
  boek -->|nee| kies
  boek -->|ja| mapping
```

### Kruimelpad

Het kruimelpad boven de kop: elk scherm linkt naar het scherm erboven. Dit komt uit `crumbsFor`.

```mermaid
flowchart LR
  home["<b>Home</b><br/>/"]
  domain["<b>Domein</b><br/>/‹domein›"]
  topic["<b>Onderwerp, uitleg</b><br/>/‹onderwerp›"]
  topicoefen["<b>Onderwerp, oefenen</b><br/>/‹onderwerp›/oefenen"]
  kies["<b>Kies uit je boek</b><br/>/methode-indeling"]
  mapping["<b>Methode-indeling</b><br/>/methode-indeling/‹methode-indeling›"]
  hoofdstuk["<b>Hoofdstuk</b><br/>/methode-indeling/‹methode-indeling›/hoofdstuk-‹n›"]
  stof["<b>Mijn stof</b><br/>/mijn-stof"]
  stofoefen["<b>Mijn stof, oefenen</b><br/>/mijn-stof/oefenen"]
  toets["<b>Proeftoets</b><br/>/proeftoets"]
  toetsres["<b>Uitslag</b><br/>/proeftoets/uitslag"]
  toetsklaar["<b>Ingeleverd</b><br/>/proeftoets/klaar"]
  domain --> home
  topic --> domain
  topicoefen --> topic
  kies --> stof
  mapping --> kies
  hoofdstuk --> mapping
  stof --> home
  stofoefen --> stof
  toets --> home
  toetsres --> toets
  toetsklaar --> toets
```

## Gepland

Er staat nu niets gepland.

## Domeinen en onderwerpen

Per domein de onderwerpen in de volgorde van de site, met het adres van de uitleg. Het oefenscherm is steeds dat adres met `/oefenen` erachter.

### Getallen en rekenen (`/getallen-en-rekenen`, 11 onderwerpen)

- Rekenvolgorde: `/rekenvolgorde`
- Breuken: `/breuken`
- Rekenen met breuken: `/rekenen-met-breuken`
- Negatieve getallen: `/negatieve-getallen`
- Vermenigvuldigen en delen met negatieve getallen: `/vermenigvuldigen-en-delen-met-negatieve-getallen`
- Negatieve breuken: `/negatieve-breuken`
- Decimale getallen: `/decimale-getallen`
- Afronden: `/afronden`
- Rekenhulp en schatten: `/rekenhulp-en-schatten`
- Rekenen in situaties: `/rekenen-in-situaties`
- Kwadraten en wortels: `/kwadraten-en-wortels`

### Verhoudingen en procenten (`/verhoudingen-en-procenten`, 4 onderwerpen)

- Procentuele verandering: `/procentuele-verandering`
- Rekenen met procenten: `/rekenen-met-procenten`
- Percentages berekenen: `/percentages-berekenen`
- Evenredig en omgekeerd evenredig: `/evenredig-en-omgekeerd-evenredig`

### Rekenen met letters (`/rekenen-met-letters`, 8 onderwerpen)

- Producten en gelijke termen: `/producten-en-gelijke-termen`
- Optellen en aftrekken met letters: `/optellen-en-aftrekken-met-letters`
- Ontbinden in factoren: `/ontbinden-in-factoren`
- Haakjes wegwerken: `/haakjes-wegwerken`
- Herleiden: `/herleiden`
- Machten herleiden: `/machten-herleiden`
- Breuken met letters: `/breuken-met-letters`
- Wortels herleiden: `/wortels-herleiden`

### Formules en grafieken (`/formules-en-grafieken`, 19 onderwerpen)

- Coördinaten en assenstelsels: `/coordinaten-en-assenstelsels`
- Grafieken lezen en tekenen: `/grafieken-lezen-en-tekenen`
- Globale grafieken: `/globale-grafieken`
- Woordformules: `/woordformules`
- Formules met letters: `/formules-met-letters`
- Grafiek bij een formule: `/grafiek-bij-een-formule`
- Kwadratische formules: `/kwadratische-formules`
- Parabolen tekenen en aflezen: `/parabolen-tekenen-en-aflezen`
- Rekenen met een formule: `/rekenen-met-een-formule`
- Lineaire grafieken tekenen: `/lineaire-grafieken-tekenen`
- Lineaire formule opstellen: `/lineaire-formule-opstellen`
- Snijpunten van lijnen: `/snijpunten-van-lijnen`
- Kwadratische functies: `/kwadratische-functies`
- Top en snijpunten van een parabool: `/top-en-snijpunten-van-een-parabool`
- Snijpunten van een parabool en een lijn: `/snijpunten-van-een-parabool-en-een-lijn`
- Parabolen verschuiven: `/parabolen-verschuiven`
- Exponentiële groei: `/exponentiele-groei`
- Periodieke verbanden: `/periodieke-verbanden`
- Machtsverbanden: `/machtsverbanden`

### Vergelijkingen en ongelijkheden (`/vergelijkingen-en-ongelijkheden`, 8 onderwerpen)

- Lineaire vergelijkingen: `/lineaire-vergelijkingen`
- Lineaire ongelijkheden: `/lineaire-ongelijkheden`
- Vergelijkingen met twee variabelen: `/vergelijkingen-met-twee-variabelen`
- Kwadratische vergelijkingen: `/kwadratische-vergelijkingen`
- De abc-formule: `/de-abc-formule`
- De handigste manier: `/de-handigste-manier`
- Ongelijkheden en grafieken: `/ongelijkheden-en-grafieken`
- Kwadratische ongelijkheden: `/kwadratische-ongelijkheden`

### Meetkunde (`/meetkunde`, 30 onderwerpen)

- Ruimtefiguren herkennen: `/ruimtefiguren-herkennen`
- Vierkant en rechthoek: `/vierkant-en-rechthoek`
- Kubus en balk: `/kubus-en-balk`
- Blokjes tellen: `/blokjes-tellen`
- Cirkel: `/cirkel`
- Veelhoeken en diagonalen: `/veelhoeken-en-diagonalen`
- Prisma: `/prisma`
- Piramide: `/piramide`
- Regelmatige veelvlakken: `/regelmatige-veelvlakken`
- Tekenopdrachten: `/tekenopdrachten`
- Lijnen, loodrecht en evenwijdig: `/lijnen-loodrecht-en-evenwijdig`
- Soorten hoeken en graden: `/soorten-hoeken-en-graden`
- Hoeken meten en tekenen: `/hoeken-meten-en-tekenen`
- Hoeken berekenen bij snijdende lijnen: `/hoeken-berekenen-bij-snijdende-lijnen`
- Hoekensom van een driehoek: `/hoekensom-van-een-driehoek`
- Lengtes en eenheden: `/lengtes-en-eenheden`
- Omtrek en oppervlakte: `/omtrek-en-oppervlakte`
- Rekenen aan de cirkel: `/rekenen-aan-de-cirkel`
- Inhoud: `/inhoud`
- Aanzichten: `/aanzichten`
- Stelling van Pythagoras: `/stelling-van-pythagoras`
- Verhoudingstabellen: `/verhoudingstabellen`
- Gelijkvormige driehoeken: `/gelijkvormige-driehoeken`
- Gelijkvormigheid aantonen: `/gelijkvormigheid-aantonen`
- Lengtes van lijnstukken berekenen: `/lengtes-van-lijnstukken-berekenen`
- Hellingen: `/hellingen`
- Tangens: `/tangens`
- Sinus en cosinus: `/sinus-en-cosinus`
- Goniometrische verhoudingen: `/goniometrische-verhoudingen`
- Goniometrie in de ruimte: `/goniometrie-in-de-ruimte`

### Statistiek (`/statistiek`, 3 onderwerpen)

- Tabellen en diagrammen: `/tabellen-en-diagrammen`
- Misleidende statistiek: `/misleidende-statistiek`
- Interpoleren en extrapoleren: `/interpoleren-en-extrapoleren`
