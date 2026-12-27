// Onderwerp: Rekenen aan de cirkel (#454). De omtrek en de oppervlakte van een cirkel met π, wielen die rollen,
// ringen, en figuren met halve cirkels en kwartcirkels. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met
// vraagsoorten onderaan.
//
// Zoals in de methode: omtrek cirkel = π · diameter en oppervlakte cirkel = π · straal², met de π-toets. In de
// uitwerking staat een tussenantwoord met puntjes, en ≈ alleen bij de afgeronde uitkomst. De controles v rekenen
// zonder π: ze meten een veelhoek met heel veel hoekpunten op de rand (randPunten in maatfiguren.js).
import { ri, pick, coin, until, near, rd, d } from '../math.js';
import { F, RF, H, TM, HM, PM, group, dots, miss, trap, needRound } from './shared.js';
import { maatFig, randPunten, cirkel } from '../maatfiguren.js';

const PI = Math.PI;
// De eenheden: voluit (T zet een losse m in gewone tekst cursief), en hoeveel millimeter het is.
const EENHEID = {
  km: ['kilometer', 1e6],
  m: ['meter', 1000],
  dm: ['decimeter', 100],
  cm: ['centimeter', 10],
  mm: ['millimeter', 1],
};
const naam = (e) => EENHEID[e][0];
const vierkant = (e) => `vierkante ${naam(e)}`;
// Hoeveel eenheden naar er in een eenheid van gaan: 100 van m naar cm, en 0,01 van cm naar m.
const factor = (van, naar) => EENHEID[van][1] / EENHEID[naar][1];

// Een getal met een komma, en vanaf 10 000 een spatie per drie cijfers.
const g = (x) => group(d(x));
const r6 = (x) => rd(x, 6);
// Een lengte omrekenen, met de berekening erbij: 3 m = 3 · 100 cm = 300 cm.
const reken = (x, van, naar) => {
  const f = factor(van, naar);
  return `${g(x)} ${van} = ${g(x)} ${f > 1 ? '*' : ':'} ${g(f > 1 ? f : 1 / f)} ${naar} = ${g(r6(x * f))} ${naar}`;
};
// Het eind van een stap: de uitkomst met puntjes, en dan afgerond op n decimalen.
const eind = (x, n, e) => `${dots(x, Math.max(2, n + 1))} ≈ ${g(rd(x, n))} ${e}`;

// De lengte van de rand en de oppervlakte van een figuur, gemeten aan een veelhoek met heel veel hoekpunten.
function meet(p) {
  const q = randPunten(p, 2000);
  let [omtrek, opp] = [0, 0];
  q.forEach(([x, y], i) => {
    const [a, b] = q[(i + 1) % q.length];
    omtrek += Math.hypot(a - x, b - y);
    opp += (x * b - a * y) / 2;
  });
  return { omtrek, opp: Math.abs(opp) };
}
const klopt = (x, y) => near(x / y, 1, 1e-5);

// --- Valkuilen ---

// De valkuil voor 3,14 in plaats van de π-toets. Elk veld is [nummer, f, n]: f(π) is het goede antwoord, met n
// decimalen. Rond je met 3,14 op hetzelfde getal af, dan is het antwoord goed.
function piTrap(...velden) {
  const delen = velden.map(([i, f, n]) => {
    const [goed, w] = [f(PI), f(3.14)];
    return { i, n, goed, w, kap: near(Math.floor(goed * 10 ** n) / 10 ** n, rd(w, n), 1e-9) };
  });
  return {
    id: 'pi-als-3-14',
    f: (v) =>
      delen.some(
        ({ i, n, goed, w }) =>
          Number.isFinite(v[i]) &&
          !near(v[i], rd(goed, n), 1e-9) &&
          [0, 1, 2, 3, 4, 5].some(
            (k) => near(v[i], rd(w, n + k), 1e-9) && !near(v[i], rd(goed, n + k), 1e-9),
          ),
      ),
    // Soms geeft naar beneden afronden hetzelfde foute getal.
    m: delen.some((x) => x.kap && !near(rd(x.goed, x.n), rd(x.w, x.n), 1e-9))
      ? 'Bijna. Heb je met 3,14 gerekend? Gebruik de π-toets, die is nauwkeuriger. Deed je dat al, kijk dan of je goed hebt afgerond.'
      : 'Bijna. Je hebt met 3,14 gerekend. Gebruik de π-toets, die is nauwkeuriger.',
  };
}
// Een fout getal ws in veld i, ook als de leerling het afrondt op n decimalen.
const mis = (i, ws, goed, n) => miss(i, ws, goed, 0.5 * 10 ** -n, 0.5 * 10 ** -n);

const STRAAL_BIJ_OMTREK =
  'Je hebt π keer de straal gedaan. De omtrek is π keer de diameter, en de diameter is 2 keer de straal.';
const DUBBEL_BIJ_OMTREK =
  'Je hebt de diameter nog keer 2 gedaan. De omtrek is π keer de diameter, en die weet je al.';
const OPP_BIJ_OMTREK =
  'Je hebt de oppervlakte berekend. De omtrek is de lengte van de rand: π keer de diameter.';
const DIAMETER_BIJ_OPP =
  'Je hebt met de diameter gerekend. De oppervlakte is π keer het kwadraat van de straal, en de straal is de helft van de diameter.';
const OMTREK_BIJ_OPP =
  'Dit is de omtrek. Bij de oppervlakte doe je de straal keer zichzelf, en niet keer 2.';
const PI_IN_KWADRAAT =
  'Je hebt ook π in het kwadraat gedaan. Alleen de straal doe je keer zichzelf, en daarna vermenigvuldig je met π.';

// --- De figuur bij een cirkel ---

// Een cirkel met de straal of de diameter erin getekend, onder een hoek.
function cirkelMet(isStraal, maat, hoek, w = 180) {
  const p = [Math.cos((hoek * PI) / 180), Math.sin((hoek * PI) / 180)],
    van = isStraal ? [0, 0] : [-p[0], -p[1]];
  return maatFig({
    vlakken: [{ p: cirkel(0, 0, 1) }],
    lijnen: [[van, p]],
    punten: [[0, 0]],
    maten: [{ van, tot: p, t: maat, naar: [-p[1], p[0]] }],
    desc: `Een cirkel met het middelpunt. De ${isStraal ? 'straal' : 'diameter'} is ${maat}.`,
    w,
    maxH: w,
  });
}
const HOEKEN = [0, 25, 50, -25, -50];

// Dingen die rond zijn. N · 10^e is de maat in eenheid i, straal zegt of dat de straal is, en naar is waar het
// antwoord heen kan.
const DINGEN = [
  { t: (x) => `Een trampoline heeft een {{diameter|diameter}} van ${x}.`, i: 'm', N: [24, 46], e: -1, naar: ['dm', 'cm'] }, // prettier-ignore
  { t: (x) => `Een frisbee heeft een {{diameter|diameter}} van ${x}.`, i: 'cm', N: [205, 285], e: -1, naar: ['dm', 'mm'] }, // prettier-ignore
  { t: (x) => `Een knoop van een jas heeft een {{diameter|diameter}} van ${x}.`, i: 'mm', N: [14, 36], e: 0, naar: ['cm'] }, // prettier-ignore
  { t: (x) => `Een graancirkel heeft een {{diameter|diameter}} van ${x}.`, i: 'm', N: [23, 64], e: 0, naar: ['dm'] }, // prettier-ignore
  { t: (x) => `Een ronde gong heeft een {{diameter|diameter}} van ${x}.`, i: 'cm', N: [43, 79], e: 0, naar: ['m', 'dm'] }, // prettier-ignore
  { t: (x) => `Een joert is een ronde tent. De vloer heeft een {{straal|straal}} van ${x}.`, i: 'm', N: [13, 34], e: -1, naar: ['dm', 'cm'], straal: true }, // prettier-ignore
  { t: (x) => `Een pannenkoek is rond en heeft een {{straal|straal}} van ${x}.`, i: 'cm', N: [81, 149], e: -1, naar: ['dm', 'mm'], straal: true }, // prettier-ignore
  { t: (x) => `Een rond vloerkleed heeft een {{straal|straal}} van ${x}.`, i: 'cm', N: [46, 88], e: 0, naar: ['m', 'dm'], straal: true }, // prettier-ignore
  { t: (x) => `Een landingsplaats voor helikopters is rond en heeft een {{straal|straal}} van ${x}.`, i: 'm', N: [7, 17], e: 0, naar: ['dm'], straal: true }, // prettier-ignore
];

// Kiest een cirkel: los met een figuur, of een rond ding. x is de gegeven maat in eenheid i.
function kiesCirkel(metFiguur) {
  if (metFiguur) {
    const straal = coin(),
      i = pick(['cm', 'm', 'dm', 'mm']),
      x = ri(21, 189) / 10,
      maat = `${g(x)} ${i}`;
    return {
      x,
      i,
      straal,
      intro: `In de figuur zie je een cirkel. ${straal ? 'De {{straal|straal}}' : 'De {{diameter|diameter}}'} is ${maat}.`,
      fig: cirkelMet(straal, maat, pick(HOEKEN)),
    };
  }
  const s = pick(DINGEN),
    x = r6(ri(...s.N) * 10 ** s.e);
  return { x, i: s.i, straal: !!s.straal, naar: pick(s.naar), intro: s.t(`${g(x)} ${s.i}`) };
}

// --- 442 Omtrek van een cirkel ---

function s442omtrek() {
  const metFiguur = coin(),
    { x, i, straal, intro, fig, naar } = kiesCirkel(metFiguur),
    j = !metFiguur && ri(0, 2) ? naar : i,
    f = factor(i, j),
    y = r6(x * f),
    D = straal ? r6(2 * y) : y,
    // Is de uitkomst klein, dan 2 decimalen.
    n = PI * D < 10 ? 2 : pick([0, 1, 1, 2]),
    van = (p) => p * D,
    omtrek = van(PI),
    fields = [RF('Omtrek:', omtrek, n, naam(j))];
  return {
    q: TM(`${intro} Bereken de {{omtrek|omtrek}}${j === i ? '' : ` in ${j}`}.${needRound(fields)}`),
    ...(fig ? { fig } : {}),
    fields,
    hint: `De omtrek van een cirkel is π keer de diameter.${j === i ? '' : ` Reken eerst om naar ${naam(j)}.`}${straal ? ' Je weet de straal, dus bereken daaruit de diameter.' : ''} Gebruik de π-toets.`,
    steps: [
      j !== i && reken(x, i, j),
      straal && `diameter = 2 * straal = 2 * ${g(y)} = ${g(D)} ${j}`,
      `omtrek = π * diameter = π * ${g(D)} = ${eind(omtrek, n, j)}`,
    ]
      .filter(Boolean)
      .map(HM),
    traps: [
      piTrap([0, van, n]),
      straal
        ? trap('straal-in-plaats-van-diameter', STRAAL_BIJ_OMTREK, mis(0, [PI * y], omtrek, n))
        : trap('diameter-verdubbeld', DUBBEL_BIJ_OMTREK, mis(0, [PI * 2 * D], omtrek, n)),
      trap(
        'omtrek-en-oppervlakte-verwisseld',
        OPP_BIJ_OMTREK,
        mis(0, [(PI * D * D) / 4, PI * D * D], omtrek, n),
      ),
      j !== i &&
        trap(
          'niet-omgerekend',
          `Je hebt niet omgerekend. De maat in de vraag is in ${naam(i)}, en het antwoord moet in ${naam(j)}.`,
          mis(0, [omtrek / f], omtrek, n),
        ),
      j !== i &&
        trap(
          'verkeerde-kant-omgerekend',
          `Kijk nog eens naar het omrekenen: 1 ${naam(f > 1 ? i : j)} is ${g(f > 1 ? f : 1 / f)} ${naam(f > 1 ? j : i)}.`,
          mis(0, [omtrek / f / f, omtrek * 10, omtrek / 10], omtrek, n),
        ),
    ].filter(Boolean),
    // Controle: meet de rand van een veelhoek die bijna een cirkel is, in de eenheid uit de vraag.
    v: () => klopt(omtrek, meet(cirkel(0, 0, straal ? x : x / 2)).omtrek * f),
  };
}

// --- 443 Omwentelingen en afstanden ---

// Wielen: de diameter D in eenheid i, en de afstand A in eenheid j.
const WIELEN = [
  { wat: 'Het voorwiel van een bakfiets', wiel: 'het wiel', i: 'cm', D: () => ri(48, 62), j: 'km', A: () => ri(11, 68) / 10 }, // prettier-ignore
  { wat: 'Het wiel van een kruiwagen', wiel: 'het wiel', i: 'cm', D: () => ri(33, 41), j: 'm', A: () => ri(25, 320) }, // prettier-ignore
  { wat: 'Het wiel van een step', wiel: 'het wiel', i: 'mm', D: () => ri(18, 26) * 10, j: 'm', A: () => ri(80, 950) }, // prettier-ignore
  { wat: 'Het achterwiel van een tractor', wiel: 'het wiel', i: 'm', D: () => ri(14, 19) / 10, j: 'km', A: () => ri(5, 48) / 10 }, // prettier-ignore
  { wat: 'Het wiel van een skateboard', wiel: 'het wiel', i: 'mm', D: () => ri(50, 64), j: 'm', A: () => ri(12, 140) }, // prettier-ignore
];
function hoeVaak() {
  const { s, D, A } = until(
      () => {
        const w = pick(WIELEN);
        return { s: w, D: w.D(), A: w.A() };
      },
      ({ s: w, D: a, A: b }) => {
        // Niet te dicht bij een heel aantal: dan hangt het antwoord van een klein foutje af.
        const x = (b * factor(w.j, w.i)) / (PI * a),
          rest = x - Math.floor(x);
        return rest > 0.05 && rest < 0.95;
      },
    ),
    { i, j } = s,
    weg = r6(A * factor(j, i)),
    omtrek = PI * D,
    x = weg / omtrek,
    aantal = Math.floor(x),
    met314 = Math.floor(weg / (3.14 * D));
  return {
    q: TM(
      `${s.wat} heeft een {{diameter|diameter}} van ${g(D)} ${i}. Het rolt over een afstand van ${g(A)} ${j}. Hoeveel hele {{omwenteling|omwentelingen}} maakt ${s.wiel}?`,
    ),
    fields: [F('Aantal:', aantal, 'omwentelingen')],
    hint: 'Bij één omwenteling rolt het wiel precies zijn omtrek vooruit. Bereken de omtrek, maak de eenheden gelijk en deel de afstand door de omtrek. Rond de omtrek nog niet af.',
    steps: [
      `omtrek = π * ${g(D)} = ${dots(omtrek)} ${i}`,
      reken(A, j, i),
      `aantal = afstand : omtrek = ${g(weg)} : ${dots(omtrek)} = ${dots(x)}`,
      `Het wiel maakt dus ${g(aantal)} hele omwentelingen. De laatste is niet af.`,
    ].map(HM),
    traps: [
      trap(
        'naar-boven-afgerond',
        `De laatste omwenteling is niet af. Het gaat om hele omwentelingen, dus rond naar beneden af.${met314 === aantal + 1 ? ' Heb je met 3,14 gerekend, gebruik dan de π-toets.' : ''}`,
        miss(0, [aantal + 1], aantal, 1e-9),
      ),
      trap(
        'pi-als-3-14',
        'Bijna. Je hebt met 3,14 gerekend. Gebruik de π-toets, die is nauwkeuriger.',
        miss(0, [met314, rd(weg / (3.14 * D), 0)], aantal, 1e-9),
      ),
      trap(
        'niet-afgerond',
        'Het gaat om hele omwentelingen. Rond je antwoord naar beneden af op een heel getal.',
        (v) => v[0] > aantal && v[0] < aantal + 1,
      ),
      trap(
        'straal-in-plaats-van-diameter',
        'De omtrek is π keer de diameter. De diameter staat al in de vraag, dus die hoef je niet te halveren of te verdubbelen.',
        miss(0, [2 * x, x / 2], aantal, 1, 1),
      ),
      trap(
        'eenheden-niet-gelijk',
        `De diameter is in ${naam(i)} en de afstand in ${naam(j)}. Maak de eenheden eerst gelijk, en deel dan.`,
        miss(0, [A / omtrek, Math.floor(A / omtrek)], aantal, 0.0051),
      ),
      trap(
        'gedeeld-door-de-diameter',
        'Je hebt de afstand door de diameter gedeeld. Bij één omwenteling rolt het wiel zijn omtrek vooruit, en dat is π keer de diameter.',
        miss(0, [weg / D], aantal, 1, 1),
      ),
    ].filter(Boolean),
    // Controle: leg de gemeten omtrek zo vaak achter elkaar als het aantal, en nog een keer extra.
    v: () => {
      const o = meet(cirkel(0, 0, D / 2)).omtrek;
      return aantal * o <= weg && (aantal + 1) * o > weg;
    },
  };
}

// Iets dat N keer ronddraait. De maat x is de diameter of de straal, en de afstand komt in eenheid j.
const DRAAIERS = [
  { t: (x, N) => `Een verfroller heeft een {{diameter|diameter}} van ${x}. De roller maakt ${N} {{omwenteling|omwentelingen}} over een muur. Hoeveel meter muur is dat?`, i: 'cm', x: () => ri(45, 79) / 10, N: [6, 19], j: 'm' }, // prettier-ignore
  { t: (x, N) => `De wieken van een windturbine zijn ${x} lang. Ze gaan ${N} keer rond. Hoeveel kilometer legt de punt van een wiek af?`, i: 'm', x: () => ri(35, 68), N: [5, 14], j: 'km', straal: true }, // prettier-ignore
  { t: (x, N) => `Een houten zwaan in een draaimolen staat ${x} van het midden. De zwaan gaat ${N} keer rond. Hoeveel meter legt de zwaan af?`, i: 'm', x: () => ri(21, 48) / 10, N: [12, 35], j: 'm', straal: true }, // prettier-ignore
  { t: (x, N) => `De punt van een grote wijzer zit ${x} van het midden van de klok. De wijzer gaat ${N} keer rond. Hoeveel meter legt de punt af?`, i: 'cm', x: () => ri(11, 38), N: [5, 24], j: 'm', straal: true }, // prettier-ignore
  { t: (x, N) => `Het wiel van een eenwieler heeft een {{diameter|diameter}} van ${x}. Het wiel maakt ${N} {{omwenteling|omwentelingen}}. Hoeveel meter rijdt de eenwieler?`, i: 'cm', x: () => ri(41, 66), N: [15, 90], j: 'm' }, // prettier-ignore
];
function hoeVer() {
  const s = pick(DRAAIERS),
    { i, j, straal } = s,
    x = s.x(),
    N = ri(...s.N),
    D = straal ? r6(2 * x) : x,
    f = factor(i, j),
    n = j === 'km' ? 2 : 1,
    van = (p) => p * D * N * f,
    afstand = van(PI),
    fields = [RF('Afstand:', afstand, n, naam(j))];
  return {
    q: TM(`${s.t(`${g(x)} ${i}`, N)}${needRound(fields)}`),
    fields,
    hint: `Eén keer rond is precies de omtrek van de cirkel.${straal ? ' De afstand tot het midden is de straal, dus bereken eerst de diameter.' : ''} Bereken de omtrek en vermenigvuldig met het aantal rondes.${i === j ? '' : ` Reken daarna om naar ${naam(j)}.`}`,
    steps: [
      straal && `diameter = 2 * ${g(x)} = ${g(D)} ${i}`,
      `omtrek = π * ${g(D)} = ${dots(PI * D)} ${i}`,
      i === j
        ? `afstand = ${N} * ${dots(PI * D)} = ${eind(afstand, n, j)}`
        : `afstand = ${N} * ${dots(PI * D)} = ${dots(PI * D * N)} ${i}`,
      i !== j && `${dots(PI * D * N)} : ${g(1 / f)} = ${eind(afstand, n, j)}`,
    ]
      .filter(Boolean)
      .map(HM),
    traps: [
      piTrap([0, van, n]),
      straal
        ? trap(
            'straal-in-plaats-van-diameter',
            STRAAL_BIJ_OMTREK,
            mis(0, [afstand / 2], afstand, n),
          )
        : trap('diameter-verdubbeld', DUBBEL_BIJ_OMTREK, mis(0, [afstand * 2], afstand, n)),
      i !== j &&
        trap(
          'niet-omgerekend',
          `Dit is de afstand in ${naam(i)}. Reken die nog om naar ${naam(j)}.`,
          mis(0, [afstand / f], afstand, n),
        ),
      i !== j &&
        trap(
          'verkeerde-factor',
          `Kijk nog eens naar het omrekenen: 1 ${naam(j)} is ${g(1 / f)} ${naam(i)}.`,
          mis(0, [afstand / 10, afstand * 10], afstand, n),
        ),
      trap(
        'een-keer-rond',
        `Dit is de afstand van één keer rond. Het gaat ${N} keer rond.`,
        mis(0, [afstand / N], afstand, n),
      ),
      trap('omtrek-en-oppervlakte-verwisseld', OPP_BIJ_OMTREK, mis(0, [((PI * D * D) / 4) * N * f, ((PI * D * D) / 4) * N * f * f], afstand, n)), // prettier-ignore
    ].filter(Boolean),
    // Controle: tel de gemeten omtrek N keer bij elkaar op.
    v: () => {
      const o = meet(cirkel(0, 0, straal ? x : x / 2)).omtrek;
      return klopt(
        afstand,
        Array.from({ length: N }, () => o * f).reduce((a, b) => a + b, 0),
      );
    },
  };
}

// Een rand op afstand b om een cirkel. De diameter groeit met 2 keer b.
const RONDOM = [
  { t: (x, b) => `Een ronde vuurplaats heeft een {{diameter|diameter}} van ${x}. Om het vuur zitten kinderen in een kring, overal ${b} van de rand. Hoe lang is de kring?`, wat: 'de kring', i: 'm', x: () => ri(12, 32) / 10, b: () => ri(2, 6) / 2 }, // prettier-ignore
  { t: (x, b) => `Een rond podium heeft een {{straal|straal}} van ${x}. Om het podium hangt een lint, overal ${b} van de rand. Hoe lang is het lint?`, wat: 'het lint', i: 'm', x: () => ri(5, 14) / 2, b: () => ri(2, 6) / 2, straal: true }, // prettier-ignore
  { t: (x, b) => `De stam van een oude boom is rond en heeft een {{straal|straal}} van ${x}. Om de stam is een ronde bank gebouwd, die overal ${b} breed is. Hoe lang is de buitenrand van de bank?`, wat: 'de bank', i: 'cm', x: () => ri(28, 75), b: () => ri(35, 50), straal: true }, // prettier-ignore
  { t: (x, b) => `Een ronde taart heeft een {{diameter|diameter}} van ${x}. De taart staat op een ronde schaal, die overal ${b} buiten de taart uitsteekt. Bereken de {{omtrek|omtrek}} van de schaal.`, wat: 'de schaal', i: 'cm', x: () => ri(18, 32), b: () => ri(3, 12) / 2 }, // prettier-ignore
];
function rondom() {
  const s = pick(RONDOM),
    { i, straal, wat } = s,
    { x, b } = until(
      () => ({ x: s.x(), b: s.b() }),
      (k) => k.x !== k.b,
    ),
    D = straal ? 2 * x : x,
    groot = D + 2 * b,
    van = (p) => p * groot,
    omtrek = van(PI),
    n = 1,
    fields = [RF(wat === 'de schaal' ? 'Omtrek:' : 'Lengte:', omtrek, n, naam(i))];
  return {
    q: TM(`${s.t(`${g(x)} ${i}`, `${g(b)} ${i}`)}${needRound(fields)}`),
    fields,
    hint: `Maak een schets. Ook ${wat} is een cirkel, met hetzelfde middelpunt. Aan beide kanten komt er een stuk bij de diameter.`,
    steps: [
      straal && `De diameter van de binnenste cirkel is 2 * ${g(x)} = ${g(D)} ${i}.`,
      `Aan beide kanten komt er ${g(b)} ${i} bij, dus de diameter wordt ${g(D)} + 2 * ${g(b)} = ${g(groot)} ${i}.`,
      `omtrek = π * ${g(groot)} = ${eind(omtrek, n, i)}`,
    ]
      .filter(Boolean)
      .map(HM),
    traps: [
      piTrap([0, van, n]),
      trap(
        'rand-een-keer-meegeteld',
        'Je hebt de afstand tot de rand maar één keer bij de diameter opgeteld. Er komt aan beide kanten een stuk bij, dus twee keer.',
        mis(0, [PI * (D + b)], omtrek, n),
      ),
      trap(
        'rand-vergeten',
        `Dit is de omtrek van de binnenste cirkel. De cirkel van ${wat} is groter.`,
        mis(0, [PI * D], omtrek, n),
      ),
      trap(
        'straal-in-plaats-van-diameter',
        STRAAL_BIJ_OMTREK,
        mis(0, [omtrek / 2, straal ? PI * (x + 2 * b) : NaN], omtrek, n),
      ),
      trap(
        'rand-opgeteld-bij-omtrek',
        'Je hebt de afstand bij de omtrek opgeteld. Tel die twee keer op bij de diameter, en bereken dan pas de omtrek.',
        mis(0, [PI * D + b, PI * D + 2 * b], omtrek, n),
      ),
      trap(
        'omtrek-en-oppervlakte-verwisseld',
        OPP_BIJ_OMTREK,
        mis(0, [(PI * groot * groot) / 4], omtrek, n),
      ),
    ].filter(Boolean),
    // Controle: meet de rand van een cirkel met als straal de afstand van het midden tot de buitenste rand.
    v: () => klopt(omtrek, meet(cirkel(0, 0, (straal ? x : x / 2) + b)).omtrek),
  };
}

const s443omwentelingen = () => pick([hoeVaak, hoeVer, rondom])();

// --- 444 Oppervlakte van een cirkel ---

// De valkuilen bij de oppervlakte van een cirkel met straal r. f rekent de uitkomst om naar het antwoord.
const oppTraps = (i, r, goed, n, f = 1) => [
  trap('diameter-in-plaats-van-straal', DIAMETER_BIJ_OPP, mis(i, [PI * 4 * r * r * f], goed, n)),
  trap(
    'omtrek-en-oppervlakte-verwisseld',
    OMTREK_BIJ_OPP,
    mis(i, [PI * 2 * r * f, PI * r * f], goed, n),
  ),
  trap('pi-in-het-kwadraat', PI_IN_KWADRAAT, mis(i, [(PI * r) ** 2 * f], goed, n)),
  trap(
    'pi-vergeten',
    'Je bent π vergeten. De oppervlakte is π keer het kwadraat van de straal.',
    mis(i, [r * r * f], goed, n),
  ),
];

function oppervlakteCirkel() {
  const metFiguur = coin(),
    { x, i, straal, intro, fig, naar } = kiesCirkel(metFiguur),
    j = !metFiguur && ri(0, 2) ? naar : i,
    f = factor(i, j),
    y = r6(x * f),
    r = straal ? y : r6(y / 2),
    n = PI * r * r < 10 ? 2 : PI * r * r > 1000 ? 0 : pick([0, 1, 1, 2]),
    van = (p) => p * r * r,
    opp = van(PI),
    fields = [RF('Oppervlakte:', opp, n, vierkant(j))];
  return {
    q: TM(
      `${intro} Bereken de {{oppervlakte|oppervlakte}}${j === i ? '' : ` in ${j}^2`}.${needRound(fields)}`,
    ),
    ...(fig ? { fig } : {}),
    fields,
    hint: `De oppervlakte van een cirkel is π keer het kwadraat van de straal.${j === i ? '' : ` Reken eerst om naar ${naam(j)}.`}${straal ? '' : ' Je weet de diameter, dus bereken daaruit de straal.'} Gebruik de π-toets.`,
    steps: [
      j !== i && reken(x, i, j),
      !straal && `straal = diameter : 2 = ${g(y)} : 2 = ${g(r)} ${j}`,
      `oppervlakte = π * straal^2 = π * ${g(r)}^2 = ${eind(opp, n, `${j}^2`)}`,
    ]
      .filter(Boolean)
      .map(HM),
    traps: [
      piTrap([0, van, n]),
      ...oppTraps(0, r, opp, n),
      j !== i &&
        trap(
          'stap-keer-tien',
          `Bij het omrekenen van een oppervlakte gaat elke stap met een factor 100. Reken liever eerst de ${straal ? 'straal' : 'diameter'} om naar ${naam(j)}.`,
          mis(0, [opp / f], opp, n),
        ),
      j !== i &&
        trap(
          'niet-omgerekend',
          `Dit is de oppervlakte in ${vierkant(i)}. Het antwoord moet in ${vierkant(j)}.`,
          mis(0, [opp / f / f], opp, n),
        ),
    ].filter(Boolean),
    // Controle: meet de oppervlakte van een veelhoek die bijna een cirkel is, in de eenheid uit de vraag.
    v: () => klopt(opp, meet(cirkel(0, 0, straal ? x : x / 2)).opp * f * f),
  };
}

// Iets per vierkante meter, bij een rond vlak.
const PER_METER = [
  { t: (x, k) => `Een rond bloemperk heeft een {{diameter|diameter}} van ${x}. Per m^2 is er ${k} gram bloemenzaad nodig. Hoeveel gram is er nodig?`, i: 'm', x: () => ri(24, 88) / 10, k: () => ri(3, 12) * 5, pre: 'Zaad:', post: 'gram', n: 0 }, // prettier-ignore
  { t: (x, k) => `Een ronde vloer in een speeltuin heeft een {{straal|straal}} van ${x}. Een laag rubber kost ${k} euro per m^2. Hoeveel euro kost de hele vloer?`, i: 'm', x: () => ri(21, 58) / 10, k: () => ri(28, 65), pre: 'Kosten:', post: 'euro', n: 0, straal: true }, // prettier-ignore
  { t: (x, k) => `Een ronde mat van kurk heeft een {{diameter|diameter}} van ${x}. Het kurk kost ${k} euro per m^2. Hoeveel euro kost het kurk voor deze mat?`, i: 'cm', x: () => ri(22, 38) * 5, k: () => ri(9, 24), pre: 'Kosten:', post: 'euro', n: 2 }, // prettier-ignore
  { t: (x, k) => `Een sproeier op een grasveld sproeit naar alle kanten ${x} ver. Op elke m^2 komt ${k} liter water. Hoeveel liter water is dat samen?`, i: 'm', x: () => ri(31, 95) / 10, k: () => ri(3, 15), pre: 'Water:', post: 'liter', n: 0, straal: true }, // prettier-ignore
];
function perMeter() {
  const s = pick(PER_METER),
    { i, straal, n } = s,
    [x, k] = [s.x(), s.k()],
    f = factor(i, 'm'),
    y = r6(x * f),
    r = straal ? y : r6(y / 2),
    van = (p) => p * r * r * k,
    ans = van(PI),
    fields = [RF(s.pre, ans, n, s.post)];
  return {
    q: TM(`${s.t(`${g(x)} ${i}`, k)}${needRound(fields)}`),
    fields,
    hint: `Bereken eerst de oppervlakte in vierkante meter. ${straal ? 'Zoek de straal in de vraag.' : `De straal is de helft van de diameter.${i === 'm' ? '' : ' Reken die eerst om naar meter.'}`} Rond de oppervlakte nog niet af.`,
    steps: [
      i !== 'm' && reken(x, i, 'm'),
      straal ? `De straal is ${g(r)} m.` : `straal = ${g(y)} : 2 = ${g(r)} m`,
      `oppervlakte = π * ${g(r)}^2 = ${dots(PI * r * r)} m^2`,
      `${dots(PI * r * r)} * ${k} = ${eind(ans, n, s.post)}`,
    ]
      .filter(Boolean)
      .map(HM),
    traps: [
      piTrap([0, van, n]),
      ...oppTraps(0, r, ans, n, k),
      trap(
        'te-vroeg-afgerond',
        'Je hebt de oppervlakte al afgerond. Reken door met het onafgeronde getal op je rekenmachine, en rond pas aan het eind af.',
        // Alleen als dit niet ook een gewone afrondfout is.
        miss(0, [0, 1, 2].map((m) => rd(rd(PI * r * r, m) * k, n)), rd(ans, n), 1e-9, 10 ** -n), // prettier-ignore
      ),
      trap(
        'alleen-de-oppervlakte',
        `Dit is de oppervlakte. Vermenigvuldig die nog met ${k}.`,
        mis(0, [PI * r * r], ans, n),
      ),
      i !== 'm' &&
        trap(
          'eenheden-niet-gelijk',
          'De maat is in centimeter, maar de prijs is per vierkante meter. Reken de maat eerst om naar meter.',
          mis(0, [ans / f / f, ans / f], ans, n),
        ),
    ].filter(Boolean),
    v: () => klopt(ans, meet(cirkel(0, 0, straal ? x : x / 2)).opp * f * f * k),
  };
}

const s444oppervlakte = () => pick([oppervlakteCirkel, oppervlakteCirkel, perMeter])();

// --- 445 Ringen en figuren met halve cirkels ---

// Een ring met straal r van het gat en straal R van de hele cirkel. geg zegt welke maten er in de figuur staan:
// de twee diameters, de twee stralen, of de diameter van het gat en de breedte van de ring.
function ringFig(r, R, geg) {
  const binnen =
      geg === 'stralen'
        ? { van: [-r, 0], tot: [0, 0], t: r, naar: [0, 1] }
        : { van: [-r, 0], tot: [r, 0], t: 2 * r, naar: [0, 1] },
    buiten = {
      diameters: { van: [-R, -R], tot: [R, -R], t: 2 * R },
      stralen: { van: [0, -R], tot: [R, -R], t: R },
      breedte: { van: [r, -R], tot: [R, -R], t: r6(R - r) },
    }[geg],
    // Van het begin en het eind van de maat naar de maatlijn onder de figuur.
    hulp = [buiten.van[0], R].map((x) => [
      [x, 0],
      [x, -R],
    ]);
  return maatFig({
    vlakken: [{ p: cirkel(0, 0, R), gaten: [cirkel(0, 0, r)] }],
    lijnen: [[binnen.van, binnen.tot]],
    punten: [[0, 0]],
    hulp: geg === 'diameters' ? [[[-R, 0], [-R, -R]], hulp[1]] : hulp, // prettier-ignore
    maten: [binnen, { ...buiten, naar: [0, -1], lijn: true }],
    desc: `Een ring: een cirkel met een rond gat, met hetzelfde middelpunt. ${
      {
        diameters: `De diameter van het gat is ${d(2 * r)}. De diameter van de hele cirkel is ${d(2 * R)}.`,
        stralen: `De straal van het gat is ${d(r)}. De straal van de hele cirkel is ${d(R)}.`,
        breedte: `De diameter van het gat is ${d(2 * r)}. De ring is overal ${d(R - r)} breed.`,
      }[geg]
    }`,
    w: 210,
    maxH: 200,
  });
}
const RINGEN = [
  {
    t: 'Om een ronde dansvloer ligt een strook met stoelen.',
    gat: 'de dansvloer',
    wat: 'de strook',
    e: 'm',
    f: 0.5,
  },
  { t: 'Om een ronde zandbak ligt een houten rand.', gat: 'de zandbak', wat: 'de rand', e: 'dm', f: 1 }, // prettier-ignore
  { t: 'Een rubberen ring heeft een rond gat.', gat: 'het gat', wat: 'de ring', e: 'mm', f: 1 },
  { t: 'Om een ronde spiegel zit een lijst.', gat: 'de spiegel', wat: 'de lijst', e: 'cm', f: 2 },
  { t: 'Een krans van karton heeft een rond gat.', gat: 'het gat', wat: 'de krans', e: 'cm', f: 1 },
];
function ring() {
  const s = pick(RINGEN),
    geg = pick(['diameters', 'stralen', 'breedte']),
    { a, b } = until(
      () => ({ a: ri(6, 18), b: ri(9, 28) }),
      (k) => k.b - k.a >= 2 && k.a / k.b >= 0.48 && k.a / k.b <= 0.84,
    ),
    [r, R] = [a * s.f, b * s.f],
    { e } = s,
    n = pick([0, 1, 1]),
    van = (p) => p * (R * R - r * r),
    opp = van(PI),
    fields = [RF('Oppervlakte:', opp, n, vierkant(e))];
  return {
    q: TM(
      `${s.t} De maten zijn in ${naam(e)}. Bereken de {{oppervlakte|oppervlakte}} van ${s.wat}.${needRound(fields)}`,
    ),
    fig: ringFig(r, R, geg),
    fields,
    hint: `Bereken de oppervlakte van de hele cirkel en trek daar de oppervlakte van ${s.gat} van af. Zoek eerst van beide cirkels de straal.`,
    steps: [
      ...{
        diameters: [
          `straal hele cirkel = ${g(2 * R)} : 2 = ${g(R)} ${e}`,
          `straal van ${s.gat} = ${g(2 * r)} : 2 = ${g(r)} ${e}`,
        ],
        stralen: [
          `De straal van de hele cirkel is ${g(R)} ${e}, en de straal van ${s.gat} is ${g(r)} ${e}.`,
        ],
        breedte: [
          `straal van ${s.gat} = ${g(2 * r)} : 2 = ${g(r)} ${e}`,
          `straal hele cirkel = ${g(r)} + ${g(R - r)} = ${g(R)} ${e}`,
        ],
      }[geg],
      `opp. hele cirkel = π * ${g(R)}^2 = ${dots(PI * R * R)} ${e}^2`,
      `opp. van ${s.gat} = π * ${g(r)}^2 = ${dots(PI * r * r)} ${e}^2`,
      `opp. van ${s.wat} = ${dots(PI * R * R)} - ${dots(PI * r * r)} = ${eind(opp, n, `${e}^2`)}`,
    ].map(HM),
    traps: [
      piTrap([0, van, n]),
      trap(
        'stralen-afgetrokken',
        'Je hebt eerst de stralen van elkaar afgetrokken. Bereken de oppervlakte van beide cirkels apart, en trek die van elkaar af.',
        mis(0, [PI * (R - r) ** 2, PI * (2 * R - 2 * r) ** 2], opp, n),
      ),
      geg === 'breedte' &&
        trap(
          'rand-een-keer-meegeteld',
          'De breedte zit aan beide kanten van het gat. Tel hem dus één keer op bij de straal, of twee keer bij de diameter.',
          mis(0, [PI * (((r + R) / 2) ** 2 - r * r)], opp, n),
        ),
      geg !== 'stralen' &&
        trap('diameter-in-plaats-van-straal', DIAMETER_BIJ_OPP, mis(0, [4 * opp], opp, n)),
      trap(
        'gat-meegeteld',
        `Dit is de oppervlakte van de hele cirkel. Trek de oppervlakte van ${s.gat} er nog af.`,
        mis(0, [PI * R * R], opp, n),
      ),
      trap(
        'gat-opgeteld',
        `Je hebt de twee oppervlaktes opgeteld. ${s.gat[0].toUpperCase() + s.gat.slice(1)} hoort er niet bij, dus je moet aftrekken.`,
        mis(0, [PI * (R * R + r * r)], opp, n),
      ),
      trap(
        'alleen-het-gat',
        `Dit is de oppervlakte van ${s.gat}. Die trek je af van de oppervlakte van de hele cirkel.`,
        mis(0, [PI * r * r], opp, n),
      ),
      trap('omtrek-en-oppervlakte-verwisseld', OMTREK_BIJ_OPP, mis(0, [2 * PI * (R - r)], opp, n)),
    ].filter(Boolean),
    v: () => klopt(opp, meet(cirkel(0, 0, R)).opp - meet(cirkel(0, 0, r)).opp),
  };
}

// Figuren met rechte zijden en een halve cirkel of kwartcirkel. Een recht stuk dat overgaat in
// een boog heeft een maatlijn, zodat te zien is waar het ophoudt. Elke vorm geeft in stappen: de rand p, de maten,
// de stippellijnen voor de uitwerking, rechthoek (lengte en breedte), deel (welk deel van een
// hele cirkel met straal r erbij komt, of eraf gaat bij min), zijden (de rechte stukken van de rand) en lijn (de
// lengtes van de stippellijnen). De namen in groot passen bij meters, en die in klein bij centimeters.
const poort = () => {
  const r = ri(2, 5),
    [b, h] = [2 * r, ri(3, 9)];
  return {
    groot: ['een tunnelingang', 'een binnentuin', 'een podium'],
    klein: ['een spiegel', 'een naambord', 'een raam'],
    p: [[0, 0], [b, 0], [b, h], [0, h, r]], // prettier-ignore
    maten: [{ van: [0, 0], tot: [b, 0], naar: [0, -1] }, { van: [0, 0], tot: [0, h], naar: [-1, 0], lijn: true }], // prettier-ignore
    stippel: [[[0, h], [b, h]]], // prettier-ignore
    zin: (m) => `Een rechthoek met aan een van de zijden een halve cirkel. De rechte zijden zijn ${m(h)}, ${m(b)} en ${m(h)}. De halve cirkel zit tegen de zijde tegenover die van ${m(b)}.`, // prettier-ignore
    rechthoek: [b, h],
    r,
    deel: 1 / 2,
    zijden: [h, b, h],
    lijn: [b],
  };
};
const stadion = () => {
  const r = ri(2, 4),
    [b, l] = [2 * r, ri(4, 10)],
    totaal = coin();
  return {
    groot: ['een speelplein', 'een bloemenveld'],
    klein: ['een placemat', 'een vloermat'],
    p: [[0, 0], [l, 0], [l, b, r], [0, b], [0, 0, r]], // prettier-ignore
    maten: [
      totaal
        ? { van: [-r, 0], tot: [l + r, 0], naar: [0, -1], lijn: true }
        : { van: [0, 0], tot: [l, 0], naar: [0, -1], lijn: true },
      { van: [l + r, 0], tot: [l + r, b], naar: [1, 0], lijn: true },
    ],
    hulp: [
      [
        [l, 0],
        [l + r, 0],
      ],
      [[l, b], [l + r, b]], // prettier-ignore
      ...(totaal ? [[[-r, r], [-r, 0]]] : []), // prettier-ignore
    ],
    stippel: [[[0, 0], [0, b]], [[l, 0], [l, b]]], // prettier-ignore
    zin: (m) => `Een rechthoek met aan twee tegenoverliggende zijden een halve cirkel. ${totaal ? `De hele figuur is ${m(l + b)} lang` : `De rechte zijden zijn ${m(l)} lang`}. De figuur is ${m(b)} breed, en dat is ook de diameter van de halve cirkels.`, // prettier-ignore
    eerst: totaal && ((m, e) => `De hele lengte is ${m(l + b)} ${e}. Daar gaan twee stralen af, dus de rechthoek is ${m(l + b)} - 2 * ${m(r)} = ${m(l)} ${e} lang.`), // prettier-ignore
    rechthoek: [l, b],
    r,
    deel: 1,
    zijden: [l, l],
    lijn: [b, b],
  };
};
const hap = () => {
  const r = ri(2, 3),
    b = 2 * r,
    [x, y] = [ri(1, 4), ri(1, 4)],
    [w, h] = [x + b + y, r + ri(2, 5)];
  return {
    groot: ['een terras', 'een schoolplein'],
    klein: ['een wastafelblad', 'een stuk karton'],
    p: [[0, 0], [w, 0], [w, h], [x + b, h], [x, h, -r], [0, h]], // prettier-ignore
    maten: [
      { van: [0, 0], tot: [w, 0], naar: [0, -1] },
      { van: [0, 0], tot: [0, h], naar: [-1, 0] },
      { van: [x, h], tot: [x + b, h], naar: [0, 1], lijn: true },
    ],
    stippel: [[[x, h], [x + b, h]]], // prettier-ignore
    zin: (m) => `Een rechthoek van ${m(w)} bij ${m(h)}. Uit een zijde van ${m(w)} is een halve cirkel weg, met een diameter van ${m(b)}.`, // prettier-ignore
    rechthoek: [w, h],
    r,
    deel: 1 / 2,
    min: true,
    zijden: [w, h, x, y, h],
    // x en y staan niet in de figuur, maar samen zijn ze de zijde min de diameter.
    zijdenTekst: (m, e) => [`De zijde met de halve cirkel heeft nog ${m(w)} - ${m(b)} = ${m(x + y)} ${e} aan rechte stukken.`, [w, h, h, x + y]], // prettier-ignore
    lijn: [b],
  };
};
const staart = () => {
  const [a, r] = [ri(3, 9), ri(3, 7)];
  return {
    groot: ['een tuin', 'een dakterras'],
    klein: ['een plank', 'een stuk stof'],
    p: [[0, 0], [a + r, 0], [a, r, r], [0, r]], // prettier-ignore
    maten: [{ van: [0, r], tot: [a, r], naar: [0, 1], lijn: true }, { van: [0, 0], tot: [0, r], naar: [-1, 0] }], // prettier-ignore
    stippel: [[[a, 0], [a, r]]], // prettier-ignore
    zin: (m) => `Een rechthoek van ${m(a)} bij ${m(r)}, met tegen een zijde van ${m(r)} een kwartcirkel. De straal van de kwartcirkel is even lang als die zijde. De zijde van ${m(a)} loopt aan één kant door in een straal van de kwartcirkel.`, // prettier-ignore
    rechthoek: [a, r],
    r,
    deel: 1 / 4,
    zijden: [a + r, a, r],
    zijdenTekst: (m, e) => [`De langste zijde is ${m(a)} + ${m(r)} = ${m(a + r)} ${e}.`, [a + r, a, r]], // prettier-ignore
    lijn: [r],
  };
};
const kwart = () => {
  const r = ri(4, 24);
  return {
    groot: ['een perk', 'een terras'],
    klein: ['een hoekplank', 'een stuk vilt'],
    p: [[0, 0], [r, 0], [0, r, r]], // prettier-ignore
    maten: [{ van: [0, 0], tot: [r, 0], naar: [0, -1] }],
    zin: (m) => `Een kwartcirkel: twee rechte zijden die loodrecht op elkaar staan, met een cirkelboog ertussen. Een rechte zijde is ${m(r)}.`, // prettier-ignore
    r,
    deel: 1 / 4,
    zijden: [r, r],
  };
};
const half = () => {
  const r = ri(5, 25) / 2;
  return {
    groot: ['een podium', 'een bloembed'],
    klein: ['een deurmat', 'een dakraam'],
    p: [[r, 0], [-r, 0, r]], // prettier-ignore
    maten: [{ van: [-r, 0], tot: [r, 0], naar: [0, -1] }],
    zin: (m) => `Een halve cirkel. De rechte zijde is ${m(2 * r)}.`,
    r,
    deel: 1 / 2,
    zijden: [2 * r],
  };
};

const DEEL = {
  [1 / 4]: ['de kwartcirkel', 'een kwartcirkel', ' : 4'],
  [1 / 2]: ['de halve cirkel', 'een halve cirkel', ' : 2'],
  1: ['de twee halve cirkels', 'twee halve cirkels', ''],
};
// De eenheid, en hoeveel één stap in de figuur is.
const SCHALEN = [
  ['m', 1],
  ['m', 0.5],
  ['dm', 1],
  ['cm', 5],
  ['cm', 2],
];

function metBogen() {
  const v = pick([poort, stadion, hap, staart, kwart, half])(),
    [e, f] = pick(SCHALEN),
    // Een van de acht standen: spiegelen, en x en y omwisselen. Bij een oneven aantal keer draait een boog andersom.
    [sx, sy, ruil] = [coin(), coin(), coin()],
    om = ([x, y, r]) => {
      const q = [sx ? -x : x, sy ? -y : y],
        z = [sx, sy, ruil].filter(Boolean).length % 2 ? -1 : 1;
      return [...(ruil ? [q[1], q[0]] : q), ...(r ? [r * z] : [])];
    },
    m = (x) => g(r6(x * f)),
    basis = {
      vlakken: [{ p: v.p.map(om) }],
      hulp: (v.hulp || []).map((l) => l.map(om)),
      maten: v.maten.map((k) => ({
        ...k,
        van: om(k.van),
        tot: om(k.tot),
        naar: om(k.naar),
        t: r6(Math.hypot(k.tot[0] - k.van[0], k.tot[1] - k.van[1]) * f),
      })),
      w: 220,
      maxH: 200,
    },
    zin = v.zin((x) => d(r6(x * f))),
    r = r6(v.r * f),
    D = r6(2 * r),
    [deelNaam, deelIs, deling] = DEEL[v.deel],
    rechtOpp = v.rechthoek ? r6(v.rechthoek[0] * v.rechthoek[1] * f * f) : 0,
    teken = v.min ? -1 : 1,
    rechtLang = r6(v.zijden.reduce((a, b) => a + b, 0) * f),
    lijn = v.lijn ? v.lijn.reduce((a, b) => a + b, 0) * f : 0,
    n = rechtOpp + PI * r * r * v.deel > 500 ? pick([0, 1]) : 1,
    oppVan = (p) => rechtOpp + teken * p * r * r * v.deel,
    omtrekVan = (p) => rechtLang + p * D * v.deel,
    [opp, omtrek] = [oppVan(PI), omtrekVan(PI)],
    [boogOpp, boog] = [PI * r * r * v.deel, PI * D * v.deel],
    fields = [
      RF('Oppervlakte:', opp, n, vierkant(e)),
      { ...RF('Omtrek:', omtrek, n, naam(e)), br: true },
    ],
    [restZin, zijden] = v.zijdenTekst ? v.zijdenTekst(m, e) : [null, v.zijden],
    verschil = v.min ? '-' : '+',
    totOpp = v.rechthoek
      ? [
          `opp. rechthoek = ${m(v.rechthoek[0])} * ${m(v.rechthoek[1])} = ${g(rechtOpp)} ${e}^2`,
          `opp. ${deelNaam.replace(/^de /, '')} = π * ${g(r)}^2${deling} = ${dots(boogOpp)} ${e}^2`,
          `opp. = ${g(rechtOpp)} ${verschil} ${dots(boogOpp)} = ${eind(opp, n, `${e}^2`)}`,
        ]
      : [`oppervlakte = π * ${g(r)}^2${deling} = ${eind(opp, n, `${e}^2`)}`];
  return {
    q: TM(
      `Dit is de vorm van ${pick(e === 'm' ? v.groot : v.klein)}. De ronde ${v.deel === 1 ? 'delen zijn halve cirkels' : `rand is ${v.deel === 1 / 4 ? 'een kwart van een cirkel' : 'een halve cirkel'}`}. De maten zijn in ${naam(e)}. Bereken de {{oppervlakte|oppervlakte}} en de {{omtrek|omtrek}}.${needRound(fields)}`,
    ),
    fig: maatFig({ ...basis, desc: zin }),
    fields,
    hint: `${v.rechthoek ? `Verdeel de figuur in een rechthoek en ${deelIs}.${v.min ? ' De halve cirkel is weg, dus die trek je af.' : ''}` : `De figuur is ${deelIs}.`} De omtrek is alleen de buitenste rand: ${v.zijden.length > 1 ? 'de rechte zijden' : 'de rechte zijde'} en de ronde ${v.deel === 1 ? 'stukken' : 'boog'}.`,
    steps: [
      ...(v.stippel
        ? [
            H(
              maatFig({
                ...basis,
                stippel: v.stippel.map((l) => l.map(om)),
                desc: `Dezelfde figuur, met ${v.stippel.length === 1 ? 'een stippellijn' : 'stippellijnen'} tussen de rechthoek en ${deelNaam}. ${zin}`,
              }),
            ),
          ]
        : []),
      ...[
        v.eerst && v.eerst(m, e),
        v.deel === 1 / 4
          ? `De straal is ${g(r)} ${e}, en de diameter is 2 * ${g(r)} = ${g(D)} ${e}.`
          : `De diameter is ${g(D)} ${e}, dus de straal is ${g(D)} : 2 = ${g(r)} ${e}.`,
        v.deel === 1 && 'De twee halve cirkels zijn samen een hele cirkel.',
        ...totOpp,
        restZin,
        `${v.deel === 1 ? 'De ronde stukken zijn' : 'De boog is'} π * ${g(D)}${deling} = ${dots(boog)} ${e}.`,
        `omtrek = ${zijden.map(m).join(' + ')} + ${dots(boog)} = ${eind(omtrek, n, e)}`,
      ]
        .filter(Boolean)
        .map(HM),
    ],
    traps: [
      piTrap([0, oppVan, n], [1, omtrekVan, n]),
      trap(
        'omtrek-en-oppervlakte-verwisseld',
        'Je hebt de omtrek en de oppervlakte verwisseld. De omtrek is de lengte van de rand, en de oppervlakte is hoe groot het vlak is.',
        mis(0, [omtrek], opp, n),
        mis(1, [opp], omtrek, n),
      ),
      lijn &&
        trap(
          'hulplijn-meegeteld',
          `Je hebt ook ${v.deel === 1 ? 'de lijnen' : 'de lijn'} tussen de rechthoek en ${deelNaam} meegeteld. De omtrek is alleen de buitenste rand.`,
          mis(1, [omtrek + lijn, omtrek + lijn / v.lijn.length], omtrek, n),
        ),
      !v.rechthoek &&
        trap(
          'rechte-zijden-vergeten',
          'Je hebt alleen de lengte van de boog. Bij de omtrek hoort de hele rand, dus ook het rechte deel.',
          mis(1, [boog, omtrek - r], omtrek, n),
        ),
      v.rechthoek &&
        trap(
          'boog-vergeten',
          'Je hebt alleen de rechte zijden opgeteld. De ronde rand hoort er ook bij.',
          mis(1, [rechtLang], omtrek, n),
        ),
      trap(
        'hele-cirkel-genomen',
        v.deel === 1
          ? 'Elke ronde kant is een halve cirkel. Samen zijn ze één hele cirkel, en niet twee.'
          : `Je hebt een hele cirkel genomen. Hier is het ${v.deel === 1 / 4 ? 'maar een kwart' : 'maar de helft'}.`,
        mis(0, [rechtOpp + (teken * boogOpp) / (v.deel === 1 ? 0.5 : v.deel)], opp, n),
        mis(1, [rechtLang + boog / (v.deel === 1 ? 0.5 : v.deel)], omtrek, n),
      ),
      v.deel !== 1 / 4 &&
        trap(
          'diameter-in-plaats-van-straal',
          DIAMETER_BIJ_OPP,
          mis(0, [rechtOpp + teken * 4 * boogOpp], opp, n),
        ),
      trap(
        'straal-in-plaats-van-diameter',
        STRAAL_BIJ_OMTREK,
        mis(1, [rechtLang + boog / 2], omtrek, n),
      ),
      v.min &&
        trap(
          'halve-cirkel-opgeteld',
          'Je hebt de halve cirkel erbij opgeteld. Dat stuk is juist weg, dus je moet aftrekken.',
          mis(0, [rechtOpp + boogOpp], opp, n),
        ),
      v.rechthoek &&
        trap(
          'alleen-de-rechthoek',
          `Dit is alleen de oppervlakte van de rechthoek. ${v.min ? 'De halve cirkel moet er nog af.' : `Tel de oppervlakte van ${deelNaam} er nog bij op.`}`,
          mis(0, [rechtOpp], opp, n),
        ),
    ].filter(Boolean),
    // Controle: meet de figuur zelf, met de bogen als heel veel korte lijnstukken.
    v: () => {
      const q = meet(v.p.map(([x, y, b]) => [x * f, y * f, ...(b ? [b * f] : [])]));
      return klopt(opp, q.opp) && klopt(omtrek, q.omtrek);
    },
  };
}

const s445ringen = () => pick([ring, metBogen, metBogen])();

export default {
  slug: 'rekenen-aan-de-cirkel',
  title: 'Rekenen aan de cirkel',
  intro:
    'Met het getal π bereken je de omtrek en de oppervlakte van een cirkel. Hier leer je wanneer je de straal nodig hebt en wanneer de diameter, en hoe je de π-toets gebruikt. Ook reken je met wielen die rollen, met ringen en met figuren met een halve cirkel.',
  description:
    'Omtrek en oppervlakte van een cirkel berekenen met π, straal en diameter. Ook omwentelingen, ringen en halve cirkels. Gratis oefenen met uitleg en hints.',
  videos: {},
  skills: [
    [442, 'Omtrek van een cirkel', s442omtrek],
    [443, 'Omwentelingen en afstanden', s443omwentelingen],
    [444, 'Oppervlakte van een cirkel', s444oppervlakte],
    [445, 'Ringen en figuren met halve cirkels', s445ringen],
  ],
  learn: [
    {
      t: 'Omtrek van een cirkel',
      p: [
        'Deel je de omtrek van een cirkel door de diameter, dan krijg je altijd hetzelfde getal: {{=pi|π}}. Je zegt pi. Het is ongeveer 3,14159, maar er komt geen eind aan de decimalen.',
        'omtrek cirkel = π * diameter',
        'Weet je de straal, bereken dan eerst de diameter: diameter = 2 * straal. Je mag ook meteen omtrek = 2πr gebruiken, met r de straal.',
        'Reken met de π-toets en niet met 3,14. Zo blijft je antwoord nauwkeurig.',
      ],
      ex: {
        q: `${TM('Bereken de omtrek. Rond af op 1 decimaal.')}${cirkelMet(true, '4,6 cm', 25, 170)}`,
        steps: [
          'diameter = 2 * 4,6 = 9,2 cm',
          `omtrek = π * diameter = π * 9,2 = ${eind(PI * 9.2, 1, 'cm')}`,
        ].map(HM),
      },
      watch:
        'Rond pas aan het eind af. Reken tussendoor verder met het onafgeronde getal op je rekenmachine.',
    },
    {
      t: 'Omwentelingen en afstanden',
      p: [
        'Draait een wiel één keer helemaal rond, dan heet dat een {{=omwenteling|omwenteling}}. Het wiel rolt dan precies zijn omtrek vooruit.',
        'De afstand is dus het aantal omwentelingen keer de omtrek. Andersom deel je de afstand door de omtrek. Zorg dat ze dezelfde eenheid hebben.',
        'Ligt er iets op een vaste afstand om een cirkel heen, zoals een bank om een boom, dan komt die afstand er aan beide kanten bij. De diameter wordt dus twee keer die afstand groter.',
      ],
      ex: {
        q: TM(
          'Een wiel van een skelter heeft een diameter van 30 cm. Hoeveel hele omwentelingen maakt het op een afstand van 50 m?',
        ),
        steps: [
          `omtrek = π * 30 = ${dots(PI * 30)} cm`,
          reken(50, 'm', 'cm'),
          `aantal = 5000 : ${dots(PI * 30)} = ${dots(5000 / (PI * 30))}, dus 53 hele omwentelingen.`,
        ].map(HM),
      },
      ex2: {
        q: TM(
          'Een ronde draaimolen heeft een diameter van 8 m. Er is een touw omheen gespannen, overal 3 m van de rand. Hoe lang is het touw? Rond af op 1 decimaal.',
        ),
        steps: [
          'De diameter van de cirkel van het touw is 8 + 2 * 3 = 14 m.',
          `omtrek = π * 14 = ${eind(PI * 14, 1, 'm')}`,
        ].map(HM),
      },
      watch:
        'Gaat het om hele omwentelingen, rond dan altijd naar beneden af. De laatste is nog niet af.',
    },
    {
      t: 'Oppervlakte van een cirkel',
      p: [
        'oppervlakte cirkel = π * straal^2',
        'Met r als straal schrijf je dat als πr^2. Alleen de straal doe je keer zichzelf, en daarna vermenigvuldig je met π.',
        'Weet je de diameter, bereken dan eerst de straal: straal = diameter : 2.',
        PM(
          'Is de straal in cm, dan is de oppervlakte in cm^2. Wil je een andere eenheid, reken dan eerst de straal om.',
        ),
      ],
      ex: {
        q: `${TM('Bereken de oppervlakte. Rond af op 1 decimaal.')}${cirkelMet(false, '13 cm', -25, 170)}`,
        steps: [
          'straal = 13 : 2 = 6,5 cm',
          `oppervlakte = π * straal^2 = π * 6,5^2 = ${eind(PI * 6.5 ** 2, 1, 'cm^2')}`,
        ].map(HM),
      },
      watch:
        'Bij de omtrek gebruik je de diameter en bij de oppervlakte de straal. Het kwadraat van 5 is 5 · 5 = 25, en niet 2 · 5 = 10.',
    },
    {
      t: 'Ringen en figuren met halve cirkels',
      p: [
        'Een ring is een cirkel met een rond gat erin. Bereken de oppervlakte van de hele cirkel, en trek de oppervlakte van het gat eraf.',
        'Heeft een figuur een halve cirkel, verdeel hem dan in een rechthoek en een halve cirkel. Bereken de oppervlakte van elk deel.',
        'Voor de omtrek volg je alleen de buitenste rand. De lijn waarmee je de figuur verdeelt, hoort daar niet bij.',
      ],
      ex: {
        q: `${TM('De maten zijn in meter. Bereken de oppervlakte van de ring. Rond af op 1 decimaal.')}${ringFig(4, 7, 'breedte')}`,
        steps: [
          'straal van het gat = 8 : 2 = 4 m',
          'straal hele cirkel = 4 + 3 = 7 m',
          `opp. ring = π * 7^2 - π * 4^2 = ${dots(PI * 49)} - ${dots(PI * 16)} = ${eind(PI * 33, 1, 'm^2')}`,
        ].map(HM),
      },
      ex2: {
        q: `${TM('De ronde rand is een halve cirkel. De maten zijn in meter. Bereken de omtrek. Rond af op 1 decimaal.')}${maatFig(
          {
            vlakken: [{ p: [[0, 0], [6, 0], [6, 4], [0, 4, 3]] }], // prettier-ignore
            maten: [
              { van: [0, 0], tot: [6, 0], t: 6, naar: [0, -1] },
              { van: [0, 0], tot: [0, 4], t: 4, naar: [-1, 0], lijn: true },
            ],
            desc: 'Een rechthoek van 6 breed en 4 hoog, met bovenop een halve cirkel.',
            w: 190,
            maxH: 190,
          },
        )}`,
        steps: [
          `De boog is π * 6 : 2 = ${dots(PI * 3)} m.`,
          `omtrek = 4 + 6 + 4 + ${dots(PI * 3)} = ${eind(14 + PI * 3, 1, 'm')}`,
        ].map(HM),
      },
      watch:
        'Trek bij een ring nooit eerst de stralen van elkaar af. De oppervlakte van een cirkel met straal 3 is iets anders dan de ring hierboven.',
    },
  ],
};
