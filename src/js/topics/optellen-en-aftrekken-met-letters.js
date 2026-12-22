// Onderwerp: Optellen en aftrekken met letters (#437). Gelijksoortige termen aftrekken, termen van meer
// soorten door elkaar samennemen (ook met + −, − − en haakjes na een min), een ontbrekende term of factor,
// een letterpiramide, en de omtrek en oppervlakte van een figuur uit rechthoeken met zijden in letters.
// De leerling typt het antwoord zelf, in een veld voor een uitdrukking (#304). Producten en gelijke termen
// optellen staan in Producten en gelijke termen. Vraaggeneratoren staan bovenaan, de uitleg en de lijst
// met vraagsoorten onderaan.
import { ri, pick, coin, shuffle, until } from '../math.js';
import { H, F } from './shared.js';
import { T } from '../typeset.js';
import { geo } from '../figures.js';
import { piramideFig } from '../getalfiguren.js';
import { UF, U, metUitdrukking, invullen } from '../uitdrukking.js';
import {
  LETTERS,
  tweeLetters,
  tm,
  termTekst,
  tekst,
  samen,
  keer,
  min,
  valkuilen,
  klopt,
  lettersIn,
  W,
  zin,
} from '../lettertermen.js';

const rij = (s) => H(U(s));
// Een regel van de uitwerking met tekst en wiskunde, zie zin in lettertermen.js.
const stap = (...delen) => H(zin(...delen));
// Een uitwerking onder elkaar: elke regel de hele uitdrukking opnieuw. Elke regel eindigt op =, de
// laatste op = uitkomst. Een regel die gelijk is aan de vorige, valt weg.
function regels(delen) {
  const ds = delen.filter((x, i) => i === 0 || x !== delen[i - 1]);
  if (ds.length < 2) return [rij(ds[0])];
  return [
    ...ds.slice(0, -2).map((x) => rij(`${x} =`)),
    rij(`${ds[ds.length - 2]} = ${ds[ds.length - 1]}`),
  ];
}
// De veldhulp voor één antwoord, met de letters van de vraag op de Rekenhulp.
const veld = (antwoord, ...teksten) =>
  UF('', antwoord, { letters: lettersIn(antwoord, ...teksten).join(''), kort: true });

const M_TEKEN_MEE =
  'Let op het minteken: dat hoort bij de term erachter, en verhuist mee als je de termen anders zet.';

// ---------------------------------------------------------------------------------------------------
// 400 Gelijksoortige termen aftrekken. De uitkomst kan ook negatief, 0, a of −a zijn.

function s400aftrekken() {
  const soort = pick(['positief', 'negatief', 'nul', 'een', 'minEen', 'minMin', 'drie']),
    m = ri(0, 4) ? pick(LETTERS) : tweeLetters().join('');
  let cs;
  if (soort === 'positief') {
    const a = ri(5, 15);
    cs = [a, -ri(1, a - 2)];
  } else if (soort === 'negatief') {
    const a = ri(1, 9);
    cs = [a, -ri(a + 2, 15)];
  } else if (soort === 'nul') {
    const a = ri(1, 12);
    cs = [a, -a];
  } else if (soort === 'een') {
    const a = ri(3, 12);
    cs = [a, -(a - 1)];
  } else if (soort === 'minEen') {
    const a = ri(1, 11);
    cs = [a, -(a + 1)];
  } else if (soort === 'minMin') cs = [-ri(1, 9), -ri(1, 9)];
  else cs = [ri(4, 15), -ri(1, 9), (coin() ? 1 : -1) * ri(1, 9)];
  const lijst = cs.map((c) => tm(c, m)),
    opgave = tekst(lijst),
    goed = samen(lijst),
    r = goed.length ? goed[0].c : 0,
    letter = termTekst(tm(1, m)),
    // Bij 1, −1 en 0 staat de tussenstap erbij: 1a = a, −1a = −a en 0a = 0.
    tussen = Math.abs(r) === 1 || r === 0 ? [`${r}${letter}`] : [];
  const [a, b] = cs.map(Math.abs);
  return metUitdrukking({
    q: `${T('{{herleiden|Herleid}}')} ${U(opgave)}.`,
    fields: [veld(tekst(goed), opgave)],
    hint: T(
      'Trek de getallen voor de letters van elkaar af. De letters blijven hetzelfde. De uitkomst kan ook negatief zijn, of 0.',
    ),
    steps: [rij([opgave, ...tussen, tekst(goed)].join(' = '))],
    traps: valkuilen(goed, [
      {
        id: 'verschil-omgedraaid',
        als: r && soort !== 'minMin' ? [[tm(-r, m)]] : [],
        m:
          r < 0
            ? 'Je haalt meer weg dan er is, dus de uitkomst is negatief.'
            : 'Je haalt minder weg dan er is, dus de uitkomst is positief.',
      },
      {
        id: 'min-min-fout',
        als: soort === 'minMin' ? [[tm(-a + b, m)], [tm(a + b, m)]] : [],
        m: `Je begint bij -${a}${letter} en haalt er nog ${b}${letter} af. Dan kom je verder onder 0: tel ${a} en ${b} op en zet de min ervoor.`.replace(
          /-/g,
          '−',
        ),
      },
      {
        id: 'letter-vergeten',
        als: Math.abs(r) === 1 ? [[tm(r)]] : [],
        m: `De letter blijft staan: 1${letter} schrijf je als ${letter}, en −1${letter} als −${letter}.`,
      },
      {
        id: 'nul-met-letter',
        als: soort === 'nul' ? [[tm(1, m)]] : [],
        m: `Haal je alles weg, dan blijft er 0${letter} over, en dat is 0.`,
      },
    ]),
    v: () => klopt(opgave, tekst(goed)),
  });
}

// ---------------------------------------------------------------------------------------------------
// 401 Termen van meer soorten door elkaar: gelijksoortige termen bij elkaar zetten (het minteken gaat
// mee) en per soort samennemen. Ook met + −, − − en haakjes na een min.

// De termen op soort gezet: de soorten in de volgorde waarin ze voor het eerst staan.
function opSoort(lijst) {
  const soorten = [...new Set(lijst.map((x) => x.m))];
  return soorten.flatMap((s) => lijst.filter((x) => x.m === s));
}
// Twee soorten termen: twee letters, een letter en een los getal, of ab naast a.
function tweeSoorten() {
  const [p, q] = tweeLetters();
  return pick([
    [p, q],
    [p, q],
    [p, ''],
    [p + q, p],
  ]);
}
// Coëfficiënten van een soort: n getallen van −9 tot 9 zonder 0. Met nul: true is de som 0.
const coef = (n, nul = false) =>
  until(
    () => Array.from({ length: n }, () => (coin() ? 1 : -1) * ri(1, 9)),
    (xs) => (xs.reduce((s, x) => s + x, 0) === 0) === nul,
  );

function doorElkaar() {
  const [s1, s2] = tweeSoorten(),
    weg = ri(0, 4) === 0,
    welke = coin(),
    c1 = coef(2, weg && welke),
    c2 = coef(2, weg && !welke),
    lijst = until(
      () => shuffle([...c1.map((c) => tm(c, s1)), ...c2.map((c) => tm(c, s2))]),
      // Zo dat je de termen echt anders moet zetten.
      (l) => tekst(opSoort(l)) !== tekst(l),
    );
  return { opgave: tekst(lijst), lijst, rijen: [tekst(lijst), tekst(opSoort(lijst))] };
}
// Met + − en − −, zoals 7a + −3b − −5a. Elk deel is [teken, term].
function tweeTekens() {
  const [s1, s2] = tweeSoorten();
  return until(
    () => {
      const delen = shuffle([
        tm((coin() ? 1 : -1) * ri(1, 9), s1),
        tm((coin() ? 1 : -1) * ri(1, 9), s1),
        tm((coin() ? 1 : -1) * ri(1, 9), s2),
      ]).map((t, i) => [i === 0 ? '+' : pick(['+', '-']), t]);
      const opgave = delen
          .map(([op, t], i) => (i === 0 ? termTekst(t) : `${op} ${termTekst(t)}`))
          .join(' '),
        lijst = delen.map(([op, t]) => (op === '-' ? tm(-t.c, t.m) : t));
      return { opgave, lijst, delen, rijen: [opgave, tekst(lijst), tekst(opSoort(lijst))] };
    },
    // Er staat minstens één keer + − of − −, en de uitkomst heeft een term met een letter.
    (x) => x.delen.some(([op, t], i) => i > 0 && t.c < 0) && samen(x.lijst).some((t) => t.m),
  );
}
// Haakjes na een min, met gelijksoortige termen tussen de haakjes: 8y − (3y − 2y). Eerst binnen de
// haakjes.
function haakjes() {
  const [s1, s2] = tweeSoorten(),
    met = coin(),
    A = tm(ri(2, 15), s1),
    B = tm(ri(1, 9), s1),
    op = pick(['+', '-']),
    // Tussen de haakjes komt niet 0 uit.
    C = until(
      () => tm(ri(1, 9), s1),
      (t) => op === '+' || t.c !== B.c,
    ),
    binnen = samen([B, op === '+' ? C : tm(-C.c, s1)]),
    I = binnen.length ? binnen[0] : tm(0),
    D = tm(ri(1, 9), s2),
    voor = met ? [A, D] : [A],
    opgave = `${tekst(voor)} - (${termTekst(B)} ${op} ${termTekst(C)})`,
    lijst = [...voor, tm(-I.c, I.m)];
  return {
    opgave,
    lijst,
    haakjes: { voor, B, C, op },
    rijen: [opgave, `${tekst(voor)} - ${termTekst(I)}`, tekst(lijst), tekst(opSoort(lijst))],
  };
}

function s401doorElkaar() {
  const vorm = pick(['soorten', 'soorten', 'tekens', 'haakjes']),
    x = vorm === 'soorten' ? doorElkaar() : vorm === 'tekens' ? tweeTekens() : haakjes(),
    goed = samen(x.lijst),
    antwoord = tekst(goed);
  // Het minteken blijft niet bij de term als je de termen anders zet.
  const gezet = opSoort(x.lijst),
    zonderMin = gezet.map((t, i) => (t.c < 0 && x.lijst.indexOf(t) !== i ? tm(-t.c, t.m) : t));
  const losGetal = x.lijst.some((t) => !t.m) && goed.some((t) => t.m);
  const traps = [
    { id: 'min-niet-meegenomen', als: [samen(zonderMin)], m: M_TEKEN_MEE },
    {
      id: 'twee-tekens',
      // + − gelezen als plus, en − − als min.
      als: x.delen
        ? [
            samen(
              x.delen.map(([op, t], i) =>
                i === 0 ? t : op === '+' ? tm(Math.abs(t.c), t.m) : tm(-Math.abs(t.c), t.m),
              ),
            ),
          ]
        : [],
      m: 'Staan er twee tekens na elkaar, dan wordt + − een min, en − − een plus.',
    },
    {
      id: 'haakjes-genegeerd',
      als: x.haakjes
        ? [
            samen([
              ...x.haakjes.voor,
              tm(-x.haakjes.B.c, x.haakjes.B.m),
              x.haakjes.op === '+' ? x.haakjes.C : tm(-x.haakjes.C.c, x.haakjes.C.m),
            ]),
          ]
        : [],
      m: 'Reken eerst uit wat tussen de haakjes staat. De uitkomst trek je daarna in één keer af.',
    },
    {
      id: 'los-getal-erbij',
      als: losGetal
        ? [
            (() => {
              const met = goed.find((t) => t.m),
                los = goed.find((t) => !t.m);
              return [tm(met.c + (los ? los.c : 0), met.m)];
            })(),
          ]
        : [],
      m: 'Een los getal is niet gelijksoortig met een term met een letter. Dat laat je apart staan.',
    },
  ];
  return metUitdrukking({
    q: `${T('{{herleiden|Herleid}}')} ${U(x.opgave)}.`,
    fields: [veld(antwoord, x.opgave)],
    hint: T(
      x.haakjes
        ? 'Reken eerst uit wat tussen de haakjes staat. Zet daarna de {{gelijksoortige-termen|gelijksoortige termen}} bij elkaar, met hun teken, en neem ze per soort samen.'
        : 'Zet de {{gelijksoortige-termen|gelijksoortige termen}} bij elkaar. Het teken voor een term gaat mee. Neem daarna per soort de termen samen.',
    ),
    steps: [
      ...(x.delen ? [H(T('+ − wordt −, en − − wordt +.'))] : []),
      ...(x.haakjes ? ['Eerst binnen de haakjes.'] : []),
      ...regels([...x.rijen, antwoord]),
    ],
    traps: valkuilen(goed, traps),
    v: () => klopt(x.opgave, antwoord),
  });
}

// ---------------------------------------------------------------------------------------------------
// 402 Plus of keer: een ontbrekende term of factor, zoals 5a + … = 8a of 5a · … = 15a².

function s402plusOfKeer() {
  const [p, q] = tweeLetters(),
    vorm = pick(['plus', 'plus', 'min', 'minVoor', 'keer', 'keer', 'andereSoort']);
  let links, rechts, x, terug, controle, traps;
  if (vorm === 'plus') {
    const A = tm(ri(1, 12), p);
    x = until(
      () => tm((ri(0, 3) ? 1 : -1) * ri(1, 12), p),
      (t) => A.c + t.c !== 0,
    );
    const S = samen([A, x]);
    links = `${U(termTekst(A))} + … = ${U(tekst(S))}`;
    rechts = [termTekst(A), tekst(S)];
    terug = W(`${tekst(S)} - ${termTekst(A)} = ${termTekst(x)}`);
    controle = `${termTekst(A)} + ${termTekst(x)} = ${tekst(S)}`;
    traps = [
      {
        id: 'keer-in-plaats-van-plus',
        als: S[0].c % A.c === 0 ? [[tm(S[0].c / A.c)]] : [],
        m: `Er staat plus. Zoek wat je bij ${termTekst(A)} moet optellen om ${tekst(S)} te krijgen.`,
      },
      {
        id: 'opgeteld',
        als: [samen([...S, A])],
        m: `Reken terug: trek ${termTekst(A)} af van ${tekst(S)}.`,
      },
    ];
  } else if (vorm === 'min') {
    const A = tm(ri(2, 15), p);
    x = until(
      () => tm(ri(1, 15), p),
      (t) => t.c !== A.c,
    );
    const D = samen([A, min([x])[0]]);
    links = `${U(termTekst(A))} − … = ${U(tekst(D))}`;
    rechts = [termTekst(A), tekst(D)];
    terug = W(`${termTekst(A)} - ${tekst(D)} = ${termTekst(x)}`);
    controle = `${termTekst(A)} - ${termTekst(x)} = ${tekst(D)}`;
    traps = [
      {
        id: 'opgeteld',
        als: [samen([A, ...D])],
        m: `Wat haal je van ${termTekst(A)} af om ${tekst(D)} over te houden? Reken ${termTekst(A)} min ${tekst(D)}.`,
      },
    ];
  } else if (vorm === 'minVoor') {
    const A = tm(ri(1, 12), p);
    x = until(
      () => tm(ri(1, 15), p),
      (t) => t.c !== A.c,
    );
    const D = samen([x, min([A])[0]]);
    links = `… − ${U(termTekst(A))} = ${U(tekst(D))}`;
    rechts = [termTekst(A), tekst(D)];
    terug = W(`${tekst(D)} + ${termTekst(A)} = ${termTekst(x)}`);
    controle = `${termTekst(x)} - ${termTekst(A)} = ${tekst(D)}`;
    traps = [
      {
        id: 'afgetrokken',
        als: [samen([...D, min([A])[0]])],
        m: `Reken terug: er is ${termTekst(A)} afgehaald, dus tel ${termTekst(A)} weer op.`,
      },
    ];
  } else if (vorm === 'keer') {
    const A = tm((ri(0, 3) ? 1 : -1) * ri(2, 9), p);
    x = tm((ri(0, 3) ? 1 : -1) * ri(2, 9), pick([p, q, '']));
    const P = keer(A, x);
    links = `${U(termTekst(A))} · … = ${U(termTekst(P))}`;
    rechts = [termTekst(A), termTekst(P)];
    terug = W(`${termTekst(tm(A.c))} · ${termTekst(tm(x.c))} = ${termTekst(tm(P.c))}`);
    controle = `${termTekst(A)} · ${termTekst(x)} = ${termTekst(P)}`;
    traps = [
      {
        id: 'plus-in-plaats-van-keer',
        als: [samen([P, min([A])[0]])],
        m: `Er staat keer. Zoek wat je met ${termTekst(A)} vermenigvuldigt om ${termTekst(P)} te krijgen.`,
      },
      {
        id: 'letter-vergeten',
        als: x.m ? [[tm(x.c)]] : [],
        m: `Het getal klopt, maar er moet nog een letter bij. Kijk welke letters ${termTekst(P)} heeft.`,
      },
    ];
  } else {
    // Een term van een andere soort: 4x + … = 4x + 3y, of 3a + 2b + … = 5a + 2b.
    const A = tm(ri(1, 9), p),
      B = tm(ri(1, 9), q),
      eerst = coin();
    x = eerst ? B : tm(ri(1, 9), p);
    const voor = eerst ? [A] : [A, B],
      S = samen([...voor, x]);
    links = `${U(tekst(voor))} + … = ${U(tekst(S))}`;
    rechts = [tekst(voor), tekst(S)];
    terug = eerst
      ? W(`${tekst(S)} - ${termTekst(A)} = ${termTekst(x)}`)
      : W(`${termTekst(S[0])} - ${termTekst(A)} = ${termTekst(x)}`);
    controle = `${tekst(voor)} + ${termTekst(x)} = ${tekst(S)}`;
    traps = [
      {
        id: 'hele-kant',
        als: [S],
        m: 'Op de stippen komt alleen wat er links nog ontbreekt. Vergelijk links en rechts per soort.',
      },
    ];
  }
  const antwoord = termTekst(x),
    plusMin = vorm !== 'keer';
  return metUitdrukking({
    q: `${T('Wat moet er op de stippen staan?')} ${links}`,
    fields: [veld(antwoord, ...rechts)],
    hint: T(
      plusMin
        ? 'Reken terug. Bij plus trek je af, en bij min tel je op of trek je af. Kijk goed of er plus, min of keer staat.'
        : 'Er staat keer. Zoek eerst het getal en kijk dan welke letters er nog bij moeten.',
    ),
    steps: [
      stap(plusMin ? 'Reken terug: ' : 'Het getal: ', terug, '.'),
      ...(vorm === 'keer'
        ? [
            x.m
              ? stap('De letters: er moet nog ', W(x.m), ' bij.')
              : 'De letters zijn al hetzelfde, dus er komt alleen een getal.',
          ]
        : []),
      stap('Op de stippen komt ', W(antwoord), '. Controle: ', W(controle), '.'),
    ],
    traps: valkuilen(
      [x],
      [
        ...traps,
        {
          id: 'teken-fout',
          als: [[tm(-x.c, x.m)]],
          m: 'Let op het teken van je antwoord. Vul het in en controleer.',
        },
      ],
    ),
    // Vul het antwoord in op de stippen en reken beide kanten uit met getallen voor de letters.
    v: () => klopt(controle.split(' = ')[0], controle.split(' = ')[1]),
  });
}

// ---------------------------------------------------------------------------------------------------
// 403 Een letterpiramide: elk vak is de som van de twee vakken eronder. Bovenaan uitrekenen, of
// terugrekenen naar een vak onderaan. Een vak heeft hoogstens twee termen, zodat de piramide op een
// telefoon past.

function s403piramide() {
  const [p, q] = tweeLetters(),
    [s1, s2] = pick([
      [p, q],
      [p, q],
      [p, ''],
    ]),
    terug = coin();
  // De som van twee vakken, met de soorten steeds in dezelfde volgorde: eerst s1, dan s2.
  const som = (a, b) =>
    samen([...a, ...b]).sort((x, y) => [s1, s2].indexOf(x.m) - [s1, s2].indexOf(y.m));
  const vakU = (lijst) => ({ u: tekst(lijst) });
  let rijen, vragen, stappen, goed, traps, opbouw;
  if (!terug) {
    // De onderste laag: elk vak een of twee termen.
    const vak = () =>
      until(
        () => samen([tm(ri(0, 6), s1), tm(ri(0, 6), s2)]),
        (l) => l.length > 0,
      );
    const [a, b, c] = until(
      () => [vak(), vak(), vak()],
      (l) => som(som(l[0], l[1]), som(l[1], l[2])).length === 2,
    );
    const A = som(a, b),
      B = som(b, c),
      C = som(A, B);
    rijen = [[vakU(a), vakU(b), vakU(c)], ['A', 'B'], ['C']];
    opbouw = [
      [A, a, b],
      [B, b, c],
      [C, A, B],
    ];
    goed = C;
    vragen = 'C';
    stappen = [
      stap('Vak A: ', W(`${tekst(a)} + ${tekst(b)} = ${tekst(A)}`)),
      stap('Vak B: ', W(`${tekst(b)} + ${tekst(c)} = ${tekst(B)}`)),
      stap('Vak C: ', W(`${tekst(A)} + ${tekst(B)} = ${tekst(C)}`)),
    ];
    traps = [
      {
        id: 'midden-een-keer',
        als: [samen([...a, ...b, ...c])],
        m: 'Reken eerst de vakken A en B uit. Het middelste vak onderaan telt dan twee keer mee.',
      },
    ];
  } else {
    // Terugrekenen. Onder links en in het midden staat dezelfde soort, zodat je steeds één term aftrekt.
    const pv = tm(ri(1, 6), s1),
      qv = tm(ri(1, 6), s1),
      rv = tm(ri(1, 6), s2),
      M1 = som([pv], [qv]),
      A = som([qv], [rv]),
      T1 = som(M1, A);
    rijen = [['C', 'B', vakU([rv])], [vakU(M1), 'A'], [vakU(T1)]];
    opbouw = [
      [M1, [pv], [qv]],
      [A, [qv], [rv]],
      [T1, M1, A],
    ];
    goed = [pv];
    vragen = 'C';
    stappen = [
      stap('Vak A: ', W(`${tekst(T1)} - ${tekst(M1)} = ${tekst(A)}`)),
      stap('Vak B: ', W(`${tekst(A)} - ${termTekst(rv)} = ${termTekst(qv)}`)),
      stap('Vak C: ', W(`${tekst(M1)} - ${termTekst(qv)} = ${termTekst(pv)}`)),
    ];
    traps = [
      {
        id: 'opgeteld',
        als: [som(M1, [qv]), som(T1, M1)],
        m: 'Reken terug: een vak is de som van de twee vakken eronder. Een vak onderaan vind je dus door af te trekken.',
      },
    ];
  }
  const antwoord = tekst(goed);
  return metUitdrukking({
    q: T(
      `In deze letterpiramide is elk vak de som van de twee vakken eronder. Wat staat er in vak ${vragen}?`,
    ),
    fig: piramideFig(rijen, { naam: 'letterpiramide' }),
    fields: [{ ...veld(antwoord, ...opbouw.flat().map(tekst)), pre: `Vak ${vragen}:` }],
    hint: T(
      terug
        ? 'Een vak is de som van de twee vakken eronder. Reken terug met aftrekken, en begin bij het vak waar je al twee van de drie weet.'
        : 'Een vak is de som van de twee vakken eronder. Reken eerst de vakken A en B uit. Neem de {{gelijksoortige-termen|gelijksoortige termen}} samen.',
    ),
    steps: stappen,
    traps: valkuilen(goed, traps),
    // Elk vak is de som van de twee vakken eronder: vul getallen in voor de letters en reken dat na.
    v: () =>
      opbouw.every(([boven, l, r]) => klopt(`${tekst(l)} + ${tekst(r)}`, tekst(boven))) &&
      klopt(antwoord, tekst(terug ? opbouw[0][1] : opbouw[2][0])),
  });
}

// ---------------------------------------------------------------------------------------------------
// 404 Omtrek en oppervlakte van een figuur uit rechthoeken, met zijden in letters.

// De waarde van een lijst termen als de letters de getallen uit w hebben. Voor de tekening en voor v.
const getal = (lijst, w) =>
  lijst.reduce((s, t) => s + t.c * [...t.m].reduce((p, l) => p * w[l], 1), 0);

// Tekent de figuur. hoeken: de hoekpunten tegen de klok in, als [x, y] met lijsten termen. maten: per
// zijde (van hoekpunt i naar i + 1) de maat die erbij staat. binnen: lijnen tussen twee hoekpunten
// binnen de figuur. Het label van een zijde staat altijd buiten de figuur.
function rechthoekenFig({ hoeken, maten, binnen = [], teken, desc }) {
  const namen = 'ABCDEFGH',
    pts = Object.fromEntries(
      hoeken.map(([x, y], i) => [namen[i], [getal(x, teken), getal(y, teken)]]),
    ),
    P = Object.values(pts),
    n = P.length,
    cx = P.reduce((s, p) => s + p[0], 0) / n,
    cy = P.reduce((s, p) => s + p[1], 0) / n;
  const sides = Object.entries(maten).map(([i, lijst]) => {
    const [a, b] = [P[i], P[(+i + 1) % n]],
      // Naar buiten wijst (dy, −dx), want de hoekpunten gaan tegen de klok in. geo kiest de kant weg van
      // het midden van de punten; bij een L-vorm is dat soms binnen, en dan draait flip het om.
      nx = b[1] - a[1],
      ny = -(b[0] - a[0]),
      mx = (a[0] + b[0]) / 2 - cx,
      my = (a[1] + b[1]) / 2 - cy;
    return { a: namen[i], b: namen[(+i + 1) % n], t: tekst(lijst), flip: mx * nx + my * ny < 0 };
  });
  return geo({
    pts,
    segs: [
      ...P.map((_, i) => namen[i] + namen[(i + 1) % n]),
      ...binnen.map(([i, j]) => namen[i] + namen[j]),
    ],
    sides,
    hide: namen.slice(0, n),
    w: 300,
    maxH: 220,
    desc,
  });
}

// Drie figuren. Elke figuur geeft de hoekpunten, de maten, de rechthoeken waaruit hij bestaat (voor de
// oppervlakte), en alle zijden om de figuur heen (voor de omtrek).
function figuurRechthoek(X, Y) {
  const b = tm(ri(2, 6), X),
    h = Y ? tm(ri(1, 5), Y) : tm(ri(2, 9));
  return {
    hoeken: [
      [[], []],
      [[b], []],
      [[b], [h]],
      [[], [h]],
    ],
    maten: { 0: [b], 3: [h] },
    stukken: [[b, h]],
    zijden: [[b], [h], [b], [h]],
    desc: `Een rechthoek. De onderkant is ${termTekst(b)} lang en de linkerkant ${termTekst(h)}.`,
    vorm: 'rechthoek',
  };
}
function figuurGedeeld(X, Y, Z) {
  const b1 = tm(ri(1, 5), X),
    b2 = tm(ri(1, 5), Y),
    h = Z ? tm(ri(1, 5), Z) : tm(ri(2, 9));
  return {
    hoeken: [
      [[], []],
      [[b1], []],
      [[b1, b2], []],
      [[b1, b2], [h]],
      [[b1], [h]],
      [[], [h]],
    ],
    maten: { 0: [b1], 1: [b2], 5: [h] },
    binnen: [[1, 4]],
    stukken: [
      [b1, h],
      [b2, h],
    ],
    zijden: [[b1], [b2], [h], [b2], [b1], [h]],
    desc: `Een rechthoek die met een lijn in twee rechthoeken is verdeeld. De onderkant bestaat uit twee stukken: links ${termTekst(b1)} en rechts ${termTekst(b2)}. De linkerkant is ${termTekst(h)}.`,
    vorm: 'gedeeld',
  };
}
// Een L: onder een brede rechthoek, links erop een smallere.
function figuurL(X, Y) {
  const k1 = ri(1, 4),
    k2 = ri(1, 4),
    m1 = ri(1, 4),
    m2 = ri(1, 4),
    boven = tm(k1, X),
    stap = tm(k2, X),
    onder = tm(k1 + k2, X),
    rechts = tm(m1, Y),
    omhoog = tm(m2, Y),
    links = tm(m1 + m2, Y);
  return {
    hoeken: [
      [[], []],
      [[onder], []],
      [[onder], [rechts]],
      [[boven], [rechts]],
      [[boven], [links]],
      [[], [links]],
    ],
    maten: { 0: [onder], 1: [rechts], 2: [stap], 3: [omhoog], 4: [boven], 5: [links] },
    stukken: [
      [onder, rechts],
      [boven, omhoog],
    ],
    zijden: [[onder], [rechts], [stap], [omhoog], [boven], [links]],
    desc: `Een figuur in de vorm van een L, uit twee rechthoeken. Onder ligt een brede rechthoek, en links daarop een smallere. Om de figuur heen, tegen de klok in vanaf de onderkant: de onderkant is ${termTekst(onder)}, de rechterkant ${termTekst(rechts)}, het stuk bovenop de brede rechthoek ${termTekst(stap)}, het stuk omhoog ${termTekst(omhoog)}, de bovenkant ${termTekst(boven)} en de linkerkant ${termTekst(links)}.`,
    vorm: 'L',
  };
}

function s404figuur() {
  const [p, q] = tweeLetters(),
    r = pick(LETTERS.filter((l) => l !== p && l !== q)),
    soort = pick(['rechthoek', 'gedeeld', 'L']),
    omtrek = coin();
  const f =
    soort === 'rechthoek'
      ? figuurRechthoek(p, pick([q, q, p, '']))
      : soort === 'gedeeld'
        ? figuurGedeeld(p, q, pick([r, '']))
        : figuurL(p, q);
  const O = samen(f.zijden.flat()),
    A = samen(f.stukken.map(([b, h]) => keer(b, h))),
    goed = omtrek ? O : A,
    antwoord = tekst(goed),
    zijdenTekst = f.zijden.map((z) => termTekst(z[0])).join(' + '),
    stukkenTekst = f.stukken.map(([b, h]) => `${termTekst(b)} · ${termTekst(h)}`).join(' + '),
    // Voor de tekening: de letters als getallen, zodat de figuur er gewoon uitziet naast een zijde met
    // een getal. De figuur is niet op schaal.
    teken = { [p]: 2.5, [q]: 2, [r]: 2.2 };
  const fig = rechthoekenFig({ ...f, teken });
  const steps = omtrek
    ? [
        ...(f.vorm === 'gedeeld'
          ? [
              stap(
                'De bovenkant is samen even lang als de onderkant: ',
                W(`${termTekst(f.zijden[1][0])} + ${termTekst(f.zijden[0][0])}`),
                '. De rechterkant is ',
                W(termTekst(f.zijden[2][0])),
                '.',
              ),
            ]
          : f.vorm === 'rechthoek'
            ? ['Tegenover elkaar zijn de zijden van een rechthoek even lang.']
            : []),
        'Tel alle zijden om de figuur heen op.',
        H(`${T('omtrek')} = ${U(`${zijdenTekst} = ${antwoord}`)}`),
      ]
    : [
        ...(f.stukken.length > 1
          ? ['Verdeel de figuur in twee rechthoeken en tel de oppervlaktes op.']
          : []),
        H(
          `${T('oppervlakte')} = ${U(
            [
              stukkenTekst,
              ...(f.stukken.length > 1 ? [tekst(f.stukken.map(([b, h]) => keer(b, h)))] : []),
              antwoord,
            ]
              .filter((x, i, l) => i === 0 || x !== l[i - 1])
              .join(' = '),
          )}`,
        ),
      ];
  const traps = omtrek
    ? [
        {
          id: 'oppervlakte-berekend',
          als: [A],
          m: 'Dit is de oppervlakte. De omtrek is de lengte van de rand: tel alle zijden op.',
        },
        {
          id: 'zijde-vergeten',
          als:
            f.vorm === 'rechthoek'
              ? [samen([...f.zijden[0], ...f.zijden[1]])]
              : f.vorm === 'gedeeld'
                ? [samen([...f.zijden[0], ...f.zijden[1], ...f.zijden[2], ...f.zijden[5]])]
                : [samen(f.zijden.filter((_, i) => i !== 2 && i !== 3).flat())],
          m:
            f.vorm === 'L'
              ? 'Tel alle zes zijden om de figuur heen op, ook de twee korte stukken bij de hoek.'
              : 'Tel alle zijden om de figuur heen op, ook de zijden waar geen maat bij staat.',
        },
        {
          id: 'binnenlijn-meegeteld',
          als: f.binnen ? [samen([...O, ...f.zijden[2]])] : [],
          m: 'De lijn binnen de figuur hoort niet bij de omtrek. De omtrek is alleen de rand.',
        },
      ]
    : [
        {
          id: 'omtrek-berekend',
          als: [O],
          m: 'Dit is de omtrek. Voor de oppervlakte doe je lengte keer breedte.',
        },
        {
          id: 'plus-in-plaats-van-keer',
          als: f.vorm === 'rechthoek' ? [samen(f.stukken[0])] : [],
          m: 'De oppervlakte van een rechthoek is lengte keer breedte, niet lengte plus breedte.',
        },
        {
          id: 'een-deel',
          als: f.stukken.length > 1 ? f.stukken.map(([b, h]) => [keer(b, h)]) : [],
          m: 'Dit is de oppervlakte van één rechthoek. Tel de oppervlakte van de andere rechthoek erbij op.',
        },
        {
          id: 'hele-rechthoek',
          als: f.vorm === 'L' ? [[keer(f.zijden[0][0], f.zijden[5][0])]] : [],
          m: 'De figuur is geen hele rechthoek: rechtsboven ontbreekt een stuk. Verdeel de figuur in twee rechthoeken.',
        },
      ];
  return metUitdrukking({
    q: T(
      `${f.vorm === 'rechthoek' ? 'Je ziet een rechthoek.' : 'De figuur bestaat uit rechthoeken.'} De maten staan erbij. Bereken de ${omtrek ? 'omtrek' : 'oppervlakte'}.`,
    ),
    fig,
    fields: [
      {
        ...veld(antwoord, ...f.zijden.flat().map(termTekst)),
        pre: omtrek ? 'omtrek =' : 'oppervlakte =',
      },
    ],
    hint: T(
      omtrek
        ? 'De omtrek is de lengte van de rand. Tel alle zijden om de figuur heen op, en neem de gelijksoortige termen samen.'
        : f.stukken.length > 1
          ? 'Verdeel de figuur in rechthoeken. De oppervlakte van een rechthoek is lengte keer breedte. Tel de oppervlaktes op.'
          : 'De oppervlakte van een rechthoek is lengte keer breedte.',
    ),
    steps,
    traps: valkuilen(goed, traps),
    // Vul getallen in voor de letters en reken met de hoekpunten: de omtrek als som van de lengtes van
    // de zijden, en de oppervlakte met de formule van Gauss (shoelace). Zo rekent v anders dan de
    // generator, die de termen van de zijden en de rechthoeken optelt.
    v: () =>
      [
        { [p]: 3, [q]: 7, [r]: 5 },
        { [p]: 11, [q]: 2, [r]: 13 },
      ].every((w) => {
        const P = f.hoeken.map(([x, y]) => [getal(x, w), getal(y, w)]),
          n = P.length,
          rand = P.reduce(
            (s, a, i) => s + Math.hypot(P[(i + 1) % n][0] - a[0], P[(i + 1) % n][1] - a[1]),
            0,
          ),
          opp = Math.abs(
            P.reduce((s, a, i) => s + a[0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * a[1], 0) / 2,
          );
        return Math.abs(invullen(antwoord, w) - (omtrek ? rand : opp)) < 1e-9;
      }),
  });
}

// ---------------------------------------------------------------------------------------------------
// 417 Een verhaal met aantallen in letters: dingen erbij zetten en weghalen.

// Per verhaal: de plek, de twee soorten (enkelvoud en meervoud) en de letters voor hun gewicht.
const PLEKKEN = [
  ['In een schuur staan', ['kist', 'kisten'], ['vat', 'vaten'], 'k', 'v'],
  ['Op een vrachtwagen staan', ['pallet', 'pallets'], ['container', 'containers'], 'p', 'c'],
  ['In een winkel liggen', ['zak aarde', 'zakken aarde'], ['zak zand', 'zakken zand'], 'a', 'z'],
  ['In een boot liggen', ['koffer', 'koffers'], ['rugzak', 'rugzakken'], 'k', 'r'],
];
const aantal = (n, [een, meer]) => `${n} ${n === 1 ? een : meer}`;

function s417verhaal() {
  const [plek, A, B, x, y] = pick(PLEKKEN);
  // Van de ene soort gaan er dingen weg, van de andere komen er bij. Er blijft van elk iets over.
  const a = ri(5, 12),
    b = ri(5, 12),
    weg = ri(2, 4),
    bij = ri(2, 7),
    eerstWeg = coin();
  const d1 = eerstWeg ? -weg : bij,
    d2 = eerstWeg ? bij : -weg,
    zin = eerstWeg
      ? `Er gaan ${aantal(weg, A)} weg en er komen ${aantal(bij, B)} bij.`
      : `Er komen ${aantal(bij, A)} bij en er gaan ${aantal(weg, B)} weg.`,
    start = [tm(a, x), tm(b, y)],
    delta = [tm(d1, x), tm(d2, y)],
    goed = [tm(a + d1, x), tm(b + d2, y)],
    antwoord = tekst(goed),
    opgave = tekst([...start, ...delta]);
  return metUitdrukking({
    q: T(
      `${plek} ${aantal(a, A)} en ${aantal(b, B)}. Een ${A[0]} weegt ${x} kg en een ${B[0]} weegt ${y} kg. ${zin} Hoeveel kg weegt alles samen nu? Schrijf zo kort mogelijk.`,
    ),
    fields: [{ ...veld(antwoord, opgave), pre: 'gewicht =' }],
    hint: T(
      'Schrijf het gewicht aan het begin op. Trek eraf wat weggaat en tel op wat erbij komt. Neem daarna de gelijksoortige termen samen.',
    ),
    steps: [
      H(`${T('Aan het begin:')} ${U(tekst(start))}`),
      ...regels([opgave, tekst(opSoort([...start, ...delta])), antwoord]),
    ],
    traps: valkuilen(goed, [
      {
        id: 'alles-opgeteld',
        als: [samen([...start, ...delta.map((t) => tm(Math.abs(t.c), t.m))])],
        m: 'Wat weggaat tel je niet op, maar trek je eraf.',
      },
      {
        id: 'alleen-begin',
        als: [start],
        m: 'Dit was het gewicht aan het begin. Verwerk ook wat weggaat en erbij komt.',
      },
      {
        id: 'alles-bij-elkaar',
        als: [[tm(goed[0].c + goed[1].c, x + y)], [tm(goed[0].c + goed[1].c, x)]],
        m: 'De twee soorten wegen niet hetzelfde. Houd ze apart.',
      },
    ]),
    // Vul gewichten in voor de letters en tel de dingen die er nu zijn los op.
    v: () =>
      [
        [3, 7],
        [11, 5],
      ].every(
        ([gx, gy]) => invullen(antwoord, { [x]: gx, [y]: gy }) === (a + d1) * gx + (b + d2) * gy,
      ),
  });
}

// ---------------------------------------------------------------------------------------------------
// 418 Een formule uit twee delen maken, herleiden en invullen.

function s418formule() {
  const winst = coin(),
    n = ri(3, 12) * 5;
  const { a, b, c, d } = until(
    () => ({ a: ri(4, 12), b: ri(5, 40), c: ri(2, 9), d: ri(5, 40) }),
    ({ a, c, d }) => !winst || (a > c && (a - c) * n > d),
  );
  const L = winst ? 'W' : 'T',
    deel1 = winst ? tekst([tm(a, 'n')]) : tekst([tm(a, 'n'), tm(b)]),
    deel2 = tekst([tm(c, 'n'), tm(d)]),
    goed = winst ? [tm(a - c, 'n'), tm(-d)] : [tm(a + c, 'n'), tm(b + d)],
    antwoord = tekst(goed),
    waardeN = winst ? (a - c) * n - d : (a + c) * n + b + d,
    opgave = winst ? `${deel1} - (${deel2})` : `${deel1} + ${deel2}`,
    tussen = winst
      ? tekst([tm(a, 'n'), tm(-c, 'n'), tm(-d)])
      : tekst([tm(a, 'n'), tm(c, 'n'), tm(b), tm(d)]);
  const verhaal = winst
    ? `Een sportclub verkoopt n bekers soep. De opbrengst in euro is O = ${deel1}. De kosten in euro zijn K = ${deel2}. De winst is W = O - K.`
    : `Twee klassen verkopen elk n kaarten. Klas 2A heeft dan A = ${deel1} euro en klas 2B heeft B = ${deel2} euro. Samen hebben ze T = A + B euro.`;
  return metUitdrukking({
    q: T(
      `${verhaal} Maak een formule voor ${L}, zo kort mogelijk. Bereken daarna ${L} voor n = ${n}.`,
    ),
    fields: [
      { ...veld(antwoord, deel1, deel2), pre: `${L} =` },
      { ...F(`Voor n = ${n} is ${L} =`, waardeN), br: true },
    ],
    hint: T(
      winst
        ? 'Trek de hele kosten van de opbrengst af. Zet de kosten daarom tussen haakjes. Vul daarna n in.'
        : 'Tel de twee formules op en neem de gelijksoortige termen samen. Vul daarna n in.',
    ),
    steps: [
      ...regels([opgave, tussen, antwoord]),
      H(
        U(
          `${goed[0].c === 1 ? '' : `${goed[0].c} · `}${n} ${winst ? '-' : '+'} ${Math.abs(goed[1].c)} = ${waardeN}`,
        ),
      ),
    ],
    traps: valkuilen(goed, [
      {
        id: 'haakjes-vergeten',
        als: winst ? [[tm(a - c, 'n'), tm(d)]] : [],
        m: 'Je trekt alle kosten af. Ook het losse getal krijgt een min.',
      },
      {
        id: 'ongelijk-samengenomen',
        als: [[tm(goed[0].c + goed[1].c, 'n')]],
        m: 'Een los getal is niet gelijksoortig met een term met n. Houd ze apart.',
      },
    ]),
    // Reken de twee delen los uit bij deze n en combineer ze.
    v: () => {
      const [u, w] = [deel1, deel2].map((t) => invullen(t, { n }));
      return (winst ? u - w : u + w) === waardeN && invullen(antwoord, { n }) === waardeN;
    },
  });
}

export default {
  slug: 'optellen-en-aftrekken-met-letters',
  title: 'Optellen en aftrekken met letters',
  intro:
    'Gelijksoortige termen kun je optellen en aftrekken: 9a − 4a = 5a. Hier neem je termen van meer soorten door elkaar samen, ook met mintekens en haakjes. Je zoekt een ontbrekende term of factor, vult een letterpiramide in, en berekent de omtrek en oppervlakte van figuren met zijden in letters.',
  description:
    'Optellen en aftrekken met letters oefenen: gelijksoortige termen samennemen, mintekens, haakjes, letterpiramides, omtrek en oppervlakte. Gratis, met uitleg.',
  videos: {},
  rek: 'simpel',
  skills: [
    [400, 'Gelijksoortige termen aftrekken', s400aftrekken],
    [401, 'Termen van meer soorten samennemen', s401doorElkaar],
    [402, 'Een ontbrekende term of factor', s402plusOfKeer],
    [403, 'Een letterpiramide', s403piramide],
    [404, 'Omtrek en oppervlakte met letters', s404figuur],
    [417, 'Een verhaal met letters', s417verhaal],
    [418, 'Een formule uit twee delen', s418formule],
  ],
  learn: [
    {
      t: 'Gelijksoortige termen aftrekken',
      p: [
        zin(
          'Bij {{gelijksoortige-termen|gelijksoortige termen}} trek je de getallen van elkaar af. De letters blijven hetzelfde: ',
          W('9a - 4a = 5a'),
          '. Haal je meer weg dan er is, dan is de uitkomst negatief: ',
          W('3p - 8p = -5p'),
          '.',
        ),
        zin(
          'Een 1 voor de letter schrijf je niet op: ',
          W('7k - 6k = 1k = k'),
          ' en ',
          W('2m - 3m = -1m = -m'),
          '. Blijft er niets over, dan is de uitkomst 0: ',
          W('6x - 6x = 0'),
          '.',
        ),
      ],
      ex: {
        q: `${T('{{herleiden|Herleid}}')} ${U('-4w - 3w')}.`,
        steps: [rij('-4w - 3w = -7w')],
      },
      watch: zin('Bij ', W('-a - a'), ' ga je verder onder 0: ', W('-a - a = -2a'), ', en niet 0.'),
    },
    {
      t: 'Termen van meer soorten',
      p: [
        zin(
          'Staan er twee tekens na elkaar, dan wordt + − een min en − − een plus. Staan er haakjes na een min, reken dan eerst uit wat tussen de haakjes staat: ',
          W('8y - (3y - 2y) = 8y - y = 7y'),
          '.',
        ),
        zin('Een los getal is ook een eigen soort. Zo is ', W('6m + 4 + m = 7m + 4'), '.'),
        'Staan er termen van meer soorten door elkaar, dan werk je zo:',
      ],
      how: [
        'Zet de gelijksoortige termen bij elkaar. Het minteken voor een term verhuist mee.',
        'Neem per soort de termen samen.',
      ],
      ex: {
        q: `${T('{{herleiden|Herleid}}')} ${U('3r + 8s - 7r - 2s')}.`,
        steps: [rij('3r + 8s - 7r - 2s ='), rij('3r - 7r + 8s - 2s = -4r + 6s')],
      },
      ex2: {
        q: `${T('{{herleiden|Herleid}}')} ${U('5d + -2 - -3d')}.`,
        steps: [rij('5d + -2 - -3d ='), rij('5d - 2 + 3d ='), rij('5d + 3d - 2 = 8d - 2')],
      },
      watch: zin(
        'Het minteken hoort bij de term erachter. Bij ',
        W('2a + 9b - 6a'),
        ' gaat de min mee met ',
        W('6a'),
        ': ',
        W('2a - 6a + 9b'),
        '.',
      ),
    },
    {
      t: 'Een ontbrekende term of factor',
      p: [
        zin(
          'Bij ',
          W('5a'),
          ' + … = ',
          W('8a'),
          ' reken je terug: ',
          W('8a - 5a = 3a'),
          '. Bij ',
          W('5a'),
          ' · … = ',
          W('15a^2'),
          ' zoek je het getal en de letter: 5 · 3 = 15 en ',
          W('a · a = a^2'),
          ', dus ',
          W('3a'),
          '.',
        ),
      ],
      watch:
        'Kijk goed of er plus of keer staat. Controleer je antwoord door het op de stippen in te vullen.',
    },
    {
      t: 'Een letterpiramide',
      p: [
        zin(
          'In een letterpiramide is elk vak de som van de twee vakken eronder, net als in een {{getallenpiramide|getallenpiramide}}. Staan er ',
          W('2x + y'),
          ' en ',
          W('3x'),
          ' naast elkaar, dan staat erboven ',
          W('5x + y'),
          '.',
        ),
        'Ken je een vak en een van de vakken eronder, dan vind je het andere vak eronder door af te trekken.',
      ],
    },
    {
      t: 'Omtrek en oppervlakte',
      p: [
        zin(
          'De omtrek is de lengte van de rand: tel alle zijden op. Een rechthoek van ',
          W('3a'),
          ' bij ',
          W('2b'),
          ' heeft omtrek ',
          W('3a + 2b + 3a + 2b = 6a + 4b'),
          '.',
        ),
        zin(
          'De oppervlakte is lengte keer breedte: ',
          W('3a · 2b = 6ab'),
          '. Bestaat een figuur uit meer rechthoeken, tel dan de oppervlaktes op.',
        ),
      ],
      watch: 'Bij een figuur uit twee rechthoeken hoort de lijn ertussen niet bij de omtrek.',
    },
  ],
};
