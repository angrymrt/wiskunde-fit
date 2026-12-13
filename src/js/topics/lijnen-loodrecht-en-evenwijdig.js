// Onderwerp: Lijnen, loodrecht en evenwijdig (#398). Lijn, halve lijn en lijnstuk, loodrecht (⊥) en
// evenwijdig (//), redeneren met die tekens, en een loodlijn of evenwijdige lijn tekenen op roosterpapier.
// Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
import { hoekFig } from '../hoekfiguren.js';
import { and } from '../figures.js';
import { ri, pick, coin, shuffle, until } from '../math.js';
import { F, H, MC } from './shared.js';
import { T } from '../typeset.js';
import { SOORTEN, rel, tekenAf, tekenFig } from '../tekenvragen.js';

const LOOD = '⊥',
  EVEN = '//';
// De keuzes, met het woord erbij: een schermlezer leest ⊥ en // niet altijd goed voor.
const KEUZE_TEKEN = { [LOOD]: `${LOOD} (loodrecht)`, [EVEN]: `${EVEN} (evenwijdig)` };
const TEKENS = [KEUZE_TEKEN[LOOD], KEUZE_TEKEN[EVEN]];
const rad = (g) => (g * Math.PI) / 180;
const rich = (g) => [Math.cos(rad(g)), Math.sin(rad(g))];

// ---------------------------------------------------------------------------------------------
// 367: lijn, halve lijn of lijnstuk.

const KEUZE = { lijn: 'een lijn', half: 'een halve lijn', stuk: 'een lijnstuk' };
const KEUZES = [KEUZE.lijn, KEUZE.half, KEUZE.stuk];
// Zo ver loopt een lijn of halve lijn door voorbij het laatste punt, als deel van de afstand tussen de punten.
const VERDER = 0.35;
const PUNT_LETTERS = [
  ['A', 'B', 'C', 'D', 'E', 'F'],
  ['K', 'L', 'M', 'N', 'P', 'Q'],
  ['P', 'Q', 'R', 'S', 'T', 'U'],
  ['D', 'E', 'F', 'G', 'H', 'J'],
];

// Een rechte figuur met twee punten a (links) en b (rechts): soort is 'lijn', 'half' of 'stuk', en eind is bij een
// halve lijn het eindpunt. y is de hoogte in de figuur.
function rechteFiguur(soort, a, b, y) {
  return {
    soort,
    a,
    b,
    eind: soort === 'half' ? (coin() ? a : b) : null,
    x0: pick([0, 0.4, 0.8]),
    len: pick([2.4, 2.8, 3.2]),
    dy: pick([-0.4, -0.2, 0, 0.2, 0.4]),
    y,
  };
}
const ander = (o) => (o.eind === o.a ? o.b : o.a);
// De lijnen en punten voor hoekFig. Een halve lijn begint bij het eindpunt en loopt voorbij het andere punt door.
function teken(objs) {
  const pts = {},
    lijnen = objs.map((o) => {
      pts[o.a] = [o.x0, o.y];
      pts[o.b] = [o.x0 + o.len, o.y + o.dy];
      return o.soort === 'half'
        ? { p: o.eind, q: ander(o), soort: 'half', verder: VERDER }
        : { p: o.a, q: o.b, soort: o.soort, verder: VERDER };
    });
  return { pts, lijnen };
}
// Voor de controle: het aantal eindpunten uit de tekening zelf. Een uiteinde van wat getekend wordt, is een eindpunt
// als daar een punt ligt.
function eindpuntenInTekening(l, pts) {
  const p = pts[l.p],
    q = pts[l.q],
    d = [q[0] - p[0], q[1] - p[1]],
    v = l.soort === 'stuk' ? 0 : l.verder,
    uit = [
      l.soort === 'lijn' ? [p[0] - d[0] * v, p[1] - d[1] * v] : p,
      [q[0] + d[0] * v, q[1] + d[1] * v],
    ];
  return uit.filter((e) =>
    Object.values(pts).some((x) => Math.hypot(x[0] - e[0], x[1] - e[1]) < 1e-9),
  ).length;
}
const NAAR_KEUZE = [KEUZE.lijn, KEUZE.half, KEUZE.stuk]; // per aantal eindpunten: 0, 1 of 2
const EINDPUNTEN = { lijn: 0, half: 1, stuk: 2 };

// De uitleg bij één figuur.
function figuurUitleg(o) {
  const met = `De figuur met ${o.a} en ${o.b}`;
  if (o.soort === 'stuk')
    return `${met} houdt bij ${o.a} en bij ${o.b} op: twee eindpunten. Dus het is een lijnstuk: lijnstuk ${o.a}${o.b}.`;
  if (o.soort === 'half')
    return `${met} houdt bij ${o.eind} op en loopt voorbij ${ander(o)} door: één eindpunt. Dus het is een halve lijn: de halve lijn met eindpunt ${o.eind} door ${ander(o)}.`;
  return `${met} loopt aan beide kanten door: geen eindpunten. Dus het is een lijn: lijn ${o.a}${o.b}.`;
}

// Valkuilen bij het kiezen van de soort. velden: [[nummer van het veld, goede soort]].
function soortValkuilen(velden) {
  const ergens = (fout) => (v) => velden.some(([i, s]) => !!v[i] && fout(s, v[i]));
  return [
    {
      id: 'lijn-en-lijnstuk-verwisseld',
      f: ergens((s, x) => (s === 'lijn' && x === KEUZE.stuk) || (s === 'stuk' && x === KEUZE.lijn)),
      m: 'Kijk naar de uiteinden. Een lijnstuk houdt aan beide kanten op: het heeft twee eindpunten. Een lijn loopt aan beide kanten door en heeft geen eindpunten.',
    },
    {
      id: 'halve-lijn-verwisseld',
      f: ergens((s, x) => (s === 'half') !== (x === KEUZE.half)),
      m: 'Een halve lijn houdt aan één kant op en loopt aan de andere kant door: hij heeft één eindpunt. Een lijn heeft geen eindpunten en een lijnstuk twee.',
    },
  ];
}

// Drie figuren onder elkaar, en van elke figuur de vraag wat het is.
function drieFiguren() {
  const L = pick(PUNT_LETTERS),
    soorten = until(
      () => [
        pick(['lijn', 'half', 'stuk']),
        pick(['lijn', 'half', 'stuk']),
        pick(['lijn', 'half', 'stuk']),
      ],
      (s) => new Set(s).size >= 2,
    ),
    objs = soorten.map((s, i) => rechteFiguur(s, L[2 * i], L[2 * i + 1], -1.5 * i)),
    { pts, lijnen } = teken(objs),
    fields = objs.map((o, i) => ({
      sel: KEUZES,
      a: KEUZE[o.soort],
      pre: `De figuur met ${o.a} en ${o.b} is`,
      label: `Wat is de figuur met ${o.a} en ${o.b}?`,
      br: i > 0,
    }));
  return {
    q: T(
      'In de figuur zie je drie rechte figuren, elk met twee punten. Is elke figuur een lijn, een halve lijn of een lijnstuk?',
    ),
    fig: hoekFig({
      pts,
      lijnen,
      noem: false,
      begin: 'Drie rechte figuren onder elkaar, elk met twee punten.',
      w: 300,
      maxH: 230,
    }),
    fields,
    hint: T(
      'Kijk bij elke figuur naar de uiteinden. Houdt hij daar op, of loopt hij door? Een lijn heeft geen eindpunten, een halve lijn één en een lijnstuk twee.',
    ),
    steps: objs.map(figuurUitleg),
    traps: soortValkuilen(objs.map((o, i) => [i, o.soort])),
    v: () => lijnen.every((l, i) => NAAR_KEUZE[eindpuntenInTekening(l, pts)] === fields[i].a),
  };
}

// Eén figuur: hoeveel eindpunten, en wat is het?
function eindpunten() {
  const L = pick(PUNT_LETTERS),
    k = ri(0, 2),
    o = rechteFiguur(pick(['lijn', 'half', 'stuk']), L[2 * k], L[2 * k + 1], 0),
    { pts, lijnen } = teken([o]),
    n = EINDPUNTEN[o.soort],
    fields = [
      { ...F('Aantal eindpunten:', n), label: 'Het aantal eindpunten' },
      {
        sel: KEUZES,
        a: KEUZE[o.soort],
        pre: 'Dus de figuur is',
        label: 'Wat is de figuur?',
        br: true,
      },
    ];
  return {
    q: T(
      `Hoeveel eindpunten heeft de figuur met ${o.a} en ${o.b}? Is het een lijn, een halve lijn of een lijnstuk?`,
    ),
    fig: hoekFig({
      pts,
      lijnen,
      noem: false,
      begin: `Een rechte figuur met de punten ${o.a} en ${o.b}.`,
      w: 280,
      maxH: 130,
    }),
    fields,
    hint: T(
      'Een eindpunt is een punt waar de figuur ophoudt. Een punt waar de figuur voorbij doorloopt, is geen eindpunt.',
    ),
    steps: [figuurUitleg(o)],
    traps: [
      ...(o.soort === 'stuk'
        ? []
        : [
            {
              id: 'punten-als-eindpunten-geteld',
              f: (v) => v[0] === 2,
              m: `${o.a} en ${o.b} liggen op de figuur, maar het zijn niet allebei eindpunten. Een eindpunt is een punt waar de figuur ophoudt.`,
            },
          ]),
      ...soortValkuilen([[1, o.soort]]),
    ],
    v: () =>
      eindpuntenInTekening(lijnen[0], pts) === fields[0].a &&
      NAAR_KEUZE[fields[0].a] === fields[1].a,
  };
}

// Eén figuur, en de juiste naam kiezen.
function benaming() {
  const L = pick(PUNT_LETTERS),
    k = ri(0, 2),
    o = rechteFiguur(pick(['lijn', 'half', 'half', 'stuk']), L[2 * k], L[2 * k + 1], 0),
    { pts, lijnen } = teken([o]),
    [a, b] = [o.a, o.b],
    namen = {
      stuk: `lijnstuk ${a}${b}`,
      lijn: `lijn ${a}${b}`,
      halfA: `de halve lijn met eindpunt ${a} door ${b}`,
      halfB: `de halve lijn met eindpunt ${b} door ${a}`,
    },
    goed = o.soort === 'half' ? (o.eind === a ? 'halfA' : 'halfB') : o.soort,
    sleutels = ['stuk', 'lijn', 'halfA', 'halfB'],
    rest = sleutels.filter((s) => s !== goed),
    opts = [goed, ...rest].map((s) => T(namen[s])),
    html = Object.fromEntries([goed, ...rest].map((s, i) => [s, opts[i]])),
    gekozen = (s) => (v) => v[0] === html[s];
  return {
    q: T('Hoe heet de figuur hieronder?'),
    fig: hoekFig({
      pts,
      lijnen,
      noem: false,
      begin: `Een rechte figuur met de punten ${a} en ${b}.`,
      w: 280,
      maxH: 130,
    }),
    mc: MC(opts, 0),
    hint: T(
      'Tel eerst de eindpunten. Bij een halve lijn noem je eerst het eindpunt, en dan het punt waar hij door loopt.',
    ),
    steps: [figuurUitleg(o)],
    traps: [
      ...(o.soort === 'half'
        ? [
            {
              id: 'eindpunt-verwisseld',
              f: gekozen(goed === 'halfA' ? 'halfB' : 'halfA'),
              m: `De halve lijn houdt op bij ${o.eind}: dat is het eindpunt. Bij ${ander(o)} loopt hij door.`,
            },
            {
              id: 'halve-lijn-verwisseld',
              f: (v) => gekozen('stuk')(v) || gekozen('lijn')(v),
              m: 'Een halve lijn houdt aan één kant op en loopt aan de andere kant door: hij heeft één eindpunt.',
            },
          ]
        : [
            {
              id: 'lijn-en-lijnstuk-verwisseld',
              f: gekozen(o.soort === 'lijn' ? 'stuk' : 'lijn'),
              m: 'Kijk naar de uiteinden. Een lijnstuk houdt aan beide kanten op: het heeft twee eindpunten. Een lijn loopt aan beide kanten door en heeft geen eindpunten.',
            },
            {
              id: 'halve-lijn-verwisseld',
              f: (v) => gekozen('halfA')(v) || gekozen('halfB')(v),
              m: 'Een halve lijn heeft één eindpunt. Deze figuur heeft er geen of twee.',
            },
          ]),
    ],
    // Het aantal eindpunten uit de tekening, en bij een halve lijn welk punt op een uiteinde ligt.
    v: () => {
      const n = eindpuntenInTekening(lijnen[0], pts),
        l = lijnen[0];
      const wat = n === 2 ? 'stuk' : n === 0 ? 'lijn' : l.p === a ? 'halfA' : 'halfB';
      return opts[0] === T(namen[wat]);
    },
  };
}
const s367soort = () => pick([drieFiguren, drieFiguren, eindpunten, benaming])();

// ---------------------------------------------------------------------------------------------
// Figuren met lijnen die elkaar kruisen, met rechtehoektekens en pijltjes.

// Het kader waarin de lijnen liggen.
const KADER = [2.6, 2];
// Het stuk van de lijn door c met richting u in het kader.
function inKader(c, u) {
  let lo = -Infinity,
    hi = Infinity;
  for (const k of [0, 1]) {
    if (Math.abs(u[k]) < 1e-9) continue;
    const a = (-KADER[k] - c[k]) / u[k],
      b = (KADER[k] - c[k]) / u[k];
    lo = Math.max(lo, Math.min(a, b));
    hi = Math.min(hi, Math.max(a, b));
  }
  return [
    [c[0] + lo * u[0], c[1] + lo * u[1]],
    [c[0] + hi * u[0], c[1] + hi * u[1]],
  ];
}
function snijpunt(c1, u1, c2, u2) {
  const n = u1[0] * u2[1] - u1[1] * u2[0],
    t = ((c2[0] - c1[0]) * u2[1] - (c2[1] - c1[1]) * u2[0]) / n;
  return [c1[0] + t * u1[0], c1[1] + t * u1[1]];
}
// lijnen: [{ naam, g, door, pijl }], met g de richting in graden en door een punt van de lijn. recht: [[i, j]], een
// rechtehoekteken bij het snijpunt van lijn i en lijn j.
function lijnenFig({ lijnen, recht = [], ...rest }) {
  const pts = {},
    Ls = lijnen.map((l, i) => {
      const [a, b] = inKader(l.door, rich(l.g));
      pts[`_${i}a`] = a;
      pts[`_${i}b`] = b;
      return { p: `_${i}a`, q: `_${i}b`, soort: 'lijn', verder: 0, naam: l.naam, pijl: l.pijl };
    }),
    Hs = recht.map(([i, j], k) => {
      pts[`_s${k}`] = snijpunt(
        lijnen[i].door,
        rich(lijnen[i].g),
        lijnen[j].door,
        rich(lijnen[j].g),
      );
      return {
        at: `_s${k}`,
        p: `_${i}b`,
        q: `_${j}b`,
        recht: true,
        naam: `de hoek tussen lijn ${lijnen[i].naam} en lijn ${lijnen[j].naam}`,
      };
    }),
    namen = lijnen.map((l) => l.naam);
  return hoekFig({
    pts,
    lijnen: Ls,
    hoeken: Hs,
    stippen: [],
    begin: `Figuur met de lijnen ${and(namen)}.`,
    // Zonder de losse zinnen "Lijn k.": de eerste zin noemt de lijnen al.
    desc: (z) => z.filter((s) => !/^Lijn \S+\.$/.test(s)).join(' '),
    w: 300,
    maxH: 240,
    ...rest,
  });
}
// Hoe twee lijnen met de richtingen g1 en g2 liggen: ⊥, // of geen van beide, uit het inproduct.
function liggingVan(g1, g2) {
  const c = Math.abs(Math.cos(rad(g1 - g2)));
  return c < 1e-9 ? LOOD : c > 1 - 1e-9 ? EVEN : null;
}

// ---------------------------------------------------------------------------------------------
// 368: loodrecht of evenwijdig aflezen.

const LIJN_NAMEN = [
  ['k', 'l', 'm', 'n'],
  ['a', 'b', 'c', 'd'],
  ['p', 'q', 'r', 's'],
];

// Vier lijnen: k1 en k2 evenwijdig (één pijltje), m loodrecht op k1 (rechtehoekteken). Met tweede: n evenwijdig
// aan m (twee pijltjes), anders loopt n schuin. Geeft de figuur, de lijnen en de paren die je kunt aflezen.
function vierLijnen(tweede) {
  const g = 5 * ri(0, 35),
    u = rich(g),
    w = rich(g + 90),
    [k1, k2, m, n] = shuffle([...pick(LIJN_NAMEN)]),
    h1 = pick([0.7, 0.9, 1.1]),
    h2 = pick([0.7, 0.9, 1.1]),
    t = pick([-1, -0.7, -0.4]),
    t2 = t + pick([1.5, 1.8]),
    op = (a, b) => [a * u[0] + b * w[0], a * u[1] + b * w[1]],
    lijnen = [
      { naam: k1, g, door: op(0, -h1), pijl: 1 },
      { naam: k2, g, door: op(0, h2), pijl: 1 },
      { naam: m, g: g + 90, door: op(t, 0), pijl: tweede ? 2 : 0 },
      tweede
        ? { naam: n, g: g + 90, door: op(t2, 0), pijl: 2 }
        : { naam: n, g: g + pick([120, 130, 135]), door: op(t2, 0) },
    ],
    paren = [[k1, k2, EVEN], [k1, m, LOOD], ...(tweede ? [[m, n, EVEN]] : [])];
  return { lijnen, paren, fig: lijnenFig({ lijnen, recht: [[0, 2]] }), namen: [k1, k2, m, n] };
}
// Waarom twee lijnen zo liggen, uit de figuur.
const afleesReden = (x, y, teken, lijnen) =>
  teken === LOOD
    ? `Bij ${x} en ${y} staat een rechtehoekteken. Dus ${x} ⊥ ${y}.`
    : `${x} en ${y} hebben allebei ${lijnen.find((l) => l.naam === x).pijl === 2 ? 'twee pijltjes' : 'één pijltje'}. Dus ${x} // ${y}.`;
const tekenValkuil = {
  id: 'loodrecht-en-evenwijdig-verwisseld',
  m: 'Een rechtehoekteken betekent loodrecht: ⊥. Pijltjes betekenen evenwijdig: //. Lijnen met evenveel pijltjes zijn evenwijdig.',
};
const richting = (lijnen, naam) => lijnen.find((l) => l.naam === naam).g;

function aflezenTekens() {
  const tweede = coin(),
    { lijnen, paren, fig, namen } = vierLijnen(tweede),
    gekozen = shuffle(paren.map((p) => (coin() ? p : [p[1], p[0], p[2]]))).slice(0, 2),
    fields = gekozen.map(([x, y, a], i) => ({
      sel: TEKENS,
      a: KEUZE_TEKEN[a],
      pre: x,
      post: y,
      label: `Hoe liggen ${x} en ${y} ten opzichte van elkaar?`,
      br: i > 0,
    }));
  return {
    q: T(
      `In de figuur zie je de lijnen ${and(namen)}. Kies bij elk paar het goede teken: ⊥ of //.`,
    ),
    fig,
    fields,
    hint: T(
      'Een rechtehoekteken bij het snijpunt betekent dat de lijnen loodrecht op elkaar staan: dat schrijf je met ⊥. Pijltjes betekenen dat lijnen {{evenwijdig|evenwijdig}} zijn: dat schrijf je met //. Lijnen met evenveel pijltjes horen bij elkaar.',
    ),
    steps: gekozen.map(([x, y, a]) => afleesReden(x, y, a, lijnen)),
    traps: [
      {
        ...tekenValkuil,
        f: (v) => gekozen.some(([, , a], i) => !!v[i] && v[i] !== KEUZE_TEKEN[a]),
      },
    ],
    // Reken met de richtingen van de getekende lijnen.
    v: () =>
      gekozen.every(
        ([x, y], i) =>
          KEUZE_TEKEN[liggingVan(richting(lijnen, x), richting(lijnen, y))] === fields[i].a,
      ),
  };
}

function welkeLijn() {
  const { lijnen, fig, namen } = vierLijnen(false),
    [k1, k2, m, n] = namen,
    lood = coin(),
    x = lood ? k1 : pick([k1, k2]),
    goed = lood ? m : x === k1 ? k2 : k1,
    keuzes = namen.filter((y) => y !== x).sort(),
    fields = [
      {
        sel: keuzes,
        a: goed,
        pre: lood ? `Loodrecht op ${x} staat lijn` : `Evenwijdig met ${x} is lijn`,
        label: lood ? `Welke lijn staat loodrecht op ${x}?` : `Welke lijn is evenwijdig met ${x}?`,
      },
    ],
    // De lijn die in de andere richting ligt: bij loodrecht de evenwijdige, en andersom.
    omgekeerd = lood ? (x === k1 ? k2 : k1) : m;
  return {
    q: T(
      lood
        ? `In de figuur zie je de lijnen ${and(namen)}. Welke lijn staat loodrecht op ${x}?`
        : `In de figuur zie je de lijnen ${and(namen)}. Welke lijn is {{evenwijdig|evenwijdig}} met ${x}?`,
    ),
    fig,
    fields,
    hint: T(
      lood
        ? 'Zoek het rechtehoekteken. Bij welke twee lijnen staat het?'
        : 'Zoek de pijltjes. Welke lijnen hebben evenveel pijltjes?',
    ),
    steps: [
      lood ? afleesReden(x, goed, LOOD, lijnen) : afleesReden(x, goed, EVEN, lijnen),
      `Lijn ${n} heeft geen pijltje en geen rechtehoekteken. Die loopt schuin.`,
      lood ? `Dus ${goed} ⊥ ${x}.` : `Dus ${goed} // ${x}.`,
    ],
    traps: [
      { ...tekenValkuil, f: (v) => v[0] === omgekeerd },
      {
        id: lood ? 'schuin-is-niet-loodrecht' : 'schuin-is-niet-evenwijdig',
        f: (v) => v[0] === n,
        m: lood
          ? `Lijn ${n} snijdt ${x}, maar er staat geen rechtehoekteken: de hoek is niet 90°.`
          : `Lijn ${n} heeft geen pijltjes. Ze loopt een andere kant op dan ${x}: verleng je ze, dan snijden ze elkaar.`,
      },
    ],
    v: () =>
      liggingVan(richting(lijnen, x), richting(lijnen, fields[0].a)) === (lood ? LOOD : EVEN),
  };
}
const s368aflezen = () => pick([aflezenTekens, aflezenTekens, welkeLijn])();

// ---------------------------------------------------------------------------------------------
// 369: redeneren met ⊥ en //.

// Een ketting van lijnen x0, x1, ..., met tussen elk paar naast elkaar ⊥ of //. Gevraagd: hoe liggen x0 en de
// laatste? Het antwoord volgt uit het aantal keer ⊥: even is //, oneven is ⊥.
const REGEL = {
  [`${EVEN}${EVEN}`]: (a, b, c) =>
    `${a} // ${b} en ${b} // ${c}. Dan lopen ${a} en ${c} allebei dezelfde kant op als ${b}, dus ${a} // ${c}.`,
  [`${EVEN}${LOOD}`]: (a, b, c) =>
    `${a} // ${b} en ${c} ⊥ ${b}. ${a} loopt dezelfde kant op als ${b}, dus ${c} staat ook loodrecht op ${a}: ${a} ⊥ ${c}.`,
  [`${LOOD}${EVEN}`]: (a, b, c) =>
    `${a} ⊥ ${b} en ${c} // ${b}. ${c} loopt dezelfde kant op als ${b}, dus ${c} staat ook loodrecht op ${a}: ${a} ⊥ ${c}.`,
  [`${LOOD}${LOOD}`]: (a, b, c) =>
    `${a} ⊥ ${b} en ${c} ⊥ ${b}. ${a} en ${c} staan allebei loodrecht op ${b}, dus ze lopen dezelfde kant op: ${a} // ${c}.`,
};
// Een gegeven als tekst, soms omgedraaid: k ⊥ m is hetzelfde als m ⊥ k.
const gegeven = (a, r, b) => (coin() ? `${a} ${r} ${b}` : `${b} ${r} ${a}`);

// De figuur bij de uitwerking: de lijnen van de ketting, met de tekens van de gegevens.
function kettingFig(ketting, rels) {
  const g = 5 * ri(0, 35),
    rs = [0];
  rels.forEach((r, i) => rs.push(rs[i] + (r === LOOD ? 90 : 0)));
  // Lijnen in dezelfde richting (0 of 90 graden) liggen naast elkaar, rond het midden, en krijgen pijltjes: één bij
  // de eerste richting, twee bij de andere.
  const hs = rs.map((x) => x % 180),
    aantal = { 0: hs.filter((h) => h === 0).length, 90: hs.filter((h) => h === 90).length },
    AFSTAND = { 1: 0, 2: 1.3, 3: 1.2, 4: 1 },
    tel = { 0: 0, 90: 0 },
    lijnen = ketting.map((naam, i) => {
      const h = hs[i],
        plek = (tel[h]++ - (aantal[h] - 1) / 2) * AFSTAND[aantal[h]],
        n = rich(g + h + 90);
      return {
        naam,
        g: g + h,
        door: [plek * n[0], plek * n[1]],
        pijl: aantal[h] > 1 ? (h ? 2 : 1) : 0,
      };
    }),
    recht = rels.flatMap((r, i) => (r === LOOD ? [[i, i + 1]] : []));
  return lijnenFig({ lijnen, recht });
}

// Vierhoeken met zijden die je als lijnen ziet: de ketting, de tekens en de volgorde van de gegevens.
const VIERHOEKEN = [
  { ketting: [0, 1, 2], rels: [LOOD, LOOD] }, // PQ ⊥ QR, QR ⊥ RS: PQ en RS
  { ketting: [1, 0, 2], rels: [LOOD, EVEN] }, // QR ⊥ PQ, PQ // RS: QR en RS
  { ketting: [3, 2, 0], rels: [LOOD, EVEN] }, // PS ⊥ RS, RS // PQ: PS en PQ
  { ketting: [3, 0, 1], rels: [LOOD, LOOD] }, // PS ⊥ PQ, PQ ⊥ QR: PS en QR
];
const VIERHOEK_LETTERS = ['ABCD', 'KLMN', 'PQRS', 'EFGH'];

function s369redeneren() {
  const vierhoek = coin() && coin(),
    V = vierhoek ? pick(VIERHOEKEN) : null,
    letters = vierhoek ? pick(VIERHOEK_LETTERS) : null,
    // PQ, QR, RS en PS.
    zijden =
      letters &&
      [0, 1, 2, 3].map((i) => (i < 3 ? letters[i] + letters[i + 1] : letters[0] + letters[3])),
    lengte = vierhoek ? 2 : pick([2, 2, 3]),
    ketting = vierhoek
      ? V.ketting.map((i) => zijden[i])
      : shuffle([...pick(LIJN_NAMEN)]).slice(0, lengte + 1),
    rels = vierhoek ? V.rels : Array.from({ length: lengte }, () => pick([LOOD, EVEN])),
    eerste = ketting[0],
    laatste = ketting[lengte],
    aantalLood = rels.filter((r) => r === LOOD).length,
    antwoord = aantalLood % 2 ? LOOD : EVEN,
    gegevens = shuffle(rels.map((r, i) => gegeven(ketting[i], r, ketting[i + 1]))),
    fields = [
      {
        sel: TEKENS,
        a: KEUZE_TEKEN[antwoord],
        pre: eerste,
        post: laatste,
        label: `Hoe liggen ${eerste} en ${laatste} ten opzichte van elkaar?`,
      },
    ];
  // De uitwerking: stap voor stap van de eerste lijn naar de volgende.
  const steps = [];
  let nu = rels[0];
  for (let i = 1; i < lengte; i++) {
    const zin = REGEL[`${nu}${rels[i]}`](eerste, ketting[i], ketting[i + 1]);
    steps.push(zin);
    nu = nu === rels[i] ? EVEN : LOOD;
  }
  steps.push(`Dus ${eerste} ${antwoord} ${laatste}.`);
  return {
    q: T(
      vierhoek
        ? `In vierhoek ${letters} is ${and(gegevens)}. Hoe liggen ${eerste} en ${laatste} ten opzichte van elkaar? Kies ⊥ of //.`
        : `Gegeven: ${and(gegevens)}. Hoe liggen ${eerste} en ${laatste} ten opzichte van elkaar? Kies ⊥ of //.`,
    ),
    fields,
    hint: T(
      'Maak een schets. Teken eerst een lijn, en teken de andere lijnen er een voor een bij. Staan twee lijnen allebei loodrecht op dezelfde lijn, dan zijn ze evenwijdig.',
    ),
    steps: [...steps, H(kettingFig(ketting, rels))],
    traps: [
      aantalLood === 2 && lengte === 2
        ? {
            id: 'twee-keer-loodrecht-is-loodrecht',
            f: (v) => v[0] === KEUZE_TEKEN[LOOD],
            m: `${eerste} en ${laatste} staan allebei loodrecht op ${ketting[1]}. Dan zijn ze evenwijdig: ${eerste} // ${laatste}. Maak een schets om het te zien.`,
          }
        : {
            ...tekenValkuil,
            f: (v) => !!v[0] && v[0] !== KEUZE_TEKEN[antwoord],
            m: 'Maak een schets en teken de lijnen een voor een. Loopt een lijn dezelfde kant op als een lijn die loodrecht op een andere staat, dan staat hij daar ook loodrecht op.',
          },
    ],
    // Geef elke lijn een richting in graden: bij // dezelfde, bij ⊥ 90° erbij. Vergelijk dan de eerste en de laatste.
    v: () => {
      let g = 0;
      for (const r of rels) g += r === LOOD ? 90 : 0;
      return KEUZE_TEKEN[liggingVan(0, g)] === fields[0].a;
    },
  };
}

// ---------------------------------------------------------------------------------------------
// 370: een loodlijn of een evenwijdige lijn tekenen door een punt, op roosterpapier.

const RICHTINGEN = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
  [2, 1],
  [1, 2],
  [2, -1],
  [1, -2],
];
const LIJN_PAREN = [
  ['k', 'm'],
  ['l', 'n'],
  ['a', 'b'],
];
const PUNTEN = ['P', 'Q', 'R', 'S', 'T'];
const W = 10,
  HOOG = 8;
const binnen = (p) => p[0] >= 0 && p[0] <= W && p[1] >= 0 && p[1] <= HOOG;
const loopt = (r) =>
  r[1] === 0 ? 'horizontaal' : r[0] === 0 ? 'verticaal' : `schuin: steeds ${rel(r)}`;

function s370tekenen() {
  const wat = pick(['loodrecht', 'loodrecht', 'evenwijdig']),
    r = pick(RICHTINGEN),
    [k, m] = pick(LIJN_PAREN),
    L = pick(PUNTEN),
    opDeLijn = wat === 'loodrecht' && coin() && coin(),
    S = SOORTEN.lijndoorpunt,
    n = wat === 'loodrecht' ? [-r[1], r[0]] : r,
    [P, A] = until(
      () => {
        const P = [ri(2, W - 2), ri(2, HOOG - 2)];
        return [P, opDeLijn ? P : [P[0] + ri(-4, 4), P[1] + ri(-4, 4)]];
      },
      ([P, A]) => {
        if (!binnen(A)) return false;
        const [a, b] = S.inRooster({ W, H: HOOG }, A, r);
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 5) return false;
        const pa = [P[0] - A[0], P[1] - A[1]],
          afstand = Math.abs(pa[0] * r[1] - pa[1] * r[0]) / Math.hypot(r[0], r[1]);
        if (!opDeLijn && (afstand < 1.4 || afstand > 3.6)) return false;
        // Er ligt een tweede punt van de goede lijn in het rooster.
        if (!binnen([P[0] + n[0], P[1] + n[1]]) && !binnen([P[0] - n[0], P[1] - n[1]]))
          return false;
        // Bij een loodlijn ligt het snijpunt met k ruim in het rooster.
        const s = (pa[0] * r[0] + pa[1] * r[1]) / (r[0] * r[0] + r[1] * r[1]),
          voet = [A[0] + s * r[0], A[1] + s * r[1]];
        return (
          wat !== 'loodrecht' ||
          (voet[0] >= 1 && voet[0] <= W - 1 && voet[1] >= 1 && voet[1] <= HOOG - 1)
        );
      },
    ),
    t = { soort: 'lijndoorpunt', W, H: HOOG, A, r, P, wat, k, m, L },
    Q = binnen([P[0] + n[0], P[1] + n[1]])
      ? [P[0] + n[0], P[1] + n[1]]
      : [P[0] - n[0], P[1] - n[1]],
    stap = [Q[0] - P[0], Q[1] - P[1]],
    a = S.schrijf(t, Q),
    lees = (v) => S.lees(t, v[0]),
    getekend = (v) => {
      const q = lees(v);
      return q && !(q[0] === P[0] && q[1] === P[1]) ? q : null;
    },
    langs = (q, d) => (q[0] - P[0]) * d[1] - (q[1] - P[1]) * d[0] === 0,
    teken = wat === 'loodrecht' ? LOOD : EVEN,
    schuin = r[0] !== 0 && r[1] !== 0,
    // Bij een loodlijn op een schuine lijn: de hokjes verwisseld zonder te draaien, of gespiegeld.
    halfGedraaid = wat === 'loodrecht' && schuin && Math.abs(r[0]) !== Math.abs(r[1]);
  const traps = [
    {
      id: 'loodrecht-en-evenwijdig-verwisseld',
      f: (v) => {
        const q = getekend(v);
        return !!q && S.ligging(t, q) === (wat === 'loodrecht' ? 'evenwijdig' : 'loodrecht');
      },
      m:
        wat === 'loodrecht'
          ? `Jouw lijn ${m} is evenwijdig met ${k}. Gevraagd is een loodlijn: ${m} ⊥ ${k}, met een rechte hoek tussen ${m} en ${k}.`
          : `Jouw lijn ${m} staat loodrecht op ${k}. Gevraagd is een evenwijdige lijn: ${m} // ${k}, die dezelfde kant op loopt als ${k}.`,
    },
    ...(halfGedraaid
      ? [
          {
            id: 'hokjes-niet-gedraaid',
            f: (v) => {
              const q = getekend(v);
              return !!q && (langs(q, [r[1], r[0]]) || langs(q, [r[0], -r[1]]));
            },
            m: `Bijna. Lijn ${k} gaat ${rel(r)}. Draai dat een kwartslag: dan gaat de loodlijn ${rel(n)}.`,
          },
        ]
      : []),
    {
      id: wat === 'loodrecht' ? 'niet-loodrecht' : 'niet-evenwijdig',
      f: (v) => {
        const q = getekend(v);
        return !!q && S.ligging(t, q) === 'scheef';
      },
      m:
        wat === 'loodrecht'
          ? schuin
            ? `Lijn ${m} staat niet loodrecht op ${k}. Lijn ${k} gaat ${rel(r)}. Draai dat een kwartslag, dan weet je hoe de loodlijn loopt. Controleer met je geodriehoek.`
            : `Lijn ${m} staat niet loodrecht op ${k}. Lijn ${k} loopt ${loopt(r)}, dus een loodlijn loopt ${r[1] === 0 ? 'verticaal' : 'horizontaal'}.`
          : `Lijn ${m} loopt niet dezelfde kant op als ${k}. Evenwijdige lijnen lopen precies even schuin. Lijn ${k} loopt ${loopt(r)}.`,
    },
  ];
  const zin =
    wat === 'loodrecht'
      ? `Teken door ${L} de lijn ${m} met ${m} ⊥ ${k}. Tik op een tweede punt van ${m}.`
      : `Teken door ${L} de lijn ${m} met ${m} // ${k}. Tik op een tweede punt van ${m}.`;
  return {
    q: T(zin),
    fig: tekenFig(t),
    teken: t,
    fields: [{ teken: true, a, label: 'Je tekening' }],
    hint: T(
      wat === 'loodrecht'
        ? `Een {{loodlijn|loodlijn}} maakt een rechte hoek met ${k}. Tel hoe lijn ${k} door de hokjes loopt, en draai dat een kwartslag.`
        : `Een {{evenwijdig|evenwijdige}} lijn loopt dezelfde kant op als ${k}. Tel hoe lijn ${k} door de hokjes loopt, en doe dat vanaf ${L}.`,
    ),
    steps: [
      `Lijn ${k} loopt ${loopt(r)}.`,
      ...(wat === 'loodrecht'
        ? [
            schuin
              ? `Een {{loodlijn|loodlijn}} maakt een rechte hoek met ${k}. Draai daarvoor de richting van ${k} een kwartslag: ${rel(n)}.`
              : `Een loodlijn op een ${r[1] === 0 ? 'horizontale lijn is verticaal' : 'verticale lijn is horizontaal'}.`,
            `Ga vanaf ${L} ${rel(stap)}: daar ligt een tweede punt van ${m}.`,
            `Teken de lijn door ${L} en dat punt, en zet de naam ${m} erbij. Met je geodriehoek zie je dat ${m} en ${k} een rechte hoek maken. Dus ${m} ⊥ ${k}.`,
          ]
        : [
            `Een {{evenwijdig|evenwijdige}} lijn loopt dezelfde kant op. Ga vanaf ${L} ${rel(stap)}: daar ligt een tweede punt van ${m}.`,
            `Teken de lijn door ${L} en dat punt, en zet de naam ${m} erbij. Dan is ${m} // ${k}.`,
          ]),
      H(tekenAf(t, a, `Met lijn ${m} door ${L}, met ${m} ${teken} ${k}.`)),
    ],
    traps,
    // Vergelijk de hoeken van k en m met atan2, in graden, in plaats van met het inproduct.
    v: () => {
      const q = lees([a]),
        hk = Math.atan2(r[1], r[0]),
        hm = Math.atan2(q[1] - P[1], q[0] - P[0]),
        verschil = (((((hm - hk) * 180) / Math.PI) % 180) + 180) % 180;
      return (
        binnen(q) &&
        !(q[0] === P[0] && q[1] === P[1]) &&
        (wat === 'loodrecht'
          ? Math.abs(verschil - 90) < 1e-6
          : verschil < 1e-6 || verschil > 180 - 1e-6)
      );
    },
  };
}

// ---------------------------------------------------------------------------------------------
// De uitleg.

const VB_SOORTEN = (() => {
  const objs = [
      { soort: 'lijn', a: 'A', b: 'B', eind: null, x0: 0, len: 2.8, dy: 0, y: 0 },
      { soort: 'half', a: 'C', b: 'D', eind: 'C', x0: 0, len: 2.8, dy: 0, y: -1.2 },
      { soort: 'stuk', a: 'E', b: 'F', eind: null, x0: 0, len: 2.8, dy: 0, y: -2.4 },
    ],
    { pts, lijnen } = teken(objs);
  return hoekFig({
    pts,
    lijnen,
    begin: 'Drie rechte figuren onder elkaar.',
    w: 280,
    maxH: 200,
  });
})();
const VB_LIJNEN = lijnenFig({
  lijnen: [
    { naam: 'k', g: 15, door: [-0.25, -0.9], pijl: 1 },
    { naam: 'l', g: 15, door: [0.25, 0.9], pijl: 1 },
    { naam: 'm', g: 105, door: [-0.6, 0.15] },
  ],
  recht: [[0, 2]],
});
const VB_TEKEN = {
  soort: 'lijndoorpunt',
  W,
  H: HOOG,
  A: [1, 2],
  r: [2, 1],
  P: [4, 6],
  wat: 'loodrecht',
  k: 'k',
  m: 'm',
  L: 'P',
};

export default {
  slug: 'lijnen-loodrecht-en-evenwijdig',
  title: 'Lijnen, loodrecht en evenwijdig',
  intro:
    'Een lijn loopt aan twee kanten door, een halve lijn aan één kant en een lijnstuk houdt aan beide kanten op. Hier leer je die herkennen en benoemen. Ook leer je wanneer lijnen loodrecht (⊥) of evenwijdig (//) zijn, redeneer je met die tekens en teken je zelf een loodlijn of een evenwijdige lijn op roosterpapier.',
  description:
    'Lijnen oefenen: lijn, halve lijn en lijnstuk, loodrecht (⊥) en evenwijdig (//), redeneren en een loodlijn tekenen op roosterpapier. Gratis met uitleg.',
  videos: {},
  rek: false,
  skills: [
    [367, 'Lijn, halve lijn of lijnstuk', s367soort],
    [368, 'Loodrecht of evenwijdig aflezen', s368aflezen],
    [369, 'Redeneren met loodrecht en evenwijdig', s369redeneren],
    [370, 'Een loodlijn of evenwijdige lijn tekenen', s370tekenen],
  ],
  learn: [
    {
      t: 'Lijn, halve lijn en lijnstuk',
      p: [
        'Een punt geef je aan met een hoofdletter, zoals A. Een lijn loopt aan beide kanten oneindig ver door. Je noemt hem met een kleine letter, zoals lijn k, of met twee punten erop, zoals lijn AB.',
        'Een halve lijn begint in een punt en loopt aan de andere kant oneindig ver door. Het beginpunt heet het eindpunt. Je zegt bijvoorbeeld: de halve lijn met eindpunt C door D.',
        'Een lijnstuk houdt aan beide kanten op. Het heeft twee eindpunten. Lijnstuk EF loopt van E tot F, en de lengte schrijf je als EF = 4 cm.',
        'Een lijn heeft dus geen eindpunten, een halve lijn één en een lijnstuk twee.',
      ],
      ex: {
        q: T('Wat zijn de drie figuren?') + VB_SOORTEN,
        steps: [
          'De bovenste loopt aan beide kanten door: lijn AB.',
          'De middelste houdt op bij C en loopt voorbij D door: de halve lijn met eindpunt C door D.',
          'De onderste houdt op bij E en bij F: lijnstuk EF.',
        ],
      },
      watch:
        'Een punt op een lijn is nog geen eindpunt. Een eindpunt is een punt waar de figuur ophoudt.',
    },
    {
      t: 'Loodrecht en evenwijdig',
      p: [
        'Twee lijnen die een rechte hoek met elkaar maken, staan loodrecht op elkaar. Je schrijft k ⊥ m. In een figuur zet je een rechtehoekteken bij het snijpunt. Lijn m heet dan een {{=loodlijn|loodlijn}} van k.',
        'Twee lijnen die dezelfde kant op lopen en elkaar nooit snijden, zijn {{=evenwijdig|evenwijdig}}. Een ander woord is parallel. Je schrijft k // l. In een figuur zet je op beide lijnen een pijltje. Is er nog een paar evenwijdige lijnen, dan krijgen die twee pijltjes.',
      ],
      ex: {
        q: T('Hoe liggen k, l en m ten opzichte van elkaar?') + VB_LIJNEN,
        steps: [
          'Bij k en m staat een rechtehoekteken. Dus k ⊥ m.',
          'k en l hebben allebei één pijltje. Dus k // l.',
        ],
      },
      watch: 'Haal de tekens niet door elkaar: ⊥ is loodrecht en // is evenwijdig.',
    },
    {
      t: 'Redeneren met ⊥ en //',
      p: [
        'Uit twee gegevens kun je soms afleiden hoe twee andere lijnen liggen. Maak daarvoor een schets: teken eerst één lijn, en teken de andere er een voor een bij.',
        'Zijn k en l allebei evenwijdig met m, dan zijn k en l evenwijdig.',
        'Staat k loodrecht op m en is l evenwijdig met m, dan staat k ook loodrecht op l.',
        'Staan k en l allebei loodrecht op m, dan zijn k en l evenwijdig.',
      ],
      ex: {
        q: T('Gegeven: a ⊥ c en b ⊥ c. Hoe liggen a en b ten opzichte van elkaar?'),
        steps: [
          'a en b staan allebei loodrecht op c.',
          'Dan lopen ze dezelfde kant op. Dus a // b.',
        ],
      },
      watch: 'Twee keer loodrecht geeft evenwijdig, niet loodrecht.',
    },
    {
      t: 'Een loodlijn of evenwijdige lijn tekenen',
      p: [
        'Een loodlijn door een punt teken je met je geodriehoek. Leg de middellijn van de geodriehoek op de lijn en schuif hem tot de rand door het punt gaat. Teken de lijn langs de rand en zet de naam en het rechtehoekteken erbij.',
        'Een evenwijdige lijn teken je ook met de geodriehoek: leg een van de lijnen op de geodriehoek langs de lijn, en schuif tot de rand door het punt gaat.',
        'Op roosterpapier kan het ook met de hokjes. Een evenwijdige lijn gaat even ver opzij en omhoog als de lijn zelf. Voor een loodlijn draai je dat een kwartslag: gaat de lijn 2 hokjes naar rechts en 1 omhoog, dan gaat de loodlijn 1 hokje naar links en 2 omhoog.',
        'Op het scherm tik je een tweede punt aan. De lijn komt dan door het gegeven punt en dat punt.',
      ],
      ex: {
        q: T('Teken door P de lijn m met m ⊥ k.') + tekenAf(VB_TEKEN, '', 'Nog zonder lijn m.'),
        steps: [
          'Lijn k gaat steeds 2 hokjes naar rechts en 1 omhoog.',
          'Draai dat een kwartslag: 1 hokje naar links en 2 omhoog.',
          'Ga vanaf P 1 hokje naar links en 2 omhoog, of 1 hokje naar rechts en 2 omlaag. Teken de lijn door P en dat punt.',
          H(tekenAf(VB_TEKEN, '5,4', 'Met lijn m door P, met m ⊥ k.')),
        ],
      },
      watch:
        'Bij een loodlijn op een schuine lijn draai je de hokjes een kwartslag. Alleen de getallen omwisselen is niet genoeg.',
    },
  ],
};
