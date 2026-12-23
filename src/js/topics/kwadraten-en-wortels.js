// Onderwerp: Kwadraten en wortels (#436). Een kwadraat uitrekenen, ook van een kommagetal, een breuk
// en een gemengd getal; het verschil tussen −a² en (−a)²; de rekenvolgorde met kwadraten; wortels
// uitrekenen en ermee rekenen; en terugrekenen: welke getallen hebben dit kwadraat, ook in een
// rekenketting. Wortels herleiden, zoals √12 = 2√3, staat in Wortels herleiden. Vraaggeneratoren
// staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
import { ri, pick, coin, nz, near, until, gcd, Q, qv, d, fr } from '../math.js';
import { F, H, MC } from './shared.js';
import { geo } from '../figures.js';
import { T, wortel } from '../typeset.js';
import { reken, regelsKloppen, valkuilen } from '../kwadraatrekenen.js';

// ---------------------------------------------------------------------------------------------------
// Tekst, meldingen en narekenen

// T, maar met √[...] voor een wortel over meer dan één getal, zoals √[16 + 9] of √[{9/16}]: de streep
// staat dan over alles wat eronder hoort. Een schermlezer hoort dan ook waar de wortel ophoudt. Een
// wortel van één getal, zoals √49, kan T zelf.
const TW = (s) =>
  String(s)
    .split(/(√\[[^\]]*\])/)
    .map((p) =>
      p.startsWith('√[')
        ? wortel(`${T(p.slice(2, -1))}<span class="sr"> einde wortel</span>`)
        : T(p),
    )
    .join('');

// Een melding na een valkuil is gewone tekst: met ², ·, een echt minteken en een breuk als 3/4. Het
// wortelteken zet het scherm zelf om (wortelsIn in typeset.js).
const gewoon = (s) =>
  String(s)
    .replace(/\{(\d+) (\d+)\/(\d+)\}/g, '$1 $2/$3')
    .replace(/[{}]/g, '')
    .replace(/\^2/g, '²')
    .replace(/\*/g, '·')
    .replace(/-/g, '−');

// De ontleder reken, die een opgave als tekst narekent, regelsKloppen en de valkuilen bij
// getallenvelden staan in kwadraatrekenen.js: Kwadratische formules en Parabolen tekenen en aflezen
// gebruiken ze ook.

// Een veld voor een kwadraat of wortel. Is het antwoord een breuk uit Q, dan moet je die als breuk
// typen: anders is ook een afgerond kommagetal goed.
const veld = (label, x) =>
  typeof x === 'object' ? { ...F(label, x), vorm: 'vereenvoudigd' } : F(label, x);

// Het kwadraat van x als tekst voor T: 5^2 en 1,3^2, of met haakjes (-4)^2 en ({2/3})^2. x mag een
// breuk uit Q zijn.
function kwT(x) {
  const s = typeof x === 'object' ? fr(x) : d(x);
  return /^\d+(,\d+)?$/.test(s) ? `${s}^2` : `(${s})^2`;
}
const getalT = (x) => (typeof x === 'object' ? fr(x) : d(x));

const M_KEER_TWEE = 'Een kwadraat is een getal keer zichzelf: 6² = 6 · 6 = 36, en niet 6 · 2 = 12.';
const mMin = (a) =>
  gewoon(
    `Staan er geen haakjes om de min, dan hoort de min niet bij het kwadraat: -${a}^2 = -(${a} * ${a}) = -${a * a}.`,
  );
const mNeg = (a) =>
  gewoon(
    `Een negatief getal in het kwadraat is positief: (-${a})^2 = -${a} * -${a} = ${a * a}. Min keer min is plus.`,
  );

// ---------------------------------------------------------------------------------------------------
// 391 Een kwadraat berekenen: een heel getal, een kommagetal, een breuk of een gemengd getal.

const GEHEEL = [...Array.from({ length: 24 }, (_, i) => i + 2), 30, 40, 50, 60, 70, 80, 90];
// Kommagetallen zonder de komma: 1 decimaal (0,1 tot 3,9) of 2 decimalen (0,01 tot 0,15).
const KOMMA1 = Array.from({ length: 39 }, (_, i) => i + 1).filter((k) => k % 10);
const KOMMA2 = Array.from({ length: 15 }, (_, i) => i + 1).filter((k) => k % 10);
// Echte breuken p/q die niet te vereenvoudigen zijn, met een noemer tot 7.
const BREUKEN = [];
for (let q = 2; q <= 7; q++) for (let p = 1; p < q; p++) if (gcd(p, q) === 1) BREUKEN.push([p, q]);

function s391kwadraat() {
  const soort = pick(['geheel', 'komma', 'breuk', 'gemengd']);
  let expr, ans, uitleg, rijen, fouten, hint;
  if (soort === 'geheel') {
    const a = pick(GEHEEL);
    expr = `${a}^2`;
    ans = a * a;
    uitleg = [];
    rijen = [`${a}^2 = ${a} * ${a} = ${ans}`];
    fouten = [{ id: 'kwadraat-keer-twee', w: [[0, 2 * a]], m: M_KEER_TWEE }];
    hint = 'Een {{kwadraat|kwadraat}} is een getal keer zichzelf: 25^2 = 25 * 25.';
  } else if (soort === 'komma') {
    const n = pick([1, 2]),
      k = pick(n === 1 ? KOMMA1 : KOMMA2),
      a = k / 10 ** n,
      A = d(a);
    ans = (k * k) / 10 ** (2 * n);
    expr = `${A}^2`;
    uitleg = [
      `Reken eerst zonder komma: ${k} * ${k} = ${k * k}.`,
      `${A} heeft ${n === 1 ? '1 decimaal' : '2 decimalen'}, dus ${A}^2 heeft er ${n} + ${n} = ${2 * n}.`,
    ];
    rijen = [`${A}^2 = ${A} * ${A} = ${d(ans)}`];
    fouten = [
      {
        id: 'komma-verkeerd',
        w: [[0, (k * k) / 10 ** n]],
        m: gewoon(
          `Tel de decimalen. ${A} heeft er ${n}, dus ${A} * ${A} heeft er ${n} + ${n} = ${2 * n}.`,
        ),
      },
      { id: 'kwadraat-keer-twee', w: [[0, 2 * a]], m: M_KEER_TWEE },
    ];
    hint =
      'Een {{kwadraat|kwadraat}} is een getal keer zichzelf. Reken eerst zonder komma. Tel daarna de decimalen: het kwadraat heeft er twee keer zoveel.';
  } else if (soort === 'breuk') {
    const [p, q] = pick(BREUKEN),
      b = `{${p}/${q}}`;
    expr = `(${b})^2`;
    ans = Q(p * p, q * q);
    uitleg = [];
    rijen = [`(${b})^2 = ${b} * ${b} = {${p * p}/${q * q}}`];
    fouten = [
      {
        id: 'teller-en-noemer',
        w: [
          [0, (p * p) / q],
          [0, p / (q * q)],
        ],
        m: 'Bij het kwadraat van een breuk kwadrateer je de teller én de noemer.',
      },
      { id: 'kwadraat-keer-twee', w: [[0, (2 * p) / q]], m: M_KEER_TWEE },
    ];
    hint =
      'Een {{kwadraat|kwadraat}} is een getal keer zichzelf. Bij een breuk kwadrateer je de teller en de noemer.';
  } else {
    const w = ri(1, 3),
      [p, q] = pick(BREUKEN.filter(([, n]) => n <= 5)),
      N = w * q + p,
      b = `{${N}/${q}}`;
    expr = `({${w} ${p}/${q}})^2`;
    ans = Q(N * N, q * q);
    uitleg = [`Schrijf het gemengde getal eerst als een breuk: {${w} ${p}/${q}} = ${b}.`];
    rijen = [`${expr} = (${b})^2 = ${b} * ${b} = {${N * N}/${q * q}} = ${fr(ans)}`];
    fouten = [
      {
        id: 'helen-apart',
        w: [[0, w * w + (p * p) / (q * q)]],
        m: gewoon(
          `Schrijf het gemengde getal eerst als een breuk: {${w} ${p}/${q}} = ${b}. Je mag de helen en de breuk niet apart kwadrateren.`,
        ),
      },
      {
        id: 'teller-en-noemer',
        w: [
          [0, (N * N) / q],
          [0, N / (q * q)],
        ],
        m: 'Bij het kwadraat van een breuk kwadrateer je de teller én de noemer.',
      },
      { id: 'kwadraat-keer-twee', w: [[0, (2 * N) / q]], m: M_KEER_TWEE },
    ];
    hint = 'Schrijf het gemengde getal eerst als een breuk. Kwadrateer dan de teller en de noemer.';
  }
  return {
    q: T(`Bereken ${expr}.`),
    fields: [veld(`${expr} =`, ans)],
    hint: T(hint),
    steps: [...uitleg, ...rijen],
    traps: valkuilen([qv(ans)], fouten),
    v: () => near(reken(expr), qv(ans), 1e-9) && regelsKloppen(rijen, qv(ans)),
  };
}

// ---------------------------------------------------------------------------------------------------
// 392 Kwadraten met een min: −a² en (−a)² naast elkaar, het kwadraat van in woorden, en berekeningen
// zoals a − b², (a · −b)² en −(a − b)².

function minPaar() {
  const a = ri(2, 15),
    A = a * a,
    delen = [
      [`-${a}^2`, -A, `-${a}^2 = -(${a} * ${a}) = -${A}`],
      [`(-${a})^2`, A, `(-${a})^2 = -${a} * -${a} = ${A}`],
    ],
    [e, t] = coin() ? delen : [delen[1], delen[0]],
    min = e[1] < 0 ? 0 : 1,
    haak = 1 - min;
  return {
    q: T(`Bereken ${e[0]} en ${t[0]}.`),
    fields: [F(`${e[0]} =`, e[1]), { ...F(`${t[0]} =`, t[1]), br: true }],
    hint: T(
      'Staan er haakjes om het negatieve getal, dan kwadrateer je het hele getal: (-25)^2 = -25 * -25. Staan er geen haakjes, dan hoort de min niet bij het kwadraat: -25^2 = -(25 * 25).',
    ),
    steps: [e[2], t[2]],
    traps: valkuilen(
      [e[1], t[1]],
      [
        { id: 'min-in-kwadraat', w: [[min, A]], m: mMin(a) },
        { id: 'negatief-kwadraat-negatief', w: [[haak, -A]], m: mNeg(a) },
        {
          id: 'kwadraat-keer-twee',
          w: [
            [min, -2 * a],
            [haak, -2 * a],
            [haak, 2 * a],
          ],
          m: M_KEER_TWEE,
        },
      ],
    ),
    v: () =>
      [e, t].every(
        ([s, r, rij]) => Number.isInteger(r) && near(reken(s), r) && regelsKloppen([rij], r),
      ) && e[1] === -t[1],
  };
}

// Het kwadraat van in woorden. De leerling kiest de berekening en rekent hem uit. Elke foute keuze hoort
// bij een fout, met een eigen melding.
const M_HAAKJES_NEGATIEF =
  'Het kwadraat van een negatief getal schrijf je met haakjes om dat getal. Zonder haakjes hoort de min niet bij het kwadraat.';
// Elke vorm kiest alleen de getallen die hij gebruikt: a van 2 tot 9, b van 2 tot 30.
const metA = (vorm) => () => vorm(ri(2, 9));
const metAB = (vorm) => () => vorm(ri(2, 9), ri(2, 30));
const IN_WOORDEN = [
  metA((a) => ({
    zin: `Neem het kwadraat van -${a}.`,
    goed: `(-${a})^2`,
    rijen: [`(-${a})^2 = -${a} * -${a} = ${a * a}`],
    fout: [
      [`-${a}^2`, 'haakjes-vergeten', M_HAAKJES_NEGATIEF],
      [`-${a} * 2`, 'kwadraat-keer-twee', M_KEER_TWEE],
    ],
  })),
  metAB((a, b) => ({
    zin: `Trek het kwadraat van -${a} af van ${b}.`,
    goed: `${b} - (-${a})^2`,
    rijen: [`${b} - (-${a})^2 =`, `${b} - ${a * a} = ${b - a * a}`],
    fout: [
      [`${b} - -${a}^2`, 'haakjes-vergeten', M_HAAKJES_NEGATIEF],
      [
        `(-${a})^2 - ${b}`,
        'volgorde-omgedraaid',
        `Trek je iets af van ${b}, dan begint de berekening met ${b}.`,
      ],
    ],
  })),
  metAB((a, b) => ({
    zin: `Tel het kwadraat van -${a} op bij ${b}.`,
    goed: `${b} + (-${a})^2`,
    rijen: [`${b} + (-${a})^2 =`, `${b} + ${a * a} = ${b + a * a}`],
    fout: [
      [`${b} + -${a}^2`, 'haakjes-vergeten', M_HAAKJES_NEGATIEF],
      [
        `(${b} + -${a})^2`,
        'te-veel-in-kwadraat',
        'Alleen het negatieve getal kwadrateer je. Zet de haakjes alleen om dat getal.',
      ],
    ],
  })),
  // Het verschil van b en a + b is −a.
  metAB((a, b) => ({
    zin: `Neem het kwadraat van het verschil van ${b} en ${a + b}.`,
    goed: `(${b} - ${a + b})^2`,
    rijen: [`(${b} - ${a + b})^2 =`, `(-${a})^2 = ${a * a}`],
    fout: [
      [
        `${b} - ${a + b}^2`,
        'haakjes-vergeten',
        'Je neemt het kwadraat van het hele verschil. Zet het verschil tussen haakjes.',
      ],
      [
        `${b}^2 - ${a + b}^2`,
        'kwadraat-van-verschil-uitgesplitst',
        'Reken eerst het verschil uit, en kwadrateer dan de uitkomst. Je mag niet elk getal apart kwadrateren.',
      ],
    ],
  })),
];
function minWoorden() {
  // Kies de vorm vóór until, zodat een vorm die vaker wordt afgekeurd niet minder vaak komt.
  const maak = pick(IN_WOORDEN);
  const w = until(
    maak,
    // Elke foute berekening geeft een andere uitkomst dan de goede.
    (w) => w.fout.every(([s]) => !near(reken(s), reken(w.goed))),
  );
  const r = reken(w.goed),
    opties = [w.goed, ...w.fout.map(([s]) => s)].map(gewoon).sort();
  return {
    q: T(`${w.zin} Welke berekening hoort hierbij? Reken hem ook uit.`),
    fields: [
      { sel: opties, a: gewoon(w.goed), pre: 'De berekening is', label: 'De berekening' },
      { ...F('Uitkomst:', r), br: true },
    ],
    hint: T(
      'Het kwadraat van een negatief getal schrijf je met haakjes: het kwadraat van -25 is (-25)^2. Zonder haakjes hoort de min niet bij het kwadraat.',
    ),
    steps: [`De berekening is ${w.goed}.`, ...w.rijen],
    traps: valkuilen(
      [gewoon(w.goed), r],
      w.fout.map(([s, id, m]) => ({ id, kies: [0, gewoon(s)], w: [[1, reken(s)]], m: gewoon(m) })),
    ),
    v: () =>
      Number.isInteger(r) &&
      regelsKloppen(w.rijen, r) &&
      new Set(opties).size === opties.length &&
      w.fout.every(([s]) => !near(reken(s), r)),
  };
}

// Berekeningen met een negatief getal en een kwadraat. De fouten geven per vorm het getal dat je
// dan krijgt.
const COMBINATIES = [
  () => {
    const a = ri(2, 20),
      b = ri(2, 9),
      B = b * b;
    return {
      s: `${a} - ${b}^2`,
      r: a - B,
      rijen: [`${a} - ${b}^2 =`, `${a} - ${B} = ${a - B}`],
      fout: [
        [
          'kwadraat-niet-eerst',
          (a - b) ** 2,
          'Kwadrateren gaat voor aftrekken. Reken eerst het kwadraat uit, en trek het daarna af.',
        ],
        ['kwadraat-keer-twee', a - 2 * b, M_KEER_TWEE],
      ],
    };
  },
  () => {
    const a = ri(2, 12),
      b = ri(2, 40),
      A = a * a;
    return {
      s: `-${a}^2 + ${b}`,
      r: b - A,
      rijen: [`-${a}^2 + ${b} =`, `-${A} + ${b} = ${b - A}`],
      fout: [['min-in-kwadraat', A + b, mMin(a)]],
    };
  },
  () => {
    const a = ri(2, 30),
      b = ri(2, 9),
      B = b * b;
    return {
      s: `${a} - (-${b})^2`,
      r: a - B,
      rijen: [`${a} - (-${b})^2 =`, `${a} - ${B} = ${a - B}`],
      fout: [['negatief-kwadraat-negatief', a + B, mNeg(b)]],
    };
  },
  () => {
    const a = ri(2, 5),
      b = ri(2, 6),
      p = a * b;
    return {
      s: `(${a} * -${b})^2`,
      r: p * p,
      rijen: [`(${a} * -${b})^2 =`, `(-${p})^2 = ${p * p}`],
      fout: [
        ['negatief-kwadraat-negatief', -p * p, mNeg(p)],
        ['kwadraat-keer-twee', -2 * p, M_KEER_TWEE],
      ],
    };
  },
  () => {
    const b = ri(2, 6),
      m = ri(2, 9),
      a = m * b * b;
    return {
      s: `${a} : (-${b})^2`,
      r: m,
      rijen: [`${a} : (-${b})^2 =`, `${a} : ${b * b} = ${m}`],
      fout: [['negatief-kwadraat-negatief', -m, mNeg(b)]],
    };
  },
  () => {
    const a = ri(1, 12),
      e = ri(2, 9),
      b = a + e;
    return {
      s: `-(${a} - ${b})^2`,
      r: -e * e,
      rijen: [`-(${a} - ${b})^2 =`, `-(-${e})^2 = -${e * e}`],
      fout: [
        [
          'min-in-kwadraat',
          e * e,
          'De min vóór de haakjes hoort niet bij het kwadraat. Kwadrateer eerst wat tussen de haakjes staat, en zet de min er daarna voor.',
        ],
        [
          'kwadraat-van-verschil-uitgesplitst',
          b * b - a * a,
          'Reken eerst uit wat tussen de haakjes staat, en kwadrateer dan de uitkomst. Je mag niet elk getal apart kwadrateren.',
        ],
      ],
    };
  },
  () => {
    const a = ri(2, 9),
      b = ri(2, 9),
      [A, B] = [a * a, b * b];
    return {
      s: `-${a}^2 - ${b}^2`,
      r: -A - B,
      rijen: [`-${a}^2 - ${b}^2 =`, `-${A} - ${B} = ${-A - B}`],
      fout: [['min-in-kwadraat', A - B, mMin(a)]],
    };
  },
  () => {
    const a = ri(2, 9),
      b = ri(2, 9),
      [A, B] = [a * a, b * b];
    return {
      s: `(-${a})^2 - ${b}^2`,
      r: A - B,
      rijen: [`(-${a})^2 - ${b}^2 =`, `${A} - ${B} = ${A - B}`],
      fout: [['negatief-kwadraat-negatief', -A - B, mNeg(a)]],
    };
  },
];
function minCombinatie() {
  const c = pick(COMBINATIES)();
  return {
    q: T(`Bereken ${c.s}.`),
    fields: [F('Uitkomst:', c.r)],
    hint: T(
      'Gebruik de {{rekenvolgorde|rekenvolgorde}}: eerst binnen de haakjes, dan het kwadraat, dan keer en delen, en dan plus en min. Let op de haakjes: (-25)^2 = 625, maar -25^2 = -625.',
    ),
    steps: c.rijen,
    traps: valkuilen(
      [c.r],
      c.fout.map(([id, x, m]) => ({ id, w: [[0, x]], m })),
    ),
    v: () => Number.isInteger(c.r) && near(reken(c.s), c.r) && regelsKloppen(c.rijen, c.r),
  };
}

function s392min() {
  const soort = pick(['paar', 'woorden', 'combinatie']);
  if (soort === 'paar') return minPaar();
  return soort === 'woorden' ? minWoorden() : minCombinatie();
}

// ---------------------------------------------------------------------------------------------------
// 393 Rekenvolgorde met kwadraten. Een berekening is een boom: een getal, [bewerking, links, rechts]
// met '+', '-', '*' of ':', of ['^', x] voor het kwadraat van x. Alle getallen en tussenuitkomsten zijn
// hele getallen van 1 of meer, en elke deling gaat op.

const VOORRANG = { '+': 1, '-': 1, '*': 2, ':': 2, '^': 3 };
const doe = (op, a, b) => (op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b);
const isBoom = Array.isArray;
const KW = (x) => ['^', x];
// De waarde van de boom. Met uitsplitsen wordt (a + b)² een fout a² + b², en met keerTwee wordt een
// kwadraat een fout keer 2.
function waardeK(t, fout = {}) {
  if (!isBoom(t)) return t;
  if (t[0] === '^') {
    const x = t[1];
    if (fout.uitsplitsen && isBoom(x) && (x[0] === '+' || x[0] === '-'))
      return doe(x[0], waardeK(KW(x[1]), fout), waardeK(KW(x[2]), fout));
    const w = waardeK(x, fout);
    return fout.keerTwee ? 2 * w : w * w;
  }
  return doe(t[0], waardeK(t[1], fout), waardeK(t[2], fout));
}
// De boom als rij tekens. Een kwadraat is het teken '^' achter een getal of achter haakjes. Haakjes
// komen er alleen waar ze nodig zijn, zoals in de rekenvolgorde.
function tekensK(t, ouder = null, rechts = false) {
  if (!isBoom(t)) return [t];
  if (t[0] === '^') return [...(isBoom(t[1]) ? ['(', ...tekensK(t[1]), ')'] : [t[1]]), '^'];
  const [op, l, r] = t,
    binnen = [...tekensK(l, op), op, ...tekensK(r, op, true)],
    nodig =
      ouder && (VOORRANG[op] < VOORRANG[ouder] || (rechts && VOORRANG[op] === VOORRANG[ouder]));
  return nodig ? ['(', ...binnen, ')'] : binnen;
}
const tekstK = (ts) =>
  ts
    .map((x) => (typeof x === 'number' ? d(x) : x))
    .join(' ')
    .replace(/ \^/g, '^2')
    .replace(/\( /g, '(')
    .replace(/ \)/g, ')');
const getallenK = (t) =>
  !isBoom(t) ? [t] : t[0] === '^' ? getallenK(t[1]) : [...getallenK(t[1]), ...getallenK(t[2])];
const knopenK = (t) =>
  !isBoom(t) ? [] : t[0] === '^' ? [t, ...knopenK(t[1])] : [t, ...knopenK(t[1]), ...knopenK(t[2])];
// Haakjes om één getal vallen weg, ook voor een kwadraat: (3 + 4)^2 wordt 7^2.
function opruimen(ts) {
  for (let k = 0; k + 2 < ts.length; k++)
    if (ts[k] === '(' && typeof ts[k + 1] === 'number' && ts[k + 2] === ')')
      return opruimen([...ts.slice(0, k), ts[k + 1], ...ts.slice(k + 3)]);
  return ts;
}
// Eén stap van het werkschema: werk binnen de binnenste haakjes (de eerste die sluiten), en anders in de
// hele berekening. Daar eerst alle kwadraten tegelijk, dan de eerste keer of gedeeld door, en dan de
// eerste plus of min.
function stapK(ts) {
  const sluit = ts.indexOf(')'),
    open = sluit < 0 ? -1 : ts.lastIndexOf('(', sluit),
    lo = open + 1,
    hi = sluit < 0 ? ts.length : sluit;
  const kws = [];
  for (let k = lo + 1; k < hi; k++) if (ts[k] === '^') kws.push(k);
  if (kws.length)
    return opruimen(
      ts.flatMap((x, k) => (kws.includes(k) ? [] : kws.includes(k + 1) ? [x * x] : [x])),
    );
  const zoek = (ops) => {
    for (let k = lo; k < hi; k++) if (ops.includes(ts[k])) return k;
    return -1;
  };
  let i = zoek(['*', ':']);
  if (i < 0) i = zoek(['+', '-']);
  return opruimen([...ts.slice(0, i - 1), doe(ts[i], ts[i - 1], ts[i + 1]), ...ts.slice(i + 2)]);
}
const stappenK = (ts) => (ts.length > 1 ? [ts, ...stappenK(stapK(ts))] : [ts]);
// De uitwerking onder elkaar: elke regel is de hele berekening opnieuw. Elke regel eindigt op =, de
// laatste op = uitkomst.
function uitwerkingK(ts) {
  const rijen = stappenK(ts),
    k = rijen.length - 1;
  return rijen
    .slice(0, k)
    .map((r, i) => (i < k - 1 ? `${tekstK(r)} =` : `${tekstK(r)} = ${d(rijen[k][0])}`));
}
// Rekent tekens uit met een andere voorrang, voor de valkuilen. Het kwadraat werkt op wat ervoor staat,
// tot aan een bewerking met minder voorrang dan prec['^'].
function anders(ts, prec = VOORRANG) {
  let p = 0;
  const een = () => {
    const x = ts[p++];
    if (x !== '(') return x;
    const v = rij(0);
    p++;
    return v;
  };
  const verder = (l, min) => {
    const op = ts[p];
    if (p >= ts.length || op === ')' || !(prec[op] >= min)) return l;
    p++;
    return verder(op === '^' ? l * l : doe(op, l, rij(prec[op] + 1)), min);
  };
  const rij = (min) => verder(een(), min);
  return rij(0);
}
// De fouten uit het boek, met wat je dan uitrekent.
const FOUTEN_K = [
  {
    id: 'haakjes-genegeerd',
    w: (ts) => (ts.includes('(') ? [anders(ts.filter((x) => x !== '(' && x !== ')'))] : []),
    m: 'Wat tussen haakjes staat, reken je eerst uit. Staat er een kwadraat achter de haakjes, dan kwadrateer je de uitkomst van wat ertussen staat.',
  },
  {
    id: 'kwadraat-van-som-uitgesplitst',
    w: (ts, t) => [waardeK(t, { uitsplitsen: true })],
    m: 'Reken eerst uit wat tussen de haakjes staat, en kwadrateer daarna de uitkomst. Je mag niet elk getal apart kwadrateren.',
  },
  {
    id: 'kwadraat-niet-eerst',
    w: (ts) => [anders(ts, { ...VOORRANG, '^': 2 }), anders(ts, { ...VOORRANG, '^': 1 })],
    m: 'Kwadrateren gaat voor vermenigvuldigen, delen, optellen en aftrekken. Het kwadraat hoort alleen bij het getal of de haakjes er vlak voor.',
  },
  { id: 'kwadraat-keer-twee', w: (ts, t) => [waardeK(t, { keerTwee: true })], m: M_KEER_TWEE },
  {
    id: 'zonder-voorrang',
    w: (ts) => [anders(ts, { '+': 1, '-': 1, '*': 1, ':': 1, '^': 3 })],
    m: 'Je hebt van links naar rechts gerekend. Vermenigvuldigen en delen gaan voor optellen en aftrekken.',
  },
];
const heeftFout = (t) => {
  const ts = tekensK(t),
    r = waardeK(t);
  return FOUTEN_K.some((f) => f.w(ts, t).some((x) => Number.isFinite(x) && !near(x, r, 1e-9)));
};
// De valkuilen per veld: delen zijn de berekeningen van de velden, met hun tekens, boom en uitkomst.
const trapsK = (delen) =>
  valkuilen(
    delen.map((x) => x.r),
    FOUTEN_K.map(({ id, w, m }) => ({
      id,
      m,
      w: delen.flatMap(({ ts, t }, i) => w(ts, t).map((x) => [i, x])),
    })),
  );

const n = 'n';
const VORMEN_K = [
  ['*', n, KW(n)],
  ['*', KW(n), n],
  KW(['*', n, n]),
  ['+', KW(n), KW(n)],
  ['-', KW(n), KW(n)],
  KW(['+', n, n]),
  KW(['-', n, n]),
  ['+', n, ['*', n, KW(n)]],
  ['-', KW(n), ['*', n, n]],
  [':', KW(['+', n, n]), n],
  ['*', n, KW(['-', n, n])],
  ['-', ['*', n, KW(n)], KW(n)],
  ['+', KW(['-', n, n]), ['*', n, n]],
  [':', ['*', n, KW(n)], n],
  ['-', n, [':', KW(n), n]],
  [':', KW(n), KW(n)],
];
// Twee berekeningen met dezelfde getallen, zoals 3 · 5² en (3 · 5)².
const PAREN_K = [
  [['*', n, KW(n)], KW(['*', n, n])],
  [
    ['*', n, KW(n)],
    ['*', KW(n), n],
  ],
  [['+', KW(n), KW(n)], KW(['+', n, n])],
  [['-', KW(n), KW(n)], KW(['-', n, n])],
];
// Vult de vorm met getallen: onder een kwadraat van 2 tot 9, anders van 2 tot 15.
const vulK = (v, onder = false) =>
  v === 'n'
    ? ri(2, onder ? 9 : 15)
    : v[0] === '^'
      ? KW(vulK(v[1], true))
      : [v[0], vulK(v[1], onder), vulK(v[2], onder)];
function zetGetallen(vorm, xs) {
  let i = 0;
  const go = (v) =>
    v === 'n' ? xs[i++] : v[0] === '^' ? KW(go(v[1])) : [v[0], go(v[1]), go(v[2])];
  return go(vorm);
}
// Mooi: elke tussenuitkomst is een heel getal van 1 tot en met 1000.
const goedK = (t) =>
  knopenK(t).every((k) => {
    const w = waardeK(k);
    return Number.isInteger(w) && w >= 1 && w <= 1000;
  });

const HINT_K =
  'Gebruik de {{rekenvolgorde|rekenvolgorde}}: eerst binnen de haakjes, dan de kwadraten, dan keer en delen van links naar rechts, en dan plus en min van links naar rechts.';

function eenK() {
  const vorm = pick(VORMEN_K);
  const t = until(
    () => vulK(vorm),
    (t) => goedK(t) && heeftFout(t),
  );
  const ts = tekensK(t),
    s = tekstK(ts),
    r = waardeK(t),
    rijen = uitwerkingK(ts);
  return {
    q: T(`Bereken ${s}.`),
    fields: [F('Uitkomst:', r)],
    hint: T(HINT_K),
    steps: rijen,
    traps: trapsK([{ ts, t, r }]),
    v: () => near(reken(s), r, 1e-9) && regelsKloppen(rijen, r),
  };
}
function paarK() {
  const [va, vb] = pick(PAREN_K);
  const [a, b] = until(
    () => {
      const a = vulK(va);
      return [a, zetGetallen(vb, getallenK(a))];
    },
    ([a, b]) => goedK(a) && goedK(b) && waardeK(a) !== waardeK(b),
  );
  const delen = [a, b].map((t) => {
    const ts = tekensK(t);
    return { t, ts, s: tekstK(ts), r: waardeK(t), rijen: uitwerkingK(ts) };
  });
  return {
    q: T(
      `Bereken ${delen[0].s} en ${delen[1].s}. Let op: er staan dezelfde getallen in, maar de uitkomsten zijn verschillend.`,
    ),
    fields: [F(`${delen[0].s} =`, delen[0].r), { ...F(`${delen[1].s} =`, delen[1].r), br: true }],
    hint: T(HINT_K),
    steps: [...delen[0].rijen, ...delen[1].rijen],
    traps: trapsK(delen),
    v: () => delen.every(({ s, r, rijen }) => near(reken(s), r, 1e-9) && regelsKloppen(rijen, r)),
  };
}
const s393volgorde = () => (ri(0, 2) === 0 ? paarK() : eenK());

// ---------------------------------------------------------------------------------------------------
// 394 Wortels: een losse wortel, de som of het verschil, een wortel van een som, getal keer wortel, de
// rekenvolgorde met wortels, en de wortel van een breuk of een gemengd getal. Onder het wortelteken staat
// altijd een kwadraat, dus de uitkomst komt precies uit.

const LOS_HEEL = [...Array.from({ length: 21 }, (_, i) => i), 30, 40, 50, 60, 70, 80, 90];
const LOS_KOMMA = Array.from({ length: 19 }, (_, i) => i + 1).filter((k) => k % 10);
// Drie hele getallen met a² + b² = c².
const DRIETALLEN = [
  [3, 4, 5],
  [6, 8, 10],
  [5, 12, 13],
  [9, 12, 15],
  [8, 15, 17],
  [12, 16, 20],
  [7, 24, 25],
  [15, 20, 25],
  [10, 24, 26],
  [20, 21, 29],
  [12, 35, 37],
  [9, 40, 41],
];
// De wortel van een breuk: echte breuken p/q met een noemer tot 10.
const WORTEL_BREUKEN = [];
for (let q = 2; q <= 10; q++)
  for (let p = 1; p < q; p++) if (gcd(p, q) === 1) WORTEL_BREUKEN.push([p, q]);
// De wortel van een gemengd getal: P/q groter dan 1, met P²/q² kleiner dan 10.
const WORTEL_GEMENGD = [];
for (let q = 2; q <= 5; q++)
  for (let p = q + 1; p * p < 10 * q * q; p++) if (gcd(p, q) === 1) WORTEL_GEMENGD.push([p, q]);
const isKwadraat = (x) => x >= 0 && Number.isInteger(Math.sqrt(x));

const M_WORTEL_HELFT =
  'Een wortel is niet de helft van het getal. Zoek het getal dat in het kwadraat het getal onder het wortelteken geeft.';
const M_KEER =
  'Een getal vlak voor een wortel betekent keer: 3√16 = 3 · √16 = 3 · 4. Neem eerst de wortel, en vermenigvuldig dan.';
const M_VOORRANG_WORTEL =
  'Neem eerst de wortel. Daarna gaan keer en delen voor plus en min, net als in de rekenvolgorde.';

function s394wortel() {
  const soort = pick(['los', 'som', 'onder', 'keer', 'volgorde', 'breuk']);
  let expr, ans, rijen, want, fouten, hint;
  hint =
    'De {{wortel|wortel}} van een getal is het getal dat in het kwadraat dat getal geeft, en dat niet negatief is: √729 = 27, want 27^2 = 729.';
  if (soort === 'los') {
    // Bij een kommagetal is kk de wortel zonder komma: √1,69 = 1,3 en kk = 13.
    const komma = coin(),
      kk = komma ? pick(LOS_KOMMA) : pick(LOS_HEEL),
      k = komma ? kk / 10 : kk,
      N = komma ? (kk * kk) / 100 : kk * kk;
    expr = `√${d(N)}`;
    ans = k;
    rijen = [`√${d(N)} = ${d(k)}`];
    want = `${d(k)}^2 = ${d(N)}`;
    fouten = [
      { id: 'wortel-gedeeld-door-twee', w: [[0, N / 2]], m: M_WORTEL_HELFT },
      { id: 'wortel-negatief', w: [[0, -k]], m: 'Een wortel is nooit negatief.' },
      ...(komma
        ? [
            {
              id: 'komma-verkeerd',
              w: [[0, kk / 100]],
              m: gewoon(
                `Controleer met een kwadraat: ${d(kk / 100)}^2 = ${d((kk * kk) / 10000)}, en dat is niet ${d(N)}.`,
              ),
            },
          ]
        : []),
      {
        id: 'kwadraat-in-plaats-van-wortel',
        w: [[0, N * N]],
        m: 'Je hebt gekwadrateerd. Bij een wortel zoek je juist het getal dat in het kwadraat het getal onder het wortelteken geeft.',
      },
    ];
  } else if (soort === 'som') {
    const a = ri(1, 12),
      b = ri(1, 12),
      plus = coin(),
      [A, B] = [a * a, b * b],
      op = plus ? '+' : '-';
    expr = `√${A} ${op} √${B}`;
    ans = plus ? a + b : a - b;
    rijen = [`${expr} =`, `${a} ${op} ${b} = ${ans}`];
    fouten = [
      {
        id: 'wortel-van-som',
        w: isKwadraat(doe(op, A, B)) ? [[0, Math.sqrt(doe(op, A, B))]] : [],
        m: 'Neem eerst van elk getal apart de wortel, en reken daarna.',
      },
      { id: 'wortel-gedeeld-door-twee', w: [[0, doe(op, A / 2, B / 2)]], m: M_WORTEL_HELFT },
    ];
  } else if (soort === 'onder') {
    const [x, y, c] = pick(DRIETALLEN),
      [a, b] = coin() ? [x, y] : [y, x],
      plus = coin();
    if (plus) {
      expr = `√[${a * a} + ${b * b}]`;
      ans = c;
      rijen = [`${expr} =`, `√${c * c} = ${c}`];
      want = `${c}^2 = ${c * c}`;
    } else {
      expr = `√[${c * c} - ${a * a}]`;
      ans = b;
      rijen = [`${expr} =`, `√${b * b} = ${b}`];
      want = `${b}^2 = ${b * b}`;
    }
    const onder = plus ? `${a * a} + ${b * b}` : `${c * c} - ${a * a}`;
    fouten = [
      {
        id: 'wortel-van-som-gesplitst',
        w: [[0, plus ? a + b : c - a]],
        m: gewoon(
          `Onder het wortelteken reken je eerst uit: ${onder} = ${plus ? c * c : b * b}. Daarna neem je de wortel. Je mag niet van elk getal apart de wortel nemen.`,
        ),
      },
      {
        id: 'wortel-gedeeld-door-twee',
        w: [[0, (plus ? c * c : b * b) / 2]],
        m: M_WORTEL_HELFT,
      },
    ];
    hint += ' Reken eerst uit wat onder het wortelteken staat.';
  } else if (soort === 'keer') {
    if (coin()) {
      const k = ri(2, 9),
        r = ri(2, 12);
      expr = `${k}√${r * r}`;
      ans = k * r;
      rijen = [`${expr} =`, `${k} * ${r} = ${k * r}`];
      fouten = [
        { id: 'keer-vergeten', w: [[0, r]], m: M_KEER },
        { id: 'keer-als-plus', w: [[0, k + r]], m: M_KEER },
      ];
    } else {
      const a = ri(2, 12),
        b = ri(2, 12);
      expr = `√${a * a} * √${b * b}`;
      ans = a * b;
      rijen = [`${expr} =`, `${a} * ${b} = ${a * b}`];
      fouten = [
        {
          id: 'keer-als-plus',
          w: [[0, a + b]],
          m: 'Tussen de wortels staat keer. Vermenigvuldig de twee wortels.',
        },
        {
          id: 'wortel-gedeeld-door-twee',
          w: [[0, ((a * a) / 2) * ((b * b) / 2)]],
          m: M_WORTEL_HELFT,
        },
      ];
    }
    hint += ' Een getal vlak voor een wortel betekent keer.';
  } else if (soort === 'volgorde') {
    const vorm = ri(0, 3),
      a = vorm === 2 ? 0 : ri(2, 30),
      k = ri(2, 9),
      r = ri(2, 12),
      N = r * r;
    if (vorm === 0) {
      expr = `${a} + ${k}√${N}`;
      ans = a + k * r;
      rijen = [`${expr} =`, `${a} + ${k} * ${r} =`, `${a} + ${k * r} = ${ans}`];
      fouten = [
        { id: 'zonder-voorrang', w: [[0, (a + k) * r]], m: M_VOORRANG_WORTEL },
        { id: 'keer-als-plus', w: [[0, a + k + r]], m: M_KEER },
      ];
    } else if (vorm === 1) {
      expr = `${k}√${N} - ${a}`;
      ans = k * r - a;
      rijen = [`${expr} =`, `${k} * ${r} - ${a} =`, `${k * r} - ${a} = ${ans}`];
      fouten = [{ id: 'keer-als-plus', w: [[0, k + r - a]], m: M_KEER }];
    } else if (vorm === 2) {
      // k is hier het getal dat je kwadrateert.
      expr = `√${N} + ${k}^2`;
      ans = r + k * k;
      rijen = [`${expr} =`, `${r} + ${k * k} = ${ans}`];
      fouten = [
        { id: 'kwadraat-keer-twee', w: [[0, r + 2 * k]], m: M_KEER_TWEE },
        { id: 'wortel-gedeeld-door-twee', w: [[0, N / 2 + k * k]], m: M_WORTEL_HELFT },
      ];
    } else {
      expr = `${a} - √${N} * ${k}`;
      ans = a - r * k;
      rijen = [`${expr} =`, `${a} - ${r} * ${k} =`, `${a} - ${r * k} = ${ans}`];
      fouten = [{ id: 'zonder-voorrang', w: [[0, (a - r) * k]], m: M_VOORRANG_WORTEL }];
    }
    hint += ' Neem eerst de wortels en de kwadraten. Doe daarna keer en delen, en dan plus en min.';
  } else if (coin()) {
    const [p, q] = pick(WORTEL_BREUKEN),
      [P, R] = [p * p, q * q];
    expr = `√[{${P}/${R}}]`;
    ans = Q(p, q);
    rijen = [`${expr} = {${p}/${q}}`];
    want = `({${p}/${q}})^2 = {${P}/${R}}`;
    fouten = [
      {
        id: 'teller-en-noemer',
        w: [
          [0, p / R],
          [0, P / q],
        ],
        m: 'Neem de wortel van de teller én van de noemer.',
      },
      { id: 'wortel-gedeeld-door-twee', w: [[0, P / (2 * R)]], m: M_WORTEL_HELFT },
    ];
    hint += ' Bij een breuk neem je de wortel van de teller en van de noemer.';
  } else {
    const [p, q] = pick(WORTEL_GEMENGD),
      [P, R] = [p * p, q * q],
      helen = Math.floor(P / R),
      rest = P - helen * R,
      gemengd = `{${helen} ${rest}/${R}}`;
    expr = `√[${gemengd}]`;
    ans = Q(p, q);
    rijen = [`${expr} = √[{${P}/${R}}] = {${p}/${q}} = ${fr(ans)}`];
    want = `({${p}/${q}})^2 = {${P}/${R}} = ${gemengd}`;
    // Neem je de wortel van de helen en van de breuk apart, dan krijg je een ander getal.
    const apart = [
      ...(isKwadraat(rest) ? [helen + Math.sqrt(rest) / q] : []),
      ...(isKwadraat(rest) && isKwadraat(helen) ? [Math.sqrt(helen) + Math.sqrt(rest) / q] : []),
    ];
    fouten = [
      {
        id: 'helen-apart',
        w: apart.map((x) => [0, x]),
        m: gewoon(
          `Schrijf het gemengde getal eerst als een breuk: ${gemengd} = {${P}/${R}}. Neem dan de wortel van de teller en van de noemer.`,
        ),
      },
      { id: 'wortel-gedeeld-door-twee', w: [[0, P / (2 * R)]], m: M_WORTEL_HELFT },
    ];
    hint += ' Schrijf een gemengd getal eerst als een breuk.';
  }
  const steps = rijen.map((r, i) =>
    H(TW(want && i === rijen.length - 1 ? `${r}, want ${want}` : r)),
  );
  return {
    q: TW(`Bereken ${expr}.`),
    fields: [veld('Uitkomst:', ans)],
    hint: T(hint),
    steps,
    traps: valkuilen([qv(ans)], fouten),
    v: () => near(reken(expr), qv(ans), 1e-9) && regelsKloppen(rijen, qv(ans)),
  };
}

// ---------------------------------------------------------------------------------------------------
// 395 Terugrekenen: welke twee getallen hebben dit kwadraat, en met welk getal begon een rekenketting
// met een kwadraat of een wortel.

const TERUG_PAREN = [];
for (let q = 2; q <= 6; q++)
  for (let p = 1; p <= 2 * q; p++) if (p !== q && gcd(p, q) === 1) TERUG_PAREN.push([p, q]);

// Twee velden die zonder volgorde worden nagekeken, van klein naar groot.
const tweeVelden = (lo, hi) => [
  { ...veld('De getallen zijn', lo), grp: 'g', label: 'Het eerste getal' },
  { ...veld('en', hi), grp: 'g', label: 'Het tweede getal' },
];
const M_NEGATIEF_VERGETEN =
  'Ook een negatief getal heeft een positief kwadraat: (−5)² = 25. Er is dus nog een tweede getal.';

function kwadraatTerug() {
  const soort = pick(['heel', 'komma', 'breuk']);
  let r, c;
  if (soort === 'heel') {
    r = ri(1, 20);
    c = r * r;
  } else if (soort === 'komma') {
    const k = pick(LOS_KOMMA);
    r = k / 10;
    c = (k * k) / 100;
  } else {
    const [p, q] = pick(TERUG_PAREN);
    r = Q(p, q);
    c = Q(p * p, q * q);
  }
  const rv = qv(r),
    cv = qv(c),
    min = typeof r === 'object' ? Q(-r.n, r.d) : -r,
    cT = getalT(c);
  const traps = [
    {
      id: 'negatief-vergeten',
      f: (v) => {
        const w = v.slice(0, 2);
        return w.some((x) => near(x, rv)) && !w.some((x) => near(x, -rv));
      },
      m: M_NEGATIEF_VERGETEN,
    },
    ...(near(cv / 2, rv)
      ? []
      : [
          {
            id: 'wortel-gedeeld-door-twee',
            f: (v) => v.slice(0, 2).some((x) => near(Math.abs(x), cv / 2)),
            m: 'Het getal is niet de helft van het kwadraat. Zoek een getal dat keer zichzelf het kwadraat geeft.',
          },
        ]),
  ];
  return {
    q: T(`Welke twee getallen hebben ${cT} als kwadraat?`),
    fields: tweeVelden(min, r),
    hint: T(
      'Een getal en het negatieve getal ervan hebben hetzelfde kwadraat: 25^2 = 625 en (-25)^2 = 625. Er zijn dus twee getallen.',
    ),
    steps: [
      `${kwT(r)} = ${cT} en ${kwT(min)} = ${cT}`,
      `De getallen zijn ${getalT(min)} en ${getalT(r)}.`,
    ],
    traps,
    // Met Math.sqrt: de generator kiest juist het getal en maakt daar het kwadraat van.
    v: () => rv > 0 && near(Math.sqrt(cv), rv, 1e-9) && near(qv(min), -rv),
  };
}

// Een rekenketting is een rij bewerkingen: { s: 'kw' } (kwadrateren), { s: 'wo' } (wortel trekken),
// of { s, k } met s '+', '-', '*' of ':'.
const KETTINGEN = [
  ['kw', '+'],
  ['kw', '-'],
  ['kw', ':'],
  ['kw', '*', '-'],
  ['kw', '+', ':'],
  ['+', 'kw'],
  ['-', 'kw'],
  ['-', 'kw', '+'],
  ['+', 'kw', ':'],
  ['*', 'kw', '-'],
  ['wo', '*'],
  ['wo', '+'],
  ['wo', '*', '-'],
  ['+', 'wo'],
  ['-', 'wo', '*'],
];
const OM = { '+': '-', '-': '+', '*': ':', ':': '*' };
const NAAM = { kw: 'kwadrateren', wo: 'wortel trekken' };
const stapKetting = (o, x) =>
  o.s === 'kw' ? x * x : o.s === 'wo' ? (x >= 0 ? Math.sqrt(x) : NaN) : doe(o.s, x, o.k);
const vooruit = (ops, x) => ops.reduce((y, o) => stapKetting(o, y), x);
// Rekent terug van de uitkomst u naar het begin. Met omkeren: false draai je plus, min, keer en delen
// niet om, en met achteruit: false reken je van voor naar achter: zo rekent een leerling met een fout.
// Een kwadraat geeft terug twee getallen; kan het niet, dan komt er niets uit.
function terug(ops, u, { omkeren = true, achteruit = true } = {}) {
  let vals = [u];
  for (const o of achteruit ? [...ops].reverse() : ops)
    vals = vals.flatMap((x) => {
      if (o.s === 'kw') {
        if (!isKwadraat(x)) return [];
        const r = Math.sqrt(x);
        return r ? [r, -r] : [0];
      }
      if (o.s === 'wo') return x >= 0 ? [x * x] : [];
      return [doe(omkeren ? OM[o.s] : o.s, x, o.k)];
    });
  return vals;
}
// Bouwt de ketting vanaf het begingetal. Een wortel trekken kan alleen uit een kwadraat: dan kies je
// eerst de wortel s en reken je het begingetal daaruit terug.
function bouwKetting(vorm) {
  const wo = vorm.indexOf('wo'),
    k = vorm.map((o) => (o === '+' || o === '-' ? ri(2, 20) : o === '*' ? ri(2, 5) : 0)),
    s = wo >= 0 ? ri(1, 12) : 0,
    x = wo === 0 ? s * s : wo === 1 ? (vorm[0] === '+' ? s * s - k[0] : s * s + k[0]) : nz(-12, 12);
  const ops = [],
    waarden = [x];
  let cur = x;
  for (let i = 0; i < vorm.length; i++) {
    const o = vorm[i];
    if (o === ':') {
      const delers = [2, 3, 4, 5, 6, 7, 8, 9].filter((t) => cur && cur % t === 0);
      if (!delers.length) return null;
      k[i] = pick(delers);
    }
    ops.push(o === 'kw' || o === 'wo' ? { s: o } : { s: o, k: k[i] });
    cur = stapKetting(ops[i], cur);
    waarden.push(cur);
  }
  return { ops, x, u: cur, waarden };
}
const kettingTekst = (ops, u) =>
  `begingetal → ${ops.map((o) => NAAM[o.s] || `${o.s} ${o.k}`).join(' → ')} → ${u}`;

function kettingTerug() {
  const vorm = pick(KETTINGEN);
  const c = until(
    () => bouwKetting(vorm),
    (c) =>
      !!c &&
      c.waarden.every((w) => Number.isInteger(w) && Math.abs(w) <= 1000) &&
      c.ops.every((o, i) => o.s !== 'kw' || c.waarden[i] !== 0),
  );
  const { ops, u } = c,
    twee = vorm.includes('kw');
  // Terugrekenen, met de regels voor de uitwerking.
  let vals = [u];
  const regels = [];
  for (const o of [...ops].reverse()) {
    if (o.s === 'kw') {
      const r = Math.sqrt(vals[0]);
      regels.push(
        `${vals[0]} = ${r}^2 = (-${r})^2, dus voor het kwadrateren stond er ${r} of -${r}.`,
      );
      vals = [r, -r];
    } else if (o.s === 'wo') {
      regels.push(`Voor het wortel trekken stond er ${vals[0]}^2 = ${vals[0] ** 2}.`);
      vals = [vals[0] ** 2];
    } else {
      const om = OM[o.s],
        nieuw = vals.map((x) => doe(om, x, o.k));
      regels.push(vals.map((x, i) => `${x} ${om} ${o.k} = ${nieuw[i]}`).join(' en '));
      vals = nieuw;
    }
  }
  // Het eerste getal hoort bij de positieve wortel: dat vergeet je niet.
  const [x1, x2] = vals,
    antwoorden = [...vals].sort((p, q) => p - q),
    nf = antwoorden.length,
    isGoed = (x) => antwoorden.some((a) => near(a, x, 1e-9)),
    fout1 = terug(ops, u, { omkeren: false }).filter((x) => Number.isFinite(x) && !isGoed(x)),
    fout2 = terug(ops, u, { achteruit: false }).filter(
      (x) => Number.isFinite(x) && !isGoed(x) && !fout1.some((y) => near(x, y, 1e-9)),
    ),
    raak = (ws) => (v) => v.slice(0, nf).some((x) => ws.some((w) => near(x, w, 1e-9)));
  const traps = [
    twee && {
      id: 'negatief-vergeten',
      f: (v) => {
        const w = v.slice(0, 2);
        return w.some((x) => near(x, x1)) && !w.some((x) => near(x, x2));
      },
      m: 'Bij het terugrekenen van een kwadraat zijn er twee getallen: een positief en een negatief getal. Reken met allebei verder.',
    },
    fout1.length && {
      id: 'bewerking-niet-omgekeerd',
      f: raak(fout1),
      m: 'Draai bij het terugrekenen elke bewerking om: plus wordt min, keer wordt gedeeld door, en wortel trekken wordt kwadrateren.',
    },
    fout2.length && {
      id: 'volgorde-niet-omgekeerd',
      f: raak(fout2),
      m: 'Reken terug van achter naar voren: begin bij de laatste bewerking van de ketting.',
    },
  ].filter(Boolean);
  const ketting = kettingTekst(ops, u);
  return {
    q: T(
      twee
        ? `Met welke getallen kun je begonnen zijn bij deze rekenketting? Er zijn twee mogelijkheden. ${ketting}`
        : `Met welk getal ben je begonnen bij deze rekenketting? ${ketting}`,
    ),
    fields: twee ? tweeVelden(...antwoorden) : [F('Je bent begonnen met', antwoorden[0])],
    hint: T(
      `Reken terug: begin achteraan en draai elke bewerking om. Plus wordt min, keer wordt gedeeld door${twee ? '. Bij kwadrateren vind je terug twee getallen: een positief en een negatief getal.' : ', en wortel trekken wordt kwadrateren.'}`,
    ),
    steps: [
      'Reken terug, van achter naar voren. Draai elke bewerking om.',
      ...regels,
      twee
        ? `Je kunt begonnen zijn met ${antwoorden[0]} of met ${antwoorden[1]}.`
        : `Je bent begonnen met ${antwoorden[0]}.`,
    ],
    traps,
    // Zoekt alle hele getallen van −500 tot en met 500 die met de ketting op u uitkomen: dat moeten
    // precies de antwoorden zijn.
    v: () =>
      Array.from({ length: 1001 }, (_, i) => i - 500)
        .filter((y) => near(vooruit(ops, y), u, 1e-9))
        .join() === antwoorden.join() && antwoorden.includes(c.x),
  };
}

const s395terug = () => (coin() ? kwadraatTerug() : kettingTerug());

// ---------------------------------------------------------------------------------------------------
// 419 Handig kwadrateren met een opgedeeld vierkant: (t + u)² = t² + 2 · t · u + u².

// Het vierkant met zijde t + u, met een lijn op t. De figuur is niet op schaal, zodat de smalle
// stroken te lezen zijn.
function splitsFig(t, u) {
  const G = 6,
    K = 1.8,
    Z = G + K;
  return geo({
    pts: {
      A: [0, 0],
      B: [G, 0],
      C: [Z, 0],
      D: [Z, G],
      E: [Z, Z],
      F: [G, Z],
      H: [0, Z],
      I: [0, G],
    },
    segs: ['AB', 'BC', 'CD', 'DE', 'EF', 'FH', 'HI', 'IA'],
    dash: ['BF', 'ID'],
    sides: [
      { a: 'A', b: 'B', t: `${t}` },
      { a: 'B', b: 'C', t: `${u}` },
      { a: 'I', b: 'A', t: `${t}` },
      { a: 'H', b: 'I', t: `${u}` },
    ],
    hide: 'ABCDEFHI',
    maxH: 240,
    desc: `Een vierkant met zijden van ${t} + ${u}, met stippellijnen verdeeld in vier stukken: een groot vierkant van ${t} bij ${t}, twee stroken van ${t} bij ${u} en een klein vierkant van ${u} bij ${u}.`,
  });
}

function s419splitsen() {
  const t = ri(2, 6) * 10,
    u = ri(1, 9),
    n = t + u,
    delen = [t * t, t * u, u * u, n * n];
  return {
    q: T(
      `Bereken ${n}^2 handig met de figuur. Bereken eerst de oppervlakte van het grote vierkant, van één strook en van het kleine vierkant.`,
    ),
    fig: splitsFig(t, u),
    fields: [
      F('groot vierkant:', delen[0]),
      { ...F('één strook:', delen[1]), br: true },
      { ...F('klein vierkant:', delen[2]), br: true },
      { ...F(`${n}² =`, delen[3]), br: true },
    ],
    hint: T(
      'De oppervlakte van een rechthoek is lengte keer breedte. Er zijn twee stroken. Tel alle vier de stukken op.',
    ),
    steps: [
      `Groot vierkant: ${t} * ${t} = ${delen[0]}`,
      `Eén strook: ${t} * ${u} = ${delen[1]}`,
      `Klein vierkant: ${u} * ${u} = ${delen[2]}`,
      `${n}^2 = ${delen[0]} + 2 * ${delen[1]} + ${delen[2]} = ${delen[3]}`,
    ],
    traps: valkuilen(delen, [
      {
        id: 'strook-een-keer',
        w: [[3, t * t + t * u + u * u]],
        m: 'Er zijn twee stroken. Tel ze allebei mee.',
      },
      {
        id: 'stroken-vergeten',
        w: [[3, t * t + u * u]],
        m: 'De twee stroken horen ook bij het vierkant. Tel ze mee.',
      },
    ]),
    // Het kwadraat rekent v uit met een macht, en de stukken samen moeten dat ook zijn.
    v: () => Math.pow(n, 2) === delen[3] && delen[0] + 2 * delen[1] + delen[2] === Math.pow(n, 2),
  };
}

// ---------------------------------------------------------------------------------------------------
// 420 Haakjes zetten bij een gegeven uitkomst.

// Twee vormen: per vorm de manieren om haakjes te zetten.
const HAAKVORMEN = [
  (a, b, c) => [
    `(${a} + ${b}) * ${c}^2`,
    `${a} + (${b} * ${c})^2`,
    `(${a} + ${b} * ${c})^2`,
    `((${a} + ${b}) * ${c})^2`,
  ],
  (a, b, c) => [
    `(${a} * ${b})^2 - ${c}`,
    `${a} * (${b}^2 - ${c})`,
    `${a} * (${b} - ${c})^2`,
    `(${a} * ${b} - ${c})^2`,
  ],
];
const ZONDER = [(a, b, c) => `${a} + ${b} * ${c}^2`, (a, b, c) => `${a} * ${b}^2 - ${c}`];

function s420haakjes() {
  const vorm = ri(0, 1);
  const { a, b, c, i } = until(
    () => ({ a: ri(2, 6), b: ri(3, 6), c: ri(2, 4), i: ri(0, 3) }),
    ({ a, b, c }) => {
      const w = [ZONDER[vorm](a, b, c), ...HAAKVORMEN[vorm](a, b, c)].map(reken);
      return b > c && new Set(w).size === w.length && w.every((x) => x > 0 && x <= 3000);
    },
  );
  const manieren = HAAKVORMEN[vorm](a, b, c),
    goed = manieren[i],
    uit = reken(goed),
    anderen = manieren.filter((_, k) => k !== i),
    opts = [goed, ...anderen].map((s) => T(s));
  return {
    q: T(`Zet haakjes in ${ZONDER[vorm](a, b, c)} zo dat de uitkomst ${uit} is. Welke is goed?`),
    mc: MC(opts, 0),
    hint: T(
      'Reken elke keuze uit. Eerst wat tussen haakjes staat, dan het kwadraat, dan keer, en dan plus en min.',
    ),
    steps: [`${goed} = ${uit}`, ...anderen.map((s) => `${s} = ${reken(s)}, niet ${uit}.`)],
    traps: [
      {
        id: 'haakjes-verkeerd',
        f: (v) => opts.slice(1).includes(v[0]),
        m: `Reken deze keuze na: de uitkomst is geen ${uit}. Let op de volgorde: haakjes, kwadraat, keer, plus en min.`,
      },
    ],
    // Precies één van de keuzes geeft de gevraagde uitkomst.
    v: () => [goed, ...anderen].filter((s) => near(reken(s), uit, 1e-9)).length === 1,
  };
}

// ---------------------------------------------------------------------------------------------------
// 421 Het kwadraat van een wortel: (√7)² = 7.

const GEEN_KWADRAAT = [2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 23];

function s421wortelKwadraat() {
  const vorm = pick(['los', 'plus', 'keer', 'min']),
    a = pick(GEEN_KWADRAAT),
    b = ri(2, 9),
    c = pick(GEEN_KWADRAAT.filter((x) => x < a)) ?? 2;
  // Bij min is het tweede getal kleiner, zodat de uitkomst niet negatief is.
  const [x, y] = vorm === 'min' && a === 2 ? [7, 3] : [a, c];
  const [expr, ans, fout] = {
    los: [`(√${a})^2`, a, a * a],
    plus: [`(√${a})^2 + ${b}`, a + b, a * a + b],
    keer: [`${b} * (√${a})^2`, b * a, b * a * a],
    min: [`(√${x})^2 - (√${y})^2`, x - y, x * x - y * y],
  }[vorm];
  return {
    q: T(`Bereken ${expr}.`),
    fields: [F(`${expr.replace(/\^2/g, '²').replace(/\*/g, '·')} =`, ans)],
    hint: T(
      'De wortel van een getal is het getal waarvan het kwadraat dat getal is. Dus het kwadraat van √7 is 7.',
    ),
    steps: ['Een wortel en een kwadraat heffen elkaar op: (√a)^2 = a.', `${expr} = ${ans}`],
    traps: valkuilen(
      [ans],
      [
        {
          id: 'getal-gekwadrateerd',
          w: [[0, fout]],
          m: 'Het kwadraat hoort bij de wortel. (√a)² is a, en niet a².',
        },
      ],
    ),
    v: () => near(reken(expr), ans, 1e-9),
  };
}

export default {
  slug: 'kwadraten-en-wortels',
  title: 'Kwadraten en wortels',
  intro:
    'Een kwadraat is een getal keer zichzelf, zoals 7² = 7 · 7 = 49. De wortel is het omgekeerde: √49 = 7. Hier reken je kwadraten en wortels uit, ook van kommagetallen, breuken en negatieve getallen, gebruik je ze in de rekenvolgorde en reken je terug.',
  description:
    'Kwadraten en wortels oefenen: kwadraat van negatieve getallen, breuken en kommagetallen, rekenvolgorde en terugrekenen. Gratis met uitleg en hints.',
  videos: {},
  // Zonder x² en √ op de Rekenhulp: die moet de leerling hier zelf uitrekenen.
  rek: 'simpel',
  skills: [
    [391, 'Een kwadraat berekenen', s391kwadraat],
    [392, 'Kwadraten met een min', s392min],
    [393, 'Rekenvolgorde met kwadraten', s393volgorde],
    [394, 'Wortels berekenen', s394wortel],
    [395, 'Terugrekenen naar het getal', s395terug],
    [419, 'Handig kwadrateren met een vierkant', s419splitsen],
    [420, 'Haakjes zetten bij een uitkomst', s420haakjes],
    [421, 'Het kwadraat van een wortel', s421wortelKwadraat],
  ],
  learn: [
    {
      t: 'Kwadraten',
      p: [
        'Een getal keer zichzelf schrijf je korter met een kleine 2 erboven: 7 * 7 = 7^2. Dat is het {{=kwadraat|kwadraat}} van 7. Je zegt: 7 kwadraat.',
        'Bij een kommagetal reken je eerst zonder komma, en tel je daarna de decimalen. 0,4 heeft 1 decimaal, dus 0,4^2 = 0,4 * 0,4 = 0,16 heeft er 2.',
        'Bij een breuk kwadrateer je de teller en de noemer. Een gemengd getal schrijf je eerst als een breuk.',
      ],
      ex: {
        q: T('Bereken 2,1^2.'),
        steps: ['21 * 21 = 441, en 2,1^2 heeft 2 decimalen.', '2,1^2 = 2,1 * 2,1 = 4,41'],
      },
      ex2: {
        q: T('Bereken ({2 1/3})^2.'),
        steps: ['({2 1/3})^2 = ({7/3})^2 =', '{7/3} * {7/3} = {49/9} = {5 4/9}'],
      },
      watch: 'Een kwadraat is niet keer 2: 6^2 = 6 * 6 = 36, en niet 12.',
    },
    {
      t: 'Kwadraten met een min',
      p: [
        'Staat een negatief getal tussen haakjes, dan kwadrateer je het hele getal: (-4)^2 = -4 * -4 = 16. Min keer min is plus, dus het kwadraat is positief.',
        'Staan er geen haakjes, dan hoort de min niet bij het kwadraat: -4^2 = -(4 * 4) = -16.',
        'Het kwadraat van -4 schrijf je dus met haakjes: (-4)^2.',
      ],
      ex: {
        q: T('Bereken 10 - (-3)^2.'),
        steps: ['10 - (-3)^2 =', '10 - 9 = 1'],
      },
      ex2: {
        q: T('Bereken -(2 - 7)^2.'),
        steps: ['-(2 - 7)^2 =', '-(-5)^2 = -25'],
      },
      watch: '-4^2 en (-4)^2 zijn niet hetzelfde: -4^2 = -16 en (-4)^2 = 16.',
    },
    {
      t: 'Rekenvolgorde met kwadraten',
      p: [
        'Staan er kwadraten in een berekening, dan gebruik je deze {{rekenvolgorde|rekenvolgorde}}:',
      ],
      how: [
        'Werk binnen de haakjes.',
        'Kwadrateer, en neem de wortels.',
        'Vermenigvuldig en deel, van links naar rechts.',
        'Tel op en trek af, van links naar rechts.',
      ],
      ex: {
        q: T('Bereken 4 + 2 * (7 - 4)^2.'),
        steps: ['4 + 2 * (7 - 4)^2 =', '4 + 2 * 3^2 =', '4 + 2 * 9 =', '4 + 18 = 22'],
      },
      watch:
        'Een kwadraat hoort alleen bij het getal of de haakjes er vlak voor: 2 * 5^2 = 2 * 25 = 50, maar (2 * 5)^2 = 10^2 = 100.',
    },
    {
      t: 'Wortels',
      p: [
        'De {{=wortel|wortel}} van 64 is het getal dat in het kwadraat 64 geeft, en dat niet negatief is. Je schrijft √64 = 8, want 8^2 = 64. Een wortel is nooit negatief.',
        TW(
          'Staat er een berekening onder het wortelteken, reken die dan eerst uit: √[16 + 9] = √25 = 5. Dat is iets anders dan √16 + √9 = 4 + 3 = 7.',
        ),
        TW(
          'Bij een breuk neem je de wortel van de teller en van de noemer: √[{25/36}] = {5/6}, want ({5/6})^2 = {25/36}.',
        ),
        'Een getal vlak voor een wortel betekent keer: 3√16 = 3 * 4 = 12. In een berekening neem je eerst de wortels, en daarna doe je keer en plus.',
      ],
      ex: {
        q: T('Bereken 20 - 2√36.'),
        steps: ['20 - 2√36 =', '20 - 2 * 6 =', '20 - 12 = 8'],
      },
      watch:
        'Een wortel is niet de helft van het getal: √36 = 6, want 6^2 = 36. Controleer een wortel met een kwadraat.',
    },
    {
      t: 'Terugrekenen',
      p: [
        'Een getal en het negatieve getal ervan hebben hetzelfde kwadraat: 6^2 = 36 en (-6)^2 = 36. Welke getallen hebben 36 als kwadraat? Dat zijn -6 en 6.',
        'Bij een rekenketting reken je terug: begin achteraan en draai elke bewerking om. Plus wordt min, keer wordt gedeeld door, en wortel trekken wordt kwadrateren. Bij kwadrateren vind je terug twee getallen.',
      ],
      ex: {
        q: T(
          'Met welke getallen kun je begonnen zijn bij deze rekenketting? begingetal → kwadrateren → - 4 → 77',
        ),
        steps: [
          '77 + 4 = 81',
          '81 = 9^2 = (-9)^2, dus voor het kwadrateren stond er 9 of -9.',
          'Je kunt begonnen zijn met -9 of met 9.',
        ],
      },
    },
  ],
};
