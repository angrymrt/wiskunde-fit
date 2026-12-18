// Onderwerp: Snijpunten van een parabool en een lijn. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
import { ri, nz, pick, coin, near, d, rd, ap, sg, Q, dlin, isNice, until, gcd } from '../math.js';
import {
  F,
  RF,
  H,
  needRound,
  orFields,
  quad,
  byFactor,
  solveSteps,
  scaleText,
  intRoots,
  fillQuad,
  term,
  lijst,
  rootsOf,
  abcRegel,
  dRegel,
  abcRegels,
  oplosTraps,
  vast,
} from './shared.js';
import { graph } from '../figures.js';
import { T } from '../typeset.js';
import { TS } from '../tussenstappen.js';

// De namen van de twee functies.
const PAREN = [
  ['f', 'g'],
  ['f', 'g'],
  ['g', 'h'],
  ['f', 'h'],
];
// Een melding na een valkuil is gewone tekst, dus met een echt minteken.
const mn = (x) => String(typeof x === 'number' ? d(x) : x).replace(/-/g, '−');
// De waarde van ax² + bx + c bij x, met Horner: anders dan in de uitwerking, voor de controle v.
const horner = ([a, b, c], x) => (a * x + b) * x + c;
// Of de ingevulde getallen precies deze getallen zijn, in welke volgorde ook.
const zelfde = (v, w) => {
  const a = [...v].sort((p, q) => p - q),
    b = [...w].sort((p, q) => p - q);
  return a.length === b.length && a.every((x, i) => near(x, b[i]));
};
// Een punt zoals in het boek: A(−3, 0).
const punt = (P, x, y) => `${P}(${d(x)}, ${d(y)})`;

// --- De stappen ---

// L − R, met de getallen netjes afgerond.
const verschil = (L, R) => L.map((c, i) => rd(c - R[i], 6));
// De termen van het rechterlid naar het linkerlid, zoals bij Kwadratische vergelijkingen. L en R zijn
// [a, b, c]; een lijn y = px + q is [0, p, q].
function naarLinks(L, R) {
  const moved = [0, 1, 2].filter((i) => R[i]),
    ts = moved.map((i) => term(R[i], i)),
    back = moved.map((i) => term(-R[i], i));
  return [
    `Breng ${lijst(ts)} naar het {{lid|linkerlid}}. Daarbij verandert ${lijst(ts.map((t, j) => `${t} in ${back[j]}`))}.`,
    `${quad(verschil(L, R))} = 0`,
  ];
}
// De stappen van L = R tot de oplossingen r en s, met L − R = k(x − r)(x − s) en k een geheel getal.
function oplosStappen(L, R, [r, s]) {
  const k = verschil(L, R)[0];
  return [
    ...naarLinks(L, R),
    ...(k !== 1 ? [scaleText(Q(k)), `${quad([1, -(r + s), r * s])} = 0`] : []),
    ...solveSteps(
      [
        [1, -r],
        [1, -s],
      ].sort(byFactor),
    ),
  ];
}
// Een lijn invullen, zoals in het boek: g(-3) = 3*-3 + 9 = 0.
function lijnIn(n, [, p, q], x) {
  const y = rd(p * x + q, 6);
  // Bij x = 0 meteen het getal, zoals bij het snijpunt met de y-as: g(0) = 9.
  if (!p || !x) return `${n}(${d(x)}) = ${d(q)}`;
  const s =
    (p === 1 ? d(x) : p === -1 ? (x < 0 ? `-(${d(x)})` : `-${d(x)}`) : `${d(p)}*${d(x)}`) +
    (q ? sg(q) : '');
  return `${n}(${d(x)}) = ${s}${s === d(y) ? '' : ` = ${d(y)}`}`;
}

// --- Valkuilen ---

// De valkuilen bij de x-coördinaten van de snijpunten van L en R. xs haalt uit de ingevulde waarden
// de x-coördinaten. Elke valkuil hoort bij andere getallen, anders zegt de tweede nooit iets.
function xTraps(L, R, right, [f, g], xs = (v) => v, zonder = []) {
  const LR = verschil(L, R),
    k = LR[0],
    out = [],
    n = right.find((x) => x !== 0),
    add = (id, wrong, m) => {
      if (zonder.includes(id) || !wrong || zelfde(wrong, right)) return;
      if (out.some((t) => zelfde(t.wrong, wrong))) return;
      out.push({ id, wrong, f: (v) => zelfde(xs(v), wrong), m });
    };
  add(
    'teken-omgedraaid',
    right.map((x) => -x),
    `Let op het teken: x ${n < 0 ? '+' : '−'} ${Math.abs(n)} = 0 geeft x = ${mn(n)}.`,
  );
  add(
    'teken-bij-overbrengen',
    intRoots(L.map((c, i) => c + R[i])),
    'Let op het teken bij het overbrengen. Breng je een term naar het linkerlid, dan krijgt die het andere teken.',
  );
  add(
    'snijpunten-met-x-as',
    intRoots(L),
    `Je hebt ${f}(x) = 0 opgelost. Dat geeft de snijpunten met de x-as. Los ${R[0] || R[1] ? `${f}(x) = ${g}(x)` : `${f}(x) = ${mn(R[2])}`} op.`,
  );
  if (k !== 1)
    add(
      'niet-alle-termen',
      intRoots([1, LR[1], LR[2]]),
      `${mn(scaleText(Q(k)).replace('.', ''))}, niet alleen de term met x².`,
    );
  return out.map(({ id, f: t, m }) => ({ id, f: t, m }));
}
// De valkuilen bij twee punten, zoals A en B. v is [xA, yA, xB, yB].
function puntTraps([P, R], [[xa, ya], [xb, yb]]) {
  const ps = [
      [xa, ya],
      [xb, yb],
    ],
    out = [
      {
        id: 'volgorde-a-b',
        f: (v) => near(v[0], xb) && near(v[2], xa),
        m: `${P} ligt links van ${R}, dus ${P} heeft de kleinste x-coördinaat.`,
      },
    ];
  if (ps.some(([x, y]) => !near(x, y)))
    out.push({
      id: 'x-en-y-verwisseld',
      f: (v) => ps.some(([x, y], i) => !near(x, y) && near(v[2 * i], y) && near(v[2 * i + 1], x)),
      m: 'In een punt staat eerst de x-coördinaat en daarna de y-coördinaat.',
    });
  if (!near(ya, 0) || !near(yb, 0))
    out.push({
      id: 'y-vergeten',
      f: (v) => near(v[0], xa) && near(v[2], xb) && near(v[1], 0) && near(v[3], 0),
      m: 'De x-coördinaten kloppen. Vul elke x nog in, dan krijg je de y-coördinaat.',
    });
  return out;
}

// --- Velden en figuren ---

// De velden voor een punt: P( x , y ).
const puntVelden = (P, x, y, br = false) => [
  { ...F(`${P}(`, x, ','), label: `x-coördinaat van ${P}`, ...(br ? { br } : {}) },
  { ...F('', y, ')'), label: `y-coördinaat van ${P}` },
];

// Waar de naam van een punt komt: in de grootste open ruimte tussen de grafieken en assen door
// het punt. Elke grafiek door het punt geeft twee richtingen, en de naam staat midden tussen de
// twee richtingen die het verst uit elkaar liggen. Alles in pixels, met y naar beneden.
function naamPlek(p, curves, lines, u, ys) {
  const hoeken = [],
    richting = (m) => {
      const a = Math.atan2((-m * u) / ys, u);
      hoeken.push(a, a > 0 ? a - Math.PI : a + Math.PI);
    };
  for (const { abc } of curves)
    if (near(horner(abc, p.x), p.y, 1e-6)) richting(2 * abc[0] * p.x + abc[1]);
  for (const { a, b } of lines) if (near(a * p.x + b, p.y, 1e-6)) richting(a);
  if (near(p.y, 0)) richting(0);
  if (near(p.x, 0)) hoeken.push(Math.PI / 2, -Math.PI / 2);
  if (!hoeken.length) return [6, -7];
  hoeken.sort((a, b) => a - b);
  let best = 0,
    mid = 0;
  hoeken.forEach((a, i) => {
    const b = i + 1 < hoeken.length ? hoeken[i + 1] : hoeken[0] + 2 * Math.PI;
    if (b - a > best) [best, mid] = [b - a, (a + b) / 2];
  });
  // Het midden van de letter op 14 pixels van het punt. De tekst begint links onderaan.
  return [Math.round(14 * Math.cos(mid) - 4.5), Math.round(14 * Math.sin(mid) + 4.5)];
}
// De maten van een schets: van x0 tot x1, yr in hokjes, u pixels per hokje en ys1 de y per hokje.
// De schets is ongeveer 0,8 keer zo hoog als breed, met de top van elke parabool erin.
function maten(curves, marks) {
  const tops = curves.map(({ abc }) => {
      const x = -abc[1] / (2 * abc[0]);
      return [x, horner(abc, x)];
    }),
    xs = [0, ...marks.map((p) => p.x), ...tops.map((t) => t[0])],
    x0 = Math.floor(Math.min(...xs)) - 2,
    x1 = Math.ceil(Math.max(...xs)) + 2,
    ys = [0, ...marks.map((p) => p.y), ...tops.map((t) => t[1])],
    lo = Math.min(...ys),
    hi = Math.max(...ys),
    ys1 = (hi - lo || 1) / ((x1 - x0) * 0.8),
    u = 240 / (x1 - x0);
  return { x0, x1, yr: [lo / ys1 - 1.5, hi / ys1 + 1.5], u, ys1 };
}
// Of de gemarkeerde punten in de schets ver genoeg uit elkaar liggen voor hun namen.
function leesbaar(curves, marks) {
  const { u, ys1 } = maten(curves, marks);
  return marks.every((p, i) =>
    marks.slice(i + 1).every((q) => Math.hypot((p.x - q.x) * u, ((p.y - q.y) * u) / ys1) >= 22),
  );
}
// Waar de namen van de grafieken staan: aan de linker- of de rechterkant van de schets, waar de
// grafiek nog in beeld is. Van alle keuzes de keuze waarbij de namen het verst van elkaar en van
// de punten af staan.
function namenPlek(fns, marks, { x0, x1, yr, u, ys1 }) {
  const px = (x, y) => [(x - x0) * u, (yr[1] - y / ys1) * u],
    inBeeld = (fn, x) => fn(x) / ys1 >= yr[0] + 0.8 && fn(x) / ys1 <= yr[1] - 0.8,
    rand = (fn, van, stap) => {
      for (let k = 0; k <= 200; k++) {
        const x = van + (stap * k * (x1 - x0)) / 200;
        if (inBeeld(fn, x)) return x;
      }
      return null;
    },
    kanten = fns.map((fn) =>
      [rand(fn, x0 + 0.3, 1), rand(fn, x1 - 0.3, -1)].filter((x) => x !== null),
    ),
    // Ook de letters x, y en O bij de assen staan in de weg.
    punten = [...marks.map((p) => px(p.x, p.y)), px(0, yr[1] * ys1), px(x1, 0), px(0, 0)];
  let best = null,
    score = -1;
  const probeer = (i, keuze) => {
    if (i === fns.length) {
      const ns = keuze.map((x, j) => {
        const [a, b] = px(x, fns[j](x));
        return [a, b - 12];
      });
      let s = Infinity;
      ns.forEach((n, j) => {
        for (const m of [...ns.slice(j + 1), ...punten])
          s = Math.min(s, Math.hypot(n[0] - m[0], n[1] - m[1]));
      });
      if (s > score) [best, score] = [keuze, s];
      return;
    }
    for (const x of kanten[i].length ? kanten[i] : [undefined]) probeer(i + 1, [...keuze, x]);
  };
  probeer(0, []);
  return best;
}
// Een schets van parabolen en lijnen met de gemarkeerde punten, zonder getallen: de coördinaten
// zijn het antwoord. curves zijn { abc, name }, lines { a, b, name }.
function schets({ curves = [], lines = [], marks, label }) {
  const m = maten(curves, marks),
    { x0, x1, yr, u, ys1 } = m,
    benoemd = [
      ...curves.filter((k) => k.name).map((k) => (x) => horner(k.abc, x)),
      ...lines.filter((l) => l.name).map((l) => (x) => l.a * x + l.b),
    ],
    at = namenPlek(benoemd, marks, m);
  // De namen in dezelfde volgorde als in benoemd: eerst de parabolen, dan de lijnen.
  let n = 0;
  const plek = (g) => {
    if (!g.name) return {};
    const x = at[n++];
    return x === undefined ? {} : { at: x };
  };
  return graph({
    xr: [x0, x1],
    yr,
    u,
    ys: ys1,
    sketch: true,
    curves: curves.map((k, i) => ({ ...k, c: i + 1, ...plek(k) })),
    lines: lines.map((l) => ({ ...l, c: 3, ...plek(l) })),
    pts: marks.map((p) => ({ ...p, off: naamPlek(p, curves, lines, u, ys1) })),
    label,
  });
}

// --- Een parabool en een lijn kiezen ---

// Een parabool L en een lijn R = [0, p, q] met twee gehele snijpunten r < s:
// L − R = k(x − r)(x − s). Bij een horizontale lijn is p = 0. extra is een eis van de vraag.
function kiesParabool(lijn, extra = () => true) {
  return until(
    () => {
      const k = pick([1, 1, 1, 1, -1, -1, 2, -2, 3]),
        r = ri(-6, 6),
        s = ri(-6, 6),
        p = lijn === 'horizontaal' ? 0 : nz(-5, 5),
        q = lijn === 'horizontaal' ? nz(-9, 9) : ri(-9, 9);
      return { k, r, s, L: [k, p - k * (r + s), q + k * r * s], R: [0, p, q] };
    },
    (o) =>
      o.r < o.s &&
      o.r !== -o.s &&
      Math.abs(o.L[1]) <= 12 &&
      Math.abs(o.L[2]) <= 20 &&
      [o.r, o.s].every((x) => Math.abs(horner(o.R, x)) <= 25) &&
      leesbaar(
        [{ abc: o.L }],
        [o.r, o.s].map((x) => ({ x, y: horner(o.R, x) })),
      ) &&
      extra(o),
  );
}
// De vraag en de figuur bij een parabool en een lijn.
function opgave(f, g, L, R) {
  const hor = !R[1];
  return {
    tekst: hor
      ? `Gegeven is de functie ${f}(x) = ${quad(L)}. De grafiek van ${f} en de lijn y = ${R[2]}`
      : `Gegeven zijn de functies ${f}(x) = ${quad(L)} en ${g}(x) = ${quad(R)}. De grafieken van ${f} en ${g}`,
    vgl: hor ? `${f}(x) = ${R[2]}` : `${f}(x) = ${g}(x)`,
  };
}
function lijnFig(f, g, L, R, marks) {
  const hor = !R[1];
  return schets({
    curves: [{ abc: L, name: f }],
    lines: [{ a: R[1], b: R[2], ...(hor ? {} : { name: g }) }],
    marks,
    label: hor
      ? `Schets van de grafiek van ${f} en de lijn y = ${mn(R[2])}, met de snijpunten ${lijst(marks.map((p) => p.label))}`
      : `Schets van de grafieken van ${f} en ${g}, met de snijpunten ${lijst(marks.map((p) => p.label))}`,
  });
}

// --- 337 De x-coördinaten van de snijpunten ---

function s337x() {
  const { r, s, L, R } = kiesParabool('schuin'),
    [f, g] = pick(PAREN),
    { tekst, vgl } = opgave(f, g, L, R);
  return {
    q: T(`${tekst} snijden elkaar in twee punten. Bereken de x-coördinaten van die punten.`),
    fields: orFields([r, s]),
    tussenstappen: TS([verschil(L, R)]),
    hint: T(
      `In een {{snijpunt|snijpunt}} zijn de functiewaarden gelijk. Los ${vgl} op: maak het {{lid|rechterlid}} 0 en {{ontbinden-in-factoren|ontbind}} in factoren.`,
    ),
    steps: [`${vgl} geeft ${quad(L)} = ${quad(R)}`, ...oplosStappen(L, R, [r, s])],
    traps: xTraps(L, R, [r, s], [f, g]),
    rek: 'simpel',
    // Elke oplossing ingevuld in beide formules, en een kwadratische vergelijking heeft er hoogstens twee.
    v: () =>
      r !== s &&
      L[0] !== 0 &&
      [r, s].every((x) => near(L[0] * x * x + L[1] * x + L[2], R[1] * x + R[2])),
  };
}

// --- 338 De snijpunten als punten ---

function s338punten() {
  const lijn = pick(['schuin', 'schuin', 'schuin', 'horizontaal']),
    { r, s, L, R } = kiesParabool(lijn),
    hor = lijn === 'horizontaal',
    [f, g] = pick(PAREN),
    { tekst, vgl } = opgave(f, g, L, R),
    [ya, yb] = [r, s].map((x) => rd(R[1] * x + R[2], 6));
  return {
    q: T(
      `${tekst} snijden elkaar in A en B, met A links van B. Bereken de coördinaten van A en B.`,
    ),
    fig: lijnFig(f, g, L, R, [
      { x: r, y: ya, label: 'A' },
      { x: s, y: yb, label: 'B' },
    ]),
    fields: [...puntVelden('A', r, ya), ...puntVelden('B', s, yb, true)],
    compact: true,
    tussenstappen: TS([verschil(L, R)]),
    hint: T(
      hor
        ? `Op de lijn y = ${R[2]} is y altijd ${R[2]}. Los ${vgl} op.`
        : `In een {{snijpunt|snijpunt}} zijn de functiewaarden gelijk. Los ${vgl} op en vul daarna elke x in bij ${g}.`,
    ),
    steps: [
      `${vgl} geeft ${quad(L)} = ${quad(R)}`,
      ...oplosStappen(L, R, [r, s]),
      ...(hor
        ? [`A en B liggen op de lijn y = ${R[2]}, dus ${punt('A', r, ya)} en ${punt('B', s, yb)}.`]
        : [
            `${lijnIn(g, R, r)}, dus ${punt('A', r, ya)}.`,
            `${lijnIn(g, R, s)}, dus ${punt('B', s, yb)}.`,
          ]),
    ],
    traps: [
      ...puntTraps(
        ['A', 'B'],
        [
          [r, ya],
          [s, yb],
        ],
      ),
      ...xTraps(L, R, [r, s], [f, g], (v) => [v[0], v[2]]),
    ],
    rek: 'simpel',
    // De y uit de parabool, en niet uit de lijn zoals in de uitwerking.
    v: () =>
      r < s &&
      [
        [r, ya],
        [s, yb],
      ].every(([x, y]) => near(horner(L, x), y) && near(R[1] * x + R[2], y)),
  };
}

// --- 339 Twee parabolen ---

// Met de eenvoudigste formule reken je de y uit: die met de kleinste getallen.
const eenvoudig = (abc) => abc.reduce((t, c) => t + Math.abs(c), 0);
function s339parabolen() {
  // Soms valt x² weg, zoals in het boek: dan is er één snijpunt.
  const lineair = coin() && coin();
  const { L, R, rs } = until(
    () => {
      const R = [pick([1, 1, -1, 2, -2]), ri(-6, 6), ri(-8, 8)];
      if (lineair) {
        const m = nz(-4, 4),
          r = nz(-5, 5);
        return { R, rs: [r], L: [R[0], R[1] + m, R[2] - m * r] };
      }
      const k = pick([1, 1, -1, 2, -2, 3]),
        r = ri(-5, 5),
        s = ri(-5, 5);
      return { R, rs: [r, s], L: [R[0] + k, R[1] - k * (r + s), R[2] + k * r * s] };
    },
    ({ L, R, rs }) =>
      L[0] !== 0 &&
      (rs.length === 1 || (rs[0] < rs[1] && rs[0] !== -rs[1])) &&
      Math.abs(L[1]) <= 12 &&
      Math.abs(L[2]) <= 20 &&
      rs.every((x) => Math.abs(horner(R, x)) <= 30) &&
      leesbaar(
        [{ abc: L }, { abc: R }],
        rs.map((x) => ({ x, y: horner(R, x) })),
      ),
  );
  const [f, g] = pick(PAREN),
    vgl = `${f}(x) = ${g}(x)`,
    [n, abc] = eenvoudig(R) <= eenvoudig(L) ? [g, R] : [f, L],
    ys = rs.map((x) => rd(horner(R, x), 6)),
    namen = lineair ? ['S'] : ['A', 'B'],
    LR = verschil(L, R),
    // Bij één snijpunt: de x² valt weg, en je lost een lineaire vergelijking op.
    [eerst, tweede] = naarLinks(L, R),
    lijnStappen = [
      eerst,
      'De termen met x^2 vallen tegen elkaar weg.',
      tweede,
      ...(LR[2] ? [`${dlin(LR[1], 0)} = ${d(-LR[2])}`] : []),
      ...(LR[1] !== 1 ? [`x = ${rs[0]}`] : []),
    ];
  return {
    q: T(
      `Gegeven zijn de functies ${f}(x) = ${quad(L)} en ${g}(x) = ${quad(R)}. De grafieken van ${f} en ${g} snijden elkaar ${lineair ? 'in één punt S' : 'in A en B, met A links van B'}. Bereken de coördinaten van ${lineair ? 'S' : 'A en B'}.`,
    ),
    fig: schets({
      curves: [
        { abc: L, name: f },
        { abc: R, name: g },
      ],
      marks: rs.map((x, i) => ({ x, y: ys[i], label: namen[i] })),
      label: `Schets van de grafieken van ${f} en ${g}, met ${lineair ? 'het snijpunt S' : 'de snijpunten A en B'}`,
    }),
    fields: rs.flatMap((x, i) => puntVelden(namen[i], x, ys[i], i > 0)),
    compact: true,
    tussenstappen: TS([LR]),
    hint: T(
      `In een {{snijpunt|snijpunt}} zijn de functiewaarden gelijk. Los ${vgl} op: breng alle termen naar het {{lid|linkerlid}}. Vul daarna x in bij de eenvoudigste formule.`,
    ),
    steps: [
      `${vgl} geeft ${quad(L)} = ${quad(R)}`,
      ...(lineair ? lijnStappen : oplosStappen(L, R, rs)),
      ...rs.map((x, i) => `${fillQuad(n, abc, x)}, dus ${punt(namen[i], x, ys[i])}.`),
    ],
    traps: lineair
      ? [
          ...(near(rs[0], ys[0])
            ? []
            : [
                {
                  id: 'x-en-y-verwisseld',
                  f: (v) => near(v[0], ys[0]) && near(v[1], rs[0]),
                  m: 'In een punt staat eerst de x-coördinaat en daarna de y-coördinaat.',
                },
              ]),
          {
            id: 'teken-omgedraaid',
            f: (v) => near(v[0], -rs[0]),
            m: 'Let op het teken als je het getal naar de andere kant brengt. Vul je x in beide formules in, dan moet hetzelfde uitkomen.',
          },
        ]
      : [
          ...puntTraps(
            ['A', 'B'],
            [
              [rs[0], ys[0]],
              [rs[1], ys[1]],
            ],
          ),
          ...xTraps(L, R, rs, [f, g], (v) => [v[0], v[2]]),
        ],
    rek: 'simpel',
    // Elk punt ligt op beide grafieken, met de waarde uit de andere formule dan in de uitwerking.
    v: () =>
      rs.every((x, i) => near(horner(L, x), ys[i]) && near(horner(R, x), ys[i])) &&
      (lineair ? L[0] === R[0] : L[0] !== R[0] && rs[0] < rs[1]),
  };
}

// --- 340 Alle snijpunten in een figuur ---

function s340figuur() {
  const [f, g] = pick(PAREN);
  const { k, u, w, r, s } = until(
    () => ({ k: pick([1, 1, 1, -1]), u: nz(-6, 6), w: nz(-6, 6), r: ri(-6, 6), s: ri(-6, 6) }),
    ({ k, u, w, r, s }) => {
      if (!(u < w && r < s && u !== -w && r !== -s)) return false;
      // D en E vallen niet samen met A, B of C.
      if ([r, s].some((x) => x === 0 || x === u || x === w)) return false;
      const P = [k, -k * (u + w), k * u * w],
        p = k * (r + s - u - w),
        q = horner(P, r) - p * r;
      return (
        p !== 0 &&
        Math.abs(q) <= 15 &&
        Math.abs(P[1]) <= 10 &&
        Math.abs(P[2]) <= 20 &&
        [r, s].every((x) => Math.abs(horner(P, x)) <= 20) &&
        leesbaar(
          [{ abc: P }],
          [
            { x: u, y: 0 },
            { x: w, y: 0 },
            { x: 0, y: P[2] },
            { x: r, y: horner(P, r) },
            { x: s, y: horner(P, s) },
          ],
        )
      );
    },
  );
  const P = [k, -k * (u + w), k * u * w],
    p = k * (r + s - u - w),
    G = [0, p, horner(P, r) - p * r],
    c = P[2],
    [yd, ye] = [r, s].map((x) => G[1] * x + G[2]),
    N = [1, -(u + w), u * w];
  const traps = [
    {
      id: 'volgorde-a-b',
      f: (v) => (near(v[0], w) && near(v[1], u)) || (near(v[3], s) && near(v[5], r)),
      m: 'A ligt links van B, en D links van E. Het punt dat links ligt, heeft de kleinste x-coördinaat.',
    },
    {
      id: 'teken-omgedraaid',
      f: (v) => zelfde([v[0], v[1]], [-u, -w]) || zelfde([v[3], v[5]], [-r, -s]),
      m: `Let op het teken: x ${u < 0 ? '+' : '−'} ${Math.abs(u)} = 0 geeft x = ${mn(u)}.`,
    },
    ...(k !== 1 && c
      ? [
          {
            id: 'y-as-na-delen',
            f: (v) => near(v[2], -c),
            m: `Het snijpunt met de y-as is ${f}(0). Vul x = 0 in de functie zelf in, en niet in de vergelijking na het vermenigvuldigen.`,
          },
        ]
      : []),
    ...(r !== yd || s !== ye
      ? [
          {
            id: 'x-en-y-verwisseld',
            f: (v) =>
              (r !== yd && near(v[3], yd) && near(v[4], r)) ||
              (s !== ye && near(v[5], ye) && near(v[6], s)),
            m: 'In een punt staat eerst de x-coördinaat en daarna de y-coördinaat.',
          },
        ]
      : []),
    ...xTraps(P, G, [r, s], [f, g], (v) => [v[3], v[5]], ['teken-omgedraaid']),
  ];
  return {
    q: T(
      `Gegeven zijn de functies ${f}(x) = ${quad(P)} en ${g}(x) = ${quad(G)}. De grafiek van ${f} snijdt de x-as in A en B en de y-as in C. De grafieken van ${f} en ${g} snijden elkaar in D en E. Daarbij ligt A links van B, en D links van E. Bereken de coördinaten van A, B, C, D en E.`,
    ),
    fig: schets({
      curves: [{ abc: P, name: f }],
      lines: [{ a: G[1], b: G[2], name: g }],
      marks: [
        { x: u, y: 0, label: 'A' },
        { x: w, y: 0, label: 'B' },
        { x: 0, y: c, label: 'C' },
        { x: r, y: yd, label: 'D' },
        { x: s, y: ye, label: 'E' },
      ],
      label: `Schets van de grafieken van ${f} en ${g}, met de punten A, B, C, D en E`,
    }),
    fields: [
      { ...F('A(', u, ', 0)'), label: 'x-coördinaat van A' },
      { ...F('B(', w, ', 0)'), label: 'x-coördinaat van B' },
      { ...F('C(0,', c, ')'), label: 'y-coördinaat van C' },
      ...puntVelden('D', r, yd, true),
      ...puntVelden('E', s, ye, true),
    ],
    compact: true,
    // Twee vergelijkingen: f(x) = 0 voor A en B, en f(x) = g(x) voor D en E. En x = 0 voor C.
    tussenstappen: TS([P, verschil(P, G), [0, 1, 0]]),
    hint: T(
      `Op de x-as is y = 0, dus los ${f}(x) = 0 op. Op de y-as is x = 0, dus bereken ${f}(0). Voor D en E los je ${f}(x) = ${g}(x) op.`,
    ),
    steps: [
      `${f}(x) = 0 geeft ${quad(P)} = 0`,
      ...(k !== 1 ? [scaleText(Q(k)), `${quad(N)} = 0`] : []),
      ...solveSteps(
        [
          [1, -u],
          [1, -w],
        ].sort(byFactor),
      ),
      `Dus ${punt('A', u, 0)} en ${punt('B', w, 0)}.`,
      `${fillQuad(f, P, 0)}, dus ${punt('C', 0, c)}.`,
      `${f}(x) = ${g}(x) geeft ${quad(P)} = ${quad(G)}`,
      ...oplosStappen(P, G, [r, s]),
      `${lijnIn(g, G, r)}, dus ${punt('D', r, yd)}.`,
      `${lijnIn(g, G, s)}, dus ${punt('E', s, ye)}.`,
    ],
    traps,
    rek: 'simpel',
    // Elk punt ligt op de goede grafieken, met Horner en de lijn apart.
    v: () =>
      near(horner(P, u), 0) &&
      near(horner(P, w), 0) &&
      near(horner(P, 0), c) &&
      [
        [r, yd],
        [s, ye],
      ].every(([x, y]) => near(horner(P, x), y) && near(G[1] * x + G[2], y)) &&
      u < w &&
      r < s,
  };
}

// --- 341 De lengte van een lijnstuk ---

function s341lengte() {
  const lijn = pick(['schuin', 'schuin', 'horizontaal']),
    hor = lijn === 'horizontaal',
    { r, s, L, R } = kiesParabool(lijn, (o) => Math.abs(o.R[1]) * (o.s - o.r) <= 30),
    [f, g] = pick(PAREN),
    { tekst, vgl } = opgave(f, g, L, R),
    [ya, yb] = [r, s].map((x) => rd(R[1] * x + R[2], 6)),
    dx = s - r,
    dy = Math.abs(yb - ya),
    som = dx * dx + dy * dy,
    len = Math.sqrt(som),
    [hoog, laag] = yb > ya ? [yb, ya] : [ya, yb],
    fields = [RF('AB =', len, 2)];
  const traps = hor
    ? []
    : [
        {
          id: 'wortel-vergeten',
          f: (v) => near(v[0], som),
          m: `Dat is AB². Neem nog de wortel: AB = √${som}.`,
        },
        {
          id: 'alleen-verschil-x',
          f: (v) => near(v[0], dx),
          m: 'AB loopt schuin. Gebruik de stelling van Pythagoras met het verschil in x en het verschil in y.',
        },
        ...(dy !== dx
          ? [
              {
                id: 'alleen-verschil-y',
                f: (v) => near(v[0], dy),
                m: 'AB loopt schuin. Gebruik de stelling van Pythagoras met het verschil in x en het verschil in y.',
              },
            ]
          : []),
        {
          id: 'verschillen-opgeteld',
          f: (v) => near(v[0], dx + dy),
          m: 'Tel de verschillen niet op. Met de stelling van Pythagoras is AB² = (verschil in x)² + (verschil in y)².',
        },
      ];
  return {
    q: T(
      `${tekst} snijden elkaar in A en B. Bereken de lengte van het lijnstuk AB.${needRound(fields)}`,
    ),
    fig: lijnFig(f, g, L, R, [
      { x: r, y: ya, label: 'A' },
      { x: s, y: yb, label: 'B' },
    ]),
    fields,
    tussenstappen: TS([verschil(L, R)]),
    hint: T(
      hor
        ? `Bereken eerst de x-coördinaten van A en B. A en B liggen op dezelfde hoogte.`
        : `Bereken eerst de coördinaten van A en B. Gebruik daarna de {{stelling-van-pythagoras|stelling van Pythagoras}} met het verschil in x en het verschil in y.`,
    ),
    steps: [
      `${vgl} geeft ${quad(L)} = ${quad(R)}`,
      ...oplosStappen(L, R, [r, s]),
      ...(hor
        ? [
            `A en B liggen allebei op de lijn y = ${R[2]}, dus AB is het verschil in x.`,
            `AB = ${s} - ${r} = ${dx}`,
          ]
        : [
            `${lijnIn(g, R, r)}, dus ${punt('A', r, ya)}.`,
            `${lijnIn(g, R, s)}, dus ${punt('B', s, yb)}.`,
            `Het verschil in x is ${s} - ${r} = ${dx} en het verschil in y is ${d(hoog)} - ${d(laag)} = ${d(dy)}.`,
            `AB^2 = ${dx}^2 + ${d(dy)}^2 = ${dx * dx} + ${d(dy * dy)} = ${d(som)}`,
            `AB = √${d(som)} ${isNice(len, 2) ? ap(len, 2) : `≈ ${vast(len, 2)}`}`,
          ]),
    ],
    traps,
    // De afstand uit de punten op de parabool, met Math.hypot.
    v: () =>
      near(Math.hypot(s - r, horner(L, s) - horner(L, r)), len) &&
      near(horner(L, r), R[1] * r + R[2]) &&
      near(horner(L, s), R[1] * s + R[2]),
  };
}

// --- 342 Snijpunten in een verhaal ---

// De oplossing van Ax² + Bx = 0 met de x buiten haakjes, en de andere oplossing X.
const buitenHaakjes = (A, B, X) => [
  `x(${dlin(A, B)}) = 0`,
  `x = 0 ∨ ${dlin(A, B)} = 0`,
  `x = 0 ∨ ${dlin(A, 0)} = ${d(-B)}`,
  `x = 0 ∨ x = ${d(X)}`,
];
// Een golfbal wordt vanaf de voet van een heuvel weggeslagen.
function golf() {
  const { a, m, X, b } = until(
    () => {
      const a = pick([-0.02, -0.025, -0.04, -0.05, -0.1]),
        m = pick([0.1, 0.2, 0.25, 0.4, 0.5]),
        X = ri(2, 12) * 5;
      return { a, m, X, b: rd(m - a * X, 6) };
    },
    ({ a, m, X, b }) =>
      isNice(b, 2) && b <= 2.5 && isNice(m * X, 2) && m * X <= 15 && (b * b) / (-4 * a) <= 40,
  );
  const L = [a, b, 0],
    R = [0, m, 0],
    LR = verschil(L, R),
    h = rd(m * X, 6),
    plat = rd(-b / a, 6);
  return {
    q: T(
      `Een golfbal wordt weggeslagen vanaf punt O, aan de voet van een heuvel. Voor de baan van de bal geldt h = ${quad(L)}. De helling van de heuvel is een rechte lijn met h = ${quad(R)}. Hierbij is x de horizontale afstand tot O en h de hoogte, allebei in meter. Bereken waar de bal op de heuvel neerkomt: de afstand x en de hoogte h.`,
    ),
    fields: [F('x =', X, 'meter'), F('h =', h, 'meter')],
    tussenstappen: TS([LR]),
    hint: T(
      'De bal komt op de heuvel neer als de bal en de heuvel even hoog zijn. Zet de twee formules gelijk aan elkaar en haal x buiten haakjes.',
    ),
    steps: [
      'De bal en de heuvel zijn even hoog, dus',
      `${quad(L)} = ${quad(R)}`,
      ...naarLinks(L, R),
      ...buitenHaakjes(LR[0], LR[1], X),
      `Bij x = 0 wordt de bal weggeslagen. Dus de bal komt neer bij x = ${X}.`,
      `h = ${d(m)}*${X} = ${d(h)}`,
      `Dus de bal komt ${X} meter van O neer, op een hoogte van ${d(h)} meter.`,
    ],
    traps: [
      {
        id: 'start-genomen',
        f: (v) => near(v[0], 0),
        m: 'Bij x = 0 wordt de bal weggeslagen. Daar komt hij niet neer: neem de andere oplossing.',
      },
      {
        id: 'heuvel-vergeten',
        f: (v) => Math.abs(v[0] - plat) < 0.051,
        m: 'Je hebt uitgerekend waar de bal op vlakke grond neerkomt, bij h = 0. Hier komt hij op de heuvel neer: zet de twee formules gelijk aan elkaar.',
      },
    ],
    rek: 'simpel',
    v: () => X > 0 && near(horner(L, X), h) && near(horner(R, X), h) && !near(plat, X),
  };
}
// Twee waterstralen uit dezelfde spuitmond van een fontein.
function fontein() {
  const o = until(
    () => ({
      a2: pick([-0.1, -0.2, -0.25, -0.5]),
      b2: pick([1, 1.5, 2, 2.5, 3]),
      k: pick([0.1, 0.2, 0.25, 0.5]),
      X: ri(1, 8),
      h0: pick([0, 0.5, 1, 1.5]),
    }),
    ({ a2, b2, k, X, h0 }) => {
      const b1 = b2 + k * X,
        h = horner([a2, b2, h0], X);
      return isNice(b1, 2) && b1 <= 6 && isNice(h, 2) && h >= 0.5 && (b2 * b2) / (-4 * a2) <= 12;
    },
  );
  const { a2, b2, k, X, h0 } = o,
    L = [rd(a2 - k, 6), rd(b2 + k * X, 6), h0],
    R = [a2, b2, h0],
    LR = verschil(L, R),
    h = rd(horner(R, X), 6);
  return {
    q: T(
      `Een fontein spuit twee waterstralen uit dezelfde spuitmond${h0 ? `, die ${d(h0)} meter boven het water zit` : ', die precies op het water ligt'}. Voor straal A geldt h = ${quad(L)} en voor straal B geldt h = ${quad(R)}. Hierbij is x de horizontale afstand tot de spuitmond en h de hoogte boven het water, allebei in meter. Bereken op welke afstand x en op welke hoogte h de stralen elkaar kruisen.`,
    ),
    fields: [F('x =', X, 'meter'), F('h =', h, 'meter')],
    tussenstappen: TS([LR]),
    hint: T(
      'Waar de stralen elkaar kruisen, zijn ze even hoog. Zet de twee formules gelijk aan elkaar, breng alles naar het {{lid|linkerlid}} en haal x buiten haakjes.',
    ),
    steps: [
      'De stralen zijn even hoog, dus',
      `${quad(L)} = ${quad(R)}`,
      ...naarLinks(L, R),
      ...buitenHaakjes(LR[0], LR[1], X),
      `Bij x = 0 komen de stralen allebei uit de spuitmond. Dus ze kruisen elkaar bij x = ${X}.`,
      fillQuad('h', R, X).replace(/^h\([^)]*\)/, 'h'),
      `Dus de stralen kruisen elkaar ${X} meter van de spuitmond, op een hoogte van ${d(h)} meter.`,
    ],
    traps: [
      {
        id: 'start-genomen',
        f: (v) => near(v[0], 0),
        m: 'Bij x = 0 komen de stralen allebei uit de spuitmond. Neem de andere oplossing.',
      },
    ],
    rek: 'simpel',
    v: () => X > 0 && near(horner(L, X), h) && near(horner(R, X), h) && near(horner(LR, 0), 0),
  };
}
const s342verhaal = () => pick([golf, fontein])();

// --- 389 Snijpunten met de abc-formule ---

// Een punt met afgeronde coördinaten: P( x , y ). Een y die precies uitkomt, zoals bij een horizontale lijn, blijft
// een gewoon veld.
const puntVeldenRond = (P, x, y, br = false) => [
  { ...RF(`${P}(`, x, 2, ';'), label: `x-coördinaat van ${P}`, ...(br ? { br } : {}) },
  { ...RF('', y, 2, ')'), label: `y-coördinaat van ${P}` },
];
const ggd3 = ([a, b, c]) => gcd(gcd(a, b), c);
const w2 = (x) => rd(x, 2);
// De snijpunten van L en R = [0, p, q]: x uit L − R = 0, en de y uit de lijn.
function abcSnijpunten(L, R) {
  const LR = verschil(L, R),
    D = LR[1] * LR[1] - 4 * LR[0] * LR[2],
    rs = rootsOf(LR);
  return { LR, D, rs, ys: rs && rs.map((x) => R[1] * x + R[2]) };
}
function s389abc() {
  const hor = pick(['schuin', 'schuin', 'schuin', 'horizontaal']) === 'horizontaal',
    { L, R } = until(
      () => ({
        L: [pick([1, 1, 1, -1, -1, 2, -2, 3]), ri(-6, 6), ri(-8, 8)],
        R: [0, hor ? 0 : nz(-4, 4), hor ? nz(-9, 9) : ri(-8, 8)],
      }),
      ({ L, R }) => {
        const { LR, D, rs, ys } = abcSnijpunten(L, R);
        return (
          D > 0 &&
          D <= 150 &&
          !Number.isInteger(Math.sqrt(D)) &&
          ggd3(LR) === 1 &&
          LR.every((x) => Math.abs(x) <= 12) &&
          ys.every((y) => Math.abs(y) <= 25) &&
          // Rekent de leerling met de afgeronde x verder, dan komt hij op dezelfde afgeronde y uit.
          rs.every((x, i) => w2(R[1] * w2(x) + R[2]) === w2(ys[i])) &&
          leesbaar(
            [{ abc: L }],
            rs.map((x, i) => ({ x, y: ys[i] })),
          )
        );
      },
    ),
    { LR, rs, ys } = abcSnijpunten(L, R),
    [f, g] = pick(PAREN),
    { tekst, vgl } = opgave(f, g, L, R),
    [r, s] = rs,
    [ya, yb] = ys,
    fields = [...puntVeldenRond('A', r, ya), ...puntVeldenRond('B', s, yb, true)],
    // De ingevulde x en y van A en B, de eerste twee getallen bij A en de laatste twee bij B.
    punten = [
      [r, ya],
      [s, yb],
    ],
    traps = [
      {
        id: 'volgorde-a-b',
        f: (v) => near(v[0], w2(s)) && near(v[2], w2(r)),
        m: 'A ligt links van B, dus A heeft de kleinste x-coördinaat.',
      },
      ...(punten.some(([x, y]) => w2(x) !== w2(y))
        ? [
            {
              id: 'x-en-y-verwisseld',
              f: (v) =>
                punten.some(
                  ([x, y], i) =>
                    w2(x) !== w2(y) && near(v[2 * i], w2(y)) && near(v[2 * i + 1], w2(x)),
                ),
              m: 'In een punt staat eerst de x-coördinaat en daarna de y-coördinaat.',
            },
          ]
        : []),
      // De x-coördinaten met een fout in de abc-formule: v is [xA, yA, xB, yB].
      ...oplosTraps(LR, rs, { L, R }).map((t) => ({ ...t, f: (v) => t.f([v[0], v[2]]) })),
    ];
  return {
    q: T(
      `${tekst} snijden elkaar in A en B, met A links van B. Bereken de coördinaten van A en B.${needRound(fields)}`,
    ),
    fig: lijnFig(f, g, L, R, [
      { x: r, y: ya, label: 'A' },
      { x: s, y: yb, label: 'B' },
    ]),
    fields,
    compact: true,
    tussenstappen: TS([LR]),
    hint: T(
      hor
        ? `Op de lijn y = ${R[2]} is y altijd ${R[2]}. Los ${vgl} op met de abc-formule. Laat de wortel staan en rond pas aan het eind af.`
        : `In een {{snijpunt|snijpunt}} zijn de functiewaarden gelijk. Los ${vgl} op: maak het {{lid|rechterlid}} 0 en gebruik de abc-formule, want ontbinden lukt niet. Laat de wortel staan en rond pas aan het eind af. Vul daarna de exacte x in bij ${g}.`,
    ),
    steps: [
      `${vgl} geeft ${quad(L)} = ${quad(R)}`,
      ...naarLinks(L, R),
      abcRegel(LR),
      dRegel(LR),
      ...abcRegels(LR),
      'A ligt links van B, dus A heeft de kleinste x.',
      ...(hor
        ? [
            `A en B liggen op de lijn y = ${R[2]}, dus A(${vast(r, 2)}; ${d(R[2])}) en B(${vast(s, 2)}; ${d(R[2])}).`,
          ]
        : [
            `Vul de x-coördinaten in bij ${g}. Reken liever met de exacte x (met de wortel, of ANS direct na het berekenen van die x) dan met de afgeronde x.`,
            `Voor A is x ≈ ${vast(r, 2)}: ${g}(x) = ${quad(R)} ≈ ${vast(ya, 2)}, dus A(${vast(r, 2)}; ${vast(ya, 2)}).`,
            `Voor B is x ≈ ${vast(s, 2)}: ${g}(x) = ${quad(R)} ≈ ${vast(yb, 2)}, dus B(${vast(s, 2)}; ${vast(yb, 2)}).`,
          ]),
    ],
    traps,
    // De y uit de parabool, en niet uit de lijn zoals in de uitwerking, en de x uit L − R = 0 met de wortel.
    v: () =>
      r < s &&
      rs.every(
        (x, i) =>
          Math.abs(LR[0] * x * x + LR[1] * x + LR[2]) < 1e-9 &&
          near(horner(L, x), ys[i], 1e-6) &&
          near(R[1] * x + R[2], ys[i], 1e-6),
      ),
  };
}

export default {
  slug: 'snijpunten-van-een-parabool-en-een-lijn',
  title: 'Snijpunten van een parabool en een lijn',
  intro:
    'Een parabool en een lijn kunnen elkaar snijden, net als twee parabolen. Hier leer je de snijpunten berekenen: je zet de twee formules gelijk, lost de vergelijking op met ontbinden in factoren of met de abc-formule en rekent daarna de y-coördinaat uit. Ook bereken je de lengte van een lijnstuk tussen twee snijpunten.',
  description:
    'Snijpunten van een parabool en een lijn berekenen oefenen: los f(x) = g(x) op met ontbinden of de abc-formule. Havo 3, gratis.',
  videos: {},
  skills: [
    [337, 'De x-coördinaten van de snijpunten', s337x],
    [338, 'De snijpunten van een parabool en een lijn', s338punten],
    [339, 'De snijpunten van twee parabolen', s339parabolen],
    [340, 'Alle snijpunten in een figuur', s340figuur],
    [341, 'De lengte van een lijnstuk', s341lengte],
    [342, 'Snijpunten in een verhaal', s342verhaal],
    [389, 'Snijpunten met de abc-formule', s389abc],
  ],
  learn: [
    {
      t: 'Snijpunten van een parabool en een lijn',
      p: [
        T(
          'In een {{snijpunt|snijpunt}} van twee grafieken zijn de x en de y van de twee grafieken gelijk. De x vind je door f(x) = g(x) op te lossen. Daarna vul je die x in bij f of g. Neem de eenvoudigste formule: dat geeft de y.',
        ),
      ],
      how: [
        T('Schrijf f(x) = g(x) op.'),
        T('Maak het {{lid|rechterlid}} 0.'),
        T(
          '{{ontbinden-in-factoren|Ontbind}} het linkerlid in factoren en gebruik A*B = 0 geeft A = 0 ∨ B = 0.',
        ),
        'Vul elke x in bij de eenvoudigste formule en schrijf het punt op.',
      ],
      ex: {
        q: T(
          'Gegeven zijn f(x) = x^2 + x - 5 en g(x) = 2x + 1. Bereken de coördinaten van de snijpunten A en B, met A links van B.',
        ),
        steps: [
          'f(x) = g(x) geeft x^2 + x - 5 = 2x + 1',
          'Breng 2x en 1 naar het linkerlid. Daarbij verandert 2x in -2x en 1 in -1.',
          'x^2 - x - 6 = 0',
          '(x + 2)(x - 3) = 0',
          'x + 2 = 0 ∨ x - 3 = 0',
          'x = -2 ∨ x = 3',
          'g(-2) = 2*-2 + 1 = -3, dus A(-2, -3).',
          'g(3) = 2*3 + 1 = 7, dus B(3, 7).',
          H(
            graph({
              xr: [-5, 5],
              yr: [-8, 10],
              u: 18,
              ly: 2,
              curves: [{ abc: [1, 1, -5], name: 'f', c: 1, at: -4.1 }],
              lines: [{ a: 2, b: 1, name: 'g', c: 3, at: 4.2 }],
              pts: [
                { x: -2, y: -3, label: 'A', off: [-16, 4] },
                { x: 3, y: 7, label: 'B', off: [8, 8] },
              ],
              label: 'De grafieken van f en g met de snijpunten A en B',
            }),
          ),
        ],
      },
      watch:
        'Vergeet de y-coördinaat niet. Een snijpunt is een punt, dus je schrijft het op met een x en een y.',
    },
    {
      t: 'Lukt ontbinden niet?',
      p: [
        T(
          'Soms lukt {{ontbinden-in-factoren|ontbinden}} niet, want de oplossingen zijn geen gehele getallen. Los f(x) = g(x) dan op met de abc-formule. Laat de wortel staan en rond pas aan het eind af, op het aantal decimalen dat in de vraag staat.',
        ),
      ],
      how: [
        T('Schrijf f(x) = g(x) op en maak het {{lid|rechterlid}} 0.'),
        'Schrijf a, b en c op en bereken D = b^2 - 4ac.',
        'Vul de abc-formule in en rond de x pas aan het eind af.',
        'Vul de exacte x in bij de eenvoudigste formule, en rond de y daarna af.',
      ],
      ex: {
        q: T(
          'Gegeven zijn f(x) = x^2 - 2x - 1 en g(x) = x + 2. De grafieken snijden elkaar in A en B, met A links van B. Bereken de coördinaten van A en B. Rond af op twee decimalen.',
        ),
        steps: [
          'f(x) = g(x) geeft x^2 - 2x - 1 = x + 2',
          'Breng x en 2 naar het linkerlid. Daarbij verandert x in -x en 2 in -2.',
          'x^2 - 3x - 3 = 0',
          abcRegel([1, -3, -3]),
          dRegel([1, -3, -3]),
          ...abcRegels([1, -3, -3]),
          'Voor A is x ≈ -0,79: g(x) = x + 2 ≈ 1,21, dus A(-0,79; 1,21).',
          'Voor B is x ≈ 3,79: g(x) = x + 2 ≈ 5,79, dus B(3,79; 5,79).',
        ],
      },
      watch:
        'Reken niet met de afgeronde x verder als je dat kunt vermijden: vul de exacte x in, met de wortel of met ANS direct na het berekenen van die x. Zo komt er geen afrondfout in de y.',
    },
    {
      t: 'Snijpunten met de assen',
      p: [
        T(
          'Op de x-as is y = 0. Los dus f(x) = 0 op. Op de y-as is x = 0. Het snijpunt met de y-as is dus (0, f(0)).',
        ),
      ],
      ex: {
        q: T(
          'De grafiek van f(x) = x^2 - 2x - 8 snijdt de x-as in A en B, met A links van B, en de y-as in C.',
        ),
        steps: [
          'f(x) = 0 geeft x^2 - 2x - 8 = 0',
          '(x + 2)(x - 4) = 0',
          'x + 2 = 0 ∨ x - 4 = 0',
          'x = -2 ∨ x = 4',
          'Dus A(-2, 0) en B(4, 0).',
          'f(0) = -8, dus C(0, -8).',
        ],
      },
      watch: 'Een snijpunt met de x-as heeft altijd y = 0. Schrijf die 0 ook op.',
    },
    {
      t: 'Twee parabolen',
      p: [
        T(
          'Twee parabolen snijd je op dezelfde manier: los f(x) = g(x) op. Breng alle termen naar het linkerlid, ook de term met x^2.',
        ),
        T(
          'Staat er bij allebei hetzelfde getal voor x^2, dan vallen de termen met x^2 tegen elkaar weg. Je houdt dan een lineaire vergelijking over, en er is één snijpunt.',
        ),
      ],
      ex: {
        q: T(
          'Gegeven zijn f(x) = 2x^2 - x - 3 en g(x) = x^2 + x + 5. Bereken de coördinaten van de snijpunten A en B, met A links van B.',
        ),
        steps: [
          'f(x) = g(x) geeft 2x^2 - x - 3 = x^2 + x + 5',
          'Breng x^2, x en 5 naar het linkerlid. Daarbij verandert x^2 in -x^2, x in -x en 5 in -5.',
          'x^2 - 2x - 8 = 0',
          '(x + 2)(x - 4) = 0',
          'x + 2 = 0 ∨ x - 4 = 0',
          'x = -2 ∨ x = 4',
          'g(-2) = (-2)^2 + -2 + 5 = 4 - 2 + 5 = 7, dus A(-2, 7).',
          'g(4) = 4^2 + 4 + 5 = 16 + 4 + 5 = 25, dus B(4, 25).',
        ],
      },
    },
    {
      t: 'De lengte van een lijnstuk',
      p: [
        T(
          'Weet je de coördinaten van A en B, dan bereken je de lengte van AB met de {{stelling-van-pythagoras|stelling van Pythagoras}}. De rechthoekszijden zijn het verschil in x en het verschil in y.',
        ),
        'Liggen A en B op dezelfde hoogte, dan is AB gewoon het verschil in x. Je hebt dan geen wortel nodig.',
      ],
      ex: {
        q: T('Bereken de lengte van AB, met A(-2, -3) en B(3, 7). Rond af op twee decimalen.'),
        steps: [
          'Het verschil in x is 3 - -2 = 5 en het verschil in y is 7 - -3 = 10.',
          'AB^2 = 5^2 + 10^2 = 25 + 100 = 125',
          'AB = √125 ≈ 11,18',
        ],
      },
      watch: 'Rond pas in de laatste stap af. En vergeet de wortel niet: 125 is AB², niet AB.',
    },
    {
      t: 'Snijpunten in een verhaal',
      p: [
        T(
          'Komt een bal op een heuvel neer, of kruisen twee waterstralen elkaar? Dan zijn de twee hoogtes daar gelijk. Zet de twee formules gelijk aan elkaar en los de vergelijking op.',
        ),
        T(
          'Begint alles in hetzelfde punt, dan is x = 0 een oplossing. Haal x dan buiten haakjes. Het antwoord is meestal de andere oplossing.',
        ),
      ],
      ex: {
        q: T(
          'Een bal heeft de baan h = -0,1x^2 + 1,5x. De helling van een heuvel is h = 0,5x. Waar komt de bal op de heuvel neer?',
        ),
        steps: [
          '-0,1x^2 + 1,5x = 0,5x',
          'Breng 0,5x naar het linkerlid. Daarbij verandert 0,5x in -0,5x.',
          '-0,1x^2 + x = 0',
          'x(-0,1x + 1) = 0',
          'x = 0 ∨ -0,1x + 1 = 0',
          'x = 0 ∨ -0,1x = -1',
          'x = 0 ∨ x = 10',
          'Bij x = 0 wordt de bal weggeslagen. Dus de bal komt neer bij x = 10.',
          'h = 0,5*10 = 5',
        ],
      },
    },
  ],
};
