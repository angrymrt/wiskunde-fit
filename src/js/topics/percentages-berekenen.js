// Onderwerp: Percentages berekenen. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
// Hoeveel procent een deel is van het geheel, een deel van een deel, het percentage dat niet geldt en
// percentages uit een tabel of een diagram. Zoals in de methode: {deel/geheel} × 100%, × en :,
// getallen met een komma en ≈ bij een afgeronde uitkomst. Procenten rond je af op één decimaal,
// geldbedragen op centen en aantallen op gehelen. Een procent van een getal staat in Procentuele
// verandering (105); de vragen hier sluiten daarop aan.
import { ri, pick, coin, shuffle, near, rd, isNice, d, until } from '../math.js';
import { F, RF, needRound, euro, group, miss, trap } from './shared.js';
import { T, tabel } from '../typeset.js';
import { chart } from '../figures.js';

// Een getal met een komma, en vanaf 10 000 een spatie per drie cijfers.
const g = (x) => group(d(x));
// Geld: op centen, of zonder komma als het een heel bedrag is.
const eu = (x) => group(euro(rd(x, 2)));
// Een percentage zoals in het boek: afgerond op één decimaal, ook als dat een 0 is (≈ 5,0%).
// Een percentage dat precies uitkomt, zoals 25%, krijgt geen decimaal erbij.
const pc = (x) => (isNice(x, 1) ? d(x) : rd(x, 1).toFixed(1).replace('.', ','));
const eq = (x) => `${isNice(x, 1) ? '=' : '≈'} ${pc(x)}`;
const ong = (x) => (isNice(x, 1) ? '' : 'ongeveer ');
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
// De zin bij een vraag over geld die je moet afronden.
const centen = (fs) => (fs.some((f) => f.round != null) ? ' Rond af op centen.' : '');
const ROUND_PCT = ' Rond de percentages af op 1 decimaal.';

// Afronden op 1 decimaal: een fout percentage mag de leerling ook zelf hebben afgerond.
const PCT = [0.05, 0.05];

const KEER_100 =
  'Je hebt het deel als kommagetal berekend. Vermenigvuldig nog met 100% om er een percentage van te maken.';
const OMGEDRAAID = 'Deel het deel door het geheel, dus het kleinste getal door het grootste.';
const GEHELEN =
  'Je hebt afgerond op gehelen. Een percentage rond je af op één decimaal, dus met één cijfer achter de komma.';
const REKENHULP =
  'Op de Rekenhulp tik je deel : geheel × 100. De Rekenhulp rondt niet af: dat doe je zelf.';

// De valkuilen bij een percentage {deel/geheel} × 100%. fs is een lijst van [veld, deel, geheel]:
// dezelfde fout in een ander veld is dezelfde valkuil.
function pctTraps(fs) {
  const P = ([, x, t]) => (x / t) * 100;
  return [
    trap('keer-100-vergeten', KEER_100, ...fs.map((f) => miss(f[0], [f[1] / f[2]], P(f), ...PCT))),
    trap(
      'deling-omgedraaid',
      OMGEDRAAID,
      ...fs.map((f) => miss(f[0], [(f[2] / f[1]) * 100, f[2] / f[1]], P(f), ...PCT)),
    ),
    // Op gehelen afgerond, zoals 25 bij 24,76. Ligt dat dicht bij het goede antwoord, dan zegt de
    // valkuil verkeerd-afgerond uit answers.js het al.
    trap('op-gehelen-afgerond', GEHELEN, ...fs.map((f) => miss(f[0], [rd(P(f), 0)], P(f), 0, 0.1))),
  ];
}

// ---------- 278 Hoeveel procent van het totaal ----------

// Eigen verhalen met een deel x van een geheel t. say is het eind van de antwoordzin.
const VERHALEN = [
  {
    t: [24, 33],
    q: (t, x) => `Een klas heeft ${t} leerlingen. Daarvan hebben er ${x} een huisdier.`,
    ask: 'Hoeveel procent van de leerlingen heeft een huisdier?',
    say: 'van de leerlingen heeft een huisdier',
  },
  {
    t: [180, 950],
    q: (t, x) =>
      `Een sportschool heeft ${t} leden. Daarvan sporten er ${x} minstens twee keer per week.`,
    ask: 'Hoeveel procent van de leden sport minstens twee keer per week?',
    say: 'van de leden sport minstens twee keer per week',
  },
  {
    t: [120, 480],
    q: (t, x) => `Een bioscoopzaal heeft ${t} stoelen. Bij een voorstelling zijn er ${x} bezet.`,
    ask: 'Hoeveel procent van de stoelen is bezet?',
    say: 'van de stoelen is bezet',
  },
  {
    t: [400, 2400],
    q: (t, x) =>
      `Een webwinkel verstuurde in een week ${g(t)} pakketten. Daarvan werden er ${g(x)} teruggestuurd.`,
    ask: 'Hoeveel procent van de pakketten werd teruggestuurd?',
    say: 'van de pakketten werd teruggestuurd',
  },
  {
    t: [150, 600],
    q: (t, x) => `Een boomkwekerij plant ${t} jonge bomen. Na een jaar groeien er nog ${x} goed.`,
    ask: 'Hoeveel procent van de bomen groeit na een jaar nog goed?',
    say: 'van de bomen groeit na een jaar nog goed',
  },
  {
    t: [80, 300],
    q: (t, x) =>
      `Een kraam op de markt had op zaterdag ${t} klanten. Van hen betaalden er ${x} met hun telefoon.`,
    ask: 'Hoeveel procent van de klanten betaalde met de telefoon?',
    say: 'van de klanten betaalde met de telefoon',
  },
];
function verhaal() {
  const c = pick(VERHALEN);
  const [t, x] = until(
    () => {
      const t = ri(c.t[0], c.t[1]);
      return [t, ri(Math.ceil(t * 0.04), Math.floor(t * 0.9))];
    },
    ([t, x]) => (x / t) * 100 >= 3 && !isNice((x / t) * 100, 0),
  );
  const p = (x / t) * 100,
    fields = [RF('Dat is', p, 1, '%')];
  return {
    q: T(`${c.q(t, x)} ${c.ask}${needRound(fields)}`),
    fields,
    hint: `Deel het deel door het geheel en vermenigvuldig met 100%. ${REKENHULP}`,
    steps: [`{${g(x)}/${g(t)}} × 100% ${eq(p)}%`, `Dus ${ong(p)}${pc(p)}% ${c.say}.`],
    traps: pctTraps([[0, x, t]]),
    v: () => near((p / 100) * t, x, 1e-6),
  };
}

// Eigen verhalen met een deel en een deel dat het hele geheel is.
const HEEL = [
  {
    t: [30, 60],
    q: (t, x) =>
      `Bij een toets kun je ${t} punten halen. Mila haalt ${x} punten en Daan haalt alle ${t} punten. Hoeveel procent van de punten haalt Mila? En hoeveel procent haalt Daan?`,
    pre: ['Mila:', 'Daan:'],
  },
  {
    t: [120, 400],
    q: (t, x) =>
      `Een parkeergarage heeft ${t} plekken. Om 9 uur zijn er ${x} bezet. Om 12 uur zijn alle ${t} plekken bezet. Hoeveel procent van de plekken is om 9 uur bezet? En om 12 uur?`,
    pre: ['Om 9 uur:', 'Om 12 uur:'],
  },
  {
    t: [150, 500],
    q: (t, x) =>
      `Een theaterzaal heeft ${t} stoelen. Bij de middagvoorstelling zijn er ${x} bezet. Bij de avondvoorstelling zijn alle stoelen bezet. Hoeveel procent van de stoelen is bezet bij de middagvoorstelling? En bij de avondvoorstelling?`,
    pre: ["'s Middags:", "'s Avonds:"],
  },
];
function heel() {
  const c = pick(HEEL);
  const [t, x] = until(
    () => {
      const t = ri(c.t[0], c.t[1]);
      return [t, ri(Math.ceil(t * 0.3), t - 2)];
    },
    ([t, x]) => !isNice((x / t) * 100, 0),
  );
  const p = (x / t) * 100,
    fields = [RF(c.pre[0], p, 1, '%'), { ...F(c.pre[1], 100, '%'), br: true }];
  return {
    q: T(`${c.q(t, x)}${needRound(fields)}`),
    fields,
    hint: `Deel het deel door het geheel en vermenigvuldig met 100%. ${REKENHULP}`,
    steps: [
      `${c.pre[0]} {${x}/${t}} × 100% ${eq(p)}%`,
      `${c.pre[1]} {${t}/${t}} × 100% = 100%`,
      'Is het deel het hele geheel, dan is het altijd 100%.',
    ],
    traps: pctTraps([
      [0, x, t],
      [1, t, t],
    ]),
    v: () => near((p / 100) * t, x, 1e-6) && near((t / t) * 100, 100),
  };
}

// Een procent van een getal tegenover hoeveel procent een getal is: 26% van 105 is een aantal, en
// 26 van 105 is een percentage.
function tegenover() {
  const [p, b] = until(
    () => [ri(12, 88), ri(110, 480)],
    ([p, b]) => !isNice((p / b) * 100, 0) && Math.abs((p * b) / 100 - (p / b) * 100) > 1,
  );
  const a1 = rd((p * b) / 100, 6),
    pct = (p / b) * 100,
    fields = [F(`${p}% van ${b} =`, a1), { ...RF(`${p} van ${b} is`, pct, 1, '%'), br: true }],
    round = fields[1].round != null ? ' Rond het percentage af op 1 decimaal.' : '';
  return {
    q: T(`Bereken ${p}% van ${b}. Bereken ook hoeveel procent ${p} van ${b} is.${round}`),
    fields,
    hint: T(
      `Een {{procent|procent}} van een getal is een aantal: schrijf het procent als kommagetal en vermenigvuldig. Hoeveel procent een getal is van een ander getal, is een percentage: deel en vermenigvuldig met 100%.`,
    ),
    steps: [
      `${p}% van ${b} is ${d(p / 100)} × ${b} = ${d(a1)}. Dat is een aantal.`,
      `{${p}/${b}} × 100% ${eq(pct)}%. Dat is een percentage.`,
    ],
    traps: [
      trap(
        'procent-van-en-deel-van-verward',
        `${p}% van ${b} is een aantal: ${d(p / 100)} × ${b}. Hoeveel procent ${p} van ${b} is, is een percentage: ${p} : ${b} × 100%.`,
        miss(0, [pct, rd(pct, 1)], a1, 0.05),
        miss(1, [a1], pct, ...PCT),
      ),
      trap(
        'komma-verschoven',
        `Let op de komma. ${p}% is ${d(p / 100)} als kommagetal, want je deelt het procent door 100.`,
        miss(0, [a1 * 10, a1 / 10, a1 * 100], a1, 1e-6),
      ),
      ...pctTraps([[1, p, b]]),
    ].filter(Boolean),
    // Andersom: het aantal terug naar het procent, en het percentage terug naar het deel.
    v: () => near((a1 / b) * 100, p, 1e-6) && near((pct * b) / 100, p, 1e-6),
  };
}
function s278procent() {
  const k = ri(0, 5);
  const q = k < 3 ? verhaal() : k < 4 ? heel() : tegenover();
  return { ...q, traps: q.traps.filter(Boolean) };
}

// ---------- 279 Een deel van een deel ----------

// Eigen verhalen: van een geheel van N is p1% een groep (mid), en van die groep is p2% het deel dat
// je zoekt. kop staat voor de eerste stap, all is het hele geheel in woorden.
const DEEL_VAN_DEEL = [
  {
    N: [40, 120],
    k: 10,
    q: (N, p1, p2) =>
      `Aan een enquête over sport deden ${g(N)} jongeren mee. Van hen koos ${p1}% het antwoord "overig". Van de groep "overig" koos ${p2}% voor dansen.`,
    kop: 'Groep "overig"',
    mid: 'de groep "overig"',
    all: 'alle jongeren',
    askN: 'Hoeveel jongeren kozen voor dansen?',
    askP: 'Hoeveel procent van alle jongeren koos voor dansen?',
    unit: 'jongeren',
  },
  {
    N: [30, 140],
    k: 10,
    q: (N, p1, p2) =>
      `Een school heeft ${g(N)} leerlingen. Van de leerlingen komt ${p1}% met de fiets. Van de fietsers rijdt ${p2}% op een elektrische fiets.`,
    kop: 'Fietsers',
    mid: 'de fietsers',
    all: 'alle leerlingen',
    askN: 'Hoeveel leerlingen rijden op een elektrische fiets naar school?',
    askP: 'Hoeveel procent van alle leerlingen rijdt op een elektrische fiets naar school?',
    unit: 'leerlingen',
  },
  {
    N: [60, 900],
    k: 10,
    q: (N, p1, p2) =>
      `Een festival had ${g(N)} bezoekers. Van de bezoekers kwam ${p1}% met het openbaar vervoer. Van die groep kwam ${p2}% met de bus en de rest met de trein.`,
    kop: 'Openbaar vervoer',
    mid: 'de bezoekers met het openbaar vervoer',
    all: 'alle bezoekers',
    askN: 'Hoeveel bezoekers kwamen met de bus?',
    askP: 'Hoeveel procent van alle bezoekers kwam met de bus?',
    unit: 'bezoekers',
  },
  {
    N: [20, 90],
    k: 100,
    q: (N, p1, p2) =>
      `Een fruitteler plukte ${g(N)} kg appels. Daarvan was ${p1}% te klein om te verkopen. Van de te kleine appels ging ${p2}% naar een sapfabriek.`,
    kop: 'Te klein',
    mid: 'de te kleine appels',
    all: 'alle appels',
    askN: 'Hoeveel kg appels ging naar de sapfabriek?',
    askP: 'Hoeveel procent van alle appels ging naar de sapfabriek?',
    unit: 'kg',
  },
];
const P1 = [8, 12, 15, 16, 24, 25, 30, 35, 40, 45, 60];
const P2 = [15, 20, 21, 25, 30, 35, 40, 45, 55, 60, 75];
function s279deelVanDeel() {
  const c = pick(DEEL_VAN_DEEL),
    vraagAantal = ri(0, 9) < 6;
  const [N, p1, p2, mid, x] = until(
    () => {
      const N = ri(c.N[0], c.N[1]) * c.k,
        p1 = pick(P1),
        p2 = pick(P2),
        mid = rd((N * p1) / 100, 6);
      return [N, p1, p2, mid, rd((mid * p2) / 100, 6)];
    },
    ([, p1, p2, mid, x]) => p1 !== p2 && Number.isInteger(mid) && Number.isInteger(x) && x >= 3,
  );
  const eerste = `${c.kop}: ${p1}% van ${g(N)} is ${d(p1 / 100)} × ${g(N)} = ${g(mid)}`,
    tweede = `${p2}% van ${g(mid)} is ${d(p2 / 100)} × ${g(mid)} = ${g(x)}`;
  if (vraagAantal) {
    return {
      q: T(`${c.q(N, p1, p2)} ${c.askN}`),
      fields: [F('Dat is', x, c.unit)],
      hint: `Bereken eerst hoe groot ${c.mid} is. Neem daarna ${p2}% van die groep, en niet van ${c.all}.`,
      steps: [eerste, tweede, `Dat is ${g(x)} ${c.unit}.`],
      traps: [
        trap(
          'procent-van-het-geheel',
          `Je hebt ${p2}% van ${c.all} genomen. Maar de ${p2}% gaat over ${c.mid}. Bereken eerst hoe groot die groep is.`,
          miss(0, [(N * p2) / 100], x, 0.5),
        ),
        trap('stap-vergeten', `Dit is ${c.mid}. Neem daar nog ${p2}% van.`, miss(0, [mid], x, 0)),
        trap(
          'komma-verschoven',
          `Let op de komma. ${p2}% is ${d(p2 / 100)} als kommagetal, want je deelt het procent door 100.`,
          miss(0, [x * 10, x / 10, x * 100], x, 0.5),
        ),
      ].filter(Boolean),
      // Andersom: welk procent is x van de groep, en de groep van het geheel?
      v: () => near((x / mid) * 100, p2, 1e-6) && near((mid / N) * 100, p1, 1e-6),
    };
  }
  const ans = rd((p1 * p2) / 100, 6),
    fields = [RF('Dat is', ans, 1, '%')];
  return {
    q: T(`${c.q(N, p1, p2)} ${c.askP}${needRound(fields)}`),
    fields,
    hint: `Neem ${p2}% van ${p1}%: schrijf ${p2}% als kommagetal en vermenigvuldig. Of reken eerst de aantallen uit en deel door het geheel.`,
    steps: [
      `${p2}% van ${p1}% is ${d(p2 / 100)} × ${p1}% = ${d(ans)}%${isNice(ans, 1) ? '' : ` ≈ ${pc(ans)}%`}`,
      `Met de aantallen: ${p1}% van ${g(N)} is ${g(mid)}, en ${p2}% daarvan is ${g(x)}.`,
      `{${g(x)}/${g(N)}} × 100% ${eq(ans)}%`,
    ],
    traps: [
      trap(
        'procent-van-het-deel',
        `${p2}% is het percentage van ${c.mid}, niet van ${c.all}. Neem ${p2}% van ${p1}%: ${d(p2 / 100)} × ${p1}%.`,
        miss(0, [p2], ans, ...PCT),
      ),
      trap(
        'alleen-de-eerste-groep',
        `${p1}% is het percentage van ${c.mid}. Daarvan hoort maar ${p2}% bij de vraag.`,
        miss(0, [p1], ans, ...PCT),
      ),
      trap(
        'komma-verschoven',
        `Let op de komma. Schrijf ${p2}% als kommagetal: ${d(p2 / 100)}. Vermenigvuldig dat met ${p1}%.`,
        miss(0, [p1 * p2, (p1 * p2) / 10], ans, ...PCT),
      ),
    ].filter(Boolean),
    // Met de aantallen: x van de N.
    v: () => near((x / N) * 100, ans, 1e-6),
  };
}

// ---------- 280 Het percentage dat niet geldt ----------

// Eigen verdelingen: de percentages van n groepen staan in de vraag, de rest vraag je.
const VERDELING = [
  {
    n: 3,
    q: (ps) =>
      `Van de leerlingen van een school komt ${ps[0]}% met de fiets, ${ps[1]}% met de bus en ${ps[2]}% lopend. De rest wordt met de auto gebracht.`,
    ask: 'Hoeveel procent van de leerlingen wordt met de auto gebracht?',
    pre: 'Met de auto:',
  },
  {
    n: 4,
    q: (ps) =>
      `Een gezin geeft ${ps[0]}% van het inkomen uit aan wonen, ${ps[1]}% aan boodschappen, ${ps[2]}% aan vervoer en ${ps[3]}% aan kleding. De rest spaart het gezin.`,
    ask: 'Hoeveel procent van het inkomen spaart het gezin?',
    pre: 'Sparen:',
  },
  {
    n: 3,
    q: (ps) =>
      `Bij de verkiezing van de leerlingenraad kreeg lijst 1 ${ps[0]}% van de stemmen, lijst 2 ${ps[1]}% en lijst 3 ${ps[2]}%. Lijst 4 kreeg de rest.`,
    ask: 'Hoeveel procent van de stemmen kreeg lijst 4?',
    pre: 'Lijst 4:',
  },
  {
    n: 3,
    q: (ps) =>
      `Bij een enquête over vrije tijd koos ${ps[0]}% van de jongeren sport, ${ps[1]}% gamen en ${ps[2]}% muziek. De rest koos iets anders.`,
    ask: 'Hoeveel procent van de jongeren koos iets anders?',
    pre: 'Iets anders:',
  },
];
function verdeling() {
  const c = pick(VERDELING);
  const [ps, S, rest] = until(
    () => {
      const ps = Array.from({ length: c.n }, () => ri(6, 34) + pick([0, 0, 0.5]));
      const S = rd(sum(ps), 6);
      return [ps, S, rd(100 - S, 6)];
    },
    ([ps, S, rest]) => rest >= 5 && rest <= 40 && !ps.some((p) => near(rest + p, S, 1e-6)),
  );
  const shown = ps.map(d);
  return {
    q: T(`${c.q(shown)} ${c.ask}`),
    fields: [F(c.pre, rest, '%')],
    hint: 'Alle groepen samen zijn 100%. Tel de percentages op die je weet, en haal de som van 100% af.',
    steps: [`samen: ${shown.join('% + ')}% = ${d(S)}%`, `de rest: 100% - ${d(S)}% = ${d(rest)}%`],
    traps: [
      trap(
        'rest-niet-berekend',
        'Dit is het percentage van de groepen die genoemd zijn. Alles samen is 100%: haal dit van 100% af.',
        miss(0, [S], rest, 0),
      ),
      trap(
        'groep-vergeten',
        'Tel eerst alle groepen op die genoemd zijn. Haal die som van 100% af.',
        miss(
          0,
          ps.map((p) => rest + p),
          rest,
          0,
        ),
      ),
    ].filter(Boolean),
    // In tienden van een procent: alle groepen en de rest samen zijn precies 1000 tienden.
    v: () => sum(ps.map((p) => Math.round(p * 10))) + Math.round(rest * 10) === 1000,
  };
}

// Eigen verhalen: van een geheel N geldt iets voor p%, en je zoekt het aantal voor wie het niet geldt.
const REST_AANTAL = [
  {
    N: () => ri(30, 120) * 10,
    q: (N, p) => `Een school heeft ${g(N)} leerlingen. Van de leerlingen komt ${p}% met de fiets.`,
    ask: 'Hoeveel leerlingen komen niet met de fiets?',
    kop: 'Niet met de fiets',
    unit: 'leerlingen',
    wel: 'leerlingen die met de fiets komen',
  },
  {
    N: () => ri(20, 90) * 10,
    q: (N, p) => `Bij een loterij zijn ${g(N)} loten verkocht. Van de loten wint ${p}% een prijs.`,
    ask: 'Hoeveel loten winnen niets?',
    kop: 'Geen prijs',
    unit: 'loten',
    wel: 'loten met een prijs',
  },
  {
    N: () => ri(12, 60) * 5,
    q: (N, p) => `Een camping heeft ${N} plekken. In mei is ${p}% van de plekken bezet.`,
    ask: 'Hoeveel plekken zijn in mei vrij?',
    kop: 'Vrij',
    unit: 'plekken',
    wel: 'plekken die bezet zijn',
  },
  {
    N: () => ri(30, 95) * 10 + pick([0, 5]),
    money: true,
    q: (N, p) =>
      `Je verdient met een vakantiebaan ${eu(N)} euro. Je spaart ${p}% en de rest geef je uit.`,
    ask: 'Hoeveel euro geef je uit?',
    kop: 'Uitgeven',
    unit: 'euro',
    wel: 'het geld dat je spaart',
  },
];
const REST_P = [12, 15, 18, 24, 26, 35, 38, 42, 45, 64, 72, 85];
function restAantal() {
  const c = pick(REST_AANTAL);
  const [N, p, ans] = until(
    () => {
      const N = c.N(),
        p = pick(REST_P);
      return [N, p, rd((N * (100 - p)) / 100, 6)];
    },
    ([, , ans]) => (c.money ? true : Number.isInteger(ans)),
  );
  const q = 100 - p,
    show = c.money ? eu : g,
    tol = c.money ? 0.005 : 0.5,
    fields = [c.money ? RF('Je geeft uit', ans, 2, 'euro') : F('Dat zijn', ans, c.unit)];
  return {
    q: T(`${c.q(N, p)} ${c.ask}${centen(fields)}`),
    fields,
    hint: 'Alles samen is 100%. Bereken eerst het percentage dat niet geldt: 100% min het percentage dat wel geldt. Neem dat percentage van het geheel.',
    steps: [
      `${c.kop}: 100% - ${p}% = ${q}%`,
      `${q}% van ${show(N)} is ${d(q / 100)} × ${show(N)} ${isNice(ans, 2) ? '=' : '≈'} ${show(ans)}`,
      c.money ? `Je geeft ${eu(ans)} euro uit.` : `Dat zijn ${g(ans)} ${c.unit}.`,
    ],
    traps: [
      trap(
        'deel-en-rest-verwisseld',
        `Dit zijn de ${c.wel}. De vraag gaat over de rest: neem 100% - ${p}% = ${q}%, of haal dit van het geheel af.`,
        miss(0, [(N * p) / 100], ans, tol),
      ),
      trap(
        'procent-als-aantal',
        `Dit is het percentage. Reken nog uit hoeveel ${q}% van ${show(N)} is.`,
        miss(0, [q], ans, 0),
      ),
    ].filter(Boolean),
    // Het deel waarvoor het wel geldt en de rest zijn samen het geheel.
    v: () => near(ans + (N * p) / 100, N, 1e-6),
  };
}

// Eigen verhalen: van een geheel t geldt iets voor x, en je zoekt het percentage van de rest.
const REST_PCT = [
  {
    t: [180, 950],
    q: (t, x) =>
      `Voor een voorstelling in een theater zijn ${t} kaartjes verkocht. Daarvan zijn er ${x} online gekocht.`,
    ask: 'Hoeveel procent van de kaartjes is niet online gekocht?',
    kop: 'Niet online',
  },
  {
    t: [24, 33],
    q: (t, x) => `In een klas van ${t} leerlingen hebben er ${x} een broer of zus.`,
    ask: 'Hoeveel procent van de leerlingen heeft geen broer of zus?',
    kop: 'Geen broer of zus',
  },
  {
    t: [40, 160],
    q: (t, x) =>
      `Een fietsenmaker controleerde ${t} fietsen. Bij ${x} fietsen deed het licht het niet.`,
    ask: 'Hoeveel procent van de fietsen had goed licht?',
    kop: 'Goed licht',
  },
];
function restPct() {
  const c = pick(REST_PCT);
  const [t, x] = until(
    () => {
      const t = ri(c.t[0], c.t[1]);
      return [t, ri(Math.ceil(t * 0.08), Math.floor(t * 0.85))];
    },
    ([t, x]) => {
      const px = (x / t) * 100,
        p = ((t - x) / t) * 100;
      // Wie eerst het deel afrondt en dat van 100% afhaalt, komt op hetzelfde uit.
      return !isNice(p, 0) && near(100 - rd(px, 1), rd(p, 1), 1e-9);
    },
  );
  const r = t - x,
    p = (r / t) * 100,
    fields = [RF('Dat is', p, 1, '%')];
  return {
    q: T(`${c.q(t, x)} ${c.ask}${needRound(fields)}`),
    fields,
    hint: `Reken eerst uit hoeveel er over zijn: het geheel min het deel. Deel dat door het geheel en vermenigvuldig met 100%. ${REKENHULP}`,
    steps: [
      `${c.kop}: ${t} - ${x} = ${r}`,
      `{${r}/${t}} × 100% ${eq(p)}%`,
      `Of: {${x}/${t}} × 100% ${eq((x / t) * 100)}%, en 100% - ${pc((x / t) * 100)}% = ${pc(p)}%.`,
    ],
    traps: [
      trap(
        'deel-en-rest-verwisseld',
        'Dit is het percentage van het deel dat in het verhaal staat. De vraag gaat over de rest. Haal het van 100% af, of reken eerst uit hoeveel er over zijn.',
        miss(0, [(x / t) * 100], p, ...PCT),
      ),
      ...pctTraps([[0, r, t]]),
    ].filter(Boolean),
    // Het deel en de rest zijn samen 100%.
    v: () => near(p + (x / t) * 100, 100, 1e-9),
  };
}
function s280rest() {
  const k = ri(0, 2);
  return k === 0 ? verdeling() : k === 1 ? restAantal() : restPct();
}

// ---------- 281 Percentages uit een tabel ----------

// Eigen tabellen met aantallen. col is de kop van de eerste kolom, r het bereik van een aantal.
const TABELLEN = [
  {
    title: 'Verkochte broodjes op een dag',
    col: 'broodje',
    cats: ['kaas', 'ham', 'kip', 'ei', 'tonijn'],
    r: [12, 60],
    about: 'de broodjes die een kantine op een dag verkocht',
    ask: 'Bereken voor elk broodje hoeveel procent van alle verkochte broodjes het is.',
  },
  {
    title: 'Hoe bezoekers naar het museum kwamen',
    col: 'vervoer',
    cats: ['trein', 'auto', 'fiets', 'bus', 'lopend'],
    r: [40, 260],
    about: 'hoe de bezoekers van een museum op een dag kwamen',
    ask: 'Bereken voor elke manier van reizen hoeveel procent van de bezoekers zo kwam.',
  },
  {
    title: 'Gekozen sport op de sportdag',
    col: 'sport',
    cats: ['voetbal', 'hockey', 'korfbal', 'tennis', 'zwemmen'],
    r: [18, 75],
    about: 'de sport die de leerlingen kozen op de sportdag',
    ask: 'Bereken voor elke sport hoeveel procent van de leerlingen die sport koos.',
  },
  {
    title: 'Bomen in een park',
    col: 'boom',
    cats: ['eik', 'beuk', 'linde', 'berk', 'esdoorn'],
    r: [8, 45],
    about: 'de bomen in een park',
    ask: 'Bereken voor elke soort boom hoeveel procent van alle bomen het is.',
  },
];
function s281tabel() {
  const c = pick(TABELLEN),
    n = pick([3, 4]),
    metTotaal = coin();
  const [cats, vals] = until(
    () => {
      const cats = shuffle(c.cats).slice(0, n);
      return [cats, cats.map(() => ri(c.r[0], c.r[1]))];
    },
    ([, vals]) => {
      const t = sum(vals),
        ps = vals.map((v) => (v / t) * 100);
      // Elk percentage is groot genoeg, er is iets af te ronden, en de afgeronde percentages zijn
      // samen precies 100%.
      return (
        ps.every((p) => p >= 4) &&
        ps.some((p) => !isNice(p, 1)) &&
        near(sum(ps.map((p) => rd(p, 1))), 100, 1e-6)
      );
    },
  );
  const t = sum(vals),
    ps = vals.map((v) => (v / t) * 100),
    fields = ps.map((p, i) => ({ ...RF(`${cats[i]}:`, p, 1, '%'), br: i > 0 })),
    round = fields.some((f) => f.round != null) ? ROUND_PCT : '',
    body = cats.map((k, i) => [k, g(vals[i])]);
  return {
    q:
      T(
        `De tabel gaat over ${c.about}.${metTotaal ? ' De onderste regel is het totaal: alle aantallen erboven opgeteld.' : ''}`,
      ) +
      tabel(
        c.title,
        [c.col, 'aantal'],
        body,
        `Tabel: ${c.title}`,
        metTotaal ? ['totaal', g(t)] : null,
      ) +
      T(`${c.ask}${round}`),
    fields,
    hint: T(
      `Deel elk aantal door het totaal en vermenigvuldig met 100%.${metTotaal ? '' : ' Tel eerst alle aantallen op: dat is het totaal.'} Alle percentages samen zijn 100%.`,
    ),
    steps: [
      ...(metTotaal ? [] : [`totaal: ${vals.map(g).join(' + ')} = ${g(t)}`]),
      ...cats.map((k, i) => `${k}: {${g(vals[i])}/${g(t)}} × 100% ${eq(ps[i])}%`),
      `Controle: ${ps.map(pc).join('% + ')}% = 100%`,
    ],
    traps: [
      ...pctTraps(cats.map((_, i) => [i, vals[i], t])),
      trap(
        'gedeeld-door-de-rest',
        'Je hebt gedeeld door de andere rijen samen. Deel door het totaal van alle rijen.',
        ...cats.map((_, i) => miss(i, [(vals[i] / (t - vals[i])) * 100], ps[i], ...PCT)),
      ),
    ].filter(Boolean),
    // De afgeronde percentages zijn samen 100%, en elk percentage geeft terug zijn aantal.
    v: () =>
      near(sum(ps.map((p) => rd(p, 1))), 100, 1e-6) &&
      ps.every((p, i) => near((p * t) / 100, vals[i], 1e-6)),
  };
}

// ---------- 282 Percentages uit een diagram ----------

// Eigen cirkeldiagrammen met aantallen. Een sector is [naam in het diagram, woorden in de vraag].
const CIRKELS = [
  {
    title: 'Stemmen voor het schoolreisje',
    cats: [
      ['pretpark', 'het pretpark'],
      ['dierentuin', 'de dierentuin'],
      ['strand', 'het strand'],
      ['museum', 'het museum'],
    ],
    r: [20, 120],
    what: 'stemmen',
    askTot: 'Hoeveel stemmen werden er in totaal uitgebracht?',
    ask: (s) => `Hoeveel procent van de stemmen ging naar ${s}?`,
  },
  {
    title: 'Drankjes verkocht in de kantine',
    cats: [
      ['water', 'water'],
      ['sap', 'sap'],
      ['thee', 'thee'],
      ['melk', 'melk'],
    ],
    r: [15, 90],
    what: 'drankjes',
    askTot: 'Hoeveel drankjes verkocht de kantine in totaal?',
    ask: (s) => `Hoeveel procent van de drankjes was ${s}?`,
  },
  {
    title: 'Kleur van de fietsen in de stalling',
    cats: [
      ['zwart', 'zwart'],
      ['blauw', 'blauw'],
      ['grijs', 'grijs'],
      ['rood', 'rood'],
      ['wit', 'wit'],
    ],
    r: [10, 80],
    what: 'fietsen',
    askTot: 'Hoeveel fietsen staan er in de stalling?',
    ask: (s) => `Hoeveel procent van de fietsen is ${s}?`,
  },
  {
    title: 'Leerlingen van de muziekschool',
    cats: [
      ['piano', 'piano'],
      ['gitaar', 'gitaar'],
      ['drums', 'drums'],
      ['viool', 'viool'],
      ['zang', 'zang'],
    ],
    r: [12, 70],
    what: 'leerlingen',
    askTot: 'Hoeveel leerlingen heeft de muziekschool?',
    ask: (s) => `Hoeveel procent van de leerlingen koos ${s}?`,
  },
];
// Eigen staafdiagrammen met een aantal per kwartaal.
const STAVEN = [
  {
    title: 'Verkochte fietsen per kwartaal',
    what: 'fietsen',
    r: [60, 240],
    askTot: 'Hoeveel fietsen verkocht de winkel in het hele jaar?',
    ask: (k) =>
      `Hoeveel procent van de fietsen van het hele jaar werd in het ${k} kwartaal verkocht?`,
  },
  {
    title: 'Nieuwe leden van een sportclub per kwartaal',
    what: 'nieuwe leden',
    r: [15, 70],
    askTot: 'Hoeveel nieuwe leden kreeg de club in het hele jaar?',
    ask: (k) =>
      `Hoeveel procent van de nieuwe leden van het hele jaar kwam er in het ${k} kwartaal bij?`,
  },
  {
    title: 'Bezoekers van een escaperoom per kwartaal',
    what: 'bezoekers',
    r: [300, 950],
    askTot: 'Hoeveel bezoekers had de escaperoom in het hele jaar?',
    ask: (k) => `Hoeveel procent van de bezoekers van het hele jaar kwam in het ${k} kwartaal?`,
  },
];
const KW = ['eerste', 'tweede', 'derde', 'vierde'];

// Een diagram met aantallen: alles samen, en welk percentage van het totaal één deel is.
function diagram(cirkel) {
  const c = pick(cirkel ? CIRKELS : STAVEN),
    n = cirkel ? Math.min(c.cats.length, pick([3, 4, 4, 5])) : 4;
  const [vals, i] = until(
    () => [Array.from({ length: n }, () => ri(c.r[0], c.r[1])), ri(0, n - 1)],
    ([vals, i]) => {
      const t = sum(vals);
      // In een cirkel is elke sector groot genoeg voor zijn naam en getal.
      return (!cirkel || vals.every((v) => v >= 0.07 * t)) && !isNice((vals[i] / t) * 100, 0);
    },
  );
  const t = sum(vals),
    x = vals[i],
    p = (x / t) * 100,
    fields = [F('Totaal:', t, c.what), { ...RF('Dat is', p, 1, '%'), br: true }],
    round = fields[1].round != null ? ' Rond het percentage af op 1 decimaal.' : '',
    fig = cirkel
      ? chart({
          kind: 'cirkel',
          title: c.title,
          cats: c.cats.slice(0, n).map((s) => s[0]),
          series: [{ values: vals }],
        })
      : chart({
          kind: 'staaf',
          title: c.title,
          cats: ['1', '2', '3', '4'],
          series: [{ name: c.what, values: vals }],
          yn: c.what,
          xn: 'kwartaal',
          vals: true,
        }),
    delen = cirkel ? 'sectoren' : 'staven';
  return {
    q: T(c.askTot) + '<br>' + T(`${c.ask(cirkel ? c.cats[i][1] : KW[i])}${round}`),
    fig,
    fields,
    hint: T(
      `Tel alle ${delen} op: dat is het totaal. Deel het aantal dat je zoekt door het totaal en vermenigvuldig met 100%.`,
    ),
    steps: [`totaal: ${vals.map(g).join(' + ')} = ${g(t)}`, `{${g(x)}/${g(t)}} × 100% ${eq(p)}%`],
    traps: [
      trap(
        'deel-vergeten',
        `Tel alle ${delen} op. Je bent er een vergeten.`,
        miss(
          0,
          vals.map((v) => t - v),
          t,
          0,
        ),
      ),
      ...pctTraps([[1, x, t]]),
      trap(
        'gedeeld-door-de-rest',
        `Je hebt gedeeld door de andere ${delen} samen. Deel door het totaal van alle ${delen}.`,
        miss(1, [(x / (t - x)) * 100], p, ...PCT),
      ),
    ].filter(Boolean),
    // Het totaal met een lus, en het percentage als 100% min de andere delen.
    v: () => {
      let s = 0;
      for (const v of vals) s += v;
      return s === t && near(100 - ((t - x) / t) * 100, p, 1e-9);
    },
  };
}
function s282diagram() {
  return diagram(coin());
}

export default {
  slug: 'percentages-berekenen',
  title: 'Percentages berekenen',
  intro:
    'Met een percentage zeg je hoe groot een deel is van het geheel. Hier bereken je hoeveel procent een deel is, ook van een deel van een deel en van de rest. Je haalt de getallen uit een verhaal, een tabel of een diagram en rondt een percentage af op één decimaal.',
  description:
    'Percentages berekenen oefenen: hoeveel procent is a van b, een deel van een deel, de rest en percentages uit een tabel of diagram. Gratis met uitleg.',
  videos: {},
  skills: [
    [278, 'Hoeveel procent van het totaal', s278procent],
    [279, 'Een deel van een deel', s279deelVanDeel],
    [280, 'Het percentage dat niet geldt', s280rest],
    [281, 'Percentages uit een tabel', s281tabel],
    [282, 'Percentages uit een diagram', s282diagram],
  ],
  learn: [
    {
      t: 'Hoeveel procent is het?',
      p: [
        'Wil je weten hoeveel procent een deel is van het geheel, deel dan het deel door het geheel en vermenigvuldig met 100%:',
        'percentage = {deel/geheel} × 100%',
        'Op de Rekenhulp tik je deel : geheel × 100. De Rekenhulp rondt niet af. Een percentage rond je zelf af op één decimaal, en dan schrijf je ≈. Is het deel het hele geheel, dan is het 100%.',
      ],
      ex: {
        q: T(
          'In een groep van 36 leerlingen hebben er 23 een fiets met versnellingen. Hoeveel procent is dat?',
        ),
        steps: [
          '{23/36} × 100% ≈ 63,9%',
          'Dus ongeveer 63,9% van de leerlingen heeft een fiets met versnellingen.',
        ],
      },
      ex2: {
        q: T('Bereken 15% van 60. Bereken ook hoeveel procent 15 van 60 is.'),
        steps: [
          '15% van 60 is 0,15 × 60 = 9. Dat is een aantal.',
          '{15/60} × 100% = 25%. Dat is een percentage.',
        ],
      },
      watch:
        'Vergeet × 100% niet: 23 : 36 = 0,638... is nog geen percentage. En 15% van 60 is iets anders dan 15 van 60.',
    },
    {
      t: 'Een deel van een deel',
      p: [
        'Soms neem je een procent van een groep die zelf al een deel is. Bereken dan eerst hoe groot die groep is, en neem daar het tweede procent van.',
        'Wil je weten hoeveel procent dat is van het geheel, neem dan het ene procent van het andere.',
      ],
      ex: {
        q: T(
          'Aan een enquête deden 600 jongeren mee. Van hen koos 15% "overig". Van de groep "overig" koos 40% voor schaken. Hoeveel jongeren kozen voor schaken?',
        ),
        steps: [
          'Groep "overig": 15% van 600 is 0,15 × 600 = 90',
          '40% van 90 is 0,4 × 90 = 36',
          'Dat zijn 36 jongeren.',
        ],
      },
      ex2: {
        q: T('Hoeveel procent van alle jongeren koos voor schaken?'),
        steps: ['40% van 15% is 0,4 × 15% = 6%', 'Met de aantallen: {36/600} × 100% = 6%'],
      },
      watch: 'Neem de 40% van de groep "overig", en niet van alle jongeren.',
    },
    {
      t: 'Het percentage dat niet geldt',
      p: [
        'Alle delen van een geheel zijn samen 100%. Weet je voor hoeveel procent iets geldt, dan geldt het voor 100% min dat percentage niet.',
      ],
      ex: {
        q: T(
          'Een school heeft 760 leerlingen. Van de leerlingen komt 35% met de fiets. Hoeveel leerlingen komen niet met de fiets?',
        ),
        steps: [
          'Niet met de fiets: 100% - 35% = 65%',
          '65% van 760 is 0,65 × 760 = 494',
          'Dat zijn 494 leerlingen.',
        ],
      },
      ex2: {
        q: T(
          'Van de leerlingen sport 42,5% bij een club, 18% in de sportschool en 23% buiten. De rest sport niet. Hoeveel procent sport niet?',
        ),
        steps: ['samen: 42,5% + 18% + 23% = 83,5%', 'de rest: 100% - 83,5% = 16,5%'],
      },
      watch: 'Lees goed of de vraag over het deel gaat of over de rest.',
    },
    {
      t: 'Percentages uit een tabel',
      p: [
        'In een tabel staan vaak aantallen. Het percentage van een rij is {aantal/totaal} × 100%. Staat het totaal er niet bij, tel dan eerst alle rijen op.',
        'Alle percentages samen zijn 100%. Tel ze op als controle. Door het afronden is de som soms net iets anders, zoals 99,9% of 100,1%.',
      ],
      ex: {
        q: T(
          'Een kantine verkocht op een dag 31 broodjes kaas, 24 broodjes ham en 15 broodjes kip. Hoeveel procent van de broodjes was van elke soort?',
        ),
        steps: [
          'totaal: 31 + 24 + 15 = 70',
          'kaas: {31/70} × 100% ≈ 44,3%',
          'ham: {24/70} × 100% ≈ 34,3%',
          'kip: {15/70} × 100% ≈ 21,4%',
          'Controle: 44,3% + 34,3% + 21,4% = 100%',
        ],
      },
      watch: 'Deel elke rij door het totaal van alle rijen, en niet door de andere rijen.',
    },
    {
      t: 'Percentages uit een diagram',
      p: [
        'In een {{cirkeldiagram|cirkeldiagram}} of een {{staafdiagram|staafdiagram}} staan soms aantallen. Tel dan eerst alle sectoren of staven op: dat is het totaal. Deel daarna het aantal dat je zoekt door het totaal en vermenigvuldig met 100%.',
        'Zo vergelijk je ook een kwartaal met een heel jaar. Een jaar heeft vier kwartalen: tel ze alle vier op.',
      ],
      ex: {
        q: T(
          'Een winkel verkocht in de vier kwartalen van een jaar 86, 54, 113 en 98 fietsen. Hoeveel procent van de fietsen werd in het derde kwartaal verkocht?',
        ),
        steps: ['totaal: 86 + 54 + 113 + 98 = 351', '{113/351} × 100% ≈ 32,2%'],
      },
      watch: 'Deel door het totaal van het hele jaar, en niet door het aantal kwartalen.',
    },
  ],
};
