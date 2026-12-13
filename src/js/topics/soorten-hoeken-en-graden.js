// Onderwerp: Soorten hoeken en graden (#398). Scherpe, rechte, stompe en gestrekte hoeken, en draaien
// in graden. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
import { losseHoek, puntMetLijnen } from '../hoekfiguren.js';
import { ri, pick, coin, gcd, d } from '../math.js';
import { F } from './shared.js';
import { T } from '../typeset.js';

const SOORTEN = ['scherpe hoek', 'rechte hoek', 'stompe hoek', 'gestrekte hoek'];
const [SCHERP, RECHT, STOMP, GESTREKT] = SOORTEN;
// De soort bij een aantal graden, van meer dan 0 tot en met 180.
const soortVan = (g) => (g < 90 ? SCHERP : g === 90 ? RECHT : g < 180 ? STOMP : GESTREKT);
// Voor de controle: de soort met het teken van g − 90, zonder de grenzen uit soortVan.
const soortControle = (g) => (g === 180 ? GESTREKT : [SCHERP, RECHT, STOMP][Math.sign(g - 90) + 1]);
// Voor de controle: de soort van de hoek tussen twee benen in de richtingen g1 en g2, met het
// inproduct en het uitproduct van de richtingen.
const rad = (g) => (g * Math.PI) / 180;
function soortTussen(g1, g2) {
  const u = [Math.cos(rad(g1)), Math.sin(rad(g1))],
    w = [Math.cos(rad(g2)), Math.sin(rad(g2))],
    inp = u[0] * w[0] + u[1] * w[1],
    uit = u[0] * w[1] - u[1] * w[0];
  if (Math.abs(uit) < 1e-9 && inp < 0) return GESTREKT;
  if (Math.abs(inp) < 1e-9) return RECHT;
  return inp > 0 ? SCHERP : STOMP;
}

// Waar een been of halve lijn naartoe wijst, voor een schermlezer: precies een van de acht kanten, of
// ertussen. g in graden, tegen de klok in vanaf rechts.
const KANT = [
  'rechts',
  'rechtsboven',
  'boven',
  'linksboven',
  'links',
  'linksonder',
  'beneden',
  'rechtsonder',
];
const norm = (g) => ((g % 360) + 360) % 360;
const groot = (s) => s[0].toUpperCase() + s.slice(1);
function wijst(g) {
  const n = norm(g),
    i = Math.floor(n / 45);
  return n % 45 === 0 ? `naar ${KANT[i]}` : `tussen ${KANT[i]} en ${KANT[(i + 1) % 8]}`;
}

// De uitleg bij een hoek van g graden: hoe je de soort ziet, en de soort.
function soortStappen(naam, g) {
  const soort = soortVan(g);
  return [
    soort === SCHERP
      ? `${naam} is kleiner dan een rechte hoek. Meet je hem, dan is hij ${g}°.`
      : soort === RECHT
        ? `De benen staan loodrecht op elkaar. Dus ${naam} = 90°.`
        : soort === STOMP
          ? `${naam} is groter dan een rechte hoek, maar de benen liggen niet in elkaars verlengde. Meet je hem, dan is hij ${g}°.`
          : `De benen liggen in elkaars verlengde: samen vormen ze een rechte lijn. Dus ${naam} = 180°.`,
    `Dus ${naam} is een ${soort}.`,
  ];
}

// Valkuilen bij het kiezen van de soort. goed is de goede soort, wie de naam van de hoek.
function soortValkuilen(goed, wie, veld = 0) {
  return [
    {
      id: 'scherp-en-stomp-verwisseld',
      f: (v) => (goed === SCHERP && v[veld] === STOMP) || (goed === STOMP && v[veld] === SCHERP),
      m:
        goed === SCHERP
          ? `Een stompe hoek is groter dan een rechte hoek. ${wie} is kleiner dan een rechte hoek.`
          : `Een scherpe hoek is kleiner dan een rechte hoek. ${wie} is groter dan een rechte hoek.`,
    },
    {
      id: 'recht-en-gestrekt-verwisseld',
      f: (v) =>
        (goed === RECHT && v[veld] === GESTREKT) || (goed === GESTREKT && v[veld] === RECHT),
      m:
        goed === RECHT
          ? 'Een gestrekte hoek is 180°: de benen liggen in elkaars verlengde. Een rechte hoek is 90°: de benen staan loodrecht op elkaar.'
          : 'Een rechte hoek is 90°: de benen staan loodrecht op elkaar. Liggen de benen in elkaars verlengde, dan is het 180°: een gestrekte hoek.',
    },
  ];
}
const soortVeld = (a, pre, label) => ({ sel: SOORTEN, a, pre, label });

// ---------------------------------------------------------------------------------------------
// 371: welke soort hoek zie je in een figuur.

const SCHERPE = [20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70];
const STOMPE = [110, 115, 120, 125, 130, 135, 140, 145, 150, 155, 160];
const HOEKPUNT = ['A', 'B', 'C', 'K', 'P', 'Q', 'R', 'S'];
const grootteVan = (soort) =>
  soort === SCHERP ? pick(SCHERPE) : soort === STOMP ? pick(STOMPE) : soort === RECHT ? 90 : 180;

// Een losse hoek in een willekeurige stand, met benen die niet even lang hoeven te zijn. Een rechte
// hoek krijgt geen rechtehoekteken: dat zou de soort verklappen. Het eerste been wijst precies naar
// een van de acht kanten. De beschrijving zegt waar de benen naartoe wijzen; ligt het tweede been
// tussen twee kanten in, dan ligt het nooit aan de andere kant van 90° of 180°, want die vallen
// precies op een kant.
function soortInFiguur() {
  const soort = pick(SOORTEN),
    g = grootteVan(soort),
    stand = 45 * ri(0, 7),
    draai = pick([1, -1]),
    kort = pick([2.4, 3, 4]),
    benen = coin() ? [4, kort] : [kort, 4],
    A = pick(HOEKPUNT),
    tweede = stand + draai * g,
    naam = `∠${A}`,
    fields = [soortVeld(soort, `${naam} is een`, `Wat voor hoek is hoek ${A}?`)];
  return {
    q: T(`Hieronder staat ${naam}. Wat voor hoek is het?`),
    fig: losseHoek({
      graden: g,
      stand,
      draai,
      benen,
      naam: A,
      recht: false,
      desc: `Een hoek met hoekpunt ${A} en een boogje tussen de benen. Het ene been wijst vanuit ${A} ${wijst(stand)}, het andere ${wijst(tweede)}.${kort < 4 ? ' Het ene been is langer dan het andere.' : ''}`,
    }),
    fields,
    rek: false,
    hint: T(
      'Vergelijk de hoek met een rechte hoek, zoals de hoek van een blad papier of van je geodriehoek. Is hij kleiner, even groot of groter? Liggen de benen in elkaars verlengde, dan is het een gestrekte hoek.',
    ),
    steps: [
      ...soortStappen(naam, g),
      ...(kort < 4
        ? [
            'Dat het ene been korter is, maakt niet uit: de lengte van de benen verandert de hoek niet.',
          ]
        : []),
    ],
    traps: soortValkuilen(soort, naam),
    // Reken met de richtingen van de benen zelf.
    v: () => soortTussen(stand, tweede) === fields[0].a,
  };
}

// Drie halve lijnen vanuit één punt, en de vraag naar de soort van een hoek met drie letters. De
// halve lijnen wijzen precies naar een van de acht kanten, zodat de beschrijving alles zegt wat je
// in de figuur ziet.
const LETTERS = [
  ['A', 'B', 'C', 'D'],
  ['P', 'Q', 'R', 'S'],
  ['M', 'K', 'L', 'N'],
  ['S', 'T', 'U', 'V'],
  ['E', 'F', 'G', 'H'],
];
const DELEN = [
  [45, 45],
  [45, 90],
  [90, 45],
  [45, 135],
  [135, 45],
  [90, 90],
];
function soortBijLetters() {
  const [A, B, C, D] = pick(LETTERS),
    [a, b] = pick(DELEN),
    s = 45 * ri(0, 7),
    r = pick([1, -1]),
    richting = { [B]: s, [C]: s + r * a, [D]: s + r * (a + b) },
    paar = pick([
      [B, C],
      [C, D],
      [B, D],
    ]),
    heel = paar[0] === B && paar[1] === D,
    g = heel ? a + b : paar[0] === B ? a : b,
    [p, q] = coin() ? paar : [paar[1], paar[0]],
    naam = `∠${p}${A}${q}`,
    goed = soortVan(g),
    fields = [soortVeld(goed, `${naam} is een`, `Wat voor hoek is ${naam}?`)];
  // Wie de hele hoek en een deel verwart, kiest de soort van de ander.
  const anders = (heel ? [soortVan(a), soortVan(b)] : [soortVan(a + b)]).filter((x) => x !== goed);
  return {
    q: T(`In de figuur gaan vanuit punt ${A} drie halve lijnen. Wat voor hoek is ${naam}?`),
    fig: puntMetLijnen({
      naam: A,
      halve: [B, C, D].map((k) => ({ richting: richting[k], eind: k })),
      nummers: false,
      desc: `Vanuit punt ${A} gaan drie halve lijnen. De halve lijn naar ${B} wijst ${wijst(richting[B])}, die naar ${C} ${wijst(richting[C])} en die naar ${D} ${wijst(richting[D])}.`,
    }),
    fields,
    rek: false,
    hint: T(
      `De middelste letter is het hoekpunt. ${naam} is de hoek bij ${A} tussen de halve lijnen naar ${p} en naar ${q}.`,
    ),
    steps: [
      `${naam} is de hoek bij ${A} tussen de halve lijnen naar ${p} en naar ${q}.${heel ? ` De halve lijn naar ${C} ligt ertussen: ${naam} is de hele hoek.` : ''}`,
      ...soortStappen(naam, g),
    ],
    traps: [
      ...(anders.length
        ? [
            {
              id: 'deelhoek-en-hele-hoek',
              f: (v) => anders.includes(v[0]),
              m: heel
                ? `${naam} is de hele hoek van ${p} tot ${q}, met de halve lijn naar ${C} ertussen. Jij koos de soort van een deel ervan.`
                : `Dat is de soort van ∠${B}${A}${D}, de hele hoek. ${naam} is maar een deel daarvan: de hoek tussen de halve lijnen naar ${p} en naar ${q}.`,
            },
          ]
        : []),
      ...soortValkuilen(goed, naam),
    ],
    // Reken met de richtingen van de twee halve lijnen van de hoek.
    v: () => soortTussen(richting[p], richting[q]) === fields[0].a,
  };
}
const s371soort = () => pick([soortInFiguur, soortInFiguur, soortBijLetters])();

// ---------------------------------------------------------------------------------------------
// 372: redeneren met soorten hoeken.

const HOEK_LETTERS = [
  ['K', 'L', 'M'],
  ['P', 'Q', 'R'],
  ['A', 'B', 'C'],
  ['D', 'E', 'F'],
];
// Een aantal graden bij een soort, vaak dicht bij de grens.
const gradenBij = (soort) =>
  soort === SCHERP
    ? coin()
      ? ri(80, 89)
      : ri(5, 79)
    : soort === STOMP
      ? coin()
        ? ri(91, 100)
        : ri(101, 179)
      : soort === RECHT
        ? 90
        : 180;

function soortBijGraden() {
  // Drie verschillende soorten, in een willekeurige volgorde.
  const weg = ri(0, 3),
    soorten = SOORTEN.filter((_, i) => i !== weg),
    volgorde = pick([
      [0, 1, 2],
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0],
    ]).map((i) => soorten[i]),
    namen = pick(HOEK_LETTERS),
    gs = volgorde.map(gradenBij),
    fields = gs.map((g, i) => ({
      ...soortVeld(volgorde[i], `∠${namen[i]} = ${g}° is een`, `Wat voor hoek is ∠${namen[i]}?`),
      br: i > 0,
    }));
  const fout = (v, i, x) => v[i] === x;
  return {
    q: T(
      `Wat voor hoek is elke hoek? ∠${namen[0]} = ${gs[0]}°, ∠${namen[1]} = ${gs[1]}° en ∠${namen[2]} = ${gs[2]}°.`,
    ),
    fields,
    rek: false,
    hint: T(
      'Een scherpe hoek is kleiner dan 90°. Een rechte hoek is precies 90°. Een stompe hoek is groter dan 90° en kleiner dan 180°. Een gestrekte hoek is precies 180°.',
    ),
    steps: gs.map((g, i) => {
      const s = volgorde[i],
        n = `∠${namen[i]} = ${g}°`;
      return s === SCHERP
        ? `${n}: dat is kleiner dan 90°, dus een scherpe hoek.`
        : s === RECHT
          ? `${n}: dat is precies 90°, dus een rechte hoek.`
          : s === STOMP
            ? `${n}: dat ligt tussen 90° en 180°, dus een stompe hoek.`
            : `${n}: dat is precies 180°, dus een gestrekte hoek.`;
    }),
    traps: [
      {
        id: 'bijna-recht',
        f: (v) => gs.some((g, i) => g !== 90 && Math.abs(g - 90) <= 10 && fout(v, i, RECHT)),
        m: 'Alleen een hoek van precies 90° is een rechte hoek. Is een hoek iets kleiner, dan is hij scherp. Is hij iets groter, dan is hij stomp.',
      },
      {
        id: 'scherp-en-stomp-verwisseld',
        f: (v) =>
          gs.some(
            (g, i) =>
              (volgorde[i] === SCHERP && fout(v, i, STOMP)) ||
              (volgorde[i] === STOMP && fout(v, i, SCHERP)),
          ),
        m: 'Kleiner dan 90° is een scherpe hoek. Tussen 90° en 180° is een stompe hoek.',
      },
      {
        id: 'recht-en-gestrekt-verwisseld',
        f: (v) =>
          gs.some(
            (g, i) =>
              (volgorde[i] === RECHT && fout(v, i, GESTREKT)) ||
              (volgorde[i] === GESTREKT && fout(v, i, RECHT)),
          ),
        m: 'Een rechte hoek is 90° en een gestrekte hoek is 180°.',
      },
    ],
    v: () => gs.every((g, i) => soortControle(g) === fields[i].a),
  };
}

// Uitspraken over soorten hoeken. van: de soort van elke hoek waarmee je begint, uit: de hoek die je
// dan krijgt, en dan: wat er voor die hoek zou moeten gelden. waar zegt of de uitspraak altijd waar
// is, en tegen is dan een tegenvoorbeeld. v rekent het na voor veel hoeken van elke soort.
const IS = {
  [SCHERP]: (h) => h > 0 && h < 90,
  [RECHT]: (h) => h === 90,
  [STOMP]: (h) => h > 90 && h < 180,
  [GESTREKT]: (h) => h === 180,
};
const groterDanGestrekt = (h) => h > 180;
const UITSPRAKEN = [
  {
    t: 'Een derde deel van een stompe hoek is altijd een scherpe hoek.',
    van: [STOMP],
    uit: (x) => x / 3,
    dan: IS[SCHERP],
    waar: true,
    uitleg: [
      'Een stompe hoek is kleiner dan 180°.',
      'Een derde deel ervan is dan kleiner dan 180 : 3 = 60°: een scherpe hoek.',
    ],
  },
  {
    t: 'Twee keer een scherpe hoek is altijd groter dan een rechte hoek.',
    van: [SCHERP],
    uit: (x) => 2 * x,
    dan: (h) => h > 90,
    waar: false,
    tegen: [30],
    uitleg: [
      'Neem een scherpe hoek van 30°. Twee keer zo groot is 2 * 30 = 60°.',
      '60° is kleiner dan 90°: dat is kleiner dan een rechte hoek.',
    ],
  },
  {
    t: 'De helft van een scherpe hoek is altijd een scherpe hoek.',
    van: [SCHERP],
    uit: (x) => x / 2,
    dan: IS[SCHERP],
    waar: true,
    uitleg: [
      'Een scherpe hoek is kleiner dan 90°.',
      'De helft ervan is nog kleiner, dus ook kleiner dan 90°: een scherpe hoek.',
    ],
  },
  {
    t: 'Het dubbele van een stompe hoek is altijd groter dan een gestrekte hoek.',
    van: [STOMP],
    uit: (x) => 2 * x,
    dan: groterDanGestrekt,
    waar: true,
    uitleg: [
      'Een stompe hoek is groter dan 90°.',
      'Het dubbele is dan groter dan 2 * 90 = 180°: groter dan een gestrekte hoek.',
    ],
  },
  {
    t: 'Twee scherpe hoeken samen zijn altijd een stompe hoek.',
    van: [SCHERP, SCHERP],
    uit: (x, y) => x + y,
    dan: IS[STOMP],
    waar: false,
    tegen: [30, 40],
    uitleg: [
      'Neem scherpe hoeken van 30° en 40°. Samen is dat 30 + 40 = 70°.',
      '70° is kleiner dan 90°: dat is een scherpe hoek.',
    ],
  },
  {
    t: 'Twee scherpe hoeken samen zijn altijd kleiner dan een gestrekte hoek.',
    van: [SCHERP, SCHERP],
    uit: (x, y) => x + y,
    dan: (h) => h < 180,
    waar: true,
    uitleg: [
      'Elke scherpe hoek is kleiner dan 90°.',
      'Samen zijn ze dan kleiner dan 90 + 90 = 180°.',
    ],
  },
  {
    t: 'Een stompe hoek en een scherpe hoek samen zijn altijd een gestrekte hoek.',
    van: [STOMP, SCHERP],
    uit: (x, y) => x + y,
    dan: IS[GESTREKT],
    waar: false,
    tegen: [100, 30],
    uitleg: [
      'Neem een stompe hoek van 100° en een scherpe hoek van 30°. Samen is dat 100 + 30 = 130°.',
      'Dat is geen 180°, dus geen gestrekte hoek.',
    ],
  },
  {
    t: 'Een scherpe hoek en een rechte hoek samen zijn altijd een stompe hoek.',
    van: [SCHERP, RECHT],
    uit: (x, y) => x + y,
    dan: IS[STOMP],
    waar: true,
    uitleg: [
      'Een rechte hoek is 90°. Komt er een scherpe hoek bij, dan wordt het meer dan 90°.',
      'Een scherpe hoek is kleiner dan 90°, dus samen is het minder dan 90 + 90 = 180°.',
      'Tussen 90° en 180° is een stompe hoek.',
    ],
  },
  {
    t: 'Haal je een rechte hoek van een stompe hoek af, dan houd je altijd een scherpe hoek over.',
    van: [STOMP, RECHT],
    uit: (x, y) => x - y,
    dan: IS[SCHERP],
    waar: true,
    uitleg: [
      'Een stompe hoek ligt tussen 90° en 180°.',
      'Haal je er 90° af, dan houd je meer dan 0° en minder dan 90° over: een scherpe hoek.',
    ],
  },
  {
    t: 'Haal je een stompe hoek van een gestrekte hoek af, dan houd je altijd een scherpe hoek over.',
    van: [GESTREKT, STOMP],
    uit: (x, y) => x - y,
    dan: IS[SCHERP],
    waar: true,
    uitleg: [
      'Een stompe hoek is groter dan 90°. Dus 180° min een stompe hoek is kleiner dan 180 - 90 = 90°.',
      'Een stompe hoek is kleiner dan 180°, dus er blijft altijd iets over.',
      'Dus je houdt een scherpe hoek over.',
    ],
  },
  {
    t: 'Haal je een scherpe hoek van een gestrekte hoek af, dan houd je altijd een stompe hoek over.',
    van: [GESTREKT, SCHERP],
    uit: (x, y) => x - y,
    dan: IS[STOMP],
    waar: true,
    uitleg: [
      'Een scherpe hoek is kleiner dan 90°. Dus 180° min een scherpe hoek is groter dan 180 - 90 = 90°.',
      'Er gaat wel iets af, dus het is kleiner dan 180°.',
      'Tussen 90° en 180° is een stompe hoek.',
    ],
  },
  {
    t: 'Twee stompe hoeken samen zijn altijd groter dan een gestrekte hoek.',
    van: [STOMP, STOMP],
    uit: (x, y) => x + y,
    dan: groterDanGestrekt,
    waar: true,
    uitleg: ['Elke stompe hoek is groter dan 90°.', 'Samen zijn ze dan groter dan 90 + 90 = 180°.'],
  },
  {
    t: 'Drie keer een scherpe hoek is altijd een stompe hoek.',
    van: [SCHERP],
    uit: (x) => 3 * x,
    dan: IS[STOMP],
    waar: false,
    tegen: [20],
    uitleg: [
      'Neem een scherpe hoek van 20°. Drie keer zo groot is 3 * 20 = 60°.',
      '60° is kleiner dan 90°: dat is nog steeds een scherpe hoek.',
    ],
  },
  {
    t: 'De helft van een stompe hoek is altijd groter dan 45°.',
    van: [STOMP],
    uit: (x) => x / 2,
    dan: (h) => h > 45,
    waar: true,
    uitleg: [
      'Een stompe hoek is groter dan 90°.',
      'De helft ervan is dan groter dan 90 : 2 = 45°.',
    ],
  },
  {
    t: 'Het dubbele van een scherpe hoek is altijd kleiner dan een gestrekte hoek.',
    van: [SCHERP],
    uit: (x) => 2 * x,
    dan: (h) => h < 180,
    waar: true,
    uitleg: [
      'Een scherpe hoek is kleiner dan 90°.',
      'Het dubbele is dan kleiner dan 2 * 90 = 180°.',
    ],
  },
  {
    t: 'De helft van een stompe hoek is altijd een stompe hoek.',
    van: [STOMP],
    uit: (x) => x / 2,
    dan: IS[STOMP],
    waar: false,
    tegen: [120],
    uitleg: [
      'Neem een stompe hoek van 120°. De helft is 120 : 2 = 60°.',
      '60° is kleiner dan 90°: dat is een scherpe hoek.',
    ],
  },
  {
    t: 'Haal je een scherpe hoek van een stompe hoek af, dan houd je altijd een scherpe hoek over.',
    van: [STOMP, SCHERP],
    uit: (x, y) => x - y,
    dan: IS[SCHERP],
    waar: false,
    tegen: [150, 20],
    uitleg: [
      'Neem een stompe hoek van 150° en een scherpe hoek van 20°. Dan houd je 150 - 20 = 130° over.',
      '130° is groter dan 90°: dat is een stompe hoek.',
    ],
  },
  {
    t: 'Een scherpe hoek en een stompe hoek samen zijn altijd groter dan een rechte hoek.',
    van: [SCHERP, STOMP],
    uit: (x, y) => x + y,
    dan: (h) => h > 90,
    waar: true,
    uitleg: [
      'De stompe hoek alleen is al groter dan 90°.',
      'Komt er een scherpe hoek bij, dan wordt het nog groter.',
    ],
  },
  {
    t: 'Het dubbele van een rechte hoek is een gestrekte hoek.',
    van: [RECHT],
    uit: (x) => 2 * x,
    dan: IS[GESTREKT],
    waar: true,
    uitleg: ['Een rechte hoek is 90°. Het dubbele is 2 * 90 = 180°: een gestrekte hoek.'],
  },
  {
    t: 'De helft van een gestrekte hoek is een rechte hoek.',
    van: [GESTREKT],
    uit: (x) => x / 2,
    dan: IS[RECHT],
    waar: true,
    uitleg: ['Een gestrekte hoek is 180°. De helft is 180 : 2 = 90°: een rechte hoek.'],
  },
];
// Alle hoeken van een soort, voor de controle: om de halve graad. Een scherpe hoek is groter dan 0°.
const ALLE = {
  [SCHERP]: Array.from({ length: 179 }, (_, i) => (i + 1) / 2),
  [RECHT]: [90],
  [STOMP]: Array.from({ length: 179 }, (_, i) => 90 + (i + 1) / 2),
  [GESTREKT]: [180],
};
function altijd(u) {
  const [s1, s2] = u.van;
  return s2
    ? ALLE[s1].every((x) => ALLE[s2].every((y) => u.dan(u.uit(x, y))))
    : ALLE[s1].every((x) => u.dan(u.uit(x)));
}

function altijdWaar() {
  const u = pick(UITSPRAKEN),
    fields = [
      {
        sel: ['ja', 'nee'],
        a: u.waar ? 'ja' : 'nee',
        pre: 'Altijd waar?',
        label: 'Is de uitspraak altijd waar?',
      },
    ];
  return {
    q: T(`Is deze uitspraak altijd waar? "${u.t}"`),
    fields,
    rek: false,
    hint: T(
      'Probeer een paar hoeken van die soort: een kleine en een grote. Vind je één hoek waarvoor het niet klopt, dan is de uitspraak niet altijd waar.',
    ),
    steps: [
      ...u.uitleg,
      u.waar ? 'Dus de uitspraak is altijd waar.' : 'Dus de uitspraak is niet altijd waar.',
    ],
    traps: [
      u.waar
        ? {
            id: 'niet-altijd-zonder-tegenvoorbeeld',
            f: (v) => v[0] === 'nee',
            m: 'Kun je een hoek vinden waarvoor het niet klopt? Probeer de kleinste en de grootste hoek van die soort. Lukt het niet, dan is de uitspraak altijd waar.',
          }
        : {
            id: 'een-voorbeeld-is-genoeg',
            f: (v) => v[0] === 'ja',
            m: 'Het klopt voor sommige hoeken, maar niet voor allemaal. Probeer ook een hoek die heel klein of heel groot is voor zijn soort.',
          },
    ],
    // Reken de uitspraak na voor alle hoeken om de halve graad, en het tegenvoorbeeld apart.
    v: () =>
      (altijd(u) ? 'ja' : 'nee') === fields[0].a &&
      (u.waar || (u.tegen.every((x, i) => IS[u.van[i]](x)) && !u.dan(u.uit(...u.tegen)))),
  };
}

function helftOfDubbel() {
  const dubbel = coin(),
    k = pick(['K', 'L', 'P', 'Q']),
    stuk = ri(0, 3),
    g = dubbel
      ? [ri(10, 44), 45, ri(46, 89), 90][stuk]
      : [2 * ri(10, 44), 90, 2 * ri(46, 89), 180][stuk],
    h = dubbel ? 2 * g : g / 2,
    wat = dubbel ? 'twee keer zo groot' : 'half zo groot',
    fields = [
      {
        ...F(`${dubbel ? 'Twee keer zo groot' : 'Half zo groot'}:`, h, '°'),
        label: `Een hoek die ${wat} is, in graden`,
      },
      { ...soortVeld(soortVan(h), 'Dat is een', 'Wat voor hoek is dat?'), br: true },
    ];
  return {
    q: T(`∠${k} = ${g}°. Hoe groot is een hoek die ${wat} is als ∠${k}? Wat voor hoek is dat?`),
    fields,
    rek: false,
    hint: T(
      `${dubbel ? 'Doe het aantal graden keer 2' : 'Deel het aantal graden door 2'}. Kijk daarna of de nieuwe hoek kleiner is dan 90°, precies 90°, tussen 90° en 180°, of precies 180°.`,
    ),
    steps: [
      dubbel ? `2 * ${g} = ${h}°.` : `${g} : 2 = ${h}°.`,
      `${h}° is ${h < 90 ? 'kleiner dan 90°' : h === 90 ? 'precies 90°' : h < 180 ? 'groter dan 90° en kleiner dan 180°' : 'precies 180°'}. Dus het is een ${soortVan(h)}.`,
    ],
    traps: [
      {
        id: 'helft-en-dubbel-verwisseld',
        f: (v) => v[0] === (dubbel ? g / 2 : 2 * g),
        m: dubbel
          ? 'Je hebt gedeeld door 2. Twee keer zo groot betekent keer 2.'
          : 'Je hebt keer 2 gedaan. Half zo groot betekent delen door 2.',
      },
      ...(soortVan(g) !== soortVan(h)
        ? [
            {
              id: 'soort-van-de-eerste-hoek',
              f: (v) => v[1] === soortVan(g),
              m: `Dat is de soort van ∠${k} zelf. Gevraagd is de soort van de nieuwe hoek: die is ${h}°.`,
            },
          ]
        : []),
    ],
    v: () =>
      (dubbel ? fields[0].a / g === 2 : g / fields[0].a === 2) &&
      soortControle(fields[0].a) === fields[1].a,
  };
}
const s372redeneren = () => pick([soortBijGraden, altijdWaar, altijdWaar, helftOfDubbel])();

// ---------------------------------------------------------------------------------------------
// 373: draaien in graden.

// Wat draait, met hoe je het verderop noemt.
const DRAAIERS = [
  ['Een draaiplateau', 'het draaiplateau'],
  ['Een draaimolen', 'de draaimolen'],
  ['Het rad van een spel', 'het rad'],
  ['Een kraan op een bouwplaats', 'de kraan'],
  ['Een danser', 'de danser'],
  ['Een draaistoel', 'de stoel'],
];

function slagen() {
  const [wie, kort] = pick(DRAAIERS),
    soort = ri(0, 2),
    k = soort === 0 ? pick([2, 3, 5, 6, 7]) : soort === 1 ? ri(3, 5) : ri(1, 3),
    extra = pick(['kwartslag', 'halve slag']),
    // Het aantal kwartslagen.
    kw = soort === 0 ? k : soort === 1 ? 2 * k : 4 * k + (extra === 'kwartslag' ? 1 : 2),
    tekst =
      soort === 0
        ? `${k} kwartslagen`
        : soort === 1
          ? `${k} halve slagen`
          : `${k === 1 ? 'één keer' : `${k} keer`} helemaal rond en daarna nog een ${extra}`,
    fields = [{ ...F('Totaal:', 90 * kw, '°'), label: 'Aantal graden in totaal' }];
  return {
    q: T(`${wie} draait ${tekst}. Hoeveel graden draait ${kort} in totaal?`),
    fields,
    rek: 'simpel',
    hint: T('Een kwartslag is 90°, een halve slag is 180° en helemaal rond is 360°.'),
    steps:
      soort === 0
        ? [`Een kwartslag is 90°.`, `${k} * 90 = ${90 * kw}°.`]
        : soort === 1
          ? [`Een halve slag is 180°.`, `${k} * 180 = ${90 * kw}°.`]
          : [
              `Helemaal rond is 360°, dus ${k} keer rond is ${k} * 360 = ${360 * k}°.`,
              `Een ${extra} is ${extra === 'kwartslag' ? 90 : 180}°.`,
              `Samen ${360 * k} + ${extra === 'kwartslag' ? 90 : 180} = ${90 * kw}°.`,
            ],
    traps: [
      {
        id: 'kwartslag-en-halve-slag-verwisseld',
        f: (v) =>
          soort === 0
            ? v[0] === 180 * k
            : soort === 1
              ? v[0] === 90 * k
              : v[0] === 360 * k + (extra === 'kwartslag' ? 180 : 90),
        m: 'Een kwartslag is een kwart van een rondje: 90°. Een halve slag is 180°.',
      },
      ...(soort === 2
        ? [
            {
              id: 'rond-is-180',
              f: (v) => v[0] === 180 * k + (extra === 'kwartslag' ? 90 : 180),
              m: 'Helemaal rond is 360°, niet 180°.',
            },
          ]
        : []),
    ],
    // Reken in rondjes: kw kwartslagen is kw/4 rondje.
    v: () => fields[0].a * 4 === 360 * kw,
  };
}

function slagenTerug() {
  const [wie, kort] = pick(DRAAIERS),
    k = pick([2, 3, 5, 6, 7, 9, 10]),
    g = 90 * k,
    fields = [{ ...F('Aantal kwartslagen:', k), label: 'Aantal kwartslagen' }];
  return {
    q: T(`${wie} draait ${g}°. Hoeveel kwartslagen is dat?`),
    fields,
    rek: 'simpel',
    hint: T('Een kwartslag is 90°. Hoe vaak past 90 in het aantal graden?'),
    steps: ['Een kwartslag is 90°.', `${g} : 90 = ${k}. Dus ${kort} draait ${k} kwartslagen.`],
    traps: [
      {
        id: 'kwartslag-en-halve-slag-verwisseld',
        f: (v) => v[0] === g / 180,
        m: 'Je hebt gedeeld door 180. Dat geeft het aantal halve slagen. Een kwartslag is 90°.',
      },
      {
        id: 'rondjes-geteld',
        f: (v) => v[0] === g / 360,
        m: 'Dat is het aantal keer helemaal rond. Een kwartslag is 90°, dus in een rondje passen 4 kwartslagen.',
      },
    ],
    v: () => fields[0].a * 90 === g,
  };
}

// Breuken van een rondje waarbij een heel aantal graden uitkomt.
const NOEMERS = [3, 4, 5, 6, 8, 9, 10, 12];
function deelVanRondje() {
  const [wie, kort] = pick(DRAAIERS),
    n = pick(NOEMERS),
    t = pick(Array.from({ length: n - 1 }, (_, i) => i + 1).filter((x) => gcd(x, n) === 1)),
    g = (360 / n) * t,
    fields = [{ ...F('Aantal graden:', g, '°'), label: 'Aantal graden' }];
  return {
    q: T(`${wie} draait {${t}/${n}} deel van een rondje. Hoeveel graden draait ${kort}?`),
    fields,
    rek: 'simpel',
    hint: T(`Helemaal rond is 360°. Reken eerst uit hoeveel graden {1/${n}} deel is.`),
    steps:
      t === 1
        ? ['Helemaal rond is 360°.', `{1/${n}} deel is 360 : ${n} = ${g}°.`]
        : [
            'Helemaal rond is 360°.',
            `{1/${n}} deel is 360 : ${n} = ${360 / n}°.`,
            `{${t}/${n}} deel is ${t} * ${360 / n} = ${g}°.`,
          ],
    // Bij een teller 2 is de helft ook {1/n} deel: dan gaat teller-vergeten voor.
    traps: [
      ...(t > 1
        ? [
            {
              id: 'teller-vergeten',
              f: (v) => v[0] === 360 / n,
              m: `Dat is {1/${n}} deel. ${groot(kort)} draait er ${t} van.`,
            },
          ]
        : []),
      {
        id: 'rond-is-180',
        f: (v) => v[0] === g / 2,
        m: 'Helemaal rond is 360°, niet 180°.',
      },
    ],
    // Kruislings: g graden van 360 is t van n delen.
    v: () => fields[0].a * n === 360 * t,
  };
}

// Dingen met gelijk verdeelde delen rond een midden. zin(n) zegt wat het is, hoek is de hoek die
// je zoekt, lijnen zegt wat de lijnen in de figuur zijn, en verder(k) is een draai van k delen.
const VERDEELD = [
  {
    zin: (n) => `Het rad van een spel heeft ${n} even grote vakken.`,
    ns: [5, 6, 8, 9, 10, 12],
    delen: 'vakken',
    hoek: 'de hoek van één vak bij het midden',
    lijnen: 'de lijnen tussen de vakken',
    wie: 'het rad',
    verder: (k) => `Het rad draait ${k} vakken verder.`,
  },
  {
    zin: (n) =>
      `Een draaimolen heeft ${n} paardjes, die even ver uit elkaar staan. Vanuit het midden loopt naar elk paardje een stang.`,
    ns: [8, 9, 10, 12, 18, 20],
    delen: 'paardjes',
    hoek: 'de hoek tussen twee stangen naast elkaar',
    lijnen: 'de stangen',
    wie: 'de draaimolen',
    verder: (k) => `De draaimolen draait tot elk paardje ${k} plaatsen verder is.`,
  },
  {
    zin: (n) => `Een ventilator heeft ${n} bladen, die even ver uit elkaar staan.`,
    ns: [3, 4, 5, 6],
    delen: 'bladen',
    hoek: 'de hoek tussen twee bladen naast elkaar',
    lijnen: 'de bladen, als lijnen getekend',
    wie: 'de ventilator',
  },
  {
    zin: (n) => `Een draaideur heeft ${n} vleugels, die even ver uit elkaar staan.`,
    ns: [3, 4],
    delen: 'vleugels',
    hoek: 'de hoek tussen twee vleugels naast elkaar',
    lijnen: 'de vleugels, van boven gezien',
    wie: 'de draaideur',
  },
  {
    zin: (n) => `Het wiel van een kruiwagen heeft ${n} spaken, die even ver uit elkaar staan.`,
    ns: [6, 8, 10, 12, 18, 20, 24],
    delen: 'spaken',
    hoek: 'de hoek tussen twee spaken naast elkaar',
    lijnen: 'de spaken',
    wie: 'het wiel',
  },
];
// De figuur: n halve lijnen vanuit het midden M, met een boogje en x bij één hoek.
const spaken = (n, stand) =>
  puntMetLijnen({
    naam: 'M',
    halve: Array.from({ length: n }, (_, i) => stand + (360 * i) / n),
    nummers: false,
    hoeken: [{ t: 'x' }],
    desc: `${n} halve lijnen vanuit punt M, als de spaken van een wiel. Tussen twee halve lijnen naast elkaar staat een boogje met x.`,
  });

function verdeeld() {
  const o = pick(VERDEELD),
    n = pick(o.ns),
    p = 360 / n,
    // Met meer dan 12 lijnen wordt de figuur te druk.
    metFig = n <= 12,
    fields = [
      metFig
        ? { ...F('x =', p, '°'), label: 'Hoek x in graden' }
        : { ...F('De hoek is', p, '°'), label: 'De hoek in graden' },
    ];
  return {
    q: T(
      metFig
        ? `${o.zin(n)} In de figuur zie je ${o.lijnen}, vanuit het midden M. Hoe groot is hoek x?`
        : `${o.zin(n)} Hoe groot is ${o.hoek}?`,
    ),
    ...(metFig ? { fig: spaken(n, pick([0, 90, 360 / n / 2 + 90])) } : {}),
    fields,
    rek: 'simpel',
    hint: T(`Helemaal rond is 360°. De ${n} ${o.delen} verdelen dat in ${n} gelijke hoeken.`),
    steps: [
      `Helemaal rond is 360°. De ${n} ${o.delen} verdelen dat in ${n} gelijke hoeken.`,
      metFig ? `Dus x = 360 : ${n} = ${p}°.` : `De hoek is 360 : ${n} = ${p}°.`,
    ],
    traps: [
      {
        id: 'rond-is-180',
        f: (v) => v[0] === 180 / n,
        m: 'Helemaal rond is 360°, niet 180°.',
      },
      {
        id: 'keer-in-plaats-van-delen',
        f: (v) => v[0] === 360 * n,
        m: `Je hebt keer ${n} gedaan. De hoek van 360° wordt verdeeld in ${n} stukken: deel dus door ${n}.`,
      },
    ],
    v: () => fields[0].a * n === 360,
  };
}

function verdeeldVerder() {
  const o = pick(VERDEELD.filter((x) => x.verder)),
    n = pick(o.ns),
    k = ri(2, n - 1),
    p = 360 / n,
    fields = [{ ...F('Aantal graden:', k * p, '°'), label: 'Aantal graden' }];
  return {
    q: T(`${o.zin(n)} ${o.verder(k)} Hoeveel graden draait ${o.wie}?`),
    fields,
    rek: 'simpel',
    hint: T(`Reken eerst uit hoeveel graden ${o.wie} draait als het één plaats verder gaat.`),
    steps: [
      `Helemaal rond is 360°. Eén plaats verder is 360 : ${n} = ${p}°.`,
      `${k} plaatsen verder is ${k} * ${p} = ${k * p}°.`,
    ],
    traps: [
      {
        id: 'een-deel',
        f: (v) => v[0] === p,
        m: `Dat is één plaats verder. ${groot(o.wie)} draait ${k} plaatsen.`,
      },
      {
        id: 'rond-is-180',
        f: (v) => v[0] === (k * p) / 2,
        m: 'Helemaal rond is 360°, niet 180°.',
      },
    ],
    v: () => fields[0].a * n === 360 * k,
  };
}

function verdeeldTerug() {
  const o = pick(VERDEELD),
    n = pick(o.ns),
    p = 360 / n,
    fields = [{ ...F(`Aantal ${o.delen}:`, n), label: `Aantal ${o.delen}` }];
  return {
    q: T(
      `Bij ${o.wie} liggen alle ${o.delen} even ver uit elkaar. ${groot(o.hoek)} is ${p}°. Hoeveel ${o.delen} heeft ${o.wie}?`,
    ),
    fields,
    rek: 'simpel',
    hint: T(`Helemaal rond is 360°. Hoe vaak past ${p}° daarin?`),
    steps: ['Helemaal rond is 360°.', `360 : ${p} = ${n}. Dus ${o.wie} heeft ${n} ${o.delen}.`],
    traps: [
      {
        id: 'rond-is-180',
        f: (v) => v[0] === n / 2,
        m: 'Helemaal rond is 360°, niet 180°.',
      },
    ],
    v: () => fields[0].a * p === 360,
  };
}
const s373draaien = () =>
  pick([slagen, slagenTerug, deelVanRondje, verdeeld, verdeeld, verdeeldVerder, verdeeldTerug])();

// ---------------------------------------------------------------------------------------------
// 374: draaisnelheid.

// Wat steeds even snel ronddraait. Ts zijn de tijden voor één rondje, zo dat 360 erdoor deelbaar is.
const RONDDRAAIERS = [
  { wie: 'De radar op een schip', kort: 'de radar', min: false, Ts: [4, 5, 6, 8, 10, 12] },
  {
    wie: 'Een tuinsproeier',
    kort: 'de sproeier',
    min: false,
    Ts: [5, 6, 8, 9, 10, 12, 15, 20],
  },
  {
    wie: 'Een draaiplateau in een etalage',
    kort: 'het draaiplateau',
    min: false,
    Ts: [20, 24, 30, 36, 40, 45, 60],
  },
  {
    wie: 'Een draaimolen op de kermis',
    kort: 'de draaimolen',
    min: false,
    Ts: [12, 15, 18, 20, 24, 30],
  },
  {
    wie: 'Het restaurant boven in een toren',
    kort: 'het restaurant',
    min: true,
    Ts: [40, 45, 60, 72, 90, 120],
  },
  {
    wie: 'Een camera die een timelapse maakt',
    kort: 'de camera',
    min: true,
    Ts: [8, 10, 12, 15, 18, 20],
  },
];
const eenheid = (o) => (o.min ? 'minuten' : 'seconden');
const per = (o) => (o.min ? 'minuut' : 'seconde');

function naarGraden() {
  const o = pick(RONDDRAAIERS),
    T0 = pick(o.Ts),
    p = 360 / T0,
    // Soms langer dan één rondje: dan draait het in totaal meer dan 360°.
    t = coin() || T0 < 6 ? ri(T0 + 1, 3 * T0 - 1) : ri(2, T0 - 1),
    e = eenheid(o),
    fields = [
      { ...F(`Per ${per(o)}:`, p, '°'), label: `Aantal graden per ${per(o)}` },
      { ...F(`Na ${t} ${e}:`, p * t, '°'), label: `Aantal graden na ${t} ${e}`, br: true },
    ];
  return {
    q: T(
      `${o.wie} draait steeds even snel en is in ${T0} ${e} helemaal rond. Hoeveel graden draait ${o.kort} per ${per(o)}? Hoeveel graden heeft ${o.kort} na ${t} ${e} in totaal gedraaid?`,
    ),
    fields,
    rek: 'simpel',
    hint: T(
      `Helemaal rond is 360°. Deel dat door het aantal ${e} voor één rondje. Doe dat daarna keer ${t}.`,
    ),
    steps: [
      `Per ${per(o)}: 360 : ${T0} = ${p}°.`,
      `Na ${t} ${e}: ${t} * ${p} = ${p * t}°.`,
      ...(t > T0
        ? [
            `Dat is meer dan 360°: ${o.kort} is dan al ${p * t >= 720 ? 'meer dan een keer' : 'een keer'} helemaal rond geweest.`,
          ]
        : []),
    ],
    traps: [
      {
        id: 'keer-rond',
        f: (v) => v[1] === 360 * t,
        m: `Dat is ${t} keer helemaal rond. Maar ${o.kort} doet ${T0} ${e} over één rondje. Reken eerst uit hoeveel graden het per ${per(o)} is.`,
      },
      {
        id: 'keer-in-plaats-van-delen',
        f: (v) => v[0] === 360 * T0,
        m: `Je hebt keer ${T0} gedaan. De 360° wordt verdeeld over ${T0} ${e}: deel dus door ${T0}.`,
      },
      ...(t > T0 && (p * t) % 360 !== 0
        ? [
            {
              id: 'na-een-rondje-opnieuw',
              f: (v) => v[1] === (p * t) % 360,
              m: `Gevraagd is hoeveel graden ${o.kort} in totaal draait. Na een rondje tel je gewoon door, voorbij 360°.`,
            },
          ]
        : []),
    ],
    // Kruislings: p graden per eenheid geeft 360 in T0, en het antwoord in t.
    v: () => fields[0].a * T0 === 360 && fields[1].a * T0 === 360 * t,
  };
}

function naarTijd() {
  const o = pick(RONDDRAAIERS),
    T0 = pick(o.Ts),
    p = 360 / T0,
    t = ri(2, T0 - 1),
    g = p * t,
    e = eenheid(o),
    fields = [
      { ...F(`Per ${per(o)}:`, p, '°'), label: `Aantal graden per ${per(o)}` },
      { ...F('Tijd:', t, e), label: `Aantal ${e}`, br: true },
    ];
  return {
    q: T(
      `${o.wie} draait steeds even snel en is in ${T0} ${e} helemaal rond. Hoeveel graden draait ${o.kort} per ${per(o)}? Na hoeveel ${e} heeft ${o.kort} ${g}° gedraaid?`,
    ),
    fields,
    rek: 'simpel',
    hint: T(
      `Reken eerst uit hoeveel graden ${o.kort} per ${per(o)} draait. Hoe vaak past dat in ${g}°?`,
    ),
    steps: [`Per ${per(o)}: 360 : ${T0} = ${p}°.`, `${g} : ${p} = ${t}. Dus na ${t} ${e}.`],
    traps: [
      {
        id: 'keer-in-plaats-van-delen',
        f: (v) => v[1] === g * p,
        m: `Je hebt keer ${p} gedaan. Elke ${per(o)} komt er ${p}° bij. Hoe vaak past ${p} in ${g}? Deel dus.`,
      },
    ],
    // Kruislings: t van de T0 tijd is g van de 360°.
    v: () => fields[0].a * T0 === 360 && fields[1].a * 360 === g * T0,
  };
}

// De snelheid in graden per seconde is gegeven.
function snelheidGegeven() {
  const o = pick(RONDDRAAIERS.filter((x) => !x.min)),
    T0 = pick(o.Ts),
    p = 360 / T0,
    t = ri(2, T0 - 1),
    fields = [
      { ...F('Helemaal rond na', T0, 'seconden'), label: 'Aantal seconden voor één rondje' },
      { ...F(`Na ${t} seconden:`, p * t, '°'), label: `Aantal graden na ${t} seconden`, br: true },
    ];
  return {
    q: T(
      `${o.wie} draait steeds ${p}° per seconde. Na hoeveel seconden is ${o.kort} helemaal rond? Hoeveel graden heeft ${o.kort} na ${t} seconden gedraaid?`,
    ),
    fields,
    rek: 'simpel',
    hint: T(`Helemaal rond is 360°. Hoe vaak past ${p}° daarin?`),
    steps: [
      `Helemaal rond is 360°. 360 : ${p} = ${T0}, dus na ${T0} seconden.`,
      `Na ${t} seconden: ${t} * ${p} = ${p * t}°.`,
    ],
    traps: [
      {
        id: 'keer-in-plaats-van-delen',
        f: (v) => v[0] === 360 * p,
        m: `Je hebt keer ${p} gedaan. Hoe vaak past ${p} in 360? Deel dus.`,
      },
    ],
    // Kruislings: het rondje van 360° in T0 seconden, en t seconden.
    v: () => fields[0].a * p === 360 && fields[1].a * fields[0].a === 360 * t,
  };
}

// Een rondje in minuten, de snelheid per seconde.
const MINUTEN = [1, 1.5, 2, 3];
function minutenOmrekenen() {
  // Alleen wat ook echt zo langzaam draait: het draaiplateau en de draaimolen.
  const o = pick(RONDDRAAIERS.filter((x) => !x.min && x.Ts.some((T0) => T0 >= 30))),
    m = pick(MINUTEN),
    s = m * 60,
    p = 360 / s,
    fields = [
      { ...F('Eén rondje duurt', s, 'seconden'), label: 'Aantal seconden voor één rondje' },
      { ...F('Per seconde:', p, '°'), label: 'Aantal graden per seconde', br: true },
    ];
  return {
    q: T(
      `${o.wie} draait steeds even snel en is in ${d(m)} ${m === 1 ? 'minuut' : 'minuten'} helemaal rond. Hoeveel seconden duurt één rondje? Hoeveel graden draait ${o.kort} per seconde?`,
    ),
    fields,
    rek: 'simpel',
    hint: T(
      'Een minuut is 60 seconden. Reken eerst om naar seconden, en deel dan 360° door dat aantal.',
    ),
    steps: [
      m === 1 ? 'Een minuut is 60 seconden.' : `${d(m)} * 60 = ${s} seconden.`,
      `Per seconde: 360 : ${s} = ${p}°.`,
    ],
    traps: [
      {
        id: 'minuten-niet-omgerekend',
        f: (v) => v[1] === 360 / m,
        m: `Dat is het aantal graden per minuut. Gevraagd is per seconde: deel 360 door ${s} seconden.`,
      },
    ],
    v: () => fields[0].a === m * 60 && fields[1].a * fields[0].a === 360,
  };
}
const s374draaisnelheid = () =>
  pick([naarGraden, naarGraden, naarTijd, snelheidGegeven, minutenOmrekenen])();

// ---------------------------------------------------------------------------------------------
// De uitleg.

const VB_HOEK = losseHoek({
  graden: 125,
  stand: 0,
  benen: [4, 3],
  recht: false,
  desc: 'Een hoek met hoekpunt A en een boogje tussen de benen. Het ene been wijst vanuit A naar rechts, het andere tussen boven en linksboven. Het ene been is langer dan het andere.',
});
const VB_RAD = puntMetLijnen({
  naam: 'M',
  halve: [0, 45, 90, 135, 180, 225, 270, 315].map((g) => g + 22.5),
  nummers: false,
  desc: '8 halve lijnen vanuit punt M, als de lijnen tussen de vakken van een rad.',
});

export default {
  slug: 'soorten-hoeken-en-graden',
  title: 'Soorten hoeken en graden',
  intro:
    'Een hoek heeft een hoekpunt en twee benen. Hier leer je scherpe, rechte, stompe en gestrekte hoeken herkennen, en redeneer je over de soort van een hoek. Ook reken je met graden als iets draait: een kwartslag, een halve slag, helemaal rond, en hoe ver iets in een paar seconden draait.',
  description:
    'Soorten hoeken oefenen: scherpe, rechte, stompe en gestrekte hoek herkennen, kwartslag en halve slag in graden, en draaisnelheid. Gratis met uitleg.',
  videos: {},
  skills: [
    [371, 'Welke soort hoek is het?', s371soort],
    [372, 'Redeneren met soorten hoeken', s372redeneren],
    [373, 'Draaien in graden', s373draaien],
    [374, 'Draaisnelheid', s374draaisnelheid],
  ],
  learn: [
    {
      t: 'Een hoek',
      p: [
        'Twee halve lijnen die in hetzelfde punt beginnen, vormen een hoek. Dat punt is het hoekpunt. De twee halve lijnen zijn de benen van de hoek.',
        'Je noemt een hoek met de letter van het hoekpunt: ∠A. Staan er ook letters bij de benen, dan zet je de letter van het hoekpunt in het midden. ∠BAC is de hoek bij A tussen de benen naar B en naar C.',
        'Hoe lang je de benen tekent, maakt niet uit. Een hoek met lange benen is niet groter dan dezelfde hoek met korte benen.',
      ],
      ex: {
        q: T('Welke hoek is ∠PQR?'),
        steps: [
          'De middelste letter is het hoekpunt: Q.',
          'Het is de hoek bij Q tussen de benen naar P en naar R. ∠RQP is dezelfde hoek.',
        ],
      },
      watch: 'De letter van het hoekpunt staat in het midden. ∠PQR is een andere hoek dan ∠QPR.',
    },
    {
      t: 'Soorten hoeken',
      p: [
        'Bij een rechte hoek staan de benen loodrecht op elkaar, zoals bij de hoek van een blad papier. Een rechte hoek is 90°. In een figuur zet je er een rechtehoekteken bij.',
        'Een scherpe hoek is kleiner dan een rechte hoek, dus kleiner dan 90°. Een stompe hoek is groter dan 90° en kleiner dan 180°.',
        'Bij een gestrekte hoek liggen de benen in elkaars verlengde: samen vormen ze een rechte lijn. Een gestrekte hoek is 180°.',
      ],
      ex: {
        q: T('Wat voor hoek is ∠A?') + VB_HOEK,
        steps: [
          '∠A is groter dan een rechte hoek.',
          'De benen liggen niet in elkaars verlengde, dus ∠A is kleiner dan 180°.',
          'Dus ∠A is een stompe hoek.',
        ],
      },
      watch:
        'Twijfel je tussen scherp en stomp? Leg de hoek van je geodriehoek of van een blad papier tegen de hoek.',
    },
    {
      t: 'Is het altijd waar?',
      p: [
        'Een uitspraak over een soort hoek is alleen altijd waar als hij klopt voor elke hoek van die soort. Probeer daarom ook de kleinste en de grootste hoek die bij die soort kan.',
        'Vind je één hoek waarvoor de uitspraak niet klopt, dan is hij niet altijd waar. Zo’n hoek heet een tegenvoorbeeld.',
      ],
      ex: {
        q: T('Zijn twee scherpe hoeken samen altijd een stompe hoek?'),
        steps: [
          'Neem scherpe hoeken van 15° en 25°. Samen is dat 15 + 25 = 40°.',
          '40° is kleiner dan 90°: dat is een scherpe hoek.',
          'Dus het is niet altijd waar.',
        ],
      },
    },
    {
      t: 'Draaien in graden',
      p: [
        'Draai je helemaal rond, dan draai je 360°. Een halve slag is 180° en een kwartslag is 90°.',
        'Draai je een deel van een rondje, dan neem je dat deel van 360°. {1/3} deel van een rondje is 360 : 3 = 120°.',
        'Liggen de vakken van een rad of de spaken van een wiel even ver uit elkaar, dan deel je 360° door het aantal.',
      ],
      ex: {
        q:
          T(
            'Een rad heeft 8 even grote vakken. Het rad draait 3 vakken verder. Hoeveel graden is dat?',
          ) + VB_RAD,
        steps: ['Eén vak is 360 : 8 = 45°.', '3 vakken verder is 3 * 45 = 135°.'],
      },
      watch: 'Helemaal rond is 360°, niet 180°.',
    },
    {
      t: 'Draaisnelheid',
      p: [
        'Draait iets steeds even snel rond, reken dan eerst uit hoeveel graden het per seconde draait: deel 360° door het aantal seconden voor één rondje.',
        'Met de graden per seconde reken je verder. Keer het aantal seconden geeft de graden. De graden gedeeld door de graden per seconde geeft de tijd.',
        'Staat de tijd in minuten, reken die dan eerst om naar seconden: een minuut is 60 seconden.',
      ],
      ex: {
        q: T('Een radar is in 12 seconden helemaal rond. Hoeveel graden draait hij in 5 seconden?'),
        steps: ['Per seconde: 360 : 12 = 30°.', 'In 5 seconden: 5 * 30 = 150°.'],
      },
      watch:
        'Draait iets langer dan één rondje, dan tel je gewoon door: na twee rondjes is het 720°.',
    },
  ],
};
