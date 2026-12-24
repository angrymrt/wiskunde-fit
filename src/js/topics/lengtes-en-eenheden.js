// Onderwerp: Lengtes en eenheden (#452). Lengtes omrekenen van km tot en met mm, lengtes in verschillende
// eenheden optellen en aftrekken, en rekenen met een schaal. Vraaggeneratoren staan bovenaan, de uitleg en
// de lijst met vraagsoorten onderaan.
//
// Zoals in de methode: het rijtje km, hm, dam, m, dm, cm, mm met × 10 en : 10 per stap, een berekening als
// ketting met · en :, en bij een schaal eerst de schaal en daarna de eenheid.
import { ri, pick, coin, near, rd, d } from '../math.js';
import { F, H, group, miss, trap } from './shared.js';
import { T } from '../typeset.js';

const EENHEID = ['km', 'hm', 'dam', 'm', 'dm', 'cm', 'mm'];
// Voluit, voor de tekst achter het veld, een hint en een valkuil: T zet een losse m daar cursief.
const NAAM = [
  'kilometer',
  'hectometer',
  'decameter',
  'meter',
  'decimeter',
  'centimeter',
  'millimeter',
];
const [KM, M, CM] = [0, 3, 5];
// Hoeveel millimeter elke eenheid is, alleen voor de controle v. De antwoorden zelf tellen stappen.
const MM = { km: 1000000, hm: 100000, dam: 10000, m: 1000, dm: 100, cm: 10, mm: 1 };

// Een getal met een komma, en vanaf 10 000 een spatie per drie cijfers.
const g = (x) => group(d(x));
// T zet een losse letter cursief, als variabele. Hier is m altijd de eenheid meter, dus rechtop.
const TM = (s) => T(s).replace(/<span class="v">m<\/span>/g, 'm');
const HM = (s) => H(TM(s));
// x keer 10^e, zonder de afrondfouten van kommagetallen.
const tien = (x, e) => rd(e < 0 ? x / 10 ** -e : x * 10 ** e, 9);
const macht = (n) => g(10 ** Math.abs(n));
const maat = (x, i) => `${g(x)} ${EENHEID[i]}`;
// Reken x van eenheid i om naar eenheid j, met de berekening erbij: 3,5 km = 3,5 · 1000 m = 3500 m.
const naar = (x, i, j) => tien(x, j - i);
const omrekenen = (x, i, j) =>
  `${maat(x, i)} = ${g(x)} ${j > i ? '*' : ':'} ${macht(j - i)} ${EENHEID[j]} = ${maat(naar(x, i, j), j)}`;
const antwoordIn = (j) => `Geef je antwoord in ${EENHEID[j]}.`;

// --- 433 Lengte-eenheden omrekenen ---

// Lengtes uit het dagelijks leven: van eenheid i naar een van de eenheden in naar. N · 10^e is het getal.
const OMREKENEN = [
  {
    t: (x) => `Een slak kruipt ${x} over een tuinmuur.`,
    i: 5,
    N: () => ri(41, 189),
    e: 0,
    naar: [3, 4, 6],
  },
  {
    t: (x) => `Een busrit is ${x} lang.`,
    i: 0,
    N: () => ri(21, 189),
    e: -1,
    naar: [1, 2, 3],
  },
  {
    t: (x) => `Een vlieger hangt aan een touw van ${x}.`,
    i: 3,
    N: () => ri(18, 95),
    e: 0,
    naar: [0, 2, 4, 5],
  },
  { t: (x) => `Een potlood is ${x} lang.`, i: 6, N: () => ri(62, 178), e: 0, naar: [3, 4, 5] },
  { t: (x) => `Een kano is ${x} lang.`, i: 3, N: () => ri(31, 58), e: -1, naar: [4, 5, 6] },
  {
    t: (x) => `Een zwemmer zwemt ${x} in open water.`,
    i: 3,
    N: () => ri(13, 78),
    e: 2,
    naar: [0, 1, 2],
  },
  { t: (x) => `Een kever is ${x} lang.`, i: 5, N: () => ri(11, 69), e: -1, naar: [4, 6] },
];

function kaleLengte() {
  // Eén tot en met drie stappen komen het meest voor.
  const n = pick([1, 1, 2, 2, 2, 3, 3, 3, 4, 5, 6]),
    s = coin() ? 1 : -1,
    a = ri(0, 6 - n),
    i = s > 0 ? a : a + n,
    j = i + s * n,
    N = ri(1, 99) * 10 + ri(1, 9) * pick([0, 1]);
  // Beide getallen hebben hoogstens 3 decimalen en zijn kleiner dan 10 miljoen.
  const es = [-4, -3, -2, -1, 0, 1, 2, 3].filter((e) => {
    const x = tien(N, e),
      y = tien(x, s * n);
    return [x, y].every((z) => z < 1e7 && near(z, rd(z, 3), 1e-9)) && Math.min(x, y) >= 0.01;
  });
  return { x: tien(N, pick(es)), i, j, tekst: '' };
}

function lengteVerhaal() {
  const s = pick(OMREKENEN),
    x = tien(s.N(), s.e);
  return { x, i: s.i, j: pick(s.naar), tekst: s.t(maat(x, s.i)) };
}

function s433omrekenen() {
  const { x, i, j, tekst } = pick([kaleLengte, kaleLengte, lengteVerhaal])(),
    n = Math.abs(j - i),
    kleiner = j > i,
    ans = naar(x, i, j);
  return {
    q: TM(
      tekst ? `${tekst} Hoeveel ${EENHEID[j]} is dat?` : `Hoeveel ${EENHEID[j]} is ${maat(x, i)}?`,
    ),
    fields: [F('Antwoord:', ans, NAAM[j])],
    hint: `Zet de eenheden op een rij, van kilometer tot en met millimeter. Tel de stappen van ${NAAM[i]} naar ${NAAM[j]}. Een stap naar een kleinere eenheid is × 10, een stap naar een grotere eenheid is : 10.`,
    steps: [
      `Het rijtje is ${EENHEID.join(', ')}.`,
      `Van ${EENHEID[i]} naar ${EENHEID[j]} is ${n} ${n === 1 ? 'stap' : 'stappen'} naar ${kleiner ? 'rechts' : 'links'}. Je ${kleiner ? 'vermenigvuldigt dus met' : 'deelt dus door'} ${macht(n)}.`,
      omrekenen(x, i, j),
    ].map(HM),
    traps: [
      trap(
        'verkeerde-kant-omgerekend',
        kleiner
          ? `Een ${NAAM[j]} is kleiner dan een ${NAAM[i]}. Er passen er dus meer in: je moet vermenigvuldigen.`
          : `Een ${NAAM[j]} is groter dan een ${NAAM[i]}. Er passen er dus minder in: je moet delen.`,
        miss(0, [naar(x, j, i)], ans, 1e-9),
      ),
      trap(
        'niet-omgerekend',
        `Dit is het getal uit de vraag. Reken het nog om naar ${NAAM[j]}.`,
        miss(0, [x], ans, 1e-9),
      ),
      n > 1 &&
        trap(
          'stap-keer-honderd',
          'Bij lengtes is elke stap een factor 10, en niet 100.',
          miss(0, [tien(x, 2 * (j - i))], ans, 1e-9),
        ),
      trap(
        'verkeerd-aantal-stappen',
        `Tel de stappen van ${NAAM[i]} naar ${NAAM[j]} nog eens. Vergeet hectometer, decameter en decimeter niet.`,
        miss(
          0,
          [-2, -1, 1, 2].map((k) => tien(ans, k)),
          ans,
          1e-9,
        ),
      ),
    ].filter(Boolean),
    // Controle: beide lengtes zijn evenveel millimeter.
    v: () => near(rd(x * MM[EENHEID[i]], 3), rd(ans * MM[EENHEID[j]], 3), 1e-6),
  };
}

// --- 434 Lengtes optellen en aftrekken ---

// Elke lengte is [getal in de kleinste eenheid, de eenheid waarin hij in de vraag staat]. b is de kleinste
// eenheid, min zegt of de lengtes na de eerste eraf gaan, en vraag in welke eenheden het antwoord kan.
const SAMEN = [
  {
    b: 5,
    L: () => [
      [ri(11, 24) * 10, 3],
      [ri(35, 95), 5],
      [ri(3, 9) * 10, 4],
    ],
    t: (a, b, c) =>
      `Voor een knikkerbaan legt Jorn drie buizen achter elkaar. Ze zijn ${a}, ${b} en ${c} lang. Hoe lang is de knikkerbaan?`,
    vraag: [3, 4, 5],
  },
  {
    b: 3,
    L: () => [
      [ri(12, 48) * 100, 0],
      [ri(15, 95) * 10, 3],
    ],
    t: (a, b) =>
      `Fenna steppt ${a} naar de markt en daarna ${b} naar het zwembad. Welke afstand heeft ze in totaal gestept?`,
    vraag: [0, 3],
  },
  {
    b: 6,
    L: () => [
      [ri(21, 98), 5],
      [ri(12, 48), 6],
      [ri(2, 6) * 100, 4],
    ],
    t: (a, b, c) =>
      `Yara stapelt drie kistjes op elkaar. Ze zijn ${a}, ${b} en ${c} hoog. Hoe hoog is de stapel?`,
    vraag: [4, 5, 6],
  },
  {
    b: 5,
    min: true,
    L: () => [
      [ri(24, 58) * 10, 3],
      [ri(35, 95), 5],
      [ri(3, 9) * 10, 4],
    ],
    t: (a, b, c) =>
      `Van een slinger van ${a} knipt Teun eerst ${b} af en daarna nog ${c}. Hoe lang is de slinger dan nog?`,
    vraag: [3, 4, 5],
  },
  {
    b: 3,
    min: true,
    L: () => [
      [ri(61, 149) * 100, 0],
      [ri(105, 495) * 10, 3],
    ],
    t: (a, b) => `Een kanotocht is ${a} lang. Imke heeft al ${b} gevaren. Hoe ver moet ze nog?`,
    vraag: [0, 3],
  },
  {
    b: 5,
    min: true,
    L: () => [
      [ri(31, 58) * 10, 3],
      [ri(85, 195), 5],
    ],
    t: (a, b) =>
      `Een zonnebloem van papier is ${a} hoog. Daarnaast staat een tulp van papier van ${b} hoog. Hoeveel is het verschil in hoogte?`,
    vraag: [3, 4, 5],
  },
];

// Een som zonder verhaal, met drie eenheden naast elkaar in het rijtje of met één ertussenuit.
function kaleSom() {
  const [p, q, b] = pick([
      [0, 1, 3],
      [0, 2, 3],
      [1, 2, 3],
      [3, 4, 5],
      [3, 5, 6],
      [4, 5, 6],
    ]),
    min = coin(),
    // Een geheel getal of één decimaal in eenheid p en q.
    N = [
      ri(min ? 51 : 12, 98) * 10 ** (b - p - 1),
      ri(11, min ? 39 : 79) * 10 ** (b - q - 1),
      ri(2, b - p === 2 ? 9 : 49),
    ];
  return {
    b,
    min,
    L: () => [
      [N[0], p],
      [N[1], q],
      [N[2], b],
    ],
    t: (x, y, z) => `Bereken ${x} ${min ? '-' : '+'} ${y} ${min ? '-' : '+'} ${z}.`,
    vraag: [p, q, b],
  };
}

function s434samen() {
  const s = coin() ? kaleSom() : pick(SAMEN),
    { b, min } = s,
    L = s.L(),
    j = pick(s.vraag),
    teken = min ? '-' : '+',
    som = (ns) => ns.reduce((t, n, k) => (k && min ? t - n : t + n), 0),
    // De getallen zoals ze in de vraag staan, elk in zijn eigen eenheid.
    x = L.map(([n, i]) => naar(n, b, i)),
    inB = L.map(([n]) => n),
    totaal = som(inB),
    ans = naar(totaal, b, j),
    // Eén lengte een stap te veel of te weinig omgerekend.
    mis = L.flatMap(([, i], k) =>
      i === b
        ? []
        : [-1, 1].map((e) => naar(som(inB.map((n, m) => (m === k ? tien(n, e) : n))), b, j)),
    );
  return {
    q: TM(`${s.t(...L.map(([, i], k) => maat(x[k], i)))} ${antwoordIn(j)}`),
    fields: [F('Antwoord:', ans, NAAM[j])],
    hint: `Reken eerst alle lengtes om naar dezelfde eenheid, bijvoorbeeld ${NAAM[b]}. Daarna kun je ${min ? 'aftrekken' : 'optellen'}. Kijk ook in welke eenheid het antwoord moet.`,
    steps: [
      ...L.map(([, i], k) => (i === b ? null : omrekenen(x[k], i, b))),
      `${L.map(([, i], k) => maat(x[k], i)).join(` ${teken} `)} = ${inB.map((n) => maat(n, b)).join(` ${teken} `)} = ${maat(totaal, b)}`,
      j === b ? null : omrekenen(totaal, b, j),
    ]
      .filter(Boolean)
      .map(HM),
    traps: [
      trap(
        'eenheden-niet-gelijk',
        `Je hebt de getallen ${min ? 'afgetrokken' : 'opgeteld'} zonder om te rekenen. Maak eerst alle eenheden gelijk.`,
        miss(0, [rd(som(x), 6)], ans, 1e-9),
      ),
      trap(
        'antwoord-in-andere-eenheid',
        `Je berekening klopt, maar het antwoord moet in ${NAAM[j]}. Reken het nog om.`,
        miss(
          0,
          [...new Set([b, ...L.map(([, i]) => i)])]
            .filter((i) => i !== j)
            .map((i) => naar(totaal, b, i)),
          ans,
          1e-9,
        ),
      ),
      min &&
        trap(
          'opgeteld-in-plaats-van-afgetrokken',
          'Je hebt alles opgeteld. Hier moet je aftrekken.',
          miss(
            0,
            [
              naar(
                inB.reduce((t, n) => t + n, 0),
                b,
                j,
              ),
            ],
            ans,
            1e-9,
          ),
        ),
      trap(
        'verkeerd-omgerekend',
        'Een van de lengtes is verkeerd omgerekend. Tel bij elke lengte de stappen: elke stap is een factor 10.',
        miss(0, mis, ans, 1e-9),
      ),
    ].filter(Boolean),
    // Controle in millimeters, met de getallen uit de vraag.
    v: () =>
      ans > 0 &&
      near(
        som(L.map(([, i], k) => Math.round(x[k] * MM[EENHEID[i]]))),
        Math.round(ans * MM[EENHEID[j]]),
      ),
  };
}

// --- 435 en 436 Schaal ---

// Een model: het lidwoord, het ding, de maat, de schalen en hoe groot het echt is, in cm.
const MODELLEN = [
  { de: 'de', wat: 'zeilboot', maat: 'lang', ns: [20, 25, 40, 50], cm: [600, 1500] },
  { de: 'de', wat: 'vuurtoren', maat: 'hoog', ns: [100, 150, 200], cm: [2000, 6000] },
  { de: 'de', wat: 'hangbrug', maat: 'lang', ns: [200, 250, 500], cm: [5000, 14000] },
  { de: 'de', wat: 'walvis', maat: 'lang', ns: [40, 50, 80], cm: [900, 2400] },
  { de: 'de', wat: 'tram', maat: 'lang', ns: [45, 50, 87], cm: [1800, 4000] },
  { de: 'de', wat: 'boomhut', maat: 'hoog', ns: [8, 10, 20], cm: [240, 480] },
  { de: 'de', wat: 'achtbaan', maat: 'hoog', ns: [75, 100, 150], cm: [2000, 5000] },
];
// Een kaart of plattegrond: wat je erop meet, de schalen en de eenheid van de werkelijke lengte.
const KAARTEN = [
  { op: 'plattegrond', wat: 'het pad van de receptie naar het meer', ns: [500, 1000, 2000], j: M },
  { op: 'plattegrond', wat: 'de gang tussen de twee trappenhuizen', ns: [100, 200, 250], j: M },
  {
    op: 'wandelkaart',
    wat: 'de route van de herberg naar de uitkijktoren',
    ns: [10000, 20000, 25000],
    j: KM,
  },
  { op: 'fietskaart', wat: 'de weg van de haven naar de molen', ns: [50000, 75000, 100000], j: KM },
  { op: 'landkaart', wat: 'de spoorlijn tussen twee steden', ns: [250000, 500000, 1000000], j: KM },
];
const hoofd = (s) => s[0].toUpperCase() + s.slice(1);

// De teksten en getallen van een situatie: n is de schaal, c de maat in het model of op de kaart in cm, en w
// de werkelijke maat in eenheid j.
function situatie() {
  if (coin()) {
    const s = pick(MODELLEN),
      n = pick(s.ns),
      c = ri(Math.ceil((2 * s.cm[0]) / n), Math.floor((2 * s.cm[1]) / n)) / 2,
      w = naar(rd(c * n, 6), CM, M),
      echt = s.de === 'de' ? 'De echte' : 'Het echte';
    return {
      n,
      c,
      w,
      j: M,
      plek: 'in het model',
      begin: `Van een ${s.wat} is een model gemaakt op {{schaal-model|schaal}} 1 : ${g(n)}.`,
      klein: `Het model is ${maat(c, CM)} ${s.maat}.`,
      groot: `${echt} ${s.wat} is ${maat(w, M)} ${s.maat}.`,
      naarGroot: `Hoe ${s.maat} is ${s.de} ${s.wat} in werkelijkheid?`,
      naarKlein: `Hoe ${s.maat} is het model?`,
      kaal: `Van een ${s.wat} is een model gemaakt.`,
      schaal: 'Op welke {{schaal-model|schaal}} is het model gemaakt?',
    };
  }
  const s = pick(KAARTEN),
    n = pick(s.ns),
    c = ri(21, 148) / 10,
    w = naar(rd(c * n, 6), CM, s.j);
  return {
    n,
    c,
    w,
    j: s.j,
    plek: `op de ${s.op}`,
    begin: `Een ${s.op} heeft {{schaal-model|schaal}} 1 : ${g(n)}.`,
    klein: `Op de ${s.op} is ${s.wat} ${maat(c, CM)} lang.`,
    groot: `In werkelijkheid is ${s.wat} ${maat(w, s.j)} lang.`,
    naarGroot: 'Hoe lang is dat in werkelijkheid?',
    naarKlein: `Hoe lang is dat op de ${s.op}?`,
    kaal: '',
    dat: `In werkelijkheid is dat ${maat(w, s.j)}.`,
    schaal: `Wat is de {{schaal-model|schaal}} van de ${s.op}?`,
  };
}

function naarWerkelijkheid(s) {
  const { n, c, w, j } = s,
    cm = rd(c * n, 6);
  return {
    q: TM(`${s.begin} ${s.klein} ${s.naarGroot} ${antwoordIn(j)}`),
    fields: [F('Antwoord:', w, NAAM[j])],
    hint: `Schaal 1 : ${g(n)} betekent: 1 cm ${s.plek} is ${g(n)} cm in werkelijkheid. Reken eerst uit hoeveel centimeter het is, en reken dat om naar ${NAAM[j]}.`,
    steps: [
      `1 cm ${s.plek} is ${g(n)} cm in werkelijkheid.`,
      `${maat(c, CM)} ${s.plek} is ${g(c)} * ${g(n)} = ${maat(cm, CM)} in werkelijkheid.`,
      omrekenen(cm, CM, j),
    ].map(HM),
    traps: [
      trap(
        'eenheid-niet-omgerekend',
        `Je hebt goed met de schaal gerekend, maar dit is het aantal centimeters. Reken het nog om naar ${NAAM[j]}.`,
        miss(0, [cm], w, 1e-9),
      ),
      trap(
        'schaal-verkeerde-kant',
        `In werkelijkheid is het groter dan ${s.plek}. Je moet dus vermenigvuldigen met de schaal, en niet delen.`,
        miss(0, [c / n, naar(1, CM, j) * (c / n)], w, 1e-9),
      ),
      trap(
        'verkeerd-omgerekend',
        `Kijk nog eens naar het omrekenen. Een ${NAAM[j]} is ${macht(CM - j)} centimeter.`,
        miss(
          0,
          [-3, -2, -1, 1, 2, 3].map((k) => tien(w, k)),
          w,
          1e-9,
        ),
      ),
    ].filter(Boolean),
    // Controle: de werkelijke maat is n keer de maat in het model, allebei in millimeters.
    v: () => near((w * MM[EENHEID[j]]) / (c * MM.cm) / n, 1),
  };
}

function naarModel(s) {
  const { n, c, w, j } = s,
    cm = rd(c * n, 6);
  return {
    q: TM(`${s.begin} ${s.groot} ${s.naarKlein} ${antwoordIn(CM)}`),
    fields: [F('Antwoord:', c, NAAM[CM])],
    hint: `Reken de werkelijke lengte eerst om naar centimeter. Schaal 1 : ${g(n)} betekent: ${g(n)} cm in werkelijkheid is 1 cm ${s.plek}.`,
    steps: [
      omrekenen(w, j, CM),
      `${g(n)} cm in werkelijkheid is 1 cm ${s.plek}.`,
      `${maat(cm, CM)} in werkelijkheid is ${g(cm)} : ${g(n)} = ${maat(c, CM)} ${s.plek}.`,
    ].map(HM),
    traps: [
      trap(
        'eenheid-niet-omgerekend',
        `Reken de ${NAAM[j]}s eerst om naar centimeter. Daarna deel je door de schaal.`,
        miss(0, [w / n], c, 1e-9),
      ),
      trap(
        'schaal-verkeerde-kant',
        `${hoofd(s.plek)} is het kleiner dan in werkelijkheid. Je moet dus delen door de schaal, en niet vermenigvuldigen.`,
        miss(0, [rd(w * n, 6), cm * n], c, 1e-9),
      ),
      trap(
        'verkeerd-omgerekend',
        `Kijk nog eens naar het omrekenen. Een ${NAAM[j]} is ${macht(CM - j)} centimeter.`,
        miss(
          0,
          [-3, -2, -1, 1, 2, 3].map((k) => tien(c, k)),
          c,
          1e-9,
        ),
      ),
    ].filter(Boolean),
    v: () => near((w * MM[EENHEID[j]]) / (c * MM.cm) / n, 1),
  };
}

const s435schaal = () => pick([naarWerkelijkheid, naarModel])(situatie());

function s436bepalen() {
  const s = situatie(),
    { n, c, w, j } = s,
    cm = naar(w, j, CM);
  return {
    q: TM([s.kaal, s.klein, s.dat ?? s.groot, s.schaal].filter(Boolean).join(' ')),
    fields: [F('Schaal 1 :', n)],
    hint: `Maak eerst de eenheden gelijk: reken de werkelijke lengte om naar centimeter. Bereken daarna hoeveel centimeter in werkelijkheid hoort bij 1 cm ${s.plek}.`,
    steps: [
      omrekenen(w, j, CM),
      `${maat(c, CM)} ${s.plek} is ${maat(cm, CM)} in werkelijkheid.`,
      `1 cm ${s.plek} is ${g(cm)} : ${g(c)} = ${maat(n, CM)} in werkelijkheid.`,
      `De schaal is 1 : ${g(n)}.`,
    ].map(HM),
    traps: [
      trap(
        'eenheden-niet-gelijk',
        `Maak eerst de eenheden gelijk: reken de ${NAAM[j]}s om naar centimeter. Daarna deel je.`,
        miss(0, [w / c], n, 0.0051),
        miss(0, [w / c], n, 1e-9),
      ),
      trap(
        'verhouding-omgedraaid',
        `Je hebt andersom gedeeld. Bereken hoeveel centimeter in werkelijkheid hoort bij 1 cm ${s.plek}: deel de werkelijke lengte door de lengte ${s.plek}.`,
        miss(0, [c / w], n, 0.0051),
        miss(0, [c / cm], n, 1e-9),
      ),
      trap(
        'verkeerd-omgerekend',
        `Kijk nog eens naar het omrekenen. Een ${NAAM[j]} is ${macht(CM - j)} centimeter.`,
        miss(
          0,
          [-3, -2, -1, 1, 2, 3].map((k) => tien(n, k)),
          n,
          1e-9,
        ),
      ),
    ].filter(Boolean),
    // Controle: vergroot het model n keer, dan krijg je de werkelijke maat, in millimeters.
    v: () => Number.isInteger(n) && near(rd(c * MM.cm * n, 3), rd(w * MM[EENHEID[j]], 3), 1e-6),
  };
}

// Een alinea met de eenheid meter: met een span ervoor toont de uitleg hem als HTML.
const PM = (s) => `<span></span>${TM(s)}`;

export default {
  slug: 'lengtes-en-eenheden',
  title: 'Lengtes en eenheden',
  intro:
    'Een lengte meet je in kilometer, meter, centimeter of een andere eenheid. Hier reken je lengtes om van de ene eenheid naar de andere, en tel je lengtes met verschillende eenheden op. Ook reken je met de schaal van een model of een kaart.',
  description:
    'Lengtematen omrekenen van km tot mm, lengtes met verschillende eenheden optellen en rekenen met schaal. Gratis oefenen met uitleg en hints.',
  videos: {},
  skills: [
    [433, 'Lengtes omrekenen', s433omrekenen],
    [434, 'Lengtes optellen en aftrekken', s434samen],
    [435, 'Rekenen met schaal', s435schaal],
    [436, 'De schaal bepalen', s436bepalen],
  ],
  learn: [
    {
      t: 'Lengtes omrekenen',
      p: [
        'Lengte is een grootheid: iets wat je kunt meten. Een eenheid is de maat waarin je meet, zoals meter of centimeter.',
        PM(
          'Zet de eenheden van lengte op een rij, van groot naar klein: km, hm, dam, m, dm, cm, mm.',
        ),
        'Elke stap naar rechts is × 10. Elke stap naar links is : 10. Bij twee stappen is het dus 100, en bij drie stappen 1000.',
      ],
      ex: {
        q: TM('Hoeveel m is 4,7 km?'),
        steps: [
          'Van km naar m is 3 stappen naar rechts. Je vermenigvuldigt dus met 1000.',
          '4,7 km = 4,7 * 1000 m = 4700 m',
        ].map(HM),
      },
      ex2: {
        q: TM('Hoeveel m is 86 cm?'),
        steps: [
          'Van cm naar m is 2 stappen naar links. Je deelt dus door 100.',
          '86 cm = 86 : 100 m = 0,86 m',
        ].map(HM),
      },
      watch:
        'Kijk of je antwoord kan kloppen. In een kleinere eenheid wordt het getal groter, en in een grotere eenheid wordt het getal kleiner.',
    },
    {
      t: 'Lengtes optellen en aftrekken',
      p: [
        'Je kunt lengtes pas optellen of aftrekken als ze dezelfde eenheid hebben. Reken ze dus eerst om.',
        'Kijk daarna in welke eenheid het antwoord moet. Soms moet je op het eind nog een keer omrekenen.',
      ],
      ex: {
        q: TM('Bereken 1,9 m + 7 dm + 24 cm. Geef je antwoord in m.'),
        steps: [
          '1,9 m + 7 dm + 24 cm = 190 cm + 70 cm + 24 cm = 284 cm',
          '284 cm = 284 : 100 m = 2,84 m',
        ].map(HM),
      },
      watch: 'Tel nooit getallen met verschillende eenheden bij elkaar op.',
    },
    {
      t: 'Rekenen met schaal',
      p: [
        'Een model of een kaart is een verkleining. De {{=schaal-model|schaal}} zegt hoeveel keer zo klein. Bij schaal 1 : 30 is 1 cm in het model 30 cm in werkelijkheid.',
        'Van het model naar de werkelijkheid vermenigvuldig je. Van de werkelijkheid naar het model deel je.',
      ],
      ex: {
        q: TM(
          `Een kaart heeft schaal 1 : ${g(40000)}. Een kanaal is op de kaart 5,5 cm lang. Hoeveel km is dat in werkelijkheid?`,
        ),
        steps: [
          `1 cm op de kaart is ${g(40000)} cm in werkelijkheid.`,
          `5,5 cm op de kaart is 5,5 * ${g(40000)} = ${g(220000)} cm in werkelijkheid.`,
          omrekenen(220000, CM, KM),
        ].map(HM),
      },
      ex2: {
        q: TM(
          'Van een molen is een model gemaakt op schaal 1 : 60. De echte molen is 27 m hoog. Hoeveel cm hoog is het model?',
        ),
        steps: [
          omrekenen(27, M, CM),
          '2700 cm in werkelijkheid is 2700 : 60 = 45 cm in het model.',
        ].map(HM),
      },
      watch:
        'Vergeet de eenheid niet. Na het vermenigvuldigen met de schaal heb je nog centimeters.',
    },
    {
      t: 'De schaal bepalen',
      p: [
        'Weet je een lengte in het model en in werkelijkheid, dan kun je de schaal bepalen. Maak eerst de eenheden gelijk.',
        'Bereken daarna hoeveel centimeter in werkelijkheid hoort bij 1 cm in het model.',
      ],
      ex: {
        q: TM(
          'Het model van een vrachtwagen is 32 cm lang. De echte vrachtwagen is 9,6 m lang. Op welke schaal is het model gemaakt?',
        ),
        steps: [
          omrekenen(9.6, M, CM),
          '1 cm in het model is 960 : 32 = 30 cm in werkelijkheid.',
          'De schaal is 1 : 30.',
        ].map(HM),
      },
      watch: 'Deel de werkelijke lengte door de lengte in het model, en niet andersom.',
    },
  ],
};
