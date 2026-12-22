// Onderwerp: Producten en gelijke termen (#437). Gelijke termen optellen als product (a + a + a = 3a), een
// product van termen korter schrijven (4a · −7b = −28ab), een ontbrekende factor zoeken, en gelijksoortige
// termen optellen, of zien dat het niet kan. De leerling typt het antwoord zelf, in een veld voor een
// uitdrukking (#304). Aftrekken en termen van meer soorten staan in Optellen en aftrekken met letters.
// Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
import { ri, pick, coin, shuffle, until } from '../math.js';
import { H, MC } from './shared.js';
import { T } from '../typeset.js';
import { UF, U, metUitdrukking } from '../uitdrukking.js';
import {
  LETTERS,
  tweeLetters,
  tm,
  termTekst,
  tekst,
  samen,
  keer,
  valkuilen,
  klopt,
  waarde,
  lettersIn,
  W,
  zin,
} from '../lettertermen.js';

const rij = (s) => H(U(s));
// Een regel van de uitwerking met tekst en wiskunde, zie zin in lettertermen.js.
const stap = (...delen) => H(zin(...delen));
// Een getal met een teken dat soms negatief is: in een op de vier gevallen.
const teken = (x) => (ri(0, 3) ? x : -x);

// Maakt de vraag: "Herleid …." met een veld voor de uitdrukking. opgave is de tekst zoals een leerling
// hem typt, goed de lijst termen van het antwoord.
function herleidVraag({ opgave, goed, hint, steps, traps, q }) {
  const antwoord = tekst(goed);
  return metUitdrukking({
    q: q ?? `${T('{{herleiden|Herleid}}')} ${U(opgave)}.`,
    fields: [UF('', antwoord, { letters: lettersIn(opgave, antwoord).join(''), kort: true })],
    hint: T(hint),
    steps,
    traps: valkuilen(goed, traps),
    v: () => klopt(opgave, antwoord),
  });
}

// ---------------------------------------------------------------------------------------------------
// 396 Gelijke termen optellen: a + a + a = 3a, het verschil tussen p + p en p · p, en welke berekening
// hoort bij 4x.

const M_PLUS_KEER = (L) =>
  `Bij plus tel je de termen: ${L} + ${L} + ${L} = 3${L}. Een kwadraat krijg je bij keer: ${L} · ${L} = ${L}².`;

function gelijkSom() {
  const vorm = pick(['letter', 'letter', 'twee', 'getal']),
    L = pick(LETTERS);
  const X =
      vorm === 'letter'
        ? tm(1, L)
        : vorm === 'twee'
          ? tm(1, tweeLetters().join(''))
          : tm(ri(2, 5), L),
    k = vorm === 'getal' ? ri(2, 4) : ri(2, 6),
    x = termTekst(X),
    opgave = Array(k).fill(x).join(' + '),
    goed = [tm(k * X.c, X.m)];
  return herleidVraag({
    opgave,
    goed,
    hint: `Tel je dezelfde term een paar keer op, dan schrijf je dat korter als een product: a + a + a = 3 · a = 3a.`,
    steps: [
      stap('Er staat ', W(String(k)), ` keer de term `, W(x), '.'),
      rij(`${opgave} = ${k} · ${x} = ${tekst(goed)}`),
    ],
    traps: [
      {
        id: 'plus-als-keer',
        als: [[tm(X.c ** k, X.m.repeat(k))]],
        m:
          vorm === 'letter'
            ? M_PLUS_KEER(L)
            : 'Bij plus tel je de termen op. Je vermenigvuldigt de term met het aantal termen.',
      },
      {
        id: 'verkeerd-geteld',
        als: [[tm((k + 1) * X.c, X.m)], [tm((k - 1) * X.c, X.m)]],
        m: 'Tel nog eens hoeveel termen er staan.',
      },
      ...(vorm === 'getal'
        ? [
            {
              id: 'getal-vergeten',
              als: [[tm(k, X.m)], [tm(k + X.c, X.m)]],
              m: `Elke term is ${x}. Dan is ${k} keer ${x} gelijk aan ${k} · ${x}. Vermenigvuldig dus ${k} met ${X.c}.`,
            },
          ]
        : []),
    ],
  });
}

function plusOfKeer() {
  const L = pick(LETTERS),
    plus = coin(),
    opgave = plus ? `${L} + ${L}` : `${L} · ${L}`,
    goed = [plus ? tm(2, L) : tm(1, L + L)];
  return herleidVraag({
    opgave,
    goed,
    hint: `${L} + ${L} is twee keer ${L}. ${L} · ${L} is ${L} keer zichzelf, en dat is een kwadraat.`,
    steps: [rij(`${opgave} = ${tekst(goed)}`)],
    traps: [
      plus
        ? { id: 'plus-als-keer', als: [[tm(1, L + L)]], m: M_PLUS_KEER(L) }
        : {
            id: 'keer-als-plus',
            als: [[tm(2, L)]],
            m: `Er staat keer. ${L} · ${L} is ${L} keer zichzelf, en dat schrijf je als ${L}². 2${L} is ${L} + ${L}.`,
          },
    ],
  });
}

// Welke berekening hoort bij 4x? Een keuze uit vier.
function uitschrijven() {
  const L = pick(LETTERS),
    k = ri(3, 5),
    product = `${k}${L}`,
    keuzes = [
      Array(k).fill(L).join(' + '),
      Array(k).fill(L).join(' · '),
      `${k} + ${L}`,
      Array(k + 1)
        .fill(L)
        .join(' + '),
    ],
    opts = keuzes.map(U);
  return {
    q: `${T('Welke berekening is gelijk aan')} ${U(product)}?`,
    mc: MC(opts, 0),
    hint: T(`${k}${L} betekent ${k} · ${L}: ${k} keer de term ${L}, opgeteld.`),
    steps: [rij(`${product} = ${k} · ${L} = ${keuzes[0]}`)],
    traps: [
      {
        id: 'keer-als-plus',
        f: (v) => v[0] === opts[1],
        m: `${keuzes[1]} is ${L} keer zichzelf, en dat is een macht van ${L}. ${k}${L} is ${k} keer ${L} opgeteld.`,
      },
      {
        id: 'getal-plus-letter',
        f: (v) => v[0] === opts[2],
        m: `Tussen ${k} en ${L} staat een onzichtbare maalpunt: ${k}${L} = ${k} · ${L}, en niet ${k} + ${L}.`,
      },
      {
        id: 'verkeerd-geteld',
        f: (v) => v[0] === opts[3],
        m: 'Tel nog eens hoeveel termen er staan.',
      },
    ],
    // Vul voor de letter een paar getallen in: alleen de goede keuze is steeds gelijk aan het product.
    v: () =>
      [0, 1, 2].every((i) => waarde(keuzes[0], i) === waarde(product, i)) &&
      keuzes.slice(1).every((s) => [0, 1, 2].some((i) => waarde(s, i) !== waarde(product, i))),
  };
}

function s396gelijk() {
  const soort = pick(['som', 'som', 'plusKeer', 'uitschrijven']);
  if (soort === 'som') return gelijkSom();
  return soort === 'plusKeer' ? plusOfKeer() : uitschrijven();
}

// ---------------------------------------------------------------------------------------------------
// 397 Een product korter schrijven: twee of drie factoren, met een negatief getal, een kommagetal, 0 of
// −1, en een letter die twee keer staat. Werkschema: de getallen keer elkaar vooraan, en de letters op
// alfabet erachter.

const KOMMA = [0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1.2, 1.5, 2.5];

// De factoren van het product, als lijst termen. Een factor 1 of −1 zonder letter komt alleen als het
// zo bedoeld is, zoals bij −1 · a.
function productFactoren(soort) {
  const [p, q] = tweeLetters(),
    r = pick(LETTERS.filter((l) => l !== p && l !== q));
  if (soort === 'twee')
    return until(
      () => shuffle([tm(teken(ri(1, 9)), p), tm(teken(ri(1, 9)), q)]),
      (fs) => Math.abs(fs[0].c * fs[1].c) > 1,
    );
  if (soort === 'getal') {
    const met = pick([p, p + q]);
    return shuffle([tm(teken(ri(2, 9))), tm(teken(ri(2, 9)), met)]);
  }
  if (soort === 'drie') {
    const getallen = [teken(ri(2, 5)), teken(ri(2, 5))];
    return coin()
      ? shuffle([tm(getallen[0], p), tm(getallen[1]), tm(1, q)])
      : [tm(getallen[0], p), tm(getallen[1], q), tm(coin() ? 1 : -1, r)];
  }
  if (soort === 'komma') {
    const a = pick(KOMMA);
    return coin()
      ? shuffle([tm(a, p), tm(ri(2, 9), q)])
      : [tm(a, p), tm(pick(KOMMA.filter((x) => x < 1)), q)];
  }
  if (soort === 'nul') return shuffle([tm(0), tm(ri(2, 9), pick([p, p + q]))]);
  if (soort === 'minEen') return coin() ? [tm(-1), tm(1, p)] : [tm(-1, p), tm(ri(2, 9), q)];
  // Een letter die twee keer staat: a · a = a².
  return [tm(teken(ri(1, 6)), p), tm(ri(2, 6), p)];
}

// De tekst van een product: 4a · -7b, zonder haakjes om een negatieve factor, zoals in het boek.
const productTekst = (fs) => fs.map(termTekst).join(' · ');

function s397product() {
  const soort = pick(['twee', 'twee', 'getal', 'drie', 'komma', 'nul', 'minEen', 'kwadraat']);
  const fs = productFactoren(soort),
    opgave = productTekst(fs),
    goed = [keer(...fs)],
    getallen = fs.map((f) => f.c),
    letters = fs.map((f) => f.m).join(''),
    negatief = getallen.some((c) => c < 0),
    som = getallen.reduce((s, c) => s + c, 0);
  // De getallen om te vermenigvuldigen. Een letter zonder getal telt als 1, maar die 1 staat er alleen
  // bij als er anders maar één getal is.
  const zonderEen = getallen.filter((c) => c !== 1),
    getallenRij = (zonderEen.length > 1 ? zonderEen : getallen)
      .map((c) => termTekst(tm(c)))
      .join(' · ');
  const steps =
    soort === 'nul'
      ? ['Keer 0 is altijd 0.', rij(`${opgave} = 0`)]
      : [
          stap(
            'Vermenigvuldig de getallen: ',
            W(`${getallenRij} = ${termTekst(tm(goed[0].c))}`),
            '. Zet de letters op alfabet erachter',
            soort === 'kwadraat' ? '. Twee keer dezelfde letter is een kwadraat.' : '.',
          ),
          rij(`${opgave} = ${tekst(goed)}`),
        ];
  const traps = [
    {
      id: 'getallen-opgeteld',
      als: getallen.length > 1 && soort !== 'nul' ? [[tm(som, letters)]] : [],
      m: 'Tussen de factoren staat keer. Vermenigvuldig de getallen, en tel ze niet op.',
    },
    {
      id: 'teken-fout',
      als: negatief && soort !== 'nul' ? [[tm(-goed[0].c, goed[0].m)]] : [],
      m: 'Let op het teken. Plus keer min is min, en min keer min is plus.',
    },
    {
      id: 'nul-vergeten',
      als: soort === 'nul' ? [fs.filter((f) => f.c !== 0)] : [],
      m: 'Staat er een factor 0 in een product, dan is het product 0.',
    },
    {
      id: 'kwadraat-vergeten',
      als: soort === 'kwadraat' ? [[tm(goed[0].c, fs[0].m)], [tm(2 * goed[0].c, fs[0].m)]] : [],
      m: `Twee keer dezelfde letter is een kwadraat: ${fs[0].m} · ${fs[0].m} = ${fs[0].m}².`,
    },
  ];
  return herleidVraag({
    opgave,
    goed,
    hint: 'Vermenigvuldig de getallen en zet de uitkomst vooraan. Zet de letters op alfabet erachter. Een letter zonder getal ervoor telt als 1 · a, en -a als -1 · a.',
    steps,
    traps,
  });
}

// ---------------------------------------------------------------------------------------------------
// 398 Een ontbrekende factor: 4a · … = 12ab.

function s398factor() {
  const [p, q] = tweeLetters(),
    vorm = pick(['letter', 'letter', 'kwadraat', 'getal', 'alleenGetal']),
    c1 = teken(ri(2, 9)),
    c2 = teken(vorm === 'alleenGetal' ? ri(2, 9) : pick([1, 2, 3, 4, 5, 6, 7, 8, 9]));
  const G = vorm === 'getal' ? tm(c1) : tm(c1, p),
    M = vorm === 'alleenGetal' ? tm(c2) : tm(c2, vorm === 'kwadraat' ? p : q),
    P = keer(G, M),
    [g, a, uit] = [G, M, P].map(termTekst),
    voor = coin(),
    // Het gat staat voor of achter de gegeven factor: 4a · … = 12ab of … · 4a = 12ab.
    vergelijking = voor ? `${U(g)} · … = ${U(uit)}` : `… · ${U(g)} = ${U(uit)}`,
    goed = [M],
    // In een melding staat de tekst zoals hij is, dus een kwadraat als ².
    [gm, um] = [g, uit].map((x) => x.replace('^2', '²'));
  const traps = [
    {
      id: 'afgetrokken',
      als: [samen([P, tm(-G.c, G.m)])],
      m: `Er staat keer. Zoek wat je met ${gm} vermenigvuldigt om ${um} te krijgen.`,
    },
    {
      id: 'letter-vergeten',
      als: M.m ? [[tm(c2)]] : [],
      m:
        vorm === 'kwadraat'
          ? `Het getal klopt, maar er moet nog een letter bij. In de uitkomst staat ${p} twee keer en in de gegeven factor maar één keer, dus er moet nog een ${p} bij.`
          : `Het getal klopt, maar er moet nog een letter bij. Welke letter staat in ${um} en nog niet in ${gm}?`,
    },
    {
      id: 'letter-te-veel',
      als: [[tm(c2, P.m)]],
      m: `In ${gm} staat al een deel van de letters. Op de stippen komt alleen wat er nog bij moet.`,
    },
    {
      id: 'teken-fout',
      als: [[tm(-c2, M.m)]],
      m: 'Let op het teken. Plus keer min is min, en min keer min is plus.',
    },
  ];
  return metUitdrukking({
    q: `${T('Wat moet er op de stippen staan?')} ${vergelijking}`,
    fields: [UF('', a, { letters: lettersIn(a, uit).join(''), kort: true })],
    hint: T(
      'Zoek eerst het getal: welk getal keer het getal dat er staat, geeft het getal van de uitkomst? Kijk dan welke letters er nog bij moeten.',
    ),
    steps: [
      stap(
        'Het getal: ',
        W(`${termTekst(tm(G.c))} · ${termTekst(tm(c2))} = ${termTekst(tm(P.c))}`),
        '.',
      ),
      M.m
        ? stap('De letters: ', W(g), ' heeft nog ', W(M.m), ' nodig om ', W(uit), ' te worden.')
        : stap('De letters van ', W(g), ' en ', W(uit), ' zijn al gelijk.'),
      stap(
        'Op de stippen komt ',
        W(a),
        '. Controle: ',
        W(`${productTekst(voor ? [G, M] : [M, G])} = ${uit}`),
        '.',
      ),
    ],
    traps: valkuilen(goed, traps),
    // Vul getallen in voor de letters: de factor keer het antwoord geeft de uitkomst.
    v: () => klopt(`${g} · (${a})`, uit),
  });
}

// ---------------------------------------------------------------------------------------------------
// 399 Gelijksoortige termen optellen: typen, of kiezen of het korter kan.

function optellenTypen() {
  const L = pick(LETTERS),
    vorm = pick(['letter', 'letter', 'twee', 'komma']),
    m = vorm === 'twee' ? tweeLetters().join('') : L,
    n = ri(2, 3),
    cs = Array.from({ length: n }, () =>
      pick(vorm === 'komma' ? [0.5, 1.5, 2.5, 0.2, 1.2, 0.4, 3.5] : [1, 1, 2, 3, 4, 5, 6, 7, 8, 9]),
    ),
    lijst = cs.map((c) => tm(c, m)),
    opgave = tekst(lijst),
    goed = samen(lijst),
    totaal = cs.reduce((s, c) => s + c, 0);
  const steps = [rij(`${opgave} = ${tekst(goed)}`)];
  return herleidVraag({
    opgave,
    goed,
    hint: 'Tel alleen termen op met precies dezelfde letters. Tel de getallen op, en de letters blijven hetzelfde. Een losse letter telt als 1.',
    steps,
    traps: [
      {
        id: 'plus-als-keer',
        als: [[tm(totaal, m + m)]],
        m: 'Bij optellen blijven de letters hetzelfde: 5p + 3p = 8p. Een kwadraat krijg je alleen bij keer.',
      },
      {
        id: 'een-vergeten',
        als: cs.includes(1) ? [samen(lijst.filter((x) => x.c !== 1))] : [],
        m: `Een term zonder getal ervoor telt als 1: ${termTekst(tm(1, m))} = 1${termTekst(tm(1, m))}.`,
      },
    ],
  });
}

// Kan het korter? Een som van twee termen, en vier keuzes, waaronder "Kan niet".
function kanHet() {
  const [p, q] = tweeLetters(),
    r = pick(LETTERS.filter((l) => l !== p && l !== q)),
    c1 = ri(2, 9),
    c2 = pick([1, 2, 3, 4, 5, 6, 7, 8, 9]),
    t2 = (m) => `${c2 === 1 ? '' : c2}${m}`;
  const vorm = pick([
    'gelijk',
    'gelijk',
    'omgedraaid',
    'letters',
    'letterGetal',
    'tweeEen',
    'tweeAnder',
  ]);
  let a, b, bTekst;
  if (vorm === 'gelijk') [a, b] = [tm(c1, p), tm(c2, p)];
  else if (vorm === 'omgedraaid') {
    // ab en ba zijn dezelfde letters: gelijksoortig.
    [a, b] = [tm(c1, p + q), tm(c2, p + q)];
    bTekst = t2(q + p);
  } else if (vorm === 'letters') [a, b] = [tm(c1, p), tm(c2, q)];
  // Een los getal vanaf 3: dan is c1 + b nooit c1 · b, en zijn de foute keuzes verschillend.
  else if (vorm === 'letterGetal') [a, b] = [tm(c1, p), tm(ri(3, 9))];
  else if (vorm === 'tweeEen') [a, b] = [tm(c1, p + q), tm(c2, p)];
  else [a, b] = [tm(c1, p + q), tm(c2, p + r)];
  const opgave = `${termTekst(a)} + ${bTekst ?? termTekst(b)}`,
    kan = a.m === b.m,
    goed = samen([a, b]),
    alles = a.m + b.m,
    KAN_NIET = T('Kan niet');
  // De keuzes als [html, id van de valkuil]. De goede keuze staat eerst. Een keuze die al eerder staat,
  // valt weg, zodat een foute keuze nooit gelijk is aan de goede.
  const alle = (
    kan
      ? [
          [U(tekst(goed)), null],
          [KAN_NIET, 'wel-gelijksoortig'],
          [U(termTekst(tm(a.c * b.c, a.m))), 'plus-als-keer'],
          [U(termTekst(tm(a.c + b.c, a.m + a.m))), 'plus-als-keer'],
        ]
      : [
          [KAN_NIET, null],
          [U(termTekst(tm(a.c + b.c, alles))), 'ongelijk-samengenomen'],
          // Bij een los getal: de getallen opgeteld zonder letter.
          [U(termTekst(tm(a.c + b.c, b.m ? a.m : ''))), 'ongelijk-samengenomen'],
          [U(termTekst(tm(a.c * b.c, alles))), 'plus-als-keer'],
        ]
  ).filter(([h], i, lijst) => lijst.findIndex(([x]) => x === h) === i);
  const opts = alle.map(([h]) => h),
    trap = (id, m) => {
      const bij = alle.filter(([, t]) => t === id).map(([h]) => h);
      return bij.length ? [{ id, f: (v) => bij.includes(v[0]), m }] : [];
    };
  return {
    q: `${T('Schrijf korter, als dat kan:')} ${U(opgave)}`,
    mc: MC(opts, 0),
    hint: T(
      'Je kunt alleen {{gelijksoortige-termen|gelijksoortige termen}} optellen: termen met precies dezelfde letters. Kan het niet, kies dan Kan niet.',
    ),
    steps: kan
      ? [
          vorm === 'omgedraaid'
            ? stap(
                'De letters ',
                W(q + p),
                ' en ',
                W(p + q),
                ' zijn dezelfde letters, dus de termen zijn gelijksoortig.',
              )
            : 'De termen hebben precies dezelfde letters, dus ze zijn gelijksoortig.',
          rij(`${opgave} = ${tekst(goed)}`),
        ]
      : [
          stap(
            'De termen ',
            W(termTekst(a)),
            ' en ',
            W(termTekst(b)),
            ' hebben niet precies dezelfde letters. Ze zijn niet gelijksoortig.',
          ),
          H(`${U(opgave)} ${T('kan niet')}`),
        ],
    traps: [
      ...trap(
        'wel-gelijksoortig',
        'Deze termen hebben precies dezelfde letters, dus je kunt ze wel optellen. De volgorde van de letters maakt niet uit.',
      ),
      ...trap(
        'ongelijk-samengenomen',
        vorm === 'letterGetal'
          ? 'Een los getal is niet gelijksoortig met een term met een letter. Die kun je niet optellen.'
          : 'Alleen termen met precies dezelfde letters kun je optellen. Hier zijn de letters verschillend.',
      ),
      ...trap(
        'plus-als-keer',
        kan
          ? 'Er staat plus. Tel de getallen op, en de letters blijven hetzelfde.'
          : `Er staat plus, geen keer. En deze termen kun je niet optellen, want ${
              vorm === 'letterGetal'
                ? 'een los getal is niet gelijksoortig met een term met een letter.'
                : 'de letters zijn verschillend.'
            }`,
      ),
    ],
    // Gelijksoortig betekent: de ene term is steeds hetzelfde getal keer de andere. Vul getallen in en
    // kijk of de verhouding gelijk blijft.
    v: () => {
      const [ta, tb] = [termTekst(a), bTekst ?? termTekst(b)],
        ls = lettersIn(ta, tb),
        r0 = waarde(ta, 0, ls) / waarde(tb, 0, ls);
      const zelfdeVerhouding = [1, 2].every(
        (i) => Math.abs(waarde(ta, i, ls) / waarde(tb, i, ls) - r0) < 1e-9,
      );
      return (
        zelfdeVerhouding === kan &&
        (!kan || klopt(opgave, tekst(goed))) &&
        new Set(opts).size === opts.length &&
        opts.length >= 3
      );
    },
  };
}

const s399optellen = () => (ri(0, 2) ? optellenTypen() : kanHet());

// ---------------------------------------------------------------------------------------------------
// 416 Keer en plus door elkaar, zoals 2a · 3b + 4ab: eerst keer, dan de gelijksoortige termen.

function s416keerPlus() {
  const [p, q] = tweeLetters(),
    vorm = pick(['gelijk', 'gelijk', 'kwadraat', 'anders']),
    min = coin();
  const { f1, f2, T3, goed } = until(
    () => {
      const f1 = tm(ri(2, 6), p),
        f2 = tm(ri(2, 6), vorm === 'kwadraat' ? p : q),
        P = keer(f1, f2),
        T3 = tm(ri(2, 9), vorm === 'anders' ? pick([p, q]) : P.m);
      return { f1, f2, T3, goed: samen([P, min ? tm(-T3.c, T3.m) : T3]) };
    },
    ({ goed }) => goed.length > 0,
  );
  const P = keer(f1, f2),
    product = productTekst([f1, f2]),
    op = min ? '-' : '+',
    opgave = `${product} ${op} ${termTekst(T3)}`,
    antwoord = tekst(goed),
    getekend = min ? -T3.c : T3.c;
  const traps = [
    {
      id: 'plus-voor-keer',
      als: vorm === 'anders' ? [] : [[tm(f1.c * (f2.c + getekend), P.m)]],
      m: 'Keer gaat voor plus en min. Reken eerst het product uit.',
    },
    {
      id: 'ongelijk-samengenomen',
      als: vorm === 'anders' ? [[tm(P.c + getekend, P.m)], [tm(P.c + getekend, T3.m)]] : [],
      m: 'De termen hebben niet precies dezelfde letters. Je kunt ze niet samennemen.',
    },
    {
      id: 'plus-als-keer',
      als: [[keer(P, T3)]],
      m: min
        ? 'Na het product staat min. Trek de laatste term ervan af.'
        : 'Na het product staat plus. Tel de laatste term erbij op.',
    },
    {
      id: 'teken-fout',
      als: [samen([P, tm(-getekend, T3.m)])],
      m: min ? 'Na het product staat min, niet plus.' : 'Na het product staat plus, niet min.',
    },
  ];
  return herleidVraag({
    opgave,
    goed,
    hint: 'Eerst keer: schrijf het product korter. Kijk daarna of de termen gelijksoortig zijn. Alleen dan neem je ze samen.',
    steps: [
      stap('Eerst keer: ', W(`${product} = ${termTekst(P)}`), '.'),
      vorm === 'anders'
        ? stap(
            'De termen ',
            W(termTekst(P)),
            ' en ',
            W(termTekst(T3)),
            ' zijn niet gelijksoortig, dus ze blijven los staan.',
          )
        : 'De termen zijn gelijksoortig, dus je neemt ze samen.',
      rij(
        `${opgave} = ${termTekst(P)} ${op} ${termTekst(T3)}${vorm === 'anders' ? '' : ` = ${antwoord}`}`,
      ),
    ],
    traps,
  });
}

export default {
  slug: 'producten-en-gelijke-termen',
  title: 'Producten en gelijke termen',
  intro:
    'Met letters kun je rekenen zonder te weten welk getal erbij hoort. Hier schrijf je een som van gelijke termen als product, zoals a + a + a = 3a, en een product korter, zoals 4a · 3b = 12ab. Ook tel je gelijksoortige termen op, en zie je wanneer dat niet kan.',
  description:
    'Rekenen met letters oefenen: gelijke termen optellen, producten korter schrijven zoals 4a · 3b = 12ab, en gelijksoortige termen. Gratis met uitleg en hints.',
  videos: {},
  rek: 'simpel',
  skills: [
    [396, 'Gelijke termen optellen', s396gelijk],
    [397, 'Een product korter schrijven', s397product],
    [398, 'Een ontbrekende factor', s398factor],
    [399, 'Gelijksoortige termen optellen', s399optellen],
    [416, 'Keer en plus door elkaar', s416keerPlus],
  ],
  learn: [
    {
      t: 'Gelijke termen optellen',
      p: [
        zin(
          'Tel je dezelfde {{term|term}} een paar keer op, dan schrijf je dat korter als een product: ',
          W('a + a + a = 3 · a = 3a'),
          '. Het korter schrijven heet {{herleiden|herleiden}}.',
        ),
        zin(
          'Tussen een getal en een letter laat je de maalpunt weg: ',
          W('3 · a = 3a'),
          '. Bij keer met dezelfde letter krijg je een kwadraat: ',
          W('a · a = a^2'),
          '.',
        ),
      ],
      ex: {
        q: `${T('{{herleiden|Herleid}}')} ${U('k + k + k + k')}.`,
        steps: [rij('k + k + k + k = 4 · k = 4k')],
      },
      watch: zin('Verwar plus en keer niet: ', W('p + p = 2p'), ', maar ', W('p · p = p^2'), '.'),
    },
    {
      t: 'Een product korter schrijven',
      p: [
        zin(
          'Een letter zonder getal ervoor telt als 1: ',
          W('a = 1a'),
          ' en ',
          W('-a = -1a'),
          '. Staat er een factor 0, dan is het product 0.',
        ),
        'Een product van termen met letters schrijf je zo korter:',
      ],
      how: [
        'Vermenigvuldig de getallen en zet de uitkomst vooraan.',
        'Zet de letters op alfabet erachter. Twee keer dezelfde letter is een kwadraat.',
        'Laat de maalpunten weg.',
      ],
      ex: {
        q: `${T('{{herleiden|Herleid}}')} ${U('6q · -3p')}.`,
        steps: [
          stap('De getallen: ', W('6 · -3 = -18'), '. De letters op alfabet: ', W('pq'), '.'),
          rij('6q · -3p = -18pq'),
        ],
      },
      ex2: {
        q: `${T('{{herleiden|Herleid}}')} ${U('0,5x · 8 · y')}.`,
        steps: [rij('0,5x · 8 · y = 4xy')],
      },
      watch: zin(
        'Bij keer vermenigvuldig je de getallen. Tel ze niet op: ',
        W('2a · 5b = 10ab'),
        ', en niet ',
        W('7ab'),
        '.',
      ),
    },
    {
      t: 'Een ontbrekende factor',
      p: [
        zin(
          'Bij ',
          W('5x'),
          ' · … = ',
          W('20xy'),
          ' zoek je eerst het getal: 5 · 4 = 20. Dan de letters: bij ',
          W('x'),
          ' moet nog ',
          W('y'),
          '. Op de stippen komt dus ',
          W('4y'),
          '.',
        ),
      ],
    },
    {
      t: 'Gelijksoortige termen optellen',
      p: [
        zin(
          'Termen met precies dezelfde letters heten {{gelijksoortige-termen|gelijksoortig}}. Die kun je optellen: tel de getallen op, en de letters blijven hetzelfde. ',
          W('5p + 3p = 8p'),
          ' en ',
          W('4ab + ba = 5ab'),
          ', want ',
          W('ba'),
          ' is hetzelfde als ',
          W('ab'),
          '.',
        ),
        zin(
          'Zijn de letters verschillend, dan kan het niet korter. Je schrijft: ',
          W('3a + 4b'),
          ' kan niet. Een term met een letter en een los getal zijn ook niet gelijksoortig: ',
          W('2x + 5'),
          ' kan niet korter.',
        ),
      ],
      ex: {
        q: `${T('{{herleiden|Herleid}}')} ${U('4d + d + 2d')}.`,
        steps: [rij('4d + d + 2d = 7d')],
      },
      watch: zin('Een losse letter telt als 1: ', W('6m + m = 7m'), ', en niet ', W('6m'), '.'),
    },
    {
      t: 'Keer en plus door elkaar',
      p: [
        zin(
          'Staan keer en plus in één uitdrukking, dan gaat keer voor. Schrijf eerst het product korter. Neem daarna de {{gelijksoortige-termen|gelijksoortige termen}} samen.',
        ),
      ],
      ex: {
        q: `${T('{{herleiden|Herleid}}')} ${U('3m · 2n + 5mn')}.`,
        steps: [rij('3m · 2n + 5mn = 6mn + 5mn = 11mn')],
      },
    },
  ],
};
