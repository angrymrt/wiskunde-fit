// Onderwerp: Goniometrie in de ruimte (#365). Vraaggeneratoren staan bovenaan, de uitleg en de lijst met
// vraagsoorten onderaan. Zoals in de methode: zoek het vlak waarin de twee benen van de hoek liggen,
// schets dat vlak apart (een diagonaalvlak van een balk is een rechthoek), bereken eerst een lengte met
// Pythagoras en laat de wortel staan (BE = √20), en schrijf dan de verhouding met die wortel erin:
// tan(∠BEC) = BC/BE = 3/√20 geeft ∠BEC = tan⁻¹(3/√20) ≈ 33,9°. Pas dan reken je met de Rekenhulp. Een
// hoek in de ruimte heeft drie letters: de middelste letter is het hoekpunt. Een hoek rond je af op één
// decimaal, en alleen het goed afgeronde antwoord is goed (#102). Een balk heet ABCD.EFGH en een piramide
// T.ABCD, zoals in de methode.
import { goniFig, goniTri, gelijkbenigFig } from '../gonifiguren.js';
import { solidFacts, solidLabel } from '../ruimtefiguren.js';
import { ri, pick, coin, shuffle, until, near, rd, d } from '../math.js';
import { parseNum } from '../answers.js';
import { H, needRound, trap } from './shared.js';
import { T } from '../typeset.js';
import { and, geo } from '../figures.js';

const rad = (g) => (g * Math.PI) / 180;
const deg = (x) => (x * 180) / Math.PI;
// sin, cos en tan in graden, zoals de Rekenhulp, en hun inverse.
const GON = {
  sin: (g) => Math.sin(rad(g)),
  cos: (g) => Math.cos(rad(g)),
  tan: (g) => Math.tan(rad(g)),
};
const INV = {
  sin: (x) => deg(Math.asin(x)),
  cos: (x) => deg(Math.acos(x)),
  tan: (x) => deg(Math.atan(x)),
};
const RADINV = { sin: Math.asin, cos: Math.acos, tan: Math.atan };

// Een veld dat altijd afrondt, ook als het antwoord precies uitkomt: zo zegt elke vraag hoe je afrondt.
const AF = (pre, a, n, post = '') => ({ pre, a, post, round: n });
// Een afgerond getal met precies n decimalen, zoals in het boek: 4,0 en 33,9.
const af = (x, n) => rd(x, n).toFixed(n).replace('.', ',');
// Een hoekveld, op één decimaal.
const hoekVeld = (naam, g) => ({
  ...AF(`∠${naam} =`, g, 1, '°'),
  label: `hoek ${naam} in graden`,
});

// Een valkuil voor veld i: w is wat je met een bekende fout krijgt. Een leerling rondt w zelf af, dus
// elk getal dat afgerond hetzelfde is als w afgerond, telt mee. Valt dat samen met het goede antwoord,
// of is w bijna 0, dan geldt de valkuil niet. Alleen bij klein = true telt een w bijna 0 wel mee: tan(r°)
// is bij een kleine r bijna 0, en dat is juist de fout van tan gebruiken in plaats van tan⁻¹.
function als(i, w, f, klein = false) {
  const n = f.round;
  if (!Number.isFinite(w) || (!klein && Math.abs(w) < 0.05) || near(rd(w, n), rd(f.a, n), 1e-9))
    return null;
  return (v) => Number.isFinite(v[i]) && near(rd(v[i], n), rd(w, n), 1e-9);
}
// Dezelfde fout in twee velden is één valkuil met één id. De melding hoort bij het veld waar de fout in
// zit: melding zoekt de valkuil die afgaat bij wat de leerling typte.
function samen(ts) {
  const per = new Map();
  for (const t of ts.filter(Boolean)) per.set(t.id, [...(per.get(t.id) || []), t]);
  return [...per.values()].map((g) =>
    g.length === 1
      ? g[0]
      : {
          id: g[0].id,
          f: (v, s) => g.some((t) => t.f(v, s)),
          m: g[0].m,
          melding: (vals) =>
            (
              g.find((t) =>
                t.f(
                  vals.map((x) => parseNum(x ?? '')),
                  vals,
                ),
              ) || g[0]
            ).m,
        },
  );
}

// SOS CAS TOA is een ezelsbruggetje en geen product van letters: T zou het cursief zetten, dus zoals in
// goniometrische-verhoudingen.js gaat alleen de rest van de zin door T.
const TS = (s) =>
  s
    .split('SOS CAS TOA')
    .map((x) => (x ? T(x) : ''))
    .join('<span>SOS CAS TOA</span>');
const kies = (f, hoek) => H(TS(`SOS CAS TOA, dus gebruik ${f}(${hoek}).`));

const RAD =
  'Je rekenmachine staat in radialen. Zet hem op graden (DEG). De Rekenhulp rekent altijd in graden.';
const VROEG =
  'Je hebt te vroeg afgerond. Laat de wortel staan en zet de hele berekening in één keer in de Rekenhulp, of reken verder met ANS. Rond pas het eindantwoord af.';
const inverse = (f) => `Je hebt ${f} gebruikt. Zoek je een hoek, gebruik dan ${f}⁻¹.`;

// ---------- Rekenen in de ruimte ----------

const sub3 = (p, q) => p.map((c, i) => c - q[i]);
const dot3 = (p, q) => p.reduce((s, c, i) => s + c * q[i], 0);
const cross3 = (p, q) => [
  p[1] * q[2] - p[2] * q[1],
  p[2] * q[0] - p[0] * q[2],
  p[0] * q[1] - p[1] * q[0],
];
const len3 = (p) => Math.hypot(...p);
// De hoek bij X tussen XP en XQ, met het inproduct: zo rekent een controle anders dan de vraag.
const hoek3 = (X, P, Q) => {
  const u = sub3(P, X),
    w = sub3(Q, X);
  return deg(Math.acos(dot3(u, w) / (len3(u) * len3(w))));
};
// Ligt punt p in het vlak door a, b en c?
const inVlak = (p, [a, b, c]) => {
  const n = cross3(sub3(b, a), sub3(c, a));
  return Math.abs(dot3(n, sub3(p, a))) < 1e-9 * len3(n) * (1 + len3(sub3(p, a)));
};
// Ligt punt p op het lijnstuk ab?
const opLijnstuk = (p, a, b) => near(len3(sub3(p, a)) + len3(sub3(p, b)), len3(sub3(a, b)), 1e-9);

// De letters in de volgorde van ord, zoals △ABE, en een lijnstuk zoals BE.
const opVolgorde = (ks, ord) => [...ks].sort((a, b) => ord.indexOf(a) - ord.indexOf(b)).join('');
// Een vlak met vier hoekpunten rondom, zoals BCHE: begin bij de letter die het eerst komt, en loop naar
// de buur die het eerst komt.
function rondom(ws, ord) {
  const o = (k) => ord.indexOf(k),
    n = ws.length,
    i = ws.reduce((m, k, j) => (o(k) < o(ws[m]) ? j : m), 0),
    stap = o(ws[(i + 1) % n]) < o(ws[(i + n - 1) % n]) ? 1 : -1;
  return ws.map((_, t) => ws[(i + stap * t + n * 4) % n]).join('');
}

// ---------- De figuur: een balk of piramide met een hoek erin ----------

// De punten van een ruimtefiguur in de ruimte (P3) en in de tekening (pts), met de schuine projectie
// van solid() in ruimtefiguren.js: één eenheid naar achteren is een half hokje naar rechts en omhoog.
function model(vorm, extra = {}) {
  const f = solidFacts(vorm),
    P3 = { ...f.pts };
  for (const [k, e] of Object.entries(extra)) P3[k] = e.p;
  const pts = Object.fromEntries(
    Object.entries(P3).map(([k, [x, y, z]]) => [k, [x + y / 2, z + y / 2]]),
  );
  return { f, P3, pts };
}

// Een balk of piramide in schuine projectie, zoals solid(), met lijnstukken en een hoekboogje erin. Opties:
//  - vorm: de opties voor solidFacts, zoals { kind: 'balk', l: 4, b: 3, h: 2, letters: 'ABCDEFGH' }.
//  - extra: punten die geen hoekpunt zijn: { M: { p: [x, y, z], zin: 'M is het midden van AC.' } }.
//  - lijnen: lijnstukken die geen ribbe zijn, zoals ['BE', 'CE']. Een lijnstuk is gestippeld als het
//    niet op een zijvlak ligt dat naar je toe gekeerd is: dan loopt het door de figuur, en zie je het niet.
//  - maten: { AB: '4 cm' }, een maat bij een ribbe of lijnstuk.
//  - boog: { at, p, q }, een hoekboogje bij at tussen de lijnstukken naar p en q, zonder label. Met
//    zonderBenen: true noemt de beschrijving alleen het hoekpunt, voor een vraag naar de naam van de hoek.
// De beschrijving noemt de figuur zoals solid(), de punten uit extra, de lijnstukken, de maten en waar
// het boogje staat, maar niet de naam van de hoek of het vlak waar hij in ligt.
function ruimteFig({ vorm, extra = {}, lijnen = [], maten = {}, boog: boogMet }) {
  const { zonderBenen, ...boog } = boogMet || {};
  const { f, P3, pts } = model(vorm, extra),
    zicht = f.faces
      .filter((fc) => !f.hiddenFaces.includes(fc))
      .map((fc) => [...fc].map((k) => P3[k])),
    ziet = (s) => zicht.some((v) => [...s].every((k) => inVlak(P3[k], v))),
    getrokken = lijnen.filter(ziet),
    gestippeld = lijnen.filter((s) => !ziet(s)),
    zijden = Object.entries(maten).map(([s, t]) => ({ a: s[0], b: s[1], t })),
    zinnen = [solidLabel({ ...vorm, counts: false })];
  for (const e of Object.values(extra)) zinnen.push(e.zin);
  if (getrokken.length) zinnen.push(`Ook getekend: ${and(getrokken)}.`);
  if (gestippeld.length) zinnen.push(`Ook gestippeld: ${and(gestippeld)}.`);
  if (zijden.length)
    zinnen.push(
      `${zijden.length > 1 ? 'Lengtes' : 'Lengte'}: ${and(zijden.map((z) => `${z.a}${z.b} = ${z.t}`))}.`,
    );
  if (boogMet)
    zinnen.push(
      `Bij ${boog.at} staat een boogje${zonderBenen ? '' : `, tussen ${boog.at}${boog.p} en ${boog.at}${boog.q}`}.`,
    );
  return goniFig({
    pts,
    lijnen: [...f.edges.filter((e) => !f.hidden.includes(e)), ...getrokken],
    stippel: [...f.hidden, ...gestippeld],
    bogen: boogMet ? [{ ...boog, t: '' }] : [],
    zijden,
    desc: zinnen.join(' '),
    w: 300,
    maxH: 250,
  });
}

// Is de figuur goed te lezen? Geen twee punten vlak bij elkaar, geen lijn die vlak langs een punt loopt
// dat er niet op ligt, en de benen van het boogje staan in de tekening ver genoeg uit elkaar.
const afstand2 = (p, a, b) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};
function leesbaar(vorm, extra, lijnen, boog) {
  const { f, P3, pts } = model(vorm, extra),
    K = Object.keys(pts),
    xs = K.map((k) => pts[k][0]),
    ys = K.map((k) => pts[k][1]),
    maat = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  for (const [i, a] of K.entries())
    for (const b of K.slice(i + 1))
      if (Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]) < 0.1 * maat) return false;
  for (const s of [...f.edges, ...lijnen])
    for (const k of K)
      if (
        !s.includes(k) &&
        afstand2(pts[k], pts[s[0]], pts[s[1]]) < 0.05 * maat &&
        !opLijnstuk(P3[k], P3[s[0]], P3[s[1]])
      )
        return false;
  if (boog) {
    const [a, p, q] = [boog.at, boog.p, boog.q].map((k) => pts[k]),
      u = [p[0] - a[0], p[1] - a[1]],
      w = [q[0] - a[0], q[1] - a[1]],
      cos = (u[0] * w[0] + u[1] * w[1]) / (Math.hypot(...u) * Math.hypot(...w));
    if (deg(Math.acos(Math.max(-1, Math.min(1, cos)))) < 20) return false;
  }
  return true;
}

// ---------- Een balk ----------

// Letters bij de hoekpunten: eerst het grondvlak, dan het bovenvlak, tegen de klok in, zoals solid().
const BALKEN = ['ABCDEFGH', 'PQRSTUVW', 'DEFGHIJK', 'KLMNPQRS'];
const balkNaam = (L) => `${L.slice(0, 4)}.${L.slice(4)}`;
// Een hoekpunt als drie bits: naar rechts (lengte), naar achteren (breedte) en omhoog (hoogte), in de
// volgorde van de letters.
const BIT = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [1, 1, 1],
  [0, 1, 1],
];
const idx = (b) => BIT.findIndex((x) => x.every((c, a) => c === b[a]));
const flip = (b, ...as) => b.map((c, a) => (as.includes(a) ? 1 - c : c));
// De ribben met een maat in de figuur: AB (lengte), BC (breedte) en AE (hoogte).
const GEMETEN = [
  [0, 1],
  [1, 2],
  [0, 4],
];
const gemeten = (p, q) =>
  GEMETEN.some(([a, b]) => (idx(p) === a && idx(q) === b) || (idx(p) === b && idx(q) === a));

// De rechthoekige driehoeken in een balk waar een hoek in kan zitten, met de rechte hoek bij R.
//  - DIAG: in een diagonaalvlak. RP is een ribbe in richting i, en RQ is de diagonaal van het zijvlak
//    loodrecht op RP. PQ is dan een ruimtediagonaal. Alleen als dat zijvlak naar je toe gekeerd is, zodat
//    de figuur niet te veel stippellijnen heeft. S ligt op de weg van R naar Q langs twee ribben, liefst
//    ribben met een maat in de figuur: RQ² = RS² + SQ².
//  - VLAK: in een zijvlak dat naar je toe gekeerd is. RP en RQ zijn twee ribben, PQ een diagonaal.
const VERBORGEN = solidFacts({ kind: 'balk' }).hiddenFaces.map((w) => [...w].sort().join(''));
const zichtbaar = (bs) =>
  !VERBORGEN.includes(
    bs
      .map((b) => 'ABCDEFGH'[idx(b)])
      .sort()
      .join(''),
  );
const DIAG = [],
  VLAK = [];
for (const R of BIT)
  for (const i of [0, 1, 2]) {
    const [j, k] = [0, 1, 2].filter((a) => a !== i),
      Q = flip(R, j, k);
    if (zichtbaar([R, flip(R, j), Q, flip(R, k)])) {
      const S = [flip(R, j), flip(R, k)]
        .map((s) => ({ s, n: gemeten(R, s) + gemeten(s, Q) }))
        .sort((a, b) => b.n - a.n)[0].s;
      DIAG.push({ R, i, P: flip(R, i), Q, S });
    }
    if (zichtbaar([R, flip(R, j), Q, flip(R, k)]))
      VLAK.push({ R, P: flip(R, j), Q: flip(R, k), vlak: [R, flip(R, j), Q, flip(R, k)] });
  }

// Een balk met maten [l, b, h] voor solidFacts en ruimteFig.
const balkVorm = (L, [l, b, h]) => ({ kind: 'balk', l, b, h, letters: L });
const balkMaten = (L, dims, eh) => ({
  [L[0] + L[1]]: `${d(dims[0])} ${eh}`,
  [L[1] + L[2]]: `${d(dims[1])} ${eh}`,
  [L[0] + L[4]]: `${d(dims[2])} ${eh}`,
});

// Een hoek in een diagonaalvlak van een balk: in driehoek t uit DIAG, bij Q (tussen de diagonaal van het
// zijvlak en de ruimtediagonaal) of bij P (tussen de ribbe en de ruimtediagonaal). De hoek, de figuur,
// de uitwerking, de valkuilen en de controle. metLengte: de vraag vraagt ook de lengte van RQ.
function balkHoek(L, dims, t, bijQ, eh, metLengte = false) {
  const nm = (b) => L[idx(b)],
    ln = (a, b) => opVolgorde([a, b], L),
    // RS loopt in richting as en SQ in richting aq.
    as = [0, 1, 2].find((a) => t.S[a] !== t.R[a]),
    aq = [0, 1, 2].find((a) => a !== t.i && a !== as),
    [R, P, Q, S, S2, O] = [t.R, t.P, t.Q, t.S, flip(t.R, aq), flip(t.R, 0, 1, 2)].map(nm),
    e = dims[t.i],
    [a, b] = [dims[as], dims[aq]],
    n = rd(a * a + b * b, 4),
    q = Math.sqrt(n),
    sp = Math.hypot(e, a, b),
    X = bijQ ? Q : P,
    Y = bijQ ? P : Q,
    naam = `${opVolgorde([R, Y], L)[0]}${X}${opVolgorde([R, Y], L)[1]}`,
    tri = opVolgorde([R, P, Q], L),
    vlak = rondom([R, P, O, Q], L),
    zijvlak = rondom([R, S, Q, S2], L),
    [RP, RQ, PQ, RS, SQ] = [ln(R, P), ln(R, Q), ln(P, Q), ln(R, S), ln(S, Q)],
    wortel = `√${d(n)}`,
    [ovN, aanN, ovT, aanT] = bijQ ? [RP, RQ, d(e), wortel] : [RQ, RP, wortel, d(e)],
    r = bijQ ? e / q : q / e,
    g = INV.tan(r),
    breuk = `{${ovT}/${aanT}}`;
  // De hoek met een andere lengte voor de diagonaal RQ.
  const met = (diag) => INV.tan(bijQ ? e / diag : diag / e);
  // De schets van het diagonaalvlak: een rechthoek met de rechte hoek bij R en de ruimtediagonaal PQ.
  const schets = goniFig({
    pts: { [R]: [0, 0], [Q]: [q, 0], [O]: [q, e], [P]: [0, e] },
    lijnen: [R + Q, Q + O, O + P, P + R, P + Q],
    rechts: [{ at: R, p: Q, q: P }],
    bogen: [{ at: X, p: R, q: Y, t: '' }],
    zijden: [
      { a: R, b: P, t: `${d(e)} ${eh}` },
      { a: R, b: Q, t: `${wortel} ${eh}` },
    ],
    desc: `Rechthoek ${vlak} met de diagonaal ${PQ}. Lengtes: ${RP} = ${d(e)} ${eh} en ${RQ} = ${wortel} ${eh}. De hoek bij ${R} is recht. Bij ${X} staat een boogje, tussen ${X}${R} en ${X}${Y}.`,
    w: 260,
    maxH: 200,
  });
  const fig = ruimteFig({
    vorm: balkVorm(L, dims),
    lijnen: [RQ, PQ],
    maten: balkMaten(L, dims, eh),
    boog: { at: X, p: R, q: Y },
  });
  const steps = [
    `∠${naam} ligt in △${tri}. Die driehoek ligt in het {{diagonaalvlak|diagonaalvlak}} ${vlak}.`,
    H(
      `${T(`Schets het diagonaalvlak ${vlak}. △${tri} is rechthoekig bij ${R}, want ribbe ${RP} staat loodrecht op zijvlak ${zijvlak}, en ${RQ} ligt in dat zijvlak.`)}<br>${schets}`,
    ),
    `Van ∠${naam} is ${ovN} de overstaande zijde en ${aanN} de aanliggende zijde.`,
    kies('tan', `∠${naam}`),
    `${RQ} is een diagonaal van zijvlak ${zijvlak}: die bereken je eerst met Pythagoras.`,
    `△${opVolgorde([R, S, Q], L)} is rechthoekig bij ${S}, dus ${RQ}^2 = ${RS}^2 + ${SQ}^2`,
    `${RQ}^2 = ${d(a)}^2 + ${d(b)}^2 = ${d(rd(a * a, 4))} + ${d(rd(b * b, 4))} = ${d(n)}`,
    `${RQ} = ${wortel}${metLengte ? ` ≈ ${af(q, 1)} ${eh}` : ''}`,
    `tan(∠${naam}) = {${ovN}/${aanN}} = ${breuk} geeft ∠${naam} = tan⁻¹(${breuk}) ≈ ${af(g, 1)}°`,
  ];
  const hoekTraps = (i, fld) => [
    trap(
      'verkeerd-vlak',
      `Je hebt een ribbe gebruikt in plaats van ${RQ}. ∠${naam} ligt in diagonaalvlak ${vlak}, en daar is ${RQ} een zijde van △${tri}. ${RQ} is een diagonaal van zijvlak ${zijvlak}: bereken die eerst met Pythagoras.`,
      als(i, met(a), fld),
      als(i, met(b), fld),
    ),
    trap(
      'ruimtediagonaal-verwisseld',
      `Je hebt de ruimtediagonaal ${PQ} gebruikt in plaats van ${RQ}. ${RQ} is een diagonaal van zijvlak ${zijvlak}: daarvoor tel je de kwadraten van twee ribben op, niet van drie.`,
      als(i, met(sp), fld),
    ),
    trap(
      'pythagoras-afgetrokken',
      `Je hebt bij Pythagoras afgetrokken. ${RQ} is de schuine zijde van △${opVolgorde([R, S, Q], L)}, dus tel je de kwadraten op: ${RQ}² = ${RS}² + ${SQ}².`,
      als(i, met(Math.sqrt(Math.abs(a * a - b * b))), fld),
    ),
    trap(
      'wortel-vergeten',
      `Je hebt ${RQ}² in de breuk gezet in plaats van ${RQ}. Laat de wortel staan: ${RQ} = ${wortel}.`,
      als(i, met(n), fld),
    ),
    trap(
      'te-vroeg-afgerond',
      VROEG,
      als(i, met(rd(q, 1)), fld),
      als(i, met(rd(q, 0)), fld),
      als(i, INV.tan(rd(r, 2)), fld),
    ),
    trap(
      'overstaand-aanliggend-verwisseld',
      `Je hebt overstaand en aanliggend verwisseld. tan(∠${naam}) is de zijde tegenover ${X} gedeeld door de zijde die tegen ${X} aan ligt: ${ovN}/${aanN}.`,
      als(i, INV.tan(1 / r), fld),
    ),
    trap('tan-in-plaats-van-inverse', inverse('tan'), als(i, GON.tan(r), fld, true)),
    trap('rekenmachine-in-radialen', RAD, als(i, RADINV.tan(r), fld)),
    trap(
      'sin-of-cos-zonder-schuine-zijde',
      `De schuine zijde ${PQ} doet hier niet mee: je kent de twee rechthoekszijden ${RP} en ${RQ}. Dan gebruik je tan.`,
      als(i, INV.sin(r), fld),
      als(i, INV.cos(r), fld),
    ),
  ];
  const lengteTraps = (i, fld) => [
    trap(
      'wortel-vergeten',
      `Dat is ${RQ}². Neem nog de wortel: ${RQ} = ${wortel}.`,
      als(i, n, fld),
    ),
    trap(
      'pythagoras-afgetrokken',
      `Je hebt afgetrokken. ${RQ} is de schuine zijde van △${opVolgorde([R, S, Q], L)}, dus tel je de kwadraten op.`,
      als(i, Math.sqrt(Math.abs(a * a - b * b)), fld),
    ),
    trap(
      'ruimtediagonaal-verwisseld',
      `Dat is de lengte van de ruimtediagonaal ${PQ}. ${RQ} is een diagonaal van zijvlak ${zijvlak}: tel de kwadraten van twee ribben op, niet van drie.`,
      als(i, sp, fld),
    ),
    trap(
      'lengtes-opgeteld',
      `Je hebt de ribben opgeteld. Met Pythagoras tel je de kwadraten op en neem je daarna de wortel.`,
      als(i, a + b, fld),
    ),
  ];
  // Anders gerekend: met de coördinaten van de hoekpunten de lengte van RQ, de rechte hoek bij R en de
  // hoek bij X met het inproduct. lengte is het antwoord voor RQ, als de vraag daarnaar vraagt.
  const v = (antwoord, lengte = q) => {
    const p = solidFacts(balkVorm(L, dims)).pts;
    return (
      near(len3(sub3(p[Q], p[R])), lengte, 1e-9) &&
      near(hoek3(p[R], p[P], p[Q]), 90, 1e-9) &&
      near(hoek3(p[X], p[R], p[Y]), antwoord, 1e-9)
    );
  };
  return { g, q, n, naam, fig, steps, hoekTraps, lengteTraps, v, X, R, RQ, tri, vlak };
}

// Maten van een balk in cm, met een driehoek uit DIAG en de hoek bij Q of P, zo dat de figuur goed te
// lezen is, de diagonaal van het zijvlak geen heel getal is en de hoek niet te scherp of te plat.
function balkKeuze() {
  return until(
    () => ({
      L: pick(BALKEN),
      dims: [ri(3, 12), ri(2, 8), ri(2, 10)],
      t: pick(DIAG),
      bijQ: coin(),
    }),
    ({ dims, t, bijQ }) => {
      const as = [0, 1, 2].filter((a) => a !== t.i),
        n = as.reduce((s, a) => s + dims[a] * dims[a], 0),
        e = dims[t.i],
        g = INV.tan(bijQ ? e / Math.sqrt(n) : Math.sqrt(n) / e),
        nm = (b) => 'ABCDEFGH'[idx(b)],
        [R, P, Q] = [t.R, t.P, t.Q].map(nm);
      return (
        Math.max(...dims) / Math.min(...dims) <= 4 &&
        !Number.isInteger(Math.sqrt(n)) &&
        g >= 20 &&
        g <= 70 &&
        leesbaar(balkVorm('ABCDEFGH', dims), {}, [R < Q ? R + Q : Q + R, P + Q], {
          at: bijQ ? Q : P,
          p: R,
          q: bijQ ? P : Q,
        })
      );
    },
  );
}

const BALK_HINT =
  'Zoek het vlak waarin de twee benen van de hoek liggen, en schets dat vlak. Bereken eerst de diagonaal van het zijvlak met de {{stelling-van-pythagoras|stelling van Pythagoras}}, en laat de wortel staan. Gebruik dan de {{tangens|tangens}}.';

// ---------- 320 Een hoek in een balk benoemen ----------

// De lijnstukken die in de figuur van 320 getekend zijn: de zijde van de driehoek tegenover de rechte hoek,
// en in een diagonaalvlak ook de diagonaal van het zijvlak.
const benoemLijnen = ({ L, t, inDiag }) => {
  const [R, P, Q] = [t.R, t.P, t.Q].map((b) => L[idx(b)]),
    lk = (a, b) => opVolgorde([a, b], L);
  return inDiag ? [lk(R, Q), lk(P, Q)] : [lk(P, Q)];
};
// De balk, de driehoek en de hoek van 320. Alleen een figuur die goed te lezen is: het boogje is te zien
// en de lijnstukken vallen niet samen.
function benoemKeuze() {
  return until(
    () => {
      const inDiag = ri(0, 2) > 0;
      return {
        L: pick(BALKEN),
        dims: [ri(4, 6), ri(3, 4), ri(3, 5)],
        inDiag,
        t: pick(inDiag ? DIAG : VLAK),
        bijQ: coin(),
      };
    },
    (k) => {
      const nm = (b) => k.L[idx(b)],
        [R, P, Q] = [k.t.R, k.t.P, k.t.Q].map(nm);
      return leesbaar(balkVorm(k.L, k.dims), {}, benoemLijnen(k), {
        at: k.bijQ ? Q : P,
        p: R,
        q: k.bijQ ? P : Q,
      });
    },
  );
}

function s320benoemen() {
  const { L, dims, inDiag, t, bijQ } = benoemKeuze();
  const nm = (b) => L[idx(b)],
    [R, P, Q] = [t.R, t.P, t.Q].map(nm),
    X = bijQ ? Q : P,
    Y = bijQ ? P : Q,
    ln = (a, b) => opVolgorde([a, b], L),
    [u, w] = opVolgorde([R, Y], L),
    goed = `∠${u}${X}${w}`,
    tri = opVolgorde([R, P, Q], L);
  // De vlakken van de balk: zes zijvlakken en zes diagonaalvlakken, elk als vier hoekpunten rondom.
  const vlakken = [];
  for (const Rb of BIT)
    for (const i of [0, 1, 2]) {
      const [j, k] = [0, 1, 2].filter((a) => a !== i),
        zij = rondom([Rb, flip(Rb, j), flip(Rb, j, k), flip(Rb, k)].map(nm), L),
        diag = rondom([Rb, flip(Rb, i), flip(Rb, 0, 1, 2), flip(Rb, j, k)].map(nm), L);
      for (const [soort, v] of [
        ['zijvlak', zij],
        ['diagonaalvlak', diag],
      ])
        if (!vlakken.some((x) => x.v === v)) vlakken.push({ soort, v });
    }
  const bevat = (v, ks) => ks.filter((k) => v.includes(k)).length,
    eigen = vlakken.find((x) => bevat(x.v, [R, P, Q]) === 3),
    vlakTekst = (x) => `${x.soort} ${x.v}`,
    anders = shuffle(vlakken.filter((x) => x !== eigen && bevat(x.v, [R, P, Q]) === 2)).slice(0, 3),
    vlakOpties = [eigen, ...anders].map(vlakTekst).sort(),
    // Een andere letter bij hetzelfde hoekpunt: een buur van X in de balk die niet in de driehoek zit.
    buur = BIT.map(nm).find(
      (k) =>
        ![R, P, Q].includes(k) &&
        BIT[L.indexOf(k)].filter((c, a) => c !== BIT[L.indexOf(X)][a]).length === 1,
    ),
    [bu, bw] = opVolgorde([buur, w], L),
    naamOpties = [goed, `∠${X}${u}${w}`, `∠${u}${w}${X}`, `∠${bu}${X}${bw}`].sort(),
    getekend = inDiag ? `zijn ${ln(R, Q)} en ${ln(P, Q)}` : `is ${ln(P, Q)}`;
  const fields = [
    { sel: naamOpties, a: goed, pre: 'De hoek met het boogje is', label: 'naam van de hoek' },
    {
      sel: vlakOpties,
      a: vlakTekst(eigen),
      pre: 'De hoek ligt in',
      label: 'het vlak waarin de hoek ligt',
      br: true,
    },
    {
      sel: [...tri],
      a: R,
      pre: `△${tri} is rechthoekig bij`,
      label: `het hoekpunt van de rechte hoek van driehoek ${tri}`,
      br: true,
    },
  ];
  const reden = inDiag
    ? `ribbe ${ln(R, P)} staat loodrecht op het zijvlak waar ${ln(R, Q)} in ligt`
    : `${ln(R, P)} en ${ln(R, Q)} zijn twee ribben die bij ${R} samenkomen`;
  return {
    q: T(
      `In balk ${balkNaam(L)} ${getekend} getekend, en bij ${X} staat een boogje. Hoe heet de hoek met het boogje? In welk vlak ligt hij? En bij welk hoekpunt is de driehoek met die hoek erin rechthoekig?`,
    ),
    fig: ruimteFig({
      vorm: balkVorm(L, dims),
      lijnen: benoemLijnen({ L, t, inDiag }),
      boog: { at: X, p: R, q: Y, zonderBenen: true },
    }),
    rek: false,
    fields,
    hint: 'Een hoek met drie letters heeft het hoekpunt in het midden. Het vlak van de hoek is het vlak waar de twee benen allebei in liggen. De rechte hoek zit waar twee zijden loodrecht op elkaar staan.',
    steps: [
      `Het boogje staat bij ${X}, dus ${X} is het hoekpunt en staat in het midden: ${goed}.`,
      `De benen ${ln(X, R)} en ${ln(X, Y)} liggen allebei in ${eigen.soort === 'diagonaalvlak' ? '{{diagonaalvlak|diagonaalvlak}}' : 'zijvlak'} ${eigen.v}, dus de hoek ligt in ${eigen.soort} ${eigen.v}.`,
      `△${tri} is rechthoekig bij ${R}: ${reden}.`,
    ],
    traps: [
      {
        id: 'verkeerd-hoekpunt',
        f: (v) => v[0] !== goed && naamOpties.includes(v[0]) && v[0][2] !== X,
        m: `Het hoekpunt van een hoek staat in het midden van de drie letters. Het boogje staat bij ${X}, dus ${X} staat in het midden.`,
      },
      {
        id: 'verkeerd-been',
        f: (v) => v[0] !== goed && naamOpties.includes(v[0]) && v[0][2] === X,
        m: `Het hoekpunt klopt, maar de andere letters niet. Die zijn de eindpunten van de twee lijnstukken waar het boogje tussen staat.`,
      },
      {
        id: 'verkeerd-vlak',
        f: (v) => vlakOpties.includes(v[1]) && v[1] !== vlakTekst(eigen),
        m: `In dat vlak liggen niet alle drie de punten ${u}, ${X} en ${w}. Zoek het vlak waar de twee benen ${ln(X, R)} en ${ln(X, Y)} allebei in liggen.`,
      },
      {
        id: 'rechte-hoek-verkeerd',
        f: (v) => [...tri].includes(v[2]) && v[2] !== R,
        m: `Bij ${X} staat de hoek die je zoekt. De rechte hoek ligt tegenover de langste zijde van △${tri}: de schuine zijde ${ln(P, Q)}.`,
      },
    ],
    // Narekenen met de coördinaten: bij R is de hoek 90° met het inproduct, bij X niet, het goede vlak
    // bevat alle drie de punten, en elk ander vlak in de lijst niet.
    v: () => {
      const p = solidFacts(balkVorm(L, dims)).pts,
        hoekBij = (k) => hoek3(p[k], ...[...tri].filter((x) => x !== k).map((x) => p[x])),
        punten = (s) => [...s.split(' ')[1]].map((k) => p[k]),
        inHet = (s) => [...tri].every((k) => inVlak(p[k], punten(s)));
      return (
        near(hoekBij(fields[2].a), 90, 1e-9) &&
        hoekBij(fields[0].a[2]) < 90 - 1e-6 &&
        fields[0].a[2] === X &&
        punten(fields[1].a).every((pt) => inVlak(pt, punten(fields[1].a))) &&
        inHet(fields[1].a) &&
        vlakOpties.filter((s) => s !== fields[1].a).every((s) => !inHet(s))
      );
    },
  };
}

// ---------- 321 Eerst Pythagoras, dan de hoek ----------

function s321pythagorasEnHoek() {
  const { L, dims, t, bijQ } = balkKeuze(),
    c = balkHoek(L, dims, t, bijQ, 'cm', true),
    fields = [{ ...AF(`${c.RQ} =`, c.q, 1, 'cm'), label: `${c.RQ} in cm` }, hoekVeld(c.naam, c.g)];
  return {
    q: T(
      `Van balk ${balkNaam(L)} is ${L[0]}${L[1]} = ${dims[0]} cm, ${L[1]}${L[2]} = ${dims[1]} cm en ${L[0]}${L[4]} = ${dims[2]} cm. Bereken ${c.RQ} en ∠${c.naam}.${needRound(fields)}`,
    ),
    fig: c.fig,
    fields,
    rek: 'tan',
    hint: T(BALK_HINT),
    steps: c.steps,
    traps: samen([...c.lengteTraps(0, fields[0]), ...c.hoekTraps(1, fields[1])]),
    v: () => c.v(fields[1].a, fields[0].a),
  };
}

// ---------- 322 Een hoek in een balk ----------

function s322hoekInBalk() {
  const { L, dims, t, bijQ } = balkKeuze(),
    c = balkHoek(L, dims, t, bijQ, 'cm'),
    fields = [hoekVeld(c.naam, c.g)];
  return {
    q: T(
      `Van balk ${balkNaam(L)} is ${L[0]}${L[1]} = ${dims[0]} cm, ${L[1]}${L[2]} = ${dims[1]} cm en ${L[0]}${L[4]} = ${dims[2]} cm. Bereken ∠${c.naam}.${needRound(fields)}`,
    ),
    fig: c.fig,
    fields,
    rek: 'tan',
    hint: T(BALK_HINT),
    steps: c.steps,
    traps: samen(c.hoekTraps(0, fields[0])),
    v: () => c.v(fields[0].a),
  };
}

// ---------- Een piramide ----------

const PIRAMIDES = ['ABCD', 'PQRS', 'EFGH'];
// Een piramide T.ABCD met een vierkant grondvlak met zijde s en vier even lange opstaande ribben. M is
// het midden van het grondvlak, recht onder T, en N het midden van de voorste ribbe AB. soort:
//  - 'ribbe': ∠TAC tussen een opstaande ribbe en de diagonaal van het grondvlak, met de opstaande ribbe r.
//    AM is de helft van AC, en cos(∠TAC) = AM/TA.
//  - 'hoogte': dezelfde hoek, met de hoogte h = TM. tan(∠TAC) = TM/AM.
//  - 'zijvlak': ∠TNM, met de opstaande ribbe r. Eerst TN met Pythagoras in △TAN, dan cos(∠TNM) = MN/TN.
// v0 kiest het hoekpunt van de hoek bij 'ribbe' en 'hoogte': 0 voor A, 1 voor B.
function piramideHoek({ Lb, s, soort, r, h, v0 = 0, eh }) {
  const ord = `T${Lb}MN`,
    ln = (a, b) => opVolgorde([a, b], ord),
    dr = (...ks) => opVolgorde(ks, ord),
    half = s / 2,
    n2 = rd(2 * s * s, 4),
    ac = Math.sqrt(n2),
    am = ac / 2,
    hoogte = soort === 'hoogte' ? h : Math.sqrt(r * r - (s * s) / 2),
    vorm = {
      kind: 'piramide',
      base: [
        [0, 0],
        [s, 0],
        [s, s],
        [0, s],
      ],
      h: hoogte,
      letters: `T${Lb}`,
    },
    [A, B, C] = Lb,
    extra = {
      M: { p: [half, half, 0], zin: 'M is het midden van het grondvlak.' },
      ...(soort === 'zijvlak'
        ? { N: { p: [half, 0, 0], zin: `N is het midden van ${A}${B}.` } }
        : {}),
    },
    maten = {
      [B + C]: `${d(s)} ${eh}`,
      ...(soort === 'hoogte' ? { TM: `${d(h)} ${eh}` } : { [`T${A}`]: `${d(r)} ${eh}` }),
    };
  if (soort === 'zijvlak') {
    const n = rd(r * r - half * half, 4),
      tn = Math.sqrt(n),
      c = half / tn,
      g = INV.cos(c),
      wortel = `√${d(n)}`,
      breuk = `{${d(half)}/${wortel}}`,
      met = (x, y) => INV.cos(x / y),
      [TN, MN, TA, AN] = [ln('T', 'N'), ln('M', 'N'), ln('T', A), ln(A, 'N')],
      lijnen = [TN, MN, ln('T', 'M')],
      boog = { at: 'N', p: 'T', q: 'M' };
    return {
      g,
      naam: 'TNM',
      rek: 'cos',
      vorm,
      extra,
      lijnen,
      boog,
      fig: ruimteFig({ vorm, extra, lijnen, maten, boog }),
      hint: `△${dr('T', 'M', 'N')} is rechthoekig bij M, want M ligt recht onder T. Bereken eerst ${TN} met de {{stelling-van-pythagoras|stelling van Pythagoras}} in △${dr('T', A, 'N')}, en laat de wortel staan.`,
      steps: [
        `M is het midden van het grondvlak en ligt recht onder T, dus △${dr('T', 'M', 'N')} is rechthoekig bij M.`,
        H(
          `${T(`Schets △${dr('T', 'M', 'N')}.`)}<br>${goniTri({
            L: 'MNT',
            recht: 'M',
            maten: { MN: half, NT: tn },
            labels: { MN: `${d(half)} ${eh}`, NT: `${wortel} ${eh}` },
            boog: { at: 'N', t: '' },
            w: 260,
            maxH: 200,
          })}`,
        ),
        `Van ∠TNM is ${MN} de aanliggende zijde en ${TN} de schuine zijde.`,
        kies('cos', '∠TNM'),
        `N is het midden van ${A}${B}, dus ${AN} = ${d(half)}, en ${MN} is de helft van ${B}${C}: ${MN} = ${d(half)}. ${TN} bereken je eerst met Pythagoras.`,
        `△${dr('T', A, 'N')} is rechthoekig bij N, dus ${TN}^2 = ${TA}^2 - ${AN}^2`,
        `${TN}^2 = ${d(r)}^2 - ${d(half)}^2 = ${d(rd(r * r, 4))} - ${d(rd(half * half, 4))} = ${d(n)}`,
        `${TN} = ${wortel}`,
        `cos(∠TNM) = {${MN}/${TN}} = ${breuk} geeft ∠TNM = cos⁻¹(${breuk}) ≈ ${af(g, 1)}°`,
      ],
      traps: (i, fld) => [
        trap(
          'verkeerd-vlak',
          `Je hebt de opstaande ribbe ${TA} gebruikt. Die ligt niet in △${dr('T', 'M', 'N')}: daar hoort ${TN} bij, de hoogtelijn van zijvlak T${A}${B}.`,
          als(i, met(half, r), fld),
        ),
        trap(
          'pythagoras-opgeteld',
          `Je hebt bij Pythagoras opgeteld. ${TA} is de schuine zijde van △${dr('T', A, 'N')}, dus trek je af: ${TN}² = ${TA}² − ${AN}².`,
          als(i, met(half, Math.sqrt(r * r + half * half)), fld),
        ),
        trap(
          'halve-zijde-vergeten',
          `${MN} is de helft van ${B}${C}, want M is het midden van het grondvlak.`,
          als(i, met(s, tn), fld),
        ),
        trap(
          'wortel-vergeten',
          `Je hebt ${TN}² in de breuk gezet in plaats van ${TN}. Laat de wortel staan: ${TN} = ${wortel}.`,
          als(i, met(half, n), fld),
        ),
        trap(
          'te-vroeg-afgerond',
          VROEG,
          als(i, met(half, rd(tn, 1)), fld),
          als(i, met(half, rd(tn, 0)), fld),
          als(i, INV.cos(rd(c, 2)), fld),
        ),
        trap(
          'sin-en-cos-verwisseld',
          `Je hebt sin en cos verwisseld. ${MN} ligt tegen ∠TNM aan, en bij de aanliggende zijde en de schuine zijde hoort cos.`,
          als(i, INV.sin(c), fld),
        ),
        trap(
          'tan-terwijl-schuin-meedoet',
          `De schuine zijde ${TN} doet mee, dus je gebruikt sin of cos. Met tan reken je alleen met de twee rechthoekszijden.`,
          als(i, INV.tan(c), fld),
        ),
        trap('cos-in-plaats-van-inverse', inverse('cos'), als(i, GON.cos(c), fld)),
        trap('rekenmachine-in-radialen', RAD, als(i, RADINV.cos(c), fld)),
      ],
      // Anders gerekend: de hoek bij N tussen NT en NM met het inproduct.
      v: (antwoord) => {
        const T3 = [half, half, hoogte],
          A3 = [0, 0, 0];
        return (
          near(len3(sub3(T3, A3)), r, 1e-9) &&
          near(hoek3([half, 0, 0], T3, [half, half, 0]), antwoord, 1e-9)
        );
      },
    };
  }
  const V = Lb[v0],
    U = Lb[v0 + 1],
    W = Lb[v0 + 2],
    naam = `T${V}${W}`,
    [VW, VU, UW, VM, TV] = [ln(V, W), ln(V, U), ln(U, W), ln(V, 'M'), ln('T', V)],
    halfW = `½√${d(n2)}`,
    ribbe = soort === 'ribbe',
    f = ribbe ? 'cos' : 'tan',
    x = ribbe ? am / r : h / am,
    g = INV[f](x),
    breuk = ribbe ? `{${halfW}/${d(r)}}` : `{${d(h)}/${halfW}}`,
    met = (amWaarde) => (ribbe ? INV.cos(amWaarde / r) : INV.tan(h / amWaarde)),
    lijnen = [VW, ln('T', 'M')],
    boog = { at: V, p: 'T', q: W };
  const schets = gelijkbenigFig({
    L: `${V}${W}T`,
    top: 'T',
    voet: 'M',
    basis: ac,
    been: Math.hypot(am, hoogte),
    labels: ribbe
      ? { [`${V}T`]: `${d(r)} ${eh}`, [`${V}M`]: `${halfW} ${eh}` }
      : { TM: `${d(h)} ${eh}`, [`${V}M`]: `${halfW} ${eh}` },
    boog: { at: V, t: '' },
    w: 260,
    maxH: 200,
  });
  return {
    g,
    naam,
    rek: f,
    vorm,
    extra,
    lijnen,
    boog,
    fig: ruimteFig({ vorm, extra, lijnen, maten, boog }),
    hint: `M is het midden van het grondvlak en ligt recht onder T, dus △${dr('T', V, 'M')} is rechthoekig bij M. ${VM} is de helft van de diagonaal ${VW}: bereken ${VW} met de {{stelling-van-pythagoras|stelling van Pythagoras}} en laat de wortel staan.`,
    steps: [
      `M is het midden van het grondvlak en ligt recht onder T. M ligt op ${VW}, dus ∠${naam} ligt in △${dr('T', V, 'M')}, en die is rechthoekig bij M.`,
      H(`${T(`Schets △${dr('T', V, W)} met de hoogte TM.`)}<br>${schets}`),
      ribbe
        ? `Van ∠${naam} is ${VM} de aanliggende zijde en ${TV} de schuine zijde.`
        : `Van ∠${naam} is TM de overstaande zijde en ${VM} de aanliggende zijde.`,
      kies(f, `∠${naam}`),
      `${VM} is de helft van de diagonaal ${VW}: bereken ${VW} eerst met Pythagoras.`,
      `△${dr(V, U, W)} is rechthoekig bij ${U}, dus ${VW}^2 = ${VU}^2 + ${UW}^2`,
      `${VW}^2 = ${d(s)}^2 + ${d(s)}^2 = ${d(rd(s * s, 4))} + ${d(rd(s * s, 4))} = ${d(n2)}`,
      `${VW} = √${d(n2)}, dus ${VM} = ${halfW}`,
      ribbe
        ? `cos(∠${naam}) = {${VM}/${TV}} = ${breuk} geeft ∠${naam} = cos⁻¹(${breuk}) ≈ ${af(g, 1)}°`
        : `tan(∠${naam}) = {TM/${VM}} = ${breuk} geeft ∠${naam} = tan⁻¹(${breuk}) ≈ ${af(g, 1)}°`,
    ],
    traps: (i, fld) => [
      trap(
        'halve-diagonaal-vergeten',
        `Je hebt de hele diagonaal ${VW} gebruikt. M is het midden van ${VW}, dus ${VM} is de helft: ${VM} = ${halfW}.`,
        als(i, met(ac), fld),
      ),
      trap(
        'verkeerd-vlak',
        `Je hebt met de halve ribbe ${d(half)} gerekend, alsof de hoek in een zijvlak ligt. ∠${naam} ligt in het diagonaalvlak T${V}${W}: daar hoort ${VM} bij, de helft van de diagonaal ${VW}.`,
        als(i, met(half), fld),
      ),
      trap(
        'wortel-vergeten',
        `Je hebt ${VW}² gebruikt in plaats van ${VW}. Laat de wortel staan: ${VW} = √${d(n2)}.`,
        als(i, met(n2 / 2), fld),
      ),
      trap(
        'te-vroeg-afgerond',
        VROEG,
        als(i, met(rd(am, 1)), fld),
        als(i, met(rd(ac, 1) / 2), fld),
        als(i, INV[f](rd(x, 2)), fld),
      ),
      ...(ribbe
        ? [
            trap(
              'sin-en-cos-verwisseld',
              `Je hebt sin en cos verwisseld. ${VM} ligt tegen ∠${naam} aan, en bij de aanliggende zijde en de schuine zijde hoort cos.`,
              als(i, INV.sin(x), fld),
            ),
            trap(
              'tan-terwijl-schuin-meedoet',
              `De schuine zijde ${TV} doet mee, dus je gebruikt sin of cos. Met tan reken je alleen met de twee rechthoekszijden.`,
              als(i, INV.tan(x), fld),
            ),
          ]
        : [
            trap(
              'overstaand-aanliggend-verwisseld',
              `Je hebt overstaand en aanliggend verwisseld. tan(∠${naam}) is de zijde tegenover ${V} gedeeld door de zijde die tegen ${V} aan ligt: TM/${VM}.`,
              als(i, INV.tan(1 / x), fld),
            ),
            trap(
              'sin-of-cos-zonder-schuine-zijde',
              `De schuine zijde ${TV} doet hier niet mee: je kent de twee rechthoekszijden TM en ${VM}. Dan gebruik je tan.`,
              als(i, INV.sin(x), fld),
              als(i, INV.cos(x), fld),
            ),
          ]),
      trap(`${f}-in-plaats-van-inverse`, inverse(f), als(i, GON[f](x), fld, true)),
      trap('rekenmachine-in-radialen', RAD, als(i, RADINV[f](x), fld)),
    ],
    // Anders gerekend: de hoek bij V tussen VT en VW met het inproduct, met de coördinaten.
    v: (antwoord) => {
      const p = solidFacts(vorm).pts;
      return (
        (soort === 'hoogte' || near(len3(sub3(p.T, p[V])), r, 1e-9)) &&
        near(hoek3(p[V], p.T, p[W]), antwoord, 1e-9)
      );
    },
  };
}

// ---------- 323 Een hoek in een piramide ----------

function s323piramide() {
  const soort = pick(['ribbe', 'hoogte', 'zijvlak']),
    { Lb, s, r, h, v0 } = until(
      () => ({
        Lb: pick(PIRAMIDES),
        s: 2 * ri(2, 6),
        ...(soort === 'hoogte' ? { h: ri(3, 12) } : { r: ri(4, 14) }),
        v0: soort === 'zijvlak' ? 0 : ri(0, 1),
      }),
      ({ s, r, h }) => {
        const am = s / Math.SQRT2,
          tn2 = r * r - (s * s) / 4,
          g =
            soort === 'ribbe'
              ? r > am && INV.cos(am / r)
              : soort === 'hoogte'
                ? INV.tan(h / am)
                : tn2 > 0 &&
                  !Number.isInteger(Math.sqrt(tn2)) &&
                  r > am &&
                  INV.cos(s / 2 / Math.sqrt(tn2));
        // Geen hoek die precies uitkomt, zoals 45° bij een ribbe even lang als de zijde: dan is er niets af te ronden.
        return g >= 30 && g <= 72 && !near(g, rd(g, 1), 1e-6);
      },
    ),
    c = piramideHoek({ Lb, s, soort, r, h, v0, eh: 'cm' }),
    fields = [hoekVeld(c.naam, c.g)],
    gegeven =
      soort === 'hoogte'
        ? `De hoogte TM is ${h} cm.`
        : `De opstaande ribben zijn allemaal ${r} cm lang.`;
  return {
    q: T(
      `Piramide T.${Lb} heeft een vierkant grondvlak met zijde ${s} cm. ${gegeven} M is het midden van het grondvlak${soort === 'zijvlak' ? ` en N het midden van ${Lb[0]}${Lb[1]}` : ''}. Bereken ∠${c.naam}.${needRound(fields)}`,
    ),
    fig: c.fig,
    fields,
    rek: c.rek,
    hint: T(c.hint),
    steps: c.steps,
    traps: samen(c.traps(0, fields[0])),
    v: () => c.v(fields[0].a),
  };
}

// ---------- 324 Goniometrie in de ruimte in situaties ----------

// Eigen situaties met een balk (ABCD.EFGH) of een piramide (T.ABCD). Bij een balk is de driehoek die
// uit DIAG met de rechte hoek bij R en de ribbe in richting i; bijQ zegt of de hoek bij Q ligt.
const SITUATIES = [
  {
    soort: 'balk',
    R: [1, 1, 0],
    i: 2,
    bijQ: true,
    eh: 'cm',
    maak: () => ({ dims: [5 * ri(10, 14), 5 * ri(6, 9), 5 * ri(6, 10)] }),
    q: ({ dims: [l, b, h] }) =>
      `Een verhuisdoos is ${l} cm lang, ${b} cm breed en ${h} cm hoog. Een poetsstok staat schuin in de doos, van een hoek van de bodem naar de hoek van de bovenkant die er het verst vanaf ligt. Welke hoek maakt de stok met de bodem?`,
    schets: 'ABCD is de bodem en EFGH de bovenkant. De stok loopt van A naar G.',
    zin: (a) => `De stok maakt een hoek van ongeveer ${a}° met de bodem.`,
  },
  {
    soort: 'balk',
    R: [0, 0, 0],
    i: 2,
    bijQ: false,
    eh: 'm',
    maak: () => ({ dims: [ri(40, 60) / 10, ri(30, 40) / 10, ri(24, 28) / 10] }),
    q: ({ dims: [l, b, h] }) =>
      `Voor een feest hangt Sem een slinger strak van een hoek van het plafond naar de hoek van de vloer die er het verst vanaf ligt. De kamer is ${d(l)} meter lang, ${d(b)} meter breed en ${d(h)} meter hoog. In de hoek waar de slinger begint, komen twee muren samen in een verticale lijn. Welke hoek maakt de slinger met die lijn?`,
    schets:
      'ABCD is de vloer en EFGH het plafond. De slinger loopt van E naar C, en AE is de verticale lijn in de hoek.',
    zin: (a) => `De slinger maakt een hoek van ongeveer ${a}° met de verticale lijn.`,
  },
  {
    soort: 'hoogte',
    eh: 'm',
    maak: () => ({ s: ri(10, 14) / 5, h: ri(14, 20) / 10 }),
    q: ({ s, h }) =>
      `Een tent heeft de vorm van een piramide met een vierkante bodem van ${d(s)} bij ${d(s)} meter. Een stok in het midden houdt de top ${d(h)} meter boven de bodem. Langs de vier schuine ribben loopt een naad. Welke hoek maakt een naad met de bodem?`,
    schets: 'ABCD is de bodem, T de top en M het midden van de bodem. Een naad loopt van A naar T.',
    zin: (a) => `Een naad maakt een hoek van ongeveer ${a}° met de bodem.`,
  },
  {
    soort: 'ribbe',
    eh: 'm',
    maak: () => ({ s: ri(4, 8), r: ri(9, 20) / 2 }),
    q: ({ s, r }) =>
      `Het dak van een vierkante toren is een piramide. De zoldervloer onder het dak is ${d(s)} bij ${d(s)} meter, en de vier schuine ribben van het dak zijn elk ${d(r)} meter lang. Welke hoek maakt een schuine ribbe met de zoldervloer?`,
    schets:
      'ABCD is de zoldervloer, T de top en M het midden van de vloer. Een schuine ribbe loopt van A naar T.',
    zin: (a) => `Een schuine ribbe maakt een hoek van ongeveer ${a}° met de zoldervloer.`,
  },
  {
    soort: 'zijvlak',
    eh: 'm',
    maak: () => ({ s: ri(6, 10) / 2, r: ri(26, 40) / 10 }),
    q: ({ s, r }) =>
      `Een tuinhuisje heeft een piramidedak op een vierkante zoldervloer van ${d(s)} bij ${d(s)} meter. De vier schuine ribben van het dak zijn elk ${d(r)} meter lang. Over het midden van elk dakvlak loopt een rij dakpannen recht omlaag, van de top naar het midden van de dakrand. Welke hoek maakt die rij met de zoldervloer?`,
    schets:
      'ABCD is de zoldervloer, T de top, M het midden van de vloer en N het midden van dakrand AB. De rij dakpannen loopt van T naar N.',
    zin: (a) => `De rij dakpannen maakt een hoek van ongeveer ${a}° met de zoldervloer.`,
  },
];

function s324situatie() {
  const sit = pick(SITUATIES);
  let c, x;
  if (sit.soort === 'balk') {
    const t = DIAG_ALLE.find((k) => k.i === sit.i && k.R.every((b, a) => b === sit.R[a]));
    // De diagonaal van het zijvlak is geen heel getal: dan blijft er een wortel staan.
    x = until(sit.maak, ({ dims }) => {
      const n = [0, 1, 2].filter((a) => a !== t.i).reduce((s, a) => s + dims[a] * dims[a], 0);
      return !Number.isInteger(rd(Math.sqrt(n), 6));
    });
    const b = balkHoek('ABCDEFGH', x.dims, t, sit.bijQ, sit.eh);
    c = { ...b, rek: 'tan', traps: b.hoekTraps, hint: BALK_HINT };
  } else {
    x = until(sit.maak, ({ s, r, h }) => {
      const am = s / Math.SQRT2,
        g =
          sit.soort === 'ribbe'
            ? r > am && INV.cos(am / r)
            : sit.soort === 'hoogte'
              ? INV.tan(h / am)
              : r > am && INV.cos(s / 2 / Math.sqrt(r * r - (s * s) / 4));
      return g >= 20 && g <= 75 && !near(g, rd(g, 1), 1e-6);
    });
    c = piramideHoek({ Lb: 'ABCD', soort: sit.soort, ...x, eh: sit.eh });
  }
  const fields = [{ ...AF('hoek =', c.g, 1, '°'), label: 'de hoek in graden' }];
  return {
    q: T(`${sit.q(x)} ${sit.schets}${needRound(fields)}`),
    fig: c.fig,
    fields,
    rek: c.rek,
    hint: T(`Zoek de rechthoekige driehoek waar de hoek in ligt, en schets die. ${c.hint}`),
    steps: [...c.steps, sit.zin(af(c.g, 1))],
    traps: samen(c.traps(0, fields[0])),
    v: () => c.v(fields[0].a),
  };
}

// ---------- 325 Een hoek naar een punt op een ribbe ----------

// Een punt P op een ribbe, dat geen hoekpunt is, en een rechthoekige driehoek KRP met de rechte hoek bij R.
// RK is een ribbe in richting i. P ligt in het zijvlak door R dat loodrecht op RK staat, op een ribbe van
// dat zijvlak die niet door R gaat: van U, een buur van R, naar O, tegenover R. Zo staat RK loodrecht op
// RP, en RP bereken je met Pythagoras in △RUP, die rechthoekig is bij U. ru is de richting van RU, up die
// van UO. Alleen een zijvlak dat naar je toe gekeerd is, en een ribbe UO zonder maat in de figuur: anders
// staan er twee maten bij dezelfde ribbe.
const OP_RIBBE = [];
for (const R of BIT)
  for (const i of [0, 1, 2]) {
    const [j, k] = [0, 1, 2].filter((a) => a !== i),
      O = flip(R, j, k);
    if (!zichtbaar([R, flip(R, j), O, flip(R, k)])) continue;
    for (const [ru, up] of [
      [j, k],
      [k, j],
    ]) {
      const U = flip(R, ru);
      if (!gemeten(U, O)) OP_RIBBE.push({ R, K: flip(R, i), i, U, O, ru, up });
    }
  }
// De letter van het punt op de ribbe: P, of een andere als de balk al een P heeft.
const puntLetter = (L) => [...'PMTX'].find((k) => !L.includes(k));
// De lengte UP: vanaf U of O gegeven, of P is het midden van UO.
const stukUP = (vanaf, afstand, ribbe) =>
  vanaf === 'U' ? afstand : vanaf === 'O' ? ribbe - afstand : ribbe / 2;

function puntKeuze() {
  return until(
    () => ({
      L: pick(BALKEN),
      dims: [ri(3, 10), ri(2, 8), ri(2, 8)],
      t: pick(OP_RIBBE),
      bijP: coin(),
      vanaf: pick(['U', 'O', 'midden']),
      afstand: ri(2, 7),
    }),
    // P ligt niet vlak bij een hoekpunt: allebei de stukken van de ribbe zijn minstens 2 cm en een kwart
    // van de ribbe, zodat de letter P en de maat erbij niet tegen een andere letter aan staan.
    ({ dims, t, bijP, vanaf, afstand }) => {
      const ribbe = dims[t.up],
        up = stukUP(vanaf, afstand, ribbe),
        n = dims[t.ru] ** 2 + up ** 2,
        e = dims[t.i],
        g = INV.tan(bijP ? e / Math.sqrt(n) : Math.sqrt(n) / e),
        nm = (b) => 'ABCDEFGH'[idx(b)],
        [R, K, U, O] = [t.R, t.K, t.U, t.O].map(nm),
        feiten = solidFacts(balkVorm('ABCDEFGH', dims)),
        p3 = feiten.pts,
        P = p3[U].map((c, a) => c + ((p3[O][a] - c) * up) / ribbe),
        // Een hoekpunt waarvan alle drie de ribben gestippeld zijn, ligt achter de balk. Een boogje daar
        // wordt doorsneden door de getrokken lijnen en is slecht te lezen (#377).
        verborgen = (x) => feiten.hidden.filter((r) => r.includes(x)).length >= 3;
      return (
        !(!bijP && verborgen(K)) &&
        Math.max(...dims) / Math.min(...dims) <= 3 &&
        (vanaf === 'midden' ? ribbe % 2 === 0 : afstand < ribbe) &&
        Math.min(up, ribbe - up) >= Math.max(2, ribbe / 4) &&
        // Een ribbe naar achteren is in de tekening korter: ook daar staat P ver genoeg van een hoekpunt.
        Math.min(up, ribbe - up) * (t.up === 1 ? Math.SQRT1_2 : 1) >=
          0.15 * (Math.max(dims[0], dims[2]) + dims[1] / 2) &&
        !Number.isInteger(rd(Math.sqrt(n), 6)) &&
        g >= 20 &&
        g <= 70 &&
        !near(g, rd(g, 1), 1e-6) &&
        leesbaar(balkVorm('ABCDEFGH', dims), { P: { p: P } }, [R + 'P', K + 'P'], {
          at: bijP ? 'P' : K,
          p: bijP ? K : R,
          q: bijP ? R : 'P',
        })
      );
    },
  );
}

function s325puntOpRibbe() {
  const { L, dims, t, bijP, vanaf, afstand } = puntKeuze(),
    eh = 'cm',
    nm = (b) => L[idx(b)],
    p = puntLetter(L),
    ord = L + p,
    ln = (a, b) => opVolgorde([a, b], ord),
    [R, K, U, O] = [t.R, t.K, t.U, t.O].map(nm),
    ribbe = dims[t.up],
    up = stukUP(vanaf, afstand, ribbe),
    a = dims[t.ru],
    e = dims[t.i],
    n = rd(a * a + up * up, 4),
    q = Math.sqrt(n),
    r = bijP ? e / q : q / e,
    g = INV.tan(r),
    [RK, RP, KP, RU, UO, UP, OP] = [
      ln(R, K),
      ln(R, p),
      ln(K, p),
      ln(R, U),
      ln(U, O),
      ln(U, p),
      ln(O, p),
    ],
    naam = bijP ? `${opVolgorde([K, R], L)[0]}${p}${opVolgorde([K, R], L)[1]}` : `${p}${K}${R}`,
    X = bijP ? p : K,
    tri = opVolgorde([R, K, p], ord),
    rup = opVolgorde([R, U, p], ord),
    zijvlak = rondom([t.R, t.U, t.O, flip(t.R, t.up)].map(nm), L),
    wortel = `√${d(n)}`,
    [ovN, aanN, ovT, aanT] = bijP ? [RK, RP, d(e), wortel] : [RP, RK, wortel, d(e)],
    breuk = `{${ovT}/${aanT}}`,
    met = (x) => INV.tan(bijP ? e / x : x / e),
    // P in de ruimte: op UO, zo ver van U als UP.
    P3 = (() => {
      const p3 = solidFacts(balkVorm(L, dims)).pts;
      return p3[U].map((c, k) => c + ((p3[O][k] - c) * up) / ribbe);
    })(),
    gegeven =
      vanaf === 'U'
        ? `${p} ligt op ${UO} met ${UP} = ${d(afstand)} ${eh}.`
        : vanaf === 'O'
          ? `${p} ligt op ${UO} met ${OP} = ${d(afstand)} ${eh}.`
          : `${p} is het midden van ${UO}.`,
    fields = [hoekVeld(naam, g)];
  const fig = ruimteFig({
    vorm: balkVorm(L, dims),
    extra: {
      [p]: { p: P3, zin: vanaf === 'midden' ? gegeven : `${p} ligt op ${UO}.` },
    },
    lijnen: [RP, KP],
    maten: {
      ...balkMaten(L, dims, eh),
      ...(vanaf === 'U' ? { [UP]: `${d(afstand)} ${eh}` } : {}),
      ...(vanaf === 'O' ? { [OP]: `${d(afstand)} ${eh}` } : {}),
    },
    boog: bijP ? { at: p, p: K, q: R } : { at: K, p: R, q: p },
  });
  const schets = goniTri({
    L: tri,
    recht: R,
    maten: { [R + K]: e, [R + p]: q },
    labels: { [R + K]: `${d(e)} ${eh}`, [R + p]: `${wortel} ${eh}` },
    boog: { at: X, t: '' },
    w: 260,
    maxH: 200,
  });
  const steps = [
    `∠${naam} ligt in △${tri}. Ribbe ${RK} staat loodrecht op zijvlak ${zijvlak}, en ${RP} ligt in dat zijvlak. Dus △${tri} is rechthoekig bij ${R}.`,
    H(`${T(`Schets △${tri}.`)}<br>${schets}`),
    `Van ∠${naam} is ${ovN} de overstaande zijde en ${aanN} de aanliggende zijde.`,
    kies('tan', `∠${naam}`),
    `${RP} ligt in zijvlak ${zijvlak}: die bereken je eerst met Pythagoras in △${rup}.`,
    ...(vanaf === 'O'
      ? [`${UP} = ${UO} - ${OP} = ${d(ribbe)} - ${d(afstand)} = ${d(up)}`]
      : vanaf === 'midden'
        ? [`${p} is het midden van ${UO}, dus ${UP} = ${d(ribbe)} : 2 = ${d(up)}`]
        : []),
    `△${rup} is rechthoekig bij ${U}, dus ${RP}^2 = ${RU}^2 + ${UP}^2`,
    `${RP}^2 = ${d(a)}^2 + ${d(up)}^2 = ${d(a * a)} + ${d(rd(up * up, 4))} = ${d(n)}`,
    `${RP} = ${wortel}`,
    `tan(∠${naam}) = {${ovN}/${aanN}} = ${breuk} geeft ∠${naam} = tan⁻¹(${breuk}) ≈ ${af(g, 1)}°`,
  ];
  const traps = [
    trap(
      'hele-ribbe',
      `Je hebt de hele ribbe ${UO} gebruikt. In △${rup} is ${UP} een rechthoekszijde, en die is maar een deel van ${UO}.`,
      als(0, met(Math.hypot(a, ribbe)), fields[0]),
    ),
    vanaf === 'O' &&
      trap(
        'verkeerd-deel-van-ribbe',
        `Je hebt ${OP} gebruikt in plaats van ${UP}. In △${rup} ligt ${UP} tegen de rechte hoek bij ${U}: ${UP} = ${UO} − ${OP}.`,
        als(0, met(Math.hypot(a, afstand)), fields[0]),
      ),
    trap(
      'verkeerd-vlak',
      `Je hebt ribbe ${RU} gebruikt in plaats van ${RP}. ∠${naam} ligt in △${tri}, en daar is ${RP} een zijde. Bereken ${RP} eerst met Pythagoras.`,
      als(0, met(a), fields[0]),
    ),
    trap(
      'pythagoras-afgetrokken',
      `Je hebt bij Pythagoras afgetrokken. ${RP} is de schuine zijde van △${rup}, dus tel je de kwadraten op: ${RP}² = ${RU}² + ${UP}².`,
      als(0, met(Math.sqrt(Math.abs(a * a - up * up))), fields[0]),
    ),
    trap(
      'wortel-vergeten',
      `Je hebt ${RP}² in de breuk gezet in plaats van ${RP}. Laat de wortel staan: ${RP} = ${wortel}.`,
      als(0, met(n), fields[0]),
    ),
    trap(
      'te-vroeg-afgerond',
      VROEG,
      als(0, met(rd(q, 1)), fields[0]),
      als(0, met(rd(q, 0)), fields[0]),
      als(0, INV.tan(rd(r, 2)), fields[0]),
    ),
    trap(
      'overstaand-aanliggend-verwisseld',
      `Je hebt overstaand en aanliggend verwisseld. tan(∠${naam}) is de zijde tegenover ${X} gedeeld door de zijde die tegen ${X} aan ligt: ${ovN}/${aanN}.`,
      als(0, INV.tan(1 / r), fields[0]),
    ),
    trap('tan-in-plaats-van-inverse', inverse('tan'), als(0, GON.tan(r), fields[0], true)),
    trap('rekenmachine-in-radialen', RAD, als(0, RADINV.tan(r), fields[0])),
    trap(
      'sin-of-cos-zonder-schuine-zijde',
      `De schuine zijde ${KP} doet hier niet mee: je kent de twee rechthoekszijden ${RK} en ${RP}. Dan gebruik je tan.`,
      als(0, INV.sin(r), fields[0]),
      als(0, INV.cos(r), fields[0]),
    ),
  ];
  return {
    q: T(
      `Van balk ${balkNaam(L)} is ${L[0]}${L[1]} = ${dims[0]} cm, ${L[1]}${L[2]} = ${dims[1]} cm en ${L[0]}${L[4]} = ${dims[2]} cm. ${gegeven} Bereken ∠${naam}.${needRound(fields)}`,
    ),
    fig,
    fields,
    rek: 'tan',
    hint: T(
      `Zoek de rechthoekige driehoek waar ∠${naam} in ligt, en schets die. Bereken eerst ${RP} met de {{stelling-van-pythagoras|stelling van Pythagoras}}, en laat de wortel staan. Gebruik dan de {{tangens|tangens}}.`,
    ),
    steps,
    traps: samen(traps),
    // Anders gerekend: P met de coördinaten, vanaf het eindpunt dat de vraag noemt. Dan de rechte hoek bij R
    // en de hoek bij X met het inproduct.
    v: () => {
      const p3 = solidFacts(balkVorm(L, dims)).pts,
        [B, E] = vanaf === 'O' ? [p3[O], p3[U]] : [p3[U], p3[O]],
        lang = len3(sub3(E, B)),
        stap = vanaf === 'midden' ? lang / 2 : afstand,
        Pv = B.map((c, k) => c + ((E[k] - c) / lang) * stap),
        pt = { ...p3, [p]: Pv };
      return (
        opLijnstuk(Pv, p3[U], p3[O]) &&
        near(hoek3(pt[R], pt[K], Pv), 90, 1e-9) &&
        near(hoek3(pt[X], ...[...naam.replace(X, '')].map((k) => pt[k])), fields[0].a, 1e-9)
      );
    },
  };
}

// ---------- 326 Een genummerde hoek met drie letters schrijven ----------

// Vlakke figuren met genummerde hoeken, zoals in de methode: bij een hoekpunt met meer lijnstukken krijgt
// elke hoek tussen twee buren een nummer, zoals ∠S_1 en ∠S_2. ∠S_12 is die twee samen. Een figuur heeft
// punten, lijnstukken, een beschrijving en per genummerd hoekpunt de stralen op volgorde rond dat punt:
// nummer m staat tussen straal m - 1 en straal m.
const grd = (g) => (g * Math.PI) / 180;
const op = (P, g, r) => [P[0] + r * Math.cos(grd(g)), P[1] + r * Math.sin(grd(g))];
const sub2 = (p, q) => [p[0] - q[0], p[1] - q[1]];
const hoek2 = (X, P, Q) => {
  const u = sub2(P, X),
    w = sub2(Q, X);
  return deg(Math.acos((u[0] * w[0] + u[1] * w[1]) / (Math.hypot(...u) * Math.hypot(...w))));
};
const kruis2 = (u, w) => u[0] * w[1] - u[1] * w[0];
// De kleinste hoek tussen twee buren bij een genummerd hoekpunt: kleiner is een nummer niet te lezen.
const KLEINSTE = 28;

// Een waaier: lijnstukken vanuit X naar punten op één lijn eronder, zoals een driehoek met lijnen uit de top.
function waaier() {
  const [X, rest] = pick([
      ['S', 'ABCD'],
      ['T', 'KLMN'],
      ['M', 'PQRS'],
      ['C', 'DEFG'],
    ]),
    k = ri(2, 3),
    letters = [...rest.slice(0, k + 1)],
    delen = Array.from({ length: k }, () => ri(KLEINSTE, 42)),
    totaal = delen.reduce((s, x) => s + x, 0),
    start = -90 - totaal / 2 + ri(-10, 10),
    hoogte = 4,
    pts = { [X]: [0, hoogte] };
  let g = start;
  letters.forEach((l, m) => {
    if (m) g += delen[m - 1];
    pts[l] = [hoogte * (Math.cos(grd(g)) / -Math.sin(grd(g))), 0];
  });
  const [eerste, laatste] = [letters[0], letters[k]],
    midden = letters.slice(1, -1);
  return {
    pts,
    segs: [eerste + laatste, ...letters.map((l) => X + l)],
    hoeken: [{ at: X, stralen: letters }],
    desc: `Driehoek ${X}${eerste}${laatste}. Op ${eerste}${laatste} ${midden.length > 1 ? 'liggen' : 'ligt'} ${and(midden)}, en ook ${and(midden.map((l) => X + l))} ${midden.length > 1 ? 'zijn' : 'is'} getekend.`,
  };
}

// Een gestrekte hoek: X ligt op lijnstuk AB, en vanuit X lopen nog twee lijnstukken omhoog.
function gestrekt() {
  const [X, [A, C, D, B]] = pick([
      ['S', 'ACDB'],
      ['P', 'KLMN'],
      ['M', 'EFGH'],
    ]),
    d1 = ri(40, 70),
    d2 = ri(40, 70),
    r = 4;
  return {
    pts: {
      [A]: [-r, 0],
      [X]: [0, 0],
      [B]: [r, 0],
      [C]: op([0, 0], 180 - d1, r),
      [D]: op([0, 0], 180 - d1 - d2, r),
    },
    segs: [A + B, X + C, X + D],
    hoeken: [{ at: X, stralen: [A, C, D, B] }],
    desc: `Lijnstuk ${A}${B} met punt ${X} erop. Vanuit ${X} lopen ook ${X}${C} en ${X}${D} naar boven.`,
    klopt: 180 - d1 - d2 >= 35,
  };
}

// Een vierhoek met een diagonaal: bij beide eindpunten van de diagonaal twee genummerde hoeken.
function vierhoek() {
  const L = pick(['ABCD', 'PQRS', 'KLMN', 'EFGH']),
    pts = Object.fromEntries(
      [...L].map((l, m) => [l, op([0, 0], 225 + 90 * m + ri(-15, 15), ri(30, 50) / 10)]),
    ),
    s = ri(0, 1),
    [X, Y] = [L[s], L[s + 2]],
    buren = (k) => [L[(L.indexOf(k) + 3) % 4], L[(L.indexOf(k) + 1) % 4]];
  return {
    pts,
    segs: [L[0] + L[1], L[1] + L[2], L[2] + L[3], L[3] + L[0], X + Y],
    hoeken: [X, Y].map((k) => ({
      at: k,
      stralen: [buren(k)[0], k === X ? Y : X, buren(k)[1]],
    })),
    desc: `Vierhoek ${L} met de diagonaal ${X}${Y}.`,
    rand: L,
  };
}

// De hoeken tussen twee buren bij een genummerd hoekpunt, en of de figuur bol is: elke hoek groot genoeg,
// en samen minder dan 180°.
function figuurKlopt(fig) {
  if (fig.klopt === false) return false;
  const { pts } = fig;
  // Een vierhoek moet bol zijn: rondom draait elke hoek dezelfde kant op.
  if (fig.rand) {
    const L = [...fig.rand],
      ks = L.map((k, m) =>
        kruis2(sub2(pts[L[(m + 1) % 4]], pts[k]), sub2(pts[L[(m + 2) % 4]], pts[L[(m + 1) % 4]])),
      );
    if (!ks.every((x) => x > 0)) return false;
  }
  return fig.hoeken.every(({ at, stralen }) => {
    const delen = stralen.slice(1).map((s, m) => hoek2(pts[at], pts[stralen[m]], pts[s]));
    return (
      delen.every((x) => x >= KLEINSTE - 1e-9) && delen.reduce((t, x) => t + x, 0) <= 180 + 1e-9
    );
  });
}

// De plek van nummer m bij hoekpunt at, als verschuiving in pixels voor geo(): op de bissectrice, zo ver
// dat het nummer de benen niet raakt. In pixels gaat y omlaag.
function nummerPlek(pts, at, p, q) {
  const een = (v) => [v[0] / Math.hypot(...v), v[1] / Math.hypot(...v)],
    u = een(sub2(pts[p], pts[at])),
    w = een(sub2(pts[q], pts[at])),
    b = een([u[0] + w[0], u[1] + w[1]]),
    half = grd(hoek2(pts[at], pts[p], pts[q]) / 2),
    r = Math.min(38, Math.max(18, 10 / Math.sin(half)));
  return [b[0] * r, -b[1] * r];
}

function s326genummerd() {
  const fig = until(() => pick([waaier, gestrekt, vierhoek])(), figuurKlopt),
    // De nummers lopen soms de andere kant op.
    hoeken = fig.hoeken.map((h) => (coin() ? h : { ...h, stralen: [...h.stralen].reverse() })),
    h = pick(hoeken),
    X = h.at,
    k = h.stralen.length - 1,
    // Eén genummerde hoek, of twee buren samen, zoals ∠S_12.
    samenNemen = ri(0, 3) === 0,
    m0 = ri(1, samenNemen ? k - 1 : k),
    m1 = samenNemen ? m0 + 1 : m0,
    nr = samenNemen ? `${m0}${m1}` : `${m0}`,
    [u, w] = [h.stralen[m0 - 1], h.stralen[m1]],
    goed = `∠${u}${X}${w}`,
    omgekeerd = `∠${w}${X}${u}`,
    // Een andere hoek bij X: een buur, of bij twee samen één van de twee.
    [au, aw] = samenNemen
      ? [h.stralen[m0 - 1], h.stralen[m0]]
      : m0 < k
        ? [h.stralen[m0], h.stralen[m0 + 1]]
        : [h.stralen[m0 - 2], h.stralen[m0 - 1]],
    opties = [
      goed,
      omgekeerd,
      `∠${au}${X}${aw}`,
      `∠${aw}${X}${au}`,
      `∠${X}${u}${w}`,
      `∠${w}${u}${X}`,
    ].sort((p, q) => p.localeCompare(q)),
    nummers = hoeken.flatMap(({ at, stralen }) =>
      stralen.slice(1).map((s, m) => ({
        at,
        t: m + 1,
        off: nummerPlek(fig.pts, at, stralen[m], s),
      })),
    ),
    // Bij S staat nummer 1 tussen SA en SB, nummer 2 tussen SB en SC, en nummer 3 tussen SC en SD.
    nummerZin = ({ at, stralen }) => {
      const delen = stralen
        .slice(1)
        .map((s, m) => `nummer ${m + 1} tussen ${at}${stralen[m]} en ${at}${s}`);
      return `Bij ${at} staat ${delen.slice(0, -1).join(', ')}, en ${delen[delen.length - 1]}.`;
    },
    fields = [
      {
        sel: opties,
        a: goed,
        ook: [omgekeerd],
        pre: `∠${X}_${nr} =`,
        label: `hoek ${X} ${nr} met drie letters`,
      },
    ];
  return {
    q: T(
      `In de figuur staan genummerde hoeken. Schrijf ∠${X}_${nr} met drie letters.${samenNemen ? ` ∠${X}_${nr} is ∠${X}_${m0} en ∠${X}_${m1} samen.` : ''}`,
    ),
    fig: geo({
      pts: fig.pts,
      segs: fig.segs,
      nums: nummers,
      w: 300,
      maxH: 230,
      desc: `${fig.desc} ${hoeken.map(nummerZin).join(' ')}`,
    }),
    rek: false,
    fields,
    hint: T(
      `Het hoekpunt staat in het midden van de drie letters. De andere twee letters zijn de eindpunten van de benen: de lijnstukken waar de hoek tussen ligt.${samenNemen ? ` ∠${X}_${nr} is ∠${X}_${m0} en ∠${X}_${m1} samen.` : ''}`,
    ),
    steps: [
      samenNemen
        ? `∠${X}_${nr} is ∠${X}_${m0} en ∠${X}_${m1} samen. Die hoek ligt tussen ${X}${u} en ${X}${w}.`
        : `Het nummer ${m0} staat bij ${X}, tussen ${X}${u} en ${X}${w}.`,
      `${X} is het hoekpunt, dus ${X} staat in het midden: ∠${X}_${nr} = ${goed}. Je mag ook ${omgekeerd} schrijven.`,
    ],
    traps: [
      {
        id: 'hoekpunt-niet-in-het-midden',
        f: (v) => opties.includes(v[0]) && v[0][2] !== X,
        m: `Het hoekpunt staat in het midden van de drie letters. ∠${X}_${nr} heeft zijn hoekpunt bij ${X}, dus ${X} staat in het midden.`,
      },
      {
        id: 'verkeerde-benen',
        f: (v) => opties.includes(v[0]) && v[0][2] === X && v[0] !== goed && v[0] !== omgekeerd,
        m: samenNemen
          ? `${X} staat goed in het midden, maar dat is maar een deel van ∠${X}_${nr}. Die hoek is ∠${X}_${m0} en ∠${X}_${m1} samen: neem de twee buitenste lijnstukken.`
          : `${X} staat goed in het midden, maar dat is een andere hoek. Kijk tussen welke twee lijnstukken het nummer ${m0} staat.`,
      },
    ],
    // Anders gerekend: met de plek van elk nummer in de figuur. De hoek met de letters van het antwoord moet
    // precies de gevraagde nummers bevatten, en zo groot zijn als die samen.
    v: () => {
      const P = fig.pts,
        f = fields[0],
        [a, b] = [f.a[1], f.a[3]],
        ua = sub2(P[a], P[X]),
        ub = sub2(P[b], P[X]),
        binnen = (off) => {
          const n = [off[0], -off[1]];
          return kruis2(ua, n) * kruis2(ua, ub) > 0 && kruis2(n, ub) * kruis2(ua, ub) > 0;
        },
        bij = nummers.filter((x) => x.at === X),
        erin = bij.filter((x) => binnen(x.off)).map((x) => x.t),
        som = bij
          .filter((x) => erin.includes(x.t))
          .reduce((t, x) => {
            const s = h.stralen;
            return t + hoek2(P[X], P[s[x.t - 1]], P[s[x.t]]);
          }, 0);
      return (
        f.a[2] === X &&
        f.ook[0] === `∠${b}${X}${a}` &&
        erin.join('') === nr &&
        near(hoek2(P[X], P[a], P[b]), som, 1e-9)
      );
    },
  };
}

// Alle driehoeken in een diagonaalvlak, ook als de diagonaal van het zijvlak gestippeld is: voor de
// situaties, waar de schets in de uitwerking staat.
const DIAG_ALLE = [];
for (const R of BIT)
  for (const i of [0, 1, 2]) {
    const [j, k] = [0, 1, 2].filter((a) => a !== i),
      Q = flip(R, j, k),
      S = [flip(R, j), flip(R, k)]
        .map((s) => ({ s, n: gemeten(R, s) + gemeten(s, Q) }))
        .sort((a, b) => b.n - a.n)[0].s;
    DIAG_ALLE.push({ R, i, P: flip(R, i), Q, S });
  }

// ---------- De uitleg ----------

const VB_BALK = balkHoek(
  'ABCDEFGH',
  [6, 4, 3],
  DIAG_ALLE.find((x) => idx(x.R) === 5 && x.i === 1),
  true,
  'cm',
);
const VB_PIRAMIDE = piramideHoek({ Lb: 'ABCD', s: 8, soort: 'ribbe', r: 9, eh: 'cm' });

export { benoemKeuze, benoemLijnen, balkVorm, leesbaar };

export default {
  slug: 'goniometrie-in-de-ruimte',
  title: 'Goniometrie in de ruimte',
  intro:
    'Een hoek in een balk of een piramide bereken je in een rechthoekige driehoek die in de ruimtefiguur ligt. Hier leer je een hoek met drie letters benoemen, het vlak van de hoek zoeken en schetsen, en eerst een lengte berekenen met Pythagoras. Daarna bereken je de hoek met sin, cos of tan.',
  description:
    'Goniometrie in de ruimte oefenen: hoeken in een balk en een piramide berekenen met Pythagoras en sin, cos of tan. Havo 3, gratis met uitleg en uitwerkingen.',
  rek: 'tan',
  videos: {},
  skills: [
    [320, 'Een hoek in een balk benoemen', s320benoemen],
    [321, 'Eerst Pythagoras, dan de hoek', s321pythagorasEnHoek],
    [322, 'Een hoek in een balk berekenen', s322hoekInBalk],
    [323, 'Een hoek in een piramide berekenen', s323piramide],
    [324, 'Goniometrie in de ruimte in situaties', s324situatie],
    [325, 'Een hoek naar een punt op een ribbe', s325puntOpRibbe],
    [326, 'Een genummerde hoek met drie letters schrijven', s326genummerd],
  ],
  learn: [
    {
      t: 'Een hoek met drie letters',
      p: [
        'In een ruimtefiguur komen bij een hoekpunt drie of meer lijnen samen. Daarom noem je een hoek met drie letters, zoals ∠FAG. De middelste letter is het hoekpunt. De andere twee letters zijn de eindpunten van de benen: hier AF en AG.',
        'AG is een {{=ruimtediagonaal|ruimtediagonaal}}: die loopt dwars door de balk, van een hoekpunt naar het hoekpunt dat er het verst vanaf ligt. Een {{=diagonaalvlak|diagonaalvlak}} is een rechthoek binnen in de balk, door twee ribben die schuin tegenover elkaar liggen, zoals ADGF.',
        'Een hoek ligt in het vlak waar zijn twee benen allebei in liggen. Bij ∠FAG is dat diagonaalvlak ADGF.',
        'In een vlakke figuur staat bij een hoek soms een nummer, zoals ∠S_1 en ∠S_2. ∠S_12 is ∠S_1 en ∠S_2 samen. Zo’n hoek schrijf je ook met drie letters: S in het midden, en de eindpunten van de twee benen eromheen. Ligt ∠S_2 tussen SB en SC, dan is ∠S_2 = ∠BSC. ∠CSB is dezelfde hoek.',
      ],
      ex: {
        q:
          T(
            'In balk ABCD.EFGH zijn AF en AG getekend, en bij A staat een boogje. Hoe heet de hoek, en in welk vlak ligt hij?',
          ) + VB_BALK.fig,
        steps: [
          'Het boogje staat bij A, dus A staat in het midden: ∠FAG.',
          'AF en AG liggen allebei in diagonaalvlak ADGF, dus ∠FAG ligt in diagonaalvlak ADGF.',
          '△AFG is rechthoekig bij F, want ribbe FG staat loodrecht op zijvlak ABFE, en AF ligt in dat zijvlak.',
        ],
      },
      watch:
        'Zet het hoekpunt altijd in het midden. ∠AFG is een andere hoek dan ∠FAG: die zit bij F.',
    },
    {
      t: 'Een hoek in een balk berekenen',
      p: [
        'Zo bereken je een hoek in een balk:',
        '1. Zoek het vlak waar de twee benen van de hoek in liggen, en schets dat vlak apart. Een diagonaalvlak is een rechthoek.',
        '2. Zoek de rechte hoek. Een ribbe die loodrecht op een zijvlak staat, staat loodrecht op elk lijnstuk in dat zijvlak dat door zijn eindpunt gaat. Zo ligt de rechte hoek van de driehoek bij het hoekpunt waar die ribbe het zijvlak raakt. Bij ∠FAG is dat F: ribbe FG staat loodrecht op zijvlak ABFE, dus △AFG is rechthoekig bij F. De twee rechthoekszijden zijn AF en FG, en AG is de schuine zijde.',
        '3. Bereken de lengte die je mist met de {{stelling-van-pythagoras|stelling van Pythagoras}}. Laat de wortel staan, zoals √45.',
        '4. Schrijf de verhouding op met de wortel erin, en reken pas dan de hoek uit met de Rekenhulp.',
        'Zo werkt het ook met een punt P op een ribbe. Ligt P op EF, dan ligt AP in zijvlak ABFE, en staat ribbe AD loodrecht op AP. AP bereken je met Pythagoras in △AEP. Let op welk stuk van EF je nodig hebt: EP of PF.',
      ],
      ex: {
        q:
          T(
            'Van balk ABCD.EFGH is AB = 6 cm, BC = 4 cm en AE = 3 cm. Bereken ∠FAG. Rond af op één decimaal.',
          ) + VB_BALK.fig,
        steps: VB_BALK.steps,
      },
      watch:
        'Rond de wortel niet eerst af, maar typ tan⁻¹(4 ÷ √45) in één keer in de Rekenhulp. Gebruik de diagonaal van het zijvlak, en niet een ribbe of de ruimtediagonaal.',
    },
    {
      t: 'Een hoek in een piramide',
      p: [
        'Bij een piramide T.ABCD met een vierkant grondvlak en vier even lange opstaande ribben staat de top T recht boven het midden M van het grondvlak. M is het snijpunt van de diagonalen AC en BD.',
        'Daardoor is △TAM rechthoekig bij M. Daarin ligt de hoek tussen de opstaande ribbe TA en het grondvlak: ∠TAC. AM is de helft van de diagonaal AC, en AC bereken je met Pythagoras.',
      ],
      ex: {
        q:
          T(
            'Piramide T.ABCD heeft een vierkant grondvlak met zijde 8 cm. De opstaande ribben zijn allemaal 9 cm lang. M is het midden van het grondvlak. Bereken ∠TAC. Rond af op één decimaal.',
          ) + VB_PIRAMIDE.fig,
        steps: VB_PIRAMIDE.steps,
      },
      watch: 'AM is de helft van AC. Vergeet niet door 2 te delen.',
    },
  ],
};
