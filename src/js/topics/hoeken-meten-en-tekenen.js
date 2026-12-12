// Onderwerp: Hoeken meten en tekenen (#399). Een hoek meten met de geodriehoek, nagaan of een meting kan kloppen, de
// hoeken van een driehoek meten, en een hoek, een driehoek of een deel van een hoek tekenen. Vraaggeneratoren staan
// bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
import { driehoekFig, losseHoek, meetHoek } from '../hoekfiguren.js';
import { attr } from '../figures.js';
import { ri, pick, coin, until } from '../math.js';
import { F, H } from './shared.js';
import { T } from '../typeset.js';
import { SOORTEN, tekenAf, tekenFig } from '../tekenvragen.js';

const S = SOORTEN.hoektekenen;
// Letters voor een hoek: het hoekpunt eerst, dan de punten op de benen. 'ABC' is hoek BAC.
const HOEK_LETTERS = ['ABC', 'PQR', 'KLM', 'DEF', 'STU', 'GHJ'];
// Letters voor een driehoek.
const DRIEHOEK_LETTERS = ['KLM', 'PQR', 'ABC', 'DEF', 'STU', 'GHJ'];
const NAMEN = ['Noor', 'Sem', 'Lieke', 'Bram', 'Fenna', 'Yara', 'Milan', 'Jesse'];

const rad = (g) => (g * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
// Voor de controle: de hoek tussen twee richtingen (in graden), met het inproduct.
const hoekTussen = (g1, g2) =>
  deg(Math.acos(Math.cos(rad(g1)) * Math.cos(rad(g2)) + Math.sin(rad(g1)) * Math.sin(rad(g2))));
const scherp = (g) => g < 90;
const soortZin = (g) => (scherp(g) ? 'scherp: kleiner dan 90°' : 'stomp: groter dan 90°');
// Een hoek om te meten: een heel getal, niet zo dicht bij 90° dat je scherp en stomp moeilijk ziet.
const meetGraden = () =>
  until(
    () => ri(12, 168),
    (g) => Math.abs(g - 90) > 5,
  );
const meetStand = () => 15 * ri(0, 23);
// Een hoek in woorden voor een schermlezer: ∠BAC heet daar hoek BAC.
const woord = (naam) => naam.replace('∠', 'hoek ');

// Valkuil bij een tekening: de hoek zit er net naast. Een goede tekening zit er hoogstens 1 graad naast.
function nietPrecies(t, namen) {
  const welke = (v) =>
    S.lees(t, v[0]).findIndex(
      (x, k) => x != null && Math.abs(x - t.g[k]) > 1 && Math.abs(x - t.g[k]) <= 4,
    );
  return {
    id: 'net-niet-precies',
    f: (v) => welke(v) >= 0,
    melding: (v) => {
      const k = welke(v);
      return `Bijna: ${namen[k]} is bij jou ${S.lees(t, v[0])[k]}°. Stel de stip precies bij met − en +, of tik in de vergrote gradenboog.`;
    },
  };
}
// Is de getekende hoek k (ongeveer) w graden? Voor een valkuil.
const getekendBij = (t, v, k, w) => {
  const x = S.lees(t, v[0])[k];
  return x != null && Math.abs(x - w) <= 1;
};

// De stappen om een hoek te tekenen bij hoekpunt P, met het eerste been P-Q en de stip bij g graden.
const tekenStappen = (P, Q, g, R) => [
  `Leg het 0-punt van de geodriehoek op ${P} en de lange zijde langs ${P}${Q}.`,
  `Een hoek van ${g}° is ${soortZin(g)}. Zet de stip bij ${g}, ${scherp(g) ? `tussen ${P}${Q} en de streep van 90` : `voorbij de streep van 90`}.`,
  `Teken het been vanuit ${P} door de stip${R ? ` en zet ${R} erbij` : ''}.`,
];

// ---------------------------------------------------------------------------------------------
// 375: een hoek meten met de geodriehoek.

function s375meten() {
  const [A, B, C] = pick(HOEK_LETTERS),
    g = meetGraden(),
    stand = meetStand(),
    draai = pick([1, -1]),
    metPunten = coin(),
    naam = metPunten ? `∠${B}${A}${C}` : `∠${A}`,
    eerste = metPunten ? `been ${A}${B}` : 'het eerste been',
    fields = [{ ...F(`${naam} =`, g, '°'), label: `${woord(naam)} in graden` }];
  return {
    q: T(
      `Meet ${naam} met de geodriehoek. Onder de figuur zie je het stuk van de gradenboog bij het andere been vergroot.`,
    ),
    fig: meetHoek({ graden: g, stand, draai, naam: A, punten: metPunten ? [B, C] : undefined }),
    fields,
    rek: false,
    hint: T(
      `Bij het andere been staan twee getallen, samen 180. Is ${naam} scherp of stomp? Kies het getal dat daarbij past.`,
    ),
    steps: [
      `Het 0-punt ligt op ${A} en de lange zijde langs ${eerste}.`,
      `Het andere been gaat door de gradenboog bij ${Math.min(g, 180 - g)} en ${Math.max(g, 180 - g)}. Die getallen zijn samen 180.`,
      `${naam} is ${soortZin(g)}. Dus ${naam} = ${g}°.`,
      H(
        losseHoek({
          graden: g,
          stand,
          draai,
          naam: A,
          punten: metPunten ? [B, C] : undefined,
          t: `${g}°`,
        }),
      ),
    ],
    traps: [
      {
        id: 'verkeerde-schaal',
        f: (v) => v[0] === 180 - g,
        m: `Je las de verkeerde rij getallen af. ${naam} is ${soortZin(g)}. Kies het getal dat daarbij past.`,
      },
      {
        id: 'net-ernaast',
        f: (v) => v[0] !== g && Math.abs(v[0] - g) <= 2,
        m: 'Bijna. Kijk in de vergrote gradenboog precies bij welk streepje het andere been staat.',
      },
    ],
    // Reken de hoek uit met het inproduct van de richtingen van de benen.
    v: () => Math.round(hoekTussen(stand, stand + draai * g)) === fields[0].a,
  };
}

// ---------------------------------------------------------------------------------------------
// 376: de drie hoeken van een driehoek meten.

// Figuren onder elkaar in één figuur, met één beschrijving: zo past het op een telefoon.
function onderElkaar(figs, label) {
  const delen = [];
  let y = 0,
    W = 0;
  for (const f of figs) {
    const [, w, h] = f.match(/width="(\d+)" height="(\d+)"/).map(Number),
      vb = f.match(/viewBox="([^"]*)"/)[1];
    delen.push({ f, w, h, y, vb });
    y += h + 14;
    W = Math.max(W, w);
  }
  const Ht = y - 14;
  return `<svg class="fig" role="img" aria-label="${attr(label)}" width="${W}" height="${Ht}" viewBox="0 0 ${W} ${Ht}">${delen
    .map(
      (d) =>
        `<svg x="${(W - d.w) / 2}" y="${d.y}" width="${d.w}" height="${d.h}" viewBox="${d.vb}">${d.f.slice(d.f.indexOf('>') + 1, -6)}</svg>`,
    )
    .join('')}</svg>`;
}
// De beschrijving van een figuur, zonder de opmaak die attr erin zette.
const labelVan = (svg) =>
  svg
    .match(/aria-label="([^"]*)"/)[1]
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

function s376driehoekMeten() {
  const [K, L, M] = pick(DRIEHOEK_LETTERS),
    [a, b] = until(
      () => [ri(25, 115), ri(25, 115)],
      ([a, b]) => 180 - a - b >= 25 && [a, b, 180 - a - b].every((x) => Math.abs(x - 90) > 5),
    ),
    c = 180 - a - b,
    hoeken = [a, b, c],
    namen = [K, L, M],
    draai = pick([0, 0, 10, 20, -10, -20]),
    // De geodriehoek bij elk hoekpunt, met de lange zijde langs een zijde van de driehoek. M ligt boven KL. Bij K en L
    // staat de hoek zoals in de driehoek. De hoek bij M is gedraaid tot ML (bijna) horizontaal ligt, net als KL: een
    // steil been maakt de figuur hoog en de geodriehoek klein.
    meet = [
      meetHoek({ graden: a, stand: draai, draai: 1, naam: K, punten: [L, M], maxH: 180 }),
      meetHoek({ graden: b, stand: draai + 180, draai: -1, naam: L, punten: [K, M], maxH: 180 }),
      meetHoek({ graden: c, stand: draai + 180, draai: -1, naam: M, punten: [L, K], maxH: 180 }),
    ],
    tri = driehoekFig({ L: `${K}${L}${M}`, hoeken: [a, b], draai, w: 220, maxH: 120 }),
    fig = onderElkaar(
      [tri, ...meet],
      [
        `Driehoek ${K}${L}${M}. Daaronder staat elke hoek apart, met een geodriehoek erop.`,
        ...meet.map((f, i) => `Bij ${namen[i]}: ${labelVan(f)}`),
      ].join(' '),
    ),
    fields = namen.map((n, i) => ({
      ...F(`∠${n} =`, hoeken[i], '°'),
      label: `hoek ${n} in graden`,
      br: i > 0,
    }));
  const schaal = (v) => hoeken.findIndex((g, i) => v[i] === 180 - g);
  return {
    q: T(
      `Meet de drie hoeken van △${K}${L}${M}. Onder de driehoek staat elke hoek apart, met de geodriehoek erop.`,
    ),
    fig,
    fields,
    rek: false,
    hint: T(
      'Kies bij elke hoek het getal dat past: is de hoek scherp of stomp? Tel de drie hoeken op als controle. Heb je goed gemeten, dan zijn ze samen 180°.',
    ),
    steps: [
      ...namen.map(
        (n, i) =>
          `Bij ${n} gaat het andere been door ${Math.min(hoeken[i], 180 - hoeken[i])} en ${Math.max(hoeken[i], 180 - hoeken[i])}. ∠${n} is ${soortZin(hoeken[i])}. Dus ∠${n} = ${hoeken[i]}°.`,
      ),
      `Controle: ${a} + ${b} + ${c} = 180. Dat klopt, want de hoeken van een driehoek zijn samen 180°.`,
    ],
    traps: [
      {
        id: 'verkeerde-schaal',
        f: (v) => schaal(v) >= 0,
        melding: (v) => {
          const n = namen[schaal(v.map(Number))];
          return `Bij ∠${n} las je de verkeerde rij getallen af. Is ∠${n} scherp of stomp? Kies het getal dat daarbij past.`;
        },
      },
      {
        id: 'hoekensom-klopt-niet',
        f: (v) => v.length === 3 && v.every(Number.isFinite) && v[0] + v[1] + v[2] !== 180,
        m: 'Tel je hoeken op: dat is geen 180°. De hoeken van een driehoek zijn samen 180°, dus een van je metingen klopt niet.',
      },
    ],
    // Reken de hoeken uit de hoekpunten van de driehoek, met het inproduct van de zijden.
    v: () => {
      const P = {
          [K]: [0, 0],
          [L]: [1, 0],
          [M]: [
            (Math.sin(rad(b)) / Math.sin(rad(a + b))) * Math.cos(rad(a)),
            (Math.sin(rad(b)) / Math.sin(rad(a + b))) * Math.sin(rad(a)),
          ],
        },
        hoek = (p, q, r) => {
          const u = [P[q][0] - P[p][0], P[q][1] - P[p][1]],
            w = [P[r][0] - P[p][0], P[r][1] - P[p][1]];
          return deg(Math.acos((u[0] * w[0] + u[1] * w[1]) / Math.hypot(...u) / Math.hypot(...w)));
        };
      return (
        Math.round(hoek(K, L, M)) === fields[0].a &&
        Math.round(hoek(L, K, M)) === fields[1].a &&
        Math.round(hoek(M, K, L)) === fields[2].a
      );
    },
  };
}

// ---------------------------------------------------------------------------------------------
// 377: kan deze meting kloppen?

function s377kloppen() {
  const wie = pick(NAMEN),
    [A, B, C] = pick(HOEK_LETTERS),
    g = meetGraden(),
    klopt = ri(1, 5) <= 2,
    gelezen = klopt ? g : 180 - g,
    metFig = coin(),
    stand = meetStand(),
    draai = pick([1, -1]),
    naam = metFig ? `∠${B}${A}${C}` : `∠${A}`,
    paar = [Math.min(g, 180 - g), Math.max(g, 180 - g)],
    fields = [
      {
        sel: ['ja', 'nee'],
        a: klopt ? 'ja' : 'nee',
        pre: 'Kan dat kloppen?',
        label: 'Kan de meting kloppen?',
      },
      { ...F(`${naam} =`, g, '°'), label: `${woord(naam)} in graden`, br: true },
    ];
  const soort = scherp(g) ? 'scherpe' : 'stompe';
  return {
    q: T(
      metFig
        ? `${wie} meet ${naam} met de geodriehoek en schrijft op: ${naam} = ${gelezen}°. Kan dat kloppen? Hoe groot is ${naam}?`
        : `${wie} meet ${naam} met de geodriehoek. ${naam} is een ${soort} hoek. Bij het andere been staan de getallen ${paar[0]} en ${paar[1]}. ${wie} schrijft op: ${naam} = ${gelezen}°. Kan dat kloppen? Hoe groot is ${naam}?`,
    ),
    ...(metFig ? { fig: meetHoek({ graden: g, stand, draai, naam: A, punten: [B, C] }) } : {}),
    fields,
    rek: false,
    hint: T(
      `Is ${naam} scherp of stomp? Past ${gelezen}° daarbij? Bij het been staan twee getallen, die samen 180 zijn.`,
    ),
    steps: [
      metFig
        ? `In de figuur zie je dat ${naam} ${scherp(g) ? 'scherp' : 'stomp'} is: ${scherp(g) ? 'kleiner' : 'groter'} dan 90°.`
        : `${naam} is een ${soort} hoek, dus ${scherp(g) ? 'kleiner' : 'groter'} dan 90°.`,
      `${gelezen}° is ${scherp(gelezen) ? 'kleiner' : 'groter'} dan 90°. ${klopt ? 'Dat past erbij, dus de meting kan kloppen.' : 'Dat past er niet bij, dus de meting kan niet kloppen.'}`,
      ...(klopt
        ? [`Dus ${naam} = ${g}°.`]
        : [
            `${wie} las de verkeerde rij getallen af. Bij het been staan ${gelezen} en 180 - ${gelezen} = ${g}.`,
            `Dus ${naam} = ${g}°.`,
          ]),
    ],
    traps: [
      klopt
        ? {
            id: 'goede-meting-afgekeurd',
            f: (v) => v[0] === 'nee',
            m: `${naam} is ${scherp(g) ? 'scherp' : 'stomp'}, en ${gelezen}° is ook ${scherp(g) ? 'kleiner' : 'groter'} dan 90°. Dat past bij elkaar.`,
          }
        : {
            id: 'scherp-en-stomp-niet-vergeleken',
            f: (v) => v[0] === 'ja',
            m: `${gelezen}° is ${scherp(gelezen) ? 'kleiner' : 'groter'} dan 90°, maar ${naam} is ${scherp(g) ? 'scherp' : 'stomp'}. Dat past niet bij elkaar.`,
          },
      {
        id: 'verkeerde-schaal',
        f: (v) => v[1] === 180 - g,
        m: `Dat is het getal op de andere rij. ${naam} is ${soortZin(g)}. Kies het getal dat daarbij past.`,
      },
    ],
    // Met de figuur: de hoek uit de richtingen van de benen. Zonder: het getal van het paar dat bij de soort past.
    v: () => {
      const echt = metFig
        ? Math.round(hoekTussen(stand, stand + draai * g))
        : paar.find((x) => (soort === 'scherpe' ? x < 90 : x > 90));
      return fields[1].a === echt && fields[0].a === (gelezen < 90 === echt < 90 ? 'ja' : 'nee');
    },
  };
}

// ---------------------------------------------------------------------------------------------
// 378: een hoek tekenen.

const TEKEN_STANDEN = [0, 0, 0, 15, 30, 180, 195, 330, 345];

function s378hoekTekenen() {
  const [A, B, C] = pick(HOEK_LETTERS),
    g = until(
      () => ri(15, 165),
      (g) => Math.abs(g - 90) > 4,
    ),
    t = {
      soort: 'hoektekenen',
      L: `${A}${B}${C}`,
      g: [g],
      stand: pick(TEKEN_STANDEN),
      draai: pick([1, -1]),
    },
    a = String(g),
    naam = `∠${B}${A}${C}`;
  return {
    q: T(`Teken met de geodriehoek ${naam} = ${g}°. Het been ${A}${B} staat er al.`),
    fig: tekenFig(t),
    teken: t,
    fields: [{ teken: true, a, label: 'Je tekening' }],
    rek: false,
    hint: T(
      `Een hoek van ${g}° is ${scherp(g) ? 'scherp' : 'stomp'}. Op de gradenboog staat ${g} twee keer: één keer op elke rij. Kies de plek ${scherp(g) ? `tussen ${A}${B} en de streep van 90` : 'voorbij de streep van 90'}.`,
    ),
    steps: [...tekenStappen(A, B, g, C), H(tekenAf(t, a, `Met ${woord(naam)} van ${g}°.`))],
    traps: [S.valkuil(t), nietPrecies(t, [naam])],
    // Kijk na met het nakijken van de tekening, en reken na dat de soort klopt met het inproduct van de benen.
    v: () => {
      const st = S.lees(t, a),
        inp =
          Math.cos(rad(t.stand)) * Math.cos(rad(t.stand + t.draai * st[0])) +
          Math.sin(rad(t.stand)) * Math.sin(rad(t.stand + t.draai * st[0]));
      return S.nakijken(t, st).every(Boolean) && inp > 0 === g < 90;
    },
  };
}

// ---------------------------------------------------------------------------------------------
// 379: een driehoek tekenen met een zijde en twee hoeken.

function s379driehoekTekenen() {
  const [K, L, M] = pick(DRIEHOEK_LETTERS),
    [a, b] = until(
      () => [ri(25, 110), ri(25, 110)],
      ([a, b]) => 180 - a - b >= 40 && a !== b,
    ),
    c = 180 - a - b,
    t = {
      soort: 'hoektekenen',
      L: `${K}${L}${M}`,
      g: [a, b],
      stand: pick([0, 0, 0, 15, -15, 30, -30, 180]),
      draai: pick([1, 1, -1]),
    },
    ans = `${a} ${b}`;
  const traps = [S.valkuil(t)];
  if (Math.abs(a - b) > 2)
    traps.push({
      id: 'hoeken-verwisseld',
      f: (v) => getekendBij(t, v, 0, b) && getekendBij(t, v, 1, a),
      m: `Je tekende bij ${K} de hoek van ${L}, en andersom. ∠${K} = ${a}° en ∠${L} = ${b}°.`,
    });
  traps.push(nietPrecies(t, [`∠${K}`, `∠${L}`]));
  return {
    q: T(
      `Teken △${K}${L}${M} met ∠${K} = ${a}° en ∠${L} = ${b}°. Zijde ${K}${L} staat er al. Teken eerst de hoek bij ${K}. Leg daarna de geodriehoek bij ${L}.`,
    ),
    fig: tekenFig(t),
    teken: t,
    fields: [{ teken: true, a: ans, label: 'Je tekening' }],
    rek: false,
    hint: T(
      `Leg bij ${K} het 0-punt op ${K} en de lange zijde langs ${K}${L}. Bij ${L} leg je de lange zijde langs ${L}${K}. Is de hoek scherp of stomp? Daaraan zie je welk getal je kiest.`,
    ),
    steps: [
      `Zijde ${K}${L} staat er al.`,
      ...tekenStappen(K, L, a),
      ...tekenStappen(L, K, b),
      `Het {{snijpunt|snijpunt}} van de twee benen is ${M}.`,
      H(tekenAf(t, ans, `Met ∠${K} = ${a}° en ∠${L} = ${b}°.`)),
      `Meet je daarna ∠${M}, dan vind je ${c}°. Controle: ${a} + ${b} + ${c} = 180.`,
    ],
    traps,
    // Bereken met de sinusregel hoe ver M van K ligt, en daaruit waar L ligt. De hoek bij L, met het inproduct,
    // moet b zijn, en de hoek bij K a.
    v: () => {
      const st = S.lees(t, ans),
        P = S.snijpunt(t, st);
      if (!P || !S.nakijken(t, st).every(Boolean)) return false;
      const km = Math.hypot(...P),
        kl = (km * Math.sin(rad(a + b))) / Math.sin(rad(b)),
        Lp = [kl * Math.cos(rad(t.stand)), kl * Math.sin(rad(t.stand))],
        u = [-Lp[0], -Lp[1]],
        w = [P[0] - Lp[0], P[1] - Lp[1]],
        bijL = deg(Math.acos((u[0] * w[0] + u[1] * w[1]) / Math.hypot(...u) / Math.hypot(...w))),
        bijK = deg(Math.acos((P[0] * Lp[0] + P[1] * Lp[1]) / km / kl));
      return Math.abs(bijL - b) < 1e-6 && Math.abs(bijK - a) < 1e-6;
    },
  };
}

// ---------------------------------------------------------------------------------------------
// 380: een hoek in gelijke delen, of in de verhouding 1 : 2.

const DEEL_WOORD = { 2: 'twee', 3: 'drie', 4: 'vier' };

function s380delen() {
  const [A, B, C] = pick(HOEK_LETTERS),
    D = { ABC: 'D', PQR: 'S', KLM: 'N', DEF: 'G', STU: 'V', GHJ: 'K' }[`${A}${B}${C}`],
    soort = pick([2, 2, 3, 4, '1:2', '2:1']),
    deling = typeof soort === 'number',
    // k is één stukje: bij n gelijke delen is de hoek n * k, bij 1 : 2 en 2 : 1 is hij 3 * k.
    k = until(
      () =>
        soort === 2 ? ri(20, 85) : soort === 3 ? ri(15, 60) : soort === 4 ? ri(12, 45) : ri(15, 60),
      (k) => soort !== '2:1' || Math.abs(2 * k - 90) > 4,
    ),
    g = deling ? soort * k : 3 * k,
    deel = soort === '2:1' ? 2 * k : k,
    t = {
      soort: 'hoektekenen',
      L: `${A}${B}${D}`,
      g: [deel],
      stand: pick(TEKEN_STANDEN),
      draai: pick([1, -1]),
    },
    a = String(deel),
    heel = `∠${B}${A}${C}`,
    naam = `∠${B}${A}${D}`,
    hoekTekst =
      g === 180
        ? `${heel} is een {{gestrekte-hoek|gestrekte hoek}}: ${heel} = 180°.`
        : `${heel} = ${g}°.`,
    verh = soort === '1:2' ? '1 : 2' : '2 : 1';
  // De eerste valkuil die past wint. De hele hoek of het andere deel tekenen kan 180 min het deel zijn (zoals 120 bij
  // 60), daarom komt de verkeerde rij getallen pas daarna.
  const traps = [];
  if (g <= 179)
    traps.push({
      id: 'hele-hoek-getekend',
      f: (v) => getekendBij(t, v, 0, g),
      m: `Je tekende de hele hoek van ${g}°. Reken eerst uit hoe groot ${naam} is.`,
    });
  if (!deling) {
    traps.push({
      id: 'verhouding-omgedraaid',
      f: (v) => getekendBij(t, v, 0, g - deel),
      m: `Dat is ∠${D}${A}${C}. Bij ${naam} : ∠${D}${A}${C} = ${verh} is ${naam} het ${soort === '1:2' ? 'kleinste' : 'grootste'} deel.`,
    });
    traps.push({
      id: 'gedeeld-door-twee',
      f: (v) => getekendBij(t, v, 0, g / 2),
      m: `Bij ${verh} zijn er niet twee maar 1 + 2 = 3 gelijke stukjes. Deel ${g} dus door 3.`,
    });
  }
  traps.push(S.valkuil(t), nietPrecies(t, [naam]));
  return {
    q: T(
      deling
        ? `${hoekTekst} Je verdeelt ${heel} in ${DEEL_WOORD[soort]} gelijke delen. ${naam} is één deel. Reken uit hoe groot ${naam} is, en teken die hoek. Het been ${A}${B} staat er al.`
        : `${hoekTekst} De halve lijn ${A}${D} verdeelt ${heel} in twee delen, met ${naam} : ∠${D}${A}${C} = ${verh}. Reken uit hoe groot ${naam} is, en teken die hoek. Het been ${A}${B} staat er al.`,
    ),
    fig: tekenFig(t),
    teken: t,
    fields: [{ teken: true, a, label: 'Je tekening' }],
    rek: 'simpel',
    hint: T(
      deling
        ? `Deel ${g}° door ${soort}. Teken daarna een hoek van die grootte.`
        : `Bij ${verh} verdeel je de hoek in 1 + 2 = 3 gelijke stukjes. ${naam} is ${soort === '1:2' ? '1 stukje' : '2 stukjes'}.`,
    ),
    steps: [
      ...(deling
        ? [`${naam} = ${g} : ${soort} = ${deel}°.`]
        : [
            `Bij ${verh} verdeel je ${heel} in 1 + 2 = 3 gelijke stukjes. Eén stukje is ${g} : 3 = ${k}°.`,
            soort === '1:2'
              ? `${naam} is 1 stukje, dus ${naam} = ${deel}°.`
              : `${naam} is 2 stukjes, dus ${naam} = 2 * ${k} = ${deel}°.`,
          ]),
      ...tekenStappen(A, B, deel, D),
      H(tekenAf(t, a, `Met ${woord(naam)} van ${deel}°.`)),
    ],
    traps,
    // Reken terug: n delen van deel geven de hele hoek, en bij een verhouding vergelijk je kruislings.
    v: () => {
      const st = S.lees(t, a),
        x = st[0];
      const ok = deling ? x * soort === g : soort === '1:2' ? 2 * x === g - x : x === 2 * (g - x);
      return ok && S.nakijken(t, st).every(Boolean);
    },
  };
}

// ---------------------------------------------------------------------------------------------
// De uitleg.

const VB_MEET = meetHoek({ graden: 146, stand: 10, draai: 1, naam: 'A', punten: ['B', 'C'] });
const VB_HOEK = { soort: 'hoektekenen', L: 'PQR', g: [55], stand: 0, draai: 1 };
const VB_DRIE = { soort: 'hoektekenen', L: 'ABC', g: [47, 74], stand: 0, draai: 1 };

export default {
  slug: 'hoeken-meten-en-tekenen',
  title: 'Hoeken meten en tekenen',
  intro:
    'Met een geodriehoek meet je hoe groot een hoek is, en teken je een hoek van een gegeven grootte. Hier leer je de goede rij getallen kiezen door te kijken of de hoek scherp of stomp is. Ook meet je de hoeken van een driehoek, teken je een driehoek met een zijde en twee hoeken, en verdeel je een hoek in gelijke delen.',
  description:
    'Hoeken meten en tekenen met de geodriehoek: de goede rij getallen kiezen, een driehoek tekenen en een hoek in gelijke delen verdelen. Gratis met uitleg.',
  videos: {},
  skills: [
    [375, 'Een hoek meten', s375meten],
    [376, 'De hoeken van een driehoek meten', s376driehoekMeten],
    [377, 'Kan deze meting kloppen?', s377kloppen],
    [378, 'Een hoek tekenen', s378hoekTekenen],
    [379, 'Een driehoek tekenen', s379driehoekTekenen],
    [380, 'Een hoek in delen tekenen', s380delen],
  ],
  learn: [
    {
      t: 'De geodriehoek',
      p: [
        'Op een geodriehoek staat een halve cirkel met streepjes: de {{=gradenboog|gradenboog}}. Midden op de lange zijde ligt het 0-punt.',
        'Op de gradenboog staan twee rijen getallen. De ene rij begint links met 0 en de andere rechts. Bij elk streepje zijn de twee getallen samen 180.',
        'Op het scherm zie je onder de figuur een stuk van de gradenboog vergroot. Daar lees je precies af bij welk streepje een been staat.',
      ],
    },
    {
      t: 'Een hoek meten',
      p: [
        'Zo meet je een hoek in drie stappen.',
        'Stap 1: leg het 0-punt op het hoekpunt, en de lange zijde precies langs een van de benen.',
        'Stap 2: kijk waar het andere been de gradenboog kruist. Daar staan twee getallen, die samen 180 zijn.',
        'Stap 3: kijk of de hoek scherp of stomp is. Een scherpe hoek is kleiner dan 90°, een stompe hoek groter. Kies het getal dat daarbij past.',
        'Is een been te kort om de gradenboog te halen, verleng het dan eerst. Een hoek wordt daar niet groter of kleiner van.',
      ],
      ex: {
        q: T('Meet ∠BAC.') + VB_MEET,
        steps: [
          'Het 0-punt ligt op A en de lange zijde langs been AB.',
          'Been AC gaat door de gradenboog bij 34 en 146.',
          '∠BAC is stomp, dus groter dan 90°. Dus ∠BAC = 146°.',
        ],
      },
      watch:
        'Lees je de verkeerde rij af, dan vind je 180° min de echte hoek. Controleer daarom altijd of de hoek scherp of stomp is.',
    },
    {
      t: 'Kan het kloppen?',
      p: [
        'Met scherp en stomp controleer je een meting. Is een hoek stomp en heb je minder dan 90° gemeten, dan klopt het niet.',
        'Meestal is dan de verkeerde rij afgelezen. De goede waarde is dan 180 min wat je las.',
      ],
      ex: {
        q: T('∠P is een scherpe hoek. Iemand meet ∠P = 145°. Kan dat?'),
        steps: [
          '145° is groter dan 90°, maar ∠P is scherp. Dat kan niet.',
          'De andere rij geeft 180 - 145 = 35. Dus ∠P = 35°.',
        ],
      },
    },
    {
      t: 'De hoeken van een driehoek meten',
      p: [
        'Bij een driehoek meet je elke hoek apart. Leg de geodriehoek steeds opnieuw aan, met het 0-punt op het hoekpunt dat je meet.',
        'Tel daarna de drie hoeken op. De hoeken van een driehoek zijn samen 180°. Kom je op iets anders uit, meet dan opnieuw.',
      ],
    },
    {
      t: 'Een hoek tekenen',
      p: [
        'Zo teken je een hoek van een gegeven grootte.',
        'Stap 1: teken het hoekpunt en het eerste been.',
        'Stap 2: leg het 0-punt op het hoekpunt en de lange zijde langs het eerste been.',
        'Stap 3: zet een stip bij het goede getal. Is de hoek scherp, dan ligt de stip tussen het eerste been en de streep van 90. Is hij stomp, dan erachter.',
        'Stap 4: haal de geodriehoek weg en teken het tweede been, van het hoekpunt door de stip.',
        'Op het scherm tik je op de gradenboog. Daarna stel je de stip precies bij met − en +, of met een tik in de vergrote gradenboog.',
      ],
      ex: {
        q: T('Teken ∠QPR = 55°. Het been PQ staat er al.'),
        steps: [
          'Leg het 0-punt op P en de lange zijde langs PQ.',
          'Een hoek van 55° is scherp. Zet de stip bij 55, tussen PQ en de streep van 90.',
          'Teken het been vanuit P door de stip en zet R erbij.',
          H(tekenAf(VB_HOEK, '55', 'Met hoek QPR van 55°.')),
        ],
      },
      watch:
        'Bij de stip staan twee getallen. Kies er een die past bij een scherpe of stompe hoek.',
    },
    {
      t: 'Een driehoek tekenen',
      p: [
        'Ken je een zijde en de twee hoeken aan die zijde, dan teken je de driehoek zo.',
        'Stap 1: teken de zijde, bijvoorbeeld AB.',
        'Stap 2: teken bij A de hoek, met de lange zijde van de geodriehoek langs AB.',
        'Stap 3: teken bij B de hoek, met de lange zijde langs BA. Beide hoeken liggen aan dezelfde kant van AB.',
        'Stap 4: het {{snijpunt|snijpunt}} van de twee nieuwe benen is C.',
      ],
      ex: {
        q: T('Teken △ABC met ∠A = 47° en ∠B = 74°. Zijde AB staat er al.'),
        steps: [
          'Teken bij A een hoek van 47° en bij B een hoek van 74°.',
          'Het snijpunt van de benen is C.',
          H(tekenAf(VB_DRIE, '47 74', 'Met hoek A van 47° en hoek B van 74°.')),
          'Meet je ∠C, dan vind je 59°. Controle: 47 + 74 + 59 = 180.',
        ],
      },
    },
    {
      t: 'Een hoek in delen',
      p: [
        'Moet je een hoek in gelijke delen verdelen, reken dan eerst uit hoe groot één deel is. Teken daarna een hoek van die grootte.',
        'Bij een verhouding als 1 : 2 tel je de stukjes op: 1 + 2 = 3. Deel de hoek door 3. Het kleine deel is 1 stukje en het grote deel 2 stukjes.',
      ],
      ex: {
        q: T(
          '∠BAC = 120°. De halve lijn AD verdeelt ∠BAC met ∠BAD : ∠DAC = 1 : 2. Hoe groot is ∠BAD?',
        ),
        steps: ['Er zijn 1 + 2 = 3 stukjes. Eén stukje is 120 : 3 = 40°.', 'Dus ∠BAD = 40°.'],
      },
      watch: 'Bij 1 : 2 deel je niet door 2, maar door 1 + 2 = 3.',
    },
  ],
};
