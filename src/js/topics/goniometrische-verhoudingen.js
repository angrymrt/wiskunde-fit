// Onderwerp: Goniometrische verhoudingen (#364). Vraaggeneratoren staan bovenaan, de uitleg en de lijst
// met vraagsoorten onderaan. Zoals in de methode: de Aanpak noemt eerst welke zijden je kent en wat ze
// zijn ten opzichte van de hoek (Overstaand, Aanliggend, Schuin), en dan `SOS CAS TOA, dus gebruik
// sin(∠A)`. Een hoek met de inverse: sin(∠A) = BC/AB = 6/10 geeft ∠A = sin⁻¹(6/10) ≈ 36,9°. Een zijde
// met eerst de verhouding in letters, dan `geeft` en een verhoudingstabel met sin, cos of tan van de
// hoek boven 1. Bij elke hoek die je afleidt staat de reden (basishoeken, hoekensom driehoek, gestrekte
// hoek). Een hoek rond je af op één decimaal, een zijde zoals de vraag zegt, en alleen het goed
// afgeronde antwoord is goed (#102). Tussenwaarden rond je niet af: de uitwerking laat ze staan als 6,23...
import { goniFig, goniTri, gelijkbenigFig, hoogteFig } from '../gonifiguren.js';
import { ri, pick, coin, shuffle, until, near, rd, isNice, d } from '../math.js';
import { parseNum } from '../answers.js';
import { H, needRound, trap } from './shared.js';
import { T, vt } from '../typeset.js';

const rad = (g) => (g * Math.PI) / 180;
const deg = (x) => (x * 180) / Math.PI;
// sin, cos en tan in graden, zoals de Rekenhulp, en hun inverse.
const GON = {
  sin: (g) => Math.sin(rad(g)),
  cos: (g) => Math.cos(rad(g)),
  tan: (g) => Math.tan(rad(g)),
};
const INV = {
  sin: (x) => deg(Math.asin(x)),
  cos: (x) => deg(Math.acos(x)),
  tan: (x) => deg(Math.atan(x)),
};
// Wat je krijgt met een rekenmachine in radialen.
const RADF = { sin: Math.sin, cos: Math.cos, tan: Math.tan };
const RADINV = { sin: Math.asin, cos: Math.acos, tan: Math.atan };

// Een veld dat altijd afrondt, ook als het antwoord precies uitkomt: zo zegt elke vraag hoe je afrondt.
const AF = (pre, a, n, post = '') => ({ pre, a, post, round: n });
// Een afgerond getal met precies n decimalen, zoals in het boek: 0,10 en 14,0.
const af = (x, n) => rd(x, n).toFixed(Math.max(n, 0)).replace('.', ',');
// Een tussenwaarde rond je niet af: 6,23... Zo reken je verder met de hele waarde.
const tus = (x) =>
  isNice(x, 3) ? d(x) : `${(Math.trunc(x * 100) / 100).toFixed(2).replace('.', ',')}...`;
// Een hoek in de tekst, zoals 34°.
const gr = (a) => `${d(a)}°`;

// SOS CAS TOA is een ezelsbruggetje en geen product van letters: T zou het cursief zetten. De span
// zorgt er ook voor dat een uitleg of hint met alleen dit erin niet nog eens door T gaat.
const SCT = '<span>SOS CAS TOA</span>';
const TS = (s) =>
  s
    .split('SOS CAS TOA')
    .map((x) => (x ? T(x) : ''))
    .join(SCT);

// Een valkuil voor veld i: w is wat je met een bekende fout krijgt. Een leerling rondt w zelf af, dus
// elk getal dat afgerond hetzelfde is als w afgerond, telt mee. Valt dat samen met het goede antwoord,
// dan geldt de valkuil niet.
function als(i, w, f) {
  const n = f.round;
  if (!Number.isFinite(w) || near(rd(w, n), rd(f.a, n), 1e-9)) return null;
  return (v) => Number.isFinite(v[i]) && near(rd(v[i], n), rd(w, n), 1e-9);
}
// Dezelfde fout in twee velden is één valkuil met één id. De melding hoort bij het veld waar de fout in
// zit: melding zoekt de valkuil die afgaat bij wat de leerling typte.
function samen(ts) {
  const per = new Map();
  for (const t of ts.filter(Boolean)) per.set(t.id, [...(per.get(t.id) || []), t]);
  return [...per.values()].map((g) =>
    g.length === 1
      ? g[0]
      : {
          id: g[0].id,
          f: (v, s) => g.some((t) => t.f(v, s)),
          m: g[0].m,
          melding: (vals) =>
            (
              g.find((t) =>
                t.f(
                  vals.map((x) => parseNum(x ?? '')),
                  vals,
                ),
              ) || g[0]
            ).m,
        },
  );
}

const RAD =
  'Je rekenmachine staat in radialen. Zet hem op graden (DEG). De Rekenhulp rekent altijd in graden.';
const VROEG =
  'Je hebt te vroeg afgerond. Reken verder met de waarde die nog niet is afgerond, bijvoorbeeld met ANS op de Rekenhulp. Rond pas het eindantwoord af.';

// De rol van een zijde ten opzichte van een scherpe hoek, en welke rollen bij welke verhouding horen.
const ROL = { over: 'Overstaand', aan: 'Aanliggend', schuin: 'Schuin' };
const VERH = { sin: ['over', 'schuin'], cos: ['aan', 'schuin'], tan: ['over', 'aan'] };
const welke = (r1, r2) =>
  Object.keys(VERH).find((f) => VERH[f].includes(r1) && VERH[f].includes(r2));
const PAREN = [
  ['over', 'aan'],
  ['over', 'schuin'],
  ['aan', 'schuin'],
];

// De valkuilen voor de verkeerde verhouding. mk(g) geeft de valkuil voor verhouding g.
const FOUT = {
  'tan-terwijl-schuin-meedoet':
    'De schuine zijde doet mee, dus je gebruikt sin of cos. Met tan reken je alleen met de twee rechthoekszijden: overstaand gedeeld door aanliggend.',
  'sin-en-cos-verwisseld':
    'Je hebt sin en cos verwisseld. sin is overstaand gedeeld door schuin, cos is aanliggend gedeeld door schuin.',
  'sin-of-cos-zonder-schuine-zijde':
    'De schuine zijde doet hier niet mee: het gaat om de overstaande en de aanliggende rechthoekszijde. Dan gebruik je tan.',
};
function verkeerd(f, mk) {
  if (f === 'tan') {
    const id = 'sin-of-cos-zonder-schuine-zijde';
    return [trap(id, FOUT[id], mk('sin'), mk('cos'))];
  }
  return [
    trap('sin-en-cos-verwisseld', FOUT['sin-en-cos-verwisseld'], mk(f === 'sin' ? 'cos' : 'sin')),
    trap('tan-terwijl-schuin-meedoet', FOUT['tan-terwijl-schuin-meedoet'], mk('tan')),
  ];
}

// De Aanpak zoals in het boek. ken en zoek zijn lijsten [naam, rol]; zonder zoek gaat het om een hoek.
function aanpak(hoek, ken, zoek, f, voor = '') {
  const lijst = (xs) => xs.map(([n, r]) => `${n} (${ROL[r]})`).join(' en ');
  return [
    voor +
      (zoek.length
        ? `Je kent ${hoek} en ${lijst(ken)}, en je zoekt ${lijst(zoek)}.`
        : `Je kent ${lijst(ken)} van ${hoek}.`),
    H(TS(`SOS CAS TOA, dus gebruik ${f}(${hoek}).`)),
  ];
}
// Een hoek met de inverse. tw en nw zijn de teller en noemer als tekst, h de hoek.
const hoekStap = (f, hoek, teller, noemer, tw, nw, h) => {
  const b = `{${tw}/${nw}}`;
  return `${f}(${hoek}) = {${teller}/${noemer}} = ${b} geeft ${hoek} = ${f}⁻¹(${b}) ≈ ${af(h, 1)}°`;
};
// Een zijde met een verhoudingstabel: f(hoek) boven 1, en ernaast de teller boven de noemer. k is de
// bekende zijde als tekst. Met eind rond je af, anders is het een tussenwaarde die je laat staan.
function zijdeStappen({
  f,
  hoek,
  a,
  teller,
  noemer,
  zoek,
  k,
  boven,
  x,
  eenheid,
  n = 1,
  eind = true,
}) {
  const fa = `${f}(${gr(a)})`,
    keer = k.endsWith('...') ? `${k} * ${fa}` : `${k} ${fa}`;
  return [
    H(
      T(`${f}(${hoek}) = {${teller}/${noemer}} geeft `) +
        vt([fa, boven ? zoek : k], ['1', boven ? k : zoek]),
    ),
    `${zoek} = ${boven ? keer : `{${k}/${fa}}`} ${eind ? `≈ ${af(x, n)}` : `= ${tus(x)}`} ${eenheid}`,
  ];
}

// De valkuilen bij een hoek met de inverse van f, uit teller tw en noemer nw.
function hoekTraps(i, fld, f, tw, nw, hoek) {
  const r = tw / nw;
  return [
    ...verkeerd(f, (g) => als(i, INV[g](r), fld)),
    f === 'tan' &&
      trap(
        'overstaand-aanliggend-verwisseld',
        `Je hebt overstaand en aanliggend verwisseld. tan(${hoek}) is de zijde tegenover ${hoek} gedeeld door de zijde tegen ${hoek} aan.`,
        als(i, INV.tan(nw / tw), fld),
      ),
    trap(
      `${f}-in-plaats-van-inverse`,
      `Je hebt ${f} gebruikt. Zoek je een hoek, gebruik dan ${f}⁻¹.`,
      als(i, GON[f](r), fld),
    ),
    trap('rekenmachine-in-radialen', RAD, als(i, RADINV[f](r), fld)),
  ].filter(Boolean);
}
// De valkuilen bij een zijde: x = k · f(a) als de zijde boven in de breuk staat, anders x = k : f(a).
function zijdeTraps(i, fld, { f, boven, k, a, zoek, kTekst }) {
  const met = (w) => (boven ? k * w : k / w),
    fa = `${f}(${gr(a)})`;
  return [
    boven
      ? trap(
          'gedeeld-in-plaats-van-vermenigvuldigd',
          `Je hebt gedeeld. ${zoek} staat boven in de breuk, net als ${fa} in de tabel. Dan vermenigvuldig je: ${zoek} = ${kTekst} · ${fa}.`,
          als(i, k / GON[f](a), fld),
        )
      : trap(
          'vermenigvuldigd-in-plaats-van-gedeeld',
          `Je hebt vermenigvuldigd. ${zoek} staat onder in de breuk, net als 1 in de tabel. Dan deel je: ${zoek} = ${kTekst} : ${fa}.`,
          als(i, k * GON[f](a), fld),
        ),
    ...verkeerd(f, (g) => als(i, met(GON[g](a)), fld)),
    trap('rekenmachine-in-radialen', RAD, als(i, met(RADF[f](a)), fld)),
  ].filter(Boolean);
}

// Een rechthoekige driehoek met namen. R is het hoekpunt met de rechte hoek, A de hoek waar het om
// gaat. Een zijde heet met de letters in de volgorde van de naam: KM.
const LETTERS = ['ABC', 'DEF', 'KLM', 'PQR', 'RST', 'XYZ', 'GHK', 'MNP'];
function driehoek() {
  const L = pick(LETTERS),
    R = pick([...L]),
    [A, B] = shuffle([...L].filter((k) => k !== R)),
    z = (p, q) => (L.indexOf(p) < L.indexOf(q) ? p + q : q + p);
  return { L, R, A, B, over: z(B, R), aan: z(A, R), schuin: z(A, B), stand: ri(0, 11) };
}
// Een scherpe hoek, niet 45°: dan zijn sin en cos gelijk, en de rechthoekszijden even lang.
const scherp = () =>
  until(
    () => ri(20, 70),
    (a) => a !== 45,
  );
// Een lengte in cm: een heel getal of een getal met één decimaal.
const lengte = () => (coin() ? ri(3, 20) : ri(25, 150) / 10);
// Twee bekende zijden met de rollen r1 en r2, met mooie getallen; de derde zijde volgt.
function tweeZijden(r1, r2) {
  const heel = coin(),
    n = () => (heel ? ri(3, 20) : ri(25, 150) / 10);
  if (r1 !== 'schuin' && r2 !== 'schuin') {
    const [p, q] = until(
      () => [n(), n()],
      ([p, q]) => p !== q && p / q <= 5 && q / p <= 5,
    );
    return { aan: p, over: q, schuin: Math.hypot(p, q) };
  }
  const rol = r1 === 'schuin' ? r2 : r1,
    // s is de schuine zijde, x de rechthoekszijde die je kent.
    [s, x] = until(
      () => [n(), n()],
      ([s, x]) => x / s >= 0.2 && x / s <= 0.95,
    ),
    y = Math.sqrt(s * s - x * x);
  return rol === 'over' ? { over: x, aan: y, schuin: s } : { aan: x, over: y, schuin: s };
}
// De drie zijden uit een hoek a en de zijde met rol rol en lengte k.
function vanHoek(a, rol, k) {
  const s = rol === 'schuin' ? k : rol === 'over' ? k / GON.sin(a) : k / GON.cos(a);
  return { schuin: s, over: s * GON.sin(a), aan: s * GON.cos(a) };
}
// De rechthoekige driehoek terugrekenen uit twee zijden: de derde met Pythagoras, de hoek met atan2.
function hoekUit(z) {
  const m = { ...z };
  if (m.schuin == null) m.schuin = Math.hypot(m.over, m.aan);
  else if (m.over == null) m.over = Math.sqrt(m.schuin * m.schuin - m.aan * m.aan);
  else if (m.aan == null) m.aan = Math.sqrt(m.schuin * m.schuin - m.over * m.over);
  return deg(Math.atan2(m.over, m.aan));
}

// 312: kiezen tussen sin, cos en tan bij twee zijden, of bij een hoek en een zijde.
const KEUZE_ZIJ = ['overstaande rechthoekszijde', 'aanliggende rechthoekszijde', 'schuine zijde'];
const ZIJ_NAAM = { over: KEUZE_ZIJ[0], aan: KEUZE_ZIJ[1], schuin: KEUZE_ZIJ[2] };
// Waarom een zijde die rol heeft ten opzichte van ∠A.
const ligt = (rol, A) =>
  rol === 'over'
    ? `ligt tegenover ∠${A}`
    : rol === 'aan'
      ? `ligt tegen ∠${A} aan en is geen schuine zijde`
      : 'ligt tegenover de rechte hoek';
function s312kiezen() {
  const t = driehoek(),
    { L, R, A, B, stand } = t,
    zoekHoek = coin(),
    [r1, r2] = shuffle(pick(PAREN)),
    f = welke(r1, r2),
    [tr, nr] = VERH[f],
    a = zoekHoek ? null : scherp(),
    k = lengte(),
    m = zoekHoek ? tweeZijden(r1, r2) : vanHoek(a, r1, k),
    [n1, n2] = [t[r1], t[r2]];
  const fig = goniTri({
    L,
    recht: R,
    maten: { [t.aan]: m.aan, [t.over]: m.over },
    stand,
    labels: zoekHoek ? { [n1]: `${d(m[r1])} cm`, [n2]: `${d(m[r2])} cm` } : { [n1]: `${d(k)} cm` },
    boog: { at: A, t: zoekHoek ? '' : gr(a) },
  });
  const fields = [
    {
      sel: KEUZE_ZIJ,
      a: ZIJ_NAAM[r1],
      pre: `${n1} is de`,
      label: `${n1} ten opzichte van hoek ${A}`,
    },
    {
      sel: KEUZE_ZIJ,
      a: ZIJ_NAAM[r2],
      pre: `${n2} is de`,
      label: `${n2} ten opzichte van hoek ${A}`,
      br: true,
    },
    { sel: ['sin', 'cos', 'tan'], a: f, pre: 'Je gebruikt', label: 'sin, cos of tan', br: true },
  ];
  const kies = [r1, r2];
  return {
    q: T(
      `In △${L} is ∠${R} = 90°, ${
        zoekHoek
          ? `${n1} = ${d(m[r1])} cm en ${n2} = ${d(m[r2])} cm. Je wilt ∠${A} berekenen.`
          : `∠${A} = ${gr(a)} en ${n1} = ${d(k)} cm. Je wilt ${n2} berekenen.`
      } Wat zijn ${n1} en ${n2} ten opzichte van ∠${A}? Welke {{goniometrische-verhouding|goniometrische verhouding}} gebruik je?`,
    ),
    fig,
    rek: false,
    fields,
    hint: TS(
      `De schuine zijde ligt tegenover de rechte hoek. De overstaande rechthoekszijde ligt tegenover ∠${A}, de aanliggende ligt ertegenaan. Kies dan met SOS CAS TOA.`,
    ),
    steps: [
      `${n1} ${ligt(r1, A)}: ${ROL[r1]}.`,
      `${n2} ${ligt(r2, A)}: ${ROL[r2]}.`,
      H(TS(`${ROL[tr]} en ${ROL[nr]}: SOS CAS TOA, dus gebruik ${f}(∠${A}).`)),
      `${f}(∠${A}) = {${t[tr]}/${t[nr]}}`,
    ],
    traps: [
      {
        id: 'schuine-zijde-niet-herkend',
        f: (v) => [0, 1].some((i) => (v[i] === ZIJ_NAAM.schuin) !== (kies[i] === 'schuin')),
        m: `De schuine zijde ligt tegenover de rechte hoek bij ${R}: dat is ${t.schuin}. De andere twee zijden zijn de rechthoekszijden.`,
      },
      {
        id: 'overstaand-aanliggend-verwisseld',
        f: (v) =>
          [0, 1].some(
            (i) =>
              (kies[i] === 'over' && v[i] === ZIJ_NAAM.aan) ||
              (kies[i] === 'aan' && v[i] === ZIJ_NAAM.over),
          ),
        m: `Je hebt overstaand en aanliggend verwisseld. De overstaande rechthoekszijde ligt tegenover ∠${A} en raakt ${A} niet. De aanliggende rechthoekszijde ligt tegen ∠${A} aan.`,
      },
      ...verkeerd(f, (g) => (v) => v[2] === g),
    ].filter(Boolean),
    // Narekenen met de tekening: de rol volgt uit de letters (de overstaande zijde raakt A niet, de
    // schuine zijde raakt R niet), en de verhouding van de twee zijden is f van de hoek bij A.
    v: () => {
      const pos = { [R]: [0, 0], [A]: [m.aan, 0], [B]: [0, m.over] },
        len = (nm) => Math.hypot(pos[nm[0]][0] - pos[nm[1]][0], pos[nm[0]][1] - pos[nm[1]][1]),
        alfa = Math.atan2(m.over, m.aan),
        rolVan = (nm) => (!nm.includes(R) ? 'schuin' : !nm.includes(A) ? 'over' : 'aan');
      return (
        [n1, n2].every((nm, i) => ZIJ_NAAM[rolVan(nm)] === fields[i].a) &&
        [len(n1) / len(n2), len(n2) / len(n1)].some((x) => near(x, Math[f](alfa), 1e-9)) &&
        (zoekHoek || near(deg(alfa), a, 1e-9))
      );
    },
  };
}

// 313: een hoek berekenen met de verhouding die je zelf kiest.
function s313hoek() {
  const t = driehoek(),
    { L, R, A, stand } = t,
    [r1, r2] = shuffle(pick(PAREN)),
    m = tweeZijden(r1, r2),
    f = welke(r1, r2),
    [tr, nr] = VERH[f],
    h = INV[f](m[tr] / m[nr]),
    fs = [AF(`∠${A} =`, h, 1, '°')];
  return {
    q: T(
      `In △${L} is ∠${R} = 90°, ${t[r1]} = ${d(m[r1])} cm en ${t[r2]} = ${d(m[r2])} cm. Bereken ∠${A}.${needRound(fs)}`,
    ),
    fig: goniTri({
      L,
      recht: R,
      maten: { [t.aan]: m.aan, [t.over]: m.over },
      stand,
      labels: { [t[r1]]: `${d(m[r1])} cm`, [t[r2]]: `${d(m[r2])} cm` },
      boog: { at: A, t: '' },
    }),
    fields: fs,
    hint: TS(
      `Wat zijn de twee zijden die je kent ten opzichte van ∠${A}? Kies met SOS CAS TOA, en bereken de hoek met sin⁻¹, cos⁻¹ of tan⁻¹.`,
    ),
    steps: [
      ...aanpak(
        `∠${A}`,
        [
          [t[tr], tr],
          [t[nr], nr],
        ],
        [],
        f,
      ),
      hoekStap(f, `∠${A}`, t[tr], t[nr], d(m[tr]), d(m[nr]), h),
    ],
    traps: hoekTraps(0, fs[0], f, m[tr], m[nr], `∠${A}`),
    // De hoek uit de twee rechthoekszijden met atan2, de ontbrekende zijde met Pythagoras.
    v: () => near(hoekUit({ [r1]: m[r1], [r2]: m[r2] }), h, 1e-9),
  };
}

// 314: een zijde berekenen met de verhouding die je zelf kiest; de zijde staat boven of onder in de breuk.
function s314zijde() {
  const t = driehoek(),
    { L, R, A, stand } = t,
    [rk, rx] = shuffle(pick(PAREN)),
    f = welke(rk, rx),
    [tr, nr] = VERH[f],
    boven = rx === tr,
    a = scherp(),
    k = lengte(),
    x = boven ? k * GON[f](a) : k / GON[f](a),
    fs = [AF(`${t[rx]} =`, x, 1, 'cm')];
  return {
    q: T(
      `In △${L} is ∠${R} = 90°, ∠${A} = ${gr(a)} en ${t[rk]} = ${d(k)} cm. Bereken ${t[rx]}.${needRound(fs)}`,
    ),
    fig: goniTri({
      L,
      recht: R,
      maten: { [t[rk]]: k },
      hoeken: { [A]: a },
      stand,
      labels: { [t[rk]]: `${d(k)} cm` },
      boog: { at: A, t: gr(a) },
    }),
    fields: fs,
    hint: TS(
      `Wat is ${t[rk]} ten opzichte van ∠${A}, en wat is ${t[rx]}? Kies met SOS CAS TOA, en zet de verhouding in een {{verhoudingstabel|verhoudingstabel}} met sin, cos of tan van ${gr(a)} boven 1.`,
    ),
    steps: [
      ...aanpak(`∠${A}`, [[t[rk], rk]], [[t[rx], rx]], f),
      ...zijdeStappen({
        f,
        hoek: `∠${A}`,
        a,
        teller: t[tr],
        noemer: t[nr],
        zoek: t[rx],
        k: d(k),
        boven,
        x,
        eenheid: 'cm',
      }),
    ],
    traps: zijdeTraps(0, fs[0], { f, boven, k, a, zoek: t[rx], kTekst: d(k) }),
    // Met de gevonden zijde de driehoek terugrekenen: de derde zijde met Pythagoras, de hoek met atan2.
    v: () => near(hoekUit({ [rk]: k, [rx]: x }), a, 1e-9),
  };
}

// 315: twee rechthoekige driehoeken achter elkaar. P is het hoekpunt van beide hoeken, Q de rechte hoek
// van △PQS en S de rechte hoek van △PSU. Eerst PS in △PQS, dan een hoek of zijde in △PSU.
const VIER = ['ABCD', 'PQRS', 'KLMN', 'EFGH'];
function s315tweeDriehoeken() {
  const [P, Q, S, U] = pick(VIER),
    al = ri(25, 50),
    rk = pick(['aan', 'over']),
    k = coin() ? ri(4, 12) : ri(40, 120) / 10,
    f1 = rk === 'aan' ? 'cos' : 'sin',
    ps = k / GON[f1](al),
    soort = pick(['hoek', 'over', 'schuin']),
    // m is SU als die gegeven is, b de hoek SPU als die gegeven is.
    m =
      soort === 'hoek'
        ? until(
            () => (coin() ? ri(3, 15) : ri(30, 150) / 10),
            (m) => INV.tan(m / ps) >= 20 && INV.tan(m / ps) <= 55,
          )
        : null,
    b = soort === 'hoek' ? INV.tan(m / ps) : ri(20, 50),
    su = soort === 'hoek' ? m : ps * GON.tan(b),
    pu = ps / GON.cos(b),
    kn = rk === 'aan' ? P + Q : Q + S,
    hQ = `∠${Q}${P}${S}`,
    hU = `∠${S}${P}${U}`,
    tweede = { hoek: [hU, b, '°'], over: [S + U, su, 'cm'], schuin: [P + U, pu, 'cm'] }[soort],
    fs = [
      AF(`${P}${S} =`, ps, 1, 'cm'),
      { ...AF(`${tweede[0]} =`, tweede[1], 1, tweede[2]), br: true },
    ];
  // De figuur: P in de oorsprong, PQ horizontaal, en U aan de andere kant van PS dan Q.
  const spiegel = coin() ? -1 : 1,
    qx = ps * GON.cos(al),
    sy = ps * GON.sin(al),
    pts0 = {
      [P]: [0, 0],
      [Q]: [qx, 0],
      [S]: [qx, sy],
      [U]: [qx - su * GON.sin(al), sy + su * GON.cos(al)],
    },
    pts = Object.fromEntries(Object.entries(pts0).map(([n, [x, y]]) => [n, [spiegel * x, y]]));
  const zijden = [
    { a: kn[0], b: kn[1], t: `${d(k)} cm` },
    ...(soort === 'hoek' ? [{ a: S, b: U, t: `${d(m)} cm` }] : []),
  ];
  const fig = goniFig({
    pts,
    lijnen: [P + Q, Q + S, S + P, S + U, U + P],
    rechts: [
      { at: Q, p: P, q: S },
      { at: S, p: P, q: U },
    ],
    bogen: [
      { at: P, p: Q, q: S, t: gr(al) },
      { at: P, p: S, q: U, t: soort === 'hoek' ? '' : gr(b) },
    ],
    zijden,
    desc:
      `Twee rechthoekige driehoeken: ${P}${Q}${S} met de rechte hoek bij ${Q}, en ${P}${S}${U} met de rechte hoek bij ${S}. Ze hebben de zijde ${P}${S} gemeen. ` +
      `Lengtes: ${zijden.map((z) => `${z.a}${z.b} = ${z.t}`).join(' en ')}. ` +
      `Hoek ${Q}${P}${S} heeft een boogje met ${gr(al)}. Hoek ${S}${P}${U} heeft een boogje${soort === 'hoek' ? '' : ` met ${gr(b)}`}.`,
  });
  const gegeven =
    soort === 'hoek'
      ? `en ${S}${U} = ${d(m)} cm. Bereken ${P}${S} en daarna ${hU}.`
      : `en ${hU} = ${gr(b)}. Bereken ${P}${S} en daarna ${tweede[0]}.`;
  // Wie PS eerst afrondt en daarmee verder rekent, op één decimaal of op gehelen.
  const verder = (x) =>
    soort === 'hoek' ? INV.tan(m / x) : soort === 'over' ? x * GON.tan(b) : x / GON.cos(b);
  const deel2 =
    soort === 'hoek'
      ? [
          ...aanpak(
            hU,
            [
              [S + U, 'over'],
              [P + S, 'aan'],
            ],
            [],
            'tan',
            `In △${P}${S}${U}: `,
          ),
          hoekStap('tan', hU, S + U, P + S, d(m), tus(ps), b),
        ]
      : [
          ...aanpak(
            hU,
            [[P + S, 'aan']],
            [[tweede[0], soort]],
            soort === 'over' ? 'tan' : 'cos',
            `In △${P}${S}${U}: `,
          ),
          ...zijdeStappen({
            f: soort === 'over' ? 'tan' : 'cos',
            hoek: hU,
            a: b,
            teller: soort === 'over' ? S + U : P + S,
            noemer: soort === 'over' ? P + S : P + U,
            zoek: tweede[0],
            k: tus(ps),
            boven: soort === 'over',
            x: tweede[1],
            eenheid: 'cm',
          }),
        ];
  return {
    q: T(
      `In de figuur is ∠${P}${Q}${S} = 90° en ∠${P}${S}${U} = 90°. Verder is ${hQ} = ${gr(al)}, ${kn} = ${d(k)} cm ${gegeven}${needRound(fs)}`,
    ),
    fig,
    fields: fs,
    hint: TS(
      `Begin in △${P}${Q}${S}: bereken ${P}${S} met SOS CAS TOA. Reken daarna in △${P}${S}${U} verder met de waarde van ${P}${S} die nog niet is afgerond.`,
    ),
    steps: [
      ...aanpak(hQ, [[kn, rk]], [[P + S, 'schuin']], f1, `In △${P}${Q}${S}: `),
      ...zijdeStappen({
        f: f1,
        hoek: hQ,
        a: al,
        teller: kn,
        noemer: P + S,
        zoek: P + S,
        k: d(k),
        boven: false,
        x: ps,
        eenheid: 'cm',
      }).map((s, i) =>
        i === 1 ? `${P}${S} = {${d(k)}/${f1}(${gr(al)})} = ${tus(ps)} ≈ ${af(ps, 1)} cm` : s,
      ),
      ...deel2,
    ],
    traps: samen([
      ...zijdeTraps(0, fs[0], { f: f1, boven: false, k, a: al, zoek: P + S, kTekst: d(k) }),
      trap(
        'te-vroeg-afgerond',
        VROEG,
        als(1, verder(rd(ps, 1)), fs[1]),
        als(1, verder(rd(ps, 0)), fs[1]),
      ),
      ...(soort === 'hoek'
        ? hoekTraps(1, fs[1], 'tan', m, ps, hU)
        : zijdeTraps(1, fs[1], {
            f: soort === 'over' ? 'tan' : 'cos',
            boven: soort === 'over',
            k: ps,
            a: b,
            zoek: tweede[0],
            kTekst: tus(ps),
          })),
    ]),
    // Narekenen met de punten van de figuur: de gegeven maten en hoeken moeten erin kloppen, en de
    // antwoorden zijn een lengte of een hoek in die figuur.
    v: () => {
      const p = pts0,
        sub = (x, y) => [p[x][0] - p[y][0], p[x][1] - p[y][1]],
        len = (x, y) => Math.hypot(...sub(x, y)),
        hoek = (o, x, y) => {
          const [u, w] = [sub(x, o), sub(y, o)];
          return deg(Math.abs(Math.atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1])));
        };
      const antw2 = soort === 'hoek' ? hoek(P, S, U) : soort === 'over' ? len(S, U) : len(P, U);
      return (
        near(len(kn[0], kn[1]), k, 1e-9) &&
        near(hoek(P, Q, S), al, 1e-9) &&
        near(hoek(Q, P, S), 90, 1e-9) &&
        near(hoek(S, P, U), 90, 1e-9) &&
        (soort === 'hoek' ? near(len(S, U), m, 1e-9) : near(hoek(P, S, U), b, 1e-9)) &&
        near(len(P, S), ps, 1e-9) &&
        near(antw2, tweede[1], 1e-9)
      );
    },
  };
}

// 316: een gelijkbenige driehoek met de loodlijn uit de top: eerst een basishoek, dan de tophoek.
const NAMEN = [
  { L: 'ABC', voet: 'D' },
  { L: 'PQR', voet: 'S' },
  { L: 'KLM', voet: 'N' },
  { L: 'EFG', voet: 'H' },
];
function s316gelijkbenig() {
  const { L, voet: D } = pick(NAMEN),
    [A, B, C] = L,
    f = pick(['cos', 'cos', 'tan', 'sin']),
    heel = coin(),
    n = () => (heel ? ri(3, 15) : ri(30, 150) / 10),
    // b is de basis AB, c een been AC = BC en h de loodlijn CD.
    [b, c, h] = until(
      () => {
        if (f === 'cos') {
          const b = heel ? 2 * ri(2, 10) : ri(40, 200) / 10,
            c = n();
          return [b, c, Math.sqrt(Math.max(0, c * c - (b * b) / 4))];
        }
        if (f === 'tan') {
          const b = heel ? 2 * ri(2, 10) : ri(40, 200) / 10,
            h = n();
          return [b, Math.hypot(b / 2, h), h];
        }
        const c = n(),
          h = n();
        return [2 * Math.sqrt(Math.max(0, c * c - h * h)), c, h];
      },
      ([b, c, h]) => h > 0 && b / 2 / c >= 0.25 && b / 2 / c <= 0.9,
    ),
    ad = b / 2,
    // De zijden van △ADC ten opzichte van ∠A, en wat er gegeven is.
    naam = { aan: A + D, over: C + D, schuin: A + C },
    waarde = { aan: ad, over: h, schuin: c },
    [tr, nr] = VERH[f],
    ba = INV[f](waarde[tr] / waarde[nr]),
    top = 180 - 2 * ba,
    fs = [AF(`∠${A} =`, ba, 1, '°'), { ...AF(`∠${C} =`, top, 1, '°'), br: true }];
  const gegeven =
    f === 'cos'
      ? { [A + B]: b, [A + C]: c }
      : f === 'tan'
        ? { [A + B]: b, [C + D]: h }
        : { [A + C]: c, [C + D]: h };
  const tekst = Object.entries(gegeven)
    .map(([z, w]) => `${z} = ${d(w)} cm`)
    .join(' en ');
  const basis = f !== 'sin';
  return {
    q: T(
      `△${L} is {{gelijkbenige-driehoek|gelijkbenig}} met ${A}${C} = ${B}${C}. ${C}${D} is de {{loodlijn|loodlijn}} uit ${C} op ${A}${B}. Verder is ${tekst}. Bereken de {{basishoeken|basishoek}} ∠${A} en de {{tophoek|tophoek}} ∠${C}.${needRound(fs)}`,
    ),
    fig: gelijkbenigFig({
      L,
      top: C,
      voet: D,
      basis: b,
      been: c,
      stand: ri(0, 7),
      labels: Object.fromEntries(Object.entries(gegeven).map(([z, w]) => [z, `${d(w)} cm`])),
      // De maat van de basis bij een maatlijn onder de hele basis: anders lees je hem als die van AD.
      maatBasis: true,
      boog: [
        { at: A, t: '' },
        { at: C, t: '' },
      ],
    }),
    fields: fs,
    hint: TS(
      `Reken in △${A}${D}${C}, met de rechte hoek bij ${D}.${basis ? ` De loodlijn uit de top halveert de basis, dus ${A}${D} is de helft van ${A}${B}.` : ''} Kies met SOS CAS TOA. De basishoeken zijn gelijk, en de hoeken van een driehoek zijn samen 180°.`,
    ),
    steps: [
      ...(basis
        ? [
            `${A}${D} = {1/2} * ${A}${B} = {1/2} * ${d(b)} = ${d(ad)} cm (de loodlijn uit de top halveert de basis)`,
          ]
        : []),
      ...aanpak(
        `∠${A}`,
        [
          [naam[tr], tr],
          [naam[nr], nr],
        ],
        [],
        f,
        `In △${A}${D}${C}: `,
      ),
      hoekStap(f, `∠${A}`, naam[tr], naam[nr], d(waarde[tr]), d(waarde[nr]), ba),
      `∠${B} = ∠${A} ≈ ${af(ba, 1)}° (basishoeken)`,
      `∠${C} = 180° - 2 * ${tus(ba)}° ≈ ${af(top, 1)}° (hoekensom driehoek)`,
    ],
    traps: samen([
      ...hoekTraps(0, fs[0], f, waarde[tr], waarde[nr], `∠${A}`),
      basis &&
        trap(
          'hele-basis-gebruikt',
          `De loodlijn ${C}${D} halveert de basis. In △${A}${D}${C} is ${A}${D} de helft van ${A}${B}.`,
          als(0, f === 'cos' ? INV.cos(b / c) : INV.tan(h / b), fs[0]),
        ),
      trap(
        'halve-tophoek',
        `Dit is ∠${A}${C}${D}, de helft van de tophoek. Reken ∠${C} uit met de hoekensom van △${L}: 180° − 2 · ∠${A}.`,
        als(1, 90 - ba, fs[1]),
      ),
      trap(
        'basishoeken-vergeten',
        `Een gelijkbenige driehoek heeft twee even grote basishoeken. Trek ∠${A} dus twee keer af van 180°.`,
        als(1, 180 - ba, fs[1]),
      ),
      trap(
        'te-vroeg-afgerond',
        VROEG,
        als(1, 180 - 2 * rd(ba, 1), fs[1]),
        als(1, 180 - 2 * rd(ba, 0), fs[1]),
      ),
    ]),
    // De tophoek met de cosinusregel uit de drie zijden, de basishoek met atan2 uit de halve basis en de
    // loodlijn, en samen moeten de hoeken 180° zijn.
    v: () => {
      const C2 = deg(Math.acos((2 * c * c - b * b) / (2 * c * c))),
        A2 = deg(Math.atan2(h, b / 2));
      return near(A2, ba, 1e-9) && near(C2, top, 1e-9) && near(2 * A2 + C2, 180, 1e-9);
    },
  };
}

// De oppervlakte van een driehoek met de formule van Heron, uit de drie zijden.
function heron(p, q, r) {
  const s = (p + q + r) / 2;
  return Math.sqrt(s * (s - p) * (s - q) * (s - r));
}

// 317: een hulplijn in een driehoek zonder rechte hoek: de hoogtelijn CD uit een zijde en een hoek, en
// daarna BC of AB.
function s317hulplijn() {
  const { L, voet: D } = pick(NAMEN),
    [A, B, C] = L,
    soort = pick(['BC', 'AB']),
    [a, b] = until(
      () => [ri(30, 75), ri(30, 75)],
      ([a, b]) => a !== b && a + b <= 140,
    ),
    c = coin() ? ri(4, 15) : ri(40, 150) / 10,
    cd = c * GON.sin(a),
    bc = cd / GON.sin(b),
    ad = c * GON.cos(a),
    db = cd / GON.tan(b),
    ab = ad + db,
    zoek = soort === 'BC' ? B + C : A + B,
    fs = [
      AF(`${C}${D} =`, cd, 1, 'cm'),
      { ...AF(`${zoek} =`, soort === 'BC' ? bc : ab, 1, 'cm'), br: true },
    ];
  const deel1 = [
    ...aanpak(`∠${A}`, [[A + C, 'schuin']], [[C + D, 'over']], 'sin', `In △${A}${D}${C}: `),
    ...zijdeStappen({
      f: 'sin',
      hoek: `∠${A}`,
      a,
      teller: C + D,
      noemer: A + C,
      zoek: C + D,
      k: d(c),
      boven: true,
      x: cd,
      eenheid: 'cm',
    }).map((s, i) =>
      i === 1 ? `${C}${D} = ${d(c)} sin(${gr(a)}) = ${tus(cd)} ≈ ${af(cd, 1)} cm` : s,
    ),
  ];
  const deel2 =
    soort === 'BC'
      ? [
          ...aanpak(`∠${B}`, [[C + D, 'over']], [[B + C, 'schuin']], 'sin', `In △${B}${D}${C}: `),
          ...zijdeStappen({
            f: 'sin',
            hoek: `∠${B}`,
            a: b,
            teller: C + D,
            noemer: B + C,
            zoek: B + C,
            k: tus(cd),
            boven: false,
            x: bc,
            eenheid: 'cm',
          }),
        ]
      : [
          ...aanpak(`∠${A}`, [[A + C, 'schuin']], [[A + D, 'aan']], 'cos', `In △${A}${D}${C}: `),
          ...zijdeStappen({
            f: 'cos',
            hoek: `∠${A}`,
            a,
            teller: A + D,
            noemer: A + C,
            zoek: A + D,
            k: d(c),
            boven: true,
            x: ad,
            eenheid: 'cm',
            eind: false,
          }),
          ...aanpak(`∠${B}`, [[C + D, 'over']], [[D + B, 'aan']], 'tan', `In △${B}${D}${C}: `),
          ...zijdeStappen({
            f: 'tan',
            hoek: `∠${B}`,
            a: b,
            teller: C + D,
            noemer: D + B,
            zoek: D + B,
            k: tus(cd),
            boven: false,
            x: db,
            eenheid: 'cm',
            eind: false,
          }),
          `${A}${B} = ${A}${D} + ${D}${B} = ${tus(ad)} + ${tus(db)} ≈ ${af(ab, 1)} cm`,
        ];
  const f1 = fs[1];
  return {
    q: T(
      `In △${L} is ∠${A} = ${gr(a)}, ∠${B} = ${gr(b)} en ${A}${C} = ${d(c)} cm. ${C}${D} is de {{hoogtelijn|hoogtelijn}} uit ${C} op ${A}${B}. Bereken ${C}${D} en daarna ${zoek}.${needRound(fs)}`,
    ),
    fig: hoogteFig({
      L,
      voet: D,
      hoeken: { [A]: a, [B]: b },
      // De basis ligt horizontaal: zo is er naast een stompe of scherpe hoek ruimte voor de maten.
      stand: pick([0, 2, 4, 6]),
      labels: { [A + C]: `${d(c)} cm` },
      boog: [
        { at: A, t: gr(a) },
        { at: B, t: gr(b) },
      ],
    }),
    fields: fs,
    hint: TS(
      `De {{hulplijn|hulplijn}} ${C}${D} maakt twee rechthoekige driehoeken. Bereken ${C}${D} in △${A}${D}${C} met SOS CAS TOA. ${soort === 'BC' ? `Reken daarna in △${B}${D}${C}.` : `Bereken daarna ${A}${D} en ${D}${B}: samen zijn ze ${A}${B}.`}`,
    ),
    steps: [...deel1, ...deel2],
    traps: samen([
      ...zijdeTraps(0, fs[0], { f: 'sin', boven: true, k: c, a, zoek: C + D, kTekst: d(c) }),
      ...(soort === 'BC'
        ? [
            trap(
              'te-vroeg-afgerond',
              VROEG,
              als(1, rd(cd, 1) / GON.sin(b), f1),
              als(1, rd(cd, 0) / GON.sin(b), f1),
            ),
            ...zijdeTraps(1, f1, {
              f: 'sin',
              boven: false,
              k: cd,
              a: b,
              zoek: B + C,
              kTekst: tus(cd),
            }),
          ]
        : [
            trap(
              'te-vroeg-afgerond',
              VROEG,
              als(1, rd(ad, 1) + rd(db, 1), f1),
              als(1, ad + rd(cd, 1) / GON.tan(b), f1),
            ),
            trap(
              'deel-van-de-zijde',
              `Dit is maar een deel van ${A}${B}. De hoogtelijn deelt ${A}${B} in ${A}${D} en ${D}${B}, en ${A}${B} = ${A}${D} + ${D}${B}.`,
              als(1, ad, f1),
              als(1, db, f1),
            ),
            trap(
              'vermenigvuldigd-in-plaats-van-gedeeld',
              `Je hebt vermenigvuldigd. ${D}${B} staat onder in de breuk van tan(∠${B}), dus je deelt: ${D}${B} = ${C}${D} : tan(${gr(b)}).`,
              als(1, ad + cd * GON.tan(b), f1),
            ),
            trap(
              'sin-en-cos-verwisseld',
              FOUT['sin-en-cos-verwisseld'],
              als(1, c * GON.sin(a) + db, f1),
            ),
          ]),
    ]),
    // Narekenen zonder de hoogtelijn: AB en BC met de sinusregel, en CD als hoogte bij AB uit de
    // oppervlakte met de formule van Heron.
    v: () => {
      const AB = (c * GON.sin(180 - a - b)) / GON.sin(b),
        BC = (c * GON.sin(a)) / GON.sin(b),
        CD = (2 * heron(AB, BC, c)) / AB;
      return near(CD, cd, 1e-9) && near(BC, bc, 1e-9) && near(AB, ab, 1e-9);
    },
  };
}

// 318: een hoek berekenen met een hoogtelijn, uit twee zijden en de hoek ertussen. Is ∠A stomp, dan ligt
// D op het verlengde van BA, en reken je in △ADC met 180° − ∠A (gestrekte hoek).
function s318hoogtelijn() {
  const { L, voet: D } = pick(NAMEN),
    [A, B, C] = L,
    stomp = coin(),
    // a is ∠A, c = AC en e = AB. hb is ∠B.
    [a, c, e] = until(
      () => [stomp ? ri(105, 135) : ri(35, 75), ri(4, 12), ri(5, 15)],
      // Met ∠B tussen 22° en 65° is de figuur niet te dun om te lezen.
      ([a, c, e]) => {
        const ad = c * Math.abs(GON.cos(a)),
          db = stomp ? e + ad : e - ad,
          hb = INV.tan((c * GON.sin(a)) / db);
        return db > 0 && hb >= 22 && hb <= 65;
      },
    ),
    a2 = stomp ? 180 - a : a,
    cd = c * GON.sin(a2),
    ad = c * GON.cos(a2),
    db = stomp ? ad + e : e - ad,
    hb = INV.tan(cd / db),
    fs = [AF(`${C}${D} =`, cd, 1, 'cm'), { ...AF(`∠${B} =`, hb, 1, '°'), br: true }],
    hA = stomp ? `∠${C}${A}${D}` : `∠${A}`;
  const steps = [
    ...(stomp ? [`${hA} = 180° - ${gr(a)} = ${gr(a2)} (gestrekte hoek)`] : []),
    `In △${A}${D}${C} is ∠${D} = 90°. Je kent ${hA} en ${A}${C} (Schuin), en je zoekt ${C}${D} (Overstaand) en ${A}${D} (Aanliggend).`,
    H(TS(`SOS CAS TOA, dus gebruik sin(${hA}) voor ${C}${D} en cos(${hA}) voor ${A}${D}.`)),
    ...zijdeStappen({
      f: 'sin',
      hoek: hA,
      a: a2,
      teller: C + D,
      noemer: A + C,
      zoek: C + D,
      k: d(c),
      boven: true,
      x: cd,
      eenheid: 'cm',
    }).map((s, i) =>
      i === 1 ? `${C}${D} = ${d(c)} sin(${gr(a2)}) = ${tus(cd)} ≈ ${af(cd, 1)} cm` : s,
    ),
    ...zijdeStappen({
      f: 'cos',
      hoek: hA,
      a: a2,
      teller: A + D,
      noemer: A + C,
      zoek: A + D,
      k: d(c),
      boven: true,
      x: ad,
      eenheid: 'cm',
      eind: false,
    }),
    stomp
      ? `${D}${B} = ${D}${A} + ${A}${B} = ${tus(ad)} + ${e} = ${tus(db)} cm`
      : `${D}${B} = ${A}${B} - ${A}${D} = ${e} - ${tus(ad)} = ${tus(db)} cm`,
    ...aanpak(
      `∠${B}`,
      [
        [C + D, 'over'],
        [D + B, 'aan'],
      ],
      [],
      'tan',
      `In △${B}${D}${C}: `,
    ),
    hoekStap('tan', `∠${B}`, C + D, D + B, tus(cd), tus(db), hb),
  ];
  const f1 = fs[1],
    // ∠B als DB zo is uitgerekend.
    metDB = (x) => (x > 0 ? INV.tan(cd / x) : NaN),
    vroeg = (n) => INV.tan(rd(cd, n) / (stomp ? rd(ad, n) + e : e - rd(ad, n)));
  return {
    q: T(
      `In △${L} is ∠${A} = ${gr(a)}, ${A}${C} = ${c} cm en ${A}${B} = ${e} cm. ${C}${D} is de {{hoogtelijn|hoogtelijn}} uit ${C} op ${stomp ? `het verlengde van ${B}${A}` : `${A}${B}`}. Bereken ${C}${D} en daarna ∠${B}.${needRound(fs)}`,
    ),
    fig: hoogteFig({
      L,
      voet: D,
      hoeken: { [A]: a, [B]: hb },
      stand: pick([0, 2, 4, 6]),
      labels: { [A + C]: `${c} cm`, [A + B]: `${e} cm` },
      boog: [
        { at: A, t: gr(a) },
        { at: B, t: '' },
      ],
    }),
    fields: fs,
    hint: TS(
      `${stomp ? `∠${A} is stomp, dus ${D} ligt buiten de driehoek. In △${A}${D}${C} is de hoek bij ${A} gelijk aan 180° − ${gr(a)}. ` : ''}Bereken in △${A}${D}${C} eerst ${C}${D} en ${A}${D} met SOS CAS TOA. Dan ken je ${D}${B}, en bereken je ∠${B} in △${B}${D}${C}.`,
    ),
    steps,
    traps: samen([
      ...zijdeTraps(0, fs[0], { f: 'sin', boven: true, k: c, a: a2, zoek: C + D, kTekst: d(c) }),
      trap('te-vroeg-afgerond', VROEG, als(1, vroeg(1), f1), als(1, vroeg(0), f1)),
      trap(
        'voetpunt-op-de-verkeerde-plek',
        stomp
          ? `∠${A} is stomp, dus ${D} ligt buiten de driehoek, op het verlengde van ${B}${A}. Dan is ${D}${B} = ${D}${A} + ${A}${B}.`
          : `${D} ligt tussen ${A} en ${B}. Dan is ${D}${B} = ${A}${B} − ${A}${D}.`,
        als(1, metDB(stomp ? e - ad : e + ad), f1),
      ),
      trap(
        'verkeerde-zijde',
        `${A}${B} is geen zijde van △${B}${D}${C}. De aanliggende rechthoekszijde van ∠${B} is ${D}${B}.`,
        als(1, metDB(e), f1),
      ),
      ...hoekTraps(1, f1, 'tan', cd, db, `∠${B}`),
    ]),
    // Narekenen zonder hoogtelijn: BC met de cosinusregel, ∠B met de cosinusregel, en CD als hoogte
    // bij AB uit de oppervlakte met de formule van Heron.
    v: () => {
      const BC = Math.sqrt(c * c + e * e - 2 * c * e * GON.cos(a)),
        B2 = deg(Math.acos((e * e + BC * BC - c * c) / (2 * e * BC))),
        CD = (2 * heron(e, BC, c)) / e;
      return near(CD, cd, 1e-9) && near(B2, hb, 1e-9);
    },
  };
}

// 319: een situatie met een eigen schets, waarin je zelf de verhouding kiest. L zijn de punten, R de
// rechte hoek en H het hoekpunt van de hoek. bekend zijn de zijden die je kent als [rol, lengte];
// zoek is de rol van de zijde die je zoekt, of 'hoek'. stand is zo dat de grond horizontaal ligt.
const SITUATIES = [
  () => {
    const a = ri(12, 28),
      l = ri(12, 32) * 50,
      hoog = coin();
    return {
      L: 'OVT',
      R: 'V',
      H: 'O',
      stand: pick([0, 4]),
      a,
      bekend: [['schuin', l]],
      zoek: hoog ? 'over' : 'aan',
      n: 0,
      zin: `Een skipiste daalt gelijkmatig, onder een hoek van ${gr(a)} met de horizontale lijn. Langs de helling gemeten is de piste ${l} meter lang. Bereken ${hoog ? 'het hoogteverschil tussen de top en het eind van de piste' : 'hoe ver de top en het eind van de piste horizontaal uit elkaar liggen'}.`,
      pre: hoog ? 'hoogteverschil =' : 'horizontaal =',
      schets:
        'In de schets is T de top van de piste, O het eind beneden en V het punt recht onder T, even hoog als O.',
    };
  },
  () => {
    const a = ri(25, 70),
      l = ri(30, 55),
      hoog = coin();
    return {
      L: 'DPU',
      R: 'P',
      H: 'D',
      stand: pick([0, 4]),
      a,
      bekend: [['schuin', l]],
      zoek: hoog ? 'over' : 'aan',
      n: 1,
      zin: `De arm van een bouwkraan is ${l} meter lang en staat schuin omhoog, onder een hoek van ${gr(a)} met de horizontale lijn. Bereken ${hoog ? 'hoeveel meter het uiteinde van de arm hoger ligt dan het draaipunt' : 'hoe ver het uiteinde van de arm horizontaal van het draaipunt ligt'}.`,
      pre: hoog ? 'hoogteverschil =' : 'horizontaal =',
      schets:
        'In de schets is D het draaipunt, U het uiteinde van de arm en P het punt recht onder U, even hoog als D.',
    };
  },
  () => {
    const a = ri(30, 50),
      lang = coin(),
      w = lang ? ri(18, 36) / 10 : ri(25, 45) / 10;
    return {
      L: 'GMN',
      R: 'M',
      H: 'G',
      stand: pick([0, 4]),
      a,
      bekend: [[lang ? 'over' : 'aan', w]],
      zoek: lang ? 'schuin' : 'over',
      n: 2,
      zin: lang
        ? `Een schuur heeft een zadeldak. Elk dakvlak maakt een hoek van ${gr(a)} met de horizontale lijn, en de nok ligt ${d(w)} meter boven de goot. Bereken hoe lang een dakvlak is, van de goot tot de nok.`
        : `Een schuur heeft een zadeldak. Elk dakvlak maakt een hoek van ${gr(a)} met de horizontale lijn. Horizontaal gemeten ligt de nok ${d(w)} meter van de goot. Bereken hoeveel meter de nok boven de goot ligt.`,
      pre: lang ? 'lengte dakvlak =' : 'hoogte =',
      schets: 'In de schets is G de goot, N de nok en M het punt recht onder N, even hoog als G.',
    };
  },
  () => {
    const a0 = ri(27, 35),
      h = ri(45, 80) / 10,
      l = rd(h / GON.sin(a0), 1);
    return {
      L: 'BVT',
      R: 'V',
      H: 'B',
      stand: pick([0, 4]),
      a: null,
      bekend: [
        ['over', h],
        ['schuin', l],
      ],
      zoek: 'hoek',
      n: 1,
      zin: `Een roltrap in een station brengt je ${d(h)} meter omhoog. Van begin tot eind is de roltrap ${d(l)} meter lang. Bereken de hoek die de roltrap maakt met de vloer.`,
      schets:
        'In de schets is B het begin van de roltrap beneden, T het eind boven en V het punt recht onder T, even hoog als B. De hoek die je zoekt is ∠B.',
    };
  },
  () => {
    const a0 = ri(48, 68),
      l = ri(15, 40),
      x = Math.round(l * GON.cos(a0));
    return {
      L: 'AMP',
      R: 'M',
      H: 'A',
      stand: pick([0, 4]),
      a: null,
      bekend: [
        ['aan', x],
        ['schuin', l],
      ],
      zoek: 'hoek',
      n: 1,
      zin: `Een mast met een windmeter wordt overeind gehouden door spandraden. Een spandraad loopt van een punt op de mast naar een anker in de grond. De draad is ${l} meter lang, en het anker zit ${x} meter van de voet van de mast. Bereken de hoek tussen de draad en de grond.`,
      schets:
        'In de schets is A het anker, M de voet van de mast en P het punt waar de draad aan de mast vastzit. De hoek die je zoekt is ∠A.',
    };
  },
  () => {
    const a = ri(20, 50),
      l = ri(18, 26) / 10;
    return {
      L: 'OPZ',
      R: 'P',
      H: 'O',
      // De rechte hoek bij P ligt onder O: een kwartslag gedraaid.
      stand: pick([1, 7]),
      a,
      bekend: [['schuin', l]],
      zoek: 'over',
      n: 2,
      zin: `De kettingen van een schommel zijn ${d(l)} meter lang. Op het verste punt maken de kettingen een hoek van ${gr(a)} met de verticale lijn. Bereken hoeveel meter het zitje dan horizontaal opzij is, vergeleken met de stand in rust.`,
      pre: 'opzij =',
      schets:
        'In de schets is O het ophangpunt van de kettingen, Z het zitje en P het punt recht onder O, even hoog als Z.',
    };
  },
  () => {
    const soort = pick(['sin', 'tan', 'hoek']),
      a = soort === 'hoek' ? null : soort === 'sin' ? ri(20, 40) : ri(15, 35),
      l = pick([1.65, 1.7, 1.72, 1.76, 1.8, 1.82]),
      x = ri(120, 160) / 100,
      h = ri(30, 80) / 100,
      begin =
        'Op een plat dak ligt een zonnepaneel schuin op een steun. De voorkant van het paneel ligt op het dak.';
    return {
      L: 'VSA',
      R: 'S',
      H: 'V',
      stand: pick([0, 4]),
      a,
      bekend:
        soort === 'sin'
          ? [['schuin', l]]
          : soort === 'tan'
            ? [['aan', x]]
            : [
                ['over', h],
                ['aan', x],
              ],
      zoek: soort === 'hoek' ? 'hoek' : 'over',
      n: soort === 'hoek' ? 1 : 2,
      zin:
        soort === 'sin'
          ? `${begin} Het paneel is ${d(l)} meter lang en maakt een hoek van ${gr(a)} met het dak. Bereken hoe hoog de steun onder de achterkant is.`
          : soort === 'tan'
            ? `${begin} Het paneel maakt een hoek van ${gr(a)} met het dak, en horizontaal gemeten is het ${d(x)} meter diep. Bereken hoe hoog de steun onder de achterkant is.`
            : `${begin} De steun onder de achterkant is ${d(h)} meter hoog, en horizontaal gemeten is het paneel ${d(x)} meter diep. Bereken de hoek die het paneel maakt met het dak.`,
      pre: 'hoogte steun =',
      schets: `In de schets is V de voorkant van het paneel, A de achterkant en S het punt op het dak recht onder A.${soort === 'hoek' ? ' De hoek die je zoekt is ∠V.' : ''}`,
    };
  },
];
function s319situatie() {
  const s = pick(SITUATIES)(),
    { L, R, H: P } = s,
    X = [...L].find((k) => k !== R && k !== P),
    z = (p, q) => (L.indexOf(p) < L.indexOf(q) ? p + q : q + p),
    naam = { over: z(X, R), aan: z(P, R), schuin: z(P, X) },
    bekend = Object.fromEntries(s.bekend),
    hoek = `∠${P}`,
    labels = Object.fromEntries(s.bekend.map(([r, w]) => [naam[r], `${d(w)} m`]));
  let a, fs, steps, traps, v, maten;
  if (s.zoek === 'hoek') {
    const [[r1], [r2]] = s.bekend,
      f = welke(r1, r2),
      [tr, nr] = VERH[f],
      h = INV[f](bekend[tr] / bekend[nr]);
    a = h;
    maten = { [naam[r1]]: bekend[r1], [naam[r2]]: bekend[r2] };
    fs = [AF(`${hoek} =`, h, 1, '°')];
    steps = [
      ...aanpak(
        hoek,
        [
          [naam[tr], tr],
          [naam[nr], nr],
        ],
        [],
        f,
      ),
      hoekStap(f, hoek, naam[tr], naam[nr], d(bekend[tr]), d(bekend[nr]), h),
    ];
    traps = hoekTraps(0, fs[0], f, bekend[tr], bekend[nr], hoek);
    v = () => near(hoekUit(bekend), h, 1e-9);
  } else {
    const [[rk, k]] = s.bekend,
      rx = s.zoek,
      f = welke(rk, rx),
      [tr, nr] = VERH[f],
      boven = rx === tr,
      x = boven ? k * GON[f](s.a) : k / GON[f](s.a);
    a = s.a;
    maten = { [naam[rk]]: k };
    fs = [AF(s.pre, x, s.n, 'meter')];
    steps = [
      ...aanpak(hoek, [[naam[rk], rk]], [[naam[rx], rx]], f),
      ...zijdeStappen({
        f,
        hoek,
        a,
        teller: naam[tr],
        noemer: naam[nr],
        zoek: naam[rx],
        k: d(k),
        boven,
        x,
        eenheid: 'meter',
        n: s.n,
      }),
    ];
    traps = zijdeTraps(0, fs[0], { f, boven, k, a, zoek: naam[rx], kTekst: d(k) });
    v = () => near(hoekUit({ [rk]: k, [rx]: x }), a, 1e-9);
  }
  return {
    q: T(`${s.zin} ${s.schets}${needRound(fs)}`),
    fig: goniTri({
      L,
      recht: R,
      maten,
      ...(s.zoek === 'hoek' ? {} : { hoeken: { [P]: a } }),
      stand: s.stand,
      labels,
      boog: { at: P, t: s.zoek === 'hoek' ? '' : gr(a) },
    }),
    fields: fs,
    hint: TS(
      `Wat ken je en wat zoek je, ten opzichte van ${hoek}: de overstaande rechthoekszijde, de aanliggende rechthoekszijde of de schuine zijde? Kies dan met SOS CAS TOA.`,
    ),
    steps,
    traps,
    v,
  };
}

export default {
  slug: 'goniometrische-verhoudingen',
  title: 'Goniometrische verhoudingen',
  intro:
    'In een rechthoekige driehoek kies je tussen sinus, cosinus en tangens met SOS CAS TOA. Hier leer je die keuze maken, een hoek of zijde berekenen, twee driehoeken achter elkaar doorrekenen en een hulplijn tekenen in een driehoek zonder rechte hoek.',
  description:
    'Goniometrische verhoudingen oefenen: sin, cos of tan kiezen met SOS CAS TOA, hoeken en zijden berekenen en hulplijnen. Havo 3, gratis met uitwerkingen.',
  videos: {},
  // De toetsen sin, cos en tan met 2nd voor de inverse, en ANS (#359): de leerling kiest zelf.
  rek: 'goni',
  skills: [
    [312, 'Kiezen tussen sin, cos en tan', s312kiezen],
    [313, 'Een hoek berekenen met sin, cos of tan', s313hoek],
    [314, 'Een zijde berekenen met sin, cos of tan', s314zijde],
    [315, 'Twee driehoeken achter elkaar', s315tweeDriehoeken],
    [316, 'Hoeken in een gelijkbenige driehoek', s316gelijkbenig],
    [317, 'Een hulplijn in een driehoek', s317hulplijn],
    [318, 'Een hoek berekenen met een hoogtelijn', s318hoogtelijn],
    [319, 'Sin, cos of tan in een situatie', s319situatie],
  ],
  learn: [
    {
      t: 'Sinus, cosinus en tangens',
      p: [
        'In een rechthoekige driehoek horen bij een scherpe hoek drie {{=goniometrische-verhouding|goniometrische verhoudingen}}: de {{sinus|sinus}}, de {{cosinus|cosinus}} en de {{tangens|tangens}}. Elke verhouding gebruikt twee van de drie zijden: de overstaande rechthoekszijde, de aanliggende rechthoekszijde en de schuine zijde.',
        'sin(∠A) = {overstaand/schuin}, cos(∠A) = {aanliggend/schuin} en tan(∠A) = {overstaand/aanliggend}',
        TS(
          'Dat onthoud je met SOS CAS TOA: Sinus is Overstaand gedeeld door Schuin, Cosinus is Aanliggend gedeeld door Schuin en Tangens is Overstaand gedeeld door Aanliggend.',
        ),
      ],
      ex: {
        q:
          T(
            'In △ABC is ∠C = 90°. Je kent AB en BC, en je wilt ∠A berekenen. Welke verhouding gebruik je?',
          ) +
          goniTri({
            L: 'ABC',
            maten: { AC: 8, BC: 5 },
            labels: { AB: 'schuin', BC: 'overstaand' },
            boog: { at: 'A', t: '' },
          }),
        steps: [
          'BC ligt tegenover ∠A: Overstaand.',
          'AB ligt tegenover de rechte hoek: Schuin.',
          H(TS('Overstaand en Schuin: SOS CAS TOA, dus gebruik sin(∠A).')),
        ],
      },
      watch:
        'Kijk eerst of de schuine zijde meedoet. Doet die niet mee, dan gebruik je tan. Doet die wel mee, dan kies je tussen sin en cos.',
    },
    {
      t: 'Een hoek berekenen',
      p: [
        'Ken je twee zijden, dan bereken je een scherpe hoek met de inverse: sin⁻¹, cos⁻¹ of tan⁻¹. Op de Rekenhulp vind je die met de toets 2nd. Een hoek rond je af op één decimaal.',
      ],
      ex: {
        q: T('In △PQR is ∠Q = 90°, PR = 13 cm en PQ = 5 cm. Bereken ∠P.'),
        steps: [
          'Je kent PQ (Aanliggend) en PR (Schuin) van ∠P.',
          H(TS('SOS CAS TOA, dus gebruik cos(∠P).')),
          'cos(∠P) = {PQ/PR} = {5/13} geeft ∠P = cos⁻¹({5/13}) ≈ 67,4°',
        ],
      },
      watch: 'Zoek je een hoek, gebruik dan sin⁻¹, cos⁻¹ of tan⁻¹, en niet sin, cos of tan.',
    },
    {
      t: 'Een zijde berekenen',
      p: [
        'Ken je een hoek en een zijde, dan kies je de verhouding met de zijde die je kent en de zijde die je zoekt. Schrijf de verhouding met letters en zet die in een verhoudingstabel, met sin, cos of tan van de hoek boven 1.',
        'Staat de zijde die je zoekt boven in de breuk, dan vermenigvuldig je. Staat ze onder in de breuk, dan deel je.',
      ],
      ex: {
        q: T('In △KLM is ∠M = 90°, ∠K = 28° en KL = 9 cm. Bereken LM.'),
        steps: [
          'Je kent ∠K en KL (Schuin), en je zoekt LM (Overstaand).',
          H(TS('SOS CAS TOA, dus gebruik sin(∠K).')),
          H(T('sin(∠K) = {LM/KL} geeft ') + vt(['sin(28°)', 'LM'], ['1', '9'])),
          'LM = 9 sin(28°) ≈ 4,2 cm',
        ],
      },
      ex2: {
        q: T('In △KLM is ∠M = 90°, ∠K = 28° en KM = 9 cm. Bereken KL.'),
        steps: [
          'Je kent ∠K en KM (Aanliggend), en je zoekt KL (Schuin).',
          H(TS('SOS CAS TOA, dus gebruik cos(∠K).')),
          H(T('cos(∠K) = {KM/KL} geeft ') + vt(['cos(28°)', '9'], ['1', 'KL'])),
          'KL = {9/cos(28°)} ≈ 10,2 cm',
        ],
      },
      watch:
        'Rond een tussenwaarde niet af als je er nog mee verder rekent. Gebruik ANS op de Rekenhulp.',
    },
    {
      t: 'Een hulplijn in een gelijkbenige driehoek',
      p: [
        'In een driehoek zonder rechte hoek kun je niet meteen met sin, cos of tan rekenen. Teken dan een {{=hulplijn|hulplijn}}: een {{=loodlijn|loodlijn}} uit een hoekpunt op de zijde tegenover dat hoekpunt. Zo maak je rechthoekige driehoeken.',
        'In een gelijkbenige driehoek halveert de loodlijn uit de top de basis. De twee {{=basishoeken|basishoeken}} zijn gelijk, en de {{=tophoek|tophoek}} vind je met de hoekensom: de hoeken van een driehoek zijn samen 180°. Schrijf bij elke hoek die je zo vindt de reden erbij.',
      ],
      ex: {
        q:
          T(
            'In △ABC is AC = BC = 7 cm en AB = 8 cm. CD is de loodlijn uit C op AB. Bereken ∠A en ∠C.',
          ) +
          gelijkbenigFig({
            L: 'ABC',
            basis: 8,
            been: 7,
            labels: { AB: '8 cm', AC: '7 cm' },
            maatBasis: true,
            boog: [
              { at: 'A', t: '' },
              { at: 'C', t: '' },
            ],
          }),
        steps: [
          'AD = {1/2} * 8 = 4 cm',
          'In △ADC: Je kent AD (Aanliggend) en AC (Schuin) van ∠A.',
          H(TS('SOS CAS TOA, dus gebruik cos(∠A).')),
          'cos(∠A) = {AD/AC} = {4/7} geeft ∠A = cos⁻¹({4/7}) ≈ 55,2°',
          '∠B = ∠A ≈ 55,2° (basishoeken)',
          '∠C = 180° - 2 * 55,15...° ≈ 69,7° (hoekensom driehoek)',
        ],
      },
      watch:
        'Gebruik de halve basis: de loodlijn uit de top deelt de basis in twee gelijke stukken.',
    },
    {
      t: 'Een hulplijn bij een stompe hoek',
      p: [
        'Is ∠A stomp, dan ligt het voetpunt van de {{hoogtelijn|hoogtelijn}} buiten de driehoek, op het verlengde van een zijde. In de rechthoekige driehoek die je dan krijgt, gebruik je de hoek naast ∠A: 180° − ∠A. Samen vormen die twee hoeken een {{=gestrekte-hoek|gestrekte hoek}}.',
      ],
      ex: {
        q: T(
          'In △ABC is ∠A = 120° en AC = 6 cm. CD is de hoogtelijn uit C op het verlengde van BA. Bereken CD.',
        ),
        steps: [
          '∠CAD = 180° - 120° = 60° (gestrekte hoek)',
          'In △ADC: Je kent ∠CAD en AC (Schuin), en je zoekt CD (Overstaand).',
          H(TS('SOS CAS TOA, dus gebruik sin(∠CAD).')),
          H(T('sin(∠CAD) = {CD/AC} geeft ') + vt(['sin(60°)', 'CD'], ['1', '6'])),
          'CD = 6 sin(60°) ≈ 5,2 cm',
        ],
      },
      watch: 'Bij een stompe hoek ligt D buiten de driehoek. Tel dan op: DB = DA + AB.',
    },
  ],
};
