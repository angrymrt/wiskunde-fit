// Onderwerp: De abc-formule. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
import { ri, nz, pick, coin, gcd, Q, near, rd, isNice, d, fr, until } from '../math.js';
import { F, orFields, needRound, quad, close, unknownSteps, unknownTraps } from './shared.js';
import { T } from '../typeset.js';

// Een getal in een melding na een valkuil: gewone tekst, dus met een echt minteken.
const mn = (x) => d(x).replace('-', '−');
// De grootste gemeenschappelijke deler van a, b en c.
const ggd3 = ([a, b, c]) => gcd(gcd(a, b), c);
// De waarde van ax² + bx + c bij x = s.
const at = ([a, b, c], s) => a * s * s + b * s + c;
// Het aantal oplossingen, zonder de discriminant: kijk of de top van de parabool y = ax² + bx + c
// op, onder of boven de x-as ligt. Voor de controle v.
function aantalViaTop(abc) {
  const [a, b] = abc,
    y = at(abc, -b / (2 * a));
  return Math.abs(y) < 1e-7 ? 1 : a * y < 0 ? 2 : 0;
}
// De oplossingen van ax² + bx + c = 0 van klein naar groot, of null als er geen twee zijn.
function rootsOf([a, b, c]) {
  const D = b * b - 4 * a * c;
  if (!a || D <= 0) return null;
  return [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)].sort((p, q) => p - q);
}
// Of de ingevulde getallen precies deze getallen zijn, in welke volgorde ook. Een getal dat niet mooi
// uitkomt, mag afgerond zijn (close in shared.js).
const zelfde = (v, w) => {
  const a = [...v].sort((p, q) => p - q),
    b = [...w].sort((p, q) => p - q);
  return a.length === b.length && a.every((x, i) => close(x, b[i]));
};

// --- De stappen van het werkschema ---

// Eén term als tekst, zoals -6x of 8. i is de plek in [a, b, c].
const term = (c, i) => quad([0, 1, 2].map((j) => (j === i ? c : 0)));
// Termen achter elkaar, zoals 2x^2 + 3x - 1 - x^2 + 4x. ts is een lijst [getal, plek in [a, b, c]].
const rij = (ts) =>
  ts
    .map(([c, i], k) => {
      const t = term(Math.abs(c), i);
      return k ? `${c < 0 ? '-' : '+'} ${t}` : `${c < 0 ? '-' : ''}${t}`;
    })
    .join(' ');
const lijst = (xs) =>
  xs.length > 1 ? `${xs.slice(0, -1).join(', ')} en ${xs[xs.length - 1]}` : xs[0];
const abcRegel = ([a, b, c]) => `a = ${a}, b = ${b} en c = ${c}`;
// D = b² − 4ac zoals in het boek, met haakjes om een negatieve b: D = (-5)^2 - 4*2*-3 = 25 + 24 = 49.
function dRegel([a, b, c]) {
  const q = 4 * a * c,
    sq = b < 0 ? `(${b})^2` : `${b}^2`,
    mid = b && c ? ` = ${b * b} ${q > 0 ? '-' : '+'} ${Math.abs(q)}` : '';
  return `D = ${sq} - 4*${a}*${c}${mid} = ${b * b - q}`;
}
// De teller van de abc-formule: -b + w of -b - w, met w de wortel of het getal.
const teller = (b, s, w) => (b ? `${-b} ${s} ${w}` : s === '+' ? w : `-${w}`);
const formule = (b, w, noemer) =>
  ['+', '-'].map((s) => `x = {${teller(b, s, w)}/${noemer}}`).join(' ∨ ');
// Een breuk zoals hij uit de formule komt, nog niet vereenvoudigd: -{8/4}.
const ruw = (n, m) => (n ? `${n * m < 0 ? '-' : ''}{${Math.abs(n)}/${Math.abs(m)}}` : '0');
// De regels vanaf D tot de oplossingen. Is D een kwadraat, dan exact; anders benaderd op twee
// decimalen, met de wortel tot de laatste regel.
function abcRegels([a, b, c]) {
  const D = b * b - 4 * a * c,
    s = Math.round(Math.sqrt(D)),
    out = [formule(b, `√${D}`, `2*${a}`)];
  if (s * s === D) {
    const ns = [-b + s, -b - s];
    if (b) out.push(formule(b, String(s), 2 * a));
    const ruwe = ns.map((n) => `x = ${ruw(n, 2 * a)}`).join(' ∨ '),
      af = ns.map((n) => `x = ${fr(Q(n, 2 * a))}`).join(' ∨ ');
    if (ruwe !== af) out.push(ruwe);
    out.push(af);
  } else {
    out.push(formule(b, `√${D}`, 2 * a));
    out.push(
      ['+', '-']
        .map((t) => `x ≈ ${d(rd((-b + (t === '+' ? 1 : -1) * Math.sqrt(D)) / (2 * a), 2))}`)
        .join(' ∨ '),
    );
  }
  return out;
}

// --- Een vergelijking die nog niet de vorm ax² + bx + c = 0 heeft ---

// De volgorde van de termen in een lid, als plekken in [a, b, c]: [0, 1, 2] is ax² + bx + c.
const ORDERS = [
  [0, 1, 2],
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [2, 0, 1],
  [1, 2, 0],
  [2, 1, 0],
];
// Verdeelt ax² + bx + c = 0 over twee leden: L = R met L − R = [a, b, c]. Een term staat links,
// rechts (met het andere teken) of aan beide kanten. Een term die er niet is, kan aan beide kanten
// hetzelfde zijn, zoals 3x = 3x + ...
function herschrijf(abc) {
  return until(
    () => {
      const L = [],
        R = [];
      abc.forEach((t, i) => {
        const m = t ? pick(['L', 'L', 'R', 'LR']) : pick(['weg', 'weg', 'LR']);
        const k = m === 'LR' ? nz(-9, 9) : 0;
        L[i] = m === 'R' ? 0 : t + k;
        R[i] = m === 'R' ? -t : k;
      });
      return { L, R, oL: pick(ORDERS), oR: pick(ORDERS) };
    },
    // Geen getal groter dan 15, of dan het getal zelf: een grote c mag gewoon links of rechts staan.
    ({ L, R }) =>
      R.some((x) => x) &&
      L.some((x) => x) &&
      abc.every((t, i) => Math.max(Math.abs(L[i]), Math.abs(R[i])) <= Math.max(15, Math.abs(t))),
  );
}
const lidTekst = (L, o) => rij(o.filter((i) => L[i]).map((i) => [L[i], i])) || '0';
const vergelijking = ({ L, R, oL, oR }) => `${lidTekst(L, oL)} = ${lidTekst(R, oR)}`;
// De stappen naar ax² + bx + c = 0: de termen van het rechterlid naar links, en zo nodig daarna
// gelijksoortige termen samen.
function naarLinks({ L, R, oL, oR }, abc) {
  const moved = oR.filter((i) => R[i]),
    ts = moved.map((i) => term(R[i], i)),
    back = moved.map((i) => term(-R[i], i)),
    out = [
      `Breng ${lijst(ts)} naar het {{lid|linkerlid}}. Daarbij verandert ${lijst(ts.map((t, j) => `${t} in ${back[j]}`))}.`,
    ];
  const samen = [...oL.filter((i) => L[i]).map((i) => [L[i], i]), ...moved.map((i) => [-R[i], i])];
  const netjes = rij([0, 1, 2].filter((i) => abc[i]).map((i) => [abc[i], i]));
  if (rij(samen) !== netjes) out.push(`${rij(samen)} = 0`);
  out.push(`${netjes} = 0`);
  return out;
}
// Wat je krijgt als je bij het overbrengen het teken vergeet: L + R in plaats van L − R.
const zonderTeken = ({ L, R }) => L.map((x, i) => x + R[i]);

// --- Valkuilen bij het oplossen ---

// De oplossingen met een andere D, zoals een leerling die D fout uitrekent: (−b ± √D)/(2a).
const rootsOfD = (a, b, D) =>
  D > 0 ? [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)] : null;
// De valkuilen bij de oplossingen van ax² + bx + c = 0. right zijn de goede oplossingen, form de
// vergelijking zoals in de vraag als die herschreven moet worden.
function oplosTraps(abc, right, form) {
  const [a, b, c] = abc,
    D = b * b - 4 * a * c,
    w = Math.sqrt(D),
    sets = [
      [
        'teken-b',
        [(b + w) / (2 * a), (b - w) / (2 * a)],
        `Let op het teken van b. In de abc-formule staat −b: bij b = ${mn(b)} begint de teller met ${mn(-b)}.`,
      ],
      [
        'alleen-wortel-gedeeld',
        [-b + w / (2 * a), -b - w / (2 * a)],
        'Deel de hele teller door 2a, niet alleen de wortel. Op de Rekenhulp zet je haakjes om de teller.',
      ],
      [
        'noemer-a',
        [(-b + w) / a, (-b - w) / a],
        `De noemer is 2a, dus 2 · ${mn(a)} = ${mn(2 * a)}.`,
      ],
    ];
  if (b < 0)
    sets.push([
      'kwadraat-teken',
      rootsOfD(a, b, -b * b - 4 * a * c),
      `Een negatief getal in het kwadraat is positief: (${mn(b)})² = ${mn(b * b)}. Zet het tussen haakjes.`,
    ]);
  if (a * c)
    sets.push([
      'teken-4ac',
      rootsOfD(a, b, b * b + 4 * a * c),
      `Let op de tekens in D = b² − 4ac: −4 · ${mn(a)} · ${mn(c)} = ${mn(-4 * a * c)}.`,
    ]);
  if (form)
    sets.push([
      'teken-bij-overbrengen',
      rootsOf(zonderTeken(form)),
      'Let op het teken bij het overbrengen. Breng je een term naar het linkerlid, dan krijgt die het andere teken.',
    ]);
  const out = [];
  for (const [id, wrong, m] of sets) {
    if (!wrong || wrong.some((x) => !Number.isFinite(x)) || Math.abs(wrong[0] - wrong[1]) < 0.02)
      continue;
    // Het goede antwoord, ook afgerond, mag nooit in de valkuil vallen, en een eerdere valkuil
    // geeft dan al een melding.
    if (
      zelfde(right, wrong) ||
      zelfde(
        right.map((x) => rd(x, 2)),
        wrong,
      )
    )
      continue;
    if (out.some((t) => t.f(wrong))) continue;
    out.push({ id, f: (v) => zelfde(v, wrong), m });
  }
  return out;
}

// --- 327 a, b en c aflezen ---

// a, b en c met ggd 1, zodat er niets te delen valt. Een term mag ontbreken, maar niet allebei.
function kiesAbc() {
  return until(
    () => [nz(-6, 6), coin() || coin() ? nz(-9, 9) : 0, coin() || coin() ? nz(-12, 12) : 0],
    (abc) => ggd3(abc) === 1 && (abc[1] || abc[2]),
  );
}
function s327abc() {
  const abc = kiesAbc(),
    form = herschrijf(abc),
    { L, R } = form,
    [a, b, c] = abc,
    eq = vergelijking(form),
    fout = zonderTeken(form),
    moved = [0, 1, 2].filter((i) => R[i]),
    ontbreekt = [0, 1, 2].filter((i) => !abc[i]).map((i) => (i === 1 ? 'x' : 'getal'));
  return {
    q: T(
      `Schrijf ${eq} in de vorm ax^2 + bx + c = 0. Breng daarvoor alle termen naar het {{lid|linkerlid}}. Wat zijn a, b en c?`,
    ),
    fields: [F('a =', a), F('b =', b), F('c =', c)],
    compact: true,
    hint: T(
      'Breng alle termen naar het {{lid|linkerlid}}, zodat rechts 0 staat. Een term die naar de andere kant gaat, krijgt het andere teken. Ontbreekt een term, dan is dat getal 0.',
    ),
    steps: [
      ...naarLinks(form, abc),
      ...ontbreekt.map((o) =>
        o === 'x'
          ? 'Er staat geen term met x, dus b = 0.'
          : 'Er staat geen getal zonder x, dus c = 0.',
      ),
      abcRegel(abc),
    ],
    traps: [
      {
        id: 'alles-naar-rechterlid',
        f: (v) => [0, 1, 2].every((i) => near(v[i], -abc[i])),
        m: 'Je hebt alle termen naar het rechterlid gebracht. Hier moeten ze naar het linkerlid, zodat rechts 0 staat. Dan houdt elke term van het linkerlid zijn teken.',
      },
      {
        id: 'teken-bij-overbrengen',
        f: (v) => moved.some((i) => near(v[i], fout[i])),
        m: 'Let op het teken bij het overbrengen. Breng je een term naar het linkerlid, dan krijgt die het andere teken.',
      },
    ],
    rek: 'simpel',
    // Vul een paar getallen in voor x: links min rechts geeft ax² + bx + c.
    v: () =>
      [-2, -1, 0, 1, 3].every((x) => near(at(L, x) - at(R, x), a * x * x + b * x + c)) && a !== 0,
  };
}

// --- 328 De discriminant berekenen ---

function s328discriminant() {
  const abc = kiesAbc(),
    [a, b, c] = abc,
    D = b * b - 4 * a * c,
    fouten = [
      b < 0 && [
        'kwadraat-teken',
        -b * b - 4 * a * c,
        `Een negatief getal in het kwadraat is positief: (${mn(b)})² = ${mn(b * b)}. Zet het tussen haakjes.`,
      ],
      a * c && [
        'teken-4ac',
        b * b + 4 * a * c,
        `Let op de tekens: −4 · ${mn(a)} · ${mn(c)} = ${mn(-4 * a * c)}. Min maal min is plus.`,
      ],
      b && [
        'kwadraat-keer-twee',
        2 * b - 4 * a * c,
        `Een kwadraat is een getal keer zichzelf: ${b < 0 ? `(${mn(b)})` : mn(b)}² = ${mn(b)} · ${mn(b)} = ${mn(b * b)}.`,
      ],
      a * c && ['vier-vergeten', b * b - a * c, 'Vergeet de 4 niet: D = b² − 4ac.'],
    ],
    traps = [];
  // Elke fout geeft een ander getal dan het goede antwoord en dan de andere fouten.
  const seen = [D];
  for (const t of fouten) {
    if (!t || seen.includes(t[1])) continue;
    seen.push(t[1]);
    const [id, w, m] = t;
    traps.push({ id, f: (v) => near(v[0], w), m });
  }
  return {
    q: T(
      `Gegeven is de vergelijking ${quad(abc)} = 0. Bereken de {{discriminant|discriminant}} D.`,
    ),
    fields: [F('D =', D)],
    hint: T(
      'Schrijf eerst a, b en c op, met hun teken. Bereken dan D = b^2 - 4ac. Zet een negatief getal tussen haakjes als je het kwadrateert.',
    ),
    steps: [abcRegel(abc), dRegel(abc)],
    traps,
    rek: 'simpel',
    // D = −4a · f(top): de functiewaarde bij x = −b/(2a), dus zonder b² − 4ac.
    v: () => near(-4 * a * at(abc, -b / (2 * a)), D, 1e-6),
  };
}

// --- 329 en 330 Oplossen met de abc-formule ---

const NAMES = ['f', 'g', 'h'];
// De vraag bij een vergelijking die je met de abc-formule oplost. soort is 'los' (al in de vorm
// ax² + bx + c = 0), 'herschrijf' (eerst alle termen naar links) of 'x-as' (snijpunten met de x-as).
function oplossen(abc, soort, benader) {
  const [a, b, c] = abc,
    D = b * b - 4 * a * c,
    form = soort === 'herschrijf' ? herschrijf(abc) : null,
    n = pick(NAMES),
    right = benader
      ? rootsOf(abc)
      : [Q(-b - Math.round(Math.sqrt(D)), 2 * a), Q(-b + Math.round(Math.sqrt(D)), 2 * a)].sort(
          (p, q) => p.n / p.d - q.n / q.d,
        ),
    rightV = right.map((r) => (typeof r === 'object' ? r.n / r.d : r)),
    fields = orFields(right, benader ? { n: 2 } : {}),
    rond = needRound(fields),
    start =
      soort === 'herschrijf'
        ? naarLinks(form, abc)
        : soort === 'x-as'
          ? [`${n}(x) = 0 geeft ${quad(abc)} = 0`]
          : [],
    q =
      soort === 'x-as'
        ? `De grafiek van ${n}(x) = ${quad(abc)} snijdt de x-as in twee punten. Bereken met de abc-formule de x-coördinaten van die punten.${rond}`
        : `Los op met de abc-formule: ${form ? vergelijking(form) : `${quad(abc)} = 0`}.${rond}`;
  // De vergelijking zoals in de vraag: links min rechts.
  const orig = (x) => (form ? at(form.L, x) - at(form.R, x) : at(abc, x));
  return {
    q: T(q),
    fields,
    hint: T(
      `${form ? 'Maak eerst het {{lid|rechterlid}} 0. ' : soort === 'x-as' ? `Op de x-as is y = 0, dus los ${n}(x) = 0 op. ` : ''}Schrijf a, b en c op en bereken D = b^2 - 4ac. Vul daarna de abc-formule in.${benader ? ' Laat de wortel staan en rond pas aan het eind af.' : ''}`,
    ),
    steps: [
      ...start,
      abcRegel(abc),
      dRegel(abc),
      ...abcRegels(abc),
      ...(benader
        ? [
            `Op de Rekenhulp zet je haakjes om de teller, zoals (${teller(b, '+', `√${D}`)}) : ${a < 0 ? `(${2 * a})` : 2 * a}.`,
          ]
        : []),
    ],
    traps: oplosTraps(abc, rightV, form),
    // Elke oplossing ingevuld in de vergelijking zoals die in de vraag staat, en twee verschillende.
    v: () =>
      rightV.every((x) => Math.abs(orig(x)) < 1e-6 * Math.max(1, Math.abs(x) ** 2)) &&
      !near(rightV[0], rightV[1]) &&
      (!benader || !Number.isInteger(Math.sqrt(D))),
  };
}

// Twee oplossingen die breuken mogen zijn: a(x − n1/m1)(x − n2/m2), met D een kwadraat.
function s329exact() {
  const soort = pick(['los', 'los', 'herschrijf', 'x-as']);
  const abc = until(
    () => {
      const s = pick([1, 1, 1, -1]),
        m1 = pick([1, 1, 2, 3]),
        m2 = pick([1, 2, 3, 4, 5]),
        n1 = ri(-9, 9),
        n2 = ri(-9, 9);
      return { s, m1, m2, n1, n2 };
    },
    ({ m1, m2, n1, n2 }) =>
      gcd(m1, n1) === 1 &&
      gcd(m2, n2) === 1 &&
      n1 * m2 !== n2 * m1 &&
      m1 * m2 <= 10 &&
      Math.abs(m1 * n2 + m2 * n1) <= 25 &&
      Math.abs(n1 * n2) <= 40 &&
      Math.abs(m1 * n2 - m2 * n1) <= 25,
  );
  const { s, m1, m2, n1, n2 } = abc;
  return oplossen([s * m1 * m2, -s * (m1 * n2 + m2 * n1), s * n1 * n2], soort, false);
}

// D is geen kwadraat: benaderen op twee decimalen.
function s330benaderen() {
  const soort = pick(['los', 'los', 'herschrijf', 'x-as']);
  const abc = until(
    () => [pick([1, 1, 2, 2, 3, 4, 5, -1, -1, -2, -3]), ri(-9, 9), nz(-12, 12)],
    ([a, b, c]) => {
      const D = b * b - 4 * a * c;
      return D > 0 && D <= 250 && !Number.isInteger(Math.sqrt(D)) && ggd3([a, b, c]) === 1;
    },
  );
  return oplossen(abc, soort, true);
}

// --- 331 Het aantal oplossingen ---

const AANTAL = ['geen oplossing', 'één oplossing', 'twee oplossingen'];
const CONCLUSIE = {
  2: 'D > 0, dus twee oplossingen.',
  1: 'D = 0, dus één oplossing.',
  0: 'D < 0, dus geen oplossing.',
};
function s331aantal() {
  const n = pick([2, 1, 0]);
  const abc =
    n === 1
      ? // D = 0: k(mx + p)², uitgewerkt.
        until(
          () => {
            const m = pick([1, 1, 2, 3]),
              p = nz(-7, 7),
              k = pick([1, 1, -1, 2, -2, 3]);
            return [k * m * m, 2 * k * m * p, k * p * p];
          },
          ([, b, c]) => Math.abs(b) <= 30 && Math.abs(c) <= 50,
        )
      : until(
          () => {
            const a = nz(-5, 5);
            // Bij geen oplossing hebben a en c hetzelfde teken.
            const c = n ? nz(-9, 9) : Math.sign(a) * ri(1, 12);
            return [a, ri(-9, 9), c];
          },
          ([a, b, c]) => {
            const D = b * b - 4 * a * c;
            return (n ? D > 0 : D < 0) && ggd3([a, b, c]) === 1;
          },
        );
  const [a, b, c] = abc,
    D = b * b - 4 * a * c,
    form = coin() && coin() ? herschrijf(abc) : null,
    eq = form ? vergelijking(form) : `${quad(abc)} = 0`;
  // Fouten in D: elk een ander getal dan D en dan de andere fout.
  const dFouten = [
    b < 0 && [
      'kwadraat-teken',
      -b * b - 4 * a * c,
      `Een negatief getal in het kwadraat is positief: (${mn(b)})² = ${mn(b * b)}.`,
    ],
    a * c && [
      'teken-4ac',
      b * b + 4 * a * c,
      `Let op de tekens: −4 · ${mn(a)} · ${mn(c)} = ${mn(-4 * a * c)}.`,
    ],
  ]
    .filter(Boolean)
    .filter(([, w], i, all) => w !== D && all.findIndex((t) => t[1] === w) === i);
  const WAAROM = {
    2: 'D > 0, dus twee oplossingen: √D is dan groter dan 0, en −b + √D en −b − √D zijn verschillend.',
    1: 'D = 0, dus één oplossing: −b + 0 en −b − 0 geven dezelfde x.',
    0: 'D < 0, dus geen oplossing: uit een negatief getal kun je geen wortel trekken.',
  };
  return {
    q: T(
      `Hoeveel oplossingen heeft de vergelijking ${eq}? Bereken eerst de {{discriminant|discriminant}} D.`,
    ),
    fields: [
      F('D =', D),
      {
        sel: AANTAL,
        a: AANTAL[n],
        pre: 'De vergelijking heeft',
        label: 'Aantal oplossingen',
        br: true,
      },
    ],
    hint: T(
      `${form ? 'Maak eerst het {{lid|rechterlid}} 0. ' : ''}Bereken D = b^2 - 4ac. Is D positief, 0 of negatief?`,
    ),
    steps: [...(form ? naarLinks(form, abc) : []), abcRegel(abc), dRegel(abc), CONCLUSIE[n]],
    traps: [
      ...dFouten.map(([id, w, m]) => ({ id, f: (v) => near(v[0], w), m })),
      {
        id: 'aantal-bij-d',
        f: (v) => near(v[0], D) && v[1] !== AANTAL[n],
        m: WAAROM[n],
      },
    ],
    rek: 'simpel',
    // Het aantal via de top van de parabool, zonder D.
    v: () => aantalViaTop(abc) === n && Math.sign(D) === Math.sign(n - 1),
  };
}

// --- 332 Een parameter ---

// Per aantal oplossingen: de zin in de uitwerking, het teken bij D en de woorden in de vraag.
const VOORWAARDE = {
  twee: ['Twee oplossingen, dus D > 0.', '>', 'twee oplossingen'],
  geen: ['Geen oplossing, dus D < 0.', '<', 'geen oplossing'],
  een: ['Eén oplossing, dus D = 0.', '=', 'één oplossing'],
};
const keerOm = { '<': '>', '>': '<' };
function s332parameter() {
  const soort = pick(['twee', 'twee', 'geen', 'geen', 'een', 'een-b']);
  if (soort === 'een-b') return parameterB();
  const { a, b, g } = until(
    () => {
      const a = pick([1, 1, 2, 3, 4, -1, -2, -3]),
        b = nz(-10, 10);
      return { a, b, g: (b * b) / (4 * a) };
    },
    ({ g }) => isNice(g, 2) && Math.abs(g) <= 30,
  );
  const [zin, rel, wat] = VOORWAARDE[soort],
    k = -4 * a,
    sq = b < 0 ? `(${b})^2` : `${b}^2`,
    dp = `${b * b} ${k < 0 ? '-' : '+'} ${Math.abs(k)}p`,
    // D = b² + kp. Bij delen door k klapt het teken om als k negatief is.
    sign = rel === '=' ? '=' : k < 0 ? keerOm[rel] : rel,
    eq = `${quad([a, b, 0])} + p = 0`;
  const ongelijk = rel !== '=';
  const fields = ongelijk ? [{ sel: ['<', '>'], a: sign, pre: 'p' }, F('', g)] : [F('p =', g)];
  const gi = ongelijk ? 1 : 0;
  const traps = [
    {
      id: 'teken-fout-in-d',
      f: (v) => near(v[gi], -g),
      m: `Let op het teken in D = b² − 4ac. Met a = ${mn(a)} en c = p is −4ac = ${mn(k)}p.`,
    },
  ];
  if (ongelijk)
    traps.unshift(
      k < 0
        ? {
            id: 'teken-niet-omgeklapt',
            f: (v) => near(v[1], g) && v[0] !== sign,
            m: `Het getal klopt. Kijk nog eens naar het teken: je deelt door ${mn(k)}, een negatief getal, dus het ongelijkheidsteken klapt om.`,
          }
        : {
            id: 'verkeerde-voorwaarde',
            f: (v) => near(v[1], g) && v[0] !== sign,
            m: 'Het getal klopt, maar het teken niet. Bij twee oplossingen hoort D > 0, en bij geen oplossing D < 0.',
          },
    );
  const doel = { twee: 2, geen: 0, een: 1 }[soort];
  const klopt = (p) => (sign === '<' ? p < g : sign === '>' ? p > g : near(p, g));
  return {
    q: T(`Gegeven is de vergelijking ${eq}. Voor welke p heeft de vergelijking ${wat}?`),
    fields,
    compact: ongelijk,
    hint: T(
      `Schrijf a, b en c op, met c = p. Druk D uit in p en los D ${rel} 0 op.${ongelijk ? ' Deel je door een negatief getal, dan klapt het ongelijkheidsteken om.' : ''}`,
    ),
    steps: [
      `a = ${a}, b = ${b} en c = p`,
      `D = ${sq} - 4*${a}*p = ${dp}`,
      zin,
      `${dp} ${rel} 0`,
      `${k}p ${rel} ${-b * b}`,
      ...(ongelijk ? [`Delen door ${k}, dus ${rel} ${k < 0 ? 'klapt om' : 'klapt niet om'}.`] : []),
      `p ${sign} ${d(g)}`,
      `Dus voor p ${sign} ${d(g)} heeft de vergelijking ${wat}.`,
    ],
    traps,
    rek: 'simpel',
    // Rond de grens, via de top van de parabool en zonder D: klopt het aantal oplossingen?
    v: () =>
      [-1, -0.5, -0.1, 0, 0.1, 0.5, 1].every(
        (t) => (aantalViaTop([a, b, g + t]) === doel) === klopt(g + t),
      ),
  };
}
// Eén oplossing met p als b: x² + px + c = 0 geeft p² = 4ac.
function parameterB() {
  const [a, c, k] = until(
    () => {
      const a = pick([1, 1, 2, 3, 4, -1, -2]),
        c = Math.sign(a) * ri(1, 25),
        k = Math.sqrt(4 * a * c);
      return [a, c, k];
    },
    ([, , k]) => Number.isInteger(k) && k <= 20,
  );
  const v4 = 4 * a * c,
    // Tussen p en x een teken zonder breedte, zodat T ze als twee letters zet.
    eq = `${quad([a, 0, 0])} + p​x ${c < 0 ? '-' : '+'} ${Math.abs(c)} = 0`;
  return {
    q: T(`Gegeven is de vergelijking ${eq}. Voor welke p heeft de vergelijking één oplossing?`),
    fields: orFields([-k, k], { xn: 'p' }),
    hint: T('Schrijf a, b en c op, met b = p. Druk D uit in p en los D = 0 op.'),
    steps: [
      `a = ${a}, b = p en c = ${c}`,
      `D = p^2 - 4*${a}*${c} = p^2 - ${v4}`,
      VOORWAARDE.een[0],
      `p^2 - ${v4} = 0`,
      `p^2 = ${v4}`,
      `p = ${-k} ∨ p = ${k}`,
      `Dus voor p = ${-k} en voor p = ${k} heeft de vergelijking één oplossing.`,
    ],
    traps: [
      {
        id: 'wortel-vergeten',
        f: (v) => zelfde(v, [-v4, v4]),
        m: `Je bent bij p² = ${v4} gestopt. Neem nog de wortel: p = ${k} of p = −${k}.`,
      },
      {
        id: 'een-oplossing-vergeten',
        f: (v) => near(v[0], v[1]) && near(Math.abs(v[0]), k),
        m: `p² = ${v4} heeft twee oplossingen: p = ${k} en p = −${k}.`,
      },
    ],
    rek: 'simpel',
    // Met p = ±k ligt de top van de parabool op de x-as, en met een p ertussen niet.
    v: () => [-k, k].every((p) => aantalViaTop([a, p, c]) === 1) && aantalViaTop([a, 0, c]) === 0,
  };
}

// --- 333 Eén oplossing gegeven ---

function s333gegeven() {
  const { a, r1, r2, k } = until(
    () => {
      const m = pick([1, 1, 2, 3]),
        s = pick([1, 1, -1]),
        r1 = nz(-6, 6),
        n = nz(-9, 9);
      return { a: s * m, r1, r2: Q(n, m), k: pick([1, 2]) };
    },
    ({ a, r1, r2 }) => {
      const x2 = r2.n / r2.d,
        b = -a * (r1 + x2),
        c = a * r1 * x2;
      return (
        Number.isInteger(b) &&
        Number.isInteger(c) &&
        b !== 0 &&
        c !== 0 &&
        !near(r1, x2) &&
        Math.abs(b) <= 20 &&
        Math.abs(c) <= 40
      );
    },
  );
  const x2 = r2.n / r2.d,
    abc = [a, -a * (r1 + x2), a * r1 * x2].map((x) => Math.round(x)),
    p = abc[k],
    eq = `${[0, 1, 2]
      .map((i) => (i === k ? [null, i] : [abc[i], i]))
      .map(([c, i], j) => {
        const t = c === null ? (i === 1 ? 'p​x' : 'p') : term(Math.abs(c), i);
        return j ? `${c < 0 ? '-' : '+'} ${t}` : `${c < 0 ? '-' : ''}${t}`;
      })
      .join(' ')} = 0`,
    fields = [F('p =', p), { ...F('De andere oplossing: x =', r2), br: true }];
  return {
    q: T(`De vergelijking ${eq} heeft de oplossing x = ${r1}. Bereken p en de andere oplossing.`),
    fields,
    hint: T(
      `Vul x = ${r1} in en bereken p. Los daarna de vergelijking met die p op met de abc-formule.`,
    ),
    steps: [
      `Vul x = ${r1} in.`,
      ...unknownSteps(abc, k, r1, 0),
      `Dus de vergelijking is ${quad(abc)} = 0.`,
      abcRegel(abc),
      dRegel(abc),
      ...abcRegels(abc),
      `De andere oplossing is x = ${fr(r2)}.`,
    ],
    traps: [
      ...unknownTraps(abc, k, r1, 0, 0),
      {
        id: 'gegeven-oplossing',
        f: (v) => near(v[1], r1),
        m: `x = ${mn(r1)} was al gegeven. Los de vergelijking met jouw p op en neem de andere oplossing.`,
      },
      ...(!near(-x2, r1) && !near(-x2, x2)
        ? [
            {
              id: 'teken-b',
              f: (v) => near(v[1], -x2),
              m: 'Let op het teken van b. In de abc-formule staat −b.',
            },
          ]
        : []),
    ],
    // De gegeven oplossing klopt, en de som en het product van de oplossingen zijn −b/a en c/a.
    v: () =>
      near(at(abc, r1), 0) &&
      near(r1 + x2, -abc[1] / abc[0]) &&
      near(r1 * x2, abc[2] / abc[0]) &&
      abc[k] === p,
  };
}

export default {
  slug: 'de-abc-formule',
  title: 'De abc-formule',
  intro:
    'Niet elke kwadratische vergelijking kun je ontbinden in factoren. Met de abc-formule los je elke vergelijking ax^2 + bx + c = 0 op. Je leert ook benaderen, aan de discriminant zien hoeveel oplossingen er zijn en rekenen met een parameter.',
  description:
    'Kwadratische vergelijkingen oplossen met de abc-formule oefenen: de discriminant, benaderen, het aantal oplossingen en een parameter. Havo 3, gratis.',
  videos: {},
  skills: [
    [327, 'a, b en c aflezen', s327abc],
    [328, 'De discriminant berekenen', s328discriminant],
    [329, 'Oplossen met de abc-formule', s329exact],
    [330, 'Oplossingen benaderen', s330benaderen],
    [331, 'Het aantal oplossingen', s331aantal],
    [332, 'Vergelijking met een parameter', s332parameter],
    [333, 'Eén oplossing gegeven', s333gegeven, 'uitdaging'],
  ],
  learn: [
    {
      t: 'De abc-formule',
      p: [
        T(
          'Een {{kwadratische-vergelijking|kwadratische vergelijking}} die je niet makkelijk kunt ontbinden, los je op met de abc-formule. Daarvoor schrijf je de vergelijking als ax^2 + bx + c = 0.',
        ),
        T(
          'Het getal D = b^2 - 4ac heet de {{=discriminant|discriminant}}. De oplossingen zijn x = {-b + √D/2a} ∨ x = {-b - √D/2a}.',
        ),
      ],
      how: [
        T('Schrijf de vergelijking als ax^2 + bx + c = 0.'),
        'Schrijf a, b en c op.',
        T('Bereken D = b^2 - 4ac.'),
        T('Bereken x = {-b + √D/2a} ∨ x = {-b - √D/2a}.'),
      ],
      ex: {
        q: T('Los op: 2x^2 + 7x = 4'),
        steps: [
          'Breng 4 naar het linkerlid. Daarbij verandert 4 in -4.',
          '2x^2 + 7x - 4 = 0',
          'a = 2, b = 7 en c = -4',
          'D = 7^2 - 4*2*-4 = 49 + 32 = 81',
          'x = {-7 + √81/2*2} ∨ x = {-7 - √81/2*2}',
          'x = {-7 + 9/4} ∨ x = {-7 - 9/4}',
          'x = {2/4} ∨ x = -{16/4}',
          'x = {1/2} ∨ x = -4',
        ],
      },
      watch: T(
        'Let op het teken van b. Is b = -5, dan begint de teller met 5. En een negatief getal kwadrateer je tussen haakjes: (-5)^2 = 25.',
      ),
    },
    {
      t: 'Benaderen',
      p: [
        T(
          'Is D geen kwadraat, zoals 28, dan komt √D niet mooi uit. Laat de wortel dan eerst staan. Rond pas in de laatste regel af, met het teken ≈.',
        ),
      ],
      ex: {
        q: T('Los op: x^2 + 4x - 3 = 0. Rond af op twee decimalen.'),
        steps: [
          'a = 1, b = 4 en c = -3',
          'D = 4^2 - 4*1*-3 = 16 + 12 = 28',
          'x = {-4 + √28/2*1} ∨ x = {-4 - √28/2*1}',
          'x = {-4 + √28/2} ∨ x = {-4 - √28/2}',
          'x ≈ 0,65 ∨ x ≈ -4,65',
        ],
      },
      watch: T(
        'Op de Rekenhulp zet je haakjes om de teller: (-4 + √28) : 2. Anders deel je alleen √28 door 2.',
      ),
    },
    {
      t: 'Het aantal oplossingen',
      p: [
        'Aan D zie je hoeveel oplossingen de vergelijking heeft.',
        T('Is D > 0, dan zijn er twee oplossingen.'),
        T('Is D = 0, dan is er één oplossing, want -b + 0 en -b - 0 zijn hetzelfde.'),
        T(
          'Is D < 0, dan is er geen oplossing, want uit een negatief getal kun je geen wortel trekken.',
        ),
      ],
      ex: {
        q: T('Hoeveel oplossingen heeft 3x^2 - 2x + 4 = 0?'),
        steps: [
          'a = 3, b = -2 en c = 4',
          'D = (-2)^2 - 4*3*4 = 4 - 48 = -44',
          'D < 0, dus geen oplossing.',
        ],
      },
      watch: 'Bij D = 0 is er maar één oplossing. Schrijf die niet twee keer op.',
    },
    {
      t: 'Een parameter',
      p: [
        T(
          "In x^2 - 4x + p = 0 staat een letter p. Zo'n letter heet een {{=parameter|parameter}}. Voor elke waarde van p is het een andere vergelijking, met een eigen D.",
        ),
        T(
          'Wil je weten voor welke p er twee, één of geen oplossingen zijn? Druk D dan uit in p en los D > 0, D = 0 of D < 0 op.',
        ),
      ],
      ex: {
        q: T('Voor welke p heeft 5x^2 + 10x + p = 0 twee oplossingen?'),
        steps: [
          'a = 5, b = 10 en c = p',
          'D = 10^2 - 4*5*p = 100 - 20p',
          'Twee oplossingen, dus D > 0.',
          '100 - 20p > 0',
          '-20p > -100',
          'Delen door -20, dus > klapt om.',
          'p < 5',
          'Dus voor p < 5 heeft de vergelijking twee oplossingen.',
        ],
      },
      watch: 'Deel je door een negatief getal, dan klapt het ongelijkheidsteken om.',
    },
    {
      t: 'Eén oplossing gegeven',
      p: [
        T(
          'Weet je één oplossing, vul die dan in voor x. Dan houd je een vergelijking met p over. Los daarna de vergelijking met die p op, dan vind je de andere oplossing.',
        ),
      ],
      ex: {
        q: T(
          'De vergelijking x^2 + p​x - 12 = 0 heeft de oplossing x = 2. Bereken p en de andere oplossing.',
        ),
        steps: [
          'Vul x = 2 in.',
          '2^2 + p*2 - 12 = 0',
          '4 + 2p - 12 = 0',
          '2p - 8 = 0',
          '2p = 8',
          'p = 4',
          'Dus de vergelijking is x^2 + 4x - 12 = 0.',
          'a = 1, b = 4 en c = -12',
          'D = 4^2 - 4*1*-12 = 16 + 48 = 64',
          'x = {-4 + √64/2*1} ∨ x = {-4 - √64/2*1}',
          'x = {4/2} ∨ x = -{12/2}',
          'x = 2 ∨ x = -6',
          'De andere oplossing is x = -6.',
        ],
      },
    },
  ],
};
