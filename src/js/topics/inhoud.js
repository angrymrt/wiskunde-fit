// Onderwerp: Inhoud (#455). Inhoudseenheden omrekenen, ook tussen kubieke eenheden en liters, inhouden optellen,
// de inhoud en de oppervlakte van een balk, en rekenen met waterhoogte, vullen en neerslag. Vraaggeneratoren staan
// bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
//
// Zoals in de methode: het rijtje km³ tot en met mm³ met × 1000 en : 1000 per stap, het rijtje l, dl, cl, ml met
// × 10 en : 10, en 1 l = 1 dm³ en 1 ml = 1 cm³ als verbinding. De oppervlakte van een balk is die van de uitslag.
import { ri, pick, coin, until, near, rd, d } from '../math.js';
import { LENGTE, NAAM, g, tien, macht, som, keer, lengteOm } from '../eenheden.js';
import { F, H, TM, group, dots, miss, trap } from './shared.js';
import { maatFig } from '../maatfiguren.js';

const [M, DM, CM, MM] = [3, 4, 5, 6];
// De eenheden van inhoud: k is de afkorting, p de plek in het rijtje en stap het aantal nullen per stap.
const KUBIEK = LENGTE.map((e, p) => ({ k: `${e}^3`, naam: `kubieke ${NAAM[p]}`, p, stap: 3 }));
const LITERS = [
  ['l', 'liter'],
  ['dl', 'deciliter'],
  ['cl', 'centiliter'],
  ['ml', 'milliliter'],
].map(([k, naam], p) => ({ k, naam, p, stap: 1 }));
const [KM3, HM3, DAM3, M3, DM3, CM3, MM3] = KUBIEK;
const [L, DL, CL, ML] = LITERS;
// Hectoliter staat niet in het rijtje: hij komt alleen voor in een verhaal, twee stappen links van liter.
const HECTO = { k: 'hl', naam: 'hectoliter', p: -2, stap: 1 };
const HECTO_ZIN = '1 hl = 100 l, want hecto betekent honderd.';
// Hoeveel kubieke millimeter elke eenheid is, alleen voor de controle v. De antwoorden zelf tellen stappen.
const IN_MM3 = {
  'km^3': 1e18,
  'hm^3': 1e15,
  'dam^3': 1e12,
  'm^3': 1e9,
  'dm^3': 1e6,
  'cm^3': 1000,
  'mm^3': 1,
  hl: 1e8,
  l: 1e6,
  dl: 1e5,
  cl: 1e4,
  ml: 1000,
};
// Hetzelfde voor een lengte in millimeter.
const IN_MM = [1e6, 1e5, 1e4, 1000, 100, 10, 1];

// Ook de l van liter is hier een eenheid en geen variabele, net als I, II en III in de uitslag.
const TL = (s) => TM(s).replace(/<span class="v">(l|I{1,3})<\/span>/g, '$1');
const HL = (s) => H(TL(s));
const PL = (s) => `<span></span>${TL(s)}`;
const maat = (x, u) => `${g(x)} ${u.k}`;
// De getallen die je krijgt als je bij het omrekenen een paar nullen te veel of te weinig neemt.
const nullen = (x, ks) => ks.map((k) => tien(x, k));

// De weg van eenheid a naar eenheid b. Tussen de twee rijtjes ga je over dm³ = l of cm³ = ml, langs de kortste kant.
// Is het even ver, dan met zo min mogelijk stappen van 1000: dat geeft de mooiste getallen.
function weg(a, b) {
  if (a.stap === b.stap) return [a, b];
  const [kub, lit] = a.stap === 3 ? [a, b] : [b, a],
    ver = ([p, q]) => 1.1 * Math.abs(p.p - kub.p) + Math.abs(q.p - lit.p),
    bruggen = [
      [DM3, L],
      [CM3, ML],
    ],
    brug = ver(bruggen[0]) < ver(bruggen[1]) ? bruggen[0] : bruggen[1],
    route = [kub, ...brug, lit].filter((u, i, us) => u !== us[i - 1]);
  return a === kub ? route : route.reverse();
}
const nul = (a, b) => (a.stap === b.stap ? (b.p - a.p) * a.stap : 0);
// Het aantal nullen van a naar b: positief als het getal groter wordt.
const nullenVan = (a, b) => weg(a, b).reduce((t, u, i, us) => (i ? t + nul(us[i - 1], u) : 0), 0);
const naarEenheid = (x, a, b) => tien(x, nullenVan(a, b));
// Eén ketting per stuk van de weg: 0,35 m³ = 0,35 · 1000 dm³ = 350 dm³.
function omrekenen(x, a, b) {
  let y = x;
  return weg(a, b)
    .slice(1)
    .map((u, i) => {
      const van = weg(a, b)[i],
        e = nul(van, u),
        oud = y;
      y = tien(y, e);
      return e
        ? `${maat(oud, van)} = ${g(oud)} ${e > 0 ? '*' : ':'} ${macht(e)} ${u.k} = ${maat(y, u)}`
        : `1 ${van.k} = 1 ${u.k}, dus ${maat(oud, van)} = ${maat(y, u)}`;
    });
}
// Een eenheid in de vraag, met uitleg in een popup bij liter.
const term = (u) => (u === L ? '{{liter|liter}}' : u.k);

// --- 446 Inhoudseenheden omrekenen ---

// Inhouden uit het dagelijks leven: N · 10^e is het getal in eenheid u, naar zegt waar het heen kan.
const INHOUDEN = [
  { t: (x) => `In een thermosfles past ${x} thee.`, u: L, N: () => ri(35, 180), e: -2, naar: [DL, CL, ML, CM3] },
  { t: (x) => `In een flesje inkt zit ${x}.`, u: ML, N: () => ri(12, 95), e: 0, naar: [CL, DL, CM3] },
  { t: (x) => `Voor een zandkasteel is ${x} zand gebruikt.`, u: DM3, N: () => ri(35, 480), e: 0, naar: [M3, L, CM3] },
  { t: (x) => `Een hagelsteen heeft een inhoud van ${x}.`, u: MM3, N: () => ri(41, 480), e: 1, naar: [CM3] },
  { t: (x) => `In een verhuiswagen past ${x}.`, u: M3, N: () => ri(121, 480), e: -1, naar: [DM3, L] },
  { t: (x) => `Een bergmeer heeft een inhoud van ${x}.`, u: KM3, N: () => ri(12, 95), e: -2, naar: [HM3, DAM3] },
  { t: (x) => `Een hangar heeft een inhoud van ${x}.`, u: DAM3, N: () => ri(12, 95), e: 0, naar: [HM3, M3] },
  { t: (x) => `Een blokje kaas heeft een inhoud van ${x}.`, u: CM3, N: () => ri(11, 95), e: -1, naar: [MM3, ML] },
  { t: (x) => `In de melktank van een boerderij zit ${x} melk.`, u: HECTO, N: () => ri(12, 95), e: 0, naar: [L, DM3] },
]; // prettier-ignore

function kaleInhoud() {
  const soort = pick(['kubiek', 'kubiek', 'liter', 'mix', 'mix', 'mix']),
    om = coin();
  let a, b;
  if (soort === 'mix') [a, b] = [pick([M3, DM3, DM3, CM3, CM3, MM3]), pick(LITERS)];
  else {
    const rij = soort === 'liter' ? LITERS : KUBIEK,
      n = soort === 'liter' ? pick([1, 2, 2, 3]) : pick([1, 1, 1, 2]),
      p = ri(0, rij.length - 1 - n);
    [a, b] = [rij[p], rij[p + n]];
  }
  if (om) [a, b] = [b, a];
  const N = ri(1, 99) * 10 + ri(1, 9) * pick([0, 1]),
    // Beide getallen hebben hoogstens 4 decimalen en zijn kleiner dan 10 miljoen.
    es = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4].filter((e) => {
      const x = tien(N, e),
        y = naarEenheid(x, a, b);
      return [x, y].every((q) => q < 1e7 && near(q, rd(q, 4), 1e-10)) && Math.min(x, y) >= 0.01;
    });
  return { x: tien(N, pick(es)), a, b, tekst: null };
}
function inhoudVerhaal() {
  const s = pick(INHOUDEN);
  return { x: tien(s.N(), s.e), a: s.u, b: pick(s.naar), tekst: s.t };
}

const RIJTJES = {
  3: `Het rijtje is ${KUBIEK.map((u) => u.k).join(', ')}. Elke stap is een factor 1000.`,
  1: `Het rijtje is ${LITERS.map((u) => u.k).join(', ')}. Elke stap is een factor 10.`,
};

function s446omrekenen() {
  const { x, a, b, tekst } = pick([kaleInhoud, kaleInhoud, inhoudVerhaal])(),
    e = nullenVan(a, b),
    ans = tien(x, e),
    mix = a.stap !== b.stap,
    route = weg(a, b),
    // De rijtjes waarin je echt een stap zet.
    rijen = [3, 1].filter((k) =>
      route.some((u, i) => i && u.stap === k && route[i - 1].stap === k),
    ),
    n = Math.abs(a.p - b.p),
    hecto = a === HECTO;
  return {
    q: TL(
      tekst
        ? `${tekst(`${g(x)} ${term(a)}`)} Hoeveel ${term(b)} is dat?`
        : `Hoeveel ${term(b)} is ${g(x)} ${term(a)}?`,
    ),
    fields: [F('Antwoord:', ans, b.naam)],
    hint: hecto
      ? `Een hectoliter is 100 liter.${mix ? ' Een liter is 1 kubieke decimeter.' : ''}`
      : mix
        ? 'Er zijn twee rijtjes: een met kubieke eenheden, met stappen van 1000, en een met liters, met stappen van 10. Je gaat van het ene naar het andere rijtje met 1 liter = 1 kubieke decimeter, of met 1 milliliter = 1 kubieke centimeter.'
        : a.stap === 3
          ? `Zet de kubieke eenheden op een rij, van kubieke kilometer tot en met kubieke millimeter. Tel de stappen van ${a.naam} naar ${b.naam}. Bij inhoud is elke stap een factor 1000.`
          : `Zet de eenheden op een rij: liter, deciliter, centiliter, milliliter. Tel de stappen van ${a.naam} naar ${b.naam}. Elke stap is een factor 10.`,
    steps: [
      ...(hecto ? [HECTO_ZIN] : rijen.map((k) => RIJTJES[k])),
      !mix &&
        !hecto &&
        `Van ${a.k} naar ${b.k} is ${n} ${n === 1 ? 'stap' : 'stappen'} naar ${e > 0 ? 'rechts' : 'links'}. Je ${e > 0 ? 'vermenigvuldigt dus met' : 'deelt dus door'} ${macht(e)}.`,
      ...omrekenen(x, a, b),
    ]
      .filter(Boolean)
      .map(HL),
    traps: [
      trap(
        'niet-omgerekend',
        `Dit is het getal uit de vraag. Reken het nog om naar ${b.naam}.`,
        miss(0, [x], ans, 1e-9),
      ),
      e !== 0 &&
        trap(
          'verkeerde-kant-omgerekend',
          e > 0
            ? `Een ${b.naam} is kleiner dan een ${a.naam}. Er passen er dus meer in: je moet vermenigvuldigen.`
            : `Een ${b.naam} is groter dan een ${a.naam}. Er passen er dus minder in: je moet delen.`,
          miss(0, [tien(x, -e)], ans, 1e-9),
        ),
      !mix &&
        a.stap === 3 &&
        trap(
          'stap-van-lengte-of-oppervlakte',
          'Bij lengte is een stap een factor 10 en bij oppervlakte een factor 100. Bij inhoud is elke stap een factor 1000.',
          miss(0, nullen(x, [e / 3, (2 * e) / 3]), ans, 1e-9),
        ),
      !mix &&
        !hecto &&
        a.stap === 1 &&
        trap(
          'liter-stap-keer-duizend',
          'Bij liter, deciliter, centiliter en milliliter is elke stap een factor 10, en niet 1000.',
          miss(0, [tien(x, 3 * e)], ans, 1e-9),
        ),
      mix &&
        trap(
          'liter-en-kubiek-verkeerd-verbonden',
          'Kijk hoe je van het ene naar het andere rijtje gaat: 1 liter is 1 kubieke decimeter, en 1 milliliter is 1 kubieke centimeter. Een stap is bij kubieke eenheden een factor 1000, en bij liters een factor 10.',
          miss(0, nullen(ans, [-3, -2, -1, 1, 2, 3]), ans, 1e-9),
        ),
      !mix &&
        !hecto &&
        trap(
          'verkeerd-aantal-stappen',
          `Tel de stappen van ${a.naam} naar ${b.naam} nog eens. Elke stap is een factor ${macht(a.stap)}.`,
          miss(0, nullen(ans, [-a.stap, a.stap]), ans, 1e-9),
        ),
    ].filter(Boolean),
    // Controle: beide inhouden zijn evenveel kubieke millimeter.
    v: () => near((x * IN_MM3[a.k]) / (ans * IN_MM3[b.k]), 1),
  };
}

// --- 447 Inhouden optellen ---

// Elk deel is [aantal ml, de eenheid waarin het in de vraag staat]. b is de eenheid waarin je optelt, en vraag de
// eenheden waarin het antwoord kan.
const SAMEN = [
  {
    b: ML,
    D: () => [
      [ri(11, 29) * 100, L],
      [ri(2, 9) * 100, DL],
      [ri(3, 19) * 5, ML],
    ],
    t: (x, y, z) =>
      `Jorn maakt sop om bellen te blazen van ${x} water, ${y} afwasmiddel en ${z} glycerine. Hoeveel sop is dat samen?`,
    vraag: [L, CL, ML],
  },
  {
    b: DM3,
    D: () => [
      [ri(21, 78) * 100, DM3],
      [ri(12, 65) * 100, L],
      [ri(3, 19) * 100, CM3],
    ],
    t: (x, y, z) =>
      `Dilara vult een bak voor een schildpad met ${x} aarde, ${y} boomschors en ${z} mos. Hoeveel is dat samen?`,
    vraag: [DM3, L, CM3],
  },
  {
    b: L,
    D: () => [
      [ri(11, 48) * 1e5, M3],
      [ri(125, 890) * 1000, L],
    ],
    t: (x, y) =>
      `Een pomp haalt ${x} water uit een kelder. Een dag later komt er nog ${y} water bij. Hoeveel water heeft de pomp dan in totaal weggepompt?`,
    vraag: [M3, L],
  },
  {
    b: DM3,
    D: () => [
      [ri(11, 85) * 1000, M3],
      [ri(12, 95) * 1000, DM3],
      [ri(21, 95) * 100, CM3],
    ],
    t: (x, y, z) =>
      `Een beeldhouwer lijmt drie blokken piepschuim aan elkaar. De inhouden zijn ${x}, ${y} en ${z}. Hoe groot is de inhoud van alle blokken samen?`,
    vraag: [M3, DM3],
  },
];
// Sommen zonder verhaal: per eenheid hoeveel ml er kan staan.
const KAAL = [
  [ML, [L, 12, 98, 100], [DL, 11, 79, 10], [ML, 15, 195, 5]],
  [CL, [L, 12, 98, 100], [DL, 2, 19, 100], [CL, 15, 95, 10]],
  [CM3, [DM3, 12, 98, 100], [DL, 3, 19, 100], [CM3, 21, 95, 10]],
  [L, [M3, 11, 95, 10000], [DM3, 21, 480, 1000], [L, 12, 380, 1000]],
  [CM3, [L, 12, 98, 100], [CL, 11, 95, 10], [CM3, 15, 195, 5]],
  [DM3, [M3, 12, 95, 1000], [L, 21, 480, 100], [DM3, 3, 48, 1000]],
  [MM3, [CM3, 12, 98, 0.1], [ML, 2, 9, 1], [MM3, 15, 95, 0.01]],
];
function kaleSom() {
  const [b, ...rij] = pick(KAAL);
  return {
    b,
    D: () => rij.map(([u, lo, hi, k]) => [rd(ri(lo, hi) * k, 3), u]),
    t: (...xs) => `Bereken ${xs.join(' + ')}.`,
    vraag: rij.map(([u]) => u),
  };
}

function s447optellen() {
  const s = coin() ? kaleSom() : pick(SAMEN),
    { b } = s,
    D = s.D(),
    j = pick(s.vraag),
    x = D.map(([n, u]) => naarEenheid(n, ML, u)),
    inB = D.map(([n]) => naarEenheid(n, ML, b)),
    totaal = som(inB),
    ans = naarEenheid(totaal, b, j),
    // Eén inhoud met een paar nullen te veel of te weinig omgerekend.
    mis = D.flatMap(([, u], k) =>
      u === b
        ? []
        : nullen(1, [-2, -1, 1, 2]).map((f) =>
            naarEenheid(som(inB.map((n, m) => (m === k ? n * f : n))), b, j),
          ),
    );
  return {
    q: TL(`${s.t(...D.map(([, u], k) => maat(x[k], u)))} Geef je antwoord in ${term(j)}.`),
    fields: [F('Antwoord:', ans, j.naam)],
    hint: `Reken eerst alles om naar dezelfde eenheid, bijvoorbeeld ${b.naam}. Daarna kun je optellen. Denk aan 1 liter = 1 kubieke decimeter en 1 milliliter = 1 kubieke centimeter.`,
    steps: [
      ...D.flatMap(([, u], k) => (u === b ? [] : omrekenen(x[k], u, b))),
      `${D.map(([, u], k) => maat(x[k], u)).join(' + ')} = ${inB.map((n) => maat(n, b)).join(' + ')} = ${maat(totaal, b)}`,
      ...(j === b ? [] : omrekenen(totaal, b, j)),
    ].map(HL),
    traps: [
      trap(
        'eenheden-niet-gelijk',
        'Je hebt de getallen opgeteld zonder om te rekenen. Maak eerst alle eenheden gelijk.',
        miss(0, [som(x)], ans, 1e-9),
      ),
      trap(
        'antwoord-in-andere-eenheid',
        `Je hebt goed opgeteld, maar het antwoord moet in ${j.naam}. Reken het nog om.`,
        miss(0, [...new Set([b, ...D.map(([, u]) => u)])].filter((u) => u !== j).map((u) => naarEenheid(totaal, b, u)), ans, 1e-9), // prettier-ignore
      ),
      trap(
        'verkeerd-omgerekend',
        'Een van de inhouden is verkeerd omgerekend. Bij kubieke eenheden is elke stap een factor 1000, en bij liter, deciliter, centiliter en milliliter een factor 10.',
        miss(0, mis, ans, 1e-9),
      ),
    ].filter(Boolean),
    // Controle in kubieke millimeters, met de getallen uit de vraag.
    v: () => near(som(D.map(([, u], k) => x[k] * IN_MM3[u.k])) / (ans * IN_MM3[j.k]), 1),
  };
}

// --- 448 Inhoud van een balk ---

// Een balk van l bij b bij h in scheve projectie, met de maten erbij. Met open zie je van boven in een bak zonder
// deksel. De diepte is verkort, en nooit zo diep dat je bij een lage bak de bodem zou zien.
function balkFig(l, b, h, { open = false, w = 226 } = {}) {
  const k = Math.min(0.55, (0.8 * h) / (0.6 * b)),
    [x, y] = [0.8 * b * k, 0.6 * b * k],
    voor = [
      [0, 0],
      [l, 0],
      [l, h],
      [0, h],
    ],
    zij = [
      [l, 0],
      [l + x, y],
      [l + x, h + y],
      [l, h],
    ],
    boven = [
      [0, h],
      [l, h],
      [l + x, h + y],
      [x, h + y],
    ];
  return maatFig({
    vlakken: [{ p: voor }, { p: zij }, ...(open ? [] : [{ p: boven }])],
    lijnen: open
      ? [
          [boven[0], boven[3]],
          [boven[3], boven[2]],
          [boven[3], [x, h]],
        ]
      : [],
    stippel: [
      [
        [0, 0],
        [x, y],
      ],
      [
        [x, y],
        [l + x, y],
      ],
      [
        [x, y],
        [x, open ? h : h + y],
      ],
    ],
    maten: [
      { van: [0, 0], tot: [l, 0], t: l, naar: [0, -1] },
      { van: [l, 0], tot: [l + x, y], t: b, naar: [1, -1] },
      { van: [0, 0], tot: [0, h], t: h, naar: [-1, 0] },
    ],
    desc: `${open ? 'Bak zonder deksel in de vorm van een balk' : 'Balk'} van ${d(l)} lang, ${d(b)} breed en ${d(h)} hoog.`,
    w,
    maxH: 200,
  });
}

// Voorwerpen met elke maat in een eigen eenheid: [eenheid, kleinste, grootste, stap] met de maat in millimeter.
// in is waarin je de inhoud kunt vragen.
const BALKEN = [
  { wat: 'Een houten plank', l: [M, 12, 38, 100], b: [CM, 12, 28, 10], h: [MM, 12, 38, 1], in: [CM3, DM3] },
  { wat: 'Een koelbox', l: [CM, 42, 68, 10], b: [DM, 25, 38, 10], h: [CM, 31, 45, 10], in: [L, DM3] },
  { wat: 'Een speelgoedkist', l: [M, 8, 14, 100], b: [CM, 38, 62, 10], h: [DM, 7, 11, 50], in: [L, DM3] },
  { wat: 'Een lade', l: [CM, 35, 58, 10], b: [DM, 7, 11, 50], h: [MM, 16, 30, 5], in: [L, CM3] },
  { wat: 'Een blok klei', l: [DM, 21, 39, 10], b: [CM, 11, 19, 10], h: [MM, 14, 24, 5], in: [CM3, DM3] },
  { wat: 'Een strobaal', l: [M, 11, 24, 100], b: [CM, 14, 24, 50], h: [DM, 7, 12, 50], in: [M3, DM3] },
  { wat: 'Een betonnen paal', l: [M, 21, 48, 100], b: [CM, 15, 35, 10], h: [DM, 15, 35, 10], in: [M3, DM3] },
]; // prettier-ignore
// De lengte-eenheid waarin je rekent als de inhoud in eenheid u moet.
const rekenIn = (u) => (u === L ? DM : u.p);

const OPGETELD =
  'Je hebt de maten opgeteld. Voor de inhoud vermenigvuldig je de lengte, de breedte en de hoogte.';
const drieTraps = (i, [l, b, h], ans) => [
  trap('maten-opgeteld', OPGETELD, miss(i, [som([l, b, h])], ans, 1e-9)),
  trap(
    'hoogte-vergeten',
    'Je hebt maar twee maten vermenigvuldigd. Dat is de oppervlakte van één zijvlak. Voor de inhoud doe je dat nog keer de derde maat.',
    miss(i, [keer(l, b), keer(l, h), keer(b, h)], ans, 1e-9),
  ),
];

function balkMetFiguur() {
  const j = pick([CM, CM, DM, M]),
    liter = j !== M && coin(),
    // Zonder halve maten bij liter: anders krijgt het antwoord veel decimalen.
    half = !liter && coin(),
    maten = until(
      () => [ri(4, j === CM ? 40 : 12), ri(3, j === CM ? 30 : 9), ri(2, j === CM ? 30 : 9)].map((x, i) => (half && i ? x + 0.5 : x)), // prettier-ignore
      ([l, b, h]) => b <= l && l <= 5 * h && h <= 2 * l && 4 * b >= l && 3 * b >= h,
    ),
    u = liter ? L : KUBIEK[j],
    V = keer(...maten),
    ans = naarEenheid(V, KUBIEK[j], u);
  return {
    q: TL(
      liter
        ? `Deze bak zonder deksel heeft de vorm van een balk. De binnenmaten zijn in ${NAAM[j]}. Hoeveel ${term(L)} past er in de bak?`
        : `De maten van deze balk zijn in ${NAAM[j]}. Bereken de {{inhoud|inhoud}}.`,
    ),
    fig: balkFig(...maten, { open: liter }),
    fields: [F('Inhoud:', ans, u.naam)],
    hint: `De inhoud van een balk is lengte keer breedte keer hoogte.${liter ? ' Reken daarna om: 1 liter is 1 kubieke decimeter.' : ''}`,
    steps: [
      `inhoud = lengte * breedte * hoogte = ${maten.map(g).join(' * ')} = ${maat(V, KUBIEK[j])}`,
      ...(liter ? omrekenen(V, KUBIEK[j], L) : []),
    ].map(HL),
    traps: [
      j === CM &&
        liter &&
        trap(
          'niet-omgerekend-naar-liter',
          'Dit is de inhoud in kubieke centimeter. Reken die nog om naar liter: 1 liter is 1000 kubieke centimeter.',
          miss(0, [V], ans, 1e-9),
        ),
      j === CM &&
        liter &&
        trap(
          'liter-verkeerd-omgerekend',
          '1 liter is 1 kubieke decimeter, en dat is 1000 kubieke centimeter. Deel dus door 1000.',
          miss(0, nullen(V, [-1, -2]), ans, 1e-9),
        ),
      j === DM &&
        liter &&
        trap(
          'liter-verkeerd-omgerekend',
          '1 liter is precies 1 kubieke decimeter. Je hoeft dus niet meer te vermenigvuldigen of te delen.',
          miss(0, nullen(V, [-3, -1, 1, 3]), ans, 1e-9),
        ),
      ...drieTraps(0, maten, ans),
    ].filter(Boolean),
    // Controle: tel laag voor laag, met blokjes met een ribbe van een halve eenheid.
    v: () => {
      const [a, b, c] = maten.map((x) => Math.round(2 * x));
      let blokjes = 0;
      for (let laag = 0; laag < c; laag++) blokjes += a * b;
      return near((blokjes * (IN_MM[j] / 2) ** 3) / (ans * IN_MM3[u.k]), 1);
    },
  };
}

function balkMetEenheden() {
  const s = pick(BALKEN),
    u = pick(s.in),
    j = rekenIn(u),
    mm = [s.l, s.b, s.h].map(([, lo, hi, k]) => ri(lo, hi) * k),
    es = [s.l, s.b, s.h].map(([i]) => i),
    x = mm.map((n, k) => tien(n, es[k] - MM)),
    y = mm.map((n) => tien(n, j - MM)),
    V = rd(y[0] * y[1] * y[2], 9),
    // Bij liter reken je in decimeter, en dan is het getal hetzelfde.
    ans = V;
  return {
    q: TL(
      `${s.wat} heeft de vorm van een balk en is ${g(x[0])} ${LENGTE[es[0]]} lang, ${g(x[1])} ${LENGTE[es[1]]} breed en ${g(x[2])} ${LENGTE[es[2]]} hoog. ${
        u === L
          ? `Bereken de {{inhoud|inhoud}} in ${term(L)}.`
          : `Bereken de {{inhoud|inhoud}} in ${u.k}.`
      }`,
    ),
    fields: [F('Inhoud:', ans, u.naam)],
    hint: `Maak eerst de eenheden gelijk: reken alle maten om naar ${NAAM[j]}. Daarna doe je lengte keer breedte keer hoogte.${u === L ? ' 1 liter is 1 kubieke decimeter.' : ''}`,
    steps: [
      ...x.map((n, k) => (es[k] === j ? null : lengteOm(n, es[k], j))),
      `inhoud = lengte * breedte * hoogte = ${y.map(g).join(' * ')} = ${maat(V, KUBIEK[j])}`,
      ...(u === L ? omrekenen(V, DM3, L) : []),
    ]
      .filter(Boolean)
      .map(HL),
    traps: [
      trap(
        'eenheden-niet-gelijk',
        `De maten hebben niet dezelfde eenheid. Reken ze eerst allemaal om naar ${NAAM[j]}.`,
        miss(0, [rd(x[0] * x[1] * x[2], 9)], ans, 1e-9),
      ),
      ...drieTraps(0, y, ans),
      trap(
        'verkeerd-omgerekend',
        `Kijk nog eens naar het omrekenen van de maten naar ${NAAM[j]}. Bij lengte is elke stap een factor 10.`,
        miss(0, nullen(ans, [-3, -2, -1, 1, 2, 3]), ans, 1e-9),
      ),
    ].filter(Boolean),
    // Controle in hele kubieke millimeters.
    v: () => near((mm[0] * mm[1] * mm[2]) / (ans * IN_MM3[u.k]), 1),
  };
}

const s448balk = () => pick([balkMetFiguur, balkMetEenheden])();

// --- 449 Oppervlakte van een balk ---

const NAMEN = ['Silke', 'Mats', 'Nour', 'Tijn', 'Evy', 'Kasper', 'Dilara', 'Olaf'];
// De situatie, de eenheid en hoe het voorwerp in de vraag heet.
const DICHT = [
  [
    CM,
    'Het kistje',
    (n) => `${n} beplakt een houten kistje aan alle kanten met stof, ook onderop.`,
  ],
  [CM, 'De doos', (n) => `${n} maakt van karton een dichte doos voor een kompas.`],
  [
    DM,
    'Het zitblok',
    (n) => `${n} bekleedt een zitblok aan alle kanten met kunstleer, ook onderop.`,
  ],
  [DM, 'De kist', (n) => `${n} last van metalen platen een dichte kist voor gereedschap.`],
];
const OPEN = [
  [CM, 'De bak', (n) => `${n} naait van vilt een bak zonder deksel.`],
  [CM, 'De bak', (n) => `${n} maakt van triplex een bak zonder deksel voor puzzelstukjes.`],
  [DM, 'De bak', (n) => `${n} bouwt van planken een kruidenbak zonder deksel, met een bodem.`],
  [DM, 'De bak', (n) => `${n} last van metalen platen een drinkbak zonder deksel.`],
];

// De uitslag als kruis: in het midden de bodem, eromheen de zijkanten en bovenaan het deksel. Gelijke
// rechthoeken krijgen dezelfde naam.
function uitslagFig(l, b, h, { open = false, w = 226 } = {}) {
  const vlak = (x0, y0, x1, y1, t) => ({
      p: [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ],
      at: [(x0 + x1) / 2, (y0 + y1) / 2],
      t,
    }),
    vlakken = [
      vlak(0, 0, l, b, 'I'),
      vlak(0, -h, l, 0, 'II'),
      vlak(0, b, l, b + h, 'II'),
      vlak(-h, 0, 0, b, 'III'),
      vlak(l, 0, l + h, b, 'III'),
      ...(open ? [] : [vlak(0, b + h, l, 2 * b + h, 'I')]),
    ];
  return maatFig({
    vlakken,
    namen: vlakken,
    maten: [
      { van: [0, -h], tot: [l, -h], t: l, naar: [0, -1] },
      { van: [0, -h], tot: [0, 0], t: h, naar: [-1, 0] },
      { van: [-h, 0], tot: [-h, b], t: b, naar: [-1, 0] },
    ],
    desc: `Uitslag van de ${open ? 'bak zonder deksel' : 'balk'}: ${open ? 'één rechthoek' : 'twee rechthoeken'} I van ${d(l)} bij ${d(b)}, twee rechthoeken II van ${d(l)} bij ${d(h)} en twee rechthoeken III van ${d(b)} bij ${d(h)}.`,
    w,
    maxH: 230,
  });
}

const balkOppStappen = (l, b, h, e, open) => {
  const delen = [open ? keer(l, b) : keer(2, l, b), keer(2, l, h), keer(2, b, h)],
    totaal = som(delen);
  return [
    open
      ? `I is de bodem: ${g(l)} * ${g(b)} = ${g(delen[0])} ${e}^2.`
      : `I is de bodem en het deksel: 2 * ${g(l)} * ${g(b)} = ${g(delen[0])} ${e}^2.`,
    `II is de voorkant en de achterkant: 2 * ${g(l)} * ${g(h)} = ${g(delen[1])} ${e}^2.`,
    `III is de linkerkant en de rechterkant: 2 * ${g(b)} * ${g(h)} = ${g(delen[2])} ${e}^2.`,
    `oppervlakte = ${delen.map(g).join(' + ')} = ${g(totaal)} ${e}^2`,
  ];
};

function s449oppervlakte() {
  const open = coin(),
    [j, wat, zin] = pick(open ? OPEN : DICHT),
    naam = pick(NAMEN),
    [l, b, h] = until(
      () => (j === CM ? [ri(16, 90), ri(12, 70), ri(8, 70)] : [ri(8, 30), ri(6, 20), ri(4, 20)]).map((x) => x / 2), // prettier-ignore
      // Alle rechthoeken van de uitslag zijn groot genoeg voor een naam, en de drie maten verschillen.
      ([x, y, z]) => y < x && z !== x && z !== y && x <= 5 * z && z <= 2.5 * y && 4 * y >= x,
    ),
    e = LENGTE[j],
    [lb, lh, bh] = [keer(l, b), keer(l, h), keer(b, h)],
    opp = som([open ? lb : 2 * lb, 2 * lh, 2 * bh]);
  return {
    q: TL(
      `${zin(naam)} ${wat} heeft de vorm van een balk. De maten zijn in ${NAAM[j]}. Bereken de {{oppervlakte-balk|oppervlakte}} van ${wat.toLowerCase()}.${open ? ' Tel alleen de buitenkant.' : ''}`,
    ),
    fig: balkFig(l, b, h, { open }),
    fields: [F('Oppervlakte:', opp, `vierkante ${NAAM[j]}`)],
    hint: open
      ? 'Denk aan de uitslag. Zonder deksel zijn er vijf rechthoeken: de bodem en vier zijkanten. Welke zijn even groot?'
      : 'Denk aan de uitslag. Die bestaat uit zes rechthoeken, en er zijn er steeds twee even groot.',
    steps: [H(uitslagFig(l, b, h, { open })), ...balkOppStappen(l, b, h, e, open).map(HL)],
    traps: [
      open &&
        trap(
          'deksel-meegeteld',
          'Je hebt het deksel meegeteld. Deze bak heeft geen deksel, dus de rechthoek van de bodem telt maar één keer.',
          miss(0, [som([2 * lb, 2 * lh, 2 * bh])], opp, 1e-9),
        ),
      !open &&
        trap(
          'deksel-vergeten',
          'Je hebt de bodem of het deksel niet meegeteld. Die twee zijn even groot en tellen allebei mee.',
          miss(0, [som([lb, 2 * lh, 2 * bh])], opp, 1e-9),
        ),
      trap(
        'elk-vlak-een-keer',
        open
          ? 'Je hebt elke zijkant maar één keer geteld. De voorkant en de achterkant zijn even groot, en de linkerkant en de rechterkant ook.'
          : 'Je hebt drie zijvlakken geteld. Een balk heeft er zes: van elk zijn er twee.',
        miss(0, [som([lb, lh, bh])], opp, 1e-9),
      ),
      trap(
        'alleen-de-zijkanten',
        `Je hebt alleen de zijkanten geteld. Tel ook de bodem${open ? '' : ' en het deksel'} mee.`,
        miss(0, [som([2 * lh, 2 * bh])], opp, 1e-9),
      ),
      trap(
        'inhoud-in-plaats-van-oppervlakte',
        'Je hebt de inhoud berekend. Voor de oppervlakte tel je de oppervlaktes van alle zijvlakken op.',
        miss(0, [keer(l, b, h)], opp, 1e-9),
      ),
    ].filter(Boolean),
    // Controle: de zijkanten vormen samen een strook, zo lang als de omtrek van de bodem.
    v: () => near(opp, 2 * (l + b) * h + (open ? 1 : 2) * l * b, 1e-6),
  };
}

// --- 450 Rekenen met inhoud ---

// Een bak met een bodem van l bij b, in cm.
const BAKKEN = [
  { wat: 'Een koelbak voor flesjes op een feest', l: [40, 80], b: [30, 45] },
  { wat: 'Een voetenbad', l: [36, 48], b: [28, 36] },
  { wat: 'Een spoelbak in een keuken', l: [35, 55], b: [30, 42] },
  { wat: 'Een badje voor eenden', l: [60, 120], b: [20, 40] },
];

function waterhoogte() {
  const s = pick(BAKKEN),
    { l, b, h } = until(
      () => ({ l: ri(...s.l), b: ri(...s.b), h: ri(8, 50) / 2 }),
      // De inhoud in liter heeft hoogstens één decimaal.
      (r) => r.b <= r.l && Number.isInteger((r.l * r.b * r.h) / 100),
    ),
    V = l * b * h,
    liter = V / 1000,
    bodem = l * b;
  return {
    q: TL(
      `${s.wat} heeft de vorm van een balk. De bodem is van binnen ${l} cm bij ${b} cm. Er gaat ${g(liter)} ${term(L)} water in de bak. Hoeveel cm hoog staat het water?`,
    ),
    fields: [F('Hoogte:', h, 'centimeter')],
    hint: 'Het water heeft zelf ook de vorm van een balk. De inhoud is de oppervlakte van de bodem keer de hoogte. Je weet de inhoud en de bodem, dus je moet delen. Reken eerst de liters om naar kubieke centimeter.',
    steps: [
      ...omrekenen(liter, L, DM3),
      ...omrekenen(liter, DM3, CM3),
      `oppervlakte bodem = ${l} * ${b} = ${g(bodem)} cm^2`,
      `${g(bodem)} * hoogte = ${g(V)}`,
      `hoogte = ${g(V)} : ${g(bodem)} = ${g(h)} cm`,
    ].map(HL),
    traps: [
      trap(
        'liter-niet-omgerekend',
        'Reken de liters eerst om naar kubieke centimeter: 1 liter is 1000 kubieke centimeter. Daarna deel je door de oppervlakte van de bodem.',
        miss(0, [liter / bodem], h, 1e-4),
      ),
      trap(
        'door-een-zijde-gedeeld',
        'Je hebt maar door één maat van de bodem gedeeld. Deel door de oppervlakte van de bodem, dus door lengte keer breedte.',
        miss(0, [V / l, V / b], h, 0.0051),
      ),
      trap(
        'omgekeerd-gedeeld',
        'Je hebt andersom gedeeld. Deel de inhoud door de oppervlakte van de bodem.',
        miss(0, [bodem / V], h, 0.0051),
      ),
      trap(
        'liter-verkeerd-omgerekend',
        'Kijk nog eens naar het omrekenen: 1 liter is 1 kubieke decimeter, en dat is 1000 kubieke centimeter.',
        miss(0, nullen(h, [-2, -1, 1]), h, 1e-9),
      ),
    ].filter(Boolean),
    // Controle: vul de bak laag voor laag met 1 mm water.
    v: () => near((h * 10 * ((l * 10 * b * 10) / 1e6)), liter, 1e-6), // prettier-ignore
  };
}

const DINGEN = [
  'een stenen beeldje',
  'een grote schelp',
  'een brok lava',
  'een glazen bol',
  'een bronzen klok',
];
function stijging() {
  const s = pick(BAKKEN),
    naam = pick(NAMEN),
    ding = pick(DINGEN),
    { l, b, van, erbij } = until(
      () => ({ l: ri(...s.l), b: ri(...s.b), van: ri(20, 40) / 2, erbij: ri(2, 15) / 10 }),
      (r) => r.b <= r.l,
    ),
    tot = rd(van + erbij, 1),
    V = keer(l, b, erbij);
  return {
    q: TL(
      `${s.wat} heeft de vorm van een balk. De bodem is van binnen ${l} cm bij ${b} cm. Het water staat ${g(van)} cm hoog. ${naam} legt ${ding} in de bak, helemaal onder water. Nu staat het water ${g(tot)} cm hoog. Bereken de {{inhoud|inhoud}} van ${ding.replace('een ', /beeldje/.test(ding) ? 'het ' : 'de ')} in cm^3.`,
    ),
    fields: [F('Inhoud:', V, 'kubieke centimeter')],
    hint: 'Het water stijgt, omdat het voorwerp ruimte inneemt. De inhoud van het voorwerp is precies de inhoud van het laagje water dat erbij lijkt te komen.',
    steps: [
      `Het water stijgt ${g(tot)} - ${g(van)} = ${g(erbij)} cm.`,
      `Het laagje dat erbij komt is een balk van ${l} cm bij ${b} cm bij ${g(erbij)} cm.`,
      `inhoud = ${l} * ${b} * ${g(erbij)} = ${g(V)} cm^3`,
    ].map(HL),
    traps: [
      trap(
        'hele-waterhoogte-gebruikt',
        'Je hebt de hele waterhoogte gebruikt. Alleen het stuk dat het water stijgt hoort bij het voorwerp.',
        miss(0, [keer(l, b, tot), keer(l, b, van)], V, 1e-9),
      ),
      trap(
        'gedeeld-in-plaats-van-keer',
        'Je hebt gedeeld. De inhoud van het laagje is lengte keer breedte keer hoogte.',
        miss(0, [(l * b) / erbij], V, 0.0051),
      ),
      trap(
        'hoogte-vergeten',
        'Dit is de oppervlakte van de bodem. Doe die nog keer het aantal centimeter dat het water stijgt.',
        miss(0, [l * b], V, 1e-9),
      ),
    ].filter(Boolean),
    // Controle: het water met het voorwerp min het water zonder.
    v: () => near(V, l * b * tot - l * b * van, 1e-6),
  };
}

// Iets vullen of leeggieten: maten zijn [eenheid, kleinste, grootste] in cm, per is de inhoud van één keer in eenheid
// u. Met boven rond je naar boven af, omdat je anders tekortkomt, en anders naar beneden.
const VULLEN = [
  {
    t: (n, m, p) => `Een drinkbak voor paarden is van binnen ${m}. Uit de kraan komt ${p} water per minuut.`,
    vraag: () => 'Hoeveel hele minuten moet de kraan minstens openstaan, zodat de bak vol is?',
    maten: [[M, 12, 24, 10], [DM, 45, 70, 1], [CM, 35, 55, 1]],
    u: L,
    per: [11, 12, 14, 15, 18],
    boven: true,
    wat: 'minuten',
    reden: 'Na een minuut minder is de bak nog niet vol, dus je rondt naar boven af.',
  },
  {
    t: (n, m, p) => `${n} vult een moestuinbak met aarde. De bak is van binnen ${m}. In een zak zit ${p} aarde.`,
    vraag: () => 'Hoeveel zakken zijn er minstens nodig om de bak helemaal te vullen?',
    maten: [[M, 9, 18, 10], [CM, 40, 80, 1], [DM, 25, 45, 1]],
    u: L,
    per: [25, 30, 40, 45],
    boven: true,
    wat: 'zakken',
    reden: 'Met een zak minder is de bak niet vol, dus je rondt naar boven af.',
  },
  {
    t: (n, m, p) => `${n} heeft een bak vol ijsthee. De bak is van binnen ${m}. In een beker past ${p}.`,
    vraag: (n) => `Hoeveel bekers kan ${n} helemaal vullen?`,
    maten: [[CM, 21, 35, 1], [DM, 14, 24, 1], [CM, 11, 24, 1]],
    u: CL,
    per: [18, 21, 22, 24, 28],
    boven: false,
    wat: 'bekers',
    reden: 'De laatste beker raakt niet vol, dus je rondt naar beneden af.',
  },
  {
    t: (n, m, p) => `${n} smelt een blok kaarsvet van ${m}. In een vorm voor een kaars gaat ${p}.`,
    vraag: (n) => `Hoeveel hele kaarsen kan ${n} maken?`,
    maten: [[DM, 21, 39, 1], [CM, 14, 24, 1], [MM, 45, 95, 0.1]],
    u: ML,
    per: [110, 130, 160, 175, 225],
    boven: false,
    wat: 'kaarsen',
    reden: 'Voor de laatste kaars is er te weinig over, dus je rondt naar beneden af.',
  },
]; // prettier-ignore

function vullen() {
  const s = pick(VULLEN),
    naam = pick(NAMEN),
    { cm, per } = until(
      () => ({ cm: s.maten.map(([, lo, hi, k]) => rd(ri(lo, hi) * k, 1)), per: pick(s.per) }),
      (r) => {
        const q = keer(...r.cm) / 1000 / naarEenheid(r.per, s.u, L);
        // Niet precies een heel aantal, ook niet bijna.
        return Math.abs(q - Math.round(q)) > 0.02 && q > 2;
      },
    ),
    es = s.maten.map(([i]) => i),
    x = cm.map((n, k) => tien(n, es[k] - CM)),
    dm = cm.map((n) => tien(n, -1)),
    liter = keer(...dm),
    perL = naarEenheid(per, s.u, L),
    q = liter / perL,
    rond = s.boven ? Math.ceil : Math.floor,
    ans = rond(q),
    afmeting = `${g(x[0])} ${LENGTE[es[0]]} lang, ${g(x[1])} ${LENGTE[es[1]]} breed en ${g(x[2])} ${LENGTE[es[2]]} hoog`;
  return {
    q: TL(
      `${s.t(naam, afmeting, `${per} ${s.u.k}`)} Bereken de {{inhoud|inhoud}} van ${/blok/.test(s.t('', '', '')) ? 'het blok' : 'de bak'} in ${term(L)}. ${s.vraag(naam)}`,
    ),
    fields: [
      F('Inhoud:', liter, 'liter'),
      F(s.wat === 'minuten' ? 'Tijd:' : 'Aantal:', ans, s.wat),
    ],
    hint: 'Reken alle maten om naar decimeter, want 1 kubieke decimeter is 1 liter. Deel de inhoud daarna door wat er per keer in gaat. Denk na of je naar boven of naar beneden moet afronden.',
    steps: [
      ...x.map((n, k) => (es[k] === DM ? null : lengteOm(n, es[k], DM))),
      `inhoud = lengte * breedte * hoogte = ${dm.map(g).join(' * ')} = ${maat(liter, DM3)} = ${maat(liter, L)}`,
      ...(s.u === L ? [] : omrekenen(per, s.u, L)),
      `${g(liter)} : ${g(perL)} = ${dots(q)}, dus ${g(ans)} ${s.wat}.`,
      s.reden,
    ]
      .filter(Boolean)
      .map(HL),
    traps: [
      trap(
        'eenheden-niet-gelijk',
        'De maten hebben niet dezelfde eenheid. Reken ze eerst allemaal om naar decimeter.',
        miss(0, [keer(...x)], liter, 1e-9),
      ),
      trap(
        'niet-omgerekend-naar-liter',
        'De inhoud moet in liter. 1 liter is 1 kubieke decimeter, en dat is 1000 kubieke centimeter.',
        miss(0, nullen(liter, [-3, -2, -1, 1, 2, 3]), liter, 1e-9),
      ),
      s.boven
        ? trap('naar-beneden-afgerond', s.reden, miss(1, [ans - 1], ans, 1e-9))
        : trap('naar-boven-afgerond', s.reden, miss(1, [ans + 1], ans, 1e-9)),
      trap(
        'niet-afgerond',
        `Het gaat om een heel aantal. Rond hier naar ${s.boven ? 'boven' : 'beneden'} af.`,
        miss(1, [q], ans, 0.0051),
      ),
      s.u !== L &&
        trap(
          'inhoud-per-keer-niet-omgerekend',
          `De inhoud van de hele hoeveelheid is in liter, maar wat er per keer in gaat is in ${s.u.naam}. Maak eerst de eenheden gelijk.`,
          miss(1, [rond(liter / per)], ans, 1e-9),
          miss(1, [liter / per], ans, 0.0051),
        ),
    ].filter(Boolean),
    // Controle in hele kubieke millimeters: met dit aantal is het vol of past het nog, en met één meer of minder niet.
    v: () => {
      const mm3 = Math.round(cm[0] * 10) * Math.round(cm[1] * 10) * Math.round(cm[2] * 10),
        keerPer = (n) => n * per * IN_MM3[s.u.k];
      return (
        near(mm3 / 1e6, liter, 1e-6) &&
        (s.boven
          ? keerPer(ans) >= mm3 && keerPer(ans - 1) < mm3
          : keerPer(ans) <= mm3 && keerPer(ans + 1) > mm3)
      );
    },
  };
}

// Een bak met dikke wanden: de wand gaat er bij de lengte en de breedte twee keer af, bij de hoogte één keer.
const DIKKE_BAKKEN = [
  { wat: 'Een betonnen plantenbak', l: [60, 120], b: [40, 60], h: [35, 60], w: [3, 4, 5, 6] },
  { wat: 'Een bak van piepschuim', l: [40, 65], b: [30, 40], h: [25, 40], w: [2, 3, 4] },
  { wat: 'Een stenen trog', l: [70, 130], b: [40, 60], h: [30, 50], w: [5, 6, 8] },
];
function wanddikte() {
  const s = pick(DIKKE_BAKKEN),
    { buiten, w } = until(
      () => ({ buiten: [ri(...s.l), ri(...s.b), ri(...s.h)], w: pick(s.w) }),
      (r) => r.buiten[1] <= r.buiten[0],
    ),
    [l, b, h] = buiten,
    binnen = [l - 2 * w, b - 2 * w, h - w],
    V = keer(...binnen),
    ans = tien(V, -3),
    liters = (...m) => tien(keer(...m), -3);
  return {
    q: TL(
      `${s.wat} zonder deksel heeft de vorm van een balk. Van buiten is de bak ${l} cm lang, ${b} cm breed en ${h} cm hoog. De wanden en de bodem zijn ${w} cm dik. Hoeveel ${term(L)} past er in de bak?`,
    ),
    fields: [F('Inhoud:', ans, 'liter')],
    hint: 'Bereken eerst de maten van binnen. In de lengte en in de breedte zit aan twee kanten een wand. In de hoogte zit alleen onderin een bodem.',
    steps: [
      `lengte binnen = ${l} - 2 * ${w} = ${binnen[0]} cm`,
      `breedte binnen = ${b} - 2 * ${w} = ${binnen[1]} cm`,
      `hoogte binnen = ${h} - ${w} = ${binnen[2]} cm, want er is geen deksel.`,
      `inhoud = ${binnen.join(' * ')} = ${g(V)} cm^3`,
      ...omrekenen(V, CM3, DM3),
      ...omrekenen(ans, DM3, L),
    ].map(HL),
    traps: [
      trap(
        'niet-omgerekend-naar-liter',
        'Dit is de inhoud in kubieke centimeter. Reken die nog om naar liter: 1 liter is 1000 kubieke centimeter.',
        miss(0, [V], ans, 1e-9),
      ),
      trap(
        'buitenmaten-gebruikt',
        'Je hebt met de maten van buiten gerekend. De wanden en de bodem nemen ook ruimte in, dus reken eerst de maten van binnen uit.',
        miss(0, [liters(l, b, h), l * b * h], ans, 1e-9),
      ),
      trap(
        'wanddikte-een-keer-eraf',
        'In de lengte en in de breedte zit aan twee kanten een wand. Haal de dikte er daar dus twee keer af.',
        miss(0, [liters(l - w, b - w, h - w)], ans, 1e-9),
      ),
      trap(
        'deksel-meegeteld',
        'De bak heeft geen deksel. Bij de hoogte haal je dus alleen de dikte van de bodem eraf.',
        miss(0, [liters(l - 2 * w, b - 2 * w, h - 2 * w)], ans, 1e-9),
      ),
      trap(
        'bodem-vergeten',
        'Je bent de bodem vergeten. Haal bij de hoogte ook één keer de dikte eraf.',
        miss(0, [liters(l - 2 * w, b - 2 * w, h)], ans, 1e-9),
      ),
    ].filter(Boolean),
    // Controle: de hele balk van buiten min de bodem, de twee lange wanden en de twee korte wanden.
    v: () =>
      near(
        ans * 1000,
        l * b * h - l * b * w - 2 * l * w * (h - w) - 2 * (b - 2 * w) * w * (h - w),
        1e-6,
      ),
  };
}

const s450vullen = () => pick([waterhoogte, waterhoogte, stijging, vullen, vullen, wanddikte])();

// --- 455 Rekenen met neerslag ---

// Waar de regen op valt: op is de hele naam, kort hoe het daarna heet, en l en b zijn de kleinste en de grootste
// maat, in halve meters.
const NATTE_VLAKKEN = [
  { op: 'het platte dak van een foodtruck', kort: 'het dak', l: [8, 14], b: [4, 5] },
  { op: 'het zeil boven een podium', kort: 'het zeil', l: [12, 28], b: [8, 18] },
  { op: 'het platte dak van een kippenhok', kort: 'het dak', l: [4, 10], b: [3, 6] },
  { op: 'het dek van een vlot', kort: 'het dek', l: [6, 16], b: [4, 10] },
  { op: 'het platte dak van een bushokje', kort: 'het dak', l: [6, 12], b: [3, 5] },
];
// Grote terreinen, in hele meters. Daar vraagt de site kubieke meters.
const TERREINEN = [
  { op: 'een skatebaan', kort: 'de skatebaan', l: [24, 60], b: [12, 30] },
  { op: 'het parkeerterrein van een bouwmarkt', kort: 'het parkeerterrein', l: [32, 75], b: [18, 42] },
  { op: 'het binnenplein van een kasteel', kort: 'het plein', l: [30, 70], b: [20, 45] },
];
const BUIEN = ['Tijdens een onweersbui', 'In één nacht', 'Op een herfstdag'];
// De regen in tienden van een millimeter: een heel getal, of een getal met één decimaal.
const regen = () => (coin() ? ri(4, 38) * 10 : ri(21, 385));

const PER_M2 = '1 mm regen is 1 l water op elke m^2, want 1 m^2 = 100 dm^2 en 1 mm = 0,01 dm, en 100 * 0,01 = 1 dm^3 = 1 l.'; // prettier-ignore
const MM_HINT =
  '1 millimeter regen betekent dat er op elke vierkante meter 1 liter water valt. Bereken eerst hoeveel vierkante meter het is.';
const MM_FOUT =
  'Kijk nog eens naar het omrekenen: 1 millimeter regen op 1 vierkante meter is precies 1 liter. Reken dus met de oppervlakte in vierkante meter.';
const vlakStap = (l, b, A) => `oppervlakte = ${g(l)} * ${g(b)} = ${g(A)} m^2`;
// Een vlak uit de lijst met regen erop. In een vraag heeft het aantal liter hoogstens één decimaal.
const kiesRegen = (s, klopt = () => true) =>
  until(
    () => {
      const l = ri(...s.l) / 2,
        b = ri(...s.b) / 2,
        mm = regen() / 10,
        A = keer(l, b);
      return { l, b, mm, A, liter: keer(A, mm) };
    },
    (r) => r.b <= r.l && near(r.liter, rd(r.liter, 1)) && klopt(r),
  );
// Controle: het water is een balk van l bij b en zo hoog als de regen, in kubieke millimeters.
const regenLiter = (l, b, mm) => (l * 1000 * (b * 1000) * mm) / IN_MM3.l;

function regenNaarLiter() {
  const s = pick(NATTE_VLAKKEN),
    { l, b, mm, A, liter } = kiesRegen(s),
    perM2 = pick([false, false, true]);
  return {
    q: TL(
      `${pick(BUIEN)} valt er ${perM2 ? `${g(mm)} l regen per m^2` : `${g(mm)} mm regen`} op ${s.op}. ${s.kort.replace('het', 'Het')} is een rechthoek van ${g(l)} m bij ${g(b)} m. Hoeveel ${term(L)} water valt er op ${s.kort}?`,
    ),
    fields: [F('Water:', liter, 'liter')],
    hint: perM2
      ? 'Je weet hoeveel liter er op elke vierkante meter valt. Bereken eerst hoeveel vierkante meter het is.'
      : MM_HINT,
    steps: [
      vlakStap(l, b, A),
      ...(perM2 ? [] : [PER_M2]),
      `Er valt ${g(A)} * ${g(mm)} = ${g(liter)} l water op ${s.kort}.`,
    ].map(HL),
    traps: [
      trap(
        'regen-vergeten',
        'Dit is de oppervlakte in vierkante meter. Doe die nog keer het aantal liter per vierkante meter.',
        miss(0, [A], liter, 1e-9),
      ),
      trap(
        'een-zijde-gebruikt',
        'Je hebt maar één maat van de rechthoek gebruikt. Bereken eerst de oppervlakte: lengte keer breedte.',
        miss(0, [keer(l, mm), keer(b, mm)], liter, 1e-9),
      ),
      trap(
        'omtrek-gebruikt',
        'Je hebt de maten van de rechthoek opgeteld. Regen valt op de hele oppervlakte, dus je doet lengte keer breedte.',
        miss(0, [keer(l + b, mm), keer(2, l + b, mm)], liter, 1e-9),
      ),
      trap(
        'gedeeld-in-plaats-van-keer',
        'Je hebt gedeeld. Op elke vierkante meter valt evenveel water, dus je moet vermenigvuldigen.',
        miss(0, [A / mm, mm / A], liter, 0.0051),
      ),
      trap(
        'neerslag-verkeerd-omgerekend',
        perM2
          ? 'Je hoeft hier niets om te rekenen: de regen is al in liter per vierkante meter.'
          : MM_FOUT,
        miss(0, nullen(liter, [-3, -2, -1, 1, 2, 3]), liter, 1e-9),
      ),
    ].filter(Boolean),
    v: () => near(regenLiter(l, b, mm), liter, 1e-6),
  };
}

function regenNaarKuub() {
  const s = pick(TERREINEN),
    { l, b, mm } = until(
      () => ({ l: ri(...s.l), b: ri(...s.b), mm: ri(4, 38) }),
      (r) => r.b <= r.l && (r.l * r.b * r.mm) % 10 === 0,
    ),
    A = l * b,
    liter = A * mm,
    ans = tien(liter, -3);
  return {
    q: TL(
      `${pick(BUIEN)} valt er ${mm} mm regen op ${s.op}. ${s.kort.replace(/^./, (c) => c.toUpperCase())} is een rechthoek van ${l} m bij ${b} m. Hoeveel m^3 water valt er op ${s.kort}?`,
    ),
    fields: [F('Water:', ans, 'kubieke meter')],
    hint: `${MM_HINT} Reken daarna de liters om: 1 kubieke meter is 1000 liter.`,
    steps: [
      vlakStap(l, b, A),
      PER_M2,
      `Er valt ${g(A)} * ${mm} = ${g(liter)} l water op ${s.kort}.`,
      ...omrekenen(liter, L, M3),
    ].map(HL),
    traps: [
      trap(
        'antwoord-in-andere-eenheid',
        'Dit is het aantal liter. Reken het nog om naar kubieke meter: 1 kubieke meter is 1000 liter.',
        miss(0, [liter], ans, 1e-9),
      ),
      trap(
        'regen-vergeten',
        'Dit is de oppervlakte in vierkante meter. Doe die nog keer de hoogte van de regen.',
        miss(0, [A], ans, 1e-9),
      ),
      trap(
        'een-zijde-gebruikt',
        'Je hebt maar één maat van de rechthoek gebruikt. Bereken eerst de oppervlakte: lengte keer breedte.',
        miss(0, [l * mm, b * mm, tien(l * mm, -3), tien(b * mm, -3)], ans, 1e-9),
      ),
      trap(
        'neerslag-verkeerd-omgerekend',
        'Kijk nog eens naar het omrekenen: 1 millimeter regen op 1 vierkante meter is 1 liter, en 1000 liter is 1 kubieke meter.',
        miss(0, nullen(ans, [-3, -2, -1, 1, 2]), ans, 1e-9),
      ),
    ].filter(Boolean),
    v: () => near(regenLiter(l, b, mm) / 1000, ans, 1e-6),
  };
}

function literNaarRegen() {
  const s = pick(NATTE_VLAKKEN),
    { l, b, mm, A, liter } = kiesRegen(s);
  return {
    q: TL(
      `${pick(BUIEN)} valt er ${g(liter)} ${term(L)} regen op ${s.op}. ${s.kort.replace('het', 'Het')} is een rechthoek van ${g(l)} m bij ${g(b)} m. Hoeveel mm regen is er gevallen?`,
    ),
    fields: [F('Regen:', mm, 'millimeter')],
    hint: 'Bereken eerst hoeveel vierkante meter het is. Reken dan uit hoeveel liter er op 1 vierkante meter valt. Elke liter op een vierkante meter is 1 millimeter regen.',
    steps: [
      vlakStap(l, b, A),
      `Op elke m^2 valt ${g(liter)} : ${g(A)} = ${g(mm)} l.`,
      PER_M2,
      `Er is dus ${g(mm)} mm regen gevallen.`,
    ].map(HL),
    traps: [
      trap(
        'keer-in-plaats-van-gedeeld',
        'Je hebt vermenigvuldigd. Je weet al hoeveel liter er in totaal valt, dus voor 1 vierkante meter moet je delen.',
        miss(0, [keer(liter, A)], mm, 1e-9),
      ),
      trap(
        'omgekeerd-gedeeld',
        'Je hebt andersom gedeeld. Deel het aantal liter door de oppervlakte.',
        miss(0, [A / liter], mm, 0.0051),
      ),
      trap(
        'een-zijde-gebruikt',
        'Je hebt maar door één maat van de rechthoek gedeeld. Deel door de oppervlakte, dus door lengte keer breedte.',
        miss(0, [liter / l, liter / b], mm, 0.0051),
      ),
      trap(
        'omtrek-gebruikt',
        'Je hebt de maten van de rechthoek opgeteld. Regen valt op de hele oppervlakte, dus je deelt door lengte keer breedte.',
        miss(0, [liter / (l + b), liter / (2 * (l + b))], mm, 0.0051),
      ),
      trap(
        'neerslag-verkeerd-omgerekend',
        MM_FOUT,
        miss(0, nullen(mm, [-3, -2, -1, 1, 2, 3]), mm, 1e-9),
      ),
    ].filter(Boolean),
    v: () => near(regenLiter(l, b, mm), liter, 1e-6),
  };
}

// Al het water van een dak loopt in een ton waar al iets in zit. De ton is precies vol na mm regen.
const DAKJES = NATTE_VLAKKEN.filter((s) => s.kort === 'het dak');
const TONNEN = [120, 150, 180, 200, 250, 300, 350, 400, 500];
function tonVullen() {
  const s = pick(DAKJES),
    ton = pick(TONNEN),
    { l, b, mm, A, liter } = kiesRegen(
      s,
      (r) => Number.isInteger(r.liter) && r.liter >= 30 && r.liter <= ton - 10,
    ),
    al = ton - liter;
  return {
    q: TL(
      `Het regenwater van ${s.op} loopt in een ton. Het dak is een rechthoek van ${g(l)} m bij ${g(b)} m. In de ton past ${ton} ${term(L)} en er zit al ${al} ${term(L)} in. Hoeveel mm regen moet er vallen tot de ton precies vol is?`,
    ),
    fields: [F('Regen:', mm, 'millimeter')],
    hint: 'Bereken eerst hoeveel liter er nog bij kan in de ton. Verdeel die liters over de vierkante meters van het dak. Elke liter op een vierkante meter is 1 millimeter regen.',
    steps: [
      `Er kan nog ${ton} - ${al} = ${g(liter)} l bij.`,
      vlakStap(l, b, A),
      `Op elke m^2 moet ${g(liter)} : ${g(A)} = ${g(mm)} l vallen.`,
      PER_M2,
      `Er moet dus ${g(mm)} mm regen vallen.`,
    ].map(HL),
    traps: [
      trap(
        'water-in-de-ton-vergeten',
        'Er zit al water in de ton. Bereken eerst hoeveel liter er nog bij kan.',
        miss(0, [ton / A], mm, 0.0051),
      ),
      trap(
        'verkeerde-hoeveelheid-gedeeld',
        'Je hebt gerekend met het water dat al in de ton zit. Het gaat om het water dat er nog bij kan.',
        miss(0, [al / A], mm, 0.0051),
      ),
      trap(
        'alleen-de-liters',
        'Dit is het aantal liter dat er nog bij kan. Deel dat nog door de oppervlakte van het dak.',
        miss(0, [liter], mm, 1e-9),
      ),
      trap(
        'keer-in-plaats-van-gedeeld',
        'Je hebt vermenigvuldigd. Je weet al hoeveel liter er in totaal bij moet, dus voor 1 vierkante meter moet je delen.',
        miss(0, [keer(liter, A)], mm, 1e-9),
      ),
      trap(
        'een-zijde-gebruikt',
        'Je hebt maar door één maat van het dak gedeeld. Deel door de oppervlakte, dus door lengte keer breedte.',
        miss(0, [liter / l, liter / b], mm, 0.0051),
      ),
      trap(
        'neerslag-verkeerd-omgerekend',
        MM_FOUT,
        miss(0, nullen(mm, [-3, -2, -1, 1, 2, 3]), mm, 1e-9),
      ),
    ].filter(Boolean),
    // Controle: het water dat al in de ton zit en de regen samen zijn precies de hele ton.
    v: () => near(al + regenLiter(l, b, mm), ton, 1e-6),
  };
}

// Al het water van een dak loopt in een lege bak met een bodem van p bij q cm. Hoe hoog staat het?
function bakVullen() {
  const s = pick(DAKJES),
    r = until(
      () => ({
        l: ri(...s.l) / 2,
        b: ri(...s.b) / 2,
        mm: ri(4, 38),
        p: ri(8, 15) * 10,
        q: ri(5, 10) * 10,
      }),
      ({ l, b, mm, p, q }) => {
        const h = (l * b * mm * 1000) / (p * q);
        return b <= l && q <= p && h >= 5 && h <= 60 && near(h, rd(h, 1));
      },
    ),
    { l, b, mm, p, q } = r,
    A = keer(l, b),
    liter = keer(A, mm),
    bodem = p * q,
    V = tien(liter, 3),
    h = rd(V / bodem, 1);
  return {
    q: TL(
      `Er valt ${mm} mm regen op ${s.op}. Het dak is een rechthoek van ${g(l)} m bij ${g(b)} m. Al het water loopt in een lege bak in de vorm van een balk. De bodem van de bak is van binnen ${p} cm bij ${q} cm. Hoeveel cm hoog staat het water in de bak?`,
    ),
    fields: [F('Hoogte:', h, 'centimeter')],
    hint: 'Bereken eerst hoeveel liter water er op het dak valt: 1 millimeter regen is 1 liter op elke vierkante meter. Reken dat om naar kubieke centimeter en deel door de oppervlakte van de bodem van de bak.',
    steps: [
      `oppervlakte dak = ${g(l)} * ${g(b)} = ${g(A)} m^2`,
      PER_M2,
      `Er valt ${g(A)} * ${mm} = ${g(liter)} l water op het dak.`,
      ...omrekenen(liter, L, DM3),
      ...omrekenen(liter, DM3, CM3),
      `oppervlakte bodem = ${p} * ${q} = ${g(bodem)} cm^2`,
      `hoogte = ${g(V)} : ${g(bodem)} = ${g(h)} cm`,
    ].map(HL),
    traps: [
      trap(
        'alleen-de-liters',
        'Dit is het aantal liter water. Reken nog uit hoe hoog dat water in de bak staat.',
        miss(0, [liter], h, 1e-9),
      ),
      trap(
        'hoogte-van-de-regen',
        'De regen komt van het hele dak, en de bak is veel kleiner. Het water staat in de bak dus hoger dan de regen op het dak.',
        miss(0, [mm, mm / 10], h, 1e-9),
      ),
      trap(
        'liter-niet-omgerekend',
        'Reken de liters eerst om naar kubieke centimeter: 1 liter is 1000 kubieke centimeter. Daarna deel je door de oppervlakte van de bodem.',
        miss(0, [liter / bodem], h, 1e-4),
      ),
      trap(
        'door-een-zijde-gedeeld',
        'Je hebt maar door één maat van de bodem gedeeld. Deel door de oppervlakte van de bodem, dus door lengte keer breedte.',
        miss(0, [V / p, V / q], h, 0.0051),
      ),
      trap(
        'neerslag-verkeerd-omgerekend',
        'Kijk nog eens naar het omrekenen: 1 millimeter regen op 1 vierkante meter is 1 liter, en 1 liter is 1000 kubieke centimeter.',
        miss(0, nullen(h, [-2, -1, 1, 2]), h, 1e-9),
      ),
    ].filter(Boolean),
    // Controle: het dak is zoveel keer zo groot als de bodem, en zoveel keer zo hoog staat het water.
    v: () => near(((l * b * 1e4) / (p * q)) * (mm / 10), h, 1e-6),
  };
}

const s455neerslag = () =>
  pick([regenNaarLiter, regenNaarLiter, regenNaarKuub, literNaarRegen, literNaarRegen, tonVullen, bakVullen])(); // prettier-ignore

export default {
  slug: 'inhoud',
  title: 'Inhoud',
  intro:
    'De inhoud van een ruimtefiguur is hoeveel ruimte erin zit. Hier reken je inhouden om, zoals kubieke meter naar liter, en bereken je de inhoud en de oppervlakte van een balk. Ook reken je uit hoe hoog water in een bak staat, hoe vaak je iets kunt vullen en hoeveel liter regen er op een dak valt.',
  description:
    'Inhoud van een balk berekenen, m³, dm³ en cm³ omrekenen naar liter, en de oppervlakte van een balk. Gratis oefenen met uitleg en hints.',
  videos: {},
  skills: [
    [446, 'Inhoudseenheden omrekenen', s446omrekenen],
    [447, 'Inhouden optellen', s447optellen],
    [448, 'Inhoud van een balk', s448balk],
    [449, 'Oppervlakte van een balk', s449oppervlakte],
    [450, 'Rekenen met inhoud', s450vullen],
    [455, 'Rekenen met neerslag', s455neerslag],
  ],
  learn: [
    {
      t: 'Inhoudseenheden omrekenen',
      p: [
        PL(
          'De {{=inhoud|inhoud}} is hoeveel ruimte er in een ruimtefiguur zit. Een kubus van 1 cm bij 1 cm bij 1 cm heeft een inhoud van 1 cm^3.',
        ),
        PL(
          `De kubieke eenheden op een rij: ${KUBIEK.map((u) => u.k).join(', ')}. Elke stap naar rechts is × 1000, en elke stap naar links is : 1000.`,
        ),
        PL(
          'Voor vloeistoffen gebruik je vaak {{=liter|liter}}. Op een rij: l, dl, cl, ml. Hier is elke stap naar rechts × 10, en elke stap naar links : 10.',
        ),
        PL('Grote hoeveelheden meet je soms in hectoliter: 1 hl = 100 l.'),
        PL('Van het ene naar het andere rijtje ga je met 1 l = 1 dm^3 of met 1 ml = 1 cm^3.'),
      ],
      ex: {
        q: TL('Hoeveel cm^3 is 0,062 m^3?'),
        steps: [
          `Van m^3 naar cm^3 is 2 stappen naar rechts. Je vermenigvuldigt dus met ${g(1e6)}.`,
          `0,062 m^3 = 0,062 * ${g(1e6)} cm^3 = ${g(62000)} cm^3`,
        ].map(HL),
      },
      ex2: {
        q: TL('Hoeveel dl is 740 cm^3?'),
        steps: omrekenen(740, CM3, DL).map(HL),
      },
      watch:
        'Bij kubieke eenheden is een stap een factor 1000, maar bij liter, deciliter, centiliter en milliliter een factor 10.',
    },
    {
      t: 'Inhouden optellen',
      p: [
        'Je kunt inhouden pas optellen als ze dezelfde eenheid hebben. Reken ze dus eerst om.',
        'Kijk daarna in welke eenheid het antwoord moet. Soms reken je op het eind nog een keer om.',
      ],
      ex: {
        q: TL('Bereken 1,3 l + 45 cl + 260 cm^3. Geef je antwoord in l.'),
        steps: [
          ...omrekenen(1.3, L, ML),
          ...omrekenen(45, CL, ML),
          ...omrekenen(260, CM3, ML),
          `1300 ml + 450 ml + 260 ml = 2010 ml`,
          ...omrekenen(2010, ML, L),
        ].map(HL),
      },
      watch: 'Tel nooit getallen met verschillende eenheden bij elkaar op.',
    },
    {
      t: 'Inhoud van een balk',
      p: [
        'De inhoud van een balk is lengte · breedte · hoogte.',
        'De drie maten moeten dezelfde eenheid hebben. Reken dus eerst om als dat nodig is.',
        PL('Wil je het antwoord in liter? Reken dan in dm, want 1 dm^3 = 1 l.'),
      ],
      ex: {
        q: TL(
          'Een gereedschapskoffer heeft de vorm van een balk en is 52 cm lang, 3 dm breed en 150 mm hoog. Bereken de inhoud in l.',
        ),
        steps: [
          lengteOm(52, CM, DM),
          lengteOm(150, MM, DM),
          'inhoud = lengte * breedte * hoogte = 5,2 * 3 * 1,5 = 23,4 dm^3',
          ...omrekenen(23.4, DM3, L),
        ].map(HL),
      },
      watch: 'Vermenigvuldig nooit centimeters met decimeters. Maak eerst de eenheden gelijk.',
    },
    {
      t: 'Oppervlakte van een balk',
      p: [
        'De {{=oppervlakte-balk|oppervlakte van een balk}} is de oppervlakte van alle zijvlakken samen. Dat is ook de oppervlakte van de uitslag.',
        'Een balk heeft zes zijvlakken: drie keer twee dezelfde rechthoeken. Een bak zonder deksel heeft er vijf.',
      ],
      ex: {
        q: `${TL('De maten zijn in centimeter. Bereken de oppervlakte van de balk.')}${balkFig(11, 7, 6, { w: 214 })}`,
        steps: [
          H(uitslagFig(11, 7, 6, { w: 214 })),
          ...balkOppStappen(11, 7, 6, 'cm', false).map(HL),
        ],
      },
      watch:
        'Lees goed of er een deksel is. Zonder deksel telt de rechthoek van de bodem maar één keer.',
    },
    {
      t: 'Rekenen met inhoud',
      p: [
        'Water in een bak heeft zelf ook de vorm van een balk. De inhoud van het water is de oppervlakte van de bodem keer de hoogte. Weet je de inhoud, dan vind je de hoogte door te delen.',
        'Wil je weten hoe vaak iets past? Deel dan de inhouden op elkaar. Moet iets helemaal vol, dan rond je naar boven af. Tel je alleen hele porties, dan rond je naar beneden af.',
        'Zijn de wanden dik? Reken dan eerst de maten van binnen uit.',
      ],
      ex: {
        q: TL(
          'De bodem van een bak is 45 cm bij 20 cm. Er gaat 6,3 l water in. Hoeveel cm hoog staat het water?',
        ),
        steps: [
          '6,3 l = 6,3 dm^3 = 6,3 * 1000 cm^3 = 6300 cm^3',
          'oppervlakte bodem = 45 * 20 = 900 cm^2',
          'hoogte = 6300 : 900 = 7 cm',
        ].map(HL),
      },
      ex2: {
        q: TL(
          'In een soepketel zit 3 l soep. In een kom gaat 35 cl. Hoeveel kommen kun je helemaal vullen?',
        ),
        steps: [
          ...omrekenen(3, L, CL),
          `300 : 35 = ${dots(300 / 35)}, dus 8 kommen.`,
          'De laatste kom raakt niet vol, dus je rondt naar beneden af.',
        ].map(HL),
      },
      watch: 'Reken liters eerst om naar kubieke centimeter als de maten in centimeter zijn.',
    },
    {
      t: 'Rekenen met neerslag',
      p: [
        'Neerslag, zoals regen, meet je in millimeter. Dat is hoe hoog het water zou staan als niets wegloopt.',
        PL(PER_M2),
        PL('Van mm naar liter: doe de oppervlakte in m^2 keer het aantal mm.'),
        PL('Van liter naar mm: deel het aantal liter door de oppervlakte in m^2.'),
      ],
      ex: {
        q: TL(
          'Op een tennistafel van 2,5 m bij 1,5 m valt 8 mm regen. Hoeveel liter water valt er op de tafel?',
        ),
        steps: [
          'oppervlakte = 2,5 * 1,5 = 3,75 m^2',
          '8 mm regen is 8 l op elke m^2.',
          'Er valt 3,75 * 8 = 30 l water op de tafel.',
        ].map(HL),
      },
      ex2: {
        q: TL(
          'Op een zonnescherm van 4 m bij 3 m is 54 l regen gevallen. Hoeveel mm regen is dat?',
        ),
        steps: [
          'oppervlakte = 4 * 3 = 12 m^2',
          'Op elke m^2 valt 54 : 12 = 4,5 l.',
          'Er is dus 4,5 mm regen gevallen.',
        ].map(HL),
      },
      watch:
        'Reken met de oppervlakte in vierkante meter. Alleen dan is 1 millimeter regen 1 liter.',
    },
  ],
};
