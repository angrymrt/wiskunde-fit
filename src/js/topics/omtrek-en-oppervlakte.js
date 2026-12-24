// Onderwerp: Omtrek en oppervlakte (#453). Hokjes tellen op roosterpapier, oppervlakte-eenheden omrekenen,
// rechthoeken en vierkanten, een figuur in rechthoeken verdelen, en rekenen met kosten en verpakkingen.
// Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
//
// Zoals in de methode: het rijtje km², hm² (ha), dam² (are), m², dm², cm², mm² met × 100 en : 100 per stap, en
// opp. = opp. I + opp. II bij een figuur die je verdeelt. De figuren komen uit maatFig in maatfiguren.js.
import { ri, pick, coin, until, near, rd, d } from '../math.js';
import { F, H, group, dots, euro, miss, trap } from './shared.js';
import { T } from '../typeset.js';
import { maatFig, randZin } from '../maatfiguren.js';

const LENGTE = ['km', 'hm', 'dam', 'm', 'dm', 'cm', 'mm'];
// Voluit, voor de tekst achter het veld, een hint en een valkuil: T zet een losse m daar cursief.
const NAAM = [
  'kilometer',
  'hectometer',
  'decameter',
  'meter',
  'decimeter',
  'centimeter',
  'millimeter',
];
const VIERKANT = NAAM.map((n) => `vierkante ${n}`);
const [M, DM, CM, MM] = [3, 4, 5, 6];
// Hoeveel millimeter elke lengte-eenheid is, alleen voor de controle v.
const IN_MM = [1e6, 1e5, 1e4, 1000, 100, 10, 1];

// Een getal met een komma, en vanaf 10 000 een spatie per drie cijfers.
const g = (x) => group(d(x));
const geld = (x) => group(euro(rd(x, 2)));
// T zet een losse letter cursief, als variabele. Hier is m altijd de eenheid meter, dus rechtop.
const TM = (s) => T(s).replace(/<span class="v">m<\/span>/g, 'm');
const HM = (s) => H(TM(s));
// In een stap met opp. I en opp. II is I een naam en geen variabele.
const HS = (s) => H(TM(s).replace(/<span class="v">(II?)<\/span>/g, '$1'));
// Een alinea met de eenheid meter: met een span ervoor toont de uitleg hem als HTML.
const PM = (s) => `<span></span>${TM(s)}`;
// x keer 10^e, zonder de afrondfouten van kommagetallen.
const tien = (x, e) => rd(e < 0 ? x / 10 ** -e : x * 10 ** e, 9);
const macht = (n) => g(10 ** Math.abs(n));
const som = (xs) =>
  rd(
    xs.reduce((t, x) => t + x, 0),
    6,
  );
const keer = (...xs) =>
  rd(
    xs.reduce((t, x) => t * x, 1),
    6,
  );

// De oppervlakte van een veelhoek uit de coördinaten van de hoekpunten, en de lengte van de rand. Alleen voor de
// controles v: de antwoorden zelf komen uit rechthoeken en halve rechthoeken.
const veelhoekOpp = (p) =>
  Math.abs(
    p.reduce((t, [x, y], i) => {
      const [a, b] = p[(i + 1) % p.length];
      return t + x * b - a * y;
    }, 0),
  ) / 2;
const zijdenVan = (p) =>
  p.map(([x, y], i) => {
    const [a, b] = p[(i + 1) % p.length];
    return rd(Math.hypot(a - x, b - y), 6);
  });

const VERWISSELD =
  'Je hebt de omtrek en de oppervlakte verwisseld. De omtrek is de lengte van de rand, en de oppervlakte is hoe groot het vlak is.';
// De valkuil voor omtrek en oppervlakte omgewisseld, met o en a de nummers van de velden.
const wisselTrap = (o, omtrek, a, opp) =>
  trap(
    'omtrek-en-oppervlakte-verwisseld',
    VERWISSELD,
    miss(o, [opp], omtrek, 1e-9),
    miss(a, [omtrek], opp, 1e-9),
  );

// --- 437 Omtrek en oppervlakte op roosterpapier ---

// Wat er op het roosterpapier staat, hoe lang de zijde van een hokje is en in welke eenheid.
const ROOSTERS = [
  { wat: 'een mozaïek', z: 1, j: CM },
  { wat: 'een sjabloon', z: 1, j: CM },
  { wat: 'een geitenweide', z: 2, j: M },
  { wat: 'een kampeerveld', z: 5, j: M },
  { wat: 'een eilandje in een meer', z: 10, j: M },
];
const lijst = (xs) =>
  xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} en ${xs[xs.length - 1]}`;

// Een figuur op het rooster spiegelen of draaien. De punten blijven op de kruispunten.
function stand(W, h, met = true) {
  const [sx, sy, ruil] = [coin(), coin(), met && coin()];
  return ([x, y]) => {
    const p = [sx ? rd(W - x, 6) : x, sy ? rd(h - y, 6) : y];
    return ruil ? [p[1], p[0]] : p;
  };
}

// Een figuur met alleen rechte hoeken: een rechthoek van W bij h waar stukken af zijn. af noemt die stukken.
function rechtVorm() {
  const soort = pick(['hoek', 'trap', 'blok', 'inham']);
  if (soort === 'hoek') {
    const [W, h] = [ri(4, 8), ri(3, 7)],
      [a, b] = [ri(1, W - 1), ri(1, h - 1)];
    return {
      W,
      h,
      af: [[a, b]],
      p: [
        [0, 0],
        [W, 0],
        [W, h - b],
        [W - a, h - b],
        [W - a, h],
        [0, h],
      ],
    };
  }
  if (soort === 'trap') {
    const [W, h] = [ri(5, 8), ri(4, 7)],
      a = ri(1, W - 3),
      a2 = ri(1, W - a - 1),
      b = ri(1, h - 2),
      b2 = ri(1, h - b - 1);
    // Rechtsboven gaat er een stuk van a + a2 bij b af, en daaronder nog een van a bij b2.
    return {
      W,
      h,
      af: [
        [a + a2, b],
        [a, b2],
      ],
      p: [
        [0, 0],
        [W, 0],
        [W, h - b - b2],
        [W - a, h - b - b2],
        [W - a, h - b],
        [W - a - a2, h - b],
        [W - a - a2, h],
        [0, h],
      ],
    };
  }
  const [W, h] = [ri(5, 8), ri(3, 7)],
    l = ri(1, W - 3),
    r = ri(1, W - l - 1),
    b = ri(1, h - 1);
  if (soort === 'blok')
    return {
      W,
      h,
      af: [
        [l, b],
        [r, b],
      ],
      p: [
        [0, 0],
        [W, 0],
        [W, h - b],
        [W - r, h - b],
        [W - r, h],
        [l, h],
        [l, h - b],
        [0, h - b],
      ],
    };
  return {
    W,
    h,
    inham: b,
    af: [[W - l - r, b]],
    p: [
      [0, 0],
      [W, 0],
      [W, h],
      [W - r, h],
      [W - r, h - b],
      [l, h - b],
      [l, h],
      [0, h],
    ],
  };
}

// Een rechthoek van W bij h met schuine hoeken eraf. hoek[k] is de halve rechthoek [a, b] die er bij hoek k af is,
// vanaf linksonder tegen de klok in. Met gat zit er ook een rechthoekig gat in, vrij van de schuine randen.
function schuinVorm(metGat) {
  return until(
    () => {
      const [W, h] = metGat ? [ri(5, 8), ri(5, 7)] : [ri(3, 8), ri(3, 7)],
        max = metGat ? 2 : 4,
        hoek = [0, 1, 2, 3].map(() => (coin() ? [ri(1, max), ri(1, max)] : null)),
        [a, b, c, e] = hoek.map((x) => x || [0, 0]),
        p = [
          [0, a[1]],
          [a[0], 0],
          [W - b[0], 0],
          [W, b[1]],
          [W, h - c[1]],
          [W - c[0], h],
          [e[0], h],
          [0, h - e[1]],
        ].filter(([x, y], i, ps) => {
          const v = ps[(i + 7) % 8];
          return x !== v[0] || y !== v[1];
        });
      let gat = null;
      if (metGat) {
        const [x, y] = [ri(2, W - 3), ri(2, h - 3)];
        gat = [x, y, ri(x + 1, W - 2), ri(y + 1, h - 2)];
      }
      return { W, h, af: hoek.filter(Boolean), p, gat, hoek: [a, b, c, e] };
    },
    ({ W, h, af, p, hoek: [a, b, c, e] }) =>
      af.length &&
      p.length > 3 &&
      a[0] + b[0] <= W &&
      c[0] + e[0] <= W &&
      a[1] + e[1] <= h &&
      b[1] + c[1] <= h,
  );
}

const roosterFig = (p, gaten, zin, w) =>
  maatFig({ vlakken: [{ p, gaten }], rooster: true, desc: zin, w });

function s437rooster() {
  const { wat, z, j } = pick(ROOSTERS),
    e = LENGTE[j],
    recht = coin(),
    vorm = recht ? rechtVorm() : schuinVorm(ri(0, 2) === 0),
    { W, h, af } = vorm,
    om = stand(W, h),
    p = vorm.p.map(om),
    gat = vorm.gat && [
      [vorm.gat[0], vorm.gat[1]],
      [vorm.gat[2], vorm.gat[1]],
      [vorm.gat[2], vorm.gat[3]],
      [vorm.gat[0], vorm.gat[3]],
    ],
    gaten = gat ? [gat.map(om)] : [],
    [gw, gh] = gat ? [vorm.gat[2] - vorm.gat[0], vorm.gat[3] - vorm.gat[1]] : [0, 0],
    afHokjes = som(af.map(([a, b]) => (recht ? a * b : (a * b) / 2))),
    hokjes = W * h - afHokjes - gw * gh,
    opp = hokjes * z * z,
    intro = `Op het roosterpapier staat ${wat}. Elk hokje is ${z} ${e} bij ${z} ${e}.`,
    perHokje = `Een hokje is ${z} ${e} bij ${z} ${e}, dus ${z} * ${z} = ${z * z} ${e}^2.`,
    fig = roosterFig(
      p,
      gaten,
      `Figuur op roosterpapier. De rand gaat vanaf een hoekpunt, in hokjes: ${randZin(p)}.${
        gat
          ? ` In de figuur zit een rechthoekig gat van ${zijdenVan(gaten[0])[0]} bij ${zijdenVan(gaten[0])[1]} hokjes.`
          : ''
      }`,
    ),
    naarOpp =
      z > 1
        ? [perHokje, `De oppervlakte is ${g(hokjes)} * ${z * z} = ${g(opp)} ${e}^2.`]
        : [`Elk hokje is 1 ${e}^2, dus de oppervlakte is ${g(opp)} ${e}^2.`],
    hokjeTrap = (i) =>
      z > 1 &&
      trap(
        'hokje-niet-meegerekend',
        `Een hokje is niet 1 bij 1 ${NAAM[j]}. Reken eerst uit hoe groot de oppervlakte van één hokje is.`,
        miss(i, [hokjes, hokjes * z], opp, 1e-9),
      );
  if (!recht)
    return {
      q: TM(
        `${intro} Bereken de {{oppervlakte|oppervlakte}}${gat ? ' van het gekleurde deel' : ''}.`,
      ),
      fig,
      fields: [F('Oppervlakte:', opp, VIERKANT[j])],
      hint: `Tel eerst de hele hokjes. Een schuine rand is de diagonaal van een rechthoek: aan elke kant ligt de helft van die rechthoek.${gat ? ' Het witte deel in het midden hoort er niet bij.' : ''}`,
      steps: [
        `Om de figuur past een rechthoek van ${W} bij ${h} hokjes. Dat zijn ${W} * ${h} = ${W * h} hokjes.`,
        `Bij ${af.length === 1 ? 'één hoek' : `${af.length} hoeken`} is er een halve rechthoek af: ${lijst(af.map(([a, b]) => `${a} * ${b} : 2 = ${g((a * b) / 2)}`))}.`,
        gat && `Het gat is ${gw} * ${gh} = ${gw * gh} ${gw * gh === 1 ? 'hokje' : 'hokjes'}.`,
        `Over blijft ${[W * h, ...af.map(([a, b]) => g((a * b) / 2)), ...(gat ? [gw * gh] : [])].join(' - ')} = ${g(hokjes)} hokjes.`,
        ...naarOpp,
      ]
        .filter(Boolean)
        .map(HM),
      traps: [
        hokjeTrap(0),
        gat &&
          trap(
            'gat-meegeteld',
            'Je hebt het gat meegeteld. Het witte deel in het midden hoort niet bij de oppervlakte.',
            miss(0, [opp + gw * gh * z * z], opp, 1e-9),
          ),
        trap(
          'schuine-hoeken-meegeteld',
          'Je hebt de rechthoek om de figuur heen berekend. Bij een schuine rand hoort maar de helft erbij.',
          miss(0, [(W * h - gw * gh) * z * z, W * h * z * z], opp, 1e-9),
        ),
        trap(
          'halve-rechthoek-helemaal-weg',
          'Bij een schuine rand is niet de hele rechthoek weg, maar de helft. De andere helft hoort bij de figuur.',
          miss(0, [(hokjes - afHokjes) * z * z], opp, 1e-9),
        ),
      ].filter(Boolean),
      // Controle met de coördinaten van de hoekpunten.
      v: () => near(opp, (veelhoekOpp(p) - som(gaten.map(veelhoekOpp))) * z * z),
    };
  const zijden = zijdenVan(p),
    omtrek = som(zijden) * z,
    // Ligt het midden van hokje (x, y) in de figuur? Voor de controle: tel de snijpunten van een lijn naar rechts.
    vol = (x, y) =>
      p.filter(([a, b], i) => {
        const [c, f] = p[(i + 1) % p.length];
        return a === c && a > x + 0.5 && Math.min(b, f) < y + 0.5 && Math.max(b, f) > y + 0.5;
      }).length %
        2 ===
      1,
    cellen = Array.from({ length: 100 }, (_, i) => [i % 10, Math.floor(i / 10)]).filter((c) =>
      vol(...c),
    ),
    buren = ([x, y]) => [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ],
    open = cellen.map((c) => buren(c).filter((b) => !vol(...b)).length);
  return {
    q: TM(`${intro} Bereken de {{omtrek|omtrek}} en de {{oppervlakte|oppervlakte}}.`),
    fig,
    fields: [F('Omtrek:', omtrek, NAAM[j]), F('Oppervlakte:', opp, VIERKANT[j])],
    hint: 'De omtrek is de lengte van de hele rand: loop langs de rand en tel de zijden van de hokjes. De oppervlakte vind je door de hokjes binnen de figuur te tellen.',
    steps: [
      `De rand is ${zijden.join(' + ')} = ${som(zijden)} zijden van een hokje lang.`,
      z > 1
        ? `Een zijde van een hokje is ${z} ${e}, dus de omtrek is ${som(zijden)} * ${z} = ${omtrek} ${e}.`
        : `Een zijde van een hokje is 1 ${e}, dus de omtrek is ${omtrek} ${e}.`,
      `Om de figuur past een rechthoek van ${W} bij ${h} hokjes. Daar gaat ${lijst(af.map(([a, b]) => `${a} * ${b} = ${a * b}`))} af.`,
      `Binnen de figuur liggen dus ${[W * h, ...af.map(([a, b]) => a * b)].join(' - ')} = ${hokjes} hokjes. Je kunt ze ook één voor één tellen.`,
      ...naarOpp,
    ].map(HM),
    traps: [
      wisselTrap(0, omtrek, 1, opp),
      hokjeTrap(1),
      z > 1 &&
        trap(
          'zijde-niet-meegerekend',
          `Je hebt de zijden van de hokjes geteld. Elke zijde is ${z} ${NAAM[j]} lang.`,
          miss(0, [som(zijden)], omtrek, 1e-9),
        ),
      vorm.inham &&
        trap(
          'inham-vergeten',
          'Je bent de rand van de inham vergeten. Loop ook langs de zijden die naar binnen gaan.',
          miss(0, [2 * (W + h) * z], omtrek, 1e-9),
        ),
      trap(
        'hokjes-langs-de-rand-geteld',
        'Je hebt de hokjes langs de rand geteld. Voor de omtrek tel je de zijden van de hokjes: een hokje op een hoek heeft er twee aan de rand.',
        miss(0, [open.filter(Boolean).length * z], omtrek, 1e-9),
      ),
      trap(
        'stuk-niet-eraf',
        'Je hebt de hele rechthoek om de figuur heen berekend. Tel alleen de gekleurde hokjes.',
        miss(1, [W * h * z * z], opp, 1e-9),
      ),
    ].filter(Boolean),
    // Controle: tel de hokjes een voor een, en voor de omtrek de zijden waar geen ander hokje aan vastzit.
    v: () => near(opp, cellen.length * z * z) && near(omtrek, som(open) * z),
  };
}

// --- 438 Oppervlakte-eenheden omrekenen ---

// hm² heet ook hectare (ha) en dam² ook are. In een vraag staan die namen het meest.
const kiesEenheid = (i) =>
  i === 1
    ? pick([
        ['ha', 'hectare'],
        ['ha', 'hectare'],
        ['hm^2', VIERKANT[1]],
      ])
    : i === 2
      ? pick([
          ['are', 'are'],
          ['dam^2', VIERKANT[2]],
        ])
      : [`${LENGTE[i]}^2`, VIERKANT[i]];

// Een eenheid in de vraag, met uitleg in een popup bij hectare en are.
const term = (k) => (k === 'ha' ? '{{hectare|ha}}' : k === 'are' ? '{{are|are}}' : k);

// Oppervlaktes uit het dagelijks leven: N · 10^e is het getal in eenheid i, naar zegt waar het heen kan.
const OPPERVLAKTES = [
  { t: (x) => `Een moeras is ${x} groot.`, i: 1, N: () => ri(12, 480), e: 0, naar: [0, 3] },
  { t: (x) => `Een tulpenveld is ${x} groot.`, i: 1, N: () => ri(11, 95), e: -1, naar: [2, 3] },
  { t: (x) => `Een speeltuin is ${x} groot.`, i: 2, N: () => ri(11, 78), e: -1, naar: [1, 3] },
  { t: (x) => `Een eiland is ${x} groot.`, i: 0, N: () => ri(13, 290), e: -1, naar: [1, 3] },
  { t: (x) => `Een parkeerplaats is ${x} groot.`, i: 3, N: () => ri(21, 98), e: 2, naar: [1, 2] },
  { t: (x) => `Een zolder is ${x} groot.`, i: 3, N: () => ri(125, 480), e: -1, naar: [4, 5] },
  { t: (x) => `Een snijplank is ${x} groot.`, i: 5, N: () => ri(81, 240), e: 1, naar: [3, 4] },
  {
    t: (x) => `Een vleugel van een vlinder is ${x} groot.`,
    i: 6,
    N: () => ri(210, 980),
    e: 0,
    naar: [5],
  },
];

function kaleOppervlakte() {
  const n = pick([1, 1, 1, 2, 2, 2, 3]),
    s = coin() ? 1 : -1,
    a = ri(0, 6 - n),
    i = s > 0 ? a : a + n,
    N = ri(1, 99) * 10 + ri(1, 9) * pick([0, 1]);
  // Beide getallen hebben hoogstens 4 decimalen en zijn kleiner dan 10 miljoen.
  const es = [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((e) => {
    const x = tien(N, e),
      y = tien(x, 2 * s * n);
    return [x, y].every((q) => q < 1e7 && near(q, rd(q, 4), 1e-9)) && Math.min(x, y) >= 0.01;
  });
  return { x: tien(N, pick(es)), i, j: i + s * n, tekst: null };
}
function oppervlakteVerhaal() {
  const s = pick(OPPERVLAKTES);
  return { x: tien(s.N(), s.e), i: s.i, j: pick(s.naar), tekst: s.t };
}

function s438omrekenen() {
  const { x, i, j, tekst } = pick([kaleOppervlakte, kaleOppervlakte, oppervlakteVerhaal])(),
    [van, vanNaam] = kiesEenheid(i),
    [naar, naarNaam] = kiesEenheid(j),
    n = Math.abs(j - i),
    kleiner = j > i,
    ans = tien(x, 2 * (j - i)),
    maat = `${g(x)} ${van}`,
    // Bij ha en are staat er in de uitwerking bij welke eenheid uit het rijtje dat is.
    ook = [
      [van, i],
      [naar, j],
    ]
      .filter(([k]) => k === 'ha' || k === 'are')
      .map(([k, m]) => `1 ${k} = 1 ${LENGTE[m]}^2`);
  return {
    q: TM(
      tekst
        ? `${tekst(`${g(x)} ${term(van)}`)} Hoeveel ${term(naar)} is dat?`
        : `Hoeveel ${term(naar)} is ${g(x)} ${term(van)}?`,
    ),
    fields: [F('Antwoord:', ans, naarNaam)],
    hint: `Zet de eenheden van oppervlakte op een rij: vierkante kilometer, hectare, are, vierkante meter, vierkante decimeter, vierkante centimeter, vierkante millimeter. Tel de stappen van ${vanNaam} naar ${naarNaam}. Bij oppervlakte is elke stap een factor 100.`,
    steps: [
      `Het rijtje is ${LENGTE.map((e) => `${e}^2`).join(', ')}.${ook.length ? ` Daarbij is ${ook.join(' en ')}.` : ''}`,
      `Van ${van} naar ${naar} is ${n} ${n === 1 ? 'stap' : 'stappen'} naar ${kleiner ? 'rechts' : 'links'}. Elke stap is een factor 100, dus je ${kleiner ? 'vermenigvuldigt met' : 'deelt door'} ${macht(2 * n)}.`,
      `${maat} = ${g(x)} ${kleiner ? '*' : ':'} ${macht(2 * n)} ${naar} = ${g(ans)} ${naar}`,
    ].map(HM),
    traps: [
      trap(
        'stap-keer-tien',
        'Je hebt met een factor 10 per stap gerekend. Dat is zo bij lengtes. Bij oppervlakte is elke stap een factor 100.',
        miss(0, [tien(x, j - i)], ans, 1e-9),
      ),
      trap(
        'verkeerde-kant-omgerekend',
        kleiner
          ? `Een ${naarNaam} is kleiner dan een ${vanNaam}. Er passen er dus meer in: je moet vermenigvuldigen.`
          : `Een ${naarNaam} is groter dan een ${vanNaam}. Er passen er dus minder in: je moet delen.`,
        miss(0, [tien(x, 2 * (i - j))], ans, 1e-9),
      ),
      trap(
        'niet-omgerekend',
        `Dit is het getal uit de vraag. Reken het nog om naar ${naarNaam}.`,
        miss(0, [x], ans, 1e-9),
      ),
      trap(
        'verkeerd-aantal-stappen',
        `Tel de stappen van ${vanNaam} naar ${naarNaam} nog eens. Vergeet hectare, are en vierkante decimeter niet.`,
        miss(
          0,
          [-4, -2, 2, 4].map((k) => tien(ans, k)),
          ans,
          1e-9,
        ),
      ),
    ].filter(Boolean),
    // Controle: de zijde van een vierkant met deze oppervlakte is in beide eenheden even lang.
    v: () => near((Math.sqrt(x) * IN_MM[i]) / (Math.sqrt(ans) * IN_MM[j]), 1),
  };
}

// --- 439 Omtrek en oppervlakte van een rechthoek en een vierkant ---

// Een rechthoek met de lengte in eenheid i en de breedte in eenheid k. L en B zijn de maten in millimeter.
const RECHTHOEKEN = [
  { wat: 'Een spandoek', i: M, k: CM, L: () => ri(15, 48) * 100, B: () => ri(12, 19) * 50 },
  { wat: 'Een tuinpad', i: M, k: CM, L: () => ri(8, 30) * 500, B: () => ri(8, 14) * 100 },
  { wat: 'Een boekenlegger', i: MM, k: CM, L: () => ri(24, 38) * 5, B: () => ri(7, 11) * 5 },
  { wat: 'Een prikbord', i: DM, k: CM, L: () => ri(17, 29) * 50, B: () => ri(41, 78) * 10 },
  { wat: 'Een badlaken', i: M, k: DM, L: () => ri(14, 21) * 100, B: () => ri(14, 26) * 50 },
];
// Dingen voor als je terugrekent, met de eenheid en de kleinste en grootste zijde.
const TERUG = [
  { wat: 'een vloerkleed', j: DM, min: 10, max: 30 },
  { wat: 'een placemat', j: CM, min: 25, max: 45 },
  { wat: 'een kippenren', j: M, min: 2, max: 12 },
  { wat: 'een dansvloer', j: M, min: 4, max: 18 },
  { wat: 'een raam', j: DM, min: 4, max: 20 },
];
const VLAKKEN = [
  { wat: 'een tegel', j: CM, min: 10, max: 40 },
  { wat: 'een servet', j: CM, min: 20, max: 45 },
  { wat: 'een bloembed', j: M, min: 2, max: 12 },
  { wat: 'een tafelblad', j: DM, min: 6, max: 16 },
];
const hoofd = (s) => s[0].toUpperCase() + s.slice(1);

function rechthoekMaten() {
  const { wat, i, k, L, B } = pick(RECHTHOEKEN),
    [l, b] = [L(), B()],
    j = pick([i, k]),
    e = LENGTE[j],
    [x, y] = [l / IN_MM[i], b / IN_MM[k]],
    [lj, bj] = [tien(x, j - i), tien(y, j - k)],
    omtrek = som([lj, lj, bj, bj]),
    opp = keer(lj, bj),
    reken = (z, van) =>
      `${g(z)} ${LENGTE[van]} = ${g(z)} ${j > van ? '*' : ':'} ${macht(j - van)} ${e} = ${g(tien(z, j - van))} ${e}`;
  return {
    q: TM(
      `${wat} is een rechthoek van ${g(x)} ${LENGTE[i]} lang en ${g(y)} ${LENGTE[k]} breed. Bereken de {{omtrek|omtrek}} in ${e} en de {{oppervlakte|oppervlakte}} in ${e}^2.`,
    ),
    fields: [F('Omtrek:', omtrek, NAAM[j]), F('Oppervlakte:', opp, VIERKANT[j])],
    hint: `Maak eerst de eenheden gelijk: reken alles om naar ${NAAM[j]}. De omtrek is alle zijden bij elkaar opgeteld. De oppervlakte is lengte keer breedte.`,
    steps: [
      j === i ? reken(y, k) : reken(x, i),
      `omtrek = 2 * ${g(lj)} + 2 * ${g(bj)} = ${g(omtrek)} ${e}`,
      `oppervlakte = lengte * breedte = ${g(lj)} * ${g(bj)} = ${g(opp)} ${e}^2`,
    ].map(HM),
    traps: [
      trap(
        'eenheden-niet-gelijk',
        `De lengte en de breedte hebben niet dezelfde eenheid. Reken ze eerst allebei om naar ${NAAM[j]}.`,
        miss(0, [som([x, x, y, y])], omtrek, 1e-9),
        miss(1, [keer(x, y)], opp, 1e-9),
      ),
      wisselTrap(0, omtrek, 1, opp),
      trap(
        'halve-omtrek',
        'Je hebt maar twee zijden opgeteld. Een rechthoek heeft vier zijden: twee keer de lengte en twee keer de breedte.',
        miss(0, [som([lj, bj])], omtrek, 1e-9),
      ),
    ].filter(Boolean),
    // Controle in hele millimeters.
    v: () =>
      near(omtrek * IN_MM[j], 2 * (l + b), 1e-6) && near((opp * IN_MM[j] ** 2) / (l * b), 1, 1e-9),
  };
}

function vierkantMaten() {
  const { wat, j, min, max } = pick(VLAKKEN),
    e = LENGTE[j],
    z = ri(min * 10, max * 10) / 10,
    omtrek = rd(4 * z, 6),
    opp = keer(z, z);
  return {
    q: TM(
      `${hoofd(wat)} is een vierkant met zijden van ${g(z)} ${e}. Bereken de {{omtrek|omtrek}} en de {{oppervlakte|oppervlakte}}.`,
    ),
    fields: [F('Omtrek:', omtrek, NAAM[j]), F('Oppervlakte:', opp, VIERKANT[j])],
    hint: 'Bij een vierkant zijn alle vier de zijden even lang. De lengte en de breedte zijn dus gelijk.',
    steps: [
      `omtrek = 4 * ${g(z)} = ${g(omtrek)} ${e}`,
      `oppervlakte = lengte * breedte = ${g(z)} * ${g(z)} = ${g(opp)} ${e}^2`,
    ].map(HM),
    traps: [
      wisselTrap(0, omtrek, 1, opp),
      trap(
        'zijde-keer-twee',
        'Voor de oppervlakte doe je de zijde keer zichzelf, en niet keer 2.',
        miss(1, [rd(2 * z, 6)], opp, 1e-9),
      ),
      trap(
        'halve-omtrek',
        'Je hebt maar twee zijden opgeteld. Een vierkant heeft vier zijden.',
        miss(0, [rd(2 * z, 6)], omtrek, 1e-9),
      ),
    ].filter(Boolean),
    // Controle: knip het vierkant in tienden bij tienden, en tel de zijden een voor een op.
    v: () => near(opp * 100, Math.round(z * 10) ** 2, 1e-6) && near(omtrek, som([z, z, z, z])),
  };
}

// Terug van de oppervlakte of de omtrek naar een zijde van een rechthoek.
function rechthoekTerug() {
  const { wat, j, min, max } = pick(TERUG),
    e = LENGTE[j],
    { l, b } = until(
      () => ({ l: ri(min * 2 + 1, max * 2) / 2, b: ri(min * 2, max * 2 - 1) / 2 }),
      (r) => r.b < r.l,
    ),
    omtrek = 2 * (l + b),
    opp = keer(l, b),
    v = () => near(opp, veelhoekOpp([[0, 0], [l, 0], [l, b], [0, b]])) && near((omtrek - 2 * l) * l, 2 * opp); // prettier-ignore
  if (coin())
    return {
      q: TM(
        `${hoofd(wat)} is een rechthoek met een {{oppervlakte|oppervlakte}} van ${g(opp)} ${e}^2. De lengte is ${g(l)} ${e}. Bereken de breedte en de {{omtrek|omtrek}}.`,
      ),
      fields: [F('Breedte:', b, NAAM[j]), F('Omtrek:', omtrek, NAAM[j])],
      hint: 'De oppervlakte is lengte keer breedte. Je weet de oppervlakte en de lengte, dus de breedte vind je door te delen.',
      steps: [
        `${g(l)} * breedte = ${g(opp)}`,
        `breedte = ${g(opp)} : ${g(l)} = ${g(b)} ${e}`,
        `omtrek = 2 * ${g(l)} + 2 * ${g(b)} = ${g(omtrek)} ${e}`,
      ].map(HM),
      traps: [
        trap(
          'afgetrokken-in-plaats-van-gedeeld',
          'Je hebt de lengte van de oppervlakte afgetrokken. De oppervlakte is lengte keer breedte, dus je moet delen.',
          miss(0, [rd(opp - l, 6)], b, 1e-9),
        ),
        trap(
          'oppervlakte-als-omtrek',
          'Je hebt gerekend alsof de oppervlakte de omtrek is. Deel de oppervlakte door de lengte.',
          miss(0, [rd(opp / 2 - l, 6), rd(opp / 4, 6)], b, 1e-9),
        ),
        trap(
          'halve-omtrek',
          'Je hebt maar twee zijden opgeteld. Een rechthoek heeft vier zijden: twee keer de lengte en twee keer de breedte.',
          miss(1, [l + b], omtrek, 1e-9),
        ),
      ].filter(Boolean),
      v,
    };
  return {
    q: TM(
      `${hoofd(wat)} is een rechthoek met een {{omtrek|omtrek}} van ${g(omtrek)} ${e}. De lengte is ${g(l)} ${e}. Bereken de breedte en de {{oppervlakte|oppervlakte}}.`,
    ),
    fields: [F('Breedte:', b, NAAM[j]), F('Oppervlakte:', opp, VIERKANT[j])],
    hint: 'In de omtrek zit de lengte twee keer. Haal die er twee keer af. Wat overblijft is twee keer de breedte.',
    steps: [
      `2 * ${g(l)} = ${g(2 * l)}, dus voor twee keer de breedte blijft ${g(omtrek)} - ${g(2 * l)} = ${g(2 * b)} ${e} over.`,
      `breedte = ${g(2 * b)} : 2 = ${g(b)} ${e}`,
      `oppervlakte = lengte * breedte = ${g(l)} * ${g(b)} = ${g(opp)} ${e}^2`,
    ].map(HM),
    traps: [
      trap(
        'niet-gehalveerd',
        'Dit is twee keer de breedte. Deel nog door 2.',
        miss(0, [2 * b], b, 1e-9),
      ),
      trap(
        'lengte-een-keer-eraf',
        'De lengte zit twee keer in de omtrek. Haal de lengte er dus twee keer af, en deel daarna door 2.',
        miss(0, [omtrek - l, (omtrek - l) / 2], b, 1e-9),
      ),
      trap(
        'omtrek-als-oppervlakte',
        'Je hebt gedeeld alsof de omtrek de oppervlakte is. De omtrek is alle zijden bij elkaar opgeteld.',
        miss(0, [omtrek / l], b, 0.0051),
      ),
      trap('omtrek-en-oppervlakte-verwisseld', VERWISSELD, miss(1, [omtrek], opp, 1e-9)),
    ].filter(Boolean),
    v,
  };
}

// Terug van de omtrek of de oppervlakte naar de zijde van een vierkant.
function vierkantTerug() {
  const { wat, j, min, max } = pick(VLAKKEN),
    e = LENGTE[j];
  if (coin()) {
    const z = ri(min * 2, max * 2) / 2,
      omtrek = 4 * z,
      opp = keer(z, z);
    return {
      q: TM(
        `${hoofd(wat)} is een vierkant met een {{omtrek|omtrek}} van ${g(omtrek)} ${e}. Bereken de lengte van een zijde en de {{oppervlakte|oppervlakte}}.`,
      ),
      fields: [F('Zijde:', z, NAAM[j]), F('Oppervlakte:', opp, VIERKANT[j])],
      hint: 'Een vierkant heeft vier zijden die even lang zijn. Bereken eerst hoe lang één zijde is.',
      steps: [
        `zijde = ${g(omtrek)} : 4 = ${g(z)} ${e}`,
        `oppervlakte = ${g(z)} * ${g(z)} = ${g(opp)} ${e}^2`,
      ].map(HM),
      traps: [
        trap(
          'door-twee-gedeeld',
          'Een vierkant heeft vier zijden die even lang zijn. Deel de omtrek dus door 4.',
          miss(0, [2 * z], z, 1e-9),
          miss(1, [4 * opp], opp, 1e-9),
        ),
        trap(
          'zijde-keer-twee',
          'Voor de oppervlakte doe je de zijde keer zichzelf, en niet keer 2.',
          miss(1, [2 * z], opp, 1e-9),
        ),
        trap(
          'omtrek-in-het-kwadraat',
          'Je hebt de omtrek keer zichzelf gedaan. Bereken eerst de zijde, en doe die keer zichzelf.',
          miss(1, [keer(omtrek, omtrek)], opp, 1e-9),
        ),
      ].filter(Boolean),
      v: () => near(omtrek, som([z, z, z, z])) && near(opp, veelhoekOpp([[0, 0], [z, 0], [z, z], [0, z]])), // prettier-ignore
    };
  }
  const z = ri(min, max),
    opp = z * z,
    omtrek = 4 * z;
  return {
    q: TM(
      `${hoofd(wat)} is een vierkant met een {{oppervlakte|oppervlakte}} van ${opp} ${e}^2. Bereken de lengte van een zijde en de {{omtrek|omtrek}}.`,
    ),
    fields: [F('Zijde:', z, NAAM[j]), F('Omtrek:', omtrek, NAAM[j])],
    hint: `De oppervlakte van een vierkant is de zijde keer zichzelf. Zoek het getal dat keer zichzelf ${opp} is.`,
    steps: [
      `${z} * ${z} = ${opp}, dus de zijde is ${z} ${e}.`,
      `omtrek = 4 * ${z} = ${omtrek} ${e}`,
    ].map(HM),
    traps: [
      trap(
        'oppervlakte-door-vier',
        'Je hebt de oppervlakte door 4 gedeeld. Dat doe je bij de omtrek. Zoek hier het getal dat keer zichzelf de oppervlakte is.',
        miss(0, [opp / 4], z, 1e-9),
        miss(1, [opp], omtrek, 1e-9),
      ),
      trap(
        'oppervlakte-gehalveerd',
        'De helft nemen is niet hetzelfde. Zoek het getal dat keer zichzelf de oppervlakte is.',
        miss(0, [opp / 2], z, 1e-9),
      ),
    ].filter(Boolean),
    v: () => near(Math.sqrt(opp), z) && near(omtrek, som([z, z, z, z])),
  };
}

const s439rechthoek = () =>
  pick([rechthoekMaten, rechthoekMaten, vierkantMaten, rechthoekTerug, vierkantTerug])();

// --- 440 Een figuur in rechthoeken verdelen ---

const PLATTEGRONDEN = {
  [M]: ['een magazijn', 'een kapsalon', 'een dakterras', 'een werkplaats'],
  [CM]: ['een stuk karton voor een maquette', 'een plank voor een kast', 'een lap vilt'],
};
const GATEN = {
  [M]: [
    ['In een grasveld ligt een rechthoekige vijver.', 'het gras'],
    ['Op een plein ligt een rechthoekige zandbak. De rest is bestraat.', 'het bestrate deel'],
    ['In een gevel zit een rechthoekig raam.', 'de gevel zonder het raam'],
  ],
  [CM]: [
    ['Uit een houten plaat is een rechthoekig gat gezaagd.', 'de plaat zonder het gat'],
    ['In een stuk karton is een rechthoekig venster geknipt.', 'het karton zonder het venster'],
  ],
};
// De eenheid, en hoeveel één stap in de figuur is.
const SCHALEN = [
  [M, 1],
  [M, 0.5],
  [CM, 5],
  [CM, 10],
];
const hoeken = (x0, y0, x1, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

// Elke vorm geeft de rand p, de maten (van, tot, naar) en de lijn waarmee je hem verdeelt, in stappen. reken
// krijgt een functie die stappen omzet naar tekst, en geeft de uitwerking.
function lVorm() {
  const [W, h] = [ri(8, 14), ri(7, 11)],
    [w, t] = [ri(3, W - 3), ri(3, h - 3)];
  return {
    W,
    h,
    p: [
      [0, 0],
      [W, 0],
      [W, t],
      [w, t],
      [w, h],
      [0, h],
    ],
    maten: [
      { van: [0, 0], tot: [W, 0], naar: [0, -1] },
      { van: [0, 0], tot: [0, h], naar: [-1, 0] },
      { van: [W, 0], tot: [W, t], naar: [1, 0] },
      { van: [0, h], tot: [w, h], naar: [0, 1] },
    ],
    stippel: [
      [w, 0],
      [w, t],
    ],
    namen: [
      [w / 2, h / 2],
      [(w + W) / 2, t / 2],
    ],
    delen: [
      [w, h],
      [W - w, t],
    ],
    rand: (n) =>
      `De zijden zonder maat zijn ${n(h)} - ${n(t)} = ${n(h - t)} en ${n(W)} - ${n(w)} = ${n(W - w)}.`,
    eerst: (n) => [`Rechthoek I is ${n(w)} bij ${n(h)}.`, `Rechthoek II is ${n(t)} aan de ene kant, en ${n(W)} - ${n(w)} = ${n(W - w)} aan de andere kant.`], // prettier-ignore
    dubbel: w * h + W * t,
  };
}
function tVorm() {
  const [W, h] = [ri(9, 14), ri(7, 11)],
    w = ri(3, W - 4),
    x = ri(2, W - w - 2),
    t = ri(3, h - 3);
  return {
    W,
    h,
    p: [
      [0, 0],
      [W, 0],
      [W, t],
      [x + w, t],
      [x + w, h],
      [x, h],
      [x, t],
      [0, t],
    ],
    maten: [
      { van: [0, 0], tot: [W, 0], naar: [0, -1] },
      { van: [W, 0], tot: [W, t], naar: [1, 0] },
      { van: [x, h], tot: [x + w, h], naar: [0, 1] },
      { van: [0, 0], tot: [0, h], naar: [-1, 0], lijn: true },
    ],
    hulp: [
      [
        [0, h],
        [x, h],
      ],
    ],
    stippel: [
      [x, t],
      [x + w, t],
    ],
    namen: [
      [x + w / 2, (t + h) / 2],
      [W / 2, t / 2],
    ],
    delen: [
      [w, h - t],
      [W, t],
    ],
    // Twee stukken van de rand staan niet in de figuur en zijn niet apart te berekenen, alleen samen.
    om: (n) => [
      'Niet elke zijde kun je apart uitrekenen, maar dat hoeft ook niet. Schuif in gedachten de stukken van de rand die naar binnen liggen recht naar buiten. Dan krijg je precies de rand van de rechthoek om de figuur, en die is even lang.',
      `omtrek = 2 * ${n(W)} + 2 * ${n(h)}`,
    ],
    eerst: (n) => [`Rechthoek I is ${n(w)} aan de ene kant, en ${n(h)} - ${n(t)} = ${n(h - t)} aan de andere kant.`, `Rechthoek II is ${n(W)} bij ${n(t)}.`], // prettier-ignore
    dubbel: w * h + W * t,
  };
}
function uVorm() {
  const [W, h] = [ri(9, 14), ri(6, 11)],
    a = ri(2, W - 6),
    b = ri(2, W - a - 4),
    t = ri(3, h - 2);
  return {
    W,
    h,
    inham: [W - a - b, t],
    p: [
      [0, 0],
      [W, 0],
      [W, h],
      [W - b, h],
      [W - b, h - t],
      [a, h - t],
      [a, h],
      [0, h],
    ],
    maten: [
      { van: [0, 0], tot: [W, 0], naar: [0, -1] },
      { van: [0, 0], tot: [0, h], naar: [-1, 0] },
      { van: [0, h], tot: [a, h], naar: [0, 1] },
      { van: [W - b, h], tot: [W, h], naar: [0, 1] },
      { van: [a, h - t], tot: [a, h], naar: [1, 0] },
    ],
    stippel: [
      [a, h],
      [W - b, h],
    ],
    rand: (n) =>
      `De zijden zonder maat zijn: de andere buitenkant, ook ${n(h)}, de andere kant van de inham, ook ${n(t)}, en de bodem van de inham, ${n(W - a - b)}.`,
    eerst: (n) => [`De inham is ${n(t)} aan de ene kant, en ${n(W)} - ${n(a)} - ${n(b)} = ${n(W - a - b)} aan de andere kant.`], // prettier-ignore
  };
}
function gatVorm() {
  const [W, h] = [ri(8, 14), ri(6, 11)],
    gw = ri(3, W - 4),
    gh = ri(2, h - 4),
    x = ri(2, W - gw - 1),
    y = ri(2, h - gh - 1);
  return {
    W,
    h,
    gat: [x, y, gw, gh],
    inham: [gw, gh],
    p: hoeken(0, 0, W, h),
    gaten: [hoeken(x, y, x + gw, y + gh)],
    maten: [
      { van: [0, 0], tot: [W, 0], naar: [0, -1] },
      { van: [0, 0], tot: [0, h], naar: [-1, 0] },
      { van: [x, y], tot: [x + gw, y], naar: [0, -1] },
      { van: [x, y], tot: [x, y + gh], naar: [1, 0] },
    ],
  };
}

const gelijk = (p, q) => p[0] === q[0] && p[1] === q[1];
// Een vorm in een van de standen, met de maten als getal: f is hoeveel één stap is.
function zetNeer(v, f) {
  const om = stand(v.W, v.h, !v.gat),
    // Een richting draait mee: het verschil van twee punten.
    kant = ([x, y]) => {
      const [a, b] = [om([0, 0]), om([x, y])];
      return [b[0] - a[0], b[1] - a[1]];
    },
    maten = v.maten.map((m) => ({
      van: om(m.van),
      tot: om(m.tot),
      naar: kant(m.naar),
      lijn: m.lijn,
      t: keer(Math.hypot(m.tot[0] - m.van[0], m.tot[1] - m.van[1]), f),
    })),
    p = v.p.map(om),
    gaten = (v.gaten || []).map((r) => r.map(om)),
    bij = (r) =>
      randZin(r, (i) => {
        const [a, b] = [r[i], r[(i + 1) % r.length]],
          m = maten.find(
            (k) => (gelijk(k.van, a) && gelijk(k.tot, b)) || (gelijk(k.van, b) && gelijk(k.tot, a)),
          );
        return m && !m.lijn && d(m.t);
      }),
    totaal = maten.find((m) => m.lijn),
    desc = `De rand van de figuur gaat vanaf een hoekpunt: ${bij(p)}.${
      totaal
        ? ` De hele ${totaal.van[0] === totaal.tot[0] ? 'hoogte' : 'breedte'} is ${d(totaal.t)}.`
        : ''
    }${gaten.map((r) => ` In de figuur zit een gat met de rand: ${bij(r)}.`).join('')}`,
    basis = {
      vlakken: [{ p, gaten }],
      maten,
      hulp: (v.hulp || []).map((l) => l.map(om)),
    };
  return {
    p,
    gaten,
    maten,
    fig: maatFig({ ...basis, desc }),
    // De figuur in de uitwerking, met de stippellijn en de namen van de delen.
    verdeeld:
      v.stippel &&
      maatFig({
        ...basis,
        stippel: [v.stippel.map(om)],
        namen: (v.namen || []).map((at, i) => ({ at: om(at), t: ['I', 'II'][i] })),
        desc: v.namen
          ? `Dezelfde figuur, met een stippellijn verdeeld in rechthoek I van ${v.delen[0].map((x) => d(x * f)).join(' bij ')} en rechthoek II van ${v.delen[1].map((x) => d(x * f)).join(' bij ')}.`
          : 'Dezelfde figuur, met een stippellijn langs de inham. Zo zie je de hele rechthoek.',
      }),
  };
}

function s440verdelen() {
  const v = pick([lVorm, lVorm, tVorm, uVorm, gatVorm, gatVorm])(),
    [j, f] = pick(SCHALEN),
    e = LENGTE[j],
    fig = zetNeer(v, f),
    n = (x) => g(keer(x, f)),
    k2 = (x) => keer(x, f, f),
    { W, h, delen, inham } = v,
    hokjes = delen ? som(delen.map(([a, b]) => a * b)) : W * h - inham[0] * inham[1],
    opp = k2(hokjes),
    maatIn = `De maten zijn in ${NAAM[j]}.`,
    weg = inham && inham[0] * inham[1],
    naam = v.gat ? 'gat' : 'inham',
    minStappen = inham && [
      `opp. hele rechthoek = ${n(W)} * ${n(h)} = ${g(k2(W * h))} ${e}^2`,
      `opp. ${naam} = ${n(inham[0])} * ${n(inham[1])} = ${g(k2(weg))} ${e}^2`,
      `opp. = ${g(k2(W * h))} - ${g(k2(weg))} = ${g(opp)} ${e}^2`,
    ],
    oppTraps = (i) => [
      inham &&
        trap(
          v.gat ? 'gat-meegeteld' : 'inham-meegeteld',
          `Dit is de oppervlakte van de hele rechthoek. ${v.gat ? 'Het gat' : 'De inham'} hoort er niet bij, dus die trek je er nog af.`,
          miss(i, [k2(W * h)], opp, 1e-9),
        ),
      inham &&
        trap(
          v.gat ? 'gat-opgeteld' : 'inham-opgeteld',
          `Je hebt ${v.gat ? 'het gat' : 'de inham'} erbij opgeteld. Dat stuk is juist weg, dus je moet aftrekken.`,
          miss(i, [k2(W * h + weg)], opp, 1e-9),
        ),
      delen &&
        trap(
          'stuk-dubbel-geteld',
          'De twee rechthoeken overlappen elkaar, dus je telt een stuk dubbel. Trek een lijn en reken de maten van elke rechthoek opnieuw uit.',
          miss(i, [k2(v.dubbel)], opp, 1e-9),
        ),
      delen &&
        trap(
          'hele-rechthoek-genomen',
          'Dit is de oppervlakte van de rechthoek om de figuur heen. Een deel daarvan hoort er niet bij.',
          miss(i, [k2(W * h)], opp, 1e-9),
        ),
    ];
  const oppV = () =>
    near(opp, (veelhoekOpp(fig.p) - som(fig.gaten.map(veelhoekOpp))) * f * f, 1e-6);
  if (v.gat) {
    const [zin, deel] = pick(GATEN[j]);
    return {
      q: TM(`${zin} ${maatIn} Bereken de {{oppervlakte|oppervlakte}} van ${deel}.`),
      fig: fig.fig,
      fields: [F('Oppervlakte:', opp, VIERKANT[j])],
      hint: 'Bereken eerst de oppervlakte van de hele rechthoek. Trek daar de oppervlakte van het witte deel van af.',
      steps: minStappen.map(HM),
      traps: oppTraps(0).filter(Boolean),
      v: oppV,
    };
  }
  const zijden = zijdenVan(fig.p).map((z) => keer(z, f)),
    omtrek = keer(2 * (W + h) + (inham ? 2 * inham[1] : 0), f),
    gegeven = som(fig.maten.map((m) => m.t));
  return {
    q: TM(
      `Dit is ${j === M ? 'de plattegrond van ' : ''}${pick(PLATTEGRONDEN[j])}. ${maatIn} Bereken de {{oppervlakte|oppervlakte}} en de {{omtrek|omtrek}}.`,
    ),
    fig: fig.fig,
    fields: [F('Oppervlakte:', opp, VIERKANT[j]), F('Omtrek:', omtrek, NAAM[j])],
    hint: delen
      ? 'Trek een lijn, zodat je twee rechthoeken krijgt. Niet elke maat staat erbij: die reken je eerst uit door twee maten van elkaar af te trekken.'
      : 'Bereken eerst de oppervlakte van de hele rechthoek, zonder inham. Trek daar de inham van af. De breedte van de inham reken je uit met de andere maten.',
    steps: [
      H(fig.verdeeld),
      ...v.eerst(n).map(HS),
      ...(delen
        ? [
            ...delen.map(
              ([a, b], i) => `opp. ${['I', 'II'][i]} = ${n(a)} * ${n(b)} = ${g(k2(a * b))} ${e}^2`,
            ),
            `opp. = opp. I + opp. II = ${delen.map(([a, b]) => g(k2(a * b))).join(' + ')} = ${g(opp)} ${e}^2`,
          ]
        : minStappen
      ).map(HS),
      ...(v.om
        ? [HM(v.om(n)[0]), HM(`${v.om(n)[1]} = ${g(omtrek)} ${e}`)]
        : [HM(v.rand(n)), HM(`omtrek = ${zijden.map(g).join(' + ')} = ${g(omtrek)} ${e}`)]),
    ],
    traps: [
      ...oppTraps(0),
      wisselTrap(1, omtrek, 0, opp),
      trap(
        'zijden-vergeten',
        'Je hebt alleen de maten opgeteld die in de figuur staan. Reken ook de andere zijden uit, en tel de hele rand.',
        miss(1, [gegeven], omtrek, 1e-9),
      ),
      inham &&
        trap(
          'inham-vergeten',
          'Je bent de rand van de inham vergeten. Loop ook langs de zijden die naar binnen gaan.',
          miss(1, [keer(2 * (W + h), f)], omtrek, 1e-9),
        ),
    ].filter(Boolean),
    // Controle: de oppervlakte met de coördinaten van de hoekpunten, en de omtrek zijde voor zijde.
    v: () => oppV() && near(omtrek, som(zijden)),
  };
}
// --- 441 Rekenen met oppervlakte ---

const NAMEN = ['Silke', 'Mats', 'Nour', 'Tijn', 'Evy', 'Kasper', 'Dilara', 'Olaf'];

// Verpakkingen: per is hoeveel m² een verpakking dekt, en prijs wat een verpakking kost.
const VERPAKKINGEN = [
  {
    t: (n, l, b) => `${n} bedekt een plat dak van ${l} m bij ${b} m met mos.`,
    zin: (c, p) => `Een krat mos is genoeg voor ${c} m^2 en kost ${p} euro.`,
    pak: 'krat',
    pakken: 'kratten',
    l: [6, 16],
    b: [5, 11],
    per: [2, 3, 4],
    prijs: [18, 45],
  },
  {
    t: (n, l, b) => `${n} verft een schutting van ${l} m lang en ${b} m hoog aan één kant.`,
    zin: (c, p) => `Een blik verf is genoeg voor ${c} m^2 en kost ${p} euro.`,
    pak: 'blik',
    pakken: 'blikken',
    l: [16, 60],
    b: [3, 5],
    per: [6, 8, 9, 12],
    prijs: [14, 39],
  },
  {
    t: (n, l, b) => `${n} zaait een bloemenweide van ${l} m bij ${b} m.`,
    zin: (c, p) => `Een zak bloemenzaad is genoeg voor ${c} m^2 en kost ${p} euro.`,
    pak: 'zak',
    pakken: 'zakken',
    l: [24, 60],
    b: [16, 40],
    per: [25, 40, 60],
    prijs: [9, 28],
  },
];
// Het aantal pakken als stap, zoals 84 : 9 = 9,33..., dus 10 pakken.
const naarBoven = (a, b, x, pakken) => `${g(a)} : ${g(b)} = ${dots(a / b)}, dus ${x} ${pakken}.`;
const AFRONDEN = (pakken) =>
  `Je kunt alleen hele ${pakken} kopen. Met dit aantal kom je tekort, dus je rondt altijd naar boven af.`;

function verpakkingen() {
  const s = pick(VERPAKKINGEN),
    naam = pick(NAMEN),
    { l, b, per } = until(
      () => ({ l: ri(...s.l) / 2, b: ri(...s.b) / 2, per: pick(s.per) }),
      (r) => r.b <= r.l && (r.l * r.b) % r.per,
    ),
    p = ri(...s.prijs) + pick([0, 0.5]),
    opp = l * b,
    aantal = Math.ceil(opp / per),
    kosten = keer(aantal, p);
  return {
    q: TM(
      `${s.t(naam, g(l), g(b))} ${s.zin(per, geld(p))} Hoeveel ${s.pakken} moet ${naam} kopen, en hoeveel kosten die samen?`,
    ),
    fields: [F('Aantal:', aantal, s.pakken), F('Kosten: €', kosten)],
    hint: `Bereken eerst de oppervlakte. Deel die door wat er in één ${s.pak} past. Je kunt geen deel van een ${s.pak} kopen.`,
    steps: [
      `De oppervlakte is ${g(l)} * ${g(b)} = ${g(opp)} m^2.`,
      naarBoven(opp, per, aantal, s.pakken),
      `De kosten zijn ${aantal} * ${geld(p)} = ${geld(kosten)} euro.`,
    ].map(HM),
    traps: [
      trap('naar-beneden-afgerond', AFRONDEN(s.pakken), miss(0, [aantal - 1], aantal, 1e-9), miss(1, [keer(aantal - 1, p)], kosten, 1e-9)), // prettier-ignore
      trap(
        'niet-afgerond',
        `Je kunt geen deel van een ${s.pak} kopen. Rond het aantal ${s.pakken} eerst naar boven af, en bereken daarna de kosten.`,
        miss(0, [opp / per], aantal, 0.0051),
        miss(1, [(opp / per) * p], kosten, 0.0051),
      ),
      trap(
        'omtrek-gebruikt',
        'Je hebt met de omtrek gerekend. Hier gaat het om het hele vlak, dus om de oppervlakte.',
        miss(0, [Math.ceil((2 * (l + b)) / per)], aantal, 1e-9),
      ),
    ].filter(Boolean),
    // Controle: met dit aantal is er genoeg, en met een minder niet.
    v: () =>
      aantal * per >= opp &&
      (aantal - 1) * per < opp &&
      near(kosten * 2, aantal * Math.round(p * 2), 1e-6),
  };
}

const TEGELS = [
  [20, 20],
  [25, 25],
  [30, 30],
  [40, 40],
  [50, 50],
  [20, 40],
  [30, 60],
];
const VLOEREN = ['een badkamer', 'een serre', 'een kantine', 'een gang', 'een terras'];
function tegels() {
  const naam = pick(NAMEN),
    vloer = pick(VLOEREN),
    { t, nx, ny, doos } = until(
      () => ({ t: pick(TEGELS), nx: ri(8, 30), ny: ri(6, 24), doos: pick([6, 8, 10, 12]) }),
      ({ t: [a, b], nx: x, ny: y, doos: n }) =>
        x * a >= y * b && y * b >= 180 && x * a <= 900 && (x * y) % n,
    ),
    [l, b] = [(nx * t[0]) / 100, (ny * t[1]) / 100],
    opp = keer(l, b),
    cm2 = Math.round(opp * 10000),
    tegel = t[0] * t[1],
    aantal = cm2 / tegel,
    dozen = Math.ceil(aantal / doos);
  return {
    q: TM(
      `${naam} legt tegels op de vloer van ${vloer} van ${g(l)} m bij ${g(b)} m. Een tegel is ${t[0]} cm bij ${t[1]} cm, en in een doos zitten ${doos} tegels. Hoeveel tegels zijn er nodig, en hoeveel dozen moet ${naam} kopen?`,
    ),
    fields: [F('Tegels:', aantal), F('Dozen:', dozen)],
    hint: 'Bereken de oppervlakte van de vloer en van één tegel in dezelfde eenheid, bijvoorbeeld vierkante centimeter. Deel ze daarna op elkaar. Je kunt alleen hele dozen kopen.',
    steps: [
      `opp. vloer = ${g(l)} * ${g(b)} = ${g(opp)} m^2 = ${g(cm2)} cm^2`,
      `opp. tegel = ${t[0]} * ${t[1]} = ${g(tegel)} cm^2`,
      `Er zijn ${g(cm2)} : ${g(tegel)} = ${aantal} tegels nodig.`,
      naarBoven(aantal, doos, dozen, 'dozen'),
    ].map(HM),
    traps: [
      trap(
        'eenheden-niet-gelijk',
        'De vloer is in meter en de tegel in centimeter. Reken eerst om, zodat beide oppervlaktes dezelfde eenheid hebben.',
        miss(0, [opp / tegel], aantal, 0.0051),
        miss(0, [opp / tegel], aantal, 1e-9),
      ),
      trap(
        'stap-keer-tien',
        'Een vierkante meter is 100 · 100 = 10 000 vierkante centimeter, en niet 100 of 1000.',
        miss(0, [aantal / 100, aantal / 10], aantal, 0.0051),
      ),
      trap('naar-beneden-afgerond', AFRONDEN('dozen'), miss(1, [dozen - 1], dozen, 1e-9)),
      trap(
        'niet-afgerond',
        'Je kunt geen deel van een doos kopen. Rond het aantal dozen naar boven af.',
        miss(1, [aantal / doos], dozen, 0.0051),
      ),
    ].filter(Boolean),
    // Controle: leg de tegels in rijen, en vul de dozen.
    v: () =>
      aantal === Math.round((l * 100) / t[0]) * Math.round((b * 100) / t[1]) &&
      dozen * doos >= aantal &&
      (dozen - 1) * doos < aantal,
  };
}

// Een prijs per m², met de breedte in centimeter, en bezorgkosten.
const MATERIALEN = [
  { wat: 'kunstgras', l: [21, 78], b: [12, 39], prijs: [11, 29] },
  { wat: 'vloerbedekking', l: [25, 68], b: [14, 39], prijs: [15, 42] },
  { wat: 'zeildoek', l: [21, 60], b: [11, 29], prijs: [8, 24] },
  { wat: 'wolvilt', l: [31, 89], b: [11, 28], prijs: [12, 26] },
];
function prijsPerMeter() {
  const s = pick(MATERIALEN),
    naam = pick(NAMEN),
    { l, B } = until(
      () => ({ l: ri(...s.l) / 10, B: ri(...s.b) * 10 }),
      (r) => r.B < r.l * 100,
    ),
    b = B / 100,
    p = ri(...s.prijs),
    bezorg = ri(3, 9) * 5,
    opp = keer(l, b),
    zonder = keer(opp, p),
    kosten = rd(zonder + bezorg, 2);
  return {
    q: TM(
      `${naam} koopt een stuk ${s.wat} van ${g(l)} m lang en ${B} cm breed. Het kost ${p} euro per m^2. De bezorgkosten zijn ${bezorg} euro. Hoeveel betaalt ${naam} in totaal?`,
    ),
    fields: [F('Totaal: €', kosten)],
    hint: 'De prijs is per vierkante meter. Reken de breedte dus eerst om naar meter, en bereken dan de oppervlakte. Vergeet de bezorgkosten niet.',
    steps: [
      `${B} cm = ${B} : 100 m = ${g(b)} m`,
      `De oppervlakte is ${g(l)} * ${g(b)} = ${g(opp)} m^2.`,
      `De prijs is ${g(opp)} * ${p} = ${geld(zonder)} euro.`,
      `Met de bezorgkosten is dat ${geld(zonder)} + ${bezorg} = ${geld(kosten)} euro.`,
    ].map(HM),
    traps: [
      trap(
        'bezorgkosten-vergeten',
        'Je bent de bezorgkosten vergeten. Tel die er nog bij op.',
        miss(0, [zonder], kosten, 1e-9),
      ),
      trap(
        'eenheden-niet-gelijk',
        'De lengte is in meter en de breedte in centimeter. Reken de breedte eerst om naar meter.',
        miss(0, [keer(l, B, p), keer(l, B, p) + bezorg], kosten, 1e-9),
      ),
      trap(
        'omtrek-gebruikt',
        'Je hebt met de omtrek gerekend. De prijs is per vierkante meter, dus je hebt de oppervlakte nodig.',
        miss(0, [keer(2 * (l + b), p), rd(2 * (l + b) * p + bezorg, 2)], kosten, 1e-9),
      ),
    ].filter(Boolean),
    // Controle in hele centen: de lengte in decimeter keer de breedte in decimeter geeft vierkante decimeter.
    v: () => Math.round(kosten * 100) === Math.round(l * 10) * (B / 10) * p + bezorg * 100,
  };
}

// Een terrein in hectare, met een aantal per hectare.
const TERREINEN = [
  { t: 'plant een nieuw bos op', per: [15, 30], stap: 100, wat: 'boompjes' },
  { t: 'ontwerpt een zonnepark op', per: [18, 26], stap: 100, wat: 'zonnepanelen' },
  { t: 'maakt een bloembollenveld van', per: [30, 60], stap: 5000, wat: 'bloembollen' },
];
function terrein() {
  const s = pick(TERREINEN),
    naam = pick(NAMEN),
    { l, b } = until(
      () => ({ l: ri(6, 24) * 20, b: ri(5, 15) * 20 }),
      (r) => r.b <= r.l && r.l * r.b !== 10000,
    ),
    per = ri(...s.per) * s.stap,
    m2 = l * b,
    ha = m2 / 10000,
    aantal = keer(ha, per);
  return {
    q: TM(
      `${naam} ${s.t} een terrein van ${l} m bij ${b} m. Per {{hectare|hectare}} komen er ${g(per)} ${s.wat}. Hoeveel {{hectare|hectare}} is het terrein, en hoeveel ${s.wat} zijn er nodig?`,
    ),
    fields: [F('Oppervlakte:', ha, 'hectare'), F('Nodig:', aantal, s.wat)],
    hint: 'Bereken eerst de oppervlakte in vierkante meter. Een hectare is een vierkante hectometer. Van vierkante meter naar hectare is dus twee stappen.',
    steps: [
      `De oppervlakte is ${l} * ${b} = ${g(m2)} m^2.`,
      `1 ha = 1 hm^2 = ${g(10000)} m^2`,
      `${g(m2)} m^2 = ${g(m2)} : ${g(10000)} ha = ${g(ha)} ha`,
      `Er zijn ${g(ha)} * ${g(per)} = ${g(aantal)} ${s.wat} nodig.`,
    ].map(HM),
    traps: [
      trap(
        'niet-omgerekend',
        'Dit is de oppervlakte in vierkante meter. Reken die nog om naar hectare.',
        miss(0, [m2], ha, 1e-9),
      ),
      trap(
        'stap-keer-tien',
        'Een hectare is 100 meter bij 100 meter. Dat is 10 000 vierkante meter, en niet 100 of 1000.',
        miss(0, [m2 / 100, m2 / 1000], ha, 1e-9),
      ),
      trap(
        'gedeeld-in-plaats-van-keer',
        `Op één hectare komen er ${g(per)} ${s.wat}. Voor het hele terrein doe je dat keer het aantal hectare.`,
        miss(1, [per / ha], aantal, 0.0051),
      ),
    ].filter(Boolean),
    // Controle: een hectare is een vierkant van 100 m bij 100 m.
    v: () => near(ha, (l / 100) * (b / 100)) && near(aantal * 10000, per * m2, 1e-3),
  };
}

const s441toepassen = () => pick([verpakkingen, verpakkingen, tegels, prijsPerMeter, terrein])();

export default {
  slug: 'omtrek-en-oppervlakte',
  title: 'Omtrek en oppervlakte',
  intro:
    'De omtrek is hoe lang de rand van een figuur is, en de oppervlakte is hoe groot het vlak is. Hier bereken je allebei, op roosterpapier en met lengte en breedte. Ook reken je oppervlakte-eenheden om, zoals hectare naar vierkante meter, en verdeel je een figuur in rechthoeken.',
  description:
    'Omtrek en oppervlakte berekenen van rechthoeken en samengestelde figuren, en m², are en hectare omrekenen. Gratis oefenen met uitleg en hints.',
  videos: {},
  skills: [
    [437, 'Omtrek en oppervlakte op roosterpapier', s437rooster],
    [438, 'Oppervlakte-eenheden omrekenen', s438omrekenen],
    [439, 'Omtrek en oppervlakte van een rechthoek', s439rechthoek],
    [440, 'Een figuur in rechthoeken verdelen', s440verdelen],
    [441, 'Rekenen met oppervlakte', s441toepassen],
  ],
  learn: [
    {
      t: 'Omtrek en oppervlakte',
      p: [
        'De {{=omtrek|omtrek}} is de lengte van de hele rand van een figuur. De {{=oppervlakte|oppervlakte}} is hoe groot het vlak binnen de rand is.',
        PM(
          'Omtrek is een lengte, dus die geef je in bijvoorbeeld cm. Oppervlakte geef je in bijvoorbeeld cm^2. Een vierkant van 1 cm bij 1 cm heeft een oppervlakte van 1 cm^2.',
        ),
        'Op roosterpapier tel je voor de omtrek de zijden van de hokjes langs de rand. Voor de oppervlakte tel je de hokjes. Loopt een rand schuin door een rechthoek van hokjes, dan hoort de helft van die rechthoek bij de figuur.',
      ],
      ex: {
        q: `${TM('Elk hokje is 1 cm bij 1 cm. Bereken de oppervlakte.')}${roosterFig(
          [
            [0, 0],
            [6, 0],
            [6, 2],
            [3, 4],
            [0, 4],
          ],
          [],
          'Figuur op roosterpapier. De rand gaat vanaf linksonder, in hokjes: 6 naar rechts; 2 omhoog; schuin: 3 naar links en 2 omhoog; 3 naar links; 4 omlaag.',
          214,
        )}`,
        steps: [
          'Om de figuur past een rechthoek van 6 bij 4 hokjes. Dat zijn 6 * 4 = 24 hokjes.',
          'Rechtsboven is er een halve rechthoek af: 3 * 2 : 2 = 3 hokjes.',
          'De oppervlakte is 24 - 3 = 21 cm^2.',
        ].map(HM),
      },
      watch:
        'Kijk hoe groot een hokje is. Is een hokje 2 bij 2 meter, dan is de oppervlakte van één hokje 4 vierkante meter.',
    },
    {
      t: 'Oppervlakte-eenheden omrekenen',
      p: [
        PM(
          'De eenheden van oppervlakte op een rij: km^2, hm^2, dam^2, m^2, dm^2, cm^2, mm^2. Een hm^2 heet ook een {{=hectare|hectare}} (ha), en een dam^2 heet ook een {{=are|are}}.',
        ),
        PM(
          'In een vierkant van 1 m bij 1 m passen 10 rijen van 10 vierkanten van 1 dm bij 1 dm. Dus 1 m^2 = 100 dm^2.',
        ),
        `Bij oppervlakte is elke stap naar rechts dus × 100, en elke stap naar links : 100. Twee stappen is een factor ${g(10000)}.`,
      ],
      ex: {
        q: TM('Hoeveel m^2 is 2,3 ha?'),
        steps: [
          '1 ha = 1 hm^2. Van hm^2 naar m^2 is 2 stappen naar rechts.',
          `2,3 ha = 2,3 * ${g(10000)} m^2 = ${g(23000)} m^2`,
        ].map(HM),
      },
      ex2: {
        q: TM('Hoeveel dm^2 is 640 cm^2?'),
        steps: [
          'Van cm^2 naar dm^2 is 1 stap naar links. Je deelt dus door 100.',
          '640 cm^2 = 640 : 100 dm^2 = 6,4 dm^2',
        ].map(HM),
      },
      watch:
        'Bij lengte is een stap een factor 10, maar bij oppervlakte is een stap een factor 100.',
    },
    {
      t: 'Rechthoek en vierkant',
      p: [
        'De oppervlakte van een rechthoek is lengte · breedte. Voor de omtrek tel je de vier zijden op: twee keer de lengte en twee keer de breedte.',
        'De lengte en de breedte moeten dezelfde eenheid hebben. Reken dus eerst om als dat nodig is.',
        'Weet je de oppervlakte en de lengte, dan vind je de breedte door te delen. Weet je de omtrek en de lengte, dan haal je de lengte er twee keer af en deel je door 2.',
      ],
      ex: {
        q: TM(
          'Een sjaal is een rechthoek van 1,6 m lang en 35 cm breed. Bereken de omtrek in cm en de oppervlakte in cm^2.',
        ),
        steps: [
          '1,6 m = 1,6 * 100 cm = 160 cm',
          'omtrek = 2 * 160 + 2 * 35 = 390 cm',
          'oppervlakte = lengte * breedte = 160 * 35 = 5600 cm^2',
        ].map(HM),
      },
      ex2: {
        q: TM('Een rechthoek heeft een omtrek van 42 cm. De lengte is 13 cm. Bereken de breedte.'),
        steps: [
          '2 * 13 = 26, dus voor twee keer de breedte blijft 42 - 26 = 16 cm over.',
          'breedte = 16 : 2 = 8 cm',
        ].map(HM),
      },
      watch:
        'Verwissel omtrek en oppervlakte niet. Bij de omtrek tel je op, bij de oppervlakte vermenigvuldig je.',
    },
    {
      t: 'Een figuur in rechthoeken verdelen',
      p: [
        'Is een figuur geen rechthoek, dan kun je hem vaak in rechthoeken verdelen. Bereken de oppervlakte van elke rechthoek, en tel ze op.',
        'Mist er een stuk, zoals een gat, dan kun je ook de hele rechthoek nemen en het stuk eraf trekken.',
        'Staat een maat er niet bij, reken die dan eerst uit met de andere maten.',
      ],
      ex: {
        q: `${TM('De maten zijn in meter. Bereken de oppervlakte.')}${maatFig({
          vlakken: [
            {
              p: [
                [0, 0],
                [9, 0],
                [9, 3],
                [4, 3],
                [4, 7],
                [0, 7],
              ],
            },
          ],
          stippel: [
            [
              [4, 0],
              [4, 3],
            ],
          ],
          namen: [
            { at: [2, 3.5], t: 'I' },
            { at: [6.5, 1.5], t: 'II' },
          ],
          maten: [
            { van: [0, 0], tot: [9, 0], t: 9, naar: [0, -1] },
            { van: [0, 0], tot: [0, 7], t: 7, naar: [-1, 0] },
            { van: [9, 0], tot: [9, 3], t: 3, naar: [1, 0] },
            { van: [0, 7], tot: [4, 7], t: 4, naar: [0, 1] },
          ],
          desc: 'Figuur in de vorm van een L. Onder is de figuur 9 breed, links 7 hoog, rechts 3 hoog en boven 4 breed. Een stippellijn verdeelt de figuur in rechthoek I links, over de hele hoogte, en rechthoek II rechtsonder.',
          w: 214,
        })}`,
        steps: [
          'Rechthoek I is 4 bij 7. Rechthoek II is 3 hoog en 9 - 4 = 5 breed.',
          'opp. = opp. I + opp. II = 4 * 7 + 5 * 3 = 28 + 15 = 43 m^2',
        ].map(HS),
      },
      watch: 'Zorg dat de rechthoeken elkaar niet overlappen. Anders tel je een stuk dubbel.',
    },
    {
      t: 'Rekenen met oppervlakte',
      p: [
        'Bij verf, tegels of zaad bereken je eerst de oppervlakte. Let op de eenheid: een prijs per vierkante meter vraagt om een oppervlakte in vierkante meter.',
        'Een deel van een verpakking kun je niet kopen. Rond het aantal verpakkingen dus altijd naar boven af.',
      ],
      ex: {
        q: TM(
          'Een muur van 7,5 m bij 3 m wordt geverfd. Een pot verf is genoeg voor 7 m^2 en kost 16 euro. Hoeveel kost de verf?',
        ),
        steps: [
          'De oppervlakte is 7,5 * 3 = 22,5 m^2.',
          naarBoven(22.5, 7, 4, 'potten'),
          'De kosten zijn 4 * 16 = 64 euro.',
        ].map(HM),
      },
      watch: 'Met 3 potten kom je hier tekort, ook al ligt 3,21 dichter bij 3 dan bij 4.',
    },
  ],
};
