// Onderwerp: Periodieke verbanden. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
// De golven komen uit contextGraph in grafiekfiguren.js, met assen met een naam en een eenheid. Toppen en dalen
// liggen altijd op roosterpunten. Elke v leest de getallen terug uit de getekende figuur.
import { ri, pick, until, near, d, ap, rd } from '../math.js';
import { F } from './shared.js';
import { T } from '../typeset.js';
import { contextGraph, leesGrafiek, tijd } from '../grafiekfiguren.js';

// Situaties met een golf. stap is wat één hokje kan zijn, en van is waar de verticale as begint.
// keer is er alleen als "hoe vaak per minuut of per uur" een gewone vraag is.
const SITUATIES = [
  {
    titel: 'Paard in een draaimolen',
    intro: 'Een paard in een draaimolen gaat tijdens het draaien steeds op en neer.',
    t: 'seconden',
    ts: [0.5, 1],
    y: 'hoogte in cm',
    e: 'cm',
    stap: [5, 10],
    van: [40, 50, 60, 70, 80],
    wat: 'de hoogte',
    vraag: 'Hoe hoog is het paard',
    keer: 'gaat het paard op en neer',
  },
  {
    titel: 'Toon van een sirene',
    intro: 'De toon van een sirene wordt steeds hoger en weer lager.',
    t: 'seconden',
    ts: [0.5, 1],
    y: 'toonhoogte in hertz',
    e: 'hertz',
    stap: [50, 100],
    van: [300, 400, 500, 600],
    wat: 'de toonhoogte',
    vraag: 'Hoe hoog is de toon',
    keer: 'gaat de toon omhoog en weer omlaag',
  },
  {
    titel: 'Felheid van een sfeerlamp',
    intro: 'Een sfeerlamp wordt steeds langzaam feller en weer zwakker.',
    t: 'seconden',
    ts: [1, 2, 5],
    y: 'felheid in procent',
    e: 'procent',
    stap: [10],
    van: [0, 10, 20],
    wat: 'de felheid',
    vraag: 'Hoe fel is de lamp',
    keer: 'wordt de lamp feller en weer zwakker',
  },
  {
    titel: 'Water in een golfslagbad',
    intro: 'In een golfslagbad gaat het water bij een paal steeds op en neer.',
    t: 'seconden',
    ts: [0.5, 1],
    y: 'waterhoogte in cm',
    e: 'cm',
    stap: [10, 20],
    van: [80, 100, 120, 140],
    wat: 'de waterhoogte',
    vraag: 'Hoe hoog staat het water',
    keer: 'gaat het water op en neer',
  },
  {
    titel: 'Naaldhouder van een naaimachine',
    intro: 'De naaldhouder van een naaimachine gaat steeds op en neer.',
    t: 'seconden',
    ts: [0.1, 0.2],
    y: 'hoogte in mm',
    e: 'mm',
    stap: [2, 5],
    van: [20, 30, 40],
    wat: 'de hoogte',
    vraag: 'Hoe hoog is de naaldhouder',
    keer: 'gaat de naaldhouder op en neer',
  },
  {
    titel: 'Testvlucht van een drone',
    intro: 'Een drone vliegt bij een test steeds omhoog en weer omlaag.',
    t: 'seconden',
    ts: [1, 2, 5],
    y: 'hoogte in meter',
    e: 'meter',
    stap: [2, 5],
    van: [0, 10, 20],
    wat: 'de hoogte',
    vraag: 'Hoe hoog vliegt de drone',
    keer: 'gaat de drone omhoog en weer omlaag',
  },
  {
    titel: 'Temperatuur in een oven',
    intro: 'Een oven slaat steeds aan en uit. Daardoor schommelt de temperatuur.',
    t: 'minuten',
    ts: [1, 2, 5],
    y: 'temperatuur in °C',
    e: 'graden',
    stap: [2, 5],
    van: [150, 160, 170, 180, 200],
    wat: 'de temperatuur',
    vraag: 'Hoe warm is de oven',
    keer: 'wordt de oven warmer en weer kouder',
  },
  {
    titel: 'Water in een aquarium',
    intro:
      'De verwarming van een aquarium slaat steeds aan en uit. Daardoor schommelt de temperatuur.',
    t: 'minuten',
    ts: [2, 5, 10],
    y: 'temperatuur in °C',
    e: 'graden',
    stap: [0.5],
    van: [20, 21, 22, 23],
    wat: 'de temperatuur',
    vraag: 'Hoe warm is het water',
    keer: 'wordt het water warmer en weer kouder',
  },
  {
    titel: 'Vochtige lucht in een plantenkas',
    intro: 'In een plantenkas gaat de luchtvochtigheid steeds omhoog en omlaag.',
    t: 'uur',
    ts: [1, 2, 3],
    y: 'luchtvochtigheid in procent',
    e: 'procent',
    stap: [5],
    van: [30, 40, 50],
    wat: 'de luchtvochtigheid',
    vraag: 'Hoe hoog is de luchtvochtigheid',
  },
];
const NX = 12, // Hokjes op de horizontale as.
  NY = 8;
const schoon = (x) => rd(x, 6);
const ENKEL = { seconden: 'seconde', minuten: 'minuut', uur: 'uur' };
const duur = (g, x) => `${d(x)} ${near(x, 1) ? ENKEL[g.s.t] : g.s.t}`;

const tekening = ({ s, ts, stap, van, half, top, laag, D, u = 22 }) => {
  // Een cosinus, met een punt op elk half hokje. In hokjes, geteld vanaf het begin van de assen.
  const hok = (x) => laag + (D / 2) * (1 + Math.cos((Math.PI * (x - top)) / half));
  return contextGraph({
    titel: s.titel,
    x: {
      naam: `tijd in ${s.t === 'uur' ? 'uren' : s.t}`,
      van: 0,
      tot: schoon(NX * ts),
      stap: ts,
      eenheid: ts <= 1 ? ENKEL[s.t] : s.t,
    },
    y: { naam: s.y, van, tot: schoon(van + NY * stap), stap, eenheid: s.e },
    grafieken: [
      {
        vorm: 'kromme',
        punten: Array.from({ length: 2 * NX + 1 }, (_, i) => [
          (i / 2) * ts,
          van + hok(i / 2) * stap,
        ]),
      },
    ],
    u,
  });
};
// Alles van een golf in de getallen van de assen. half is een halve periode en top de eerste top, in hokjes.
function maak(g) {
  const { ts, stap, van, half, top, laag, D } = g,
    P = 2 * half,
    binnen = (x0) => {
      const uit = [];
      for (let x = x0 % P; x < NX; x += P) if (x > 0) uit.push(schoon(x * ts));
      return uit;
    };
  return {
    ...g,
    periode: schoon(P * ts),
    hoog: schoon(van + (laag + D) * stap),
    laagst: schoon(van + laag * stap),
    midden: schoon(van + (laag + D / 2) * stap),
    amplitude: schoon((D / 2) * stap),
    toppen: binnen(top),
    dalen: binnen(top + half),
    // De waarde op hokje x, als die op een roosterlijn ligt, anders null.
    op: (x) => {
      const y = laag + (D / 2) * (1 + Math.cos((Math.PI * (x - top)) / half));
      return near(y, Math.round(y), 1e-9) ? schoon(van + Math.round(y) * stap) : null;
    },
  };
}
// Een golf met twee toppen of twee dalen in beeld, niet op de rand. Zo is de periode altijd af te lezen.
const golf = (lijst = SITUATIES) =>
  until(
    () => {
      const s = pick(lijst),
        half = ri(2, 5),
        D = ri(2, 6);
      return maak({
        s,
        ts: pick(s.ts),
        stap: pick(s.stap),
        van: pick(s.van),
        half,
        top: ri(0, 2 * half - 1),
        laag: ri(1, NY - 1 - D),
        D,
      });
    },
    (g) => g.toppen.length > 1 || g.dalen.length > 1,
  );

// Een valkuil voor veld i met een fout getal. Is dat toevallig het goede antwoord, dan vervalt hij.
const fout = (id, i, w, goed, m) =>
  [w].flat().some((x) => !near(x, goed, 1e-6))
    ? [
        {
          id,
          f: (v) => [w].flat().some((x) => !near(x, goed, 1e-6) && near(v[i], x, 1e-6)),
          m,
        },
      ]
    : [];
// De stappen waarmee je de periode afleest.
const leesPeriode = (g) => {
  const L = g.toppen.length > 1 ? g.toppen : g.dalen;
  return [
    `De grafiek is het ${g.toppen.length > 1 ? 'hoogst' : 'laagst'} bij ${d(L[0])} en daarna weer bij ${duur(g, L[1])}.`,
    `periode = ${d(L[1])} - ${d(L[0])} = ${duur(g, g.periode)}`,
  ];
};
// Wat een leerling in de figuur ziet: de punten, de afstand tussen twee toppen of dalen, en de marges.
function gezien(fig) {
  const { lijnen, tx, ty } = leesGrafiek(fig),
    L = lijnen[0],
    bij = (k) =>
      L.filter(
        (p, i) =>
          i && i < L.length - 1 && k * (p[1] - L[i - 1][1]) > 0 && k * (p[1] - L[i + 1][1]) > 0,
      ).map((p) => p[0]),
    [a, b] = bij(1).length > 1 ? bij(1) : bij(-1);
  return { L, periode: b - a, tx: 2 * tx, ty: 2 * ty };
}

function s464periode() {
  const g = golf(),
    P = g.periode,
    fig = tekening(g);
  return {
    q: T(`${g.s.intro} In de figuur zie je de grafiek. Hoe lang duurt één {{periode|periode}}?`),
    fig,
    fields: [F('periode =', P, g.s.t)],
    traps: [
      ...fout(
        'halve-periode',
        0,
        P / 2,
        P,
        'Dit is een halve periode. Van een top naar een dal is de golf pas op de helft. Ga door tot de volgende top.',
      ),
      ...fout(
        'hokjes-geteld',
        0,
        2 * g.half,
        P,
        `Je hebt hokjes geteld. Eén hokje op de horizontale as is ${duur(g, g.ts)}.`,
      ),
      ...fout(
        'tijdstip-in-plaats-van-duur',
        0,
        [...g.toppen, ...g.dalen],
        P,
        'Dit is een tijdstip waarop de grafiek het hoogst of het laagst is. De periode is het verschil tussen twee van die tijdstippen.',
      ),
      ...fout(
        'meer-perioden',
        0,
        [2 * P, 3 * P],
        P,
        'Dit is meer dan één periode. Neem twee toppen die direct na elkaar komen.',
      ),
    ],
    hint: 'Zoek twee toppen direct na elkaar, of twee dalen. Hoeveel tijd zit ertussen?',
    steps: leesPeriode(g),
    v: () => {
      const z = gezien(fig);
      return near(z.periode, P, z.tx);
    },
  };
}

function s465stand() {
  const g = golf(),
    { hoog, laagst, midden, amplitude } = g,
    fig = tekening(g);
  return {
    q: T(
      `${g.s.intro} In de figuur zie je de grafiek. Bereken de {{evenwichtsstand|evenwichtsstand}} en de {{amplitude|amplitude}}.`,
    ),
    fig,
    fields: [
      F('evenwichtsstand =', midden, g.s.e),
      { ...F('amplitude =', amplitude, g.s.e), br: true },
    ],
    traps: [
      ...fout(
        'helft-van-hoogste',
        0,
        hoog / 2,
        midden,
        'Je hebt de helft van de hoogste stand genomen. Tel eerst de hoogste en de laagste stand op, en deel dan door 2.',
      ),
      ...fout(
        'amplitude-hele-verschil',
        1,
        hoog - laagst,
        amplitude,
        'Dit is het verschil tussen de hoogste en de laagste stand. De amplitude loopt van de evenwichtsstand tot de hoogste stand, en is dus de helft.',
      ),
      ...fout(
        'verschil-gehalveerd',
        0,
        amplitude,
        midden,
        'Dit is de amplitude. Voor de evenwichtsstand tel je de hoogste en de laagste stand op, en deel je door 2.',
      ),
      ...fout(
        'amplitude-is-hoogste',
        1,
        hoog,
        amplitude,
        'Dit is de hoogste stand. Trek daar de evenwichtsstand nog van af.',
      ),
      ...fout(
        'niet-gedeeld',
        0,
        hoog + laagst,
        midden,
        'Je hebt de hoogste en de laagste stand opgeteld. Deel nog door 2.',
      ),
    ],
    hint: 'Lees de hoogste en de laagste stand af. De evenwichtsstand ligt daar precies tussenin.',
    steps: [
      `De hoogste stand is ${d(hoog)} en de laagste stand is ${d(laagst)}.`,
      `evenwichtsstand = {${d(hoog)} + ${d(laagst)}/2} = ${d(midden)} ${g.s.e}`,
      `amplitude = ${d(hoog)} - ${d(midden)} = ${d(amplitude)} ${g.s.e}`,
    ],
    v: () => {
      const { L, ty } = gezien(fig),
        ys = L.map((p) => p[1]),
        verschil = Math.max(...ys) - Math.min(...ys);
      return near(amplitude, verschil / 2, ty) && near(midden, Math.min(...ys) + verschil / 2, ty);
    },
  };
}

// De grotere eenheid bij een eenheid van tijd, met hoeveel er in gaan.
const GROOT = {
  seconden: ['minuut', 'minuten', 60],
  minuten: ['uur', 'uur', 60],
  uur: ['dag', 'dagen', 24],
};
function s466verder() {
  // x is de plek in de eerste periode en k het aantal hele perioden erna.
  const { g, x, t, vorm } = until(
    () => {
      const g = golf(),
        x = ri(0, 2 * g.half - 1);
      return {
        g,
        x,
        t: schoon((x + 2 * g.half * ri(5, 20)) * g.ts),
        vorm: pick(g.s.t === 'minuten' ? ['gewoon', 'gemengd', 'klok'] : ['gewoon', 'gemengd']),
      };
    },
    ({ g, x, t, vorm }) => {
      const n = GROOT[g.s.t][2];
      return (
        g.op(x) !== null &&
        t <= 600 &&
        (vorm === 'gewoon' || (near(t, Math.round(t)) && t > n && t % n !== 0))
      );
    },
  );
  const { periode: P, s } = g,
    rest = schoon(x * g.ts),
    k = Math.round((t - rest) / P),
    goed = g.op(x),
    fig = tekening(g),
    [een, meer, n] = GROOT[s.t],
    m = Math.floor(t / n),
    los = t % n;
  let begin = '',
    vraagtijd = `na ${duur(g, t)}`;
  const om = [];
  if (vorm === 'gemengd') {
    vraagtijd = `na ${m} ${m === 1 ? een : meer} en ${duur(g, los)}`;
    om.push(
      `${m} ${m === 1 ? een : meer} en ${duur(g, los)} is ${m}*${n} + ${los} = ${duur(g, t)}.`,
    );
  }
  if (vorm === 'klok') {
    const start = ri(16, 24) / 2; // Tussen 8 uur en 12 uur, dus het eind is nog op dezelfde dag.
    begin = ` De grafiek begint om ${tijd(start)}.`;
    vraagtijd = `om ${tijd(start + t / 60)}`;
    om.push(`Van ${tijd(start)} tot ${tijd(start + t / 60)} is ${duur(g, t)}.`);
  }
  return {
    q: T(
      `${s.intro}${begin} De grafiek in de figuur blijft zich herhalen. ${s.vraag} ${vraagtijd}?`,
    ),
    fig,
    fields: [F('', goed, s.e)],
    traps: [
      ...fout(
        'halve-periode',
        0,
        schoon(g.hoog + g.laagst - goed),
        goed,
        `Je zit een halve periode verkeerd. Trek hele perioden af, van top tot top: ${duur(g, P)}.`,
      ),
      ...fout(
        'tijd-in-plaats-van-waarde',
        0,
        rest,
        goed,
        `Dit is de tijd die overblijft. Lees bij die tijd nog ${s.wat} af in de grafiek.`,
      ),
    ],
    hint: 'Lees de periode af. Trek er zo veel hele perioden af dat je een tijd krijgt die in de figuur staat.',
    steps: [
      ...om,
      ...leesPeriode(g),
      `${d(t)} : ${d(P)} ${ap(t / P)}, dus trek ${k} hele perioden af.`,
      `${d(t)} - ${k}*${d(P)} = ${d(rest)}`,
      `Bij ${duur(g, rest)} is ${s.wat} ${d(goed)} ${s.e}. ${vraagtijd[0].toUpperCase()}${vraagtijd.slice(1)} is dat ook zo.`,
    ],
    v: () => {
      // Zoek een plek in de figuur die een heel aantal afgelezen perioden vóór de gevraagde tijd ligt.
      const { L, ty, periode } = gezien(fig),
        afgelezen = Math.round(periode / g.ts) * g.ts;
      return L.some(([a, b]) => {
        const keer = (t - a) / afgelezen;
        return near(keer, Math.round(keer), 0.02) && near(b, goed, ty);
      });
    },
  };
}

function s467vaak() {
  const { g, per } = until(
    () => {
      const g = golf(SITUATIES.filter((s) => s.keer));
      return { g, per: g.s.t === 'seconden' ? pick(['minuut', 'minuut', 'uur']) : 'uur' };
    },
    ({ g, per }) => {
      const n = (g.s.t === 'seconden' && per === 'uur' ? 3600 : 60) / g.periode;
      return near(2 * n, Math.round(2 * n), 1e-9);
    },
  );
  const { periode: P, s } = g,
    sec = s.t === 'seconden',
    U = sec && per === 'uur' ? 3600 : 60,
    n = schoon(U / P),
    fig = tekening(g);
  return {
    q: T(
      `${s.intro} De grafiek in de figuur blijft zich herhalen. Hoe vaak ${s.keer} in een ${per}?`,
    ),
    fig,
    fields: [F('', n, `keer per ${per}`)],
    traps: [
      ...fout(
        'halve-periode',
        0,
        schoon((2 * U) / P),
        n,
        'Je hebt met een halve periode gerekend. Eén keer is van top tot top, niet van top tot dal.',
      ),
      ...(U === 3600
        ? fout(
            'seconden-in-een-uur',
            0,
            schoon(60 / P),
            n,
            'Dit is het aantal keer per minuut. In een uur zitten 60 minuten, dus 3600 seconden.',
          )
        : []),
      ...fout(
        'periode-als-aantal',
        0,
        P,
        n,
        `Dit is de periode: hoe lang één keer duurt. Bereken hoe vaak die in een ${per} past.`,
      ),
      ...fout(
        'keer-in-plaats-van-delen',
        0,
        schoon(U * P),
        n,
        `Je hebt keer gedaan. Hoe vaak de periode in een ${per} past, bereken je met delen.`,
      ),
    ],
    hint: `Lees eerst de periode af. Hoe vaak past die in een ${per}?`,
    steps: [
      ...leesPeriode(g),
      `Een ${per} is ${U === 3600 ? '60*60 = 3600' : 60} ${s.t}.`,
      `aantal per ${per} = {${U}/${d(P)}} = ${d(n)}`,
    ],
    v: () => {
      const z = gezien(fig);
      return near(n * z.periode, U, n * z.tx);
    },
  };
}

// Het voorbeeld in de uitleg: een periode van 6 seconden, tussen 20 en 60 cm.
const VOORBEELD = maak({
  s: {
    titel: 'Grijper van een robotarm',
    y: 'hoogte in cm',
    e: 'cm',
    t: 'seconden',
  },
  ts: 1,
  stap: 10,
  van: 0,
  half: 3,
  top: 2,
  laag: 2,
  D: 4,
});
const VB = `<div class="figbox">${tekening(VOORBEELD)}</div>`;

export default {
  slug: 'periodieke-verbanden',
  title: 'Periodieke verbanden',
  intro:
    'Bij een periodiek verband herhaalt de grafiek zich steeds, zoals bij iets dat op en neer blijft gaan. Hier lees je de periode af, bereken je de evenwichtsstand en de amplitude, en voorspel je een waarde ver buiten de figuur.',
  description:
    'Periodieke verbanden oefenen: periode aflezen, evenwichtsstand en amplitude berekenen. Havo 3, gratis met uitleg, hints en uitwerkingen.',
  videos: {},
  skills: [
    [464, 'De periode aflezen', s464periode],
    [465, 'De evenwichtsstand en de amplitude', s465stand],
    [466, 'Een waarde ver buiten de figuur', s466verder],
    [467, 'Hoe vaak per minuut of per uur', s467vaak],
  ],
  learn: [
    {
      t: 'De periode',
      p: [
        'Bij een {{=periodiek|periodiek verband}} herhaalt de grafiek zich steeds op dezelfde manier.',
        'De {{=periode|periode}} is de kortste tijd waarna de grafiek zich herhaalt. Die lees je af van een top tot de volgende top, of van een dal tot het volgende dal.',
      ],
      ex: {
        q: T('De grijper van een robotarm gaat steeds op en neer. Hoe lang duurt één periode?') + VB,
        steps: [
          'De grafiek is het hoogst bij 2 en daarna weer bij 8 seconden.',
          'periode = 8 - 2 = 6 seconden',
        ],
      },
      watch: 'Van een top naar een dal is maar een halve periode.',
    },
    {
      t: 'De evenwichtsstand en de amplitude',
      p: [
        'De {{=evenwichtsstand|evenwichtsstand}} ligt precies midden tussen de hoogste en de laagste stand.',
        'De {{=amplitude|amplitude}} is hoe ver de grafiek boven de evenwichtsstand uitkomt: de hoogste stand min de evenwichtsstand.',
      ],
      ex: {
        q: T('Bereken de evenwichtsstand en de amplitude van de grijper.') + VB,
        steps: [
          'De hoogste stand is 60 en de laagste stand is 20.',
          'evenwichtsstand = {60 + 20/2} = 40 cm',
          'amplitude = 60 - 40 = 20 cm',
        ],
      },
      watch:
        'De amplitude is niet het hele verschil tussen de hoogste en de laagste stand, maar de helft daarvan.',
    },
    {
      t: 'Een waarde ver buiten de figuur',
      p: [
        'Na elke hele periode is de grafiek weer even hoog. Daarom mag je van een tijd hele perioden aftrekken.',
        'Trek er zo veel af dat je een tijd krijgt die in de figuur staat. Lees daar de waarde af.',
      ],
      ex: {
        q: T('Hoe hoog is de grijper na 83 seconden?') + VB,
        steps: [
          'periode = 8 - 2 = 6 seconden',
          '83 : 6 ≈ 13,8, dus trek 13 hele perioden af.',
          '83 - 13*6 = 5',
          'Bij 5 seconden is de hoogte 20 cm. Na 83 seconden is dat ook zo.',
        ],
      },
      watch:
        'Staat de tijd er in minuten en seconden, of als tijdstip? Reken dan eerst om naar de eenheid van de horizontale as.',
    },
    {
      t: 'Hoe vaak per minuut of per uur',
      p: [
        'Weet je de periode, dan weet je ook hoe vaak iets in een minuut of in een uur gebeurt. Deel de hele tijd door de periode.',
        'Zorg dat beide tijden dezelfde eenheid hebben. Een minuut is 60 seconden en een uur is 3600 seconden.',
      ],
      ex: {
        q: T('Hoe vaak gaat de grijper in een minuut op en neer?') + VB,
        steps: [
          'periode = 8 - 2 = 6 seconden',
          'Een minuut is 60 seconden.',
          'aantal per minuut = {60/6} = 10',
        ],
      },
    },
  ],
};
