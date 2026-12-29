// Onderwerp: Exponentiële groei. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
// De formule N = b · g^t bij een verhaal, bij procenten en bij een tabel, een waarde en een toename
// berekenen, een grens zoeken door proberen, en lineair en exponentieel uit elkaar houden. De
// vermenigvuldigingsfactor zelf en procent op procent staan in Procentuele verandering.
import { ri, pick, coin, near, rd, isNice, d, until } from '../math.js';
import { F, RF, H, MC, needRound, group, dots, vast, groot, miss, trap, vtp } from './shared.js';
import { T, dt } from '../typeset.js';
import { roundTraps } from '../answers.js';
import { UF, metUitdrukking, groeiGetallen, NIET_GROEI } from '../uitdrukking.js';

// De tijdseenheden: elk of elke, het lidwoord, het woord na een getal en het gewone meervoud.
const TIJD = {
  kwartier: { elk: 'elk', art: 'het', na: 'kwartier', mv: 'kwartieren' },
  uur: { elk: 'elk', art: 'het', na: 'uur', mv: 'uren' },
  dag: { elk: 'elke', art: 'de', na: 'dagen', mv: 'dagen' },
  week: { elk: 'elke', art: 'de', na: 'weken', mv: 'weken' },
  maand: { elk: 'elke', art: 'de', na: 'maanden', mv: 'maanden' },
  jaar: { elk: 'elk', art: 'het', na: 'jaar', mv: 'jaren' },
};

// Eigen verhalen. L is de letter, e de tijdseenheid, begin de zin met de beginhoeveelheid, de waar het
// over gaat en post het woord achter een getal. maat zegt dat post een maat is, zoals kg: die staat ook
// in de antwoordzin. b is het bereik van de beginhoeveelheid en g dat van de groeifactor. Elke waarde
// blijft tussen b en grens, zodat het verhaal kan. k is het aantal decimalen (standaard 0), en keer
// zegt welke hele factoren of helften bij het verhaal passen.
const VERHALEN = [
  {
    L: 'V',
    e: 'uur',
    begin: (b) => `Een filmpje van een zingende papegaai is ${b} keer bekeken.`,
    de: 'het aantal weergaven',
    post: 'weergaven',
    b: [40, 2500],
    g: [1.1, 1.9],
    grens: 200000,
    keer: [2, 3],
  },
  {
    L: 'N',
    e: 'jaar',
    begin: (b) => `Een buurtbibliotheek heeft ${b} luisterboeken.`,
    de: 'het aantal luisterboeken',
    post: 'luisterboeken',
    b: [200, 1600],
    g: [1.05, 1.35],
    grens: 20000,
  },
  {
    L: 'R',
    e: 'jaar',
    begin: (b) => `In een duingebied groeien ${b} orchideeën.`,
    de: 'het aantal orchideeën',
    post: 'orchideeën',
    b: [60, 480],
    g: [1.05, 1.6],
    grens: 20000,
    keer: [2],
  },
  {
    L: 'A',
    e: 'uur',
    begin: (b) => `Na een lek drijft op een kanaal een olievlek van ${b} vierkante meter.`,
    de: 'de oppervlakte van de olievlek',
    post: 'vierkante meter',
    maat: true,
    b: [15, 240],
    g: [1.1, 1.6],
    grens: 9000,
    keer: [2],
  },
  {
    L: 'D',
    e: 'maand',
    begin: (b) => `Een app die vogelgeluiden herkent, heeft ${b} gebruikers.`,
    de: 'het aantal gebruikers',
    post: 'gebruikers',
    b: [200, 3500],
    g: [1.05, 1.5],
    grens: 150000,
    keer: [2],
  },
  {
    L: 'K',
    e: 'dag',
    begin: (b) => `Op een stille sloot drijft ${b} vierkante meter kroosvaren.`,
    de: 'de oppervlakte van de kroosvaren',
    post: 'vierkante meter',
    maat: true,
    k: 1,
    b: [1.5, 24],
    g: [1.1, 1.4],
    grens: 800,
    keer: [2],
  },
  {
    L: 'P',
    e: 'kwartier',
    begin: (b) => `Op een groot festival kennen ${b} bezoekers een geheim.`,
    de: 'het aantal bezoekers dat het geheim kent',
    post: 'bezoekers',
    b: [12, 90],
    g: [1.2, 1.9],
    grens: 15000,
    keer: [2, 3],
  },
  {
    L: 'H',
    e: 'uur',
    begin: (b) => `In een lek luchtbed zit ${b} liter lucht.`,
    de: 'de hoeveelheid lucht',
    post: 'liter',
    maat: true,
    b: [150, 420],
    g: [0.6, 0.95],
    grens: 8,
    keer: [0.5],
  },
  {
    L: 'C',
    e: 'maand',
    begin: (b) => `Achter een schoolkantine ligt een composthoop van ${b} kg.`,
    de: 'het gewicht van de composthoop',
    post: 'kg',
    maat: true,
    b: [120, 950],
    g: [0.65, 0.96],
    grens: 8,
    keer: [0.5],
  },
  {
    L: 'N',
    e: 'jaar',
    begin: (b) => `In een grot overwinteren ${b} vleermuizen.`,
    de: 'het aantal vleermuizen',
    post: 'vleermuizen',
    b: [300, 2600],
    g: [0.75, 0.96],
    grens: 40,
  },
  {
    L: 'A',
    e: 'jaar',
    begin: (b) => `In een regio staan ${b} geldautomaten.`,
    de: 'het aantal geldautomaten',
    post: 'geldautomaten',
    b: [180, 960],
    g: [0.7, 0.95],
    grens: 20,
  },
  {
    L: 'S',
    e: 'week',
    begin: (b) => `Een oud computerspel heeft ${b} spelers.`,
    de: 'het aantal spelers',
    post: 'spelers',
    b: [900, 9500],
    g: [0.6, 0.95],
    grens: 30,
    keer: [0.5],
  },
  {
    L: 'I',
    e: 'dag',
    begin: (b) => `Na een winterdag ligt er een berg sneeuw van ${b} kubieke meter.`,
    de: 'de inhoud van de sneeuwberg',
    post: 'kubieke meter',
    maat: true,
    k: 1,
    b: [18, 95],
    g: [0.6, 0.94],
    grens: 1.5,
    keer: [0.5],
  },
  {
    L: 'C',
    e: 'uur',
    begin: (b) => `In het lichaam van een koffiedrinker zit ${b} mg cafeïne.`,
    de: 'de hoeveelheid cafeïne',
    post: 'mg',
    maat: true,
    b: [90, 260],
    g: [0.8, 0.92],
    grens: 10,
  },
];
const dec = (c) => c.k ?? 0;
const stijgt = (g) => g > 1;
// Een getal met een komma, en vanaf 10 000 een spatie per drie cijfers.
const n = (x) => group(d(x));
// Een uitkomst op k decimalen, met = als hij precies uitkomt en anders met ≈.
const op = (x, k) => (isNice(x, k) ? n(x) : group(vast(x, k)));
const eq = (x, k) => `${isNice(x, k) ? '=' : '≈'} ${op(x, k)}`;
// Ligt x bijna midden tussen twee getallen met k decimalen? Dan hangt het afronden aan het laatste
// cijfer, dus zo'n vraag maken we niet.
const randgeval = (x, k) => Math.abs(((Math.abs(x) * 10 ** k) % 1) - 0.5) < 0.02;
const mag = (c, x) => (c.g[0] > 1 ? x <= c.grens : x >= c.grens);
const kiesB = (c) => ri(Math.round(c.b[0] * 10 ** dec(c)), c.b[1] * 10 ** dec(c)) / 10 ** dec(c);
const kiesG = (c) => ri(Math.round(c.g[0] * 100), Math.round(c.g[1] * 100)) / 100;

// Herhaald vermenigvuldigen: zo rekent v een macht na.
function stapVoorStap(b, g, t) {
  let x = b;
  for (let i = 0; i < t; i++) x *= g;
  return x;
}

const naT = (c) => `${c.de} ${c.L} na t ${TIJD[c.e].na}`;
const formule = (c, b, g) => `${c.L} = ${n(b)}*${d(g)}^t`;
const macht = (c, b, g, t) => `t = ${t} geeft ${c.L} = ${n(b)}*${d(g)}^${t}`;
const opstellen = (c, b, g) => [
  `${c.L} = b*g^t met b = ${n(b)} en g = ${d(g)}`,
  `Dus ${formule(c, b, g)}.`,
];
// De zin over de groei, met de groeifactor in woorden.
const WOORD = { 2: 'verdubbelt', 3: 'verdrievoudigt', 0.5: 'halveert' };
function groeiZin(c, g) {
  const elk = `${groot(TIJD[c.e].elk)} ${c.e}`;
  if (WOORD[g]) return `${elk} ${WOORD[g]} ${c.de}.`;
  const zinnen = [
    `De {{groeifactor|groeifactor}} per ${c.e} is ${d(g)}.`,
    `${elk} wordt ${c.de} met ${d(g)} vermenigvuldigd.`,
  ];
  if (stijgt(g)) zinnen.push(`${elk} wordt ${c.de} ${d(g)} keer zo groot.`);
  return pick(zinnen);
}
const procentZin = (c, p, op) =>
  `${groot(c.de)} neemt ${TIJD[c.e].elk} ${c.e} met ${d(p)}% ${op ? 'toe' : 'af'}.`;
const procentStap = (p, op) =>
  `${d(p)}% ${op ? 'toename' : 'afname'} geeft 100% ${op ? '+' : '-'} ${d(p)}% = ${d(rd(op ? 100 + p : 100 - p, 6))}%, dus × ${d(rd((op ? 100 + p : 100 - p) / 100, 6))}`;

// Een vraag waarin de leerling de formule zelf typt, zoals 40 · 1,5^t (#104). De valkuilen in traps krijgen de getallen
// b en g uit die formule, in die volgorde. velden zijn de twee antwoorden als getal, voor de valkuilen bij afronden.
const formuleVraag = (c, b, g, { traps, ...q }, velden = [F('', b), F('', g)]) =>
  metUitdrukking({
    ...q,
    fields: [UF(`${c.L} =`, `${d(b)} · ${d(g)}^t`, { links: c.L, letters: 't', exponent: 't' })],
    traps: [
      ...[...traps, ...roundTraps(velden)].map((t) => ({
        ...t,
        f: (v, [raw] = []) => {
          const x = groeiGetallen(raw);
          return !!x && !x.fout && t.f([x.b, x.g]);
        },
      })),
      ...Object.entries(NIET_GROEI).map(([id, m]) => ({
        id,
        m,
        f: (v, [raw] = []) => groeiGetallen(raw)?.fout === id,
      })),
    ],
  });
// De getallen b en g uit de tekst van het goede antwoord, voor v.
const bEnG = (q) =>
  q.fields[0].a
    .replace('^t', '')
    .split(' · ')
    .map((x) => Number(x.replace(',', '.')));
// Het verhaal bij een vraag waarin je met de formule rekent: soms staat de formule er al, en soms stel
// je hem eerst zelf op. Bij jaren hoort t = 0 soms bij 1 januari van een jaar.
function inleiding(c, b, g) {
  const gegeven = coin(),
    Y = c.e === 'jaar' && ri(0, 2) ? ri(2022, 2028) : null,
    zin = gegeven
      ? `Voor ${naT(c)} geldt de formule ${formule(c, b, g)}.`
      : `${groeiZin(c, g)} Noem ${c.de} na t ${TIJD[c.e].na} ${c.L}.`;
  return {
    Y,
    tekst: `${c.begin(n(b))} ${zin}${Y ? ` Neem t = 0 op 1 januari ${Y}.` : ''}`,
    stappen: gegeven ? [] : opstellen(c, b, g),
  };
}
const getal = (c, x) =>
  `${isNice(x, dec(c)) ? '' : 'ongeveer '}${op(x, dec(c))}${c.maat ? ` ${c.post}` : ''}`;

const VERWISSELD = {
  id: 'b-en-g-verwisseld',
  m: 'Je hebt b en g verwisseld. De beginhoeveelheid staat vooraan, en de groeifactor heeft de exponent t.',
};
const verwisseld = (b, g) => ({ ...VERWISSELD, f: (v) => near(v[0], g) && near(v[1], b) });
const eenTeVer = (b, g) =>
  trap(
    'een-tijdseenheid-te-ver',
    'Vooraan staat de beginhoeveelheid, dus de hoeveelheid op t = 0. Je hebt al een keer met de groeifactor vermenigvuldigd.',
    miss(0, [b * g, rd(b * g, 0), rd(b * g, 1)], b, 1e-6),
  );

// ---------- 456 De formule opstellen ----------

const FACTOREN = { verdubbelt: 2, verdrievoudigt: 3, halveert: 0.5 };
// Het eerste getal in een zin van de vraag, zoals 2 500 of 1,25.
const eersteGetal = (zin) =>
  Number(
    zin
      .match(/\d(\s?\d)*(,\d+)?/)[0]
      .replace(/\s/g, '')
      .replace(',', '.'),
  );

function s456formule() {
  const inWoorden = ri(0, 3) === 0,
    c = pick(inWoorden ? VERHALEN.filter((x) => x.keer) : VERHALEN),
    // Zijn b en g gelijk, dan zou de valkuil bij verwisselen het goede antwoord vangen.
    [b, g] = until(
      () => [kiesB(c), inWoorden ? pick(c.keer) : kiesG(c)],
      ([b, g]) => !near(b, g),
    ),
    start = c.begin(n(b)),
    zin = groeiZin(c, g);
  const vraag = formuleVraag(c, b, g, {
    q: T(`${start} ${zin} Stel de formule op van ${naT(c)}.`),
    hint: T(
      `De formule heeft de vorm ${c.L} = b*g^t. Hierin is b de {{beginhoeveelheid|beginhoeveelheid}} en g de {{groeifactor|groeifactor}} per ${c.e}.`,
    ),
    steps: [
      ...(WOORD[g] ? [`${groot(WOORD[g])} betekent × ${d(g)}, dus g = ${d(g)}.`] : []),
      ...opstellen(c, b, g),
    ],
    traps: [
      verwisseld(b, g),
      eenTeVer(b, g),
      g < 1 &&
        trap(
          'afname-als-toename',
          'De hoeveelheid neemt af. Dan ligt de groeifactor tussen 0 en 1.',
          miss(1, [1 / g, 2 - g, 1 + g], g, 0.005),
        ),
      g > 1 &&
        trap(
          'alleen-de-toename',
          'Je hebt alleen genomen wat erbij komt. De groeifactor is het getal waarmee je de hele hoeveelheid vermenigvuldigt.',
          miss(1, [g - 1], g, 1e-6),
        ),
    ].filter(Boolean),
    // Lees b en g terug uit de zinnen van de vraag, en vergelijk die met het antwoord in het veld.
    v: () => {
      const woord = Object.keys(FACTOREN).find((w) => zin.includes(w)),
        factor = woord ? FACTOREN[woord] : eersteGetal(zin),
        [b1, g1] = bEnG(vraag);
      return near(b1, eersteGetal(start)) && near(g1, factor) && c.g[0] > 1 === factor > 1;
    },
  });
  return vraag;
}

// ---------- 457 Een waarde berekenen ----------

function s457waarde() {
  const [c, b, g, t] = until(
    () => {
      const c = pick(VERHALEN);
      return [c, kiesB(c), kiesG(c), ri(3, 12)];
    },
    ([c, b, g, t]) => mag(c, b * g ** t) && !randgeval(b * g ** t, dec(c)),
  );
  const { Y, tekst, stappen } = inleiding(c, b, g),
    x = b * g ** t,
    k = dec(c),
    tol = [0.5 * 10 ** -k, 0.5 * 10 ** -k],
    wanneer = Y ? `op 1 januari ${Y + t}` : `na ${t} ${TIJD[c.e].na}`,
    fields = [RF('Dat is', x, k, c.post)];
  if (!c.maat) fields[0].pre = 'Dat zijn';
  return {
    q: T(`${tekst} Bereken ${c.de} ${wanneer}.${needRound(fields)}`),
    fields,
    hint: `${stappen.length ? `Stel eerst de formule ${c.L} = b*g^t op. ` : ''}${Y ? `Reken uit hoeveel jaar er na 1 januari ${Y} voorbij is. Dat is t. ` : ''}Vul t in. Doe eerst de macht en vermenigvuldig daarna.`,
    steps: [
      ...stappen,
      ...(Y ? [`Op 1 januari ${Y + t} is t = ${Y + t} - ${Y} = ${t}.`] : []),
      `${macht(c, b, g, t)} ${eq(x, k)}`,
      `Dus ${wanneer} is ${c.de} ${getal(c, x)}.`,
    ],
    traps: [
      trap(
        'eerst-keer-dan-macht',
        'Doe eerst de macht en vermenigvuldig daarna. Alleen de groeifactor heeft de exponent, de beginhoeveelheid niet.',
        miss(0, [(b * g) ** t], x, ...tol),
      ),
      trap(
        'keer-in-plaats-van-macht',
        'De exponent zegt hoe vaak je met de groeifactor vermenigvuldigt. Dat is een macht, en niet de groeifactor keer t.',
        miss(0, [b * g * t], x, ...tol),
      ),
      trap(
        'verkeerd-tijdstip',
        'Je zit er één tijdseenheid naast. Kijk nog eens welke t je moet invullen.',
        miss(0, [b * g ** (t - 1), b * g ** (t + 1)], x, ...tol),
      ),
      trap(
        'lineair-gerekend',
        'Je hebt steeds evenveel erbij geteld of eraf gehaald. Bij exponentiële groei vermenigvuldig je steeds met de groeifactor.',
        miss(0, [b + b * (g - 1) * t], x, ...tol),
      ),
    ].filter(Boolean),
    v: () => near(stapVoorStap(b, g, t) / x, 1, 1e-9),
  };
}

// ---------- 458 De toename of afname in een tijdseenheid ----------

const RANG = ['', 'eerste', 'tweede', 'derde', 'vierde', 'vijfde', 'zesde', 'zevende', 'achtste'];
function s458toename() {
  const [c, b, g, m] = until(
    () => {
      const c = pick(VERHALEN);
      return [c, kiesB(c), kiesG(c), ri(2, 8)];
    },
    ([c, b, g, m]) => {
      const k = dec(c),
        x = b * g ** (m - 1),
        y = b * g ** m;
      // Wie eerst de twee hoeveelheden afrondt, komt op hetzelfde uit.
      return (
        mag(c, y) &&
        Math.abs(y - x) >= 4 * 10 ** -k &&
        !randgeval(y - x, k) &&
        near(Math.abs(rd(y, k) - rd(x, k)), rd(Math.abs(y - x), k), 1e-6)
      );
    },
  );
  const { Y, tekst, stappen } = inleiding(c, b, g),
    k = dec(c),
    N = (t) => b * g ** t,
    x = N(m - 1),
    y = N(m),
    D = Math.abs(y - x),
    woord = stijgt(g) ? 'toename' : 'afname',
    tol = [0.5 * 10 ** -k, 0.5 * 10 ** -k],
    periode = Y ? `in het jaar ${Y + m - 1}` : `in ${TIJD[c.e].art} ${RANG[m]} ${c.e}`,
    fields = [RF(`${woord}:`, D, k, c.post)],
    [hoog, laag] = stijgt(g) ? [y, x] : [x, y];
  return {
    q: T(`${tekst} Bereken de ${woord} van ${c.de} ${periode}.${needRound(fields)}`),
    fields,
    hint: `${stappen.length ? `Stel eerst de formule ${c.L} = b*g^t op. ` : ''}Bedenk bij welke t ${Y ? `het jaar ${Y + m - 1}` : `${TIJD[c.e].art} ${RANG[m]} ${c.e}`} begint en eindigt. ${Y ? '' : `${groot(TIJD[c.e].art)} eerste ${c.e} loopt van t = 0 tot t = 1. `}Bereken bij allebei de hoeveelheid en neem het verschil.`,
    steps: [
      ...stappen,
      `${groot(Y ? `het jaar ${Y + m - 1}` : `${TIJD[c.e].art} ${RANG[m]} ${c.e}`)} loopt van t = ${m - 1} tot t = ${m}.`,
      `${macht(c, b, g, m - 1)} = ${dots(x, k + 2)}`,
      `${macht(c, b, g, m)} = ${dots(y, k + 2)}`,
      `${woord}: ${dots(hoog, k + 2)} - ${dots(laag, k + 2)} ${eq(D, k)}`,
      `Dus de ${woord} ${periode} is ${getal(c, D)}${c.maat ? '' : ` ${c.post}`}.`,
    ],
    traps: [
      trap(
        'min-teken',
        `De ${woord} schrijf je als positief getal: het grootste getal min het kleinste.`,
        miss(0, [-D], D, ...tol),
      ),
      trap(
        'verkeerd-tijdvak',
        Y
          ? `Je hebt een ander jaar genomen. Op 1 januari ${Y} is t = 0. Tel vanaf daar door tot het begin van ${Y + m - 1}.`
          : `Je hebt een ander tijdvak genomen. ${groot(TIJD[c.e].art)} eerste ${c.e} loopt van t = 0 tot t = 1. Tel zo door.`,
        miss(0, [Math.abs(N(m + 1) - y), Math.abs(x - N(m - 2))], D, ...tol),
      ),
      trap(
        'vanaf-het-begin',
        `Dit is de ${woord} vanaf t = 0. Neem alleen het verschil tussen het begin en het eind van het gevraagde tijdvak.`,
        miss(0, [Math.abs(y - b)], D, ...tol),
      ),
      trap(
        'hoeveelheid-in-plaats-van-verschil',
        `Dit is een hoeveelheid op één moment. Voor de ${woord} neem je het verschil van twee hoeveelheden.`,
        miss(0, [x, y], D, ...tol),
      ),
    ].filter(Boolean),
    // In één tijdseenheid komt er g − 1 keer de hoeveelheid aan het begin bij.
    v: () => near(stapVoorStap(b, g, m - 1) * Math.abs(g - 1), D, 1e-6 * D),
  };
}

// ---------- 459 Voor het eerst boven of onder een grens ----------

function s459grens() {
  const [c, b, g, m, G] = until(
    () => {
      const c = pick(VERHALEN),
        b = kiesB(c),
        g = kiesG(c),
        m = ri(3, 12),
        [laag, hoog] = [b * g ** (m - 1), b * g ** m].sort((p, q) => p - q),
        // Een zo rond mogelijk getal tussen de twee hoeveelheden.
        stap = Math.max(10 ** Math.floor(Math.log10(hoog - laag)), 10 ** -dec(c)),
        eerste = Math.ceil(laag / stap),
        laatste = Math.floor(hoog / stap);
      return [c, b, g, m, laatste >= eerste ? rd(ri(eerste, laatste) * stap, 6) : 0];
    },
    ([c, b, g, m, G]) =>
      mag(c, b * g ** m) &&
      G > 0 &&
      // Ook na afronden ligt geen van de twee hoeveelheden op de grens.
      [m - 1, m].every((t) => Math.abs(b * g ** t - G) >= Math.max(10 ** -dec(c), 0.01 * G)),
  );
  const { Y, tekst, stappen } = inleiding(c, b, g),
    e = TIJD[c.e],
    op1 = stijgt(g),
    k = dec(c),
    vergelijk = `${op1 ? 'groter' : 'kleiner'} dan ${n(G)}${c.maat ? ` ${c.post}` : ''}`,
    ans = Y ? Y + m : m,
    fields = [Y ? F('Op 1 januari', ans) : F('Na', ans, e.na)],
    // Wie denkt dat er steeds evenveel bij komt of af gaat, komt op dit aantal tijdseenheden.
    lineair = Math.floor((G - b) / (b * (g - 1))) + 1,
    los = (t) => (Y ? Y + t : t);
  return {
    q: T(
      `${tekst} ${Y ? 'Op 1 januari van welk jaar' : `Na hoeveel hele ${e.mv}`} is ${c.de} voor het eerst ${vergelijk}?`,
    ),
    fields,
    hint: `${stappen.length ? `Stel eerst de formule ${c.L} = b*g^t op. ` : ''}Probeer hele getallen voor t. Zoek twee waarden van t na elkaar: bij de eerste is ${c.L} nog niet ${op1 ? 'groter' : 'kleiner'} dan ${n(G)}, en bij de tweede wel.`,
    steps: [
      ...stappen,
      'Proberen geeft:',
      `${macht(c, b, g, m - 1)} = ${dots(b * g ** (m - 1), k + 1)}`,
      `${macht(c, b, g, m)} = ${dots(b * g ** m, k + 1)}`,
      Y
        ? `Bij t = ${m} hoort 1 januari ${Y + m}. Dus op 1 januari ${Y + m} is ${c.de} voor het eerst ${vergelijk}.`
        : `Dus na ${m} ${e.na} is ${c.de} voor het eerst ${vergelijk}.`,
    ],
    traps: [
      trap(
        'nog-net-niet',
        `Dan is ${c.de} nog net niet ${vergelijk}. Kijk nog één ${c.e} verder.`,
        miss(0, [los(m - 1)], ans, 0),
      ),
      trap(
        'niet-de-eerste-keer',
        `Dan is ${c.de} inderdaad ${vergelijk}, maar niet voor het eerst. Probeer een ${c.e} eerder.`,
        miss(0, [los(m + 1)], ans, 0),
      ),
      Y &&
        trap(
          't-in-plaats-van-jaartal',
          `Dit is een waarde van t. De vraag gaat over een jaartal. Bij t = 0 hoort ${Y}.`,
          miss(0, [m, m - 1, m + 1], ans, 0),
        ),
      Math.abs(lineair - m) > 1 &&
        trap(
          'lineair-gerekend',
          'Je hebt steeds evenveel erbij geteld of eraf gehaald. Bij exponentiële groei vermenigvuldig je steeds met de groeifactor.',
          miss(0, [los(lineair)], ans, 0),
        ),
    ].filter(Boolean),
    // Met logaritmen: de t waarbij de hoeveelheid precies op de grens is, naar boven afgerond.
    v: () => Math.ceil(Math.log(G / b) / Math.log(g)) === m,
  };
}

// ---------- 460 De formule bij procenten ----------

const PROCENTEN = [
  0.8, 1.5, 2, 2.5, 3, 3.5, 4, 4.8, 5, 6, 6.5, 7, 7.5, 8, 9, 10, 11, 12, 12.5, 13, 14, 15, 16, 17.5,
  18, 20, 22, 24, 25, 28, 30, 32, 35, 40, 45, 60, 75,
];
// De procenten die bij een verhaal passen.
const procentenBij = (c) => {
  const max = 100 * (c.g[0] > 1 ? c.g[1] - 1 : 1 - c.g[0]);
  return PROCENTEN.filter((p) => p <= max + 1e-9);
};
const factor = (p, op) => rd((op ? 100 + p : 100 - p) / 100, 6);

function s460procent() {
  const c = pick(VERHALEN),
    b = kiesB(c),
    op1 = c.g[0] > 1,
    p = pick(procentenBij(c)),
    g = factor(p, op1);
  const vraag = formuleVraag(c, b, g, {
    q: T(`${c.begin(n(b))} ${procentZin(c, p, op1)} Stel de formule op van ${naT(c)}.`),
    hint: T(
      `De formule heeft de vorm ${c.L} = b*g^t. Bereken eerst hoeveel procent er na één ${c.e} is, vergeleken met het begin: ${op1 ? 'tel het procent op bij 100%' : 'haal het procent van 100% af'}. Deel dat door 100, dan heb je de {{groeifactor|groeifactor}} g.`,
    ),
    steps: [procentStap(p, op1), ...opstellen(c, b, g)],
    traps: [
      verwisseld(b, g),
      eenTeVer(b, g),
      trap(
        'alleen-het-procent',
        `Je hebt alleen het procent als kommagetal genomen. ${op1 ? 'Tel het eerst op bij 100%' : 'Haal het eerst van 100% af'}, en deel dan door 100.`,
        miss(1, [p / 100, p], g, 1e-6),
      ),
      trap(
        'factor-als-procent',
        'Dit is een percentage. Deel het door 100, dan heb je de groeifactor.',
        miss(1, [g * 100], g, 1e-6),
      ),
      trap(
        'toename-afname-omgedraaid',
        'Bij een toename is de groeifactor groter dan 1, bij een afname kleiner dan 1.',
        miss(1, [factor(p, !op1)], g, 1e-6),
      ),
      p < 10 &&
        trap(
          'komma-verschoven',
          `Let op de komma. ${d(p)}% is ${d(p / 100)} als kommagetal.`,
          miss(1, [rd(op1 ? 1 + p / 10 : 1 - p / 10, 6)], g, 1e-6),
        ),
    ].filter(Boolean),
    // Eén tijdseenheid verder: het begin en p procent van het begin erbij of eraf.
    v: () => {
      const [b1, g1] = bEnG(vraag);
      return near(b1, b) && near(b1 * g1, b + (op1 ? 1 : -1) * b * (p / 100), 1e-6);
    },
  });
  return vraag;
}

// ---------- 461 De verandering over meer tijdseenheden ----------

// Per tijdseenheid ook een langere tijd met een eigen naam: [aantal, naam].
const LANGER = {
  kwartier: [
    [4, 'een uur'],
    [6, 'anderhalf uur'],
    [8, 'twee uur'],
  ],
  dag: [
    [7, 'een week'],
    [14, 'twee weken'],
  ],
  maand: [
    [6, 'een half jaar'],
    [12, 'een jaar'],
  ],
};
function s461overMeer() {
  const [c, b, p, m, naam] = until(
    () => {
      const c = pick(VERHALEN),
        [m, naam] =
          LANGER[c.e] && coin()
            ? pick(LANGER[c.e])
            : ((t) => [t, `${t} ${TIJD[c.e].na}`])(ri(2, 10));
      return [c, kiesB(c), pick(procentenBij(c)), m, naam];
    },
    ([c, b, p, m]) => {
      const f = factor(p, c.g[0] > 1) ** m,
        A = Math.abs(f - 1) * 100;
      return mag(c, b * f) && !randgeval(A, 1) && Math.abs(m * p - A) > 0.5;
    },
  );
  const op1 = c.g[0] > 1,
    g = factor(p, op1),
    f = g ** m,
    A = Math.abs(f - 1) * 100,
    P = 100 * f,
    formuleGegeven = ri(0, 2) === 0,
    e = TIJD[c.e],
    richting = op1 ? 'toe' : 'af',
    fields = [RF(`${op1 ? 'toename' : 'afname'}:`, A, 1, '%')],
    omrekenen = naam === `${m} ${e.na}` ? [] : [`${groot(naam)} is ${m} ${e.na}.`],
    tol = [0.05, 0.05];
  return {
    q: T(
      `${c.begin(n(b))} ${formuleGegeven ? `Voor ${naT(c)} geldt de formule ${formule(c, b, g)}.` : procentZin(c, p, op1)} Met hoeveel procent neemt ${c.de} in ${naam} ${richting}?${needRound(fields)}`,
    ),
    fields,
    hint: `${formuleGegeven ? 'De groeifactor staat in de formule. ' : `Bereken eerst de groeifactor g per ${c.e}. `}${omrekenen.length ? `Bedenk hoeveel ${e.na} er in ${naam} zitten. ` : ''}Over meer ${e.mv} vermenigvuldig je steeds met g, dus je neemt een macht van g. Reken die macht terug naar een percentage.`,
    steps: [
      formuleGegeven ? `De groeifactor per ${c.e} is ${d(g)}.` : procentStap(p, op1),
      ...omrekenen,
      `De groeifactor in ${naam} is ${d(g)}^${m} = ${dots(f, 4)}`,
      `× ${dots(f, 4)} hoort bij ${dots(P, 2)}%`,
      `${op1 ? `${dots(P, 2)}% - 100%` : `100% - ${dots(P, 2)}%`} ${eq(A, 1)}%`,
      `Dus in ${naam} neemt ${c.de} met ${isNice(A, 1) ? '' : 'ongeveer '}${op(A, 1)}% ${richting}.`,
    ],
    traps: [
      trap(
        'procenten-opgeteld',
        'Percentages na elkaar tel je niet op, want elke verandering gaat over een andere hoeveelheid. Neem een macht van de groeifactor.',
        miss(0, [m * p], A, ...tol),
      ),
      trap(
        'factor-als-procent',
        'Dit is hoeveel procent er dan is, vergeleken met het begin. De verandering is het verschil met 100%.',
        miss(0, [P], A, ...tol),
      ),
      !op1 &&
        trap(
          'min-teken',
          'De afname schrijf je als positief getal, zonder min.',
          miss(0, [-A], A, ...tol),
        ),
      trap(
        'keer-100-vergeten',
        'Dit is een kommagetal. Vermenigvuldig met 100 om er een percentage van te maken.',
        miss(0, [A / 100], A, 0.005, 0.05),
      ),
      trap(
        'maar-een-tijdseenheid',
        `Dit is de verandering in één ${c.e}. De vraag gaat over ${naam}.`,
        miss(0, [p], A, 1e-6, 0.05),
      ),
    ].filter(Boolean),
    // Stap voor stap, met 100 als begin en steeds p procent erbij of eraf.
    v: () => {
      let x = 100;
      for (let i = 0; i < m; i++) x += ((op1 ? 1 : -1) * x * p) / 100;
      return near(Math.abs(x - 100), A, 1e-6);
    },
  };
}

// ---------- 462 Lineair of exponentieel bij een tabel ----------

const verschillen = (ys) => ys.slice(1).map((y, i) => rd(y - ys[i], 6));
const delingen = (ys) => ys.slice(1).map((y, i) => y / ys[i]);
const spreiding = (xs) => Math.max(...xs) - Math.min(...xs);
const verhouding = (xs) => {
  const a = xs.map(Math.abs);
  return Math.max(...a) / Math.min(...a);
};
const TS = [0, 1, 2, 3, 4];
const tabel = (c, ys) =>
  dt(
    [
      ['t', ...TS.map(String)],
      [c.L, ...ys.map(n)],
    ],
    `Tabel met ${c.de} ${c.L} na t ${TIJD[c.e].na}`,
  );
// De tabel in de uitwerking, met de verschillen boven de tabel en de delingen eronder.
const metPijlen = (c, ys, { boven = [], onder = [] }) =>
  H(
    vtp(
      [
        ['t', ...TS],
        [c.L, ...ys.map(n)],
      ],
      boven,
      onder,
      ['verschil', 'deling'],
    ),
  );
const plus = (x) => `${x < 0 ? '−' : '+'} ${n(Math.abs(x))}`;
const keer = (x, k = 2) => `× ${op(x, k)}`;

// Vijf waarden bij een soort groei, afgerond zoals de beginhoeveelheid.
function reeks(c, soort) {
  const b = kiesB(c),
    k = dec(c),
    op1 = c.g[0] > 1,
    af = (ys) => ys.map((y) => rd(y, k));
  if (soort === 'exponentieel') {
    const g = kiesG(c);
    return af(TS.map((t) => b * g ** t));
  }
  // Wat er in de eerste stap bij komt of af gaat, als deel van het begin.
  const a = rd((b * ri(12, op1 ? 60 : 22)) / 100, k) * (op1 ? 1 : -1);
  if (soort === 'lineair') return af(TS.map((t) => b + a * t));
  // Geen van beide: de eerste twee verschillen of delingen zijn gelijk en de rest niet, of het
  // verschil wordt steeds kleiner.
  const vorm = ri(0, 2),
    p = pick([0.3, 0.4, 0.5, 0.6]),
    q = pick([0.3, 0.4, 0.5, 0.6]);
  if (vorm === 0)
    return af([b, b + a, b + 2 * a, b + 2 * a + p * a, b + 2 * a + p * a + q * p * a]);
  if (vorm === 1) {
    const g = 1 + a / b,
      h = 1 + (p * a) / b,
      i = 1 + (p * q * a) / b;
    return af([b, b * g, b * g * g, b * g * g * h, b * g * g * h * i]);
  }
  return af(TS.map((t) => b + 1.4 * a * Math.sqrt(t)));
}
const EENS = {
  lineair: (ys) => near(spreiding(verschillen(ys)), 0) && spreiding(delingen(ys)) > 0.06,
  exponentieel: (ys) => spreiding(delingen(ys)) <= 0.015 && verhouding(verschillen(ys)) > 1.2,
  geen: (ys) => spreiding(delingen(ys)) > 0.1 && verhouding(verschillen(ys)) > 1.4,
};
const SOORT = {
  lineair: 'lineaire groei',
  exponentieel: 'exponentiële groei',
  geen: 'geen van beide',
};
function s462soort() {
  const soort = pick(['lineair', 'lineair', 'exponentieel', 'exponentieel', 'geen']);
  const [c, ys] = until(
    () => {
      const c = pick(VERHALEN);
      return [c, reeks(c, soort)];
    },
    ([c, ys]) =>
      ys.every((y) => mag(c, y) && y > 0) &&
      verschillen(ys).every((v) => Math.abs(v) >= 2 * 10 ** -dec(c)) &&
      EENS[soort](ys),
  );
  const vs = verschillen(ys),
    ds = delingen(ys),
    anders = Object.keys(SOORT).filter((s) => s !== soort),
    opts = [soort, ...anders].map((s) => T(SOORT[s])),
    is = (s) => (v) => v[0] === opts[1 + anders.indexOf(s)],
    // Twee verschillen of delingen na elkaar die niet gelijk zijn, voor de feedback.
    i = [0, 1, 2].reduce((m, j) =>
      Math.abs(ds[j + 1] - ds[j]) > Math.abs(ds[m + 1] - ds[m]) ? j : m,
    );
  return {
    q:
      T(`${c.begin(n(ys[0]))} In de tabel staat ${naT(c)}.`) +
      tabel(c, ys) +
      T(
        'Is er sprake van {{lineaire-groei|lineaire groei}}, van {{exponentiele-groei|exponentiële groei}} of van geen van beide?',
      ),
    mc: MC(opts, 0),
    hint: 'Bereken eerst de verschillen tussen twee getallen naast elkaar. Zijn die steeds gelijk, dan is de groei lineair. Deel anders elk getal door het vorige. Zijn de uitkomsten vrijwel gelijk, dan is de groei exponentieel. Controleer alle paren.',
    steps:
      soort === 'lineair'
        ? [
            'Bereken de verschillen:',
            metPijlen(c, ys, { boven: vs.map(plus) }),
            'De verschillen zijn gelijk, dus er is sprake van lineaire groei.',
          ]
        : [
            'Bereken de verschillen (boven de tabel). Deel ook elk getal door het vorige (onder de tabel):',
            metPijlen(c, ys, { boven: vs.map(plus), onder: ds.map((x) => keer(x)) }),
            'De verschillen zijn niet gelijk, dus de groei is niet lineair.',
            soort === 'exponentieel'
              ? 'De delingen zijn vrijwel gelijk, dus er is sprake van exponentiële groei.'
              : 'De delingen zijn ook niet gelijk, dus de groei is niet exponentieel. Het is geen van beide.',
          ],
    traps:
      soort === 'geen'
        ? [
            {
              id: 'een-paar-gecontroleerd',
              f: (v) => is('lineair')(v) || is('exponentieel')(v),
              m: 'Controleer alle paren getallen naast elkaar, en niet alleen de eerste. Hier zijn de verschillen niet allemaal gelijk, en de delingen ook niet.',
            },
          ]
        : [
            {
              id: 'verband-niet-gezien',
              f: is('geen'),
              m: 'Kijk nog eens naar alle verschillen en naar alle delingen. Een van die twee is steeds gelijk, of vrijwel gelijk door het afronden.',
            },
            soort === 'lineair'
              ? {
                  id: 'delingen-niet-gelijk',
                  f: is('exponentieel'),
                  m: `Bij exponentiële groei zijn de delingen vrijwel gelijk. Hier niet: ${n(ys[i + 1])} : ${n(ys[i])} is ongeveer ${vast(ds[i], 2)} en ${n(ys[i + 2])} : ${n(ys[i + 1])} is ongeveer ${vast(ds[i + 1], 2)}.`,
                }
              : {
                  id: 'verschillen-niet-gelijk',
                  f: is('lineair'),
                  m: `Bij lineaire groei zijn de verschillen gelijk. Hier niet: eerst ${plus(vs[0])}, en aan het eind ${plus(vs[3])}.`,
                },
          ],
    // Met drie getallen na elkaar: bij lineair is het middelste het gemiddelde van de buren, en bij
    // exponentieel is het kwadraat ervan vrijwel het product van de buren.
    v: () => {
      const mid = [1, 2, 3],
        lin = mid.every((j) => near(2 * ys[j], ys[j - 1] + ys[j + 1], 1e-6)),
        exp = mid.every((j) => Math.abs(ys[j] ** 2 / (ys[j - 1] * ys[j + 1]) - 1) < 0.03);
      return (lin ? 'lineair' : exp ? 'exponentieel' : 'geen') === soort;
    },
  };
}

// ---------- 463 De formule bij een tabel ----------

function s463tabelformule() {
  const k = pick([1, 2, 2, 2, 3]),
    // Op 3 decimalen kan alleen met grote getallen in de tabel.
    verhalen = k === 3 ? VERHALEN.filter((c) => c.b[1] >= 2500) : VERHALEN;
  const [c, ys, G] = until(
    () => {
      const c = pick(verhalen),
        p = 10 ** k,
        b = k === 3 ? ri(1000, c.b[1]) : kiesB(c),
        G = ri(Math.round(c.g[0] * p), Math.round(c.g[1] * p)) / p;
      return [c, TS.map((t) => rd(b * G ** t, dec(c))), G];
    },
    ([c, ys, G]) =>
      G !== 1 &&
      ys.every((y) => mag(c, y)) &&
      // Elk paar getallen geeft na afronden dezelfde groeifactor, en de tabel is niet lineair.
      delingen(ys).every((x) => Math.abs(x - G) < 0.45 * 10 ** -k) &&
      verhouding(verschillen(ys)) > 1.05,
  );
  const b = ys[0],
    ds = delingen(ys),
    tol = [0.5 * 10 ** -k, 0.5 * 10 ** -k],
    precies = ds.every((x) => isNice(x, k));
  const basis = {
    q:
      T(`${c.begin(n(b))} In de tabel staat ${naT(c)}.`) +
      tabel(c, ys) +
      T(
        `Er is sprake van {{exponentiele-groei|exponentiële groei}}. Stel de formule op van ${c.L}. Rond de groeifactor af op ${k === 1 ? '1 decimaal' : `${k} decimalen`}.`,
      ),
    hint: T(
      `De formule heeft de vorm ${c.L} = b*g^t. De {{beginhoeveelheid|beginhoeveelheid}} b staat bij t = 0. Voor g deel je een getal door het vorige.`,
    ),
    steps: [
      'Deel elk getal door het vorige:',
      ...ds.map((x, i) => `{${n(ys[i + 1])}/${n(ys[i])}} ${eq(x, k)}`),
      metPijlen(c, ys, { onder: ds.map((x) => keer(x, k)) }),
      `De delingen zijn ${precies ? '' : 'vrijwel '}gelijk, dus er is sprake van exponentiële groei.`,
      `${c.L} = b*g^t met b = ${n(b)} en g ${precies ? '=' : '≈'} ${op(G, k)}`,
      `Dus ${formule(c, b, G)}.`,
    ],
    traps: [
      { ...VERWISSELD, f: (v) => near(v[1], b) && Math.abs(v[0] - G) <= tol[0] },
      trap(
        'b-niet-bij-t-nul',
        'De beginhoeveelheid hoort bij t = 0. Dat is het eerste getal in de tabel.',
        miss(0, ys.slice(1), b, 1e-6),
      ),
      trap(
        'andersom-gedeeld',
        'Je hebt andersom gedeeld. Deel een getal in de tabel door het getal dat ervoor staat.',
        miss(1, [1 / ds[0]], ds[0], ...tol),
      ),
      trap(
        'verschil-in-plaats-van-deling',
        'Je hebt het verschil genomen. Voor de groeifactor deel je een getal door het vorige.',
        miss(1, [ys[1] - b, b - ys[1]], ds[0], 1e-6, tol[0]),
      ),
      trap(
        'alleen-de-verandering',
        'Dit is alleen de verandering. De groeifactor is het hele nieuwe getal gedeeld door het vorige.',
        miss(1, [Math.abs(ds[0] - 1)], ds[0], ...tol),
      ),
    ].filter(Boolean),
    // Over vier stappen samen: de vierdemachtswortel uit het laatste getal gedeeld door het eerste.
    v: () => {
      const [b1, g1] = bEnG(vraag);
      return near(b1, ys[0]) && near(rd((ys[4] / ys[0]) ** 0.25, k), g1) && near(rd(ds[0], k), g1);
    },
  };
  const vraag = formuleVraag(c, b, G, basis, [F('', b), RF('', ds[0], k)]);
  return vraag;
}

// De tabellen in de uitleg.
const UITLEG_LIN = { L: 'N', de: 'het aantal zitplaatsen', e: 'week' };
const UITLEG_EXP = { L: 'N', de: 'het aantal kwallen', e: 'dag' };

export default {
  slug: 'exponentiele-groei',
  title: 'Exponentiële groei',
  intro:
    'Bij exponentiële groei vermenigvuldig je een hoeveelheid steeds met hetzelfde getal, de groeifactor. Hier stel je de formule op bij een verhaal, bij procenten en bij een tabel. Je rekent ermee, zoekt wanneer een grens is bereikt en ziet het verschil met lineaire groei.',
  description:
    'Exponentiële groei oefenen: de formule N = b · g^t opstellen, de groeifactor, procenten en lineair of exponentieel. Gratis met uitleg en hints.',
  videos: {},
  skills: [
    [456, 'De formule opstellen', s456formule],
    [457, 'Een waarde berekenen', s457waarde],
    [458, 'De toename of afname in een tijdvak', s458toename],
    [459, 'Voor het eerst boven of onder een grens', s459grens],
    [460, 'De formule bij procenten', s460procent],
    [461, 'De verandering over een langere tijd', s461overMeer],
    [462, 'Lineair of exponentieel bij een tabel', s462soort],
    [463, 'De formule bij een tabel', s463tabelformule],
  ],
  learn: [
    {
      t: 'De formule bij exponentiële groei',
      p: [
        'Wordt een hoeveelheid per tijdseenheid steeds met hetzelfde getal vermenigvuldigd, dan is er sprake van {{=exponentiele-groei|exponentiële groei}}. De formule is:',
        'N = b*g^t',
        'Hierin is b de {{=beginhoeveelheid|beginhoeveelheid}}, dus de hoeveelheid op t = 0. Het getal g is de {{=groeifactor|groeifactor}} per tijdseenheid. Een tijdseenheid is bijvoorbeeld een uur, een week of een jaar. In plaats van N kan er ook een andere letter staan.',
        'Is g groter dan 1, dan neemt de hoeveelheid toe. Ligt g tussen 0 en 1, dan neemt de hoeveelheid af. Bij verdubbelen is g = 2 en bij halveren is g = 0,5.',
      ],
      ex: {
        q: T(
          'In een haven drijven 60 kwallen. Elke dag wordt het aantal kwallen 1,3 keer zo groot. Stel de formule op van het aantal kwallen N na t dagen, en bereken het aantal na 5 dagen.',
        ),
        steps: [
          'N = b*g^t met b = 60 en g = 1,3',
          'Dus N = 60*1,3^t.',
          't = 5 geeft N = 60*1,3^5 ≈ 223',
          'Dus na 5 dagen is het aantal kwallen ongeveer 223.',
        ],
      },
      watch: 'Doe eerst de macht en vermenigvuldig daarna: 60*1,3^5 is niet hetzelfde als 78^5.',
    },
    {
      t: 'De toename in een tijdvak',
      p: [
        'De eerste dag loopt van t = 0 tot t = 1, de tweede dag van t = 1 tot t = 2, enzovoort. Voor de toename in een tijdvak bereken je de hoeveelheid aan het begin en aan het eind, en neem je het verschil. Rond pas aan het eind af.',
      ],
      ex: {
        q: T('Neem N = 60*1,3^t, met t in dagen. Bereken de toename van N op de vierde dag.'),
        steps: [
          'De vierde dag loopt van t = 3 tot t = 4.',
          't = 3 geeft N = 60*1,3^3 = 131,82',
          't = 4 geeft N = 60*1,3^4 = 171,366',
          'toename: 171,366 - 131,82 ≈ 40',
        ],
      },
      watch: 'De vierde dag loopt niet van t = 4 tot t = 5.',
    },
    {
      t: 'Voor het eerst boven of onder een grens',
      p: [
        'Wil je weten wanneer een hoeveelheid voor het eerst groter of kleiner is dan een grens, dan probeer je hele getallen voor t. Je bent klaar als je twee waarden van t na elkaar hebt: bij de eerste is de grens nog niet bereikt en bij de tweede wel. Schrijf ze allebei op.',
      ],
      ex: {
        q: T(
          'Neem N = 60*1,3^t, met t in dagen. Na hoeveel hele dagen is N voor het eerst groter dan 500?',
        ),
        steps: [
          'Proberen geeft:',
          't = 8 geeft N = 60*1,3^8 = 489,4...',
          't = 9 geeft N = 60*1,3^9 = 636,2...',
          'Dus na 9 dagen is N voor het eerst groter dan 500.',
        ],
      },
      watch: 'Vraagt de opgave om een jaartal, reken t dan nog om.',
    },
    {
      t: 'Procenten en groeifactoren',
      p: [
        'Komt er per tijdseenheid steeds hetzelfde percentage bij, of gaat er steeds hetzelfde percentage af, dan is dat exponentiële groei. De groeifactor vind je net als de {{vermenigvuldigingsfactor|vermenigvuldigingsfactor}}: tel het percentage op bij 100% of haal het van 100% af, en deel door 100.',
        'Over een langere tijd neem je een macht van de groeifactor. Is g de groeifactor per jaar, dan is g^5 de groeifactor in 5 jaar. Reken die weer terug naar een percentage.',
      ],
      ex: {
        q: T(
          'Een muziekschool heeft 640 leerlingen. Het aantal leerlingen neemt elk jaar met 3,5% toe. Stel de formule op van het aantal leerlingen N na t jaar.',
        ),
        steps: [
          '3,5% toename geeft 100% + 3,5% = 103,5%, dus × 1,035',
          'N = b*g^t met b = 640 en g = 1,035',
          'Dus N = 640*1,035^t.',
        ],
      },
      ex2: {
        q: T('Met hoeveel procent neemt het aantal leerlingen in 5 jaar toe?'),
        steps: [
          'De groeifactor in 5 jaar is 1,035^5 = 1,1876...',
          '× 1,1876... hoort bij 118,76...%',
          '118,76...% - 100% ≈ 18,8%',
          'Dus in 5 jaar neemt het aantal leerlingen met ongeveer 18,8% toe.',
        ],
      },
      watch:
        'Bij 3,5% hoort 1,035 en niet 1,35. En in 5 jaar komt er niet 5 × 3,5% = 17,5% bij, want elk jaar neem je 3,5% van een groter getal.',
    },
    {
      t: 'Lineair of exponentieel',
      p: [
        'Bij {{=lineaire-groei|lineaire groei}} komt er steeds evenveel bij of gaat er steeds evenveel af. De verschillen in de tabel zijn dan gelijk.',
        'Bij exponentiële groei deel je elk getal door het vorige. De uitkomsten zijn dan vrijwel gelijk. Door het afronden van de getallen in de tabel kunnen ze een klein beetje verschillen.',
      ],
      ex: {
        q: T('Is er sprake van lineaire groei?') + tabel(UITLEG_LIN, [40, 52, 64, 76, 88]),
        steps: [
          metPijlen(UITLEG_LIN, [40, 52, 64, 76, 88], {
            boven: ['+ 12', '+ 12', '+ 12', '+ 12'],
          }),
          'De verschillen zijn gelijk, dus er is sprake van lineaire groei.',
        ],
      },
      watch: 'Controleer alle paren, en niet alleen het eerste.',
    },
    {
      t: 'De formule bij een tabel',
      p: [
        'Weet je dat de groei exponentieel is, dan lees je b af bij t = 0. Voor g deel je een getal door het vorige. Rond g af zoals in de opgave staat.',
      ],
      ex: {
        q:
          T('Stel de formule op van N. Rond de groeifactor af op 2 decimalen.') +
          tabel(UITLEG_EXP, [250, 295, 348, 411, 485]),
        steps: [
          metPijlen(UITLEG_EXP, [250, 295, 348, 411, 485], {
            onder: ['× 1,18', '× 1,18', '× 1,18', '× 1,18'],
          }),
          'De delingen zijn vrijwel gelijk, dus er is sprake van exponentiële groei.',
          'N = b*g^t met b = 250 en g ≈ 1,18',
          'Dus N = 250*1,18^t.',
        ],
      },
      watch: 'Deel het nieuwe getal door het vorige, en niet andersom.',
    },
  ],
};
