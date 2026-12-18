// Onderwerp: Kwadratische ongelijkheden (#386). Een ongelijkheid met x² oplossen met het werkschema:
// los de bijbehorende vergelijking op, lees in de schets af waar de ene grafiek boven of onder de
// andere ligt, en schrijf de oplossing op. Alleen < en >, zoals in het boek. De intervallen, de
// keuzelijst voor de notatie en de schets komen uit ongelijkheden.js, net als bij Ongelijkheden en
// grafieken. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
import { ri, nz, pick, coin, until, near, gcd, Q, qv, rd, d, fr } from '../math.js';
import {
  F,
  H,
  orFields,
  quad,
  factorForm,
  solveSteps,
  scaleText,
  rootsOf,
  zelfde,
  abcRegel,
  dRegel,
  abcRegels,
  oplosTraps,
} from './shared.js';
import {
  SIG,
  mn,
  horner,
  voldoet,
  notatie,
  intervalFig,
  vormVan,
  PUNTJES,
  puntjesVeld,
  vormTraps,
  waar,
  figuur,
} from '../ongelijkheden.js';
import { contextGraph } from '../grafiekfiguren.js';
import { T } from '../typeset.js';
import { TS } from '../tussenstappen.js';

// p − q en p + q voor twee rijen [a, b, c].
const min = (p, q) => p.map((x, i) => x - q[i]);
const plus = (p, q) => p.map((x, i) => x + q[i]);
const ggd3 = ([a, b, c]) => gcd(gcd(a, b), c);
// Een grens als tekst voor T: een geheel getal, of een breuk uit Q zoals {-1 1/2}.
const tx = (w) => (typeof w === 'object' ? fr(w) : String(w));
// Een breuk als gewone tekst bij een bolletje op de getallenlijn: −1 1/2 of 2/3.
function breukTekst(q) {
  const a = Math.abs(q.n),
    w = Math.floor(a / q.d);
  return `${q.n < 0 ? '−' : ''}${w ? `${w} ` : ''}${a % q.d}/${q.d}`;
}
// De tekst bij elke grens die geen geheel getal is, voor intervalLijn.
const namenVan = (ws) =>
  Object.fromEntries(
    ws.filter((w) => typeof w === 'object' && w.d !== 1).map((w) => [qv(w), breukTekst(w)]),
  );
// De regels na ... = 0: delen of vermenigvuldigen zodat er x² staat, als dat zonder breuken kan.
// Geeft de regels en de nieuwe vergelijking.
function normaal(abc, v = 'x') {
  const k = abc[0];
  if (k === 1 || abc.some((t) => t % k)) return { regels: [], N: abc };
  const N = abc.map((t) => t / k);
  return { regels: [scaleText(Q(k)), `${quad(N, [2, 1, 0], v)} = 0`], N };
}

// --- De vraag: het werkschema met een schets ---

// Valkuilen bij de oplossingen van de vergelijking in de eerste twee velden. lijst bevat
// [id, foute oplossingen, melding]. Een valkuil geldt niet als de foute oplossingen ook goed zijn,
// of als een eerdere valkuil ze al heeft.
function wortelTraps(lijst, goed) {
  const out = [];
  for (const [id, fout, m] of lijst) {
    if (!fout || fout.some((x) => !Number.isFinite(x)) || Math.abs(fout[0] - fout[1]) < 0.02)
      continue;
    if (
      zelfde(goed, fout) ||
      zelfde(
        goed.map((x) => rd(x, 2)),
        fout,
      )
    )
      continue;
    if (out.some((t) => t.f(fout))) continue;
    out.push({ id, f: (v) => zelfde(v.slice(0, 2), fout), m });
  }
  return out;
}

// Een kwadratische ongelijkheid met een schets. o bevat:
//  - P: de kwadratische kant [a, b, c], en Ptekst als die anders staat, zoals -(x + 2)(x - 3);
//  - G: de andere kant [0, p, q]: een lijn, een horizontale lijn (p = 0) of de x-as (alles 0);
//  - links: 'P' als de kwadratische kant links staat, 'G' als de lijn links staat;
//  - s0: < of >, en wortels: de oplossingen van de vergelijking, van klein naar groot, als getal of Q;
//  - oplos: de regels die de vergelijking oplossen, en lijst: de valkuilen bij de oplossingen;
//  - extra: valkuilen die zelf naar de velden kijken, hint: een extra hint voor de vergelijking;
//  - schets: false voor een vraag zonder schets, waarbij de leerling zelf bedenkt hoe de grafieken liggen.
function vraag(o) {
  const { P, G, s0, wortels, oplos, links = 'P', schets = true } = o,
    Ptekst = o.Ptekst ?? quad(P),
    Gtekst = quad(G) || '0',
    soort = !G[1] && !G[2] ? 'nul' : !G[1] ? 'getal' : 'lijn',
    c = G[2],
    [Lt, Rt] = links === 'P' ? [Ptekst, Gtekst] : [Gtekst, Ptekst],
    ong = `${Lt} ${s0} ${Rt}`,
    // f is de linkerkant. Is dat de lijn, dan is g de parabool.
    pn = links === 'P' || soort !== 'lijn' ? 'f' : 'g',
    k = (links === 'P' ? 1 : -1) * P[0],
    vorm = vormVan(k, s0),
    [r, s] = wortels.map(qv),
    [rt, st] = wortels.map(tx),
    kant = s0 === '>' ? 'boven' : 'onder',
    ref = { nul: 'de x-as', getal: `de lijn y = ${c}`, lijn: 'de grafiek van g' }[soort],
    rechts = { nul: '0', getal: `${c}`, lijn: 'g(x)' }[soort],
    wat = `f(x) ${s0} ${mn(rechts)} betekent: de grafiek van f ligt ${kant} ${mn(ref)}`;
  const fig = figuur({
    abc: P,
    naam: pn,
    lijn:
      soort === 'nul'
        ? undefined
        : { a: G[1], b: c, ...(soort === 'lijn' ? { name: pn === 'f' ? 'g' : 'f' } : {}) },
    punten: [r, s].map((x) => ({ x, y: horner(G, x) })),
    rooster: false,
    stippen: false,
    label: {
      nul: 'Schets van de grafiek van f',
      getal: `Schets van de grafiek van f en de lijn y = ${mn(c)}`,
      lijn: 'Schets van de grafieken van f en g',
    }[soort],
  });
  const def = soort === 'lijn' ? `f(x) = ${Lt} en g(x) = ${Rt}` : `f(x) = ${Ptekst}`,
    wie = {
      nul: `de grafiek van ${def}`,
      getal: `de grafiek van ${def} en de lijn y = ${c}`,
      lijn: `de grafieken van ${def}`,
    }[soort],
    af = orFields(wortels),
    // De parabool zelf, voor de uitwerking zonder schets.
    zelf = [
      `De grafiek van ${pn} is een ${P[0] > 0 ? 'dalparabool' : 'bergparabool'}, want a = ${d(P[0])} is ${P[0] > 0 ? 'positief' : 'negatief'}.`,
      ...(soort === 'lijn' ? [`De grafiek van ${pn === 'f' ? 'g' : 'f'} is een lijn.`] : []),
      `${{ nul: 'De grafiek snijdt de x-as', getal: 'De grafiek snijdt de lijn', lijn: 'De grafieken snijden elkaar' }[soort]} bij x = ${rt} en x = ${st}. Zo ziet de schets eruit:`,
      H(fig),
    ];
  // De waarde van beide kanten, voor de controle: de parabool uit a, b en c, of uit de vorm in de
  // vraag als die anders is (o.Pf).
  const Pf = o.Pf ?? ((x) => P[0] * x * x + P[1] * x + P[2]),
    Lf = (x) => (links === 'P' ? Pf(x) : G[1] * x + G[2]),
    Rf = (x) => (links === 'P' ? G[1] * x + G[2] : Pf(x));
  return {
    q: T(
      `Los op: ${ong}. ${
        schets
          ? `In de figuur staat een schets van ${wie}.`
          : `Neem ${soort === 'getal' ? `${def} en de lijn y = ${c}` : def}. Er staat geen schets bij: bedenk zelf hoe de grafieken lopen.`
      } Los eerst de bijbehorende vergelijking op. Kies daarna de notatie: op de puntjes komen die oplossingen, van klein naar groot.`,
    ),
    ...(schets ? { fig } : {}),
    fields: [
      { ...af[0], pre: `f(x) = ${rechts} geeft x =` },
      af[1],
      puntjesVeld(`Dus ${ong} geeft`, vorm),
    ],
    compact: true,
    // De tussenstappen gaan over de bijbehorende vergelijking.
    tussenstappen: TS([min(P, G)]),
    hint: T(
      `Zet = in plaats van ${s0} en los die vergelijking op.${o.hint ? ` ${o.hint}` : ''} ${
        schets
          ? `Kijk daarna in de schets waar de grafiek van f ${kant} ${ref} ligt.`
          : 'Bedenk daarna of de parabool een dalparabool of een bergparabool is, en schets de grafieken.'
      }`,
    ),
    steps: [
      ...oplos,
      ...(schets ? [] : zelf),
      `De grafiek van f ligt ${kant} ${ref} ${waar(vorm, rt, st)}.`,
      'Uit de figuur volgt:',
      H(intervalFig(vorm, r, s, namenVan(wortels))),
      `Dus ${ong} geeft ${notatie(vorm, rt, st)}.`,
    ],
    traps: [
      ...wortelTraps(o.lijst ?? [], [r, s]),
      ...(o.extra ?? []),
      ...vormTraps(2, vorm, PUNTJES, wat),
    ],
    ...(o.rek !== undefined ? { rek: o.rek } : {}),
    // Vul beide kanten in zoals ze in de vraag staan: bij de oplossingen zijn ze gelijk, en links van
    // r, tussen r en s en rechts van s klopt de ongelijkheid precies waar de notatie het zegt.
    v: () =>
      r < s &&
      [r, s].every((x) => near(Lf(x), Rf(x), 1e-6)) &&
      [r - 1, (r + s) / 2, s + 1].every(
        (x) => (s0 === '>' ? Lf(x) > Rf(x) : Lf(x) < Rf(x)) === voldoet(vorm, r, s, x),
      ),
  };
}

// De valkuilen die bij elke vergelijking f(x) = g(x) of f(x) = c horen.
const OVERBRENGEN =
  'Let op het teken bij het overbrengen. Breng je een term naar de andere kant, dan krijgt die het andere teken.';
function standaardLijst(P, G) {
  if (!G[1] && !G[2]) return [];
  return [
    ['teken-bij-overbrengen', rootsOf(plus(P, G)), OVERBRENGEN],
    [
      'x-as-als-grens',
      rootsOf(P),
      `Dat zijn de oplossingen van ${G[1] ? 'f(x) = 0 of g(x) = 0' : 'f(x) = 0'}. De bijbehorende vergelijking is ${G[1] ? 'f(x) = g(x)' : `f(x) = ${mn(G[2])}`}: breng eerst alles naar één kant.`,
    ],
  ];
}
// De valkuil voor een teken dat omklapt bij het oplossen: x + 2 = 0 geeft x = 2.
const tekenOm = ([r, s]) => [
  'teken-omgedraaid',
  [-s, -r],
  'Let op het teken: x + 2 = 0 geeft x = −2, en x − 3 = 0 geeft x = 3.',
];

// --- 361 Met ontbinden ---

// Een parabool P en een lijn G die elkaar snijden bij de gehele getallen r < s: P − G = k(x − r)(x − s).
function kiesLijn() {
  return until(
    () => {
      const k = pick([1, 1, 1, -1, -1, 2, -2]),
        r = ri(-6, 4),
        s = r + ri(2, 7),
        p = nz(-4, 4),
        q = ri(-6, 6);
      return { k, r, s, P: [k, p - k * (r + s), q + k * r * s], G: [0, p, q] };
    },
    // Geen oplossing 0 en niet r = −s: dan haal je x buiten haakjes of is het x² = c (364).
    ({ r, s, P, G }) =>
      s <= 6 &&
      r * s !== 0 &&
      r + s !== 0 &&
      P[1] !== 0 &&
      P[2] !== 0 &&
      Math.abs(P[1]) <= 10 &&
      Math.abs(P[2]) <= 20 &&
      [r, s].every((x) => Math.abs(horner(G, x)) <= 12),
  );
}
function opgaveLijn() {
  const { r, s, P, G } = kiesLijn(),
    diff = min(P, G),
    { regels } = normaal(diff);
  return {
    P,
    G,
    links: coin() && coin() ? 'G' : 'P',
    s0: pick(SIG),
    wortels: [r, s],
    oplos: [
      `${quad(P)} = ${quad(G)}`,
      `${quad(diff)} = 0`,
      ...regels,
      ...solveSteps(
        [
          [1, -r],
          [1, -s],
        ],
        'x',
      ),
    ],
    lijst: [...standaardLijst(P, G), tekenOm([r, s])],
    rek: 'simpel',
  };
}
const s361ontbinden = () => vraag(opgaveLijn());

// --- 362 Met de abc-formule ---

function s362abc() {
  const { w, D, G } = until(
    () => {
      const sg = pick([1, 1, -1]),
        m1 = pick([1, 1, 2, 3]),
        m2 = pick([2, 2, 3, 4]),
        n1 = ri(-8, 8),
        n2 = nz(-9, 9),
        p = pick([0, 0, -2, -1, 1, 2]),
        q = ri(-5, 5);
      return {
        m1,
        m2,
        n1,
        n2,
        w: [Q(n1, m1), Q(n2, m2)].sort((x, y) => qv(x) - qv(y)),
        D: [sg * m1 * m2, -sg * (m1 * n2 + m2 * n1), sg * n1 * n2],
        G: [0, p, q],
      };
    },
    ({ m1, m2, n1, n2, w, D, G }) => {
      const P = plus(D, G),
        [r, s] = w.map(qv);
      return (
        gcd(m1, Math.abs(n1)) === 1 &&
        gcd(m2, Math.abs(n2)) === 1 &&
        m1 * m2 <= 6 &&
        s - r >= 1 &&
        Math.abs(r) <= 5 &&
        Math.abs(s) <= 5 &&
        ggd3(D) === 1 &&
        Math.abs(D[1]) <= 20 &&
        Math.abs(D[2]) <= 30 &&
        Math.abs(P[1]) <= 15 &&
        Math.abs(P[2]) <= 20 &&
        [r, s].every((x) => Math.abs(horner(G, x)) <= 12)
      );
    },
  );
  const P = plus(D, G),
    N = D[0] < 0 ? D.map((t) => -t) : D,
    nul = !G[1] && !G[2],
    goed = w.map(qv);
  const o = {
    P,
    G,
    links: G[1] && coin() && coin() ? 'G' : 'P',
    s0: pick(SIG),
    wortels: w,
    oplos: [
      ...(nul ? [`${quad(P)} = 0`] : [`${quad(P)} = ${quad(G)}`, `${quad(D)} = 0`]),
      ...(D[0] < 0 ? [scaleText(Q(-1)), `${quad(N)} = 0`] : []),
      abcRegel(N),
      dRegel(N),
      ...abcRegels(N),
    ],
    lijst: standaardLijst(P, G),
    hint: 'Ontbinden lukt hier niet, dus gebruik de abc-formule.',
  };
  const q = vraag(o);
  // De valkuilen bij de abc-formule kijken naar de twee velden met de oplossingen.
  const abc = oplosTraps(N, goed, null)
    .filter((t) => !q.traps.some((u) => u.id === t.id))
    .map((t) => ({ ...t, f: (v) => t.f(v.slice(0, 2)) }));
  return { ...q, traps: [...abc, ...q.traps] };
}

// --- 363 Tegen een getal of de x-as ---

function kiesGetal(soort) {
  return until(
    () => {
      const k =
          soort === 'ontbonden-nul'
            ? pick([1, -1, -1, 2, -2, 3, -3])
            : soort === 'nul'
              ? pick([1, -1, -1, 2, -2])
              : pick([1, 1, -1, -1]),
        r = ri(-6, 4),
        s = r + ri(2, 7),
        a1 = ri(-5, 5),
        a2 = r + s - a1,
        c = soort === 'getal' ? nz(-6, 9) : soort === 'ontbonden-getal' ? k * (a1 * a2 - r * s) : 0,
        // De parabool P = k(x − r)(x − s) + c, en bij ontbonden-getal ook k(x − a1)(x − a2).
        P = [k, -k * (r + s), k * r * s + c];
      return { k, r, s, a1, a2, c, P };
    },
    ({ r, s, c, a1, a2, P }) =>
      s <= 6 &&
      Math.abs(P[1]) <= 12 &&
      Math.abs(P[2]) <= 24 &&
      // Ontbinden met twee getallen; alleen een ontbonden kant tegen 0 mag een factor x hebben.
      (soort === 'ontbonden-nul' || (r * s !== 0 && r + s !== 0)) &&
      (soort !== 'getal' || P[2] !== 0) &&
      (soort !== 'ontbonden-getal' ||
        (c !== 0 && Math.abs(c) <= 15 && a1 < a2 && ![r, s].includes(a1))),
  );
}
function opgaveTegenGetal(soort) {
  const { k, r, s, a1, a2, c, P } = kiesGetal(soort),
    G = [0, 0, c],
    diff = min(P, G),
    { regels } = normaal(diff),
    los = solveSteps(
      [
        [1, -r],
        [1, -s],
      ],
      'x',
    ),
    o = { P, G, s0: pick(SIG), wortels: [r, s], rek: 'simpel' };
  if (soort === 'getal')
    return {
      ...o,
      oplos: [`${quad(P)} = ${c}`, `${quad(diff)} = 0`, ...regels, ...los],
      lijst: [...standaardLijst(P, G), tekenOm([r, s])],
    };
  if (soort === 'nul')
    return {
      ...o,
      oplos: [`${quad(P)} = 0`, ...regels, ...los],
      lijst: [tekenOm([r, s])],
    };
  if (soort === 'ontbonden-nul') {
    const tekst = factorForm(k, r, s);
    return {
      ...o,
      Ptekst: tekst,
      Pf: (x) => k * (x - r) * (x - s),
      oplos: [`${tekst} = 0`, ...los.slice(1)],
      lijst: [tekenOm([r, s])],
      hint: 'A*B = 0 geeft A = 0 ∨ B = 0. Het getal voor de haakjes is niet 0.',
    };
  }
  // ontbonden-getal: (x − a1)(x − a2) = c. Eerst de haakjes wegwerken.
  const tekst = factorForm(k, a1, a2);
  return {
    ...o,
    Ptekst: tekst,
    Pf: (x) => k * (x - a1) * (x - a2),
    oplos: [`${tekst} = ${c}`, `${quad(P)} = ${c}`, `${quad(diff)} = 0`, ...regels, ...los],
    lijst: [
      ...(k === 1
        ? [
            [
              'factor-gelijk-aan-getal',
              [a1 + c, a2 + c].sort((x, y) => x - y),
              `A*B = ${mn(c)} geeft niet A = ${mn(c)} ∨ B = ${mn(c)}. Dat werkt alleen bij = 0. Werk eerst de haakjes weg en maak het rechterlid 0.`,
            ],
          ]
        : []),
      ...standaardLijst(P, G),
      tekenOm([r, s]),
    ],
    hint: 'Werk eerst de haakjes weg en maak het rechterlid 0.',
  };
}
const s363getal = () =>
  vraag(opgaveTegenGetal(pick(['getal', 'getal', 'nul', 'ontbonden-nul', 'ontbonden-getal'])));

// --- 364 x buiten haakjes en x² = c ---

const DELEN_DOOR_X =
  'Je bent een oplossing kwijt. Deel niet door x, want dan raak je x = 0 kwijt. Breng alles naar één kant en haal x buiten haakjes.';
// ax² + bx tegen px: na het overbrengen ax² + (b − p)x = 0, dus ax(x − z) = 0. Zonder b is het
// zoals x² > 3x, zonder p staat de x-as rechts.
function opgaveBuitenHaakjes() {
  const vorm = pick(['zuiver', 'zuiver', 'beide', 'nul']),
    { a, z, b, p } = until(
      () => {
        const a = pick([1, 1, 1, 2, -1, 3]),
          z = nz(-6, 6),
          p = vorm === 'zuiver' ? a * z : vorm === 'beide' ? nz(-6, 6) : 0;
        return { a, z, p, b: p - a * z };
      },
      ({ b, p }) => Math.abs(b) <= 10 && Math.abs(p) <= 12 && (vorm !== 'beide' || b !== 0),
    ),
    P = [a, b, 0],
    G = [0, p, 0],
    w = [Math.min(0, z), Math.max(0, z)];
  return {
    P,
    G,
    s0: pick(SIG),
    wortels: w,
    oplos: [
      ...(p ? [`${quad(P)} = ${quad(G)}`, `${quad(min(P, G))} = 0`] : [`${quad(P)} = 0`]),
      `${factorForm(a, 0, z)} = 0`,
      `x = 0 ∨ x ${z < 0 ? '+' : '-'} ${Math.abs(z)} = 0`,
      `x = 0 ∨ x = ${z}`,
    ],
    lijst: [['teken-omgedraaid', [0, -z].sort((x, y) => x - y), tekenOm(w)[2]]],
    extra: [
      {
        id: 'delen-door-x',
        f: (v) => [v[0], v[1]].some((x) => near(x, z)) && ![v[0], v[1]].some((x) => near(x, 0)),
        m: DELEN_DOOR_X,
      },
    ],
    hint: 'Deel niet door x: breng alles naar één kant en haal x buiten haakjes.',
    rek: 'simpel',
  };
}
// ax² + c1 tegen c2: ax² = am², dus x² = m².
function opgaveKwadraat() {
  const { a, m, c1, c2 } = until(
      () => {
        const a = pick([1, 1, 2, -1, 3]),
          m = ri(1, 6),
          nul = coin() && coin(),
          c1 = nul ? -a * m * m : pick([0, 0, nz(-9, 9)]);
        return { a, m, c1, c2: c1 + a * m * m };
      },
      ({ c1, c2 }) => Math.abs(c2) <= 40 && (c1 || c2),
    ),
    P = [a, 0, c1],
    G = [0, 0, c2],
    m2 = m * m;
  return {
    P,
    G,
    s0: pick(SIG),
    wortels: [-m, m],
    oplos: [
      `${quad(P)} = ${c2}`,
      ...(c1 ? [`${quad([a, 0, 0])} = ${a * m2}`] : []),
      ...(a !== 1 ? [`x^2 = ${m2}`] : []),
      `x = ${m} ∨ x = -${m}`,
    ],
    lijst: [
      [
        'wortel-vergeten',
        [-m2, m2],
        `Neem nog de wortel: x^2 = ${m2} geeft x = ${m} ∨ x = −${m}.`.replace('^2', '²'),
      ],
      ...(c1 && c2 ? [['teken-bij-overbrengen', rootsOf(plus(P, G)), OVERBRENGEN]] : []),
    ],
    extra: [
      {
        id: 'alleen-positieve-wortel',
        f: (v) => [v[0], v[1]].some((x) => near(x, m)) && ![v[0], v[1]].some((x) => near(x, -m)),
        m: `Vergeet de negatieve oplossing niet: (−${m})² is ook ${m2}.`,
      },
    ],
    hint: 'Schrijf de vergelijking als x² = getal. Er zijn twee oplossingen.',
    rek: 'simpel',
  };
}
const s364buitenHaakjes = () => vraag(coin() ? opgaveBuitenHaakjes() : opgaveKwadraat());

// --- 365 In een situatie ---

// Een situatie met een kwadratische formule in t, de tijd in uren, met 0 ≤ t ≤ t1. De formule is
// k(t − r)(t − s) + c, met c de grens uit het verhaal. Bij een bergparabool (k < 0) is de formule
// tussen r en s groter dan c, bij een dalparabool kleiner. vraag['<'] en vraag['>'] zijn de vragen
// bij V < c en V > c, en dus['<'] en dus['>'] het antwoord in een zin.
const SITUATIES = [
  {
    V: 'T',
    ks: [-0.5, -0.25, -1],
    t1: 14,
    c: [20, 28],
    y: 'temperatuur in °C',
    tekst: (f) =>
      `Op een zonnige dag is de temperatuur in een kas T = ${f} graden Celsius. Hierbij is t de tijd in uren na 6.00 uur, met 0 ≤ t ≤ 14.`,
    vraag: {
      '>': (c) =>
        `Is het in de kas warmer dan ${c} graden, dan gaan de ramen open. Hoe lang staan de ramen open?`,
      '<': (c) => `Hoe lang is het in de kas kouder dan ${c} graden?`,
    },
    dus: {
      '>': (u) => `Dus de ramen staan ${u} uur open.`,
      '<': (u, c) => `Dus het is ${u} uur kouder dan ${c} graden.`,
    },
    past: (f, top) => f(0) >= 4 && f(14) >= 4 && top <= 40,
  },
  {
    V: 'K',
    ks: [-1, -2, -0.5],
    t1: 10,
    c: [15, 40],
    y: 'klanten per uur',
    tekst: (f) =>
      `Op een warme dag komen er bij een ijssalon K = ${f} klanten per uur. Hierbij is t de tijd in uren na 12.00 uur, met 0 ≤ t ≤ 10.`,
    vraag: {
      '>': (c) =>
        `Komen er meer dan ${c} klanten per uur, dan helpt er een tweede medewerker. Hoe lang helpt die tweede medewerker?`,
      '<': (c) => `Hoe lang komen er minder dan ${c} klanten per uur?`,
    },
    dus: {
      '>': (u) => `Dus de tweede medewerker helpt ${u} uur.`,
      '<': (u, c) => `Dus er komen ${u} uur lang minder dan ${c} klanten per uur.`,
    },
    past: (f, top) => f(0) >= 2 && f(10) >= 2 && top <= 100,
  },
  {
    V: 'P',
    ks: [0.5, 1, 2],
    t1: 8,
    c: [20, 40],
    y: 'prijs in cent per kWh',
    tekst: (f) =>
      `Bij een energiebedrijf is de stroomprijs P = ${f} cent per kilowattuur. Hierbij is t de tijd in uren na 18.00 uur, met 0 ≤ t ≤ 8.`,
    vraag: {
      '<': (c) =>
        `Is de prijs lager dan ${c} cent per kilowattuur, dan laadt een elektrische auto bij. Hoe lang laadt die auto bij?`,
      '>': (c) => `Hoe lang is de prijs hoger dan ${c} cent per kilowattuur?`,
    },
    dus: {
      '<': (u) => `Dus de auto laadt ${u} uur bij.`,
      '>': (u, c) => `Dus de prijs is ${u} uur hoger dan ${c} cent per kilowattuur.`,
    },
    past: (f, top) => top >= 3 && f(0) <= 80 && f(8) <= 80,
  },
];
// Een getal met een komma, voor T en voor een zin.
const kq = (k) => Q(Math.round(k * 4), 4);
function s365situatie() {
  const S = pick(SITUATIES),
    s0 = pick(SIG),
    { k, r, s, c } = until(
      () => {
        const k = pick(S.ks),
          r = ri(1, S.t1 - 3);
        return { k, r, s: r + ri(2, Math.min(8, S.t1 - 1 - r)), c: ri(S.c[0], S.c[1]) };
      },
      ({ k, r, s, c }) => {
        const f = (t) => k * (t - r) * (t - s) + c;
        return s < S.t1 && (Math.abs(k) * (s - r) ** 2) / 4 >= 1.5 && S.past(f, f((r + s) / 2));
      },
    ),
    abc = [k, -k * (r + s), k * r * s + c],
    f = quad(abc, [2, 1, 0], 't'),
    vorm = vormVan(k, s0),
    duur = vorm === 'tussen' ? s - r : r + S.t1 - s,
    ander = vorm === 'tussen' ? r + S.t1 - s : s - r,
    diff = [k, -k * (r + s), k * r * s],
    N = [1, -(r + s), r * s],
    kant = s0 === '>' ? 'boven' : 'onder',
    V = S.V;
  // De hoogte van de schets is ongeveer 0,7 keer de breedte: zoveel hokjes als de breedte keer 0,7.
  const hoog = Math.max(
      ...[0, 0.5, 1].map((u) => horner(abc, u * S.t1)),
      c,
      horner(abc, (r + s) / 2),
    ),
    stap = Math.max(1, Math.ceil((hoog * 1.15) / (0.7 * S.t1)));
  const fig = contextGraph({
    schets: true,
    x: { naam: 'tijd in uren', van: 0, tot: S.t1, stap: 1 },
    y: { naam: S.y, van: 0, tot: stap * Math.ceil((hoog * 1.15) / stap), stap },
    grafieken: [
      {
        naam: V,
        punten: Array.from({ length: 2 * S.t1 + 1 }, (_, i) => [i / 2, horner(abc, i / 2)]),
        vorm: 'kromme',
        c: 1,
      },
      {
        naam: `${V} = ${d(c)}`,
        punten: [
          [0, c],
          [S.t1, c],
        ],
        vorm: 'lijn',
        c: 2,
      },
    ],
    zeg: 'vorm',
    label: `Schets van de grafiek van ${V} en de lijn ${V} = ${d(c)}`,
  });
  const af = orFields([r, s], { xn: 't' }),
    traps = [
      ...wortelTraps(
        [['teken-bij-overbrengen', rootsOf(plus(abc, [0, 0, c])), OVERBRENGEN]],
        [r, s],
      ),
      ...(ander !== duur
        ? [
            {
              id: 'verkeerde-kant',
              f: (v) => near(v[2], ander),
              m:
                vorm === 'tussen'
                  ? `Dat is de tijd buiten de twee oplossingen. ${V} ${s0} ${d(c)} geldt tussen t = ${r} en t = ${s}.`
                  : `Dat is de tijd tussen de twee oplossingen. ${V} ${s0} ${d(c)} geldt vóór t = ${r} en na t = ${s}.`,
            },
          ]
        : []),
      ...(vorm === 'buiten'
        ? [
            {
              id: 'een-stuk-vergeten',
              f: (v) => [r, S.t1 - s].some((x) => x !== duur && x !== ander && near(v[2], x)),
              m: `Er zijn twee stukken: van t = 0 tot t = ${r} en van t = ${s} tot t = ${S.t1}. Tel ze op.`,
            },
          ]
        : s !== ander
          ? [
              {
                id: 'tijdstip-in-plaats-van-duur',
                f: (v) => near(v[2], s),
                m: `Dat is het tijdstip t = ${s}. Gevraagd is hoe lang het duurt: het verschil van de twee oplossingen.`,
              },
            ]
          : []),
    ];
  return {
    q: T(`${S.tekst(f)} ${S.vraag[s0](c)}`),
    fig,
    fields: [
      { ...af[0], pre: `${V} = ${c} geeft t =` },
      af[1],
      { ...F('Dat duurt', duur, 'uur'), br: true, label: 'Hoe lang het duurt, in uren' },
    ],
    compact: true,
    tussenstappen: TS([diff], 't'),
    hint: T(
      `Stel de ongelijkheid ${V} ${s0} ${c} op. Los eerst de bijbehorende vergelijking op. Kijk dan in de schets waar de grafiek ${kant} de lijn ligt, en let op 0 ≤ t ≤ ${S.t1}.`,
    ),
    steps: [
      `Los op: ${f} ${s0} ${c}`,
      `${f} = ${c}`,
      `${quad(diff, [2, 1, 0], 't')} = 0`,
      scaleText(kq(k)),
      `${quad(N, [2, 1, 0], 't')} = 0`,
      ...solveSteps(
        [
          [1, -r],
          [1, -s],
        ],
        't',
      ),
      `Beide oplossingen liggen tussen 0 en ${S.t1}.`,
      `De grafiek van ${V} ligt ${kant} de lijn ${V} = ${c} ${waar(vorm, r, s, 't')}.`,
      'Uit de figuur volgt:',
      H(intervalFig(vorm, r, s)),
      `Dus ${V} ${s0} ${c} geeft ${notatie(vorm, r, s, 't')}.`,
      ...(vorm === 'tussen'
        ? [`Dat duurt ${s} - ${r} = ${duur} uur.`]
        : [
            `Met 0 ≤ t ≤ ${S.t1} is dat 0 ≤ t < ${r} ∨ ${s} < t ≤ ${S.t1}.`,
            `Dat duurt ${r} + ${S.t1 - s} = ${duur} uur.`,
          ]),
      S.dus[s0](duur, c),
    ],
    traps,
    // Tel in stapjes van 0,001 uur hoe lang de formule aan de ongelijkheid voldoet, en vul de
    // oplossingen in.
    v: () => {
      const g = (t) => k * t * t + abc[1] * t + abc[2];
      let n = 0;
      for (let i = 0; i < S.t1 * 1000; i++) {
        const t = (i + 0.5) / 1000;
        if (s0 === '>' ? g(t) > c : g(t) < c) n++;
      }
      return near(g(r), c, 1e-9) && near(g(s), c, 1e-9) && Math.abs(n / 1000 - duur) < 0.01;
    },
  };
}

// --- 390 Wordt een waarde bereikt? ---

// Een situatie met een kwadratische formule V = a·t² + b·t + c in t, met 0 ≤ t ≤ t1 en de top ertussen. Een dalparabool
// heeft een laagste waarde (soort 'dal'), een bergparabool een hoogste ('berg'). De vraag is of V lager dan g (dal) of
// hoger dan g (berg) wordt. g is een getal in de situatie, vlak bij de top. as is de naam van de tijd op de as.
const BEREIK = [
  {
    V: 'T',
    soort: 'dal',
    a: [0.25, 0.25, 0.5, 1],
    t1: 10,
    top: [-3, 5],
    y: 'temperatuur in °C',
    tekst: (f) =>
      `De temperatuur in een schuur is 's nachts te benaderen met T = ${f} graden Celsius. Hierbij is t de tijd in uren na 22.00 uur, met 0 ≤ t ≤ 10.`,
    vraag: (g) => `Onderzoek of het in de schuur kouder wordt dan ${d(g)} graden.`,
  },
  {
    V: 'H',
    soort: 'dal',
    a: [0.25, 0.5, 1],
    t1: 12,
    top: [60, 90],
    y: 'hartslag in slagen per minuut',
    tekst: (f) =>
      `Na een sprint zakt de hartslag van een hardloper en stijgt hij weer als de loper opnieuw start. Voor 0 ≤ t ≤ 12 is de hartslag H = ${f} slagen per minuut, met t de tijd in minuten na de sprint.`,
    vraag: (g) => `Onderzoek of de hartslag lager wordt dan ${d(g)} slagen per minuut.`,
  },
  {
    V: 'B',
    soort: 'berg',
    a: [-0.25, -0.5, -1],
    t1: 8,
    top: [40, 90],
    y: 'bezoekers per uur',
    tekst: (f) =>
      `Op een zomerdag komen er bij een zwembad B = ${f} bezoekers per uur. Hierbij is t de tijd in uren na 10.00 uur, met 0 ≤ t ≤ 8.`,
    vraag: (g) => `Onderzoek of er meer dan ${d(g)} bezoekers per uur komen.`,
  },
];
// De discriminant van at² + bt + (c − g) = 0, met de getallen afgerond op zes decimalen.
const dBereik = ([a, b, c], g) => rd(b * b - 4 * a * (c - g), 6);
function s390bereikt() {
  const S = pick(BEREIK),
    dal = S.soort === 'dal',
    ja = coin(),
    { a, b, c, g } = until(
      () => {
        const a = pick(S.a),
          // De top ligt bij t0 = −b/(2a), ver genoeg van de rand van de situatie.
          t0 = ri(20, (S.t1 - 2) * 10) / 10,
          b = rd(-2 * a * t0, 3),
          top = ri(S.top[0] * 2, S.top[1] * 2) / 2,
          c = rd(top + (b * b) / (4 * a), 1),
          // Een grens vlak bij de top, aan de kant van de situatie.
          g = rd(top + (dal ? 1 : -1) * ri(-8, 8) * (S.top[1] > 20 ? 2 : 0.5), 0);
        return { a, b, c, g };
      },
      ({ a, b, c, g }) => {
        const D = dBereik([a, b, c], g);
        return (
          rd(b, 1) === b &&
          Math.abs(D) >= 0.1 &&
          Math.abs(D) <= (S.top[1] > 20 ? 40 : 6) &&
          D > 0 === ja &&
          // De grens ligt in beeld van de situatie.
          (dal ? g > 0 || S.top[0] < 0 : g > 0)
        );
      },
    ),
    abc = [a, b, c],
    diff = [a, b, rd(c - g, 6)],
    D = dBereik(abc, g),
    f = quad(abc, [2, 1, 0], 't'),
    V = S.V,
    kant = dal ? 'onder' : 'boven',
    ongelijkheid = dal ? '<' : '>',
    antwoord = ja ? 'ja' : 'nee',
    t0 = -b / (2 * a),
    toppunt = c - (b * b) / (4 * a),
    waarden = [0, S.t1, t0].map((t) => horner(abc, t)),
    lo = Math.min(...waarden, g) - 1,
    hi = Math.max(...waarden, g) + 1,
    stap = Math.max(1, Math.ceil((hi - lo) / 8)),
    fig = contextGraph({
      schets: true,
      x: { naam: 'tijd in uren', van: 0, tot: S.t1, stap: 1 },
      y: {
        naam: S.y,
        van: Math.floor(lo / stap) * stap,
        tot: Math.ceil(hi / stap) * stap,
        stap,
      },
      grafieken: [
        {
          naam: V,
          punten: Array.from({ length: 2 * S.t1 + 1 }, (_, i) => [i / 2, horner(abc, i / 2)]),
          vorm: 'kromme',
          c: 1,
        },
        {
          naam: `${V} = ${d(g)}`,
          punten: [
            [0, g],
            [S.t1, g],
          ],
          vorm: 'lijn',
          c: 2,
        },
      ],
      zeg: 'vorm',
      label: `Schets van de grafiek van ${V} en de lijn ${V} = ${d(g)}`,
    }),
    fields = [
      F('D =', D),
      { sel: ['ja', 'nee'], a: antwoord, pre: 'Wordt dat bereikt?', label: 'Wordt dat bereikt?' },
    ],
    traps = [
      {
        id: 'grens-vergeten',
        f: (v) => near(v[0], dBereik(abc, 0)) && !near(D, dBereik(abc, 0)),
        m: `Je hebt D van ${f} = 0 berekend. De grens is ${d(g)}: los ${V} = ${d(g)} op, dus breng ${d(g)} naar het linkerlid.`,
      },
      {
        id: 'grens-opgeteld',
        f: (v) => near(v[0], dBereik(abc, -g)) && !near(D, dBereik(abc, -g)),
        m: `Let op het teken bij het overbrengen. ${V} = ${d(g)} geeft ${f} − ${d(g)} = 0, en dus c = ${d(rd(c - g, 6))}.`.replace(
          /-/g,
          '−',
        ),
      },
      {
        id: 'conclusie-omgekeerd',
        f: (v) => near(v[0], D) && v[1] !== antwoord,
        m: ja
          ? `D > 0 betekent twee oplossingen: de grafiek snijdt de lijn ${V} = ${d(g)}. Dus het wordt wel bereikt.`
          : `D < 0 betekent geen oplossing: de grafiek komt niet bij de lijn ${V} = ${d(g)}. Dus het wordt niet bereikt.`,
      },
    ];
  return {
    q: T(`${S.tekst(f)} ${S.vraag(g)} Bereken daarvoor D van de vergelijking ${V} = ${d(g)}.`),
    fig,
    fields,
    compact: true,
    tussenstappen: TS([diff], 't'),
    hint: T(
      `Los de bijbehorende vergelijking ${V} = ${d(g)} op. Breng alles naar het linkerlid, schrijf a, b en c op en bereken D = b^2 - 4ac. Is D < 0, dan heeft de vergelijking geen oplossing en snijdt de grafiek de lijn niet.`,
    ),
    steps: [
      `Los de bijbehorende vergelijking op: ${f} = ${d(g)}`,
      `${quad(diff, [2, 1, 0], 't')} = 0`,
      `a = ${d(a)}, b = ${d(b)} en c = ${d(diff[2])}`,
      `D = ${b < 0 ? `(${d(b)})^2` : `${d(b)}^2`} - 4*${a < 0 ? `(${d(a)})` : d(a)}*${diff[2] < 0 ? `(${d(diff[2])})` : d(diff[2])} = ${d(rd(b * b, 6))} ${rd(4 * a * diff[2], 6) > 0 ? '-' : '+'} ${d(Math.abs(rd(4 * a * diff[2], 6)))} = ${d(D)}`,
      ja
        ? `D > 0, dus de vergelijking heeft twee oplossingen. De grafiek snijdt de lijn ${V} = ${d(g)} en ligt daartussen ${kant} die lijn.`
        : `D < 0, dus de vergelijking heeft geen oplossing. De grafiek snijdt de lijn ${V} = ${d(g)} niet: hij blijft ${dal ? 'boven' : 'onder'} die lijn.`,
      ja
        ? `Dus ja, dat wordt bereikt: ${V} ${ongelijkheid} ${d(g)} komt voor.`
        : `Dus nee, dat wordt niet bereikt: ${V} ${ongelijkheid} ${d(g)} komt niet voor.`,
    ],
    traps,
    // De top van de parabool, bij t = −b/(2a): D = 4a(g − top). Reken ook na of de grafiek in 0 ≤ t ≤ t1 de lijn echt
    // bereikt, door de waarden te vergelijken.
    v: () => {
      let bereikt = false;
      for (let i = 0; i <= S.t1 * 1000; i++) {
        const w = horner(abc, i / 1000);
        if (dal ? w < g : w > g) bereikt = true;
      }
      return (
        t0 > 0 &&
        t0 < S.t1 &&
        near(D, 4 * a * (g - toppunt), 1e-6) &&
        bereikt === ja &&
        D > 0 === bereikt
      );
    },
  };
}

// --- 366 Zonder schets ---

function s366zonderSchets() {
  const o = coin() ? opgaveLijn() : opgaveTegenGetal(pick(['getal', 'nul']));
  return vraag({ ...o, schets: false });
}

export default {
  slug: 'kwadratische-ongelijkheden',
  title: 'Kwadratische ongelijkheden',
  intro:
    'Een kwadratische ongelijkheid is een ongelijkheid waarin x² voorkomt. Hier leer je die oplossen met een vast werkschema: los de bijbehorende vergelijking op, lees de oplossing af in een schets en schrijf die op als interval. Ook in een situatie.',
  description:
    'Kwadratische ongelijkheden oplossen oefenen: bijbehorende vergelijking, schets en getallenlijn, met ontbinden of de abc-formule. Havo 3, gratis.',
  videos: {},
  skills: [
    [361, 'Oplossen met ontbinden', s361ontbinden],
    [362, 'Oplossen met de abc-formule', s362abc],
    [363, 'Tegen een getal of de x-as', s363getal],
    [364, 'x buiten haakjes en x² = c', s364buitenHaakjes],
    [365, 'In een situatie', s365situatie],
    [366, 'Zonder schets', s366zonderSchets, 'uitdaging'],
    [390, 'Wordt een waarde bereikt?', s390bereikt],
  ],
  learn: [
    {
      t: 'Het werkschema',
      p: [
        T(
          'Een {{=kwadratische-ongelijkheid|kwadratische ongelijkheid}} is een {{ongelijkheid|ongelijkheid}} waarin x^2 voorkomt, zoals x^2 - 4x < x + 6. Noem het linkerlid f(x) en het rechterlid g(x). Dan zoek je waar de grafiek van f onder de grafiek van g ligt.',
        ),
        'Zet je = in plaats van < of >, dan krijg je de bijbehorende vergelijking. De oplossingen daarvan zijn de grenzen: daar snijden de grafieken elkaar.',
      ],
      how: [
        'Los de bijbehorende vergelijking op.',
        'Lees in de schets af waar de ongelijkheid klopt, en geef dat aan op een getallenlijn.',
        'Schrijf de oplossing op.',
      ],
      ex: {
        q: T(
          'Los op: x^2 - 4x < x + 6. In de figuur staat een schets van de grafieken van f(x) = x^2 - 4x en g(x) = x + 6.',
        ),
        steps: [
          H(
            figuur({
              abc: [1, -4, 0],
              naam: 'f',
              lijn: { a: 1, b: 6, name: 'g' },
              punten: [
                { x: -1, y: 5 },
                { x: 6, y: 12 },
              ],
              rooster: false,
              stippen: false,
              label: 'Schets van de grafieken van f en g',
            }),
          ),
          'x^2 - 4x = x + 6',
          'x^2 - 5x - 6 = 0',
          '(x + 1)(x - 6) = 0',
          'x + 1 = 0 ∨ x - 6 = 0',
          'x = -1 ∨ x = 6',
          'De grafiek van f ligt onder de grafiek van g tussen x = -1 en x = 6.',
          'Uit de figuur volgt:',
          H(intervalFig('tussen', -1, 6)),
          'Dus x^2 - 4x < x + 6 geeft -1 < x < 6.',
        ],
      },
      watch: T(
        'Een grens zelf is nooit een oplossing, want daar zijn beide kanten gelijk. Twee losse stukken schrijf je met ∨, zoals x < -1 ∨ x > 6, en nooit als -1 < x > 6.',
      ),
    },
    {
      t: 'Met de abc-formule',
      p: [
        T(
          'Lukt ontbinden niet, los de bijbehorende vergelijking dan op met de abc-formule. De oplossingen kunnen breuken zijn. Die zet je net zo op de getallenlijn.',
        ),
      ],
      ex: {
        q: T('Los op: 3x^2 - 2x > 8. De grafiek van f(x) = 3x^2 - 2x is een dalparabool.'),
        steps: [
          '3x^2 - 2x = 8',
          '3x^2 - 2x - 8 = 0',
          abcRegel([3, -2, -8]),
          dRegel([3, -2, -8]),
          ...abcRegels([3, -2, -8]),
          'De dalparabool ligt boven de lijn y = 8 links van x = {-1 1/3} en rechts van x = 2.',
          'Uit de figuur volgt:',
          H(intervalFig('buiten', -4 / 3, 2, { [-4 / 3]: '−1 1/3' })),
          'Dus 3x^2 - 2x > 8 geeft x < {-1 1/3} ∨ x > 2.',
        ],
      },
      watch: 'Rond niet af als de oplossingen breuken zijn. Schrijf ze als breuk of gemengd getal.',
    },
    {
      t: 'Tegen 0, een getal of een ontbonden kant',
      p: [
        T(
          'Staat er 0 aan één kant, dan vergelijk je de grafiek met de x-as. Staat er een getal, zoals bij f(x) > 4, dan is de lijn y = 4 de grens.',
        ),
        T(
          'Is een kant al ontbonden en staat er 0 aan de andere kant, dan lees je de oplossingen van de vergelijking zo af. Let op het getal voor de haakjes: is dat negatief, dan is de grafiek een {{bergparabool|bergparabool}}. Staat er een ander getal dan 0, zoals bij (x + 1)(x - 3) > 5, werk dan eerst de haakjes weg.',
        ),
      ],
      ex: {
        q: T('Los op: -(x - 1)(x + 4) > 0.'),
        steps: [
          '-(x - 1)(x + 4) = 0',
          'x - 1 = 0 ∨ x + 4 = 0',
          'x = 1 ∨ x = -4',
          'Door de min voor de haakjes is de grafiek een bergparabool. Die ligt boven de x-as tussen x = -4 en x = 1.',
          'Uit de figuur volgt:',
          H(intervalFig('tussen', -4, 1)),
          'Dus -(x - 1)(x + 4) > 0 geeft -4 < x < 1.',
        ],
      },
      watch: T(
        '(x + 1)(x - 3) = 5 geeft niet x + 1 = 5 ∨ x - 3 = 5. A*B = 0 geeft A = 0 ∨ B = 0 werkt alleen als er 0 staat.',
      ),
    },
    {
      t: 'Niet delen door x',
      p: [
        T(
          'Bij x^2 > 7x wil je misschien door x delen. Doe dat niet, want dan raak je de oplossing x = 0 kwijt. Breng alles naar één kant en haal x buiten haakjes.',
        ),
        T('Bij x^2 < 9 heeft x^2 = 9 twee oplossingen: x = 3 en x = -3.'),
      ],
      ex: {
        q: T('Los op: x^2 > 7x.'),
        steps: [
          'x^2 = 7x',
          'x^2 - 7x = 0',
          'x(x - 7) = 0',
          'x = 0 ∨ x - 7 = 0',
          'x = 0 ∨ x = 7',
          'De grafiek van f(x) = x^2 ligt boven de lijn y = 7x links van x = 0 en rechts van x = 7.',
          'Uit de figuur volgt:',
          H(intervalFig('buiten', 0, 7)),
          'Dus x^2 > 7x geeft x < 0 ∨ x > 7.',
        ],
      },
      watch: 'Deel nooit door x. Je weet niet of x positief, negatief of 0 is.',
    },
    {
      t: 'In een situatie',
      p: [
        T(
          'Bij een situatie stel je zelf de ongelijkheid op. Kijk daarna of de oplossingen passen: vaak kan t alleen tussen twee getallen liggen. Vraagt de opgave hoe lang iets duurt, reken dan uit hoe lang de oplossing loopt, zoals het verschil van de twee grenzen.',
        ),
      ],
      how: [
        'Stel de ongelijkheid op.',
        'Los de bijbehorende vergelijking op.',
        'Lees in de schets af waar de ongelijkheid klopt.',
        'Kijk welke waarden van t in de situatie kunnen.',
        'Geef het antwoord in een zin.',
      ],
      ex: {
        q: T(
          'In een kas is de temperatuur T = -0,5t^2 + 7t + 6 graden Celsius, met t de tijd in uren na 6.00 uur en 0 ≤ t ≤ 14. Boven 26 graden gaan de ramen open. Hoe lang staan de ramen open?',
        ),
        steps: [
          'Los op: -0,5t^2 + 7t + 6 > 26',
          '-0,5t^2 + 7t + 6 = 26',
          '-0,5t^2 + 7t - 20 = 0',
          'Vermenigvuldig alle termen met -2.',
          't^2 - 14t + 40 = 0',
          '(t - 4)(t - 10) = 0',
          't - 4 = 0 ∨ t - 10 = 0',
          't = 4 ∨ t = 10',
          'Beide oplossingen liggen tussen 0 en 14.',
          'De grafiek van T is een bergparabool. Die ligt boven de lijn T = 26 tussen t = 4 en t = 10.',
          'Dus T > 26 geeft 4 < t < 10.',
          'Dat duurt 10 - 4 = 6 uur.',
          'Dus de ramen staan 6 uur open.',
        ],
      },
      watch:
        'Vraagt de opgave hoe lang, geef dan een duur en geen tijdstip. Ligt de oplossing links en rechts van de grenzen, tel dan beide stukken op tot de rand van de situatie.',
    },
    {
      t: 'Wordt een waarde bereikt?',
      p: [
        T(
          'Soms vraagt een opgave of iets voorkomt, zoals of het koud genoeg wordt. Los dan de bijbehorende vergelijking op, met de grens uit de vraag. Heeft die vergelijking geen oplossing, dan komt de grafiek niet bij de lijn en wordt de waarde niet bereikt. Dat zie je aan de {{discriminant|discriminant}}: D < 0 betekent geen oplossing.',
        ),
      ],
      how: [
        'Schrijf de bijbehorende vergelijking op, met de grens uit de vraag.',
        'Breng alles naar het linkerlid en bereken D.',
        'Is D < 0, dan wordt de waarde niet bereikt. Is D > 0, dan wel.',
        'Geef het antwoord in een zin.',
      ],
      ex: {
        q: T(
          'In een koelcel is de temperatuur T = 0,5t^2 - 3t + 2 graden Celsius, met t de tijd in uren en 0 ≤ t ≤ 8. Onderzoek of het in de koelcel kouder wordt dan -3 graden.',
        ),
        steps: [
          'Los de bijbehorende vergelijking op: 0,5t^2 - 3t + 2 = -3',
          '0,5t^2 - 3t + 5 = 0',
          'a = 0,5, b = -3 en c = 5',
          'D = (-3)^2 - 4*0,5*5 = 9 - 10 = -1',
          'D < 0, dus de vergelijking heeft geen oplossing. De grafiek snijdt de lijn T = -3 niet: hij blijft erboven.',
          'Dus het wordt niet kouder dan -3 graden.',
        ],
      },
      watch:
        'Vergeet de grens niet: de vergelijking is T = -3, niet T = 0. Breng de grens naar het linkerlid, met het andere teken.',
    },
    {
      t: 'Zelf een schets maken',
      p: [
        T(
          'Staat er geen schets bij, maak die dan zelf. Je hoeft niet precies te tekenen. Kijk naar a, het getal voor x^2. Is a positief, dan is de grafiek een {{dalparabool|dalparabool}}. Is a negatief, dan is het een bergparabool. Teken de lijn of de x-as erbij, met de snijpunten bij de oplossingen van de vergelijking.',
        ),
      ],
      ex: {
        q: T('Los op: -x^2 + 2x + 3 > 0.'),
        steps: [
          '-x^2 + 2x + 3 = 0',
          'Vermenigvuldig alle termen met -1.',
          'x^2 - 2x - 3 = 0',
          '(x + 1)(x - 3) = 0',
          'x + 1 = 0 ∨ x - 3 = 0',
          'x = -1 ∨ x = 3',
          'a = -1 is negatief, dus de grafiek is een bergparabool. Die ligt boven de x-as tussen de snijpunten.',
          'Uit de figuur volgt:',
          H(intervalFig('tussen', -1, 3)),
          'Dus -x^2 + 2x + 3 > 0 geeft -1 < x < 3.',
        ],
      },
    },
  ],
};
