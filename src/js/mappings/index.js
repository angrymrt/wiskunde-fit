// Alle methode-indelingen. Een nieuwe methode-indeling voeg je hier toe.
//
// In Node is van elke indeling alles meteen beschikbaar. In de browser staan bij het eerste bezoek
// de hoofdstukken er nog niet in, alleen de naam, het adres en wat de filters gebruiken. De build
// zet dat op de plek van de imports hieronder (zie scripts/indelingen.js). De hoofdstukken komen pas
// met laadIndelingen(), als een scherm ze nodig heeft (#206).
import hv1 from './gr13-hv1.js';
import hv2 from './gr13-hv2.js';
import vwo1 from './gr13-vwo1.js';
import havo3 from './gr13-havo3.js';
import { STOF_IDS } from '../topics/index.js';

const MAPPINGS = [hv1, hv2, vwo1, havo3];
const MAPPING = Object.fromEntries(MAPPINGS.map((m) => [m.id, m]));

// Dekking: zonder vraagsoorten niet gedekt, en anders gedekt tenzij de paragraaf 'deels' zegt.
// Een paragraaf die deels gedekt is, kan zeggen wat je nog niet kunt oefenen (note).
// Een uitdaging staat apart in uitdaging, want die kies je niet met de paragraaf mee en hij telt
// niet mee voor de dekking.
function paragrafen(mapping) {
  for (const chapter of mapping.chapters) {
    chapter.paragraphs = chapter.paragraphs.map(
      ([number, description, ids = [], coverage, note = '']) => {
        const skills = ids.filter((id) => STOF_IDS.has(id));
        return {
          number,
          description,
          skills,
          uitdaging: ids.filter((id) => !STOF_IDS.has(id)),
          coverage: coverage || (skills.length ? 'gedekt' : 'niet'),
          note,
        };
      },
    );
  }
}
// Of de hoofdstukken van een indeling er zijn. In Node altijd. In de browser heeft een indeling die
// nog niet geladen is een functie laad (zie scripts/indelingen.js).
const indelingGeladen = (m) => !m.laad;
for (const mapping of MAPPINGS) if (indelingGeladen(mapping)) paragrafen(mapping);
// Een hoofdstuk krijgt een eigen pagina (#25) als je er iets uit kunt oefenen, ook alleen een
// uitdaging. Een hoofdstuk zonder dat heeft geen pagina en geen link.
const hoofdstukPagina = (c) => c.paragraphs.some((p) => p.skills.length || p.uitdaging.length);
const hoofdstukVan = (m, number) => m.chapters.find((c) => c.number === number);
// In welke hoofdstukken van welke indeling een onderwerp aan bod komt (#142). Een hoofdstuk telt
// mee als een paragraaf er een vraagsoort van het onderwerp in heeft. Het is deels als alle
// paragrafen met die vraagsoorten deels te oefenen zijn. Een indeling die nog niet geladen is,
// geeft niets.
function behandeldIn(skillIds) {
  return MAPPINGS.filter(indelingGeladen)
    .map((m) => ({
      m,
      chapters: m.chapters
        .map((c) => {
          const ps = c.paragraphs.filter((p) => p.skills.some((id) => skillIds.includes(id)));
          return ps.length && { c, deels: ps.every((p) => p.coverage === 'deels') };
        })
        .filter(Boolean),
    }))
    .filter((x) => x.chapters.length);
}
// Laadt de hoofdstukken van deze indelingen, allemaal tegelijk. Een mislukte download mag je opnieuw
// proberen.
const loading = new Map();
function laadIndelingen(mappings) {
  return Promise.all(
    mappings
      .filter((m) => !indelingGeladen(m))
      .map((m) => {
        if (!loading.has(m)) {
          const load = m.laad().then(({ default: full }) => {
            if (indelingGeladen(m)) return;
            // Een kopie, want paragrafen() past de hoofdstukken aan.
            m.chapters = full.chapters.map((c) => ({ ...c }));
            paragrafen(m);
            delete m.laad;
          });
          loading.set(m, load);
          load.catch(() => {}).then(() => loading.delete(m));
        }
        return loading.get(m);
      }),
  );
}

// De filters op Kies uit je boek, met de naam in het adres (?niveau=havo). Een filter geeft per
// methode-indeling een of meer waarden: een boek voor havo/vwo hoort bij havo en bij vwo.
const LEVELS = ['havo', 'vwo', 'vmbo'];
const level = (part) => (part.startsWith('vmbo') ? 'vmbo' : part);
const slugOf = (text) =>
  text
    .toLowerCase()
    .replace(/&/g, 'en')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const methodName = (slug) => MAPPINGS.find((m) => slugOf(m.method) === slug).method;
const byNumber = (a, b) => a - b;
const FILTERS = [
  {
    key: 'niveau',
    label: 'Niveau',
    values: (m) => m.level.split('/').map(level),
    name: (v) => v,
    order: (a, b) => LEVELS.indexOf(a) - LEVELS.indexOf(b),
  },
  {
    key: 'leerjaar',
    label: 'Leerjaar',
    values: (m) => [String(m.year)],
    name: (v) => v,
    order: byNumber,
  },
  {
    key: 'methode',
    label: 'Methode',
    values: (m) => [slugOf(m.method)],
    name: methodName,
    order: (a, b) => methodName(a).localeCompare(methodName(b)),
  },
  {
    key: 'editie',
    label: 'Editie',
    values: (m) => [String(m.edition)],
    name: (v) => `${v}e editie`,
    order: byNumber,
  },
];
// De keuzes van een filter: alleen wat bij een methode-indeling voorkomt.
for (const filter of FILTERS) {
  filter.options = [...new Set(MAPPINGS.flatMap(filter.values))].sort(filter.order);
}
// Past een methode-indeling bij de gekozen filters? Binnen een filter is één keuze genoeg, en een
// boek moet bij elk filter passen. Een filter zonder keuze telt niet.
const matches = (m, chosen = {}, skip = null) =>
  FILTERS.every(
    ({ key, values }) =>
      key === skip || !chosen[key]?.length || values(m).some((v) => chosen[key].includes(v)),
  );

export {
  behandeldIn,
  FILTERS,
  MAPPINGS,
  MAPPING,
  hoofdstukPagina,
  hoofdstukVan,
  indelingGeladen,
  laadIndelingen,
  matches,
};
