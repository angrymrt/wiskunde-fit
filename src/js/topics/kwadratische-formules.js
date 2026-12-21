// Onderwerp: Kwadratische formules (#438). Een formule met een kwadraat, zoals y = 2x² + 1, y = −x² + 5
// of y = (x − 3)²: invullen, ook met een negatief getal, een tabel invullen, terugrekenen welke x bij
// een y hoort, stippenfiguren en een formule in een verhaal. De grafiek, de parabool, staat in Parabolen
// tekenen en aflezen. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
import { ri, nz, pick, coin, near, until, d } from '../math.js';
import { F, H } from './shared.js';
import { T, dt } from '../typeset.js';
import {
  reken,
  regelsKloppen,
  valkuilen,
  waarde,
  formule,
  invulDelen,
  invul,
  narekenen,
  gewoon,
  foutenY,
  samen,
  terugRegels,
} from '../kwadraatrekenen.js';

// ---------------------------------------------------------------------------------------------------
// Formules, fouten en meldingen. Een formule is { a, p, c } voor y = a(x − p)² + c, zie
// kwadraatrekenen.js.

// De letters: soms x en y, soms andere letters, zoals in het boek.
const LETTERS = [
  ['x', 'y'],
  ['x', 'y'],
  ['t', 'h'],
  ['n', 'A'],
  ['p', 'K'],
];
// De vormen uit het boek. alles is y = a(x − p)² + c, die later in het boek komt.
const VORMEN = {
  kwPlus: () => ({ a: 1, p: 0, c: nz(-20, 20) }),
  keer: () => ({ a: pick([2, 3, 4, 5, -2, -3, 0.5]), p: 0, c: 0 }),
  keerPlus: () => ({ a: pick([2, 3, 4, -2, -3, 0.5, -0.5]), p: 0, c: nz(-15, 15) }),
  minPlus: () => ({ a: -1, p: 0, c: nz(-15, 15) }),
  haakje: () => ({ a: 1, p: nz(-6, 6), c: 0 }),
  alles: () => ({ a: pick([2, 3, -2, -1]), p: nz(-4, 4), c: nz(-9, 9) }),
};

// De fouten bij het invullen (foutenY) en hun meldingen staan in kwadraatrekenen.js, want Parabolen
// tekenen en aflezen gebruikt ze ook.
function hintY({ a, p }, x, xn) {
  let h = `Vul ${xn} = ${d(x)} in.`;
  if (p) h += ' Reken eerst uit wat tussen de haakjes staat, en kwadrateer dan de uitkomst.';
  else if (x < 0) h += ` Zet ${d(x)} tussen haakjes: (${d(x)})^2.`;
  if (a === -1) h += ` De min voor het kwadraat hoort niet bij het kwadraat.`;
  else if (a !== 1) h += ' Het kwadraat gaat voor keer: reken eerst het kwadraat uit.';
  return T(h);
}

// ---------------------------------------------------------------------------------------------------
// 405 Invullen in een kwadratische formule, ook een negatief getal en 0.

function s405invullen() {
  const vorm = pick(Object.keys(VORMEN));
  const [f, x] = until(
    () => [VORMEN[vorm](), coin() ? -ri(1, 6) : ri(0, 6)],
    // Bij (x − p)² niet x = p, want dan is er niets te kwadrateren.
    ([f, x]) => Math.abs(waarde(f, x)) <= 150 && (!f.p || x !== f.p),
  );
  const [xn, yn] = pick(LETTERS),
    y = waarde(f, x);
  return {
    q: T(`Gegeven is de formule ${formule(f, xn, yn)}. Bereken ${yn} voor ${xn} = ${d(x)}.`),
    fields: [F(`${yn} =`, y)],
    hint: hintY(f, x, xn),
    steps: [invul(f, x, xn, yn)],
    traps: valkuilen([y], foutenY(f, x)),
    // De tekst van de formule met x ingevuld, en elke stap van de uitwerking, met de ontleder reken.
    v: () => near(narekenen(f, x, xn), y, 1e-9) && regelsKloppen([invulDelen(f, x).join(' = ')], y),
  };
}

// ---------------------------------------------------------------------------------------------------
// 406 Een tabel invullen, met x van −3 tot en met 3 zoals in het boek.

const XS = [-3, -2, -1, 0, 1, 2, 3];
function s406tabel() {
  const vorm = pick(['kwPlus', 'keer', 'keerPlus', 'minPlus', 'haakje']);
  const [f, open] = until(
    () => [VORMEN[vorm](), [ri(0, 6), ri(0, 6), ri(0, 6)].sort((p, q) => p - q)],
    // Drie verschillende vakken, waarvan minstens één bij een negatieve x en één bij een positieve.
    ([f, open]) =>
      new Set(open).size === 3 &&
      open[0] < 3 &&
      open[2] > 3 &&
      XS.every((x) => Math.abs(waarde(f, x)) <= 150),
  );
  const [xn, yn] = pick(LETTERS),
    ys = XS.map((x) => waarde(f, x)),
    gx = open.map((k) => XS[k]),
    goed = gx.map((x) => waarde(f, x)),
    rij = (vul) => [
      [xn, ...XS.map(d)],
      [yn, ...XS.map((x, k) => (vul || !open.includes(k) ? d(ys[k]) : '…'))],
    ];
  return {
    q:
      T(`Gegeven is de formule ${formule(f, xn, yn)}. Vul de tabel verder in.`) +
      dt(rij(false), 'Tabel bij de formule'),
    fields: gx.map((x, k) => F(`${xn} = ${d(x)} geeft ${yn} =`, goed[k])),
    hint: T(
      f.p
        ? 'Vul het getal uit de bovenste rij in. Reken eerst uit wat tussen de haakjes staat, en kwadrateer dan de uitkomst.'
        : `Vul het getal uit de bovenste rij in. Een negatief getal zet je tussen haakjes. ${xn} = 3 en ${xn} = -3 geven hetzelfde kwadraat, dus ook dezelfde ${yn}.`,
    ),
    steps: [...gx.map((x) => invul(f, x, xn, yn)), H(dt(rij(true), 'Ingevulde tabel'))],
    traps: valkuilen(goed, samen(gx.flatMap((x, k) => foutenY(f, x, k)))),
    v: () => gx.every((x, k) => near(narekenen(f, x, xn), goed[k], 1e-9)),
  };
}

// ---------------------------------------------------------------------------------------------------
// 407 Terugrekenen: welke twee waarden van x horen bij een gegeven y?

function s407terug() {
  const vorm = pick(['kwPlus', 'keer', 'keerPlus', 'minPlus', 'haakje']);
  const [f, r] = until(
    () => [VORMEN[vorm](), ri(1, 9)],
    // Bij a = 0,5 een even r, zodat Y een heel getal is.
    ([f, r]) => Number.isInteger(f.a * r * r) && Math.abs(f.a * r * r + f.c) <= 150,
  );
  const [xn, yn] = pick(LETTERS),
    { p } = f,
    Y = waarde(f, p + r),
    { rijen, S } = terugRegels(f, Y, xn),
    [lo, hi] = [p - r, p + r],
    twee = (v) => v.slice(0, 2),
    goedIn = (v, x) => twee(v).some((w) => near(w, x)),
    fout = (x) => !near(x, lo) && !near(x, hi),
    rijen2 = p
      ? [
          `${xn} ${p > 0 ? '-' : '+'} ${Math.abs(p)} = ${r} of ${xn} ${p > 0 ? '-' : '+'} ${Math.abs(p)} = -${r}, want ${r}^2 = ${S} en (-${r})^2 = ${S}`,
          `${xn} = ${hi} of ${xn} = ${lo}`,
        ]
      : [`${xn} = ${r} of ${xn} = -${r}, want ${r}^2 = ${S} en (-${r})^2 = ${S}`],
    traps = [
      {
        id: 'negatief-vergeten',
        f: (v) => goedIn(v, lo) !== goedIn(v, hi),
        m: `Er zijn twee getallen met ${S} als kwadraat: ${r} en −${r}. Er is dus nog een tweede waarde van ${xn}.`,
      },
      fout(S) &&
        S !== r && {
          id: 'wortel-vergeten',
          f: (v) => goedIn(v, S),
          m: `${S} is wat in het kwadraat staat. Zoek nu de getallen die in het kwadraat ${S} geven.`,
        },
      p &&
        fout(-hi) && {
          id: 'gespiegeld-om-nul',
          f: (v) => goedIn(v, -hi) || (fout(-lo) && goedIn(v, -lo)),
          m: gewoon(
            `Wat tussen de haakjes staat is ${r} of -${r}. Reken bij allebei terug naar ${xn}.`,
          ),
        },
      p &&
        fout(r) &&
        fout(-r) && {
          id: 'haakjes-vergeten',
          f: (v) => goedIn(v, r) || goedIn(v, -r),
          m: gewoon(
            `${r} en -${r} is wat tussen de haakjes staat. Reken nog terug naar ${xn}: ${xn} ${p > 0 ? '-' : '+'} ${Math.abs(p)} = ${r} geeft ${xn} = ${hi}.`,
          ),
        },
    ].filter(Boolean);
  return {
    q: T(
      `Gegeven is de formule ${formule(f, xn, yn)}. Bij welke waarden van ${xn} is ${yn} = ${d(Y)}? Er zijn twee antwoorden.`,
    ),
    fields: [
      { ...F(`${xn} =`, lo), grp: 'x', label: 'Het eerste antwoord' },
      { ...F(`of ${xn} =`, hi), grp: 'x', label: 'Het tweede antwoord' },
    ],
    hint: T(
      `Reken terug tot je weet wat het kwadraat is. Een getal en het negatieve getal ervan hebben hetzelfde kwadraat: 4^2 = 16 en (-4)^2 = 16. Er zijn dus twee antwoorden.`,
    ),
    steps: [...rijen, ...rijen2],
    traps,
    // Vul beide antwoorden in de formule in: dat moet Y geven. En S is echt een kwadraat.
    v: () =>
      lo !== hi &&
      [lo, hi].every((x) => near(narekenen(f, x, xn), Y, 1e-9)) &&
      near(reken(`${r}^2`), S, 1e-9),
  };
}

// ---------------------------------------------------------------------------------------------------
// 408 Stippenfiguren: figuur n is een vierkant van n bij n stippen, met een rij stippen erboven of
// zonder een paar hoeken. Het aantal is n² plus of min een vast getal.

const STAP = 13;
function stippenFig(ns, k, plus) {
  const fig = (n) => {
    const pts = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) pts.push([c, r]);
    const hoeken = [
        [0, 0],
        [n - 1, 0],
        [n - 1, n - 1],
      ],
      weg = plus ? [] : hoeken.slice(0, k);
    return [
      ...(plus ? Array.from({ length: k }, (_, c) => [c, -1.5]) : []),
      ...pts.filter(([c, r]) => !weg.some(([x, y]) => x === c && y === r)),
    ];
  };
  // De figuren staan naast elkaar, met de onderste rij op dezelfde hoogte en de naam eronder.
  const breed = ns.map((n) => (Math.max(n, plus ? k : 0) - 1) * STAP),
    bodem = 12 + (Math.max(...ns) - 1 + (plus ? 1.5 : 0)) * STAP,
    W = breed.reduce((s, b) => s + b + 56, 4),
    H = bodem + 30;
  let o = '',
    x0 = 30;
  ns.forEach((n, i) => {
    for (const [c, r] of fig(n))
      o += `<circle class="dot" cx="${x0 + c * STAP}" cy="${bodem - (n - 1 - r) * STAP}" r="3.6"/>`;
    o += `<text text-anchor="middle" x="${x0 + breed[i] / 2}" y="${H - 6}">Figuur ${n}</text>`;
    x0 += breed[i] + 56;
  });
  const stip = (n) => `${n} ${n === 1 ? 'stip' : 'stippen'}`,
    hoekT = [
      'de stip in de hoek linksboven',
      'de stippen in de hoeken linksboven en rechtsboven',
      'de stippen in de hoeken linksboven, rechtsboven en rechtsonder',
    ][k - 1],
    rest = plus ? `met een rij van ${stip(k)} erboven` : `zonder ${hoekT}`,
    desc = `Drie stippenfiguren. ${ns.map((n) => `Figuur ${n} is een vierkant van ${n} bij ${stip(n)}, ${rest}.`).join(' ')}`;
  return `<svg class="fig" role="img" aria-label="${desc}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${o}</svg>`;
}

function s408stippen() {
  const plus = coin(),
    k = plus ? ri(1, 5) : ri(1, 3),
    s = plus ? '+' : '-',
    om = plus ? '-' : '+',
    ns = plus ? [1, 2, 3] : [2, 3, 4],
    aantal = (n) => (plus ? n * n + k : n * n - k),
    opties = [`n^2 ${s} ${k}`, `2n ${s} ${k}`, `(n ${s} ${k})^2`, `n^2 ${om} ${k}`].map(
      (t) => `aantal = ${gewoon(t)}`,
    ),
    // De foute formules als functie, in dezelfde volgorde als de opties.
    fouteF = [
      (n) => 2 * n + (plus ? k : -k),
      (n) => (plus ? n + k : n - k) ** 2,
      (n) => (plus ? n * n - k : n * n + k),
    ],
    heen = coin(),
    N = ri(8, 25),
    M = ri(6, 20),
    A = aantal(M),
    sel = {
      sel: [...opties].sort(),
      a: opties[0],
      pre: 'De formule is',
      label: 'De formule',
    };
  const ids = ['kwadraat-keer-twee', 'te-veel-in-kwadraat', 'teken-omgedraaid'],
    meld = [
      'Een kwadraat is een getal keer zichzelf. In figuur n staat een vierkant van n bij n stippen: dat zijn n · n = n² stippen, en niet 2n.',
      `Alleen het nummer van de figuur staat in het kwadraat: het vierkant is n bij n stippen. De ${k} ${plus ? 'stippen erboven tel je er daarna bij op' : 'hoeken trek je er daarna af'}.`,
      `Kijk of er stippen bij komen of af gaan. ${plus ? `Er staan ${k} stippen boven het vierkant: die tel je erbij op.` : `Er ${k === 1 ? 'ontbreekt 1 stip' : `ontbreken ${k} stippen`} in de hoeken: die trek je eraf.`}`,
    ];
  const deel2 = heen
    ? {
        vraag: `Hoeveel stippen heeft figuur ${N}?`,
        veld: F(`Figuur ${N} heeft`, aantal(N), 'stippen'),
        fout: [...fouteF.map((g) => g(N)), N * N],
        rijen: [`aantal = ${N}^2 ${s} ${k} = ${N * N} ${s} ${k} = ${aantal(N)}`],
      }
    : {
        vraag: `Welke figuur heeft ${A} stippen?`,
        veld: F('Dat is figuur', M),
        fout: [null, null, null, A + (plus ? -k : k)],
        rijen: [
          `n^2 ${s} ${k} = ${A}`,
          `n^2 = ${A} ${om} ${k} = ${M * M}`,
          `n = ${M}, want ${M}^2 = ${M * M}. Een nummer van een figuur is niet negatief.`,
        ],
      };
  return {
    q:
      T(
        `Hieronder zie je de eerste figuren van een rij stippenfiguren. n is het nummer van de figuur. Welke formule hoort bij het aantal stippen? ${deel2.vraag}`,
      ) + `<div class="figbox">${stippenFig(ns, k, plus)}</div>`,
    fields: [sel, { ...deel2.veld, br: true }],
    hint: T(
      `Figuur n heeft een vierkant van n bij n stippen: dat zijn n^2 stippen. Kijk hoeveel stippen er ${plus ? 'bij komen' : 'af gaan'}.${heen ? '' : ' Reken daarna terug: welk getal geeft in het kwadraat het aantal stippen van het vierkant?'}`,
    ),
    steps: [
      `In figuur n staat een vierkant van n bij n stippen: dat zijn n^2 stippen. ${plus ? `Er staan steeds ${k} stippen boven.` : `Er ${k === 1 ? 'ontbreekt steeds 1 stip' : `ontbreken steeds ${k} stippen`}.`}`,
      `Dus aantal = n^2 ${s} ${k}. Controle: ${ns.map((n) => `figuur ${n} heeft ${n}^2 ${s} ${k} = ${aantal(n)} stippen`).join(', ')}.`,
      ...deel2.rijen,
    ],
    traps: valkuilen(
      [opties[0], deel2.veld.a],
      [
        ...ids.map((id, i) => ({
          id,
          kies: [0, opties[i + 1]],
          w: deel2.fout[i] == null ? [] : [[1, deel2.fout[i]]],
          m: meld[i],
        })),
        heen
          ? {
              id: 'vast-getal-vergeten',
              w: [[1, deel2.fout[3]]],
              m: `Je hebt alleen het vierkant geteld. ${plus ? `Tel de ${k} stippen erboven er nog bij op.` : `Trek de ontbrekende stippen er nog af.`}`,
            }
          : {
              id: 'wortel-vergeten',
              w: [[1, deel2.fout[3]]],
              m: gewoon(
                `Je hebt het aantal stippen in het vierkant gevonden: n^2 = ${M * M}. Welk getal geeft in het kwadraat ${M * M}?`,
              ),
            },
      ],
    ),
    // Tel de stippen in de figuur zelf: elke figuur heeft het aantal van de goede formule, en elke foute
    // formule past bij minstens één figuur niet. Het antwoord van het tweede deel rekent terug of vooruit.
    v: () => {
      const svg = stippenFig(ns, k, plus).split('<text');
      const geteld = ns.map((n, i) => (svg[i].match(/<circle/g) || []).length);
      return (
        ns.every((n, i) => geteld[i] === aantal(n)) &&
        fouteF.every((g) => ns.some((n, i) => g(n) !== geteld[i])) &&
        (heen ? reken(`${N}^2 ${s} ${k}`) === aantal(N) : Math.sqrt(plus ? A - k : A + k) === M)
      );
    },
  };
}

// ---------------------------------------------------------------------------------------------------
// 409 Een formule in een eigen verhaal: invullen met een antwoordzin, meer of minder dan een getal, en
// terugrekenen. In een verhaal is de letter vaak een tijd of een lengte, en die is niet negatief.

const VERHALEN = [
  {
    t: 'Joris laat een knikker van een lange, schuine plank rollen.',
    xn: 't',
    yn: 's',
    wat: 's de afstand in cm die de knikker heeft afgelegd, en t de tijd in seconden',
    ye: 'cm',
    a: [5, 8, 12, 15, 20],
    c: [0],
    xs: [2, 3, 4, 5, 6, 7, 8],
    zin: (x, y) => `Na ${x} seconden heeft de knikker ${y} cm afgelegd.`,
    groot: 'afstand',
  },
  {
    t: 'Esra glijdt met een slee van een besneeuwde helling.',
    xn: 't',
    yn: 'd',
    wat: 'd de afstand in meter vanaf het begin van de helling, en t de tijd in seconden',
    ye: 'meter',
    a: [0.5, 1.5, 2, 2.5],
    c: [0],
    xs: [2, 4, 6, 8, 10],
    zin: (x, y) => `Na ${x} seconden is Esra ${y} meter van het begin van de helling.`,
    groot: 'afstand',
  },
  {
    t: 'Een hovenier legt vierkante terrassen. De prijs hangt af van de zijde van het terras.',
    xn: 'z',
    yn: 'K',
    wat: 'K de prijs in euro, en z de zijde van het terras in meter',
    ye: 'euro',
    a: [25, 30, 35, 40],
    c: [150, 200, 250, 300],
    xs: [2, 3, 4, 5, 6, 7, 8, 9],
    zin: (x, y) => `Een terras van ${x} bij ${x} meter kost ${y} euro.`,
    groot: 'prijs',
  },
  {
    t: 'Mila vult een vierkante zandbak met een laag zand van 1 dm dik.',
    xn: 'z',
    yn: 'L',
    wat: 'L het aantal liter zand, en z de zijde van de zandbak in dm',
    ye: 'liter',
    a: [1],
    c: [0],
    xs: [6, 8, 9, 11, 12, 14, 15, 16, 18],
    zin: (x, y) => `Voor een zandbak met een zijde van ${x} dm is ${y} liter zand nodig.`,
    groot: 'hoeveelheid zand',
  },
  {
    t: 'Inge knipt uit een vierkant stuk karton van 30 bij 30 cm een vierkant gat van z bij z cm.',
    xn: 'z',
    yn: 'R',
    wat: 'R de oppervlakte in cm^2 van het karton dat overblijft, en z de zijde van het gat in cm',
    ye: 'cm^2',
    a: [-1],
    c: [900],
    xs: [4, 6, 8, 10, 12, 15, 18, 20, 24],
    zin: (x, y) => `Bij een gat van ${x} bij ${x} cm blijft er ${y} cm^2 karton over.`,
    groot: 'oppervlakte',
  },
];

function s409verhaal() {
  const V = pick(VERHALEN),
    f = { a: pick(V.a), p: 0, c: pick(V.c) },
    x = pick(V.xs),
    y = waarde(f, x),
    soort = pick(['waarde', 'vergelijk', 'terug']),
    { xn, yn } = V,
    intro = `${V.t} Er geldt de formule ${formule(f, xn, yn)}. Hierin is ${V.wat}.`;
  if (soort === 'terug') {
    const { rijen, S } = terugRegels(f, y, xn);
    return {
      q: T(`${intro} Bij welke waarde van ${xn} is ${yn} = ${d(y)}?`),
      fields: [F(`${xn} =`, x)],
      hint: T(
        `Reken terug tot je weet wat ${xn}^2 is. Welk getal geeft in het kwadraat dat getal? In dit verhaal is ${xn} niet negatief.`,
      ),
      steps: [
        ...rijen,
        `${xn} = ${x}, want ${x}^2 = ${S}. ${xn} = -${x} kan niet, want ${xn} is hier niet negatief.`,
        V.zin(x, d(y)),
      ],
      traps: valkuilen(
        [x],
        [
          {
            id: 'negatief-antwoord',
            w: [[0, -x]],
            m: `In dit verhaal is ${xn} niet negatief. Kies het positieve getal.`,
          },
          {
            id: 'wortel-vergeten',
            w: [[0, S]],
            m: gewoon(`${xn}^2 = ${S}. Zoek nu het getal dat in het kwadraat ${S} geeft.`),
          },
          {
            id: 'wortel-gedeeld-door-twee',
            w: [[0, S / 2]],
            m: 'Een kwadraat is een getal keer zichzelf, niet keer 2. Zoek het getal dat keer zichzelf het kwadraat geeft.',
          },
        ],
      ),
      v: () => near(narekenen(f, x, xn), y, 1e-9) && x > 0,
    };
  }
  const regel = invul(f, x, xn, yn);
  if (soort === 'waarde')
    return {
      q: T(`${intro} Bereken ${yn} voor ${xn} = ${x}.`),
      fields: [F(`${yn} =`, y, V.ye)],
      hint: hintY(f, x, xn),
      steps: [regel, V.zin(x, d(y))],
      traps: valkuilen([y], foutenY(f, x)),
      v: () => near(narekenen(f, x, xn), y, 1e-9),
    };
  // Een ronde grens in de buurt van y, die er niet gelijk aan is.
  const stap = y >= 1000 ? 100 : y >= 100 ? 10 : 1,
    D = Math.round(y / stap) * stap + (coin() ? stap : -stap),
    meer = y > D,
    keuze = meer ? 'meer' : 'minder',
    fouten = foutenY(f, x).map((e) => ({ ...e, w: e.w.map(([, w]) => [1, Math.abs(w - D)]) }));
  return {
    q: T(
      `${intro} Is de ${V.groot} bij ${xn} = ${x} meer of minder dan ${D} ${V.ye}? Hoeveel scheelt het?`,
    ),
    fields: [
      {
        sel: ['meer', 'minder'],
        a: keuze,
        pre: 'Het is',
        post: `dan ${D} ${V.ye}`,
        label: 'Meer of minder',
      },
      { ...F('Het scheelt', Math.abs(y - D), V.ye), br: true },
    ],
    hint: T(`Bereken eerst ${yn} voor ${xn} = ${x}. Vergelijk dat met ${D}.`),
    steps: [
      regel,
      V.zin(x, d(y)),
      `${d(y)} is ${keuze} dan ${D}. Het scheelt ${meer ? `${d(y)} - ${D}` : `${D} - ${d(y)}`} = ${d(Math.abs(y - D))} ${V.ye}.`,
    ],
    traps: valkuilen(
      [keuze, Math.abs(y - D)],
      [
        ...fouten,
        {
          id: 'waarde-in-plaats-van-verschil',
          w: [[1, y]],
          m: `Dit is ${yn} zelf. Het verschil met ${D} is wat het scheelt.`,
        },
      ],
    ),
    v: () => near(narekenen(f, x, xn) - D, meer ? Math.abs(y - D) : -Math.abs(y - D), 1e-9),
  };
}

export default {
  slug: 'kwadratische-formules',
  title: 'Kwadratische formules',
  intro:
    'In een kwadratische formule staat de letter in het kwadraat, zoals y = 2x² + 1. Hier vul je getallen in zo’n formule in, ook negatieve, maak je een tabel, reken je terug welke x bij een y hoort en gebruik je de formule bij stippenfiguren en in een verhaal.',
  description:
    'Kwadratische formules oefenen: invullen met negatieve getallen, tabel invullen, terugrekenen, stippenfiguren en formules in een verhaal. Gratis met uitleg.',
  videos: {},
  // Zonder x² en √ op de Rekenhulp: het kwadraat uitrekenen is hier de stof.
  rek: 'simpel',
  skills: [
    [405, 'Invullen in een kwadratische formule', s405invullen],
    [406, 'Een tabel invullen', s406tabel],
    [407, 'Welke x hoort bij deze y?', s407terug],
    [408, 'Stippenfiguren', s408stippen],
    [409, 'Een kwadratische formule in een verhaal', s409verhaal],
  ],
  learn: [
    {
      t: 'Invullen in een formule met een kwadraat',
      p: [
        'In een kwadratische formule staat de letter in het kwadraat, zoals y = 2x^2 + 1, y = -x^2 + 5 of y = (x - 3)^2.',
        'Je vult een getal in zoals bij elke formule. Gebruik de rekenvolgorde: eerst binnen de haakjes, dan het kwadraat, dan keer en delen, en dan plus en min. Een negatief getal zet je tussen haakjes.',
      ],
      ex: {
        q: T('Bereken y voor x = -3 bij de formule y = 2x^2 + 1.'),
        steps: ['x = -3 geeft y = 2 * (-3)^2 + 1 = 2 * 9 + 1 = 18 + 1 = 19'],
      },
      ex2: {
        q: T('Bereken y voor x = 1 bij de formule y = (x - 4)^2.'),
        steps: ['x = 1 geeft y = (1 - 4)^2 = (-3)^2 = 9'],
      },
      watch:
        'Bij -x^2 hoort de min niet bij het kwadraat: x = 4 geeft y = -4^2 = -16. En bij 2x^2 hoort het kwadraat alleen bij x: eerst x^2, dan keer 2.',
    },
    {
      t: 'Een tabel invullen',
      p: [
        'Bij een tabel vul je elke x uit de bovenste rij in. Een getal en het negatieve getal ervan hebben hetzelfde kwadraat. Bij y = x^2 + 2 hoort bij x = 3 en x = -3 dus dezelfde y.',
      ],
      ex: {
        q: T('Vul de tabel in bij y = -x^2 + 4.'),
        steps: [
          H(
            dt(
              [
                ['x', '-3', '-2', '-1', '0', '1', '2', '3'],
                ['y', '-5', '0', '3', '4', '3', '0', '-5'],
              ],
              'Voorbeeld van een tabel',
            ),
          ),
        ],
      },
    },
    {
      t: 'Welke x hoort bij een y?',
      p: [
        'Reken terug tot je weet wat het kwadraat is. Daarna zoek je de getallen met dat kwadraat. Dat zijn er twee: 6^2 = 36 en (-6)^2 = 36.',
      ],
      ex: {
        q: T('Bij welke waarden van x is y = 29 bij y = x^2 - 7?'),
        steps: [
          'x^2 - 7 = 29',
          'x^2 = 29 + 7 = 36',
          'x = 6 of x = -6, want 6^2 = 36 en (-6)^2 = 36',
        ],
      },
      ex2: {
        q: T('Bij welke waarden van x is y = 25 bij y = (x + 1)^2?'),
        steps: [
          '(x + 1)^2 = 25',
          'x + 1 = 5 of x + 1 = -5, want 5^2 = 25 en (-5)^2 = 25',
          'x = 4 of x = -6',
        ],
      },
      watch: 'Vergeet het negatieve getal niet: er zijn twee antwoorden.',
    },
    {
      t: 'Stippenfiguren',
      p: [
        'Bij een rij stippenfiguren zoek je een formule voor het aantal stippen. n is het nummer van de figuur. Is figuur n een vierkant van n bij n stippen, dan zijn dat n^2 stippen. Komen er steeds 2 stippen bij, dan is de formule aantal = n^2 + 2.',
        'Welke figuur heeft 66 stippen? Dan is n^2 + 2 = 66, dus n^2 = 64 en n = 8. Een nummer van een figuur is niet negatief.',
      ],
    },
    {
      t: 'Een formule in een verhaal',
      p: [
        'In een verhaal staat bij de formule wat de letters betekenen. Vul in, en schrijf het antwoord in een zin met de eenheid erbij.',
        'Is de letter een tijd of een lengte, dan is die niet negatief. Bij terugrekenen hoort er dan maar één antwoord bij.',
      ],
      ex: {
        q: T(
          'Een steen rolt van een helling. Voor de afstand s in meter na t seconden geldt s = 3t^2. Bereken s voor t = 4.',
        ),
        steps: [
          't = 4 geeft s = 3 * 4^2 = 3 * 16 = 48',
          'Na 4 seconden heeft de steen 48 meter afgelegd.',
        ],
      },
    },
  ],
};
