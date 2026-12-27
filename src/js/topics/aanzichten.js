// Onderwerp: Aanzichten (#456). Het vooraanzicht, het bovenaanzicht en het zijaanzicht van een bouwwerk van blokjes,
// hoogtegetallen, blokjes weghalen of erbij zetten, en werkelijke maten uit een aanzicht met een schaal.
// Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
//
// Zoals in de methode: vooraanzicht, bovenaanzicht en (rechter) zijaanzicht, hoogtegetallen in het bovenaanzicht, en
// werkelijke maat = maat in het aanzicht · n, met daarna het omrekenen. Meten hoeft niet: de maten staan in de figuur.
// Een bouwwerk is een lijst rijen h[rij][kolom], met rij 0 vooraan, zie blokfiguren.js.
import { ri, pick, coin, shuffle, until, near } from '../math.js';
import { and } from '../figures.js';
import { LENGTE, NAAM, g, tien, keer, som, lengteOm } from '../eenheden.js';
import { F, H, MC, TM, HM, PM, miss, trap } from './shared.js';
import { maatFig } from '../maatfiguren.js';
import { allesZichtbaar, bouwFig, kolommenFig, bovenFig, hoogteFig } from '../blokfiguren.js';

const rijen = (d, b, maak) =>
  Array.from({ length: d }, (_, y) => Array.from({ length: b }, (_, x) => maak(x, y)));
const kaart = (h, f) => h.map((r, y) => r.map((k, x) => f(k, x, y)));
const totaal = (h) => som(h.flat());
const lijst = (ks) => and(ks.map(String));
const gelijk = (p, q) => p.length === q.length && p.every((x, i) => x === q[i]);
const omgekeerd = (ks) => [...ks].reverse();
// De hoogte van elke kolom in het vooraanzicht en in het rechter zijaanzicht, van links naar rechts. Sta je rechts
// van het bouwwerk, dan is de voorkant links.
const vanVoren = (h) => h[0].map((_, x) => Math.max(...h.map((r) => r[x])));
const vanRechts = (h) => h.map((r) => Math.max(...r));
const opgebouwd = (h) => [...vanVoren(h), ...vanRechts(h)].every((k) => k > 0);

// Voor de controle v: alle blokjes apart, als [kolom, rij, laag], en wat je daarvan ziet als je recht van een kant
// kijkt. Dat rekent niet met de hoogste stapel, maar kijkt welke hokjes van het aanzicht bedekt zijn.
const blokjes = (h) =>
  h.flatMap((r, y) => r.flatMap((k, x) => Array.from({ length: k }, (_, z) => [x, y, z])));
const KIJK = {
  voor: ([x, , z]) => [x, z],
  zij: ([, y, z]) => [y, z],
  boven: ([x, y]) => [x, y],
};
const gezien = (bs, kant) => new Set(bs.map((p) => KIJK[kant](p).join()));
const zelfdeSet = (p, q) => p.size === q.size && [...p].every((x) => q.has(x));
const uitKolommen = (ks) =>
  new Set(ks.flatMap((k, x) => Array.from({ length: k }, (_, z) => `${x},${z}`)));
const evenveelTeZien = (h, k) =>
  Object.keys(KIJK).every((kant) => zelfdeSet(gezien(blokjes(h), kant), gezien(blokjes(k), kant)));

const NAAM_VAN = {
  voor: 'vooraanzicht',
  boven: 'bovenaanzicht',
  zij: 'rechter zijaanzicht',
};
const TERM = {
  voor: '{{aanzicht|vooraanzicht}}',
  boven: '{{bovenaanzicht|bovenaanzicht}}',
  zij: '{{zijaanzicht|rechter zijaanzicht}}',
};
const VOORKANT_LINKS =
  'Sta je rechts van het bouwwerk, dan zie je de voorkant links en de achterkant rechts.';

// --- 451 Welk aanzicht hoort erbij? ---

// Wat de leerling van een keuze ziet: de figuur zonder de beschrijving.
const tekening = (f) => f.replace(/ aria-label="[^"]*"/, '');

// De foute keuzes: [id van de valkuil, figuur, bericht].
function fouteKolommen(h, kant) {
  const goed = kant === 'voor' ? vanVoren(h) : vanRechts(h),
    ander = kant === 'voor' ? vanRechts(h) : vanVoren(h),
    fig = (ks) => kolommenFig(ks, 3, 3);
  return [
    [
      'gespiegeld',
      fig(omgekeerd(goed)),
      kant === 'voor'
        ? 'Zo ziet het bouwwerk er van achteren uit. Dan staat links wat van voren rechts staat.'
        : `Dat is het linker zijaanzicht. ${VOORKANT_LINKS}`,
    ],
    [
      'ander-aanzicht',
      fig(ander),
      `Dat is het ${NAAM_VAN[kant === 'voor' ? 'zij' : 'voor']}. Kijk goed van welke kant je het bouwwerk moet bekijken.`,
    ],
    [
      'alleen-dichtbij',
      fig(kant === 'voor' ? h[0] : h.map((r) => r[r.length - 1])),
      'Je hebt alleen de stapels bekeken die het dichtst bij je staan. Een hogere stapel daarachter steekt erbovenuit, dus die zie je ook.',
    ],
    ...goed.flatMap((k, i) =>
      [k - 1, k + 1]
        .filter((n) => n >= 1 && n <= 3)
        .map((n) => [
          'hoogte-verkeerd',
          fig(goed.map((m, j) => (j === i ? n : m))),
          'Eén kolom heeft niet de goede hoogte. Zoek per kolom de hoogste stapel en tel de blokjes daarvan.',
        ]),
    ),
  ];
}
function fouteVloeren(h) {
  const vloer = kaart(h, (k) => k > 0),
    fig = (v) => bovenFig(v, 3, 3),
    anders = (i, j) => fig(kaart(vloer, (v, x, y) => (x === i && y === j ? !v : v)));
  return [
    [
      'gespiegeld',
      fig(vloer.map(omgekeerd)),
      'Links en rechts zijn omgewisseld. Kijk naar de woorden voor en rechts bij het bouwwerk.',
    ],
    [
      'voor-en-achter-verwisseld',
      fig(omgekeerd(vloer)),
      'De voorkant en de achterkant zijn omgewisseld. In het bovenaanzicht is de voorkant onder.',
    ],
    [
      'ander-aanzicht',
      kolommenFig(vanVoren(h), 3, 3),
      'Dat is het vooraanzicht. Het bovenaanzicht zie je als je recht van boven kijkt.',
    ],
    ...h.flatMap((r, y) =>
      r.map((k, x) =>
        k
          ? [
              'stapel-vergeten',
              anders(x, y),
              'Er is een stapel vergeten. Ook een lage stapel zie je van boven als een vierkantje.',
            ]
          : [
              'lege-plek-vergeten',
              anders(x, y),
              'Er staat een vierkantje op een lege plek. Kijk goed waar je de vloer ziet.',
            ],
      ),
    ),
  ];
}
function s451kiezen() {
  const kant = pick(['voor', 'boven', 'zij']),
    d = pick([2, 3, 3]),
    h = until(
      () => rijen(d, 3, () => ri(0, 3)),
      (h) =>
        opgebouwd(h) &&
        allesZichtbaar(h) &&
        Math.max(...h.flat()) > 1 &&
        // Een bouwwerk van voren gelijk aan van achteren zou een valkuil minder geven.
        (kant === 'boven'
          ? h.flat().filter((k) => !k).length >= 2
          : !gelijk(vanVoren(h), omgekeerd(vanVoren(h))) &&
            !gelijk(vanRechts(h), omgekeerd(vanRechts(h)))),
    ),
    ks = kant === 'voor' ? vanVoren(h) : vanRechts(h),
    goed =
      kant === 'boven'
        ? bovenFig(
            kaart(h, (k) => k > 0),
            3,
            3,
          )
        : kolommenFig(ks, 3, 3),
    // Elke tekening één keer: twee fouten kunnen dezelfde vierkantjes geven, ook met een andere beschrijving. Eerst
    // de echte leerlingfouten, dan de figuren met één verschil. Van elke soort fout komt er zo hoogstens één, tenzij
    // er te weinig zijn.
    fout = (kant === 'boven' ? fouteVloeren(h) : fouteKolommen(h, kant)).filter(
      ([, f], i, alle) =>
        tekening(f) !== tekening(goed) &&
        alle.findIndex((a) => tekening(a[1]) === tekening(f)) === i,
    ),
    vast = fout.filter(([id]) => !/verkeerd|vergeten/.test(id)),
    klein = shuffle(fout.filter((f) => !vast.includes(f))),
    n = Math.min(2, vast.length),
    keuzes = [...shuffle(vast).slice(0, n), ...klein.slice(0, 3 - n)],
    waar = {
      voor: 'Kijk recht van voren. Achter een lage stapel kan een hogere stapel staan, en die zie je dan ook.',
      zij: `${VOORKANT_LINKS} Een hogere stapel steekt boven een lagere uit.`,
      boven:
        'Kijk recht van boven. Je ziet dan voor elke stapel één vierkantje, hoe hoog de stapel ook is.',
    };
  return {
    q: TM(
      `Je ziet een bouwwerk van gelijke blokjes. Er zweven geen blokjes. Welke tekening is het ${TERM[kant]}?${kant === 'boven' ? ' In de tekeningen is de voorkant onder.' : ''}`,
    ),
    fig: bouwFig(h),
    mc: MC([goed, ...keuzes.map((k) => k[1])], 0),
    hint: waar[kant],
    steps:
      kant === 'boven'
        ? [
            'Elke stapel is van boven één vierkantje. Waar je de vloer ziet, blijft het hokje leeg.',
            ...h
              .map(
                (r, y) =>
                  `${y === 0 ? 'Voorste rij (onder)' : y === d - 1 ? 'Achterste rij (boven)' : 'Middelste rij'}: ${and(r.map((k) => (k ? 'stapel' : 'leeg')))}.`,
              )
              .reverse(),
          ]
        : [
            'Zet eerst de hoogte van elke stapel in het bovenaanzicht:',
            H(hoogteFig(h)),
            kant === 'voor'
              ? 'Kijk van voren en ga de kolommen langs van links naar rechts. De hoogste stapel in een kolom bepaalt hoe hoog het aanzicht daar is.'
              : `${VOORKANT_LINKS} Ga dus de rijen langs van voor naar achter. De hoogste stapel in een rij bepaalt hoe hoog het aanzicht daar is.`,
            `De hoogtes in het ${NAAM_VAN[kant]} zijn van links naar rechts ${lijst(ks)}.`,
          ],
    traps: [...new Set(keuzes.map((k) => k[0]))].map((id) => {
      const van = keuzes.filter((k) => k[0] === id);
      return { id, f: (v) => van.some((k) => k[1] === v[0]), m: van[0][2] };
    }),
    // Kijk per blokje welk hokje van het aanzicht het bedekt, en vergelijk dat met de goede tekening: die heeft
    // evenveel gekleurde hokjes.
    v: () => {
      const bedekt = gezien(blokjes(h), kant);
      return (
        (goed.match(/class="sf"/g) || []).length === bedekt.size &&
        (kant === 'boven' || zelfdeSet(bedekt, uitKolommen(ks))) &&
        keuzes.length === 3 &&
        // Geen twee van de vier tekeningen zien er hetzelfde uit.
        new Set([goed, ...keuzes.map((k) => k[1])].map(tekening)).size === 4
      );
    },
  };
}

// --- 452 Hoogtegetallen gebruiken ---

// Een valkuil als alle velden vanaf 0 samen een foute rij hoogtes geven.
const rijTrap = (id, m, fouten, goed) => {
  const ws = fouten.filter((w) => w.length === goed.length && !gelijk(w, goed));
  return ws.length ? { id, m, f: (v) => ws.some((w) => w.every((x, i) => v[i] === x)) } : null;
};
const TEL_OP = 'Tel alle hoogtegetallen op: elk getal is het aantal blokjes van één stapel.';

function kolomHoogtes(h) {
  const kant = pick(['voor', 'zij']),
    ks = kant === 'voor' ? vanVoren(h) : vanRechts(h),
    ander = kant === 'voor' ? vanRechts(h) : vanVoren(h),
    // De stapels die in kolom i van het aanzicht achter elkaar staan.
    achter = kant === 'voor' ? h[0].map((_, x) => h.map((r) => r[x])) : h,
    n = ks.length,
    N = totaal(h);
  return {
    q: TM(
      `Je ziet het {{bovenaanzicht|bovenaanzicht}} van een bouwwerk van blokjes, met {{hoogtegetal|hoogtegetallen}}. Hoe hoog is elke kolom in het ${TERM[kant]}, van links naar rechts? En hoeveel blokjes zitten er in het bouwwerk?`,
    ),
    fig: hoogteFig(h),
    fields: [
      ...ks.map((k, i) => ({
        ...F(`kolom ${i + 1}:`, k),
        label: `Hoogte van kolom ${i + 1} in het ${NAAM_VAN[kant]}`,
      })),
      { ...F('Samen zijn het', N, 'blokjes'), br: true },
    ],
    hint:
      kant === 'voor'
        ? 'Kijk van voren. In elke kolom zie je alleen de hoogste stapel boven de rest uitkomen.'
        : `${VOORKANT_LINKS} In elke rij zie je de hoogste stapel boven de rest uitkomen.`,
    steps: [
      kant === 'voor'
        ? 'Kolom 1 is links. De hoogste stapel in een kolom bepaalt de hoogte in het vooraanzicht.'
        : `${VOORKANT_LINKS} Kolom 1 is dus de voorste rij. De hoogste stapel in een rij bepaalt de hoogte in het zijaanzicht.`,
      ...achter.map((a, i) => {
        const hoogtes = a.filter(Boolean);
        return hoogtes.length > 1
          ? `Kolom ${i + 1}: het grootste getal van ${lijst(hoogtes)} is ${ks[i]}.`
          : `Kolom ${i + 1}: er staat één stapel, met hoogte ${ks[i]}.`;
      }),
      `Aantal blokjes: ${h.flat().filter(Boolean).join(' + ')} = ${N}.`,
    ],
    traps: [
      rijTrap(
        'hoogtes-opgeteld',
        'Stapels die achter elkaar staan, tel je niet op. Je ziet alleen hoe hoog de hoogste stapel is.',
        [achter.map(som)],
        ks,
      ),
      rijTrap(
        'gespiegeld',
        kant === 'voor'
          ? 'Je hebt de kolommen van rechts naar links gegeven. Begin links.'
          : `Je bent aan de verkeerde kant begonnen. ${VOORKANT_LINKS}`,
        [omgekeerd(ks)],
        ks,
      ),
      rijTrap(
        'ander-aanzicht',
        `Dat zijn de hoogtes in het ${NAAM_VAN[kant === 'voor' ? 'zij' : 'voor']}. Kijk goed van welke kant je het bouwwerk moet bekijken.`,
        [ander, omgekeerd(ander)].filter((w) => !gelijk(w, omgekeerd(ks))),
        ks,
      ),
      rijTrap(
        'alleen-dichtbij',
        'Je hebt alleen de stapels bekeken die het dichtst bij je staan. Een hogere stapel daarachter zie je ook.',
        [achter.map((a) => (kant === 'voor' ? a[0] : a[a.length - 1]))].filter(
          (w) => !gelijk(w, omgekeerd(ks)) && !gelijk(w, ander) && !gelijk(w, omgekeerd(ander)),
        ),
        ks,
      ),
      trap(
        'aanzicht-geteld',
        `Je hebt de blokjes geteld die je in het aanzicht ziet. Daarachter staan er nog meer. ${TEL_OP}`,
        miss(n, [som(ks)], N, 0),
      ),
      trap(
        'stapels-geteld',
        `Je hebt de stapels geteld, en niet de blokjes. ${TEL_OP}`,
        miss(n, [h.flat().filter(Boolean).length], N, 0),
      ),
    ].filter(Boolean),
    v: () => {
      const bs = blokjes(h);
      return bs.length === N && zelfdeSet(gezien(bs, kant), uitKolommen(ks));
    },
  };
}
function vierkantjesTellen(h) {
  const [A, B, N] = [som(vanVoren(h)), som(vanRechts(h)), totaal(h)],
    plus = (ks) => `${ks.join(' + ')} = ${som(ks)}`;
  return {
    q: TM(
      `Je ziet het {{bovenaanzicht|bovenaanzicht}} van een bouwwerk van blokjes, met {{hoogtegetal|hoogtegetallen}}. Elk blokje dat je in een aanzicht ziet, is daar een vierkantje. Uit hoeveel vierkantjes bestaat het ${TERM.voor}? En het ${TERM.zij}? Hoeveel blokjes zitten er in het bouwwerk?`,
    ),
    fig: hoogteFig(h),
    fields: [
      F('Vooraanzicht:', A, 'vierkantjes'),
      { ...F('Rechter zijaanzicht:', B, 'vierkantjes'), br: true },
      { ...F('Samen zijn het', N, 'blokjes'), br: true },
    ],
    hint: 'Zoek eerst voor elke kolom van het aanzicht de hoogste stapel. Tel daarna die hoogtes op.',
    steps: [
      `Vooraanzicht: de hoogste stapels zijn van links naar rechts ${lijst(vanVoren(h))}. Dat zijn ${plus(vanVoren(h))} vierkantjes.`,
      `Rechter zijaanzicht: de hoogste stapels zijn van voor naar achter ${lijst(vanRechts(h))}. Dat zijn ${plus(vanRechts(h))} vierkantjes.`,
      `Aantal blokjes: ${h.flat().filter(Boolean).join(' + ')} = ${N}.`,
    ],
    traps: [
      trap(
        'aanzichten-verwisseld',
        'Kijk of je het vooraanzicht en het zijaanzicht niet hebt verwisseld.',
        A !== B && ((v) => v[0] === B && v[1] === A),
      ),
      trap(
        'hoogtes-opgeteld',
        'Dat zijn alle blokjes. In een aanzicht zie je van stapels die achter elkaar staan alleen de hoogste.',
        miss(0, [N], A, 0),
        miss(1, [N], B, 0),
      ),
      trap(
        'alleen-dichtbij',
        'Je hebt alleen de stapels geteld die het dichtst bij je staan. Een hogere stapel daarachter zie je ook.',
        miss(0, [som(h[0])], A, 0),
        miss(1, [som(h.map((r) => r[r.length - 1]))], B, 0),
      ),
      trap(
        'stapels-geteld',
        `Je hebt de stapels geteld, en niet de blokjes. ${TEL_OP}`,
        miss(2, [h.flat().filter(Boolean).length], N, 0),
      ),
    ].filter(Boolean),
    v: () => {
      const bs = blokjes(h);
      return bs.length === N && gezien(bs, 'voor').size === A && gezien(bs, 'zij').size === B;
    },
  };
}
function s452hoogtegetallen() {
  const maak = pick([kolomHoogtes, vierkantjesTellen]),
    [d, b] = pick([
      [2, 3],
      [3, 3],
      [3, 3],
      [2, 4],
      [3, 4],
    ]),
    top = pick([3, 4, 5]),
    h = until(
      () => rijen(d, b, () => ri(0, top)),
      // Genoeg stapels, en niet elke hoogste stapel vooraan: dan is er wat te kijken.
      (h) =>
        opgebouwd(h) &&
        h.flat().filter((k) => !k).length <= 3 &&
        !gelijk(vanVoren(h), h[0]) &&
        !gelijk(vanRechts(h), omgekeerd(vanRechts(h))) &&
        !gelijk(vanVoren(h), omgekeerd(vanVoren(h))),
    );
  return maak(h);
}

// --- 453 Blokjes weghalen of erbij zetten ---

// Het kleinste bouwwerk met dezelfde drie aanzichten. Elke stapel houdt 1 blokje, en elke kolom van het vooraanzicht
// en het zijaanzicht houdt één stapel met de goede hoogte. Een stapel die in allebei de hoogste is, telt voor twee.
// paren zijn die stapels: zo veel mogelijk, en elke kolom hoogstens één keer.
function kleinste(h) {
  const [vs, zs] = [vanVoren(h), vanRechts(h)],
    kan = h.flatMap((r, y) =>
      r.flatMap((k, x) => (k > 1 && k === vs[x] && k === zs[y] ? [[x, y]] : [])),
    ),
    waarde = (ps) => som(ps.map(([x, y]) => h[y][x] - 1)),
    beste = (over) => {
      if (!over.length) return [];
      const [p, ...rest] = over,
        met = [p, ...beste(rest.filter((q) => q[0] !== p[0] && q[1] !== p[1]))],
        zonder = beste(rest);
      return waarde(met) >= waarde(zonder) ? met : zonder;
    },
    paren = beste(kan),
    vol = paren.map((p) => p.join());
  vs.forEach((k, x) => {
    if (k > 1 && !paren.some((p) => p[0] === x)) vol.push(`${x},${h.findIndex((r) => r[x] === k)}`);
  });
  zs.forEach((k, y) => {
    if (k > 1 && !paren.some((p) => p[1] === y)) vol.push(`${h[y].indexOf(k)},${y}`);
  });
  return { klein: kaart(h, (k, x, y) => (vol.includes(`${x},${y}`) ? k : Math.min(k, 1))), paren };
}
// Het grootste bouwwerk met dezelfde drie aanzichten: elke stapel wordt zo hoog als allebei de aanzichten toestaan.
const grootste = (h) => kaart(h, (k, x, y) => (k ? Math.min(vanVoren(h)[x], vanRechts(h)[y]) : 0));

const ZELFDE = `Het ${TERM.voor}, het ${TERM.boven} en het ${TERM.zij} moeten alle drie hetzelfde blijven.`;
const HOOGTES = (h) => [
  `Het vooraanzicht heeft de hoogtes ${lijst(vanVoren(h))}, van links naar rechts.`,
  `Het rechter zijaanzicht heeft de hoogtes ${lijst(vanRechts(h))}, van voor naar achter.`,
];
function weghalen() {
  const h = until(
      () => rijen(pick([2, 3, 3]), 3, () => ri(0, 3)),
      (h) =>
        opgebouwd(h) &&
        h.flat().filter((k) => !k).length <= 3 &&
        Math.max(...h.flat()) === 3 &&
        totaal(h) - totaal(kleinste(h).klein) >= 2,
    ),
    { klein, paren } = kleinste(h),
    [N, m] = [totaal(h), totaal(klein)],
    weg = N - m,
    stapels = h.flat().filter(Boolean).length,
    [vs, zs] = [vanVoren(h), vanRechts(h)],
    min1 = (ks) => som(ks.map((k) => k - 1));
  return {
    q: TM(
      `Je ziet het {{bovenaanzicht|bovenaanzicht}} van een bouwwerk van blokjes, met {{hoogtegetal|hoogtegetallen}}. Je haalt blokjes weg, steeds van boven van een stapel. ${ZELFDE} Hoeveel blokjes zitten er nu in het bouwwerk? En hoeveel blokjes kun je hoogstens weghalen?`,
    ),
    fig: hoogteFig(h),
    fields: [
      F('Nu zijn het', N, 'blokjes'),
      { ...F('Je kunt er hoogstens', weg, 'weghalen'), br: true },
    ],
    hint: 'Blijft het bovenaanzicht hetzelfde, dan moet er op elke plek minstens 1 blokje blijven. Zoek daarna welke stapels hun hoogte moeten houden voor het vooraanzicht en het zijaanzicht.',
    steps: [
      `Nu zijn het ${h.flat().filter(Boolean).join(' + ')} = ${N} blokjes.`,
      ...HOOGTES(h),
      'Voor het bovenaanzicht blijft er van elke stapel minstens 1 blokje staan.',
      `Voor elke kolom van de andere twee aanzichten moet één stapel zijn hoogte houden.${paren.length ? ' Een stapel die in allebei de aanzichten de hoogste is, kun je twee keer gebruiken.' : ''} Bijvoorbeeld zo:`,
      H(
        hoogteFig(klein, { label: 'Zo weinig mogelijk blokjes. Bovenaanzicht met hoogtegetallen' }),
      ),
      `Er blijven minstens ${klein.flat().filter(Boolean).join(' + ')} = ${m} blokjes over.`,
      `Je kunt hoogstens ${N} - ${m} = ${weg} blokjes weghalen.`,
    ],
    traps: [
      trap(
        'aantal-over',
        `Dat is het aantal blokjes dat overblijft. De vraag is hoeveel je er weghaalt.`,
        miss(1, [m], weg, 0),
      ),
      trap(
        'een-aanzicht-vergeten',
        'Dan verandert een van de zijkanten. Kijk of het vooraanzicht én het rechter zijaanzicht hetzelfde blijven.',
        miss(1, [N - stapels - min1(vs), N - stapels - min1(zs), N - stapels], weg, 0),
      ),
      trap(
        'stapel-dubbel-gerekend',
        'Een stapel kan in het vooraanzicht en in het zijaanzicht tegelijk de hoogste zijn. Zo heb je minder hoge stapels nodig.',
        miss(1, [N - stapels - min1(vs) - min1(zs)], weg, 0),
      ),
      trap(
        'stapels-geteld',
        `Je hebt de stapels geteld, en niet de blokjes. ${TEL_OP}`,
        miss(0, [stapels], N, 0),
      ),
    ].filter(Boolean),
    // Probeer alle bouwwerken waarin elke stapel zijn hoogte houdt of 1 blokje wordt, en kijk per blokje of de drie
    // aanzichten gelijk blijven. Een hoogte ertussen helpt nooit: zo'n stapel is in geen aanzicht nodig.
    v: () => {
      const plek = h.flatMap((r, y) => r.flatMap((k, x) => (k > 1 ? [`${x},${y}`] : [])));
      let minst = Infinity;
      for (let i = 0; i < 2 ** plek.length; i++) {
        const k = kaart(h, (n, x, y) => {
          const j = plek.indexOf(`${x},${y}`);
          return j >= 0 && (i >> j) & 1 ? 1 : n;
        });
        if (totaal(k) < minst && evenveelTeZien(h, k)) minst = totaal(k);
      }
      return N - minst === weg && blokjes(h).length === N;
    },
  };
}
function erbij() {
  const h = until(
      () => rijen(pick([2, 3, 3]), 3, () => ri(0, 4)),
      (h) => {
        const n = h.flat().filter((k) => !k).length;
        return opgebouwd(h) && n >= 1 && n <= 3 && totaal(grootste(h)) - totaal(h) >= 2;
      },
    ),
    groot = grootste(h),
    [N, m] = [totaal(h), totaal(groot)],
    bij = m - N,
    [vs, zs] = [vanVoren(h), vanRechts(h)],
    // Hoeveel erbij als je de hoogte van elke stapel zo kiest.
    als = (f) => totaal(kaart(h, f)) - N;
  return {
    q: TM(
      `Je ziet het {{bovenaanzicht|bovenaanzicht}} van een bouwwerk van blokjes, met {{hoogtegetal|hoogtegetallen}}. Je zet er blokjes bij. ${ZELFDE} Hoeveel blokjes zitten er nu in het bouwwerk? En hoeveel blokjes kun je er hoogstens bij zetten?`,
    ),
    fig: hoogteFig(h),
    fields: [
      F('Nu zijn het', N, 'blokjes'),
      { ...F('Je kunt er hoogstens', bij, 'bij zetten'), br: true },
    ],
    hint: 'Blijft het bovenaanzicht hetzelfde, dan blijft een lege plek leeg. Kijk per stapel hoe hoog hij mag worden, van voren en van rechts.',
    steps: [
      `Nu zijn het ${h.flat().filter(Boolean).join(' + ')} = ${N} blokjes.`,
      ...HOOGTES(h),
      'Voor het bovenaanzicht blijft een lege plek leeg.',
      'Een stapel mag niet boven het vooraanzicht en niet boven het zijaanzicht uitkomen. Hij mag dus zo hoog worden als de kleinste van die twee hoogtes:',
      H(hoogteFig(groot, { label: 'Zo veel mogelijk blokjes. Bovenaanzicht met hoogtegetallen' })),
      `Dat zijn ${groot.flat().filter(Boolean).join(' + ')} = ${m} blokjes.`,
      `Je kunt er hoogstens ${m} - ${N} = ${bij} blokjes bij zetten.`,
    ],
    traps: [
      trap(
        'aantal-samen',
        'Dat is het aantal blokjes dat er dan samen staat. De vraag is hoeveel je er bij zet.',
        miss(1, [m], bij, 0),
      ),
      trap(
        'lege-plek-gevuld',
        'Je hebt ook blokjes op een lege plek gezet. Dan verandert het bovenaanzicht.',
        miss(1, [als((k, x, y) => Math.min(vs[x], zs[y]))], bij, 0),
      ),
      trap(
        'een-aanzicht-vergeten',
        'Dan verandert een van de zijkanten. Kijk of het vooraanzicht én het rechter zijaanzicht hetzelfde blijven.',
        miss(
          1,
          [
            als((k, x) => (k ? vs[x] : 0)),
            als((k, x, y) => (k ? zs[y] : 0)),
            als((k) => (k ? Math.max(...vs) : 0)),
          ],
          bij,
          0,
        ),
      ),
      trap(
        'stapels-geteld',
        `Je hebt de stapels geteld, en niet de blokjes. ${TEL_OP}`,
        miss(0, [h.flat().filter(Boolean).length], N, 0),
      ),
    ].filter(Boolean),
    // Probeer per stapel elke hoogte tot 9 en kijk per blokje of de drie aanzichten gelijk blijven. Alle stapels samen
    // op hun grootste hoogte moet ook kunnen.
    v: () => {
      const hoger = kaart(h, (k, i, j) =>
        Math.max(
          ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(
            (n) =>
              n >= k &&
              evenveelTeZien(
                h,
                kaart(h, (a, x, y) => (x === i && y === j ? n : a)),
              ),
          ),
        ),
      );
      return (
        evenveelTeZien(h, hoger) &&
        blokjes(hoger).length - blokjes(h).length === bij &&
        blokjes(h).length === N
      );
    },
  };
}
const s453veranderen = () => (coin() ? weghalen() : erbij());

// --- 454 Werkelijke maten uit een aanzicht ---

const [M, DM, CM, MM] = [3, 4, 5, 6];
// Voor de controle v: hoeveel millimeter een eenheid is.
const IN_MM = { [M]: 1000, [DM]: 100, [CM]: 10, [MM]: 1 };
// Dingen met één schuin vlak, dat van voor naar achter oploopt. muur is de hoogte van de voorkant in de tekening, in
// millimeter, en ns zijn de schalen waarbij het ding een gewone grootte heeft. Met 1 : 10 zou het antwoord soms
// hetzelfde getal zijn als in de tekening.
const DINGEN = [
  { een: 'een springschans voor steppen', ding: 'de schans', schuin: 'de schuine plank', muur: null, ns: [16, 18, 24, 32], klein: false },
  { een: 'een standaard met een zonnepaneel', ding: 'de standaard', schuin: 'het zonnepaneel', muur: null, ns: [24, 35, 45], klein: false },
  { een: 'een kweekbak met een schuine glasplaat', ding: 'de kweekbak', schuin: 'de glasplaat', muur: [12, 20], ns: [18, 22, 24], klein: false },
  { een: 'een schuilhok voor egels', ding: 'het schuilhok', schuin: 'het schuine dak', muur: [12, 20], ns: [14, 16], klein: true },
  { een: 'een klimblok in een sporthal', ding: 'het klimblok', schuin: 'de schuine klimwand', muur: [18, 25], ns: [35, 45], klein: false },
]; // prettier-ignore
// Het schuine vlak van opzij, in millimeter: [diep, omhoog, schuin]. Dat zijn rechthoekige driehoeken met hele zijden,
// zodat de maten in de tekening precies kloppen.
const SCHUIN = [
  [20, 15, 25],
  [24, 18, 30],
  [28, 21, 35],
  [32, 24, 40],
  [36, 27, 45],
  [40, 30, 50],
  [24, 10, 26],
  [36, 15, 39],
  [48, 20, 52],
  [30, 16, 34],
  [45, 24, 51],
  [35, 12, 37],
];
// De drie aanzichten: het vooraanzicht linksboven, het zijaanzicht ernaast en het bovenaanzicht eronder. Alle maten in
// millimeter; toon maakt er de tekst bij de maat van.
function aanzichtenFig({ breed, diep, omhoog, schuin, muur, toon, eenheid, w = 230 }) {
  const top = muur + omhoog,
    gat = 14,
    x = breed + gat,
    y = -gat - diep,
    zij = [[x, 0], [x + diep, 0], [x + diep, top], ...(muur ? [[x, muur]] : [])], // prettier-ignore
    maat = (van, tot, l, naar) => ({ van, tot, t: toon(l), naar }),
    desc = [
      `Drie aanzichten, met de maten in ${eenheid}.`,
      `Vooraanzicht: een rechthoek met breedte ${toon(breed)}.`,
      muur
        ? `De voorkant is ${toon(muur)} hoog. Daarboven zie je het schuine vlak als een strook met hoogte ${toon(omhoog)}.`
        : `Je ziet het schuine vlak als een rechthoek met hoogte ${toon(omhoog)}.`,
      `Zijaanzicht: de onderkant is ${toon(diep)} en de schuine lijn is ${toon(schuin)}.`,
      `Bovenaanzicht: een rechthoek met breedte ${toon(breed)}, en van voor naar achter ${toon(diep)}.`,
    ].join(' ');
  return maatFig({
    vlakken: [
      { p: [[0, 0], [breed, 0], [breed, top], [0, top]] },
      { p: zij },
      { p: [[0, y], [breed, y], [breed, -gat], [0, -gat]] },
    ], // prettier-ignore
    lijnen: muur ? [[[0, muur], [breed, muur]]] : [], // prettier-ignore
    namen: [
      { at: [breed / 2, muur ? muur / 2 : top / 2], t: 'voor' },
      { at: [x + diep * (muur ? 0.5 : 0.72), muur ? muur / 2 : omhoog * 0.28], t: 'zij' },
      { at: [breed / 2, y + diep / 2], t: 'boven' },
    ],
    maten: [
      maat([0, 0], [breed, 0], breed, [0, -1]),
      ...(muur ? [maat([0, 0], [0, muur], muur, [-1, 0])] : []),
      maat([0, muur], [0, top], omhoog, [-1, 0]),
      maat([x, 0], [x + diep, 0], diep, [0, -1]),
      maat([x, muur], [x + diep, top], schuin, [-1, 1]),
      maat([0, y], [0, -gat], diep, [-1, 0]),
      maat([0, y], [breed, y], breed, [0, -1]),
    ],
    desc,
    w,
    maxH: 250,
  });
}
function s454werkelijk() {
  const o = pick(DINGEN),
    n = pick(o.ns),
    // Bij een plat vlak zonder muur past de naam niet in het zijaanzicht.
    [diep, omhoog, schuin] = pick(SCHUIN.filter(([b, k]) => o.muur || 2 * k >= b)),
    muur = o.muur ? ri(...o.muur) : 0,
    breed = until(
      () => ri(25, 45),
      (b) => ![diep, omhoog, schuin].includes(b),
    ),
    // Van eenheid i in de tekening naar eenheid j in werkelijkheid.
    [i, j] = pick(
      o.klein
        ? [
            [CM, DM],
            [MM, CM],
            [MM, DM],
          ]
        : [
            [CM, M],
            [MM, M],
            [CM, DM],
          ],
    ),
    inTekening = (mm) => tien(mm, i - MM),
    echt = (mm) => tien(keer(inTekening(mm), n), j - i),
    vraag = pick(['breed', 'diep']),
    een = vraag === 'breed' ? breed : diep,
    maten = [een, schuin],
    goed = maten.map(echt),
    eenheid = LENGTE[i],
    los = (f, k) => miss(k, f(maten[k]), goed[k], 1e-6),
    beide = (f) => [los(f, 0), los(f, 1)],
    regel = (naam, mm) => [
      `${naam}: ${g(inTekening(mm))} * ${n} = ${g(keer(inTekening(mm), n))} ${eenheid}`,
      lengteOm(keer(inTekening(mm), n), i, j),
    ];
  return {
    q: TM(
      `Je ziet het {{aanzicht|vooraanzicht}}, het {{zijaanzicht|zijaanzicht}} en het {{bovenaanzicht|bovenaanzicht}} van ${o.een}. De maten in de tekening zijn in ${eenheid}. De {{schaal-model|schaal}} is 1 : ${n}. Hoe ${vraag} is ${o.ding} in werkelijkheid${vraag === 'diep' ? ', van voor naar achter' : ''}? En hoe lang is ${o.schuin} van onder naar boven? Geef je antwoorden in ${LENGTE[j]}.`,
    ),
    fig: aanzichtenFig({
      breed,
      diep,
      omhoog,
      schuin,
      muur,
      eenheid: NAAM[i],
      toon: (mm) => g(inTekening(mm)),
    }),
    fields: [
      { ...F(vraag === 'breed' ? 'Breedte:' : 'Diepte:', goed[0], LENGTE[j]) },
      { ...F(`Lengte van ${o.schuin}:`, goed[1], LENGTE[j]), br: true },
    ],
    hint: `Een schuin vlak heeft niet in elk aanzicht zijn ware lengte. Zoek eerst het aanzicht waarin je recht tegen de schuine lijn aankijkt. Schaal 1 : ${n} betekent dat alles in werkelijkheid ${n} keer zo groot is.`,
    steps: [
      ...regel(vraag === 'breed' ? 'breedte' : 'diepte', een).map(HM),
      HM(
        `Alleen in het zijaanzicht zie je de ware lengte van ${o.schuin}: ${g(inTekening(schuin))} ${eenheid}. Van voren en van boven lijkt die korter.`,
      ),
      ...regel('schuine lengte', schuin).map(HM),
    ],
    traps: [
      trap(
        'geen-ware-lengte',
        `In dat aanzicht zie je ${o.schuin} niet in de ware lengte, omdat je er schuin tegenaan kijkt. Zoek het aanzicht waarin je de schuine lijn ziet.`,
        miss(1, [echt(omhoog), echt(diep)], goed[1], 1e-6),
      ),
      trap(
        'verkeerde-maat',
        vraag === 'breed'
          ? `Dat is niet de breedte. De breedte zie je in het vooraanzicht van links naar rechts.`
          : `Dat is niet de diepte. De diepte zie je in het bovenaanzicht van voor naar achter.`,
        miss(0, [echt(vraag === 'breed' ? diep : breed), echt(schuin)], goed[0], 1e-6),
      ),
      trap(
        'niet-omgerekend',
        `Je antwoord is in ${NAAM[i]}. Reken nog om naar ${NAAM[j]}.`,
        ...beide((mm) => [keer(inTekening(mm), n)]),
      ),
      trap(
        'schaal-vergeten',
        `Je hebt alleen de eenheid omgerekend. In werkelijkheid is alles ook ${n} keer zo groot als in de tekening.`,
        ...beide((mm) => [tien(inTekening(mm), j - i), inTekening(mm)]),
      ),
      trap(
        'gedeeld-door-schaal',
        `Je hebt gedeeld door ${n}. In werkelijkheid is het groter dan in de tekening, dus je vermenigvuldigt met ${n}.`,
        ...beide((mm) => [inTekening(mm) / n, tien(inTekening(mm) / n, j - i)]),
      ),
      trap(
        'verkeerd-omgerekend',
        `Het omrekenen van ${NAAM[i]} naar ${NAAM[j]} gaat niet goed. Kijk nog eens hoeveel ${NAAM[i]} er in 1 ${NAAM[j]} gaat.`,
        ...beide((mm) => [-2, -1, 1, 2].map((e) => tien(echt(mm), e))),
      ),
    ].filter(Boolean),
    // Reken alles in millimeter, en vind de schuine lijn met de stelling van Pythagoras uit de andere twee aanzichten.
    v: () => {
      const terug = goed.map((x) => (x * IN_MM[j]) / n);
      return near(terug[0], een, 1e-6) && near(terug[1], Math.hypot(diep, omhoog), 1e-6);
    },
  };
}

// --- Uitleg ---

// Het bouwwerk van de eerste twee voorbeelden. Elke stapel en elke lege plek is te zien (allesZichtbaar).
const VOORBEELD = [
  [1, 0, 1],
  [3, 2, 0],
];
const HOK = { breed: 30, diep: 24, omhoog: 10, schuin: 26, muur: 15 };

export { VOORBEELD };
export default {
  slug: 'aanzichten',
  title: 'Aanzichten',
  intro:
    'Een aanzicht is wat je ziet als je recht van één kant kijkt: van voren, van opzij of van boven. Hier zoek je het goede aanzicht bij een bouwwerk van blokjes en gebruik je hoogtegetallen. Ook bereken je werkelijke maten uit een aanzicht met een schaal.',
  description:
    'Aanzichten oefenen: vooraanzicht, bovenaanzicht en zijaanzicht van blokjes, hoogtegetallen en rekenen met schaal. Havo/vwo 1, gratis met uitleg.',
  videos: {},
  skills: [
    [451, 'Het goede aanzicht kiezen', s451kiezen],
    [452, 'Hoogtegetallen gebruiken', s452hoogtegetallen],
    [453, 'Blokjes weghalen of erbij zetten', s453veranderen],
    [454, 'Werkelijke maten uit een aanzicht', s454werkelijk],
  ],
  learn: [
    {
      t: 'Vooraanzicht, bovenaanzicht en zijaanzicht',
      p: [
        PM(
          'Een {{=aanzicht|aanzicht}} is een tekening van wat je ziet als je recht van één kant kijkt. Van voren is dat het vooraanzicht, van boven het {{=bovenaanzicht|bovenaanzicht}} en van opzij het {{=zijaanzicht|zijaanzicht}}.',
        ),
        'Staan er stapels achter elkaar, dan zie je alleen hoe hoog de hoogste is.',
        `Bij het rechter zijaanzicht sta je rechts. ${VOORKANT_LINKS}`,
      ],
      ex: {
        q: `${TM('Hoe hoog zijn de kolommen in het vooraanzicht?')}${bouwFig(VOORBEELD, { u: 26 })}`,
        steps: [
          'Links staat een stapel van 1 met daarachter een stapel van 3. Je ziet hoogte 3.',
          'In het midden staat alleen achteraan een stapel, van 2. Je ziet hoogte 2.',
          'Rechts staat alleen vooraan een stapel, van 1. Je ziet hoogte 1.',
          H(kolommenFig(vanVoren(VOORBEELD), 3, 3)),
        ],
      },
      watch: 'Kijk niet alleen naar de voorste stapels. Een hogere stapel daarachter zie je ook.',
    },
    {
      t: 'Hoogtegetallen',
      p: [
        PM(
          'In het bovenaanzicht zie je niet hoe hoog een stapel is. Daarom zet je in elk vierkantje een {{=hoogtegetal|hoogtegetal}}: het aantal blokjes van de stapel op die plek.',
        ),
        'Met de hoogtegetallen vind je de andere aanzichten. Voor het vooraanzicht neem je in elke kolom het grootste getal. Voor het rechter zijaanzicht neem je in elke rij het grootste getal, van voor naar achter.',
        'Het aantal blokjes is de som van alle hoogtegetallen.',
      ],
      ex: {
        q: `${TM('Hoeveel blokjes zijn het? En hoe hoog zijn de kolommen in het rechter zijaanzicht?')}${hoogteFig(VOORBEELD, { u: 32 })}`,
        steps: [
          `Aantal blokjes: ${VOORBEELD.flat().filter(Boolean).join(' + ')} = ${totaal(VOORBEELD)}.`,
          'Rechter zijaanzicht: de voorste rij is links. Het grootste getal daar is 1.',
          'In de achterste rij is het grootste getal 3. De hoogtes zijn dus 1 en 3.',
        ],
      },
      watch: 'Tel voor een aanzicht de getallen achter elkaar niet op. Neem het grootste getal.',
    },
    {
      t: 'Blokjes weghalen of erbij zetten',
      p: [
        'Soms kun je blokjes weghalen of erbij zetten zonder dat je dat in de aanzichten ziet.',
        'Blijft het bovenaanzicht hetzelfde, dan houdt elke stapel minstens 1 blokje en blijft een lege plek leeg.',
        'Blijven het vooraanzicht en het zijaanzicht hetzelfde, dan houdt elke kolom daarvan zijn hoogte. Daar is één stapel met die hoogte genoeg voor. Een stapel mag nooit hoger worden dan het aanzicht.',
      ],
      ex: {
        q: `${TM('Hoeveel blokjes kun je hoogstens weghalen als het vooraanzicht, het bovenaanzicht en het rechter zijaanzicht hetzelfde blijven?')}${hoogteFig(
          [
            [2, 1],
            [2, 3],
          ],
          { u: 32 },
        )}`,
        steps: [
          'Van voren zie je de hoogtes 2 en 3, en van rechts ook 2 en 3.',
          'De stapel van 3 blijft. Die is in allebei de aanzichten de hoogste.',
          'Er is ook een stapel van 2 nodig. De voorste is in allebei de aanzichten te zien, dus de achterste mag 1 worden.',
          'Je kunt hoogstens 1 blokje weghalen.',
        ],
      },
      watch: 'Kijk na elke verandering naar alle drie de aanzichten.',
    },
    {
      t: 'Werkelijke maten uit een aanzicht',
      p: [
        PM(
          'Een tekening met aanzichten heeft vaak een {{schaal-model|schaal}}. Bij schaal 1 : 18 is alles in werkelijkheid 18 keer zo groot. Je rekent dus: werkelijke maat = maat in het aanzicht * 18. Reken daarna de eenheid om.',
        ),
        'Een schuine lijn heeft alleen zijn ware lengte in het aanzicht waarin je er recht tegenaan kijkt. In de andere aanzichten lijkt hij korter.',
      ],
      ex: {
        q: `${TM('Dit is een voederhok op schaal 1 : 18, met de maten in cm. Hoe lang is het schuine dak in werkelijkheid? Geef je antwoord in m.')}${aanzichtenFig({ ...HOK, eenheid: 'centimeter', toon: (mm) => g(mm / 10), w: 214 })}`,
        steps: [
          'Het dak heeft alleen in het zijaanzicht zijn ware lengte: 2,6 cm.',
          '2,6 * 18 = 46,8 cm',
          lengteOm(46.8, CM, M),
        ].map(HM),
      },
      watch:
        'Neem voor een schuin dak niet de hoogte uit het vooraanzicht of de maat uit het bovenaanzicht. Die zijn te kort.',
    },
  ],
};
