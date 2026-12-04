// Onderwerp: Rekenhulp en schatten. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
// Een berekening met kommagetallen, negatieve getallen, haakjes en een deelstreep uitrekenen met de Rekenhulp, een
// uitkomst afronden, en schatten. Zoals in de methode: × en :, getallen met een komma, ≈ bij een afgeronde uitkomst,
// en een negatief getal zonder haakjes, ook na een rekenteken. We bouwen geen rij toetsen van de Rekenhulp na: de
// vragen wijzen naar de Rekenhulp (#269).
import { ri, pick, coin, near, rd, isNice, d, until } from '../math.js';
import { F, RF, SF, MC, group, needRound, miss, trap, tekst } from './shared.js';
import { T } from '../typeset.js';
import { rekenUit } from '../rekenen.js';
import { schatGrenzen } from '../answers.js';

// Een getal als tekst, met een komma en vanaf 10 000 een spatie per drie cijfers.
const g = (x) => group(d(x));
// Een getal in gewone tekst, zoals een melding bij een valkuil: met een echt minteken.
const mt = (s) => String(s).replace(/-/g, '−');
// Een afgerond getal met precies n decimalen, ook als de laatste een 0 is: 2,10.
const vast = (x, n) => rd(x, n).toFixed(n).replace('.', ',');
// Een lange uitkomst zoals de Rekenhulp hem geeft, ingekort tot vier decimalen met drie puntjes: 24,7568...
// Een uitkomst met hoogstens vier decimalen staat er helemaal.
function lang(x) {
  if (isNice(x, 4)) return d(x);
  const s = x.toFixed(8);
  return `${s.slice(0, s.indexOf('.') + 5).replace('.', ',')}...`;
}
// De k-de decimaal van x, uit dezelfde tekst als lang, zodat de uitwerking klopt met wat er staat.
const decimaal = (x, k) => {
  const s = Math.abs(x).toFixed(8);
  return Number(s[s.indexOf('.') + k]);
};

// Een berekening is een rij tekens, zoals [-3.4, '*', '(', -5.2, '-', 1.75, ')']: getallen, bewerkingen en
// haakjes. '*' is keer en ':' is delen.
const OPS = {
  '+': (a, b) => a + b,
  '-': (a, b) => a - b,
  '*': (a, b) => a * b,
  ':': (a, b) => a / b,
};
const isGetal = (t) => typeof t === 'number';
// De berekening als tekst voor T: -3,4 × (-5,2 - 1,75). Een negatief getal staat zonder haakjes.
const zin = (ts) => tekst(ts.map((t) => (isGetal(t) ? d(t) : t === '*' ? '×' : t)));
// Rekent een berekening uit met de Rekenhulp zelf (rekenen.js), die delen als / leest. Voor de controle v en de
// valkuilen: zo rekent het anders dan de uitwerking.
const reken = (ts) => rekenUit(zin(ts).replace(/×/g, '*').replace(/:/g, '/'));

// Eén stap van de rekenvolgorde: werk binnen de binnenste haakjes, en doe daar eerst het eerste keer- of
// deelteken, anders het eerste plus- of minteken. Blijft er tussen de haakjes één getal over, dan vallen de haakjes
// weg.
function stap(ts) {
  const sluit = ts.indexOf(')'),
    open = sluit < 0 ? -1 : ts.lastIndexOf('(', sluit),
    lo = open + 1,
    hi = sluit < 0 ? ts.length : sluit;
  const zoek = (ops) => {
    for (let k = lo; k < hi; k++) if (ops.includes(ts[k])) return k;
    return -1;
  };
  let i = zoek(['*', ':']);
  if (i < 0) i = zoek(['+', '-']);
  const c = rd(OPS[ts[i]](ts[i - 1], ts[i + 1]), 8);
  if (sluit >= 0 && hi - lo === 3) return [...ts.slice(0, open), c, ...ts.slice(sluit + 1)];
  return [...ts.slice(0, i - 1), c, ...ts.slice(i + 2)];
}
// De uitwerking onder elkaar: elke regel is de hele berekening opnieuw, met één stap uitgerekend. Geeft de
// uitkomst en de regels.
function uitwerking(ts) {
  const verder = (r) => (r.length > 1 ? [r, ...verder(stap(r))] : [r]);
  const rijen = verder(ts),
    k = rijen.length - 1,
    uit = rijen[k][0];
  return {
    uit,
    regels: rijen.slice(0, k).map((r, i) => (i < k - 1 ? `${zin(r)} =` : `${zin(r)} = ${d(uit)}`)),
  };
}
// De waarde van een teller of noemer: één getal, of twee getallen met + of −.
const waarde = (ts) => (ts.length === 1 ? ts[0] : rd(OPS[ts[1]](ts[0], ts[2]), 8));
// Haakjes om een teller of noemer met een som, voor op de Rekenhulp.
const haak = (ts) => (ts.length > 1 ? ['(', ...ts, ')'] : ts);

// Een kommagetal van lo tot en met hi met precies n decimalen: de laatste decimaal is geen 0.
const kg = (lo, hi, n) =>
  until(
    () => ri(lo * 10 ** n, hi * 10 ** n) / 10 ** n,
    (x) => !isNice(x, n - 1),
  );
// Een getal dat de helft van de keren negatief is.
const teken = (x) => (coin() ? -x : x);

// --- 269 Berekeningen met haakjes en negatieve getallen ---

const MIN_VERGETEN =
  'Je bent een min vergeten. Een negatief getal heeft zijn eigen min, ook na een rekenteken: in 5 − −2 staan twee mintekens, de aftrekmin en de negatieve min. Tik ze allebei in.';

function s269haakjes() {
  const vorm = pick(['keer-haakjes', 'haakjes-keer', 'min-keer', 'min-haakjes']);
  const ts = until(
    () => {
      const op = pick(['+', '-', '-']),
        kort = () => teken(kg(1, 20, pick([1, 2])));
      if (vorm === 'keer-haakjes') return [teken(kg(1, 9, 1)), '*', '(', kort(), op, kort(), ')'];
      if (vorm === 'haakjes-keer') return ['(', kort(), op, kort(), ')', '*', teken(kg(1, 9, 1))];
      if (vorm === 'min-keer') return [teken(kg(1, 50, 2)), op, teken(kg(1, 9, 1)), '*', kort()];
      return [teken(kg(1, 80, 2)), '-', '(', kort(), op, kort(), ')'];
    },
    // Er staat een negatief getal na een rekenteken of haakje, en de uitkomst is niet bijna 0.
    (ts) => ts.some((t, i) => i > 0 && isGetal(t) && t < 0) && Math.abs(uitwerking(ts).uit) >= 0.1,
  );
  const { uit, regels } = uitwerking(ts),
    haakjes = ts.includes('('),
    kaal = ts.filter((t) => t !== '(' && t !== ')'),
    // Eén negatieve min vergeten: dat getal wordt positief.
    minWeg = ts.map((t, i) =>
      isGetal(t) && t < 0 ? reken(ts.map((u, j) => (j === i ? -u : u))) : NaN,
    ),
    // a − b × c van links naar rechts: eerst a − b.
    linksNaarRechts = vorm === 'min-keer' ? OPS['*'](OPS[ts[1]](ts[0], ts[2]), ts[4]) : NaN;
  // Een aftrekmin met een negatief getal erachter: daar tik je twee keer een min.
  const dubbel = ts.findIndex((t, i) => t === '-' && isGetal(ts[i + 1]) && ts[i + 1] < 0);
  const steps = [
    haakjes
      ? 'Reken eerst uit wat tussen haakjes staat.'
      : `Eerst keer, dan ${ts[1] === '+' ? 'plus' : 'min'}.`,
    ...regels,
    `Op de Rekenhulp tik je de berekening in zoals hij er staat, met ${haakjes ? 'de haakjes en ' : ''}elke min.`,
  ];
  if (dubbel >= 0)
    steps.push(
      `Bij - ${d(ts[dubbel + 1])} tik je twee keer een min: eerst de aftrekmin, dan de negatieve min van ${d(ts[dubbel + 1])}.`,
    );
  return {
    q: T(`Bereken ${zin(ts)}.`),
    fields: [F('Uitkomst:', uit)],
    hint: haakjes
      ? 'Reken eerst uit wat tussen haakjes staat. Je mag de Rekenhulp gebruiken: tik de haakjes en elke min mee in.'
      : 'Let op de rekenvolgorde: eerst keer, dan plus en min. Je mag de Rekenhulp gebruiken: tik elke min mee in.',
    steps,
    traps: [
      haakjes &&
        trap(
          'haakjes-vergeten',
          'Je bent de haakjes vergeten. Wat tussen haakjes staat, reken je eerst uit. Tik de haakjes ook in op de Rekenhulp.',
          miss(0, [reken(kaal)], uit, 1e-6),
        ),
      vorm === 'min-keer' &&
        trap(
          'rekenvolgorde',
          'Let op de rekenvolgorde: eerst keer, dan plus en min. De Rekenhulp houdt zich ook aan de rekenvolgorde, dus tik de berekening in zoals hij er staat.',
          miss(0, [linksNaarRechts], uit, 1e-6),
        ),
      trap('negatieve-min-vergeten', MIN_VERGETEN, miss(0, minWeg, uit, 1e-6)),
      trap(
        'teken-fout',
        'Het getal klopt, maar het teken niet. Kijk of de uitkomst positief of negatief is: min keer min is plus, en min keer plus is min.',
        miss(0, [-uit], uit, 1e-6),
      ),
    ].filter(Boolean),
    // De Rekenhulp rekent de tekst van de vraag na, los van de stappen van de uitwerking.
    v: () => near(reken(ts), uit, 1e-9),
  };
}

// --- 270 Een berekening met een deelstreep ---

const HAAKJES_DEELSTREEP = {
  noemer:
    'Zet haakjes om de noemer. Zonder haakjes deelt de Rekenhulp alleen door het eerste getal onder de streep.',
  teller:
    'Zet haakjes om de teller. Zonder haakjes deelt de Rekenhulp alleen het laatste getal boven de streep.',
  beide:
    'Zet haakjes om de teller en om de noemer. Zonder haakjes rekent de Rekenhulp met de rekenvolgorde iets anders uit.',
};

function s270deelstreep() {
  const vorm = pick(['noemer', 'noemer', 'teller', 'beide']);
  // Soms is een getal negatief.
  const getal = (x) => (ri(0, 3) ? x : -x),
    los = () => [getal(coin() ? kg(2, 40, 2) : kg(2, 40, 1))],
    som = () => [getal(kg(1, 20, pick([1, 2]))), pick(['+', '-']), getal(kg(1, 20, pick([1, 2])))];
  const [boven, onder] = until(
    () => [vorm === 'noemer' ? los() : som(), vorm === 'teller' ? los() : som()],
    ([b, o]) => {
      const t = waarde(b),
        n = waarde(o);
      return Math.abs(t) >= 0.5 && Math.abs(n) >= 0.5 && Math.abs(t / n) >= 0.1;
    },
  );
  const t = waarde(boven),
    n = waarde(onder),
    x = t / n,
    full = [...haak(boven), ':', ...haak(onder)],
    // Zonder haakjes, of met haakjes om maar één van de twee.
    zonder = [
      [...boven, ':', ...onder],
      ...(vorm === 'beide'
        ? [
            [...haak(boven), ':', ...onder],
            [...boven, ':', ...haak(onder)],
          ]
        : []),
    ].map(reken);
  const fields = [RF('Uitkomst:', x, 2)];
  const deel = vorm === 'beide' ? 'de teller en de noemer' : `de ${vorm}`;
  return {
    q: T(`Bereken {${zin(boven)}/${zin(onder)}}.${needRound(fields)}`),
    fields,
    hint: 'Een deelstreep werkt als haakjes: reken eerst de teller en de noemer uit, en deel dan. Op de Rekenhulp zet je haakjes om de teller en om de noemer.',
    steps: [
      vorm === 'noemer'
        ? 'Reken eerst de noemer uit: wat onder de streep staat.'
        : vorm === 'teller'
          ? 'Reken eerst de teller uit: wat boven de streep staat.'
          : 'Reken eerst de teller en de noemer uit.',
      ...(boven.length > 1 ? [`${zin(boven)} = ${d(t)}`] : []),
      ...(onder.length > 1 ? [`${zin(onder)} = ${d(n)}`] : []),
      isNice(x, 2)
        ? `${d(t)} : ${d(n)} = ${d(x)}`
        : `${d(t)} : ${d(n)} = ${lang(x)} ≈ ${vast(x, 2)}`,
      `Op de Rekenhulp zet je haakjes om ${deel}: ${zin(full)}`,
    ],
    traps: [
      trap('haakjes-vergeten', HAAKJES_DEELSTREEP[vorm], miss(0, zonder, x, 0.0051, 0.0051)),
      trap(
        'teller-noemer-omgedraaid',
        'Je hebt de noemer door de teller gedeeld. Je deelt wat boven de streep staat door wat onder de streep staat.',
        miss(0, [n / t], x, 0.0051, 0.0051),
      ),
    ].filter(Boolean),
    // De Rekenhulp rekent de berekening met haakjes na.
    v: () => near(reken(full), x, 1e-9),
  };
}

// --- 271 Afronden na een berekening ---

const VOLGORDE = {
  'delen-keer':
    'Delen en keer doe je van links naar rechts: eerst delen, dan keer. Tik de berekening in zoals hij er staat, zonder haakjes.',
  'min-delen':
    'Let op de rekenvolgorde: eerst delen, dan plus of min. Tik de berekening in zoals hij er staat, zonder haakjes.',
  'twee-delingen': 'Let op de rekenvolgorde: eerst de twee delingen, dan plus.',
};

function s271afronden() {
  const vorm = pick(['delen-keer', 'min-delen', 'twee-delingen']);
  // De uitkomst rechtstreeks, en zoals je hem krijgt als je tussendoor afrondt of de rekenvolgorde vergeet.
  const reeks = (ts) => {
    if (vorm === 'delen-keer')
      return {
        x: (ts[0] / ts[2]) * ts[4],
        tussen: rd(ts[0] / ts[2], 2) * ts[4],
        volgorde: ts[0] / (ts[2] * ts[4]),
      };
    if (vorm === 'min-delen')
      return {
        x: OPS[ts[1]](ts[0], ts[2] / ts[4]),
        tussen: OPS[ts[1]](ts[0], rd(ts[2] / ts[4], 2)),
        volgorde: OPS[ts[1]](ts[0], ts[2]) / ts[4],
      };
    return {
      x: ts[0] / ts[2] + ts[4] / ts[6],
      tussen: rd(ts[0] / ts[2], 2) + rd(ts[4] / ts[6], 2),
      volgorde: (ts[0] / ts[2] + ts[4]) / ts[6],
    };
  };
  const ts = until(
    () => {
      if (vorm === 'delen-keer')
        return [kg(2, 60, pick([1, 2])), ':', kg(1, 9, 1), '*', kg(1, 12, pick([1, 2]))];
      if (vorm === 'min-delen')
        return [teken(kg(2, 40, pick([1, 2]))), pick(['+', '-']), kg(2, 60, 1), ':', kg(1, 9, 1)];
      return [kg(2, 40, 1), ':', kg(1, 9, 1), '+', kg(2, 40, 1), ':', kg(1, 9, 1)];
    },
    // De uitkomst is positief en moet echt worden afgerond. Bij delen en keer en bij twee delingen geeft
    // tussendoor afronden een ander antwoord: daar gaat de vraag om.
    (ts) => {
      const r = reeks(ts);
      return (
        r.x >= 0.1 &&
        !isNice(r.x, 2) &&
        (vorm === 'min-delen' || !near(rd(r.tussen, 2), rd(r.x, 2), 1e-9))
      );
    },
  );
  const { x, tussen, volgorde } = reeks(ts),
    c = decimaal(x, 3),
    fields = [RF('Uitkomst:', x, 2)];
  return {
    q: T(`Bereken ${zin(ts)}.${needRound(fields)}`),
    fields,
    hint: 'Tik de hele berekening in één keer in op de Rekenhulp, en rond pas de uitkomst af. Bij twee decimalen kijk je naar de derde decimaal.',
    steps: [
      'Tik de hele berekening in één keer in op de Rekenhulp. Die houdt zich aan de rekenvolgorde. Rond pas de uitkomst af.',
      `${zin(ts)} = ${lang(x)}`,
      `Je rondt af op twee decimalen. Je kijkt dus naar de derde decimaal: dat is een ${c}.`,
      c >= 5
        ? `${c} is 5 of meer, dus je rondt naar boven af.`
        : `${c} is kleiner dan 5, dus je rondt naar beneden af.`,
      `${lang(x)} ≈ ${vast(x, 2)}`,
    ],
    traps: [
      trap(
        'tussendoor-afgerond',
        'Je hebt tussendoor afgerond. Tik de hele berekening in één keer in op de Rekenhulp, en rond pas de uitkomst af.',
        miss(0, [rd(tussen, 2)], rd(x, 2), 1e-9),
      ),
      trap('rekenvolgorde', VOLGORDE[vorm], miss(0, [volgorde], x, 0.0051, 0.0051)),
    ].filter(Boolean),
    // De Rekenhulp rekent de tekst van de vraag na, en de afronding met de derde decimaal geeft hetzelfde als rd.
    v: () =>
      near(reken(ts), x, 1e-9) &&
      near((Math.floor(x * 100 + 1e-9) + (c >= 5 ? 1 : 0)) / 100, rd(x, 2), 1e-9),
  };
}

// --- 272 Een uitkomst schatten ---

// De orde van grootte van een getal: 48,7 geeft 1, want 10 ≤ 48,7 < 100, en 0,392 geeft −1.
const orde = (x) => Math.floor(Math.log10(Math.abs(x)) + 1e-9);
// Afronden op één cijfer, de rest wordt nul: 48,7 ≈ 50, 612 ≈ 600 en 0,392 ≈ 0,4.
const eenCijfer = (x) => rd(x, -orde(x));
// Alleen het eerste cijfer houden, zonder af te ronden: van 48,7 maak je dan 40.
const afkappen = (x) => rd(Math.floor(x / 10 ** orde(x) + 1e-9) * 10 ** orde(x), 9);
// Een rond getal met één cijfer: van 10^lo tot en met 9 · 10^hi.
const rond = (lo, hi) => rd(ri(1, 9) * 10 ** ri(lo, hi), 9);
// Een getal met `cijfers` cijfers dat afgerond op één cijfer R geeft, en niet R zelf is: 48,7 bij R = 50.
function rondom(R, cijfers = 3) {
  return until(
    () => {
      const ruw = R * (1 + ri(-90, 90) / 1000);
      return rd(ruw, cijfers - 1 - orde(ruw));
    },
    (x) => near(eenCijfer(x), R, 1e-9) && !near(x, R, 1e-9) && !isNice(x, cijfers - 2 - orde(x)),
  );
}
// Hoeveel een schatting van de uitkomst mag afwijken: 10%. Een schatting met getallen die op één cijfer zijn
// afgerond, ligt bij deze vragen hoogstens 7% van de uitkomst af (zie s272schatten), en ook een nauwkeurigere
// schatting is dan goed.
const MARGE = 0.1;

// Eigen verhalen. a is een aantal met twee cijfers, b een bedrag of lengte. Bij b staat de orde van grootte.
const KEER = [
  {
    t: (a, b) =>
      `Een school koopt ${a} kaartjes voor een museum. Een kaartje kost ${b} euro. Schat hoeveel euro de kaartjes samen kosten.`,
    b: 0,
    post: 'euro',
  },
  {
    t: (a, b) =>
      `Een vrachtwagen rijdt ${a} keer dezelfde rit van ${b} km. Schat hoeveel km dat samen is.`,
    b: 1,
    post: 'km',
  },
  {
    t: (a, b) =>
      `Een tegel is ${b} cm breed. Je legt ${a} tegels naast elkaar. Schat hoe breed dat samen is.`,
    b: 1,
    post: 'cm',
  },
];
// Bij delen is b een klein aantal, dat je niet hoeft af te ronden.
const DEEL = [
  {
    t: (a, b) =>
      `Een klas haalt met een sponsorloop ${a} euro op. Het geld gaat eerlijk verdeeld naar ${b} goede doelen. Schat hoeveel euro elk doel krijgt.`,
    post: 'euro',
  },
  {
    t: (a, b) =>
      `Een boer oogst ${a} kg appels. Hij verdeelt ze eerlijk over ${b} kisten. Schat hoeveel kg appels er in elke kist gaan.`,
    post: 'kg',
  },
];

function s272schatten() {
  const deel = ri(0, 2) === 0,
    verhaal = coin() ? pick(deel ? DEEL : KEER) : null;
  const s = until(
    () => {
      if (deel) {
        // De ronde getallen delen makkelijk: B, de schatting E en A = B × E hebben elk één cijfer.
        const B = verhaal ? ri(3, 9) : rond(-1, 1),
          E = rond(verhaal ? 1 : 0, 2),
          A = rd(B * E, 9);
        if (!near(eenCijfer(A), A, 1e-9)) return null;
        const a = rondom(A, 3),
          b = verhaal ? B : rondom(B, 2);
        return { a, b, A, B, E, X: a / b };
      }
      const A = verhaal ? rd(ri(2, 9) * 10, 9) : rond(0, 2),
        B = verhaal ? rond(verhaal.b, verhaal.b) : rond(-1, 1),
        a = rondom(A, verhaal ? 2 : 3),
        b = rondom(B, verhaal ? 3 : pick([2, 3]));
      return { a, b, A, B, E: rd(A * B, 9), X: a * b };
    },
    (s) => {
      if (!s || s.E < 1) return false;
      const marge = MARGE * s.X,
        [lo, hi] = schatGrenzen(s.X, marge);
      // De browsertest typt 999 als fout antwoord, dus dat ligt nooit binnen de marge.
      return (
        Math.abs(s.E - s.X) <= 0.07 * s.X && lo <= s.E && s.E <= hi && Math.abs(999 - s.X) > marge
      );
    },
  );
  const { a, b, A, B, E, X } = s,
    marge = MARGE * X,
    [lo, hi] = schatGrenzen(X, marge),
    op = deel ? ':' : '×',
    post = verhaal ? verhaal.post : '',
    na = post ? ` ${post}` : '';
  // Wie de cijfers weglaat in plaats van afrondt, zoals 48,7 → 40.
  const afgekapt = [a, b].find((y) => !near(afkappen(y), eenCijfer(y), 1e-9)),
    Ef = deel ? afkappen(a) / afkappen(b) : afkappen(a) * afkappen(b);
  const vraag = verhaal ? verhaal.t(g(a), g(b)) : `Schat de uitkomst van ${g(a)} ${op} ${g(b)}.`;
  return {
    q: T(`${vraag} Rond daarvoor elk getal af en reken in je hoofd.`),
    fields: [SF('Schatting:', X, marge, post)],
    hint: 'Rond elk getal af op een rond getal met één cijfer, zoals 4,87 ≈ 5, 612 ≈ 600 of 0,392 ≈ 0,4. Reken daarmee uit in je hoofd, zonder Rekenhulp.',
    steps: [
      near(b, B, 1e-9)
        ? `Rond af op één cijfer: ${g(a)} ≈ ${g(A)}.`
        : `Rond elk getal af op één cijfer: ${g(a)} ≈ ${g(A)} en ${g(b)} ≈ ${g(B)}.`,
      `${g(A)} ${op} ${g(B)} = ${g(E)}`,
      `Je schatting is ${g(E)}${na}.`,
      `Met de Rekenhulp: ${g(a)} ${op} ${g(b)} ${isNice(X, 2) ? '=' : '≈'} ${g(rd(X, 2))}${na}.`,
      `Een schatting mag hoogstens 10% van de uitkomst afwijken. Elke schatting van ${g(lo)} tot en met ${g(hi)}${na} is goed.`,
    ],
    traps: [
      trap(
        'komma-verschoven',
        'Je schatting is 10 of 100 keer te groot of te klein. Let op de komma, en tel hoeveel cijfers je antwoord heeft.',
        (v) => [10, 100, 0.1, 0.01].some((k) => Math.abs(v[0] - k * X) <= k * marge),
      ),
      afgekapt !== undefined &&
        Math.abs(Ef - X) > marge &&
        trap(
          'afgekapt',
          `Je hebt cijfers weggelaten in plaats van afgerond. ${mt(g(afgekapt))} rond je af op ${mt(g(eenCijfer(afgekapt)))}, en niet op ${mt(g(afkappen(afgekapt)))}.`,
          (v) => near(v[0], Ef, 1e-6),
        ),
      trap(
        'schatting-te-ver',
        'Je schatting ligt te ver van de uitkomst. Rond elk getal af op één cijfer, zoals 4,87 ≈ 5 en 612 ≈ 600, en reken daarmee in je hoofd.',
        (v) => Number.isFinite(v[0]) && Math.abs(v[0] - X) > marge + 1e-9,
      ),
    ].filter(Boolean),
    // De Rekenhulp rekent de uitkomst na. Elk afgerond getal ligt hoogstens een halve eenheid van het
    // getal af, en de schatting ligt binnen de grenzen die de uitwerking noemt.
    v: () =>
      near(reken([a, deel ? ':' : '*', b]), X, 1e-9) &&
      [
        [a, A],
        [b, B],
      ].every(([y, Y]) => Math.abs(y - Y) <= 0.5 * 10 ** orde(Y) + 1e-9) &&
      near(deel ? E * B : E, deel ? A : A * B, 1e-9) &&
      lo <= E &&
      E <= hi &&
      Math.abs(E - X) <= marge,
  };
}

// --- 273 Welke uitkomst kan niet kloppen? ---

// Een berekening met een uitkomst zoals op de Rekenhulp. Bij klein is één getal kleiner dan 1: bij keer
// wordt de uitkomst dan kleiner, en bij delen groter. Bij delen kies je eerst de uitkomst, zodat de deling
// precies opgaat.
function berekening(soort, klein) {
  if (soort === 'keer') {
    const A = klein ? rond(-1, -1) : rond(0, 2),
      B = klein ? rond(1, 2) : rond(-1, 1),
      a = rondom(A, pick([2, 3])),
      b = rondom(B, 2),
      [p, q] = klein && coin() ? [b, a] : [a, b];
    return { op: '*', a: p, b: q, uit: rd(a * b, 9), E: rd(A * B, 9) };
  }
  const B = klein ? rond(-1, -1) : rond(0, 1),
    b = rondom(B, 2),
    q = rondom(rond(0, 2), 2),
    a = rd(b * q, 9);
  return { op: ':', a, b, uit: q, E: rd(eenCijfer(a) / B, 9) };
}
const som = (c, uit) => `${g(c.a)} ${c.op === '*' ? '×' : ':'} ${g(c.b)} = ${g(uit)}`;
const schatting = (c) =>
  `${g(eenCijfer(c.a))} ${c.op === '*' ? '×' : ':'} ${g(eenCijfer(c.b))} = ${g(c.E)}`;

function s273kanNiet() {
  const { fout, k, rest } = until(
    () => ({
      fout: berekening(pick(['keer', 'deel']), false),
      k: pick([-2, -1, 1, 2]),
      rest: [
        berekening(pick(['keer', 'deel']), true),
        berekening('keer', false),
        berekening('deel', false),
      ],
    }),
    ({ fout, k, rest }) => {
      const toon = rd(fout.uit * 10 ** k, 9),
        alle = [fout, ...rest],
        r = toon / fout.E,
        // Alleen bij de eerste van rest is een getal kleiner dan 1: daar gaat de valkuil kleiner-dan-1 over.
        [klein, ...gewoon] = rest;
      return (
        alle.every(
          (c) =>
            isNice(c.E, 4) &&
            c.E > 0 &&
            isNice(c.uit, 4) &&
            c.uit / c.E >= 0.7 &&
            c.uit / c.E <= 1.4,
        ) &&
        [fout, ...gewoon].every((c) => c.a >= 1 && c.b >= 1) &&
        (klein.op === '*' ? Math.min(klein.a, klein.b) < 1 : klein.b < 1) &&
        isNice(toon, 6) &&
        toon >= 0.001 &&
        toon < 100000 &&
        (r >= 5 || r <= 0.2) &&
        new Set([som(fout, toon), ...rest.map((c) => som(c, c.uit))]).size === 4
      );
    },
  );
  const toon = rd(fout.uit * 10 ** k, 9),
    [klein] = rest,
    raw = [som(fout, toon), ...rest.map((c) => som(c, c.uit))],
    opts = raw.map((s) => T(s)),
    mc = MC(opts, 0);
  // Per keuze de uitwerking, en bij een uitkomst die wel kan kloppen de melding met de schatting.
  const regel = new Map([
    [
      opts[0],
      `Bij ${g(fout.a)} ${fout.op === '*' ? '×' : ':'} ${g(fout.b)} schat je ${schatting(fout)}. De uitkomst ${g(toon)} is ${10 ** Math.abs(k)} keer te ${k > 0 ? 'groot' : 'klein'}, dus die kan niet kloppen.`,
    ],
    ...rest.map((c, i) => [
      opts[i + 1],
      `Bij ${g(c.a)} ${c.op === '*' ? '×' : ':'} ${g(c.b)} schat je ${schatting(c)}. De uitkomst ${g(c.uit)} is ongeveer zo groot als je schatting, dus die kan kloppen.`,
    ]),
  ]);
  const melding = new Map(
    rest.map((c, i) => [
      opts[i + 1],
      `Deze uitkomst kan wel kloppen. Schat: ${mt(schatting(c))}, en dat ligt dicht bij ${mt(g(c.uit))}.`,
    ]),
  );
  return {
    q: T(
      'Vier leerlingen maken een berekening met de Rekenhulp. Welke uitkomst kan niet kloppen? Controleer het met een schatting.',
    ),
    mc,
    hint: 'Maak bij elke berekening een schatting: rond elk getal af op één cijfer en reken in je hoofd. Ligt een uitkomst ver van je schatting, dan kan die niet kloppen.',
    steps: [
      ...mc.opts.map((o) => regel.get(o)),
      'De komma staat bij die uitkomst op de verkeerde plek.',
    ],
    traps: [
      {
        id: 'kleiner-dan-1',
        f: (v) => v[0] === opts[1],
        m:
          klein.op === '*'
            ? `Deze uitkomst kan wel kloppen. Keer een getal kleiner dan 1 maakt een getal kleiner. Schat: ${mt(schatting(klein))}.`
            : `Deze uitkomst kan wel kloppen. Delen door een getal kleiner dan 1 maakt een getal groter. Schat: ${mt(schatting(klein))}.`,
      },
      {
        // De melding noemt de schatting bij de gekozen uitkomst (zie findTrap in answers.js).
        id: 'kan-wel-kloppen',
        f: (v) => v[0] === opts[2] || v[0] === opts[3],
        m: 'Deze uitkomst kan wel kloppen: hij ligt dicht bij een schatting. Schat bij elke berekening de uitkomst.',
        melding: (vals) => melding.get(mc.opts[+vals[0]]) ?? 'Deze uitkomst kan wel kloppen.',
      },
    ],
    // De Rekenhulp rekent elke berekening na: drie uitkomsten kloppen, en de foute is precies 10 of 100 keer te
    // groot of te klein.
    v: () => {
      const na = (c) => reken([c.a, c.op, c.b]);
      return (
        rest.every((c) => near(na(c), c.uit, 1e-9)) &&
        !near(na(fout), toon, 1e-6) &&
        near(na(fout) * 10 ** k, toon, 1e-6) &&
        rest.every((c) => c.uit / c.E >= 0.7 && c.uit / c.E <= 1.4)
      );
    },
  };
}

// Schatten doe je zonder rekenmachine: de schatting controleert juist wat de rekenmachine geeft (#269).
const zonderRekenhulp = (gen) =>
  Object.defineProperty((...args) => ({ ...gen(...args), rek: false }), 'name', {
    value: gen.name,
  });

export default {
  slug: 'rekenhulp-en-schatten',
  title: 'Rekenhulp en schatten',
  intro:
    'Een lange berekening met kommagetallen reken je uit met de Rekenhulp. Hier leer je haakjes, de twee soorten min en een deelstreep goed intikken, en een uitkomst afronden. Ook leer je schatten, zodat je ziet of een uitkomst kan kloppen.',
  description:
    'Rekenhulp en schatten oefenen: haakjes, negatieve getallen, een deelstreep, afronden op twee decimalen en schatten. Gratis met uitleg en hints.',
  videos: {},
  skills: [
    [269, 'Berekeningen met haakjes en negatieve getallen', s269haakjes],
    [270, 'Een berekening met een deelstreep', s270deelstreep],
    [271, 'Afronden na een berekening', s271afronden],
    [272, 'Een uitkomst schatten', zonderRekenhulp(s272schatten)],
    [273, 'Welke uitkomst kan niet kloppen?', zonderRekenhulp(s273kanNiet)],
  ],
  learn: [
    {
      t: 'Rekenen met de Rekenhulp',
      p: [
        'Een lange berekening met kommagetallen reken je uit met de Rekenhulp, onderaan het oefenscherm. Tik de berekening in zoals hij er staat. De Rekenhulp houdt zich aan de rekenvolgorde: eerst wat tussen haakjes staat, dan keer en delen, en dan plus en min.',
        'Er zijn twee soorten min. De aftrekmin staat tussen twee getallen: 7 - 3. De negatieve min hoort bij een negatief getal, zoals -3. In 7 - -3 staan ze allebei. Tik ze dan ook allebei in.',
        'Op sommige apparaten staat een punt in plaats van een komma. Schrijf je antwoord met een komma.',
      ],
      ex: {
        q: T('Bereken -2,4 × (3,15 - -1,6).'),
        steps: [
          'Reken eerst uit wat tussen haakjes staat.',
          '-2,4 × (3,15 - -1,6) =',
          '-2,4 × 4,75 = -11,4',
          'Op de Rekenhulp tik je de haakjes en elke min mee in.',
        ],
      },
      watch:
        'Vergeet de haakjes niet. Zonder haakjes rekent de Rekenhulp -2,4 × 3,15 - -1,6 uit, en dat is iets anders.',
    },
    {
      t: 'Een deelstreep',
      p: [
        'Een deelstreep werkt als haakjes. Je rekent eerst de teller (boven de streep) en de noemer (onder de streep) uit, en dan deel je.',
        'Op de Rekenhulp zet je daarom haakjes om de teller en om de noemer als daar een som staat.',
      ],
      ex: {
        q: T('Bereken {9,45/2,6 + 1,9}.'),
        steps: [
          'Reken eerst de noemer uit: 2,6 + 1,9 = 4,5',
          '9,45 : 4,5 = 2,1',
          'Op de Rekenhulp tik je 9,45 : (2,6 + 1,9).',
        ],
      },
      watch:
        'Tik je 9,45 : 2,6 + 1,9 in, dan deelt de Rekenhulp alleen door 2,6. Je krijgt dan 5,53... en dat is fout.',
    },
    {
      t: 'Afronden na een berekening',
      p: [
        'Komt er een lange uitkomst uit, dan rond je af zoals de vraag zegt. Tik de hele berekening in één keer in en rond pas aan het eind af.',
        'Bij een afgeronde uitkomst schrijf je ≈. De drie puntjes in 24,7568... betekenen dat er nog meer decimalen volgen.',
      ],
      ex: {
        q: T('Bereken 17,3 : 2,9 × 4,15. Rond af op twee decimalen.'),
        steps: [
          '17,3 : 2,9 × 4,15 = 24,7568...',
          'Je kijkt naar de derde decimaal: dat is een 6. Je rondt dus naar boven af.',
          '24,7568... ≈ 24,76',
        ],
      },
      watch:
        'Rond niet tussendoor af. Met 17,3 : 2,9 ≈ 5,97 krijg je 5,97 × 4,15 = 24,7755 ≈ 24,78, en dat is net fout.',
    },
    {
      t: 'Schatten',
      p: [
        'Met een schatting weet je ongeveer hoe groot een uitkomst is. Rond elk getal af op een rond getal met één cijfer, zoals 4,87 ≈ 5 of 612 ≈ 600, en reken dan in je hoofd.',
        'Bij een vraag die om een schatting vraagt, is elk getal goed dat hoogstens 10% van de uitkomst afwijkt.',
        'Met een schatting controleer je ook een uitkomst van de Rekenhulp. Ligt die ver van je schatting, dan is er iets fout gegaan, zoals een komma op de verkeerde plek.',
      ],
      ex: {
        q: T('Schat de uitkomst van 38,6 × 5,12.'),
        steps: [
          'Rond elk getal af op één cijfer: 38,6 ≈ 40 en 5,12 ≈ 5.',
          '40 × 5 = 200',
          'Je schatting is 200. Met de Rekenhulp: 38,6 × 5,12 = 197,632.',
        ],
      },
      ex2: {
        q: T('Iemand rekent 0,52 × 71 uit met de Rekenhulp en krijgt 369,2. Kan dat kloppen?'),
        steps: [
          'Schat: 0,5 × 70 = 35.',
          '369,2 is ongeveer 10 keer zo groot. De uitkomst kan dus niet kloppen: de komma staat op de verkeerde plek.',
          '0,52 × 71 = 36,92',
        ],
      },
      watch:
        'Rond niet te nauwkeurig af. Met 38,6 ≈ 39 en 5,12 ≈ 5,1 kun je het niet meer makkelijk in je hoofd uitrekenen.',
    },
  ],
};
