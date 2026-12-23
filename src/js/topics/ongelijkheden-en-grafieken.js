// Onderwerp: Ongelijkheden en grafieken (#386). De oplossing van een ongelijkheid als interval op de
// getallenlijn, en f(x) > 0, f(x) > g(x) en f(x) > c aflezen bij een parabool, in een rooster of
// in een schets. Alleen < en >, zoals in het boek. Vraaggeneratoren staan bovenaan, de uitleg en de
// lijst met vraagsoorten onderaan.
import { ri, nz, pick, coin, until, near, sg } from '../math.js';
import { F, H, MC, orFields, quad, zelfde, intRoots, fillQuad } from './shared.js';
import { intervalLijn, graph } from '../figures.js';
import {
  SIG,
  mn,
  horner,
  EEN,
  voldoet,
  notatie,
  DELEN,
  opDelen,
  bereik,
  intervalFig,
  vormVan,
  PUNTJES,
  puntjesVeld,
  keuzes,
  notatieVeld,
  vormTraps,
  waar,
  past,
  figuur,
} from '../ongelijkheden.js';
import { T } from '../typeset.js';

// Een lijn invullen, zoals in het boek: g(-3) = 2*-3 + 1 = -5.
function lijnIn(n, [, p, q], x) {
  if (!x || !p) return `${n}(${x}) = ${q}`;
  const s =
    (p === 1 ? `${x}` : p === -1 ? (x < 0 ? `-(${x})` : `-${x}`) : `${p}*${x}`) + (q ? sg(q) : '');
  return `${n}(${x}) = ${s} = ${p * x + q}`;
}

// --- Parabolen en lijnen kiezen ---

// Een parabool die de x-as snijdt in de gehele getallen r < s: k(x − r)(x − s).
function kiesNulpunten() {
  return until(
    () => {
      const k = pick([1, -1, 1, -1, 0.5, -0.5, 2, -2]),
        r = ri(-6, 4),
        s = r + ri(2, 6);
      return { k, r, s, L: [k, -k * (r + s), k * r * s] };
    },
    ({ k, r, s, L }) => {
      const top = (Math.abs(k) * (s - r) ** 2) / 4;
      return (
        s <= 6 &&
        top >= 2 &&
        top <= 8 &&
        past(L, [
          { x: r, y: 0 },
          { x: s, y: 0 },
        ])
      );
    },
  );
}
// Een parabool L en een lijn R = [0, p, q] die elkaar snijden bij de gehele getallen r < s:
// L − R = k(x − r)(x − s). Bij een horizontale lijn y = q is p = 0. heel: alleen gehele getallen in
// de formule van de parabool, voor een vraag waarin je invult.
function kiesSnijpunten({ horizontaal = false, heel = false } = {}) {
  return until(
    () => {
      const k = pick(heel ? [1, -1, 1, -1, 2, -2] : [1, -1, 1, -1, 0.5, -0.5, 2, -2]),
        r = ri(-5, 4),
        s = r + ri(2, 6),
        p = horizontaal ? 0 : pick([-2, -1, 1, 2]),
        q = horizontaal ? nz(-5, 5) : ri(-4, 4);
      return { k, r, s, L: [k, p - k * (r + s), q + k * r * s], R: [0, p, q] };
    },
    ({ k, r, s, L, R }) => {
      const punten = [r, s].map((x) => ({ x, y: horner(R, x) })),
        top = (Math.abs(k) * (s - r) ** 2) / 4;
      return (
        s <= 6 &&
        top >= 1.5 &&
        // Een snijpunt in O valt samen met de letter O.
        punten.every((p) => Math.abs(p.y) <= 7 && (p.x !== 0 || p.y !== 0)) &&
        Math.abs(L[1]) <= 12 &&
        Math.abs(L[2]) <= 16 &&
        past(L, punten)
      );
    },
  );
}
// De namen van de parabool en de lijn. In de vraag heet de eerste altijd f.
const NAMEN = [
  ['f', 'g'],
  ['g', 'f'],
  ['f', 'h'],
  ['h', 'f'],
];

// --- 353 Notatie bij een getallenlijn ---

function s353notatie() {
  const vorm = pick(['links', 'rechts', 'tussen', 'buiten']),
    een = EEN.includes(vorm),
    [a, b] = een
      ? [ri(-6, 6)]
      : until(
          () => {
            const a = ri(-6, 4);
            return [a, a + ri(2, 7)];
          },
          ([, b]) => b <= 7,
        ),
    delen = DELEN[vorm](a, b),
    fig = intervalFig(vorm, a, b);
  const teken = (t, lab, extra = {}) => ({ sel: SIG, a: t, label: lab, ...extra }),
    getal = (x, lab) => ({ ...F('', x), label: lab });
  const fields = {
    links: [teken('<', 'Het teken', { pre: 'x' }), getal(a, 'Het getal')],
    rechts: [teken('>', 'Het teken', { pre: 'x' }), getal(a, 'Het getal')],
    tussen: [
      getal(a, 'Het kleinste getal'),
      teken('<', 'Het eerste teken', { post: 'x' }),
      teken('<', 'Het tweede teken'),
      getal(b, 'Het grootste getal'),
    ],
    buiten: [
      teken('<', 'Het teken bij het linkerstuk', { pre: 'x' }),
      getal(a, 'De grens van het linkerstuk'),
      teken('>', 'Het teken bij het rechterstuk', { pre: '∨ x' }),
      getal(b, 'De grens van het rechterstuk'),
    ],
  }[vorm];
  // Wat de leerling invult, als ongelijkheid: zo rekent v na of de velden bij de figuur passen.
  const klopt = (t, x, g) => (t === '<' ? x < g : x > g),
    uitVelden = (x) => {
      const [p, q, r, s] = fields.map((f) => f.a);
      if (een) return klopt(p, x, q);
      if (vorm === 'tussen') return klopt(q, p, x) && klopt(r, x, s);
      return klopt(p, x, q) || klopt(r, x, s);
    };
  const steps = {
    links: [`De lijn is gekleurd links van ${a}, met een open bolletje bij ${a}.`, `Dus x < ${a}.`],
    rechts: [
      `De lijn is gekleurd rechts van ${a}, met een open bolletje bij ${a}.`,
      `Dus x > ${a}.`,
    ],
    tussen: [
      `De lijn is gekleurd tussen ${a} en ${b}, met open bolletjes bij ${a} en ${b}.`,
      `x is groter dan ${a} en kleiner dan ${b}.`,
      `Dus ${a} < x < ${b}.`,
    ],
    buiten: [
      `De lijn is gekleurd links van ${a} en rechts van ${b}. Dat zijn twee losse stukken.`,
      `Links is x < ${a}, rechts is x > ${b}. Zet ∨ (of) ertussen.`,
      `Dus x < ${a} ∨ x > ${b}.`,
    ],
  }[vorm];
  const traps = een
    ? [
        {
          id: 'verkeerde-kant',
          f: (v) => near(v[1], a) && v[0] !== fields[0].a,
          m: 'Het getal klopt. Kijk welke kant gekleurd is: links van een getal is x kleiner, rechts is x groter.',
        },
      ]
    : vorm === 'tussen'
      ? [
          {
            id: 'grenzen-omgewisseld',
            f: (v) => near(v[0], b) && near(v[3], a),
            m: `Schrijf het kleinste getal links, net als op de getallenlijn: ${mn(a)} < x < ${mn(b)}.`,
          },
          {
            id: 'tekens-tussen',
            f: (v) => near(v[0], a) && near(v[3], b) && (v[1] !== '<' || v[2] !== '<'),
            m: 'De getallen kloppen. Ligt x tussen twee getallen, dan staat x in het midden met twee keer <: kleinste < x < grootste.',
          },
        ]
      : [
          {
            id: 'grenzen-omgewisseld',
            f: (v) => near(v[1], b) && near(v[3], a),
            m: 'Begin met het stuk links op de getallenlijn, bij het kleinste getal.',
          },
          {
            id: 'verkeerde-kant',
            f: (v) => near(v[1], a) && near(v[3], b) && (v[0] !== '<' || v[2] !== '>'),
            m: 'De getallen kloppen. Kijk welke kant gekleurd is: links van een getal is x kleiner, rechts is x groter.',
          },
        ];
  return {
    q: T(
      `Welke {{ongelijkheid|ongelijkheid}} hoort bij de getallenlijn? ${een ? 'Kies het teken en vul het getal in.' : 'Vul de getallen in van klein naar groot.'}`,
    ),
    fig,
    fields,
    compact: true,
    hint: een
      ? 'Een open bolletje is een grens die niet meedoet. Links van een getal is x kleiner, rechts is x groter.'
      : vorm === 'tussen'
        ? 'Eén stuk tussen twee getallen schrijf je met x in het midden.'
        : T('Twee losse stukken schrijf je apart op, met ∨ (of) ertussen.'),
    steps,
    traps,
    rek: 'simpel',
    // Elk half getal op de getallenlijn: voldoet het aan de ingevulde ongelijkheid precies als het
    // op een gekleurd stuk ligt? Een grens zelf voldoet nooit.
    v: () => {
      const [lo, hi] = bereik(een ? [a] : [a, b]);
      for (let x = lo; x <= hi; x += 0.5) if (uitVelden(x) !== opDelen(delen, x)) return false;
      return true;
    },
  };
}

// --- 354 Getallenlijn bij een notatie ---

function s354getallenlijn() {
  const vorm = pick(['links', 'rechts', 'tussen', 'buiten']),
    een = EEN.includes(vorm),
    [a, b] = een
      ? [nz(-4, 4)]
      : until(
          () => {
            const a = ri(-6, 4);
            return [a, a + ri(2, 7)];
          },
          ([, b]) => b <= 7,
        ),
    // Alle keuzes op dezelfde getallenlijn, ook met −a bij één grens.
    xr = bereik(een ? [a, -a] : [a, b]),
    lijn = (vm, p, q, dicht = false) =>
      intervalLijn({ xr, delen: DELEN[vm](p, q), dicht, label: 'Getallenlijn' }),
    ander = { links: 'rechts', rechts: 'links', tussen: 'buiten', buiten: 'tussen' }[vorm],
    goed = lijn(vorm, a, b),
    kant = lijn(ander, a, b),
    dicht = lijn(vorm, a, b, true),
    derde = een ? lijn(vorm, -a) : lijn(vorm === 'tussen' ? 'rechts' : 'links', a);
  return {
    q: T(`Welke getallenlijn hoort bij ${notatie(vorm, a, b)}?`),
    mc: MC([goed, kant, dicht, derde], 0),
    hint: een
      ? 'Links van een getal is x kleiner, rechts is x groter. Doet de grens niet mee, dan is het bolletje open.'
      : T(
          vorm === 'tussen'
            ? 'a < x < b is alles tussen a en b. De grenzen doen niet mee.'
            : 'x < a ∨ x > b zijn twee losse stukken: links van a en rechts van b.',
        ),
    steps: [
      {
        links: `x < ${a} is alles links van ${a}.`,
        rechts: `x > ${a} is alles rechts van ${a}.`,
        tussen: `${a} < x < ${b} is alles tussen ${a} en ${b}.`,
        buiten: `x < ${a} ∨ x > ${b} is alles links van ${a} en alles rechts van ${b}.`,
      }[vorm],
      een
        ? `${a} zelf doet niet mee, dus daar staat een open bolletje.`
        : `${a} en ${b} doen zelf niet mee, dus daar staan open bolletjes.`,
      H(goed),
    ],
    traps: [
      {
        id: 'verkeerde-kant',
        f: (v) => v[0] === kant,
        m: 'Kijk nog eens naar de tekens: links van een getal is x kleiner, rechts is x groter.',
      },
      {
        id: 'dicht-bolletje',
        f: (v) => v[0] === dicht,
        m: 'Bij < en > doet de grens zelf niet mee. Dan is het bolletje open.',
      },
      een
        ? {
            id: 'min-vergeten',
            f: (v) => v[0] === derde,
            m: `Kijk goed naar het getal: de grens is ${mn(a)}.`,
          }
        : {
            id: 'een-deel-vergeten',
            f: (v) => v[0] === derde,
            m:
              vorm === 'tussen'
                ? 'x moet groter zijn dan het eerste getal en ook kleiner dan het tweede.'
                : 'De oplossing bestaat uit twee stukken: zowel links als rechts.',
          },
    ],
    // Op de goede getallenlijn ligt elk half getal op een gekleurd stuk precies als het voldoet.
    v: () => {
      const delen = DELEN[vorm](a, b);
      for (let x = xr[0]; x <= xr[1]; x += 0.5)
        if (opDelen(delen, x) !== voldoet(vorm, a, b, x)) return false;
      return /class="open"/.test(goed) && !/class="dicht"/.test(goed);
    },
  };
}

// --- 355 en 356 f(x) > 0 en f(x) < 0 ---

function nulVraag(rooster) {
  const { k, r, s, L } = kiesNulpunten(),
    n = pick(['f', 'f', 'g', 'h']),
    s0 = pick(SIG),
    vorm = vormVan(k, s0),
    kant = s0 === '>' ? 'boven' : 'onder',
    wat = `${n}(x) ${s0} 0 betekent: de grafiek van ${n} ligt ${kant} de x-as`,
    punten = [
      { x: r, y: 0, label: 'A' },
      { x: s, y: 0, label: 'B' },
    ],
    opts = rooster ? PUNTJES : keuzes(r, s);
  const fig = figuur({
    abc: L,
    naam: n,
    punten,
    rooster,
    stippen: !rooster,
    label: rooster
      ? `De grafiek van ${n} in een rooster`
      : `Schets van de grafiek van ${n}, met de snijpunten A en B met de x-as`,
  });
  const af = rooster
    ? [{ ...orFields([r, s])[0], pre: `${n}(x) = 0 geeft x =` }, orFields([r, s])[1]]
    : [];
  return {
    q: T(
      rooster
        ? `In de figuur staat de grafiek van ${n}. Los op: ${n}(x) ${s0} 0. Lees eerst af waar ${n}(x) = 0 is. Kies daarna de notatie: op de puntjes komen die getallen, van klein naar groot.`
        : `In de figuur staat een schets van de grafiek van ${n}. De grafiek snijdt de x-as in A(${r}, 0) en B(${s}, 0). Los op: ${n}(x) ${s0} 0.`,
    ),
    fig,
    fields: [
      ...af,
      rooster
        ? puntjesVeld(`Dus ${n}(x) ${s0} 0 geeft`, vorm)
        : notatieVeld(`${n}(x) ${s0} 0 geeft`, vorm, opts),
    ],
    compact: true,
    hint: T(
      `Bij ${n}(x) ${s0} 0 zoek je waar de grafiek ${kant} de x-as ligt. ${rooster ? 'Lees eerst af waar de grafiek de x-as snijdt.' : 'De grenzen zijn de snijpunten met de x-as.'}`,
    ),
    steps: [
      `${n}(x) = 0 geeft x = ${r} ∨ x = ${s}`,
      `De grafiek ligt ${kant} de x-as ${waar(vorm, r, s)}.`,
      'Uit de figuur volgt:',
      H(intervalFig(vorm, r, s)),
      `Dus ${n}(x) ${s0} 0 geeft ${notatie(vorm, r, s)}.`,
    ],
    traps: vormTraps(af.length, vorm, opts, wat),
    rek: rooster ? 'simpel' : false,
    // Vul de formule in, links van r, tussen r en s en rechts van s.
    v: () =>
      near(horner(L, r), 0) &&
      near(horner(L, s), 0) &&
      [r - 1.5, (r + s) / 2, s + 1.5].every(
        (x) => (s0 === '>' ? horner(L, x) > 0 : horner(L, x) < 0) === voldoet(vorm, r, s, x),
      ),
  };
}
const s355nulRooster = () => nulVraag(true);
const s356nulSchets = () => nulVraag(false);

// --- 357 en 358 f(x) > g(x) en f(x) < g(x) ---

function lijnVraag(rooster) {
  const { k, r, s, L, R } = kiesSnijpunten(),
    [pn, ln] = pick(NAMEN),
    // f is de functie links in de ongelijkheid. Is f de lijn, dan is f − g = −k(x − r)(x − s).
    [f, g] = pn === 'f' ? [pn, ln] : [ln, pn],
    kf = pn === 'f' ? k : -k,
    s0 = pick(SIG),
    vorm = vormVan(kf, s0),
    kant = s0 === '>' ? 'boven' : 'onder',
    wat = `${f}(x) ${s0} ${g}(x) betekent: de grafiek van ${f} ligt ${kant} de grafiek van ${g}`,
    punten = [r, s].map((x, i) => ({ x, y: horner(R, x), label: 'AB'[i] })),
    opts = rooster ? PUNTJES : keuzes(r, s),
    fv = (x) => horner(pn === 'f' ? L : R, x),
    gv = (x) => horner(pn === 'f' ? R : L, x);
  const fig = figuur({
    abc: L,
    naam: pn,
    lijn: { a: R[1], b: R[2], name: ln },
    punten,
    rooster,
    label: rooster
      ? `De grafieken van ${f} en ${g} in een rooster, met hun snijpunten gemarkeerd`
      : `Schets van de grafieken van ${f} en ${g}, met de snijpunten A en B`,
  });
  // Wie de snijpunten met de x-as afleest, neemt de x-as als grens.
  const nul = rooster ? intRoots(L) : null,
    af = rooster
      ? [{ ...orFields([r, s])[0], pre: `${f}(x) = ${g}(x) geeft x =` }, orFields([r, s])[1]]
      : [];
  return {
    q: T(
      rooster
        ? `In de figuur staan de grafieken van ${f} en ${g}. Los op: ${f}(x) ${s0} ${g}(x). Lees eerst af waar ${f}(x) = ${g}(x) is. Kies daarna de notatie: op de puntjes komen die getallen, van klein naar groot.`
        : `In de figuur staat een schets van de grafieken van ${f} en ${g}. Ze snijden elkaar in A(${r}, ${punten[0].y}) en B(${s}, ${punten[1].y}). Los op: ${f}(x) ${s0} ${g}(x).`,
    ),
    fig,
    fields: [
      ...af,
      rooster
        ? puntjesVeld(`Dus ${f}(x) ${s0} ${g}(x) geeft`, vorm)
        : notatieVeld(`${f}(x) ${s0} ${g}(x) geeft`, vorm, opts),
    ],
    compact: true,
    hint: T(
      `Bij ${f}(x) ${s0} ${g}(x) zoek je waar de grafiek van ${f} ${kant} de grafiek van ${g} ligt. De grenzen zijn de x-coördinaten van de {{snijpunt|snijpunten}}.`,
    ),
    steps: [
      `${f}(x) = ${g}(x) geeft x = ${r} ∨ x = ${s}`,
      `De grafiek van ${f} ligt ${kant} de grafiek van ${g} ${waar(vorm, r, s)}.`,
      'Uit de figuur volgt:',
      H(intervalFig(vorm, r, s)),
      `Dus ${f}(x) ${s0} ${g}(x) geeft ${notatie(vorm, r, s)}.`,
    ],
    traps: [
      ...(nul && !zelfde(nul, [r, s])
        ? [
            {
              id: 'x-as-als-grens',
              f: (v) => zelfde([v[0], v[1]], nul),
              m: `Dat zijn de snijpunten met de x-as. Bij ${f}(x) ${s0} ${g}(x) vergelijk je de twee grafieken met elkaar: kijk waar ze elkaar snijden.`,
            },
          ]
        : []),
      ...vormTraps(af.length, vorm, opts, wat),
    ],
    rek: rooster ? 'simpel' : false,
    // Vul beide formules in, links van r, tussen r en s en rechts van s.
    v: () =>
      [r, s].every((x) => near(fv(x), gv(x))) &&
      [r - 1.5, (r + s) / 2, s + 1.5].every(
        (x) => (s0 === '>' ? fv(x) > gv(x) : fv(x) < gv(x)) === voldoet(vorm, r, s, x),
      ),
  };
}
const s357lijnRooster = () => lijnVraag(true);
const s358lijnSchets = () => lijnVraag(false);

// --- 359 f(x) > c met de hulplijn y = c ---

function s359hulplijn() {
  const rooster = coin(),
    { k, r, s, L, R } = kiesSnijpunten({ horizontaal: true }),
    c = R[2],
    n = pick(['f', 'f', 'g', 'h']),
    s0 = pick(SIG),
    vorm = vormVan(k, s0),
    kant = s0 === '>' ? 'boven' : 'onder',
    wat = `${n}(x) ${s0} ${mn(c)} betekent: de grafiek van ${n} ligt ${kant} de lijn y = ${mn(c)}`,
    punten = [
      { x: r, y: c, label: 'A' },
      { x: s, y: c, label: 'B' },
    ],
    opts = rooster ? PUNTJES : keuzes(r, s);
  const fig = figuur({
    abc: L,
    naam: n,
    lijn: { a: 0, b: c },
    punten,
    rooster,
    label: rooster
      ? `De grafiek van ${n} en de lijn y = ${mn(c)} in een rooster, met hun snijpunten gemarkeerd`
      : `Schets van de grafiek van ${n} en de lijn y = ${mn(c)}, met de snijpunten A en B`,
  });
  const nul = rooster ? intRoots(L) : null,
    af = rooster
      ? [{ ...orFields([r, s])[0], pre: `${n}(x) = ${c} geeft x =` }, orFields([r, s])[1]]
      : [];
  return {
    q: T(
      rooster
        ? `In de figuur staan de grafiek van ${n} en de lijn y = ${c}. Los op: ${n}(x) ${s0} ${c}. Lees eerst af waar ${n}(x) = ${c} is. Kies daarna de notatie: op de puntjes komen die getallen, van klein naar groot.`
        : `In de figuur staat een schets van de grafiek van ${n} en de lijn y = ${c}. Ze snijden elkaar in A(${r}, ${c}) en B(${s}, ${c}). Los op: ${n}(x) ${s0} ${c}.`,
    ),
    fig,
    fields: [
      ...af,
      rooster
        ? puntjesVeld(`Dus ${n}(x) ${s0} ${c} geeft`, vorm)
        : notatieVeld(`${n}(x) ${s0} ${c} geeft`, vorm, opts),
    ],
    compact: true,
    hint: T(
      `Gebruik de lijn y = ${c} als hulplijn. Bij ${n}(x) ${s0} ${c} zoek je waar de grafiek van ${n} ${kant} die lijn ligt.`,
    ),
    steps: [
      `${n}(x) = ${c} geeft x = ${r} ∨ x = ${s}`,
      `De grafiek van ${n} ligt ${kant} de lijn y = ${c} ${waar(vorm, r, s)}.`,
      'Uit de figuur volgt:',
      H(intervalFig(vorm, r, s)),
      `Dus ${n}(x) ${s0} ${c} geeft ${notatie(vorm, r, s)}.`,
    ],
    traps: [
      ...(nul && !zelfde(nul, [r, s])
        ? [
            {
              id: 'x-as-als-grens',
              f: (v) => zelfde([v[0], v[1]], nul),
              m: `Dat zijn de snijpunten met de x-as. Bij ${n}(x) ${s0} ${mn(c)} is de lijn y = ${mn(c)} de grens: kijk waar de grafiek die lijn snijdt.`,
            },
          ]
        : []),
      ...vormTraps(af.length, vorm, opts, wat),
    ],
    rek: rooster ? 'simpel' : false,
    v: () =>
      [r, s].every((x) => near(horner(L, x), c)) &&
      [r - 1.5, (r + s) / 2, s + 1.5].every(
        (x) => (s0 === '>' ? horner(L, x) > c : horner(L, x) < c) === voldoet(vorm, r, s, x),
      ),
  };
}

// --- 360 Is een getal een oplossing? ---

function s360oplossing() {
  const horizontaal = coin() && coin(),
    { k, r, s, L, R } = kiesSnijpunten({ horizontaal, heel: true }),
    [pn, ln] = horizontaal ? ['f', null] : pick(NAMEN),
    [f, g] = !horizontaal && pn !== 'f' ? [ln, pn] : [pn, ln],
    kf = pn === 'f' ? k : -k,
    s0 = pick(SIG),
    vorm = vormVan(kf, s0),
    fabc = pn === 'f' ? L : R,
    gabc = pn === 'f' ? R : L,
    rechts = horizontaal ? `${R[2]}` : `${g}(x)`,
    punten = [r, s].map((x, i) => ({ x, y: horner(R, x), label: 'AB'[i] }));
  // Drie getallen: een snijpunt, een getal ertussen en een getal erbuiten, van klein naar groot.
  const grens = pick([r, s]),
    binnen = ri(r + 1, s - 1),
    buiten = coin() ? r - ri(1, 3) : s + ri(1, 3),
    waarden = [grens, binnen, buiten].sort((p, q) => p - q),
    // Het antwoord door in te vullen. Bij een snijpunt zijn beide kanten gelijk: dan klopt < en > niet.
    ja = (x) =>
      s0 === '>' ? horner(fabc, x) > horner(gabc, x) : horner(fabc, x) < horner(gabc, x),
    ig = waarden.indexOf(grens);
  const formules = horizontaal
    ? `Gegeven is de functie f(x) = ${quad(L)}. De grafiek van f snijdt de lijn y = ${R[2]} in A(${r}, ${R[2]}) en B(${s}, ${R[2]}).`
    : `Gegeven zijn de functies ${f}(x) = ${quad(fabc)} en ${g}(x) = ${quad(gabc)}. De grafieken snijden elkaar in A(${r}, ${punten[0].y}) en B(${s}, ${punten[1].y}).`;
  const fig = figuur({
    abc: L,
    naam: pn,
    lijn: { a: R[1], b: R[2], ...(horizontaal ? {} : { name: ln }) },
    punten,
    rooster: false,
    label: horizontaal
      ? `Schets van de grafiek van f en de lijn y = ${mn(R[2])}, met de snijpunten A en B`
      : `Schets van de grafieken van ${f} en ${g}, met de snijpunten A en B`,
  });
  // Invullen zoals in het boek: f(-1) = (-1)^2 + 2*-1 - 3 = 1 - 2 - 3 = -4.
  const inv = (n, abc, x) => (abc[0] ? fillQuad(n, abc, x) : lijnIn(n, abc, x)),
    invullen = (x) => {
      const fx = horner(fabc, x),
        gx = horner(gabc, x),
        dus = ja(x)
          ? `${fx} ${s0} ${gx} klopt, dus x = ${x} is een oplossing.`
          : near(fx, gx)
            ? `${fx} ${s0} ${gx} klopt niet, want beide kanten zijn gelijk. Dus x = ${x} is geen oplossing.`
            : `${fx} ${s0} ${gx} klopt niet, dus x = ${x} is geen oplossing.`;
      return [inv(f, fabc, x), ...(horizontaal ? [] : [inv(g, gabc, x)]), dus];
    };
  return {
    q: T(`${formules} Welke van deze getallen zijn een oplossing van ${f}(x) ${s0} ${rechts}?`),
    fig,
    fields: waarden.map((x, i) => ({
      sel: ['ja', 'nee'],
      a: ja(x) ? 'ja' : 'nee',
      pre: `x = ${x}:`,
      label: `Is x = ${mn(x)} een oplossing?`,
      ...(i ? { br: true } : {}),
    })),
    hint: T(
      `Vul elk getal in bij ${horizontaal ? 'f' : `${f} en ${g}`}, of kijk in de schets aan welke kant van A en B de grafiek van ${f} ${s0 === '>' ? 'boven' : 'onder'} ${horizontaal ? `de lijn y = ${R[2]}` : `de grafiek van ${g}`} ligt.`,
    ),
    steps: [
      ...waarden.flatMap(invullen),
      `Ook met de schets: de grafiek van ${f} ligt ${s0 === '>' ? 'boven' : 'onder'} ${horizontaal ? `de lijn y = ${R[2]}` : `de grafiek van ${g}`} ${waar(vorm, r, s)}, dus ${f}(x) ${s0} ${rechts} geeft ${notatie(vorm, r, s)}. In A en B zelf zijn beide kanten gelijk.`,
    ],
    traps: [
      {
        id: 'snijpunt-meegeteld',
        f: (v) => v[ig] === 'ja',
        m: `Bij x = ${mn(grens)} snijden de grafieken elkaar, dus daar zijn beide kanten gelijk. Bij < of > doet dat getal dus niet mee.`,
      },
      {
        id: 'verkeerde-kant',
        f: (v) => waarden.every((x, i) => i === ig || v[i] !== (ja(x) ? 'ja' : 'nee')),
        m: `Kijk nog eens: ${f}(x) ${s0} ${mn(rechts)} betekent dat de grafiek van ${f} ${s0 === '>' ? 'boven' : 'onder'} ${horizontaal ? `de lijn y = ${mn(R[2])}` : `de grafiek van ${g}`} ligt.`,
      },
    ],
    rek: 'simpel',
    // Het antwoord uit de vorm van de oplossing, en niet door in te vullen zoals hierboven.
    v: () =>
      [r, s].every((x) => near(horner(L, x), horner(R, x))) &&
      waarden.every((x) => ja(x) === voldoet(vorm, r, s, x)),
  };
}

// --- 423 Drie grafieken in één figuur ---

function s423drie() {
  // f is een parabool, g een lijn en h een horizontale lijn. Alle snijpunten met f zijn gehele getallen.
  const d = until(
    () => {
      const { k, r, s, L, R } = kiesSnijpunten(),
        t = ri(-5, 5),
        u = Math.round((-2 * L[1]) / (2 * L[0])) - t,
        c = horner(L, t);
      return { k, r, s, L, R, t: Math.min(t, u), u: Math.max(t, u), c };
    },
    ({ k, r, s, L, R, t, u, c }) => {
      const xs = [r, s, t, u];
      return (
        t < u &&
        near(horner(L, u), c) &&
        near(horner(L, t), c) &&
        Number.isInteger(c) &&
        c !== 0 &&
        Math.abs(c) <= 6 &&
        !(t === r && u === s) &&
        Math.max(...xs) - Math.min(...xs) <= 9 &&
        Math.abs(k) >= 0.5 &&
        // De lijn h raakt de top niet bijna, en g staat aan de randen los van h, zodat de namen
        // niet op elkaar vallen.
        Math.abs(horner(L, -L[1] / (2 * L[0])) - c) >= 1.5 &&
        Math.abs(horner(R, Math.max(...xs, 0) + 1) - c) >= 2 &&
        Math.abs(horner(R, Math.min(...xs, 0)) - c) >= 1.5 &&
        [r, s].every((x) => Math.abs(horner(L, x)) <= 7)
      );
    },
  );
  const { k, r, s, L, R, t, u, c } = d,
    xs = [r, s, t, u, 0],
    xr = [Math.min(...xs) - 1, Math.max(...xs) + 1],
    ys = [horner(L, r), horner(L, s), c, horner(L, -L[1] / (2 * L[0])), 0],
    yr = [
      Math.max(-8, Math.floor(Math.min(...ys)) - 1),
      Math.min(9, Math.ceil(Math.max(...ys)) + 2),
    ],
    fig = graph({
      xr,
      yr,
      u: Math.min(24, Math.floor(270 / (xr[1] - xr[0]))),
      curves: [{ abc: L, name: 'f', c: 1 }],
      lines: [
        { a: R[1], b: R[2], name: 'g', c: 2 },
        { a: 0, b: c, name: 'h', c: 3, at: xr[0] + 0.8 },
      ],
      coords: false,
      // Ook voor een schermlezer: de snijpunten van f met g en met h.
      label: `De grafieken van f, g en h in een rooster. f en g snijden elkaar bij x = ${mn(r)} en x = ${mn(s)}. f en h snijden elkaar bij x = ${mn(t)} en x = ${mn(u)}`,
    });
  // Twee ongelijkheden bij dezelfde figuur: eerst f met g, daarna f met h.
  const delen = [
    { n: 'g', a: r, b: s, onder: (x) => horner(R, x) },
    { n: 'h', a: t, b: u, onder: () => c },
  ].map((deel) => {
    const s0 = pick(SIG);
    return { ...deel, s0, vorm: vormVan(k, s0), kant: s0 === '>' ? 'boven' : 'onder' };
  });
  const [G, Hh] = delen,
    velden = delen.flatMap(({ n, a, b, s0, vorm }, i) => {
      const [p, q] = orFields([a, b]);
      return [
        {
          ...p,
          pre: `f(x) = ${n}(x) geeft x =`,
          grp: n,
          label: `f met ${n}, eerste oplossing`,
          ...(i ? { br: true } : {}),
        },
        { ...q, grp: n, label: `f met ${n}, tweede oplossing` },
        {
          ...puntjesVeld(`Dus f(x) ${s0} ${n}(x) geeft`, vorm),
          label: `De notatie van de oplossing van f met ${n}`,
        },
      ];
    });
  return {
    q: T(
      `In de figuur staan de grafieken van f, g en h. Los twee ongelijkheden op: eerst f(x) ${G.s0} g(x), daarna f(x) ${Hh.s0} h(x). Lees steeds eerst af waar de twee grafieken elkaar snijden. Kies daarna de notatie: op de puntjes komen die getallen, van klein naar groot.`,
    ),
    fig,
    fields: velden,
    compact: true,
    hint: T(
      'Doe de ongelijkheden een voor een, en kijk steeds alleen naar de twee grafieken die erin staan. Zoek waar ze elkaar snijden, en kijk waar f boven of onder de andere ligt.',
    ),
    steps: delen.flatMap(({ n, a, b, s0, vorm, kant }) => [
      `f(x) = ${n}(x) geeft x = ${a} ∨ x = ${b}`,
      `De grafiek van f ligt ${kant} de grafiek van ${n} ${waar(vorm, a, b)}.`,
      'Uit de figuur volgt:',
      H(intervalFig(vorm, a, b)),
      `Dus f(x) ${s0} ${n}(x) geeft ${notatie(vorm, a, b)}.`,
    ]),
    traps: [
      {
        id: 'verkeerde-grafiek',
        f: (v) => zelfde([v[0], v[1]], [t, u]) || zelfde([v[3], v[4]], [r, s]),
        m: 'Je hebt g en h verwisseld. Kijk welke twee grafieken in de ongelijkheid staan.',
      },
      {
        id: 'verkeerde-kant',
        f: (v) =>
          delen.some(
            ({ vorm }, i) => v[3 * i + 2] === PUNTJES[vorm === 'buiten' ? 'tussen' : 'buiten'],
          ),
        m: 'Kijk bij elke ongelijkheid nog eens: ligt f boven of onder de andere grafiek tussen de twee getallen, of links en rechts ervan?',
      },
      {
        id: 'twee-intervallen-als-een',
        f: (v) => v[2] === PUNTJES.fout || v[5] === PUNTJES.fout,
        m: 'Zo schrijf je het niet. Ligt de oplossing tussen twee getallen, schrijf dan … < x < …. Zijn het twee losse stukken, zet er dan ∨ (of) tussen: x < … ∨ x > ….',
      },
    ],
    rek: 'simpel',
    // Vul de formules in, links van a, tussen a en b en rechts van b.
    v: () =>
      delen.every(
        ({ a, b, s0, vorm, onder }) =>
          [a, b].every((x) => near(horner(L, x), onder(x))) &&
          [a - 0.5, (a + b) / 2, b + 0.5].every(
            (x) =>
              (s0 === '>' ? horner(L, x) > onder(x) : horner(L, x) < onder(x)) ===
              voldoet(vorm, a, b, x),
          ),
      ),
  };
}

// --- 424 Een tijd aflezen uit een grafiek ---

const VERLOOP = [
  {
    t: 'De grafiek laat zien hoe warm het in een kas is, t uur na zonsopkomst. h is de temperatuur boven de 10 °C, in graden.',
    wat: 'de temperatuur',
  },
  {
    t: 'De grafiek laat zien hoeveel mensen in een zwembad zijn, t uur na het openen. h is het aantal in tientallen.',
    wat: 'het aantal bezoekers',
  },
  {
    t: 'De grafiek laat zien hoe hoog het water in een geul staat, t uur na middernacht. h is de hoogte in decimeter.',
    wat: 'de waterhoogte',
  },
];

function s424tijd() {
  const verhaal = pick(VERLOOP);
  const { k, r, s, c } = until(
    () => {
      const r = ri(1, 4);
      return { k: pick([-0.25, -0.5, -1]), r, s: r + ri(3, 7), c: ri(3, 6) };
    },
    ({ k, r, s, c }) => {
      const top = c - (k * (s - r) ** 2) / 4;
      return r + s <= 13 && top >= c + 1.5 && top <= 11 && c + k * r * s >= 0;
    },
  );
  const L = [k, -k * (r + s), k * r * s + c],
    top = c - (k * (s - r) ** 2) / 4,
    xr = [0, r + s],
    fig = graph({
      xr,
      yr: [0, Math.ceil(top) + 1],
      u: Math.min(26, Math.floor(270 / (r + s))),
      xn: 't',
      yn: 'h',
      curves: [{ abc: L, c: 1 }],
      lines: [{ a: 0, b: c, c: 2 }],
      coords: false,
      label: `De grafiek van ${verhaal.wat} met de lijn h = ${c}`,
    });
  return {
    q: T(
      `${verhaal.t} Er staat ook een lijn bij h = ${c}. Van welk tot welk moment is h groter dan ${c}? En hoe lang duurt dat?`,
    ),
    fig,
    fields: [F('van t =', r), F('tot t =', s), { ...F('dat duurt', s - r, 'uur.'), br: true }],
    hint: T(
      `Zoek waar de grafiek de lijn h = ${c} snijdt. Daartussen ligt de grafiek boven de lijn. De duur is het verschil tussen de twee tijden.`,
    ),
    steps: [
      `De grafiek snijdt de lijn h = ${c} bij t = ${r} en t = ${s}.`,
      `Daartussen ligt de grafiek boven de lijn, dus h > ${c} geeft ${r} < t < ${s}.`,
      `De duur is ${s} - ${r} = ${s - r} uur.`,
    ],
    traps: [
      {
        id: 'eindtijd-als-duur',
        f: (v) => v[2] === s && s !== s - r,
        m: 'Dat is het eindtijdstip. De duur is het eindtijdstip min het begintijdstip.',
      },
      {
        id: 'onder-de-lijn',
        f: (v) => r + s - (s - r) !== s - r && v[2] === r + s - (s - r),
        m: 'Je hebt de tijd geteld waarin de grafiek onder de lijn ligt. Kijk waar hij erboven ligt.',
      },
    ],
    rek: 'simpel',
    // Vul de formule in: op r en s is h gelijk aan c, ertussen hoger en erbuiten lager.
    v: () =>
      near(horner(L, r), c) &&
      near(horner(L, s), c) &&
      horner(L, (r + s) / 2) > c &&
      horner(L, r - 0.5) < c &&
      horner(L, s + 0.5) < c,
  };
}

export default {
  slug: 'ongelijkheden-en-grafieken',
  title: 'Ongelijkheden en grafieken',
  intro:
    'Bij een ongelijkheid met grafieken zoek je alle x waarvoor de ene grafiek boven of onder de andere ligt, of boven of onder de x-as. Hier leer je die oplossing aflezen bij een parabool en een lijn, en opschrijven als interval, met een getallenlijn erbij.',
  description:
    'Ongelijkheden oplossen met grafieken oefenen: intervallen op de getallenlijn, aflezen bij een parabool en een lijn, met en zonder rooster. Havo 3, gratis.',
  videos: {},
  skills: [
    [353, 'Notatie bij een getallenlijn', s353notatie],
    [354, 'Getallenlijn bij een notatie', s354getallenlijn],
    [355, 'f(x) > 0 aflezen in een rooster', s355nulRooster],
    [356, 'f(x) > 0 bij een schets', s356nulSchets],
    [357, 'f(x) > g(x) aflezen in een rooster', s357lijnRooster],
    [358, 'f(x) > g(x) bij een schets', s358lijnSchets],
    [359, 'f(x) > c met een hulplijn', s359hulplijn],
    [360, 'Is het een oplossing?', s360oplossing],
    [423, 'Drie grafieken in één figuur', s423drie],
    [424, 'Een tijd aflezen uit een grafiek', s424tijd],
  ],
  learn: [
    {
      t: 'Intervallen op de getallenlijn',
      p: [
        T(
          'De oplossing van een {{ongelijkheid|ongelijkheid}} bestaat vaak uit een of twee {{=interval|intervallen}}. Een interval is een stuk van de getallenlijn zonder gaten. Op de getallenlijn kleur je dat stuk. Bij een grens die niet meedoet, teken je een open bolletje. Loopt het stuk door, dan teken je een pijl.',
        ),
        T(
          'x < -2 is alles links van -2, en x > 4 alles rechts van 4. -1 < x < 3 is alles tussen -1 en 3. Bestaat de oplossing uit twee losse stukken, dan zet je het teken ∨ ertussen. Dat betekent of: x < -2 ∨ x > 3.',
        ),
      ],
      ex: {
        q: T('Schrijf de oplossing op die bij deze getallenlijn hoort.'),
        steps: [
          H(
            intervalLijn({
              xr: [-4, 5],
              delen: [{ tot: -2 }, { van: 3 }],
              label: 'Getallenlijn bij het voorbeeld',
            }),
          ),
          'De lijn is gekleurd links van -2 en rechts van 3. Dat zijn twee losse stukken.',
          'Links is x < -2, rechts is x > 3. Zet ∨ ertussen.',
          'Dus x < -2 ∨ x > 3.',
        ],
      },
      watch: T(
        'Twee losse stukken schrijf je nooit als -2 < x > 3. Dat zou betekenen dat x groter is dan -2 en ook groter dan 3. Schrijf x < -2 ∨ x > 3.',
      ),
    },
    {
      t: 'f(x) > 0 en f(x) < 0',
      p: [
        T(
          'f(x) > 0 betekent: de grafiek van f ligt boven de x-as. f(x) < 0 betekent: de grafiek ligt onder de x-as. De grenzen zijn de x-coördinaten van de snijpunten met de x-as, want daar is f(x) = 0.',
        ),
        T(
          'Een {{dalparabool|dalparabool}} ligt boven de x-as links en rechts van de snijpunten, en eronder tussen de snijpunten. Bij een {{bergparabool|bergparabool}} is het andersom.',
        ),
      ],
      how: [
        T('Lees af waar f(x) = 0 is: de snijpunten met de x-as.'),
        'Kijk waar de grafiek boven of onder de x-as ligt, en teken dat op een getallenlijn.',
        'Schrijf de oplossing op met de notatie van een interval.',
      ],
      ex: {
        q: T('In de figuur staat de grafiek van f. Los op: f(x) > 0.'),
        steps: [
          H(
            graph({
              xr: [-4, 5],
              yr: [-5, 4],
              u: 22,
              curves: [{ abc: [1, -1, -2], name: 'f', c: 1 }],
              label: 'De grafiek van f in een rooster',
            }),
          ),
          'f(x) = 0 geeft x = -1 ∨ x = 2',
          'De grafiek ligt boven de x-as links van x = -1 en rechts van x = 2.',
          'Uit de figuur volgt:',
          H(intervalLijn({ xr: [-4, 5], delen: [{ tot: -1 }, { van: 2 }] })),
          'Dus f(x) > 0 geeft x < -1 ∨ x > 2.',
        ],
      },
      watch:
        'Een snijpunt zelf doet niet mee: daar is f(x) = 0, en 0 is niet groter of kleiner dan 0.',
    },
    {
      t: 'f(x) > g(x) en f(x) < g(x)',
      p: [
        T(
          'Bij f(x) > g(x) kijk je waar de grafiek van f boven de grafiek van g ligt. Bij f(x) < g(x) ligt de grafiek van f eronder. De grenzen zijn nu de x-coördinaten van de {{snijpunt|snijpunten}} van de twee grafieken, en niet de snijpunten met de x-as.',
        ),
        T(
          'Ook f(x) > 3 los je zo op: teken de lijn y = 3 als hulplijn en kijk waar de grafiek van f boven die lijn ligt.',
        ),
      ],
      ex: {
        q: T(
          'De grafieken van f en g snijden elkaar in A(-1, 0) en B(4, 5). De grafiek van f is een dalparabool en g is een lijn. Los op: f(x) < g(x).',
        ),
        steps: [
          'f(x) = g(x) geeft x = -1 ∨ x = 4',
          'De dalparabool ligt onder de lijn tussen x = -1 en x = 4.',
          'Uit de figuur volgt:',
          H(intervalLijn({ xr: [-3, 6], delen: [{ van: -1, tot: 4 }] })),
          'Dus f(x) < g(x) geeft -1 < x < 4.',
        ],
      },
      watch:
        'Bij f(x) > g(x) gaat het om de twee grafieken. Waar de grafieken de x-as snijden, doet er niet toe.',
    },
    {
      t: 'Is een getal een oplossing?',
      p: [
        T(
          'Of een getal een oplossing is, zie je in de figuur. Je kunt het ook narekenen: vul het getal in bij beide kanten en kijk of de ongelijkheid klopt.',
        ),
        T(
          'Een snijpunt is nooit een oplossing van f(x) > g(x) of f(x) < g(x). Daar zijn beide kanten gelijk.',
        ),
      ],
      ex: {
        q: T(
          'Gegeven zijn f(x) = x^2 - 3x en g(x) = x + 5. Is x = 2 een oplossing van f(x) < g(x)?',
        ),
        steps: [
          'f(2) = 2^2 - 3*2 = 4 - 6 = -2',
          'g(2) = 2 + 5 = 7',
          '-2 < 7 klopt, dus x = 2 is een oplossing.',
        ],
      },
    },
  ],
};
