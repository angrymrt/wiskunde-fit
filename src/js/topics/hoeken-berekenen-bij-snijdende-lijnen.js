// Onderwerp: Hoeken berekenen bij snijdende lijnen (#400). Deelhoeken, de rechte hoek, de gestrekte hoek,
// overstaande hoeken en hoeken rond een punt. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met
// vraagsoorten onderaan.
//
// Elke figuur bestaat uit lijnen en halve lijnen door één punt, met genummerde deelhoeken (puntMetLijnen in
// hoekfiguren.js). Een figuur heet hier een ster: de stralen vanuit het punt op volgorde, in de richting van de
// nummers, met de deelhoeken ertussen. Deelhoek i ligt tussen straal i en straal i + 1 en heeft nummer i + 1. Een
// hoek van een paar deelhoeken naast elkaar schrijf je als [a, b]: van straal a tot straal b.
import { puntMetLijnen } from '../hoekfiguren.js';
import { ri, pick, coin, until, shuffle } from '../math.js';
import { F } from './shared.js';
import { T } from '../typeset.js';

const REGELS = ['rechte hoek', 'gestrekte hoek', 'overstaande hoeken'];
const [RECHT, GESTREKT, OVERSTAAND] = REGELS;
const GRAAD = { [RECHT]: 90, [GESTREKT]: 180 };
const PUNT = ['A', 'B', 'C', 'D', 'E', 'K', 'M', 'P', 'S', 'T'];
const LIJN = ['k', 'm', 'n', 'p'];
const TEKEN = { '×': 'kruisje', '•': 'bolletje' };
const TAL = ['geen', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes'];

const rad = (g) => (g * Math.PI) / 180;
const norm = (g) => ((g % 360) + 360) % 360;
const stand = () => 5 * ri(0, 71);
const som = (xs) => xs.reduce((s, x) => s + x, 0);
// Voor de controle: de hoek tussen twee richtingen met het inproduct, in hele graden (tot en met 180).
const hoekTussen = (g1, g2) =>
  Math.round(
    (Math.acos(
      Math.min(
        1,
        Math.max(-1, Math.cos(rad(g1)) * Math.cos(rad(g2)) + Math.sin(rad(g1)) * Math.sin(rad(g2))),
      ),
    ) *
      180) /
      Math.PI,
  );

// ---------------------------------------------------------------------------------------------
// De ster en zijn hoeken.

// lijnen: [{ richting, naam }], halve: [richting]. De nummers beginnen bij de straal in de richting begin.
function ster({ lijnen = [], halve = [], begin, metDeKlok = false }) {
  const stralen = [
    ...lijnen.flatMap((l, i) => [0, 180].map((e) => ({ g: norm(l.richting + e), lijn: i }))),
    ...halve.map((g) => ({ g: norm(g) })),
  ];
  const volg = (g) => (metDeKlok ? norm(begin - g) : norm(g - begin));
  stralen.sort((a, b) => volg(a.g) - volg(b.g));
  const n = stralen.length,
    d = stralen.map((s, i) => {
      const t = stralen[(i + 1) % n];
      return metDeKlok ? norm(s.g - t.g) : norm(t.g - s.g);
    }),
    // De straal aan de andere kant van dezelfde lijn, of null bij een halve lijn.
    opp = stralen.map((s) =>
      s.lijn == null ? null : stralen.findIndex((t) => t !== s && t.lijn === s.lijn),
    );
  return { lijnen, halve, begin, metDeKlok, stralen, n, d, opp };
}
const afst = (m, a, b) => (b - a + m.n) % m.n;
const deel = (m, i) => [i, (i + 1) % m.n];
const delenVan = (m, [a, b]) => Array.from({ length: afst(m, a, b) }, (_, k) => (a + k) % m.n);
const grootte = (m, r) => som(delenVan(m, r).map((k) => m.d[k]));
const cijfers = (m, r) =>
  delenVan(m, r)
    .map((k) => k + 1)
    .sort((x, y) => x - y)
    .join('');
const KLEIN = '₀₁₂₃₄₅₆₇₈₉';
const klein = (s) => [...s].map((c) => KLEIN[+c]).join('');
// De naam van een hoek: voor T (∠A_12), als gewone tekst (∠A₁₂) en voor een schermlezer (hoek A12).
const hoekT = (A, m, r) => `∠${A}_${cijfers(m, r)}`;
const hoekTekst = (A, m, r) => `∠${A}${klein(cijfers(m, r))}`;
const hoekWoord = (A, m, r) => `hoek ${A}${cijfers(m, r)}`;
// Voor de controle: de grootte van een hoek kleiner dan 180°, uit de richtingen van zijn benen.
const echt = (m, [a, b]) => hoekTussen(m.stralen[a].g, m.stralen[b].g);

// Hoeken aan één kant: een gestrekte hoek (180) of een rechte hoek (90), verdeeld in de deelhoeken delen. De
// nummers volgen delen; met omgekeerd beginnen ze aan de andere kant. s is de richting van het eerste been en o
// de kant: 1 tegen de klok in, -1 met de klok mee. De deelhoek aan de andere kant van de lijn, of de rest van
// de rechte hoek, komt als laatste en krijgt geen nummer.
function zijde(tot, delen, { s, o, omgekeerd, naam }) {
  const geo = omgekeerd ? [...delen].reverse() : delen,
    cum = geo.reduce((acc, x) => [...acc, acc[acc.length - 1] + x], [0]),
    binnen = cum.slice(1, -1).map((c) => s + o * c),
    metDeKlok = (o === -1) !== omgekeerd;
  return tot === 180
    ? ster({
        lijnen: [{ richting: s, naam }],
        halve: binnen,
        begin: omgekeerd ? s + 180 : s,
        metDeKlok,
      })
    : ster({ halve: [s, ...binnen, s + o * 90], begin: omgekeerd ? s + o * 90 : s, metDeKlok });
}

// De figuur bij een ster. Elke deelhoek kleiner dan 180° krijgt zijn nummer. bij geeft per deelhoek een tekst,
// een rechtehoekteken of een teken; samen zoals bij puntMetLijnen.
function tekening(A, m, { bij = {}, samen = [], desc } = {}) {
  return puntMetLijnen({
    naam: A,
    lijnen: m.lijnen.map((l) => ({ richting: l.richting, naam: l.naam })),
    halve: m.halve.map((g) => ({ richting: g })),
    begin: m.begin,
    metDeKlok: m.metDeKlok,
    nummers: false,
    hoeken: m.d.map((g, i) => (g < 180 ? { nr: i + 1, ...(bij[i] || {}) } : null)),
    samen,
    desc,
  });
}

// Kan de hoek doel in één stap uit de hoeken in bekend? Dat geeft elke manier: de regel, de hele hoek waarmee je
// rekent (de gestrekte of rechte hoek, of de overstaande hoek) en de bekende hoeken die je daarvoor gebruikt.
// rechts zijn de hoeken met een rechtehoekteken. Zo weet een vraag welke regels goed zijn, en wat de uitwerking is.
function afleidingen(m, bekend, rechts, [s, e]) {
  const d = (a, b) => afst(m, a, b);
  // Een rij bekende hoeken naast elkaar van straal a tot straal b, [] als a en b gelijk zijn, of null.
  const gedekt = (a, b) => {
    if (a === b) return [];
    for (const r of bekend)
      if (r[0] === a && d(a, r[1]) > 0 && d(a, r[1]) <= d(a, b)) {
        const rest = gedekt(r[1], b);
        if (rest) return [r, ...rest];
      }
    return null;
  };
  const binnen = ([a, b]) => d(a, s) + d(s, e) + d(e, b) === d(a, b);
  const uit = [];
  const os = m.opp[s],
    oe = m.opp[e];
  if (os != null && oe != null) {
    const r = gedekt(os, oe);
    if (r && r.length) uit.push({ regel: OVERSTAAND, heel: [os, oe], delen: r });
  }
  const gestrekt = m.opp.map((b, a) => (b == null ? null : [a, b])).filter(Boolean);
  for (const [regel, hele] of [
    [RECHT, rechts],
    [GESTREKT, gestrekt],
  ])
    for (const R of hele) {
      if (!binnen(R) || (R[0] === s && R[1] === e)) continue;
      const r1 = gedekt(R[0], s),
        r2 = gedekt(e, R[1]);
      if (r1 && r2) uit.push({ regel, heel: R, delen: [...r1, ...r2] });
    }
  return uit;
}
// De manier voor de uitwerking: met de minste bekende hoeken, en dan in de volgorde van afleidingen.
const kies = (afls) => [...afls].sort((a, b) => a.delen.length - b.delen.length)[0];
const regelsVan = (afls) => REGELS.filter((r) => afls.some((a) => a.regel === r));

// De uitwerking van één stap, met de regel tussen haakjes.
function stap(A, m, doel, afl) {
  const N = (r) => hoekT(A, m, r),
    x = grootte(m, doel),
    w = (r) => `${grootte(m, r)}°`;
  if (afl.regel === OVERSTAAND)
    return [
      afl.delen.length === 1
        ? `${N(doel)} = ${N(afl.delen[0])} = ${x}° (overstaande hoeken)`
        : `${N(doel)} = ${N(afl.heel)} = ${afl.delen.map(w).join(' + ')} = ${x}° (overstaande hoeken)`,
    ];
  const tot = GRAAD[afl.regel];
  return [
    `${N(afl.heel)} = ${tot}° (${afl.regel}),`,
    `dus ${N(doel)} = ${tot}° - ${afl.delen.map(w).join(' - ')} = ${x}°.`,
  ];
}

// Valkuilen bij een getal dat met een regel is uitgerekend. x is het goede antwoord.
function getalValkuilen(A, m, doel, afl, gegeven, veld = 0) {
  const x = grootte(m, doel),
    N = hoekTekst(A, m, doel),
    rest = som(afl.delen.map((r) => grootte(m, r))),
    uit = [];
  if (afl.regel !== OVERSTAAND) {
    const ander = (afl.regel === GESTREKT ? 90 : 180) - rest;
    if (ander > 0 && ander !== x)
      uit.push({
        id: 'recht-en-gestrekt-verwisseld',
        w: ander,
        m:
          afl.regel === GESTREKT
            ? `${hoekTekst(A, m, afl.heel)} is een gestrekte hoek: de benen vormen samen een rechte lijn. Een gestrekte hoek is 180°, niet 90°.`
            : `Bij ${hoekTekst(A, m, afl.heel)} staat een rechtehoekteken. Een rechte hoek is 90°, niet 180°.`,
      });
  } else if (x !== 90)
    uit.push({
      id: 'overstaand-en-naast-verwisseld',
      w: 180 - x,
      m: `${N} ligt recht tegenover ${hoekTekst(A, m, afl.heel)}. Overstaande hoeken zijn even groot. Je rekende alsof ze naast elkaar liggen.`,
    });
  const over = gegeven.filter((g) => g !== x && !uit.some((t) => t.w === g));
  if (over.length)
    uit.push({
      id: 'hoek-overgenomen',
      ws: over,
      m: `Je nam de grootte van een andere hoek over. Twee hoeken zijn alleen even groot als dat uit een regel volgt, zoals bij overstaande hoeken. Reken ${N} uit.`,
    });
  return uit.map(({ id, w, ws, m: tekst }) => ({
    id,
    f: (v) => (ws ? ws.includes(v[veld]) : v[veld] === w),
    m: tekst,
  }));
}

// De hint bij een regel.
function regelHint(A, m, afl) {
  const H = hoekT(A, m, afl.heel);
  return afl.regel === OVERSTAAND
    ? `Volg de benen door het punt ${A} heen. Recht tegenover ligt een hoek die even groot is.`
    : afl.regel === GESTREKT
      ? `${H} is een gestrekte hoek: samen 180°. Trek de hoeken die je weet af van 180°.`
      : `${H} is een rechte hoek: samen 90°. Trek de hoeken die je weet af van 90°.`;
}

// ---------------------------------------------------------------------------------------------
// 381: een hoek berekenen met de rechte hoek of de gestrekte hoek.

function s381rechtOfGestrekt() {
  const soort = pick([
      'recht2',
      'recht3',
      'gestrekt2',
      'gestrekt3',
      'gestrekt3',
      'metRecht',
      'metRecht',
      'samengesteld',
    ]),
    A = pick(PUNT),
    plaats = {
      s: stand(),
      o: pick([1, -1]),
      omgekeerd: coin(),
      naam: coin() ? pick(LIJN) : undefined,
    };
  const drie = (tot) =>
    until(
      () => [ri(20, tot === 90 ? 50 : 120), ri(20, tot === 90 ? 50 : 120)],
      ([a, b]) => {
        const c = tot - a - b;
        return c >= 20 && (tot === 90 || [a, b, c].every((x) => Math.abs(x - 90) >= 8));
      },
    );
  let tot, delen, gegeven, doel, recht;
  if (soort === 'recht2') {
    const g = until(
      () => ri(20, 70),
      (g) => g !== 45,
    );
    [tot, delen] = [90, [g, 90 - g]];
    const i = ri(0, 1);
    [gegeven, doel] = [[i], [1 - i, 2 - i]];
  } else if (soort === 'gestrekt2') {
    const g = until(
      () => ri(20, 160),
      (g) => Math.abs(g - 90) >= 10,
    );
    [tot, delen] = [180, [g, 180 - g]];
    const i = ri(0, 1);
    [gegeven, doel] = [[i], [1 - i, 2 - i]];
  } else if (soort === 'recht3' || soort === 'gestrekt3') {
    tot = soort === 'recht3' ? 90 : 180;
    const [a, b] = drie(tot);
    delen = [a, b, tot - a - b];
    const i = ri(0, 2);
    [gegeven, doel] = [[0, 1, 2].filter((k) => k !== i), [i, i + 1]];
  } else if (soort === 'metRecht') {
    const a = until(
        () => ri(20, 70),
        (a) => a !== 45,
      ),
      plek = ri(0, 2);
    tot = 180;
    delen = plek === 0 ? [90, a, 90 - a] : plek === 1 ? [a, 90, 90 - a] : [a, 90 - a, 90];
    recht = plek;
    const anders = [0, 1, 2].filter((k) => k !== plek),
      i = pick(anders);
    [gegeven, doel] = [[i], [anders.find((k) => k !== i), anders.find((k) => k !== i) + 1]];
  } else {
    tot = pick([180, 180, 90]);
    const [a, b] = drie(tot);
    delen = [a, b, tot - a - b];
    const i = pick([0, 2]);
    [gegeven, doel] = [[i], i === 0 ? [1, 3] : [0, 2]];
  }
  const m = zijde(tot, delen, plaats),
    k = delen.length,
    rechts = [...(tot === 90 ? [[0, k]] : []), ...(recht != null ? [[recht, recht + 1]] : [])],
    bekend = [...gegeven.map((i) => deel(m, i)), ...rechts],
    afl = kies(afleidingen(m, bekend, rechts, doel)),
    x = grootte(m, doel),
    N = hoekT(A, m, doel),
    bij = Object.fromEntries(gegeven.map((i) => [i, { t: `${m.d[i]}°` }]));
  if (recht != null) bij[recht] = { recht: true };
  const fig = tekening(A, m, {
      bij,
      samen: tot === 90 ? [{ delen: delen.map((_, i) => i), recht: true }] : [],
    }),
    gegevenW = gegeven.map((i) => m.d[i]),
    fields = [{ ...F(`${N} =`, x, '°'), label: `${hoekWoord(A, m, doel)} in graden` }];
  const traps = [];
  if (recht != null)
    traps.push({
      id: 'rechte-hoek-vergeten',
      f: (v) => v[0] === x + 90,
      m: `Je vergat de rechte hoek. Bij ${hoekTekst(A, m, deel(m, recht))} staat een rechtehoekteken: die hoek is 90°. Trek die ook af.`,
    });
  traps.push(...getalValkuilen(A, m, doel, afl, gegevenW));
  const samengesteld = afst(m, ...doel) > 1;
  return {
    q: T(
      `Bereken ${N}.${
        samengesteld
          ? ` Dat is ${delenVan(m, doel)
              .sort((a, b) => a - b)
              .map((i) => hoekT(A, m, deel(m, i)))
              .join(' en ')} samen.`
          : ''
      }`,
    ),
    fig,
    fields,
    rek: 'simpel',
    hint: T(regelHint(A, m, afl)),
    steps: stap(A, m, doel, afl),
    traps,
    // Meet de hoek in de figuur: met het inproduct van de richtingen van zijn benen.
    v: () => echt(m, doel) === fields[0].a,
  };
}

// ---------------------------------------------------------------------------------------------
// 382: overstaande hoeken.

// Twee of drie lijnen door één punt, zonder halve lijnen. De nummers beginnen bij een willekeurige straal.
function lijnenSter(aantal) {
  const s = stand();
  const richtingen =
    aantal === 2
      ? [
          s,
          s +
            until(
              () => ri(30, 150),
              (a) => Math.abs(a - 90) >= 10,
            ),
        ]
      : (() => {
          const [a, b] = until(
            () => [ri(25, 105), ri(25, 105)],
            ([a, b]) => a + b <= 155,
          );
          return [s, s + a, s + a + b];
        })();
  const namen = coin() ? shuffle([...LIJN]).slice(0, aantal) : [];
  const lijnen = richtingen.map((g, i) => ({ richting: g, naam: namen[i] }));
  return ster({
    lijnen,
    begin: pick(richtingen.flatMap((g) => [g, g + 180])),
    metDeKlok: coin(),
  });
}

// Twee getallen uitrekenen: de overstaande hoek en een hoek ernaast.
function tweeLijnen() {
  const A = pick(PUNT),
    m = lijnenSter(2),
    i = ri(0, 3),
    g = m.d[i],
    over = (i + 2) % 4,
    naast = (i + pick([1, 3])) % 4,
    doelen = [over, naast].sort((a, b) => a - b).map((k) => deel(m, k)),
    bekend = [deel(m, i)],
    afls = doelen.map((dl, k) => kies(afleidingen(m, k ? [...bekend, doelen[0]] : bekend, [], dl))),
    fields = doelen.map((dl, k) => ({
      ...F(`${hoekT(A, m, dl)} =`, grootte(m, dl), '°'),
      label: `${hoekWoord(A, m, dl)} in graden`,
      br: k > 0,
    }));
  const iOver = doelen.findIndex((dl) => dl[0] === over),
    iNaast = 1 - iOver,
    G = hoekTekst(A, m, deel(m, i));
  return {
    q: T(
      `De twee lijnen snijden elkaar in ${A}. Bereken ${hoekT(A, m, doelen[0])} en ${hoekT(A, m, doelen[1])}.`,
    ),
    fig: tekening(A, m, { bij: { [i]: { t: `${g}°` } } }),
    fields,
    rek: 'simpel',
    hint: T(
      `Een van de twee hoeken ligt recht tegenover ${hoekT(A, m, deel(m, i))}: die is even groot. De andere ligt ernaast: samen vormen ze een gestrekte hoek.`,
    ),
    steps: doelen.flatMap((dl, k) => stap(A, m, dl, afls[k])),
    traps: [
      {
        id: 'overstaand-en-naast-verwisseld',
        f: (v) => v[iOver] === 180 - g || v[iNaast] === g,
        m: `${hoekTekst(A, m, doelen[iOver])} ligt recht tegenover ${G}: die zijn even groot. ${hoekTekst(A, m, doelen[iNaast])} ligt naast ${G}: samen zijn ze 180°.`,
      },
      ...(g > 90
        ? []
        : [
            {
              id: 'recht-en-gestrekt-verwisseld',
              f: (v) => v[iNaast] === 90 - g,
              m: `${hoekTekst(A, m, doelen[iNaast])} en ${G} vormen samen een gestrekte hoek. Dat is 180°, niet 90°.`,
            },
          ]),
    ],
    v: () => doelen.every((dl, k) => echt(m, dl) === fields[k].a),
  };
}

// Aanwijzen welke hoek de overstaande hoek is, ook van een samengestelde hoek.
function aanwijzen() {
  const A = pick(PUNT),
    aantal = pick([2, 3, 3]),
    m = lijnenSter(aantal),
    n = m.n,
    i = ri(0, n - 1),
    samengesteld = aantal === 3 && coin(),
    doel = samengesteld ? [i, (i + 2) % n] : deel(m, i),
    goed = samengesteld ? [(i + 3) % n, (i + 5) % n] : deel(m, (i + n / 2) % n),
    vrij = (r) => delenVan(m, r).every((k) => !delenVan(m, doel).includes(k)),
    keuzes = samengesteld
      ? [
          ...Array.from({ length: n }, (_, k) => [k, (k + 2) % n]).filter(vrij),
          ...delenVan(m, goed).map((k) => deel(m, k)),
        ]
      : Array.from({ length: n }, (_, k) => deel(m, k)).filter(vrij),
    tekst = (r) => hoekTekst(A, m, r),
    opts = keuzes.map(tekst).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)),
    D = tekst(doel),
    fields = [
      {
        sel: opts,
        a: tekst(goed),
        pre: `De overstaande hoek van ${hoekT(A, m, doel)} is`,
        label: `Welke hoek is de overstaande hoek van ${hoekWoord(A, m, doel)}?`,
      },
    ];
  const enkel = samengesteld ? delenVan(m, goed).map((k) => tekst(deel(m, k))) : [];
  return {
    q: T(
      `Door ${A} gaan ${aantal === 2 ? 'twee' : 'drie'} lijnen. Welke hoek is de overstaande hoek van ${hoekT(A, m, doel)}?${
        samengesteld
          ? ` ${hoekT(A, m, doel)} is ${delenVan(m, doel)
              .sort((a, b) => a - b)
              .map((k) => hoekT(A, m, deel(m, k)))
              .join(' en ')} samen.`
          : ''
      }`,
    ),
    fig: tekening(A, m),
    fields,
    rek: false,
    hint: T(
      `Volg de twee benen van ${hoekT(A, m, doel)} door ${A} heen. Tussen de verlengden ligt de overstaande hoek.`,
    ),
    steps: [
      `De benen van ${hoekT(A, m, doel)} lopen door ${A} rechtdoor. Recht tegenover ${hoekT(A, m, doel)}, tussen de verlengden, ligt ${hoekT(A, m, goed)}.`,
      `Dus de overstaande hoek van ${hoekT(A, m, doel)} is ${hoekT(A, m, goed)}.`,
    ],
    traps: [
      ...(samengesteld
        ? [
            {
              id: 'deelhoek-en-samengestelde-hoek',
              f: (v) => enkel.includes(v[0]),
              m: `${D} bestaat uit twee deelhoeken. De overstaande hoek bestaat dan ook uit twee deelhoeken.`,
            },
          ]
        : []),
      {
        id: 'hoek-ernaast',
        f: (v) => v[0] !== fields[0].a && !enkel.includes(v[0]),
        m: `Die hoek ligt niet recht tegenover ${D}. Volg de benen van ${D} door ${A}: de overstaande hoek ligt tussen de verlengden.`,
      },
    ],
    // De overstaande hoek ligt 180° verder: elk been wijst precies de andere kant op.
    v: () => {
      const r = keuzes.find((k) => tekst(k) === fields[0].a);
      return [0, 1].every((j) => norm(m.stralen[r[j]].g - m.stralen[doel[j]].g) === 180);
    },
  };
}

// De overstaande hoek van een samengestelde hoek uitrekenen.
function samengesteldBerekenen() {
  const A = pick(PUNT);
  let m, gegeven, doel;
  if (coin()) {
    // Twee lijnen en een halve lijn in een van de vier hoeken.
    const s = stand(),
      a = until(
        () => ri(50, 130),
        (a) => Math.abs(a - 90) >= 10,
      ),
      [van, tot] = pick([
        [0, a],
        [a, 180],
        [180, 180 + a],
        [180 + a, 360],
      ]),
      h = s + van + ri(22, tot - van - 22),
      namen = coin() ? shuffle([...LIJN]).slice(0, 2) : [];
    m = ster({
      lijnen: [
        { richting: s, naam: namen[0] },
        { richting: s + a, naam: namen[1] },
      ],
      halve: [h],
      begin: pick([s, s + a, s + 180, s + a + 180, h]),
      metDeKlok: coin(),
    });
    // De twee deelhoeken naast de halve lijn.
    const j = m.stralen.findIndex((x) => x.lijn == null);
    gegeven = [(j + m.n - 1) % m.n, j];
    doel = [m.opp[(j + m.n - 1) % m.n], m.opp[(j + 1) % m.n]];
  } else {
    m = lijnenSter(3);
    const i = ri(0, 5);
    gegeven = [i, (i + 1) % 6];
    doel = [(i + 3) % 6, (i + 5) % 6];
  }
  const bekend = gegeven.map((i) => deel(m, i)),
    afl = kies(afleidingen(m, bekend, [], doel)),
    x = grootte(m, doel),
    N = hoekT(A, m, doel),
    gw = gegeven.map((i) => m.d[i]),
    fields = [{ ...F(`${N} =`, x, '°'), label: `${hoekWoord(A, m, doel)} in graden` }];
  return {
    q: T(
      `Bereken ${N}.${
        afst(m, ...doel) > 1
          ? ` Dat is ${delenVan(m, doel)
              .sort((a, b) => a - b)
              .map((k) => hoekT(A, m, deel(m, k)))
              .join(' en ')} samen.`
          : ''
      }`,
    ),
    fig: tekening(A, m, { bij: Object.fromEntries(gegeven.map((i) => [i, { t: `${m.d[i]}°` }])) }),
    fields,
    rek: 'simpel',
    hint: T(
      `${N} ligt recht tegenover ${hoekT(A, m, afl.heel)}. Overstaande hoeken zijn even groot. Hoe groot is ${hoekT(A, m, afl.heel)}?`,
    ),
    steps: stap(A, m, doel, afl),
    traps: [
      {
        id: 'deelhoek-en-samengestelde-hoek',
        f: (v) => gw.includes(v[0]),
        m: `${hoekTekst(A, m, doel)} ligt tegenover ${hoekTekst(A, m, afl.heel)}, en dat zijn twee deelhoeken samen. Tel ze op.`,
      },
      ...(x === 90
        ? []
        : [
            {
              id: 'overstaand-en-naast-verwisseld',
              f: (v) => v[0] === 180 - x,
              m: `${hoekTekst(A, m, doel)} ligt recht tegenover ${hoekTekst(A, m, afl.heel)}. Overstaande hoeken zijn even groot. Je rekende alsof ze naast elkaar liggen.`,
            },
          ]),
    ],
    v: () => echt(m, doel) === fields[0].a,
  };
}

// Zijn twee hoeken overstaand? Ook als de lijnen bij het punt niet rechtdoor lopen.
// Kort, zodat de keuzelijst op een telefoon past.
const JA = 'Ja, tegenover elkaar bij twee lijnen',
  NAAST = 'Nee, ze liggen naast elkaar',
  KNIK = 'Nee, de benen lopen niet rechtdoor';
function overstaandOfNiet() {
  const A = pick(PUNT),
    geval = pick(['ja', 'naast', 'knik', 'knik2']);
  let m, extra;
  if (geval === 'ja' || geval === 'naast') m = lijnenSter(2);
  else
    m = until(
      () => {
        const s = stand(),
          a = ri(50, 130),
          kant = () => pick([1, -1]) * ri(15, 30);
        if (geval === 'knik') {
          // Geen twee halve lijnen in elkaars verlengde: dat is het geval met een lijn (knik2).
          const [d1, d2] = [kant(), kant()];
          return ster({
            halve: [s, s + a, s + 180 + d1, s + a + 180 + d2],
            begin: pick([s, s + a, s + 180 + d1, s + a + 180 + d2]),
            metDeKlok: coin(),
          });
        }
        const h2 = s + a + 180 + kant();
        return ster({
          lijnen: [{ richting: s, naam: coin() ? pick(LIJN) : undefined }],
          halve: [s + a, h2],
          begin: pick([s, s + 180, s + a, h2]),
          metDeKlok: coin(),
        });
      },
      (m) => m.n === 4 && m.d.every((g) => g >= 25 && g <= 155),
    );
  // Wat je in de figuur ziet: of halve lijnen in elkaars verlengde liggen.
  if (geval === 'knik') extra = 'Geen van de halve lijnen ligt in het verlengde van een andere.';
  if (geval === 'knik2') extra = 'De twee halve lijnen liggen niet in elkaars verlengde.';
  const i = ri(0, 3),
    j = (i + (geval === 'naast' ? 1 : 2)) % 4,
    [p, q] = [i, j].sort((a, b) => a - b).map((k) => deel(m, k)),
    P = hoekTekst(A, m, p),
    Q = hoekTekst(A, m, q),
    goed = geval === 'ja' ? JA : geval === 'naast' ? NAAST : KNIK,
    fields = [
      {
        sel: [JA, NAAST, KNIK],
        a: goed,
        label: `Zijn hoek ${A}${p[0] + 1} en hoek ${A}${q[0] + 1} overstaande hoeken?`,
      },
    ];
  const trap = (id, keuze, tekst) => ({ id, f: (v) => v[0] === keuze, m: tekst });
  const traps =
    geval === 'ja'
      ? [
          trap(
            'tegenover-en-naast-verwisseld',
            NAAST,
            `${P} en ${Q} hebben geen been samen: ze liggen niet naast elkaar, maar tegenover elkaar.`,
          ),
          trap(
            'lijnen-lopen-wel-door',
            KNIK,
            `Door ${A} gaan twee lijnen. Een lijn loopt rechtdoor, dus de benen lopen wel door.`,
          ),
        ]
      : geval === 'naast'
        ? [
            trap(
              'tegenover-en-naast-verwisseld',
              JA,
              `${P} en ${Q} hebben een been samen: ze liggen naast elkaar, niet tegenover elkaar.`,
            ),
            trap(
              'lijnen-lopen-wel-door',
              KNIK,
              `Door ${A} gaan twee lijnen, en die lopen rechtdoor. Maar ${P} en ${Q} hebben een been samen.`,
            ),
          ]
        : [
            trap(
              'lijnen-lopen-niet-door',
              JA,
              geval === 'knik'
                ? `${P} en ${Q} liggen wel tegenover elkaar, maar de halve lijnen lopen bij ${A} niet rechtdoor. Alleen bij twee lijnen die elkaar snijden zijn de hoeken overstaand.`
                : `De lijn loopt wel rechtdoor, maar de twee halve lijnen niet. Dan zijn ${P} en ${Q} niet overstaand.`,
            ),
            trap(
              'tegenover-en-naast-verwisseld',
              NAAST,
              `${P} en ${Q} hebben geen been samen: ze liggen niet naast elkaar. Kijk of de benen bij ${A} rechtdoor lopen.`,
            ),
          ];
  const naastTekst = geval === 'naast';
  return {
    q: T(`Zijn ${hoekT(A, m, p)} en ${hoekT(A, m, q)} overstaande hoeken?`),
    fig: tekening(A, m, { desc: extra ? (z) => [...z, extra].join(' ') : undefined }),
    fields,
    rek: false,
    hint: T(
      'Overstaande hoeken liggen recht tegenover elkaar, bij twee lijnen die elkaar snijden. De benen van de ene hoek lopen rechtdoor in de benen van de andere.',
    ),
    steps: naastTekst
      ? [
          `${hoekT(A, m, p)} en ${hoekT(A, m, q)} hebben een been samen: ze liggen naast elkaar.`,
          'Dus het zijn geen overstaande hoeken. Samen vormen ze een gestrekte hoek.',
        ]
      : geval === 'ja'
        ? [
            `Door ${A} gaan twee lijnen. De benen van ${hoekT(A, m, p)} lopen rechtdoor in de benen van ${hoekT(A, m, q)}.`,
            `Dus ${hoekT(A, m, p)} en ${hoekT(A, m, q)} zijn overstaande hoeken, en ze zijn even groot.`,
          ]
        : [
            `${hoekT(A, m, p)} en ${hoekT(A, m, q)} liggen tegenover elkaar, maar ${geval === 'knik' ? 'de halve lijnen lopen' : 'de twee halve lijnen lopen'} bij ${A} niet rechtdoor.`,
            'Dus het zijn geen overstaande hoeken. Je weet dan niet dat ze even groot zijn.',
          ],
    traps,
    // Reken met de richtingen: overstaand als elk been van de ene hoek precies de andere kant op wijst als een
    // been van de andere. Hebben de hoeken een been samen, dan liggen ze naast elkaar.
    v: () => {
      const r = (k) => m.stralen[k].g,
        over = [0, 1].every((t) => norm(r(q[t]) - r(p[t])) === 180),
        samen = p.some((k) => q.includes(k));
      return fields[0].a === (over ? JA : samen ? NAAST : KNIK);
    },
  };
}

const s382overstaand = () =>
  pick([tweeLijnen, tweeLijnen, aanwijzen, samengesteldBerekenen, overstaandOfNiet])();

// ---------------------------------------------------------------------------------------------
// 383: meer lijnen door een punt. Twee hoeken na elkaar uitrekenen, met de regel erbij.

function config383() {
  const s = stand(),
    soort = pick(['lijnenHalf', 'lijnenHalf', 'drieLijnen', 'loodLijn', 'loodHalf', 'loodHalf']),
    namen = coin() ? shuffle([...LIJN]) : [];
  const lijn = (g, i) => ({ richting: g, naam: namen[i] });
  if (soort === 'lijnenHalf') {
    const a = until(
        () => ri(45, 135),
        (a) => Math.abs(a - 90) >= 10,
      ),
      [van, tot] = pick([
        [0, a],
        [a, 180],
        [180, 180 + a],
        [180 + a, 360],
      ]);
    return { lijnen: [lijn(s, 0), lijn(s + a, 1)], halve: [s + van + ri(22, tot - van - 22)] };
  }
  if (soort === 'drieLijnen') {
    const [a, b] = until(
      () => [ri(25, 105), ri(25, 105)],
      ([a, b]) => a + b <= 155,
    );
    return { lijnen: [lijn(s, 0), lijn(s + a, 1), lijn(s + a + b, 2)] };
  }
  if (soort === 'loodLijn') {
    // Twee lijnen loodrecht op elkaar, met het rechtehoekteken in een hoek waar de derde lijn niet door gaat.
    const c = ri(25, 65);
    return {
      lijnen: [lijn(s, 0), lijn(s + 90, 1), lijn(s + c, 2)],
      rechts: [
        pick([
          [s + 90, s + 180],
          [s + 270, s + 360],
        ]),
      ],
    };
  }
  // Twee lijnen, en een halve lijn loodrecht op de eerste lijn.
  const a = until(
    () => ri(25, 155),
    (a) => Math.abs(a - 90) >= 22,
  );
  return { lijnen: [lijn(s, 0), lijn(s + a, 1)], halve: [s + 90], rechts: [[s, s + 90]] };
}

function s383meerLijnen() {
  const A = pick(PUNT);
  const keuze = until(
    () => {
      const c = config383(),
        stralen = [...c.lijnen.flatMap((l) => [l.richting, l.richting + 180]), ...(c.halve || [])],
        m = ster({ lijnen: c.lijnen, halve: c.halve, begin: pick(stralen), metDeKlok: coin() });
      if (!m.d.every((g) => g >= 22 && g < 180)) return null;
      const index = (g) => m.stralen.findIndex((x) => x.g === norm(g)),
        rechts = (c.rechts || []).map(([g1, g2]) => {
          const r = [index(g1), index(g2)];
          return grootte(m, r) === 90 ? r : [r[1], r[0]];
        }),
        los = Array.from({ length: m.n }, (_, k) => k).filter(
          (k) => !rechts.some((r) => r[0] === k && afst(m, r[0], r[1]) === 1),
        ),
        gegeven = shuffle([...los]).slice(0, pick([1, 2])),
        bekend = [...gegeven.map((k) => deel(m, k)), ...rechts],
        kan = (bek, k) => afleidingen(m, bek, rechts, deel(m, k)).length > 0,
        paren = [];
      for (const t1 of los)
        if (!gegeven.includes(t1) && kan(bekend, t1))
          for (const t2 of los)
            if (
              t2 !== t1 &&
              !gegeven.includes(t2) &&
              !kan(bekend, t2) &&
              kan([...bekend, deel(m, t1)], t2)
            )
              paren.push([t1, t2]);
      return paren.length ? { m, rechts, gegeven, bekend, paar: pick(paren) } : null;
    },
    (x) => x !== null,
  );
  const { m, rechts, gegeven, bekend, paar } = keuze,
    doelen = paar.map((k) => deel(m, k)),
    alle = [
      afleidingen(m, bekend, rechts, doelen[0]),
      afleidingen(m, [...bekend, doelen[0]], rechts, doelen[1]),
    ],
    afls = alle.map(kies),
    goed = alle.map(regelsVan),
    xs = doelen.map((dl) => grootte(m, dl)),
    gw = gegeven.map((k) => m.d[k]),
    bij = Object.fromEntries(gegeven.map((k) => [k, { t: `${m.d[k]}°` }]));
  for (const r of rechts) if (afst(m, r[0], r[1]) === 1) bij[r[0]] = { recht: true };
  const samen = rechts
    .filter((r) => afst(m, r[0], r[1]) > 1)
    .map((r) => ({ delen: delenVan(m, r), recht: true }));
  const fields = doelen.flatMap((dl, k) => [
    {
      ...F(`${hoekT(A, m, dl)} =`, xs[k], '°'),
      label: `${hoekWoord(A, m, dl)} in graden`,
      br: k > 0,
    },
    {
      sel: REGELS,
      a: afls[k].regel,
      ook: goed[k].filter((r) => r !== afls[k].regel),
      pre: '(',
      post: ')',
      label: `Welke regel gebruik je voor ${hoekWoord(A, m, dl)}?`,
    },
  ]);
  // Valkuilen bij de getallen, voor elk van de twee velden, met één melding per soort fout.
  const perVeld = doelen.map((dl, k) =>
    getalValkuilen(A, m, dl, afls[k], k ? [...gw, xs[0]] : gw, 2 * k),
  );
  const ids = [...new Set(perVeld.flat().map((t) => t.id))];
  const getalTraps = ids.map((id) => {
    const ts = perVeld.map((lijst) => lijst.find((t) => t.id === id));
    return {
      id,
      f: (v) => ts.some((t) => t && t.f(v)),
      melding: (v) => {
        const k = ts.findIndex((t) => t && t.f(v));
        return `Bij ${hoekTekst(A, m, doelen[k])}: ${ts[k].m}`;
      },
    };
  });
  const fout = (v, k) => v[2 * k + 1] && !goed[k].includes(v[2 * k + 1]);
  const regelTekst = (k, r) => {
    const N = hoekTekst(A, m, doelen[k]);
    return r === RECHT
      ? `Bij ${N}: de regel rechte hoek gebruik je bij een rechtehoekteken, en ${N} ligt niet in een hoek met een rechtehoekteken.`
      : r === OVERSTAAND
        ? `Bij ${N}: tegenover ${N} ligt geen hoek die je al weet. Gebruik een andere regel.`
        : `Bij ${N}: ${N} vormt niet met hoeken die je al weet een gestrekte hoek. Gebruik een andere regel.`;
  };
  return {
    q: T(
      `Bereken ${hoekT(A, m, doelen[0])} en daarna ${hoekT(A, m, doelen[1])}. Kies bij elke hoek de regel die je gebruikt.`,
    ),
    fig: tekening(A, m, { bij, samen }),
    fields,
    rek: 'simpel',
    hint: T(
      `Begin met ${hoekT(A, m, doelen[0])}. ${regelHint(A, m, afls[0])} Gebruik daarna ${hoekT(A, m, doelen[0])} om ${hoekT(A, m, doelen[1])} uit te rekenen.`,
    ),
    steps: doelen.flatMap((dl, k) => stap(A, m, dl, afls[k])),
    traps: [
      ...getalTraps,
      {
        id: 'verkeerde-regel',
        f: (v) => fout(v, 0) || fout(v, 1),
        melding: (v) => {
          const k = fout(v, 0) ? 0 : 1;
          return regelTekst(k, v[2 * k + 1]);
        },
      },
    ],
    // Meet elke hoek in de figuur met het inproduct van de richtingen van zijn benen.
    v: () => doelen.every((dl, k) => echt(m, dl) === fields[2 * k].a),
  };
}

// ---------------------------------------------------------------------------------------------
// 384: hoeken rond een punt, gelijke delen en veelvouden.

// Halve lijnen rond een punt met de deelhoeken delen, in de volgorde van de nummers.
// Liggen twee halve lijnen rond een punt (bijna) in elkaars verlengde? Dan lijkt het een lijn, en dan lijken er
// overstaande hoeken te zijn. delen zijn de deelhoeken rond het punt.
const bijnaLijn = (delen) =>
  delen.some((_, i) =>
    delen.some((__, j) => {
      const s = som(Array.from({ length: j + 1 }, (___, k) => delen[(i + k) % delen.length]));
      return s >= 170 && s <= 190;
    }),
  );
function rond(delen) {
  const s = stand(),
    o = pick([1, -1]),
    cum = delen.slice(0, -1).reduce((acc, x) => [...acc, acc[acc.length - 1] + x], [0]);
  return ster({ halve: cum.map((c) => s + o * c), begin: s, metDeKlok: o === -1 });
}
// De zin met de hele hoek en de regel, als eerste regel van de uitwerking.
function heleZin(A, m, tot, k) {
  const delen = Array.from({ length: k }, (_, i) => i);
  return tot === 360
    ? `${delen.map((i) => hoekT(A, m, deel(m, i))).join(' + ')} = 360° (helemaal rond),`
    : `${hoekT(A, m, [0, k])} = ${tot}° (${tot === 180 ? GESTREKT : RECHT}),`;
}

// Alle hoeken op één na zijn gegeven, rond een punt.
function rondEenPunt() {
  const A = pick(PUNT),
    k = ri(3, 5),
    metRecht = k > 3 && coin(),
    delen = until(
      () => {
        const xs = Array.from({ length: k - 1 }, () => ri(30, 150));
        if (metRecht) xs[0] = 90;
        return shuffle([...xs, 360 - som(xs)]);
      },
      (xs) =>
        xs.every((x) => x >= 30 && x <= 160) &&
        !bijnaLijn(xs) &&
        xs.filter((x) => x === 90).length === (metRecht ? 1 : 0),
    ),
    m = rond(delen),
    recht = metRecht ? delen.indexOf(90) : -1,
    doel = pick(delen.map((_, i) => i).filter((i) => i !== recht)),
    x = delen[doel],
    anders = delen.filter((_, i) => i !== doel),
    bij = Object.fromEntries(
      delen.map((g, i) => [i, i === recht ? { recht: true } : i === doel ? {} : { t: `${g}°` }]),
    ),
    N = hoekT(A, m, deel(m, doel)),
    fields = [{ ...F(`${N} =`, x, '°'), label: `${hoekWoord(A, m, deel(m, doel))} in graden` }];
  const traps = [];
  if (metRecht)
    traps.push({
      id: 'rechte-hoek-vergeten',
      f: (v) => v[0] === x + 90,
      m: `Je vergat de rechte hoek. Bij ${hoekTekst(A, m, deel(m, recht))} staat een rechtehoekteken: die hoek is 90°.`,
    });
  if (180 - som(anders) > 0)
    traps.push({
      id: 'rond-is-180',
      f: (v) => v[0] === 180 - som(anders),
      m: 'Alle hoeken rond een punt zijn samen 360°, niet 180°.',
    });
  const over = anders.filter((g) => g !== x && g !== 90);
  if (over.length)
    traps.push({
      id: 'hoek-overgenomen',
      f: (v) => over.includes(v[0]),
      m: `Je nam de grootte van een andere hoek over. Reken ${hoekTekst(A, m, deel(m, doel))} uit: alle hoeken samen zijn 360°.`,
    });
  return {
    q: T(`Vanuit ${A} gaan ${TAL[k]} halve lijnen. Bereken ${N}.`),
    fig: tekening(A, m, { bij }),
    fields,
    rek: 'simpel',
    hint: T(
      `Helemaal rond is 360°. Trek de hoeken die je weet af van 360°.${metRecht ? ' Vergeet de rechte hoek niet.' : ''}`,
    ),
    steps: [
      heleZin(A, m, 360, k),
      `dus ${N} = 360° - ${anders.map((g) => `${g}°`).join(' - ')} = ${x}°.`,
    ],
    traps,
    v: () => echt(m, deel(m, doel)) === fields[0].a,
  };
}

// Hoeken met hetzelfde teken zijn even groot: rond een punt, op een gestrekte hoek of in een rechte hoek.
function gelijkeDelen() {
  const A = pick(PUNT),
    tot = pick([360, 360, 180, 180, 90]),
    teken = pick(['×', '•']),
    naam = TEKEN[teken],
    { delen, gelijk } = until(
      () => {
        const k = tot === 360 ? ri(4, 6) : tot === 180 ? ri(3, 4) : ri(2, 3),
          mx =
            tot === 90
              ? k
              : pick([k, k - 1, k - 2].filter((x) => x >= 2 && (tot !== 360 || x < k))),
          x = mx === k ? tot / mx : ri(20, 100),
          rest = Array.from({ length: k - mx }, () => (coin() && tot === 360 ? 90 : ri(30, 140)));
        if (rest.length) rest[rest.length - 1] = tot - mx * x - som(rest.slice(0, -1));
        const plekken = shuffle(Array.from({ length: k }, (_, i) => i)).slice(0, mx),
          ds = [];
        let r = 0;
        for (let i = 0; i < k; i++) ds.push(plekken.includes(i) ? x : rest[r++]);
        return { delen: ds, gelijk: plekken.sort((a, b) => a - b) };
      },
      ({ delen, gelijk }) =>
        delen.every((g) => Number.isInteger(g) && g >= 20 && g <= 160) &&
        delen[gelijk[0]] !== 90 &&
        delen.filter((g) => g === 90).length <= 1 &&
        delen.filter((g, i) => !gelijk.includes(i)).every((g) => g !== delen[gelijk[0]]) &&
        som(delen) === tot &&
        (tot !== 360 || !bijnaLijn(delen)),
    ),
    m =
      tot === 360
        ? rond(delen)
        : zijde(tot, delen, {
            s: stand(),
            o: pick([1, -1]),
            omgekeerd: coin(),
            naam: coin() ? pick(LIJN) : undefined,
          }),
    k = delen.length,
    mx = gelijk.length,
    x = delen[gelijk[0]],
    doel = pick(gelijk),
    anders = delen.filter((_, i) => !gelijk.includes(i)),
    recht = tot === 360 ? delen.findIndex((g, i) => g === 90 && !gelijk.includes(i)) : -1,
    bij = Object.fromEntries(
      delen.map((g, i) => [
        i,
        gelijk.includes(i) ? { teken } : i === recht ? { recht: true } : { t: `${g}°` },
      ]),
    ),
    N = hoekT(A, m, deel(m, doel)),
    fields = [{ ...F(`${N} =`, x, '°'), label: `${hoekWoord(A, m, deel(m, doel))} in graden` }],
    aantal = TAL[mx];
  const fig = tekening(A, m, {
    bij,
    samen: tot === 90 ? [{ delen: delen.map((_, i) => i), recht: true }] : [],
  });
  const traps = [
    {
      id: 'niet-gedeeld',
      f: (v) => v[0] === mx * x,
      m: `Dat zijn de ${aantal} hoeken met een ${naam} samen. Deel nog door ${mx}.`,
    },
  ];
  const alsTot = (t, id, tekst) => {
    const w = (t - som(anders)) / mx;
    if (w > 0 && Number.isInteger(w) && w !== x && w !== mx * x)
      traps.push({ id, f: (v) => v[0] === w, m: tekst });
  };
  if (recht >= 0)
    alsTot(
      360 + 90,
      'rechte-hoek-vergeten',
      `Je vergat de rechte hoek. Bij ${hoekTekst(A, m, deel(m, recht))} staat een rechtehoekteken: die hoek is 90°.`,
    );
  if (tot === 360)
    alsTot(180, 'rond-is-180', 'Alle hoeken rond een punt zijn samen 360°, niet 180°.');
  if (tot === 180)
    alsTot(360, 'gestrekt-is-360', 'Een gestrekte hoek is 180°. Alleen helemaal rond is 360°.');
  if (tot === 90) alsTot(180, 'recht-en-gestrekt-verwisseld', 'Een rechte hoek is 90°, niet 180°.');
  const plek =
    tot === 360
      ? `Vanuit ${A} gaan ${TAL[k]} halve lijnen.`
      : tot === 180
        ? `Door ${A} gaat een lijn, met ${TAL[k - 1]} halve lijnen aan één kant.`
        : `${hoekT(A, m, [0, k])} is een rechte hoek.`;
  return {
    q: T(`${plek} De hoeken met een ${naam} zijn even groot. Bereken ${N}.`),
    fig,
    fields,
    rek: 'simpel',
    hint: T(
      `${tot === 360 ? 'Helemaal rond is 360°.' : tot === 180 ? 'Een gestrekte hoek is 180°.' : 'Een rechte hoek is 90°.'} ${anders.length ? `Trek eerst de hoeken die je weet eraf. Verdeel wat overblijft over de ${aantal} hoeken met een ${naam}.` : `Verdeel ${tot}° over de ${aantal} hoeken met een ${naam}.`}`,
    ),
    steps: [
      heleZin(A, m, tot, k),
      anders.length
        ? `De ${aantal} hoeken met een ${naam} zijn samen ${tot}° - ${anders.map((g) => `${g}°`).join(' - ')} = ${mx * x}°.`
        : `De ${aantal} hoeken met een ${naam} zijn samen ${tot}°.`,
      `Ze zijn even groot, dus ${N} = ${mx * x}° : ${mx} = ${x}°.`,
    ],
    traps,
    v: () => echt(m, deel(m, doel)) === fields[0].a,
  };
}

// Elke volgende hoek is een veelvoud van de vorige (op een gestrekte of rechte hoek), of elke hoek is een
// veelvoud van de eerste (rond een punt). delen zijn de groottes in delen, in de volgorde van de nummers.
const KETENS = {
  180: [
    [1, 2],
    [1, 3],
    [1, 4],
    [1, 5],
    [1, 2, 6],
    [1, 3, 6],
  ],
  90: [
    [1, 2],
    [1, 4],
  ],
};
const VEELVOUDEN = [
  [1, 2, 3, 4],
  [1, 2, 4, 5],
  [1, 2, 3, 3],
  [1, 3, 5, 6],
  [1, 4, 4],
  [1, 2, 2],
];
const keer = (n) =>
  n === 2 ? 'twee' : n === 3 ? 'drie' : n === 4 ? 'vier' : n === 5 ? 'vijf' : 'zes';

function veelvouden() {
  const A = pick(PUNT),
    tot = pick([180, 180, 90, 360, 360]),
    keten = tot !== 360,
    delen = keten
      ? pick(KETENS[tot])
      : (() => {
          const [eerste, ...rest] = pick(VEELVOUDEN);
          return until(
            () => [eerste, ...shuffle(rest)],
            (ds) => !bijnaLijn(ds.map((p) => (p * 360) / som(ds))),
          );
        })(),
    k = delen.length,
    S = som(delen),
    x = tot / S,
    groottes = delen.map((p) => p * x),
    m =
      tot === 360
        ? rond(groottes)
        : zijde(tot, groottes, {
            s: stand(),
            o: pick([1, -1]),
            omgekeerd: coin(),
            naam: coin() ? pick(LIJN) : undefined,
          }),
    H = (i) => hoekT(A, m, deel(m, i)),
    HT = (i) => hoekTekst(A, m, deel(m, i)),
    // De tweede vraag: de grootste hoek, of bij een keten soms de middelste.
    tweede = keten && k === 3 && coin() ? 1 : delen.indexOf(Math.max(...delen)),
    fields = [
      { ...F(`${H(0)} =`, x, '°'), label: `${hoekWoord(A, m, deel(m, 0))} in graden` },
      {
        ...F(`${H(tweede)} =`, groottes[tweede], '°'),
        label: `${hoekWoord(A, m, deel(m, tweede))} in graden`,
        br: true,
      },
    ];
  // De zinnen over de veelvouden.
  const zinnen = keten
    ? delen.slice(1).map((p, i) => `${H(i + 1)} is ${keer(p / delen[i])} keer zo groot als ${H(i)}`)
    : delen.slice(1).map((p, i) => `${H(i + 1)} is ${keer(p)} keer zo groot als ${H(0)}`);
  const lijstZin = (zs) =>
    zs.length === 1 ? zs[0] : `${zs.slice(0, -1).join(', ')} en ${zs[zs.length - 1]}`;
  const plek =
    tot === 360
      ? `Vanuit ${A} gaan ${TAL[k]} halve lijnen.`
      : tot === 180
        ? `Door ${A} gaat een lijn, met ${k - 1 === 1 ? 'een halve lijn' : `${TAL[k - 1]} halve lijnen`} aan één kant.`
        : `${hoekT(A, m, [0, k])} is een rechte hoek.`;
  const delenZin = keten
    ? delen
        .slice(1)
        .map((p, i) =>
          i === 0
            ? `${H(1)} ${p} delen`
            : `${H(i + 1)} ${keer(p / delen[i])} keer zoveel: ${p / delen[i]} * ${delen[i]} = ${p} delen`,
        )
    : delen.slice(1).map((p, i) => `${H(i + 1)} ${p} delen`);
  const traps = [];
  const val = (id, w, tekst, veld = 0) => {
    if (
      w > 0 &&
      Number.isInteger(w) &&
      w !== fields[veld].a &&
      !traps.some((t) => t.w === w && t.veld === veld)
    )
      traps.push({ id, w, veld, f: (v) => v[veld] === w, m: tekst });
  };
  val(
    'aantal-hoeken-in-plaats-van-delen',
    tot / k,
    `Je deelde door het aantal hoeken. Maar de hoeken zijn niet even groot: tel de delen. Samen zijn het ${S} delen.`,
  );
  if (keten && k === 3)
    val(
      'veelvoud-van-de-vorige',
      tot / (1 + delen[1] + delen[2] / delen[1]),
      `${HT(2)} is een veelvoud van ${HT(1)}, niet van ${HT(0)}. Reken eerst uit hoeveel delen ${HT(1)} is.`,
    );
  if (tot === 360)
    val('rond-is-180', 180 / S, 'Alle hoeken rond een punt zijn samen 360°, niet 180°.');
  if (tot === 180)
    val('gestrekt-is-360', 360 / S, 'Een gestrekte hoek is 180°. Alleen helemaal rond is 360°.');
  if (tot === 90)
    val('recht-en-gestrekt-verwisseld', 180 / S, 'Een rechte hoek is 90°, niet 180°.');
  val(
    'delen-in-plaats-van-graden',
    delen[tweede],
    `Dat is het aantal delen. Eén deel is ${x}°, dus doe ${delen[tweede]} * ${x}.`,
    1,
  );
  return {
    q: T(`${plek} ${lijstZin(zinnen)}. Bereken ${H(0)} en ${H(tweede)}.`),
    fig: tekening(A, m, {
      samen: tot === 90 ? [{ delen: delen.map((_, i) => i), recht: true }] : [],
    }),
    fields,
    rek: 'simpel',
    hint: T(
      `Neem ${H(0)} als 1 deel. Hoeveel delen is elke andere hoek? Tel de delen op: samen zijn ze ${tot}°.`,
    ),
    steps: [
      `Neem ${H(0)} als 1 deel. Dan is ${lijstZin(delenZin)}.`,
      heleZin(A, m, tot, k),
      `dus ${delen.join(' + ')} = ${S} delen is ${tot}°.`,
      `1 deel is ${tot}° : ${S} = ${x}°, dus ${H(0)} = ${x}°.`,
      `${H(tweede)} = ${delen[tweede]} * ${x}° = ${groottes[tweede]}°.`,
    ],
    traps: traps.map(({ id, f, m: tekst }) => ({ id, f, m: tekst })),
    // Meet de hoeken in de figuur, en kijk of de veelvouden kloppen.
    v: () =>
      echt(m, deel(m, 0)) === fields[0].a &&
      echt(m, deel(m, tweede)) === fields[1].a &&
      delen.every((p, i) => m.d[i] * delen[0] === p * m.d[0]),
  };
}

const s384rondEenPunt = () =>
  pick([rondEenPunt, gelijkeDelen, gelijkeDelen, veelvouden, veelvouden])();

// ---------------------------------------------------------------------------------------------
// De uitleg.

const VB_DEEL = tekening('A', zijde(180, [50, 130], { s: 0, o: 1, omgekeerd: false }), {
  bij: { 0: { t: '50°' } },
});
const VB_RECHT = tekening('B', zijde(180, [35, 90, 55], { s: 0, o: 1, omgekeerd: false }), {
  bij: { 0: { t: '35°' }, 1: { recht: true } },
});
const VB_OVER = tekening('S', ster({ lijnen: [{ richting: 20 }, { richting: 135 }], begin: 20 }), {
  bij: { 0: { t: '115°' } },
});
const VB_KNIK = puntMetLijnen({
  naam: 'P',
  halve: [10, 120, 215, 280],
  begin: 10,
  desc: (z) => [...z, 'Geen van de halve lijnen ligt in het verlengde van een andere.'].join(' '),
});
const VB_MEER = tekening(
  'K',
  ster({ lijnen: [{ richting: 15 }, { richting: 125 }], halve: [55], begin: 15 }),
  {
    bij: { 0: { t: '40°' }, 1: { t: '70°' } },
  },
);
const VB_ROND = tekening('M', ster({ halve: [0, 100, 190, 260], begin: 0 }), {
  bij: { 0: { t: '100°' }, 1: { recht: true }, 2: { t: '70°' } },
});

export default {
  slug: 'hoeken-berekenen-bij-snijdende-lijnen',
  title: 'Hoeken berekenen bij snijdende lijnen',
  intro:
    'Gaan er lijnen door één punt, dan kun je hoeken uitrekenen zonder te meten. Hier leer je rekenen met de rechte hoek, de gestrekte hoek, overstaande hoeken en hoeken rond een punt. Bij elke stap schrijf je de regel erbij.',
  description:
    'Hoeken berekenen bij snijdende lijnen: rechte hoek, gestrekte hoek, overstaande hoeken en hoeken rond een punt, met deelhoeken. Gratis met uitleg.',
  videos: {},
  skills: [
    [381, 'Rekenen met de rechte en de gestrekte hoek', s381rechtOfGestrekt],
    [382, 'Overstaande hoeken', s382overstaand],
    [383, 'Meer lijnen door een punt', s383meerLijnen],
    [384, 'Hoeken rond een punt', s384rondEenPunt],
  ],
  learn: [
    {
      t: 'Deelhoeken',
      p: [
        'Gaan er meer lijnen of halve lijnen door een punt, dan liggen er een paar hoeken naast elkaar. Die heten {{=deelhoek|deelhoeken}}. In de figuur staat bij elke deelhoek een klein nummer.',
        'Je schrijft een deelhoek met de letter van het punt en het nummer klein eronder: ∠A_1, ∠A_2. Twee deelhoeken naast elkaar samen schrijf je als ∠A_12. Dat spreek je uit als "hoek A een twee".',
        'Staat er "Bereken", dan meet je niet, maar reken je met een regel.',
      ],
      ex: {
        q: T('Bereken ∠A_2.') + VB_DEEL,
        steps: ['∠A_12 = 180° (gestrekte hoek),', 'dus ∠A_2 = 180° - 50° = 130°.'],
      },
      watch: '∠A_12 is niet hetzelfde als ∠A_1 of ∠A_2: het is die twee samen.',
    },
    {
      t: 'Rechte hoek en gestrekte hoek',
      p: [
        'Een rechte hoek is 90°. Je ziet hem aan het rechtehoekteken. Een {{gestrekte-hoek|gestrekte hoek}} is 180°: de benen vormen samen een rechte lijn.',
        'Ligt een hoek in een rechte of gestrekte hoek, dan trek je de andere deelhoeken af van 90° of 180°.',
        'Schrijf achter elke stap tussen haakjes de regel die je gebruikt: (rechte hoek) of (gestrekte hoek).',
      ],
      ex: {
        q: T('Bereken ∠B_3.') + VB_RECHT,
        steps: ['∠B_123 = 180° (gestrekte hoek),', 'dus ∠B_3 = 180° - 35° - 90° = 55°.'],
      },
      watch: 'Vergeet de rechte hoek niet: die telt ook mee, ook al staat er geen getal bij.',
    },
    {
      t: 'Overstaande hoeken',
      p: [
        'Snijden twee lijnen elkaar, dan liggen er twee paar hoeken recht tegenover elkaar. Dat zijn {{overstaande-hoeken|overstaande hoeken}}. Overstaande hoeken zijn even groot.',
        'Dat geldt ook voor een samengestelde hoek: tegenover ∠A_12 ligt een hoek die even groot is als ∠A_1 en ∠A_2 samen.',
        'Lopen de benen bij het punt niet rechtdoor, zoals bij halve lijnen met een knik, dan zijn de hoeken niet overstaand. Dan weet je niet dat ze even groot zijn.',
      ],
      ex: {
        q: T('Bereken ∠S_2 en ∠S_3.') + VB_OVER,
        steps: [
          '∠S_3 = ∠S_1 = 115° (overstaande hoeken)',
          '∠S_12 = 180° (gestrekte hoek),',
          'dus ∠S_2 = 180° - 115° = 65°.',
        ],
      },
      watch:
        'Overstaand is recht tegenover, niet ernaast. Twee hoeken naast elkaar op een lijn zijn samen 180°.',
    },
    {
      t: 'Geen overstaande hoeken',
      p: [
        'In de figuur hieronder liggen ∠P_1 en ∠P_3 wel tegenover elkaar, maar de halve lijnen lopen bij P niet rechtdoor. Er zijn geen twee lijnen die elkaar snijden. Dus ∠P_1 en ∠P_3 zijn geen overstaande hoeken.',
      ],
      ex: {
        q: T('Zijn ∠P_1 en ∠P_3 overstaande hoeken?') + VB_KNIK,
        steps: [
          'De halve lijnen lopen bij P niet rechtdoor.',
          'Dus het zijn geen overstaande hoeken.',
        ],
      },
    },
    {
      t: 'Meer lijnen door een punt',
      p: [
        'Gaan er veel lijnen door een punt, reken dan stap voor stap. Zoek eerst een hoek die je met één regel kunt uitrekenen. Met die hoek reken je daarna de volgende uit.',
        'Bij elke stap kies je een regel: rechte hoek, gestrekte hoek of overstaande hoeken. Schrijf die erachter.',
      ],
      ex: {
        q: T('Bereken ∠K_4 en daarna ∠K_3.') + VB_MEER,
        steps: [
          '∠K_4 = ∠K_12 = 40° + 70° = 110° (overstaande hoeken)',
          '∠K_34 = 180° (gestrekte hoek),',
          'dus ∠K_3 = 180° - 110° = 70°.',
        ],
      },
    },
    {
      t: 'Hoeken rond een punt',
      p: [
        'Alle hoeken rond een punt zijn samen 360°: helemaal rond.',
        'Hebben hoeken hetzelfde teken, zoals een kruisje, dan zijn ze even groot. Trek eerst de hoeken die je weet af. Verdeel wat overblijft over de hoeken met het teken.',
        'Is een hoek een paar keer zo groot als een andere, reken dan in delen. Neem de kleinste hoek als 1 deel, tel alle delen op en deel 360°, 180° of 90° door het aantal delen.',
      ],
      ex: {
        q: T('Bereken ∠M_4.') + VB_ROND,
        steps: [
          '∠M_1 + ∠M_2 + ∠M_3 + ∠M_4 = 360° (helemaal rond),',
          'dus ∠M_4 = 360° - 100° - 90° - 70° = 100°.',
        ],
      },
      watch: 'Rond een punt is het samen 360°, op een rechte lijn 180°.',
    },
  ],
};
