// Onderwerp: De handigste manier. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
import { ri, nz, pick, coin, gcd, Q, near, rd, isNice, d, until } from '../math.js';
import {
  F,
  orFields,
  quad,
  byFactor,
  close,
  intRoots,
  solveSteps,
  scaleText,
  mn,
  rootsOf,
  zelfde,
  term,
  rij,
  lijst,
  abcRegel,
  dRegel,
  teller,
  formule,
  abcRegels,
  zonderTeken,
  RF,
  needRound,
  vast,
} from './shared.js';
import { geo } from '../figures.js';
import { T } from '../typeset.js';
import { TS } from '../tussenstappen.js';

// De grootste gemeenschappelijke deler van a, b en c.
const ggd3 = ([a, b, c]) => gcd(gcd(a, b), c);
// De waarde van ax² + bx + c bij x = s.
const at = ([a, b, c], s) => a * s * s + b * s + c;
// Een vergelijking als gewone tekst, voor een schermlezer: x² en een echt minteken.
const plat = (s) => s.replace(/\^2/g, '²').replace(/\*/g, ' · ').replace(/-/g, '−');

// --- Termen en vergelijkingen als tekst ---

// De volgorde van de termen in een lid, als plekken in [a, b, c]: [0, 1, 2] is ax² + bx + c.
const ORDERS = [
  [0, 1, 2],
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [2, 0, 1],
];
const lidTekst = (L, o = [0, 1, 2]) => rij(o.filter((i) => L[i]).map((i) => [L[i], i])) || '0';
const vergelijking = ({ L, R, oL, oR }) => `${lidTekst(L, oL)} = ${lidTekst(R, oR)}`;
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
    // Het x²-deel blijft links, zodat de vergelijking niet met -x^2 = ... begint, en geen getal
    // wordt groter dan 15, of dan het getal zelf.
    ({ L, R }) =>
      R.some((x) => x) &&
      L[0] > 0 &&
      abc.every((t, i) => Math.max(Math.abs(L[i]), Math.abs(R[i])) <= Math.max(15, Math.abs(t))),
  );
}
// De stappen naar ax² + bx + c = 0: de termen van het rechterlid naar links, en zo nodig daarna
// gelijksoortige termen samen.
function naarLinks({ L, R, oL, oR }, abc) {
  const moved = oR.filter((i) => R[i]);
  if (!moved.length) return [];
  const ts = moved.map((i) => term(R[i], i)),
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
// --- De drie methoden ---

const KW = 'x² = c',
  ONT = 'ontbinden in factoren',
  ABC = 'de abc-formule',
  METHODEN = [KW, ONT, ABC];
// De methode volgens de vuistregels, in deze volgorde: 1 is het te herleiden tot x² = c (geen term
// met x)? 2 lukt ontbinden (geen getal zonder x, of na delen door a twee gehele getallen bij de
// product-som-methode)? 3 anders de abc-formule. abc is ax² + bx + c = 0 na het herleiden.
function methodeVan([a, b, c]) {
  if (!b) return KW;
  if (!c) return ONT;
  return b % a === 0 && c % a === 0 && intRoots([1, b / a, c / a]) ? ONT : ABC;
}
// Hetzelfde voor de controle v, maar anders gerekend: lees a, b en c af door 0, 1 en −1 in te vullen
// in links min rechts, en zoek een gehele oplossing door gehele getallen te proberen.
function methodeV(f) {
  const c = f(0),
    a = (f(1) + f(-1)) / 2 - c,
    b = (f(1) - f(-1)) / 2;
  if (near(b, 0)) return KW;
  if (near(c, 0)) return ONT;
  if (!Number.isInteger(b / a) || !Number.isInteger(c / a)) return ABC;
  for (let r = -100; r <= 100; r++) if (near(f(r), 0)) return ONT;
  return ABC;
}

// --- De abc-formule, zoals in De abc-formule ---

// --- Oplossen met de handigste manier ---

// De regels bij x² = k: x = √k ∨ x = −√k, en dan uitgerekend of benaderd.
function wortelRegels(k) {
  if (k < 0) return [`Een kwadraat is nooit negatief, dus x^2 = ${k} heeft geen oplossing.`];
  if (!k) return ['x = 0'];
  const s = Math.sqrt(k),
    out = [`x = √${k} ∨ x = -√${k}`];
  out.push(
    Number.isInteger(s) ? `x = ${s} ∨ x = -${s}` : `x ≈ ${d(rd(s, 2))} ∨ x ≈ -${d(rd(s, 2))}`,
  );
  return out;
}
// De stappen vanaf ax² + bx + c = 0 (met b niet 0) tot de oplossingen: eerst delen als dat kan, dan
// ontbinden of de abc-formule. Geeft de stappen, de oplossingen van klein naar groot, de methode en
// de vergelijking na het delen.
function losOp(abc) {
  const [a, b, c] = abc,
    methode = methodeVan(abc),
    out = [];
  // Delen door a als dat zonder breuken kan, anders door de gemeenschappelijke deler (met het teken
  // van a, zodat er een positief getal voor x² staat).
  const k = b % a === 0 && c % a === 0 ? a : Math.sign(a) * ggd3(abc),
    N = abc.map((t) => t / k);
  if (k !== 1) out.push(scaleText(Q(k)), `${quad(N)} = 0`);
  let sols;
  if (methode === ONT) {
    const fs = N[2]
      ? intRoots(N).map((r) => [1, -r])
      : [
          [1, 0],
          [N[0], N[1]],
        ];
    out.push(...solveSteps([...fs].sort(byFactor)));
    sols = fs.map(([m, n]) => -n / m);
  } else {
    out.push(abcRegel(N), dRegel(N), ...abcRegels(N));
    sols = rootsOf(N);
  }
  return { steps: out, sols: sols.sort((p, q) => p - q), methode, N };
}
// De oplossingen van x² = k als getallen, van klein naar groot.
const wortels = (k) => [-Math.sqrt(k), Math.sqrt(k)];

// --- Valkuilen ---

// Verzamelt valkuilen voor de oplossingen. Een valkuil met de goede oplossingen (ook afgerond) of met
// getallen waar al een eerdere valkuil bij hoort, komt er niet bij.
function valkuilen(right) {
  const out = [];
  return {
    out,
    set(id, wrong, m) {
      if (!wrong || wrong.some((x) => !Number.isFinite(x)) || near(wrong[0], wrong[1])) return;
      if (
        zelfde(right, wrong) ||
        zelfde(
          right.map((x) => rd(x, 2)),
          wrong,
        )
      )
        return;
      if (out.some((t) => t.f(wrong))) return;
      out.push({ id, f: (v) => zelfde(v, wrong), m });
    },
    add(t) {
      out.push(t);
    },
  };
}
// De valkuilen bij het oplossen van ax² + bx + c = 0 met de handigste manier. form is de
// vergelijking zoals in de vraag, als er termen van het rechterlid naar links moesten.
// Bij een product dat al ontbonden is, zijn alleen de valkuilen van ontbinden nodig.
function oplosValkuilen(abc, sols, form, product = false) {
  const V = valkuilen(sols),
    methode = product ? ONT : methodeVan(abc);
  if (methode === KW) {
    const k = -abc[2] / abc[0],
      s = Math.sqrt(k);
    V.add({
      id: 'een-oplossing-vergeten',
      f: (v) => close(v[0], v[1]) && (close(v[0], s) || close(v[0], -s)),
      m: `x² = ${mn(k)} heeft twee oplossingen: √${mn(k)} en −√${mn(k)}. Ook een negatief getal in het kwadraat geeft ${mn(k)}.`,
    });
    V.set(
      'wortel-vergeten',
      [-k, k],
      `Je bent bij x² = ${mn(k)} gestopt. Neem nog de wortel: x = √${mn(k)} ∨ x = −√${mn(k)}.`,
    );
    if (abc[0] !== 1 && abc[0] !== -1)
      V.set(
        'niet-gedeeld',
        wortels(-abc[2] * Math.sign(abc[0])),
        `Deel eerst door ${mn(Math.abs(abc[0]))}, zodat er x² = ... staat. Neem daarna pas de wortel.`,
      );
  } else {
    const { N } = product ? { N: abc } : losOp(abc);
    if (methode === ONT) {
      V.set(
        'teken-omgedraaid',
        sols.map((x) => -x),
        'Let op het teken: x + 3 = 0 geeft x = −3, want −3 + 3 = 0. Vul je oplossingen in om te controleren.',
      );
      const r = sols.find((x) => !near(x, 0));
      if (sols.some((x) => near(x, 0)))
        V.add({
          id: 'nul-vergeten',
          f: (v) => !v.some((y) => near(y, 0)) && v.some((y) => close(y, r)),
          m: 'Je mist de oplossing x = 0. Deel niet door x, want dan raak je die kwijt. Haal x buiten haakjes.',
        });
    } else {
      const [a, b, c] = N,
        D = b * b - 4 * a * c,
        w = Math.sqrt(D),
        metD = (E) =>
          E > 0 ? [(-b - Math.sqrt(E)) / (2 * a), (-b + Math.sqrt(E)) / (2 * a)] : null;
      V.set(
        'teken-b',
        [(b + w) / (2 * a), (b - w) / (2 * a)],
        `Let op het teken van b. In de abc-formule staat −b: bij b = ${mn(b)} begint de teller met ${mn(-b)}.`,
      );
      V.set(
        'alleen-wortel-gedeeld',
        [-b + w / (2 * a), -b - w / (2 * a)],
        'Deel de hele teller door 2a, niet alleen de wortel. Op de Rekenhulp zet je haakjes om de teller.',
      );
      V.set(
        'noemer-a',
        [(-b + w) / a, (-b - w) / a],
        `De noemer is 2a, dus 2 · ${mn(a)} = ${mn(2 * a)}.`,
      );
      if (b < 0)
        V.set(
          'kwadraat-teken',
          metD(-b * b - 4 * a * c),
          `Een negatief getal in het kwadraat is positief: (${mn(b)})² = ${mn(b * b)}. Zet het tussen haakjes.`,
        );
      V.set(
        'teken-4ac',
        metD(b * b + 4 * a * c),
        `Let op de tekens in D = b² − 4ac: −4 · ${mn(a)} · ${mn(c)} = ${mn(-4 * a * c)}.`,
      );
    }
  }
  if (form)
    V.set(
      'teken-bij-overbrengen',
      rootsOf(zonderTeken(form)),
      'Let op het teken bij het overbrengen. Breng je een term naar het andere lid, dan krijgt die het andere teken.',
    );
  return V.out;
}
// De valkuilen bij het kiezen van een methode. goed[i] is de goede methode in veld i, en een fout
// noemen we bij elk veld waar hij gemaakt is.
function keuzeValkuilen(goed, velden) {
  const fout = (moet, gekozen) => (v) =>
    velden.some((i, j) => goed[j] === moet && gekozen.includes(v[i]));
  const out = [];
  if (goed.includes(KW))
    out.push({
      id: 'x-kwadraat-is-c-kan',
      f: fout(KW, [ONT, ABC]),
      m: 'Kijk eerst of je de vergelijking kunt herleiden tot x² = c. Dat kan als er na het herleiden geen term met x overblijft. Dan is x² = c het snelst, ook als ontbinden kan.',
    });
  if (goed.some((m) => m !== KW))
    out.push({
      id: 'geen-x-kwadraat-is-c',
      f: (v) => velden.some((i, j) => goed[j] !== KW && v[i] === KW),
      m: 'x² = c kan alleen als er na het herleiden geen term met x overblijft. Hier blijft er een term met x staan.',
    });
  if (goed.includes(ONT))
    out.push({
      id: 'ontbinden-kan',
      f: fout(ONT, [ABC]),
      m: 'De abc-formule werkt altijd, maar hier lukt ontbinden in factoren, en dat is sneller. Gebruik de abc-formule alleen als het niet anders kan.',
    });
  if (goed.includes(ABC))
    out.push({
      id: 'ontbinden-lukt-niet',
      f: fout(ABC, [ONT]),
      m: 'Hier lukt ontbinden niet: er zijn geen twee gehele getallen met het goede product en de goede som, of je krijgt breuken als je door het getal voor x² deelt. Gebruik dan de abc-formule.',
    });
  return out;
}

// --- Vergelijkingen maken ---

// Een vergelijking die je herleidt tot x² = k, met a het getal voor x². Geeft L en R met L = R, en de
// stappen tot en met x² = k.
function kwadraatVorm(a, k) {
  const ak = a * k;
  const { L, R, o } = until(
    () => {
      const soort = pick(['direct', 'plus', 'plus', 'min', 'twee', 'x-weg']),
        p = nz(-20, 20);
      if (soort === 'direct') return { L: [a, 0, 0], R: [0, 0, ak] };
      if (soort === 'plus') return { L: [a, 0, p], R: [0, 0, ak + p] };
      // p − ax² = q, met het getal vooraan.
      if (soort === 'min')
        return { L: [-a, 0, Math.abs(p) + 10], R: [0, 0, Math.abs(p) + 10 - ak], o: [2, 1, 0] };
      if (soort === 'twee') {
        const b = ri(1, 4);
        return { L: [a + b, 0, p], R: [b, 0, ak + p] };
      }
      const m = nz(-9, 9);
      return { L: [a, m, p], R: [0, m, ak + p] };
    },
    ({ L, R }) =>
      L[0] !== 0 &&
      [...L, ...R].every((t) => Math.abs(t) <= 99) &&
      (R[2] !== 0 || R[0] !== 0 || R[1] !== 0),
  );
  const tekst = `${lidTekst(L, o)} = ${lidTekst(R)}`,
    A = L[0] - R[0],
    C = R[2] - L[2],
    out = [];
  let vorig = tekst;
  if (L[1]) {
    vorig = `${lidTekst([L[0], 0, L[2]])} = ${lidTekst([R[0], 0, R[2]])}`;
    out.push(`Aan beide kanten staat ${term(L[1], 1)}. Die termen vallen tegen elkaar weg.`, vorig);
  }
  const regel = `${term(A, 0)} = ${C}`;
  if (regel !== vorig) out.push(regel);
  if (A !== 1) out.push(`x^2 = ${k}`);
  return { L, R, tekst, abc: [A, 0, -C], stappen: out };
}
// Een vergelijking bij een methode. Met exact zijn er twee oplossingen die mooi uitkomen of die je
// op twee decimalen afrondt, en bij x² = c is c positief. Geeft de tekst, L en R, abc = L − R, de
// stappen tot ax² + bx + c = 0 (of tot x² = c) en of het een product is.
function maakVergelijking(methode, exact) {
  if (methode === KW) {
    const { a, k } = until(
      () => ({
        a: pick([1, 1, 1, 2, 3, 4, 5]),
        k: exact || coin() || coin() ? (coin() ? ri(1, 12) ** 2 : ri(2, 60)) : -ri(1, 20),
      }),
      ({ a, k }) => Math.abs(a * k) <= 99,
    );
    return { ...kwadraatVorm(a, k), k, form: null };
  }
  let abc;
  if (methode === ONT) {
    const soort = pick(['x', 'som', 'som', 'product']);
    if (soort === 'product') {
      // (x + p)(mx + n) = 0: het linkerlid is al ontbonden.
      const fs = until(
        () => [
          [1, nz(-9, 9)],
          [pick([1, 2, 4, 5]), nz(-9, 9)],
        ],
        ([[, p], [m, n]]) => gcd(m, n) === 1 && !near(-p, -n / m) && !near(p, -n / m),
      );
      const [[, p], [m, n]] = fs,
        rij = [...fs].sort(byFactor);
      return {
        tekst: `${rij.map(([u, w]) => `(${quad([0, u, w])})`).join('')} = 0`,
        L: [m, p * m + n, p * n],
        R: [0, 0, 0],
        abc: [m, p * m + n, p * n],
        stappen: [],
        fs: rij,
        form: null,
      };
    }
    abc =
      soort === 'x'
        ? until(
            () => [pick([1, 1, 2, 3, 4, 5]), nz(-12, 12), 0],
            ([a, b]) => gcd(a, b) === 1,
          )
        : until(
            () => {
              const k = pick([1, 1, 1, 1, 2, 3, -1]),
                r = nz(-9, 9),
                s = nz(-9, 9);
              return [k, -k * (r + s), k * r * s];
            },
            ([k, b, c]) => b !== 0 && c !== 0 && intRoots([1, b / k, c / k]) && Math.abs(c) <= 60,
          );
  } else {
    abc = until(
      () => [pick([1, 1, 2, 2, 3, 4, 5, -1, -2]), nz(-9, 9), nz(-12, 12)],
      (t) => {
        const r = rootsOf(t);
        return (
          r &&
          ggd3(t) === 1 &&
          methodeVan(t) === ABC &&
          (!exact ||
            r.every((x) => isNice(x, 2)) ||
            !Number.isInteger(Math.sqrt(t[1] ** 2 - 4 * t[0] * t[2])))
        );
      },
    );
  }
  const form = coin() ? herschrijf(abc) : null;
  return {
    tekst: form ? vergelijking(form) : `${quad(abc)} = 0`,
    L: form ? form.L : abc,
    R: form ? form.R : [0, 0, 0],
    abc,
    stappen: form ? naarLinks(form, abc) : [],
    form,
  };
}
// Links min rechts, voor de controle v.
const verschil = (e) => (x) => at(e.L, x) - at(e.R, x);
// De oplossingen en de stappen bij een vergelijking uit maakVergelijking: voor zijn de stappen van
// het herleiden, na die van het oplossen.
function oplossing(e) {
  if (e.k != null) return { sols: wortels(e.k), voor: e.stappen, na: wortelRegels(e.k) };
  if (e.fs)
    return {
      sols: e.fs.map(([m, n]) => -n / m).sort((p, q) => p - q),
      voor: [],
      na: solveSteps(e.fs).slice(1),
    };
  const r = losOp(e.abc);
  return { sols: r.sols, voor: e.stappen, na: r.steps };
}
// Waarom deze methode het handigst is, in één regel.
function waarom(e, methode) {
  const [a, b, c] = e.abc;
  if (methode === KW)
    return e.L[1]
      ? `De termen met x vallen weg, dus je herleidt tot x^2 = ${-c / a}: ${KW}.`
      : `Er staat geen term met x, dus je herleidt tot x^2 = ${-c / a}: ${KW}.`;
  if (methode === ONT) {
    if (e.fs) return `Het linkerlid is al ontbonden en het rechterlid is 0: ${ONT}.`;
    if (!c) return `${quad(e.abc)} = 0 heeft geen getal zonder x. Haal x buiten haakjes: ${ONT}.`;
    const [p, q] = intRoots([1, b / a, c / a]).map((r) => -r);
    return `${a !== 1 ? `Na delen door ${a} staat er ${quad([1, b / a, c / a])} = 0. ` : ''}De getallen ${p} en ${q} hebben product ${c / a} en som ${b / a}: ${ONT}.`;
  }
  if (b % a === 0 && c % a === 0) {
    const [B, C] = [b / a, c / a];
    return `${a !== 1 ? `Na delen door ${a} staat er ${quad([1, B, C])} = 0. ` : ''}Er zijn geen twee gehele getallen met product ${C} en som ${B}: ${ABC}.`;
  }
  return `Als je alle termen door ${a} deelt, krijg je breuken. Ontbinden lukt dus niet: ${ABC}.`;
}

// --- 345 x² = c ---

const AANTAL = ['geen oplossing', 'één oplossing', 'twee oplossingen'];
function s345kwadraat() {
  if (coin() && coin()) return kwadraatAantal();
  const { a, k } = until(
    () => ({ a: pick([1, 1, 2, 3, 4, 5]), k: coin() ? ri(2, 13) ** 2 : ri(2, 60) }),
    ({ a, k }) => a * k <= 99,
  );
  const e = { ...kwadraatVorm(a, k), k },
    sols = wortels(k),
    f = verschil(e);
  return {
    q: T(`Los op: ${e.tekst}. Rond zo nodig af op twee decimalen.`),
    fields: orFields(sols, { n: 2 }),
    tussenstappen: TS([e.abc]),
    hint: T(
      'Er blijft geen term met x over. Herleid dus tot x^2 = c: zet de termen met x^2 links en de getallen rechts, en deel door het getal voor x^2. Daarna geeft x^2 = c dat x = √c ∨ x = -√c.',
    ),
    steps: [...e.stappen, ...wortelRegels(k)],
    traps: oplosValkuilen(e.abc, sols, null),
    // Elke oplossing ingevuld in de vergelijking zoals die in de vraag staat.
    v: () =>
      sols.every((x) => Math.abs(f(x)) < 1e-6 * Math.max(1, x * x)) && methodeV(f) === KW && k > 0,
  };
}
// Hoeveel oplossingen heeft de vergelijking? Bij x² = c met c < 0 geen, bij c = 0 één.
function kwadraatAantal() {
  const n = pick([0, 0, 0, 1, 2]);
  const { a, k } = until(
    () => ({
      a: pick([1, 1, 2, 3, 4, 5]),
      k: n === 0 ? -ri(1, 20) : n === 1 ? 0 : ri(1, 30),
    }),
    ({ a, k }) => Math.abs(a * k) <= 99,
  );
  const e = { ...kwadraatVorm(a, k), k },
    f = verschil(e),
    WAAROM = [
      `Een kwadraat is nooit negatief, dus x² = ${mn(k)} heeft geen oplossing.`,
      'x² = 0 heeft alleen de oplossing x = 0.',
      `x² = ${mn(k)} heeft twee oplossingen: √${mn(k)} en −√${mn(k)}.`,
    ],
    CONCLUSIE = [
      `Een kwadraat is nooit negatief, dus x^2 = ${k} heeft geen oplossing.`,
      'x = 0, dus één oplossing.',
      `x = √${k} ∨ x = -√${k}, dus twee oplossingen.`,
    ];
  const traps = [
    {
      id: 'aantal-bij-c',
      f: (v) => near(v[0], k) && v[1] !== AANTAL[n],
      m: WAAROM[n],
    },
  ];
  // Het getal met het verkeerde teken: dan is ook het aantal anders.
  if (k)
    traps.unshift({
      id: 'teken-bij-overbrengen',
      f: (v) => near(v[0], -k),
      m: 'Let op het teken. Breng je een term naar het andere lid, dan krijgt die het andere teken.',
    });
  return {
    q: T(`Hoeveel oplossingen heeft de vergelijking ${e.tekst}? Herleid eerst tot x^2 = c.`),
    fields: [
      F('x^2 =', k),
      {
        sel: AANTAL,
        a: AANTAL[n],
        pre: 'De vergelijking heeft',
        label: 'Aantal oplossingen',
        br: true,
      },
    ],
    tussenstappen: TS([e.abc]),
    hint: T(
      'Zet de termen met x^2 links en de getallen rechts, en deel door het getal voor x^2. Is c negatief, 0 of positief?',
    ),
    steps: [...e.stappen, CONCLUSIE[n]],
    traps,
    rek: 'simpel',
    // Het aantal oplossingen zonder c: links min rechts is Ax² + C. Er zijn twee oplossingen als A en
    // C een ander teken hebben, één als C = 0, en anders geen.
    v: () => {
      const C = f(0),
        A = f(1) - C;
      return (C === 0 ? 1 : A * C < 0 ? 2 : 0) === n && near(f(1) - f(-1), 0) && near(A * k + C, 0);
    },
  };
}

// --- 346 De handigste manier kiezen ---

function s346kiezen() {
  const ms = until(
    () => [0, 1, 2].map(() => pick([KW, ONT, ONT, ABC, ABC])),
    (m) => new Set(m).size > 1,
  );
  const es = ms.map((m) => maakVergelijking(m, false)),
    velden = [0, 1, 2];
  return {
    q: T(
      'Welke manier is het handigst om deze vergelijkingen op te lossen? Je hoeft ze niet op te lossen.',
    ),
    fields: es.map((e, i) => ({
      sel: METHODEN,
      a: ms[i],
      pre: e.tekst,
      label: `Manier bij ${plat(e.tekst)}`,
      br: i > 0,
    })),
    hint: 'Stel jezelf drie vragen, in deze volgorde. Kun je herleiden tot x² = c? Lukt ontbinden in factoren? Zo niet, gebruik dan de abc-formule.',
    steps: es.flatMap((e, i) => [
      e.stappen.length && e.k == null ? `${e.tekst} geeft ${quad(e.abc)} = 0` : e.tekst,
      waarom(e, ms[i]),
    ]),
    traps: keuzeValkuilen(ms, velden),
    rek: 'simpel',
    // De methode nog eens bepaald uit links min rechts, zonder de vuistregels van methodeVan. Bij een
    // product kijken we of de factoren 0 worden.
    v: () =>
      es.every((e, i) =>
        e.fs
          ? e.fs.every(([m, n]) => near(verschil(e)(-n / m), 0)) && ms[i] === ONT
          : methodeV(verschil(e)) === ms[i],
      ),
  };
}

// --- 347 Kiezen en oplossen ---

function s347oplossen() {
  const methode = pick([KW, ONT, ONT, ABC, ABC]),
    e = maakVergelijking(methode, true),
    { sols, voor, na } = oplossing(e),
    f = verschil(e),
    fields = orFields(sols, { n: 2 });
  fields[0] = { ...fields[0], br: true };
  const traps = [
    ...keuzeValkuilen([methode], [0]),
    ...oplosValkuilen(e.abc, sols, e.form, !!e.fs).map((t) => ({
      ...t,
      f: (v) => t.f(v.slice(1)),
    })),
  ];
  return {
    q: T(`Los op: ${e.tekst}. Kies eerst de handigste manier. Rond zo nodig af op twee decimalen.`),
    fields: [
      { sel: METHODEN, a: methode, pre: 'De handigste manier is', label: 'Handigste manier' },
      ...fields,
    ],
    tussenstappen: TS([e.abc]),
    hint: 'Kijk eerst of je kunt herleiden tot x² = c. Lukt dat niet, probeer dan te ontbinden in factoren. Gebruik de abc-formule alleen als het niet anders kan.',
    // Bij x² = c zegt waarom al waar het herleiden naartoe gaat; anders komt het na het herleiden.
    steps:
      methode === KW ? [waarom(e, methode), ...voor, ...na] : [...voor, waarom(e, methode), ...na],
    traps,
    // De methode anders bepaald, en elke oplossing ingevuld in de vergelijking zoals die in de vraag staat.
    v: () =>
      (e.fs ? methode === ONT : methodeV(f) === methode) &&
      sols.every((x) => Math.abs(f(x)) < 1e-6 * Math.max(1, x * x)) &&
      !near(sols[0], sols[1]),
  };
}

// --- 348 Eerst vereenvoudigen ---

// x² + Bx + C met twee oplossingen: meestal gehele getallen, soms af te ronden. Met kw mag B ook 0 zijn.
function kiesN(kw = false) {
  if (coin() && coin() && coin())
    return until(
      () => [1, nz(-9, 9), nz(-15, 15)],
      (N) => {
        const D = N[1] ** 2 - 4 * N[2];
        return D > 0 && !Number.isInteger(Math.sqrt(D));
      },
    );
  return until(
    () => {
      const r = nz(-9, 9),
        s = nz(-9, 9);
      return [1, -(r + s), r * s];
    },
    ([, B, C]) => C !== 0 && (kw || B !== 0) && intRoots([1, B, C]) && Math.abs(C) <= 48,
  );
}
function s348vereenvoudigen() {
  const soort = pick(['delen', 'breuken', 'haakjes', 'haakjes', 'product']);
  const r =
    soort === 'delen'
      ? vDelen()
      : soort === 'breuken'
        ? vBreuken()
        : soort === 'haakjes'
          ? vHaakjes()
          : vProduct();
  const { tekst, start, LR, form, orig, hint, extra = [] } = r;
  // Zonder term met x herleid je tot x² = k, anders ontbinden of de abc-formule.
  let alle, stappen;
  if (LR[1]) {
    const o = losOp(LR);
    alle = o.sols;
    stappen = [...start, ...o.steps];
  } else {
    const k = -LR[2] / LR[0];
    alle = wortels(k);
    stappen = [
      ...start,
      `${term(LR[0], 0)} = ${-LR[2]}`,
      ...(LR[0] !== 1 ? [`x^2 = ${k}`] : []),
      ...wortelRegels(k),
    ];
  }
  // De valkuilen bij het vereenvoudigen eerst. Een valkuil met de goede oplossingen valt weg, en van
  // twee valkuilen met dezelfde naam houden we de eerste.
  const traps = [
      ...extra
        .filter(([, w]) => w && !near(w[0], w[1]) && !zelfde(alle, w))
        .map(([id, w, m]) => ({ id, f: (v) => zelfde(v, w), m })),
      ...oplosValkuilen(LR, alle, form),
    ],
    gezien = [];
  return {
    q: T(`Los op: ${tekst}. Vereenvoudig eerst. Rond zo nodig af op twee decimalen.`),
    fields: orFields(alle, { n: 2 }),
    tussenstappen: TS([LR]),
    hint: T(hint),
    steps: stappen,
    traps: traps.filter((t) => !gezien.includes(t.id) && gezien.push(t.id)),
    // Elke oplossing ingevuld in de vergelijking zoals die in de vraag staat, met de haakjes en breuken.
    v: () =>
      alle.every((x) => Math.abs(orig(x)) < 1e-6 * Math.max(1, x * x)) && !near(alle[0], alle[1]),
  };
}
// Alle termen zijn deelbaar door een getal.
function vDelen() {
  const N = kiesN(),
    k = pick([2, 3, 4, 5, -1, -2, -3]),
    LR = N.map((t) => t * k),
    form = coin() ? herschrijf(LR) : null,
    tekst = form ? vergelijking(form) : `${quad(LR)} = 0`,
    half = rootsOf([1, LR[1], LR[2]]);
  return {
    tekst,
    LR,
    form,
    start: form ? naarLinks(form, LR) : [],
    orig: (x) => (form ? at(form.L, x) - at(form.R, x) : at(LR, x)),
    hint: `${form ? 'Maak eerst het {{lid|rechterlid}} 0. ' : ''}${scaleText(Q(k)).replace('.', '')}. Dan wordt de vergelijking eenvoudiger.`,
    extra: [
      [
        'niet-alle-termen',
        half,
        `${scaleText(Q(k)).replace('.', '')}, niet alleen de term met x².`,
      ],
    ],
  };
}
// Breuken: vermenigvuldig alle termen met de noemer.
function vBreuken() {
  const N = kiesN(),
    m = pick([2, 3, 4]),
    // De termen als breuken: N / m, verdeeld over de twee leden.
    plek = pick(['L', 'c-rechts', 'x-rechts']),
    Lm = [N[0], N[1], N[2]],
    Rm = [0, 0, 0];
  if (plek === 'c-rechts') [Lm[2], Rm[2]] = [0, -N[2]];
  if (plek === 'x-rechts') [Lm[1], Rm[1]] = [0, -N[1]];
  const lid = (X) => quad(X.map((t) => Q(t, m))) || '0',
    tekst = `${lid(Lm)} = ${lid(Rm)}`,
    form = { L: Lm, R: Rm, oL: [0, 1, 2], oR: [0, 1, 2] },
    // Wie alleen de termen met een breuk vermenigvuldigt: een heel getal blijft dan staan.
    alleenBreuk = (X) => X.map((t) => (Number.isInteger(t / m) ? t / m : t)),
    W = alleenBreuk(Lm).map((t, i) => t - alleenBreuk(Rm)[i]),
    fout = W.every((t, i) => t === N[i]) ? null : rootsOf(W);
  return {
    tekst,
    LR: N,
    form: Rm.some((t) => t) ? form : null,
    start: [
      `Vermenigvuldig alle termen met ${m}.`,
      `${lidTekst(Lm)} = ${lidTekst(Rm)}`,
      ...(Rm.some((t) => t) ? naarLinks(form, N) : []),
    ],
    orig: (x) => (at(Lm, x) - at(Rm, x)) / m,
    hint: `Vermenigvuldig alle termen met ${m}, zodat de breuken weg zijn. Los de vergelijking daarna op.`,
    extra: [
      [
        'niet-alle-termen',
        fout,
        `Vermenigvuldig álle termen met ${m}, ook de termen zonder breuk.`,
      ],
    ],
  };
}
// Haakjes in de vergelijking, met aan de andere kant geen 0: (x + p)(x + q), x(x + p) of (x + p)².
// Soms staat rechts ook x², dan komt er −x² uit en vermenigvuldig je met −1.
function vHaakjes() {
  const soort = pick(['rs', 'rs', 'x', 'kwadraat']);
  const { LR, p, q, Lx, R } = until(
    () => {
      const N = kiesN(true),
        s = pick([1, 1, 1, -1]),
        LR = N.map((t) => t * s),
        p = nz(-6, 6),
        q = soort === 'rs' ? nz(-6, 6) : soort === 'x' ? 0 : p,
        Lx = [1, p + q, p * q],
        R = Lx.map((t, i) => t - LR[i]);
      return { LR, p, q, Lx, R };
    },
    ({ R, p, q }) =>
      (R[1] !== 0 || R[2] !== 0) &&
      Math.abs(R[1]) <= 12 &&
      Math.abs(R[2]) <= 40 &&
      (soort !== 'rs' || p !== q),
  );
  const links =
      soort === 'kwadraat'
        ? `(${quad([0, 1, p])})^2`
        : soort === 'x'
          ? `x(${quad([0, 1, p])})`
          : [p, q]
              .sort((u, w) => Math.abs(u) - Math.abs(w) || w - u)
              .map((t) => `(${quad([0, 1, t])})`)
              .join(''),
    // Rechts soms ook met haakjes: 3(x - 2) in plaats van 3x - 6.
    m = R[1],
    metHaakjes = !R[0] && m && R[2] && R[2] % m === 0 && Math.abs(m) > 1 && coin(),
    rechts = metHaakjes ? `${m}(${quad([0, 1, R[2] / m])})` : lidTekst(R),
    form = { L: Lx, R, oL: [0, 1, 2], oR: [0, 1, 2] };
  return {
    tekst: `${links} = ${rechts}`,
    LR,
    form,
    start: [`${quad(Lx)} = ${lidTekst(R)}`, ...naarLinks(form, LR)],
    orig: (x) => (x + p) * (x + q) - at(R, x),
    hint: 'Werk eerst de {{haakjes-wegwerken|haakjes weg}}. Breng daarna alle termen naar het {{lid|linkerlid}} en los de vergelijking op.',
  };
}
// Een product dat gelijk is aan een getal, niet 0: eerst de haakjes wegwerken.
function vProduct() {
  const { N, p, q, n } = until(
    () => {
      const N = kiesN(),
        p = ri(-8, 8),
        q = N[1] - p;
      return { N, p, q, n: p * q - N[2] };
    },
    ({ q, n, p }) => n !== 0 && Math.abs(n) <= 40 && Math.abs(q) <= 9 && (p || q),
  );
  const fs = [
      [1, p],
      [1, q],
    ].sort((f, g) => !!f[1] - !!g[1] || Math.abs(f[1]) - Math.abs(g[1]) || g[1] - f[1]),
    links = fs.map(([, t]) => (t ? `(${quad([0, 1, t])})` : 'x')).join(''),
    Lx = [1, p + q, p * q],
    R = [0, 0, n],
    form = { L: Lx, R, oL: [0, 1, 2], oR: [0, 1, 2] };
  return {
    tekst: `${links} = ${n}`,
    LR: N,
    form,
    start: [`${quad(Lx)} = ${n}`, ...naarLinks(form, N)],
    orig: (x) => (x + p) * (x + q) - n,
    hint: `A*B = 0 geeft A = 0 ∨ B = 0 werkt alleen als het rechterlid 0 is. Werk dus eerst de {{haakjes-wegwerken|haakjes weg}} en maak het {{lid|rechterlid}} 0.`,
    extra: [
      [
        'haakjes-direct',
        [n - p, n - q],
        'A · B = 0 geeft A = 0 ∨ B = 0, maar dat werkt alleen als het rechterlid 0 is. Werk eerst de haakjes weg en maak het rechterlid 0.',
      ],
    ],
  };
}

// --- 431 Oplossingen als breuk ---

// Een vergelijking (mx + n)(x + q) = 0, al ontbonden, uitgewerkt of met termen aan beide kanten.
// Een van de oplossingen is −n/m, die je niet precies als kommagetal kunt schrijven.
function s431breuk() {
  const { m, n, q } = until(
      () => ({ m: pick([3, 3, 6, 6, 9]), n: nz(-8, 8), q: nz(-9, 9) }),
      ({ m, n, q }) => gcd(m, Math.abs(n)) === 1 && Math.abs(m * q + n) <= 60,
    ),
    vorm = pick(['product', 'uitgewerkt', 'uitgewerkt', 'herschreven', 'herschreven']),
    // Alleen uitgewerkt mag het getal voor x² negatief zijn: herschrijf wil links een positief getal.
    s = vorm === 'product' ? 1 : pick(vorm === 'uitgewerkt' ? [1, 1, 2, -1] : [1, 1, 1, 2]),
    abc = [m, m * q + n, n * q].map((t) => t * s),
    fs = [
      [m, n],
      [1, q],
    ].sort(byFactor),
    form = vorm === 'herschreven' ? herschrijf(abc) : null,
    tekst =
      vorm === 'product'
        ? `${fs.map(([u, w]) => `(${quad([0, u, w])})`).join('')} = 0`
        : form
          ? vergelijking(form)
          : `${quad(abc)} = 0`,
    sols = [-n / m, -q].sort((x, y) => x - y),
    steps =
      vorm === 'product'
        ? solveSteps(fs).slice(1)
        : [...(form ? naarLinks(form, abc) : []), ...losOp(abc).steps],
    // Links min rechts uit wat in de vraag staat: de twee leden, de haakjes of de coëfficiënten.
    f = (x) =>
      form
        ? at(form.L, x) - at(form.R, x)
        : vorm === 'product'
          ? fs.reduce((t, [u, w]) => t * (u * x + w), 1)
          : at(abc, x);
  // Bij een fout in de breuk blijft de andere oplossing goed.
  const fout = (w) => [w, -q].sort((x, y) => x - y);
  const eigen = [
    ['niet-gedeeld', fout(-n), `${mn(m)}x = ${mn(-n)} is nog niet klaar: deel ook door ${m}.`],
    [
      'breuk-omgedraaid',
      fout(-m / n),
      `Uit ${mn(m)}x = ${mn(-n)} volgt dat je ${mn(-n)} deelt door ${m}, niet andersom.`,
    ],
  ]
    .filter(([, w]) => !near(w[0], w[1]) && !zelfde(sols, w))
    .map(([id, w, melding]) => ({ id, f: (v) => zelfde(v, w), m: melding }));
  const gewoon = oplosValkuilen(abc, sols, form, vorm === 'product');
  return {
    q: T(`Los op: ${tekst}. Rond zo nodig af op twee decimalen.`),
    // Het boek schrijft zo'n oplossing ook als breuk, dus die telt ook.
    fields: orFields(sols, { n: 2 }).map((x) => (x.round != null ? { ...x, breuk: true } : x)),
    tussenstappen: TS([abc]),
    hint: T(
      vorm === 'product'
        ? 'A*B = 0 geeft A = 0 ∨ B = 0. Een oplossing die niet mooi uitkomt, mag je als breuk geven of afronden.'
        : 'Maak het rechterlid 0 en gebruik de abc-formule of ontbind in factoren. Een oplossing die niet mooi uitkomt, mag je als breuk geven of afronden.',
    ),
    steps: [...steps, `Afgerond op twee decimalen: x ≈ ${vast(-n / m, 2)} ∨ x = ${-q}`],
    traps: [...eigen, ...gewoon.filter((t) => !eigen.some((e) => e.id === t.id))],
    // Elke oplossing ingevuld in de vergelijking zoals die in de vraag staat.
    v: () => sols.every((x) => Math.abs(f(x)) < 1e-6) && !near(sols[0], sols[1]),
  };
}

// --- 349 en 350 Een rechthoek in stukken ---

// De figuren zijn niet op schaal: x is onbekend. De namen van de punten staan er niet in.
const alleNamen = (pts) => Object.keys(pts).join('');
// Een ding met een rand eromheen die overal x breed is. De rand is verdeeld in een strook boven en
// onder over de hele breedte, en een stuk links en rechts.
function lijstFig(p, q, ding, rand) {
  const X = 1 + 0.12 * (p + q),
    W = p + 2 * X,
    H = q + 2 * X,
    pts = {
      A: [0, 0],
      B: [W, 0],
      C: [W, H],
      D: [0, H],
      E: [X, X],
      F: [X + p, X],
      G: [X + p, X + q],
      H: [X, X + q],
      I: [X, 0],
      J: [W, X],
      K: [W, H - X],
      L: [0, X],
      M: [0, H - X],
    };
  return geo({
    pts,
    segs: ['AI', 'IB', 'BJ', 'JK', 'KC', 'CD', 'DM', 'ML', 'LA', 'EF', 'FG', 'GH', 'HE'],
    dash: ['LE', 'FJ', 'MH', 'GK'],
    sides: [
      { a: 'E', b: 'F', t: `${p} cm`, flip: true },
      { a: 'H', b: 'E', t: `${q} cm`, flip: true },
      { a: 'A', b: 'I', t: 'x' },
      { a: 'B', b: 'J', t: 'x' },
    ],
    hide: alleNamen(pts),
    maxH: 240,
    desc: `Een ${ding} van ${p} cm breed en ${q} cm hoog, met een ${rand} eromheen die overal x cm breed is. Stippellijnen verdelen de ${rand} in vier stukken: een strook boven en een strook onder over de hele breedte, en een stuk links en een stuk rechts daartussen.`,
  });
}
// Een vierkant met zijde x, met rechts een strook van p en boven een strook van q.
function groterFig(p, q, ding) {
  const X = Math.max(p, q) * 2.2,
    pts = {
      A: [0, 0],
      B: [X, 0],
      C: [X + p, 0],
      D: [X + p, X],
      E: [X + p, X + q],
      F: [X, X + q],
      G: [0, X + q],
      H: [0, X],
      I: [X, X],
    };
  return geo({
    pts,
    segs: ['AB', 'BC', 'CD', 'DE', 'EF', 'FG', 'GH', 'HA'],
    dash: ['BI', 'IF', 'HI', 'ID'],
    sides: [
      { a: 'A', b: 'B', t: 'x' },
      { a: 'B', b: 'C', t: `${p}` },
      { a: 'H', b: 'A', t: 'x' },
      { a: 'G', b: 'H', t: `${q}` },
    ],
    hide: alleNamen(pts),
    maxH: 240,
    desc: `Het oude ${ding} is een vierkant met zijden van x meter. Rechts is een strook van ${p} meter breed bijgekomen en boven een strook van ${q} meter breed. Stippellijnen laten het oude ${ding} en de nieuwe stukken zien. Langs de onderkant staan x en ${p}, langs de linkerkant x en ${q}.`,
  });
}
// Een rechthoek van x + p bij x, met rechtsboven een uitsparing van c breed en e hoog. Zonder e is
// de uitsparing een vierkant. desc is de beschrijving voor een schermlezer.
function uitsparingFig(
  p,
  c,
  e = c,
  desc = `Een rechthoekige plaat van x + ${p} dm lang en x dm breed. Rechtsboven is een vierkant van ${c} bij ${c} dm uitgezaagd. Stippellijnen laten zien waar de rechthoek zonder uitsparing zou lopen.`,
) {
  const X = 6,
    L = X + 1.5 + 0.5 * p,
    U = Math.min(3, 1.4 + 0.45 * c),
    V = Math.min(3, 1.4 + 0.45 * e),
    pts = {
      A: [0, 0],
      B: [L, 0],
      C: [L, X - V],
      D: [L - U, X - V],
      E: [L - U, X],
      F: [0, X],
      G: [L, X],
    };
  return geo({
    pts,
    segs: ['AB', 'BC', 'CD', 'DE', 'EF', 'FA'],
    dash: ['EG', 'GC'],
    sides: [
      { a: 'A', b: 'B', t: `x + ${p}` },
      { a: 'F', b: 'A', t: 'x' },
      { a: 'C', b: 'D', t: `${c}`, flip: true },
      ...(e === c ? [] : [{ a: 'D', b: 'E', t: `${e}`, flip: true }]),
    ],
    hide: alleNamen(pts),
    maxH: 220,
    desc,
  });
}

const SITUATIES = ['lijst', 'groter', 'uitsparing'];
// Een situatie met een rechthoek in stukken: de tekst, de figuur, de oppervlakte als formule abc
// (A = ax² + bx + c), de oppervlakte uit de figuur zelf (opp, voor de controle v), de stukken in de
// uitwerking en wat je kunt vragen in 350.
function situatie(soort) {
  if (soort === 'lijst') {
    const [ding, rand, lid] = pick([
      ['foto', 'lijst', 'de'],
      ['spiegel', 'houten rand', 'de'],
      ['poster', 'witte rand', 'de'],
    ]);
    const { p, q } = until(
      () => ({ p: ri(12, 30), q: ri(8, 24) }),
      ({ p, q }) => q < p && (p + q) % 2 === 0,
    );
    const strook = quad([2, p, 0]);
    return {
      eenheid: 'cm',
      opp2: 'cm^2',
      abc: [4, 2 * (p + q), 0],
      opp: (x) => (p + 2 * x) * (q + 2 * x) - p * q,
      tekst: `Om een rechthoekige ${ding} van ${p} cm breed en ${q} cm hoog komt een ${rand} die overal x cm breed is.`,
      wat: `de oppervlakte A van de ${rand}`,
      gegeven: `De ${rand} heeft een oppervlakte van`,
      stukken: [
        `Boven: (${p} + 2x) * x = ${strook}`,
        `Onder: ook ${strook}`,
        `Links: ${q} * x = ${q}x`,
        `Rechts: ook ${q}x`,
        `A = ${strook} + ${strook} + ${q}x + ${q}x = ${quad([4, 2 * (p + q), 0])}`,
      ],
      vragen: [
        {
          q: `Hoe breed is de ${rand}?`,
          pre: `Dus de ${rand} is`,
          post: 'cm breed.',
          val: (x) => x,
        },
        {
          q: `Hoe breed is ${lid} ${ding} met ${rand}?`,
          pre: `Dus ${lid} ${ding} met ${rand} is`,
          post: 'cm breed.',
          val: (x) => p + 2 * x,
          regel: (x) => `${p} + 2 * ${x} = ${p + 2 * x}`,
        },
      ],
      kiesX: () => ri(2, 6),
      traps: [
        {
          id: 'hoekjes-vergeten',
          f: (v) => near(v[0], 0) && near(v[1], 2 * (p + q)),
          m: `Je bent de hoekjes vergeten. De strook boven is niet ${p} cm lang, maar ${p} + 2x: hij loopt over de hoeken door.`,
        },
        {
          id: 'hoekjes-dubbel',
          f: (v) => near(v[0], 8),
          m: `Je hebt de hoekjes twee keer geteld. De stukken links en rechts liggen tussen de stroken boven en onder, dus die zijn ${q} cm lang.`,
        },
      ],
      fig: lijstFig(p, q, ding, rand),
    };
  }
  if (soort === 'groter') {
    const ding = pick(['podium', 'grasveld', 'speelveld']),
      p = ri(1, 6),
      q = ri(1, 6);
    return {
      eenheid: 'meter',
      opp2: 'vierkante meter',
      abc: [1, p + q, p * q],
      opp: (x) => (x + p) * (x + q),
      tekst: `Een vierkant ${ding} heeft zijden van x meter. Het wordt groter gemaakt: rechts komt er een strook van ${p} meter breed bij, en boven een strook van ${q} meter breed. Zo wordt het een rechthoek.`,
      wat: `de oppervlakte A van het nieuwe ${ding}`,
      gegeven: `Het nieuwe ${ding} heeft een oppervlakte van`,
      stukken: [
        `Het oude ${ding}: x * x = x^2`,
        `Rechts: ${p} * x = ${term(p, 1)}`,
        `Boven: ${q} * x = ${term(q, 1)}`,
        `Rechtsboven: ${p} * ${q} = ${p * q}`,
        `A = x^2 + ${term(p, 1)} + ${term(q, 1)} + ${p * q} = ${quad([1, p + q, p * q])}`,
      ],
      vragen: [
        {
          q: `Hoe lang was een zijde van het oude ${ding}?`,
          pre: `Dus een zijde van het oude ${ding} was`,
          post: 'meter.',
          val: (x) => x,
        },
        {
          q: `Hoe breed is het nieuwe ${ding}?`,
          pre: `Dus het nieuwe ${ding} is`,
          post: 'meter breed.',
          val: (x) => x + p,
          regel: (x) => `x + ${p} = ${x} + ${p} = ${x + p}`,
        },
      ],
      kiesX: () => ri(4, 14),
      traps: [
        {
          id: 'stuk-vergeten',
          f: (v) => near(v[0], 1) && near(v[1], p + q) && near(v[2], 0),
          m: `Je bent het stuk rechtsboven vergeten. Dat is ${p} bij ${q} meter.`,
        },
      ],
      fig: groterFig(p, q, ding),
    };
  }
  const p = ri(2, 8),
    c = ri(1, 4);
  return {
    eenheid: 'dm',
    opp2: 'dm^2',
    c,
    abc: [1, p, -c * c],
    opp: (x) => x * (x + p) - c * c,
    tekst: `Een timmerman zaagt een vloerplaat. Het is een rechthoek die ${p} dm langer is dan breed, met in een hoek een vierkante uitsparing van ${c} bij ${c} dm voor een paal. De plaat is x dm breed.`,
    wat: 'de oppervlakte A van de plaat',
    gegeven: 'De plaat heeft een oppervlakte van',
    stukken: [
      `De hele rechthoek: x(x + ${p}) = ${quad([1, p, 0])}`,
      `De uitsparing: ${c} * ${c} = ${c * c}`,
      `A = ${quad([1, p, 0])} - ${c * c}`,
    ],
    vragen: [
      { q: 'Hoe breed is de plaat?', pre: 'Dus de plaat is', post: 'dm breed.', val: (x) => x },
      {
        q: 'Hoe lang is de plaat?',
        pre: 'Dus de plaat is',
        post: 'dm lang.',
        val: (x) => x + p,
        regel: (x) => `x + ${p} = ${x} + ${p} = ${x + p}`,
      },
    ],
    kiesX: () => ri(c + 2, 14),
    traps: [
      {
        id: 'uitsparing-opgeteld',
        f: (v) => near(v[2], c * c),
        m: 'De uitsparing hoort niet bij de plaat. Trek de oppervlakte ervan af.',
      },
      {
        id: 'uitsparing-vergeten',
        f: (v) => near(v[2], 0),
        m: `Je bent de uitsparing vergeten. Trek ${c} · ${c} = ${c * c} af.`,
      },
    ],
    fig: uitsparingFig(p, c),
  };
}

function s349opstellen() {
  const s = situatie(pick(SITUATIES)),
    [a, b, c] = s.abc;
  return {
    q: T(`${s.tekst} Schrijf ${s.wat} in de vorm A = ax^2 + bx + c.`),
    fig: s.fig,
    fields: [F('a =', a), F('b =', b), F('c =', c)],
    compact: true,
    hint: T(
      'Verdeel de figuur in stukken, zoals de stippellijnen laten zien. Bereken de oppervlakte van elk stuk. Tel de stukken op, of trek een stuk af.',
    ),
    steps: [...s.stukken, `Dus a = ${a}, b = ${b} en c = ${c}.`],
    traps: s.traps,
    rek: 'simpel',
    // De oppervlakte uit de figuur zelf, voor een paar waarden van x, is gelijk aan ax² + bx + c.
    v: () => [1, 2, 3, 7].every((x) => near(s.opp(x), at(s.abc, x))),
  };
}

function s350oplossen() {
  const s = situatie(pick(SITUATIES)),
    x = s.kiesX(),
    A = s.opp(x),
    vraag = pick(s.vragen),
    ans = vraag.val(x),
    LR = [s.abc[0], s.abc[1], s.abc[2] - A],
    form = { L: s.abc, R: [0, 0, A], oL: [0, 1, 2], oR: [0, 1, 2] },
    { steps, sols } = losOp(LR),
    neg = sols[0];
  const traps = [
    {
      id: 'negatieve-lengte',
      f: (v) => v[0] < 0,
      m: 'Een lengte kan niet negatief zijn. Die oplossing valt af: neem de andere.',
    },
  ];
  if (!near(-neg, ans))
    traps.push({
      id: 'min-weggelaten',
      f: (v) => near(v[0], -neg),
      m: `Je hebt de min weggelaten. x = ${mn(neg)} valt af, want een lengte is niet negatief. Neem de andere oplossing.`,
    });
  if (vraag.regel)
    traps.push({
      id: 'x-in-plaats-van-gevraagd',
      f: (v) => near(v[0], x),
      m: 'Dat is x. Reken met x nog uit wat er gevraagd wordt.',
    });
  return {
    q: T(
      `${s.tekst} ${s.gegeven} ${A} ${s.opp2}. ${vraag.q} Stel een vergelijking op en los die op.`,
    ),
    fig: s.fig,
    fields: [{ ...F(vraag.pre, ans, vraag.post), label: vraag.q }],
    tussenstappen: TS([LR]),
    hint: T(
      `Schrijf eerst de oppervlakte als formule met x: verdeel de figuur in stukken. Stel die formule gelijk aan ${A}, maak het {{lid|rechterlid}} 0 en los de vergelijking op. Een lengte is niet negatief.`,
    ),
    steps: [
      ...s.stukken,
      `${quad(s.abc)} = ${A}`,
      ...naarLinks(form, LR),
      ...steps,
      `x = ${neg} valt af, want een lengte is niet negatief. Dus x = ${x}.`,
      ...(vraag.regel ? [vraag.regel(x)] : []),
      `${vraag.pre} ${d(ans)} ${vraag.post}`,
    ],
    traps,
    // De oppervlakte uit de figuur zelf bij beide oplossingen is A, en de andere oplossing is negatief.
    v: () => near(s.opp(x), A) && near(s.opp(neg), A) && neg < 0 && near(sols[1], x) && ans > 0,
  };
}

// Omtrek van een rechthoek met een uitsparing: eerst x uit de oppervlakte, dan de omtrek.
function s415omtrek() {
  const { p, a, b, A, x } = until(
    () => {
      const p = ri(2, 7),
        a = ri(2, 4),
        b = ri(1, 3),
        A = ri(20, 90);
      return { p, a, b, A, x: (-p + Math.sqrt(p * p + 4 * (A + a * b))) / 2 };
    },
    ({ p, a, b, A, x }) =>
      a !== b &&
      x > b + 1.5 &&
      x + p > a + 1.5 &&
      !Number.isInteger(Math.sqrt(p * p + 4 * (A + a * b))),
  );
  const LR = [1, p, -(a * b + A)],
    { steps, sols } = losOp(LR),
    neg = sols[0],
    omtrek = 4 * x + 2 * p,
    // Een leerling die x eerst op twee decimalen afrondt en daarmee verder rekent.
    vroeg = rd(4 * rd(x, 2) + 2 * p, 2);
  const bij = (w) => (v) => Math.abs(v[0] - w) <= 0.006;
  const traps = [
    {
      id: 'x-in-plaats-van-gevraagd',
      f: bij(x),
      m: 'Dat is x. Reken met x nog de omtrek uit.',
    },
    {
      id: 'inham-vergeten',
      f: bij(omtrek - a - b),
      m: 'Je bent de twee kanten van de uitsparing vergeten. Die horen ook bij de rand.',
    },
    {
      id: 'halve-omtrek',
      f: bij(2 * x + p),
      m: 'Je hebt maar twee kanten geteld. De omtrek is de hele rand.',
    },
  ];
  if (vroeg !== rd(omtrek, 2))
    traps.push({
      id: 'te-vroeg-afgerond',
      f: (v) => near(v[0], vroeg),
      m: 'Je hebt x afgerond en daarmee verder gerekend. Rond pas aan het eind af.',
    });
  const fields = [{ ...RF('De omtrek is', omtrek, 2, 'meter.'), label: 'De omtrek in meter' }];
  return {
    q: T(
      `Een rechthoekig stuk grond is x meter breed en ${p} meter langer dan breed. In een hoek staat een schuurtje van ${a} bij ${b} meter, en de rest is een moestuin. De oppervlakte van de moestuin is ${A} vierkante meter. Bereken de omtrek van de moestuin.${needRound(fields)}`,
    ),
    fig: uitsparingFig(
      p,
      a,
      b,
      `Een moestuin in de vorm van een rechthoek van x + ${p} meter lang en x meter breed. Rechtsboven is een rechthoek van ${a} meter lang en ${b} meter breed weggelaten. Stippellijnen laten zien waar de hele rechthoek zou lopen.`,
    ),
    fields,
    tussenstappen: TS([LR]),
    hint: T(
      `Bereken eerst x: de hele rechthoek min het schuurtje is ${A}. Tel daarna alle kanten van de moestuin op, ook de twee kanten langs het schuurtje.`,
    ),
    steps: [
      `De hele rechthoek: x(x + ${p}) = ${quad([1, p, 0])}`,
      `Het schuurtje: ${a} * ${b} = ${a * b}`,
      `${quad([1, p, 0])} - ${a * b} = ${A}`,
      `${quad(LR)} = 0`,
      ...steps,
      `x ≈ ${vast(neg, 2)} valt af, want een lengte is niet negatief.`,
      `Alle kanten samen: (x + ${p}) + (x - ${b}) + ${a} + ${b} + (x + ${p} - ${a}) + x = 4x + ${2 * p}`,
      `Reken met x zonder af te ronden: de omtrek is 4x + ${2 * p} ≈ ${vast(omtrek, 2)} meter.`,
    ],
    traps,
    // De zes kanten van de figuur opgeteld, en de oppervlakte bij die x is weer A.
    v: () => {
      const r = sols[1],
        kanten = [r + p, r - b, a, b, r + p - a, r];
      return (
        near(r * (r + p) - a * b, A) &&
        near(
          kanten.reduce((s, k) => s + k, 0),
          omtrek,
        ) &&
        kanten.every((k) => k > 0) &&
        neg < 0
      );
    },
  };
}

export default {
  slug: 'de-handigste-manier',
  title: 'De handigste manier',
  intro:
    'Een kwadratische vergelijking los je op door te herleiden tot x^2 = c, door te ontbinden in factoren of met de abc-formule. Hier leer je kiezen welke manier het handigst is, een vergelijking eerst vereenvoudigen en een vergelijking opstellen bij een rechthoek die je in stukken verdeelt.',
  description:
    'De handigste manier kiezen bij kwadratische vergelijkingen: x² = c, ontbinden of de abc-formule. Ook vereenvoudigen en opstellen. Havo 3, gratis.',
  videos: {},
  skills: [
    [345, 'Herleiden tot x² = c', s345kwadraat],
    [346, 'De handigste manier kiezen', s346kiezen],
    [347, 'Kiezen en oplossen', s347oplossen],
    [348, 'Eerst vereenvoudigen', s348vereenvoudigen],
    [349, 'Oppervlakte in stukken', s349opstellen],
    [350, 'Vergelijking bij een rechthoek', s350oplossen],
    [415, 'Omtrek bij een rechthoek', s415omtrek],
    [431, 'Oplossingen als breuk', s431breuk],
  ],
  learn: [
    {
      t: 'De handigste manier kiezen',
      p: [
        T(
          'Een {{kwadratische-vergelijking|kwadratische vergelijking}} kun je op drie manieren oplossen. De abc-formule werkt altijd, maar kost het meeste werk. Stel jezelf daarom drie vragen, in deze volgorde.',
        ),
      ],
      how: [
        T(
          'Kun je de vergelijking herleiden tot x^2 = c? Dat kan als er geen term met x overblijft.',
        ),
        T(
          'Lukt {{ontbinden-in-factoren|ontbinden in factoren}}? Dat kan als er geen getal zonder x is: haal dan x buiten haakjes. Het kan ook als je twee gehele getallen vindt met het goede product en de goede som.',
        ),
        'Lukt dat ook niet? Gebruik dan de abc-formule.',
      ],
      ex: {
        q: T('Los op: x^2 + 4x = 21'),
        steps: [
          'Breng 21 naar het linkerlid. Daarbij verandert 21 in -21.',
          'x^2 + 4x - 21 = 0',
          'Er staat een term met x, dus x^2 = c lukt niet.',
          'De getallen 7 en -3 hebben product -21 en som 4, dus ontbinden lukt.',
          '(x - 3)(x + 7) = 0',
          'x - 3 = 0 ∨ x + 7 = 0',
          'x = 3 ∨ x = -7',
        ],
      },
      watch: 'Gebruik de abc-formule alleen als het niet anders kan.',
    },
    {
      t: 'Herleiden tot x² = c',
      p: [
        T(
          'Staat er geen term met x, zet dan de termen met x^2 links en de getallen rechts. Deel door het getal voor x^2. Dan krijg je x^2 = c.',
        ),
        T(
          'Is c positief, dan geeft x^2 = c dat x = √c ∨ x = -√c. Is c = 0, dan is x = 0. Is c negatief, dan is er geen oplossing, want een kwadraat is nooit negatief.',
        ),
      ],
      ex: {
        q: T('Los op: 3x^2 - 5 = 70'),
        steps: ['3x^2 = 75', 'x^2 = 25', 'x = √25 ∨ x = -√25', 'x = 5 ∨ x = -5'],
      },
      watch: T('Vergeet de negatieve oplossing niet: (-5)^2 is ook 25.'),
    },
    {
      t: 'Eerst vereenvoudigen',
      p: [
        T(
          'Soms kun je een vergelijking eerst eenvoudiger maken. Deel alle termen door hetzelfde getal. Staan er breuken, vermenigvuldig dan alle termen met de noemer. Staan er haakjes, werk die dan eerst weg.',
        ),
        T(
          'Is een product gelijk aan een getal dat niet 0 is, zoals bij x(x + 2) = 15? Werk dan eerst de haakjes weg en maak het rechterlid 0.',
        ),
      ],
      ex: {
        q: T('Los op: {1/3}x^2 - x - 6 = 0'),
        steps: [
          'Vermenigvuldig alle termen met 3.',
          'x^2 - 3x - 18 = 0',
          '(x - 6)(x + 3) = 0',
          'x - 6 = 0 ∨ x + 3 = 0',
          'x = 6 ∨ x = -3',
        ],
      },
      watch: T(
        'x(x + 2) = 15 geeft niet x = 15 ∨ x + 2 = 15. A*B = 0 geeft A = 0 ∨ B = 0 werkt alleen als het rechterlid 0 is.',
      ),
    },
    {
      t: 'Een vergelijking opstellen',
      p: [
        T(
          'Bij een figuur met een onbekende lengte x verdeel je de figuur in rechthoeken. Bereken de oppervlakte van elk stuk, en tel ze op of trek ze af. Zo krijg je een formule voor de oppervlakte. Is de oppervlakte gegeven, dan stel je daarmee een vergelijking op.',
        ),
      ],
      how: [
        'Zeg wat x is.',
        'Verdeel de figuur in stukken en bereken de oppervlakte van elk stuk.',
        'Tel de stukken op, of trek een stuk af.',
        'Stel de vergelijking op met de gegeven oppervlakte.',
        'Maak het rechterlid 0 en los de vergelijking op.',
        'Kijk of elke oplossing past: een lengte is niet negatief.',
        'Geef het antwoord in een zin, met de eenheid.',
      ],
      ex: {
        q: T(
          'Om een foto van 20 cm breed en 14 cm hoog komt een lijst die overal x cm breed is. De lijst heeft een oppervlakte van 240 cm^2. Hoe breed is de lijst?',
        ),
        steps: [
          'Boven: (20 + 2x) * x = 2x^2 + 20x',
          'Onder: ook 2x^2 + 20x',
          'Links: 14 * x = 14x',
          'Rechts: ook 14x',
          'A = 2x^2 + 20x + 2x^2 + 20x + 14x + 14x = 4x^2 + 68x',
          '4x^2 + 68x = 240',
          'Breng 240 naar het linkerlid. Daarbij verandert 240 in -240.',
          '4x^2 + 68x - 240 = 0',
          'Deel alle termen door 4.',
          'x^2 + 17x - 60 = 0',
          '(x - 3)(x + 20) = 0',
          'x - 3 = 0 ∨ x + 20 = 0',
          'x = 3 ∨ x = -20',
          'x = -20 valt af, want een lengte is niet negatief.',
          'Dus de lijst is 3 cm breed.',
        ],
      },
      watch: 'Een lengte kan niet negatief zijn. Schrijf op welke oplossing afvalt, en waarom.',
    },
  ],
};
