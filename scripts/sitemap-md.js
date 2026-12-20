// Maakt SITEMAP.md: de informatiearchitectuur van de site, uit de adressen en pagina's in de code.
//
//   node scripts/sitemap-md.js             schrijft SITEMAP.md
//   node scripts/sitemap-md.js --controleer  faalt als SITEMAP.md niet meer klopt (npm test doet dit ook)
//
// Alles komt uit routes.js en pages.js, behalve de lijst GEPLAND en de vaste links in DOORKLIKKEN.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PAGES } from '../src/js/pages.js';
import { crumbsFor, sectionFor, to } from '../src/js/routes.js';
import { DOMAINS, TOPICS } from '../src/js/topics/index.js';

const BESTAND = fileURLToPath(new URL('../SITEMAP.md', import.meta.url));

// Wat bekend is maar er nog niet is. Haal een regel weg zodra de pagina bestaat: de test laat dan zien
// dat het adres in PAGES staat.
export const GEPLAND = [];

// Soorten pagina, in de volgorde van de tabel. `welke` kiest de pagina's, `patroon` is het adres.
const SOORTEN = [
  { naam: 'Home', patroon: '/', welke: (p) => p.view.name === 'home', scherm: 'ui/home.js' },
  {
    naam: 'Domein',
    patroon: '/<domein>',
    welke: (p) => p.view.name === 'domain',
    scherm: 'ui/home.js',
  },
  {
    naam: 'Onderwerp, met uitleg',
    patroon: '/<onderwerp>',
    welke: (p) => p.view.name === 'topic' && !p.view.oefen,
    scherm: 'ui/topic.js',
  },
  {
    naam: 'Onderwerp, oefenen',
    patroon: '/<onderwerp>/oefenen',
    welke: (p) => p.view.name === 'topic' && p.view.oefen,
    scherm: 'ui/topic.js, ui/question-form.js',
  },
  {
    naam: 'Kies uit je boek',
    patroon: '/methode-indeling',
    welke: (p) => p.view.name === 'kies',
    scherm: 'ui/stof.js',
  },
  {
    naam: 'Methode-indeling',
    patroon: '/methode-indeling/<methode-indeling>',
    welke: (p) => p.view.name === 'mapping',
    scherm: 'ui/stof.js',
  },
  {
    naam: 'Hoofdstuk',
    patroon: '/methode-indeling/<methode-indeling>/hoofdstuk-<n>',
    welke: (p) => p.view.name === 'hoofdstuk',
    scherm: 'ui/stof.js',
  },
  {
    naam: 'Mijn stof',
    patroon: '/mijn-stof, /mijn-stof/oefenen',
    welke: (p) => ['stof', 'stofoefen'].includes(p.view.name),
    scherm: 'ui/stof.js',
  },
  {
    naam: 'Proeftoets',
    patroon: '/proeftoets, /proeftoets/uitslag, /proeftoets/klaar',
    welke: (p) => ['toets', 'toetsres', 'toetsklaar'].includes(p.view.name),
    scherm: 'ui/exam.js',
  },
  {
    naam: 'Informatie',
    patroon: '/over, /privacy, /contact, /cijfers, /zo-maken-we-vragen',
    welke: (p) => ['over', 'privacy', 'contact', 'cijfers', 'vragen'].includes(p.view.name),
    scherm: 'ui/layout.js, ui/cijfers.js, ui/vragen.js',
  },
  {
    naam: 'Pagina niet gevonden',
    patroon: '(elk ander adres)',
    welke: (p) => p.view.name === 'missing',
    scherm: 'ui/layout.js',
  },
];

// Links die niet uit het kruimelpad komen: de lijsten, kaarten en knoppen op de pagina's. De
// vierde waarde zegt wanneer de link er is: zonder waarde altijd, 'zonder' zolang je nog geen stof
// koos, 'met' zodra je stof koos. Een vijfde waarde 'vervalt' tekent de link doorgestreept in het
// diagram van de toestand zonder stof, want daar verdwijnt hij. Dit is met de hand bijgehouden; de test controleert alleen dat elk
// genoemd scherm bestaat. De volgorde bepaalt hoe Mermaid de pijlen tekent.
// bookPath() in stof.js: naar Kies uit je boek, of direct naar je methode-indeling als je al een boek koos.
export const DOORKLIKKEN = [
  ['home', 'domain', 'kaarten per domein'],
  ['domain', 'topic', 'lijst met onderwerpen'],
  ['home', 'topic', 'lijst met onderwerpen'],
  ['topic', 'topic', 'voorkennis en vervolg'],
  ['topic', 'topicoefen', 'knop Oefenen'],
  ['topic', 'hoofdstuk', 'Dit onderwerp wordt behandeld in'],
  ['topic', 'mapping', 'Dit onderwerp wordt behandeld in'],
  ['kies', 'mapping', 'lijst met boeken'],
  ['home', 'boek', 'knop Oefen voor je toets: kies uit je boek', 'zonder'],
  ['home', 'stof', 'Verder met mijn stof', 'met', 'vervalt'],
  ['toets', 'boek', 'knop Kies uit je boek', 'zonder'],
  ['toets', 'stof', 'knop Kies op onderwerp', 'zonder'],
  ['toets', 'stof', 'Wijzig mijn stof', 'met', 'vervalt'],
  ['stof', 'boek', 'knop Kies uit je boek'],
  // De keuzeruit hoort bij elk diagram waarin een pijl naar 'boek' gaat.
  ['boek', 'kies', 'nee', 'boek'],
  ['boek', 'mapping', 'ja', 'boek'],
  ['mapping', 'hoofdstuk', 'Hoofdstuk details'],
  ['hoofdstuk', 'topic', 'onderwerp per paragraaf'],
  ['hoofdstuk', 'stof', 'knop Zet in Mijn stof en oefen'],
  ['hoofdstuk', 'hoofdstuk', 'vorig en volgend hoofdstuk'],
  ['stof', 'topic', 'gekozen stof', 'met'],
  ['stof', 'stofoefen', 'knop Oefenen', 'met'],
  ['toets', 'toetsres', 'inleveren'],
  ['toetsres', 'topicoefen', 'oefen wat je miste'],
];

const kolom = (s) => String(s).replace(/\|/g, '\\|');
const tel = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;

// Een blokje in een diagram: de soort pagina dik, het adres eronder.
const blok = (soort, adres) => `"<b>${soort}</b><br/>${adres}"`;

function boomDiagram() {
  return [
    '```mermaid',
    'flowchart LR',
    `  home[${blok('Home', '/')}]`,
    `  kies[${blok('Kies uit je boek', '/methode-indeling')}]`,
    `  mapping[${blok('Methode-indeling', '/methode-indeling/‹methode-indeling›')}]`,
    `  hoofdstuk[${blok('Hoofdstuk', '/methode-indeling/‹methode-indeling›/hoofdstuk-‹n›')}]`,
    `  domain[${blok(`Domein (${DOMAINS.length})`, '/‹domein›')}]`,
    `  topic[${blok(`Onderwerp, uitleg (${TOPICS.length})`, '/‹onderwerp›')}]`,
    `  topicoefen[${blok('Onderwerp, oefenen', '/‹onderwerp›/oefenen')}]`,
    `  stof[${blok('Mijn stof', '/mijn-stof')}]`,
    `  stofoefen[${blok('Mijn stof, oefenen', '/mijn-stof/oefenen')}]`,
    `  toets[${blok('Proeftoets', '/proeftoets')}]`,
    `  toetsres[${blok('Uitslag', '/proeftoets/uitslag')}]`,
    `  toetsklaar[${blok('Ingeleverd', '/proeftoets/klaar')}]`,
    `  info[${blok('Informatie', '/over<br/>/privacy<br/>/contact<br/>/cijfers<br/>/zo-maken-we-vragen')}]`,
    '  home --> domain --> topic --> topicoefen',
    '  stof --> kies --> mapping --> hoofdstuk',
    '  home --> stof --> stofoefen',
    '  home --> toets --> toetsres --> toetsklaar',
    '  home --> info',
    '```',
  ].join('\n');
}

// soort: 'kruimelpad' (de link naar het scherm erboven) of 'navigatie' (alle andere links).
function klikDiagram(soort) {
  const lijnen = new Set();
  // Het kruimelpad: elk scherm linkt naar het scherm erboven.
  const voorbeeld = {
    home: { name: 'home' },
    domain: { name: 'domain', slug: DOMAINS[0].slug },
    topic: { name: 'topic', slug: TOPICS[0].slug },
    topicoefen: { name: 'topic', slug: TOPICS[0].slug, oefen: true },
    kies: { name: 'kies' },
    mapping: { name: 'mapping', id: PAGES.find((p) => p.view.name === 'mapping').view.id },
    hoofdstuk: { name: 'hoofdstuk', ...PAGES.find((p) => p.view.name === 'hoofdstuk').view },
    stof: { name: 'stof' },
    stofoefen: { name: 'stofoefen' },
    toets: { name: 'toets' },
    toetsres: { name: 'toetsres' },
    toetsklaar: { name: 'toetsklaar' },
  };
  const soortVan = (pad) => {
    const p = PAGES.find((x) => x.path === pad);
    if (!p) return null;
    if (p.view.name === 'topic') return p.view.oefen ? 'topicoefen' : 'topic';
    return p.view.name;
  };
  for (const [naam, view] of Object.entries(voorbeeld)) {
    const pad = crumbsFor(view);
    const boven = pad.length > 1 ? pad[pad.length - 2] : null;
    const van = boven && soortVan(boven.path);
    if (van && soort === 'kruimelpad') lijnen.add(`  ${naam} --> ${van}`);
  }
  if (soort !== 'kruimelpad')
    for (const [van, naar, label, wanneer, vervalt] of DOORKLIKKEN) {
      if (wanneer === 'boek') continue;
      if (soort === 'zonder' && vervalt) lijnen.add(`  ${van} -.->|<s>${label}</s>| ${naar}`);
      else if (soort === 'zonder' ? wanneer === 'zonder' : !wanneer || wanneer === soort)
        lijnen.add(`  ${van} -->|${label}| ${naar}`);
    }
  if ([...lijnen].some((l) => l.endsWith(' boek')))
    for (const [van, naar, label, wanneer] of DOORKLIKKEN)
      if (wanneer === 'boek') lijnen.add(`  ${van} -->|${label}| ${naar}`);
  const gebruikt = (id) =>
    [...lijnen].some((l) => l.split(/\s+/).includes(id) || l.endsWith(` ${id}`));
  const namen = [
    ['home', 'Home', '/'],
    ['domain', 'Domein', '/‹domein›'],
    ['topic', 'Onderwerp, uitleg', '/‹onderwerp›'],
    ['topicoefen', 'Onderwerp, oefenen', '/‹onderwerp›/oefenen'],
    ['kies', 'Kies uit je boek', '/methode-indeling'],
    ['mapping', 'Methode-indeling', '/methode-indeling/‹methode-indeling›'],
    ['hoofdstuk', 'Hoofdstuk', '/methode-indeling/‹methode-indeling›/hoofdstuk-‹n›'],
    ['stof', 'Mijn stof', '/mijn-stof'],
    ['stofoefen', 'Mijn stof, oefenen', '/mijn-stof/oefenen'],
    ['toets', 'Proeftoets', '/proeftoets'],
    ['toetsres', 'Uitslag', '/proeftoets/uitslag'],
    ['toetsklaar', 'Ingeleverd', '/proeftoets/klaar'],
  ]
    .filter(([id]) => gebruikt(id))
    .map(([id, naam, adres]) => `  ${id}[${blok(naam, adres)}]`);
  // De keuzeruit van bookPath() in stof.js.
  if (gebruikt('boek')) namen.push('  boek{"<b>Boek gekozen?</b>"}');
  // De volgorde van de pijlen bepaalt hoe Mermaid ze tekent; die staat in DOORKLIKKEN, bewust niet gesorteerd.
  return ['```mermaid', 'flowchart LR', ...namen, ...lijnen, '```'].join('\n');
}

export function bouwSitemap(pages = PAGES) {
  const echt = pages.filter((p) => p.path !== null);
  const tabel = SOORTEN.map((s) => {
    const lijst = pages.filter(s.welke);
    const index = lijst.filter((p) => p.index).length;
    const status =
      index === lijst.length ? 'ja' : index === 0 ? 'nee, noindex' : `${index} van ${lijst.length}`;
    return `| ${kolom(s.naam)} | \`${kolom(s.patroon)}\` | ${lijst.length} | ${status} | ${kolom(s.scherm)} |`;
  });
  const bedekt = new Set(SOORTEN.flatMap((s) => pages.filter(s.welke)));
  const vergeten = pages.filter((p) => !bedekt.has(p));
  if (vergeten.length)
    throw new Error(
      `Soort pagina ontbreekt in scripts/sitemap-md.js: ${vergeten.map((p) => p.path)}`,
    );
  const menu = [
    ['Home', 'home'],
    ['Mijn stof', 'stof'],
    ['Proeftoets', 'toets'],
  ].map(([t, n]) => `${t} (${to(n)})`);
  const secties = Object.entries(
    echt.reduce((o, p) => ((o[sectionFor(p.view) || 'geen'] ||= []).push(p), o), {}),
  ).map(
    ([s, l]) =>
      `- ${s === 'geen' ? 'Zonder menupunt' : `Menu ${s}`}: ${tel(l.length, 'pagina', 'pagina\u2019s')}`,
  );
  return `# Sitemap: de informatiearchitectuur van de site

Dit bestand wordt gemaakt door \`scripts/sitemap-md.js\` uit \`src/js/routes.js\` en \`src/js/pages.js\`. Wijzig het niet met de hand: draai \`node scripts/sitemap-md.js\`. \`npm test\` faalt als het niet meer klopt.

${tel(echt.length, 'adres', 'adressen')} in totaal, waarvan ${echt.filter((p) => p.index).length} vooraf gebouwd en in \`sitemap.xml\`. De rest is een schil met \`noindex\`.

## De adresboom

${boomDiagram()}

In elk blokje staat de soort pagina dik en daaronder het adres. De pijlen volgen de weg die een bezoeker meestal loopt, niet het adres: een onderwerp staat direct onder \`/\` (het adres bevat geen domein). De domeinen met al hun onderwerpen staan onderaan. Elk onderwerp heeft twee adressen: de uitleg (\`/<onderwerp>\`) en het oefenscherm (\`/<onderwerp>/oefenen\`).

## Soorten pagina

| Soort | Adres | Aantal | In sitemap.xml | Scherm |
| --- | --- | --- | --- | --- |
${tabel.join('\n')}

Hoofdmenu: ${menu.join(', ')}. Per menupunt:

${secties.join('\n')}

## Doorklikken

Drie diagrammen met dezelfde blokjes. Een pijl betekent dat het ene scherm naar het andere linkt. Het oefenscherm van een onderwerp is \`/<onderwerp>/oefenen\`.

### Navigatie, zodra je stof koos

De gewone toestand. Links op de pagina zelf: kaarten, lijsten en knoppen. Niet getekend: het hoofdmenu (Home, Mijn stof, Proeftoets) en de voet (over, privacy, contact, cijfers, zo-maken-we-vragen) staan op elke pagina. Dit staat met de hand in \`DOORKLIKKEN\` in het script. De ruit "Boek gekozen?" is \`bookPath()\` in \`stof.js\`: de knop "Kies uit je boek" gaat naar de lijst met boeken, of direct naar je methode-indeling als je al een boek koos.

${klikDiagram('met')}

### Navigatie, zolang je nog geen stof koos

Alleen wat er in deze toestand bij komt. De andere links zijn zoals hierboven. Een gestippelde, doorgestreepte pijl is een link die dan juist weg is: "Verder met mijn stof" op Home en "Wijzig mijn stof" op Proeftoets. Mijn stof toont ook geen gekozen stof.

${klikDiagram('zonder')}

### Kruimelpad

Het kruimelpad boven de kop: elk scherm linkt naar het scherm erboven. Dit komt uit \`crumbsFor\`.

${klikDiagram('kruimelpad')}

## Gepland

${GEPLAND.length ? `| Adres | Wat | Issue |\n| --- | --- | --- |\n${GEPLAND.map((g) => `| \`${kolom(g.pad)}\` | ${g.wat} | #${g.issue} |`).join('\n')}` : 'Er staat nu niets gepland.'}

## Domeinen en onderwerpen

Per domein de onderwerpen in de volgorde van de site, met het adres van de uitleg. Het oefenscherm is steeds dat adres met \`/oefenen\` erachter.

${DOMAINS.map((d) => `### ${d.name} (\`/${d.slug}\`, ${tel(d.topics.length, 'onderwerp', 'onderwerpen')})\n\n${d.topics.map((t) => `- ${t.title}: \`/${t.slug}\``).join('\n')}`).join('\n\n')}
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const nieuw = bouwSitemap();
  if (process.argv.includes('--controleer')) {
    if (readFileSync(BESTAND, 'utf8') !== nieuw) {
      console.error('SITEMAP.md klopt niet meer. Draai: node scripts/sitemap-md.js');
      process.exit(1);
    }
  } else {
    writeFileSync(BESTAND, nieuw);
    console.log('SITEMAP.md geschreven');
  }
}
