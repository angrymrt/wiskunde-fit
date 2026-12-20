// De adressen van de site: bij elk scherm hoort één adres en andersom. Bevat geen DOM-code.
import {
  FILTERS,
  MAPPING,
  MAPPINGS,
  hoofdstukPagina,
  hoofdstukVan,
  indelingGeladen,
} from './mappings/index.js';
import { parseSeed, seedText } from './math.js';
import { DOMAIN, TOPIC } from './topics/index.js';

// Het adres van de site, voor links die buiten de site worden gebruikt, zoals de sitemap en een melding.
const SITE = 'https://wiskundefit.nl';

const SCREENS = {
  home: { path: '/', title: 'Wiskundefit: oefenen voor je wiskundetoets' },
  kies: { path: '/methode-indeling', title: 'Kies uit je boek' },
  stof: { path: '/mijn-stof', title: 'Mijn stof' },
  stofoefen: { path: '/mijn-stof/oefenen', title: 'Mijn stof oefenen', slug: 'mijn-stof' },
  toets: { path: '/proeftoets', title: 'Proeftoets' },
  toetsres: { path: '/proeftoets/uitslag', title: 'Resultaat proeftoets' },
  toetsklaar: { path: '/proeftoets/klaar', title: 'Proeftoets ingeleverd' },
  over: { path: '/over', title: 'Over Wiskundefit' },
  privacy: { path: '/privacy', title: 'Privacy' },
  contact: { path: '/contact', title: 'Contact' },
  cijfers: { path: '/cijfers', title: 'Cijfers' },
  vragen: { path: '/zo-maken-we-vragen', title: 'Zo maken we de vragen' },
};

function pathFor(v) {
  if (v.name === 'missing') return v.path;
  if (v.name === 'mapping') return `/methode-indeling/${MAPPING[v.id].slug}`;
  if (v.name === 'hoofdstuk')
    return `/methode-indeling/${MAPPING[v.id].slug}/hoofdstuk-${v.number}`;
  if (v.name === 'domain') return `/${v.slug}`;
  if (v.name === 'kies' && v.filters) {
    const query = Object.entries(v.filters).map(([key, values]) => `${key}=${values.join(',')}`);
    return `${SCREENS.kies.path}?${query.join('&')}`;
  }
  if (v.name !== 'topic') return SCREENS[v.name].path;
  if (!v.oefen) return `/${v.slug}`;
  if (!v.soort) return `/${v.slug}/oefenen`;
  const seed = v.seed === undefined ? '' : `&seed=${seedText(v.seed)}`;
  return `/${v.slug}/oefenen?soort=${v.soort}${seed}`;
}
const to = (name) => SCREENS[name].path;

function practiceView(slug, search) {
  const params = new URLSearchParams(search);
  const soort = Number(params.get('soort'));
  // Een onbekende of andere vraagsoort negeren we, zodat een oude link toch iets laat zien.
  if (!TOPIC[slug].skills.some((k) => k.id === soort)) return { name: 'topic', slug, oefen: true };
  // Een seed zegt alleen iets binnen één vraagsoort: samen wijzen ze naar precies één vraag.
  const seed = parseSeed(params.get('seed'));
  return seed === null
    ? { name: 'topic', slug, oefen: true, soort }
    : { name: 'topic', slug, oefen: true, soort, seed };
}
// De filters op Kies uit je boek, zoals ?niveau=havo,vwo&leerjaar=3. Wat niet bestaat, negeren
// we, en de volgorde in het adres ligt vast.
function kiesView(search) {
  const params = new URLSearchParams(search);
  const filters = {};
  for (const { key, options } of FILTERS) {
    const asked = (params.get(key) || '').split(',');
    const values = options.filter((o) => asked.includes(o));
    if (values.length) filters[key] = values;
  }
  return Object.keys(filters).length ? { name: 'kies', filters } : { name: 'kies' };
}
function viewFor(pathname, search = '') {
  const path = pathname.replace(/\/+$/, '') || '/';
  // Azure toont Home ook op /index, en stuurt /index.html daarheen.
  if (path === '/index' || path === '/index.html') return { name: 'home' };
  for (const [name, { path: screen, slug }] of Object.entries(SCREENS)) {
    if (path === screen && name === 'kies') return kiesView(search);
    if (path === screen) return slug ? { name, slug } : { name };
  }
  const [, first, second, ...rest] = path.split('/');
  // De pagina van een hoofdstuk (#25). In de browser zijn de hoofdstukken bij het eerste bezoek nog
  // niet geladen: dan geldt het adres, en toont het scherm zelf of het hoofdstuk bestaat.
  const hoofdstuk = rest.length === 1 && /^hoofdstuk-([1-9]\d*)$/.exec(rest[0]);
  if (hoofdstuk && first === 'methode-indeling') {
    const mapping = MAPPINGS.find((m) => m.slug === second);
    const c = mapping && indelingGeladen(mapping) && hoofdstukVan(mapping, hoofdstuk[1]);
    if (mapping && (!indelingGeladen(mapping) || (c && hoofdstukPagina(c))))
      return { name: 'hoofdstuk', id: mapping.id, number: hoofdstuk[1] };
  }
  if (!rest.length) {
    const mapping = first === 'methode-indeling' && MAPPINGS.find((m) => m.slug === second);
    if (mapping) return { name: 'mapping', id: mapping.id };
    // Alleen eigen eigenschappen, want /constructor is ook een eigenschap van een gewoon object.
    if (Object.prototype.hasOwnProperty.call(DOMAIN, first) && !second)
      return { name: 'domain', slug: first };
    if (Object.prototype.hasOwnProperty.call(TOPIC, first)) {
      if (!second) return { name: 'topic', slug: first };
      if (second === 'oefenen') return practiceView(first, search);
    }
  }
  return { name: 'missing', path: pathname + search };
}

// Staat Wiskundefit al in de titel, zoals bij Home en Over, dan niet nog een keer erachter.
function titleFor(v) {
  if (v.name === 'hoofdstuk') {
    const m = MAPPING[v.id];
    // Een hoofdstuk zonder pagina toont de 404, en de titel zegt dat ook.
    const c = indelingGeladen(m) && hoofdstukVan(m, v.number);
    if (indelingGeladen(m) && !(c && hoofdstukPagina(c)))
      return titleFor({ name: 'missing', path: pathFor(v) });
    return `${nameOf(v)} oefenen | ${m.method} ${m.level} ${m.year} | Wiskundefit`;
  }
  const title = `${SCREENS[v.name]?.title ?? nameOf(v)}${suffixFor(v)}`;
  return title.includes('Wiskundefit') ? title : `${title} | Wiskundefit`;
}
// Wat achter de naam in de titel komt, zodat een zoeker ziet dat je hier kunt oefenen. De titel van
// de uitlegpagina verschilt zo van die van het oefenscherm.
function suffixFor(v) {
  if (v.name === 'topic') return v.oefen ? ' oefenen' : ' oefenen met uitleg';
  if (v.name === 'domain') return ' oefenen';
  return v.oefen ? ' oefenen' : '';
}
// De naam van een scherm, zoals in het kruimelpad.
function nameOf(v) {
  if (v.name === 'missing') return 'Pagina niet gevonden';
  if (v.name === 'mapping') {
    const m = MAPPING[v.id];
    return `${m.method}, ${m.edition}e editie, ${m.level} ${m.year}`;
  }
  if (v.name === 'hoofdstuk') {
    const m = MAPPING[v.id];
    const c = indelingGeladen(m) && hoofdstukVan(m, v.number);
    return c ? `Hoofdstuk ${c.number}: ${c.description}` : `Hoofdstuk ${v.number}`;
  }
  if (v.name === 'domain') return DOMAIN[v.slug].name;
  if (v.name === 'topic') return TOPIC[v.slug].title;
  if (v.name === 'toetsres') return 'Je resultaat';
  if (v.name === 'stofoefen') return 'Oefenen';
  return SCREENS[v.name].title;
}

// Het onderdeel van het hoofdmenu waar een scherm bij hoort. Mijn stof is alles wat de site van
// de leerling onthoudt: de stofkeuze en het boek.
const SECTIONS = {
  home: 'home',
  domain: 'home',
  topic: 'home',
  stof: 'stof',
  stofoefen: 'stof',
  kies: 'stof',
  mapping: 'stof',
  hoofdstuk: 'stof',
  toets: 'toets',
  toetsres: 'toets',
  toetsklaar: 'toets',
};
const sectionFor = (v) => SECTIONS[v.name] || null;

// Het kruimelpad boven de kop: Home, de schermen erboven en als laatste het scherm zelf, zonder
// link. Elk scherm behalve Home heeft er een.
function crumbsFor(v) {
  if (v.name === 'home') return [];
  const link = (view) => ({ text: nameOf(view), path: pathFor(view) });
  const up = [{ text: 'Home', path: to('home') }];
  if (v.name === 'topic') {
    const t = TOPIC[v.slug];
    up.push(link({ name: 'domain', slug: t.domain.slug }));
    if (v.oefen) return [...up, link({ name: 'topic', slug: t.slug }), { text: 'Oefenen' }];
  }
  if (v.name === 'kies' || v.name === 'stofoefen') up.push(link({ name: 'stof' }));
  if (v.name === 'mapping') up.push(link({ name: 'stof' }), link({ name: 'kies' }));
  if (v.name === 'hoofdstuk')
    up.push(link({ name: 'stof' }), link({ name: 'kies' }), link({ name: 'mapping', id: v.id }));
  if (v.name === 'toetsres' || v.name === 'toetsklaar') up.push(link({ name: 'toets' }));
  return [...up, { text: nameOf(v) }];
}

export { SITE, pathFor, to, viewFor, titleFor, nameOf, sectionFor, crumbsFor };
