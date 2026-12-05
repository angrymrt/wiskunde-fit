// Figuren voor goniometrie (#360): een rechthoekige driehoek in elke stand, een gelijkbenige driehoek
// met een loodlijn uit de top en een driehoek met een hoogtelijn, met hoekboogjes, de rechte hoek en
// zijden met een maat. Dit staat niet in figures.js, want dat laadt bij het eerste bezoek van elke
// pagina mee. Alleen de onderwerpen over goniometrie gebruiken dit, dus het komt in hun code.
//
// Een figuur is altijd op schaal: de verhouding van de zijden en de hoeken kloppen met de gegevens.
// De namen en maten staan zo dat ze elkaar en de lijnen niet raken (#63): elk label probeert een
// paar plekken en neemt de eerste die vrij is. De beschrijving voor een schermlezer noemt alleen wat
// in de figuur geschreven staat, dus nooit een gevraagde waarde (#55, #168).
import { esc } from './typeset.js';
import { attr, and, cap, num } from './figures.js';

const rad = (g) => (g * Math.PI) / 180;
const r1 = (n) => n.toFixed(1);
// Een zijde heet AB of BA: dezelfde sleutel voor allebei.
const zk = (s) => [...s].sort().join('');

// De breedte van een tekst van 14 px, ruim geschat, zodat een label nooit groter is dan zijn vak.
const breed = (t) =>
  [...t].reduce(
    (s, c) => s + (/[,.:;' ]/.test(c) ? 4 : c === '°' ? 6 : /[mwMW∠]/.test(c) ? 12 : 8),
    0,
  );
const HH = 7; // de halve hoogte van een tekst van 14 px

// Een tekst als label: een getal krijgt een komma.
const tekst = (t) => (typeof t === 'number' ? num(t) : String(t ?? ''));

// Rekenen met punten op het scherm, met y omlaag.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = (a) => Math.hypot(a[0], a[1]);
const unit = (a) => {
  const n = len(a) || 1;
  return [a[0] / n, a[1] / n];
};
const draai = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
// Hoe ver een vak met halve maten hw en hh reikt in de richting n.
const reik = (n, hw, hh = HH) => Math.abs(n[0]) * hw + Math.abs(n[1]) * hh;

// Raken twee vakken elkaar, met m pixels marge?
const raakVak = (a, b, m = 1.5) =>
  a.x0 < b.x1 + m && b.x0 < a.x1 + m && a.y0 < b.y1 + m && b.y0 < a.y1 + m;
// Snijdt het lijnstuk pq het vak, met m pixels marge? (Liang-Barsky)
function raakLijn([p, q], b, m = 1.5) {
  const dx = q[0] - p[0],
    dy = q[1] - p[1];
  let t0 = 0,
    t1 = 1;
  for (const [pp, qq] of [
    [-dx, p[0] - (b.x0 - m)],
    [dx, b.x1 + m - p[0]],
    [-dy, p[1] - (b.y0 - m)],
    [dy, b.y1 + m - p[1]],
  ]) {
    if (pp === 0) {
      if (qq < 0) return false;
    } else {
      const t = qq / pp;
      if (pp < 0) t0 = Math.max(t0, t);
      else t1 = Math.min(t1, t);
      if (t0 > t1) return false;
    }
  }
  return true;
}
const vak = ([x, y], hw) => ({ x0: x - hw, x1: x + hw, y0: y - HH, y1: y + HH, c: [x, y] });

// Zet de figuur in een van de 8 standen: k % 4 keer een kwartslag tegen de klok in, en bij k >= 4
// eerst gespiegeld. Daarna nog draai graden extra.
function zet(pts, k = 0, extra = 0) {
  const uit = {};
  for (const [n, [x0, y0]] of Object.entries(pts)) {
    let p = [k >= 4 ? -x0 : x0, y0];
    p = draai(p, (Math.PI / 2) * (k % 4) + rad(extra));
    uit[n] = p;
  }
  return uit;
}

// De algemene figuur waar de drie driehoeken op bouwen. Alle maten in de eenheid van de opgave,
// met y omhoog. Opties:
//  - pts: { A: [x, y] }, de punten met hun naam.
//  - lijnen: ['AB'], getrokken lijnstukken; stippel: ['CD'], gestippelde lijnstukken.
//  - rechts: [{ at, p, q }], een rechte hoek bij at, tussen de benen naar p en q.
//  - bogen: [{ at, p, q, t }], een hoekboogje bij at tussen p en q, met een label t (mag leeg).
//  - zijden: [{ a, b, t }], een maat bij het lijnstuk ab, zoals '5,2 cm' of 'x'.
//  - streepjes: ['AC', 'BC'], een streepje op het midden, voor zijden die even lang zijn.
//  - maatlijnen: [{ a, b, t }], een maatlijn naast het lijnstuk ab aan de buitenkant, met een streepje
//    bij elk uiteinde en de maat t in het midden. Zo lees je de maat als die van de hele zijde, ook als
//    er een punt op het midden van de zijde ligt (#364).
//  - desc: de beschrijving voor een schermlezer. Zonder desc maakt beschrijf() er een.
//  - w en maxH: hoogstens zo breed en hoog, in pixels, met de labels erbij.
function goniFig({
  pts,
  lijnen = [],
  stippel = [],
  rechts = [],
  bogen = [],
  zijden = [],
  streepjes = [],
  maatlijnen = [],
  desc,
  w = 300,
  maxH = 240,
}) {
  const K = Object.keys(pts);
  for (const g of [
    ...lijnen,
    ...stippel,
    ...streepjes,
    ...[...zijden, ...maatlijnen].map((z) => z.a + z.b),
  ])
    for (const k of g) if (!pts[k]) throw new Error(`Geen punt ${k} in de figuur`);
  const xs = K.map((k) => pts[k][0]),
    ys = K.map((k) => pts[k][1]),
    dx = Math.max(...xs) - Math.min(...xs) || 1,
    dy = Math.max(...ys) - Math.min(...ys) || 1;
  // Eerst op een ruwe schaal, dan zo dat de figuur met de labels erbij in w bij maxH past.
  let s = Math.min(w / dx, maxH / dy) * 0.7,
    uit;
  for (let i = 0; i < 4; i++) {
    uit = opmaak(s);
    const extraW = uit.W - dx * s,
      extraH = uit.H - dy * s,
      nieuw = Math.min((w - extraW) / dx, (maxH - extraH) / dy);
    if (Math.abs(nieuw - s) < 0.5) break;
    s = nieuw;
  }
  // Nu nog eens, verschoven, en de viewBox begint bij wat de laatste keer het meest links en boven stond.
  uit = opmaak(s, [uit.x0, uit.y0]);
  const label = desc || beschrijf({ pts, rechts, bogen, zijden });
  return `<svg class="fig" role="img" aria-label="${attr(label)}" width="${uit.W}" height="${uit.H}" viewBox="${uit.x0} ${uit.y0} ${uit.W} ${uit.H}">${uit.o}</svg>`;

  function opmaak(s, [ox, oy] = [0, 0]) {
    const P = Object.fromEntries(K.map((k) => [k, [pts[k][0] * s - ox, -pts[k][1] * s - oy]]));
    const segs = [...lijnen, ...stippel].map((g) => [P[g[0]], P[g[1]]]);
    // Wat een label niet mag raken: de lijnen, de rechte hoeken, de boogjes en de streepjes.
    const hind = [...segs],
      vakken = [];
    let o = '';
    lijnen.forEach((g) => (o += lijn(P[g[0]], P[g[1]], 's')));
    stippel.forEach((g) => (o += lijn(P[g[0]], P[g[1]], 's d')));
    rechts.forEach(({ at, p, q }) => {
      const A = P[at],
        a = unit(sub(P[p], A)).map((v) => v * 11),
        b = unit(sub(P[q], A)).map((v) => v * 11),
        h1 = [A[0] + a[0], A[1] + a[1]],
        h2 = [A[0] + a[0] + b[0], A[1] + a[1] + b[1]],
        h3 = [A[0] + b[0], A[1] + b[1]];
      o += `<path class="a1" d="M${r1(h1[0])} ${r1(h1[1])}L${r1(h2[0])} ${r1(h2[1])}L${r1(h3[0])} ${r1(h3[1])}"/>`;
      hind.push([h1, h2], [h2, h3]);
    });
    streepjes.forEach((g) => {
      const [A, B] = [P[g[0]], P[g[1]]],
        m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2],
        n = unit([-(B[1] - A[1]), B[0] - A[0]]),
        a = [m[0] + n[0] * 5, m[1] + n[1] * 5],
        b = [m[0] - n[0] * 5, m[1] - n[1] * 5];
      o += lijn(a, b, 's');
      hind.push([a, b]);
    });
    // Het midden van de figuur: een label van een zijde staat liever aan de buitenkant.
    const mid = [
      K.reduce((t, k) => t + P[k][0], 0) / K.length,
      K.reduce((t, k) => t + P[k][1], 0) / K.length,
    ];
    // Hoeveel een vak raakt: andere vakken en lijnen.
    const rakers = (b, extra = []) =>
      vakken.filter((v) => raakVak(v, b)).length +
      [...hind, ...extra].filter((g) => raakLijn(g, b)).length;
    // De eerste kandidaat die niets raakt. Is er geen, dan die met het minste dat hij raakt (bij
    // gelijk de eerste). Met van mogen alleen kandidaten dichter bij dat punt dan bij een ander punt.
    const kies = (kandidaten, hw, van) => {
      const pos = (c) => c.pos || c,
        eigen = van
          ? kandidaten.filter((c) =>
              K.every((k) => P[k] === van || len(sub(pos(c), van)) < len(sub(pos(c), P[k]))),
            )
          : kandidaten,
        lijst = eigen.length ? eigen : kandidaten;
      let best = lijst[0],
        min = Infinity;
      for (const c of lijst) {
        const n = rakers(vak(pos(c), hw), c.extra);
        if (n === 0) return c;
        if (n < min) [best, min] = [c, n];
      }
      return best;
    };

    // De maatlijnen, aan de buitenkant van hun zijde: eerst de lijnen, zodat de namen ze ontwijken.
    const maten = maatlijnen.map(({ a, b, t }) => {
      const A = P[a],
        B = P[b],
        mm = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      let n = unit([-(B[1] - A[1]), B[0] - A[0]]);
      if ((mm[0] - mid[0]) * n[0] + (mm[1] - mid[1]) * n[1] < 0) n = [-n[0], -n[1]];
      const op = (p, k) => [p[0] + n[0] * k, p[1] + n[1] * k],
        stukken = [
          [op(A, 28), op(B, 28)],
          [op(A, 22), op(A, 34)],
          [op(B, 22), op(B, 34)],
        ];
      stukken.forEach(([p, q]) => (o += lijn(p, q, 'ax')));
      hind.push(...stukken);
      return { n, p: stukken[0][0], q: stukken[0][1], t };
    });

    // 1. De namen van de punten, aan de buitenkant: weg van de buren waar een lijn naartoe loopt.
    let teksten = '';
    K.forEach((k) => {
      const A = P[k],
        buren = [];
      for (const [p, q] of segs) {
        if (p === A) buren.push(q);
        else if (q === A) buren.push(p);
        else if (opLijn(A, p, q)) buren.push(p, q);
      }
      let dir = unit(buren.reduce((t, b) => sub(t, unit(sub(b, A))), [0, 0]));
      if (!len(dir) || !buren.length) dir = unit(sub(A, mid));
      if (!len(dir)) dir = [0, -1];
      const hw = breed(k) / 2,
        kand = [];
      for (const extra of [0, 4])
        for (const a of [0, 25, -25, 50, -50, 75, -75]) {
          const d = draai(dir, rad(a));
          kand.push([
            A[0] + d[0] * (6 + extra + reik(d, hw)),
            A[1] + d[1] * (6 + extra + reik(d, hw)),
          ]);
        }
      const c = kies(kand, hw, A);
      vakken.push(vak(c, hw));
      teksten += `<text class="ti" text-anchor="middle" x="${r1(c[0])}" y="${r1(c[1] + 5)}">${esc(k)}</text>`;
    });

    // 2. De hoekboogjes, met hun label binnen de hoek, net voorbij het boogje.
    bogen.forEach(({ at, p, q, t }) => {
      const A = P[at],
        u = unit(sub(P[p], A)),
        v = unit(sub(P[q], A)),
        th = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))),
        m = unit([u[0] + v[0], u[1] + v[1]]),
        lab = tekst(t),
        hw = breed(lab) / 2,
        // Hoe ver een label van het hoekpunt moet staan om de benen niet te raken.
        nu = unit(
          sub(
            m,
            u.map((x) => x * (m[0] * u[0] + m[1] * u[1])),
          ),
        ),
        nv = unit(
          sub(
            m,
            v.map((x) => x * (m[0] * v[0] + m[1] * v[1])),
          ),
        ),
        sh = Math.sin(th / 2) || 1;
      let r = 18;
      if (lab) {
        const d0 = Math.max(18 + 3 + reik(m, hw), (reik(nu, hw) + 4) / sh, (reik(nv, hw) + 4) / sh),
          kand = [1, 1.2, 1.45, 1.75, 0.7, 0.45, 0.25].map((f) => {
            const d = Math.max(d0 * f, 18 + 3 + reik(m, hw)),
              rr = Math.max(18, Math.min(30, d - reik(m, hw) - 3));
            return { pos: [A[0] + m[0] * d, A[1] + m[1] * d], r: rr, extra: boog(A, u, v, rr) };
          }),
          c = kies(kand, hw, A);
        r = c.r;
        vakken.push(vak(c.pos, hw));
        teksten += `<text class="tv${/^[a-zα-ω]°?$/.test(lab) ? ' ti' : ''}" text-anchor="middle" x="${r1(c.pos[0])}" y="${r1(c.pos[1] + 5)}">${esc(lab)}</text>`;
      }
      const a1 = Math.atan2(u[1], u[0]),
        a2 = Math.atan2(v[1], v[0]);
      let da = a2 - a1;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      const sx = A[0] + r * u[0],
        sy = A[1] + r * u[1],
        ex = A[0] + r * v[0],
        ey = A[1] + r * v[1];
      o += `<path class="a1" d="M${r1(sx)} ${r1(sy)}A${r1(r)} ${r1(r)} 0 0 ${da > 0 ? 1 : 0} ${r1(ex)} ${r1(ey)}"/>`;
      hind.push(...boog(A, u, v, r));
    });

    // 3. De maten bij de zijden: liefst in het midden aan de buitenkant, anders iets opgeschoven.
    zijden.forEach(({ a, b, t }) => {
      const lab = tekst(t);
      if (!lab) return;
      const A = P[a],
        B = P[b],
        hw = breed(lab) / 2;
      let n = unit([-(B[1] - A[1]), B[0] - A[0]]);
      const mm = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      if ((mm[0] - mid[0]) * n[0] + (mm[1] - mid[1]) * n[1] < 0) n = [-n[0], -n[1]];
      const kand = [];
      for (const kant of [1, -1])
        for (const f of [0.5, 0.38, 0.62, 0.26, 0.74]) {
          const nn = [n[0] * kant, n[1] * kant],
            d = 7 + reik(nn, hw);
          kand.push([A[0] + (B[0] - A[0]) * f + nn[0] * d, A[1] + (B[1] - A[1]) * f + nn[1] * d]);
        }
      const c = kies(kand, hw);
      vakken.push(vak(c, hw));
      teksten += `<text class="tv${/^[a-z]$/.test(lab) ? ' ti' : ''}" text-anchor="middle" x="${r1(c[0])}" y="${r1(c[1] + 5)}">${esc(lab)}</text>`;
    });

    // 4. De maat bij een maatlijn: buiten de lijn, liefst in het midden.
    maten.forEach(({ n, p, q, t }) => {
      const lab = tekst(t);
      if (!lab) return;
      const hw = breed(lab) / 2,
        d = 5 + reik(n, hw),
        kand = [0.5, 0.38, 0.62, 0.26, 0.74].map((f) => [
          p[0] + (q[0] - p[0]) * f + n[0] * d,
          p[1] + (q[1] - p[1]) * f + n[1] * d,
        ]),
        c = kies(kand, hw);
      vakken.push(vak(c, hw));
      teksten += `<text class="tv" text-anchor="middle" x="${r1(c[0])}" y="${r1(c[1] + 5)}">${esc(lab)}</text>`;
    });

    // Alles verschuiven zodat de figuur met de labels erbij in beeld staat, met 4 pixels rand.
    const eind = maten.flatMap(({ n, p, q }) =>
        [p, q].map((e) => [e[0] + n[0] * 6, e[1] + n[1] * 6]),
      ),
      xa = [
        ...K.map((k) => P[k][0]),
        ...eind.map((e) => e[0]),
        ...vakken.flatMap((v) => [v.x0, v.x1]),
      ],
      ya = [
        ...K.map((k) => P[k][1]),
        ...eind.map((e) => e[1]),
        ...vakken.flatMap((v) => [v.y0, v.y1]),
      ],
      x0 = Math.floor(Math.min(...xa) - 4),
      y0 = Math.floor(Math.min(...ya) - 4),
      W = Math.ceil(Math.max(...xa) + 4 - x0),
      H = Math.ceil(Math.max(...ya) + 4 - y0);
    return { o: o + teksten, W, H, x0, y0 };
  }
}
const lijn = (a, b, cls) =>
  `<line class="${cls}" x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}"/>`;
// Ligt het punt a op het lijnstuk pq, tussen p en q in?
function opLijn(a, p, q) {
  const d = sub(q, p),
    l2 = d[0] * d[0] + d[1] * d[1],
    t = ((a[0] - p[0]) * d[0] + (a[1] - p[1]) * d[1]) / l2,
    x = (d[0] * (a[1] - p[1]) - d[1] * (a[0] - p[0])) / Math.sqrt(l2);
  return Math.abs(x) < 0.5 && t > 0.01 && t < 0.99;
}
// Een boogje als lijnstukjes, om te kijken of een label het raakt.
function boog(A, u, v, r) {
  const a1 = Math.atan2(u[1], u[0]);
  let da = Math.atan2(v[1], v[0]) - a1;
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da < -Math.PI) da += 2 * Math.PI;
  const p = (i) => [A[0] + r * Math.cos(a1 + (da * i) / 8), A[1] + r * Math.sin(a1 + (da * i) / 8)];
  return [...Array(8)].map((_, i) => [p(i), p(i + 1)]);
}

// De zinnen over de maten, de rechte hoeken en de boogjes; begin is de eerste zin. Een rechte hoek met
// genoemd staat al in die eerste zin. Een boogje met hoekpunt is de hele hoek van de driehoek, en heet
// dus kort hoek A, zoals ∠A in het boek; anders heet het met drie letters, zoals hoek ACD.
function beschrijf({ pts, rechts, bogen, zijden, begin }) {
  const hoek = ({ at, p, q }, alleen) => (alleen ? `hoek ${at}` : `hoek ${p}${at}${q}`),
    out = [begin || `Figuur met de punten ${and(Object.keys(pts))}.`],
    maten = zijden.filter((z) => tekst(z.t)).map(({ a, b, t }) => `${a}${b} = ${tekst(t)}`);
  if (maten.length) out.push(`Lengtes: ${and(maten)}.`);
  const metNaam = rechts.filter((r) => !r.genoemd);
  if (metNaam.length)
    out.push(
      cap(`${and(metNaam.map((r) => hoek(r)))} ${metNaam.length > 1 ? 'zijn' : 'is'} recht.`),
    );
  for (const b of bogen) {
    const lab = tekst(b.t);
    out.push(cap(`${hoek(b, b.hoekpunt)} heeft een boogje${lab ? ` met ${lab}` : ''}.`));
  }
  return out.join(' ');
}

// Een boogje { at: 'A', t: '31°' } in driehoek L: zonder p en q tussen de twee zijden bij at.
function maakBogen(bogen, L) {
  return (bogen ? (Array.isArray(bogen) ? bogen : [bogen]) : []).map((b) => {
    if (b.p) return { ...b };
    if (!L.includes(b.at)) throw new Error(`Geen hoekpunt ${b.at} in driehoek ${L}`);
    const [p, q] = [...L].filter((k) => k !== b.at);
    return { ...b, p, q, hoekpunt: true };
  });
}
// labels { AB: '5,2 cm', BC: '' } als zijden voor goniFig; een zijde moet in de figuur staan.
function maakZijden(labels, mag) {
  return Object.entries(labels || {}).map(([k, t]) => {
    if (k.length !== 2 || !mag.includes(zk(k))) throw new Error(`Geen zijde ${k} in de figuur`);
    return { a: k[0], b: k[1], t };
  });
}

// Een rechthoekige driehoek. Opties:
//  - L: de namen van de hoekpunten, zoals 'ABC' of 'PQR'.
//  - recht: het hoekpunt met de rechte hoek, standaard de laatste letter van L.
//  - maten: twee zijden, zoals { AC: 9, BC: 5 } of { AB: 10, BC: 6 }, of één zijde met een hoek in
//    hoeken, zoals maten: { AB: 10 } met hoeken: { A: 31 }. Alleen voor de vorm: wat in de figuur
//    staat, geef je in labels.
//  - stand: 0 tot en met 11. Bij 0-3 ligt de rechte hoek linksonder, rechtsonder, rechtsboven en
//    linksboven; 4-7 zijn die standen gespiegeld, zodat de andere rechthoekszijde horizontaal ligt.
//    Bij 8-11 ligt de schuine zijde horizontaal, met de rechte hoek erboven (8, 10) of eronder (9, 11).
//  - draai: nog zoveel graden extra tegen de klok in, voor een scheve stand.
//  - labels: { AB: '5,2 cm', BC: 'x', AC: '' }, wat bij een zijde staat; een lege zijde krijgt niets.
//  - boog: { at: 'A', t: '31°' }, of een lijst; t mag ook 'x°' of leeg zijn.
// Voorbeeld: goniTri({ L: 'ABC', maten: { AC: 9, BC: 5 }, stand: 2, labels: { AC: '9 cm', BC: 'x' },
// boog: { at: 'A', t: '29°' } }).
function goniTri({
  L = 'ABC',
  recht = L[2],
  maten,
  hoeken = {},
  stand = 0,
  draai: extra = 0,
  labels = {},
  boog: bogen,
  w,
  maxH,
}) {
  if (L.length !== 3 || !L.includes(recht)) throw new Error(`Geen rechte hoek ${recht} in ${L}`);
  if (!(stand >= 0 && stand <= 11 && Number.isInteger(stand)))
    throw new Error(`Stand ${stand} bestaat niet`);
  const [P, Q] = [...L].filter((k) => k !== recht),
    m = Object.fromEntries(Object.entries(maten || {}).map(([k, v]) => [zk(k), v]));
  // p = RP en q = RQ zijn de rechthoekszijden, c = PQ is de schuine zijde.
  let p = m[zk(recht + P)],
    q = m[zk(recht + Q)],
    c = m[zk(P + Q)];
  const hoekP = hoeken[P] ?? (hoeken[Q] != null ? 90 - hoeken[Q] : null);
  if (hoekP != null) {
    if (!(hoekP > 0 && hoekP < 90)) throw new Error(`Hoek ${P} moet tussen 0° en 90° liggen`);
    const tn = Math.tan(rad(hoekP)); // q / p
    if (p != null) [q, c] = [p * tn, p / Math.cos(rad(hoekP))];
    else if (q != null) [p, c] = [q / tn, q / Math.sin(rad(hoekP))];
    else if (c != null) [p, q] = [c * Math.cos(rad(hoekP)), c * Math.sin(rad(hoekP))];
  } else if (p != null && q != null) c = Math.hypot(p, q);
  else if (p != null && c != null) q = Math.sqrt(c * c - p * p);
  else if (q != null && c != null) p = Math.sqrt(c * c - q * q);
  if (!(p > 0 && q > 0) || [p, q, c].filter((x) => x != null).length < 2)
    throw new Error(`De maten ${JSON.stringify(maten)} geven geen rechthoekige driehoek ${L}`);
  // Bij een veel scherpere driehoek is de figuur te plat of te smal om nog te lezen.
  if (Math.max(p / q, q / p) > 8)
    throw new Error(
      `De rechthoekszijden ${p} en ${q} verhouden zich meer dan 8 tegen 1: kies een hoek tussen 7,2° en 82,8°`,
    );
  c = Math.hypot(p, q);
  let pts;
  if (stand < 8)
    pts = zet(
      {
        [recht]: [0, 0],
        [P]: [p, 0],
        [Q]: [0, q],
      },
      stand,
      extra,
    );
  else
    pts = zet(
      {
        [P]: [0, 0],
        [Q]: [c, 0],
        [recht]: [(p * p) / c, (p * q) / c],
      },
      [0, 2, 4, 6][stand - 8],
      extra,
    );
  const zijden = maakZijden(labels, [zk(P + Q), zk(recht + P), zk(recht + Q)]),
    bg = maakBogen(bogen, L),
    rechts = [{ at: recht, p: P, q: Q, genoemd: true }];
  const desc = beschrijf({
    pts,
    rechts,
    bogen: bg,
    zijden,
    begin: `Rechthoekige driehoek ${L} met de rechte hoek bij ${recht}.`,
  });
  return goniFig({
    pts,
    lijnen: [P + Q, Q + recht, recht + P],
    rechts,
    bogen: bg,
    zijden,
    desc,
    w,
    maxH,
  });
}

// Een gelijkbenige driehoek met de loodlijn uit de top op de basis. Opties:
//  - L: de namen van de hoekpunten; top: het hoekpunt tegenover de basis, standaard de laatste.
//  - voet: de naam van het voetpunt van de loodlijn, standaard 'D'.
//  - basis en been, of basis en basishoek (in graden): alleen voor de vorm.
//  - stand: 0 tot en met 7. Bij 0 ligt de basis onder met de top erboven; 1-3 zijn telkens een
//    kwartslag verder tegen de klok in; 4-7 zijn die standen gespiegeld. draai: zoals bij goniTri.
//  - loodlijn: 'stippel' (standaard) of 'lijn'.
//  - streepjes: true (standaard) zet een streepje op de twee benen, die even lang zijn.
//  - labels: zoals bij goniTri, ook voor de loodlijn (CD) en de halve basis (AD, DB).
//  - maatBasis: true zet de maat van de basis AB bij een maatlijn onder de hele basis, en niet bij de
//    zijde zelf. Daar staat ook het voetpunt, en dan lees je de maat makkelijk als die van de helft (#364).
//  - boog: zoals bij goniTri; een deel van de tophoek is { at: 'C', p: 'A', q: 'D', t: 'x°' }.
function gelijkbenigFig({
  L = 'ABC',
  top = L[2],
  voet = 'D',
  basis,
  been,
  basishoek,
  stand = 0,
  draai: extra = 0,
  loodlijn = 'stippel',
  streepjes = true,
  labels = {},
  maatBasis = false,
  boog: bogen,
  w,
  maxH,
}) {
  if (L.length !== 3 || !L.includes(top) || L.includes(voet))
    throw new Error(`Geen top ${top} of een dubbele naam ${voet} in ${L}`);
  if (!(stand >= 0 && stand <= 7 && Number.isInteger(stand)))
    throw new Error(`Stand ${stand} bestaat niet`);
  const [A, B] = [...L].filter((k) => k !== top),
    h =
      basishoek != null
        ? (basis / 2) * Math.tan(rad(basishoek))
        : Math.sqrt(been * been - (basis * basis) / 4);
  if (!(basis > 0 && h > 0)) throw new Error('Deze maten geven geen gelijkbenige driehoek');
  const pts = zet(
    { [A]: [-basis / 2, 0], [B]: [basis / 2, 0], [top]: [0, h], [voet]: [0, 0] },
    stand,
    extra,
  );
  const zijden = maakZijden(labels, [
      zk(A + B),
      zk(A + top),
      zk(B + top),
      zk(top + voet),
      zk(A + voet),
      zk(B + voet),
    ]),
    basisMaat = maatBasis ? zijden.filter((z) => zk(z.a + z.b) === zk(A + B)) : [],
    bg = maakBogen(bogen, L),
    rechts = [{ at: voet, p: top, q: B, genoemd: true }],
    lood = top + voet,
    stip = loodlijn === 'stippel';
  const desc = beschrijf({
    pts,
    rechts,
    bogen: bg,
    zijden,
    begin:
      `Gelijkbenige driehoek ${L} met ${A}${top} en ${B}${top} even lang${streepjes ? ' (met een streepje)' : ''}. ` +
      `Van ${top} naar ${voet} op ${A}${B} loopt de ${stip ? 'gestippelde ' : ''}loodlijn ${lood}, met de rechte hoek bij ${voet}.`,
  });
  return goniFig({
    pts,
    lijnen: [A + B, B + top, top + A, ...(stip ? [] : [lood])],
    stippel: stip ? [lood] : [],
    rechts,
    bogen: bg,
    zijden: zijden.filter((z) => !basisMaat.includes(z)),
    maatlijnen: basisMaat,
    streepjes: streepjes ? [top + A, top + B] : [],
    desc,
    w,
    maxH,
  });
}

// Een driehoek met de hoogtelijn uit de top op de basis, voor een hulplijn in een driehoek zonder
// rechte hoek. Opties:
//  - L: de namen; de basis is L[0]L[1] en de top L[2]. voet: het voetpunt, standaard 'D'.
//  - hoeken: { A: 40, B: 65 }, de hoeken bij de basis in graden: alleen voor de vorm. Is een van de
//    twee stomp, dan ligt het voetpunt op het verlengde van de basis, en dat stuk is gestippeld.
//  - stand, draai, labels en boog: zoals bij gelijkbenigFig. hoogte: 'stippel' of 'lijn'.
function hoogteFig({
  L = 'ABC',
  voet = 'D',
  hoeken,
  stand = 0,
  draai: extra = 0,
  hoogte = 'stippel',
  labels = {},
  boog: bogen,
  w,
  maxH,
}) {
  const [A, B, C] = L;
  if (L.length !== 3 || L.includes(voet)) throw new Error(`Een dubbele naam ${voet} in ${L}`);
  if (!(stand >= 0 && stand <= 7 && Number.isInteger(stand)))
    throw new Error(`Stand ${stand} bestaat niet`);
  const a = hoeken?.[A],
    b = hoeken?.[B];
  if (!(a > 0 && b > 0 && a + b < 180) || a === 90 || b === 90)
    throw new Error(`De hoeken ${JSON.stringify(hoeken)} geven geen driehoek met een hoogtelijn`);
  // Basis AB = 1, en met de sinusregel AC = sin(B) / sin(A + B).
  const ac = Math.sin(rad(b)) / Math.sin(rad(a + b)),
    top = [ac * Math.cos(rad(a)), ac * Math.sin(rad(a))],
    pts = zet({ [A]: [0, 0], [B]: [1, 0], [C]: top, [voet]: [top[0], 0] }, stand, extra);
  const buiten = a > 90 ? A : b > 90 ? B : null,
    zijden = maakZijden(labels, [
      zk(A + B),
      zk(A + C),
      zk(B + C),
      zk(C + voet),
      zk(A + voet),
      zk(B + voet),
    ]),
    bg = maakBogen(bogen, L),
    rechts = [{ at: voet, p: C, q: buiten === A ? B : buiten === B ? A : B, genoemd: true }],
    lood = C + voet,
    stip = hoogte === 'stippel';
  const desc = beschrijf({
    pts,
    rechts,
    bogen: bg,
    zijden,
    begin:
      `Driehoek ${L}. Van ${C} naar ${voet} loopt de ${stip ? 'gestippelde ' : ''}hoogtelijn ${lood}, met de rechte hoek bij ${voet}. ` +
      (buiten
        ? `${voet} ligt op het gestippelde verlengde van ${A}${B}, voorbij ${buiten}.`
        : `${voet} ligt op ${A}${B}.`),
  });
  return goniFig({
    pts,
    lijnen: [A + B, B + C, C + A, ...(stip ? [] : [lood])],
    stippel: [...(stip ? [lood] : []), ...(buiten ? [buiten + voet] : [])],
    rechts,
    bogen: bg,
    zijden,
    desc,
    w,
    maxH,
  });
}

export { goniFig, goniTri, gelijkbenigFig, hoogteFig };
