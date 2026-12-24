// Figuren met maten (#453): een vlakke figuur met de lengtes erbij, en een figuur op roosterpapier. Dit staat
// niet in figures.js, want dat laadt bij het eerste bezoek van elke pagina mee. Alleen de onderwerpen over
// omtrek, oppervlakte en inhoud gebruiken dit, dus het komt in hun code.
//
// Een figuur is op schaal en hoogstens w pixels breed met de maten erbij. Zo krimpt hij ook op een scherm van
// 320 px niet, en blijven de getallen 14 px (in een voorbeeld bij de uitleg past 214 px). De kleuren komen uit de klassen bij .fig in styles.css, dus de
// donkere modus gaat vanzelf goed. De beschrijving (desc) maak je zelf, met alle maten uit de figuur erin en
// nooit de gevraagde waarde (#55). randZin() helpt daarbij.
import { esc } from './typeset.js';
import { attr, num } from './figures.js';

const r1 = (n) => n.toFixed(1);
// De breedte van een tekst van 14 px, ruim geschat.
const breed = (t) =>
  [...t].reduce((s, c) => s + (/[,.:;' ]/.test(c) ? 4 : /[mwMW]/.test(c) ? 12 : 8), 0);
const HH = 7; // de halve hoogte van een tekst van 14 px
const lijnSvg = (a, b, cls) =>
  `<line class="${cls}" x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}"/>`;

// Een punt [x, y, r] in een rand komt na een cirkelboog in plaats van een rechte zijde (#454): van het vorige punt
// naar dit punt, met straal r, hoogstens een halve cirkel. Met r > 0 gaat de boog tegen de klok in, met r < 0 met
// de klok mee. Bij het eerste punt is het de boog die de rand sluit. cirkel(x, y, r) geeft een hele cirkel.
const cirkel = (x, y, r) => [
  [x - r, y, r],
  [x + r, y, r],
];
// De rand als veelhoek: elke boog wordt n korte lijnstukken. Voor de grootte van de figuur, en om een omtrek of
// oppervlakte na te rekenen zonder π.
function randPunten(p, n = 60) {
  return p.flatMap((b, i) => {
    const a = p[(i + p.length - 1) % p.length],
      r = Math.abs(b[2] || 0);
    if (!r) return [[b[0], b[1]]];
    const [vx, vy] = [b[0] - a[0], b[1] - a[1]],
      l = Math.hypot(vx, vy),
      om = Math.sign(b[2]),
      // Het middelpunt ligt op de middelloodlijn: links van de richting bij een boog tegen de klok in.
      h = (om * Math.sqrt(Math.max(0, r * r - (l * l) / 4))) / l,
      m = [(a[0] + b[0]) / 2 - vy * h, (a[1] + b[1]) / 2 + vx * h],
      van = Math.atan2(a[1] - m[1], a[0] - m[0]),
      hoek = om * 2 * Math.asin(Math.min(1, l / (2 * r)));
    return Array.from({ length: n }, (_, k) =>
      k === n - 1
        ? [b[0], b[1]]
        : [
            m[0] + r * Math.cos(van + (hoek * (k + 1)) / n),
            m[1] + r * Math.sin(van + (hoek * (k + 1)) / n),
          ],
    );
  });
}

// Alle maten in een eigen eenheid, met y omhoog. Opties:
//  - vlakken: [{ p: [[x, y], ...], gaten: [[[x, y], ...]] }], gekleurde figuren met een rand. gaten zijn
//    figuren die eruit zijn. Een rand mag cirkelbogen hebben, zie hierboven.
//  - punten: [[x, y]], een stip, zoals bij het middelpunt van een cirkel.
//  - namen: [{ at: [x, y], t }], de naam van een deel, zoals I of II bij het verdelen.
//  - lijnen, stippel en hulp: [[p, q]], getrokken lijnen, gestippelde lijnen (zoals bij het verdelen) en dunne
//    hulplijnen (zoals van een hoek naar een maatlijn).
//  - maten: [{ van, tot, t, naar, lijn }], de maat t bij het lijnstuk van-tot. naar is de kant waar de maat staat,
//    zoals [0, 1] voor erboven; standaard weg van het midden van de figuur. Met lijn: true komt er een maatlijn
//    naast, voor een lengte die niet precies één zijde is.
//  - rooster: true tekent roosterpapier van 1 bij 1 achter de figuur, met een rand van één hokje eromheen.
//  - desc: de beschrijving voor een schermlezer. w en maxH: hoogstens zo breed en hoog, in pixels.
function maatFig({
  vlakken = [],
  namen = [],
  lijnen = [],
  stippel = [],
  hulp = [],
  maten = [],
  punten = [],
  rooster = false,
  desc,
  w = 230,
  maxH = 220,
}) {
  const alle = [
      ...vlakken.flatMap((v) => randPunten(v.p)),
      ...[...lijnen, ...stippel].flat(),
      ...maten.flatMap((m) => [m.van, m.tot]),
    ],
    xs = alle.map((p) => p[0]),
    ys = alle.map((p) => p[1]),
    rand = rooster ? 1 : 0,
    [x0, x1] = [Math.min(...xs) - rand, Math.max(...xs) + rand],
    [y0, y1] = [Math.min(...ys) - rand, Math.max(...ys) + rand],
    dx = x1 - x0 || 1,
    dy = y1 - y0 || 1,
    mid = [(x0 + x1) / 2, (y0 + y1) / 2];
  // De maten hebben een vaste grootte. Reken dus een paar keer uit hoeveel ruimte er voor de figuur overblijft.
  let s = Math.min(w / dx, maxH / dy) * 0.7,
    uit;
  for (let i = 0; i < 5; i++) {
    uit = opmaak(s);
    s = Math.min((w - (uit.W - dx * s)) / dx, (maxH - (uit.H - dy * s)) / dy);
  }
  if (rooster) s = Math.min(28, Math.floor(s));
  uit = opmaak(s);
  return `<svg class="fig" role="img" aria-label="${attr(desc)}" width="${uit.W}" height="${uit.H}" viewBox="${uit.vx} ${uit.vy} ${uit.W} ${uit.H}">${uit.o}</svg>`;

  function opmaak(s) {
    const P = ([x, y]) => [(x - x0) * s, (y1 - y) * s],
      xy = (p) => P(p).map(r1).join(' '),
      // In de figuur staat y omlaag, dus tegen de klok in is sweep 0.
      naarPunt = (p) => {
        const r = r1(Math.abs(p[2] || 0) * s);
        return p[2] ? `A${r} ${r} 0 0 ${p[2] > 0 ? 0 : 1} ${xy(p)}` : `L${xy(p)}`;
      },
      pad = (ps) =>
        `M${xy(ps[0])}${ps.slice(1).map(naarPunt).join('')}${ps[0][2] ? naarPunt(ps[0]) : ''}Z`,
      // Wat in beeld moet: [links, boven, rechts, onder].
      in_ = [0, 0, dx * s, dy * s],
      ruim = (x, y, hw = 0, hh = 0) => {
        in_[0] = Math.min(in_[0], x - hw);
        in_[1] = Math.min(in_[1], y - hh);
        in_[2] = Math.max(in_[2], x + hw);
        in_[3] = Math.max(in_[3], y + hh);
      };
    let o = '',
      teksten = '';
    const vormen = vlakken.map((v) => [v.p, ...(v.gaten || [])].map(pad).join(''));
    vormen.forEach((d) => (o += `<path class="sf" fill-rule="evenodd" d="${d}"/>`));
    if (rooster) {
      // Goed te zien, ook over de kleur heen en in de donkere modus: de leerling telt de hokjes.
      let r = '';
      for (let x = 0; x <= dx; x++) r += `M${r1(x * s)} 0V${r1(dy * s)}`;
      for (let y = 0; y <= dy; y++) r += `M0 ${r1(y * s)}H${r1(dx * s)}`;
      o += `<path class="ax" stroke-opacity="0.3" d="${r}"/>`;
    }
    vormen.forEach((d) => (o += `<path class="s" d="${d}"/>`));
    lijnen.forEach(([p, q]) => (o += lijnSvg(P(p), P(q), 's')));
    stippel.forEach(([p, q]) => (o += lijnSvg(P(p), P(q), 's d')));
    hulp.forEach(([p, q]) => (o += lijnSvg(P(p), P(q), 'hl')));
    punten.forEach((p) => {
      const [x, y] = P(p);
      o += `<circle class="dot" cx="${r1(x)}" cy="${r1(y)}" r="3"/>`;
    });
    namen.forEach(({ at, t }) => {
      const c = P(at);
      teksten += `<text class="tn" text-anchor="middle" x="${r1(c[0])}" y="${r1(c[1] + 5)}">${esc(t)}</text>`;
    });
    maten.forEach(({ van, tot, t, naar, lijn }) => {
      const A = P(van),
        B = P(tot),
        m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2],
        l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1,
        M = P(mid),
        weg = naar ? [naar[0], -naar[1]] : [m[0] - M[0], m[1] - M[1]],
        lab = typeof t === 'number' ? num(t) : String(t),
        hw = breed(lab) / 2;
      // De normaal van het lijnstuk, aan de kant van weg.
      let n = [-(B[1] - A[1]) / l, (B[0] - A[0]) / l];
      if (n[0] * weg[0] + n[1] * weg[1] < 0) n = [-n[0], -n[1]];
      const op = (p, k) => [p[0] + n[0] * k, p[1] + n[1] * k];
      if (lijn) {
        for (const [p, q] of [
          [op(A, 11), op(B, 11)],
          [op(A, 6), op(A, 16)],
          [op(B, 6), op(B, 16)],
        ]) {
          o += lijnSvg(p, q, 'ax');
          ruim(...p);
          ruim(...q);
        }
      }
      const c = op(m, (lijn ? 15 : 5) + Math.abs(n[0]) * hw + Math.abs(n[1]) * HH);
      ruim(...c, hw, HH);
      teksten += `<text class="tv" text-anchor="middle" x="${r1(c[0])}" y="${r1(c[1] + 5)}">${esc(lab)}</text>`;
    });
    const vx = Math.floor(in_[0] - 2),
      vy = Math.floor(in_[1] - 2);
    return {
      o: o + teksten,
      vx,
      vy,
      W: Math.ceil(in_[2] + 2 - vx),
      H: Math.ceil(in_[3] + 2 - vy),
    };
  }
}

// De rand van een veelhoek als zin voor een schermlezer, vanaf het eerste punt: '4 omhoog, 3 naar rechts en ...'.
// maat(i) geeft de tekst van zijde i, of niets als er in de figuur geen maat bij staat. Een schuine zijde krijgt
// de stap opzij en de stap omhoog of omlaag, zoals je die op roosterpapier telt.
function randZin(p, maat = (i, l) => num(l)) {
  const delen = p.map((a, i) => {
    const b = p[(i + 1) % p.length],
      [h, v] = [b[0] - a[0], b[1] - a[1]],
      opzij = h > 0 ? 'naar rechts' : 'naar links',
      op = v > 0 ? 'omhoog' : 'omlaag';
    if (h && v) return `schuin: ${num(Math.abs(h))} ${opzij} en ${num(Math.abs(v))} ${op}`;
    return `${maat(i, Math.abs(h || v)) || 'een stuk zonder maat'} ${h ? opzij : op}`;
  });
  return delen.join('; ');
}

export { maatFig, randZin, randPunten, cirkel };
