# Sitemap: de informatiearchitectuur van de site

Dit bestand wordt gemaakt door `scripts/sitemap-md.js` uit `src/js/routes.js` en `src/js/pages.js`. Wijzig het niet met de hand: draai `node scripts/sitemap-md.js`. `npm test` faalt als het niet meer klopt.

163 adressen in totaal, waarvan 88 vooraf gebouwd en in `sitemap.xml`. De rest is een schil met `noindex`.

## De adresboom

```mermaid
flowchart LR
  home["<b>Home</b><br/>/"]
  kies["<b>Kies uit je boek</b><br/>/methode-indeling"]
  mapping["<b>Methode-indeling</b><br/>/methode-indeling/‹methode-indeling›"]
  domain["<b>Domein (7)</b><br/>/‹domein›"]
  topic["<b>Onderwerp, uitleg (70)</b><br/>/‹onderwerp›"]
  topicoefen["<b>Onderwerp, oefenen</b><br/>/‹onderwerp›/oefenen"]
  stof["<b>Mijn stof</b><br/>/mijn-stof"]
  stofoefen["<b>Mijn stof, oefenen</b><br/>/mijn-stof/oefenen"]
  toets["<b>Proeftoets</b><br/>/proeftoets"]
  toetsres["<b>Uitslag</b><br/>/proeftoets/uitslag"]
  toetsklaar["<b>Ingeleverd</b><br/>/proeftoets/klaar"]
  info["<b>Informatie</b><br/>/over<br/>/privacy<br/>/contact<br/>/cijfers<br/>/zo-maken-we-vragen"]
  home --> domain --> topic --> topicoefen
  stof --> kies --> mapping
  home --> stof --> stofoefen
  home --> toets --> toetsres --> toetsklaar
  home --> info
```

In elk blokje staat de soort pagina dik en daaronder het adres. De pijlen volgen de weg die een bezoeker meestal loopt, niet het adres: een onderwerp staat direct onder `/` (het adres bevat geen domein). De domeinen en hun aantallen staan onderaan. Elk onderwerp heeft twee adressen: de uitleg (`/<onderwerp>`) en het oefenscherm (`/<onderwerp>/oefenen`).

## Soorten pagina

| Soort | Adres | Aantal | In sitemap.xml | Scherm |
| --- | --- | --- | --- | --- |
| Home | `/` | 1 | ja | ui/home.js |
| Domein | `/<domein>` | 7 | ja | ui/home.js |
| Onderwerp, met uitleg | `/<onderwerp>` | 70 | ja | ui/topic.js |
| Onderwerp, oefenen | `/<onderwerp>/oefenen` | 70 | nee, noindex | ui/topic.js, ui/question-form.js |
| Kies uit je boek | `/methode-indeling` | 1 | ja | ui/stof.js |
| Methode-indeling | `/methode-indeling/<methode-indeling>` | 4 | ja | ui/stof.js |
| Mijn stof | `/mijn-stof, /mijn-stof/oefenen` | 2 | nee, noindex | ui/stof.js |
| Proeftoets | `/proeftoets, /proeftoets/uitslag, /proeftoets/klaar` | 3 | nee, noindex | ui/exam.js |
| Informatie | `/over, /privacy, /contact, /cijfers, /zo-maken-we-vragen` | 5 | ja | ui/layout.js, ui/cijfers.js, ui/vragen.js |
| Pagina niet gevonden | `(elk ander adres)` | 1 | nee, noindex | ui/layout.js |

Hoofdmenu: Home (/), Mijn stof (/mijn-stof), Proeftoets (/proeftoets). Per menupunt:

- Menu home: 148 pagina’s
- Menu stof: 7 pagina’s
- Zonder menupunt: 5 pagina’s
- Menu toets: 3 pagina’s

## Doorklikken

Een pijl betekent dat het ene scherm naar het andere linkt. Het kruimelpad komt uit `crumbsFor`, de rest staat in `DOORKLIKKEN` in het script. Het oefenscherm van een onderwerp is `/<onderwerp>/oefenen`.

```mermaid
flowchart LR
  home["<b>Home</b><br/>/"]
  domain["<b>Domein</b><br/>/‹domein›"]
  topic["<b>Onderwerp, uitleg</b><br/>/‹onderwerp›"]
  topicoefen["<b>Onderwerp, oefenen</b><br/>/‹onderwerp›/oefenen"]
  kies["<b>Kies uit je boek</b><br/>/methode-indeling"]
  mapping["<b>Methode-indeling</b><br/>/methode-indeling/‹methode-indeling›"]
  stof["<b>Mijn stof</b><br/>/mijn-stof"]
  stofoefen["<b>Mijn stof, oefenen</b><br/>/mijn-stof/oefenen"]
  toets["<b>Proeftoets</b><br/>/proeftoets"]
  toetsres["<b>Uitslag</b><br/>/proeftoets/uitslag"]
  toetsklaar["<b>Ingeleverd</b><br/>/proeftoets/klaar"]
  domain -->|kruimelpad| home
  domain -->|lijst met onderwerpen| topic
  home -->|Mijn onderwerpen| topic
  home -->|kaarten per domein| domain
  kies -->|kruimelpad| stof
  kies -->|lijst met boeken| mapping
  mapping -->|kruimelpad| kies
  mapping -->|onderwerp per paragraaf| topic
  stof -->|gekozen stof| topic
  stof -->|knop Oefenen| stofoefen
  stof -->|kruimelpad| home
  stofoefen -->|kruimelpad| stof
  toets -->|inleveren| toetsres
  toets -->|kruimelpad| home
  toetsklaar -->|kruimelpad| toets
  toetsres -->|kruimelpad| toets
  toetsres -->|oefen wat je miste| topicoefen
  topic -->|knop Oefenen| topicoefen
  topic -->|kruimelpad| domain
  topic -->|voorkennis en vervolg| topic
  topicoefen -->|kruimelpad| topic
```

## Gepland

| Adres | Wat | Issue |
| --- | --- | --- |
| `/methode-indeling/<methode-indeling>/hoofdstuk-<n>` | Landingspagina per hoofdstuk | #25 |
| `(op elke onderwerppagina)` | Regel "Dit onderwerp wordt behandeld in" | #142 |
| `/methode-indeling/<methode-indeling>` | Hoofdstukken standaard ingeklapt (bestaand adres) | #141 |

## Domeinen

- `/getallen-en-rekenen`: Getallen en rekenen, 10 onderwerpen
- `/verhoudingen-en-procenten`: Verhoudingen en procenten, 4 onderwerpen
- `/rekenen-met-letters`: Rekenen met letters, 6 onderwerpen
- `/formules-en-grafieken`: Formules en grafieken, 14 onderwerpen
- `/vergelijkingen-en-ongelijkheden`: Vergelijkingen en ongelijkheden, 8 onderwerpen
- `/meetkunde`: Meetkunde, 25 onderwerpen
- `/statistiek`: Statistiek, 3 onderwerpen
