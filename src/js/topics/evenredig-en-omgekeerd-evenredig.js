// Onderwerp: Evenredig en omgekeerd evenredig. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
// Verhoudingen vereenvoudigen, een verhoudingstabel invullen met × en : (zoals in havo/vwo 1, met
// pijlen boven en onder de tabel en zonder kruislings vermenigvuldigen), een verhouding met drie
// getallen, evenredig of omgekeerd evenredig herkennen en uitrekenen, en de grafiek bij een
// evenredig verband. Voor havo 3 ook de formule y = a / x bij omgekeerd evenredig: opstellen en ermee
// rekenen. Kruislings vermenigvuldigen staat in Verhoudingstabellen (havo 3). Een
// ontbrekend getal bij een verhaal, zoals een recept, staat daar al als Verhaalsom.
import { graph } from '../figures.js';
import { ri, pick, coin, shuffle, until, gcd, near, d, ap, isNice } from '../math.js';
import { F, H, MC, euro, miss, trap, vtp } from './shared.js';
import { T } from '../typeset.js';
import { UF, U, invullen, metUitdrukking } from '../uitdrukking.js';

// Of de getallen in v dezelfde verhouding hebben als die in w, allemaal groter dan 0.
const zelfdeVerhouding = (v, w) =>
  w.every((x, i) => Number.isFinite(v[i]) && v[i] > 0 && near(v[i] * w[0], v[0] * x, 1e-9));
const ggd = (xs) => xs.reduce((a, b) => gcd(a, b));
const LETTERS = 'abc';

// --- 283 Een verhouding vereenvoudigen ---

// Eigen verhalen met twee hoeveelheden. k zijn de getallen waarmee de vereenvoudigde verhouding
// is vermenigvuldigd.
const TWEE = [
  {
    A: 'kinderen',
    B: 'volwassenen',
    k: [3, 4, 5, 6, 8, 12],
    t: (a, b) => `Bij een zwemclub zijn ${a} kinderen en ${b} volwassenen lid.`,
  },
  {
    A: 'siroop',
    B: 'water',
    k: [10, 20, 25, 50],
    t: (a, b) => `Voor een kan limonade meng je ${a} ml siroop met ${b} ml water.`,
  },
  {
    A: 'fietsen',
    B: 'scooters',
    k: [4, 6, 7, 8, 9],
    t: (a, b) => `In een stalling staan ${a} fietsen en ${b} scooters.`,
  },
  {
    A: 'rood',
    B: 'groen',
    k: [2, 3, 4, 5, 6],
    t: (a, b) => `In een pot zitten ${a} rode en ${b} groene knikkers.`,
  },
];
const DRIE = [
  {
    n: ['rood', 'geel', 'wit'],
    k: [10, 20, 25, 50],
    t: ([a, b, c]) => `Voor een kleur verf meng je ${a} ml rood, ${b} ml geel en ${c} ml wit.`,
  },
  {
    n: ['tenten', 'caravans', 'campers'],
    k: [2, 3, 4, 5, 6, 8],
    t: ([a, b, c]) => `Op een camping staan ${a} tenten, ${b} caravans en ${c} campers.`,
  },
  {
    n: ['voetbal', 'hockey', 'tennis'],
    k: [5, 6, 8, 10, 12],
    t: ([a, b, c]) =>
      `Een sportclub heeft ${a} leden die voetballen, ${b} die hockeyen en ${c} die tennissen.`,
  },
];
const NIET_VEREENVOUDIGD =
  'Je verhouding klopt, maar kan nog eenvoudiger. Deel alle getallen door hetzelfde getal, tot het niet meer kan.';
const GEEN_HELE =
  'Een verhouding vereenvoudig je tot hele getallen. Vermenigvuldig eerst met 10 om de komma weg te krijgen.';

function s283verhouding() {
  const soort = pick(['verhaal', 'verhaal', 'kaal', 'komma', 'drie']);
  let ans, getoond, namen, tekst, deler, stappen;
  if (soort === 'drie') {
    const s = coin() ? pick(DRIE) : null;
    ans = until(
      () => [ri(1, 9), ri(1, 9), ri(1, 9)],
      (r) => new Set(r).size === 3 && ggd(r) === 1,
    );
    deler = s ? pick(s.k) : ri(2, 9);
    getoond = ans.map((x) => x * deler);
    namen = s ? s.n : null;
    const g = getoond.join(' : ');
    tekst = s
      ? `${s.t(getoond)} Schrijf de verhouding ${namen.join(' : ')} zo eenvoudig mogelijk.`
      : `Vereenvoudig de verhouding ${g} zo ver mogelijk.`;
    stappen = [
      `${namen ? `${namen.join(' : ')} = ` : ''}${g}`,
      `Alle drie de getallen kun je delen door ${deler}.`,
      `${g} = ${ans.join(' : ')}`,
      'Verder vereenvoudigen kan niet.',
    ];
  } else {
    const [p, q] = until(
      () => [ri(1, 9), ri(1, 9)],
      ([p, q]) => p !== q && gcd(p, q) === 1,
    );
    if (soort === 'komma') {
      deler = until(
        () => ri(2, 9),
        (k) => (p * k) % 10 !== 0 || (q * k) % 10 !== 0,
      );
      ans = [p, q];
      getoond = [(p * deler) / 10, (q * deler) / 10];
      const g = getoond.map(d).join(' : ');
      tekst = `Vereenvoudig de verhouding ${g} zo ver mogelijk.`;
      stappen = [
        `Vermenigvuldig eerst met 10, dan heb je hele getallen: ${g} = ${p * deler} : ${q * deler}`,
        `Deel beide getallen door ${deler}: ${p * deler} : ${q * deler} = ${p} : ${q}`,
        'Verder vereenvoudigen kan niet.',
      ];
    } else {
      const s = soort === 'verhaal' ? pick(TWEE) : null,
        om = s ? coin() : false;
      deler = s ? pick(s.k) : ri(2, 12);
      const [a, b] = [p * deler, q * deler];
      // De vraag noemt de hoeveelheden soms in een andere volgorde dan het verhaal.
      ans = om ? [q, p] : [p, q];
      getoond = om ? [b, a] : [a, b];
      namen = s ? (om ? [s.B, s.A] : [s.A, s.B]) : null;
      const g = getoond.join(' : ');
      tekst = s
        ? `${s.t(a, b)} Schrijf de verhouding ${namen.join(' : ')} zo eenvoudig mogelijk.`
        : `Vereenvoudig de verhouding ${g} zo ver mogelijk.`;
      stappen = [
        `${namen ? `${namen.join(' : ')} = ` : ''}${g}`,
        `Beide getallen kun je delen door ${deler}.`,
        `${g} = ${ans.join(' : ')}`,
        'Verder vereenvoudigen kan niet.',
      ];
    }
  }
  const voor = namen ? `${namen.join(' : ')} =` : `${getoond.map(d).join(' : ')} =`,
    fields = ans.map((x, i) => ({
      ...F(i ? ':' : voor, x),
      label: `${['Eerste', 'Tweede', 'Derde'][i]} getal van de verhouding`,
    })),
    omgedraaid = [...ans].reverse();
  return {
    q: T(tekst),
    fields,
    compact: true,
    hint: 'Deel alle getallen door hetzelfde getal. Ga door tot het niet meer kan. Staat er een komma in, vermenigvuldig dan eerst met 10.',
    steps: stappen,
    traps: [
      {
        id: 'niet-vereenvoudigd',
        f: (v) =>
          zelfdeVerhouding(v, ans) &&
          ans.every((_, i) => Number.isInteger(v[i])) &&
          !near(v[0], ans[0]),
        m: NIET_VEREENVOUDIGD,
      },
      {
        id: 'geen-hele-getallen',
        f: (v) => zelfdeVerhouding(v, ans) && ans.some((_, i) => !Number.isInteger(v[i])),
        m: GEEN_HELE,
      },
      {
        id: 'verhouding-omgedraaid',
        f: (v) => zelfdeVerhouding(v, omgedraaid) && !zelfdeVerhouding(v, ans),
        m: namen
          ? `Let op de volgorde: eerst ${namen[0]}, dan ${namen.slice(1).join(' en ')}.`
          : 'Let op de volgorde: schrijf de getallen in dezelfde volgorde als in de verhouding.',
      },
    ],
    // Controle: de getallen hebben geen deler meer samen, en de kruisproducten met de getallen uit
    // de vraag zijn gelijk.
    v: () => ggd(ans) === 1 && ans.every((x, i) => near(x * getoond[0], ans[0] * getoond[i], 1e-9)),
  };
}

// --- 284 Een verhoudingstabel invullen ---

// t1 is het eerste getal boven, r de verhouding onder : boven. fmt schrijft een getal onder.
const TABELLEN = [
  {
    namen: ['aantal kg', 'prijs in euro'],
    t1: [2, 3, 4, 5],
    r: [1.5, 2.5, 3.5, 1.25, 2.75],
    fmt: euro,
  },
  { namen: ['aantal liter', 'aantal km'], t1: [2, 4, 5, 6], r: [15, 18, 20, 25], fmt: d },
  { namen: ['aantal minuten', 'aantal bladzijden'], t1: [3, 4, 5, 6], r: [8, 12, 15], fmt: d },
  { namen: ['aantal dozen', 'aantal eieren'], t1: [2, 3, 4, 5], r: [6, 10, 12], fmt: d },
  { namen: ['', ''], t1: [2, 3, 4, 5, 6, 7, 8, 9], r: [2, 3, 4, 5, 6, 7, 8, 1.5, 2.5], fmt: d },
];
const doe = (op, m, x) => (op === '×' ? x * m : x / m);

function s284tabel() {
  const s = pick(TABELLEN);
  const { tops, stappen, r, onbekend } = until(
    () => {
      const n = pick([3, 4]),
        tops = [pick(s.t1)],
        stappen = [];
      for (let i = 1; i < n; i++) {
        const m = pick([2, 3, 4, 5, 10]),
          wilDelen = coin(),
          deel = wilDelen && tops[i - 1] % m === 0;
        stappen.push({ op: deel ? ':' : '×', m });
        tops.push(deel ? tops[i - 1] / m : tops[i - 1] * m);
      }
      const r = pick(s.r),
        onbekend = stappen.map(() => (coin() ? 0 : 1));
      return { tops, stappen, r, onbekend };
    },
    ({ tops }) => new Set(tops).size === tops.length && Math.max(...tops) <= 200,
  );
  const bots = tops.map((t) => Number((t * r).toFixed(6))),
    rijen = [tops, bots],
    fmt = (rij, x) => (rij ? s.fmt(x) : d(x)),
    // De tabel met letters op de plek van de onbekende getallen, of helemaal ingevuld.
    tabel = (vol) =>
      [0, 1].map((rij) => [
        s.namen[rij],
        ...rijen[rij].map((x, i) =>
          !vol && i > 0 && onbekend[i - 1] === rij ? LETTERS[i - 1] : fmt(rij, x),
        ),
      ]),
    fields = onbekend.map((rij, j) => F(`${LETTERS[j]} =`, rijen[rij][j + 1])),
    pijlen = stappen.map(({ op, m }) => `${op} ${m}`);
  // Per onbekend getal: de stap van de kolom ervoor, in de rij die wel bekend is.
  const per = onbekend.map((rij, j) => {
    const i = j + 1,
      { op, m } = stappen[j],
      bekend = 1 - rij,
      vorig = rijen[rij][i - 1];
    return { i, rij, bekend, op, m, vorig, goed: rijen[rij][i] };
  });
  return {
    q: T('Vul de {{verhoudingstabel|verhoudingstabel}} verder in.') + vtp(tabel(false)),
    fields,
    hint: 'Kijk met welk getal je van de ene kolom naar de volgende vermenigvuldigt of deelt. Doe in de andere rij precies hetzelfde.',
    steps: [
      ...per.map(({ i, rij, bekend, op, m, vorig, goed }) => {
        const [waar, ander] = bekend ? ['Onder', 'boven'] : ['Boven', 'onder'];
        return `${waar} ${op} ${m}, dus ${ander} ook ${op} ${m}: ${fmt(rij, vorig)} ${op} ${m} = ${fmt(rij, goed)}, dus ${LETTERS[i - 1]} = ${fmt(rij, goed)}.`;
      }),
      H(vtp(tabel(true), pijlen, pijlen)),
    ],
    traps: [
      trap(
        'plus-in-plaats-van-keer',
        'Je hebt opgeteld of afgetrokken. In een verhoudingstabel vermenigvuldig je boven en onder met hetzelfde getal, of je deelt door hetzelfde getal.',
        ...per.map(({ i, bekend, vorig, goed }, j) =>
          miss(j, [vorig + rijen[bekend][i] - rijen[bekend][i - 1]], goed, 1e-6),
        ),
      ),
      trap(
        'keer-en-delen-verwisseld',
        'Kijk goed welke kant je op gaat. Wordt het getal in de bekende rij groter, dan vermenigvuldig je. Wordt het kleiner, dan deel je.',
        ...per.map(({ op, m, vorig, goed }, j) =>
          miss(j, [doe(op === '×' ? ':' : '×', m, vorig)], goed, 1e-6),
        ),
      ),
      trap(
        'boven-en-onder-anders',
        'Boven en onder doe je hetzelfde. Kijk met welk getal je in de bekende rij vermenigvuldigt of deelt, en doe dat in de andere rij ook.',
        ...per.map(({ i, vorig, goed }, j) =>
          i >= 2 ? miss(j, [doe(stappen[i - 2].op, stappen[i - 2].m, vorig)], goed, 1e-6) : null,
        ),
      ),
    ].filter(Boolean),
    // Controle: in elke kolom is onder : boven hetzelfde als in de eerste kolom, met de antwoorden
    // op hun plek.
    v: () => {
      const boven = [...tops],
        onder = [...bots];
      fields.forEach((f, j) => ((onbekend[j] ? onder : boven)[j + 1] = f.a));
      return boven.every((t, i) => near(t * onder[0], onder[i] * boven[0], 1e-6));
    },
  };
}

// --- 285 Een verhouding met drie getallen ---

// delen zijn de namen van de drie delen, bij de kleuren ook als bijvoeglijk naamwoord (bij). rij
// is de naam van de onderste rij in de verhoudingstabel en e zijn de mogelijke getallen voor één deel.
const DRIE_DELEN = [
  {
    delen: ['Noor', 'Daan', 'Mila'],
    rij: 'aantal euro',
    eenheid: 'euro',
    e: [4, 5, 6, 8, 10, 12, 15],
    totaal: (T, v) =>
      `Noor, Daan en Mila verkopen samen spullen op de vrijmarkt. Ze verdelen de opbrengst van ${T} euro in de verhouding ${v}. Hoeveel euro krijgt ieder?`,
    verschil: (D, v, i, j, s) =>
      `Noor, Daan en Mila verdelen de opbrengst van de vrijmarkt in de verhouding ${v}. ${s.delen[j]} krijgt ${D} euro meer dan ${s.delen[i]}. Hoeveel euro krijgt ieder?`,
  },
  {
    delen: ['rood', 'geel', 'wit'],
    bij: ['rode', 'gele', 'witte'],
    rij: 'aantal ml',
    eenheid: 'ml',
    e: [20, 25, 40, 50],
    totaal: (T, v) =>
      `Voor een kleur verf meng je rode, gele en witte verf in de verhouding ${v}. Je wilt ${T} ml verf maken. Hoeveel ml van elke kleur heb je nodig?`,
    verschil: (D, v, i, j, s) =>
      `Voor een kleur verf meng je rode, gele en witte verf in de verhouding ${v}. Je gebruikt ${D} ml meer ${s.bij[j]} dan ${s.bij[i]} verf. Hoeveel ml van elke kleur gebruik je?`,
  },
  {
    delen: ['blauw', 'wit', 'goud'],
    bij: ['blauwe', 'witte', 'gouden'],
    rij: 'aantal kralen',
    eenheid: 'kralen',
    e: [3, 4, 5, 6, 8],
    totaal: (T, v) =>
      `Een ketting heeft blauwe, witte en gouden kralen in de verhouding ${v}. Er zitten ${T} kralen aan de ketting. Hoeveel kralen van elke kleur zijn het?`,
    verschil: (D, v, i, j, s) =>
      `Een ketting heeft blauwe, witte en gouden kralen in de verhouding ${v}. Er zitten ${D} ${s.bij[j]} kralen meer aan dan ${s.bij[i]}. Hoeveel kralen van elke kleur zijn het?`,
  },
];

function s285drie() {
  const s = pick(DRIE_DELEN),
    ratio = until(
      () => [ri(1, 6), ri(1, 6), ri(1, 6)],
      (r) => new Set(r).size > 1 && ggd(r) === 1,
    ),
    e = pick(s.e),
    som = ratio[0] + ratio[1] + ratio[2],
    Tot = som * e,
    vals = ratio.map((x) => x * e),
    vh = ratio.join(' : '),
    metVerschil = coin(),
    // De paren delen waarvan het tweede deel groter is, voor het verschil.
    paren = [0, 1, 2].flatMap((i) =>
      [0, 1, 2].filter((j) => ratio[j] > ratio[i]).map((j) => [i, j]),
    );
  const [i, j] = pick(paren),
    dd = ratio[j] - ratio[i],
    D = dd * e,
    fields = vals.map((x, k) => F(`${s.delen[k]}:`, x, s.eenheid)),
    elk = vals.map((x, k) => `${s.delen[k]}: ${ratio[k]} × ${e} = ${x} ${s.eenheid}`);
  if (!metVerschil)
    return {
      q: T(s.totaal(Tot, vh)),
      fields,
      hint: 'Tel eerst de delen van de verhouding op. Reken dan uit hoeveel één deel is.',
      steps: [
        `Samen zijn er ${ratio.join(' + ')} = ${som} delen.`,
        H(
          T(`Eén deel is ${Tot} : ${som} = ${e} ${s.eenheid}.`) +
            vtp(
              [
                ['aantal delen', som, 1],
                [s.rij, Tot, e],
              ],
              [`: ${som}`],
              [`: ${som}`],
            ),
        ),
        ...elk,
        `Controle: ${vals.join(' + ')} = ${Tot}`,
      ],
      traps: [
        trap(
          'gelijk-verdeeld',
          'Je hebt het totaal in drie gelijke stukken verdeeld. Tel eerst de delen van de verhouding op, en reken uit hoeveel één deel is.',
          ...vals.map((x, k) => miss(k, [Tot / 3], x, 0.0051)),
        ),
        trap(
          'verhouding-als-antwoord',
          'Dit zijn de getallen van de verhouding. Reken eerst uit hoeveel één deel is, en vermenigvuldig daarmee.',
          ...vals.map((x, k) => miss(k, [ratio[k]], x, 1e-9)),
        ),
      ].filter(Boolean),
      // Controle: samen het totaal, en de getallen in de goede verhouding.
      v: () =>
        near(vals[0] + vals[1] + vals[2], Tot) &&
        ratio.every((x, k) => near(vals[k] * ratio[0], vals[0] * x)),
    };
  return {
    q: T(s.verschil(D, vh, i, j, s)),
    fields,
    hint: 'Reken uit hoeveel delen het verschil is. Reken dan uit hoeveel één deel is.',
    steps: [
      `Het verschil is ${ratio[j]} - ${ratio[i]} = ${dd} ${dd === 1 ? 'deel' : 'delen'}.`,
      dd === 1
        ? `Eén deel is dus ${D} ${s.eenheid}.`
        : H(
            T(`Eén deel is ${D} : ${dd} = ${e} ${s.eenheid}.`) +
              vtp(
                [
                  ['aantal delen', dd, 1],
                  [s.rij, D, e],
                ],
                [`: ${dd}`],
                [`: ${dd}`],
              ),
          ),
      ...elk,
      `Controle: ${vals[j]} - ${vals[i]} = ${D}`,
    ],
    traps: [
      trap(
        'verschil-is-een-deel',
        `Het verschil is niet één deel, maar ${dd} delen. Deel het verschil eerst door ${dd}.`,
        ...vals.map((x, k) => miss(k, [ratio[k] * D], x, 1e-9)),
      ),
      trap(
        'verschil-als-totaal',
        'Het verschil is niet het totaal. Kijk hoeveel delen het verschil is, en reken uit hoeveel één deel is.',
        ...vals.map((x, k) => miss(k, [(ratio[k] * D) / som], x, 0.0051)),
      ),
    ].filter(Boolean),
    // Controle: het verschil klopt, en de getallen staan in de goede verhouding.
    v: () =>
      near(vals[j] - vals[i], D) && ratio.every((x, k) => near(vals[k] * ratio[0], vals[0] * x)),
  };
}

// --- 286 Evenredig, omgekeerd evenredig of geen van beide ---

const KEUZE = {
  evenredig: 'evenredig',
  omgekeerd: 'omgekeerd evenredig',
  geen: 'geen van beide',
};
// Wat een tabel is: evenredig als onder : boven steeds hetzelfde is, omgekeerd evenredig als het
// product steeds hetzelfde is, anders geen van beide.
function soortVan(xs, ys) {
  if (xs.every((x, i) => near(ys[i] * xs[0], ys[0] * x, 1e-9))) return 'evenredig';
  if (xs.every((x, i) => near(x * ys[i], xs[0] * ys[0], 1e-9))) return 'omgekeerd';
  return 'geen';
}
const GEEN = ['toeslag', 'groeiend', 'dalend'];
// De valkuil bij een foute keuze, per soort en gekozen antwoord.
function keuzeFout(soort, gekozen) {
  const product = [
    'product-niet-gelijk',
    'Bij omgekeerd evenredig is het product steeds hetzelfde. Reken het product uit: hier verandert het.',
  ];
  if (gekozen === 'omgekeerd')
    return soort === 'evenredig'
      ? [
          'evenredig-als-omgekeerd',
          'Hier worden ze allebei groter. Bij omgekeerd evenredig wordt het ene kleiner als het andere groter wordt.',
        ]
      : product;
  if (gekozen === 'geen')
    return soort === 'evenredig'
      ? [
          'evenredig-niet-gezien',
          'Kijk nog eens: twee keer zoveel van het ene geeft hier twee keer zoveel van het andere. Dat is evenredig.',
        ]
      : [
          'product-gelijk-niet-gezien',
          'Reken het product uit van de twee getallen die bij elkaar horen. Dat is steeds hetzelfde: omgekeerd evenredig.',
        ];
  return {
    toeslag: [
      'vaste-toeslag',
      'Er zit een vast getal bij. Bij 0 hoort dan niet 0, en twee keer zoveel geeft niet twee keer zoveel. Dat is niet evenredig.',
    ],
    groeiend: [
      'groeiend-verschil',
      'Twee keer zoveel geeft hier niet twee keer zoveel: de verschillen worden steeds groter. Dat is niet evenredig.',
    ],
    dalend: [
      'dalend-als-evenredig',
      'Bij evenredig worden ze allebei groter. Hier wordt het ene kleiner als het andere groter wordt.',
    ],
    omgekeerd: [
      'omgekeerd-als-evenredig',
      'Hier wordt het ene kleiner als het andere groter wordt. Kijk of het product steeds hetzelfde is.',
    ],
  }[soort];
}

// Een tabel bij elke soort. Bij groeiend staan de x-waarden naast elkaar, zodat je de verschillen ziet.
const vier = (tot) =>
  shuffle(Array.from({ length: tot }, (_, i) => i + 1))
    .slice(0, 4)
    .sort((a, b) => a - b);
const DELERS = (C) =>
  Array.from({ length: C }, (_, i) => i + 1).filter((x) => C % x === 0 && x <= 12 && C / x >= 2);
function tabelBij(soort) {
  if (soort === 'evenredig') {
    const k = pick([2, 3, 4, 5, 1.5, 2.5]),
      xs = vier(10);
    return { xs, f: (x) => k * x, k };
  }
  if (soort === 'omgekeerd') {
    const C = pick([24, 36, 48, 60, 72]),
      xs = shuffle(DELERS(C))
        .slice(0, 4)
        .sort((a, b) => a - b);
    return { xs, f: (x) => C / x, C };
  }
  if (soort === 'toeslag') {
    const k = pick([2, 3, 4, 5]),
      c = pick([1, 2, 3, 5]);
    return { xs: vier(8), f: (x) => k * x + c, c };
  }
  if (soort === 'groeiend') {
    const s = ri(1, 3),
      a = pick([1, 2, 3]);
    return { xs: [s, s + 1, s + 2, s + 3], f: (x) => a * x * x };
  }
  const c = pick([20, 24, 30]),
    k = pick([2, 3]);
  return { xs: vier(6), f: (x) => c - k * x };
}

// Eigen verhalen. A en B zijn de twee hoeveelheden, f geeft B bij A, en uitleg de uitwerking.
const VERHALEN = [
  () => {
    const k = pick([1.5, 2, 2.5, 3]);
    return {
      soort: 'evenredig',
      t: `Een schrift kost ${euro(k)} euro. Kijk naar het aantal schriften dat je koopt en de prijs die je betaalt.`,
      f: (x) => k * x,
      uitleg: [
        `1 schrift kost ${euro(k)} euro, 2 schriften kosten ${euro(2 * k)} euro en 4 schriften ${euro(4 * k)} euro.`,
        'Twee keer zoveel schriften kost twee keer zoveel geld, en voor 0 schriften betaal je niets.',
      ],
    };
  },
  () => {
    const k = pick([6, 8, 12]);
    return {
      soort: 'evenredig',
      t: `Een kraan geeft elke minuut ${k} liter water. Kijk naar de tijd dat de kraan openstaat en de hoeveelheid water.`,
      f: (x) => k * x,
      uitleg: [
        `In 1 minuut komt er ${k} liter uit, in 2 minuten ${2 * k} liter en in 3 minuten ${3 * k} liter.`,
        'Twee keer zo lang geeft twee keer zoveel water.',
      ],
    };
  },
  () => {
    const k = pick([12, 15, 18]);
    return {
      soort: 'evenredig',
      t: `Je fietst steeds ${k} km per uur. Kijk naar de tijd dat je fietst en de afstand die je aflegt.`,
      f: (x) => k * x,
      uitleg: [
        `In 1 uur fiets je ${k} km, in 2 uur ${2 * k} km en in 3 uur ${3 * k} km.`,
        'Twee keer zo lang fietsen geeft twee keer zo ver.',
      ],
    };
  },
  () => {
    const C = pick([60, 72, 120]);
    return {
      soort: 'omgekeerd',
      t: `Een groep vrienden huurt samen een boot voor ${C} euro. Ze delen de kosten eerlijk. Kijk naar het aantal vrienden en het bedrag dat ieder betaalt.`,
      f: (x) => C / x,
      uitleg: [
        `Met 2 vrienden betaalt ieder ${C / 2} euro, met 4 vrienden ${C / 4} euro.`,
        `Twee keer zoveel vrienden betalen ieder de helft. Het product is steeds ${C} euro.`,
      ],
    };
  },
  () => {
    const C = pick([24, 36, 48]);
    return {
      soort: 'omgekeerd',
      t: 'Een paar schilders verven samen een schuur. Ze werken allemaal even snel. Kijk naar het aantal schilders en de tijd die het verven duurt.',
      f: (x) => C / x,
      uitleg: [
        `Doet 1 schilder er ${C} uur over, dan doen 2 schilders er ${C / 2} uur over en 4 schilders ${C / 4} uur.`,
        'Twee keer zoveel schilders zijn in de helft van de tijd klaar. Het product aantal × tijd blijft hetzelfde.',
      ],
    };
  },
  () => {
    const C = pick([12, 24, 30]);
    return {
      soort: 'omgekeerd',
      t: `Je fietst naar een dorp dat ${C} km verderop ligt. Kijk naar je snelheid en de tijd die je erover doet.`,
      f: (x) => C / x,
      uitleg: [
        `Met ${C / 2} km per uur doe je er 2 uur over, met ${C} km per uur 1 uur.`,
        `Twee keer zo snel is in de helft van de tijd. Het product snelheid × tijd is steeds ${C}.`,
      ],
    };
  },
  () => {
    const c = pick([3, 4, 5]),
      k = pick([2, 2.5, 3]);
    return {
      soort: 'toeslag',
      t: `Een taxi rekent ${c} euro voor het instappen en ${euro(k)} euro per km. Kijk naar het aantal km en de prijs van de rit.`,
      f: (x) => c + k * x,
      uitleg: [
        `Een rit van 1 km kost ${euro(c + k)} euro, een rit van 2 km kost ${euro(c + 2 * k)} euro.`,
        'Twee keer zo ver is niet twee keer zo duur, want het instappen betaal je maar één keer.',
      ],
    };
  },
  () => {
    const c = pick([20, 25, 30]),
      k = pick([15, 20, 25]);
    return {
      soort: 'toeslag',
      t: `Bij een sportschool betaal je één keer ${c} euro inschrijfgeld en daarna ${k} euro per maand. Kijk naar het aantal maanden en wat je in totaal betaalt.`,
      f: (x) => c + k * x,
      uitleg: [
        `Na 1 maand heb je ${c + k} euro betaald, na 2 maanden ${c + 2 * k} euro.`,
        'Twee keer zo lang is niet twee keer zo duur, want het inschrijfgeld betaal je maar één keer.',
      ],
    };
  },
  () => {
    const L = pick([20, 24, 30]),
      k = pick([2, 3]);
    return {
      soort: 'dalend',
      t: `Een kaars is ${L} cm lang. Elk uur brandt er ${k} cm van op. Kijk naar de tijd dat de kaars brandt en de lengte van de kaars.`,
      f: (x) => L - k * x,
      uitleg: [
        `Na 1 uur is de kaars ${L - k} cm, na 2 uur ${L - 2 * k} cm.`,
        `De kaars wordt korter, maar niet de helft als de tijd twee keer zo lang is. Het product is ook niet steeds hetzelfde: 1 × ${L - k} = ${L - k} en 2 × ${L - 2 * k} = ${2 * (L - 2 * k)}.`,
      ],
    };
  },
  () => ({
    soort: 'groeiend',
    t: 'Je tekent vierkanten met verschillende zijden. Kijk naar de lengte van de zijde en de oppervlakte van het vierkant.',
    f: (x) => x * x,
    uitleg: [
      'Een zijde van 1 cm geeft 1 cm², 2 cm geeft 4 cm² en 3 cm geeft 9 cm².',
      'Twee keer zo lange zijden geven vier keer zo veel oppervlakte. De verschillen worden steeds groter.',
    ],
  }),
];

function s286herkennen() {
  let soort, tekst, xs, f, stappen, fig;
  if (coin()) {
    const s = pick(VERHALEN)();
    ({ soort, f } = s);
    xs = [1, 2, 3, 4];
    tekst = T(`${s.t} Is dat evenredig, omgekeerd evenredig of geen van beide?`);
    stappen = s.uitleg;
  } else {
    soort = pick(['evenredig', 'evenredig', 'omgekeerd', 'omgekeerd', ...GEEN]);
    const t = tabelBij(soort);
    ({ xs, f } = t);
    const ys = xs.map(f);
    tekst = T('Is de tabel evenredig, omgekeerd evenredig of geen van beide?');
    fig = vtp([
      ['x', ...xs.map(d)],
      ['y', ...ys.map(d)],
    ]);
    const deel = (i) => `${d(ys[i])} : ${d(xs[i])} ${ap(ys[i] / xs[i], 2)}`,
      keer = (i) => `${d(xs[i])} × ${d(ys[i])} = ${d(xs[i] * ys[i])}`;
    stappen =
      soort === 'evenredig'
        ? [
            `y : x is in elke kolom hetzelfde: ${xs.map((_, i) => deel(i)).join(', ')}.`,
            `Je vermenigvuldigt x steeds met ${d(t.k)}. Dat is een verhoudingstabel.`,
          ]
        : soort === 'omgekeerd'
          ? [
              H(
                T('Reken in elke kolom het product x × y uit.') +
                  vtp([
                    ['x', ...xs.map(d)],
                    ['y', ...ys.map(d)],
                    ['product', ...xs.map(() => t.C)],
                  ]),
              ),
              `Het product is steeds ${t.C}.`,
            ]
          : [
              `y : x is niet steeds hetzelfde: ${deel(0)} en ${deel(1)}.`,
              `Het product is ook niet steeds hetzelfde: ${keer(0)} en ${keer(1)}.`,
              ...(soort === 'toeslag'
                ? [`Er zit een vast getal bij: bij x = 0 hoort y = ${t.c}, en niet 0.`]
                : soort === 'groeiend'
                  ? [
                      `De verschillen worden steeds groter: ${ys
                        .slice(1)
                        .map((y, i) => `+${d(y - ys[i])}`)
                        .join(', ')}.`,
                    ]
                  : []),
            ];
  }
  const goed = GEEN.includes(soort) ? 'geen' : soort,
    anders = Object.keys(KEUZE).filter((k) => k !== goed),
    opts = [goed, ...anders].map((k) => T(KEUZE[k]));
  return {
    q: tekst + (fig || ''),
    mc: MC(opts, 0),
    hint: 'Evenredig: twee keer zoveel van het ene geeft twee keer zoveel van het andere. Omgekeerd evenredig: twee keer zoveel van het ene geeft de helft van het andere, en het product blijft hetzelfde.',
    steps: [...stappen, `Dus ${KEUZE[goed]}.`],
    traps: anders.map((k, i) => {
      const [id, m] = keuzeFout(soort, k);
      return { id, f: (v) => v[0] === opts[i + 1], m };
    }),
    // Controle: reken voor de tabel of het verhaal na of onder : boven of het product steeds
    // hetzelfde is.
    v: () => soortVan(xs, xs.map(f)) === goed,
  };
}

// --- 287 Omgekeerd evenredig uitrekenen ---

// Eigen verhalen. n is een aantal, t wat er bij elk aantal hoort.
const OMGEKEERD = [
  {
    t: (n1, t1, n2) =>
      `Met ${n1} schilders duurt het verven van een schuur ${t1} uur. Hoe lang duurt het met ${n2} schilders? Alle schilders werken even snel.`,
    veld: ['Het duurt', 'uur'],
    dus: (n2, t2) => `Met ${n2} schilders duurt het ${t2} uur.`,
  },
  {
    t: (n1, t1, n2) =>
      `Met ${n1} pompen is een vijver in ${t1} minuten leeg. Hoe lang duurt het met ${n2} van die pompen?`,
    veld: ['Het duurt', 'minuten'],
    dus: (n2, t2) => `Met ${n2} pompen duurt het ${t2} minuten.`,
  },
  {
    t: (n1, t1, n2) =>
      `Het voer in een schuur is genoeg voor ${n1} paarden voor ${t1} dagen. Hoeveel dagen is het genoeg voor ${n2} paarden?`,
    veld: ['Het is genoeg voor', 'dagen'],
    dus: (n2, t2) => `Voor ${n2} paarden is het voer genoeg voor ${t2} dagen.`,
  },
  {
    t: (n1, t1, n2) =>
      `Een zak snoep is precies genoeg om ${n1} kinderen elk ${t1} snoepjes te geven. Hoeveel snoepjes krijgt elk kind als je de zak eerlijk verdeelt over ${n2} kinderen?`,
    veld: ['Elk kind krijgt', 'snoepjes'],
    dus: (n2, t2) => `Elk van de ${n2} kinderen krijgt ${t2} snoepjes.`,
  },
];
const OMG_TABELLEN = [
  ['aantal schilders', 'aantal uren'],
  ['aantal pompen', 'aantal minuten'],
  ['aantal kinderen', 'snoepjes per kind'],
];
const ALS_EVENREDIG =
  'Je hebt gerekend alsof het evenredig is. Hier geldt: meer van het ene, minder van het andere. Bereken eerst het totaal: aantal × wat bij dat aantal hoort. Deel dat door het nieuwe aantal.';

function s287omgekeerd() {
  const C = pick([24, 36, 48, 60, 72, 120]);
  if (coin()) {
    const s = pick(OMGEKEERD),
      [n1, n2] = until(
        () => [pick(DELERS(C)), pick(DELERS(C))],
        ([a, b]) => a !== b && a >= 2 && b >= 2,
      ),
      t1 = C / n1,
      t2 = C / n2;
    return {
      q: T(s.t(n1, t1, n2)),
      fields: [F(s.veld[0], t2, s.veld[1])],
      hint: 'Dit is omgekeerd evenredig. Bereken eerst het totaal: het aantal keer wat bij dat aantal hoort. Deel dat door het nieuwe aantal.',
      steps: [
        `Bereken eerst het totaal: ${n1} × ${t1} = ${C}.`,
        `Deel door het nieuwe aantal: ${C} : ${n2} = ${t2}.`,
        s.dus(n2, t2),
      ],
      traps: [
        trap('omgekeerd-als-evenredig', ALS_EVENREDIG, miss(0, [(t1 * n2) / n1], t2, 0.0051)),
        trap(
          'totaal-niet-gedeeld',
          'Dit is het totaal. Deel het nog door het nieuwe aantal.',
          miss(0, [C], t2, 1e-9),
        ),
      ].filter(Boolean),
      // Controle: het product van het nieuwe aantal en het antwoord is hetzelfde als eerst.
      v: () => n2 * t2 === n1 * t1,
    };
  }
  const namen = pick(OMG_TABELLEN),
    xs = shuffle(DELERS(C))
      .slice(0, 4)
      .sort((a, b) => a - b),
    ys = xs.map((x) => C / x),
    rijen = [xs, ys],
    // Twee van de drie laatste kolommen krijgen een letter, boven of onder.
    open = shuffle([1, 2, 3])
      .slice(0, 2)
      .sort((a, b) => a - b),
    rijVan = open.map(() => (coin() ? 0 : 1)),
    cel = (rij, i) => {
      const k = open.indexOf(i);
      return k >= 0 && rijVan[k] === rij ? LETTERS[k] : String(rijen[rij][i]);
    },
    fields = open.map((i, k) => F(`${LETTERS[k]} =`, rijen[rijVan[k]][i]));
  return {
    q:
      T(
        'De tabel hoort bij een {{omgekeerd-evenredig|omgekeerd evenredig}} verband. Vul de tabel verder in.',
      ) + vtp([0, 1].map((rij) => [namen[rij], ...xs.map((_, i) => cel(rij, i))])),
    fields,
    hint: 'Bij omgekeerd evenredig is het product in elke kolom hetzelfde. Reken het product uit in de kolom die al vol is.',
    steps: [
      `Het product in de eerste kolom is ${xs[0]} × ${ys[0]} = ${C}.`,
      ...open.map((i, k) => {
        const rij = rijVan[k],
          bekend = rijen[1 - rij][i];
        return `${LETTERS[k]} = ${C} : ${bekend} = ${rijen[rij][i]}`;
      }),
      H(
        vtp([
          [namen[0], ...xs],
          [namen[1], ...ys],
          ['product', ...xs.map(() => C)],
        ]),
      ),
    ],
    traps: [
      trap(
        'omgekeerd-als-evenredig',
        ALS_EVENREDIG,
        ...open.map((i, k) => {
          const rij = rijVan[k],
            fout = (rijen[rij][0] * rijen[1 - rij][i]) / rijen[1 - rij][0];
          return miss(k, [fout], rijen[rij][i], 0.0051);
        }),
      ),
    ].filter(Boolean),
    // Controle: met de antwoorden op hun plek is het product in elke kolom gelijk.
    v: () => {
      const boven = [...xs],
        onder = [...ys];
      fields.forEach((f, k) => ((rijVan[k] ? onder : boven)[open[k]] = f.a));
      return boven.every((x, i) => near(x * onder[i], boven[0] * onder[0]));
    },
  };
}

// --- 472 De formule bij omgekeerd evenredig opstellen ---

// Eigen verhalen bij y = C / x. x en y zijn de letters, t zegt wat ze betekenen, paar noemt twee waarden
// die bij elkaar horen. xr en yr zijn de kleinste en de grootste waarde die in het verhaal past.
const FORMULES = [
  {
    x: 'n',
    y: 'b',
    t: 'Een koor deelt de huur van een zaal eerlijk. Hierbij is n het aantal zangers en b het bedrag in euro dat ieder betaalt.',
    paar: (x, y) => `Met ${x} zangers betaalt ieder ${y} euro.`,
    xr: [6, 40],
    yr: [3, 25],
    C: [120, 144, 180, 240, 300, 360],
  },
  {
    x: 'p',
    y: 't',
    t: 'Een drukkerij drukt een stapel posters met printers die allemaal even snel zijn. Hierbij is p het aantal printers en t de tijd in minuten.',
    paar: (x, y) => `Met ${x} printers duurt het ${y} minuten.`,
    xr: [2, 12],
    yr: [6, 90],
    C: [60, 72, 96, 120, 144, 180, 240],
  },
  {
    x: 'v',
    y: 't',
    t: 'Een veerboot vaart steeds dezelfde route. Hierbij is v de snelheid in km per uur en t de tijd in uren.',
    paar: (x, y) => `Met een snelheid van ${x} km per uur duurt de tocht ${y} uur.`,
    xr: [10, 40],
    yr: [2, 12],
    C: [60, 80, 120, 160, 180, 200, 240],
  },
  {
    x: 'a',
    y: 'b',
    t: 'Een tuinder maakt rechthoekige bloembedden die allemaal dezelfde oppervlakte hebben. Hierbij is a de lengte in meter en b de breedte in meter.',
    paar: (x, y) => `Bij een lengte van ${x} meter is de breedte ${y} meter.`,
    xr: [10, 30],
    yr: [2, 9],
    C: [48, 60, 72, 80, 90, 120],
  },
  {
    x: 's',
    y: 't',
    t: 'Je downloadt een game. Hierbij is s de snelheid in megabyte per seconde en t de tijd in seconden.',
    paar: (x, y) => `Bij ${x} megabyte per seconde duurt het downloaden ${y} seconden.`,
    xr: [5, 100],
    yr: [20, 600],
    C: [1200, 1800, 2400, 3000, 3600, 4800, 6000],
  },
  {
    x: 'w',
    y: 't',
    t: 'Je vult een opblaasbad met een tuinslang. Hierbij is w het aantal liter water per minuut en t de tijd in minuten.',
    paar: (x, y) => `Bij ${x} liter per minuut is het bad in ${y} minuten vol.`,
    xr: [5, 25],
    yr: [8, 80],
    C: [180, 200, 240, 300, 360, 400, 480],
  },
  {
    x: 'n',
    y: 'k',
    t: 'Je knipt een rol lint helemaal op in gelijke stukken. Hierbij is n het aantal stukken en k de lengte van één stuk in cm.',
    paar: (x, y) => `Bij ${x} stukken is elk stuk ${y} cm lang.`,
    xr: [4, 40],
    yr: [5, 100],
    C: [240, 360, 400, 480, 600, 720],
  },
];
const LETTERPAREN = [
  ['x', 'y'],
  ['x', 'y'],
  ['p', 'q'],
  ['r', 's'],
  ['m', 'k'],
  ['g', 'h'],
];
// De waarden van x die bij C in het verhaal passen, met een hele y erbij.
const passend = ({ xr, yr }, C) =>
  Array.from({ length: xr[1] - xr[0] + 1 }, (_, i) => xr[0] + i).filter(
    (x) => C % x === 0 && C / x >= yr[0] && C / x <= yr[1],
  );
// De regel uit de werkwijze: xy = 8 · 5 = 40, dus y = 40/x.
const productRegel = (x, y, x1, y1, C) =>
  H(`${U(`${x}${y} = ${d(x1)} · ${d(y1)} = ${C}`)}${T(`, dus ${y} = {${C}/${x}}.`)}`);

function s472opstellen() {
  const soort = pick(['verhaal', 'verhaal', 'paar', 'tabel']);
  let x, y, C, paren, vraag;
  if (soort === 'verhaal') {
    const s = pick(FORMULES);
    ({ x, y } = s);
    C = pick(s.C);
    const x1 = pick(passend(s, C));
    paren = [[x1, C / x1]];
    vraag = T(`${s.t} ${s.paar(x1, C / x1)} Stel de formule voor ${y} op.`);
  } else {
    [x, y] = pick(LETTERPAREN);
    if (soort === 'paar') {
      const [x1, y1] = until(
        () => [ri(2, 15), ri(4, 40) / 2],
        ([a, b]) => Number.isInteger(a * b) && a !== b,
      );
      C = x1 * y1;
      paren = [[x1, y1]];
      vraag = T(
        `${y} is {{omgekeerd-evenredig|omgekeerd evenredig}} met ${x}. Bij ${x} = ${x1} hoort ${y} = ${d(y1)}. Stel de formule voor ${y} op.`,
      );
    } else {
      C = pick([24, 30, 36, 40, 48, 60, 72, 80, 90, 120]);
      paren = shuffle(DELERS(C).filter((a) => a >= 2))
        .slice(0, 3)
        .sort((a, b) => a - b)
        .map((a) => [a, C / a]);
      vraag =
        T(
          `De tabel hoort bij een {{omgekeerd-evenredig|omgekeerd evenredig}} verband. Stel de formule voor ${y} op.`,
        ) +
        vtp([
          [x, ...paren.map((p) => p[0])],
          [y, ...paren.map((p) => p[1])],
        ]);
    }
  }
  const [x1, y1] = paren[0],
    fields = [UF(`${y} =`, `${C}/${x}`, { letters: x, links: y })];
  return metUitdrukking({
    q: vraag,
    fields,
    hint: `Bij omgekeerd evenredig is het product van ${x} en ${y} steeds hetzelfde. Bereken dat product met twee waarden die bij elkaar horen.`,
    steps: [
      T(`Het product van ${x} en ${y} is steeds hetzelfde.`),
      productRegel(x, y, x1, y1, C),
      `Controle: ${x} = ${x1} geeft ${y} = {${C}/${x1}} = ${d(y1)}.`,
    ].map((s, i) => (i ? s : H(s))),
    traps: [
      {
        id: 'omgekeerd-als-evenredig',
        als: `${d(y1)}/${x1} * ${x}`,
        m: `Dit is de formule van een evenredig verband: daar wordt ${y} groter als ${x} groter wordt. Hier is het product van ${x} en ${y} steeds hetzelfde.`,
      },
      {
        id: 'waarde-als-product',
        als: paren.flatMap(([a, b]) => [`${d(b)}/${x}`, `${a}/${x}`]),
        m: `Je hebt een gegeven waarde gebruikt. Boven de streep komt het product van ${x} en ${y}.`,
      },
      {
        id: 'keer-in-plaats-van-delen',
        als: `${C}${x}`,
        m: `Het product klopt, maar je moet het delen door ${x}, niet keer ${x} doen.`,
      },
      {
        id: 'breuk-omgedraaid',
        als: `${x}/${C}`,
        m: `Je hebt de breuk omgedraaid. Het product staat boven de streep en ${x} eronder.`,
      },
      {
        id: 'alleen-het-product',
        als: `${C}`,
        m: `Dit is het product van ${x} en ${y}. Voor ${y} deel je dat nog door ${x}.`,
      },
      {
        id: 'gedeeld-in-plaats-van-keer',
        als: [`${d(y1)}/(${x1}${x})`, `${x1}/(${d(y1)}${x})`],
        m: `Je hebt de twee waarden op elkaar gedeeld. Vermenigvuldig ze: het product van ${x} en ${y} is steeds hetzelfde.`,
      },
    ],
    // Controle: vul de gegeven waarden in de formule in, en kijk of y halveert als x verdubbelt.
    v: () =>
      paren.every(
        ([a, b]) =>
          near(invullen(fields[0].a, { [x]: a }), b, 1e-9) &&
          near(invullen(fields[0].a, { [x]: 2 * a }), b / 2, 1e-9),
      ),
  });
}

// --- 473 Rekenen met de formule bij omgekeerd evenredig ---

// Een formule y = C / x, met een verhaal of zonder. xs zijn waarden van x met een mooie y.
function omgFormule() {
  if (coin()) {
    const s = pick(FORMULES),
      C = pick(s.C);
    return { x: s.x, y: s.y, C, xs: passend(s, C), t: `${s.t} ` };
  }
  const [x, y] = pick(LETTERPAREN),
    C = pick([18, 24, 30, 36, 42, 45, 48, 54, 60, 72, 75, 84, 90, 96, 120, 150]);
  return {
    x,
    y,
    C,
    xs: Array.from({ length: 24 }, (_, i) => i + 2).filter((a) => isNice(C / a, 1) && C / a >= 1.5),
    t: '',
  };
}

function invullenEnTerug() {
  const { x, y, C, xs, t } = omgFormule(),
    // Niet twee keer dezelfde deling, dus y2 is niet x1.
    [x1, x2] = until(
      () => [pick(xs), pick(xs)],
      ([a, b]) => a !== b && !near(a * b, C),
    ),
    y1 = C / x1,
    y2 = C / x2,
    fields = [
      F(`${x} = ${x1} geeft ${y} =`, y1),
      { ...F(`${y} = ${d(y2)} geeft ${x} =`, x2), br: true },
    ],
    fout = (id, m, f) => trap(id, m, miss(0, [f(x1)], y1, 0.0051), miss(1, [f(y2)], x2, 0.0051));
  return {
    q: T(
      `${t}De formule is ${y} = {${C}/${x}}. Bereken ${y} bij ${x} = ${x1}, en bereken ${x} bij ${y} = ${d(y2)}.`,
    ),
    fields,
    hint: `Vul eerst ${x1} in voor ${x}. Het product van ${x} en ${y} is steeds ${C}, dus je vindt ${x} door ${C} te delen door ${y}.`,
    steps: [
      `${x} = ${x1} geeft ${y} = {${C}/${x1}} = ${d(y1)}`,
      H(`${U(`${x}${y} = ${C}`)}${T(`, dus ${x} = {${C}/${y}}`)}`),
      `${y} = ${d(y2)} geeft ${x} = {${C}/${d(y2)}} = ${x2}`,
    ],
    traps: [
      fout(
        'keer-in-plaats-van-delen',
        `Je hebt vermenigvuldigd met ${C}. De streep betekent delen: deel ${C} door het getal dat je weet.`,
        (g) => C * g,
      ),
      fout(
        'breuk-omgedraaid',
        `Je hebt andersom gedeeld. Deel ${C} door het getal dat je weet.`,
        (g) => g / C,
      ),
      fout(
        'min-in-plaats-van-delen',
        `Je hebt afgetrokken. De streep betekent delen: deel ${C} door het getal dat je weet.`,
        (g) => C - g,
      ),
    ].filter(Boolean),
    // Controle: het product van elk antwoord met de gegeven waarde is het getal uit de formule.
    v: () => near(x1 * fields[0].a, C, 1e-9) && near(y2 * fields[1].a, C, 1e-9),
  };
}

// x wordt k keer zo groot, of gedeeld door k. Met een getal voor y, of als meerkeuze bij de formule.
function keerZoGroot() {
  const k = ri(2, 6),
    groter = coin(),
    maak = groter ? 'keer' : 'gedeeld';
  const wordt = (l, op) =>
    op === 'keer' ? `${l} wordt ${k} keer zo groot` : `${l} wordt gedeeld door ${k}`;
  const regel = (x, y) => [
    `Bij omgekeerd evenredig blijft het product van ${x} en ${y} hetzelfde.`,
    `${wordt(x, maak)}, dus ${wordt(y, groter ? 'gedeeld' : 'keer')}.`,
  ];
  const ALS_X = (x, y) =>
    `Je hebt met ${y} hetzelfde gedaan als met ${x}. Dat hoort bij evenredig. Hier blijft het product hetzelfde, dus met ${y} doe je het omgekeerde.`;
  if (coin()) {
    const s = coin() ? pick(FORMULES) : null,
      [x, y] = s ? [s.x, s.y] : pick(LETTERPAREN),
      klein = ri(2, 15),
      oud = groter ? klein * k : klein,
      goed = groter ? klein : klein * k,
      fields = [F(`${y} =`, goed)];
    return {
      q: T(
        `${y} is {{omgekeerd-evenredig|omgekeerd evenredig}} met ${x}. Bij een bepaalde waarde van ${x} is ${y} = ${oud}. Daarna ${groter ? `wordt ${x} ${k} keer zo groot` : `wordt ${x} gedeeld door ${k}`}. Hoe groot is ${y} dan?`,
      ),
      fields,
      hint: `Het product van ${x} en ${y} blijft hetzelfde. Wordt ${x} groter, dan wordt ${y} kleiner.`,
      steps: [...regel(x, y), `${y} = ${groter ? `{${oud}/${k}}` : `${oud}*${k}`} = ${goed}`],
      traps: [
        trap(
          'omgekeerd-als-evenredig',
          ALS_X(x, y),
          miss(0, [groter ? oud * k : oud / k], goed, 0.0051),
        ),
        trap(
          'plus-in-plaats-van-keer',
          `Je hebt ${k} opgeteld of afgetrokken. Bij omgekeerd evenredig reken je met keer en gedeeld door.`,
          miss(0, [oud - k, oud + k], goed, 1e-9),
        ),
      ].filter(Boolean),
      // Controle: neem een x, en kijk of het product voor en na hetzelfde is.
      v: () => {
        const voor = 7 * k,
          na = groter ? voor * k : voor / k;
        return near(voor * oud, na * fields[0].a, 1e-9);
      },
    };
  }
  const { x, y, C, t } = omgFormule(),
    keuzes = [
      [wordt(y, groter ? 'gedeeld' : 'keer'), (b) => (groter ? b / k : b * k)],
      [wordt(y, maak), (b) => (groter ? b * k : b / k)],
      [`${y} wordt ${k} ${groter ? 'minder' : 'meer'}`, (b) => (groter ? b - k : b + k)],
      [`${y} blijft gelijk`, (b) => b],
    ],
    opts = keuzes.map(([tekst]) => T(tekst)),
    mc = MC(opts, 0);
  return {
    q: T(
      `${t}De formule is ${y} = {${C}/${x}}. Wat gebeurt er met ${y} als ${groter ? `${x} ${k} keer zo groot wordt` : `je ${x} deelt door ${k}`}?`,
    ),
    mc,
    hint: `Probeer het met een getal voor ${x}. Bereken ${y}, en bereken ${y} daarna nog een keer met de nieuwe ${x}.`,
    steps: regel(x, y),
    traps: [
      { id: 'omgekeerd-als-evenredig', f: (v) => v[0] === opts[1], m: ALS_X(x, y) },
      {
        id: 'plus-in-plaats-van-keer',
        f: (v) => v[0] === opts[2],
        m: `Je telt op of trekt af. Bij omgekeerd evenredig reken je met keer en gedeeld door.`,
      },
      {
        id: 'product-blijft-gelijk',
        f: (v) => v[0] === opts[3],
        m: `Het product van ${x} en ${y} blijft gelijk, maar ${y} zelf verandert.`,
      },
    ],
    // Controle: vul bij twee waarden van x de oude en de nieuwe x in, en vergelijk met de gekozen zin.
    v: () => {
      const effect = keuzes[opts.indexOf(mc.opts[mc.a])][1];
      return [1, 60].every((a) => near(C / (groter ? a * k : a / k), effect(C / a), 1e-9));
    },
  };
}

function s473rekenen() {
  return ri(1, 5) <= 3 ? invullenEnTerug() : keerZoGroot();
}

// --- 288 De grafiek bij een evenredig verband ---

// De assen hebben een korte naam in de figuur; de vraag zegt wat erop staat. ys zijn de mogelijke
// getallen per hokje op de verticale as.
const LIJNEN = [
  {
    xn: 'kg',
    yn: 'euro',
    ys: [4, 5],
    label: 'Grafiek van de prijs van kaas',
    over: 'De grafiek hoort bij de prijs van kaas. Op de horizontale as staat het aantal kg, op de verticale as de prijs in euro.',
    rij: ['aantal kg', 'prijs in euro'],
    vraag: (x0, X) =>
      `Lees af wat ${x0} kg kaas kost. De prijs is {{recht-evenredig-verband|evenredig}} met het aantal kg. Bereken daarmee wat ${X} kg kost.`,
    veld: (x) => `${x} kg kost`,
    post: 'euro',
    fmt: euro,
    X: [10, 12, 15, 20],
  },
  {
    xn: 'm',
    yn: 'euro',
    ys: [2, 4, 5],
    label: 'Grafiek van de prijs van stof',
    over: 'De grafiek hoort bij de prijs van stof van een rol. Op de horizontale as staat het aantal meter, op de verticale as de prijs in euro.',
    rij: ['aantal meter', 'prijs in euro'],
    vraag: (x0, X) =>
      `Lees af wat ${x0} meter stof kost. De prijs is {{recht-evenredig-verband|evenredig}} met het aantal meter. Bereken daarmee wat ${X} meter kost.`,
    veld: (x) => `${x} meter kost`,
    post: 'euro',
    fmt: euro,
    X: [10, 12, 15, 25],
  },
  {
    xn: 't',
    yn: 'km',
    ys: [5, 10],
    label: 'Grafiek van de tocht van een schip',
    over: 'Een vrachtschip vaart steeds even snel. Op de horizontale as staat de tijd t in uren, op de verticale as de afstand in km.',
    rij: ['tijd in uren', 'afstand in km'],
    vraag: (x0, X) =>
      `Lees af hoeveel km het schip in ${x0} uur vaart. De afstand is {{recht-evenredig-verband|evenredig}} met de tijd. Bereken daarmee hoeveel km het schip in ${X} uur vaart.`,
    veld: (x) => `Na ${x} uur:`,
    post: 'km',
    fmt: d,
    X: [7, 8, 10],
  },
];

function aflezen() {
  const s = pick(LIJNEN),
    ys = pick(s.ys),
    j = pick([1, 1.5, 2]),
    x0 = until(
      () => ri(2, 5),
      (x) => Number.isInteger(j * x) && j * x <= 8,
    ),
    p = j * ys,
    y0 = p * x0,
    X = pick(s.X),
    ans = p * X,
    fields = [F(s.veld(x0), y0, s.post), F(s.veld(X), ans, s.post)];
  return {
    q: T(`${s.over} ${s.vraag(x0, X)}`),
    fig: graph({
      xr: [0, 6],
      yr: [0, 8],
      ys,
      xn: s.xn,
      yn: s.yn,
      coords: false,
      lines: [{ a: p, b: 0 }],
      label: s.label,
    }),
    fields,
    hint: `Kijk eerst hoeveel één hokje op de verticale as is. Gebruik daarna een verhoudingstabel: van ${x0} naar 1, en dan naar ${X}.`,
    steps: [
      `Eén hokje op de verticale as is ${ys}. Bij ${x0} lees je ${s.fmt(y0)} af.`,
      H(
        vtp(
          [
            [s.rij[0], x0, 1, X],
            [s.rij[1], s.fmt(y0), s.fmt(p), s.fmt(ans)],
          ],
          [`: ${x0}`, `× ${X}`],
          [`: ${x0}`, `× ${X}`],
        ),
      ),
      `Bij ${X} hoort ${s.fmt(ans)} ${s.post}.`,
    ],
    traps: [
      trap(
        'hokjes-geteld',
        `Je hebt de hokjes geteld. Eén hokje op de verticale as is ${ys}, en niet 1.`,
        miss(0, [j * x0], y0, 1e-9),
      ),
      trap(
        'plus-in-plaats-van-keer',
        'Je hebt opgeteld. Bij evenredig vermenigvuldig je: gebruik een verhoudingstabel.',
        miss(1, [y0 + X - x0], ans, 1e-9),
      ),
    ].filter(Boolean),
    // Controle: bij evenredig is de verhouding bij x0 en bij X hetzelfde.
    v: () => near(ans * x0, y0 * X) && near(y0, j * x0 * ys),
  };
}

function kiezen() {
  const k = pick([1, 1.5, 2]),
    k2 = pick([1, 1.5]),
    c = pick([1, 2, 3]),
    klein = (o) => graph({ xr: [0, 4], yr: [0, 8], u: 16, label: 'Grafiek', ...o }),
    keuzes = [
      klein({ lines: [{ a: k, b: 0 }] }),
      klein({ lines: [{ a: k2, b: c }] }),
      klein({ curves: [{ abc: [0.5, 0, 0] }] }),
    ],
    modellen = [(x) => k * x, (x) => k2 * x + c, (x) => 0.5 * x * x],
    opts = keuzes;
  return {
    q: T('Welke grafiek hoort bij een {{recht-evenredig-verband|evenredig}} verband?'),
    mc: MC(opts, 0),
    hint: 'De grafiek bij een evenredig verband is een rechte lijn door (0, 0).',
    steps: [
      'Bij evenredig hoort bij 0 ook 0, en twee keer zoveel geeft twee keer zoveel.',
      'De grafiek is dus een rechte lijn door (0, 0).',
      'Een rechte lijn die niet door (0, 0) gaat, hoort bij een verband met een vast getal erbij. Een kromme lijn is ook niet evenredig.',
    ],
    traps: [
      {
        id: 'niet-door-oorsprong',
        f: (v) => v[0] === opts[1],
        m: 'Deze lijn is recht, maar gaat niet door (0, 0). Bij 0 hoort hier al een getal: dat is een vast getal erbij, en dan is het niet evenredig.',
      },
      {
        id: 'geen-rechte-lijn',
        f: (v) => v[0] === opts[2],
        m: 'Deze grafiek gaat door (0, 0), maar is geen rechte lijn. Twee keer zoveel geeft hier niet twee keer zoveel.',
      },
    ],
    // Controle: alleen bij de goede grafiek hoort bij 0 ook 0 en geeft twee keer zoveel x twee keer
    // zoveel y.
    v: () =>
      modellen.map((f) => f(0) === 0 && near(f(2), 2 * f(1)) && near(f(4), 2 * f(2))).join() ===
      'true,false,false',
  };
}

function s288grafiek() {
  return coin() ? aflezen() : kiezen();
}

export default {
  slug: 'evenredig-en-omgekeerd-evenredig',
  title: 'Evenredig en omgekeerd evenredig',
  intro:
    'Met een verhouding vergelijk je hoeveelheden, zoals 2 : 3. Hier leer je een verhouding vereenvoudigen en een verhoudingstabel invullen met × en :. Ook herken je of iets evenredig, omgekeerd evenredig of geen van beide is, reken je ermee, ook met een formule, en lees je de grafiek af.',
  description:
    'Evenredig en omgekeerd evenredig oefenen: verhoudingen vereenvoudigen, verhoudingstabellen met × en :, en de grafiek. Gratis met uitleg en uitwerkingen.',
  videos: {},
  skills: [
    [283, 'Een verhouding vereenvoudigen', s283verhouding],
    [284, 'Een verhoudingstabel invullen', s284tabel],
    [285, 'Een verhouding met drie getallen', s285drie],
    [286, 'Evenredig of omgekeerd evenredig', s286herkennen],
    [287, 'Omgekeerd evenredig uitrekenen', s287omgekeerd],
    [472, 'De formule bij omgekeerd evenredig', s472opstellen],
    [473, 'Rekenen met y = a/x', s473rekenen],
    [288, 'De grafiek bij evenredig', s288grafiek],
  ],
  learn: [
    {
      t: 'Een verhouding',
      p: [
        'Een verhouding schrijf je als a : b. Je zegt: a staat tot b. De volgorde telt: het eerste getal hoort bij wat je eerst noemt.',
        'Je vereenvoudigt een verhouding door alle getallen door hetzelfde getal te delen. Ga door tot het niet meer kan. Staat er een kommagetal in, vermenigvuldig dan eerst met 10.',
      ],
      ex: {
        q: T(
          'In een klas zitten 14 jongens en 21 meisjes. Schrijf jongens : meisjes zo eenvoudig mogelijk.',
        ),
        steps: ['jongens : meisjes = 14 : 21', 'Deel beide getallen door 7: 14 : 21 = 2 : 3'],
      },
      watch: 'Draai de verhouding niet om: meisjes : jongens is 3 : 2, en dat is iets anders.',
    },
    {
      t: 'Een verhoudingstabel',
      p: [
        'In een {{verhoudingstabel|verhoudingstabel}} vermenigvuldig je boven en onder met hetzelfde getal, of je deelt boven en onder door hetzelfde getal. Pijlen boven en onder de tabel laten zien wat je doet.',
        'Kom je er niet direct, ga dan eerst naar 1 en daarna naar het getal dat je zoekt.',
      ],
      ex: {
        q:
          T('Vul de verhoudingstabel verder in.') +
          vtp([
            ['aantal kg', 4, 1, 6],
            ['prijs in euro', 10, 'a', 'b'],
          ]),
        steps: [
          H(
            vtp(
              [
                ['aantal kg', 4, 1, 6],
                ['prijs in euro', 10, '2,50', 15],
              ],
              [': 4', '× 6'],
              [': 4', '× 6'],
            ),
          ),
          'a = 10 : 4 = 2,50 en b = 2,50 × 6 = 15',
        ],
      },
      watch:
        'Tel niet op: van 4 naar 6 is niet + 2 in de andere rij. Doe in de andere rij precies hetzelfde keer of gedeeld door.',
    },
    {
      t: 'Een verhouding met drie getallen',
      p: [
        'Bij een verhouding als 2 : 3 : 5 tel je eerst de delen op: dat zijn 10 delen. Weet je het totaal, deel het dan door het aantal delen. Dan weet je hoeveel één deel is.',
        'Weet je het verschil, kijk dan hoeveel delen dat verschil is.',
      ],
      ex: {
        q: T('Drie vrienden verdelen 150 euro in de verhouding 2 : 3 : 5. Hoeveel krijgt ieder?'),
        steps: [
          'Samen zijn er 2 + 3 + 5 = 10 delen.',
          'Eén deel is 150 : 10 = 15 euro.',
          '2 × 15 = 30 euro, 3 × 15 = 45 euro en 5 × 15 = 75 euro.',
        ],
      },
    },
    {
      t: 'Evenredig of omgekeerd evenredig',
      p: [
        'Twee hoeveelheden zijn evenredig als twee keer zoveel van het ene ook twee keer zoveel van het andere geeft. Bij 0 hoort dan 0. Er hoort een verhoudingstabel bij.',
        'Ze zijn {{=omgekeerd-evenredig|omgekeerd evenredig}} als twee keer zoveel van het ene de helft van het andere geeft. Het product van de twee is dan steeds hetzelfde.',
        'Zit er een vast getal bij, of worden de verschillen steeds groter, dan is het geen van beide.',
      ],
      ex: {
        q:
          T('Is de tabel evenredig, omgekeerd evenredig of geen van beide?') +
          vtp([
            ['x', 2, 3, 4, 6],
            ['y', 18, 12, 9, 6],
          ]),
        steps: [
          H(
            vtp([
              ['x', 2, 3, 4, 6],
              ['y', 18, 12, 9, 6],
              ['product', 36, 36, 36, 36],
            ]),
          ),
          'Het product is steeds 36, dus omgekeerd evenredig.',
        ],
      },
      watch:
        'Een taxi met een vast bedrag voor het instappen is niet evenredig: twee keer zo ver is niet twee keer zo duur.',
    },
    {
      t: 'Omgekeerd evenredig uitrekenen',
      p: [
        'Bereken eerst het totaal: het aantal keer wat bij dat aantal hoort. Deel dat door het nieuwe aantal.',
      ],
      ex: {
        q: T('Met 3 pompen is een bak in 20 minuten leeg. Hoe lang duurt het met 5 pompen?'),
        steps: ['Totaal: 3 × 20 = 60', '60 : 5 = 12', 'Met 5 pompen duurt het 12 minuten.'],
      },
      watch:
        'Meer pompen betekent minder tijd. Reken dus niet alsof het evenredig is: 5 pompen doen er niet langer over dan 3.',
    },
    {
      t: 'De formule bij omgekeerd evenredig',
      p: [
        'Bij omgekeerd evenredig is het product van x en y steeds hetzelfde getal a. De formule is dus y = {a/x}. Je vindt a met één paar waarden: vermenigvuldig ze.',
        'Weet je y en zoek je x, dan deel je ook: x = {a/y}.',
        'Wordt x 3 keer zo groot, dan wordt y gedeeld door 3. Het product blijft zo hetzelfde.',
      ],
      ex: {
        q: T(
          'y is omgekeerd evenredig met x. Bij x = 6 hoort y = 7. Stel de formule voor y op en bereken x bij y = 3.',
        ),
        steps: [productRegel('x', 'y', 6, 7, 42), 'y = 3 geeft x = {42/3} = 14'],
      },
      watch: 'Boven de streep komt het product, dus 42, en niet de gegeven waarde 7.',
    },
    {
      t: 'De grafiek bij evenredig',
      p: [
        'De grafiek bij een evenredig verband is een rechte lijn door (0, 0).',
        'Een rechte lijn die niet door (0, 0) gaat, hoort bij een verband met een vast getal erbij. Dat is niet evenredig.',
        'Lees je iets af in de grafiek, kijk dan eerst hoeveel één hokje op elke as is.',
      ],
    },
  ],
};
