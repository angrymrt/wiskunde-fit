// Onderwerp: Woordformules. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
import { ri, pick, coin, until, Q, qv, near, isNice, rd, d, fr, ap } from '../math.js';
import { F, H, MC } from './shared.js';
import { leesSom } from '../berekening.js';
import { geo } from '../figures.js';
import { UF, metUitdrukking, invullen } from '../uitdrukking.js';
import { T, dt } from '../typeset.js';

// Een bedrag in euro met twee decimalen als het geen heel getal is: 12,50 en geen 12,5.
const geld = (x) => (isNice(x, 0) ? String(Math.round(x)) : x.toFixed(2).replace('.', ','));
// Een uitkomst met de eenheid erachter, zoals 20 euro of 18 cm.
const amt = (c, x) => `${c.u === 'euro' ? geld(x) : d(x)} ${c.u}`;
// Dezelfde uitkomst voor de uitwerking, in dezelfde schrijfwijze als de rekenstappen: 27,5 euro.
const amd = (c, x) => `${d(x)} ${c.u}`;

// Woordformules die stijgen: uitkomst = vast deel + getal · aantal. y is de naam van de uitkomst,
// x de woorden voor het aantal en u de eenheid, die in de zin staat en niet in de formule. a, b en
// n zijn de keuzes voor het vaste deel, het getal per keer en het aantal.
const UP = [
  {
    y: 'rekening',
    heel: true,
    x: 'aantal kinderen',
    u: 'euro',
    wat: 'Voor de rekening in euro van een kinderfeestje in een klimhal geldt de {{woordformule|woordformule}}',
    a: [5, 6, 8, 10],
    b: [3, 4, 5, 6],
    n: [2, 6],
    vraag: (n) => `Er komen ${n} kinderen naar het feestje. Bereken de rekening.`,
    zin: (w) => `De rekening is ${w}.`,
    terug: (w) => `De rekening is ${w}. Hoeveel kinderen komen er?`,
    terugZin: (n) => `Er komen ${n} kinderen.`,
    welk: 'Welke rekening kan niet?',
    nooit: (w) =>
      `Ook als er geen kind komt, betaal je al ${w}. De rekening is dus nooit minder dan ${w}.`,
  },
  {
    y: 'prijs',
    heel: true,
    x: 'aantal posters',
    u: 'euro',
    wat: 'Voor de prijs in euro van posters bij een drukker geldt de {{woordformule|woordformule}}',
    a: [3, 4, 5],
    b: [2, 2.5, 3],
    n: [4, 16],
    vraag: (n) => `Je bestelt ${n} posters. Bereken de prijs.`,
    zin: (w) => `De prijs is ${w}.`,
    terug: (w) => `Je betaalt ${w}. Hoeveel posters heb je besteld?`,
    terugZin: (n) => `Je hebt ${n} posters besteld.`,
    welk: 'Welke prijs kan niet?',
    nooit: (w) => `Bij 0 posters betaal je al ${w}. De prijs is dus nooit minder dan ${w}.`,
  },
  {
    y: 'lengte',
    x: 'aantal weken',
    u: 'cm',
    wat: 'Voor de lengte in cm van een zonnebloem geldt de {{woordformule|woordformule}}',
    a: [4, 5, 6, 8, 10],
    b: [3, 4, 5, 6],
    n: [2, 10],
    vraag: (n) => `Bereken de lengte na ${n} weken.`,
    zin: (w) => `De zonnebloem is dan ${w} lang.`,
    terug: (w) => `De zonnebloem is ${w} lang. Na hoeveel weken is dat?`,
    terugZin: (n) => `Dat is na ${n} weken.`,
    welk: 'Welke lengte kan niet?',
    nooit: (w) =>
      `Bij 0 weken is de zonnebloem al ${w} lang, en daarna groeit hij. De lengte is dus nooit minder dan ${w}.`,
  },
  {
    y: 'spaargeld',
    heel: true,
    x: 'aantal weken',
    u: 'euro',
    wat: 'Noor doet elke week evenveel geld in haar spaarpot. Voor haar spaargeld in euro geldt de {{woordformule|woordformule}}',
    a: [10, 15, 20, 25, 30],
    b: [2, 3, 4, 5],
    n: [3, 12],
    vraag: (n) => `Bereken het spaargeld na ${n} weken.`,
    zin: (w) => `Noor heeft dan ${w}.`,
    terug: (w) => `Noor heeft ${w} in haar spaarpot. Na hoeveel weken is dat?`,
    terugZin: (n) => `Dat is na ${n} weken.`,
    welk: 'Welk spaargeld kan niet?',
    nooit: (w) =>
      `Bij 0 weken heeft Noor al ${w}, en daarna komt er geld bij. Ze heeft dus nooit minder dan ${w}.`,
  },
  {
    y: 'kosten',
    heel: true,
    x: 'aantal lessen',
    u: 'euro',
    wat: 'Voor de kosten in euro van zwemles geldt de {{woordformule|woordformule}}',
    a: [15, 20, 25],
    b: [6, 7, 8, 9],
    n: [4, 12],
    vraag: (n) => `Bereken de kosten van ${n} lessen.`,
    zin: (w) => `De kosten zijn ${w}.`,
    terug: (w) => `De kosten zijn ${w}. Hoeveel lessen zijn dat?`,
    terugZin: (n) => `Dat zijn ${n} lessen.`,
    welk: 'Welke kosten kunnen niet?',
    nooit: (w) =>
      `Ook bij heel weinig lessen betaal je al ${w}. De kosten zijn dus nooit minder dan ${w}.`,
  },
];

// Woordformules die dalen: uitkomst = begin - afname · aantal. op zegt wanneer het op is.
const DOWN = [
  {
    y: 'hoogte',
    x: 'aantal uren',
    u: 'cm',
    wat: 'Een sneeuwpop smelt. Voor de hoogte in cm van de sneeuwpop geldt de {{woordformule|woordformule}}',
    a: [20, 24, 30],
    b: [1.5, 2, 2.5, 3],
    n: [2, 6],
    vraag: (n) => `Bereken de hoogte na ${n} uur.`,
    zin: (w) => `De sneeuwpop is dan ${w} hoog.`,
    terug: (w) => `De sneeuwpop is nog ${w} hoog. Hoeveel uur smelt hij al?`,
    terugZin: (n) => `De sneeuwpop smelt al ${n} uur.`,
    kanNiet: (w) => `Een sneeuwpop kan niet ${w} hoog zijn.`,
    op: (t) => `Na ${t} uur is de sneeuwpop gesmolten.`,
  },
  {
    y: 'saldo',
    x: 'aantal vellen',
    u: 'euro',
    wat: 'Voor het saldo in euro op de printpas van Sem geldt de {{woordformule|woordformule}}',
    a: [10, 15, 20],
    b: [0.2, 0.25, 0.5],
    n: [10, 18],
    vraag: (n) => `Sem print in totaal ${n} vellen. Bereken zijn saldo.`,
    zin: (w) => `Sem heeft dan nog ${w} op zijn printpas.`,
    terug: (w) => `Sem heeft nog ${w} op zijn printpas. Hoeveel vellen heeft hij geprint?`,
    terugZin: (n) => `Sem heeft ${n} vellen geprint.`,
    heel: true,
    welk: 'Welk saldo kan niet?',
    kanNiet: (w) => `Een saldo van ${w} kan niet.`,
    op: (t) => `Na ${t} vellen is de printpas leeg.`,
  },
  {
    y: 'inhoud',
    x: 'aantal dagen',
    u: 'liter',
    wat: 'Je geeft de planten elke dag water uit een regenton. Voor de inhoud in liter van de ton geldt de {{woordformule|woordformule}}',
    a: [80, 120, 150, 200],
    b: [4, 5, 6, 8],
    n: [3, 12],
    vraag: (n) => `Bereken de inhoud na ${n} dagen.`,
    zin: (w) => `Er zit dan ${w} water in de ton.`,
    terug: (w) => `Er zit nog ${w} water in de ton. Na hoeveel dagen is dat?`,
    terugZin: (n) => `Dat is na ${n} dagen.`,
    heel: true,
    welk: 'Welke inhoud kan niet?',
    kanNiet: (w) => `Er kan niet ${w} water in de ton zitten.`,
    op: (t) => `Na ${t} dagen is de ton leeg.`,
  },
  {
    y: 'inhoud',
    x: 'aantal uren',
    u: 'dl',
    wat: 'Op een kinderfeestje staat een kan ranja op tafel. Voor de inhoud in dl van de kan geldt de {{woordformule|woordformule}}',
    a: [36, 45, 48, 60],
    b: [10, 12, 14, 16],
    n: [2, 3],
    vraag: (n) => `Bereken de inhoud na ${n} uur.`,
    zin: (w) => `Er zit dan nog ${w} in de kan.`,
    terug: (w) => `Er zit nog ${w} in de kan. Hoeveel uur is het feest dan al bezig?`,
    terugZin: (n) => `Het feest is dan al ${n} uur bezig.`,
    kanNiet: (w) => `Een inhoud van ${w} kan niet.`,
    op: (t) => `Na ${t} uur is de kan leeg.`,
  },
];

// Een valkuil voor een fout getal w in het eerste veld. Komt w niet mooi uit, dan rondt een
// leerling het zelf af, zoals 4,3 bij 4,333… Ligt w te dicht bij het goede antwoord, dan geldt de
// valkuil niet.
const fout = (id, w, goed, m) =>
  Number.isFinite(w) && Math.abs(w - goed) > 0.06
    ? {
        id,
        f: (v) => near(v[0], w, 1e-6) || (!isNice(w, 2) && Math.abs(v[0] - w) < 0.051),
        m,
      }
    : null;

// Invullen in een stijgende woordformule: vast deel + getal · aantal.
function wfFill() {
  const c = pick(UP),
    a = pick(c.a),
    b = pick(c.b),
    n = ri(c.n[0], c.n[1]),
    bn = rd(b * n, 6),
    y = rd(a + bn, 6);
  return {
    q: T(`${c.wat} ${c.y} = ${d(a)} + ${d(b)} · ${c.x}. ${c.vraag(n)}`),
    fields: [F(`${c.y} =`, y, c.u)],
    hint: T(`Vul ${n} in voor ${c.x}. Reken eerst de keer uit en tel daarna op.`),
    steps: [`${c.y} = ${d(a)} + ${d(b)} · ${n} = ${d(a)} + ${d(bn)} = ${d(y)}`, c.zin(amd(c, y))],
    traps: [
      fout(
        'eerst-optellen',
        (a + b) * n,
        y,
        'Je hebt eerst opgeteld. Reken eerst de keer uit en tel daarna op.',
      ),
      fout(
        'vast-deel-vergeten',
        bn,
        y,
        'Je bent het vaste getal vooraan in de formule vergeten. Tel dat er nog bij op.',
      ),
    ].filter(Boolean),
    v: () => near((y - a) / n, b),
  };
}

// Invullen in een dalende woordformule: begin - afname · aantal. Het aantal kan ook een gemengd
// getal zijn, zoals 2 1/2; de afname is dan even, zodat de uitkomst heel blijft.
function wfDown() {
  const half = coin();
  const { c, a, b, n } = until(
    () => {
      const c = half ? pick(DOWN.filter((k) => k.b.some((b) => b % 2 === 0))) : pick(DOWN),
        b = half ? pick(c.b.filter((b) => b % 2 === 0)) : pick(c.b),
        n = half ? Q(2 * ri(1, 3) + 1, 2) : Q(ri(c.n[0], c.n[1]));
      return { c, a: pick(c.a), b, n };
    },
    ({ a, b, n }) => a - b * qv(n) > 0,
  );
  const nv = qv(n),
    bn = rd(b * nv, 6),
    y = rd(a - bn, 6),
    nt = fr(n);
  return {
    q: T(`${c.wat} ${c.y} = ${d(a)} - ${d(b)} · ${c.x}. ${c.vraag(nt)}`),
    fields: [F(`${c.y} =`, y, c.u)],
    hint: T(`Vul ${nt} in voor ${c.x}. Reken eerst de keer uit en trek dat daarna af.`),
    steps: [`${c.y} = ${d(a)} - ${d(b)} · ${nt} = ${d(a)} - ${d(bn)} = ${d(y)}`, c.zin(amd(c, y))],
    traps: [
      fout(
        'eerst-aftrekken',
        (a - b) * nv,
        y,
        'Je hebt eerst afgetrokken. Reken eerst de keer uit en trek dat daarna af.',
      ),
      fout(
        'afname-als-plus',
        a + bn,
        y,
        'Er staat een min in de formule. Je moet het product dus aftrekken.',
      ),
    ].filter(Boolean),
    v: () => near((a - y) / b, nv),
  };
}

// Verhalen voor het opstellen. up zegt of er elke keer iets bij komt of af gaat.
const MAKE = [
  {
    up: true,
    y: 'kosten',
    x: 'aantal spellen',
    a: [3, 4, 5],
    b: [6, 7, 8],
    s: (a, b) =>
      `Bij een bowlingbaan betaal je ${geld(a)} euro voor de schoenen en ${geld(b)} euro per spel. Stel een {{woordformule|woordformule}} op voor de kosten in euro.`,
    vast: (a) => `Eén keer ${geld(a)} euro voor de schoenen.`,
    per: (b) => `Per spel komt er ${geld(b)} euro bij.`,
  },
  {
    up: true,
    y: 'bedrag',
    x: 'aantal uren',
    a: [20, 25, 30, 35],
    b: [40, 45, 50],
    s: (a, b) =>
      `Een klusser rekent ${geld(a)} euro voorrijkosten en ${geld(b)} euro per uur. Stel een {{woordformule|woordformule}} op voor het bedrag in euro.`,
    vast: (a) => `Eén keer ${geld(a)} euro voorrijkosten.`,
    per: (b) => `Per uur komt er ${geld(b)} euro bij.`,
  },
  {
    up: true,
    y: 'gewicht',
    x: 'aantal weken',
    a: [3, 4, 5, 6],
    b: [1.5, 2, 2.5],
    s: (a, b) =>
      `Een pompoen weegt nu ${d(a)} kg. Elke week wordt hij ${d(b)} kg zwaarder. Stel een {{woordformule|woordformule}} op voor het gewicht in kg.`,
    vast: (a) => `Het begin is ${d(a)} kg.`,
    per: (b) => `Per week komt er ${d(b)} kg bij.`,
  },
  {
    up: true,
    y: 'kosten',
    x: 'aantal maanden',
    a: [15, 20, 25, 30],
    b: [19, 22, 24, 28],
    s: (a, b) =>
      `Bij een sportschool betaal je eenmalig ${geld(a)} euro inschrijfgeld. Daarna betaal je ${geld(b)} euro per maand. Stel een {{woordformule|woordformule}} op voor de kosten in euro.`,
    vast: (a) => `Eén keer ${geld(a)} euro inschrijfgeld.`,
    per: (b) => `Per maand komt er ${geld(b)} euro bij.`,
  },
  {
    up: false,
    y: 'dikte',
    x: 'aantal uren',
    a: [18, 20, 24, 30],
    b: [1.5, 2, 2.5, 3],
    s: (a, b) =>
      `Een laag sneeuw is ${d(a)} cm dik. Elk uur smelt er ${d(b)} cm weg. Stel een {{woordformule|woordformule}} op voor de dikte in cm.`,
    vast: (a) => `Het begin is ${d(a)} cm.`,
    per: (b) => `Per uur gaat er ${d(b)} cm af.`,
  },
  {
    up: false,
    y: 'tegoed',
    x: 'aantal weken',
    a: [25, 30, 40, 50],
    b: [3.5, 4, 4.5, 5],
    s: (a, b) =>
      `Op een cadeaukaart staat ${geld(a)} euro. Je koopt er elke week een tijdschrift van ${geld(b)} euro mee. Stel een {{woordformule|woordformule}} op voor het tegoed in euro.`,
    vast: (a) => `Het begin is ${geld(a)} euro.`,
    per: (b) => `Per week gaat er ${geld(b)} euro af.`,
  },
  {
    up: false,
    y: 'inhoud',
    x: 'aantal minuten',
    a: [300, 360, 400, 480],
    b: [12, 15, 20],
    s: (a, b) =>
      `In een opblaasbad zit ${d(a)} liter water. Je laat het leeglopen: elke minuut stroomt er ${d(b)} liter uit. Stel een {{woordformule|woordformule}} op voor de inhoud in liter.`,
    vast: (a) => `Het begin is ${d(a)} liter.`,
    per: (b) => `Per minuut gaat er ${d(b)} liter af.`,
  },
  {
    up: false,
    y: 'hoogte',
    x: 'aantal minuten',
    a: [6000, 8000, 9000],
    b: [250, 300, 400],
    s: (a, b) =>
      `Een vliegtuig vliegt op ${d(a)} meter hoogte en gaat landen. Elke minuut daalt het ${d(b)} meter. Stel een {{woordformule|woordformule}} op voor de hoogte in meter.`,
    vast: (a) => `Het begin is ${d(a)} meter.`,
    per: (b) => `Per minuut gaat er ${d(b)} meter af.`,
  },
];

// Een woordformule opstellen uit een verhaal. De leerling typt het vaste getal en het getal per keer,
// met + of − ertussen (#338). De woorden voor het aantal staan er al achter.
function wfMake() {
  const c = pick(MAKE),
    a = pick(c.a),
    b = pick(c.b),
    sign = c.up ? '+' : '−',
    op = c.up ? '+' : '-',
    post = `· ${c.x}`;
  // Een valkuil die naar de twee getypte getallen kijkt.
  const opSom =
    (klopt) =>
    (v, raw = []) => {
      const r = leesSom(raw[0], post);
      return !!r && klopt(r);
    };
  const veld = {
    pre: `${c.y} =`,
    a: `${d(a)} ${sign} ${d(b)}`,
    post,
    som: true,
    label: 'Twee getallen',
  };
  return {
    q: T(`${c.s(a, b)} Typ de twee getallen met + of − ertussen.`),
    fields: [veld],
    hint: T(
      'Vooraan staat het getal waarmee je begint. Voor het aantal staat wat er elke keer bij komt of af gaat.',
    ),
    steps: [c.vast(a), c.per(b), `${c.y} = ${d(a)} ${op} ${d(b)} · ${c.x}`],
    traps: [
      {
        id: 'vast-en-per-omgewisseld',
        f: opSom((r) => near(r.a, b) && near(r.b, a)),
        m: 'Je hebt de getallen omgewisseld. Vooraan staat het getal waarmee je begint, voor het aantal wat er elke keer bij komt of af gaat.',
      },
      {
        id: 'min-in-getal',
        f: opSom((r) => near(r.b, -b)),
        m: `Zet geen min voor het getal voor ${c.x}. Typ + als er elke keer iets bij komt, en − als er iets af gaat.`,
      },
      c.up
        ? {
            id: 'toename-als-min',
            f: opSom((r) => r.teken === '-'),
            m: 'Er komt elke keer iets bij. Dan staat er een plus in de formule.',
          }
        : {
            id: 'afname-als-plus',
            f: opSom((r) => r.teken === '+'),
            m: 'Er gaat elke keer iets af. Dan staat er een min in de formule.',
          },
    ],
    // Na 3 keer: tel stap voor stap op of trek af, en vergelijk met de formule in het antwoord.
    v: () => {
      const r = leesSom(veld.a);
      return near(
        [1, 2, 3].reduce((t) => (c.up ? t + b : t - b), a),
        r.a + (r.teken === '+' ? 1 : -1) * r.b * 3,
      );
    },
  };
}

// Terugrekenen: bij een gegeven uitkomst het aantal. Eerst het vaste deel weghalen, dan delen.
function wfBack() {
  const up = coin();
  // Bij een dalende formule moet er nog iets over zijn.
  const { c, a, b, n } = until(
    () => {
      const c = pick(up ? UP : DOWN);
      return { c, a: pick(c.a), b: pick(c.b), n: ri(c.n[0], c.n[1]) };
    },
    ({ a, b, n }) => up || a - b * n > 0,
  );
  const bn = rd(b * n, 6),
    y = rd(up ? a + bn : a - bn, 6),
    rest = rd(up ? y - a : a - y, 6),
    formule = `${c.y} = ${d(a)} ${up ? '+' : '-'} ${d(b)} · ${c.x}`;
  return {
    q: T(`${c.wat} ${formule}. ${c.terug(amt(c, y))}`),
    fields: [F(`${c.x} =`, n)],
    hint: T(
      up
        ? `Haal eerst het vaste getal ${d(a)} eraf. Deel daarna door ${d(b)}.`
        : `Reken eerst uit hoeveel er af is: ${d(a)} minus de uitkomst. Deel daarna door ${d(b)}.`,
    ),
    steps: [
      up
        ? `${c.u === 'euro' ? geld(y) : d(y)} - ${d(a)} = ${d(rest)}`
        : `Er is ${d(a)} - ${c.u === 'euro' ? geld(y) : d(y)} = ${d(rest)} af.`,
      `${d(rest)} : ${d(b)} = ${n}`,
      c.terugZin(n),
    ],
    traps: (up
      ? [
          fout(
            'eerst-delen',
            y / b - a,
            n,
            'Je hebt eerst gedeeld. Haal eerst het vaste getal eraf en deel daarna.',
          ),
          fout(
            'vast-deel-vergeten',
            y / b,
            n,
            'Je bent het vaste getal vergeten. Haal dat er eerst af en deel daarna.',
          ),
        ]
      : [
          fout(
            'rest-gedeeld',
            y / b,
            n,
            'Je hebt gedeeld wat er nog over is. Reken eerst uit hoeveel er af is.',
          ),
          fout(
            'afname-als-plus',
            (a + y) / b,
            n,
            'Je hebt opgeteld. Er gaat elke keer iets af, dus trek de uitkomst af van het begin.',
          ),
        ]
    ).filter(Boolean),
    // Vul het aantal terug in de formule in.
    v: () => near(up ? a + b * n : a - b * n, y),
  };
}

// Welke waarde kan niet? Bij een dalende formule: een aantal waarbij het al op is. Bij een
// stijgende formule: een uitkomst die kleiner is dan het vaste deel.
// Het foute antwoord ligt tussen de goede uitkomsten in, met evenveel decimalen als de rest, en
// hoort bij een aantal dat niet heel is.
const tussen = (vals, a, b) =>
  until(
    () => {
      const dp = [0, 1, 2].find((n) => [a, b, ...vals].every((x) => isNice(x, n))) ?? 2,
        step = 10 ** -dp,
        i = ri(0, vals.length - 2),
        lo = Math.min(vals[i], vals[i + 1]),
        hi = Math.max(vals[i], vals[i + 1]);
      return rd(lo + step * ri(1, Math.max(1, Math.round((hi - lo) / step) - 1)), 6);
    },
    (bad) => !isNice((bad - a) / b, 0),
  );

// Hint en uitwerking bij een foute uitkomst waar geen heel aantal bij hoort. up: stijgende formule.
const geenHeel = (c, up, a, b, bad) => {
  const k = rd(Math.abs(bad - a) / b, 6);
  return {
    hint: T(`Reken bij elke uitkomst uit bij welk ${c.x} die hoort. Een aantal is een heel getal.`),
    steps: [
      `${c.x} = (${d(up ? bad : a)} - ${d(up ? a : bad)}) : ${d(b)} ${ap(k, 2)}`,
      `Dat is geen heel aantal, dus ${amd(c, bad)} kan niet.`,
    ],
  };
};

function wfCannot() {
  if (coin()) {
    const { c, a, b, t } = until(
      () => {
        const c = pick(DOWN),
          a = pick(c.a),
          b = pick(c.b);
        return { c, a, b, t: rd(a / b, 6) };
      },
      ({ t }) => isNice(t, 0) && t >= 5,
    );
    const goods = [
      ri(1, Math.floor(t / 3)),
      ri(Math.floor(t / 3) + 1, Math.floor((2 * t) / 3)),
      ri(Math.floor((2 * t) / 3) + 1, t - 1),
    ];
    if (c.heel && coin()) {
      const ys = goods.map((k) => rd(a - b * k, 6)),
        bad = tussen(ys, a, b),
        opts = [bad, ...ys].map((x) => T(amt(c, x)));
      return {
        q: T(`${c.wat} ${c.y} = ${d(a)} - ${d(b)} · ${c.x}. ${c.welk}`),
        mc: MC(opts, 0),
        ...geenHeel(c, false, a, b, bad),
        traps: [
          {
            id: 'kan-wel',
            f: (v) => v[0] !== opts[0],
            m: 'Reken uit bij welk aantal die uitkomst hoort. Is dat een heel getal, dan kan het wel.',
          },
        ],
        v: () =>
          !isNice((a - bad) / b, 0) &&
          bad > Math.min(...ys) &&
          bad < Math.max(...ys) &&
          goods.every((k) => isNice(k, 0) && a - b * k > 0),
      };
    }
    const bad = t + ri(1, 5),
      bb = rd(b * bad, 6),
      y = rd(a - bb, 6),
      opts = [bad, ...goods].map((k) => T(String(k)));
    return {
      q: T(
        `${c.wat} ${c.y} = ${d(a)} - ${d(b)} · ${c.x}. Voor welk ${c.x} kun je deze formule niet gebruiken?`,
      ),
      mc: MC(opts, 0),
      hint: T('Vul elk aantal in de formule in. Welke uitkomst kan niet?'),
      steps: [
        `${c.y} = ${d(a)} - ${d(b)} · ${bad} = ${d(a)} - ${d(bb)} = ${d(y)}`,
        `${c.kanNiet(amd(c, y))} ${c.op(t)}`,
      ],
      traps: [
        {
          id: 'kan-wel',
          f: (v) => v[0] !== opts[0],
          m: 'Vul dat aantal in de formule in. Komt er geen negatief getal uit, dan kan het wel.',
        },
      ],
      v: () => a - b * bad < 0 && goods.every((k) => a - b * k > 0),
    };
  }
  const c = pick(UP),
    a = pick(c.a),
    b = pick(c.b),
    ks = [ri(1, 3), ri(4, 6), ri(7, 10)],
    goods = ks.map((k) => rd(a + b * k, 6));
  if (c.heel && coin()) {
    const bad = tussen(goods, a, b),
      opts = [bad, ...goods].map((x) => T(amt(c, x)));
    return {
      q: T(`${c.wat} ${c.y} = ${d(a)} + ${d(b)} · ${c.x}. ${c.welk}`),
      mc: MC(opts, 0),
      ...geenHeel(c, true, a, b, bad),
      traps: [
        {
          id: 'kan-wel',
          f: (v) => v[0] !== opts[0],
          m: 'Reken uit bij welk aantal die uitkomst hoort. Is dat een heel getal, dan kan het wel.',
        },
      ],
      v: () =>
        !isNice((bad - a) / b, 0) &&
        bad > Math.min(...goods) &&
        bad < Math.max(...goods) &&
        goods.every((g) => isNice((g - a) / b, 0) && (g - a) / b > 0),
    };
  }
  const bad = ri(1, a - 1),
    opts = [bad, ...goods].map((x) => T(amt(c, x)));
  return {
    q: T(`${c.wat} ${c.y} = ${d(a)} + ${d(b)} · ${c.x}. ${c.welk}`),
    mc: MC(opts, 0),
    hint: T(`Kijk naar het vaste getal ${d(a)} vooraan. Daar komt altijd iets bij.`),
    steps: [c.nooit(amt(c, a)), `${amt(c, bad)} is minder, dus dat kan niet.`],
    traps: [
      {
        id: 'kan-wel',
        f: (v) => v[0] !== opts[0],
        m: 'Bij die uitkomst hoort een aantal dat kan. Kijk naar het vaste getal vooraan in de formule.',
      },
    ],
    // Bij de goede uitkomsten is het aantal heel en positief, bij de foute negatief.
    v: () =>
      (bad - a) / b < 0 &&
      goods.every((g) => {
        const k = (g - a) / b;
        return k > 0 && isNice(k, 0);
      }),
  };
}

// --- 232 Twee woordformules vergelijken (#289) ---

// Twee aanbieders met elk een woordformule: vast bedrag + bedrag per keer. De ene heeft een hoger vast bedrag en
// is per keer goedkoper. b zijn de keuzes voor het bedrag per keer, a voor het lagere vaste bedrag.
// xe is het meervoud na een aantal, xe1 het enkelvoud na 1.
const TWEE = [
  {
    wie: ['Kanoverhuur De Reiger', 'Kanoverhuur Het Riet'],
    per: 'uur',
    zin: 'Je huurt een kano. Voor de kosten in euro gelden bij twee verhuurders deze woordformules.',
    x: 'aantal uren',
    xe: 'uur',
    xe1: 'uur',
    b: [3, 4, 5, 6, 7],
    a: [0, 2, 4, 5],
  },
  {
    wie: ['Sportschool Topfit', 'Sportschool De Sprong'],
    per: 'maand',
    zin: 'Voor de kosten in euro van een abonnement gelden bij twee sportscholen deze woordformules.',
    x: 'aantal maanden',
    xe: 'maanden',
    xe1: 'maand',
    b: [15, 18, 20, 22, 25],
    a: [10, 15, 20, 25],
  },
  {
    wie: ['Zwembad De Golf', 'Zwembad Het Bad'],
    per: 'keer',
    zin: 'Voor de kosten in euro van zwemmen in de zomer gelden bij twee zwembaden deze woordformules. Bij het ene zwembad koop je eerst een pasje.',
    x: 'aantal keer',
    xe: 'keer',
    xe1: 'keer',
    b: [3, 4, 5, 6],
    a: [0],
  },
  {
    wie: ['Bowlingbaan De Kegel', 'Bowlingbaan De Pin'],
    per: 'spel',
    zin: 'Voor de kosten in euro van een avond bowlen gelden bij twee bowlingbanen deze woordformules. De vaste kosten zijn voor de schoenen.',
    x: 'aantal spellen',
    xe: 'spellen',
    xe1: 'spel',
    b: [4, 5, 6, 7, 8],
    a: [2, 3, 4],
  },
];
// De formule als tekst: kosten = 12 + 3 · aantal uren, of kosten = 5 · aantal keer zonder vast bedrag.
const formule = (c, a, b) => `kosten = ${a ? `${a} + ` : ''}${b} · ${c.x}`;
const invul = (a, b, n) =>
  a ? `${a} + ${b} · ${n} = ${a} + ${b * n} = ${a + b * n}` : `${b} · ${n} = ${b * n}`;

function wfVergelijk() {
  const c = pick(TWEE),
    // H heeft het hogere vaste bedrag en is per keer goedkoper. Bij n keer zijn ze even duur.
    { aL, aH, bL, bH, n } = until(
      () => {
        const bH = pick(c.b),
          bL = pick(c.b),
          n = ri(2, 8),
          aL = pick(c.a);
        return { aL, bL, bH, n, aH: aL + n * (bL - bH) };
      },
      ({ bL, bH, aH }) => bL > bH && aH <= 60,
    ),
    // Welke aanbieder het eerst staat, en of die het hogere vaste bedrag heeft.
    hoogEerst = coin(),
    wie = coin() ? c.wie : [c.wie[1], c.wie[0]],
    rij = hoogEerst
      ? [
          { naam: wie[0], a: aH, b: bH },
          { naam: wie[1], a: aL, b: bL },
        ]
      : [
          { naam: wie[0], a: aL, b: bL },
          { naam: wie[1], a: aH, b: bH },
        ],
    K = aH + bH * n,
    kost = (r, k) => r.a + r.b * k,
    // De twee formules elk op een eigen regel, na de zin over het verhaal.
    vraag = (tekst) =>
      [c.zin, ...rij.map((r) => `${r.naam}: ${formule(c, r.a, r.b)}`), tekst]
        .map((z) => T(z))
        .join('<br>');
  if (coin()) {
    // Bij welk aantal zijn ze even duur? Uitwerking met een tabel.
    const tot = n + 1,
      ks = Array.from({ length: tot + 1 }, (_, k) => k),
      tab = dt(
        [
          [c.x, ...ks.map(String)],
          ...rij.map((r) => [r.naam, ...ks.map((k) => String(kost(r, k)))]),
        ],
        `Tabel: de kosten bij ${rij[0].naam} en ${rij[1].naam}`,
      );
    return {
      q: vraag(`Bij welk ${c.x} zijn de kosten bij allebei even hoog? Hoeveel euro is dat dan?`),
      fields: [F(`${c.x} =`, n), { ...F('kosten =', K, 'euro'), br: true, label: 'kosten' }],
      hint: T(
        `Maak een tabel met ${c.x} 0, 1, 2, ... en reken bij elk aantal de kosten bij allebei uit. Kijk waar de kosten gelijk zijn.`,
      ),
      steps: [
        `Maak een tabel en reken bij elk ${c.x} de kosten uit met allebei de formules.`,
        H(tab),
        `Bij ${n} ${c.xe} zijn de kosten bij allebei ${K} euro.`,
        `Controle: ${invul(rij[0].a, rij[0].b, n)} en ${invul(rij[1].a, rij[1].b, n)}.`,
      ],
      traps: [
        fout(
          'verschil-vast-bedrag',
          aH - aL,
          n,
          `${aH - aL} euro is het verschil in vaste kosten. Per ${c.per} haal je ${bL - bH} euro van dat verschil in. Maak een tabel of vul aantallen in.`,
        ),
        {
          id: 'bedragen-gemengd',
          f: (v) =>
            near(v[0], n) && [aH + bL * n, aL + bH * n].some((w) => w !== K && near(v[1], w)),
          m: 'Je hebt het vaste bedrag van de ene formule en het bedrag per keer van de andere gebruikt. Vul het aantal in één formule in.',
        },
      ].filter(Boolean),
      // Loopt de aantallen af tot de kosten voor het eerst gelijk zijn, zoals in de tabel.
      v: () => {
        const k = Array.from({ length: 21 }, (_, i) => i).find(
          (i) => kost(rij[0], i) === kost(rij[1], i),
        );
        return k === n && kost(rij[0], k) === K && kost(rij[1], k) === K;
      },
    };
  }
  // Welke is goedkoper bij m keer? Soms precies even duur.
  const m = ri(1, 5) === 1 ? n : ri(1, 12),
    k0 = kost(rij[0], m),
    k1 = kost(rij[1], m),
    goed = k0 < k1 ? 0 : k1 < k0 ? 1 : 2,
    opts = [`Bij ${rij[0].naam}`, `Bij ${rij[1].naam}`, 'Ze zijn even duur'].map((o) => T(o)),
    laagVast = rij[0].a < rij[1].a ? 0 : 1;
  return {
    q: vraag(`Je wilt ${m} ${m === 1 ? c.xe1 : c.xe}. Waar is dat het goedkoopst?`),
    mc: MC(opts, goed),
    hint: T(`Vul ${m} in bij allebei de formules en vergelijk de kosten.`),
    steps: [
      `${rij[0].naam}: ${invul(rij[0].a, rij[0].b, m)}`,
      `${rij[1].naam}: ${invul(rij[1].a, rij[1].b, m)}`,
      goed === 2
        ? `Allebei ${k0} euro, dus ze zijn even duur.`
        : `${Math.min(k0, k1)} euro is minder dan ${Math.max(k0, k1)} euro, dus bij ${rij[goed].naam} is het goedkoopst.`,
    ],
    traps: [
      ...(goed === 2
        ? []
        : [
            {
              id: 'laagste-vaste-bedrag',
              f: (v) => v[0] === opts[laagVast] && laagVast !== goed,
              m: `Je hebt alleen naar de vaste kosten gekeken. Bij een groot ${c.x} telt het bedrag per ${c.per} zwaarder. Vul het aantal in bij allebei de formules.`,
            },
            {
              id: 'laagste-bedrag-per-keer',
              f: (v) => v[0] === opts[1 - laagVast] && 1 - laagVast !== goed,
              m: `Je hebt alleen naar het bedrag per ${c.per} gekeken. Bij een klein ${c.x} tellen de vaste kosten zwaarder. Vul het aantal in bij allebei de formules.`,
            },
          ]),
      {
        id: 'kosten-niet-vergeleken',
        f: (v) => v[0] !== opts[goed],
        m: 'Vul het aantal in bij allebei de formules en vergelijk de uitkomsten.',
      },
    ],
    // Het verschil in kosten is het verschil in vast bedrag min het voordeel per keer.
    v: () => {
      const diff = rij[0].a - rij[1].a + (rij[0].b - rij[1].b) * m;
      return Math.sign(diff) === [-1, 1, 0][goed];
    },
  };
}

// --- 425 Een formule bij een patroon van lucifers ---

// Een vorm is een lijst lucifers, elk als [[x, y], [x, y]]. rond maakt ze van de hoekpunten.
const rond = (punten) => punten.map((p, i) => [p, punten[(i + 1) % punten.length]]);
const VIERKANT = rond([
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]);
const DAK = [
  [
    [0, 1],
    [0.5, 1.87],
  ],
  [
    [0.5, 1.87],
    [1, 1],
  ],
];
const VIJFHOEK = rond([
  [0, 0],
  [1, 0],
  [1, 1],
  [0.5, 1.5],
  [0, 1],
]);
const ZESHOEK = rond([
  [0, 0.5],
  [0.5, 0],
  [1, 0.5],
  [1, 1.5],
  [0.5, 2],
  [0, 1.5],
]);
// Driehoeken staan om en om op hun punt.
const driehoek = (i) =>
  rond(
    i % 2
      ? [
          [0, 0.87],
          [0.5, 0],
          [1, 0.87],
        ]
      : [
          [0, 0],
          [1, 0],
          [0.5, 0.87],
        ],
  );

// Per patroon: de vorm (vorm i van de rij), hoe ver de volgende opschuift en, bij losse vormen, de
// lucifer die ze verbindt, als hoogte.
const PATRONEN = [
  { naam: 'driehoeken tegen elkaar', vorm: driehoek, schuif: 0.5 },
  { naam: 'vierkanten tegen elkaar', vorm: () => VIERKANT },
  { naam: 'vijfhoeken tegen elkaar', vorm: () => VIJFHOEK },
  { naam: 'zeshoeken tegen elkaar', vorm: () => ZESHOEK },
  { naam: 'huisjes tegen elkaar', vorm: () => [...VIERKANT, ...DAK] },
  {
    naam: 'vierkanten met een punt boven en onder, tegen elkaar',
    vorm: () => [...VIERKANT, ...DAK, ...DAK.map((l) => l.map(([x, y]) => [x, 1 - y]))],
  },
  {
    naam: 'torens van twee vierkanten tegen elkaar',
    vorm: () => [...VIERKANT, ...VIERKANT.map((l) => l.map(([x, y]) => [x, y + 1]))],
  },
  // Zonder bovenkant: bakjes die een zijkant delen.
  { naam: 'open bakjes tegen elkaar', vorm: () => VIERKANT.filter((_, i) => i !== 2) },
  { naam: 'losse vierkanten met een lucifer ertussen', vorm: () => VIERKANT, schuif: 2, brug: 0 },
  {
    naam: 'losse huisjes met een lucifer ertussen',
    vorm: () => [...VIERKANT, ...DAK],
    schuif: 2,
    brug: 0,
  },
  {
    naam: 'losse driehoeken met een lucifer ertussen',
    vorm: () => driehoek(0),
    schuif: 2,
    brug: 0,
  },
  {
    naam: 'losse zeshoeken met een lucifer ertussen',
    vorm: () => ZESHOEK,
    schuif: 2,
    brug: 0.5,
  },
];

// De lucifers van figuur n van een patroon: elke lucifer die twee vormen delen telt één keer.
function lucifers({ vorm, schuif = 1, brug }, n) {
  const uit = new Map(),
    punt = ([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`,
    voegToe = (lucifer) => uit.set(lucifer.map(punt).sort().join(' '), lucifer);
  for (let i = 0; i < n; i++) {
    const op = ([x, y]) => [x + i * schuif, y];
    vorm(i).forEach((l) => voegToe(l.map(op)));
    if (brug !== undefined && i < n - 1)
      voegToe([
        [i * schuif + 1, brug],
        [(i + 1) * schuif, brug],
      ]);
  }
  return [...uit.values()];
}

// De figuren 1, 2 en 3 naast elkaar, met een gat ertussen.
function patroonFig(p, aantallen) {
  const pts = {},
    segs = [];
  let x0 = 0,
    nr = 0;
  for (let n = 1; n <= 3; n++) {
    const gezien = new Map(),
      alle = lucifers(p, n),
      punt = ([x, y]) => {
        const key = `${x.toFixed(2)},${y.toFixed(2)}`;
        if (!gezien.has(key)) {
          const id = `P${nr++}`;
          pts[id] = [x + x0, y];
          gezien.set(key, id);
        }
        return gezien.get(key);
      };
    for (const l of alle) segs.push(l.map(punt));
    x0 += Math.max(...alle.flat().map(([x]) => x)) + 0.8;
  }
  return geo({
    pts,
    segs,
    hide: Object.keys(pts),
    maxH: 160,
    desc: `Drie figuren van lucifers: ${p.naam}. Figuur 1 heeft ${aantallen[0]} lucifers, figuur 2 heeft er ${aantallen[1]} en figuur 3 heeft er ${aantallen[2]}.`,
  });
}

function s425patroon() {
  const p = pick(PATRONEN),
    terug = coin(),
    n = ri(8, 40),
    tel = [1, 2, 3].map((k) => lucifers(p, k).length),
    stap = tel[1] - tel[0],
    vast = tel[0] - stap,
    erbij = `${vast < 0 ? '-' : '+'} ${Math.abs(vast)}`,
    antwoord = `${stap}n ${erbij}`,
    totaal = stap * n + vast;
  return metUitdrukking({
    q: T(
      `Met lucifers maak je een patroon: ${p.naam}. In de figuur zie je figuur 1, 2 en 3. Maak een formule voor het aantal lucifers a in figuur n. ${terug ? `Welke figuur heeft ${totaal} lucifers?` : `Hoeveel lucifers zitten er in figuur ${n}?`}`,
    ),
    fig: patroonFig(p, tel),
    fields: [
      UF('a =', antwoord, { letters: 'n', kort: true, links: 'a' }),
      {
        ...(terug ? F('Dat is figuur', n) : F(`In figuur ${n} zitten`, totaal, 'lucifers.')),
        br: true,
      },
    ],
    hint: T(
      `Tel de lucifers in figuur 1, 2 en 3. Kijk hoeveel er steeds bij komen. Dat getal staat voor de n.${terug ? ' Reken daarna terug vanaf het aantal lucifers.' : ''}`,
    ),
    steps: [
      `Figuur 1 heeft ${tel[0]} lucifers, figuur 2 heeft ${tel[1]} en figuur 3 heeft ${tel[2]}.`,
      `Er komen steeds ${stap} lucifers bij. Figuur 1 heeft ${tel[0]} = ${stap} ${erbij} lucifers.`,
      `a = ${antwoord}`,
      ...(terug
        ? [
            `${antwoord} = ${totaal}`,
            `${stap}n = ${totaal - vast}`,
            `n = ${totaal - vast} : ${stap} = ${n}`,
          ]
        : [`n = ${n} geeft a = ${stap} · ${n} ${erbij} = ${totaal}`]),
    ],
    traps: [
      {
        id: 'eerste-figuur-keer-n',
        als: `${tel[0]}n`,
        m: `Figuur 1 heeft ${tel[0]} lucifers, maar er komen er niet steeds ${tel[0]} bij. Tel hoeveel er echt bij komen.`,
      },
      {
        id: 'begin-vergeten',
        als: `${stap}n`,
        m: 'Reken na bij figuur 1: komt je formule uit op het aantal lucifers dat je telt?',
      },
    ],
    // Bouw de gevraagde figuur en tel de lucifers.
    v: () => lucifers(p, n).length === totaal && invullen(antwoord, { n }) === totaal,
  });
}

export default {
  slug: 'woordformules',
  title: 'Woordformules',
  intro:
    'In een woordformule staan woorden in plaats van letters, zoals prijs = 5 + 2 · aantal stuks. Hier leer je invullen, zelf een woordformule opstellen en terugrekenen.',
  description:
    'Woordformules oefenen: invullen, een woordformule opstellen bij een verhaal en terugrekenen naar het aantal. Gratis met uitleg, hints en uitwerkingen.',
  videos: {},
  skills: [
    [133, 'Woordformule invullen', wfFill],
    [134, 'Dalende woordformule', wfDown],
    [135, 'Woordformule opstellen', wfMake],
    [136, 'Aantal terugrekenen', wfBack],
    [137, 'Welke waarde kan niet?', wfCannot],
    [232, 'Twee formules vergelijken', wfVergelijk],
    [425, 'Formule bij een patroon', s425patroon],
  ],
  learn: [
    {
      t: 'Invullen in een woordformule',
      p: [
        T(
          'Een {{=woordformule|woordformule}} zegt hoe je iets uitrekent. De eenheid staat in de zin, niet in de formule. Vul het aantal in. Reken eerst de keer uit en tel daarna op.',
        ),
      ],
      ex: {
        q: T(
          'Voor de rekening in euro van een kinderfeestje in een speeltuin geldt rekening = 9 + 4 · aantal kinderen. Er komen 5 kinderen.',
        ),
        steps: ['rekening = 9 + 4 · 5 = 9 + 20 = 29', 'De rekening is 29 euro.'],
      },
      watch: T('Reken 9 + 4 · 5 niet uit als 13 · 5. Eerst de keer, dan de plus.'),
    },
    {
      t: 'Een formule die daalt',
      p: [
        T(
          'Gaat er elke keer iets af, dan staat er een min in de formule. Ook dan reken je eerst de keer uit en trek je daarna af.',
        ),
      ],
      ex: {
        q: T(
          'Voor de hoogte in cm van een sneeuwpop geldt hoogte = 34 - 4 · aantal uren. Bereken de hoogte na {3 1/2} uur.',
        ),
        steps: ['hoogte = 34 - 4 · {3 1/2} = 34 - 14 = 20', 'De sneeuwpop is dan 20 cm hoog.'],
      },
    },
    {
      t: 'Een woordformule opstellen',
      p: [
        T(
          'Vooraan staat het getal waarmee je begint, zoals een vast bedrag. Dan een plus als er elke keer iets bij komt, of een min als er elke keer iets af gaat. Daarna het getal per keer, keer het aantal.',
        ),
      ],
      ex: {
        q: T(
          'Een atelier rekent 6 euro voor de verf en 4 euro per uur schilderles. Stel een woordformule op voor de kosten in euro.',
        ),
        steps: ['kosten = 6 + 4 · aantal uren'],
      },
    },
    {
      t: 'Terugrekenen',
      p: [
        T(
          'Weet je de uitkomst en zoek je het aantal? Haal dan eerst het vaste getal eraf. Deel daarna door het getal per keer.',
        ),
      ],
      ex: {
        q: T('Bij kosten = 6 + 4 · aantal uren betaal je 22 euro. Hoeveel uur is dat?'),
        steps: ['22 - 6 = 16', '16 : 4 = 4', 'Je hebt 4 uur schilderles gehad.'],
      },
      watch: T('Deel niet eerst: 22 : 4 - 6 klopt niet.'),
    },
    {
      t: 'Twee formules vergelijken',
      p: [
        T(
          'Heb je twee woordformules voor hetzelfde, zoals de kosten bij twee winkels, maak dan een tabel. Reken bij elk aantal de uitkomst uit met allebei de formules. Zo zie je waar ze gelijk zijn en welke het goedkoopst is.',
        ),
      ],
      ex: {
        q: T(
          'Bij winkel A geldt kosten = 9 + 2 · aantal uren, bij winkel B kosten = 3 + 5 · aantal uren. Bij hoeveel uur zijn de kosten gelijk?',
        ),
        steps: [
          'Bij 1 uur: A 9 + 2 · 1 = 11 en B 3 + 5 · 1 = 8.',
          'Bij 2 uur: A 9 + 2 · 2 = 13 en B 3 + 5 · 2 = 13.',
          'Bij 2 uur zijn de kosten bij allebei 13 euro.',
        ],
      },
      watch: T(
        'Kijk niet alleen naar het vaste bedrag of alleen naar het bedrag per keer. Welke goedkoper is, hangt af van het aantal.',
      ),
    },
    {
      t: 'Waarden die niet kunnen',
      p: [
        T(
          'Een aantal kan niet negatief zijn. En is de sneeuwpop gesmolten, dan kun je de formule niet meer gebruiken. Komt er bij invullen iets uit dat niet kan, dan past die waarde niet.',
        ),
      ],
    },
  ],
};
