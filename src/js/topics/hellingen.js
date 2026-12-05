// Onderwerp: Hellingen. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
// Hoe steil een helling is: het hellingsgetal (verticale verplaatsing gedeeld door de horizontale
// verplaatsing) en het hellingspercentage (het hellingsgetal × 100). Zoals in de methode: eerst een
// schets met de twee verplaatsingen, een percentage eerst omzetten naar een hellingsgetal (14% is 0,14)
// en een verplaatsing met de verhoudingstabel hellingsgetal | verticaal boven 1 | horizontaal.
// Tussenwaarden rond je niet af. Getallen met een komma.
import { geo } from '../figures.js';
import { ri, pick, coin, until, near, rd, isNice, d, ap } from '../math.js';
import { H, F, RF, needRound, MC, miss, trap, group } from './shared.js';
import { T, vt } from '../typeset.js';

// Een getal met een komma, en vanaf 10 000 een spatie per drie cijfers.
const g = (x) => group(d(x));
// Een tussenwaarde rond je niet af: 0,0533... en verder rekenen.
const tus = (x) =>
  isNice(x, 4) ? `= ${g(x)}` : `= ${(Math.trunc(x * 1e4) / 1e4).toFixed(4).replace('.', ',')}...`;
// "ongeveer" bij een afgerond antwoord.
const ong = (x, n) => (isNice(x, n) ? '' : 'ongeveer ');
// Hoeveel een afgerond antwoord van het precieze antwoord mag schelen.
const half = (n) => 0.5 * 10 ** -n;
// Een valkuil voor het eerste veld, dat je afrondt op n decimalen: de leerling vult een getal uit ws
// in dat je met een bekende fout krijgt, ook als hij dat zelf zo afrondt. Een fout getal dat afgerond
// bijna 0 wordt, telt alleen zoals het is of op twee decimalen.
function fout(ws, goed, n) {
  const fs = ws
    .map((w) => miss(0, [w], goed, Math.abs(w) > 4 * half(n) ? half(n) : 0.005, half(n)))
    .filter(Boolean);
  return fs.length ? (v) => fs.some((f) => f(v)) : null;
}

// Een helling als rechthoekige driehoek: de horizontale verplaatsing onder, de verticale verplaatsing
// aan de zijkant en de helling zelf schuin. hor, ver en schuin zijn de teksten bij de zijden (schuin
// mag leeg). k is het hellingsgetal. Een figuur bij een vraag is op schaal. Een schets in de uitwerking
// mag dat niet zijn: een heel vlakke of heel steile helling teken je daar wat steiler of vlakker,
// zodat je de verplaatsingen nog kunt lezen. links: de helling gaat naar links omhoog.
function hellingFig({ hor, ver, schuin = '', k, links = false, schets = false }) {
  const r = schets ? Math.min(Math.max(k, 0.15), 1.2) : k,
    pts = links ? { A: [1, 0], C: [0, 0], B: [0, r] } : { A: [0, 0], C: [1, 0], B: [1, r] },
    sides = [
      { a: 'A', b: 'C', t: hor },
      { a: 'C', b: 'B', t: ver },
      ...(schuin ? [{ a: 'A', b: 'B', t: schuin }] : []),
    ],
    opSchaal = !schets || near(r, k);
  return geo({
    pts,
    segs: ['AC', 'CB', 'AB'],
    rights: [{ at: 'C', p: 'A', q: 'B' }],
    sides,
    hide: 'ABC',
    // De punten hebben geen zichtbare naam, dus de figuur beschrijft de zijden zelf.
    desc:
      `${schets ? 'Schets van een helling' : 'Een helling'} als rechthoekige driehoek, ${links ? 'naar links' : 'naar rechts'} omhoog. ` +
      `De horizontale verplaatsing ligt onder en is ${hor}. De verticale verplaatsing staat rechtop en is ${ver}.` +
      (schuin ? ` Langs de helling gemeten is de lengte ${schuin}.` : '') +
      (opSchaal ? '' : ' De schets is niet op schaal.'),
    w: 300,
    maxH: 190,
    // Ruimte opzij voor een maat als 61,5 m naast de verticale zijde.
    pad: 54,
  });
}
// De schets als eerste stap van een uitwerking.
const schetsStap = (opts) =>
  H(
    `${T('Maak eerst een schets met de twee verplaatsingen.')}<br>${hellingFig({ ...opts, schets: true })}`,
  );

const FORMULE = 'hellingsgetal = {verticale verplaatsing/horizontale verplaatsing}';

const OMGEDRAAID =
  'Je hebt de horizontale verplaatsing gedeeld door de verticale. Het hellingsgetal is de verticale verplaatsing gedeeld door de horizontale verplaatsing.';
const procentNiet = (p) =>
  `Je hebt met ${d(p)} gerekend. Zet het hellingspercentage eerst om naar een hellingsgetal: ${d(p)}% hoort bij ${d(p / 100)}.`;
const KEER_TABEL =
  'Zet het hellingsgetal boven 1 in de verhoudingstabel, en de verticale verplaatsing boven de horizontale. De verticale verplaatsing is dan hellingsgetal × horizontale verplaatsing.';
const DEEL_TABEL =
  'Zet het hellingsgetal boven 1 in de verhoudingstabel, en de verticale verplaatsing boven de horizontale. De horizontale verplaatsing is dan verticale verplaatsing : hellingsgetal.';

// ---------- 289 Hellingsgetal berekenen ----------

// Rechthoekige driehoeken met hele zijden: horizontaal, verticaal en langs de helling.
const TRIPELS = [
  [4, 3, 5],
  [12, 5, 13],
  [15, 8, 17],
  [24, 7, 25],
  [21, 20, 29],
  [40, 9, 41],
  [35, 12, 37],
];
function s289hellingsgetal() {
  const metSchuin = coin(),
    links = coin(),
    cm = coin(),
    [u, woord] = cm ? ['cm', 'cm'] : ['m', 'meter'];
  let h, v, s;
  if (metSchuin) {
    const [a, b, c] = pick(TRIPELS),
      f = pick(cm ? [5, 10, 15, 20] : [0.5, 1, 1.5, 2, 3]);
    [h, v, s] = [a * f, b * f, c * f].map((x) => rd(x, 6));
  } else {
    [h, v] = until(
      () =>
        cm
          ? [ri(8, 40) * 10, ri(20, 150)]
          : [pick([4, 5, 6, 8, 10, 12, 15, 16, 20, 24, 25, 30]), rd(ri(10, 160) / 10, 1)],
      ([h, v]) => v / h >= 0.13 && v / h <= 1.3,
    );
  }
  const k = v / h,
    fields = [RF('hellingsgetal =', k, 2)];
  return {
    q: T(
      `In de figuur zie je een helling. Bereken het {{hellingsgetal|hellingsgetal}} van de helling.${needRound(fields)}`,
    ),
    fig: hellingFig({
      hor: `${d(h)} ${u}`,
      ver: `${d(v)} ${u}`,
      schuin: metSchuin ? `${d(s)} ${u}` : '',
      k,
      links,
    }),
    fields,
    hint: T(
      `Het hellingsgetal is de verticale verplaatsing gedeeld door de horizontale verplaatsing.${metSchuin ? ' De lengte langs de helling heb je niet nodig.' : ''}`,
    ),
    steps: [
      `De verticale verplaatsing is ${d(v)} ${woord} en de horizontale verplaatsing is ${d(h)} ${woord}.`,
      ...(metSchuin ? [`De lengte langs de helling, ${d(s)} ${woord}, heb je niet nodig.`] : []),
      `${FORMULE} = {${d(v)}/${d(h)}} ${ap(k, 2)}`,
    ],
    traps: [
      trap('hellingsgetal-omgedraaid', OMGEDRAAID, fout([h / v], k, 2)),
      trap(
        'percentage-in-plaats-van-getal',
        'Dit is het hellingspercentage. Het hellingsgetal is de verticale verplaatsing gedeeld door de horizontale, zonder × 100.',
        miss(0, [k * 100], k, 0.5, half(2)),
      ),
      metSchuin &&
        trap(
          'lengte-langs-de-helling',
          'Je hebt gedeeld door de lengte langs de helling. Deel de verticale verplaatsing door de horizontale verplaatsing.',
          fout([v / s, h / s], k, 2),
        ),
    ].filter(Boolean),
    // Terug: hellingsgetal × horizontaal is verticaal. Met de lengte langs de helling klopt Pythagoras.
    v: () => near(k * h, v, 1e-9) && (!metSchuin || near(h * h + v * v, s * s, 1e-6)),
  };
}

// ---------- 290 Hellingsgetal en hellingspercentage ----------

// Een hellingsgetal als percentage, en een percentage als hellingsgetal.
function omzetten() {
  const [k, p] = until(
    () => [
      coin() ? rd(ri(1, 60) * 0.005, 3) : rd(ri(6, 30) * 0.05, 2),
      coin() ? ri(2, 40) : rd(ri(3, 25) * 0.5 + pick([0, 10]), 1),
    ],
    ([k, p]) => !near(k * 100, p),
  );
  const pk = rd(k * 100, 6),
    kp = rd(p / 100, 6),
    fields = [
      { ...F(`hellingsgetal ${d(k)} is`, pk, '%'), label: `hellingsgetal ${d(k)} als percentage` },
      {
        ...F(`${d(p)}% is hellingsgetal`, kp),
        label: `hellingspercentage ${d(p)}% als hellingsgetal`,
        br: true,
      },
    ];
  return {
    q: T(
      `Schrijf het {{hellingsgetal|hellingsgetal}} ${d(k)} als {{hellingspercentage|hellingspercentage}}. Schrijf ook het hellingspercentage ${d(p)}% als hellingsgetal.`,
    ),
    fields,
    hint: 'Van een hellingsgetal naar een percentage vermenigvuldig je met 100. Terug deel je door 100.',
    steps: [
      `${d(k)} × 100% = ${d(pk)}%`,
      `${d(p)}% = {${d(p)}/100} = ${d(kp)}, dus het hellingsgetal is ${d(kp)}.`,
    ],
    traps: [
      trap(
        'keer-100-vergeten',
        'Je hebt het hellingsgetal overgeschreven. Vermenigvuldig het met 100 om er een percentage van te maken.',
        miss(0, [k], pk, 1e-6),
      ),
      trap(
        'procent-niet-omgezet',
        'Een hellingspercentage is nog geen hellingsgetal. Deel het percentage door 100.',
        miss(1, [p], kp, 1e-6),
      ),
      trap(
        'komma-verschoven',
        'Let op de komma. Van een hellingsgetal naar een percentage vermenigvuldig je met 100, en terug deel je door 100.',
        miss(0, [k * 10, k * 1000], pk, 1e-6),
        miss(1, [p / 10, p / 1000], kp, 1e-6),
      ),
    ].filter(Boolean),
    // Andersom: het percentage terug naar het getal, en het getal terug naar het percentage.
    v: () => near(pk / 100, k, 1e-9) && near(kp * 100, p, 1e-9),
  };
}
// Een hellingspercentage uit de twee verplaatsingen.
function uitVerplaatsingen() {
  const links = coin(),
    [h, v] = until(
      () => [ri(4, 40) * 5, rd(ri(2, 40) * 0.5, 1)],
      ([h, v]) => (v / h) * 100 >= 2 && (v / h) * 100 <= 40,
    );
  const k = v / h,
    p = k * 100,
    fields = [RF('hellingspercentage =', p, 1, '%')];
  return {
    q: T(
      `Bij een helling is de verticale verplaatsing ${d(v)} meter en de horizontale verplaatsing ${h} meter. Bereken het {{hellingspercentage|hellingspercentage}}.${needRound(fields)}`,
    ),
    fields,
    hint: 'Bereken eerst het hellingsgetal: de verticale verplaatsing gedeeld door de horizontale. Vermenigvuldig dat met 100%.',
    steps: [
      schetsStap({ hor: `${h} m`, ver: `${d(v)} m`, k, links }),
      `${FORMULE} = {${d(v)}/${h}} ${tus(k)}`,
      `hellingspercentage ${ap(p, 1)}%`,
    ],
    traps: [
      trap(
        'keer-100-vergeten',
        'Dit is het hellingsgetal. Vermenigvuldig het met 100 om het hellingspercentage te krijgen.',
        miss(0, [k], p, 0.005, half(1)),
      ),
      trap('hellingsgetal-omgedraaid', OMGEDRAAID, fout([(h / v) * 100, h / v], p, 1)),
    ].filter(Boolean),
    // Terug: het percentage van de horizontale verplaatsing is de verticale verplaatsing.
    v: () => near((p / 100) * h, v, 1e-9),
  };
}
function s290omzetten() {
  return coin() ? omzetten() : uitVerplaatsingen();
}

// ---------- 291 Verticale verplaatsing berekenen ----------

const PCT = [3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 18, 20, 25, 35, 40, 2.5, 4.5, 7.5, 12.5];
const GETAL = [0.04, 0.06, 0.075, 0.12, 0.15, 0.2, 0.25, 0.3, 0.45, 0.6, 0.8, 1.2];
// Een helling met een percentage (p) of een hellingsgetal (p is dan null).
function hellingKiezen() {
  if (coin()) {
    const p = pick(PCT);
    return { p, k: rd(p / 100, 6) };
  }
  return { p: null, k: pick(GETAL) };
}
const gegeven = ({ p, k }) =>
  p == null
    ? `een {{hellingsgetal|hellingsgetal}} van ${d(k)}`
    : `een {{hellingspercentage|hellingspercentage}} van ${d(p)}%`;
const omzetStap = ({ p, k }) => (p == null ? [] : [`${d(p)}% geeft hellingsgetal ${d(k)}`]);

function s291verticaal() {
  const helling = hellingKiezen(),
    { p, k } = helling,
    links = coin(),
    h = until(
      () => pick([ri(3, 40) * 5, ri(15, 99)]),
      (h) => k * h >= 0.5,
    ),
    v = rd(k * h, 6),
    fields = [RF('verticale verplaatsing =', v, 1, 'meter')];
  return {
    q: T(
      `Een helling heeft ${gegeven(helling)}. De horizontale verplaatsing is ${h} meter. Bereken de verticale verplaatsing.${needRound(fields)}`,
    ),
    fields,
    hint: T(
      `Maak een {{verhoudingstabel|verhoudingstabel}}: het hellingsgetal boven 1, en de verticale verplaatsing boven de horizontale.${p == null ? '' : ' Zet het percentage eerst om naar een hellingsgetal.'}`,
    ),
    steps: [
      schetsStap({ hor: `${h} m`, ver: 'x', k, links }),
      ...omzetStap(helling),
      H(vt([d(k), 'x'], ['1', String(h)]) + T(` geeft x = ${d(k)}*${h} ${ap(v, 1)}`)),
      `De verticale verplaatsing is ${ong(v, 1)}${d(rd(v, 1))} meter.`,
    ],
    traps: [
      p != null && trap('procent-niet-omgezet', procentNiet(p), fout([p * h], v, 1)),
      trap('gedeeld-in-plaats-van-vermenigvuldigd', KEER_TABEL, fout([h / k], v, 1)),
    ].filter(Boolean),
    // Terug: verticaal gedeeld door horizontaal is het hellingsgetal.
    v: () => near(v / h, k, 1e-9),
  };
}

// ---------- 292 Horizontale verplaatsing berekenen ----------

function s292horizontaal() {
  const helling = hellingKiezen(),
    { p, k } = helling,
    links = coin(),
    v = until(
      () => (coin() ? ri(1, 30) : rd(ri(5, 60) * 0.5, 1)),
      (v) => v / k >= 3 && v / k <= 2000,
    ),
    h = rd(v / k, 9),
    fields = [RF('horizontale verplaatsing =', h, 1, 'meter')];
  return {
    q: T(
      `Een helling heeft ${gegeven(helling)}. De verticale verplaatsing is ${d(v)} meter. Bereken de horizontale verplaatsing.${needRound(fields)}`,
    ),
    fields,
    hint: T(
      `Maak een {{verhoudingstabel|verhoudingstabel}}: het hellingsgetal boven 1, en de verticale verplaatsing boven de horizontale.${p == null ? '' : ' Zet het percentage eerst om naar een hellingsgetal.'}`,
    ),
    steps: [
      schetsStap({ hor: 'x', ver: `${d(v)} m`, k, links }),
      ...omzetStap(helling),
      H(vt([d(k), d(v)], ['1', 'x']) + T(` geeft x = {${d(v)}/${d(k)}} ${ap(h, 1)}`)),
      `De horizontale verplaatsing is ${ong(h, 1)}${g(rd(h, 1))} meter.`,
    ],
    traps: [
      p != null && trap('procent-niet-omgezet', procentNiet(p), fout([v / p], h, 1)),
      trap('vermenigvuldigd-in-plaats-van-gedeeld', DEEL_TABEL, fout([v * k, k / v], h, 1)),
    ].filter(Boolean),
    // Terug: hellingsgetal × horizontaal is verticaal.
    v: () => near(k * h, v, 1e-9),
  };
}

// ---------- 293 Welke helling is steiler ----------

// Eigen hellingen: [in een zin, aan het begin van een zin].
const PADEN = [
  ['het fietspad', 'Het fietspad'],
  ['de oprit', 'De oprit'],
  ['het wandelpad', 'Het wandelpad'],
  ['de loopplank', 'De loopplank'],
  ['de bergweg', 'De bergweg'],
  ['de skatehelling', 'De skatehelling'],
  ['de rolstoelhelling', 'De rolstoelhelling'],
  ['de dijkweg', 'De dijkweg'],
];
// Twee hellingen vergelijken. Bij 'procent' is de eerste steiler, maar wie 18% niet omzet, kiest de
// tweede. Bij 'omgedraaid' is de tweede steiler, maar wie horizontaal : verticaal neemt, kiest de
// eerste. Bij 'gelijk' zijn ze even steil.
function vergelijken() {
  const soort = pick(['procent', 'omgedraaid', 'gelijk']),
    A = pick(PADEN),
    B = until(
      () => pick(PADEN),
      (b) => b !== A,
    );
  let zinA, zinB, stapA, stapB, kA, kB, vh;
  if (soort === 'procent') {
    [kA, kB] = until(
      () => [rd(ri(24, 90) * 0.01, 2), rd(ri(5, 22) / 100, 2)],
      ([kA, kB]) => kB < kA - 0.04,
    );
    const pB = rd(kB * 100, 6);
    zinA = `${A[1]} heeft een {{hellingsgetal|hellingsgetal}} van ${d(kA)}.`;
    zinB = `${B[1]} heeft een {{hellingspercentage|hellingspercentage}} van ${d(pB)}%.`;
    stapA = `${A[1]}: hellingsgetal ${d(kA)}`;
    stapB = `${B[1]}: ${d(pB)}% geeft hellingsgetal ${d(kB)}`;
  } else {
    const [h, v] = until(
      () => [pick([20, 25, 40, 50, 80, 100, 125, 200]), ri(1, 15)],
      ([h, v]) => v / h <= 0.4 && v / h >= 0.02,
    );
    vh = [v, h];
    kA = v / h;
    kB =
      soort === 'gelijk'
        ? kA
        : until(
            () => rd(ri(2, 50) / 100, 2),
            (kB) => kB > kA + 0.005 && kB < 3 * kA + 0.02,
          );
    zinA = `${A[1]} gaat ${v} meter omhoog over een horizontale afstand van ${h} meter.`;
    stapA = `${A[1]}: ${FORMULE} = {${v}/${h}} = ${d(kA)}`;
    if (soort === 'gelijk') {
      const pB = rd(kB * 100, 6);
      zinB = `${B[1]} heeft een {{hellingspercentage|hellingspercentage}} van ${d(pB)}%.`;
      stapB = `${B[1]}: ${d(pB)}% geeft hellingsgetal ${d(kB)}`;
    } else {
      zinB = `${B[1]} heeft een {{hellingsgetal|hellingsgetal}} van ${d(kB)}.`;
      stapB = `${B[1]}: hellingsgetal ${d(kB)}`;
    }
  }
  const keuzes = [`${A[1]} is steiler.`, `${B[1]} is steiler.`, 'Ze zijn even steil.'],
    goed = soort === 'procent' ? 0 : soort === 'omgedraaid' ? 1 : 2,
    opts = [keuzes[goed], ...keuzes.filter((_, i) => i !== goed)],
    // De foute keuze die bij een bekende fout hoort.
    misKeuze = {
      procent: [1, 'procent-niet-omgezet'],
      omgedraaid: [0, 'hellingsgetal-omgedraaid'],
    }[soort],
    m = {
      'procent-niet-omgezet': `Vergelijk niet ${d(rd(kB * 100, 6))} met ${d(kA)}. Zet het hellingspercentage eerst om naar een hellingsgetal, en vergelijk dan twee hellingsgetallen.`,
      'hellingsgetal-omgedraaid': `${OMGEDRAAID} Vergelijk daarna de twee hellingsgetallen.`,
    };
  return {
    q: T(`${zinA} ${zinB} Welke helling is steiler?`),
    mc: MC(opts, 0),
    hint: 'Schrijf allebei de hellingen als hellingsgetal. Het grootste hellingsgetal hoort bij de steilste helling.',
    steps: [
      stapA,
      stapB,
      soort === 'gelijk'
        ? `De hellingsgetallen zijn gelijk, dus ze zijn even steil.`
        : soort === 'procent'
          ? `${d(kA)} > ${d(kB)}, dus ${A[0]} is steiler.`
          : `${d(kB)} > ${d(kA)}, dus ${B[0]} is steiler.`,
    ],
    traps: misKeuze
      ? [{ id: misKeuze[1], f: (w) => w[0] === keuzes[misKeuze[0]], m: m[misKeuze[1]] }]
      : [],
    // Zonder te delen: het hellingsgetal van de tweede helling maal de horizontale verplaatsing van
    // de eerste, tegenover de verticale verplaatsing van de eerste.
    v: () =>
      soort === 'procent'
        ? kA * 100 > kB * 100
        : soort === 'gelijk'
          ? near(kB * vh[1], vh[0], 1e-9)
          : kB * vh[1] > vh[0],
  };
}
// Wat een hellingspercentage betekent: geen hoek, en verticaal per 100 horizontaal.
function betekenis() {
  const p = pick([20, 30, 40, 50, 60, 70, 80]),
    [, naam] = pick(PADEN),
    goed = `Als je 100 meter horizontaal opschuift, ga je ${p} meter omhoog.`,
    hoek = `De helling maakt een hoek van ${p}° met de grond.`,
    deelVanRecht = `De helling maakt een hoek van ${d((p / 100) * 90)}° met de grond.`,
    om = `Als je ${p} meter horizontaal opschuift, ga je 100 meter omhoog.`,
    opts = [goed, hoek, deelVanRecht, om];
  const GEEN_HOEK =
    'Een hellingspercentage is geen hoek. Het zegt hoeveel meter je omhoog gaat als je 100 meter horizontaal opschuift.';
  return {
    q: T(`${naam} heeft een {{hellingspercentage|hellingspercentage}} van ${p}%. Welke zin klopt?`),
    mc: MC(opts, 0),
    hint: 'Zet het percentage om naar een hellingsgetal. Dat is de verticale verplaatsing gedeeld door de horizontale verplaatsing.',
    steps: [
      `${p}% geeft hellingsgetal ${d(p / 100)}`,
      `${FORMULE}, dus bij 100 meter horizontaal hoort ${d(p / 100)} × 100 = ${p} meter verticaal.`,
      'Een hellingspercentage is geen hoek. Bij 100% ga je even veel omhoog als opzij.',
    ],
    traps: [
      { id: 'percentage-als-hoek', f: (w) => w[0] === hoek || w[0] === deelVanRecht, m: GEEN_HOEK },
      { id: 'hellingsgetal-omgedraaid', f: (w) => w[0] === om, m: OMGEDRAAID },
    ],
    // Bepaal uit de tekst van elke zin of hij klopt: alleen een zin met "H meter horizontaal" en
    // "V meter omhoog" kan kloppen, en dan moet V : H gelijk zijn aan het percentage. Een zin over
    // een hoek klopt nooit. Precies één zin klopt, en dat is de gemarkeerde.
    v: () => {
      const klopt = (zin) => {
        const m = /(\d+) meter horizontaal opschuift, ga je (\d+) meter omhoog/.exec(zin);
        return m !== null && near(Number(m[2]) / Number(m[1]), p / 100, 1e-9);
      };
      const juist = opts.filter(klopt);
      return juist.length === 1 && juist[0] === opts[0];
    },
  };
}
function s293steiler() {
  return ri(0, 2) < 2 ? vergelijken() : betekenis();
}

// ---------- 294 Hellingen in situaties ----------

// Lengtes in meter, en hoe je ze schrijft: in de tekst (voor T) en bij de figuur.
const IN_METER = { mm: 0.001, cm: 0.01, m: 1, km: 1000 };
const WOORD = { mm: 'mm', cm: 'cm', m: 'meter', km: 'km' };

// Eigen situaties. soort zegt wat je zoekt: het hellingsgetal ('getal'), het hellingspercentage
// ('pct'), de verticale ('vert') of de horizontale verplaatsing ('hor'). uV en uH zijn de eenheden
// van de verplaatsingen in de tekst, uA de eenheid van het antwoord, n waarop je afrondt. maak
// geeft de getallen: V en H, of p met H (vert) of V (hor). q is de tekst, zin de antwoordzin.
const SITUATIES = [
  {
    soort: 'pct',
    uV: 'cm',
    uH: 'cm',
    n: 0,
    maak: () => ({ V: ri(25, 90), H: ri(12, 30) * 10 }),
    klopt: ({ V, H }) => V / H >= 0.1 && V / H <= 0.75,
    q: ({ V, H }) =>
      `Op een skatebaan staat een schans van ${V} cm hoog. Horizontaal gemeten is de schans ${H} cm lang. Bereken het hellingspercentage van de schans.`,
    zin: (a) => `Het hellingspercentage van de schans is ${a}%.`,
  },
  {
    soort: 'pct',
    uV: 'cm',
    uH: 'cm',
    n: 0,
    maak: () => ({ V: ri(14, 20), H: ri(26, 40) }),
    q: ({ V, H }) =>
      `In een tuin loopt een trap tegen een talud op. Elke tree is ${V} cm hoog en ${H} cm diep. Bereken het hellingspercentage van de trap.`,
    zin: (a) => `Het hellingspercentage van de trap is ${a}%.`,
  },
  {
    soort: 'pct',
    uV: 'mm',
    uH: 'm',
    n: 2,
    maak: () => ({ V: ri(10, 40), H: ri(4, 12) }),
    q: ({ V, H }) =>
      `Een dakgoot loopt een klein beetje af, zodat het regenwater naar de regenpijp stroomt. Over een horizontale afstand van ${H} meter zakt de goot ${V} mm. Bereken het hellingspercentage van de goot.`,
    zin: (a) => `Het hellingspercentage van de goot is ${a}%.`,
  },
  {
    soort: 'getal',
    uV: 'm',
    uH: 'm',
    n: 2,
    maak: () => ({ V: ri(3, 12), H: ri(30, 90) }),
    q: ({ V, H }) =>
      `In een speelbos hangt een tokkelbaan: een strakke kabel waaraan je naar beneden glijdt. Het eind van de kabel ligt ${V} meter lager dan het begin en horizontaal ${H} meter verder. Bereken het hellingsgetal van de kabel.`,
    zin: (a) => `Het hellingsgetal van de kabel is ${a}.`,
  },
  {
    soort: 'getal',
    uV: 'cm',
    uH: 'm',
    n: 3,
    maak: () => ({ V: ri(4, 12), H: rd(ri(16, 40) * 0.1, 1) }),
    q: ({ V, H }) =>
      `Het platte dak van een dakkapel loopt een beetje af. Over een horizontale afstand van ${d(H)} meter zakt het dak ${V} cm. Bereken het hellingsgetal van het dak.`,
    zin: (a) => `Het hellingsgetal van het dak is ${a}.`,
  },
  {
    soort: 'hor',
    uV: 'm',
    uH: 'm',
    n: 1,
    maak: () => ({ p: pick([10, 12, 14, 15, 16, 18, 20]), V: pick([2.5, 2.8, 3, 3.2, 3.6]) }),
    q: ({ p, V }) =>
      `De oprit van een parkeerkelder heeft een hellingspercentage van ${p}%. De vloer van de kelder ligt ${d(V)} meter lager dan de straat. Hoe lang is de oprit, horizontaal gemeten? Geef je antwoord in meter.`,
    zin: (a) => `De oprit is horizontaal ${a} meter lang.`,
  },
  {
    soort: 'hor',
    uV: 'cm',
    uH: 'm',
    n: 2,
    maak: () => ({ p: pick([8, 10, 12, 15, 20]), V: ri(10, 22) }),
    q: ({ p, V }) =>
      `Voor de deur van een huis is een opstap van ${V} cm hoog. Voor een kinderwagen leg je er een plank tegen als hellingbaan, met een hellingspercentage van ${p}%. Hoeveel meter is de horizontale verplaatsing van de plank?`,
    zin: (a) => `De horizontale verplaatsing van de plank is ${a} meter.`,
  },
  {
    soort: 'vert',
    uV: 'm',
    uH: 'm',
    n: 1,
    maak: () => ({ p: pick([2.5, 3, 3.5, 4, 4.5, 5]), H: ri(40, 120) }),
    q: ({ p, H }) =>
      `Een fietsbrug over een kanaal heeft aan elke kant een aanloop met een hellingspercentage van ${d(p)}%. Een aanloop is horizontaal ${H} meter lang. Hoeveel meter gaat de aanloop omhoog?`,
    zin: (a) => `De aanloop gaat ${a} meter omhoog.`,
  },
  {
    soort: 'vert',
    uV: 'm',
    uH: 'km',
    n: 0,
    maak: () => ({ p: ri(5, 12), H: pick([1.2, 1.5, 1.8, 2, 2.4, 2.5, 3, 3.5]) }),
    q: ({ p, H }) =>
      `Een weg in de bergen heeft een hellingspercentage van ${p}%. Een wielrenner fietst een stuk van die weg en schuift daarbij horizontaal ${d(H)} km op. Hoeveel meter stijgt hij?`,
    zin: (a) => `Hij stijgt ${a} meter.`,
  },
];

function s294situatie() {
  const c = pick(SITUATIES),
    links = coin(),
    x = until(c.maak, c.klopt || (() => true)),
    eV = IN_METER[c.uV],
    eH = IN_METER[c.uH];
  // Reken in één eenheid: die van het antwoord bij een verplaatsing, anders de kleinste.
  const uR = c.soort === 'vert' ? c.uV : c.soort === 'hor' ? c.uH : eV < eH ? c.uV : c.uH,
    eR = IN_METER[uR],
    om = c.uV !== c.uH,
    V = x.V,
    Hh = x.H;
  let k, ans, VR, HR;
  if (c.soort === 'getal' || c.soort === 'pct') {
    VR = rd((V * eV) / eR, 6);
    HR = rd((Hh * eH) / eR, 6);
    k = VR / HR;
    ans = rd(c.soort === 'pct' ? k * 100 : k, 9);
  } else if (c.soort === 'vert') {
    k = rd(x.p / 100, 6);
    HR = rd((Hh * eH) / eR, 6);
    ans = rd(k * HR, 9);
  } else {
    k = rd(x.p / 100, 6);
    VR = rd((V * eV) / eR, 6);
    ans = rd(VR / k, 9);
  }
  const n = c.n,
    tol = half(n),
    zoekt = {
      getal: 'hellingsgetal',
      pct: 'hellingspercentage',
      vert: 'verticale',
      hor: 'horizontale',
    }[c.soort],
    field =
      c.soort === 'getal'
        ? RF('hellingsgetal =', ans, n)
        : c.soort === 'pct'
          ? RF('hellingspercentage =', ans, n, '%')
          : RF(`${zoekt} verplaatsing =`, ans, n, WOORD[uR]),
    fields = [field],
    fig = {
      hor: c.soort === 'hor' ? 'x' : `${d(Hh)} ${c.uH}`,
      ver: c.soort === 'vert' ? 'x' : `${d(V)} ${c.uV}`,
      k,
      links,
    },
    // Omrekenen naar dezelfde eenheid.
    omStap = [];
  if (om && V != null && c.uV !== uR) omStap.push(`${d(V)} ${WOORD[c.uV]} = ${g(VR)} ${WOORD[uR]}`);
  if (om && Hh != null && c.uH !== uR)
    omStap.push(`${d(Hh)} ${WOORD[c.uH]} = ${g(HR)} ${WOORD[uR]}`);
  const steps = [schetsStap(fig)];
  if (omStap.length) steps.push(`Reken eerst om naar dezelfde eenheid: ${omStap.join(' en ')}.`);
  const a = `${ong(ans, n)}${g(rd(ans, n))}`;
  if (c.soort === 'getal') steps.push(`${FORMULE} = {${g(VR)}/${g(HR)}} ${ap(k, n)}`);
  else if (c.soort === 'pct')
    steps.push(`${FORMULE} = {${g(VR)}/${g(HR)}} ${tus(k)}`, `hellingspercentage ${ap(ans, n)}%`);
  else if (c.soort === 'vert')
    steps.push(
      `${d(x.p)}% geeft hellingsgetal ${d(k)}`,
      H(vt([d(k), 'x'], ['1', g(HR)]) + T(` geeft x = ${d(k)}*${g(HR)} ${ap(ans, n)}`)),
    );
  else
    steps.push(
      `${d(x.p)}% geeft hellingsgetal ${d(k)}`,
      H(vt([d(k), g(VR)], ['1', 'x']) + T(` geeft x = {${g(VR)}/${d(k)}} ${ap(ans, n)}`)),
    );
  steps.push(c.zin(a));

  // Wat je krijgt als je niet omrekent: de getallen uit de tekst, het antwoord in de eenheid van uR.
  const zonderOm =
    c.soort === 'getal'
      ? V / Hh
      : c.soort === 'pct'
        ? (V / Hh) * 100
        : c.soort === 'vert'
          ? k * Hh
          : V / k;
  const EENHEID = `Let op de eenheden. Reken de verplaatsingen eerst om naar dezelfde eenheid, en geef het antwoord in ${c.soort === 'getal' || c.soort === 'pct' ? 'de eenheid die de vraag noemt' : WOORD[uR]}.`;
  const traps = [
    om && trap('eenheid-niet-omgerekend', EENHEID, fout([zonderOm], ans, n)),
    (c.soort === 'getal' || c.soort === 'pct') &&
      trap(
        'hellingsgetal-omgedraaid',
        OMGEDRAAID,
        fout([c.soort === 'pct' ? (HR / VR) * 100 : HR / VR], ans, n),
      ),
    c.soort === 'pct' &&
      trap(
        'keer-100-vergeten',
        'Dit is het hellingsgetal. Vermenigvuldig het met 100 om het hellingspercentage te krijgen.',
        fout([k], ans, n),
      ),
    c.soort === 'getal' &&
      !(om && near(k * 100, zonderOm)) &&
      trap(
        'percentage-in-plaats-van-getal',
        'Dit is het hellingspercentage. Het hellingsgetal is de verticale verplaatsing gedeeld door de horizontale, zonder × 100.',
        fout([k * 100], ans, n),
      ),
    c.soort === 'vert' && trap('procent-niet-omgezet', procentNiet(x.p), fout([x.p * HR], ans, n)),
    c.soort === 'vert' &&
      trap('gedeeld-in-plaats-van-vermenigvuldigd', KEER_TABEL, fout([HR / k], ans, n)),
    c.soort === 'hor' && trap('procent-niet-omgezet', procentNiet(x.p), fout([VR / x.p], ans, n)),
    c.soort === 'hor' &&
      trap('vermenigvuldigd-in-plaats-van-gedeeld', DEEL_TABEL, fout([VR * k], ans, n)),
  ].filter(Boolean);

  return {
    q: T(`${c.q(x)}${needRound(fields)}`),
    fields,
    hint: T(
      c.soort === 'getal' || c.soort === 'pct'
        ? `Het hellingsgetal is de verticale verplaatsing gedeeld door de horizontale verplaatsing.${om ? ' Reken eerst om naar dezelfde eenheid.' : ''}`
        : `Zet het percentage om naar een hellingsgetal en maak een {{verhoudingstabel|verhoudingstabel}}: het hellingsgetal boven 1, en de verticale verplaatsing boven de horizontale.${om ? ' Reken eerst om naar dezelfde eenheid.' : ''}`,
    ),
    steps,
    traps,
    // Terug naar de gegevens in meter: verticaal gedeeld door horizontaal is het hellingsgetal.
    v: () => {
      const vm = c.soort === 'vert' ? ans * eR : V * eV,
        hm = c.soort === 'hor' ? ans * eR : Hh * eH,
        kk = c.soort === 'pct' ? ans / 100 : c.soort === 'getal' ? ans : x.p / 100;
      return near(vm / hm, kk, 1e-9);
    },
  };
}

export default {
  slug: 'hellingen',
  title: 'Hellingen',
  intro:
    'Hoe steil een helling is, zeg je met het hellingsgetal of het hellingspercentage. Hier bereken je die uit de verticale en de horizontale verplaatsing, en reken je met een verhoudingstabel een verplaatsing uit.',
  description:
    'Hellingen oefenen: het hellingsgetal en het hellingspercentage berekenen, en een verplaatsing met een verhoudingstabel. Havo 3, gratis met uitleg.',
  rek: 'simpel',
  videos: {},
  skills: [
    [289, 'Hellingsgetal berekenen', s289hellingsgetal],
    [290, 'Hellingsgetal en hellingspercentage', s290omzetten],
    [291, 'Verticale verplaatsing berekenen', s291verticaal],
    [292, 'Horizontale verplaatsing berekenen', s292horizontaal],
    [293, 'Welke helling is steiler', s293steiler],
    [294, 'Hellingen in situaties', s294situatie],
  ],
  learn: [
    {
      t: 'Het hellingsgetal',
      p: [
        'Hoe steil een helling is, zeg je met het {{=hellingsgetal|hellingsgetal}}. Maak eerst een schets met de twee {{=verplaatsing|verplaatsingen}}: hoeveel je omhoog gaat (de verticale verplaatsing) en hoeveel je opzij gaat (de horizontale verplaatsing).',
        FORMULE,
        'Hoe groter het hellingsgetal, hoe steiler de helling.',
      ],
      ex: {
        q:
          T('Een pad gaat 6 meter omhoog over een horizontale afstand van 40 meter.') +
          hellingFig({ hor: '40 m', ver: '6 m', k: 0.15, schets: true }),
        steps: [`${FORMULE} = {6/40} = 0,15`],
      },
      watch:
        'Deel de verticale verplaatsing door de horizontale, en niet andersom. De lengte langs de helling gebruik je niet.',
    },
    {
      t: 'Het hellingspercentage',
      p: [
        'Het {{=hellingspercentage|hellingspercentage}} is het hellingsgetal als percentage: je vermenigvuldigt met 100. Bij een hellingsgetal van 0,15 hoort 15%. Terug deel je door 100: bij 14% hoort het hellingsgetal 0,14.',
        'Een hellingspercentage is geen hoek. Bij 100% ga je even veel omhoog als opzij.',
      ],
      ex: {
        q: T(
          'Een weg gaat 4 meter omhoog over een horizontale afstand van 75 meter. Bereken het hellingspercentage. Rond af op 1 decimaal.',
        ),
        steps: [`${FORMULE} = {4/75} = 0,0533...`, 'hellingspercentage ≈ 5,3%'],
      },
      watch: 'Rond het hellingsgetal niet af voordat je met 100 vermenigvuldigt.',
    },
    {
      t: 'Een verplaatsing berekenen',
      p: [
        'Ken je het hellingsgetal en een van de twee verplaatsingen, dan gebruik je een {{verhoudingstabel|verhoudingstabel}}. Zet het hellingsgetal boven 1, en de verticale verplaatsing boven de horizontale:',
        vt(['hellingsgetal', 'verticaal'], ['1', 'horizontaal']),
        'Is een hellingspercentage gegeven, zet dat dan eerst om naar een hellingsgetal.',
      ],
      ex: {
        q: T(
          'Een helling heeft een hellingspercentage van 8%. De horizontale verplaatsing is 250 meter. Bereken de verticale verplaatsing.',
        ),
        steps: [
          '8% geeft hellingsgetal 0,08',
          H(vt(['0,08', 'x'], ['1', '250']) + T(' geeft x = 0,08*250 = 20')),
          'De verticale verplaatsing is 20 meter.',
        ],
      },
      ex2: {
        q: T(
          'Een helling heeft een hellingsgetal van 0,15. De verticale verplaatsing is 6 meter. Bereken de horizontale verplaatsing.',
        ),
        steps: [
          H(vt(['0,15', '6'], ['1', 'x']) + T(' geeft x = {6/0,15} = 40')),
          'De horizontale verplaatsing is 40 meter.',
        ],
      },
      watch:
        'Reken met 0,08 en niet met 8. Zoek je de horizontale verplaatsing, dan deel je door het hellingsgetal.',
    },
  ],
};
