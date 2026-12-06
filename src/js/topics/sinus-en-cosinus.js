// Onderwerp: Sinus en cosinus. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
// In een rechthoekige driehoek: sin(∠A) = overstaande zijde / schuine zijde en cos(∠A) = aanliggende
// zijde / schuine zijde. Zoals in de methode: eerst zeggen welke zijden je kent vanuit de hoek, dan
// sin(∠A) = BC/AB = 5/13 geeft ∠A = sin⁻¹(5/13) ≈ 22,6°, en een zijde met de verhoudingstabel
// sin(hoek) | overstaande zijde boven 1 | schuine zijde. Een hoek rond je af op één decimaal, en
// tussenwaarden rond je niet af. Getallen met een komma.
import { goniTri } from '../gonifiguren.js';
import { ri, pick, coin, until, near, rd, isNice, d, ap } from '../math.js';
import { H, RF, needRound, MC, miss, trap } from './shared.js';
import { T, vt } from '../typeset.js';

const rad = (g) => (g * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
// De verhoudingen bij een hoek in graden, en de hoek bij een verhouding.
const FN = {
  sin: (g) => Math.sin(rad(g)),
  cos: (g) => Math.cos(rad(g)),
  tan: (g) => Math.tan(rad(g)),
};
const INV = {
  sin: (r) => deg(Math.asin(r)),
  cos: (r) => deg(Math.acos(r)),
  tan: (r) => deg(Math.atan(r)),
};
const NAAM = { sin: 'sinus', cos: 'cosinus' };
const ZIJ = { sin: 'overstaande', cos: 'aanliggende' };
const ANDERE = { sin: 'cos', cos: 'sin' };
// De zijde bij de verhouding, met de uitleg uit Tangens.
const TERM = {
  sin: '{{overstaande-rechthoekszijde|overstaande zijde}}',
  cos: '{{aanliggende-rechthoekszijde|aanliggende zijde}}',
};

// "ongeveer" bij een afgerond antwoord.
const ong = (x) => (isNice(x, 1) ? '' : 'ongeveer ');
// Een valkuil voor het enige veld, dat je afrondt op één decimaal: de leerling vult een getal uit ws
// in dat je met een bekende fout krijgt, ook als hij dat zelf zo afrondt. Een fout getal dat afgerond
// bijna 0 wordt, telt alleen zoals het is of op twee decimalen.
const HALF = 0.05;
function fout(ws, goed) {
  const fs = ws
    .map((w) => miss(0, [w], goed, Math.abs(w) > 4 * HALF ? HALF : 0.005, HALF))
    .filter(Boolean);
  return fs.length ? (v) => fs.some((f) => f(v)) : null;
}

// De namen in een rechthoekige driehoek L met de rechte hoek bij R en de hoek bij A: de overstaande
// zijde (ov), de aanliggende zijde (aan) en de schuine zijde (sch) van ∠A, met de letters in de
// volgorde van L.
function namen(L, R, A) {
  const B = [...L].find((k) => k !== R && k !== A),
    zijde = (x, y) => [...L].filter((k) => k === x || k === y).join('');
  return { L, R, A, B, ov: zijde(R, B), aan: zijde(A, R), sch: zijde(A, B) };
}
const DRIEHOEKEN = ['ABC', 'DEF', 'KLM', 'PQR', 'STU'];
function driehoek() {
  const L = pick(DRIEHOEKEN),
    R = pick([...L]),
    A = pick([...L].filter((k) => k !== R));
  return namen(L, R, A);
}
// Een lengte in cm: heel of met één decimaal.
const lengte = () => (coin() ? ri(4, 30) : rd(ri(25, 150) / 10, 1));

// De meldingen bij de valkuilen.
const verwisseld = (fn, nm) =>
  fn === 'sin'
    ? `Je hebt de cosinus gebruikt. ${nm.ov} is de overstaande zijde van ∠${nm.A}, en bij de overstaande zijde en de schuine zijde hoort de sinus. De cosinus hoort bij de aanliggende zijde.`
    : `Je hebt de sinus gebruikt. ${nm.aan} is de aanliggende zijde van ∠${nm.A}, en bij de aanliggende zijde en de schuine zijde hoort de cosinus. De sinus hoort bij de overstaande zijde.`;
const TANGENS =
  'Je hebt de tangens gebruikt. De tangens hoort bij de twee rechthoekszijden. Is de schuine zijde gegeven of gevraagd, dan gebruik je de sinus of de cosinus.';
const inverseVergeten = (fn) =>
  `Je zoekt een hoek, dus gebruik je ${fn}⁻¹: dat geeft de hoek bij de verhouding. Met ${fn} of met alleen de breuk krijg je geen hoek.`;
const GRADEN =
  'Je rekenmachine rekent niet in graden. Zet hem op DEG, of gebruik de Rekenhulp: die rekent altijd in graden.';
const TE_VROEG =
  'Je hebt een tussenwaarde afgerond. Rond pas het antwoord af: zet de hele berekening in één keer in de Rekenhulp, of reken verder met ANS.';
const keer = (fn, g) =>
  `Je zoekt de ${ZIJ[fn]} zijde, en die staat boven in de breuk. In de verhoudingstabel vermenigvuldig je dan met ${fn}(${d(g)}°), en deel je niet.`;
const deel = (fn, g) =>
  `Je zoekt de schuine zijde, en die staat onder in de breuk. In de verhoudingstabel deel je dan door ${fn}(${d(g)}°), en vermenigvuldig je niet. De schuine zijde is altijd de langste zijde.`;
const OMGEDRAAID =
  'Deze breuk is groter dan 1, en een sinus of cosinus is nooit groter dan 1. De schuine zijde is de langste zijde en staat altijd onder de streep.';

const KIES_HINT =
  'Kijk vanuit de hoek welke zijden je kent of zoekt. Overstaande zijde en schuine zijde: gebruik de sinus. Aanliggende zijde en schuine zijde: gebruik de cosinus.';

// De berekening van een hoek uit een rechthoekszijde z (overstaand bij sin, aanliggend bij cos) en de
// schuine zijde s: de hoek g, de uitwerking, de valkuilen en de controle.
function hoekBerekening(fn, nm, z, s) {
  const r = z / s,
    g = INV[fn](r),
    zn = fn === 'sin' ? nm.ov : nm.aan,
    A = nm.A;
  return {
    g,
    steps: [
      `Van ∠${A} ken je de ${ZIJ[fn]} zijde ${zn} en de schuine zijde ${nm.sch}, dus gebruik je de ${NAAM[fn]}.`,
      `${fn}(∠${A}) = {${zn}/${nm.sch}} = {${d(z)}/${d(s)}} geeft ∠${A} = ${fn}⁻¹({${d(z)}/${d(s)}}) ${ap(g, 1)}°`,
    ],
    traps: [
      trap('sinus-en-cosinus-verwisseld', verwisseld(fn, nm), fout([INV[ANDERE[fn]](r)], g)),
      trap('tangens-gebruikt', TANGENS, fout([INV.tan(r)], g)),
      trap('inverse-vergeten', inverseVergeten(fn), fout([r, FN[fn](r)], g)),
      trap('rekenmachine-niet-in-graden', GRADEN, fout([rad(g), (g * 200) / 180], g)),
      trap('te-vroeg-afgerond', TE_VROEG, fout([INV[fn](rd(r, 2)), INV[fn](rd(r, 1))], g)),
    ].filter(Boolean),
    // Anders gerekend: de andere rechthoekszijde met Pythagoras, en de hoek uit de twee
    // rechthoekszijden met atan2.
    v: () => {
      const ander = Math.sqrt(s * s - z * z),
        [ov, aan] = fn === 'sin' ? [z, ander] : [ander, z];
      return z < s && near(deg(Math.atan2(ov, aan)), g, 1e-9);
    },
  };
}

// De berekening van een zijde bij een hoek g en een bekende zijde k. schuin: de gevraagde zijde is de
// schuine zijde (delen); anders is het de overstaande (sin) of aanliggende (cos) zijde (vermenigvuldigen).
function zijdeBerekening(fn, nm, g, k, schuin) {
  const f = FN[fn](g),
    x = schuin ? k / f : k * f,
    zn = fn === 'sin' ? nm.ov : nm.aan,
    gevraagd = schuin ? nm.sch : zn,
    A = nm.A,
    met = (h) => (schuin ? k / h : k * h),
    tabel = vt([`${fn}(${d(g)}°)`, schuin ? d(k) : zn], ['1', schuin ? nm.sch : d(k)]),
    uitkomst = schuin ? `{${d(k)}/${fn}(${d(g)}°)}` : `${d(k)} ${fn}(${d(g)}°)`;
  return {
    x,
    gevraagd,
    bekend: schuin ? zn : nm.sch,
    steps: [
      `Van ∠${A} is ${zn} de ${ZIJ[fn]} zijde en ${nm.sch} de schuine zijde, dus gebruik je de ${NAAM[fn]}.`,
      H(
        `${T(`${fn}(∠${A}) = {${zn}/${nm.sch}} geeft`)} ${tabel}${T(` dus ${gevraagd} = ${uitkomst} ${ap(x, 1)}`)}`,
      ),
    ],
    traps: [
      trap('sinus-en-cosinus-verwisseld', verwisseld(fn, nm), fout([met(FN[ANDERE[fn]](g))], x)),
      trap('tangens-gebruikt', TANGENS, fout([k * FN.tan(g), k / FN.tan(g)], x)),
      schuin
        ? trap('vermenigvuldigd-in-plaats-van-gedeeld', deel(fn, g), fout([k * f], x))
        : trap('gedeeld-in-plaats-van-vermenigvuldigd', keer(fn, g), fout([k / f], x)),
      trap(
        'rekenmachine-niet-in-graden',
        GRADEN,
        fout([met(Math[fn](g)), met(Math[fn]((g * Math.PI) / 200))], x),
      ),
      trap('te-vroeg-afgerond', TE_VROEG, fout([met(rd(f, 2))], x)),
    ].filter(Boolean),
    // Terugrekenen: de hoek uit de twee zijden met sin⁻¹ of cos⁻¹ is weer g.
    v: () => {
      const [boven, onder] = schuin ? [k, x] : [x, k];
      return boven < onder && near(INV[fn](boven / onder), g, 1e-9);
    },
  };
}

// ---------- 305 Sinus of cosinus kiezen ----------

// Drie zijden uit een hoek g en een bekende zijde (ov, aan of sch) met lengte k, met de tangens en
// Pythagoras: zo rekent de controle anders dan de vraag.
function zijdenUit(g, soort, k) {
  const t = FN.tan(g);
  const aan = soort === 'aan' ? k : soort === 'ov' ? k / t : k / Math.hypot(1, t);
  return { aan, ov: aan * t, sch: Math.hypot(aan, aan * t) };
}

function s305kiezen() {
  const nm = driehoek(),
    fn = pick(['sin', 'cos']),
    andere = ANDERE[fn],
    zn = fn === 'sin' ? nm.ov : nm.aan,
    A = nm.A,
    stand = ri(0, 11),
    rechte = `In △${nm.L} is ∠${nm.R} = 90°.`;
  if (coin()) {
    // Een hoek: twee zijden zijn bekend.
    const [z, s] = until(
      () => [lengte(), lengte()],
      ([z, s]) => z / s >= 0.2 && z / s <= 0.95 && Math.abs(INV[fn](z / s) - 45) > 4,
    );
    const breuk = `{${zn}/${nm.sch}} = {${d(z)}/${d(s)}}`,
      goed = T(`${fn}(∠${A}) = ${breuk}`),
      wissel = T(`${andere}(∠${A}) = ${breuk}`),
      tan = T(`tan(∠${A}) = ${breuk}`),
      om = T(`${fn}(∠${A}) = {${nm.sch}/${zn}} = {${d(s)}/${d(z)}}`);
    return {
      q: T(`${rechte} Je wilt ∠${A} berekenen. Welke berekening is goed?`),
      fig: goniTri({
        L: nm.L,
        recht: nm.R,
        maten: { [zn]: z, [nm.sch]: s },
        stand,
        labels: { [zn]: `${d(z)} cm`, [nm.sch]: `${d(s)} cm` },
        boog: { at: A, t: '' },
      }),
      mc: MC([goed, wissel, tan, om], 0),
      rek: 'goni',
      hint: KIES_HINT,
      steps: [
        `Van ∠${A} is ${zn} de ${ZIJ[fn]} zijde en ${nm.sch} de schuine zijde.`,
        `Bij de ${ZIJ[fn]} zijde en de schuine zijde hoort de ${NAAM[fn]}, dus ${fn}(∠${A}) = ${breuk}.`,
      ],
      traps: [
        { id: 'sinus-en-cosinus-verwisseld', f: (w) => w[0] === wissel, m: verwisseld(fn, nm) },
        {
          id: 'tangens-gebruikt',
          f: (w) => w[0] === tan,
          m: 'De tangens is de overstaande zijde gedeeld door de aanliggende zijde: daar zit de schuine zijde niet in. Ken je de schuine zijde, dan gebruik je de sinus of de cosinus.',
        },
        { id: 'schuine-zijde-boven', f: (w) => w[0] === om, m: OMGEDRAAID },
      ],
      // De hoek uit de twee rechthoekszijden (Pythagoras en atan2): daarvan is de gekozen verhouding
      // z / s, en de andere verhouding niet.
      v: () => {
        const ander = Math.sqrt(s * s - z * z),
          [ov, aan] = fn === 'sin' ? [z, ander] : [ander, z],
          g = deg(Math.atan2(ov, aan));
        return near(FN[fn](g), z / s, 1e-9) && !near(FN[andere](g), z / s, 1e-3) && s / z > 1;
      },
    };
  }
  // Een zijde: een hoek en een zijde zijn bekend, en een zijde is gevraagd.
  const schuin = coin(),
    g = until(
      () => ri(14, 76),
      (g) => Math.abs(g - 45) > 4,
    ),
    k = lengte(),
    bekend = schuin ? zn : nm.sch,
    gevraagd = schuin ? nm.sch : zn,
    derde = fn === 'sin' ? nm.aan : nm.ov,
    goed = T(`${fn}(∠${A}) = {${zn}/${nm.sch}}`),
    wissel = T(`${andere}(∠${A}) = {${zn}/${nm.sch}}`),
    tan = T(`tan(∠${A}) = {${nm.ov}/${nm.aan}}`),
    om = T(`${fn}(∠${A}) = {${nm.sch}/${zn}}`);
  return {
    q: T(`${rechte} Je wilt ${gevraagd} berekenen. Welke verhouding gebruik je?`),
    fig: goniTri({
      L: nm.L,
      recht: nm.R,
      maten: { [bekend]: k },
      hoeken: { [A]: g },
      stand,
      labels: { [bekend]: `${d(k)} cm` },
      boog: { at: A, t: `${d(g)}°` },
    }),
    mc: MC([goed, wissel, tan, om], 0),
    rek: 'goni',
    hint: KIES_HINT,
    steps: [
      `Je kent ${bekend} en je zoekt ${gevraagd}. Van ∠${A} is ${zn} de ${ZIJ[fn]} zijde en ${nm.sch} de schuine zijde.`,
      `Bij de ${ZIJ[fn]} zijde en de schuine zijde hoort de ${NAAM[fn]}, dus ${fn}(∠${A}) = {${zn}/${nm.sch}}.`,
    ],
    traps: [
      { id: 'sinus-en-cosinus-verwisseld', f: (w) => w[0] === wissel, m: verwisseld(fn, nm) },
      {
        id: 'tangens-gebruikt',
        f: (w) => w[0] === tan,
        m: `Die verhouding klopt wel, maar ${derde} ken je niet. Kies de verhouding met de zijde die je kent en de zijde die je zoekt.`,
      },
      { id: 'schuine-zijde-boven', f: (w) => w[0] === om, m: OMGEDRAAID },
    ],
    // De drie zijden met de tangens en Pythagoras: de gekozen verhouding klopt, gebruikt alleen de
    // bekende en de gevraagde zijde, en de andere verhouding klopt niet.
    v: () => {
      const soort = (n) => (n === nm.ov ? 'ov' : n === nm.aan ? 'aan' : 'sch'),
        z = zijdenUit(g, soort(bekend), k),
        r = z[soort(zn)] / z.sch;
      return (
        near(FN[fn](g), r, 1e-9) &&
        !near(FN[andere](g), r, 1e-3) &&
        [zn, nm.sch].every((n) => n === bekend || n === gevraagd)
      );
    },
  };
}

// ---------- 306 en 307 Een hoek berekenen met sin⁻¹ of cos⁻¹ ----------

// kies: de leerling moet zelf kiezen tussen sinus en cosinus, dus de hint zegt niet welke.
function hoekVraag(fn, kies = false) {
  const nm = driehoek(),
    [z, s] = until(
      () => [lengte(), lengte()],
      ([z, s]) => z / s >= 0.2 && z / s <= 0.95 && !isNice(INV[fn](z / s), 1),
    ),
    b = hoekBerekening(fn, nm, z, s),
    zn = fn === 'sin' ? nm.ov : nm.aan,
    fields = [{ ...RF(`∠${nm.A} =`, b.g, 1, '°'), label: `hoek ${nm.A} in graden` }];
  return {
    q: T(`In △${nm.L} is ∠${nm.R} = 90°. Bereken ∠${nm.A}.${needRound(fields)}`),
    fig: goniTri({
      L: nm.L,
      recht: nm.R,
      maten: { [zn]: z, [nm.sch]: s },
      stand: ri(0, 11),
      labels: { [zn]: `${d(z)} cm`, [nm.sch]: `${d(s)} cm` },
      boog: { at: nm.A, t: '' },
    }),
    fields,
    rek: kies ? 'goni' : fn,
    hint: kies
      ? KIES_HINT
      : T(
          `Van ∠${nm.A} ken je de ${TERM[fn]} en de {{schuine-zijde|schuine zijde}}. Schrijf ${fn}(∠${nm.A}) als breuk en gebruik daarna ${fn}⁻¹.`,
        ),
    steps: b.steps,
    traps: b.traps,
    v: b.v,
  };
}
function s306hoekSinus() {
  return hoekVraag('sin');
}
function s307hoekCosinus() {
  return hoekVraag('cos');
}

// ---------- 308 en 309 Een zijde berekenen met de sinus of de cosinus ----------

function zijdeVraag(fn, kies = false) {
  const nm = driehoek(),
    schuin = coin(),
    [g, k] = until(
      () => [ri(14, 76), lengte()],
      ([g, k]) => {
        const x = schuin ? k / FN[fn](g) : k * FN[fn](g);
        return x >= 1 && !isNice(x, 1);
      },
    ),
    b = zijdeBerekening(fn, nm, g, k, schuin),
    fields = [RF(`${b.gevraagd} =`, b.x, 1, 'cm')];
  return {
    q: T(`In △${nm.L} is ∠${nm.R} = 90°. Bereken ${b.gevraagd}.${needRound(fields)}`),
    fig: goniTri({
      L: nm.L,
      recht: nm.R,
      maten: { [b.bekend]: k },
      hoeken: { [nm.A]: g },
      stand: ri(0, 11),
      labels: { [b.bekend]: `${d(k)} cm` },
      boog: { at: nm.A, t: `${d(g)}°` },
    }),
    fields,
    rek: kies ? 'goni' : fn,
    hint: kies
      ? KIES_HINT
      : T(
          `Schrijf ${fn}(∠${nm.A}) als breuk met de zijden. Maak dan een {{verhoudingstabel|verhoudingstabel}}: ${fn}(${d(g)}°) boven 1, en de ${ZIJ[fn]} zijde boven de schuine zijde.`,
        ),
    steps: b.steps,
    traps: b.traps,
    v: b.v,
  };
}
function s308zijdeSinus() {
  return zijdeVraag('sin');
}
function s309zijdeCosinus() {
  return zijdeVraag('cos');
}

// ---------- 310 Sinus of cosinus: hoek of zijde ----------

function s310gemengd() {
  const fn = pick(['sin', 'cos']);
  return coin() ? hoekVraag(fn, true) : zijdeVraag(fn, true);
}

// ---------- 311 Sinus en cosinus in situaties ----------

// Eigen situaties. In de schets is het altijd driehoek ABC met de rechte hoek bij C en de hoek bij A.
// zoek is 'hoek' (met z en s), 'been' (de overstaande of aanliggende zijde uit de schuine zijde k en
// de hoek g) of 'schuin' (de schuine zijde uit een rechthoekszijde k en de hoek g). Alles in meter.
const SITUATIES = [
  {
    fn: 'sin',
    zoek: 'hoek',
    maak: () => ({ s: rd(ri(28, 45) / 10, 1), z: rd(ri(10, 22) / 10, 1) }),
    klopt: ({ s, z }) => z / s >= 0.3 && z / s <= 0.7,
    q: ({ s, z }) =>
      `Het glijvlak van een glijbaan is ${d(s)} meter lang. Het hoogste punt van het glijvlak ligt ${d(z)} meter boven de grond, en het laagste punt ligt op de grond. Bereken de hoek die het glijvlak met de grond maakt.`,
    schets:
      'A is het laagste punt van het glijvlak, B het hoogste punt en C het punt op de grond onder B.',
    zin: (a) => `Het glijvlak maakt een hoek van ${a}° met de grond.`,
  },
  {
    fn: 'cos',
    zoek: 'hoek',
    maak: () => ({ s: rd(ri(25, 45) / 10, 1), z: rd(ri(20, 44) / 10, 1) }),
    klopt: ({ s, z }) => z / s >= 0.8 && z / s <= 0.97,
    q: ({ s, z }) =>
      `Een loopplank van ${d(s)} meter ligt van de kade schuin omlaag naar het dek van een woonboot. Horizontaal gemeten overbrugt de plank ${d(z)} meter. Bereken de hoek die de plank met de horizontaal maakt.`,
    schets:
      'A is het eind van de plank op het dek, B het eind op de kade en C het punt onder B op de hoogte van het dek.',
    zin: (a) => `De plank maakt een hoek van ${a}° met de horizontaal.`,
  },
  {
    fn: 'sin',
    zoek: 'been',
    maak: () => ({ k: ri(8, 24), g: ri(10, 28) }),
    q: ({ k, g }) =>
      `In een pakketcentrum gaan pakketten met een transportband schuin omhoog naar een hogere verdieping. De band is ${k} meter lang en maakt een hoek van ${g}° met de vloer. Hoeveel meter komt een pakket hoger als het de hele band afgaat?`,
    schets: 'A is het begin van de band, B het eind en C het punt op de vloer recht onder B.',
    zin: (a) => `Een pakket komt ${a} meter hoger.`,
  },
  {
    fn: 'cos',
    zoek: 'been',
    maak: () => ({ k: ri(18, 40), g: ri(35, 70) }),
    q: ({ k, g }) =>
      `De arm van een bouwkraan op een vrachtwagen is ${k} meter lang en staat onder een hoek van ${g}° met de horizontaal omhoog. Hoe ver reikt de arm horizontaal, gemeten vanaf het punt waar hij draait?`,
    schets:
      'A is het punt waar de arm draait, B het eind van de arm en C het punt op de hoogte van A recht onder B.',
    zin: (a) => `De arm reikt horizontaal ${a} meter ver.`,
  },
  {
    fn: 'cos',
    zoek: 'schuin',
    maak: () => ({ k: rd(ri(25, 50) / 10, 1), g: ri(12, 25) }),
    klopt: ({ k, g }) => k / FN.cos(g) - k >= 0.15,
    q: ({ k, g }) =>
      `Een carport krijgt een schuin dak. Horizontaal gemeten is het dak ${d(k)} meter diep, en het dak maakt een hoek van ${g}° met de horizontaal. Hoe lang is het dak, langs de schuine kant gemeten?`,
    schets:
      'A is de lage kant van het dak, B de hoge kant en C het punt recht onder B op de hoogte van A.',
    zin: (a) => `Het dak is langs de schuine kant ${a} meter lang.`,
  },
  {
    fn: 'sin',
    zoek: 'schuin',
    maak: () => ({ k: rd(ri(24, 34) / 10, 1), g: ri(30, 42) }),
    q: ({ k, g }) =>
      `Langs een trap komt een leuning die onder een hoek van ${g}° omhoog loopt. De trap overbrugt een hoogte van ${d(k)} meter, en de leuning loopt van onder tot boven. Hoe lang wordt de leuning?`,
    schets:
      'A is het begin van de leuning onder aan de trap, B het eind boven en C het punt recht onder B op de hoogte van A.',
    zin: (a) => `De leuning wordt ${a} meter lang.`,
  },
];

const NM = namen('ABC', 'C', 'A');
const ZIJDE_NAAM = { sin: NM.ov, cos: NM.aan };

function s311situatie() {
  const c = pick(SITUATIES),
    x = until(
      c.maak,
      (x) =>
        (c.klopt ? c.klopt(x) : true) &&
        !isNice(
          c.zoek === 'hoek'
            ? INV[c.fn](x.z / x.s)
            : c.zoek === 'schuin'
              ? x.k / FN[c.fn](x.g)
              : x.k * FN[c.fn](x.g),
          1,
        ),
    ),
    zn = ZIJDE_NAAM[c.fn];
  let b, fields, schets;
  if (c.zoek === 'hoek') {
    b = hoekBerekening(c.fn, NM, x.z, x.s);
    b.x = b.g;
    fields = [{ ...RF('hoek =', b.g, 1, '°'), label: 'de hoek in graden' }];
    schets = goniTri({
      L: 'ABC',
      maten: { [zn]: x.z, AB: x.s },
      stand: 4,
      labels: { [zn]: `${d(x.z)} m`, AB: `${d(x.s)} m` },
      boog: { at: 'A', t: '' },
    });
  } else {
    const schuin = c.zoek === 'schuin';
    b = zijdeBerekening(c.fn, NM, x.g, x.k, schuin);
    fields = [{ ...RF('', b.x, 1, 'meter'), label: 'antwoord in meter' }];
    schets = goniTri({
      L: 'ABC',
      maten: { [b.bekend]: x.k },
      hoeken: { A: x.g },
      stand: 4,
      labels: { [b.bekend]: `${d(x.k)} m` },
      boog: { at: 'A', t: `${d(x.g)}°` },
    });
  }
  return {
    q: T(`${c.q(x)}${needRound(fields)}`),
    fields,
    rek: 'goni',
    hint: 'Maak een schets met een rechthoekige driehoek en zet de gegevens erin. Kijk vanuit de hoek welke zijden je kent of zoekt: hoort de schuine zijde erbij, dan gebruik je de sinus of de cosinus.',
    steps: [
      H(`${T(`Maak eerst een schets. ${c.schets}`)}<br>${schets}`),
      ...b.steps,
      c.zin(`${ong(b.x)}${d(rd(b.x, 1))}`),
    ],
    traps: b.traps,
    v: b.v,
  };
}

export default {
  slug: 'sinus-en-cosinus',
  title: 'Sinus en cosinus',
  intro:
    'Ken je in een rechthoekige driehoek de schuine zijde, dan reken je met de sinus of de cosinus. Hier bereken je een hoek met sin⁻¹ of cos⁻¹, en een zijde met een verhoudingstabel. Je leert ook kiezen tussen de sinus en de cosinus.',
  description:
    'Sinus en cosinus oefenen: een hoek berekenen met sin⁻¹ en cos⁻¹ en een zijde met een verhoudingstabel. Havo 3, gratis met uitleg en uitwerkingen.',
  rek: 'goni',
  videos: {},
  skills: [
    [305, 'Sinus of cosinus kiezen', s305kiezen],
    [306, 'Hoek berekenen met de sinus', s306hoekSinus],
    [307, 'Hoek berekenen met de cosinus', s307hoekCosinus],
    [308, 'Zijde berekenen met de sinus', s308zijdeSinus],
    [309, 'Zijde berekenen met de cosinus', s309zijdeCosinus],
    [310, 'Sinus of cosinus: hoek of zijde', s310gemengd],
    [311, 'Sinus en cosinus in situaties', s311situatie],
  ],
  learn: [
    {
      t: 'De sinus',
      p: [
        'In een rechthoekige driehoek heeft elke scherpe hoek een {{overstaande-rechthoekszijde|overstaande zijde}} (de rechthoekszijde tegenover de hoek) en een {{aanliggende-rechthoekszijde|aanliggende zijde}} (de rechthoekszijde die aan de hoek vastzit). De derde zijde is de {{schuine-zijde|schuine zijde}}. Bij de tangens heb je de schuine zijde niet nodig. Ken je de schuine zijde wel, of zoek je die, dan gebruik je de sinus of de cosinus.',
        'De {{=sinus|sinus}} van een hoek is de overstaande zijde gedeeld door de schuine zijde:',
        'sin(∠A) = {overstaande zijde/schuine zijde}',
        'Ken je de overstaande zijde en de schuine zijde, dan bereken je de hoek met sin⁻¹. De Rekenhulp rekent altijd in graden. Een hoek rond je af op één decimaal.',
      ],
      ex: {
        q:
          T('In △ABC is ∠C = 90°, BC = 5 cm en AB = 13 cm. Bereken ∠A. Rond af op één decimaal.') +
          goniTri({
            L: 'ABC',
            maten: { BC: 5, AB: 13 },
            stand: 4,
            labels: { BC: '5 cm', AB: '13 cm' },
            boog: { at: 'A', t: '' },
          }),
        steps: [
          'Van ∠A is BC de overstaande zijde en AB de schuine zijde, dus gebruik je de sinus.',
          'sin(∠A) = {BC/AB} = {5/13} geeft ∠A = sin⁻¹({5/13}) ≈ 22,6°',
        ],
      },
      watch:
        'Een hoek bereken je met sin⁻¹ en niet met sin. De schuine zijde is de langste zijde en staat altijd onder de streep: een sinus is nooit groter dan 1.',
    },
    {
      t: 'De cosinus',
      p: [
        'De {{=cosinus|cosinus}} van een hoek is de aanliggende zijde gedeeld door de schuine zijde:',
        'cos(∠A) = {aanliggende zijde/schuine zijde}',
        'Ken je de aanliggende zijde en de schuine zijde, dan bereken je de hoek met cos⁻¹.',
        'Sinus of cosinus? Kijk vanuit de hoek welke zijden je kent of zoekt. Overstaand en schuin: sinus. Aanliggend en schuin: cosinus.',
      ],
      ex: {
        q:
          T('In △ABC is ∠C = 90°, AC = 8 cm en AB = 11 cm. Bereken ∠A. Rond af op één decimaal.') +
          goniTri({
            L: 'ABC',
            maten: { AC: 8, AB: 11 },
            stand: 4,
            labels: { AC: '8 cm', AB: '11 cm' },
            boog: { at: 'A', t: '' },
          }),
        steps: [
          'Van ∠A is AC de aanliggende zijde en AB de schuine zijde, dus gebruik je de cosinus.',
          'cos(∠A) = {AC/AB} = {8/11} geeft ∠A = cos⁻¹({8/11}) ≈ 43,3°',
        ],
      },
      watch:
        'Verwissel de overstaande en de aanliggende zijde niet. Welke zijde overstaand is, hangt af van de hoek waar je vanuit kijkt.',
    },
    {
      t: 'Een zijde berekenen',
      p: [
        'Ken je een hoek en een zijde, dan schrijf je eerst de sinus of de cosinus als breuk met de zijden. Daarna maak je een {{verhoudingstabel|verhoudingstabel}}: sin(hoek) of cos(hoek) boven 1, en de zijden ernaast zoals in de breuk.',
        vt(['sin(∠A)', 'overstaand'], ['1', 'schuin']),
        'Zoek je de zijde die boven in de breuk staat, dan vermenigvuldig je. Zoek je de schuine zijde, die onder in de breuk staat, dan deel je.',
      ],
      ex: {
        q:
          T('In △ABC is ∠C = 90°, ∠A = 40° en AB = 9 cm. Bereken BC. Rond af op één decimaal.') +
          goniTri({
            L: 'ABC',
            maten: { AB: 9 },
            hoeken: { A: 40 },
            stand: 4,
            labels: { AB: '9 cm' },
            boog: { at: 'A', t: '40°' },
          }),
        steps: [
          'Van ∠A is BC de overstaande zijde en AB de schuine zijde, dus gebruik je de sinus.',
          H(
            `${T('sin(∠A) = {BC/AB} geeft')} ${vt(['sin(40°)', 'BC'], ['1', '9'])}${T(' dus BC = 9 sin(40°) ≈ 5,8')}`,
          ),
        ],
      },
      ex2: {
        q:
          T('In △ABC is ∠C = 90°, ∠A = 35° en BC = 6 cm. Bereken AB. Rond af op één decimaal.') +
          goniTri({
            L: 'ABC',
            maten: { BC: 6 },
            hoeken: { A: 35 },
            stand: 4,
            labels: { BC: '6 cm' },
            boog: { at: 'A', t: '35°' },
          }),
        steps: [
          'Van ∠A is BC de overstaande zijde en AB de schuine zijde, dus gebruik je de sinus.',
          H(
            `${T('sin(∠A) = {BC/AB} geeft')} ${vt(['sin(35°)', '6'], ['1', 'AB'])}${T(' dus AB = {6/sin(35°)} ≈ 10,5')}`,
          ),
        ],
      },
      watch:
        'Rond sin(40°) niet eerst af, maar reken in één keer 9 × sin(40°) uit. De schuine zijde is altijd de langste zijde: is je antwoord voor de schuine zijde kleiner dan een rechthoekszijde, dan heb je vermenigvuldigd in plaats van gedeeld.',
    },
  ],
};
