// Onderwerp: Rekenen in situaties. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
// Rekenen bij een verhaal: naar boven of naar beneden afronden, eerst de eenheden gelijk maken,
// rekenen met miljoen en miljard, en een verhaal in een paar stappen. Zoals in de methode: × en :,
// getallen met een komma, ≈ bij een afgeronde uitkomst en grote getallen met een spatie per drie
// cijfers.
import { ri, pick, coin, near, rd, isNice, d, until } from '../math.js';
import { F, RF, H, euro, group, miss, trap } from './shared.js';
import { T } from '../typeset.js';

// Een getal met een komma, en vanaf 10 000 een spatie per drie cijfers.
const g = (x) => group(d(x));
// T zet een losse letter cursief, als variabele. Hier is m altijd de eenheid meter, dus rechtop.
const TM = (s) => T(s).replace(/<span class="v">m<\/span>/g, 'm');
// Een stap van de uitwerking met de eenheid meter.
const HM = (s) => H(TM(s));
// Een uitkomst die niet precies uitkomt, met drie puntjes: 2,82... Komt hij precies uit op k
// decimalen, dan zonder puntjes.
function dots(x, k = 2) {
  if (isNice(x, k)) return g(x);
  const s = x.toFixed(k + 4);
  return `${group(s.slice(0, s.indexOf('.') + k + 1).replace('.', ','))}...`;
}
// Een afgerond getal met precies n decimalen, ook als de laatste een 0 is: 8,0 en 32,90.
const vast = (x, n) => rd(x, n).toFixed(n).replace('.', ',');
// De zin bij een vraag over geld die je moet afronden.
const centen = (fs) => (fs.some((f) => f.round != null) ? ' Rond af op centen.' : '');
// Een aantal dat niet heel is, maar wel bij de deling hoort: de leerling heeft niet afgerond.
const nietHeel = (i, q) => (v) =>
  Number.isFinite(v[i]) && !Number.isInteger(v[i]) && Math.abs(v[i] - q) < 1;
const NIET_HEEL =
  'Je telt hier hele dingen, dus het antwoord is een heel getal. Kijk in het verhaal of je naar boven of naar beneden afrondt.';
const OMHOOG_M =
  'Kijk wat het verhaal vraagt: hoeveel er nodig zijn. Dan moet alles passen, ook de rest. Rond dus naar boven af, ook als het eerste cijfer achter de komma kleiner is dan 5.';
const OMLAAG_M =
  'Kijk wat het verhaal vraagt: hoeveel je kunt maken of kopen. Voor nog één is er te weinig over. Rond dus naar beneden af, ook als het eerste cijfer achter de komma 5 of meer is.';

// --- 274 Naar boven of naar beneden afronden ---

// Eigen verhalen bij delen met een rest. Bij OMHOOG vraag je hoeveel er nodig zijn, bij OMLAAG
// hoeveel je kunt maken of kopen. N is de hoeveelheid en c wat er in één past of voor één nodig is.
// fmt schrijft een hoeveelheid, veel is wat je telt (achter het veld), en stap zegt wat k stuks
// opleveren, met de berekening p erin.
const OMHOOG = [
  {
    N: () => ri(95, 260),
    c: () => pick([48, 50, 52, 56]),
    t: (N, c) =>
      `Voor een schoolreis gaan ${N} leerlingen met de bus. In een bus passen ${c} leerlingen. Hoeveel bussen zijn er nodig?`,
    veel: 'bussen',
    stap: (k, p) => `In ${k} bussen passen ${p} leerlingen.`,
  },
  {
    N: () => ri(38, 130),
    c: () => pick([6, 8, 10]),
    t: (N, c) =>
      `Op een feest komen ${N} gasten. Aan een tafel passen ${c} gasten. Hoeveel tafels zijn er nodig?`,
    veel: 'tafels',
    stap: (k, p) => `Aan ${k} tafels passen ${p} gasten.`,
  },
  {
    N: () => ri(110, 400),
    c: () => pick([6, 10, 12]),
    t: (N, c) =>
      `Een boer wil ${N} eieren in dozen doen. In een doos passen ${c} eieren. Hoeveel dozen heeft hij nodig voor alle eieren?`,
    veel: 'dozen',
    stap: (k, p) => `In ${k} dozen passen ${p} eieren.`,
  },
  {
    N: () => ri(21, 60),
    c: () => pick([3, 4, 5, 6]),
    t: (N, c) =>
      `Een scoutinggroep van ${N} kinderen gaat kamperen. In een tent slapen ${c} kinderen. Hoeveel tenten zijn er nodig?`,
    veel: 'tenten',
    stap: (k, p) => `In ${k} tenten slapen ${p} kinderen.`,
  },
  {
    N: () => ri(20, 90),
    c: () => pick([6, 7.5, 8, 12.5]),
    t: (N, c) =>
      `Je wilt een schutting van ${N} m² verven. Met een blik verf kun je ${d(c)} m² verven. Hoeveel blikken verf heb je nodig?`,
    veel: 'blikken',
    stap: (k, p) => `Met ${k} blikken kun je ${p} m² verven.`,
  },
];
const OMLAAG = [
  {
    N: () => pick([20, 25, 30, 35, 40, 50]),
    c: () => pick([7.5, 8.95, 9.5, 11.25, 12.5]),
    fmt: euro,
    t: (N, c) =>
      `Je hebt ${euro(N)} euro. Een kaartje voor de bioscoop kost ${euro(c)} euro. Hoeveel kaartjes kun je kopen?`,
    veel: 'kaartjes',
    stap: (k, p) => `${k} kaartjes kosten ${p} euro.`,
  },
  {
    N: () => ri(8, 40) / 2,
    c: () => pick([0.4, 0.45, 0.6, 0.75]),
    t: (N, c) =>
      `Een bakker heeft ${d(N)} kg meel. Voor een brood is ${d(c)} kg meel nodig. Hoeveel broden kan hij bakken?`,
    veel: 'broden',
    stap: (k, p) => `Voor ${k} broden is ${p} kg meel nodig.`,
  },
  {
    N: () => ri(12, 60),
    c: () => pick([0.3, 0.35, 0.4, 0.45]),
    t: (N, c) =>
      `Een imker heeft ${N} liter honing. In een pot past ${d(c)} liter. Hoeveel potten kan hij helemaal vullen?`,
    veel: 'potten',
    stap: (k, p) => `In ${k} potten past ${p} liter.`,
  },
  {
    N: () => ri(200, 600),
    c: () => ri(12, 28),
    t: (N, c) =>
      `Een printer heeft nog inkt voor ${N} bladzijden. Een werkstuk heeft ${c} bladzijden. Hoeveel werkstukken kun je helemaal printen?`,
    veel: 'werkstukken',
    stap: (k, p) => `Voor ${k} werkstukken heb je ${p} bladzijden nodig.`,
  },
  {
    N: () => ri(50, 200),
    c: () => pick([7, 9, 11, 12]),
    t: (N, c) =>
      `Een bloemist heeft ${N} rozen. In een boeket gaan ${c} rozen. Hoeveel boeketten kan ze maken?`,
    veel: 'boeketten',
    stap: (k, p) => `Voor ${k} boeketten heb je ${p} rozen nodig.`,
  },
];

function s274afronden() {
  const op = coin(),
    vraagKant = coin(),
    s = pick(op ? OMHOOG : OMLAAG),
    fmt = s.fmt || g;
  const [N, c] = until(
    () => [s.N(), s.c()],
    // Er blijft een rest over, en er zijn er minstens twee.
    ([N, c]) => !isNice(N / c, 0) && N / c > 2,
  );
  const q = N / c,
    lo = Math.floor(q),
    hi = lo + 1,
    ans = op ? hi : lo,
    other = op ? lo : hi,
    keer = (k) => `${k} × ${fmt(c)} = ${fmt(rd(k * c, 6))}`,
    kant = op ? 'naar boven' : 'naar beneden',
    i = vraagKant ? 1 : 0;
  const fields = [
    ...(vraagKant
      ? [
          {
            sel: ['naar boven', 'naar beneden'],
            a: kant,
            pre: 'Je rondt',
            post: 'af.',
            label: 'Naar boven of naar beneden afronden',
          },
        ]
      : []),
    { ...F('Antwoord:', ans, s.veel), br: vraagKant },
  ];
  return {
    q: TM(s.t(N, c)),
    fields,
    hint: 'Deel eerst. Kijk dan in het verhaal hoe je afrondt. Moet alles passen, dan rond je naar boven af. Vraagt het verhaal hoeveel je kunt maken of kopen, dan rond je naar beneden af.',
    steps: [
      `${fmt(N)} : ${fmt(c)} = ${dots(q)}`,
      op
        ? `${s.stap(lo, keer(lo))} Dat is te weinig.`
        : `${s.stap(hi, keer(hi))} Dat is meer dan er is.`,
      `Je rondt dus ${kant} af: ${ans} ${s.veel}.`,
    ].map(HM),
    traps: [
      trap(
        'verkeerde-kant-afgerond',
        op ? OMHOOG_M : OMLAAG_M,
        vraagKant && ((v) => !!v[0] && v[0] !== kant),
        miss(i, [other], ans, 1e-9),
      ),
      trap(
        'keer-in-plaats-van-delen',
        'Je hebt vermenigvuldigd. Hier deel je de hele hoeveelheid door wat er in één past of voor één nodig is.',
        miss(i, [N * c], ans, 1e-6),
      ),
      { id: 'niet-afgerond', f: nietHeel(i, q), m: NIET_HEEL },
    ].filter(Boolean),
    // Controle met vermenigvuldigen: past het precies, of is er één te weinig?
    v: () =>
      op
        ? (ans - 1) * c < N - 1e-9 && ans * c >= N - 1e-9
        : ans * c <= N + 1e-9 && (ans + 1) * c > N + 1e-9,
  };
}

// --- 275 Eenheden gelijk maken ---

// Eigen verhalen. L is in meter, s in cm. op zegt of je naar boven afrondt (nodig) of naar beneden
// (kunnen maken).
const LENGTE = [
  {
    L: () => ri(4, 30) / 2,
    s: () => pick([35, 40, 45, 55, 60, 70, 75, 80]),
    t: (L, s) =>
      `Een rol lint is ${d(L)} m lang. Voor een cadeau knip je er een stuk van ${s} cm af. Voor hoeveel cadeaus heb je genoeg lint?`,
    veel: 'cadeaus',
    op: false,
    rond: 'Het laatste stuk is te kort voor een cadeau',
  },
  {
    L: () => ri(4, 12) / 2,
    s: () => pick([15, 20, 25, 30, 35, 40, 45]),
    t: (L, s) =>
      `Een lange plank is ${d(L)} m. Je zaagt er stukken van ${s} cm van. Hoeveel stukken van ${s} cm krijg je?`,
    veel: 'stukken',
    op: false,
    rond: 'Het laatste stuk is te kort',
  },
  {
    L: () => ri(6, 30),
    s: () => pick([30, 40, 45, 60]),
    t: (L, s) =>
      `Een tuinpad is ${L} m lang. Een tegel is ${s} cm lang. Hoeveel tegels leg je achter elkaar voor het hele pad?`,
    veel: 'tegels',
    op: true,
    rond: 'Ook het laatste stukje pad moet een tegel krijgen',
  },
];
// V is in m³, c in liter. Bij de regenton vul je hele gieters, dus naar beneden afronden. Het
// zwembadje komt precies uit.
const INHOUD = [
  {
    V: () => ri(12, 45) / 100,
    c: () => pick([5, 6, 8, 12]),
    t: (V, c) =>
      `Een regenton heeft een inhoud van ${d(V)} m³. Hoeveel gieters van ${c} liter kun je ermee helemaal vullen?`,
    veel: 'gieters',
    precies: false,
  },
  {
    V: () => ri(3, 12) / 2,
    c: () => pick([12, 15, 16, 20, 24, 25]),
    t: (V, c) =>
      `Een zwembadje heeft een inhoud van ${d(V)} m³. Een tuinslang geeft ${c} liter water per minuut. Hoeveel minuten duurt het om het zwembadje te vullen?`,
    veel: 'minuten',
    precies: true,
  },
];
// Per minuut iets maken, gedurende een aantal uren.
const PER_MINUUT = [
  {
    t: (c, U) =>
      `Een machine vult ${c} flessen per minuut. Hoeveel flessen vult de machine in ${d(U)} uur?`,
    veel: 'flessen',
  },
  {
    t: (c, U) =>
      `Een bakkerij maakt ${c} broodjes per minuut. Hoeveel broodjes maakt de bakkerij in ${d(U)} uur?`,
    veel: 'broodjes',
  },
  {
    t: (c, U) =>
      `Een roltrap vervoert ${c} mensen per minuut. Hoeveel mensen vervoert de roltrap in ${d(U)} uur?`,
    veel: 'mensen',
  },
];
// Hoe lang iets duurt, in uren en minuten.
const DUUR = [
  (c, N) =>
    `Een printer print ${c} bladzijden per minuut. Hoe lang doet de printer over ${g(N)} bladzijden? Geef je antwoord in uren en minuten.`,
  (c, N) =>
    `Een pomp pompt ${c} liter water per minuut weg. Hoe lang duurt het om ${g(N)} liter weg te pompen? Geef je antwoord in uren en minuten.`,
];

// De foute aantallen bij een fout in de eenheden: wat de deling geeft met de verkeerde factor f,
// en die uitkomst naar beneden en naar boven afgerond.
const foutDelen = (x, f, s) => [(x * f) / s, Math.floor((x * f) / s), Math.ceil((x * f) / s)];
// Een valkuil voor een deling met de verkeerde eenheid: de uitkomst zelf of afgerond.
const eenheidTrap = (id, m, i, x, fs, s, ans) =>
  trap(
    id,
    m,
    ...fs.map((f) => miss(i, [(x * f) / s], ans, 0.0051)),
    ...fs.map((f) => miss(i, foutDelen(x, f, s).slice(1), ans, 1e-9)),
  );

function lengte() {
  const s = pick(LENGTE);
  const [L, st] = until(
    () => [s.L(), s.s()],
    ([L, st]) => !isNice((L * 100) / st, 0) && (L * 100) / st > 3,
  );
  const cm = rd(L * 100, 6),
    q = cm / st,
    ans = s.op ? Math.ceil(q) : Math.floor(q),
    other = s.op ? ans - 1 : ans + 1,
    kant = s.op ? 'naar boven' : 'naar beneden';
  return {
    q: TM(s.t(L, st)),
    fields: [F('Antwoord:', ans, s.veel)],
    hint: 'Maak eerst de eenheden gelijk: reken de meters om naar centimeters. Een meter is 100 cm. Deel daarna, en kijk in het verhaal hoe je afrondt.',
    steps: [
      `${d(L)} m = ${d(L)} × 100 = ${g(cm)} cm`,
      `${g(cm)} : ${st} = ${dots(q)}`,
      `${s.rond}, dus je rondt ${kant} af: ${ans} ${s.veel}.`,
    ].map(HM),
    traps: [
      eenheidTrap(
        'eenheden-niet-gelijk',
        'Maak eerst de eenheden gelijk: reken de meters om naar centimeters. Daarna deel je.',
        0,
        L,
        [1],
        st,
        ans,
      ),
      eenheidTrap(
        'verkeerd-omgerekend',
        'Een meter is 100 cm. Vermenigvuldig het aantal meters dus met 100.',
        0,
        L,
        [10, 1000],
        st,
        ans,
      ),
      trap('verkeerde-kant-afgerond', s.op ? OMHOOG_M : OMLAAG_M, miss(0, [other], ans, 1e-9)),
      { id: 'niet-afgerond', f: nietHeel(0, q), m: NIET_HEEL },
    ].filter(Boolean),
    // Controle met vermenigvuldigen, in hele centimeters.
    v: () =>
      s.op
        ? (ans - 1) * st < cm && ans * st >= cm
        : ans * st <= cm && (ans + 1) * st > cm && Number.isInteger(cm),
  };
}

function inhoud() {
  const s = pick(INHOUD);
  const [V, c] = until(
    () => [s.V(), s.c()],
    ([V, c]) => isNice((V * 1000) / c, 0) === s.precies && (V * 1000) / c > 3,
  );
  const liter = rd(V * 1000, 6),
    q = liter / c,
    ans = Math.floor(q);
  return {
    q: TM(s.t(V, c)),
    fields: [F('Antwoord:', ans, s.veel)],
    hint: 'Maak eerst de eenheden gelijk: reken de m³ om naar liter. 1 m³ is 1000 liter.',
    steps: [
      `${d(V)} m³ = ${d(V)} × 1000 = ${g(liter)} liter`,
      `${g(liter)} : ${c} = ${dots(q)}`,
      s.precies
        ? `Het duurt ${ans} minuten.`
        : `De laatste gieter is niet vol, dus je rondt naar beneden af: ${ans} gieters.`,
    ].map(HM),
    traps: [
      eenheidTrap(
        'eenheden-niet-gelijk',
        'Maak eerst de eenheden gelijk: reken de m³ om naar liter. Daarna deel je.',
        0,
        V,
        [1],
        c,
        ans,
      ),
      eenheidTrap(
        'verkeerd-omgerekend',
        '1 m³ is 1000 liter. Vermenigvuldig het aantal m³ dus met 1000.',
        0,
        V,
        [10, 100],
        c,
        ans,
      ),
      !s.precies && trap('verkeerde-kant-afgerond', OMLAAG_M, miss(0, [ans + 1], ans, 1e-9)),
      { id: 'niet-afgerond', f: nietHeel(0, q), m: NIET_HEEL },
    ].filter(Boolean),
    // Controle met vermenigvuldigen: zoveel keer c liter past in de inhoud, één keer meer niet.
    v: () => ans * c <= liter + 1e-9 && (s.precies ? near(ans * c, liter) : (ans + 1) * c > liter),
  };
}

const UUR_100 = 'Een uur heeft 60 minuten, en niet 100. Vermenigvuldig het aantal uren dus met 60.';
function perMinuut() {
  const s = pick(PER_MINUUT),
    c = ri(12, 85),
    U = pick([0.75, 1.25, 1.5, 2.25, 2.5, 2.75, 3.5, 4.5]),
    min = U * 60,
    ans = min * c,
    // 3,5 uur gelezen als 3 uur en 50 minuten.
    alsMinuten = Math.floor(U) * 60 + Math.round((U % 1) * 100);
  return {
    q: T(s.t(c, U)),
    fields: [F('Antwoord:', ans, s.veel)],
    hint: 'Maak eerst de eenheden gelijk: reken de uren om naar minuten. Een uur heeft 60 minuten.',
    steps: [
      `${d(U)} uur = ${d(U)} × 60 = ${min} minuten`,
      `${min} × ${c} = ${g(ans)}`,
      `Dat zijn ${g(ans)} ${s.veel}.`,
    ],
    traps: [
      trap(
        'eenheden-niet-gelijk',
        'Maak eerst de eenheden gelijk: reken de uren om naar minuten. Daarna vermenigvuldig je.',
        miss(0, [U * c], ans, 1e-6),
      ),
      trap('verkeerd-omgerekend', UUR_100, miss(0, [U * 100 * c, alsMinuten * c], ans, 1e-6)),
    ].filter(Boolean),
    // Controle andersom: hoeveel per uur, en dan keer het aantal uren.
    v: () => near(c * 60 * U, ans) && near(ans / c / 60, U),
  };
}

function duur() {
  const t = pick(DUUR),
    c = pick([12, 15, 18, 20, 24, 25, 30]);
  const M = until(
    () => ri(65, 250),
    (M) => M % 60 !== 0,
  );
  const N = c * M,
    h = Math.floor(M / 60),
    mm = M % 60,
    // De uren als kommagetal, met de cijfers achter de komma gelezen als minuten.
    alsKomma = Math.round(((M / 60) % 1) * 100);
  return {
    q: T(t(c, N)),
    fields: [F('Dat duurt', h, 'uur'), F('en', mm, 'minuten')],
    hint: 'Deel eerst: dan weet je hoeveel minuten het duurt. Een uur heeft 60 minuten. Haal er zo vaak mogelijk 60 minuten af: dat zijn de uren.',
    steps: [
      `${g(N)} : ${c} = ${M} minuten`,
      `${M} minuten = ${h * 60} + ${mm} minuten`,
      `${h * 60} minuten is ${h} uur. Het duurt dus ${h} uur en ${mm} minuten.`,
    ],
    traps: [
      {
        id: 'minuten-niet-omgerekend',
        f: (v) => v[0] === M || (v[0] === 0 && v[1] === M),
        m: 'Reken de minuten om naar uren en minuten. Een uur heeft 60 minuten: haal er zo vaak mogelijk 60 minuten af.',
      },
      {
        id: 'uren-als-kommagetal',
        f: (v) =>
          (Number.isFinite(v[0]) && !Number.isInteger(v[0]) && Math.abs(v[0] - M / 60) < 0.0051) ||
          (v[0] === h && v[1] === alsKomma && alsKomma !== mm),
        m: 'Een uur heeft 60 minuten, en niet 100. De cijfers achter de komma van een aantal uren zijn dus geen minuten. Reken met de minuten.',
      },
    ],
    // Controle: zoveel minuten keer c per minuut geeft het aantal.
    v: () => (h * 60 + mm) * c === N && mm < 60,
  };
}

function s275eenheden() {
  const k = ri(0, 3);
  return k === 0 ? lengte() : k === 1 ? inhoud() : k === 2 ? perMinuut() : duur();
}

// --- 276 Rekenen met miljoen en miljard ---

const WOORD = { 6: 'miljoen', 9: 'miljard' };
const MET_CIJFERS = (w) =>
  `Achter het vak staat al het woord ${w}. Vul alleen het getal vóór het woord in.`;
const MILJARD = `Een miljard is 1000 miljoen. Kijk welk woord achter het vak staat.`;

// Een hoeveelheid per jaar, maand of dag, keer een aantal.
const KEER = [
  {
    a: () => ri(12, 95) / 10,
    n: () => ri(3, 15),
    w: 6,
    t: (a, n) =>
      `Een fabriek maakt per jaar ${d(a)} miljoen flessen. Hoeveel flessen maakt de fabriek in ${n} jaar?`,
    unit: 'flessen',
  },
  {
    a: () => ri(3, 29) / 2,
    n: () => ri(3, 12),
    w: 9,
    t: (a, n) =>
      `Een land geeft per jaar ${d(a)} miljard euro uit aan wegen. Hoeveel is dat in ${n} jaar?`,
    unit: 'euro',
  },
  {
    a: () => ri(15, 80) / 10,
    n: () => 12,
    w: 6,
    t: (a) =>
      `Een bakkerijketen verkoopt per maand ${d(a)} miljoen broden. Hoeveel broden zijn dat in een jaar?`,
    unit: 'broden',
  },
  {
    a: () => ri(12, 95) / 10,
    n: () => 7,
    w: 6,
    t: (a) =>
      `Een website heeft per dag ${d(a)} miljoen bezoekers. Hoeveel bezoekers zijn dat in een week?`,
    unit: 'bezoekers',
  },
];
function keer() {
  const s = pick(KEER),
    a = s.a(),
    n = s.n(),
    w = WOORD[s.w],
    ans = rd(n * a, 6);
  return {
    q: T(s.t(a, n)),
    fields: [F('Dat is', ans, `${w} ${s.unit}`)],
    hint: `Reken met het getal vóór het woord ${w}, en zet het woord achter je antwoord.`,
    steps: [`${n} × ${d(a)} = ${d(ans)}`, `Dat is ${d(ans)} ${w} ${s.unit}.`],
    traps: [
      trap('met-cijfers-geschreven', MET_CIJFERS(w), miss(0, [ans * 10 ** s.w], ans, 0.5)),
      trap('miljoen-en-miljard-verwisseld', MILJARD, miss(0, [ans * 1000, ans / 1000], ans, 1e-9)),
    ].filter(Boolean),
    // Controle met optellen: n keer a erbij.
    v: () => {
      let som = 0;
      for (let j = 0; j < n; j++) som += a;
      return near(som, ans, 1e-6);
    },
  };
}

// Een aantal per jaar in miljarden, gemiddeld per maand in miljoenen.
const PER_MAAND = [
  {
    t: (Y) =>
      `In een land worden per jaar ${d(Y)} miljard berichten verstuurd. Hoeveel berichten zijn dat gemiddeld per maand?`,
    unit: 'berichten',
  },
  {
    t: (Y) =>
      `De koeien in een land geven samen ${d(Y)} miljard liter melk per jaar. Hoeveel liter is dat gemiddeld per maand?`,
    unit: 'liter',
  },
  {
    t: (Y) =>
      `Een muziekapp speelt per jaar ${d(Y)} miljard liedjes af. Hoeveel liedjes zijn dat gemiddeld per maand?`,
    unit: 'liedjes',
  },
];
function perMaand() {
  const s = pick(PER_MAAND),
    M = ri(10, 95) * 10,
    Y = rd((12 * M) / 1000, 6),
    mln = rd(Y * 1000, 6);
  return {
    q: T(`${s.t(Y)} Geef je antwoord in miljoenen.`),
    fields: [F('Per maand:', M, `miljoen ${s.unit}`)],
    hint: 'Reken de miljarden eerst om naar miljoenen: een miljard is 1000 miljoen. Een jaar heeft 12 maanden.',
    steps: [
      `${d(Y)} miljard = ${d(Y)} × 1000 = ${g(mln)} miljoen`,
      `${g(mln)} : 12 = ${M}`,
      `Dat is gemiddeld ${M} miljoen ${s.unit} per maand.`,
    ],
    traps: [
      trap(
        'miljard-niet-omgerekend',
        'Je antwoord is nog in miljarden. Achter het vak staat miljoen: een miljard is 1000 miljoen.',
        miss(0, [Y / 12], M, 0.0051),
      ),
      trap('met-cijfers-geschreven', MET_CIJFERS('miljoen'), miss(0, [M * 1e6], M, 0.5)),
      trap(
        'niet-gedeeld',
        'Dit is het aantal in een heel jaar. Deel door 12, want een jaar heeft 12 maanden.',
        miss(0, [mln, Y], M, 1e-9),
      ),
    ].filter(Boolean),
    // Controle andersom: 12 maanden samen geven het aantal per jaar.
    v: () => near((M * 12) / 1000, Y, 1e-9),
  };
}

// Gemiddeld per dag, of van per dag naar een heel jaar, afgerond op één decimaal.
const PER_DAG = [
  {
    t: (Y) => `Een zoekmachine krijgt per jaar ${d(Y)} miljard vragen.`,
    unit: 'vragen',
  },
  {
    t: (Y) => `Mensen in een land betalen per jaar ${d(Y)} miljard keer met hun pinpas.`,
    unit: 'betalingen',
  },
];
const PER_JAAR = [
  {
    t: (a) => `Een betaalapp verwerkt per dag gemiddeld ${d(a)} miljoen betalingen.`,
    unit: 'betalingen',
  },
  {
    t: (a) => `De treinen in een land vervoeren per dag gemiddeld ${d(a)} miljoen reizigers.`,
    unit: 'reizigers',
  },
];
function perDag() {
  if (coin()) {
    const s = pick(PER_DAG);
    const Y = until(
      () => ri(15, 120) / 10,
      (Y) => !isNice((Y * 1000) / 365, 1),
    );
    const mln = rd(Y * 1000, 6),
      x = mln / 365,
      fields = [RF('Per dag:', x, 1, `miljoen ${s.unit}`)];
    return {
      q: T(
        `${s.t(Y)} Hoeveel ${s.unit} zijn dat gemiddeld per dag? Geef je antwoord in miljoenen, afgerond op één decimaal.`,
      ),
      fields,
      hint: 'Reken de miljarden eerst om naar miljoenen: een miljard is 1000 miljoen. Een jaar heeft 365 dagen.',
      steps: [
        `${d(Y)} miljard = ${d(Y)} × 1000 = ${g(mln)} miljoen`,
        `${g(mln)} : 365 = ${dots(x, 3)}`,
        `Dat is gemiddeld ongeveer ${vast(x, 1)} miljoen ${s.unit} per dag.`,
      ],
      traps: [
        trap(
          'miljard-niet-omgerekend',
          'Je antwoord is nog in miljarden. Achter het vak staat miljoen: een miljard is 1000 miljoen.',
          miss(0, [Y / 365], x, 0.0051, 0.05),
        ),
        trap('met-cijfers-geschreven', MET_CIJFERS('miljoen'), miss(0, [x * 1e6], x, 1e5)),
        trap(
          'gedeeld-door-12',
          'Je hebt het gemiddelde per maand berekend. Voor het gemiddelde per dag deel je door 365.',
          miss(0, [mln / 12], x, 0.05, 0.05),
        ),
      ].filter(Boolean),
      // Controle andersom: 365 dagen samen geven ongeveer het aantal per jaar.
      v: () => Math.abs((rd(x, 1) * 365) / 1000 - Y) <= (0.05 * 365) / 1000 + 1e-9,
    };
  }
  const s = pick(PER_JAAR);
  const a = until(
    () => ri(12, 95) / 10,
    (a) => !isNice((a * 365) / 1000, 1),
  );
  const mln = rd(a * 365, 6),
    y = mln / 1000,
    fields = [RF('Per jaar:', y, 1, `miljard ${s.unit}`)];
  return {
    q: T(
      `${s.t(a)} Hoeveel ${s.unit} zijn dat in een jaar van 365 dagen? Geef je antwoord in miljarden, afgerond op één decimaal.`,
    ),
    fields,
    hint: 'Vermenigvuldig met het aantal dagen in een jaar. Reken daarna de miljoenen om naar miljarden: 1000 miljoen is een miljard.',
    steps: [
      `${d(a)} miljoen × 365 = ${g(mln)} miljoen`,
      `${g(mln)} miljoen = ${g(mln)} : 1000 = ${dots(y, 3)} miljard`,
      `Dat is ongeveer ${vast(y, 1)} miljard ${s.unit} per jaar.`,
    ],
    traps: [
      trap(
        'miljoen-niet-omgerekend',
        'Je antwoord is nog in miljoenen. Achter het vak staat miljard: 1000 miljoen is een miljard.',
        miss(0, [mln], y, 0.5),
      ),
      trap('met-cijfers-geschreven', MET_CIJFERS('miljard'), miss(0, [y * 1e9], y, 1e8)),
    ].filter(Boolean),
    // Controle andersom: het aantal per jaar gedeeld door 365 geeft ongeveer het aantal per dag.
    v: () => Math.abs((rd(y, 1) * 1000) / 365 - a) <= (0.05 * 1000) / 365 + 1e-9,
  };
}

// Van een getal met een woord naar cijfers schuif je de komma naar rechts. Voor de controle: zo
// doe je het met de hand, met de cijfers als tekst.
function kommaNaarRechts(a, w) {
  const [heel, dec = ''] = String(a).split('.');
  return Number(heel + dec.padEnd(w, '0'));
}
function omschrijven() {
  const e = pick([6, 6, 9]),
    w = WOORD[e],
    a = pick([ri(12, 99) / 10, ri(101, 999) / 100, ri(12, 850)]),
    N = Math.round(a * 10 ** e),
    macht = g(10 ** e),
    // Een ander aantal cijfers: de komma te ver of te weinig verschoven.
    andere = [-3, -2, -1, 1, 2, 3];
  if (coin()) {
    return {
      q: T(`Schrijf ${d(a)} ${w} met cijfers.`),
      fields: [F(`${d(a)} ${w} =`, N)],
      hint: `Een miljoen is ${g(1e6)} en een miljard is ${g(1e9)}.`,
      steps: [`1 ${w} = ${macht}`, `${d(a)} × ${macht} = ${g(N)}`],
      traps: [
        trap(
          'komma-verkeerd-verschoven',
          `Een ${w} is ${macht}. Vermenigvuldig ${d(a)} met ${macht}: dan schuift de komma ${e} plaatsen naar rechts.`,
          miss(
            0,
            andere.map((k) => a * 10 ** (e + k)),
            N,
            1e-6,
          ),
        ),
      ].filter(Boolean),
      v: () => kommaNaarRechts(a, e) === N,
    };
  }
  return {
    q: T(`Schrijf ${g(N)} met het woord ${w}.`),
    fields: [F(`${g(N)} =`, a, w)],
    hint: `Een miljoen is ${g(1e6)} en een miljard is ${g(1e9)}. Deel door dat getal.`,
    steps: [`1 ${w} = ${macht}`, `${g(N)} : ${macht} = ${d(a)}`, `Dus ${g(N)} = ${d(a)} ${w}.`],
    traps: [
      trap('met-cijfers-geschreven', MET_CIJFERS(w), miss(0, [N], a, 0.5)),
      trap(
        'komma-verkeerd-verschoven',
        `Een ${w} is ${macht}. Deel door ${macht}: dan schuift de komma ${e} plaatsen naar links.`,
        miss(
          0,
          andere.map((k) => a * 10 ** k),
          a,
          1e-9,
        ),
      ),
    ].filter(Boolean),
    v: () => kommaNaarRechts(a, e) === N,
  };
}

function s276groot() {
  const k = ri(0, 3);
  return k === 0 ? keer() : k === 1 ? perMaand() : k === 2 ? perDag() : omschrijven();
}

// --- 277 Een verhaal in stappen ---

const STAP_VERGETEN =
  'Je bent een stap vergeten. Lees het verhaal nog eens: wat moet er allemaal mee?';

function uitje() {
  const [n, p, B] = until(
    () => [ri(22, 32), pick([12.5, 14.95, 17.5, 19.95, 22.5, 24.75]), ri(50, 96) * 5],
    ([n, p, B]) => !isNice(p + B / n, 2),
  );
  const P = rd(n * p, 2),
    S = rd(P + B, 2),
    x = S / n,
    fields = [RF('Per leerling:', x, 2, 'euro')];
  return {
    q: T(
      `Een klas van ${n} leerlingen gaat naar een pretpark. Een kaartje kost ${euro(p)} euro per leerling. De bus kost ${B} euro voor de hele klas. Wat kost het uitje per leerling?${centen(fields)}`,
    ),
    fields,
    steps: [
      `Kaartjes: ${n} × ${euro(p)} = ${euro(P)} euro`,
      `Samen met de bus: ${euro(P)} + ${B} = ${euro(S)} euro`,
      `Per leerling: ${euro(S)} : ${n} = ${dots(x, 4)} ≈ ${vast(x, 2)} euro`,
    ],
    traps: [
      trap(
        'stap-vergeten',
        'Je bent een stap vergeten. Tel eerst alles op: alle kaartjes en de bus. Deel dat door het aantal leerlingen.',
        miss(0, [B / n, S, P, p + B], x, 0.0051, 0.005),
      ),
    ].filter(Boolean),
    // Controle per leerling: het eigen kaartje plus een deel van de bus.
    v: () => near(p + B / n, x, 1e-9),
  };
}

function benzine() {
  const [D, k, pl] = until(
    () => [ri(12, 48) * 10, pick([12, 14, 15, 16, 18, 20]), pick([1.79, 1.85, 1.89, 1.95, 1.99])],
    ([D, k, pl]) => !isNice(D / k, 0) && !isNice((D / k) * pl, 2),
  );
  const L = D / k,
    x = L * pl,
    fields = [RF('De benzine kost', x, 2, 'euro')];
  return {
    q: T(
      `Een auto rijdt ${k} km op 1 liter benzine. Een liter benzine kost ${euro(pl)} euro. Wat kost de benzine voor een rit van ${D} km?${centen(fields)}`,
    ),
    fields,
    steps: [
      `Benzine: ${D} : ${k} = ${dots(L, 4)} liter`,
      `Kosten: ${dots(L, 4)} × ${euro(pl)} = ${dots(x, 4)} ≈ ${vast(x, 2)} euro`,
      'Je rekent door met de uitkomst die niet is afgerond, en rondt pas het antwoord af.',
    ],
    traps: [
      trap(
        'tussendoor-afgerond',
        'Je hebt tussendoor afgerond. Reken door met de uitkomst die niet is afgerond, en rond pas het antwoord af.',
        miss(0, [rd(L, 0) * pl, rd(L, 1) * pl, Math.floor(L) * pl], x, 0.0051, 0.005),
      ),
      trap(
        'stap-vergeten',
        'Reken eerst uit hoeveel liter benzine de auto gebruikt. Vermenigvuldig dat met de prijs per liter.',
        miss(0, [D * pl, L], x, 0.0051, 0.005),
      ),
    ].filter(Boolean),
    // Controle in een andere volgorde: eerst de prijs per km.
    v: () => near((pl / k) * D, x, 1e-9),
  };
}

function pakken() {
  const [n, s, c] = until(
    () => [ri(18, 90) * 10 + ri(0, 9), ri(2, 5), pick([10, 12, 25])],
    ([n, s, c]) => (n * s) % c !== 0,
  );
  const S = n * s,
    q = S / c,
    ans = Math.ceil(q);
  return {
    q: T(
      `Een school heeft ${n} leerlingen. Elke leerling krijgt ${s} schriften. Schriften zitten per ${c} in een pak. Hoeveel pakken moet de school bestellen?`,
    ),
    fields: [F('Antwoord:', ans, 'pakken')],
    steps: [
      `Schriften: ${n} × ${s} = ${g(S)}`,
      `Pakken: ${g(S)} : ${c} = ${dots(q)}`,
      `Elke leerling moet al zijn schriften krijgen, dus je rondt naar boven af: ${ans} pakken.`,
    ],
    traps: [
      trap('verkeerde-kant-afgerond', OMHOOG_M, miss(0, [ans - 1], ans, 1e-9)),
      trap(
        'stap-vergeten',
        'Je bent een stap vergeten. Reken eerst uit hoeveel schriften er in totaal nodig zijn.',
        miss(0, [Math.ceil(n / c), Math.floor(n / c), S], ans, 1e-9),
      ),
      { id: 'niet-afgerond', f: nietHeel(0, q), m: NIET_HEEL },
    ].filter(Boolean),
    // Controle met vermenigvuldigen: één pak minder is te weinig.
    v: () => (ans - 1) * c < S && ans * c >= S,
  };
}

const SPAREN = [
  ['een fiets', 25, 50],
  ['een spelcomputer', 30, 50],
  ['een telefoon', 15, 45],
  ['een skateboard', 9, 15],
];
function sparen() {
  const [wat, lo, hi] = pick(SPAREN);
  const [P, A, w] = until(
    () => [ri(lo, hi) * 10 - 1, ri(3, 12) * 5, pick([5, 7.5, 10, 12.5, 15])],
    ([P, A, w]) => !isNice((P - A) / w, 0) && (P - A) / w > 3 && (P - A) / w < 60,
  );
  const R = P - A,
    q = R / w,
    ans = Math.ceil(q),
    vorige = ans - 1;
  return {
    q: T(
      `Je spaart voor ${wat} van ${P} euro. Je hebt al ${A} euro. Elke week spaar je ${euro(w)} euro. Hoeveel weken moet je nog sparen?`,
    ),
    fields: [F('Antwoord:', ans, 'weken')],
    steps: [
      `Je moet nog ${P} - ${A} = ${R} euro sparen.`,
      `${R} : ${euro(w)} = ${dots(q)}`,
      `Na ${vorige} weken heb je ${vorige} × ${euro(w)} = ${euro(rd(vorige * w, 2))} euro gespaard. Dat is te weinig, dus je rondt naar boven af: ${ans} weken.`,
    ],
    traps: [
      trap('verkeerde-kant-afgerond', OMHOOG_M, miss(0, [vorige], ans, 1e-9)),
      trap(
        'stap-vergeten',
        'Je hebt al geld gespaard. Trek dat eerst af van de prijs. Deel daarna door wat je per week spaart.',
        miss(0, [P / w], ans, 0.0051),
        miss(0, [Math.ceil(P / w), Math.floor(P / w)], ans, 1e-9),
      ),
      { id: 'niet-afgerond', f: nietHeel(0, q), m: NIET_HEEL },
    ].filter(Boolean),
    // Controle met vermenigvuldigen: wat je in totaal hebt na ans weken, en na een week minder.
    v: () => A + ans * w >= P && A + (ans - 1) * w < P,
  };
}

function verf() {
  const [b, h, c, pr] = until(
    () => [
      ri(6, 16) / 2,
      pick([2.4, 2.5, 2.6, 2.8, 3]),
      pick([5, 6, 8, 10]),
      pick([14.95, 18.5, 22.95, 24.99, 29.5]),
    ],
    ([b, h, c]) => !isNice((b * h) / c, 0) && (b * h) / c > 1,
  );
  const A = rd(b * h, 6),
    q = A / c,
    k = Math.ceil(q),
    x = rd(k * pr, 2);
  return {
    q: TM(
      `Je verft een muur van ${d(b)} m breed en ${d(h)} m hoog. Met een blik verf kun je ${c} m² verven. Een blik kost ${euro(pr)} euro. Wat kost de verf?`,
    ),
    fields: [F('De verf kost', x, 'euro')],
    steps: [
      `Oppervlakte: ${d(b)} × ${d(h)} = ${d(A)} m²`,
      `Blikken: ${d(A)} : ${c} = ${dots(q)}`,
      `De hele muur moet geverfd worden, dus je rondt naar boven af: ${k} blikken.`,
      `Kosten: ${k} × ${euro(pr)} = ${euro(x)} euro`,
    ].map(HM),
    traps: [
      trap(
        'blikken-niet-afgerond',
        'Je kunt alleen hele blikken kopen. Rond het aantal blikken eerst naar boven af, en reken dan de prijs uit.',
        miss(0, [q * pr], x, 0.0051, 0.005),
      ),
      trap('verkeerde-kant-afgerond', OMHOOG_M, miss(0, [(k - 1) * pr], x, 1e-6)),
      trap(
        'stap-vergeten',
        'Je bent een stap vergeten. Reken uit hoeveel blikken je nodig hebt, en wat die samen kosten.',
        miss(0, [k, A * pr], x, 0.0051),
      ),
    ].filter(Boolean),
    // Controle: zoveel blikken zijn genoeg, één minder niet, en de prijs per blik klopt.
    v: () => k * c >= A && (k - 1) * c < A && near(x / k, pr, 1e-9),
  };
}

function s277stappen() {
  const q = pick([uitje, benzine, pakken, sparen, verf])();
  return {
    ...q,
    hint: 'Schrijf bij elke stap op wat je uitrekent. Rond pas aan het eind af. Een bedrag rond je af op centen, en een aantal op een heel getal dat in het verhaal past.',
  };
}

// Een alinea met de eenheid meter: met een span ervoor toont de uitleg hem als HTML.
const PM = (s) => `<span></span>${TM(s)}`;

export default {
  slug: 'rekenen-in-situaties',
  title: 'Rekenen in situaties',
  intro:
    'In een verhaal kijk je zelf hoe je rekent en hoe je afrondt. Hier leer je wanneer je naar boven of naar beneden afrondt, hoe je eerst de eenheden gelijk maakt en hoe je rekent met miljoenen en miljarden. Ook los je een verhaal op in een paar stappen.',
  description:
    'Rekenen in situaties oefenen: naar boven of beneden afronden, eenheden omrekenen, miljoen en miljard en verhaalsommen in stappen. Gratis met uitleg.',
  videos: {},
  skills: [
    [274, 'Naar boven of naar beneden afronden', s274afronden],
    [275, 'Eenheden gelijk maken', s275eenheden],
    [276, 'Rekenen met miljoen en miljard', s276groot],
    [277, 'Een verhaal in stappen', s277stappen],
  ],
  learn: [
    {
      t: 'Naar boven of naar beneden afronden',
      p: [
        'Als je in een verhaal deelt, komt er vaak geen heel getal uit. Kijk dan in het verhaal hoe je afrondt.',
        'Vraagt het verhaal hoeveel er nodig zijn? Dan moet alles passen, ook de rest. Je rondt naar boven af.',
        'Vraagt het verhaal hoeveel je kunt maken of kopen? Voor nog één is er te weinig. Je rondt naar beneden af.',
      ],
      ex: {
        q: T(
          "Een sportclub gaat met 46 kinderen naar een wedstrijd. In een auto passen 4 kinderen. Hoeveel auto's zijn er nodig?",
        ),
        steps: [
          '46 : 4 = 11,5',
          "In 11 auto's passen 11 × 4 = 44 kinderen. Dat is te weinig.",
          "Je rondt dus naar boven af: 12 auto's.",
        ],
      },
      ex2: {
        q: T('Je hebt 20 euro. Een pakje kaarten kost 3,50 euro. Hoeveel pakjes kun je kopen?'),
        steps: [
          '20 : 3,50 = 5,71...',
          '6 pakjes kosten 6 × 3,50 = 21 euro. Dat is meer dan je hebt.',
          'Je rondt dus naar beneden af: 5 pakjes.',
        ],
      },
      watch:
        "Rond niet zomaar af zoals je gewend bent. Bij 11,5 auto's heb je er 12 nodig, maar bij 5,71 pakjes kun je er maar 5 kopen.",
    },
    {
      t: 'Eenheden gelijk maken',
      p: [
        'Staan er in een verhaal verschillende eenheden, maak ze dan eerst gelijk. Daarna reken je.',
        PM('1 m = 100 cm, 1 m³ = 1000 liter en 1 uur = 60 minuten.'),
      ],
      ex: {
        q: TM(
          'Een rol tape is 8 m lang. Je knipt er stukken van 30 cm af. Hoeveel stukken kun je knippen?',
        ),
        steps: [
          '8 m = 8 × 100 = 800 cm',
          '800 : 30 = 26,66...',
          'Het laatste stuk is te kort, dus je rondt naar beneden af: 26 stukken.',
        ].map(HM),
      },
      ex2: {
        q: T(
          'Een machine verpakt 40 repen per minuut. Hoeveel repen verpakt de machine in 2,5 uur?',
        ),
        steps: ['2,5 uur = 2,5 × 60 = 150 minuten', '150 × 40 = 6000', 'Dat zijn 6000 repen.'],
      },
      watch:
        'Een uur heeft 60 minuten en niet 100. Dus 1,5 uur is 90 minuten, en niet 1 uur en 50 minuten.',
    },
    {
      t: 'Rekenen met miljoen en miljard',
      p: [
        `Een miljoen is ${g(1e6)} en een miljard is ${g(1e9)}. Een miljard is dus 1000 miljoen.`,
        'Met zulke grote getallen reken je met het getal vóór het woord. Het woord zet je achter je antwoord.',
      ],
      ex: {
        q: T('Een land geeft per jaar 6,4 miljard euro uit aan sport. Hoeveel is dat in 5 jaar?'),
        steps: ['5 × 6,4 = 32', 'Dat is 32 miljard euro.'],
      },
      ex2: {
        q: T(
          'In een land worden per jaar 3,6 miljard ritten met de bus gemaakt. Hoeveel ritten zijn dat gemiddeld per maand?',
        ),
        steps: [
          '3,6 miljard = 3,6 × 1000 = 3600 miljoen',
          '3600 : 12 = 300',
          'Dat is gemiddeld 300 miljoen ritten per maand.',
        ],
      },
      watch: `Vergeet het woord niet: 32 miljard is ${g(32e9)}, en geen 32.`,
    },
    {
      t: 'Een verhaal in stappen',
      p: [
        'Soms heb je meer dan één berekening nodig. Schrijf bij elke stap op wat je uitrekent.',
        'Rond pas aan het eind af. Een bedrag rond je af op centen. Een aantal is een heel getal: kijk in het verhaal of je naar boven of naar beneden afrondt.',
      ],
      ex: {
        q: T(
          'Een auto rijdt 15 km op 1 liter benzine. Een liter benzine kost 1,90 euro. Wat kost de benzine voor een rit van 260 km?',
        ),
        steps: [
          'Benzine: 260 : 15 = 17,333... liter',
          'Kosten: 17,333... × 1,90 = 32,933... ≈ 32,93 euro',
        ],
      },
      watch:
        'Rond niet tussendoor af. Met 17 liter krijg je 17 × 1,90 = 32,30 euro, en dat is te weinig.',
    },
  ],
};
