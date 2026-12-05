// Onderwerp: Tangens (#362). Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
// Zoals in de methode: tan(hellingshoek) = hellingsgetal, een hoek met tan⁻¹ (tan(∠A) = BC/AC = 5/9
// geeft ∠A = tan⁻¹(5/9) ≈ 29,1°) en een zijde met eerst de verhouding in letters, dan `geeft` en een
// verhoudingstabel met tan(hoek) boven 1. Een hoek rond je af op één decimaal, een zijde zoals de vraag
// zegt. Elke vraag zegt hoe je afrondt, en alleen het goed afgeronde antwoord is goed (#102).
// Tussenwaarden rond je niet af: de uitwerking laat ze staan als 6,23...
import { goniFig, goniTri } from '../gonifiguren.js';
import { ri, pick, coin, shuffle, until, near, rd, isNice, d } from '../math.js';
import { H, needRound, trap } from './shared.js';
import { T, vt } from '../typeset.js';

const rad = (g) => (g * Math.PI) / 180;
const deg = (x) => (x * 180) / Math.PI;
// tan en tan⁻¹ in graden, zoals de Rekenhulp.
const tan = (g) => Math.tan(rad(g));
const atan = (x) => deg(Math.atan(x));

// Een veld dat altijd afrondt, ook als het antwoord precies uitkomt: zo zegt elke vraag hoe je afrondt.
const AF = (pre, a, n, post = '') => ({ pre, a, post, round: n });
// Een afgerond getal met precies n decimalen, zoals in het boek: 0,10 en 14,0.
const af = (x, n) => rd(x, n).toFixed(Math.max(n, 0)).replace('.', ',');
// Een tussenwaarde rond je niet af: 6,23... Zo reken je verder met de hele waarde.
const tus = (x) =>
  isNice(x, 3) ? d(x) : `${(Math.trunc(x * 100) / 100).toFixed(2).replace('.', ',')}...`;
// Een hoek in de tekst, zoals 34°.
const gr = (a) => `${d(a)}°`;

// Een valkuil voor veld i: w is wat je met een bekende fout krijgt. Een leerling rondt w zelf af, dus
// elk getal dat afgerond hetzelfde is als w afgerond, telt mee. Valt dat samen met het goede antwoord,
// dan geldt de valkuil niet.
function als(i, w, f) {
  const n = f.round;
  if (!Number.isFinite(w) || near(rd(w, n), rd(f.a, n), 1e-9)) return null;
  return (v) => Number.isFinite(v[i]) && near(rd(v[i], n), rd(w, n), 1e-9);
}

const RAD =
  'Je rekenmachine staat in radialen. Zet hem op graden (DEG). De Rekenhulp rekent altijd in graden.';
const INV_TAN = 'Je hebt tan⁻¹ gebruikt. Weet je de hoek en zoek je de tangens, gebruik dan tan.';
const TAN_INV = 'Je hebt tan gebruikt. Zoek je een hoek, gebruik dan tan⁻¹.';
const VROEG =
  'Je hebt te vroeg afgerond. Reken verder met de waarde die nog niet is afgerond, bijvoorbeeld met ANS op de Rekenhulp. Rond pas het eindantwoord af.';

// Een rechthoekige driehoek met namen. R is het hoekpunt met de rechte hoek, A de hoek waar het om
// gaat en B de andere scherpe hoek. Een zijde heet met de letters in de volgorde van de naam: KM.
const LETTERS = ['ABC', 'DEF', 'KLM', 'PQR', 'RST', 'XYZ', 'GHK', 'MNP'];
function driehoek() {
  const L = pick(LETTERS),
    R = pick([...L]),
    [A, B] = shuffle([...L].filter((k) => k !== R)),
    z = (p, q) => (L.indexOf(p) < L.indexOf(q) ? p + q : q + p);
  return { L, R, A, B, over: z(B, R), aan: z(A, R), schuin: z(A, B), stand: ri(0, 11) };
}
// Een scherpe hoek, niet 45°: dan zijn de twee rechthoekszijden even lang.
const hoek = () =>
  until(
    () => ri(12, 78),
    (a) => a !== 45,
  );
// Een lengte in cm: een heel getal of een getal met één decimaal.
const lengte = () => (coin() ? ri(3, 20) : ri(25, 150) / 10);

// 295: de tangens van een hoek, ook als hellingsgetal of hellingspercentage bij een hellingshoek.
const PLEKKEN = [
  { wat: 'Een skipiste', hoek: [12, 30] },
  { wat: 'De oprit van een fietsenkelder', hoek: [5, 12] },
  { wat: 'Een wandelpad over een heuvel', hoek: [3, 10] },
  // Bij een dak noem je geen hellingspercentage.
  { wat: 'Het dak van een tuinhuis', hoek: [15, 40], geenProcent: true },
  { wat: 'Een mountainbikeroute', hoek: [4, 16] },
];
function s295tangens() {
  const soort = pick(['hoek', 'getal', 'procent']);
  if (soort === 'hoek') {
    const a = until(
        () => ri(5, 84),
        (x) => x !== 45,
      ),
      t = tan(a),
      fs = [AF(`tan(${gr(a)}) =`, t, 2)];
    return {
      q: T(`Bereken tan(${gr(a)}) met de Rekenhulp.${needRound(fs)}`),
      fields: fs,
      hint: 'Gebruik de toets tan en typ de hoek erachter. De Rekenhulp rekent in graden.',
      steps: [`tan(${gr(a)}) = ${tus(t)} ≈ ${af(t, 2)}`],
      traps: [
        trap('rekenmachine-in-radialen', RAD, als(0, Math.tan(a), fs[0])),
        trap('inverse-in-plaats-van-tan', INV_TAN, als(0, atan(a), fs[0])),
      ].filter(Boolean),
      v: () => near(Math.sin(rad(a)) / Math.cos(rad(a)), t, 1e-9),
    };
  }
  const procent = soort === 'procent',
    p = pick(procent ? PLEKKEN.filter((x) => !x.geenProcent) : PLEKKEN),
    // Een hellingspercentage boven ongeveer 35% is geen weg of pad meer.
    a = ri(p.hoek[0], procent ? Math.min(p.hoek[1], 19) : p.hoek[1]),
    t = tan(a),
    fs = [procent ? AF('hellingspercentage =', 100 * t, 0, '%') : AF('hellingsgetal =', t, 2)];
  return {
    q: T(
      `${p.wat} heeft een {{hellingshoek|hellingshoek}} van ${gr(a)}. Bereken het ${procent ? 'hellingspercentage' : 'hellingsgetal'}.${needRound(fs)}`,
    ),
    fields: fs,
    hint: T(
      procent
        ? 'Bereken eerst het hellingsgetal: dat is de {{tangens|tangens}} van de hellingshoek. Een hellingsgetal van 0,05 is een hellingspercentage van 5%.'
        : 'Het hellingsgetal is de {{tangens|tangens}} van de hellingshoek.',
    ),
    steps: procent
      ? [
          `hellingsgetal = tan(${gr(a)}) = ${tus(t)}`,
          `hellingspercentage = ${tus(t)} * 100% ≈ ${af(100 * t, 0)}%`,
        ]
      : [
          'Het hellingsgetal is de tangens van de hellingshoek.',
          `hellingsgetal = tan(${gr(a)}) ≈ ${af(t, 2)}`,
        ],
    traps: [
      procent &&
        trap(
          'hellingsgetal-niet-omgezet',
          'Dit is het hellingsgetal. Vermenigvuldig het nog met 100% voor het hellingspercentage.',
          als(0, t, fs[0]),
        ),
      trap('rekenmachine-in-radialen', RAD, als(0, (procent ? 100 : 1) * Math.tan(a), fs[0])),
      trap('inverse-in-plaats-van-tan', INV_TAN, als(0, (procent ? 100 : 1) * atan(a), fs[0])),
    ].filter(Boolean),
    v: () => near((procent ? 100 : 1) * (Math.sin(rad(a)) / Math.cos(rad(a))), fs[0].a, 1e-9),
  };
}

// 296: bij een hoek de overstaande en aanliggende rechthoekszijde en de schuine zijde benoemen.
function s296zijden() {
  const { L, R, A, over, aan, schuin, stand } = driehoek(),
    fig = goniTri({
      L,
      recht: R,
      maten: { [aan]: ri(3, 9), [over]: ri(3, 9) },
      stand,
      boog: { at: A, t: '' },
    }),
    opts = [over, aan, schuin].sort(),
    v = () =>
      !over.includes(A) &&
      over.includes(R) &&
      aan.includes(A) &&
      aan.includes(R) &&
      !schuin.includes(R),
    schuinTrap = (m) => ({
      id: 'schuine-zijde-als-rechthoekszijde',
      f: (w) => w[0] === schuin || w[1] === schuin,
      m,
    }),
    wisselTrap = (m) => ({
      id: 'overstaand-aanliggend-verwisseld',
      f: (w) => w[0] === aan || w[1] === over,
      m,
    });
  const begin = `In de rechthoekige driehoek ${L} ligt de rechte hoek bij ${R}. Bij ∠${A} staat een boogje.`;
  if (coin())
    return {
      q: T(
        `${begin} Kies bij ∠${A} de {{overstaande-rechthoekszijde|overstaande rechthoekszijde}}, de {{aanliggende-rechthoekszijde|aanliggende rechthoekszijde}} en de {{schuine-zijde|schuine zijde}}.`,
      ),
      fig,
      rek: false,
      fields: [
        {
          sel: opts,
          a: over,
          pre: 'Overstaande rechthoekszijde:',
          label: `Overstaande rechthoekszijde van hoek ${A}`,
        },
        {
          sel: opts,
          a: aan,
          pre: 'Aanliggende rechthoekszijde:',
          label: `Aanliggende rechthoekszijde van hoek ${A}`,
          br: true,
        },
        { sel: opts, a: schuin, pre: 'Schuine zijde:', label: 'Schuine zijde', br: true },
      ],
      hint: `De schuine zijde ligt tegenover de rechte hoek. Van de andere twee zijden ligt er één tegenover ∠${A} en één tegen ∠${A} aan.`,
      steps: [
        `De schuine zijde ligt tegenover de rechte hoek bij ${R}: dat is ${schuin}.`,
        `${over} ligt tegenover ∠${A}: dat is de overstaande rechthoekszijde.`,
        `${aan} ligt tegen ∠${A} aan: dat is de aanliggende rechthoekszijde.`,
      ],
      traps: [
        schuinTrap(
          'De schuine zijde ligt tegenover de rechte hoek. Die is nooit een rechthoekszijde.',
        ),
        wisselTrap(
          `Je hebt overstaand en aanliggend verwisseld. De overstaande rechthoekszijde ligt tegenover ∠${A} en raakt ${A} niet. De aanliggende rechthoekszijde ligt tegen ∠${A} aan.`,
        ),
      ],
      v,
    };
  return {
    q: T(`${begin} Vul in: tan(∠${A}) is welke zijde gedeeld door welke zijde?`),
    fig,
    rek: false,
    fields: [
      { sel: opts, a: over, pre: `tan(∠${A}) =`, label: `Teller van tan(hoek ${A})` },
      { sel: opts, a: aan, pre: 'gedeeld door', label: `Noemer van tan(hoek ${A})` },
    ],
    hint: `tan(∠${A}) is de overstaande rechthoekszijde gedeeld door de aanliggende rechthoekszijde.`,
    steps: [
      `${over} ligt tegenover ∠${A} en ${aan} ligt tegen ∠${A} aan.`,
      `tan(∠${A}) = {${over}/${aan}}`,
    ],
    traps: [
      schuinTrap(
        `Bij de tangens gebruik je de schuine zijde niet. tan(∠${A}) is de overstaande rechthoekszijde gedeeld door de aanliggende rechthoekszijde.`,
      ),
      wisselTrap(
        `Je hebt overstaand en aanliggend verwisseld. tan(∠${A}) is de zijde tegenover ∠${A} gedeeld door de zijde tegen ∠${A} aan.`,
      ),
    ],
    v,
  };
}

// 297: een verticale of horizontale verplaatsing uit een hellingshoek, en soms daarna de lengte van de
// helling met de stelling van Pythagoras. Eigen situaties; zoek staat voor wat je zoekt.
const VERPLAATSING = [
  {
    zoek: 'v',
    hoek: [18, 32],
    maat: () => ri(60, 160) / 10,
    q: (a, x) =>
      `Een transportband brengt zand naar de bovenkant van een opslagbunker. De band maakt een hoek van ${gr(a)} met de grond. Horizontaal overbrugt de band ${d(x)} meter. Bereken hoeveel meter het zand omhoog gaat.`,
    pre: 'hoogteverschil =',
    q2: 'Bereken ook hoe lang de band is.',
    pre2: 'lengte band =',
  },
  {
    zoek: 'h',
    hoek: [16, 34],
    maat: () => ri(25, 80) / 10,
    q: (a, x) =>
      `Het talud van een nieuwe dijk heeft een hellingshoek van ${gr(a)}. De dijk is ${d(x)} meter hoog. Bereken hoe breed het talud is, horizontaal gemeten.`,
    pre: 'breedte =',
    q2: 'Bereken ook hoe lang het talud is, gemeten langs de helling.',
    pre2: 'lengte talud =',
  },
  {
    zoek: 'v',
    hoek: [8, 14],
    maat: () => ri(60, 240),
    q: (a, x) =>
      `Een tokkelbaan in een klimbos daalt onder een hoek van ${gr(a)}. Van het begin tot het eind is de afstand horizontaal ${d(x)} meter. Bereken hoeveel meter je daalt.`,
    pre: 'daling =',
    q2: 'Bereken ook hoe lang de kabel is.',
    pre2: 'lengte kabel =',
  },
  {
    zoek: 'h',
    hoek: [6, 12],
    maat: () => ri(12, 30) / 10,
    q: (a, x) =>
      `In een jachthaven gaan boten via een helling het water in. De helling heeft een hellingshoek van ${gr(a)} en overbrugt een hoogteverschil van ${d(x)} meter. Bereken hoe lang de helling is, horizontaal gemeten.`,
    pre: 'horizontaal =',
    q2: 'Bereken ook hoe lang de helling is, gemeten langs de helling.',
    pre2: 'lengte helling =',
  },
  {
    zoek: 'v',
    hoek: [20, 38],
    maat: () => ri(15, 35) / 10,
    q: (a, x) =>
      `In een skatepark ligt een schans met een hellingshoek van ${gr(a)}. Horizontaal is de schans ${d(x)} meter lang. Bereken hoe hoog de schans is.`,
    pre: 'hoogte =',
    q2: 'Bereken ook hoe lang de schuine kant van de schans is.',
    pre2: 'lengte schuine kant =',
  },
];
function s297verplaatsing() {
  const s = pick(VERPLAATSING),
    a = ri(s.hoek[0], s.hoek[1]),
    x = s.maat(),
    tweede = coin(),
    verticaal = s.zoek === 'v',
    // hor en ver zijn de horizontale en verticale verplaatsing; een van de twee staat in de vraag.
    hor = verticaal ? x : x / tan(a),
    ver = verticaal ? x * tan(a) : x,
    lang = Math.hypot(hor, ver),
    gezocht = verticaal ? ver : hor,
    fs = [
      AF(s.pre, gezocht, 1, 'meter'),
      ...(tweede ? [{ ...AF(s.pre2, lang, 1, 'meter'), br: true }] : []),
    ];
  const tabel = verticaal
    ? vt([`tan(${gr(a)})`, 'verticaal'], ['1', d(x)])
    : vt([`tan(${gr(a)})`, d(x)], ['1', 'horizontaal']);
  const steps = [
    `tan(${gr(a)}) is het hellingsgetal, dus verticaal : horizontaal = tan(${gr(a)}) : 1.`,
    H(tabel),
    verticaal
      ? `verticaal = ${d(x)} tan(${gr(a)}) ${tweede ? `= ${tus(ver)} ` : ''}≈ ${af(ver, 1)} meter`
      : `horizontaal = {${d(x)}/tan(${gr(a)})} ${tweede ? `= ${tus(hor)} ` : ''}≈ ${af(hor, 1)} meter`,
  ];
  if (tweede)
    steps.push(
      `lengte^2 = ${verticaal ? d(x) : tus(hor)}^2 + ${verticaal ? tus(ver) : d(x)}^2 = ${tus(lang * lang)}`,
      `lengte = √${tus(lang * lang)} ≈ ${af(lang, 1)} meter`,
    );
  const f0 = fs[0],
    f1 = fs[1];
  // Wie de eerste uitkomst afrondt en daarmee verder rekent, op 1 decimaal of op gehelen.
  const vroeg = (n) => (verticaal ? Math.hypot(x, rd(ver, n)) : Math.hypot(rd(hor, n), x));
  return {
    q: T(`${s.q(a, x)}${tweede ? ` ${s.q2}` : ''}${needRound(fs)}`),
    fields: fs,
    hint: T(
      `tan(${gr(a)}) is het hellingsgetal. Zet tan(${gr(a)}) boven 1 in een {{verhoudingstabel|verhoudingstabel}}, met ernaast de verticale verplaatsing boven en de horizontale onder.${tweede ? ' De lengte bereken je daarna met de {{stelling-van-pythagoras|stelling van Pythagoras}}.' : ''}`,
    ),
    steps,
    traps: [
      verticaal
        ? trap(
            'gedeeld-in-plaats-van-vermenigvuldigd',
            `Je hebt gedeeld. De verticale verplaatsing staat in de tabel naast tan(${gr(a)}), dus je vermenigvuldigt: ${d(x)} · tan(${gr(a)}).`,
            als(0, x / tan(a), f0),
          )
        : trap(
            'vermenigvuldigd-in-plaats-van-gedeeld',
            `Je hebt vermenigvuldigd. De horizontale verplaatsing staat in de tabel naast 1, dus je deelt: ${d(x)} : tan(${gr(a)}).`,
            als(0, x * tan(a), f0),
          ),
      trap(
        'rekenmachine-in-radialen',
        RAD,
        als(0, verticaal ? x * Math.tan(a) : x / Math.tan(a), f0),
      ),
      tweede && trap('te-vroeg-afgerond', VROEG, als(1, vroeg(1), f1), als(1, vroeg(0), f1)),
      tweede &&
        trap(
          'afgetrokken-in-plaats-van-opgeteld',
          'De helling is de schuine zijde, en dus de langste. Tel de kwadraten van de twee verplaatsingen op.',
          als(1, Math.sqrt(Math.abs(hor * hor - ver * ver)), f1),
        ),
    ].filter(Boolean),
    v: () => near(deg(Math.atan2(ver, hor)), a, 1e-9) && near(hor / Math.cos(rad(a)), lang, 1e-9),
  };
}

// 298: een hellingshoek met tan⁻¹, uit een hellingsgetal, een hellingspercentage of twee verplaatsingen.
const GETAL = [
  { t: 'Een kabelspoorbaan rijdt tegen een berg op met een hellingsgetal van', g: [30, 95] },
  { t: 'Een glijbaan in een zwembad loopt naar beneden met een hellingsgetal van', g: [35, 80] },
  { t: 'Een loopplank naar een woonboot heeft een hellingsgetal van', g: [10, 30] },
];
const PROCENT = [
  { t: 'Een fietsapp laat zien dat een klim een hellingspercentage heeft van', p: [3, 18] },
  {
    t: 'Een tandradbaan in de bergen klimt op het steilste stuk met een hellingspercentage van',
    p: [15, 40],
  },
  {
    t: 'Op een langlaufroute staat bij een afdaling een bordje met een hellingspercentage van',
    p: [4, 12],
  },
];
function s298hellingshoek() {
  const soort = pick(['getal', 'procent', 'verplaatsing']);
  let g, tekst, stappen, extra;
  if (soort === 'getal') {
    const c = pick(GETAL);
    g = ri(c.g[0], c.g[1]) / 100;
    tekst = `${c.t} ${d(g)}.`;
    stappen = [];
  } else if (soort === 'procent') {
    const c = pick(PROCENT),
      p = ri(c.p[0], c.p[1]);
    g = p / 100;
    tekst = `${c.t} ${p}%.`;
    stappen = [`Een hellingspercentage van ${p}% is een hellingsgetal van ${d(g)}.`];
    extra = p;
  } else {
    const drone = coin(),
      [h, x] = until(
        () => (drone ? [ri(5, 40), ri(20, 120)] : [ri(15, 45) * 10, ri(50, 130) * 10]),
        ([h, x]) => h / x > tan(5) && h / x < tan(60),
      );
    g = h / x;
    tekst = drone
      ? `Een drone vliegt in een rechte lijn schuin omhoog. Hij gaat ${h} meter omhoog terwijl hij horizontaal ${x} meter aflegt.`
      : `Een stoeltjeslift brengt skiërs ${h} meter omhoog over een horizontale afstand van ${x} meter.`;
    stappen = [`hellingsgetal = {verticaal/horizontaal} = {${h}/${x}}`];
    extra = [h, x];
  }
  const a = atan(g),
    fs = [AF('hellingshoek =', a, 1, '°')],
    gt = soort === 'verplaatsing' ? `{${extra[0]}/${extra[1]}}` : d(g);
  return {
    q: T(`${tekst} Bereken de {{hellingshoek|hellingshoek}}.${needRound(fs)}`),
    fields: fs,
    hint: `Zoek je de hoek bij een hellingsgetal, dan gebruik je tan⁻¹.${soort === 'procent' ? ' Zet het hellingspercentage eerst om in een hellingsgetal.' : soort === 'verplaatsing' ? ' Het hellingsgetal is de verticale verplaatsing gedeeld door de horizontale.' : ''}`,
    steps: [
      ...stappen,
      `tan(hellingshoek) = ${gt} geeft hellingshoek = tan⁻¹(${gt}) ≈ ${af(a, 1)}°`,
    ],
    traps: [
      soort === 'procent' &&
        trap(
          'percentage-niet-omgezet',
          `Een hellingspercentage van ${extra}% is een hellingsgetal van ${d(g)}. Reken dat eerst om, en gebruik dan tan⁻¹.`,
          als(0, atan(extra), fs[0]),
        ),
      soort === 'verplaatsing' &&
        trap(
          'verplaatsingen-omgedraaid',
          'Je hebt de verplaatsingen omgedraaid. Het hellingsgetal is de verticale verplaatsing gedeeld door de horizontale.',
          als(0, atan(1 / g), fs[0]),
        ),
      trap(
        'tan-in-plaats-van-inverse',
        TAN_INV,
        als(0, tan(g), fs[0]),
        soort === 'procent' ? als(0, tan(extra), fs[0]) : null,
      ),
      trap('rekenmachine-in-radialen', RAD, als(0, Math.atan(g), fs[0])),
    ].filter(Boolean),
    v: () => near(Math.sin(rad(a)) / Math.cos(rad(a)), g, 1e-9),
  };
}

// Een hoek in een rechthoekige driehoek met tan⁻¹ uit de twee rechthoekszijden. Met tweede ook de
// andere scherpe hoek, met de hoekensom. o is het aantal velden vóór dat van de hoek.
function hoekVraag(tweede, o = 0) {
  const { L, R, A, B, over, aan, stand } = driehoek(),
    heel = coin(),
    [p, q] = until(
      () => (heel ? [ri(3, 15), ri(3, 15)] : [ri(20, 120) / 10, ri(20, 120) / 10]),
      ([p, q]) => p !== q && p / q <= 5 && q / p <= 5,
    ),
    // p is de aanliggende en q de overstaande rechthoekszijde van ∠A.
    hA = atan(q / p),
    hB = 90 - hA,
    fs = [AF(`∠${A} =`, hA, 1, '°'), ...(tweede ? [AF(`∠${B} =`, hB, 1, '°')] : [])],
    f0 = fs[0],
    f1 = fs[1];
  return {
    q: `In △${L} is ∠${R} = 90°, ${aan} = ${d(p)} cm en ${over} = ${d(q)} cm. Bereken ∠${A}${tweede ? ` en ∠${B}` : ''}.`,
    fig: goniTri({
      L,
      recht: R,
      maten: { [aan]: p, [over]: q },
      stand,
      labels: { [aan]: `${d(p)} cm`, [over]: `${d(q)} cm` },
      boog: { at: A, t: '' },
    }),
    fields: fs,
    hint: `Welke rechthoekszijde ligt tegenover ∠${A}, en welke ligt ertegenaan? Bereken ∠${A} met tan⁻¹.${tweede ? ' De hoeken van een driehoek zijn samen 180°.' : ''}`,
    steps: [
      `tan(∠${A}) = {${over}/${aan}} = {${d(q)}/${d(p)}} geeft ∠${A} = tan⁻¹({${d(q)}/${d(p)}}) ≈ ${af(hA, 1)}°`,
      ...(tweede ? [`∠${B} = 180° - 90° - ${tus(hA)}° ≈ ${af(hB, 1)}° (hoekensom driehoek)`] : []),
    ],
    traps: [
      trap(
        'overstaand-aanliggend-verwisseld',
        `Je hebt overstaand en aanliggend verwisseld. tan(∠${A}) is de zijde tegenover ∠${A} gedeeld door de zijde tegen ∠${A} aan.`,
        als(o, hB, f0),
        tweede ? als(o + 1, hA, f1) : null,
      ),
      trap('tan-in-plaats-van-inverse', TAN_INV, als(o, tan(q / p), f0)),
      trap('rekenmachine-in-radialen', RAD, als(o, Math.atan(q / p), f0)),
      tweede && trap('te-vroeg-afgerond', VROEG, als(o + 1, 90 - rd(hA, 0), f1)),
      tweede &&
        trap(
          'rechte-hoek-vergeten',
          'De drie hoeken van een driehoek zijn samen 180°, en de rechte hoek is er een van. Trek die er ook af.',
          als(o + 1, 180 - hA, f1),
        ),
    ].filter(Boolean),
    // Beide hoeken apart narekenen met atan2 uit de zijden, en de hoekensom van de twee scherpe hoeken.
    v: () =>
      near(deg(Math.atan2(q, p)), hA, 1e-9) &&
      near(deg(Math.atan2(p, q)), hB, 1e-9) &&
      near(deg(Math.atan2(q, p)) + deg(Math.atan2(p, q)), 90, 1e-9),
  };
}
function s299hoek() {
  const b = hoekVraag(true);
  return { ...b, q: T(`${b.q}${needRound(b.fields)}`) };
}

// Een rechthoekszijde met de tangens. Met boven staat de gevraagde zijde boven in de breuk: dat is de
// overstaande rechthoekszijde, en dan vermenigvuldig je. Anders staat ze onder: de aanliggende, en dan
// deel je. o is het aantal velden vóór dat van de zijde.
function zijdeVraag(boven, o = 0) {
  const { L, R, A, over, aan, stand } = driehoek(),
    a = hoek(),
    k = lengte(),
    [gevraagd, bekend] = boven ? [over, aan] : [aan, over],
    x = boven ? k * tan(a) : k / tan(a),
    f = AF(`${gevraagd} =`, x, 1, 'cm');
  return {
    q: `In △${L} is ∠${R} = 90°, ∠${A} = ${gr(a)} en ${bekend} = ${d(k)} cm. Bereken ${gevraagd}.`,
    fig: goniTri({
      L,
      recht: R,
      maten: { [bekend]: k },
      hoeken: { [A]: a },
      stand,
      labels: { [bekend]: `${d(k)} cm` },
      boog: { at: A, t: gr(a) },
    }),
    fields: [f],
    hint: T(
      `Welke zijde is de overstaande rechthoekszijde van ∠${A}, en welke de aanliggende? Schrijf tan(∠${A}) als breuk en zet die in een {{verhoudingstabel|verhoudingstabel}} met tan(${gr(a)}) boven 1.`,
    ),
    steps: [
      H(
        T(`tan(∠${A}) = {${over}/${aan}} geeft `) +
          (boven
            ? vt([`tan(${gr(a)})`, over], ['1', d(k)])
            : vt([`tan(${gr(a)})`, d(k)], ['1', aan])),
      ),
      boven
        ? `${over} = ${d(k)} tan(${gr(a)}) ≈ ${af(x, 1)} cm`
        : `${aan} = {${d(k)}/tan(${gr(a)})} ≈ ${af(x, 1)} cm`,
    ],
    traps: [
      boven
        ? trap(
            'gedeeld-in-plaats-van-vermenigvuldigd',
            `Je hebt gedeeld. ${over} staat boven in de breuk, net als tan(${gr(a)}) in de tabel. Dan vermenigvuldig je: ${over} = ${d(k)} · tan(${gr(a)}).`,
            als(o, k / tan(a), f),
          )
        : trap(
            'vermenigvuldigd-in-plaats-van-gedeeld',
            `Je hebt vermenigvuldigd. ${aan} staat onder in de breuk, net als 1 in de tabel. Dan deel je: ${aan} = ${d(k)} : tan(${gr(a)}).`,
            als(o, k * tan(a), f),
          ),
      trap('rekenmachine-in-radialen', RAD, als(o, boven ? k * Math.tan(a) : k / Math.tan(a), f)),
    ].filter(Boolean),
    // Met atan2 de hoek terugrekenen uit de overstaande en de aanliggende zijde.
    v: () => near(Math.atan2(boven ? x : k, boven ? k : x), rad(a), 1e-9),
  };
}
function s300overstaand() {
  const b = zijdeVraag(true);
  return { ...b, q: T(`${b.q}${needRound(b.fields)}`) };
}
function s301aanliggend() {
  const b = zijdeVraag(false);
  return { ...b, q: T(`${b.q}${needRound(b.fields)}`) };
}

// 302: kies tan of tan⁻¹ en reken het uit: een hoek, of een zijde boven of onder in de breuk.
function s302kiezen() {
  const soort = pick(['hoek', 'boven', 'onder']),
    inv = soort === 'hoek',
    b = inv ? hoekVraag(false, 1) : zijdeVraag(soort === 'boven', 1),
    keuze = {
      sel: ['tan', 'tan⁻¹'],
      a: inv ? 'tan⁻¹' : 'tan',
      pre: 'Je gebruikt',
      label: 'tan of tan⁻¹',
    };
  return {
    ...b,
    q: T(`${b.q} Kies eerst of je tan of tan⁻¹ nodig hebt.${needRound(b.fields)}`),
    fields: [keuze, { ...b.fields[0], br: true }],
    hint: 'Zoek je een hoek, dan gebruik je tan⁻¹. Weet je de hoek en zoek je een zijde, dan gebruik je tan.',
    steps: [
      inv
        ? 'Je zoekt een hoek en je kent twee rechthoekszijden, dus je gebruikt tan⁻¹.'
        : 'Je kent de hoek en zoekt een zijde, dus je gebruikt tan.',
      ...b.steps,
    ],
    traps: [
      {
        id: 'tan-en-inverse-verward',
        f: (v) => v[0] === (inv ? 'tan' : 'tan⁻¹'),
        m: inv
          ? 'Je zoekt een hoek. Dan gebruik je tan⁻¹: dat geeft bij een tangens de hoek.'
          : 'Je kent de hoek al en zoekt een zijde. Dan gebruik je tan van die hoek.',
      },
      ...b.traps,
    ],
  };
}

// 303 en 304: hoogte of afstand uit een kijkhoek, met een eigen schets. top is wat je ziet, kort is
// hoe het daarna heet en voet is het punt op de grond waar je de afstand toe meet.
const KIJK = [
  {
    intro: 'Je kijkt naar een windturbine.',
    top: 'de as van de wieken',
    kort: 'de as',
    voet: 'de voet van de mast',
    x: () => ri(80, 140),
    hoek: [30, 45],
  },
  {
    intro: 'In een sporthal staat een klimwand.',
    top: 'de bovenkant van de wand',
    kort: 'de bovenkant',
    voet: 'de wand',
    x: () => ri(60, 100) / 10,
    hoek: [40, 60],
  },
  {
    intro: 'Een drone hangt stil boven een grasveld.',
    top: 'de drone',
    kort: 'de drone',
    voet: 'de plek recht onder de drone',
    x: () => ri(20, 60),
    hoek: [20, 50],
  },
];
// Een hoogte met één decimaal, zodat de vraag een mooi getal noemt.
const opEen = (x) => rd(x, 1);
const hoofdletter = (s) => s[0].toUpperCase() + s.slice(1);
function s303kijkhoek() {
  const s = pick(KIJK),
    a = ri(s.hoek[0], s.hoek[1]),
    hoogte = coin(),
    x = hoogte ? s.x() : 0,
    h = hoogte ? x * tan(a) : opEen(s.x() * tan(a)),
    afstand = hoogte ? x : h / tan(a),
    f = AF(hoogte ? 'hoogte =' : 'afstand =', hoogte ? h : afstand, 1, 'meter'),
    // J is de plek waar je kijkt, V het punt op de grond onder T, en T wat je ziet.
    fig = goniTri({
      L: 'JVT',
      recht: 'V',
      maten: { JV: afstand },
      hoeken: { J: a },
      stand: pick([0, 4]),
      labels: hoogte ? { JV: `${d(x)} m` } : { VT: `${d(h)} m` },
      boog: { at: 'J', t: gr(a) },
    });
  const zin = hoogte
    ? `${s.intro} Vanaf een punt op de grond, ${d(x)} meter van ${s.voet}, zie je ${s.top} onder een hoek van ${gr(a)} met de grond. Bereken hoe hoog ${s.kort} boven de grond is.`
    : `${s.intro} ${hoofdletter(s.kort)} is ${d(h)} meter boven de grond. Vanaf een punt op de grond zie je ${s.kort} onder een hoek van ${gr(a)} met de grond. Bereken hoe ver dat punt van ${s.voet} is.`;
  return {
    q: T(
      `${zin} In de schets is J dat punt op de grond, T is ${s.kort} en V is het punt op de grond recht onder T.${needRound([f])}`,
    ),
    fig,
    fields: [f],
    hint: T(
      `In △JVT is ∠V = 90°. Schrijf tan(∠J) als breuk met de zijden, en gebruik een {{verhoudingstabel|verhoudingstabel}} met tan(${gr(a)}) boven 1.`,
    ),
    steps: [
      H(
        T('tan(∠J) = {VT/JV} geeft ') +
          (hoogte
            ? vt([`tan(${gr(a)})`, 'VT'], ['1', d(x)])
            : vt([`tan(${gr(a)})`, d(h)], ['1', 'JV'])),
      ),
      hoogte
        ? `VT = ${d(x)} tan(${gr(a)}) ≈ ${af(h, 1)} meter`
        : `JV = {${d(h)}/tan(${gr(a)})} ≈ ${af(afstand, 1)} meter`,
    ],
    traps: [
      hoogte
        ? trap(
            'gedeeld-in-plaats-van-vermenigvuldigd',
            `Je hebt gedeeld. VT staat boven in de breuk, net als tan(${gr(a)}) in de tabel. Dan vermenigvuldig je: VT = ${d(x)} · tan(${gr(a)}).`,
            als(0, x / tan(a), f),
          )
        : trap(
            'vermenigvuldigd-in-plaats-van-gedeeld',
            `Je hebt vermenigvuldigd. JV staat onder in de breuk, net als 1 in de tabel. Dan deel je: JV = ${d(h)} : tan(${gr(a)}).`,
            als(0, h * tan(a), f),
          ),
      trap('rekenmachine-in-radialen', RAD, als(0, hoogte ? x * Math.tan(a) : h / Math.tan(a), f)),
    ].filter(Boolean),
    v: () => near(deg(Math.atan2(h, afstand)), a, 1e-9),
  };
}

// 304: met ooghoogte. Je kijkt vanaf je ogen in O, J zijn je voeten. P ligt op VT, even hoog als O. In
// de schets is de ooghoogte groter dan op schaal, zodat je hem kunt lezen.
const KIJK_OOG = [
  {
    intro: 'In een sporthal staat een klimwand.',
    top: 'de bovenkant van de wand',
    kort: 'de bovenkant',
    voet: 'de wand',
    x: () => ri(60, 100) / 10,
    hoek: [40, 58],
  },
  {
    intro: 'In een natuurgebied staat een uitkijktoren.',
    top: 'het dak van de toren',
    kort: 'het dak',
    voet: 'de toren',
    x: () => ri(10, 30),
    hoek: [30, 50],
  },
  {
    intro: 'Op de kermis staat een reuzenrad.',
    top: 'het hoogste punt van het rad',
    kort: 'het hoogste punt',
    voet: 'het rad',
    x: () => ri(30, 60),
    hoek: [25, 45],
  },
];
const OOG = [1.48, 1.55, 1.62, 1.65, 1.68, 1.72, 1.75, 1.78, 1.84];
function s304ooghoogte() {
  const s = pick(KIJK_OOG),
    a = ri(s.hoek[0], s.hoek[1]),
    oog = pick(OOG),
    hoogte = coin(),
    // pt is PT, het stuk boven je ooghoogte; x is de afstand OP = JV.
    x0 = s.x(),
    H0 = opEen(x0 * tan(a) + oog),
    x = hoogte ? x0 : (H0 - oog) / tan(a),
    pt = hoogte ? x * tan(a) : H0 - oog,
    hTot = pt + oog,
    f = AF(hoogte ? 'hoogte =' : 'afstand =', hoogte ? hTot : x, 1, 'meter'),
    oogF = Math.max(oog, hTot * 0.15),
    tF = oogF + pt,
    pts = { V: [0, 0], T: [0, tF], P: [0, oogF], O: [x, oogF], J: [x, 0] },
    zijden = [
      { a: 'J', b: 'O', t: `${d(oog)} m` },
      { a: 'V', b: 'J', t: hoogte ? `${d(x)} m` : '' },
      { a: 'V', b: 'T', t: hoogte ? '' : `${d(H0)} m` },
    ],
    desc =
      `Schets. T is ${s.kort}, V het punt op de grond eronder, en VT is een rechte lijn omhoog. J is de plek waar je staat en O zijn je ogen, recht boven J. ` +
      `P ligt op VT, even hoog als O. De gestippelde lijn OP is horizontaal, met de rechte hoek bij P. De lijn OT is je kijklijn. ` +
      `Lengtes: JO = ${d(oog)} m en ${hoogte ? `VJ = ${d(x)} m` : `VT = ${d(H0)} m`}. Hoek POT heeft een boogje met ${gr(a)}.`,
    fig = goniFig({
      pts,
      lijnen: ['VJ', 'JO', 'OT', 'VT'],
      stippel: ['OP'],
      rechts: [{ at: 'P', p: 'O', q: 'T' }],
      bogen: [{ at: 'O', p: 'P', q: 'T', t: gr(a) }],
      zijden,
      desc,
    });
  const zin = hoogte
    ? `${s.intro} Je staat ${d(x)} meter van ${s.voet}. Je ogen zijn ${d(oog)} meter boven de grond. Je ziet ${s.top} onder een hoek van ${gr(a)} met de horizontale lijn door je ogen. Bereken hoe hoog ${s.kort} boven de grond is.`
    : `${s.intro} ${hoofdletter(s.kort)} is ${d(H0)} meter boven de grond. Je ogen zijn ${d(oog)} meter boven de grond. Je ziet ${s.kort} onder een hoek van ${gr(a)} met de horizontale lijn door je ogen. Bereken hoe ver je van ${s.voet} staat.`;
  const tabel = hoogte
    ? vt([`tan(${gr(a)})`, 'PT'], ['1', d(x)])
    : vt([`tan(${gr(a)})`, d(rd(pt, 2))], ['1', 'OP']);
  return {
    q: T(
      `${zin} In de schets sta je in J en zijn je ogen in O. T is ${s.kort}, V is het punt op de grond recht onder T, en P ligt op VT, even hoog als je ogen.${needRound([f])}`,
    ),
    fig,
    fields: [f],
    hint: hoogte
      ? `Reken in △OPT met ∠P = 90°. Bereken eerst PT met de tangens, en tel daarna je ooghoogte erbij op.`
      : `PT is de hoogte min je ooghoogte. Reken daarna in △OPT met ∠P = 90° en de tangens.`,
    steps: hoogte
      ? [
          `OP = JV = ${d(x)} meter`,
          H(T('tan(∠O) = {PT/OP} geeft ') + tabel),
          `PT = ${d(x)} tan(${gr(a)}) = ${tus(pt)} meter`,
          `VT = PT + PV = ${tus(pt)} + ${d(oog)} ≈ ${af(hTot, 1)} meter`,
        ]
      : [
          `PT = VT - PV = ${d(H0)} - ${d(oog)} = ${d(rd(pt, 2))} meter`,
          H(T('tan(∠O) = {PT/OP} geeft ') + tabel),
          `OP = {${d(rd(pt, 2))}/tan(${gr(a)})} ≈ ${af(x, 1)} meter`,
          `Je staat dus ongeveer ${af(x, 1)} meter van ${s.voet}.`,
        ],
    traps: hoogte
      ? [
          trap(
            'ooghoogte-vergeten',
            `Dit is PT, het stuk boven je ogen. Tel je ooghoogte van ${d(oog)} meter er nog bij op.`,
            als(0, pt, f),
          ),
          trap('te-vroeg-afgerond', VROEG, als(0, rd(pt, 1) + oog, f), als(0, rd(pt, 0) + oog, f)),
          trap(
            'gedeeld-in-plaats-van-vermenigvuldigd',
            `Je hebt gedeeld. PT staat boven in de breuk, net als tan(${gr(a)}) in de tabel. Dan vermenigvuldig je: PT = ${d(x)} · tan(${gr(a)}).`,
            als(0, x / tan(a) + oog, f),
          ),
          trap('rekenmachine-in-radialen', RAD, als(0, x * Math.tan(a) + oog, f)),
        ].filter(Boolean)
      : [
          trap(
            'ooghoogte-vergeten',
            `Je ogen zijn al ${d(oog)} meter hoog. In △OPT is PT de hoogte min je ooghoogte.`,
            als(0, H0 / tan(a), f),
          ),
          trap(
            'vermenigvuldigd-in-plaats-van-gedeeld',
            `Je hebt vermenigvuldigd. OP staat onder in de breuk, net als 1 in de tabel. Dan deel je: OP = PT : tan(${gr(a)}).`,
            als(0, pt * tan(a), f),
          ),
          trap('rekenmachine-in-radialen', RAD, als(0, pt / Math.tan(a), f)),
        ].filter(Boolean),
    // De hoek terugrekenen uit de hoogte boven je ogen en de afstand.
    v: () => near(deg(Math.atan2(hTot - oog, x)), a, 1e-9),
  };
}

export default {
  slug: 'tangens',
  title: 'Tangens',
  intro:
    'Bij een hellingshoek hoort een hellingsgetal: de tangens van de hoek. Hier leer je met tan en tan⁻¹ een verplaatsing, een hellingshoek, een hoek of een zijde in een rechthoekige driehoek berekenen.',
  description:
    'Tangens oefenen: hellingshoek, tan en tan⁻¹, overstaande en aanliggende rechthoekszijde, een hoek of zijde berekenen. Havo 3, gratis met uitleg en uitwerkingen.',
  videos: {},
  // Alleen de toetsen tan en tan⁻¹, met √, x² en ANS (#359).
  rek: 'tan',
  skills: [
    [295, 'De tangens van een hoek', s295tangens],
    [296, 'Zijden benoemen bij een hoek', s296zijden],
    [297, 'Een verplaatsing berekenen', s297verplaatsing],
    [298, 'Een hellingshoek berekenen', s298hellingshoek],
    [299, 'Een hoek berekenen', s299hoek],
    [300, 'De overstaande rechthoekszijde berekenen', s300overstaand],
    [301, 'De aanliggende rechthoekszijde berekenen', s301aanliggend],
    [302, 'Kiezen tussen tan en tan⁻¹', s302kiezen],
    [303, 'Hoogte of afstand uit een kijkhoek', s303kijkhoek],
    [304, 'Een kijkhoek met ooghoogte', s304ooghoogte],
  ],
  learn: [
    {
      t: 'Tangens en hellingshoek',
      p: [
        'De {{=hellingshoek|hellingshoek}} is de hoek tussen een helling en de horizontale grond. Bij elke hellingshoek hoort een vast {{hellingsgetal|hellingsgetal}}. Dat getal heet de {{=tangens|tangens}} van de hoek: tan(hellingshoek) = hellingsgetal.',
        'De tangens van een hoek reken je uit met de toets tan van de Rekenhulp. De Rekenhulp rekent altijd in graden. Gebruik je een rekenmachine, zet die dan ook op graden.',
      ],
      ex: {
        q: T(
          'Een pad heeft een hellingshoek van 7°. Hoeveel meter stijgt het pad over een horizontale afstand van 80 meter?',
        ),
        steps: [
          'Het hellingsgetal is tan(7°).',
          H(vt(['tan(7°)', 'verticaal'], ['1', '80'])),
          'verticaal = 80 tan(7°) ≈ 9,8 meter',
        ],
      },
      watch:
        'Rond een tussenwaarde niet af als je er nog mee verder rekent. Gebruik de uitkomst die nog op de Rekenhulp staat.',
    },
    {
      t: 'Een hellingshoek berekenen',
      p: [
        'Ken je het hellingsgetal, dan vind je de hellingshoek met tan⁻¹. Dat werkt andersom dan tan: tan(hellingshoek) = 0,25 geeft hellingshoek = tan⁻¹(0,25) ≈ 14,0°. Een hoek rond je af op één decimaal.',
        'Een hellingspercentage zet je eerst om in een hellingsgetal: 8% is een hellingsgetal van 0,08.',
      ],
      watch: 'Zoek je een hoek, gebruik dan tan⁻¹. Weet je de hoek al, gebruik dan tan.',
    },
    {
      t: 'Zijden bij een hoek',
      p: [
        'In een rechthoekige driehoek ligt de schuine zijde tegenover de rechte hoek. De andere twee zijden zijn de rechthoekszijden. Bij een scherpe hoek, zoals ∠A, ligt de ene rechthoekszijde tegenover ∠A: de {{=overstaande-rechthoekszijde|overstaande rechthoekszijde}}. De andere ligt tegen ∠A aan: de {{=aanliggende-rechthoekszijde|aanliggende rechthoekszijde}}.',
        'In een rechthoekige driehoek is tan(∠A) de overstaande rechthoekszijde gedeeld door de aanliggende rechthoekszijde.',
      ],
      ex: {
        q:
          T('In △ABC is ∠C = 90°. Welke zijden horen bij ∠A?') +
          goniTri({
            L: 'ABC',
            maten: { AC: 8, BC: 5 },
            labels: { AC: 'aanliggend', BC: 'overstaand', AB: 'schuin' },
            boog: { at: 'A', t: '' },
          }),
        steps: [
          'BC ligt tegenover ∠A: de overstaande rechthoekszijde.',
          'AC ligt tegen ∠A aan: de aanliggende rechthoekszijde.',
          'AB ligt tegenover de rechte hoek: de schuine zijde.',
          'tan(∠A) = {BC/AC}',
        ],
      },
      watch:
        'Bij de andere scherpe hoek is het andersom: de overstaande zijde van ∠A is de aanliggende zijde van ∠B.',
    },
    {
      t: 'Een hoek berekenen',
      p: [
        'Ken je de twee rechthoekszijden, dan bereken je een scherpe hoek met tan⁻¹. De derde hoek vind je met de hoekensom: de hoeken van een driehoek zijn samen 180°.',
      ],
      ex: {
        q: T('In △ABC is ∠C = 90°, AC = 7 en BC = 4. Bereken ∠A en ∠B.'),
        steps: [
          'tan(∠A) = {BC/AC} = {4/7} geeft ∠A = tan⁻¹({4/7}) ≈ 29,7°',
          '∠B = 180° - 90° - 29,74...° ≈ 60,3° (hoekensom driehoek)',
        ],
      },
      watch: 'Reken de derde hoek uit met de hoek die nog niet is afgerond.',
    },
    {
      t: 'Een zijde berekenen',
      p: [
        'Ken je een scherpe hoek en een rechthoekszijde, dan bereken je de andere rechthoekszijde met de tangens. Schrijf eerst tan(∠A) als breuk met de letters van de zijden. Zet dat in een verhoudingstabel: tan van de hoek boven 1, en de zijden ernaast.',
        'Staat de zijde die je zoekt boven in de breuk, dan vermenigvuldig je. Staat ze onder in de breuk, dan deel je.',
      ],
      ex: {
        q: T('In △PQR is ∠R = 90°, ∠P = 38° en PR = 6 cm. Bereken QR.'),
        steps: [
          H(T('tan(∠P) = {QR/PR} geeft ') + vt(['tan(38°)', 'QR'], ['1', '6'])),
          'QR = 6 tan(38°) ≈ 4,7 cm',
        ],
      },
      ex2: {
        q: T('In △PQR is ∠R = 90°, ∠P = 38° en QR = 6 cm. Bereken PR.'),
        steps: [
          H(T('tan(∠P) = {QR/PR} geeft ') + vt(['tan(38°)', '6'], ['1', 'PR'])),
          'PR = {6/tan(38°)} ≈ 7,7 cm',
        ],
      },
      watch:
        'Twijfel je of je moet vermenigvuldigen of delen? Kijk of de zijde die je zoekt boven of onder in de breuk staat.',
    },
    {
      t: 'Hoogte uit een kijkhoek',
      p: [
        'Kijk je naar de top van iets hoogs, dan maakt je kijklijn een hoek met de horizontale lijn. Maak eerst een schets met een rechthoekige driehoek en zet de letters bij de hoekpunten.',
        'Kijk je vanaf je ogen en niet vanaf de grond, dan begint de driehoek op de hoogte van je ogen. Tel aan het eind je ooghoogte erbij op.',
      ],
      watch: 'Rond niet tussendoor af. Tel de ooghoogte op bij de waarde die nog niet is afgerond.',
    },
  ],
};
