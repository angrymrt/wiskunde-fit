// Figuren voor lijnen, hoeken en graden (#398): lijnen, halve lijnen en lijnstukken, een losse hoek,
// lijnen door één punt met genummerde deelhoeken, en driehoeken met hun hoeken. Dit staat niet in
// figures.js, want dat laadt bij het eerste bezoek van elke pagina mee. Alleen de onderwerpen over
// hoeken gebruiken dit, dus het komt in hun code.
//
// Alles bouwt op hoekFig(). geo() in figures.js kent geen getallen bij een boogje, geen tekens voor
// gelijke hoeken en geen lijnen die doorlopen, en zet labels op een vaste plek. Hier probeert elk
// label een paar plekken en neemt het de eerste die vrij is, zoals in gonifiguren.js (#63).
//
// De beschrijving voor een schermlezer noemt alleen wat je in de figuur ziet, dus nooit een gevraagde
// waarde (#55). Wil een vraag minder zeggen, zet dan stil: true bij een lijn of hoek, of geef desc mee:
// een eigen tekst, of een functie die de lijst met zinnen krijgt en de tekst teruggeeft.
import { esc } from './typeset.js';
import { attr, and, cap, num } from './figures.js';
import {
  GEO,
  UIT_H,
  geodriehoek,
  halfVenster,
  opDeBoog,
  uitMidden,
  uitsnede,
} from './geodriehoek.js';

const rad = (g) => (g * Math.PI) / 180;
const r1 = (n) => n.toFixed(1);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const len = (a) => Math.hypot(a[0], a[1]);
const unit = (a) => {
  const n = len(a) || 1;
  return [a[0] / n, a[1] / n];
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
// Een punt op lengte l in de richting van g graden, tegen de klok in vanaf rechts (y omhoog).
const opRichting = ([x, y], g, l = 1) => [x + l * Math.cos(rad(g)), y + l * Math.sin(rad(g))];

// De breedte van een tekst, ruim geschat: 14 px voor namen en graden, 13 px voor de nummers.
const breed = (t) =>
  [...t].reduce(
    (s, c) => s + (/[,.:;' ]/.test(c) ? 4 : c === '°' ? 6 : /[mwMW]/.test(c) ? 12 : 8),
    0,
  );
const breedNr = (t) => 7.5 * t.length;
const HH = 7; // de halve hoogte van een tekst van 14 px
const HN = 6.5; // en van een nummer van 13 px
const reik = (n, hw, hh = HH) => Math.abs(n[0]) * hw + Math.abs(n[1]) * hh;
const vak = ([x, y], hw, hh = HH) => ({ x0: x - hw, x1: x + hw, y0: y - hh, y1: y + hh });
const raakVak = (a, b, m = 1.5) =>
  a.x0 < b.x1 + m && b.x0 < a.x1 + m && a.y0 < b.y1 + m && b.y0 < a.y1 + m;
// De afstand van het punt c tot het lijnstuk pq.
function afstand(c, [p, q]) {
  const d = sub(q, p),
    t = Math.max(0, Math.min(1, dot(sub(c, p), d) / (dot(d, d) || 1)));
  return len(sub(c, add(p, mul(d, t))));
}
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
// Hoe ver het midden van een vak in de richting dir moet liggen om het been leg niet te raken.
function nodig(dir, leg, hw, hh, gap) {
  const c = dot(dir, leg);
  if (c <= 0) return 0;
  const sn = Math.sqrt(Math.max(0, 1 - c * c)) || 1e-9;
  return (reik(unit(sub(dir, mul(leg, c))), hw, hh) + gap) / sn;
}
// Snijpunt van de lijn door a en b met de lijn door c en d.
function snijpunt(a, b, c, d) {
  const r = sub(b, a),
    s = sub(d, c),
    n = r[0] * s[1] - r[1] * s[0],
    t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / n;
  return add(a, mul(r, t));
}

// Kruisen de lijnstukken ac en pq elkaar, niet in a zelf?
function kruist(a, c, p, q) {
  const r = sub(c, a),
    s = sub(q, p),
    n = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(n) < 1e-9) return false;
  const t = ((p[0] - a[0]) * s[1] - (p[1] - a[1]) * s[0]) / n,
    u = ((p[0] - a[0]) * r[1] - (p[1] - a[1]) * r[0]) / n;
  return t > 1e-3 && t <= 1 && u >= 0 && u <= 1;
}

const TEKENS = { x: '×', '×': '×', '.': '•', '•': '•', o: '○', '○': '○' };
const TEKENNAAM = { '×': 'een kruisje', '•': 'een bolletje', '○': 'een rondje' };
const TEL = ['geen', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht'];
const lijnSvg = (a, b, cls) =>
  `<line class="${cls}" x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}"/>`;

// De algemene figuur. Alle maten in een eigen eenheid, met y omhoog. Opties:
//  - pts: { A: [x, y] }, de punten. Een naam die met _ begint, zoals _1, is een hulppunt: dat krijgt
//    geen naam in de figuur en staat niet in de beschrijving.
//  - lijnen: [{ p, q, soort, naam, pijl, verder, stippel, stil }], of 'AB' voor lijnstuk AB.
//    soort is 'stuk' (van p tot q), 'half' (begint bij p en loopt voorbij q door) of 'lijn' (loopt
//    aan beide kanten door). verder is hoeveel keer pq een lijn of halve lijn doorloopt, standaard
//    0,3. naam is de kleine letter, zoals k. pijl: 1 of 2 pijltjes voor evenwijdige lijnen, in de
//    richting van p naar q.
//  - hoeken: [{ at, p, q, t, nr, teken, recht, boog, bogen, groot, kort, naam, welke, stil }], de hoek
//    bij at tussen de benen naar p en naar q: de kleinste van de twee, en bij een gestrekte hoek die
//    van p tegen de klok in naar q. Met groot: true de andere, groter dan 180°.
//      t: de tekst bij het boogje, zoals '35°' of 'x'. nr: het nummer van een deelhoek, zoals 1 voor
//      A₁, klein bij het hoekpunt. teken: '×', '•' of '○' (of x, . en o) op het boogje, voor hoeken
//      die even groot zijn. recht: het rechtehoekteken. boog: een boogje zonder tekst; bij t en teken
//      staat er altijd een, bij recht niet. bogen: 2 of 3 boogjes.
//      In de beschrijving heet een hoek hoek A₁ (met nr), hoek A (met kort) of hoek BAC, of naam.
//      Een hoek met nr en zichtbare p en q krijgt de zin "Hoek A1 is hoek BAC", behalve met welke: false.
//  - stippen: de punten met een stip. Standaard alle punten met een naam en de eindpunten van
//    lijnstukken en halve lijnen.
//  - noem: false beschrijft de lijnen zoals je ze ziet, zonder te zeggen of het een lijn, halve lijn
//    of lijnstuk is, voor een vraag die dat vraagt.
//  - begin: de eerste zin van de beschrijving; desc: zie boven.
//  - w en maxH: ongeveer zo breed en hoog, in pixels. Labels kunnen er een paar pixels buiten vallen. Past
//    een getal niet vrij in zijn hoek, dan wordt de figuur groter getekend, hoogstens 1,75 keer.
//  - ruim: [[x, y]], punten die ook in beeld moeten, en extra({ P, s }): SVG die bovenop komt. P geeft
//    bij een naam of [x, y] de plek in pixels, s is het aantal pixels per eenheid. Zo kan een latere
//    functie een geodriehoek over een hoek leggen.
function hoekFig(opties) {
  // Past een getal niet vrij binnen zijn hoek, dan tekenen we de figuur groter.
  let beste;
  for (const groter of GROTER) {
    const f = teken(opties, groter);
    if (!beste || f.slecht < beste.slecht) beste = f;
    if (!f.slecht) break;
  }
  // Voor de test dat elk getal in zijn eigen hoek staat.
  hoekFig.kijk?.(beste);
  return beste.svg;
}
const GROTER = [1, 1.15, 1.3, 1.5, 1.75];

function teken(
  {
    pts,
    lijnen = [],
    hoeken = [],
    stippen,
    noem = true,
    begin = '',
    desc,
    w = 300,
    maxH = 240,
    ruim = [],
    extra,
  },
  groter,
) {
  const K = Object.keys(pts),
    zie = (k) => k[0] !== '_',
    Ls = lijnen.map((l) =>
      typeof l === 'string' ? { p: l[0], q: l[1], soort: 'stuk' } : { soort: 'stuk', ...l },
    ),
    Hs = hoeken.map((h) => {
      if (h.teken && !TEKENS[h.teken]) throw new Error(`hoekFig: onbekend teken ${h.teken}`);
      return { ...h, teken: h.teken && TEKENS[h.teken] };
    });
  for (const l of Ls) {
    if (!['stuk', 'half', 'lijn'].includes(l.soort)) throw new Error(`hoekFig: soort ${l.soort}`);
    for (const k of [l.p, l.q]) if (!pts[k]) throw new Error(`hoekFig: geen punt ${k}`);
  }
  for (const h of Hs)
    for (const k of [h.at, h.p, h.q]) if (!pts[k]) throw new Error(`hoekFig: geen punt ${k}`);

  // De uiteinden van wat getekend wordt, in de eenheid van de figuur.
  const eind = Ls.map((l) => {
    const p = pts[l.p],
      q = pts[l.q],
      d = sub(q, p),
      v = l.soort === 'stuk' ? 0 : (l.verder ?? 0.3);
    return [l.soort === 'lijn' ? sub(p, mul(d, v)) : p, add(q, mul(d, v))];
  });
  const alle = [...K.map((k) => pts[k]), ...eind.flat(), ...ruim],
    xs = alle.map((p) => p[0]),
    ys = alle.map((p) => p[1]),
    dx = Math.max(...xs) - Math.min(...xs),
    dy = Math.max(...ys) - Math.min(...ys),
    PAD = 26,
    s0 = Math.min(
      dx > 1e-9 ? (w * groter - 2 * PAD) / dx : Infinity,
      dy > 1e-9 ? (maxH * groter - 2 * PAD) / dy : Infinity,
    ),
    s = Number.isFinite(s0) ? s0 : 1;
  const P = (xy) => [xy[0] * s, -xy[1] * s],
    QP = Object.fromEntries(K.map((k) => [k, P(pts[k])])),
    Q = (k) => QP[k];

  // Eerst alles uitrekenen, dan pas de tekst maken: dan kan de figuur zo verschuiven dat hij bij 0
  // begint, zonder dat er een plek verandert.
  const lagen = { lijn: [], teken: [], stip: [], tekst: [] },
    hind = [],
    vakken = [];
  const seg = eind.map((e) => e.map(P));
  Ls.forEach((l, i) => {
    lagen.lijn.push(lijnSvg(seg[i][0], seg[i][1], l.stippel ? 's d' : 's'));
    hind.push(seg[i]);
  });

  // Een vak raakt andere vakken en lijnen. kies neemt de eerste kandidaat die niets raakt, of anders
  // die met het minste. Met van alleen kandidaten die dichter bij dat punt liggen dan bij een ander.
  const rakers = (b) =>
    vakken.filter((v) => raakVak(v, b)).length + hind.filter((g) => raakLijn(g, b)).length;
  const kies = (kand, hw, hh = HH, van) => {
    const eigen = van
        ? kand.filter((c) =>
            K.every((k) => Q(k) === van || len(sub(c.pos, van)) < len(sub(c.pos, Q(k)))),
          )
        : kand,
      lijst = eigen.length ? eigen : kand;
    let best = lijst[0],
      min = Infinity;
    for (const c of lijst) {
      const n = rakers(vak(c.pos, hw, hh));
      if (n === 0) return c;
      if (n < min) [best, min] = [c, n];
    }
    return best;
  };
  const tekst = (c, t, cls, hw, hh = HH) => {
    vakken.push(vak(c, hw, hh));
    lagen.tekst.push(
      `<text class="${cls}" text-anchor="middle" x="${r1(c[0])}" y="${r1(c[1] + (hh === HH ? 5 : 4.5))}">${esc(t)}</text>`,
    );
  };

  // De stippen.
  const st =
    stippen ??
    [
      ...K.filter(zie),
      ...Ls.filter((l) => l.soort !== 'lijn').map((l) => l.p),
      ...Ls.filter((l) => l.soort === 'stuk').map((l) => l.q),
    ].filter((k, i, a) => a.indexOf(k) === i);
  for (const k of st) {
    if (!pts[k]) throw new Error(`hoekFig: geen punt ${k}`);
    const c = Q(k);
    // Een grotere stip waar veel lijnen samenkomen, anders zie je hem daar niet.
    const druk = seg.filter(([p, q]) => len(sub(p, c)) < 0.5 || len(sub(q, c)) < 0.5).length >= 6;
    lagen.stip.push(
      `<circle class="dot" cx="${r1(c[0])}" cy="${r1(c[1])}" r="${druk ? 5 : 3.2}"/>`,
    );
    vakken.push(vak(c, 3.5, 3.5));
  }

  // De hoeken: waar ze liggen op het scherm, met y omlaag.
  const info = (h) => {
    const A = Q(h.at),
      u = unit(sub(Q(h.p), A)),
      v = unit(sub(Q(h.q), A)),
      a1 = Math.atan2(u[1], u[0]);
    let da = Math.atan2(v[1], v[0]) - a1;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da <= -Math.PI) da += 2 * Math.PI;
    // Tegen de klok in met y omhoog is op het scherm een kleinere hoek.
    if (Math.abs(Math.abs(da) - Math.PI) < 1e-6) da = -Math.PI;
    if (h.groot) da = da > 0 ? da - 2 * Math.PI : da + 2 * Math.PI;
    return { A, u, v, a1, da, th: Math.abs(da), m: [Math.cos(a1 + da / 2), Math.sin(a1 + da / 2)] };
  };
  const I = Hs.map(info);
  // Plekken voor een label in de hoek: bij de bissectrice of iets ernaast, eerst dichtbij. vanaf is
  // hoe ver het label van het hoekpunt af moet blijven, zoals voorbij het boogje.
  // Alleen plekken zonder lijn tussen het hoekpunt en het label: anders staat het label buiten de hoek,
  // zoals voorbij de overstaande zijde van een driehoek.
  const binnen = (A, c) => !seg.some(([p, q]) => kruist(A, c, p, q));
  const inHoek = (H, hw, hh, vanaf) => {
    const kand = [],
      plek = (k, f) => {
        const a = H.a1 + H.da * f,
          dir = [Math.cos(a), Math.sin(a)],
          d0 = Math.max(
            vanaf + reik(dir, hw, hh) + 3,
            nodig(dir, H.u, hw, hh, 3),
            nodig(dir, H.v, hw, hh, 3),
          );
        kand.push({ pos: add(H.A, mul(dir, d0 * k)) });
      };
    for (const k of [1, 1.3, 1.7, 2.2]) for (const f of [0.5, 0.4, 0.6, 0.3, 0.7]) plek(k, f);
    // Fijnere stappen, voor als geen van die plekken vrij is.
    for (const k of [1, 1.15, 1.3, 1.5, 1.7, 1.95, 2.2])
      for (const f of [0.45, 0.55, 0.35, 0.65, 0.25, 0.75, 0.2, 0.8]) plek(k, f);
    const goed = kand.filter((c) => binnen(H.A, c.pos));
    // Past het nergens binnen de lijnen, dan het dichtst bij het hoekpunt.
    // En liefst dichter bij het eigen hoekpunt dan bij een ander punt, anders lijkt het daarbij te horen.
    return kies(goed.length ? goed : [kand[0]], hw, hh, H.A).pos;
  };
  const plekken = [];
  let slecht = 0;
  const inZijnHoek = (i, hw, hh, vanaf, t) => {
    const c = inHoek(I[i], hw, hh, vanaf);
    plekken.push({ ...I[i], c, t });
    // Buiten zijn hoek telt veel zwaarder dan tegen iets aan.
    if (!binnen(I[i].A, c)) slecht += 100;
    slecht += rakers(vak(c, hw, hh));
    const eigen = len(sub(c, I[i].A));
    if (
      groter < 1.3 &&
      K.some((k) => zie(k) && Q(k) !== I[i].A && len(sub(c, Q(k))) < 0.75 * eigen)
    )
      slecht += 1;
    return c;
  };
  const boogLijn = (H, r) =>
    [...Array(12)].map((_, i) =>
      [i, i + 1].map((j) => {
        const a = H.a1 + (H.da * j) / 12;
        return [H.A[0] + r * Math.cos(a), H.A[1] + r * Math.sin(a)];
      }),
    );

  // 1. Rechtehoektekens.
  Hs.forEach((h, i) => {
    if (!h.recht) return;
    const { A, u, v } = I[i],
      a = add(A, mul(u, 11)),
      b = add(a, mul(v, 11)),
      c = add(A, mul(v, 11));
    lagen.teken.push(
      `<path class="a1" d="M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}L${r1(c[0])} ${r1(c[1])}"/>`,
    );
    hind.push([a, b], [b, c]);
  });
  // 2. Pijltjes voor evenwijdige lijnen: op een plek waar geen andere lijn of punt in de buurt is.
  Ls.forEach((l, i) => {
    if (!l.pijl) return;
    const [a, b] = seg[i],
      u = unit(sub(Q(l.q), Q(l.p))),
      n = [-u[1], u[0]],
      vrij = (c) =>
        seg.every((g, j) => j === i || afstand(c, g) > 16) &&
        K.every((k) => len(sub(Q(k), c)) > 14),
      fs = [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8],
      f = fs.find((x) => vrij(add(a, mul(sub(b, a), x)))) ?? 0.5,
      c = add(a, mul(sub(b, a), f));
    let d = '';
    for (let k = 0; k < l.pijl; k++) {
      const m = add(c, mul(u, 3 - k * 6 + (l.pijl - 1) * 3)),
        p1 = add(add(m, mul(u, -5)), mul(n, 5)),
        p2 = add(add(m, mul(u, -5)), mul(n, -5));
      d += `M${r1(p1[0])} ${r1(p1[1])}L${r1(m[0])} ${r1(m[1])}L${r1(p2[0])} ${r1(p2[1])}`;
      hind.push([p1, m], [m, p2]);
    }
    lagen.teken.push(`<path class="a2" d="${d}"/>`);
  });
  // 3. De nummers van de deelhoeken, klein bij het hoekpunt.
  const nrPlek = Hs.map((h, i) => {
    if (h.nr == null) return null;
    const t = String(h.nr),
      hw = breedNr(t) / 2,
      c = inZijnHoek(i, hw, HN, h.recht ? 16 : 0, t);
    tekst(c, t, 'tn', hw, HN);
    return { c, hw };
  });
  // 4. De boogjes, voorbij het nummer, met het teken in het midden.
  const straal = Hs.map((h, i) => {
    const H = I[i],
      metT = h.t != null && h.t !== '',
      n = h.bogen || (h.teken || h.boog || (metT && !h.recht) ? 1 : 0),
      nrR = nrPlek[i] ? len(sub(nrPlek[i].c, H.A)) + reik(H.m, nrPlek[i].hw, HN) + 3 : 0;
    // Zonder boogje begint de tekst voorbij het rechtehoekteken of het nummer.
    if (!n) return Math.max(h.recht ? 16 : 0, nrR);
    const sh = H.th < Math.PI ? Math.sin(H.th / 2) : 1,
      r = Math.max(16, h.teken ? 6 / sh : 0, nrR + (h.teken ? 4.5 : 0));
    for (let k = 0; k < n; k++) {
      const rk = r + 4 * k,
        e1 = add(H.A, mul(H.u, rk)),
        e2 = add(H.A, mul(H.v, rk));
      lagen.teken.push(
        `<path class="a1" d="M${r1(e1[0])} ${r1(e1[1])}A${r1(rk)} ${r1(rk)} 0 ${H.th > Math.PI ? 1 : 0} ${H.da > 0 ? 1 : 0} ${r1(e2[0])} ${r1(e2[1])}"/>`,
      );
      hind.push(...boogLijn(H, rk));
    }
    if (h.teken) {
      const c = add(H.A, mul(H.m, r));
      if (h.teken === '×') {
        const a = 3.5;
        lagen.teken.push(
          `<path class="a1" d="M${r1(c[0] - a)} ${r1(c[1] - a)}l${2 * a} ${2 * a}M${r1(c[0] - a)} ${r1(c[1] + a)}l${2 * a} ${-2 * a}"/>`,
        );
      } else
        lagen.teken.push(
          `<circle class="${h.teken === '•' ? 'dicht' : 'open'}" cx="${r1(c[0])}" cy="${r1(c[1])}" r="${h.teken === '•' ? 2.8 : 3.2}"/>`,
        );
      vakken.push(vak(c, 4.5, 4.5));
    }
    return r + 4 * (n - 1);
  });
  // 5. De tekst bij het boogje, net voorbij het boogje.
  Hs.forEach((h, i) => {
    if (h.t == null || h.t === '') return;
    const t = typeof h.t === 'number' ? num(h.t) : String(h.t),
      hw = breed(t) / 2;
    const c = inZijnHoek(i, hw, HH, straal[i] + 1, t);
    tekst(c, t, /^[a-z]°?$/.test(t) ? 'tv ti' : 'tv', hw);
  });
  // 6. De namen van de punten, aan de buitenkant: weg van de lijnen die bij het punt horen.
  const opSeg = (a, [p, q]) => {
    const d = sub(q, p),
      l2 = dot(d, d) || 1,
      t = dot(sub(a, p), d) / l2,
      x = (d[0] * (a[1] - p[1]) - d[1] * (a[0] - p[0])) / Math.sqrt(l2);
    return Math.abs(x) < 0.5 && t > 0.01 && t < 0.99;
  };
  K.filter(zie).forEach((k) => {
    const A = Q(k),
      buren = [];
    for (const [p, q] of seg) {
      if (len(sub(p, A)) < 0.5) buren.push(q);
      else if (len(sub(q, A)) < 0.5) buren.push(p);
      else if (opSeg(A, [p, q])) buren.push(p, q);
    }
    // In een punt waar drie of meer richtingen samenkomen is nergens veel ruimte. De naam blijft dan bij
    // het punt, tussen twee lijnen, ook als hij daar een lijn raakt: verder weg lijkt hij bij een ander
    // punt te horen. Met genummerde deelhoeken geldt dit niet: daar staan de nummers al bij het punt.
    const naaf = buren.length >= 3 && !Hs.some((h) => h.at === k && h.nr != null);
    let dir = unit(buren.reduce((t, b) => sub(t, unit(sub(b, A))), [0, 0]));
    if (len(dir) < 0.5 && buren.length) {
      const u = unit(sub(buren[0], A));
      dir = u[0] > 0 ? [u[1], -u[0]] : [-u[1], u[0]]; // loodrecht op de lijn, naar boven
    }
    if (len(dir) < 0.5) dir = [0, -1];
    const hw = breed(k) / 2,
      kand = [];
    const hoeken = [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180].map(
      (g) => Math.atan2(dir[1], dir[0]) + rad(g),
    );
    if (naaf) {
      // Eerst midden in de openingen tussen de lijnen, de grootste opening voorop.
      const r = buren.map((b) => Math.atan2(b[1] - A[1], b[0] - A[0])).sort((a, b) => a - b),
        gaten = r.map((a, i) => ({
          a,
          breedte: (i + 1 < r.length ? r[i + 1] : r[0] + 2 * Math.PI) - a,
        }));
      gaten.sort((a, b) => b.breedte - a.breedte);
      hoeken.unshift(...gaten.map((g) => g.a + g.breedte / 2));
    }
    for (const extra of naaf ? [0, 3, 6, 12, 20, 30] : [0, 5, 12, 20, 30])
      for (const a of hoeken) {
        const d = [Math.cos(a), Math.sin(a)];
        kand.push({ pos: add(A, mul(d, 6 + extra + reik(d, hw))), extra });
      }
    // Fijnere stappen, voor als geen van die plekken vrij is.
    if (!naaf)
      for (const extra of [0, 3, 8, 16])
        for (let g = 10; g < 360; g += 10) {
          const d = [Math.cos(hoeken[0] + rad(g)), Math.sin(hoeken[0] + rad(g))];
          kand.push({ pos: add(A, mul(d, 6 + extra + reik(d, hw))), extra });
        }
    // Bij een naaf gaat dichtbij voor: liefst een vrije plek vlakbij, en anders zo dicht bij het punt dat
    // hij geen andere tekst of stip raakt, ook als hij daar op een lijn komt.
    let lijst = kand;
    if (naaf) {
      const vrij = kand.filter((c) => !vakken.some((v) => raakVak(v, vak(c.pos, hw)))),
        los = vrij.filter((c) => c.extra <= 12 && !rakers(vak(c.pos, hw))),
        dichtbij = vrij.filter((c) => c.extra <= 6);
      lijst = los.length ? los : dichtbij.length ? dichtbij : vrij.length ? vrij : kand;
    } else {
      // Liever op een lijn dan over een andere tekst.
      const vrij = kand.filter((c) => !vakken.some((v) => raakVak(v, vak(c.pos, hw))));
      if (vrij.length) lijst = vrij;
    }
    const plek = kies(lijst, hw, HH, A).pos;
    if (!naaf) slecht += rakers(vak(plek, hw));
    tekst(plek, k, 'ti', hw);
  });
  // 7. De namen van de lijnen, bij een uiteinde, liefst dat van q. Een naam staat duidelijk dichter bij
  // zijn eigen lijn dan bij elke andere, en niet naast de naam van een andere lijn: anders kun je niet
  // zien welke naam bij welke lijn hoort.
  const lijnNamen = [];
  Ls.forEach((l, i) => {
    if (!l.naam) return;
    const [a, b] = seg[i],
      u = unit(sub(b, a)),
      n = [-u[1], u[0]],
      hw = breed(l.naam) / 2,
      kand = [];
    for (const f of [0.95, 0.05, 0.85, 0.15, 0.75, 0.25, 0.65, 0.35, 0.55, 0.45]) {
      for (const kant of [-1, 1]) {
        const nn = mul(n, kant);
        kand.push({ pos: add(add(a, mul(sub(b, a), f)), mul(nn, 5 + reik(nn, hw))) });
      }
      // Na de plekken bij de twee uiteinden: in het verlengde van de lijn, voorbij een uiteinde.
      if (f === 0.05)
        for (const [e, d] of [
          [b, u],
          [a, mul(u, -1)],
        ])
          kand.push({ pos: add(e, mul(d, 4 + reik(d, hw))) });
    }
    // Hoeveel pixels verder de dichtstbijzijnde andere lijn ligt dan de eigen lijn.
    const voorsprong = (c) =>
        Math.min(...seg.map((g, j) => (j === i ? Infinity : afstand(c.pos, g)))) -
        afstand(c.pos, seg[i]),
      duidelijk = kand.filter(
        (c) => voorsprong(c) >= 8 && lijnNamen.every((p) => len(sub(c.pos, p)) >= 22),
      ),
      lijst = duidelijk.length
        ? duidelijk
        : [...kand].sort((x, y) => voorsprong(y) - voorsprong(x)),
      plek = kies(lijst, hw).pos;
    lijnNamen.push(plek);
    tekst(plek, l.naam, 'ti', hw);
  });

  // Alles verschuiven zodat de figuur met de labels erbij bij 0 begint, met 4 pixels rand.
  const randen = [...hind.flat(), ...K.map(Q), ...ruim.map(P)],
    bx = [...randen.map((p) => p[0]), ...vakken.flatMap((v) => [v.x0, v.x1])],
    by = [...randen.map((p) => p[1]), ...vakken.flatMap((v) => [v.y0, v.y1])],
    ox = Math.floor(Math.min(...bx) - 4),
    oy = Math.floor(Math.min(...by) - 4),
    W = Math.ceil(Math.max(...bx) + 4 - ox),
    H = Math.ceil(Math.max(...by) + 4 - oy);
  const PP = (x) => sub(typeof x === 'string' ? Q(x) : P(x), [ox, oy]),
    boven = extra ? extra({ P: PP, s }) : '';
  const zinnen = beschrijf({ pts, Ls, Hs, st, noem, begin, zie });
  const label = typeof desc === 'function' ? desc(zinnen) : desc || zinnen.join(' ');
  const svg = `<svg class="fig" role="img" aria-label="${attr(label)}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><g transform="translate(${-ox} ${-oy})">${lagen.lijn.join('')}${lagen.teken.join('')}${lagen.stip.join('')}${lagen.tekst.join('')}</g>${boven}</svg>`;
  return { svg, slecht, plekken, seg };
}

// De naam van een hoek in de beschrijving.
const hoekNaam = (h, zie) =>
  h.naam ||
  (h.nr != null
    ? `hoek ${h.at}${h.nr}`
    : h.kort || !zie(h.p) || !zie(h.q)
      ? `hoek ${h.at}`
      : `hoek ${h.p}${h.at}${h.q}`);
// "Hoek A en hoek B hebben allebei ...", of "Hoek A heeft ...".
const samen = (namen, wat) =>
  cap(
    namen.length === 1
      ? `${namen[0]} heeft ${wat}.`
      : `${and(namen)} hebben ${namen.length === 2 ? 'allebei' : 'elk'} ${wat}.`,
  );

// De zinnen van de beschrijving.
function beschrijf({ pts, Ls, Hs, st, noem, begin, zie }) {
  const z = [],
    K = Object.keys(pts).filter(zie);
  if (begin) z.push(begin);
  else if (K.length) z.push(`Figuur met ${K.length > 1 ? 'de punten' : 'het punt'} ${and(K)}.`);
  // De punten met een naam op een lijn, in volgorde langs de lijn.
  const op = (l) => {
    const p = pts[l.p],
      d = sub(pts[l.q], p),
      l2 = dot(d, d),
      v = l.soort === 'stuk' ? 0 : (l.verder ?? 0.3);
    return K.map((k) => {
      const a = sub(pts[k], p),
        t = dot(a, d) / l2,
        x = (d[0] * a[1] - d[1] * a[0]) / l2;
      return {
        k,
        t,
        ok: Math.abs(x) < 1e-6 && t > (l.soort === 'lijn' ? -v : 0) - 1e-9 && t < 1 + v + 1e-9,
      };
    })
      .filter((o) => o.ok)
      .sort((a, b) => a.t - b.t)
      .map((o) => o.k);
  };
  const lijnNaam = (l) =>
    l.naam
      ? `lijn ${l.naam}`
      : zie(l.p) && zie(l.q)
        ? `${{ stuk: 'lijnstuk', half: 'halve lijn', lijn: 'lijn' }[l.soort]} ${l.p}${l.q}`
        : 'een lijn';
  const praat = Ls.filter((l) => !l.stil);
  const stukken = praat.filter((l) => l.soort === 'stuk' && !l.naam && zie(l.p) && zie(l.q));
  if (noem && stukken.length)
    z.push(
      `${stukken.length > 1 ? 'Lijnstukken' : 'Lijnstuk'} ${and(stukken.map((l) => l.p + l.q))}.`,
    );
  for (const l of praat) {
    const door = op(l);
    if (noem) {
      if (stukken.includes(l)) continue;
      if (l.soort === 'stuk')
        z.push(
          `${l.naam ? `Lijnstuk ${l.naam}` : 'Een lijnstuk'}${door.length ? ` van ${door[0]} tot ${door[door.length - 1]}` : ''}.`,
        );
      else if (l.soort === 'half') {
        const rest = door.filter((k) => k !== l.p),
          naam = l.naam ? `Halve lijn ${l.naam}` : zie(l.p) ? 'De halve lijn' : 'Een halve lijn';
        z.push(
          `${naam}${zie(l.p) ? ` met eindpunt ${l.p}` : ''}${rest.length ? ` door ${and(rest)}` : ''}.`,
        );
      } else
        z.push(
          l.naam
            ? `Lijn ${l.naam}${door.length ? ` gaat door ${and(door)}` : ''}.`
            : `Een lijn${door.length ? ` door ${and(door)}` : ''}.`,
        );
    } else {
      const naam = `Een rechte figuur${l.naam ? ` met de naam ${l.naam}` : ''}`;
      if (l.soort === 'stuk')
        z.push(
          `${naam}${door.length > 1 ? ` die bij ${door[0]} begint en bij ${door[door.length - 1]} ophoudt` : ''}.`,
        );
      else if (l.soort === 'half') {
        const rest = door.filter((k) => k !== l.p);
        z.push(
          `${naam}${zie(l.p) ? ` die bij ${l.p} begint` : ''}${rest.length ? `${zie(l.p) ? ' en' : ' die'} door ${and(rest)} gaat en daar voorbij verder loopt` : ''}.`,
        );
      } else
        z.push(
          `${naam}${door.length ? ` door ${and(door)}` : ''}, die aan beide kanten verder loopt.`,
        );
    }
  }
  if (!noem && st.some(zie)) z.push(`Er staat een stip bij ${and(st.filter(zie))}.`);
  // Een punt op een lijnstuk, zoals D op AB, ook als het lijnstuk niet genoemd wordt.
  const ligt = [];
  for (const l of Ls)
    if (l.soort === 'stuk' && zie(l.p) && zie(l.q))
      for (const k of op(l)) if (k !== l.p && k !== l.q) ligt.push(`${k} ligt op ${l.p}${l.q}`);
  if (ligt.length) z.push(cap(`${and(ligt)}.`));
  for (const n of [1, 2]) {
    const met = praat.filter((l) => l.pijl === n).map(lijnNaam);
    if (met.length) z.push(samen(met, n === 1 ? 'één pijltje' : 'twee pijltjes'));
  }
  // De hoeken.
  const Hz = Hs.filter((h) => !h.stil),
    nm = (h) => hoekNaam(h, zie);
  for (const h of Hz)
    if (h.nr != null && h.welke !== false && !h.naam && zie(h.p) && zie(h.q))
      z.push(`Hoek ${h.at}${h.nr} is hoek ${h.p}${h.at}${h.q}.`);
  const recht = Hz.filter((h) => h.recht).map(nm);
  if (recht.length) z.push(samen(recht, 'een rechtehoekteken'));
  for (const h of Hz)
    if (h.t != null && h.t !== '')
      z.push(`Bij ${nm(h)} staat ${typeof h.t === 'number' ? num(h.t) : h.t}.`);
  // Hoeken met hetzelfde teken of evenveel boogjes.
  const groep = new Map();
  for (const h of Hz) {
    const n = h.bogen || 1,
      wat = h.teken
        ? TEKENNAAM[h.teken]
        : n > 1
          ? `${TEL[n]} boogjes`
          : h.boog && (h.t == null || h.t === '') && !h.recht
            ? 'een boogje'
            : '';
    if (wat) groep.set(wat, [...(groep.get(wat) || []), nm(h)]);
  }
  for (const [wat, namen] of groep) z.push(samen(namen, wat));
  return z;
}

// Een losse hoek in elke stand. Opties:
//  - graden: hoe groot de hoek is, van 1 tot 359. Een gestrekte hoek (180) en een hoek groter dan
//    180 kunnen ook.
//  - stand: de richting van het eerste been in graden, tegen de klok in vanaf rechts.
//  - draai: 1 als het tweede been tegen de klok in ligt vanaf het eerste, -1 met de klok mee.
//  - benen: [l1, l2], de lengtes van de benen, zoals [4, 2.5] voor een kort tweede been.
//  - naam: het hoekpunt, standaard A. punten: ['B', 'C'], letters aan het eind van de benen, dan
//    heet de hoek BAC; zonder heet hij hoek A.
//  - t: de tekst bij het boogje, zoals '35°'. recht: het rechtehoekteken, standaard bij 90°.
//    boog: false zonder boogje. teken en nr zoals bij hoekFig.
//  - ruim, extra, desc, begin, w, maxH zoals bij hoekFig. Het hoekpunt staat in pts als naam, de
//    benen lopen naar _1 en _2 (of naar de punten), zodat extra({ P }) weet waar ze liggen.
function losseHoek({
  graden,
  stand = 0,
  draai = 1,
  benen = [4, 4],
  naam = 'A',
  punten,
  t,
  recht = graden === 90,
  boog = true,
  teken,
  nr,
  begin,
  w = 240,
  maxH = 200,
  ...rest
}) {
  if (!(graden > 0 && graden < 360)) throw new Error(`losseHoek: ${graden} graden`);
  const [b, c] = punten || ['_1', '_2'],
    pts = {
      [naam]: [0, 0],
      [b]: opRichting([0, 0], stand, benen[0]),
      [c]: opRichting([0, 0], stand + draai * graden, benen[1]),
    },
    // De hoek gaat tegen de klok in van p naar q.
    [p, q] = draai > 0 ? [b, c] : [c, b],
    lang = benen[0] / benen[1],
    beenNaam = (k) => (punten ? `been ${naam}${k}` : ''),
    benenZin =
      lang >= 1.25 || lang <= 0.8
        ? punten
          ? `${cap(beenNaam(lang > 1 ? b : c))} is langer dan ${beenNaam(lang > 1 ? c : b)}.`
          : 'Het ene been is langer dan het andere.'
        : '';
  return hoekFig({
    pts,
    lijnen: [
      { p: naam, q: b, soort: 'half', verder: 0, stil: true },
      { p: naam, q: c, soort: 'half', verder: 0, stil: true },
    ],
    hoeken: [
      {
        at: naam,
        p,
        q,
        t,
        recht,
        boog: boog && !recht,
        teken,
        nr,
        groot: graden > 180,
        kort: !punten,
      },
    ],
    stippen: [],
    begin:
      begin ??
      [
        `Een hoek met hoekpunt ${naam}${punten ? ` en de benen ${naam}${b} en ${naam}${c}` : ''}.`,
        benenZin,
      ]
        .filter(Boolean)
        .join(' '),
    w,
    maxH,
    ...rest,
  });
}

// Lijnen en halve lijnen door één punt, met genummerde deelhoeken. Opties:
//  - naam: het punt, standaard A.
//  - lijnen: [{ richting, naam, namen }] of getallen: lijnen door het punt, in graden tegen de klok in
//    vanaf rechts. namen: ['B', 'C'], letters aan de twee uiteinden (richting en richting + 180).
//  - halve: [{ richting, eind, lengte }] of getallen: halve lijnen vanuit het punt, eind is de letter
//    aan het uiteinde.
//  - hoeken: per deelhoek { t, teken, recht, nr, boog, stil }, of null. De deelhoeken liggen tegen de
//    klok in, te beginnen bij het eerste been vanaf begin graden (standaard 0, dus vanaf rechts). Met
//    metDeKlok: true gaan ze met de klok mee.
//  - nummers: false zet geen nummers. Anders krijgt elke deelhoek het nummer 1, 2, ... in die volgorde,
//    tenzij hoeken een eigen nr geeft.
//  - samen: [{ delen: [0, 1], recht, t, teken, naam }], een hoek die uit een paar deelhoeken naast
//    elkaar bestaat, met de nummers van die deelhoeken min 1, zoals een rechte hoek die een halve lijn
//    in twee deelhoeken verdeelt (#400). In de beschrijving heet hij hoek A12, naar de nummers.
//  - lengte: hoe lang de lijnen en halve lijnen zijn vanaf het punt.
//  - zin: een eigen begin van de beschrijving, in plaats van de zinnen over wat door het punt gaat en
//    in welke volgorde. desc, w, maxH, ruim en extra zoals bij hoekFig.
// Leesbaar, met de standaardmaat: een nummer past binnen de lijnen tot een deelhoek van 15°, een
// nummer met een teken of een tekst als 35° tot 20°. Bij een kleinere deelhoek schuift het label verder
// van het punt af, tot voorbij het eind van de lijnen; het raakt dan nog steeds niets, maar je ziet minder goed bij welke hoek het hoort. Een grotere w en maxH geven meer ruimte.
function puntMetLijnen({
  naam = 'A',
  lijnen = [],
  halve = [],
  hoeken = [],
  samen = [],
  begin = 0,
  metDeKlok = false,
  nummers = true,
  lengte = 1,
  w = 260,
  maxH = 260,
  zin,
  ...rest
}) {
  const norm = (g) => ((g % 360) + 360) % 360,
    stralen = [];
  lijnen
    .map((l) => (typeof l === 'number' ? { richting: l } : l))
    .forEach((l, i) => {
      [0, 1].forEach((k) =>
        stralen.push({ g: norm(l.richting + 180 * k), lijn: i, l, eind: l.namen && l.namen[k] }),
      );
    });
  halve
    .map((h) => (typeof h === 'number' ? { richting: h } : h))
    .forEach((h, i) => stralen.push({ g: norm(h.richting), half: i, l: h, eind: h.eind }));
  const volg = (g) => (metDeKlok ? norm(begin - g) : norm(g - begin));
  stralen.sort((a, b) => volg(a.g) - volg(b.g));
  stralen.forEach((s, i) => {
    if (i && Math.abs(volg(s.g) - volg(stralen[i - 1].g)) < 1e-9)
      throw new Error(`puntMetLijnen: twee lijnen in de richting ${s.g}`);
    s.k = s.eind || `_${i}`;
  });
  if (stralen.length < 2) throw new Error('puntMetLijnen: minstens twee stralen');
  const pts = { [naam]: [0, 0] };
  stralen.forEach((s) => (pts[s.k] = opRichting([0, 0], s.g, s.l.lengte || lengte)));
  // De namen in de beschrijving: lijn k of lijn BC, anders de eerste lijn, de tweede lijn, ...
  const RANG = [
      'eerste',
      'tweede',
      'derde',
      'vierde',
      'vijfde',
      'zesde',
      'zevende',
      'achtste',
      'negende',
      'tiende',
    ],
    nl = lijnen.length,
    zonder = { lijn: [], half: [] };
  stralen.forEach((s) => {
    const soort = s.half == null ? 'lijn' : 'half',
      id = s.half == null ? s.lijn : s.half;
    if (!(s.l.naam || (soort === 'lijn' ? s.l.namen : s.eind)) && !zonder[soort].includes(id))
      zonder[soort].push(id);
  });
  const straalNaam = (s) => {
    if (s.half == null) {
      if (s.l.naam) return `lijn ${s.l.naam}`;
      if (s.l.namen) return `lijn ${s.l.namen[0]}${s.l.namen[1]}`;
      const i = zonder.lijn.indexOf(s.lijn);
      return zonder.lijn.length > 1 ? `de ${RANG[i]} lijn` : 'de lijn';
    }
    if (s.eind) return `halve lijn ${naam}${s.eind}`;
    const i = zonder.half.indexOf(s.half);
    return zonder.half.length > 1 ? `de ${RANG[i]} halve lijn` : 'de halve lijn';
  };
  const Ls = [
    ...lijnen.map((l, i) => {
      const [a, b] = stralen.filter((s) => s.lijn === i && s.half == null);
      return {
        p: a.k,
        q: b.k,
        soort: 'lijn',
        verder: 0,
        naam: typeof l === 'object' ? l.naam : undefined,
        stil: true,
      };
    }),
    ...stralen
      .filter((s) => s.half != null)
      .map((s) => ({ p: naam, q: s.k, soort: 'half', verder: 0, stil: true })),
  ];
  const n = stralen.length,
    Hs = [],
    rij = [],
    groottes = [],
    nrs = [];
  stralen.forEach((s, i) => {
    const t = stralen[(i + 1) % n],
      grootte = norm(metDeKlok ? s.g - t.g : t.g - s.g) || 360,
      ann = hoeken[i] || {},
      nr = ann.nr ?? (nummers ? i + 1 : null),
      [p, q] = metDeKlok ? [t.k, s.k] : [s.k, t.k],
      h = { at: naam, p, q, ...ann, nr, groot: grootte > 180 + 1e-9, welke: false };
    groottes.push(grootte);
    nrs.push(nr);
    if (nr == null) h.naam = `de hoek tussen ${straalNaam(s)} en ${straalNaam(t)}`;
    if (nr != null || ann.t != null || ann.teken || ann.recht || ann.boog) Hs.push(h);
    rij.push(straalNaam(s), nr != null ? `hoek ${naam}${nr}` : 'een hoek');
  });
  // Hoeken van een paar deelhoeken samen: van de straal voor de eerste deelhoek tot die na de laatste.
  for (const { delen, ...ann } of samen) {
    const s = stralen[delen[0]],
      t = stralen[(delen[delen.length - 1] + 1) % n],
      grootte = delen.reduce((som, k) => som + groottes[k], 0),
      nummer = delen.map((k) => nrs[k]),
      [p, q] = metDeKlok ? [t.k, s.k] : [s.k, t.k];
    if (Math.abs(grootte - 180) < 1e-9)
      throw new Error('puntMetLijnen: samen is een gestrekte hoek');
    Hs.push({
      at: naam,
      p,
      q,
      ...ann,
      groot: grootte > 180 + 1e-9,
      welke: false,
      naam:
        ann.naam ??
        (nummer.every((x) => x != null)
          ? `hoek ${naam}${[...nummer].sort((a, b) => a - b).join('')}`
          : `de hoek tussen ${straalNaam(s)} en ${straalNaam(t)}`),
    });
  }
  // De eerste zin: wat er door het punt gaat. Lijnen zonder naam tellen we.
  const delen = [];
  lijnen.forEach((l, i) => {
    if (!zonder.lijn.includes(i))
      delen.push(straalNaam(stralen.find((s) => s.lijn === i && s.half == null)));
  });
  if (zonder.lijn.length)
    delen.push(zonder.lijn.length > 1 ? `${TEL[zonder.lijn.length]} lijnen` : 'een lijn');
  halve.forEach((h, i) => {
    if (!zonder.half.includes(i)) delen.push(straalNaam(stralen.find((s) => s.half === i)));
  });
  if (zonder.half.length)
    delen.push(
      zonder.half.length > 1 ? `${TEL[zonder.half.length]} halve lijnen` : 'een halve lijn',
    );
  const eerste =
    zin ??
    `Door punt ${naam} ${nl + halve.length > 1 ? 'gaan' : 'gaat'} ${and(delen)}. Rond ${naam} liggen ${metDeKlok ? 'met de klok mee' : 'tegen de klok in'}: ${rij.join(', ')}.`;
  // Een stip op het punt, zodat je ziet bij welke plek de naam hoort.
  return hoekFig({ pts, lijnen: Ls, hoeken: Hs, stippen: [naam], begin: eerste, w, maxH, ...rest });
}

// Hoeken uit bij: { A: '50°', ACD: { nr: 1 }, CBE: { t: 'x' } }, of een lijst als bij hoekFig. Een
// letter is de hele hoek bij dat hoekpunt in zijn driehoek (uit tris), drie letters is hoek p-at-q.
// Een string is de tekst bij het boogje.
function maakHoeken(bij, tris, gesplitst = []) {
  if (Array.isArray(bij)) return bij;
  return Object.entries(bij || {}).map(([k, v]) => {
    const h = typeof v === 'object' && v !== null ? { ...v } : { t: v };
    if (k.length === 3) return { at: k[1], p: k[0], q: k[2], ...h };
    const in3 = tris.filter((t) => t.includes(k));
    if (k.length !== 1 || in3.length !== 1)
      throw new Error(
        `Hoek ${k}: geef drie letters, zoals ${in3[0] ? in3[0].replace(k, '') : 'ABC'}`,
      );
    const [p, q] = [...in3[0]].filter((x) => x !== k);
    return { at: k, p, q, kort: !gesplitst.includes(k), ...h };
  });
}
const draaiPts = (pts, draai, spiegel) =>
  Object.fromEntries(
    Object.entries(pts).map(([k, [x, y]]) => {
      const a = rad(draai),
        x0 = spiegel ? -x : x;
      return [k, [x0 * Math.cos(a) - y * Math.sin(a), x0 * Math.sin(a) + y * Math.cos(a)]];
    }),
  );

// Een driehoek met zijn hoeken. Opties:
//  - L: de namen van de hoekpunten, zoals 'ABC'.
//  - hoeken: [a, b], de echte hoeken bij L[0] en L[1] in graden, voor de vorm. Zijde L[0]L[1] ligt
//    eerst horizontaal, met L[2] erboven. draai: zoveel graden tegen de klok in; spiegel: gespiegeld.
//  - lijn: { van, naar, deel | hoek | loodrecht | halveert }, of een lijst, een lijnstuk van hoekpunt
//    van naar het punt naar op de overstaande zijde: op deel (0 tot 1, vanaf de eerste letter van die
//    zijde in L), met een hoek van hoek graden met de zijde naar die eerste letter, loodrecht (een
//    hoogtelijn, met het rechtehoekteken, tenzij recht: false) of zo dat hij de hoek halveert.
//  - verleng: [{ zijde: 'AB', naam: 'E', lengte }], zijde AB doorgetrokken voorbij B, lengte keer AB
//    (standaard 0,45), tot het punt naam. Zonder naam een hulppunt, maar dan kun je de buitenhoek niet
//    met drie letters noemen.
//  - bij: de hoeken, zie maakHoeken: { A: '50°', B: { t: '60°' }, ACD: { nr: 1 }, DCB: { nr: 2 } }.
//  - stippen (standaard geen), desc, begin, w, maxH, ruim, extra zoals bij hoekFig.
function driehoekFig({
  L = 'ABC',
  hoeken: [ha, hb] = [60, 60],
  draai = 0,
  spiegel = false,
  lijn,
  verleng = [],
  bij = {},
  stippen = [],
  begin,
  ...rest
}) {
  if (!(ha > 0 && hb > 0 && ha + hb < 180)) throw new Error(`driehoekFig: hoeken ${ha} en ${hb}`);
  const [A, B, C] = L,
    ac = Math.sin(rad(hb)) / Math.sin(rad(ha + hb));
  const pts0 = { [A]: [0, 0], [B]: [1, 0], [C]: opRichting([0, 0], ha, ac) };
  const lijnen = [
      { p: A, q: B, stil: true },
      { p: B, q: C, stil: true },
      { p: C, q: A, stil: true },
    ],
    rechts = [],
    zinnen = [];
  for (const l of lijn ? (Array.isArray(lijn) ? lijn : [lijn]) : []) {
    const [o1, o2] = [...L].filter((k) => k !== l.van),
      V = pts0[l.van],
      p1 = pts0[o1],
      p2 = pts0[o2];
    let D;
    if (l.loodrecht) {
      const d = sub(p2, p1);
      D = add(p1, mul(d, dot(sub(V, p1), d) / dot(d, d)));
    } else if (l.halveert) {
      const a = len(sub(p1, V)),
        b = len(sub(p2, V));
      D = add(p1, mul(sub(p2, p1), a / (a + b)));
    } else if (l.hoek != null) {
      const u = sub(p1, V),
        kant = u[0] * (p2[1] - V[1]) - u[1] * (p2[0] - V[0]) > 0 ? 1 : -1,
        g = Math.atan2(u[1], u[0]) + kant * rad(l.hoek);
      D = snijpunt(V, add(V, [Math.cos(g), Math.sin(g)]), p1, p2);
    } else D = add(p1, mul(sub(p2, p1), l.deel ?? 0.5));
    pts0[l.naar] = D;
    lijnen.push({ p: l.van, q: l.naar, stil: true });
    zinnen.push(`Lijnstuk ${l.van}${l.naar}.`);
    if (l.loodrecht && l.recht !== false) rechts.push({ at: l.naar, p: l.van, q: o2, recht: true });
  }
  verleng.forEach((v, i) => {
    const [p, q] = v.zijde,
      k = v.naam || `_${i}`;
    pts0[k] = add(pts0[q], mul(sub(pts0[q], pts0[p]), v.lengte ?? 0.45));
    lijnen.push({ p: q, q: k, stil: true });
    zinnen.push(`Zijde ${p}${q} is verlengd voorbij ${q}${v.naam ? ` tot ${v.naam}` : ''}.`);
  });
  const gesplitst = (lijn ? (Array.isArray(lijn) ? lijn : [lijn]) : []).map((l) => l.van);
  return hoekFig({
    pts: draaiPts(pts0, draai, spiegel),
    lijnen,
    hoeken: [...rechts, ...maakHoeken(bij, [L], gesplitst)],
    stippen,
    begin: begin ?? [`Driehoek ${L}.`, ...zinnen].join(' '),
    ...rest,
  });
}

// De zandlopervorm: twee driehoeken die een hoekpunt S delen, met overstaande hoeken bij S. A, S en
// C liggen op één lijn, en B, S en D ook. Opties:
//  - L: 'ABCDS': de bovenste driehoek ABS, de onderste CDS, met S als vijfde letter.
//  - hoeken: [a, b, c], de echte hoeken bij A en B in driehoek ABS en bij C in driehoek CDS, voor de
//    vorm. De hoek bij D is dan a + b - c, en moet groter dan 0 zijn.
//  - maat: CD gedeeld door AB, standaard 0,8.
//  - draai, spiegel, bij, stippen, desc, begin, w, maxH, ruim, extra zoals bij driehoekFig. Bij S geef
//    je drie letters, zoals ASB, want S hoort bij twee driehoeken.
function zandloperFig({
  L = 'ABCDS',
  hoeken: [ha, hb, hc] = [60, 55, 70],
  maat = 0.8,
  draai = 0,
  spiegel = false,
  bij = {},
  stippen = [],
  begin,
  ...rest
}) {
  const hs = 180 - ha - hb,
    hd = 180 - hs - hc;
  if (!(ha > 0 && hb > 0 && hs > 0 && hc > 0 && hd > 0))
    throw new Error(`zandloperFig: hoeken ${ha}, ${hb} en ${hc}`);
  const [A, B, C, D, S] = L,
    as = Math.sin(rad(hb)) / Math.sin(rad(hs)),
    pS = opRichting([0, 0], -ha, as),
    sc = (maat * Math.sin(rad(hd))) / Math.sin(rad(hs)),
    sd = (maat * Math.sin(rad(hc))) / Math.sin(rad(hs)),
    pts0 = {
      [A]: [0, 0],
      [B]: [1, 0],
      [S]: pS,
      [C]: add(pS, mul(unit(sub(pS, [0, 0])), sc)),
      [D]: add(pS, mul(unit(sub(pS, [1, 0])), sd)),
    };
  return hoekFig({
    pts: draaiPts(pts0, draai, spiegel),
    lijnen: [
      { p: A, q: B, stil: true },
      { p: C, q: D, stil: true },
      { p: A, q: C, stil: true },
      { p: B, q: D, stil: true },
    ],
    hoeken: maakHoeken(bij, [A + B + S, C + D + S]),
    stippen,
    begin:
      begin ??
      `Twee driehoeken, ${A}${B}${S} en ${C}${D}${S}, met de lijnstukken ${A}${C} en ${B}${D} die elkaar in ${S} snijden.`,
    ...rest,
  });
}

// Een hoek met een geodriehoek erop, om te meten (#399), met daaronder een uitsnede van de gradenboog bij het andere
// been, vergroot tot 12 pixels per graad. Zo lees je ook op een telefoon op 1 graad nauwkeurig af. De geodriehoek ligt
// met het 0-punt op het hoekpunt en de lange zijde langs het eerste been. Opties:
//  - graden: een heel getal van 1 tot en met 179, zodat het andere been precies op een streepje valt.
//  - stand, draai, naam en punten zoals bij losseHoek. De gradenboog ligt aan de kant van het andere been. Met
//    draai: 1 begint de buitenste rij getallen bij het eerste been met 0, met draai: -1 de binnenste rij.
//  - uitsnede: false zonder uitsnede. w, maxH, desc en de rest zoals bij losseHoek.
// De beschrijving zegt bij welke twee getallen het andere been staat, en of dat tussen het eerste been en de streep van
// 90 in het midden ligt of erachter. Dat zie je ook in de figuur, maar welk getal de hoek is, zegt hij niet.
function meetHoek({
  graden,
  stand = 0,
  draai = 1,
  naam = 'A',
  punten,
  uitsnede: metUitsnede = true,
  w = 320,
  maxH = 230,
  desc,
  ...rest
}) {
  if (!(Number.isInteger(graden) && graden >= 1 && graden <= 179))
    throw new Error(`meetHoek: ${graden} graden`);
  const [b, c] = punten || ['_1', '_2'],
    midden = uitMidden(graden),
    span = halfVenster(w - 8),
    eerste = punten ? `been ${naam}${b}` : 'het eerste been',
    zinnen = [
      `Over de hoek ligt een geodriehoek, met het 0-punt op ${naam} en de lange zijde langs ${eerste}.`,
      ...opDeBoog(graden, 'Het andere been', eerste),
      metUitsnede ? 'Onder de figuur staat dat stuk van de gradenboog vergroot.' : '',
    ].filter(Boolean);
  // Het hoekpunt heet in hoekFig _0, zodat hoekFig er geen naam bij zet: die zou onder de geodriehoek kunnen vallen.
  // De naam staat hier aan de andere kant van de lange zijde.
  const O = '_0',
    plekNaam = opRichting([0, 0], stand - draai * 90, 0.42);
  const fig = losseHoek({
    graden,
    stand,
    draai,
    naam: O,
    punten,
    benen: [GEO.been, GEO.been],
    boog: false,
    recht: false,
    w,
    maxH,
    begin: `Een hoek met hoekpunt ${naam}${punten ? ` en de benen ${naam}${b} en ${naam}${c}` : ''}.`,
    ruim: [
      ...[0, draai * 90, 180].map((g) => opRichting([0, 0], stand + g, GEO.h)),
      opRichting([0, 0], stand - draai * 90, 0.6),
    ],
    // De benen nog een keer, boven op de geodriehoek, zodat je ziet bij welk streepje het andere been staat.
    extra: ({ P, s }) => {
      const q = P(plekNaam);
      return (
        geodriehoek({
          O: P(O),
          a: stand,
          kant: draai,
          h: GEO.h * s,
          R: GEO.R * s,
          venster: metUitsnede && [midden - span, midden + span],
        }) +
        [b, c].map((k) => lijnSvg(P(O), P(k), 's')).join('') +
        `<text class="ti" text-anchor="middle" x="${r1(q[0])}" y="${r1(q[1] + 5)}">${esc(naam)}</text>`
      );
    },
    desc: (z) => {
      const alle = [...z, ...zinnen];
      return typeof desc === 'function' ? desc(alle) : desc || alle.join(' ');
    },
    ...rest,
  });
  if (!metUitsnede) return fig;
  const [, W, H] = fig.match(/width="(\d+)" height="(\d+)"/).map(Number),
    breed = Math.max(W, 300),
    hoog = H + 8 + UIT_H;
  return `<svg class="fig" role="img" aria-label="${fig.match(/aria-label="([^"]*)"/)[1]}" width="${breed}" height="${hoog}" viewBox="0 0 ${breed} ${hoog}"><g transform="translate(${(breed - W) / 2} 0)">${fig.slice(fig.indexOf('>') + 1, -6)}</g>${uitsnede(
    {
      x: 4,
      y: H + 8,
      w: breed - 8,
      kant: draai,
      midden,
      benen: [
        { d: 0, cls: 's' },
        { d: graden, cls: 's' },
      ],
    },
  )}</svg>`;
}

// Een driehoek om de drie hoeken van te meten (#399): één driehoek, met de geodriehoek bij het hoekpunt dat je met de
// knoppen eronder kiest, en daaronder dat stuk van de gradenboog vergroot. L zijn de drie letters, hoeken de drie
// hoeken in graden, en draai de richting van de eerste zijde. ui/geodriehoekkeuze.js laat de knoppen werken.
function meetDriehoek({ L, hoeken, draai = 0 }) {
  const [a, b] = hoeken,
    lengte = (Math.sin(rad(b)) / Math.sin(rad(a + b))) * 1,
    ruw = [[0, 0], opRichting([0, 0], draai, 1), opRichting([0, 0], draai + a, lengte)],
    afstand = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]),
    richting = (p, q) => (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
  // Alles in eenheden van de halve lange zijde van de geodriehoek. De langste zijde is er 1,9.
  const maat =
      1.9 / Math.max(afstand(ruw[0], ruw[1]), afstand(ruw[0], ruw[2]), afstand(ruw[1], ruw[2])),
    P = ruw.map(([x, y]) => [x * maat, y * maat]),
    R = 0.68;
  const lagen = [0, 1, 2].map((i) => {
    const O = P[i],
      [j, k] = [0, 1, 2].filter((x) => x !== i),
      // De lange zijde ligt langs de zijde die het vlakst loopt: dan blijft de figuur laag.
      plat = (x) => Math.abs(Math.sin(rad(richting(O, P[x])))),
      [q, r] = plat(j) <= plat(k) + 1e-9 ? [j, k] : [k, j],
      s = richting(O, P[q]),
      u = [P[q][0] - O[0], P[q][1] - O[1]],
      w = [P[r][0] - O[0], P[r][1] - O[1]],
      kant = u[0] * w[1] - u[1] * w[0] > 0 ? 1 : -1,
      g = hoeken[i],
      // De benen steken tot voorbij de gradenboog, ook als de zijde korter is.
      einden = [q, r].map((x) =>
        opRichting(O, richting(O, P[x]), Math.max(afstand(O, P[x]), 0.95)),
      );
    return {
      i,
      q,
      r,
      s,
      kant,
      g,
      einden,
      hoekpunten: [s, s + kant * 90, s + 180].map((h) => opRichting(O, h, 1)),
      // Waar de namen staan, en de richting waarin ze een stukje van het hoekpunt af schuiven.
      namen: [
        [i, s - kant * 90],
        [q, s - kant * 90],
        [r, s + kant * g + kant * 90],
      ],
    };
  });
  const punten = lagen.flatMap((l) => [...l.einden, ...l.hoekpunten]).concat(P),
    xs = punten.map((p) => p[0]),
    ys = punten.map((p) => p[1]),
    [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
    rand = 22,
    f = Math.min((340 - 2 * rand) / (x1 - x0), 300 / (y1 - y0), 120),
    W = 340,
    hoog = Math.round((y1 - y0) * f + 2 * rand),
    S = ([x, y]) => [W / 2 + (x - (x0 + x1) / 2) * f, rand + (y1 - y) * f],
    span = halfVenster(W - 8),
    driehoek = [0, 1, 2].map((i) => lijnSvg(S(P[i]), S(P[(i + 1) % 3]), 's')).join('');
  const groepen = lagen
    .map(({ i, s, kant, g, einden, namen }) => {
      const midden = uitMidden(g);
      return (
        `<g class="geo geo${i}">` +
        geodriehoek({
          O: S(P[i]),
          a: s,
          kant,
          h: f,
          R: R * f,
          venster: [midden - span, midden + span],
        }) +
        driehoek +
        einden.map((p) => lijnSvg(S(P[i]), S(p), 's')).join('') +
        namen
          .map(([x, h]) => {
            const p = S(P[x]),
              t = opRichting([0, 0], h, 14);
            return `<text class="ti" text-anchor="middle" x="${r1(p[0] + t[0])}" y="${r1(p[1] - t[1] + 5)}">${esc(L[x])}</text>`;
          })
          .join('') +
        uitsnede({
          x: 4,
          y: hoog + 8,
          w: W - 8,
          kant,
          midden,
          benen: [
            { d: 0, cls: 's' },
            { d: g, cls: 's' },
          ],
        }) +
        '</g>'
      );
    })
    .join('');
  const zinnen = lagen.map(({ i, q, r, g }) =>
      [
        `Bij ${L[i]}: het 0-punt ligt op ${L[i]} en de lange zijde langs zijde ${L[i]}${L[q]}.`,
        ...opDeBoog(g, `Zijde ${L[i]}${L[r]}`, `zijde ${L[i]}${L[q]}`),
      ].join(' '),
    ),
    beschrijving = `Driehoek ${L}. Met de knoppen onder de figuur leg je de geodriehoek bij ${L[0]}, ${L[1]} of ${L[2]}. Onder de driehoek staat dat stuk van de gradenboog vergroot. ${zinnen.join(' ')}`,
    knoppen = [0, 1, 2]
      .map(
        (i) =>
          `<button class="chip" type="button" data-geo="${i}" aria-pressed="${i === 0}">Geodriehoek bij ${esc(L[i])}</button>`,
      )
      .join('');
  return `<div class="geokeuze" data-kies="0"><svg class="fig" role="img" aria-label="${attr(beschrijving)}" width="${W}" height="${hoog + 8 + UIT_H}" viewBox="0 0 ${W} ${hoog + 8 + UIT_H}">${groepen}</svg><div class="chips" role="group" aria-label="Geodriehoek">${knoppen}</div></div>`;
}

export {
  kruist,
  hoekFig,
  losseHoek,
  puntMetLijnen,
  driehoekFig,
  zandloperFig,
  opRichting,
  meetHoek,
  meetDriehoek,
};
