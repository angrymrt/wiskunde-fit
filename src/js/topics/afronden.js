// Onderwerp: Afronden. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
import { ri, pick, coin, near, rd, isNice, d, until } from '../math.js';
import { RF, F, MC, group } from './shared.js';
import { T } from '../typeset.js';

// Een getal zoals in het boek: met een komma, en vanaf 10 000 een spatie per drie cijfers.
const g = (x) => group(d(x));
// Een afgerond getal met precies n decimalen, ook als de laatste een 0 is: 8,0 en 7,850. Bij n = 0
// of minder een geheel getal.
const vast = (x, n) => (n > 0 ? group(rd(x, n).toFixed(n).replace('.', ',')) : g(rd(x, n)));

// Waarop je afrondt, zoals in de vraag. Een negatief getal is een plek vóór de komma: −3 is
// duizendtallen.
const OP = {
  3: 'drie decimalen',
  2: 'twee decimalen',
  1: 'één decimaal',
  0: 'gehelen',
  '-1': 'tientallen',
  '-2': 'honderdtallen',
  '-3': 'duizendtallen',
  '-6': 'miljoenen',
  '-9': 'miljarden',
};
const ORD = ['eerste', 'tweede', 'derde', 'vierde', 'vijfde'];
const CIJFERS = { 1: 'één cijfer', 2: 'twee cijfers', 3: 'drie cijfers' };
// Een getal met n decimalen, in woorden.
const MET = { 1: 'één decimaal', 2: 'twee decimalen', 3: 'drie decimalen' };
// De naam van de plek van een cijfer vóór de komma: 10^k.
const PLAATS = [
  'eenheden',
  'tientallen',
  'honderdtallen',
  'duizendtallen',
  'tienduizendtallen',
  'honderdduizendtallen',
  'miljoenen',
  'tienmiljoenen',
  'honderdmiljoenen',
];

// Afronden zoals met de hand, met hele getallen: N is het getal keer 10^D, en je rondt af op een
// veelvoud van stap. Voor de controle v, die zo anders rekent dan rd.
function metDeHand(N, stap) {
  const q = Math.floor(N / stap),
    rest = N - q * stap;
  return (2 * rest >= stap ? q + 1 : q) * stap;
}
// Het cijfer van N op de plek plek (1, 10, 100, ...).
const cijfer = (N, plek) => Math.floor(N / plek) % 10;

// Alles bij het afronden van N / 10^D op n: n decimalen, of bij een negatieve n op tientallen,
// duizendtallen enzovoort. Geeft het getal, het antwoord, de valkuilen, de uitwerking en de controle.
function afronding(N, D, n) {
  const x = N / 10 ** D,
    stap = 10 ** (D - n),
    ans = rd(x, n),
    beslis = cijfer(N, stap / 10),
    kop = Math.floor(N / stap),
    terug = (M) => M / 10 ** D,
    // Afgekapt: de cijfers die wegvallen, gewoon weggelaten.
    kap = terug(kop * stap),
    kijk = n >= 0 ? `de ${ORD[n]} decimaal` : `het cijfer van de ${PLAATS[-n - 1]}`,
    // Het cijfer na het eerste cijfer dat wegvalt. Bij tientallen is dat er niet.
    naast =
      n >= 0 ? `de ${ORD[n + 1]} decimaal` : n < -1 ? `het cijfer van de ${PLAATS[-n - 2]}` : '';
  // In stappen afronden: eerst op één plek meer, of steeds één plek tegelijk vanaf het getal zelf.
  const eenStap = rd(rd(x, n + 1), n);
  let ladder = x;
  for (let m = D - 1; m >= n; m--) ladder = rd(ladder, m);
  // Naar het verkeerde cijfer kijken: naar het laatste cijfer dat je houdt, of naar het cijfer na
  // het eerste cijfer dat wegvalt. Afkappen laat de vraag over aan de valkuil verkeerd-afgerond.
  const wrongDigit = [cijfer(N, stap), stap >= 100 ? cijfer(N, stap / 100) : -1]
    .filter((c) => c >= 0)
    .map((c) => terug((kop + (c >= 5 ? 1 : 0)) * stap))
    .filter((w) => !(beslis >= 5 && near(w, kap, 1e-9)));
  const val = (id, ws, m) => {
    const w = ws.filter((y) => Number.isFinite(y) && !near(y, ans, 1e-9));
    return w.length ? { id, f: (v) => w.some((y) => near(v[0], y, 1e-9)), m } : null;
  };
  const teVer =
    n > 0
      ? `Je hebt te ver afgerond. Bij afronden op ${OP[n]} houd je ${CIJFERS[n]} achter de komma.`
      : n === 0
        ? 'Je hebt te ver afgerond. Bij afronden op gehelen laat je alleen de cijfers achter de komma weg.'
        : `Je hebt te ver afgerond. Bij afronden op ${OP[n]} kijk je naar ${kijk}.`;
  const traps = [
    beslis === 5 &&
      val(
        'vijf-naar-beneden',
        [kap],
        'Het eerste cijfer dat wegvalt is een 5. Bij 5 of meer rond je naar boven af.',
      ),
    val(
      'in-twee-stappen',
      [eenStap, ladder],
      'Je hebt in stappen afgerond. Rond in één keer af vanaf het getal zelf: kijk alleen naar het eerste cijfer dat wegvalt.',
    ),
    val(
      'verkeerd-cijfer',
      wrongDigit,
      `Je hebt naar het verkeerde cijfer gekeken. Bij afronden op ${OP[n]} kijk je naar ${kijk}, het eerste cijfer dat wegvalt.`,
    ),
    val('te-ver-afgerond', [rd(x, n - 1)], teVer),
  ];
  const steps = [
    `Je rondt af op ${OP[n]}. Je kijkt dus naar ${kijk}: dat is een ${beslis}.`,
    beslis >= 5
      ? `${beslis} is 5 of meer, dus je rondt naar boven af.`
      : `${beslis} is kleiner dan 5, dus je rondt naar beneden af.`,
    `${g(x)} ≈ ${vast(x, n)}`,
  ];
  if (!near(eenStap, ans, 1e-9)) steps.push(`Rond in één keer af: ${naast} doet niet mee.`);
  if (n > 0 && /0$/.test(vast(x, n)))
    steps.push(
      `Je rondt af op ${OP[n]}, dus je schrijft ${CIJFERS[n]} achter de komma op, ook als ${n === 1 ? 'dat' : 'de laatste'} een 0 is.`,
    );
  return {
    x,
    ans,
    stap,
    beslis,
    kap,
    traps,
    steps,
    // Rond af met hele getallen en vergelijk met het antwoord van rd.
    v: () => near(metDeHand(N, stap) / 10 ** D, ans, 1e-9),
  };
}

const HINT =
  'Kijk naar het eerste cijfer dat wegvalt. Is dat 5 of meer, dan rond je naar boven af. Is het kleiner dan 5, dan rond je naar beneden af.';

// Afronden op één, twee of drie decimalen, of op gehelen. Soms meerkeuze over hoe je het
// afgeronde getal opschrijft: 8,00 en niet 8.
function s266afronden() {
  const mc = ri(0, 3) === 0,
    n = mc ? ri(1, 3) : pick([0, 1, 1, 2, 2, 3]),
    soort = mc
      ? 'nul'
      : pick(n ? ['gewoon', 'vijf', 'tweestap', 'nul'] : ['gewoon', 'vijf', 'tweestap']);
  // De cijfers achter de komma maak je los, zodat een 5, een 4 met een groot cijfer erachter of
  // een afronding op een 0 vaak genoeg voorkomt.
  const [N, D] = until(
    () => {
      const D = n + (soort === 'tweestap' ? ri(2, 3) : ri(1, 2)),
        W = pick([ri(0, 9), ri(10, 99), ri(100, 999)]),
        ds = Array.from({ length: D }, () => ri(0, 9));
      if (soort === 'vijf') ds[n] = 5;
      if (soort === 'tweestap') {
        ds[n] = 4;
        ds[n + 1] = ri(5, 9);
      }
      if (soort === 'nul') {
        if (coin()) {
          // Naar boven afronden over een of meer negens: 7,996 wordt 8,00.
          ds[n] = ri(5, 9);
          const k = ri(1, n);
          for (let j = n - k; j < n; j++) ds[j] = 9;
        } else {
          // Naar beneden afronden op een 0: 3,7029 wordt 3,70.
          ds[n - 1] = 0;
          ds[n] = ri(0, 4);
        }
      }
      return [ds.reduce((a, c) => a * 10 + c, W), D];
    },
    // Het laatste cijfer is geen 0, en de afronding is niet 0.
    ([N, D]) => N % 10 !== 0 && metDeHand(N, 10 ** (D - n)) > 0,
  );
  const A = afronding(N, D, n),
    x = A.x;
  if (mc) {
    const raw = [
        vast(x, n),
        d(A.ans),
        vast(A.beslis >= 5 ? A.kap : A.kap + A.stap / 10 ** D, n),
        vast(x, n + 1),
      ],
      opts = raw.map((s) => T(s)),
      staan = n === 1 ? 'staat' : 'staan';
    return {
      q: T(`Rond ${g(x)} af op ${OP[n]}. Hoe schrijf je het antwoord op?`),
      mc: MC(opts, 0),
      hint: `${HINT} Bij afronden op ${OP[n]} ${staan} er ${CIJFERS[n]} achter de komma.`,
      steps: A.steps,
      traps: [
        {
          id: 'nul-weggelaten',
          f: (v) => v[0] === opts[1],
          m: `Dit getal klopt, maar bij afronden op ${OP[n]} schrijf je ${CIJFERS[n]} achter de komma, ook als ${n === 1 ? 'dat' : 'de laatste'} een 0 is.`,
        },
        {
          id: 'verkeerd-afgerond',
          f: (v) => v[0] === opts[2],
          m:
            A.beslis >= 5
              ? 'Het eerste cijfer dat wegvalt is 5 of meer. Dan rond je naar boven af.'
              : 'Het eerste cijfer dat wegvalt is kleiner dan 5. Dan rond je naar beneden af.',
        },
        {
          id: 'te-veel-decimalen',
          f: (v) => v[0] === opts[3],
          m: `Rond af op ${OP[n]}: dan ${staan} er precies ${CIJFERS[n]} achter de komma.`,
        },
      ],
      // Het goede antwoord heeft precies n decimalen en is de afronding met de hand.
      v: () =>
        A.v() &&
        raw[0].split(',')[1].length === n &&
        near(Number(raw[0].replace(',', '.')), A.ans, 1e-9) &&
        new Set(raw).size === 4,
    };
  }
  return {
    q: T(`Rond ${g(x)} af op ${OP[n]}.`),
    fields: [RF(`${g(x)} ≈`, x, n)],
    hint: HINT,
    steps: A.steps,
    traps: A.traps.filter(Boolean),
    v: A.v,
  };
}

// Per afronding: het bereik van het deel vóór de plek waarop je afrondt.
const GROOT = {
  '-1': [10, 999],
  '-2': [1, 999],
  '-3': [10, 9999],
  '-6': [1, 999],
  '-9': [1, 99],
};
// Eigen verhalen bij een groot getal. n zegt bij welke afrondingen het verhaal past.
const VERHALEN = [
  { t: (x) => `Op een festival waren ${x} bezoekers.`, w: 'dit aantal', n: [-1, -2] },
  { t: (x) => `Een bibliotheek heeft ${x} boeken.`, w: 'dit aantal', n: [-1, -2] },
  { t: (x) => `Een stad heeft ${x} inwoners.`, w: 'dit aantal', n: [-3] },
  { t: (x) => `Een pretpark had vorig jaar ${x} bezoekers.`, w: 'dit aantal', n: [-3] },
  { t: (x) => `Een land heeft ${x} inwoners.`, w: 'dit aantal', n: [-6] },
  {
    t: (x) => `Een fietsenfabriek verkocht vorig jaar voor ${x} euro aan fietsen.`,
    w: 'dit bedrag',
    n: [-6],
  },
  { t: (x) => `Een land gaf vorig jaar ${x} euro uit aan wegen.`, w: 'dit bedrag', n: [-9] },
];

// Grote getallen afronden op tientallen, honderdtallen, duizendtallen, miljoenen of miljarden.
function s267groot() {
  const n = pick([-1, -2, -3, -3, -6, -6, -9]),
    k = -n,
    stap = 10 ** k,
    onder = stap / 10,
    soort = pick(k >= 2 ? ['gewoon', 'vijf', 'tweestap', 'negen'] : ['gewoon', 'vijf', 'negen']),
    verhaal = coin() ? pick(VERHALEN.filter((v) => v.n.includes(n))) : null,
    [lo, hi] = GROOT[n];
  const N = until(
    () => {
      let H = ri(lo, hi),
        rest;
      if (soort === 'vijf') rest = 5 * onder + ri(0, onder - 1);
      else if (soort === 'tweestap')
        rest = 4 * onder + ri(5, 9) * (onder / 10) + ri(0, onder / 10 - 1);
      else if (soort === 'negen') {
        // Naar boven afronden over een 9: 2 996 512 wordt 2 997 000, en 4 999 600 wordt 5 000 000.
        H = H - (H % 10) + 9;
        rest = ri(5, 9) * onder + ri(0, onder - 1);
      } else rest = ri(1, stap - 1);
      return H * stap + rest;
    },
    (N) => N % stap !== 0,
  );
  const A = afronding(N, 0, n);
  return {
    q: T(
      verhaal
        ? `${verhaal.t(g(N))} Rond ${verhaal.w} af op ${OP[n]}.`
        : `Rond ${g(N)} af op ${OP[n]}.`,
    ),
    fields: [RF('Afgerond:', N, n)],
    hint: `${HINT} Op de plek van de cijfers die wegvallen, komt een 0.`,
    steps: A.steps,
    traps: [
      {
        id: 'nullen-vergeten',
        f: (v) => near(v[0], A.ans / stap, 1e-9),
        m: 'Bij afronden blijft het getal ongeveer even groot. De cijfers die wegvallen, worden nullen.',
      },
      ...A.traps,
    ].filter(Boolean),
    v: A.v,
  };
}

// De getallen bij een afronding op n, als hele getallen. fijn is de schaal: bij n decimalen zoek je
// getallen met één decimaal meer, en bij een aantal hele getallen. U is de stap van de afronding op
// die schaal, en R het afgeronde getal: zo is 4,7 bij één decimaal R = 470 met fijn = 100.
function grensGetallen(n) {
  const fijn = n >= 0 ? 10 ** (n + 1) : 1,
    U = n >= 0 ? 10 : 10 ** -n,
    R = (n === 0 ? ri(1, 99) : n === 1 ? ri(10, 999) : n === 2 ? ri(100, 2999) : ri(3, 99)) * U,
    // Een getal op de fijne schaal, en een afgerond getal.
    show = (I) => (n >= 0 ? vast(I / fijn, n + 1) : g(I)),
    showR = (I) => (n >= 0 ? vast(I / fijn, n) : g(I)),
    // Afronden met hele getallen, voor de controle.
    rondAf = (I) => Math.floor((I + U / 2) / U) * U;
  return { fijn, U, R, show, showR, rondAf };
}

// Eigen verhalen met een afgerond aantal. n zegt bij welke afrondingen het verhaal past.
const AANTALLEN = [
  {
    t: (r, op) => `Bij een voetbalwedstrijd waren ${r} toeschouwers, afgerond op ${op}.`,
    n: [-1, -2, -3],
  },
  { t: (r, op) => `Een concert had ${r} bezoekers, afgerond op ${op}.`, n: [-1, -2, -3] },
  { t: (r, op) => `Een school heeft ${r} leerlingen, afgerond op ${op}.`, n: [-1, -2] },
  { t: (r, op) => `Een boek heeft ${r} bladzijden, afgerond op ${op}.`, n: [-1] },
];

// Het kleinste en het grootste getal dat bij een afgeronde waarde hoort: bij decimalen met één
// decimaal meer, en bij een aantal hele getallen. Zo is het antwoord eenduidig.
function grenzen(n) {
  const { fijn, U, R, show, showR, rondAf } = grensGetallen(n),
    lo = R - U / 2,
    hi = R + U / 2 - 1,
    p = n >= 0 ? n + 1 : 0,
    r = R / fijn,
    at = (y, I) => Number.isFinite(y) && near(y, I / fijn, 1e-9),
    wat = n >= 0 ? 'getal' : 'aantal';
  let q;
  if (n >= 0)
    q = `Je rondt een getal met ${MET[n + 1]} af op ${OP[n]}. Je krijgt ${showR(R)}. Wat is het kleinste getal met ${MET[n + 1]} dat het kan zijn? En het grootste?`;
  else
    q = `${pick(AANTALLEN.filter((a) => a.n.includes(n))).t(showR(R), OP[n])} Wat is het kleinste aantal dat het kan zijn? En het grootste?`;
  return {
    q: T(q),
    fields: [F(`kleinste ${wat}:`, lo / fijn), F(`grootste ${wat}:`, hi / fijn)],
    hint: 'De grenzen liggen halverwege de afgeronde getallen ernaast. Een getal precies halverwege rond je naar boven af.',
    steps: [
      `Halverwege ${showR(R - U)} en ${showR(R)} ligt ${show(lo)}. Dat rond je af op ${showR(R)}, dus het kleinste ${wat} is ${show(lo)}.`,
      `Halverwege ${showR(R)} en ${showR(R + U)} ligt ${show(R + U / 2)}. Dat rond je al af op ${showR(R + U)}.`,
      n >= 0
        ? `Het grootste getal met ${MET[n + 1]} is dus ${show(hi)}.`
        : `Het grootste aantal is dus één minder: ${show(hi)}.`,
    ],
    traps: [
      {
        id: 'kleinste-grootste-omgedraaid',
        f: (v) => at(v[0], hi) && at(v[1], lo),
        m: 'Je hebt de getallen omgedraaid. Het kleinste getal komt eerst.',
      },
      {
        id: 'grens-zelf',
        f: (v) => at(v[1], R + U / 2),
        m: `${show(R + U / 2)} rond je af op ${showR(R + U)}, want een getal precies halverwege rond je naar boven af. Het grootste ${wat} is dus iets kleiner.`,
      },
      {
        id: 'naastliggende-afrondingen',
        f: (v) => at(v[0], R - U) || at(v[1], R + U),
        m: `Je hebt de afgeronde getallen ernaast genomen. Die rond je niet af op ${showR(R)}. De grenzen liggen halverwege.`,
      },
      {
        id: 'afgekapt',
        f: (v) => at(v[0], R) || at(v[1], R + U - 1),
        m: `Afronden is iets anders dan cijfers weglaten. Ook een ${wat} dat iets kleiner is dan ${showR(R)}, kan afgerond ${showR(R)} geven. En ${show(R + U - 1)} rond je af op ${showR(R + U)}.`,
      },
      {
        id: n >= 0 ? 'aantal-decimalen' : 'geen-heel-aantal',
        f: (v) =>
          v.slice(0, 2).some((y) => Number.isFinite(y) && !isNice(y, p) && near(rd(y, n), r, 1e-9)),
        m:
          n >= 0
            ? `Je zoekt een getal met ${MET[n + 1]}.`
            : 'Een aantal is een heel getal, zonder komma.',
      },
      {
        id: 'rondt-niet-af-op-waarde',
        f: (v) =>
          v.slice(0, 2).some((y) => Number.isFinite(y) && isNice(y, p) && !near(rd(y, n), r, 1e-9)),
        m: `Rond je antwoord zelf af op ${OP[n]}. Dan moet er ${showR(R)} uitkomen.`,
      },
    ],
    // Loop alle getallen rond het afgeronde getal langs en houd de getallen over die afgerond R
    // geven. Het eerste en het laatste zijn het kleinste en het grootste.
    v: () => {
      const goed = [];
      for (let I = R - 2 * U; I <= R + 2 * U; I++) if (rondAf(I) === R) goed.push(I);
      return goed[0] === lo && goed[goed.length - 1] === hi;
    },
  };
}

// Welk getal kan bij een afgeronde waarde horen? Meerkeuze met de grens, een getal dat met
// hetzelfde begint en een getal net te klein.
function grensKeuze() {
  const n = pick([1, 0, -2, -3]),
    { U, R, show, showR, rondAf } = grensGetallen(n),
    s = U / 10,
    goed = R + pick([-5, -4, -3, -2, -1, 1, 2, 3, 4]) * s,
    grens = R + 5 * s,
    teKlein = R - 6 * s,
    teGroot = R + ri(6, 9) * s,
    raw = [goed, grens, teKlein, teGroot].map(show),
    opts = raw.map((t) => T(t));
  return {
    q: T(`Een getal is afgerond op ${OP[n]}. Dat geeft ${showR(R)}. Welk getal kan het zijn?`),
    mc: MC(opts, 0),
    hint: 'Rond elk getal zelf af. Een getal precies halverwege rond je naar boven af.',
    steps: [
      `Alle getallen vanaf ${show(R - U / 2)} tot ${show(R + U / 2)} rond je af op ${showR(R)}. ${show(R + U / 2)} zelf hoort er niet bij, want dat rond je naar boven af.`,
      `${raw[0]} ≈ ${showR(R)}`,
      `${raw[1]} ≈ ${showR(R + U)} en ${raw[3]} ≈ ${showR(R + U)}`,
      `${raw[2]} ≈ ${showR(R - U)}`,
    ],
    traps: [
      {
        id: 'grens-zelf',
        f: (v) => v[0] === opts[1],
        m: `${raw[1]} ligt precies halverwege. Dat rond je naar boven af, op ${showR(R + U)}.`,
      },
      {
        id: 'keuze-rondt-naar-boven',
        f: (v) => v[0] === opts[3],
        m: `${raw[3]} rond je af op ${showR(R + U)}, en niet op ${showR(R)}.`,
      },
      {
        id: 'keuze-rondt-naar-beneden',
        f: (v) => v[0] === opts[2],
        m: `${raw[2]} rond je af op ${showR(R - U)}, en niet op ${showR(R)}.`,
      },
    ],
    // Rond elke keuze af met hele getallen: alleen de goede geeft R.
    v: () =>
      rondAf(goed) === R &&
      [grens, teKlein, teGroot].every((I) => rondAf(I) !== R) &&
      new Set(raw).size === 4,
  };
}

function s268grenzen() {
  const k = ri(0, 3);
  if (k === 3) return grensKeuze();
  return grenzen(k < 2 ? ri(0, 2) : -ri(1, 3));
}

export default {
  slug: 'afronden',
  title: 'Afronden',
  intro:
    'Een getal met veel cijfers maak je korter door af te ronden. Hier leer je afronden op één, twee of drie decimalen en op gehelen, en grote getallen afronden op tientallen tot en met miljarden. Ook zoek je uit welke getallen bij een afgeronde waarde horen.',
  description:
    'Afronden oefenen: op decimalen en gehelen, grote getallen op duizendtallen of miljoenen, en de kleinste en grootste waarde. Gratis met uitleg en hints.',
  videos: {},
  // In 4.1 is er nog geen rekenmachine: pas vanaf 4.2 mag die (#269).
  rek: false,
  skills: [
    [266, 'Afronden op decimalen en gehelen', s266afronden],
    [267, 'Grote getallen afronden', s267groot],
    [268, 'Kleinste en grootste waarde bij afronden', s268grenzen],
  ],
  learn: [
    {
      t: 'Afronden op decimalen',
      p: [
        'Een decimaal is een cijfer achter de komma. Rond je af op twee decimalen, dan houd je twee cijfers achter de komma over. Je kijkt dan naar de derde decimaal: het eerste cijfer dat wegvalt.',
        'Is dat cijfer 5 of meer, dan rond je naar boven af: de laatste decimaal die je houdt, wordt 1 groter. Is het kleiner dan 5, dan rond je naar beneden af: je laat de cijfers erachter weg. Op gehelen kijk je naar de eerste decimaal.',
        'Bij een afgeronde uitkomst schrijf je ≈. Je spreekt het uit als "is ongeveer gelijk aan".',
      ],
      ex: {
        q: T('Rond 12,3857 af op twee decimalen.'),
        steps: [
          'Je rondt af op twee decimalen. Je kijkt dus naar de derde decimaal: dat is een 5.',
          '5 is 5 of meer, dus je rondt naar boven af.',
          '12,3857 ≈ 12,39',
        ],
      },
      ex2: {
        q: T('Rond 2,9962 af op twee decimalen.'),
        steps: [
          'Je kijkt naar de derde decimaal: dat is een 6.',
          '6 is 5 of meer, dus je rondt naar boven af. Van 2,99 maak je 3,00.',
          '2,9962 ≈ 3,00',
          'Je rondt af op twee decimalen, dus je schrijft ook twee cijfers achter de komma op: 3,00 en niet 3.',
        ],
      },
      watch:
        'Rond in één keer af vanaf het getal zelf. Op één decimaal is 4,346 ≈ 4,3. Wie eerst 4,35 maakt en daarna 4,4, rondt verkeerd af.',
    },
    {
      t: 'Grote getallen afronden',
      p: [
        'Op tientallen kijk je naar het cijfer van de eenheden, op honderdtallen naar de tientallen en op duizendtallen naar de honderdtallen. De cijfers die wegvallen, worden nullen.',
        `Een miljoen is ${g(1e6)}, met 6 nullen. Een miljard is ${g(1e9)}, met 9 nullen. Op miljoenen kijk je naar het cijfer van de honderdduizendtallen, en op miljarden naar de honderdmiljoenen.`,
      ],
      ex: {
        q: T(`Rond ${g(4318562)} af op duizendtallen.`),
        steps: [
          'Je rondt af op duizendtallen. Je kijkt dus naar het cijfer van de honderdtallen: dat is een 5.',
          '5 is 5 of meer, dus je rondt naar boven af.',
          `${g(4318562)} ≈ ${g(4319000)}`,
        ],
      },
      watch: `Vergeet de nullen niet. Afgerond blijft een getal ongeveer even groot: ${g(4319000)} en niet 4319.`,
    },
    {
      t: 'Welke getallen horen bij een afronding?',
      p: [
        'Andersom kun je zoeken welke getallen een bepaalde afronding geven. De grenzen liggen halverwege de afgeronde getallen ernaast.',
        'Een getal precies halverwege rond je naar boven af. Dat getal hoort dus bij het afgeronde getal erboven.',
      ],
      ex: {
        q: T(
          'Je rondt een getal met twee decimalen af op één decimaal. Je krijgt 3,8. Wat is het kleinste getal met twee decimalen dat het kan zijn? En het grootste?',
        ),
        steps: [
          'Halverwege 3,7 en 3,8 ligt 3,75. Dat rond je af op 3,8, dus het kleinste getal is 3,75.',
          'Halverwege 3,8 en 3,9 ligt 3,85. Dat rond je al af op 3,9.',
          'Het grootste getal met twee decimalen is dus 3,84.',
        ],
      },
      ex2: {
        q: T(
          'Een concert had 2600 bezoekers, afgerond op honderdtallen. Wat is het kleinste aantal dat het kan zijn? En het grootste?',
        ),
        steps: [
          'Halverwege 2500 en 2600 ligt 2550. Dat rond je af op 2600, dus het kleinste aantal is 2550.',
          'Halverwege 2600 en 2700 ligt 2650. Dat rond je al af op 2700.',
          'Het grootste aantal is dus één minder: 2649.',
        ],
      },
    },
  ],
};
