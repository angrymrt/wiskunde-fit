// Onderwerp: Ongelijkheden en grafieken (#386). De oplossing van een ongelijkheid als interval op de
// getallenlijn, en f(x) > 0, f(x) > g(x) en f(x) > c aflezen bij een parabool, in een rooster of
// in een schets. Alleen < en >, zoals in het boek. Vraaggeneratoren staan bovenaan, de uitleg en de
// lijst met vraagsoorten onderaan.
import { ri, nz, pick, coin, until, near, d, sg } from '../math.js';
import { F, H, MC, orFields, quad, zelfde, intRoots, fillQuad } from './shared.js';
import { graph, intervalLijn } from '../figures.js';
import { T } from '../typeset.js';

const SIG = ['<', '>'];
// Een melding of een keuze in een keuzelijst is gewone tekst, dus met een echt minteken.
const mn = (x) => String(typeof x === 'number' ? d(x) : x).replace(/-/g, '−');
// De waarde van ax² + bx + c bij x, met Horner. Een lijn y = px + q is [0, p, q].
const horner = ([a, b, c], x) => (a * x + b) * x + c;
// Een lijn invullen, zoals in het boek: g(-3) = 2*-3 + 1 = -5.
function lijnIn(n, [, p, q], x) {
  if (!x || !p) return `${n}(${x}) = ${q}`;
  const s =
    (p === 1 ? `${x}` : p === -1 ? (x < 0 ? `-(${x})` : `-${x}`) : `${p}*${x}`) + (q ? sg(q) : '');
  return `${n}(${x}) = ${s} = ${p * x + q}`;
}

// --- De oplossing als interval ---

// De vormen van een oplossing: links (x < a), rechts (x > a), tussen (a < x < b) en buiten
// (x < a ∨ x > b). Bij links en rechts is er één grens a.
const EEN = ['links', 'rechts'];
const voldoet = (vorm, a, b, x) =>
  ({ links: x < a, rechts: x > a, tussen: a < x && x < b, buiten: x < a || x > b })[vorm];
// De notatie voor T, zoals x < -1 ∨ x > 3.
const notatie = (vorm, a, b) =>
  ({
    links: `x < ${a}`,
    rechts: `x > ${a}`,
    tussen: `${a} < x < ${b}`,
    buiten: `x < ${a} ∨ x > ${b}`,
  })[vorm];
// De stukken op de getallenlijn, voor intervalLijn in figures.js.
const DELEN = {
  links: (a) => [{ tot: a }],
  rechts: (a) => [{ van: a }],
  tussen: (a, b) => [{ van: a, tot: b }],
  buiten: (a, b) => [{ tot: a }, { van: b }],
};
// Of x op een gekleurd stuk ligt. Anders dan voldoet: dit leest de stukken van de figuur.
const opDelen = (delen, x) =>
  delen.some(({ van, tot }) => (van === undefined || x > van) && (tot === undefined || x < tot));
// Het stuk van de getallenlijn: 2 voorbij elke grens, of 1 als de lijn anders te breed wordt voor
// een telefoon, en minstens 8 breed.
function bereik(gs) {
  const rand = Math.max(...gs) - Math.min(...gs) > 6 ? 1 : 2;
  let lo = Math.min(...gs) - rand,
    hi = Math.max(...gs) + rand;
  if (hi - lo < 8) {
    lo = Math.floor((lo + hi) / 2) - 4;
    hi = lo + 8;
  }
  return [lo, hi];
}
// De oplossing op de getallenlijn, zoals in de uitwerking na 'Uit de figuur volgt'.
const intervalFig = (vorm, a, b) =>
  intervalLijn({ xr: bereik(EEN.includes(vorm) ? [a] : [a, b]), delen: DELEN[vorm](a, b) });
// Waar f(x) − g(x) = k(x − r)(x − s) positief is: buiten de snijpunten als k > 0, ertussen als k < 0.
const vormVan = (k, teken) => (k > 0 === (teken === '>') ? 'buiten' : 'tussen');

// Een keuzelijst met de vorm van de oplossing. Op de puntjes staan de getallen die de leerling al
// heeft afgelezen, van klein naar groot. De derde keuze is de fout uit het boek: −1 < x > 3.
const PUNTJES = { tussen: '… < x < …', buiten: 'x < … ∨ x > …', fout: '… < x > …' };
const puntjesVeld = (pre, vorm) => ({
  sel: [PUNTJES.tussen, PUNTJES.buiten, PUNTJES.fout],
  a: PUNTJES[vorm],
  pre,
  label: 'De notatie van de oplossing',
  br: true,
});
// Een keuzelijst met de hele oplossing, als de grenzen in de opgave staan.
function keuzes(r, s) {
  return {
    links: mn(`x < ${r}`),
    rechts: mn(`x > ${s}`),
    tussen: mn(`${r} < x < ${s}`),
    buiten: mn(`x < ${r} ∨ x > ${s}`),
    fout: mn(`${r} < x > ${s}`),
  };
}
const notatieVeld = (pre, vorm, k) => ({
  sel: [k.links, k.rechts, k.tussen, k.buiten, k.fout],
  a: k[vorm],
  pre,
  label: 'De oplossing',
});
// De valkuilen bij de keuzelijst in veld i. opts zijn de keuzes, wat zegt wat de ongelijkheid
// betekent, zoals 'f(x) > 0: de grafiek van f ligt boven de x-as'.
function vormTraps(i, vorm, opts, wat) {
  const ander = vorm === 'buiten' ? 'tussen' : 'buiten',
    out = [
      {
        id: 'verkeerde-kant',
        f: (v) => v[i] === opts[ander],
        m: `${wat}. Kijk nog eens waar dat zo is: tussen de twee getallen, of links en rechts ervan.`,
      },
      {
        id: 'twee-intervallen-als-een',
        f: (v) => v[i] === opts.fout,
        m: 'Zo schrijf je het niet. Ligt de oplossing tussen twee getallen, schrijf dan … < x < …. Zijn het twee losse stukken, zet er dan ∨ (of) tussen: x < … ∨ x > ….',
      },
    ];
  if (opts.links)
    out.push({
      id: 'een-grens-vergeten',
      f: (v) => v[i] === opts.links || v[i] === opts.rechts,
      m: 'Er zijn twee snijpunten, dus twee grenzen. Kijk ook aan de andere kant.',
    });
  return out;
}
// Wat de grafiek doet, voor de uitwerking: 'links van x = −1 en rechts van x = 3' of 'tussen ...'.
const waar = (vorm, r, s) =>
  vorm === 'buiten' ? `links van x = ${r} en rechts van x = ${s}` : `tussen x = ${r} en x = ${s}`;

// --- Figuren ---

// Het stuk van het assenstelsel: 2 voorbij O en de punten, en in de hoogte O, de punten en de top
// als die in beeld ligt. Een rooster loopt in de hoogte minstens van −3 tot 3, zodat je ziet waar de
// grafiek onder en boven de x-as ligt. Zonder rooster is de hoogte ongeveer 0,8 keer de breedte.
function raam(abc, punten, rooster) {
  const xt = -abc[1] / (2 * abc[0]),
    xs = [0, ...punten.map((p) => p.x)],
    x0 = Math.floor(Math.min(...xs)) - 2,
    x1 = Math.ceil(Math.max(...xs)) + 2,
    ys = [0, ...punten.map((p) => p.y), ...(xt > x0 && xt < x1 ? [horner(abc, xt)] : [])],
    lo = Math.min(...ys),
    hi = Math.max(...ys);
  if (rooster) {
    const u = Math.min(24, Math.floor(250 / (x1 - x0)));
    return {
      x0,
      x1,
      yr: [Math.min(Math.floor(lo) - 1, -3), Math.max(Math.ceil(hi) + 1, 3)],
      u,
      ys: 1,
    };
  }
  const ys1 = (hi - lo || 1) / ((x1 - x0) * 0.8);
  return { x0, x1, yr: [lo / ys1 - 1.5, hi / ys1 + 1.5], u: 240 / (x1 - x0), ys: ys1 };
}
// Past de figuur op een telefoon? Een rooster hoogstens 12 hokjes breed en 13 hoog.
function past(abc, punten) {
  const { x0, x1, yr } = raam(abc, punten, true);
  return x1 - x0 <= 12 && yr[1] - yr[0] <= 13;
}
// De figuur: de parabool abc met de naam naam, eventueel een lijn { a, b, name }, en de punten.
// In een rooster zijn de punten stippen zonder naam, en de beschrijving noemt ze op de lijn. In een
// schets hebben ze een naam, zoals A, en staan de coördinaten in de opgave.
//
// De namen zoeken zelf een plek: van alle plekken die kunnen, de plek die het verst ligt van alles
// wat er al staat. Dat zijn de grafieken, de assen, de letter O, de getallen bij een rooster, de
// stippen en de namen die al een plek hebben. Alles in pixels binnen het rooster, met y naar beneden.
function figuur({ abc, naam, lijn, punten, rooster, stippen = true, label }) {
  const { x0, x1, yr, u, ys } = raam(abc, punten, rooster),
    PX = (x) => (x - x0) * u,
    PY = (y) => (yr[1] - y / ys) * u,
    W = (x1 - x0) * u,
    Hg = (yr[1] - yr[0]) * u,
    binnen = (cx, cy, rand) => cx >= -rand && cx <= W + rand && cy >= -rand && cy <= Hg + rand,
    fns = [(x) => horner(abc, x), ...(lijn ? [(x) => lijn.a * x + lijn.b] : [])],
    bezet = [];
  for (const fn of fns)
    for (let x = x0; x <= x1 + 1e-9; x += 0.1) {
      const cy = PY(fn(x));
      if (binnen(PX(x), cy, 0)) bezet.push([PX(x), cy]);
    }
  for (let cx = 0; cx <= W; cx += 8) bezet.push([cx, PY(0)]);
  for (let cy = 0; cy <= Hg; cy += 8) bezet.push([PX(0), cy]);
  bezet.push([PX(0) - 7, PY(0) + 9], [W + 10, PY(0) - 12]);
  if (rooster) {
    for (let i = x0; i <= x1; i++) if (i) bezet.push([PX(i), PY(0) + 11]);
    for (let j = Math.ceil(yr[0]); j <= yr[1]; j++) if (j) bezet.push([PX(0) - 11, PY(j)]);
  }
  if (stippen) for (const p of punten) bezet.push([PX(p.x), PY(p.y)]);
  // Hoeveel ruimte er is rond (cx, cy): de afstand tot het dichtstbijzijnde dat er al staat.
  const ruimte = (cx, cy) => {
    let m = Infinity;
    for (const [bx, by] of bezet) m = Math.min(m, (cx - bx) ** 2 + (cy - by) ** 2);
    return binnen(cx, cy, 6) ? m : -1;
  };
  const beste = (kandidaten) => {
    let best = null,
      score = -Infinity;
    for (const k of kandidaten) {
      const s = ruimte(k.cx, k.cy);
      if (s > score) [best, score] = [k, s];
    }
    if (best) bezet.push([best.cx, best.cy]);
    return best;
  };
  // Een naam bij een punt: rondom op 14 pixels. De tekst begint links onderaan, dus het midden van
  // de letter ligt 4,5 pixels rechts en 4,5 pixels hoger dan waar de tekst begint.
  const pts = !stippen
    ? []
    : punten.map((p) => {
        if (rooster) return { x: p.x, y: p.y };
        const k = beste(
          Array.from({ length: 16 }, (_, i) => ({
            cx: PX(p.x) + 14 * Math.cos((i * Math.PI) / 8),
            cy: PY(p.y) + 14 * Math.sin((i * Math.PI) / 8),
          })),
        );
        return {
          ...p,
          off: [Math.round(k.cx - PX(p.x) - 4.5), Math.round(k.cy - PY(p.y) + 4.5)],
        };
      });
  // Een naam bij een grafiek: graph zet hem 8 pixels boven de grafiek, links van een stijgend stuk
  // en rechts van een dalend stuk. Bij een lijn met een eigen plek rechts als de lijn daalt.
  const plek = (fn, helling) => {
    const ks = [];
    for (let x = x0 + 0.3; x <= x1 - 0.3; x += 0.25) {
      const y = fn(x) / ys;
      if (y < yr[0] + 0.8 || y > yr[1] - 0.8) continue;
      const na = helling(x) < 0;
      ks.push({ x, cx: PX(x) + (na ? 10 : -10), cy: PY(fn(x)) - 13 });
    }
    const k = beste(ks);
    return k ? { at: k.x } : {};
  };
  const curve = { abc, name: naam, c: 1, ...plek(fns[0], (x) => 2 * abc[0] * x + abc[1]) },
    lines = lijn ? [{ ...lijn, c: 2, ...(lijn.name ? plek(fns[1], () => lijn.a) : {}) }] : [];
  return graph({
    xr: [x0, x1],
    yr,
    u,
    ys,
    sketch: !rooster,
    curves: [curve],
    lines,
    pts,
    label,
  });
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
