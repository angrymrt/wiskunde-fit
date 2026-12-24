// Bouwwerken van gelijke blokjes (#456): een tekening schuin van boven (bouwFig), een aanzicht op hokjes
// (vakjesFig) en een bovenaanzicht met hoogtegetallen (hoogteFig). Dit staat niet in figures.js, want dat laadt
// bij het eerste bezoek van elke pagina mee.
//
// Een bouwwerk is een lijst rijen h[rij][kolom] met de hoogte van elke stapel. Rij 0 staat vooraan en kolom 0
// links, zoals je ze van voren ziet. De hoogte 0 is een lege plek.
import { and, attr } from './figures.js';
import { esc } from './typeset.js';

const svg = (W, H, desc, o) =>
  `<svg class="fig" role="img" aria-label="${attr(desc)}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${o}</svg>`;
const tekst = (x, y, t, cls = 'tc') =>
  `<text class="${cls}" text-anchor="middle" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${esc(t)}</text>`;
const op = (h, x, y) => h[y]?.[x] ?? 0;

// De naam van een rij, voor een beschrijving: 'de voorste rij', 'rij 2 van voren', 'de achterste rij'.
const rijNaam = (y, n) =>
  y === 0 ? 'de voorste rij' : y === n - 1 ? 'de achterste rij' : `rij ${y + 1} van voren`;
// De hoogtes per rij, van voor naar achter en van links naar rechts. Zo is een vraag ook te maken zonder de figuur.
const hoogteZin = (h) =>
  h
    .map((r, y) => `${rijNaam(y, h.length)}: ${and(r.map((k) => (k ? String(k) : 'leeg')))}`)
    .join('; ');

// Van elke plek is de bovenkant (of de lege vloer) in bouwFig minstens half te zien. Je kijkt schuin van boven: elke
// stap naar voren is ook een stap naar rechts en een stap omlaag. Een blokje bedekt daardoor precies de helft van
// een bovenkant, een driehoek. Hoogstens twee plekken zijn half bedekt, anders is het zoeken. De ene helft kijkt eerst langs de plek ervoor, de andere eerst langs de plek rechts.
function allesZichtbaar(h) {
  const vrij = (x, y, k, [dx, dy]) => {
    for (let s = 0; s <= h.length + h[0].length; s++)
      if (op(h, x + s + dx, y - s - dy) > k + s || op(h, x + s + 1, y - s - 1) > k + s)
        return false;
    return true;
  };
  const bedekt = h.flatMap((r, y) =>
    r.map((k, x) => !vrij(x, y, k, [0, 1]) + !vrij(x, y, k, [1, 0])),
  );
  return !bedekt.includes(2) && bedekt.filter(Boolean).length <= 2;
}

// Een bouwwerk schuin van boven, met de voorkant linksonder en de rechterkant rechtsonder. Lege plekken op de vloer
// krijgen een lichte rand. u is de ribbe van een blokje in pixels.
function bouwFig(h, { u = 28 } = {}) {
  const [d, b] = [h.length, h[0].length],
    top = Math.max(...h.flat()),
    c = u * Math.cos(Math.PI / 6),
    rand = 4,
    // Bij een smal bouwwerk steken de namen van de kanten uit. Daarom is er links en rechts wat ruimte.
    links = 34,
    P = ([x, y, z]) => [links + (x + y) * c, rand + (top - z + (x - y + d) / 2) * u],
    W = Math.ceil(2 * links + (b + d) * c),
    H = Math.ceil(rand + (top + (b + d) / 2) * u + 20),
    vlak = (ps, extra) =>
      `<polygon ${extra} points="${ps
        .map((p) =>
          P(p)
            .map((n) => n.toFixed(1))
            .join(),
        )
        .join(' ')}"/>`;
  // Onder elk vlak ligt de kleur van de achtergrond, zodat er niets doorheen schijnt.
  const kleur = (ps, sterk) =>
    vlak(ps, 'class="bd"') + (sterk ? vlak(ps, `class="bd aan" fill-opacity="${sterk}"`) : '');
  let o = '';
  const plekken = h
    .flatMap((r, y) => r.map((k, x) => [x, y, k]))
    .sort((p, q) => p[0] - p[1] - (q[0] - q[1]));
  for (const [x, y, k] of plekken)
    if (!k)
      o += vlak(
        [[x, y, 0], [x + 1, y, 0], [x + 1, y + 1, 0], [x, y + 1, 0]],
        'class="gl gr" fill="none"',
      ); // prettier-ignore
  for (const [x, y, k] of plekken) {
    for (let z = 0; z < k; z++) {
      if (op(h, x, y - 1) <= z)
        o += kleur([[x, y, z], [x + 1, y, z], [x + 1, y, z + 1], [x, y, z + 1]], 0.25); // prettier-ignore
      if (op(h, x + 1, y) <= z)
        o += kleur([[x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1]], 0.6); // prettier-ignore
    }
    if (k) o += kleur([[x, y, k], [x + 1, y, k], [x + 1, y + 1, k], [x, y + 1, k]], 0); // prettier-ignore
  }
  const [vx, vy] = P([b / 2, 0, 0]),
    [rx, ry] = P([b, d / 2, 0]);
  o += tekst(vx - 18, vy + 22, 'voor') + tekst(rx + 20, ry + 22, 'rechts');
  return svg(
    W,
    H,
    `Bouwwerk van blokjes, schuin van boven gezien, met de kanten voor en rechts. De hoogte van elke stapel, van links naar rechts: ${hoogteZin(h)}.`,
    o,
  );
}

// Een aanzicht van een bouwwerk op een vast rooster van b bij hoog hokjes. vol(x, y) zegt of er een vierkantje is, met
// y = 0 onderaan. Alle keuzes bij een vraag krijgen hetzelfde rooster, zodat de grootte niets verraadt.
function vakjesFig(b, hoog, vol, desc, u = 30) {
  const m = 3,
    vak = (x, y, extra) =>
      `<rect ${extra} x="${m + x * u}" y="${m + (hoog - 1 - y) * u}" width="${u}" height="${u}"/>`;
  let onder = '',
    boven = '';
  for (let y = 0; y < hoog; y++)
    for (let x = 0; x < b; x++)
      if (vol(x, y)) boven += vak(x, y, 'class="sf"') + vak(x, y, 'class="s"');
      else onder += vak(x, y, 'class="gl gr" fill="none"');
  return svg(b * u + 2 * m, hoog * u + 2 * m, desc, onder + boven);
}
// Een vooraanzicht of zijaanzicht uit de hoogte van elke kolom.
const kolommenFig = (ks, b, hoog) =>
  vakjesFig(
    b,
    hoog,
    (x, y) => y < (ks[x] ?? 0),
    `Aanzicht. Aantal vierkantjes in elke kolom, van links naar rechts: ${and(ks.map(String))}.`,
  );
// Een bovenaanzicht: vloer[rij][kolom] is waar als daar een stapel staat.
const bovenFig = (vloer, b, hoog) =>
  vakjesFig(
    b,
    hoog,
    (x, y) => !!vloer[y]?.[x],
    `Aanzicht. Van links naar rechts: ${vloer
      .map(
        (r, y) => `${rijNaam(y, vloer.length)}: ${and(r.map((v) => (v ? 'vierkantje' : 'leeg')))}`,
      )
      .join('; ')}.`,
  );

// Het bovenaanzicht met in elk vierkantje hoe hoog de stapel daar is. De voorkant is onder.
function hoogteFig(h, { u = 36, label = 'Bovenaanzicht met hoogtegetallen' } = {}) {
  const [d, b] = [h.length, h[0].length],
    m = 3,
    W = b * u + 2 * m + 64,
    x0 = 14 + m,
    H = d * u + 2 * m + 20;
  let onder = '',
    boven = '';
  h.forEach((r, y) =>
    r.forEach((k, x) => {
      const [px, py] = [x0 + x * u, m + (d - 1 - y) * u],
        vak = (extra) => `<rect ${extra} x="${px}" y="${py}" width="${u}" height="${u}"/>`;
      if (k)
        boven +=
          vak('class="sf"') + vak('class="s"') + tekst(px + u / 2, py + u / 2 + 5.5, `${k}`, 'tt');
      else onder += vak('class="gl gr" fill="none"');
    }),
  );
  const namen =
    tekst(x0 + (b * u) / 2, H - 5, 'voor') +
    tekst(x0 + b * u + 26, m + (d * u) / 2 + 4.5, 'rechts');
  return svg(
    W,
    H,
    `${label}, met de kanten voor en rechts. Van links naar rechts: ${hoogteZin(h)}.`,
    onder + boven + namen,
  );
}

export { allesZichtbaar, bouwFig, kolommenFig, bovenFig, hoogteFig };
