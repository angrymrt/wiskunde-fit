// Onderwerp: Machtsverbanden. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
// Een machtsverband is hier y = ax² of y = ax³. In de hulpen is n steeds de macht: 2 of 3.
import {
  ri,
  nz,
  pick,
  coin,
  until,
  near,
  d,
  rd,
  ap,
  isNice,
  sg,
  Q,
  qv,
  qSub,
  qDiv,
} from '../math.js';
import { F, RF, MC, orFields, missTrap, needRound, mn } from './shared.js';
import { T } from '../typeset.js';
import { graph } from '../figures.js';
import { TS } from '../tussenstappen.js';

// Afronden op twee decimalen: een fout getal mag de leerling zelf afronden, en ligt nooit te dicht bij het goede.
const TOL = 0.0051;
const LETTERS = ['x', 'x', 'x', 'p', 't', 'k'];
const EXP = { 2: '²', 3: '³' };
const wortel = (k, n) => (n === 3 ? Math.cbrt(k) : Math.sqrt(k));
// Een breuk uit Q als tekst, nooit als gemengd getal: zo blijft hij onder een wortel of voor een letter staan.
const breuk = ({ n, d: e }) => (e === 1 ? `${n}` : `${n < 0 ? '-' : ''}{${Math.abs(n)}/${e}}`);
// Een term als gewone tekst, voor een melding: -{1/3}x^3 wordt −1/3x³.
const plat = (s) => s.replace(/[{}]/g, '').replace('-', '−').replace('^2', '²').replace('^3', '³');
// √ of ∛ met een breuk uit Q eronder.
const onder = (k, n) => `${n === 3 ? '∛' : '√'}${k.d === 1 ? k.n : `[${breuk(k)}]`}`;
// De laatste regels van het oplossen, vanaf x^n = k. n is de macht, k een breuk uit Q en x de letter.
function slot(k, n, x) {
  const w = wortel(Math.abs(qv(k)), n) * Math.sign(k.n),
    is = isNice(w, 2) ? '=' : '≈',
    g = d(rd(w, 2));
  if (!k.n) return [`${x} = 0`];
  if (n === 3) return [`${x} = ${onder(k, 3)}`, `${x} ${is} ${g}`];
  if (k.n < 0)
    return [`Een kwadraat is nooit negatief, dus ${x}^2 = ${breuk(k)} heeft geen oplossing.`];
  return [`${x} = ${onder(k, 2)} ∨ ${x} = -${onder(k, 2)}`, `${x} ${is} ${g} ∨ ${x} ${is} -${g}`];
}

// --- Valkuilen bij x² = k en x³ = k ---

// Een valkuil voor een fout getal w. Bij x³ is dat het ene veld. Bij x² vult de leerling w en -w in.
const fout = (id, n, w, goed, m) => {
  if (n === 3) return missTrap(id, 0, [w], goed, TOL, TOL, m);
  return Number.isFinite(w) && Math.abs(Math.abs(w) - goed) > 2 * TOL
    ? { id, f: (v) => v.length > 1 && v.every((x) => near(Math.abs(x), Math.abs(w), TOL)), m }
    : null;
};
// De valkuilen die bij elke vergelijking x^n = k horen, met x de letter. goed is de (positieve) oplossing.
const machtFouten = (k, n, x, goed) =>
  n === 3
    ? [
        fout(
          'teken-omgedraaid',
          3,
          -goed,
          goed,
          k < 0
            ? `Let op het teken. ${x}³ is hier negatief, en dan is ${x} ook negatief: min · min · min is min.`
            : `Let op het teken. ${x}³ is hier positief, en dan is ${x} ook positief. Er is maar één oplossing.`,
        ),
        fout(
          'gewone-wortel',
          3,
          Math.sign(k) * Math.sqrt(Math.abs(k)),
          goed,
          `Je hebt de gewone wortel genomen. Die hoort bij ${x}². Bij ${x}³ gebruik je de derdemachtswortel.`,
        ),
        fout(
          'gedeeld-door-macht',
          3,
          k / 3,
          goed,
          `Je hebt door 3 gedeeld. Maar ${x}³ is ${x} · ${x} · ${x}, en niet 3 · ${x}. Neem de derdemachtswortel.`,
        ),
        fout(
          'wortel-vergeten',
          3,
          k,
          goed,
          `Dit is ${x}³ en nog niet ${x}. Neem nog de derdemachtswortel.`,
        ),
      ]
    : [
        {
          id: 'negatieve-oplossing-vergeten',
          f: (v) =>
            v.some((y) => near(Math.abs(y), goed, TOL)) &&
            (near(v[0], v[1], TOL) || v.some((y) => y === 0)),
          m: `Er zijn twee oplossingen, een positieve en een negatieve. Een negatief getal in het kwadraat is ook positief.`,
        },
        fout(
          'gedeeld-door-macht',
          2,
          k / 2,
          goed,
          `Je hebt door 2 gedeeld. Maar ${x}² is ${x} · ${x}, en niet 2 · ${x}. Neem de wortel.`,
        ),
        fout('wortel-vergeten', 2, k, goed, `Dit is ${x}² en nog niet ${x}. Neem nog de wortel.`),
      ];
const velden = (w, n, x) => (n === 2 ? orFields([-w, w], { n: 2, xn: x }) : [RF(`${x} =`, w, 2)]);
// Is x^n gelijk aan k? Ruim genoeg voor de rekenfout van de computer, en te krap voor een fout antwoord.
const klopt = (x, y) => near(x, y, 1e-6 * Math.max(1, Math.abs(y)));
// Hoe vaak f(x) = A·x^n + C nul is, alleen uit de tekens van f links, in en rechts van 0.
function tel(f) {
  const [l, m, r] = [f(-1e4), f(0), f(1e4)].map((y) => Math.sign(y));
  return m === 0 ? 1 : (l !== m) + (m !== r);
}

// --- 468 De grafiek bij y = ax² of y = ax³ ---

// Waarden voor a, als getal en zoals ze in de formule staan.
const AS = [
  ...[
    1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9, 1.2, 1.5, 1.8, 2.5, 3.5,
  ].map((a) => ({ a, t: a === 1 ? '' : d(a) })),
  ...[
    [1, 2],
    [1, 3],
    [2, 3],
    [1, 4],
    [3, 4],
    [1, 5],
    [1, 6],
    [2, 7],
  ].map(([n, e]) => ({ a: n / e, t: `{${n}/${e}}` })),
];
const NAMEN = [
  ['y', 'x'],
  ['y', 'x'],
  ['K', 'q'],
  ['R', 'p'],
  ['W', 's'],
  ['N', 't'],
];
// De vier vormen: de macht en het teken van a.
const VORMEN = [
  [2, 1],
  [2, -1],
  [3, 1],
  [3, -1],
];
const formule = ({ t }, [n, s], [y, x]) => `${y} = ${s < 0 ? '-' : ''}${t}${x}^${n}`;
// Voor een schermlezer: hoe de kromme loopt, zonder te zeggen welke vorm dat is.
const loop = ([n, s], x) =>
  n === 2
    ? `De kromme komt van links${s > 0 ? 'boven' : 'onder'}, raakt de ${x}-as in O en gaat dan naar rechts${s > 0 ? 'boven' : 'onder'}.`
    : `De kromme komt van links${s > 0 ? 'onder' : 'boven'}, loopt bij O even vlak, gaat door O en dan naar rechts${s > 0 ? 'boven' : 'onder'}.`;
const schets = ({ a }, [n, s], [y, x], u = 16) => {
  const k = s * (a >= 1 ? 1 : 0.5) * (n === 3 ? 0.5 : 1);
  return graph({
    xr: [-3, 3],
    yr: [-3, 3],
    u,
    sketch: true,
    xn: x,
    yn: y,
    curves: [{ f: (z) => k * z ** n, c: 1, zeg: loop([n, s], x) }],
    label: 'Schets',
  });
};
const UITLEG = ([n, s]) =>
  n === 2
    ? `een ${s > 0 ? 'dalparabool' : 'bergparabool'}`
    : `een ${s > 0 ? 'stijgende' : 'dalende'} grafiek die door O gaat en daar even vlak loopt`;
// Of een getekende kromme links en rechts aan dezelfde kant van O ligt als de formule zegt.
function past(svg, a, n) {
  const p = svg
      .match(/<path class="l1" d="M([^"]+)"/)[1]
      .split('L')
      .map((q) => q.split(' ').map(Number)),
    [l, r] = [p[0], p[p.length - 1]],
    mx = (l[0] + r[0]) / 2,
    o = p.reduce((b, q) => (Math.abs(q[0] - mx) < Math.abs(b[0] - mx) ? q : b));
  // In een SVG is een kleinere y hoger.
  return [
    [l, -2],
    [r, 2],
  ].every(([q, x]) => Math.sign(o[1] - q[1]) === Math.sign(a * x ** n));
}

function s468grafiek() {
  const w = pick(AS),
    vorm = pick(VORMEN),
    naam = pick(NAMEN),
    [n, s] = vorm,
    naarFormule = coin(),
    [y, x] = naam,
    f = formule(w, vorm, naam),
    // Vooraan de goede, dan met een ander teken, een andere macht, en allebei.
    keuzes = [vorm, [n, -s], [5 - n, s], [5 - n, -s]],
    opts = keuzes.map((k) => (naarFormule ? T(formule(w, k, naam)) : schets(w, k, naam))),
    fig = schets(w, vorm, naam, 22);
  return {
    q: T(
      naarFormule
        ? `Welke formule hoort bij deze schets?`
        : `Welke schets hoort bij de formule ${f}?`,
    ),
    ...(naarFormule ? { fig } : {}),
    mc: MC(opts, 0),
    traps: [
      {
        id: 'teken-van-a',
        f: (v) => v[0] === opts[1],
        m:
          n === 2
            ? `Let op het teken van het getal voor ${x}². Is dat positief, dan is de grafiek een dalparabool. Is het negatief, dan is het een bergparabool.`
            : `Let op het teken van het getal voor ${x}³. Is dat positief, dan stijgt de grafiek. Is het negatief, dan daalt de grafiek.`,
      },
      {
        id: 'macht-verwisseld',
        f: (v) => v[0] === opts[2] || v[0] === opts[3],
        m: `Let op de macht. Bij ${x}² hoort een parabool. Bij ${x}³ gaat de grafiek aan de ene kant van O omhoog en aan de andere kant omlaag.`,
      },
    ],
    hint: naarFormule
      ? `Is de grafiek een parabool? Dan is de macht 2, en anders 3. Kijk daarna rechts van de ${y}-as: is ${y} daar positief of negatief?`
      : `Kijk eerst naar de macht: is het ${x}^2 of ${x}^3? Kijk daarna of het getal voor ${x}^${n} positief of negatief is.`,
    steps: naarFormule
      ? [
          n === 2
            ? `De grafiek is een parabool met de top in O, dus de formule heeft ${x}^2.`
            : `De grafiek is geen parabool. Hij gaat door O en loopt daar even vlak, dus de formule heeft ${x}^3.`,
          `Het is ${UITLEG(vorm)}, dus het getal voor ${x}^${n} is ${s > 0 ? 'positief' : 'negatief'}.`,
          `De formule is ${f}.`,
        ]
      : [
          `De formule heeft ${x}^${n}, en het getal ervoor is ${s > 0 ? 'positief' : 'negatief'}.`,
          `De grafiek is dus ${UITLEG(vorm)}.`,
          { h: `<div class="figbox">${opts[0]}</div>` },
        ],
    // Alleen de goede keuze past bij de tekening: links en rechts van O aan de goede kant.
    v: () =>
      keuzes.every(
        ([m, t], i) =>
          (naarFormule ? past(fig, t * w.a, m) : past(opts[i], s * w.a, n)) === (i === 0),
      ),
  };
}

// --- 469 x² = c en x³ = c ---

const AANTAL = ['geen oplossing', 'één oplossing', 'twee oplossingen'];
const hoeveel = (n, c) => (n === 3 || !c ? 1 : c > 0 ? 2 : 0);
const waarom = (n, c, x) =>
  !c
    ? `${x}^${n} = 0 geeft ${x} = 0, dus één oplossing.`
    : n === 3
      ? `${x}^3 = ${c} geeft ${x} = ∛${c}, dus één oplossing.`
      : c > 0
        ? `${x}^2 = ${c} geeft ${x} = √${c} ∨ ${x} = -√${c}, dus twee oplossingen.`
        : `Een kwadraat is nooit negatief, dus ${x}^2 = ${c} heeft geen oplossing.`;
// Een valkuil bij het aantal: de keuze in veld i is niet het goede aantal, en eventueel precies deze.
const aantalFout = (id, i, m, precies) =>
  i < 0
    ? null
    : { id, f: (v) => (precies ? v[i] === precies : !!v[i] && AANTAL.includes(v[i])), m };

function s469aantal() {
  const x = pick(LETTERS),
    getal = () => (ri(0, 4) ? nz(-90, 90) : 0),
    // Drie vergelijkingen, met minstens een kwadraat van een negatief getal of een derde macht erbij.
    rij = until(
      () => [0, 1, 2].map(() => [pick([2, 3]), getal()]),
      (r) => {
        const soort = r.map(([n, c]) => `${n}${Math.sign(c)}`);
        return (
          new Set(soort).size === 3 &&
          r.some(([n, c]) => n === 2 && c < 0) &&
          r.some(([n]) => n === 3)
        );
      },
    ),
    goed = rij.map(([n, c]) => AANTAL[hoeveel(n, c)]),
    zoek = (n, s) => rij.findIndex(([m, c]) => m === n && Math.sign(c) === s),
    // Alleen een fout aantal telt.
    val = (id, i, m, precies) => {
      const t = aantalFout(id, i, m, precies);
      return t && { ...t, f: (v) => t.f(v) && v[i] !== goed[i] };
    };
  return {
    q: T('Hoeveel oplossingen heeft elke vergelijking?'),
    fields: rij.map(([n, c], i) => ({
      sel: AANTAL,
      a: goed[i],
      pre: `${x}^${n} = ${c} heeft`,
      label: `Aantal oplossingen van ${x}${EXP[n]} = ${mn(c)}`,
      br: i > 0,
    })),
    traps: [
      val(
        'wortel-uit-negatief',
        zoek(2, -1),
        `${x}² is nooit negatief. Een getal keer zichzelf is altijd 0 of positief.`,
      ),
      val(
        'derdemacht-geen-oplossing',
        zoek(3, -1),
        `${x}³ mag wel negatief zijn. Zo is (−2)³ = −2 · −2 · −2 = −8. Er is dus een oplossing.`,
        AANTAL[0],
      ),
      ...[-1, 1].map((s) =>
        val(
          s < 0 ? 'derdemacht-twee-oplossingen' : 'derdemacht-plus-en-min',
          zoek(3, s),
          `Bij ${x}³ is er altijd precies één oplossing. Een positief en een negatief getal geven hier niet dezelfde uitkomst: 2³ = 8, maar (−2)³ = −8.`,
          AANTAL[2],
        ),
      ),
      val(
        'negatieve-oplossing-vergeten',
        zoek(2, 1),
        `Bij ${x}² = ${mn(rij[zoek(2, 1)]?.[1] ?? 0)} is er een positieve en een negatieve oplossing. Een negatief getal in het kwadraat is ook positief.`,
        AANTAL[1],
      ),
      ...[2, 3].map((n) =>
        val(
          n === 2 ? 'nul-bij-kwadraat' : 'nul-bij-derdemacht',
          zoek(n, 0),
          `${x}${EXP[n]} = 0 heeft één oplossing: ${x} = 0.`,
        ),
      ),
    ].filter(Boolean),
    hint: `Kijk eerst naar de macht. Kan ${x}^2 negatief zijn? En ${x}^3?`,
    steps: rij.map(([n, c]) => waarom(n, c, x)),
    rek: 'simpel',
    // Tel de oplossingen uit de tekens van x^n - c.
    v: () => rij.every(([n, c], i) => AANTAL[tel((z) => z ** n - c)] === goed[i]),
  };
}
function s469machten() {
  if (!ri(0, 2)) return s469aantal();
  const n = pick([2, 3, 3]),
    x = pick(LETTERS),
    mooi = !ri(0, 3),
    c =
      n === 2
        ? mooi
          ? ri(2, 20) ** 2
          : ri(2, 200)
        : pick([-1, 1]) * (mooi ? ri(2, 10) ** 3 : ri(2, 300)),
    w = wortel(c, n),
    omgekeerd = !ri(0, 3),
    fields = velden(w, n, x);
  return {
    q: T(
      `Los op: ${omgekeerd ? `${c} = ${x}^${n}` : `${x}^${n} = ${c}`}. Rond zo nodig af op twee decimalen.`,
    ),
    fields,
    // TS kan tot de tweede graad, dus bij x³ is er geen nagekeken vak.
    ...(n === 2 ? { tussenstappen: TS([[1, 0, -c]], x) } : {}),
    traps: machtFouten(c, n, x, w).filter(Boolean),
    hint:
      n === 2
        ? `Welke getallen geven in het kwadraat ${c}? Denk ook aan een negatief getal.`
        : T(
            `Bij ${x}^3 hoort de {{derdemachtswortel|derdemachtswortel}}. Er is precies één oplossing, met hetzelfde teken als ${c}.`,
          ),
    steps: [...(omgekeerd ? [`${x}^${n} = ${c}`] : []), ...slot(Q(c), n, x)],
    // Vul elke oplossing in, en tel of het er niet te weinig zijn.
    v: () =>
      fields.every((f) => klopt(n === 3 ? f.a * f.a * f.a : f.a * f.a, c)) &&
      new Set(fields.map((f) => f.a)).size === tel((z) => z ** n - c),
  };
}

// --- 470 ax² + b = c en ax³ + b = c ---

function s470oplossen() {
  // Alleen het aantal oplossingen, als er geen twee zijn: zo verklapt het aantal velden niets.
  const aantal = !ri(0, 3),
    n = aantal ? pick([2, 2, 3]) : pick([2, 3]),
    x = pick(LETTERS);
  const { a, b, c, k } = until(
    () => {
      const a = ri(0, 4) ? Q(nz(-9, 9)) : Q(pick([-1, 1]), ri(2, 6)),
        b = nz(-30, 30),
        // Vaak een mooie uitkomst, en anders een willekeurig rechterlid.
        mooi = aantal || !ri(0, 2),
        k0 = aantal
          ? ri(0, 3)
            ? -ri(1, 20)
            : pick([0, ri(1, 20)])
          : n === 2
            ? ri(2, 12) ** 2
            : pick([-1, 1]) * ri(2, 6) ** 3,
        c = mooi ? rd(qv(a) * k0 + b, 6) : ri(-90, 90);
      return { a, b, c, k: Number.isInteger(c) ? qDiv(qSub(c, b), a) : null };
    },
    ({ a, c, k }) =>
      k &&
      Math.abs(c) <= 900 &&
      (aantal
        ? k.d === 1 && Math.abs(k.n) <= 20
        : (n === 3 ? k.n !== 0 : k.n > 0) && k.d <= 9 && Math.abs(qv(k)) > 1.5) &&
      !(a.n === 1 && a.d === 1 && aantal),
  );
  const A = qv(a),
    K = qv(k),
    voor = near(Math.abs(A), 1) ? (A < 0 ? '-' : '') : breuk(a),
    term = `${voor}${x}^${n}`,
    // Soms staat het losse getal vooraan: 40 - 3x³ = 16.
    achterstevoren = coin(),
    links = achterstevoren
      ? `${b} ${A < 0 ? '-' : '+'} ${term.replace(/^-/, '')}`
      : `${term}${sg(b)}`,
    tekst = `${links} = ${c}`,
    f = (z) => A * z ** n + b - c,
    maal = near(A, 1) ? [] : [`${x}^${n} = ${breuk(k)}`],
    naarMacht = [`${term} = ${c - b}`, ...maal],
    overbrengen = (c + b) / A,
    TEKEN = `Let op het teken. Breng je ${mn(b)} naar het rechterlid, dan krijgt het daar het andere teken.`,
    // TS kan tot de tweede graad, dus bij x³ is er geen nagekeken vak.
    vak = n === 2 ? { tussenstappen: TS([[A, 0, b - c]], x) } : {};
  if (aantal) {
    const goed = AANTAL[hoeveel(n, K)],
      UIT = `Bij ${x}${EXP[n]} = ${mn(K)} ${K === 0 ? `is ${x} = 0 de enige oplossing.` : n === 3 ? 'is er één oplossing. Een derde macht mag negatief zijn.' : K < 0 ? 'is er geen oplossing. Een kwadraat is nooit negatief.' : 'zijn er twee oplossingen, een positieve en een negatieve.'}`;
    return {
      q: T(`Hoeveel oplossingen heeft de vergelijking ${tekst}? Bereken eerst ${x}^${n}.`),
      fields: [
        F(`${x}^${n} =`, K),
        {
          sel: AANTAL,
          a: goed,
          pre: 'De vergelijking heeft',
          label: 'Aantal oplossingen',
          br: true,
        },
      ],
      traps: [
        missTrap('teken-bij-overbrengen', 0, [overbrengen], K, 1e-6, 0, TEKEN),
        near(Math.abs(A), 1) && A > 0
          ? null
          : missTrap(
              'niet-gedeeld',
              0,
              [c - b],
              K,
              1e-6,
              0,
              `Je hebt nog ${plat(term)} en niet ${x}${EXP[n]}. Deel nog door het getal voor ${x}${EXP[n]}.`,
            ),
        A < 0
          ? missTrap(
              'min-vergeten',
              0,
              [-K],
              K,
              1e-6,
              0,
              `Het getal voor ${x}${EXP[n]} is negatief. Deel ook door de min.`,
            )
          : null,
        { id: 'aantal-bij-c', f: (v) => near(v[0], K) && !!v[1] && v[1] !== goed, m: UIT },
      ].filter(Boolean),
      ...vak,
      hint: `Breng eerst het losse getal naar het rechterlid. Deel dan door het getal voor ${x}^${n}. Is er dan een getal voor ${x} dat klopt?`,
      steps: [...naarMacht, waarom(n, K, x)],
      rek: 'simpel',
      v: () => AANTAL[tel(f)] === goed && near(A * K + b, c, 1e-6),
    };
  }
  const w = wortel(K, n),
    fields = velden(w, n, x),
    // De oplossing als de leerling met een fout rechterlid verder rekent.
    met = (r) => (n === 3 || r > 0 ? wortel(r, n) : NaN);
  return {
    q: T(`Los op: ${tekst}. Rond zo nodig af op twee decimalen.`),
    fields,
    ...vak,
    traps: [
      fout('teken-bij-overbrengen', n, met(overbrengen), w, TEKEN),
      near(Math.abs(A), 1)
        ? null
        : fout(
            'niet-gedeeld',
            n,
            met(c - b),
            w,
            `Je hebt niet gedeeld door het getal voor ${x}${EXP[n]}. Doe dat voordat je de wortel neemt.`,
          ),
      near(Math.abs(A), 1)
        ? null
        : fout(
            'eerst-wortel-dan-delen',
            n,
            met(c - b) / A,
            w,
            `Je hebt eerst de wortel genomen en daarna gedeeld. Deel eerst, zodat er ${x}${EXP[n]} = … staat.`,
          ),
      ...machtFouten(K, n, x, w),
    ].filter(Boolean),
    hint: T(
      `Zorg eerst dat ${x}^${n} alleen staat: breng het losse getal naar het rechterlid en deel door het getal voor ${x}^${n}. Neem daarna pas de ${n === 3 ? '{{derdemachtswortel|derdemachtswortel}}' : 'wortel'}.`,
    ),
    steps: [...naarMacht, ...slot(k, n, x)],
    // Vul elke oplossing in de vergelijking uit de vraag in, en tel de oplossingen.
    v: () =>
      fields.every((q) => Math.abs(f(q.a)) < 1e-6 * (Math.abs(c) + Math.abs(b) + 1)) &&
      new Set(fields.map((q) => q.a)).size === tel(f),
  };
}

// --- 471 Inhoud en oppervlakte van een kubus ---

// Dingen met de vorm van een kubus. r zijn de kleinste en de grootste ribbe.
const KUBUSSEN = [
  { wat: 'Een stuk badzeep', e: 'cm', r: [3, 7] },
  { wat: 'Een geurkaars', e: 'cm', r: [5, 12] },
  { wat: 'Een luidspreker', e: 'cm', r: [9, 16] },
  { wat: 'Een zitpoef', e: 'dm', r: [3, 6] },
  { wat: 'Een brok klei', e: 'cm', r: [4, 11] },
  { wat: 'Een nestkast', e: 'dm', r: [1.5, 3] },
  { wat: 'Een kattenmand', e: 'dm', r: [3, 5] },
  { wat: 'Een verhuisdoos', e: 'dm', r: [3, 6] },
  { wat: 'Een presse-papier van glas', e: 'cm', r: [4, 9] },
  { wat: 'Een blok piepschuim', e: 'dm', r: [2, 9] },
];
function s471kubus() {
  const k = pick(KUBUSSEN),
    [lo, hi] = k.r,
    naarOpp = coin(),
    mooi = !ri(0, 4),
    macht = naarOpp ? 3 : 2,
    keer = naarOpp ? 1 : 6,
    // Wat gegeven is: de inhoud of de oppervlakte. Twee waarden slaan we over.
    G = until(
      () => {
        const x = ri(Math.ceil(lo), Math.floor(hi));
        return mooi
          ? keer * x ** macht
          : ri(Math.ceil(keer * lo ** macht), Math.floor(keer * hi ** macht));
      },
      (g) => g !== (naarOpp ? 343 : 96),
    ),
    ribbe = wortel(G / keer, macht),
    goed = naarOpp ? 6 * ribbe ** 2 : ribbe ** 3,
    eG = `${k.e}^${macht}`,
    eU = `${k.e}^${5 - macht}`,
    [van, naar] = naarOpp ? ['inhoud', 'oppervlakte'] : ['oppervlakte', 'inhoud'],
    fields = [RF(`${naar} =`, goed, 2, eU)],
    reken = (r) => (naarOpp ? 6 * r * r : r ** 3),
    heel = isNice(ribbe, 2),
    zijvlak = Q(G, 6),
    val = (id, ws, m) => missTrap(id, 0, ws, goed, TOL, TOL, m);
  return {
    q: T(
      `${k.wat} heeft de vorm van een kubus. De ${van} is ${G} ${eG}. Bereken de ${naar}.${needRound(fields)}`,
    ),
    fields,
    traps: (naarOpp
      ? [
          val(
            'ribbe-als-antwoord',
            [ribbe],
            'Dit is de ribbe. Bereken daarmee nog de oppervlakte van de zes zijvlakken.',
          ),
          val(
            'een-zijvlak',
            [ribbe ** 2],
            'Dit is de oppervlakte van één zijvlak. Een kubus heeft zes gelijke zijvlakken.',
          ),
          val(
            'inhoud-keer-zes',
            [6 * G],
            'Je hebt 6 keer de inhoud genomen. Bereken eerst de ribbe, met de derdemachtswortel van de inhoud.',
          ),
          val(
            'gedeeld-door-macht',
            [6 * (G / 3) ** 2],
            'Je hebt de inhoud door 3 gedeeld. De inhoud is ribbe · ribbe · ribbe, dus neem de derdemachtswortel.',
          ),
        ]
      : [
          val('ribbe-als-antwoord', [ribbe], 'Dit is de ribbe. Bereken daarmee nog de inhoud.'),
          val(
            'een-zijvlak',
            [G / 6],
            'Dit is de oppervlakte van één zijvlak. Neem daar de wortel van, dan heb je de ribbe.',
          ),
          val(
            'niet-door-zes',
            [Math.sqrt(G) ** 3],
            'Je hebt de wortel van de hele oppervlakte genomen. Deel eerst door 6, want een kubus heeft zes gelijke zijvlakken.',
          ),
          val(
            'wortel-vergeten',
            [(G / 6) ** 3],
            'Je hebt de oppervlakte van één zijvlak als ribbe gebruikt. Neem daar eerst de wortel van.',
          ),
        ]
    )
      .concat(
        heel
          ? []
          : val(
              'tussendoor-afgerond',
              [0, 1, 2].map((n) => reken(rd(ribbe, n))),
              'Je hebt de ribbe tussendoor afgerond. Reken verder met de ribbe die niet is afgerond, en rond pas aan het eind af.',
            ),
      )
      .filter(Boolean),
    hint: naarOpp
      ? 'Bereken eerst de ribbe. Welk getal tot de derde macht is de inhoud? Daarna heb je zes gelijke vierkanten.'
      : 'Bereken eerst de oppervlakte van één zijvlak. Een kubus heeft er zes. Daarmee vind je de ribbe.',
    steps: [
      'Noem de ribbe x.',
      ...(naarOpp
        ? [
            `x^3 = ${G}`,
            `x = ∛${G} ${ap(ribbe, 3)}`,
            `oppervlakte = 6*x^2 = 6*${heel ? d(ribbe) : `(∛${G})`}^2 ${ap(goed, 2)} ${eU}`,
          ]
        : [
            `6x^2 = ${G}`,
            `x^2 = ${breuk(zijvlak)}`,
            `x = ${onder(zijvlak, 2)} ${ap(ribbe, 3)}, want een ribbe is niet negatief.`,
            `inhoud = x^3 = ${heel ? d(ribbe) : `(${onder(zijvlak, 2)})`}^3 ${ap(goed, 2)} ${eU}`,
          ]),
    ],
    // Zonder ribbe: bij elke kubus is oppervlakte³ = 216 · inhoud².
    v: () => {
      const [O, I] = naarOpp ? [goed, G] : [G, goed];
      return near(O ** 3 / (216 * I ** 2), 1, 1e-9);
    },
  };
}

const VB_A = { a: 1, t: '' };
// Twee aan twee: vier naast elkaar krimpen op een telefoon te veel.
const VB = [0, 2]
  .map(
    (i) =>
      `<div class="figbox">${VORMEN.slice(i, i + 2)
        .map((k) => schets(VB_A, k, ['y', 'x']))
        .join('')}</div>`,
  )
  .join('');

export default {
  slug: 'machtsverbanden',
  title: 'Machtsverbanden',
  intro:
    'Bij een machtsverband staat er een macht van x in de formule, zoals x² of x³. Hier herken je de grafiek, los je vergelijkingen met x² en x³ op en reken je met de inhoud en de oppervlakte van een kubus.',
  description:
    'Machtsverbanden oefenen: grafieken van y = ax² en y = ax³, vergelijkingen met x³ en de derdemachtswortel. Havo 3, gratis met uitleg en hints.',
  videos: {},
  skills: [
    [468, 'De grafiek bij y = ax² of y = ax³', s468grafiek],
    [469, 'x² = c en x³ = c oplossen', s469machten],
    [470, 'ax² + b = c en ax³ + b = c oplossen', s470oplossen],
    [471, 'Inhoud en oppervlakte van een kubus', s471kubus],
  ],
  learn: [
    {
      t: 'De grafiek van y = ax² en y = ax³',
      p: [
        'Een {{=machtsverband|machtsverband}} heeft een formule als y = ax^2 of y = ax^3, met a niet 0. De grafiek gaat altijd door O.',
        'Bij y = ax^2 is de grafiek een parabool met de top in O. Is a positief, dan is het een {{dalparabool|dalparabool}}. Is a negatief, dan is het een {{bergparabool|bergparabool}}.',
        'Bij y = ax^3 is O het {{=punt-van-symmetrie|punt van symmetrie}}: draai je de grafiek een halve slag om O, dan krijg je dezelfde grafiek. Is a positief, dan stijgt de grafiek. Is a negatief, dan daalt hij.',
      ],
      ex: {
        q:
          T(
            'Hoe ziet de grafiek eruit bij y = x^2, y = -x^2, y = x^3 en y = -x^3? De schetsen staan in deze volgorde.',
          ) + VB,
        steps: [
          'Bij y = x^2 is a = 1, dus een dalparabool.',
          'Bij y = -x^2 is a = -1, dus een bergparabool.',
          'Bij y = x^3 is a = 1, dus een stijgende grafiek.',
          'Bij y = -x^3 is a = -1, dus een dalende grafiek.',
        ],
      },
    },
    {
      t: 'x² = c en x³ = c oplossen',
      p: [
        'Bij x^2 = c hangt het aantal oplossingen van c af. Is c positief, dan is x = √c ∨ x = -√c. Is c = 0, dan is x = 0. Is c negatief, dan is er geen oplossing.',
        'Bij x^3 = c is er altijd precies één oplossing: x = ∛c. Dat is de {{=derdemachtswortel|derdemachtswortel}} van c. Zo is ∛125 = 5, want 5^3 = 125. En ∛-125 = -5, want (-5)^3 = -125.',
        'In de Rekenhulp op deze site typ je ∛c als c^(1/3). Is c negatief, laat dan de min eerst weg en zet hem daarna voor je antwoord.',
      ],
      ex: {
        q: T('Los op: x^3 = -47. Rond af op twee decimalen.'),
        steps: ['x = ∛-47', 'x ≈ -3,61'],
      },
      ex2: {
        q: T('Los op: x^2 = 47. Rond af op twee decimalen.'),
        steps: ['x = √47 ∨ x = -√47', 'x ≈ 6,86 ∨ x ≈ -6,86'],
      },
      watch: 'Bij x^2 zijn er vaak twee oplossingen, en bij x^3 altijd maar één.',
    },
    {
      t: 'ax² + b = c en ax³ + b = c oplossen',
      p: [
        'Zorg eerst dat x^2 of x^3 alleen staat. Breng het losse getal naar het rechterlid en deel door het getal voor x^2 of x^3. Neem daarna pas de wortel of de derdemachtswortel.',
        'Komt er een breuk uit, laat die dan onder het wortelteken staan. Rond pas in de laatste stap af.',
      ],
      ex: {
        q: T('Los op: 7x^3 + 12 = 65. Rond af op twee decimalen.'),
        steps: ['7x^3 = 53', 'x^3 = {53/7}', 'x = ∛[{53/7}]', 'x ≈ 1,96'],
      },
      watch: 'Neem de wortel niet voordat je hebt gedeeld.',
    },
    {
      t: 'De inhoud en de oppervlakte van een kubus',
      p: [
        'Is x de ribbe van een kubus, dan is de inhoud x^3 en de oppervlakte 6x^2, want een kubus heeft zes gelijke zijvlakken.',
        'Weet je alleen de inhoud of alleen de oppervlakte, bereken dan eerst de ribbe. Rond die nog niet af als je ermee verder rekent.',
      ],
      ex: {
        q: T(
          'Een kubus heeft een inhoud van 530 cm^3. Bereken de oppervlakte. Rond af op twee decimalen.',
        ),
        steps: [
          'Noem de ribbe x.',
          'x^3 = 530',
          'x = ∛530 ≈ 8,093',
          `oppervlakte = 6*x^2 = 6*(∛530)^2 ${ap(6 * Math.cbrt(530) ** 2, 2)} cm^2`,
        ],
      },
      watch: 'De oppervlakte is niet 6 keer de inhoud. Bereken eerst de ribbe.',
    },
  ],
};
