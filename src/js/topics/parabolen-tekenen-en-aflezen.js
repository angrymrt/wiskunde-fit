// Onderwerp: Parabolen tekenen en aflezen (#438). De grafiek bij een kwadratische formule: een tabel
// en de parabool tekenen, lineair of kwadratisch, de grafiek bij een formule kiezen, de snijpunten van
// een lijn en een parabool aflezen, en een boog in een verhaal. Zoals in het boek heet de top hier het
// laagste of hoogste punt. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten
// onderaan.
import { ri, nz, pick, coin, near, until, d, rd, shuffle } from '../math.js';
import { F, H, MC, drawParabola, inGrid } from './shared.js';
import { graph } from '../figures.js';
import { T, dt } from '../typeset.js';
import {
  reken,
  regelsKloppen,
  valkuilen,
  waarde,
  formule,
  invul,
  narekenen,
  gewoon,
  foutenY,
  terugRegels,
} from '../kwadraatrekenen.js';

// Een formule is { a, p, c } voor y = a(x − p)² + c (zie kwadraatrekenen.js). Voor graph is dat
// [a, b, c] van y = ax² + bx + c.
const abcVan = ({ a, p, c }) => [a, -2 * a * p, a * p * p + c];
// Het laagste of hoogste punt, met en zonder hoofdletter.
const punt = (a) => (a > 0 ? 'laagste' : 'hoogste');
const soortP = (a) => (a > 0 ? 'dalparabool' : 'bergparabool');
// Vult x in een formule als tekst in, zoals 'y = 3x - 2', '7 - x^2' of '2(x + 1)', en rekent dat na
// met reken. Voor de controle v.
const vulIn = (s, x) =>
  reken(
    s
      .replace(/^y = /, '')
      .replace(/(\d)(x|\()/g, '$1*$2')
      .replace(/x/g, `(${d(x)})`),
  );
// De lijn y = mx + b als tekst voor T.
const lijnT = (m, b) => {
  const mx = m === 1 ? 'x' : m === -1 ? '-x' : m ? `${m}x` : '';
  return `y = ${mx}${mx && b ? ` ${b < 0 ? '-' : '+'} ${Math.abs(b)}` : mx ? '' : b}`;
};

// ---------------------------------------------------------------------------------------------------
// 410 Een tabel maken en de parabool tekenen. In het rooster zet de leerling het laagste of hoogste
// punt en nog twee punten; elk punt op de parabool is goed (drawParabola in shared.js).

const TEKEN = [
  () => ({ a: 1, p: 0, c: ri(-6, 1) }),
  () => ({ a: -1, p: 0, c: ri(-1, 6) }),
  () => ({ a: 2, p: 0, c: ri(-6, -2) }),
  () => ({ a: -2, p: 0, c: ri(2, 6) }),
  () => ({ a: 0.5, p: 0, c: ri(-6, 3) }),
  () => ({ a: -0.5, p: 0, c: ri(-3, 6) }),
  () => ({ a: 1, p: nz(-3, 3), c: 0 }),
];
// Het rooster in de uitwerking, met de punten uit de tabel die erin passen.
const roosterFig = (f, pts) =>
  graph({
    xr: [-5, 5],
    yr: [-6, 6],
    curves: [{ abc: abcVan(f), geenTop: true }],
    pts: pts.filter(([x, y]) => inGrid(x, y)).map(([x, y]) => ({ x, y })),
  });

function s410tekenen() {
  const f = pick(TEKEN)(),
    { a, p, c } = f,
    abc = abcVan(f),
    xs = [-3, -2, -1, 0, 1, 2, 3].map((i) => p + i),
    ys = xs.map((x) => waarde(f, x)),
    // Twee voorbeeldpunten naast het laagste of hoogste punt; bij 0,5x² op 2 hokjes, dan is y heel.
    s = Math.abs(a) === 0.5 ? 2 : 1,
    P = [p - s, waarde(f, p - s)],
    Q = [p + s, waarde(f, p + s)],
    laag = punt(a),
    Naam = `${laag[0].toUpperCase()}${laag.slice(1)} punt`,
    draw = drawParabola(
      abc,
      [p, c],
      P,
      Q,
      [
        p && {
          id: 'verschuiving-omgedraaid',
          f: (v) => near(v[0], -p) && near(v[1], 0),
          m: gewoon(
            `Bij (x ${p > 0 ? '-' : '+'} ${Math.abs(p)})^2 is y = 0 als wat tussen de haakjes staat 0 is. Dat is bij x = ${p}, en niet bij x = ${-p}.`,
          ),
        },
        c && {
          id: 'getal-teken-omgedraaid',
          f: (v) => near(v[0], 0) && near(v[1], -c),
          m: gewoon(`Vul x = 0 in: dan is y = ${c}. Daar ligt het ${laag} punt.`),
        },
      ].filter(Boolean),
    ),
    MELD = {
      'zelfde-punt': `Je hebt twee keer hetzelfde punt gekozen. Kies naast het ${laag} punt twee andere punten van de parabool.`,
      'top-niet-eerst': `Je punten liggen op de parabool, maar bij ${Naam} staat niet het ${laag} punt. Je eerste tik in het rooster is het ${laag} punt.`,
      'dal-berg-omgedraaid': `Het ${laag} punt klopt, maar je parabool is gespiegeld. Er staat ${a > 0 ? 'geen' : 'een'} min voor het kwadraat, dus het is een ${soortP(a)}.`,
    };
  return {
    q: T(
      `Teken de grafiek van ${formule(f)}. Maak eerst een tabel. Zet daarna het ${laag} punt en nog twee punten van de grafiek in het rooster.`,
    ),
    ...draw,
    fields: draw.fields.map((v, i) =>
      i > 1 ? v : { ...v, pre: i ? v.pre : `${Naam}: x =`, label: v.label.replace('Top', Naam) },
    ),
    parabola: { ...draw.parabola, eerste: Naam },
    traps: draw.traps.map((t) => (MELD[t.id] ? { ...t, m: MELD[t.id] } : t)),
    hint: T(
      `Maak een tabel met zeven waarden van x, van ${p - 3} tot en met ${p + 3}. Zet de punten in het rooster. Het ${laag} punt is waar y het ${a > 0 ? 'kleinst' : 'grootst'} is.`,
    ),
    steps: [
      'Maak een tabel met zeven punten, bijvoorbeeld:',
      invul(f, xs[0]),
      H(
        dt(
          [
            ['x', ...xs.map(d)],
            ['y', ...ys.map(d)],
          ],
          'Tabel bij de formule',
        ),
      ),
      `Het ${laag} punt is (${p}, ${d(c)}). Zet het in het rooster, met bijvoorbeeld (${P[0]}, ${d(P[1])}) en (${Q[0]}, ${d(Q[1])}). Teken een vloeiende {{${soortP(a)}|${soortP(a)}}} door de punten, zonder rechte stukken.`,
      H(
        roosterFig(
          f,
          xs.map((x, i) => [x, ys[i]]),
        ),
      ),
    ],
    // Elk vak van de tabel met de ontleder, de tabel is symmetrisch rond het midden, het midden is het
    // laagste of hoogste punt, en abc geeft dezelfde punten.
    v: () =>
      xs.every((x, i) => near(narekenen(f, x), ys[i], 1e-9)) &&
      [1, 2, 3].every((i) => near(ys[3 - i], ys[3 + i]) && a * (ys[3 + i] - ys[3]) > 0) &&
      xs.every((x, i) => near(abc[0] * x * x + abc[1] * x + abc[2], ys[i])),
  };
}

// ---------------------------------------------------------------------------------------------------
// 411 Lineair of kwadratisch: bij een formule of bij een tabel.

// Formules als tekst voor T, met getallen uit een ronde.
const KW_F = [
  (n) => `y = ${n.a}x^2 ${n.s} ${n.c}`,
  (n) => `y = x * x ${n.s} ${n.c}`,
  (n) => `y = (x ${n.s} ${n.p})^2`,
  (n) => `y = ${n.c} - x^2`,
  (n) => `y = ${n.a}x^2`,
];
const LIN_F = [
  (n) => `y = ${n.a}x ${n.s} ${n.c}`,
  (n) => `y = ${n.c} - ${n.a}x`,
  (n) => `y = ${n.a}(x ${n.s} ${n.p})`,
  (n) => `y = x ${n.s} ${n.c}`,
];
const getallen = () => ({ a: ri(2, 6), c: ri(1, 12), p: ri(1, 6), s: pick(['+', '-']) });
// Kwadratisch: de stappen in y zijn niet gelijk. Narekenen met vulIn bij x = 0 tot en met 3.
const isKwadratisch = (s) => {
  const y = [0, 1, 2, 3].map((x) => vulIn(s, x));
  return y.every(Number.isFinite) && !near(y[2] - 2 * y[1] + y[0], 0);
};

function formuleKiezen() {
  const kw = coin(),
    zoek = kw ? KW_F : LIN_F,
    rest = kw ? LIN_F : KW_F,
    // De goede formule, en drie andere van de andere soort. Bij kwadratisch zit 2x er altijd bij, en bij
    // lineair x · x: die lijken op de andere soort.
    goed = pick(zoek)(getallen()),
    lijker = kw
      ? `y = 2x ${pick(['+', '-'])} ${ri(1, 12)}`
      : `y = x * x ${pick(['+', '-'])} ${ri(1, 12)}`,
    anderen = shuffle(rest.filter((g, i) => i !== (kw ? 0 : 1)))
      .slice(0, 2)
      .map((g) => g(getallen())),
    raw = [goed, lijker, ...anderen],
    opts = raw.map((s) => T(s)),
    mc = MC(opts, 0);
  return {
    q: T(`Welke formule is ${kw ? 'kwadratisch' : 'lineair'}?`),
    mc,
    hint: T(
      'In een kwadratische formule staat x in het kwadraat: x^2 of x * x. In een lineaire formule staat x niet in het kwadraat.',
    ),
    steps: [
      `In ${goed} staat x ${kw ? '' : 'niet '}in het kwadraat. Deze formule is ${kw ? 'kwadratisch: de grafiek is een {{parabool|parabool}}' : 'lineair: de grafiek is een rechte lijn'}.`,
      `In de andere formules staat x ${kw ? 'niet ' : ''}in het kwadraat.`,
    ],
    traps: [
      {
        id: kw ? 'twee-x-als-kwadraat' : 'x-keer-x-als-lineair',
        f: (v) => v[0] === opts[1],
        m: kw
          ? '2x betekent 2 · x. Dat is geen kwadraat: x² betekent x · x.'
          : 'x · x is x². Er staat dus een kwadraat in deze formule.',
      },
      {
        id: kw ? 'lineair-gekozen' : 'kwadratisch-gekozen',
        f: (v) => v[0] === opts[2] || v[0] === opts[3],
        m: kw
          ? 'In deze formule staat x niet in het kwadraat. Dan is de formule lineair, en de grafiek een rechte lijn.'
          : 'In deze formule staat x in het kwadraat. Dan is de formule kwadratisch, en de grafiek een parabool.',
      },
    ],
    // Reken de formules na bij x = 0, 1, 2 en 3: alleen de goede is van de gevraagde soort.
    v: () =>
      new Set(opts).size === 4 && raw.every((s, i) => isKwadratisch(s) === (kw === (i === 0))),
  };
}

function tabelKiezen() {
  const kw = coin(),
    xs = [-3, -2, -1, 0, 1, 2, 3],
    f = kw
      ? pick([
          () => ({ a: pick([1, -1, 2, -2]), p: 0, c: nz(-6, 6) }),
          () => ({ a: 1, p: nz(-2, 2), c: ri(-3, 3) }),
        ])()
      : null,
    [m, b] = [nz(-4, 4), ri(-6, 6)],
    ys = xs.map((x) => (kw ? waarde(f, x) : m * x + b)),
    stappen = ys.slice(1).map((y, i) => y - ys[i]),
    keuze = kw ? 'kwadratisch' : 'lineair',
    lijn = kw ? 'een parabool' : 'een rechte lijn';
  return {
    q:
      T(
        'Hoort deze tabel bij een lineaire of bij een kwadratische formule? Wat voor grafiek hoort erbij?',
      ) +
      dt(
        [
          ['x', ...xs.map(d)],
          ['y', ...ys.map(d)],
        ],
        'Tabel',
      ),
    fields: [
      {
        sel: ['lineair', 'kwadratisch'],
        a: keuze,
        pre: 'De formule is',
        label: 'Lineair of kwadratisch',
      },
      {
        sel: ['een rechte lijn', 'een parabool'],
        a: lijn,
        pre: 'De grafiek is',
        label: 'Soort grafiek',
        br: true,
      },
    ],
    hint: T(
      'Kijk hoeveel y steeds verandert als x 1 groter wordt. Zijn die stappen gelijk, dan is de formule lineair. Zijn ze niet gelijk en zie je dezelfde y-waarden terug, dan is hij kwadratisch.',
    ),
    steps: [
      `Als x steeds 1 groter wordt, verandert y met ${stappen.map((s) => (s > 0 ? `+${s}` : d(s))).join(', ')}.`,
      kw
        ? 'Die stappen zijn niet gelijk, en dezelfde y-waarden komen twee keer voor. De formule is kwadratisch, en de grafiek is een {{parabool|parabool}}.'
        : 'Die stappen zijn allemaal gelijk. De formule is lineair, en de grafiek is een rechte lijn.',
    ],
    traps: valkuilen(
      [keuze, lijn],
      [
        {
          id: kw ? 'kwadratisch-als-lineair' : 'lineair-als-kwadratisch',
          kies: [0, kw ? 'lineair' : 'kwadratisch'],
          m: kw
            ? 'Bij een lineaire formule zijn de stappen in y steeds gelijk. Hier niet: kijk naar de stappen.'
            : 'De stappen in y zijn steeds gelijk. Dan is de formule lineair.',
        },
        {
          id: 'grafiek-past-niet',
          kies: [1, kw ? 'een rechte lijn' : 'een parabool'],
          m: 'Bij een lineaire formule hoort een rechte lijn, en bij een kwadratische formule een parabool.',
        },
      ],
    ),
    // Lineair als alle stappen gelijk zijn; dat moet kloppen met hoe de tabel is gemaakt.
    v: () => stappen.every((s) => s === stappen[0]) !== kw && (!kw || near(ys[0], waarde(f, -3))),
  };
}
const s411soort = () => (coin() ? formuleKiezen() : tabelKiezen());

// ---------------------------------------------------------------------------------------------------
// 412 Welke grafiek hoort bij de formule? Vier kleine grafieken: de goede, gespiegeld (dal of berg
// omgedraaid), verkeerd verschoven, en een rechte lijn.

const KLEIN = { xr: [-5, 5], yr: [-7, 7], u: 16, lx: 2, ly: 2, label: 'Grafiek' };
const parFig = (f) => graph({ ...KLEIN, curves: [{ abc: abcVan(f), geenTop: true }] });
const inBeeld = ({ a, p, c }) =>
  Math.abs(p) <= 4 && Math.abs(c) <= 6 && Math.abs(a * p * p + c) <= 6;
function s412kiezen() {
  const vorm = pick([
    () => ({ a: 1, p: 0, c: nz(-5, 5) }),
    () => ({ a: -1, p: 0, c: nz(-5, 5) }),
    () => ({ a: pick([2, -2, 0.5, -0.5]), p: 0, c: nz(-5, 5) }),
    () => ({ a: 1, p: nz(-3, 3), c: 0 }),
  ]);
  const [f, m] = until(
    () => [vorm(), nz(-2, 2)],
    ([f, m]) => inBeeld(f) && Math.abs(waarde(f, 0)) <= 6,
  );
  const { a, p, c } = f,
    y0 = waarde(f, 0),
    om = { a: -a, p, c },
    schuif = p ? { a, p: -p, c } : { a, p, c: -c },
    figs = [parFig(f), parFig(om), parFig(schuif), graph({ ...KLEIN, lines: [{ a: m, b: y0 }] })],
    mc = MC(figs, 0),
    xs = [-2, -1, 0, 1, 2].map((i) => p + i);
  return {
    q: T(`Welke grafiek hoort bij ${formule(f)}?`),
    mc,
    hint: T(
      'Er staat een kwadraat in de formule, dus de grafiek is een {{parabool|parabool}}. Kijk of er een min voor het kwadraat staat. Maak daarna een tabel met een paar punten.',
    ),
    steps: [
      `Er staat een kwadraat in de formule, dus de grafiek is een {{parabool|parabool}}. Er staat ${a > 0 ? 'geen' : 'een'} min voor het kwadraat, dus het is een {{${soortP(a)}|${soortP(a)}}}.`,
      'Maak een tabel:',
      H(
        dt(
          [
            ['x', ...xs.map(d)],
            ['y', ...xs.map((x) => d(waarde(f, x)))],
          ],
          'Tabel bij de formule',
        ),
      ),
      'Alleen deze grafiek gaat door deze punten:',
      H(
        graph({
          ...KLEIN,
          label: 'De goede grafiek',
          curves: [{ abc: abcVan(f), geenTop: true }],
          pts: xs.filter((x) => Math.abs(waarde(f, x)) <= 7).map((x) => ({ x, y: waarde(f, x) })),
        }),
      ),
    ],
    traps: [
      {
        id: 'dal-berg-omgedraaid',
        f: (v) => v[0] === figs[1],
        m: 'Kijk of er een min voor het kwadraat staat. Zonder min is de grafiek een dalparabool, met een min een bergparabool.',
      },
      {
        id: 'verkeerd-verschoven',
        f: (v) => v[0] === figs[2],
        m: p
          ? gewoon(
              `Bij (x ${p > 0 ? '-' : '+'} ${Math.abs(p)})^2 is y = 0 als x = ${p}. Daar raakt de grafiek de x-as.`,
            )
          : gewoon(`Vul x = 0 in: dan is y = ${d(c)}. Daar snijdt de grafiek de y-as.`),
      },
      {
        id: 'lijn-gekozen',
        f: (v) => v[0] === figs[3],
        m: 'Er staat een kwadraat in de formule. Dan is de grafiek een parabool, en geen rechte lijn.',
      },
    ],
    // Uit drie punten van de formule zoals die in de vraag staat (x = −1, 0 en 1) volgen a, b en c van
    // de parabool. Die figuur is de goede keuze.
    v: () => {
      const [l, n, r] = [-1, 0, 1].map((x) => narekenen(f, x));
      return (
        new Set(figs).size === 4 &&
        mc.opts[mc.a] ===
          graph({ ...KLEIN, curves: [{ abc: [(l + r) / 2 - n, (r - l) / 2, n], geenTop: true }] })
      );
    },
  };
}

// ---------------------------------------------------------------------------------------------------
// 413 De snijpunten van een lijn en een parabool aflezen. De formules staan erbij, zodat je ook met
// een schermlezer kunt narekenen, en de figuur noemt de punten niet.

const BEELD = { xr: [-5, 5], yr: [-5, 9], u: 22 };
// Lijn en parabool moeten elkaar duidelijk kruisen, anders lopen ze in de figuur over elkaar heen en
// kun je het snijpunt niet aflezen. De hoek tussen twee hellingen, in graden (x en y even groot).
const MIN_HOEK = 20;
const hoek = (h, k) => (Math.abs(Math.atan(h) - Math.atan(k)) * 180) / Math.PI;
function s413snijpunten() {
  // Kies de parabool in elke ronde opnieuw: bij 0,5x² past er geen schuine lijn.
  const vorm = () =>
    pick([
      () => ({ a: 1, p: 0, c: ri(-5, 2) }),
      () => ({ a: -1, p: 0, c: ri(0, 8) }),
      () => ({ a: 1, p: nz(-3, 3), c: 0 }),
      () => ({ a: 0.5, p: 0, c: ri(-4, 2) }),
    ])();
  // Een vlakke lijn kruist altijd duidelijk en zou anders de helft van de vragen zijn: nu 1 op de 5.
  const vlak = ri(0, 4) === 0;
  const { f, x1, x2, m, b } = until(
    () => {
      const f = vorm(),
        x1 = ri(-4, 3),
        x2 = x1 + ri(1, 5),
        m = (waarde(f, x2) - waarde(f, x1)) / (x2 - x1);
      return { f, x1, x2, m, b: waarde(f, x1) - m * x1 };
    },
    ({ f, x1, x2, m, b }) =>
      x2 <= 4 &&
      (m === 0) === vlak &&
      // y = 0 valt precies op de x-as.
      (m !== 0 || b !== 0) &&
      Number.isInteger(m) &&
      Math.abs(m) <= 3 &&
      Number.isInteger(b) &&
      [x1, x2].every(
        (x) => Number.isInteger(waarde(f, x)) && waarde(f, x) >= -4 && waarde(f, x) <= 8,
      ) &&
      Math.abs(f.a * f.p * f.p + f.c) <= 8 &&
      [x1, x2].every((x) => hoek(2 * f.a * (x - f.p), m) >= MIN_HOEK),
  );
  const y1 = waarde(f, x1),
    y2 = waarde(f, x2),
    lijn = lijnT(m, b),
    // De invulling in de lijn: y = 2 * -3 + 1 = -5, of bij een horizontale lijn y = 4.
    lijnRegel = (x) => {
      const t = m
          ? `${m === 1 ? '' : `${m} * `}${x}${b ? ` ${b < 0 ? '-' : '+'} ${Math.abs(b)}` : ''}`
          : `${b}`,
        u = m * x + b;
      return t === String(u) ? `y = ${u}` : `y = ${t} = ${u}`;
    },
    fig = (pts) =>
      graph({
        ...BEELD,
        lines: [{ a: m, b, name: 'l' }],
        curves: [{ abc: abcVan(f), name: 'k', geenTop: true }],
        coords: false,
        pts,
        label: 'Lijn l en parabool k',
      }),
    zelfde = (v, i, x, y) => near(v[i], x) && near(v[i + 1], y),
    // Een punt waar een van de grafieken een as snijdt, dat geen snijpunt van de twee is.
    assen = [
      [0, b],
      [0, waarde(f, 0)],
    ].filter(([x, y]) => !(x === x1 && y === y1) && !(x === x2 && y === y2));
  return {
    q: T(
      `In de figuur staan de lijn l met ${lijn} en de parabool k met ${formule(f)}. Lees de twee snijpunten van l en k af.`,
    ),
    fig: fig([]),
    compact: true,
    fields: [
      { ...F('Linker snijpunt: x =', x1), label: 'Linker snijpunt, x-coördinaat' },
      { ...F('y =', y1), label: 'Linker snijpunt, y-coördinaat' },
      { ...F('Rechter snijpunt: x =', x2), label: 'Rechter snijpunt, x-coördinaat', br: true },
      { ...F('y =', y2), label: 'Rechter snijpunt, y-coördinaat' },
    ],
    hint: T(
      'Een snijpunt is een punt waar de lijn en de {{parabool|parabool}} elkaar raken of kruisen. Lees eerst x af op de x-as, en dan y op de y-as. Controleer met de formules.',
    ),
    steps: [
      `De snijpunten zijn (${x1}, ${d(y1)}) en (${x2}, ${d(y2)}).`,
      `Controle: ${invul(f, x1)} en ${lijnRegel(x1)}.`,
      `${invul(f, x2)} en ${lijnRegel(x2)}.`,
      H(
        fig([
          { x: x1, y: y1 },
          { x: x2, y: y2 },
        ]),
      ),
    ],
    traps: [
      {
        id: 'x-en-y-verwisseld',
        f: (v) => (x1 !== y1 && zelfde(v, 0, y1, x1)) || (x2 !== y2 && zelfde(v, 2, y2, x2)),
        m: 'Je hebt x en y verwisseld. Een punt schrijf je als (x, y): eerst de x, dan de y.',
      },
      {
        id: 'links-en-rechts-verwisseld',
        f: (v) => zelfde(v, 0, x2, y2) && zelfde(v, 2, x1, y1),
        m: 'Je snijpunten kloppen, maar staan in de verkeerde velden. Het linker snijpunt heeft de kleinste x.',
      },
      ...(assen.length
        ? [
            {
              id: 'snijpunt-met-as',
              f: (v) => assen.some(([x, y]) => zelfde(v, 0, x, y) || zelfde(v, 2, x, y)),
              m: 'Dit punt ligt op de y-as. Zoek de punten waar de lijn en de parabool elkaar snijden.',
            },
          ]
        : []),
    ],
    // Met de formules als tekst: in beide snijpunten zijn de y-waarden gelijk, en bij geen andere hele x
    // van −20 tot en met 20.
    v: () => {
      const lijnY = (x) => vulIn(lijn, x);
      return (
        Array.from({ length: 41 }, (_, i) => i - 20)
          .filter((x) => near(narekenen(f, x), lijnY(x), 1e-9))
          .join() === `${x1},${x2}` &&
        near(lijnY(x1), y1) &&
        near(lijnY(x2), y2) &&
        // Ook de hoek, met de helling uit de formules zoals ze in de vraag staan.
        [x1, x2].every(
          (x) =>
            hoek((narekenen(f, x + 0.001) - narekenen(f, x - 0.001)) / 0.002, lijnY(1) - lijnY(0)) >
            MIN_HOEK - 0.1,
        )
      );
    },
  };
}

// ---------------------------------------------------------------------------------------------------
// 414 Een boog in een eigen verhaal. x is de afstand in meter tot het midden (links negatief) en h de
// hoogte in meter. h = −ax² + H, dus de boog staat op de grond bij x = −r en x = r, met H = a · r².

const BOGEN = [
  {
    t: 'Bij de finish van een sponsorloop staat een boog van ballonnen.',
    ar: [
      [0.25, 4],
      [0.5, 3],
      [0.4, 3],
      [0.2, 5],
    ],
    door: [
      ['een praalwagen', 2, 2.8, 5.1],
      ['een vrachtwagen met spullen', 2, 2.8, 4],
      ['een versierde feestwagen', 3, 2.5, 4.9],
    ],
  },
  {
    t: 'In een hoge heg is een doorgang in de vorm van een boog.',
    ar: [
      [0.75, 2],
      [0.6, 2],
      [0.5, 2],
      [0.3, 3],
    ],
    door: [
      ['een man op stelten', 1, 2.2, 3],
      ['een paard met een ruiter', 1, 2.2, 2.9],
      ['een kleine tractor', 2, 1.4, 2.7],
    ],
  },
  {
    t: 'In een speeltuin staat een klimboog van touw en hout.',
    ar: [
      [0.5, 2],
      [0.8, 2],
      [1, 1.5],
    ],
    door: [
      ['een vader met een kind op zijn schouders', 1, 1.9, 2.8],
      ['een aanhanger met zand voor de zandbak', 2, 1, 1.8],
      ['een opgezette partytent', 2, 2, 2.8],
    ],
  },
];
const M_HALVE =
  'x is de afstand tot het midden. Iets dat door het midden gaat, heeft aan elke kant de helft van zijn breedte. Vul de halve breedte in.';

function s414boog() {
  const B = pick(BOGEN),
    [ak, r] = pick(B.ar),
    Hm = Number((ak * r * r).toFixed(6)),
    f = { a: -ak, p: 0, c: Hm },
    soort = pick(['hoogte', 'hoogste', 'breedte', 'door']),
    // Een schets zonder getallen: de getallen haal je uit de formule.
    fig = graph({
      xr: [-Math.ceil(r) - 1, Math.ceil(r) + 1],
      yr: [0, Math.ceil(Hm) + 1],
      u: 20,
      sketch: true,
      yn: 'h',
      curves: [{ abc: abcVan(f), geenTop: true }],
      label: 'Schets van de boog',
    }),
    intro = `${B.t} Voor de hoogte h in meter geldt ${formule(f, 'x', 'h')}. Hierin is x de afstand in meter tot het midden van de boog, links van het midden negatief.`,
    basis = { fig };
  if (soort === 'hoogte') {
    // Een hele of halve x in de boog, waarbij h mooi uitkomt.
    const x = until(
      () => (coin() ? -1 : 1) * pick([0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4].filter((t) => t < r)),
      (x) => Number.isInteger(Number((waarde(f, x) * 100).toFixed(6))),
    );
    const h = waarde(f, x),
      kant = x < 0 ? 'links' : 'rechts';
    return {
      ...basis,
      q: T(`${intro} Hoe hoog is de boog op ${d(Math.abs(x))} meter ${kant} van het midden?`),
      fields: [F('h =', h, 'meter')],
      hint: T(
        `${kant === 'links' ? `Links van het midden is x negatief: x = ${d(x)}. ` : ''}Vul x in de formule in. Reken eerst het kwadraat uit.`,
      ),
      steps: [
        invul(f, x, 'x', 'h'),
        `Op ${d(Math.abs(x))} meter ${kant} van het midden is de boog ${d(h)} meter hoog.`,
      ],
      traps: valkuilen([h], foutenY(f, x)),
      v: () => near(narekenen(f, x), h, 1e-9) && h > 0 && h < Hm,
    };
  }
  if (soort === 'hoogste')
    return {
      ...basis,
      q: T(`${intro} Hoe hoog is het hoogste punt van de boog?`),
      fields: [F('h =', Hm, 'meter')],
      hint: T('Het hoogste punt is in het midden van de boog. Daar is x = 0.'),
      steps: [
        'Het hoogste punt is in het midden van de boog, bij x = 0.',
        `x = 0 geeft h = ${d(-ak)} * 0^2 + ${d(Hm)} = 0 + ${d(Hm)} = ${d(Hm)}`,
        `Het hoogste punt van de boog is ${d(Hm)} meter hoog.`,
      ],
      traps: valkuilen(
        [Hm],
        [
          {
            id: 'getal-voor-kwadraat',
            w: [
              [0, ak],
              [0, -ak],
            ],
            m: 'Dat is het getal voor het kwadraat. Het hoogste punt vind je door x = 0 in te vullen.',
          },
          {
            id: 'breedte-in-plaats-van-hoogte',
            w: [
              [0, r],
              [0, 2 * r],
            ],
            m: 'Dat is een afstand op de grond. De hoogte vind je door x = 0 in te vullen.',
          },
        ],
      ),
      // De hoogte in het midden is groter dan ernaast, en de boog staat op de grond bij x = r.
      v: () =>
        near(narekenen(f, 0), Hm, 1e-9) &&
        narekenen(f, 0.5) < Hm &&
        narekenen(f, -0.5) < Hm &&
        near(narekenen(f, r), 0, 1e-9),
    };
  if (soort === 'breedte') {
    // Op de grond, of op een hoogte k waar de halve breedte s een hele of halve meter is.
    const s = until(
        () => (coin() ? r : pick([0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4].filter((t) => t < r))),
        (s) => Number.isInteger(Number((waarde(f, s) * 100).toFixed(6))),
      ),
      k = waarde(f, s),
      { rijen, S } = terugRegels(f, k, 'x');
    return {
      ...basis,
      q: T(
        `${intro} Hoe breed is de boog ${k ? `op een hoogte van ${d(k)} meter` : 'op de grond'}?`,
      ),
      fields: [F('De breedte is', 2 * s, 'meter')],
      hint: T(
        `Bereken bij welke x de hoogte ${d(k)} meter is. Er zijn twee antwoorden: links en rechts van het midden. De breedte is de afstand daartussen.`,
      ),
      steps: [
        ...rijen,
        `x = ${d(s)} of x = ${d(-s)}, want ${d(s)}^2 = ${d(S)} en (${d(-s)})^2 = ${d(S)}`,
        `De breedte is ${d(s)} + ${d(s)} = ${d(2 * s)} meter.`,
      ],
      traps: valkuilen(
        [2 * s],
        [
          {
            id: 'halve-breedte',
            w: [[0, s]],
            m: 'Dit is de afstand van het midden tot één kant. De boog loopt ook nog net zo ver naar de andere kant.',
          },
          {
            id: 'wortel-vergeten',
            w: [
              [0, S],
              [0, 2 * S],
            ],
            m: gewoon(`x^2 = ${d(S)}. Zoek nu de getallen die in het kwadraat ${d(S)} geven.`),
          },
        ],
      ),
      v: () =>
        [s, -s].every((x) => near(narekenen(f, x), k, 1e-9)) &&
        regelsKloppen([`${d(s)}^2 = ${d(S)}`], S),
    };
  }
  // Past iets erdoor? Het gaat precies door het midden, dus de zijkant is op de halve breedte. Het is
  // net iets lager of hoger dan de boog daar, zodat je echt moet rekenen.
  // Elk voorwerp heeft een eigen laagste en hoogste hoogte, zodat het verhaal kan.
  const [wat, w, hoog] = until(
      () => {
        const [wat, w, min, max] = pick(B.door);
        return [
          wat,
          w,
          rd(waarde(f, w / 2) + pick([-0.3, -0.2, -0.1, 0.1, 0.2, 0.3]), 1),
          min,
          max,
        ];
      },
      ([, w, hoog, min, max]) =>
        w / 2 < r &&
        Number.isInteger(Number((waarde(f, w / 2) * 100).toFixed(6))) &&
        Math.abs(waarde(f, w / 2) - hoog) >= 0.05 &&
        hoog >= min &&
        hoog <= max,
    ),
    x = w / 2,
    h = waarde(f, x),
    past = h > hoog,
    ja = past ? 'ja' : 'nee';
  return {
    ...basis,
    q: T(
      `${intro} Past ${wat} van ${d(w)} meter breed en ${d(hoog)} meter hoog door de boog? Het gaat precies door het midden.`,
    ),
    fields: [
      {
        ...F(`Op x = ${d(x)} is de boog`, h, 'meter hoog'),
        label: `De hoogte van de boog bij x = ${d(x)}`,
      },
      { sel: ['ja', 'nee'], a: ja, pre: 'Past het erdoor?', label: 'Past het erdoor?', br: true },
    ],
    hint: T(
      `Het gaat door het midden, dus de zijkant is op de helft van ${d(w)} meter van het midden. Bereken de hoogte van de boog daar, en vergelijk die met ${d(hoog)} meter.`,
    ),
    steps: [
      `De zijkant is op ${d(w)} : 2 = ${d(x)} meter van het midden.`,
      invul(f, x, 'x', 'h'),
      `Daar is de boog ${d(h)} meter hoog. Dat is ${past ? 'meer' : 'minder'} dan ${d(hoog)} meter, dus ${wat} past ${past ? '' : 'niet '}door de boog.`,
    ],
    traps: valkuilen(
      [h, ja],
      [
        { id: 'hele-breedte-ingevuld', w: [[0, waarde(f, w)]], m: M_HALVE },
        ...foutenY(f, x),
        {
          id: 'verkeerd-vergeleken',
          kies: [1, past ? 'nee' : 'ja'],
          m: `Vergelijk de hoogte van de boog op ${d(x)} meter van het midden met de hoogte van ${wat}. Is de boog daar hoger, dan past het.`,
        },
      ],
    ),
    v: () => near(narekenen(f, x), h, 1e-9) && narekenen(f, w / 2) - hoog > 0 === past,
  };
}

// ---------------------------------------------------------------------------------------------------
// 422 Stangen tussen een boog en een loopdek: de lengte is de hoogte van de boog min die van het dek.

const BRUGGEN = [
  'Over een kanaal ligt een loopbrug met een boog.',
  'Een fietsbrug hangt aan een boog boven een rivier.',
  'Boven een vaart staat een brug met een boog en stalen stangen.',
];

function s422stang() {
  const t = pick(BRUGGEN),
    ak = pick([0.05, 0.1, 0.2]),
    H = pick([8, 9, 10, 12]),
    dek = ri(2, 4),
    f = { a: -ak, p: 0, c: H },
    twee = coin();
  // De stangen staan waar de boog boven het dek is, op een heel aantal meter van het midden.
  const max = Math.floor(Math.sqrt((H - dek) / ak) - 0.5),
    plekken = Array.from({ length: max }, (_, i) => i + 1);
  const x1 = pick(plekken.slice(0, -1)),
    x2 = pick(plekken.filter((x) => x > x1)),
    lang = (x) => Number((waarde(f, x) - dek).toFixed(6)),
    ans = twee ? Number((lang(x1) - lang(x2)).toFixed(6)) : lang(x1),
    r = Math.sqrt(H / ak),
    fig = graph({
      xr: [-Math.ceil(r) - 1, Math.ceil(r) + 1],
      yr: [0, H + 1],
      u: Math.min(20, 280 / (2 * Math.ceil(r) + 2)),
      sketch: true,
      yn: 'h',
      curves: [{ abc: abcVan(f), geenTop: true }],
      lines: [{ a: 0, b: dek }],
      label: 'Schets van de boog en het loopdek',
    });
  const intro = `${t} Voor de hoogte h in meter boven het water geldt ${formule(f, 'x', 'h')}. Hierin is x de afstand in meter tot het midden. Het loopdek ligt ${dek} meter boven het water. Stalen stangen lopen recht omhoog van het dek naar de boog.`;
  return {
    q: T(
      twee
        ? `${intro} Er staat een stang op ${x1} meter en een stang op ${x2} meter van het midden. Hoeveel meter is de eerste langer dan de tweede?`
        : `${intro} Hoe lang is de stang op ${x1} meter van het midden?`,
    ),
    fig,
    fields: [F(twee ? 'Het verschil is' : 'De stang is', ans, 'meter.')],
    hint: T(
      'Bereken met de formule hoe hoog de boog op die plek is. De stang begint pas op het loopdek, dus trek de hoogte van het dek ervan af.',
    ),
    steps: [
      invul(f, x1, 'x', 'h'),
      `De stang op ${x1} meter: ${d(waarde(f, x1))} - ${dek} = ${d(lang(x1))} meter`,
      ...(twee
        ? [
            invul(f, x2, 'x', 'h'),
            `De stang op ${x2} meter: ${d(waarde(f, x2))} - ${dek} = ${d(lang(x2))} meter`,
            `Het verschil: ${d(lang(x1))} - ${d(lang(x2))} = ${d(ans)} meter`,
          ]
        : []),
    ],
    traps: valkuilen(
      [ans],
      [
        {
          id: 'dek-vergeten',
          w: twee ? [] : [[0, waarde(f, x1)]],
          m: 'Dat is de hoogte van de boog boven het water. De stang begint pas op het loopdek.',
        },
        {
          id: 'dek-opgeteld',
          w: twee ? [] : [[0, waarde(f, x1) + dek]],
          m: 'Het loopdek ligt onder de stang. Trek de hoogte van het dek van de boog af.',
        },
        {
          id: 'stang-in-plaats-van-verschil',
          w: twee
            ? [
                [0, lang(x1)],
                [0, lang(x2)],
              ]
            : [],
          m: 'Dat is de lengte van één stang. Trek de twee lengtes van elkaar af.',
        },
      ],
    ),
    // De hoogte in de formule, met reken nagerekend, min het dek.
    v: () => near(narekenen(f, x1) - (twee ? narekenen(f, x2) : dek), ans, 1e-9) && ans > 0,
  };
}

export default {
  slug: 'parabolen-tekenen-en-aflezen',
  title: 'Parabolen tekenen en aflezen',
  intro:
    'De grafiek bij een kwadratische formule is een parabool: een dalparabool of een bergparabool. Hier maak je een tabel en teken je de parabool, zie je het verschil tussen lineair en kwadratisch, kies je de grafiek bij een formule, lees je snijpunten af en reken je aan een boog.',
  description:
    'Parabolen tekenen en aflezen: tabel en grafiek bij een kwadratische formule, lineair of kwadratisch, snijpunten aflezen en een boog. Gratis met uitleg.',
  videos: {},
  rek: 'simpel',
  skills: [
    [410, 'Een parabool tekenen', s410tekenen],
    [411, 'Lineair of kwadratisch', s411soort],
    [412, 'Welke grafiek hoort bij de formule?', s412kiezen],
    [413, 'Snijpunten van een lijn en een parabool aflezen', s413snijpunten],
    [414, 'Een boog in een verhaal', s414boog],
    [422, 'Stangen onder een boog', s422stang],
  ],
  learn: [
    {
      t: 'Een parabool tekenen',
      p: ['De grafiek bij een kwadratische formule teken je zo:'],
      how: [
        'Maak een tabel met zeven punten, met x van -3 tot en met 3. Bij een formule als y = (x - 1)^2 neem je x rond 1: van -2 tot en met 4.',
        'Zet de punten in een assenstelsel.',
        'Teken een vloeiende kromme door de punten, zonder rechte stukken, en zet de formule erbij.',
      ],
      ex: {
        q: T('Teken de grafiek van y = x^2 - 5.'),
        steps: [
          H(
            dt(
              [
                ['x', '-3', '-2', '-1', '0', '1', '2', '3'],
                ['y', '4', '-1', '-4', '-5', '-4', '-1', '4'],
              ],
              'Tabel bij y = x² − 5',
            ),
          ),
          H(
            roosterFig(
              { a: 1, p: 0, c: -5 },
              [-3, -2, -1, 0, 1, 2, 3].map((x) => [x, x * x - 5]),
            ),
          ),
        ],
      },
      watch:
        'De grafiek is een {{parabool|parabool}}. Zonder min voor het kwadraat is het een {{dalparabool|dalparabool}}, met een laagste punt. Met een min ervoor is het een {{bergparabool|bergparabool}}, met een hoogste punt.',
    },
    {
      t: 'Lineair of kwadratisch',
      p: [
        'Bij een lineaire formule, zoals y = 2x + 3, is de grafiek een rechte lijn. Twee punten zijn genoeg om hem te tekenen. In de tabel gaat y steeds met hetzelfde getal omhoog of omlaag.',
        'Bij een kwadratische formule, zoals y = 2x^2 + 3, is de grafiek een parabool. Daarvoor maak je een tabel met zeven punten. Bij y = 2x^2 + 3 geven x = 2 en x = -2 hetzelfde kwadraat, dus de tabel is symmetrisch rond x = 0. Bij y = (x - 1)^2 maak je de tabel rond x = 1: dan is hij daar symmetrisch.',
      ],
      watch: '2x is 2 * x, en x^2 is x * x. Alleen in x^2 staat een kwadraat.',
    },
    {
      t: 'Snijpunten aflezen',
      p: [
        'Staan een lijn en een parabool in één figuur, dan snijden ze elkaar vaak in twee punten. Lees bij elk snijpunt eerst x af en dan y, en schrijf het punt als (x, y).',
        'Controleer een snijpunt door x in allebei de formules in te vullen: je krijgt twee keer dezelfde y.',
      ],
    },
    {
      t: 'Een boog in een verhaal',
      p: [
        'Een boog heeft vaak een formule als h = -0,5x^2 + 8. Hierin is x de afstand tot het midden, en h de hoogte.',
        'Het hoogste punt is in het midden, bij x = 0: h = 8. Op de grond is h = 0. Dan is -0,5x^2 + 8 = 0, dus x^2 = 16 en x = 4 of x = -4. De boog is dan 4 + 4 = 8 meter breed.',
        'Past iets van 2 meter breed door het midden? Dan is de zijkant op 1 meter van het midden. Vul dus x = 1 in, en niet x = 2.',
      ],
    },
  ],
};
