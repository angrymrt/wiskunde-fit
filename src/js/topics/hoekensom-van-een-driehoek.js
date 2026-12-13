// Onderwerp: Hoekensom van een driehoek (#400). De drie hoeken van een driehoek zijn samen 180°: de derde
// hoek, scherp, recht en stomp in één driehoek, twee driehoeken met overstaande hoeken of een hoek buiten de
// driehoek, en een lijnstuk in een driehoek. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met
// vraagsoorten onderaan.
//
// De figuren komen uit driehoekFig en zandloperFig in hoekfiguren.js. Elke v bouwt de figuur opnieuw uit de
// gegevens in de vraag, met punten als snijpunt van benen, en meet de gevraagde hoeken met het inproduct. Zo
// rekent v niet met 180° min de andere hoeken, zoals het antwoord.
import { driehoekFig, zandloperFig } from '../hoekfiguren.js';
import { ri, pick, coin, until, shuffle } from '../math.js';
import { F, MC } from './shared.js';
import { T } from '../typeset.js';

const SOM = 'hoekensom driehoek';
const DRIEHOEK = ['ABC', 'DEF', 'KLM', 'PQR', 'RST', 'GHK'];
// Een driehoek met de letters voor punten op een zijde of op een verlengde.
const MET_PUNT = [
  ['ABC', 'DE'],
  ['DEF', 'GH'],
  ['KLM', 'NP'],
  ['PQR', 'ST'],
  ['RST', 'UV'],
  ['GHK', 'LM'],
];
// De zandloper: de eerste driehoek heeft de eerste twee letters, de tweede de volgende twee, en de vijfde
// letter is het snijpunt. De eerste en de derde letter liggen op één lijn door het snijpunt, net als de tweede
// en de vierde.
const ZANDLOPER = ['ABCDS', 'KLMNP', 'PQRTS', 'DEFGM', 'ABCDE'];
const TEKEN = { '×': 'kruisje', '•': 'bolletje' };
const KLEIN = '₀₁₂₃₄₅₆₇₈₉';

// ---------------------------------------------------------------------------------------------
// Namen en zinnen.

// De naam van een hoek: voor T (∠A of ∠A_1), als gewone tekst (∠A₁) en voor een schermlezer (hoek A1).
const nT = (X, nr) => (nr ? `∠${X}_${nr}` : `∠${X}`);
const nTx = (X, nr) => (nr ? `∠${X}${[...String(nr)].map((c) => KLEIN[+c]).join('')}` : `∠${X}`);
const nW = (X, nr) => `hoek ${X}${nr || ''}`;
// De naam van een driehoek: de letters op volgorde.
const tri = (...xs) => [...xs].sort().join('');
const graden = (xs) => xs.map((g) => `${g}°`).join(' - ');

function veld(X, nr, x, br = false) {
  return {
    ...F(`${nT(X, nr)} =`, x, '°'),
    label: `${nW(X, nr)} in graden`,
    ...(br ? { br: true } : {}),
  };
}
// Een stap met de hoekensom: "In △KLM is ∠K = 180° − 40° − 60° = 80° (hoekensom driehoek)."
const zin = (L, X, nr, xs, x) =>
  `In △${L} is ${nT(X, nr)} = 180° - ${graden(xs)} = ${x}° (${SOM}).`;
// Twee stappen met de gestrekte hoek bij V: deelhoek b naast deelhoek a, die bekend is.
const gestrekt = (V, a, b, bekend, x) => [
  `${nT(V, [a, b].sort().join(''))} = 180° (gestrekte hoek),`,
  `dus ${nT(V, b)} = 180° - ${bekend}° = ${x}°.`,
];

// Valkuilen per veld: [{ id, veld, w, m }]. Een w die geen heel getal boven 0 is, of het goede antwoord van
// dat veld, valt weg, net als een tweede valkuil met dezelfde w in hetzelfde veld. Dezelfde fout in twee
// velden wordt één valkuil, met de melding van het veld waar hij valt.
function valkuilen(lijst, goed) {
  const ok = [];
  for (const t of lijst)
    if (
      Number.isInteger(t.w) &&
      t.w > 0 &&
      t.w !== goed[t.veld] &&
      !ok.some((u) => u.veld === t.veld && u.w === t.w)
    )
      ok.push(t);
  return [...new Set(ok.map((t) => t.id))].map((id) => {
    const ts = ok.filter((t) => t.id === id),
      raak = (v) => ts.find((t) => v[t.veld] === t.w);
    return ts.length === 1
      ? { id, f: (v) => v[ts[0].veld] === ts[0].w, m: ts[0].m }
      : { id, f: (v) => !!raak(v), m: ts[0].m, melding: (v) => raak(v).m };
  });
}

// Een stand voor een driehoek: gedraaid en soms gespiegeld.
const stand = () => ({
  draai: pick([0, ri(-25, 25), 180 + ri(-25, 25), ri(0, 359)]),
  spiegel: coin(),
});
const SOORT = (g) => (g < 90 ? 'scherp' : g === 90 ? 'recht' : 'stomp');

// ---------------------------------------------------------------------------------------------
// Voor de controle: de figuur opnieuw bouwen en de hoeken meten.

const rad = (g) => (g * Math.PI) / 180;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const kruis = (a, b) => a[0] * b[1] - a[1] * b[0];
const len = (a) => Math.hypot(a[0], a[1]);
const unit = (a) => mul(a, 1 / len(a));
const dir = (g) => [Math.cos(rad(g)), Math.sin(rad(g))];
// Richting u, g graden tegen de klok in gedraaid.
const draaiV = (u, g) => [
  u[0] * Math.cos(rad(g)) - u[1] * Math.sin(rad(g)),
  u[0] * Math.sin(rad(g)) + u[1] * Math.cos(rad(g)),
];
// Het snijpunt van de lijn door p met richting u en de lijn door q met richting w.
function snij(p, u, q, w) {
  const t = kruis(sub(q, p), w) / kruis(u, w);
  return add(p, mul(u, t));
}
// De hoek bij v tussen de benen naar p en q, met het inproduct, in graden.
const hoekExact = (p, v, q) => {
  const a = sub(p, v),
    b = sub(q, v);
  return (Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (len(a) * len(b))))) * 180) / Math.PI;
};
const meet = (p, v, q) => Math.round(hoekExact(p, v, q));
// Een driehoek uit de hoek a bij P = (0, 0) en b bij Q = (1, 0): R is het snijpunt van de benen.
function bouw(a, b) {
  const P = [0, 0],
    Q = [1, 0];
  return { P, Q, R: snij(P, dir(a), Q, dir(180 - b)) };
}
// De derde hoek van een driehoek met de hoeken a en b, gemeten.
const derde = (a, b) => {
  const { P, Q, R } = bouw(a, b);
  return meet(P, R, Q);
};
// Draai van het been naar van, met g graden, naar het been naar naar toe.
const naarToe = (R, van, naar, g) =>
  draaiV(unit(sub(van, R)), (kruis(sub(van, R), sub(naar, R)) > 0 ? 1 : -1) * g);

// ---------------------------------------------------------------------------------------------
// 385: de derde hoek van een driehoek.

function s385derdeHoek() {
  const soort = pick(['twee', 'twee', 'twee', 'recht', 'recht', 'gelijk', 'tekst']),
    L = pick(DRIEHOEK),
    { draai, spiegel } = stand(),
    teken = pick(['×', '•']),
    naam = TEKEN[teken];
  let h,
    vraag,
    recht = -1,
    gelijk = null;
  if (soort === 'recht') {
    const g = until(
      () => ri(20, 70),
      (g) => g !== 45,
    );
    recht = ri(0, 2);
    const [i, j] = shuffle([0, 1, 2].filter((k) => k !== recht));
    h = [];
    h[recht] = 90;
    h[i] = g;
    h[j] = 90 - g;
    vraag = j;
  } else if (soort === 'gelijk') {
    // Twee hoeken met hetzelfde teken, en de tophoek ertussen. Geen 60° (dan zijn alle drie gelijk) en geen
    // 90° (dan hoort er een rechtehoekteken).
    const top = ri(0, 2),
      t = until(
        () => 2 * ri(12, 68),
        (t) => t !== 60 && Math.abs(t - 90) >= 8,
      );
    h = [0, 1, 2].map((k) => (k === top ? t : 90 - t / 2));
    gelijk = { top, vraagTop: coin(), basis: [0, 1, 2].filter((k) => k !== top) };
    vraag = gelijk.vraagTop ? top : pick(gelijk.basis);
  } else {
    const [a, b] = until(
      () => [ri(20, 130), ri(20, 130)],
      ([a, b]) => {
        const c = 180 - a - b;
        return (
          c >= 20 && [a, b, c].every((x) => Math.abs(x - 90) >= 8) && new Set([a, b, c]).size === 3
        );
      },
    );
    h = shuffle([a, b, 180 - a - b]);
    vraag = ri(0, 2);
  }
  const X = L[vraag],
    x = h[vraag],
    andere = [0, 1, 2].filter((k) => k !== vraag),
    gw = andere.map((k) => h[k]);
  const bij = {};
  for (const k of [0, 1, 2]) {
    if (k === recht) bij[L[k]] = { recht: true };
    else if (gelijk && k !== gelijk.top)
      bij[L[k]] = gelijk.vraagTop && k === gelijk.basis[0] ? { teken, t: `${h[k]}°` } : { teken };
    else if (k === vraag) bij[L[k]] = { boog: true };
    else bij[L[k]] = `${h[k]}°`;
  }
  const fields = [veld(X, 0, x)];
  let q, hint, steps, lijst, v;
  if (gelijk && !gelijk.vraagTop) {
    const [B1, B2] = gelijk.basis.map((k) => L[k]),
      t = h[gelijk.top],
      s = 180 - t;
    q = `De hoeken met een ${naam} zijn even groot. Bereken ${nT(X)}.`;
    hint = `Hoeken met hetzelfde teken zijn even groot. Trek ${nT(L[gelijk.top])} af van 180°, en verdeel wat overblijft over de twee hoeken met een ${naam}.`;
    steps = [
      `In △${L} is ${nT(B1)} + ${nT(B2)} = 180° - ${t}° = ${s}° (${SOM}).`,
      `${nT(B1)} en ${nT(B2)} zijn even groot, dus ${nT(X)} = ${s}° : 2 = ${x}°.`,
    ];
    lijst = [
      {
        id: 'niet-gedeeld',
        veld: 0,
        w: s,
        m: `Dat zijn ${nTx(B1)} en ${nTx(B2)} samen. Ze zijn even groot: deel nog door 2.`,
      },
      {
        id: 'driehoek-is-360',
        veld: 0,
        w: (360 - t) / 2,
        m: 'De hoeken van een driehoek zijn samen 180°, niet 360°. Alleen helemaal rond is 360°.',
      },
    ];
    // Twee hoeken van x graden: dan is de derde, gemeten, de tophoek uit de vraag.
    v = () => derde(fields[0].a, fields[0].a) === t;
  } else if (gelijk) {
    const [Bg, Bo] = gelijk.basis.map((k) => L[k]),
      b = h[gelijk.basis[0]];
    q = `De hoeken met een ${naam} zijn even groot. Bereken ${nT(X)}.`;
    hint = `Hoeken met hetzelfde teken zijn even groot. Hoe groot is ${nT(Bo)}? Trek daarna allebei de hoeken af van 180°.`;
    steps = [
      `${nT(Bo)} = ${nT(Bg)} = ${b}°, want ze hebben hetzelfde teken.`,
      zin(L, X, 0, [b, b], x),
    ];
    lijst = [
      {
        id: 'gelijke-hoek-vergeten',
        veld: 0,
        w: 180 - b,
        m: `${nTx(Bo)} heeft hetzelfde teken als ${nTx(Bg)}, dus ${nTx(Bo)} is ook ${b}°. Trek ze allebei af van 180°.`,
      },
      {
        id: 'driehoek-is-360',
        veld: 0,
        w: 360 - 2 * b,
        m: 'De hoeken van een driehoek zijn samen 180°, niet 360°. Alleen helemaal rond is 360°.',
      },
    ];
    v = () => derde(b, b) === fields[0].a;
  } else {
    q =
      soort === 'tekst'
        ? `In △${L} is ${andere.map((k) => `${nT(L[k])} = ${h[k]}°`).join(' en ')}. Bereken ${nT(X)}.`
        : `Bereken ${nT(X)}.`;
    hint = `De drie hoeken van een driehoek zijn samen 180°. Trek de hoeken die je weet af van 180°.${recht >= 0 ? ' Bij het rechtehoekteken is de hoek 90°.' : ''}`;
    steps = [zin(L, X, 0, gw, x)];
    lijst = [
      ...(recht >= 0
        ? [
            {
              id: 'rechte-hoek-vergeten',
              veld: 0,
              w: 180 - gw.find((g) => g !== 90),
              m: `Je vergat de rechte hoek. Bij ${nTx(L[recht])} staat een rechtehoekteken: die hoek is 90°. Trek die ook af.`,
            },
          ]
        : []),
      {
        id: 'hoeken-opgeteld',
        veld: 0,
        w: gw[0] + gw[1],
        m: 'Dat zijn de twee hoeken die je weet samen. Alle drie de hoeken samen zijn 180°: trek ze af van 180°.',
      },
      {
        id: 'driehoek-is-360',
        veld: 0,
        w: 360 - gw[0] - gw[1],
        m: 'De hoeken van een driehoek zijn samen 180°, niet 360°. Alleen helemaal rond is 360°.',
      },
    ];
    v = () => derde(gw[0], gw[1]) === fields[0].a;
  }
  return {
    q: T(q),
    ...(soort === 'tekst'
      ? {}
      : { fig: driehoekFig({ L, hoeken: [h[0], h[1]], draai, spiegel, bij }) }),
    fields,
    rek: 'simpel',
    hint: T(hint),
    steps,
    traps: valkuilen(lijst, [x]),
    v,
  };
}

// ---------------------------------------------------------------------------------------------
// 386: scherp, recht en stomp in één driehoek.

// Bereken de derde hoek en zeg wat voor hoek het is.
function derdeSoort() {
  const L = pick(DRIEHOEK),
    soort = pick(['scherp', 'recht', 'stomp', 'stomp']),
    [a, b, c] = until(
      () => {
        const c = soort === 'recht' ? 90 : soort === 'stomp' ? ri(95, 150) : ri(20, 85);
        const a = ri(15, 165 - c);
        return [a, 180 - c - a, c];
      },
      ([a, b, c]) => a !== 90 && b !== 90 && b >= 15 && a !== b && (soort !== 'scherp' || c <= 84),
    ),
    plek = shuffle([0, 1, 2]),
    // De hoeken op hun plek: a en b gegeven, c gevraagd.
    X = L[plek[2]],
    [P, Q] = [plek[0], plek[1]].sort(),
    gw = [a, b, c],
    w = (k) => gw[plek.indexOf(k)],
    fields = [
      veld(X, 0, c),
      {
        sel: ['scherp', 'recht', 'stomp'],
        a: soort,
        pre: `${nT(X)} is`,
        label: `Is hoek ${X} scherp, recht of stomp?`,
      },
    ];
  const traps = valkuilen(
    [
      {
        id: 'hoeken-opgeteld',
        veld: 0,
        w: a + b,
        m: 'Dat zijn de twee hoeken die je weet samen. Alle drie de hoeken samen zijn 180°: trek ze af van 180°.',
      },
      {
        id: 'driehoek-is-360',
        veld: 0,
        w: 360 - a - b,
        m: 'De hoeken van een driehoek zijn samen 180°, niet 360°. Alleen helemaal rond is 360°.',
      },
    ],
    [c],
  );
  const uitleg =
    c < 90
      ? `${c}° is minder dan 90°, dus ${nT(X)} is scherp.`
      : c === 90
        ? `${c}° is precies 90°, dus ${nT(X)} is recht.`
        : `${c}° is meer dan 90°, dus ${nT(X)} is stomp.`;
  traps.push({
    id: 'scherp-en-stomp-verwisseld',
    f: (v) => v[0] === c && !!v[1] && v[1] !== soort,
    m: 'Een scherpe hoek is minder dan 90°, een rechte hoek precies 90° en een stompe hoek meer dan 90°.',
  });
  return {
    q: T(
      `In △${L} is ${nT(L[P])} = ${w(P)}° en ${nT(L[Q])} = ${w(Q)}°. Bereken ${nT(X)}. Is ${nT(X)} scherp, recht of stomp?`,
    ),
    fields,
    rek: 'simpel',
    hint: T(
      'Trek de twee hoeken af van 180°. Kijk dan of de uitkomst minder dan 90°, precies 90° of meer dan 90° is.',
    ),
    steps: [zin(L, X, 0, [w(P), w(Q)], c), uitleg],
    traps,
    // Meet de derde hoek, en kijk met het teken van het inproduct van de benen wat voor hoek het is.
    v: () => {
      const { P: p, Q: q, R } = bouw(a, b),
        ip = dot(sub(p, R), sub(q, R)),
        s = Math.abs(ip) < 1e-9 ? 'recht' : ip > 0 ? 'scherp' : 'stomp';
      return derde(a, b) === fields[0].a && s === fields[1].a;
    },
  };
}

// Kan een driehoek deze soorten hoeken hebben?
const COMBIS = [
  { typen: ['stomp', 'scherp', 'scherp'] },
  { typen: ['recht', 'scherp', 'scherp'] },
  { typen: ['scherp', 'scherp', 'scherp'] },
  { typen: ['stomp', 'stomp', 'scherp'], paar: 'twee stompe hoeken', meer: true },
  { typen: ['recht', 'stomp', 'scherp'], paar: 'een rechte en een stompe hoek', meer: true },
  { typen: ['recht', 'recht', 'scherp'], paar: 'twee rechte hoeken', meer: false },
];
const BIJV = { scherp: 'scherpe', recht: 'rechte', stomp: 'stompe' };
const TAL = ['', 'een', 'twee', 'drie'];
const typenTekst = (typen) =>
  ['stomp', 'recht', 'scherp']
    .map((s) => [s, typen.filter((t) => t === s).length])
    .filter(([, n]) => n)
    .map(([s, n]) => `${TAL[n]} ${BIJV[s]} ${n > 1 ? 'hoeken' : 'hoek'}`)
    .join(', ')
    .replace(/, (?=[^,]*$)/, ' en ');
const zelfdeTypen = (xs, typen) => xs.map(SOORT).sort().join() === [...typen].sort().join();
// Voor de controle: zoek drie hele getallen boven 0 die samen 180 zijn, met deze soorten.
function kanHet(typen) {
  for (let a = 1; a < 179; a++)
    for (let b = 1; a + b < 180; b++) if (zelfdeTypen([a, b, 180 - a - b], typen)) return true;
  return false;
}

function kanHetVraag() {
  const { typen, paar, meer } = pick(COMBIS),
    kan = !paar,
    tekst = typenTekst(typen);
  // Bij een driehoek die kan: een voorbeeld met hele getallen, de grootste hoek eerst.
  const vb = kan
    ? until(
        () => {
          const xs = typen
            .slice(0, 2)
            .map((s) => (s === 'stomp' ? ri(95, 140) : s === 'recht' ? 90 : ri(30, 80)));
          return [...xs, 180 - xs[0] - xs[1]];
        },
        (xs) => xs[2] >= 15 && zelfdeTypen(xs, typen) && new Set(xs).size === 3,
      )
    : null;
  const ruw = kan
    ? [
        `Ja, bijvoorbeeld ${vb[0]}°, ${vb[1]}° en ${vb[2]}°. Die zijn samen 180°.`,
        'Nee, want dan zijn de hoeken samen meer dan 180°.',
        'Nee, want dan zijn de hoeken samen minder dan 180°.',
      ]
    : [
        `Nee, want ${paar} zijn samen al ${meer ? 'meer dan ' : ''}180°.`,
        'Ja, als je de scherpe hoek maar klein genoeg maakt.',
        'Ja, want de hoeken van een driehoek zijn samen 360°.',
      ];
  const opts = ruw.map((s) => T(s)),
    mc = MC(opts, 0);
  const trap = (id, i, m) => ({ id, f: (v) => v[0] === opts[i], m });
  const traps = kan
    ? [
        trap(
          'kan-wel-kleiner',
          1,
          'Dat hoeft niet: je kunt de hoeken klein genoeg kiezen. Begin met de grootste hoek, en verdeel wat overblijft van 180° over de andere twee.',
        ),
        trap(
          'kan-wel-groter',
          2,
          'Dat hoeft niet: je kunt de hoeken groot genoeg kiezen. Begin met de grootste hoek, en verdeel wat overblijft van 180° over de andere twee.',
        ),
      ]
    : [
        trap(
          'derde-hoek-klein-genoeg',
          1,
          `Ook een heel kleine scherpe hoek past er niet bij: ${paar} zijn samen al ${meer ? 'meer dan ' : ''}180°. Alle drie de hoeken samen zijn precies 180°.`,
        ),
        trap(
          'driehoek-is-360',
          2,
          'De hoeken van een driehoek zijn samen 180°, niet 360°. Alleen helemaal rond is 360°.',
        ),
      ];
  const waarom = {
    'twee stompe hoeken':
      'Een stompe hoek is meer dan 90°. Twee stompe hoeken zijn samen dus meer dan 90° + 90° = 180°.',
    'een rechte en een stompe hoek':
      'Een rechte hoek is 90° en een stompe hoek meer dan 90°. Samen zijn ze dus meer dan 90° + 90° = 180°.',
    'twee rechte hoeken': 'Twee rechte hoeken zijn samen 90° + 90° = 180°.',
  };
  return {
    q: T(`Kan een driehoek ${tekst} hebben?`),
    mc,
    rek: false,
    hint: T(
      'De drie hoeken van een driehoek zijn samen 180°. Een scherpe hoek is minder dan 90°, een rechte hoek 90° en een stompe hoek meer dan 90°. Begin met de grootste hoeken: hoeveel blijft er over?',
    ),
    steps: kan
      ? [
          `Neem bijvoorbeeld ${vb[0]}°, ${vb[1]}° en ${vb[2]}°. Dat zijn ${tekst}.`,
          `${vb[0]}° + ${vb[1]}° + ${vb[2]}° = 180°, dus het kan.`,
        ]
      : [
          waarom[paar],
          'De drie hoeken van een driehoek zijn samen 180°. Dan blijft er voor de scherpe hoek niets over.',
          'Dus het kan niet.',
        ],
    traps,
    // Zoek zelf drie hoeken die samen 180° zijn, met deze soorten. Bestaan die, dan begint het goede antwoord
    // met Ja, en klopt het voorbeeld.
    v: () =>
      mc.opts[mc.a] === opts[0] &&
      (kanHet(typen)
        ? ruw[0].startsWith('Ja') && vb[0] + vb[1] + vb[2] === 180 && zelfdeTypen(vb, typen)
        : ruw[0].startsWith('Nee')),
  };
}

// Een driehoek met een rechte of stompe hoek: wat weet je van de andere twee?
const ALLEBEI = 'allebei scherp',
  MET_STOMP = 'een scherpe en een stompe hoek',
  MET_RECHT = 'een scherpe en een rechte hoek';
function eenGroteHoek() {
  const L = pick(DRIEHOEK),
    i = ri(0, 2),
    X = L[i],
    [Y, Z] = [...L].filter((k) => k !== X),
    p = pick([90, ri(95, 150), ri(95, 150)]),
    s = 180 - p,
    fields = [
      {
        ...F(`${nT(Y)} + ${nT(Z)} =`, s, '°'),
        label: `hoek ${Y} en hoek ${Z} samen in graden`,
      },
      {
        sel: [ALLEBEI, MET_STOMP, MET_RECHT],
        a: ALLEBEI,
        pre: `${nT(Y)} en ${nT(Z)} zijn`,
        label: `Wat voor hoeken zijn hoek ${Y} en hoek ${Z}?`,
        br: true,
      },
    ];
  const traps = valkuilen(
    [
      {
        id: 'driehoek-is-360',
        veld: 0,
        w: 360 - p,
        m: 'De hoeken van een driehoek zijn samen 180°, niet 360°. Alleen helemaal rond is 360°.',
      },
    ],
    [s],
  );
  traps.push(
    {
      id: 'stompe-hoek-past-niet',
      f: (v) => v[1] === MET_STOMP,
      m: `${nTx(Y)} en ${nTx(Z)} zijn samen ${s}°. Een stompe hoek is meer dan 90°, dus die past daar niet in.`,
    },
    {
      id: 'rechte-hoek-past-niet',
      f: (v) => v[1] === MET_RECHT,
      m: `${nTx(Y)} en ${nTx(Z)} zijn samen ${s}°. Een rechte hoek is 90°: dan blijft er voor de andere hoek niets over.`,
    },
  );
  return {
    q: T(
      `In △${L} is ${nT(X)} = ${p}°. Hoeveel graden zijn ${nT(Y)} en ${nT(Z)} samen? Wat voor hoeken zijn ${nT(Y)} en ${nT(Z)}?`,
    ),
    fields,
    rek: 'simpel',
    hint: T(
      `De drie hoeken zijn samen 180°. Trek ${nT(X)} af van 180°. Hoe groot kan elk van de twee andere hoeken dan nog zijn?`,
    ),
    steps: [
      `In △${L} is ${nT(Y)} + ${nT(Z)} = 180° - ${p}° = ${s}° (${SOM}).`,
      `Elk van de twee is dus minder dan ${s}°${s < 90 ? ', en dus minder dan 90°' : ''}. Dus ${nT(Y)} en ${nT(Z)} zijn allebei scherp.`,
    ],
    traps,
    // Meet de derde hoek bij een tweede hoek van 1°: dat is 1° minder dan de twee samen. En zoek elke verdeling
    // in hele graden: alle twee hoeken zijn dan minder dan 90°.
    v: () => {
      const som = derde(p, 1) + 1;
      return (
        som === fields[0].a &&
        Array.from({ length: som - 1 }, (_, k) => k + 1).every((y) => y < 90 && som - y < 90)
      );
    },
  };
}

const s386soorten = () => pick([derdeSoort, derdeSoort, kanHetVraag, kanHetVraag, eenGroteHoek])();

// ---------------------------------------------------------------------------------------------
// 387: twee driehoeken met overstaande hoeken (de zandloper), en een hoek buiten de driehoek.

const PARTNER = [2, 3, 0, 1]; // in de zandloper: de letter op dezelfde lijn door het snijpunt
// De deelhoeken bij het snijpunt S: ∠S1 tussen de eerste twee letters, dan rond.
const zandloperBij = ([A, B, C, D, S], extra = {}) => ({
  [A + S + B]: { nr: 1 },
  [B + S + C]: { nr: 2 },
  [C + S + D]: { nr: 3 },
  [D + S + A]: { nr: 4 },
  ...extra,
});

// De zandloper opnieuw gebouwd: een driehoek met hoek g1 bij X1 = (0, 0) en g2 bij X2 = (1, 0), en S eronder.
// Y ligt op het verlengde van X1S voorbij S, met hoek yg in de andere driehoek. Z ligt op het verlengde van X2S,
// waar het been uit Y dat snijdt. Geeft de gemeten hoek bij S en bij Z in de andere driehoek.
function zandloperMeten(g1, g2, yg) {
  const X1 = [0, 0],
    X2 = [1, 0],
    S = snij(X1, dir(-g1), X2, dir(180 + g2)),
    Y = add(S, mul(unit(sub(S, X1)), 0.8)),
    u = unit(sub(S, X2)),
    naarS = unit(sub(S, Y)),
    Z = [1, -1]
      .map((k) => snij(Y, draaiV(naarS, k * yg), S, u))
      .find((p) => dot(sub(p, S), u) > 1e-9);
  return { s: meet(Y, S, Z), z: meet(S, Z, Y) };
}

function zandloperHoeken() {
  return until(
    () => {
      const a = ri(25, 95),
        b = ri(25, 95),
        c = ri(25, 125);
      return [a, b, c, a + b - c];
    },
    ([a, b, c, d]) => {
      const s = 180 - a - b;
      return (
        s >= 30 &&
        s <= 120 &&
        d >= 25 &&
        new Set([a, b, c, d, s]).size === 5 &&
        [a, b, c, d, s, 180 - s].every((x) => Math.abs(x - 90) >= 6)
      );
    },
  );
}

// Twee hoeken in de ene driehoek en één in de andere: reken via de overstaande hoeken.
function zandloperOverstaand() {
  const Lz = pick(ZANDLOPER),
    S = Lz[4],
    hk = zandloperHoeken(),
    s = 180 - hk[0] - hk[1],
    // De driehoek met twee bekende hoeken: de eerste (letters 0 en 1) of de tweede (2 en 3).
    eerst = pick([0, 2]),
    ander = 2 - eerst,
    snr = eerst ? 3 : 1,
    snr2 = eerst ? 1 : 3,
    // De bekende hoek in de andere driehoek, en de gevraagde.
    yg = ander + ri(0, 1),
    yv = yg === ander ? ander + 1 : ander,
    Y = Lz[yv],
    y = hk[yv],
    L1 = tri(Lz[eerst], Lz[eerst + 1], S),
    L2 = tri(Lz[ander], Lz[ander + 1], S),
    g1 = hk[eerst],
    g2 = hk[eerst + 1],
    gy = hk[yg],
    extra = {
      [Lz[eerst]]: `${g1}°`,
      [Lz[eerst + 1]]: `${g2}°`,
      [Lz[yg]]: `${gy}°`,
    };
  const fields = [veld(S, snr2, s), veld(Y, 0, y, true)];
  const lijst = [
    {
      id: 'overstaand-en-naast-verwisseld',
      veld: 0,
      w: 180 - s,
      m: `${nTx(S, snr2)} ligt recht tegenover ${nTx(S, snr)}. Overstaande hoeken zijn even groot. Je rekende alsof ze naast elkaar liggen.`,
    },
    {
      id: 'hoeken-opgeteld',
      veld: 0,
      w: g1 + g2,
      m: `Reken eerst ${nTx(S, snr)} uit in △${L1}: trek de twee hoeken die je weet af van 180°.`,
    },
    {
      id: 'driehoek-is-360',
      veld: 0,
      w: 360 - g1 - g2,
      m: 'De hoeken van een driehoek zijn samen 180°, niet 360°. Alleen helemaal rond is 360°.',
    },
    ...[eerst, eerst + 1].map((k) => ({
      id: 'hoek-andere-driehoek',
      veld: 1,
      w: hk[k],
      m: `${nTx(Lz[k])} hoort bij △${L1}, niet bij △${L2}. Reken in △${L2} met ${nTx(Lz[yg])} en ${nTx(S, snr2)}.`,
    })),
    {
      id: 'hoeken-opgeteld',
      veld: 1,
      w: gy + s,
      m: `Dat zijn ${nTx(Lz[yg])} en ${nTx(S, snr2)} samen. Trek ze af van 180°.`,
    },
    {
      id: 'overstaand-en-naast-verwisseld',
      veld: 1,
      w: s - gy,
      m: `${nTx(S, snr2)} ligt recht tegenover ${nTx(S, snr)}: ze zijn even groot. Reken daarmee verder in △${L2}.`,
    },
  ];
  return {
    q: T(
      `De lijnstukken ${Lz[0]}${Lz[2]} en ${Lz[1]}${Lz[3]} snijden elkaar in ${S}. Bereken ${nT(S, snr2)} en daarna ${nT(Y)}.`,
    ),
    fig: zandloperFig({
      L: Lz,
      hoeken: hk.slice(0, 3),
      maat: pick([0.7, 0.85, 1, 1.2]),
      ...stand(),
      bij: zandloperBij(Lz, extra),
    }),
    fields,
    rek: 'simpel',
    hint: T(
      `Begin in △${L1}: daar weet je twee hoeken. Reken ${nT(S, snr)} uit. ${nT(S, snr2)} ligt er recht tegenover. Reken daarna verder in △${L2}.`,
    ),
    steps: [
      zin(L1, S, snr, [g1, g2], s),
      `${nT(S, snr2)} = ${nT(S, snr)} = ${s}° (overstaande hoeken)`,
      zin(L2, Y, 0, [gy, s], y),
    ],
    traps: valkuilen(lijst, [s, y]),
    // Bouw de zandloper uit de drie gegeven hoeken en meet: X1 is de letter op dezelfde lijn als de bekende
    // hoek in de andere driehoek.
    v: () => {
      const x1 = PARTNER[yg],
        x2 = x1 === eerst ? eerst + 1 : eerst,
        m = zandloperMeten(hk[x1], hk[x2], gy);
      return m.s === fields[0].a && m.z === fields[1].a;
    },
  };
}

// Een hoek naast de driehoeken bij S gegeven: eerst de gestrekte hoek, dan de overstaande hoeken.
function zandloperGestrekt() {
  const Lz = pick(ZANDLOPER),
    S = Lz[4],
    hk = zandloperHoeken(),
    s = 180 - hk[0] - hk[1],
    g = 180 - s,
    zij = pick([2, 4]),
    // In elke driehoek één bekende hoek en één gevraagde.
    kb = ri(0, 1),
    kc = 2 + ri(0, 1),
    va = 1 - kb,
    vc = kc === 2 ? 3 : 2,
    L1 = tri(Lz[0], Lz[1], S),
    L2 = tri(Lz[2], Lz[3], S),
    extra = {
      [Lz[kb]]: `${hk[kb]}°`,
      [Lz[kc]]: `${hk[kc]}°`,
    };
  const bij = zandloperBij(Lz, extra),
    zijKey = zij === 2 ? Lz[1] + S + Lz[2] : Lz[3] + S + Lz[0];
  bij[zijKey] = { nr: zij, t: `${g}°` };
  const fields = [veld(Lz[va], 0, hk[va]), veld(Lz[vc], 0, hk[vc], true)];
  const lijst = [
    ...[
      [0, kb],
      [1, kc],
    ].map(([vl, k]) => ({
      id: 'overstaand-en-naast-verwisseld',
      veld: vl,
      w: 180 - hk[k] - g,
      m: `${nTx(S, zij)} ligt naast ${nTx(S, 1)}: samen vormen ze een gestrekte hoek. Reken eerst ${nTx(S, 1)} uit.`,
    })),
    ...[
      [0, kb],
      [1, kc],
    ].map(([vl, k]) => ({
      id: 'driehoek-is-360',
      veld: vl,
      w: 360 - hk[k] - s,
      m: 'De hoeken van een driehoek zijn samen 180°, niet 360°. Alleen helemaal rond is 360°.',
    })),
    {
      id: 'recht-en-gestrekt-verwisseld',
      veld: 0,
      w: 180 - hk[kb] - (90 - g),
      m: `${nTx(S, 1)} en ${nTx(S, zij)} vormen samen een gestrekte hoek. Dat is 180°, niet 90°.`,
    },
  ];
  // Met g als 90 - g zou de hoek bij S negatief zijn: die valkuil kan dan niet.
  if (g >= 90) lijst.pop();
  return {
    q: T(
      `De lijnstukken ${Lz[0]}${Lz[2]} en ${Lz[1]}${Lz[3]} snijden elkaar in ${S}. Bereken ${nT(Lz[va])} en ${nT(Lz[vc])}.`,
    ),
    fig: zandloperFig({
      L: Lz,
      hoeken: hk.slice(0, 3),
      maat: pick([0.7, 0.85, 1, 1.2]),
      ...stand(),
      bij,
    }),
    fields,
    rek: 'simpel',
    hint: T(
      `${nT(S, zij)} en ${nT(S, 1)} vormen samen een gestrekte hoek. Reken ${nT(S, 1)} uit. ${nT(S, 3)} ligt er recht tegenover. Gebruik in elke driehoek de hoekensom.`,
    ),
    steps: [
      ...gestrekt(S, zij === 2 ? 2 : 4, 1, g, s),
      `${nT(S, 3)} = ${nT(S, 1)} = ${s}° (overstaande hoeken)`,
      zin(L1, Lz[va], 0, [hk[kb], s], hk[va]),
      zin(L2, Lz[vc], 0, [hk[kc], s], hk[vc]),
    ],
    traps: valkuilen(lijst, [hk[va], hk[vc]]),
    // Twee lijnen door S met de hoek g ertussen: meet de hoeken bij S, en dan de derde hoek in elke driehoek.
    v: () => {
      const O = [0, 0],
        s1 = meet([-1, 0], O, dir(g)),
        s3 = meet([1, 0], O, mul(dir(g), -1));
      return derde(hk[kb], s1) === fields[0].a && derde(hk[kc], s3) === fields[1].a;
    },
  };
}

// Een zijde is verlengd: de hoek buiten de driehoek met de gestrekte hoek.
function buitenhoek() {
  const [L, ex] = pick(MET_PUNT),
    E = ex[0],
    [W, V, U] = shuffle([...L]),
    // De hoeken bij W, V en U.
    [hw, hv, hu] = until(
      () => {
        const a = ri(25, 110),
          b = ri(25, 110);
        return [a, 180 - a - b, b];
      },
      (xs) => xs[1] >= 25 && new Set(xs).size === 3 && xs.every((x) => Math.abs(x - 90) >= 6),
    ),
    e = 180 - hv,
    omgekeerd = coin();
  const pos = [...L],
    hoek = (X) => (X === W ? hw : X === V ? hv : hu),
    bij = { [W + V + U]: { nr: 1 }, [U + V + E]: { nr: 2 } };
  let fields, q, hint, steps, lijst, v;
  if (!omgekeerd) {
    bij[W] = `${hw}°`;
    bij[U] = `${hu}°`;
    const [P, Q] = [W, U].sort();
    fields = [veld(V, 1, hv), veld(V, 2, e, true)];
    q = `Zijde ${W}${V} is verlengd tot ${E}. Bereken ${nT(V, 1)} en daarna ${nT(V, 2)}.`;
    hint = `Reken ${nT(V, 1)} uit met de hoekensom van △${L}. ${nT(V, 1)} en ${nT(V, 2)} vormen samen een gestrekte hoek.`;
    steps = [zin(L, V, 1, [hoek(P), hoek(Q)], hv), ...gestrekt(V, 1, 2, hv, e)];
    lijst = [
      {
        id: 'hoeken-opgeteld',
        veld: 0,
        w: hw + hu,
        m: `Dat zijn ${nTx(W)} en ${nTx(U)} samen. In △${L} zijn de drie hoeken samen 180°: trek ze af van 180°.`,
      },
      {
        id: 'driehoek-is-360',
        veld: 0,
        w: 360 - hw - hu,
        m: 'De hoeken van een driehoek zijn samen 180°, niet 360°. Alleen helemaal rond is 360°.',
      },
      {
        id: 'binnenhoek-en-buitenhoek',
        veld: 1,
        w: hv,
        m: `${nTx(V, 2)} ligt buiten de driehoek, naast ${nTx(V, 1)}. Samen vormen ze een gestrekte hoek: 180°.`,
      },
      {
        id: 'recht-en-gestrekt-verwisseld',
        veld: 1,
        w: 90 - hv,
        m: `${nTx(V, 1)} en ${nTx(V, 2)} vormen samen een gestrekte hoek. Dat is 180°, niet 90°.`,
      },
    ];
    // Bouw de driehoek uit de hoeken bij W en U, verleng WV en meet de twee hoeken bij V.
    v = () => {
      const Wp = [0, 0],
        Up = [1, 0],
        Vp = snij(Wp, dir(hw), Up, dir(180 - hu)),
        Ep = add(Vp, sub(Vp, Wp));
      return meet(Wp, Vp, Up) === fields[0].a && meet(Up, Vp, Ep) === fields[1].a;
    };
  } else {
    // De hoek buiten de driehoek en één andere hoek gegeven.
    const G = pick([W, U]),
      Z = G === W ? U : W,
      g = hoek(G),
      z = hoek(Z);
    bij[U + V + E] = { nr: 2, t: `${e}°` };
    bij[G] = `${g}°`;
    fields = [veld(V, 1, hv), veld(Z, 0, z, true)];
    q = `Zijde ${W}${V} is verlengd tot ${E}. Bereken ${nT(V, 1)} en daarna ${nT(Z)}.`;
    hint = `${nT(V, 1)} en ${nT(V, 2)} vormen samen een gestrekte hoek. Reken daarna met de hoekensom van △${L}.`;
    steps = [...gestrekt(V, 2, 1, e, hv), zin(L, Z, 0, [g, hv], z)];
    lijst = [
      {
        id: 'binnenhoek-en-buitenhoek',
        veld: 0,
        w: e,
        m: `${nTx(V, 1)} ligt in de driehoek, naast ${nTx(V, 2)}. Samen vormen ze een gestrekte hoek: 180°.`,
      },
      {
        id: 'recht-en-gestrekt-verwisseld',
        veld: 0,
        w: 90 - e,
        m: `${nTx(V, 1)} en ${nTx(V, 2)} vormen samen een gestrekte hoek. Dat is 180°, niet 90°.`,
      },
      {
        id: 'buitenhoek-in-driehoek',
        veld: 1,
        w: 180 - g - e,
        m: `${nTx(V, 2)} ligt buiten △${L}. In de driehoek hoort ${nTx(V, 1)} bij: gebruik die.`,
      },
      {
        id: 'driehoek-is-360',
        veld: 1,
        w: 360 - g - hv,
        m: 'De hoeken van een driehoek zijn samen 180°, niet 360°. Alleen helemaal rond is 360°.',
      },
    ];
    // Een lijn door V met de hoek e naar U: meet de hoek in de driehoek, en dan de derde hoek.
    v = () => {
      const Vp = [0, 0],
        v1 = meet([-1, 0], Vp, dir(e));
      return v1 === fields[0].a && derde(g, v1) === fields[1].a;
    };
  }
  return {
    q: T(q),
    fig: driehoekFig({
      L: pos.join(''),
      hoeken: [hoek(pos[0]), hoek(pos[1])],
      verleng: [{ zijde: W + V, naam: E }],
      ...stand(),
      bij,
    }),
    fields,
    rek: 'simpel',
    hint: T(hint),
    steps,
    traps: valkuilen(
      lijst,
      fields.map((f) => f.a),
    ),
    v,
  };
}

const s387tweeDriehoeken = () =>
  pick([zandloperOverstaand, zandloperOverstaand, zandloperGestrekt, buitenhoek, buitenhoek])();

// ---------------------------------------------------------------------------------------------
// 388: een lijnstuk in een driehoek. Eerst de ene driehoek, dan de volgende.
//
// Het lijnstuk gaat van hoekpunt R naar S op zijde PQ. De deelhoeken bij R: ∠R1 aan de kant van P, ∠R2 aan de
// kant van Q. Bij S: ∠S1 in △PRS en ∠S2 in △QRS. Zo hoort deelhoek 1 bij de driehoek met P, en 2 bij die met Q.

function lijnDriehoek(maak, klopt) {
  const [L, ex] = pick(MET_PUNT),
    [P, Q, R] = shuffle([...L]),
    [p, q] = until(maak, ([p, q]) => klopt(p, q, 180 - p - q));
  return { L, ex, P, Q, R, p, q, r: 180 - p - q };
}
const ok = (x) => x >= 20 && Math.abs(x - 90) >= 8;
// De beschrijving begint met de naam van de driehoek op volgorde, zoals Driehoek ABC.
const metNaam = (L, pos) => (z) =>
  [z[0].replace(`Driehoek ${pos}.`, `Driehoek ${L}.`), ...z.slice(1)].join(' ');

// Een lijnstuk dat ∠R halveert, of in drie gelijke delen verdeelt.
function gelijkeDelen() {
  const n = pick([2, 2, 3]),
    // Bij twee delen soms een rechte hoek bij P of Q.
    recht = n === 2 && coin() ? ri(0, 1) : -1,
    { L, ex, P, Q, R, p, q, r } = lijnDriehoek(
      () => [recht === 0 ? 90 : ri(25, 95), recht === 1 ? 90 : ri(25, 95)],
      (p, q, r) =>
        r % n === 0 &&
        r / n >= 18 &&
        [p, q].every((x, k) => (k === recht ? x === 90 : ok(x))) &&
        // De hoeken bij de punten: niet bijna recht, en niet te klein.
        ok(180 - p - r / n) &&
        ok(180 - q - r / n),
    ),
    d = r / n,
    teken = pick(['×', '•']),
    naam = TEKEN[teken],
    kant = ri(0, 1),
    // De punten op PQ: S bij P, en bij drie delen ook een tweede punt bij Q. De gevraagde kant: het punt en de deelhoek.
    [S, S2] = ex,
    Pt = n === 2 ? S : kant ? S2 : S,
    nrR = n === 2 ? kant + 1 : kant ? 3 : 1,
    B = kant ? Q : P,
    O = kant ? P : Q,
    b = kant ? q : p,
    o = kant ? p : q,
    via = coin(),
    nrS = via ? 2 - kant : kant + 1,
    // De hoek bij het punt in de driehoek met B, en die ernaast.
    sB = 180 - b - d,
    sV = 180 - sB,
    Ls = tri(B, R, Pt);
  const lijnen =
    n === 2
      ? [{ van: R, naar: S, halveert: true }]
      : [
          { van: R, naar: S, hoek: d },
          { van: R, naar: S2, hoek: 2 * d },
        ];
  const bij = {
    [P]: recht === 0 ? { recht: true } : `${p}°`,
    [Q]: recht === 1 ? { recht: true } : `${q}°`,
  };
  const punten = n === 2 ? [P, S, Q] : [P, S, S2, Q];
  punten.slice(0, -1).forEach((X, k) => {
    bij[X + R + punten[k + 1]] = { nr: k + 1, teken };
  });
  // De nummers bij het gevraagde punt: 1 aan de kant van P, 2 aan de kant van Q.
  bij[P + Pt + R] = { nr: 1 };
  bij[R + Pt + Q] = { nr: 2 };
  const doel = via ? sV : sB,
    fields = [veld(R, nrR, d), veld(Pt, nrS, doel, true)];
  const lijnTekst =
    n === 2
      ? `${R}${S} halveert ${nT(R)}`
      : `${R}${S} en ${R}${S2} verdelen ${nT(R)} in drie gelijke delen`;
  const [X1, X2] = [P, Q].sort();
  const lijst = [
    {
      id: 'niet-gedeeld',
      veld: 0,
      w: r,
      m: `Dat is de hele ${nTx(R)}. ${n === 2 ? `${R}${S} halveert ${nTx(R)}: deel nog door 2.` : `Die is verdeeld in drie gelijke delen: deel nog door 3.`}`,
    },
    {
      id: 'verkeerd-aantal-delen',
      veld: 0,
      w: n === 3 ? r / 2 : 0,
      m: `${R}${S} en ${R}${S2} verdelen ${nTx(R)} in drie gelijke delen: deel door 3, niet door 2.`,
    },
    {
      id: 'rechte-hoek-vergeten',
      veld: 0,
      w: recht >= 0 ? (180 - (recht ? p : q)) / n : 0,
      m: `Je vergat de rechte hoek. Bij ${nTx(recht ? Q : P)} staat een rechtehoekteken: die hoek is 90°.`,
    },
    {
      id: 'driehoek-is-360',
      veld: 0,
      w: (360 - p - q) / n,
      m: 'De hoeken van een driehoek zijn samen 180°, niet 360°. Alleen helemaal rond is 360°.',
    },
    {
      id: 'hele-hoek-in-plaats-van-deel',
      veld: 1,
      w: via ? b + r : 180 - b - r,
      m: `In △${Ls} hoort alleen ${nTx(R, nrR)} bij, niet de hele ${nTx(R)}.`,
    },
    ...(via
      ? [
          {
            id: 'gestrekte-hoek-vergeten',
            veld: 1,
            w: sB,
            m: `Dat is ${nTx(Pt, kant + 1)}, in △${Ls}. ${nTx(Pt, nrS)} ligt ernaast: samen zijn ze 180°.`,
          },
          {
            id: 'recht-en-gestrekt-verwisseld',
            veld: 1,
            w: 90 - sB,
            m: `${nTx(Pt, 1)} en ${nTx(Pt, 2)} vormen samen een gestrekte hoek. Dat is 180°, niet 90°.`,
          },
        ]
      : [
          {
            id: 'hoek-andere-driehoek',
            veld: 1,
            w: 180 - o - d,
            m: `${nTx(O)} hoort niet bij △${Ls}. Gebruik de hoeken van △${Ls}.`,
          },
        ]),
  ];
  return {
    q: T(`${lijnTekst}. Bereken ${nT(R, nrR)} en daarna ${nT(Pt, nrS)}.`),
    fig: driehoekFig({
      L: P + Q + R,
      desc: metNaam(L, P + Q + R),
      hoeken: [p, q],
      lijn: lijnen,
      draai: pick([0, ri(-20, 20), 180 + ri(-20, 20)]),
      spiegel: coin(),
      bij,
    }),
    fields,
    rek: 'simpel',
    hint: T(
      `Reken eerst de hele ${nT(R)} uit met de hoekensom van △${L}. Verdeel die in ${n === 2 ? 'twee' : 'drie'} gelijke delen. Reken daarna in △${Ls}.`,
    ),
    steps: [
      zin(L, R, 0, [X1 === P ? p : q, X1 === P ? q : p], r),
      `${n === 2 ? `${R}${S} halveert ${nT(R)}` : 'De drie delen zijn even groot'}, dus ${nT(R, nrR)} = ${r}° : ${n} = ${d}°.`,
      zin(Ls, Pt, kant + 1, [b, d], sB),
      ...(via ? gestrekt(Pt, kant + 1, nrS, sB, sV) : []),
    ],
    traps: valkuilen(lijst, [d, doel]),
    // Bouw de driehoek uit de hoeken bij P en Q, draai het been naar P over een deel van de gemeten ∠R, en meet.
    v: () => {
      const { P: pp, Q: qq, R: rr } = bouw(p, q),
        heel = hoekExact(pp, rr, qq),
        pt = snij(rr, naarToe(rr, pp, qq, ((kant && n === 3 ? 2 : 1) * heel) / n), pp, [1, 0]),
        deel = kant ? meet(pt, rr, qq) : meet(pp, rr, pt),
        sp = meet(pp, pt, rr),
        sq = meet(rr, pt, qq);
      return (
        deel === fields[0].a &&
        (nrS === 1 ? sp : sq) === fields[1].a &&
        (n === 3 || sp + sq === 180)
      );
    },
  };
}

// Een hoogtelijn: RS staat loodrecht op PQ.
function hoogtelijn() {
  const { L, ex, P, Q, R, p, q } = lijnDriehoek(
      () => [ri(25, 70), ri(25, 70)],
      (p, q, r) => r >= 40 && Math.abs(r - 90) >= 8 && p !== q,
    ),
    S = ex[0],
    r1 = 90 - p,
    r2 = 90 - q,
    variant = coin();
  const bij = { [P + R + S]: { nr: 1 }, [S + R + Q]: { nr: 2 } };
  const LP = tri(P, R, S),
    LQ = tri(Q, R, S);
  let fields, q0, hint, steps, lijst, v;
  if (variant) {
    // ∠P en ∠Q gegeven: reken in elke driehoek een deelhoek bij R uit.
    bij[P] = `${p}°`;
    bij[Q] = `${q}°`;
    fields = [veld(R, 1, r1), veld(R, 2, r2, true)];
    q0 = `Bereken ${nT(R, 1)} en ${nT(R, 2)}.`;
    hint = `Bij ${S} staat een rechte hoek. Reken in △${LP} en in △${LQ} met de hoekensom.`;
    steps = [zin(LP, R, 1, [90, p], r1), zin(LQ, R, 2, [90, q], r2)];
    lijst = [
      ...[
        [0, p],
        [1, q],
      ].map(([vl, g]) => ({
        id: 'rechte-hoek-vergeten',
        veld: vl,
        w: 180 - g,
        m: `Je vergat de rechte hoek. Bij ${S} staat een rechtehoekteken: die hoek is 90°.`,
      })),
      {
        id: 'hoek-andere-driehoek',
        veld: 0,
        w: r2,
        m: `${nTx(Q)} hoort niet bij △${LP}. Gebruik ${nTx(P)} en de rechte hoek bij ${S}.`,
      },
      {
        id: 'hoek-andere-driehoek',
        veld: 1,
        w: r1,
        m: `${nTx(P)} hoort niet bij △${LQ}. Gebruik ${nTx(Q)} en de rechte hoek bij ${S}.`,
      },
    ];
    // Bouw de driehoek uit ∠P en ∠Q. Het voetpunt ligt recht onder R: meet de hoeken bij R.
    v = () => {
      const { P: pp, Q: qq, R: rr } = bouw(p, q),
        ss = [rr[0], 0];
      return meet(pp, rr, ss) === fields[0].a && meet(ss, rr, qq) === fields[1].a;
    };
  } else {
    // Een hoek bij de zijde en de deelhoek bij R aan de andere kant gegeven.
    const kant = ri(0, 1),
      B = kant ? Q : P,
      O = kant ? P : Q,
      b = kant ? q : p,
      o = kant ? p : q,
      rb = 90 - b,
      ro = 90 - o,
      nb = kant + 1,
      no = 2 - kant,
      LB = tri(B, R, S),
      LO = tri(O, R, S);
    bij[B] = `${b}°`;
    bij[no === 1 ? P + R + S : S + R + Q] = { nr: no, t: `${ro}°` };
    fields = [veld(R, nb, rb), veld(O, 0, o, true)];
    q0 = `Bereken ${nT(R, nb)} en ${nT(O)}.`;
    hint = `Bij ${S} staat een rechte hoek. Reken ${nT(R, nb)} uit in △${LB}, en ${nT(O)} in △${LO}.`;
    steps = [zin(LB, R, nb, [90, b], rb), zin(LO, O, 0, [90, ro], o)];
    lijst = [
      {
        id: 'rechte-hoek-vergeten',
        veld: 0,
        w: 180 - b,
        m: `Je vergat de rechte hoek. Bij ${S} staat een rechtehoekteken: die hoek is 90°.`,
      },
      {
        id: 'rechte-hoek-vergeten',
        veld: 1,
        w: 180 - ro,
        m: `Je vergat de rechte hoek. Bij ${S} staat een rechtehoekteken: die hoek is 90°.`,
      },
      {
        id: 'hoek-andere-driehoek',
        veld: 0,
        w: ro,
        m: `${nTx(R, no)} hoort bij △${LO}, niet bij △${LB}. Gebruik ${nTx(B)} en de rechte hoek bij ${S}.`,
      },
      {
        id: 'hoek-andere-driehoek',
        veld: 1,
        w: b,
        m: `${nTx(B)} hoort bij △${LB}, niet bij △${LO}. Gebruik ${nTx(R, no)} en de rechte hoek bij ${S}.`,
      },
    ];
    // Zet S in (0, 0) en R in (0, 1). B ligt op de x-as met hoek b, en het been uit R met hoek ro snijdt de
    // x-as aan de andere kant in O. Meet de hoeken.
    v = () => {
      const ss = [0, 0],
        rr = [0, 1],
        bb = [-1 / Math.tan(rad(b)), 0],
        oo = snij(rr, draaiV([0, -1], ro), ss, [1, 0]);
      return meet(bb, rr, ss) === fields[0].a && meet(rr, oo, ss) === fields[1].a;
    };
  }
  return {
    q: T(`${R}${S} is een {{hoogtelijn|hoogtelijn}} van △${L}. ${q0}`),
    fig: driehoekFig({
      L: P + Q + R,
      desc: metNaam(L, P + Q + R),
      hoeken: [p, q],
      lijn: { van: R, naar: S, loodrecht: true },
      draai: pick([0, ri(-20, 20), 180 + ri(-20, 20)]),
      spiegel: coin(),
      bij,
    }),
    fields,
    rek: 'simpel',
    hint: T(hint),
    steps,
    traps: valkuilen(
      lijst,
      fields.map((f) => f.a),
    ),
    v,
  };
}

// Een lijnstuk met een gegeven deelhoek bij R: eerst de ene driehoek, dan de gestrekte hoek, dan de andere.
function vrijLijnstuk() {
  const { L, ex, P, Q, R, p, q, r, r1 } = until(
      () => {
        const x = lijnDriehoek(
          () => [ri(25, 95), ri(25, 95)],
          (p, q, r) => ok(p) && ok(q) && r >= 50,
        );
        return { ...x, r1: ri(20, x.r - 20) };
      },
      ({ p, q, r, r1 }) => ok(180 - p - r1) && ok(180 - q - (r - r1)) && r1 * 2 !== r,
    ),
    S = ex[0],
    r2 = r - r1,
    kant = ri(0, 1),
    // B: de kant met de gegeven deelhoek. O: de andere kant.
    B = kant ? Q : P,
    O = kant ? P : Q,
    b = kant ? q : p,
    o = kant ? p : q,
    rb = kant ? r2 : r1,
    ro = kant ? r1 : r2,
    nb = kant + 1,
    no = 2 - kant,
    sB = 180 - b - rb,
    sO = 180 - sB,
    LB = tri(B, R, S),
    LO = tri(O, R, S);
  const bij = {
    [P]: `${p}°`,
    [Q]: `${q}°`,
    [P + R + S]: { nr: 1 },
    [S + R + Q]: { nr: 2 },
    [P + S + R]: { nr: 1 },
    [R + S + Q]: { nr: 2 },
  };
  bij[nb === 1 ? P + R + S : S + R + Q] = { nr: nb, t: `${rb}°` };
  const fields = [veld(S, no, sO), veld(R, no, ro, true)];
  const lijst = [
    {
      id: 'gestrekte-hoek-vergeten',
      veld: 0,
      w: sB,
      m: `Dat is ${nTx(S, nb)}, in △${LB}. ${nTx(S, no)} ligt ernaast: samen zijn ze 180°.`,
    },
    {
      id: 'recht-en-gestrekt-verwisseld',
      veld: 0,
      w: 90 - sB,
      m: `${nTx(S, 1)} en ${nTx(S, 2)} vormen samen een gestrekte hoek. Dat is 180°, niet 90°.`,
    },
    {
      id: 'hoek-andere-driehoek',
      veld: 0,
      w: 180 - o - rb,
      m: `${nTx(O)} hoort niet bij △${LB}. Reken eerst ${nTx(S, nb)} uit in △${LB}.`,
    },
    {
      id: 'hoek-andere-driehoek',
      veld: 1,
      w: 180 - o - sB,
      m: `${nTx(S, nb)} hoort bij △${LB}, niet bij △${LO}. In △${LO} hoort ${nTx(S, no)}.`,
    },
    {
      id: 'deelhoek-overgenomen',
      veld: 1,
      w: rb,
      m: `${nTx(R, no)} en ${nTx(R, nb)} zijn niet even groot: er staat geen teken bij. Reken ${nTx(R, no)} uit in △${LO}.`,
    },
    {
      id: 'driehoek-is-360',
      veld: 1,
      w: 360 - o - sO,
      m: 'De hoeken van een driehoek zijn samen 180°, niet 360°. Alleen helemaal rond is 360°.',
    },
  ];
  return {
    q: T(`${S} ligt op ${[P, Q].sort().join('')}. Bereken ${nT(S, no)} en daarna ${nT(R, no)}.`),
    fig: driehoekFig({
      L: P + Q + R,
      desc: metNaam(L, P + Q + R),
      hoeken: [p, q],
      lijn: { van: R, naar: S, hoek: r1 },
      draai: pick([0, ri(-20, 20), 180 + ri(-20, 20)]),
      spiegel: coin(),
      bij,
    }),
    fields,
    rek: 'simpel',
    hint: T(
      `Begin in △${LB}: daar weet je twee hoeken. ${nT(S, 1)} en ${nT(S, 2)} vormen samen een gestrekte hoek. Reken daarna in △${LO}.`,
    ),
    steps: [
      zin(LB, S, nb, [b, rb], sB),
      ...gestrekt(S, nb, no, sB, sO),
      zin(LO, R, no, [o, sO], ro),
    ],
    traps: valkuilen(lijst, [sO, ro]),
    // Bouw de driehoek uit ∠P en ∠Q, draai het been naar B over de gegeven deelhoek, en meet.
    v: () => {
      const { P: pp, Q: qq, R: rr } = bouw(p, q),
        [bp, op] = kant ? [qq, pp] : [pp, qq],
        ss = snij(rr, naarToe(rr, bp, op, rb), pp, [1, 0]);
      return meet(op, ss, rr) === fields[0].a && meet(ss, rr, op) === fields[1].a;
    },
  };
}

const s388lijnstuk = () =>
  pick([gelijkeDelen, gelijkeDelen, hoogtelijn, hoogtelijn, vrijLijnstuk, vrijLijnstuk])();

// ---------------------------------------------------------------------------------------------
// De uitleg.

const VB_DRIE = driehoekFig({
  L: 'PQR',
  hoeken: [48, 67],
  bij: { P: '48°', Q: '67°', R: { boog: true } },
});
const VB_SOORT = driehoekFig({
  L: 'ABC',
  hoeken: [34, 41],
  bij: { A: '34°', B: '41°', C: { boog: true } },
});
const VB_ZAND = zandloperFig({
  L: 'ABCDS',
  hoeken: [62, 53, 70],
  bij: zandloperBij('ABCDS', { A: '62°', B: '53°', C: '70°' }),
});
const VB_BUITEN = driehoekFig({
  L: 'KLM',
  hoeken: [58, 74],
  verleng: [{ zijde: 'KL', naam: 'N' }],
  bij: { K: '58°', M: '48°', KLM: { nr: 1 }, MLN: { nr: 2 } },
});
const VB_LIJN = driehoekFig({
  L: 'DEF',
  hoeken: [64, 46],
  lijn: { van: 'F', naar: 'G', halveert: true },
  bij: {
    D: '64°',
    E: '46°',
    DFG: { nr: 1, teken: '×' },
    GFE: { nr: 2, teken: '×' },
    DGF: { nr: 1 },
    FGE: { nr: 2 },
  },
});

export default {
  slug: 'hoekensom-van-een-driehoek',
  title: 'Hoekensom van een driehoek',
  intro:
    'De drie hoeken van een driehoek zijn samen 180°. Hier leer je daarmee de derde hoek uitrekenen, ook in figuren met twee of meer driehoeken. Bij elke stap schrijf je de regel erbij.',
  description:
    'Hoekensom van een driehoek: de derde hoek berekenen, scherp, recht en stomp, overstaande hoeken en een lijnstuk in een driehoek. Gratis met uitleg.',
  videos: {},
  skills: [
    [385, 'De derde hoek van een driehoek', s385derdeHoek],
    [386, 'Scherp, recht en stomp in een driehoek', s386soorten],
    [387, 'Twee driehoeken en een hoek buiten de driehoek', s387tweeDriehoeken],
    [388, 'Een lijnstuk in een driehoek', s388lijnstuk],
  ],
  learn: [
    {
      t: 'De hoeken van een driehoek',
      p: [
        'De drie hoeken van een driehoek zijn samen 180°. Dat is de {{=hoekensom|hoekensom}} van een driehoek.',
        'Weet je twee hoeken, dan reken je de derde uit: trek de twee hoeken af van 180°. Schrijf erachter tussen haakjes de regel: (hoekensom driehoek).',
        'Staat er een rechtehoekteken, dan is die hoek 90°. Die trek je ook af. Hebben twee hoeken hetzelfde teken, dan zijn ze even groot.',
      ],
      ex: {
        q: T('Bereken ∠R.') + VB_DRIE,
        steps: ['In △PQR is ∠R = 180° - 48° - 67° = 65° (hoekensom driehoek).'],
      },
      watch: 'Een driehoek is samen 180°, niet 360°. Alleen helemaal rond is 360°.',
    },
    {
      t: 'Scherp, recht en stomp',
      p: [
        'Een stompe hoek is meer dan 90°. Twee stompe hoeken zijn samen dus al meer dan 180°. Daarom heeft een driehoek hoogstens één stompe hoek.',
        'Zo heeft een driehoek ook hoogstens één rechte hoek, en nooit een rechte en een stompe hoek samen. Heeft een driehoek een rechte of een stompe hoek, dan zijn de andere twee scherp.',
        'Drie scherpe hoeken kan wel, zoals 50°, 60° en 70°.',
      ],
      ex: {
        q: T('Is ∠C scherp, recht of stomp?') + VB_SOORT,
        steps: [
          'In △ABC is ∠C = 180° - 34° - 41° = 105° (hoekensom driehoek).',
          '105° is meer dan 90°, dus ∠C is stomp.',
        ],
      },
    },
    {
      t: 'Twee driehoeken met overstaande hoeken',
      p: [
        'Snijden twee lijnstukken elkaar, dan kunnen er twee driehoeken aan het snijpunt vastzitten. Bij het snijpunt liggen {{overstaande-hoeken|overstaande hoeken}}, en die zijn even groot.',
        'Begin in de driehoek waarvan je twee hoeken weet. Neem de hoek bij het snijpunt mee naar de andere driehoek, en reken daar verder.',
      ],
      ex: {
        q: T('Bereken ∠S_3 en daarna ∠D.') + VB_ZAND,
        steps: [
          'In △ABS is ∠S_1 = 180° - 62° - 53° = 65° (hoekensom driehoek).',
          '∠S_3 = ∠S_1 = 65° (overstaande hoeken)',
          'In △CDS is ∠D = 180° - 70° - 65° = 45° (hoekensom driehoek).',
        ],
      },
      watch: 'Gebruik in elke driehoek alleen de hoeken van die driehoek.',
    },
    {
      t: 'Een hoek buiten de driehoek',
      p: [
        'Is een zijde verlengd, dan ligt er bij het hoekpunt een hoek buiten de driehoek. Die vormt met de hoek in de driehoek een {{gestrekte-hoek|gestrekte hoek}}: samen 180°.',
      ],
      ex: {
        q: T('Zijde KL is verlengd tot N. Bereken ∠L_1 en daarna ∠L_2.') + VB_BUITEN,
        steps: [
          'In △KLM is ∠L_1 = 180° - 58° - 48° = 74° (hoekensom driehoek).',
          '∠L_12 = 180° (gestrekte hoek),',
          'dus ∠L_2 = 180° - 74° = 106°.',
        ],
      },
      watch: 'De hoek buiten de driehoek hoort niet bij de hoekensom van de driehoek.',
    },
    {
      t: 'Een lijnstuk in een driehoek',
      p: [
        'Loopt er een lijnstuk door een driehoek, dan zijn er meer driehoeken. Kijk bij elke hoek bij welke driehoek hij hoort.',
        'Zoek een driehoek waarvan je twee hoeken weet. Reken eerst de hele hoek uit, dan de delen, en dan de hoeken in de volgende driehoek. Een hoek naast een hoek die je al weet, vind je met de gestrekte hoek.',
        'Halveert een lijnstuk een hoek, dan verdeelt het die hoek in twee gelijke delen. Bij een {{hoogtelijn|hoogtelijn}} staat een rechte hoek.',
      ],
      ex: {
        q: T('FG halveert ∠F. Bereken ∠F_1 en daarna ∠G_1.') + VB_LIJN,
        steps: [
          'In △DEF is ∠F = 180° - 64° - 46° = 70° (hoekensom driehoek).',
          'FG halveert ∠F, dus ∠F_1 = 70° : 2 = 35°.',
          'In △DFG is ∠G_1 = 180° - 64° - 35° = 81° (hoekensom driehoek).',
        ],
      },
      watch: 'Een deelhoek is niet de hele hoek: in △DFG hoort alleen ∠F_1 bij, niet ∠F.',
    },
  ],
};
