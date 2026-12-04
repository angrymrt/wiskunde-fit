// Onderwerp: Decimale getallen. Vraaggeneratoren staan bovenaan, de uitleg en de lijst met vraagsoorten onderaan.
// De plaats en de waarde van een cijfer, vergelijken, een getal ertussen, de komma verschuiven, een
// getallenpiramide en de getallenlijn. Afronden staat in een eigen onderwerp. Zoals in de methode:
// × en :, getallen met een komma, en grote getallen met een spatie per drie cijfers.
import { ri, nz, pick, coin, shuffle, near, rd, d, until } from '../math.js';
import { F, MC, group, miss, trap } from './shared.js';
import { T } from '../typeset.js';
import { getallenlijn, piramideFig } from '../getalfiguren.js';
import {
  bouwPiramide,
  losPiramideOp,
  piramideLetters,
  piramideOpen,
  piramideKlopt,
  letterLijst,
} from '../puzzels.js';

// Een getal als tekst, met een komma en vanaf 10 000 een spatie per drie cijfers.
const g = (x) => group(d(x));
const ORD = ['eerste', 'tweede', 'derde', 'vierde', 'vijfde', 'zesde'];
const meer = (k, een, veel) => `${k} ${k === 1 ? een : veel}`;
const figbox = (svg) => `<div class="figbox">${svg}</div>`;

// --- 260 De waarde van een cijfer ---

const PLAATSEN = ['tientallen', 'eenheden', 'tienden', 'honderdsten', 'duizendsten'];
const PLAATS_WAARDE = [10, 1, 0.1, 0.01, 0.001];

function s260waarde() {
  const onder = coin();
  // h is het gehele deel, dec de cijfers achter de komma, p de plaats in PLAATSEN.
  const cijferOp = (h, dec, p) => (p === 0 ? Math.floor(h / 10) : p === 1 ? h % 10 : dec[p - 2]);
  const { h, dec, p } = until(
    () => {
      const h = coin() ? ri(1, 9) : ri(10, 99),
        n = pick([2, 3, 3]),
        dec = Array.from({ length: n }, (_, i) => (i === n - 1 ? ri(1, 9) : ri(0, 9)));
      return { h, dec, p: pick([2, 3, 4, 2, 3, 4, 1, 0]) };
    },
    ({ h, dec, p }) => {
      if (p > dec.length + 1 || (p === 0 && h < 10)) return false;
      const c = cijferOp(h, dec, p);
      if (c === 0) return false;
      // Zonder onderstreping noemt de vraag het cijfer, dus dat staat er maar één keer in.
      const alle = [...String(h).split('').map(Number), ...dec];
      return onder || alle.filter((x) => x === c).length === 1;
    },
  );
  const c = cijferOp(h, dec, p),
    tekst = `${h},${dec.join('')}`,
    x = Number(tekst.replace(',', '.')),
    waarde = rd(c * PLAATS_WAARDE[p], 6),
    lh = String(h).length,
    // De plek van het cijfer in de tekst en tussen alle cijfers.
    idx = p === 0 ? 0 : p === 1 ? lh - 1 : lh + p - 1,
    nr = p === 0 ? 0 : p === 1 ? lh - 1 : lh + p - 2;
  const getal = onder
    ? `<span aria-hidden="true">${tekst.slice(0, idx)}<u>${tekst[idx]}</u>${tekst.slice(idx + 1)}</span><span class="sr">${tekst}, met het ${ORD[nr]} cijfer onderstreept</span>`
    : '';
  const q = onder
    ? `${T('Op welke plaats staat het onderstreepte cijfer in')} ${getal}${T('? En wat is de waarde van dat cijfer?')}`
    : T(`Op welke plaats staat het cijfer ${c} in ${tekst}? En wat is de waarde van dat cijfer?`);
  const buren = [p - 1, p + 1].filter((b) => b >= 0 && b < PLAATSEN.length);
  const plek =
    p === 0
      ? `Het cijfer ${c} staat twee plaatsen vóór de komma, dus bij de tientallen.`
      : p === 1
        ? `Het cijfer ${c} staat direct vóór de komma, dus bij de eenheden.`
        : `Het cijfer ${c} is het ${ORD[p - 2]} cijfer achter de komma, dus het staat bij de ${PLAATSEN[p]}.`;
  return {
    q,
    fields: [
      {
        sel: PLAATSEN,
        a: PLAATSEN[p],
        pre: 'Het cijfer staat bij de',
        label: 'Plaats van het cijfer',
      },
      { ...F('De waarde is', waarde), br: true },
    ],
    hint: 'Tel vanaf de komma. Het eerste cijfer achter de komma staat bij de tienden, het tweede bij de honderdsten en het derde bij de duizendsten. De waarde is het cijfer × de waarde van de plaats.',
    steps: [plek, `De waarde is ${c} × ${d(PLAATS_WAARDE[p])} = ${d(waarde)}.`],
    traps: [
      trap(
        'plaats-verkeerd',
        'Tel de plaatsen vanaf de komma. Het eerste cijfer achter de komma staat bij de tienden (0,1), het tweede bij de honderdsten (0,01) en het derde bij de duizendsten (0,001).',
        (v) => buren.some((b) => v[0] === PLAATSEN[b]),
        miss(
          1,
          buren.map((b) => rd(c * PLAATS_WAARDE[b], 6)),
          waarde,
          1e-9,
        ),
      ),
      p !== 1 &&
        trap(
          'alleen-het-cijfer',
          `Het cijfer ${c} alleen is niet de waarde. Vermenigvuldig het cijfer met de waarde van de plaats, zoals 6 × 0,01 = 0,06.`,
          miss(1, [c], waarde, 1e-9),
        ),
    ].filter(Boolean),
    // Haalt het cijfer met een vermenigvuldiging uit het getal zelf, en kijkt of de waarde daarbij past.
    v: () => {
      const terug = Math.floor(rd(x * 10 ** (p - 1), 6)) % 10;
      return terug === c && near(waarde * 10 ** (p - 1), c, 1e-9);
    },
  };
}

// --- 261 In volgorde van grootte ---

// Een decimaal getal als { heel, dec }: het gehele deel en de cijfers achter de komma als tekst.
const waardeVan = ({ heel, dec }) => Number(`${heel}.${dec}`);
// Zo vergelijkt wie denkt dat meer cijfers achter de komma een groter getal geeft: de cijfers achter
// de komma als heel getal.
const fouteSleutel = (x) => {
  const [w, f = '0'] = d(x).split(',');
  return Number(w) * 1e6 + Number(f);
};

function s261volgorde() {
  const getallen = until(
    () => {
      const heel = ri(0, 12),
        a = ri(1, 7),
        b = a + ri(1, 2);
      return Array.from({ length: 4 }, () => {
        const n = ri(1, 3),
          rest = Array.from({ length: n - 1 }, (_, i) => (i === n - 2 ? ri(1, 9) : ri(0, 9)));
        return { heel, dec: `${pick([a, b])}${rest.join('')}` };
      });
    },
    (xs) => {
      const ws = xs.map(waardeVan),
        lengtes = xs.map((x) => x.dec.length);
      if (new Set(ws).size < 4 || !lengtes.includes(1) || !lengtes.includes(3)) return false;
      const goed = [...ws].sort((p, q) => p - q),
        fout = [...ws].sort((p, q) => fouteSleutel(p) - fouteSleutel(q));
      return goed.some((x, i) => x !== fout[i]);
    },
  );
  const ws = getallen.map(waardeVan),
    goed = [...ws].sort((p, q) => p - q),
    lijst = ws.map(d),
    // Voor de melding: een getal met één decimaal en een met drie, het liefst met het korte groter.
    kort = getallen.find((x) => x.dec.length === 1),
    lang =
      getallen.find((x) => x.dec.length === 3 && waardeVan(x) < waardeVan(kort)) ||
      getallen.find((x) => x.dec.length === 3),
    kortTekst = `${kort.heel},${kort.dec}`;
  const LABELS = ['Kleinste getal', 'Tweede getal', 'Derde getal', 'Grootste getal'];
  const fields = goed.map((x, i) => ({ ...F(i ? '<' : '', x), label: LABELS[i] }));
  return {
    q: T(
      `Zet de getallen ${lijst.slice(0, 3).join('; ')} en ${lijst[3]} in volgorde van grootte. Begin met het kleinste getal.`,
    ),
    fields,
    compact: true,
    hint: 'Vergelijk eerst de gehele delen. Zijn die gelijk, vergelijk dan de cijfers achter de komma van links naar rechts. Je kunt de getallen even lang maken door ze achteraan aan te vullen met 0.',
    steps: [
      `Maak de getallen even lang door ze aan te vullen met 0: ${getallen.map((x) => `${x.heel},${x.dec.padEnd(3, '0')}`).join('; ')}.`,
      'Vergelijk de cijfers achter de komma van links naar rechts. Het eerste cijfer dat verschilt, beslist.',
      goed.map(d).join(' < '),
    ],
    traps: [
      {
        id: 'grootste-eerst',
        f: (v) => goed.every((x, i) => near(v[3 - i], x)),
        m: 'Je begon met het grootste getal. Begin met het kleinste.',
      },
      {
        id: 'meer-decimalen-groter',
        // Ergens staat een getal met meer cijfers achter de komma te laat, zoals bij de foute volgorde.
        f: (v) =>
          v.every(Number.isFinite) &&
          v.some((x, i) => i < 3 && x > v[i + 1] && fouteSleutel(x) < fouteSleutel(v[i + 1])),
        m: `Meer cijfers achter de komma betekent niet dat een getal groter is. Maak de getallen even lang met nullen erachter, zoals ${kortTekst} = ${kortTekst}00. Vergelijk dan ${kortTekst}00 met ${lang.heel},${lang.dec}.`,
      },
    ],
    // Vergelijkt de getallen als tekst, met nullen aangevuld tot even lang, en niet als getal.
    v: () => {
      const sleutel = (x) => `${String(x.heel).padStart(3, '0')},${x.dec.padEnd(3, '0')}`;
      const opTekst = [...getallen].sort((p, q) => (sleutel(p) < sleutel(q) ? -1 : 1));
      return opTekst.every((x, i) => near(waardeVan(x), fields[i].a));
    },
  };
}

// --- 262 Een getal ertussen en precies in het midden ---

function midden() {
  const n = pick([1, 1, 2]),
    s = 10 ** n,
    [A, B] = until(
      () => {
        const A = ri(1, 10 * s - 1);
        return [A, A + pick([1, 1, 2, 3, 4, 5, 6, 7, 8])];
      },
      ([A, B]) => A % 10 !== 0 && B % 10 !== 0,
    ),
    a = rd(A / s, 4),
    b = rd(B / s, 4),
    som = rd(a + b, 4),
    m = rd(som / 2, 4),
    half = rd((b - a) / 2, 4);
  return {
    q: T(`Welk getal ligt precies in het midden tussen ${d(a)} en ${d(b)}?`),
    fields: [F('Het midden is', m)],
    hint: 'Tel de twee getallen op en deel de som door 2.',
    steps: [
      `(${d(a)} + ${d(b)}) : 2 = ${d(som)} : 2 = ${d(m)}`,
      `Controle: ${d(a)} + ${d(half)} = ${d(m)} en ${d(m)} + ${d(half)} = ${d(b)}`,
    ],
    traps: [
      trap(
        'som-niet-gedeeld',
        'Je hebt de getallen opgeteld. Deel de som nog door 2.',
        miss(0, [som], m, 1e-7),
      ),
      trap(
        'verschil-in-plaats-van-midden',
        'Dit is het verschil of de helft ervan. Tel de helft van het verschil nog op bij het kleinste getal.',
        miss(0, [rd(b - a, 4), half], m, 1e-7),
      ),
    ].filter(Boolean),
    v: () => near(m - a, b - m, 1e-9) && a < m && m < b,
  };
}

function ertussen() {
  const n = pick([1, 1, 2]),
    s = 10 ** n,
    A = until(
      () => ri(11, 10 * s - 2),
      (A) => A % 10 !== 0 && (A + 1) % 10 !== 0,
    ),
    a = rd(A / s, 4),
    b = rd((A + 1) / s, 4),
    [k, k2, k3] = [ri(1, 9), ri(1, 9), ri(1, 9)],
    goed = rd((10 * A + k) / (10 * s), 5),
    boven = rd((10 * (A + 1) + k2) / (10 * s), 5),
    onder = rd((10 * A - k3) / (10 * s), 5),
    lang = (x) => `${d(x)}0`,
    opts = [
      T(d(goed)),
      T(d(boven)),
      T(d(onder)),
      T(`Er ligt geen getal tussen ${d(a)} en ${d(b)}.`),
    ];
  const buiten = `Maak de getallen even lang met een nul erachter: ${d(a)} = ${lang(a)} en ${d(b)} = ${lang(b)}. Een getal ertussen is groter dan ${lang(a)} en kleiner dan ${lang(b)}.`;
  return {
    q: T(`Welk getal ligt tussen ${d(a)} en ${d(b)}?`),
    mc: MC(opts, 0),
    hint: 'Zet een nul achter de twee getallen. Dan zie je welke getallen ertussen liggen.',
    steps: [
      `${d(a)} = ${lang(a)} en ${d(b)} = ${lang(b)}`,
      `Tussen ${lang(a)} en ${lang(b)} liggen ${d(rd((10 * A + 1) / (10 * s), 5))}, ${d(rd((10 * A + 2) / (10 * s), 5))}, ... tot en met ${d(rd((10 * A + 9) / (10 * s), 5))}.`,
      `Dus ${d(goed)} ligt ertussen.`,
    ],
    traps: [
      {
        id: 'geen-getal-ertussen',
        f: (v) => v[0] === opts[3],
        m: `Tussen twee decimale getallen ligt altijd een getal. Zet er een nul achter: tussen ${lang(a)} en ${lang(b)} liggen nog negen getallen.`,
      },
      {
        id: 'buiten-de-getallen',
        f: (v) => v[0] === opts[1] || v[0] === opts[2],
        m: buiten,
      },
    ],
    // Rekent met hele getallen: alles keer 10s.
    v: () => {
      const z = (x) => Math.round(x * 10 * s);
      return (
        z(goed) > z(a) && z(goed) < z(b) && [boven, onder].every((x) => z(x) > z(b) || z(x) < z(a))
      );
    },
  };
}

function geheleGetallen() {
  const [A, B] = until(
    () => {
      const A = ri(-60, 80);
      return [A, A + ri(15, 95)];
    },
    ([A, B]) => A % 10 !== 0 && B % 10 !== 0,
  );
  const a = A / 10,
    b = B / 10,
    eerste = Math.ceil(a),
    laatste = Math.floor(b),
    aantal = laatste - eerste + 1,
    rij = Array.from({ length: aantal }, (_, i) => eerste + i);
  return {
    q: T(`Hoeveel gehele getallen liggen er tussen ${d(a)} en ${d(b)}?`),
    fields: [F('Aantal gehele getallen:', aantal)],
    hint: 'Zoek het eerste gehele getal dat groter is dan het kleinste getal, en het laatste dat kleiner is dan het grootste getal. Schrijf ze op en tel.',
    steps: [
      `Het eerste gehele getal na ${d(a)} is ${eerste}. Het laatste gehele getal vóór ${d(b)} is ${laatste}.`,
      aantal <= 10 ? rij.join(', ') : `${rij.slice(0, 3).join(', ')}, ..., ${laatste}`,
      `Het aantal is ${laatste} - ${eerste} + 1 = ${aantal}.`,
    ],
    traps: [
      trap(
        'verkeerd-geteld',
        `Schrijf de gehele getallen op en tel ze. Het eerste is ${eerste < 0 ? `−${-eerste}` : eerste} en het laatste is ${laatste < 0 ? `−${-laatste}` : laatste}.${eerste < 0 && laatste > 0 ? ' Vergeet 0 niet.' : ''}`,
        miss(0, [aantal - 1, aantal + 1], aantal, 1e-9),
      ),
    ].filter(Boolean),
    // Telt elk geheel getal in de buurt na.
    v: () => {
      let n = 0;
      for (let z = Math.floor(a) - 1; z <= Math.ceil(b) + 1; z++) if (z > a && z < b) n++;
      return n === aantal;
    },
  };
}

function s262tussen() {
  const k = ri(0, 4);
  return k < 2 ? midden() : k < 4 ? ertussen() : geheleGetallen();
}

// --- 263 De komma verschuiven ---

// Verschuift de komma in de tekst van een getal k plaatsen naar rechts (k < 0: naar links), met
// nullen erbij waar dat nodig is. Rekent met de cijfers en niet met × of :, voor de controle v.
function schuifKomma(x, k) {
  const [w, f = ''] = String(x).split('.');
  let cijfers = w + f,
    komma = w.length + k;
  if (komma < 0) {
    cijfers = '0'.repeat(-komma) + cijfers;
    komma = 0;
  }
  if (komma > cijfers.length) cijfers += '0'.repeat(komma - cijfers.length);
  return Number(`${cijfers.slice(0, komma) || '0'}.${cijfers.slice(komma) || '0'}`);
}

function s263komma() {
  const soort = pick(['reken', 'reken', 'reken', 'begin', 'factor']),
    keer = coin();
  const { m, e, k } = until(
    () => ({ m: ri(11, 9999), e: ri(0, 3), k: ri(1, 4) }),
    ({ m, e, k }) => m % 10 !== 0 && (keer ? m * 10 ** (k - e) < 1e7 : e + k <= 6),
  );
  const x = rd(m / 10 ** e, 6),
    f = 10 ** k,
    y = keer ? rd(x * f, 6) : rd(x / f, 6),
    op = keer ? '×' : ':',
    inv = keer ? ':' : '×',
    dir = keer ? 'rechts' : 'links',
    [gx, gf, gy] = [g(x), g(f), g(y)],
    plaats = (j) => meer(j, 'plaats', 'plaatsen'),
    // Een getal na j plaatsen verschuiven, de goede kant op of de verkeerde.
    schuif = (z, j) => rd(z * 10 ** j, 9),
    nullen = [k - 1, k + 1].filter((j) => j >= 1),
    RICHTING = keer
      ? 'Bij × 10, × 100, × 1000, ... wordt het getal groter. De komma gaat dan naar rechts.'
      : 'Bij : 10, : 100, : 1000, ... wordt het getal kleiner. De komma gaat dan naar links.',
    // Het woord nullen mag niet in de vraag, de hint of de uitwerking: de test zoekt daar naar null.
    AANTAL = `Bij ${op} ${gf} gaat de komma ${plaats(k)} naar ${dir}: één plaats voor elke 0 in ${gf}.`;
  const kant = keer ? 1 : -1;
  let q, antw, steps, traps, check;
  if (soort === 'reken') {
    q = `Bereken ${gx} ${op} ${gf}.`;
    antw = F(`${gx} ${op} ${gf} =`, y);
    steps = [AANTAL, `${gx} ${op} ${gf} = ${gy}`];
    traps = [
      trap('komma-verkeerde-kant', RICHTING, miss(0, [schuif(x, -kant * k)], y, 1e-12)),
      trap(
        'aantal-nullen-verkeerd',
        AANTAL,
        miss(
          0,
          nullen.map((j) => schuif(x, kant * j)),
          y,
          1e-12,
        ),
      ),
      keer &&
        e > 0 &&
        trap(
          'nullen-erachter-gezet',
          `Zet je nullen achter een kommagetal, dan blijft het even groot: ${gx} en ${gx}${'0'.repeat(k)} zijn hetzelfde getal. Verschuif de komma ${plaats(k)} naar rechts.`,
          miss(0, [x], y, 1e-12),
        ),
    ];
    check = (a) => near(schuifKomma(x, kant * k), a, 1e-9);
  } else if (soort === 'begin') {
    q = `Welk getal hoort op de puntjes? ... ${op} ${gf} = ${gy}`;
    antw = F('Op de puntjes staat', x);
    steps = [
      `Reken terug met het omgekeerde: ${gy} ${inv} ${gf} = ${gx}`,
      `Controle: ${gx} ${op} ${gf} = ${gy}`,
    ];
    traps = [
      trap(
        'komma-verkeerde-kant',
        `Reken terug met het omgekeerde. Het omgekeerde van ${op} ${gf} is ${inv} ${gf}.`,
        miss(0, [schuif(y, kant * k)], x, 1e-12),
      ),
      trap(
        'aantal-nullen-verkeerd',
        AANTAL,
        miss(
          0,
          nullen.map((j) => schuif(y, -kant * j)),
          x,
          1e-12,
        ),
      ),
    ];
    check = (a) => near(schuifKomma(a, kant * k), y, 1e-9);
  } else {
    q = `Welk getal hoort op de puntjes? ${gx} ${op} ... = ${gy}`;
    antw = F('Op de puntjes staat', f);
    steps = [
      `Van ${gx} naar ${gy} is de komma ${plaats(k)} naar ${dir} gegaan.`,
      k === 1
        ? `Eén plaats naar ${dir} is ${op} 10.`
        : `Eén plaats naar ${dir} is ${op} 10, dus ${k} plaatsen is ${op} ${gf}.`,
    ];
    traps = [
      trap(
        'aantal-nullen-verkeerd',
        `Tel hoeveel plaatsen de komma is verschoven. Zoveel nullen heeft het getal op de puntjes.`,
        miss(
          0,
          nullen.map((j) => 10 ** j),
          f,
          1e-12,
        ),
      ),
    ];
    check = (a) => near(schuifKomma(x, kant * Math.round(Math.log10(a))), y, 1e-9);
  }
  return {
    q: T(q),
    fields: [antw],
    hint: `Bij ${op} 10, ${op} 100, ${op} 1000, ... gaat de komma naar ${dir}: één plaats voor elke 0. Is er geen cijfer meer, vul dan aan met 0.`,
    steps,
    traps: traps.filter(Boolean),
    v: () => check(antw.a),
  };
}

// --- 264 Een getallenpiramide met decimale getallen ---

// Drie lagen met drie lege vakken, of vier lagen met vier. Minstens één vak vind je door terug te
// rekenen.
const PIRAMIDE_OPEN = { 3: piramideOpen(3, 3), 4: piramideOpen(4, 4) };
function s264piramide() {
  const lagen = pick([3, 4]),
    // Bij vier lagen getallen met één decimaal, bij drie lagen met twee.
    s = lagen === 4 ? 10 : 100,
    max = lagen === 4 ? 90 : 500,
    neg = coin();
  // De piramide rekent met hele getallen: alles keer s. Zo komt er nooit een afrondfout in.
  const { onder, open } = until(
    () => ({
      onder: Array.from({ length: lagen }, () => (neg ? nz(-max, max) : ri(1, max))),
      open: pick(PIRAMIDE_OPEN[lagen]),
    }),
    ({ onder, open }) => {
      if (onder.filter((z) => z % 10 === 0).length > 1) return false;
      if (!neg) return true;
      const rijen = bouwPiramide(onder, 'som');
      return (
        onder.filter((z) => z < 0).length >= 2 &&
        open.some(([r, k]) => rijen[r][k].n < 0) &&
        rijen.flat().every((q) => Math.abs(q.n) < 100 * s)
      );
    },
  );
  const rijen = bouwPiramide(onder, 'som'),
    dec = rijen.map((rij) => rij.map((q) => ({ n: rd(q.n / s, 4), d: 1 }))),
    w = ([r, k]) => dec[r][k].n,
    letters = piramideLetters(rijen, open),
    stappen = losPiramideOp(rijen, open),
    toon = dec.map((rij, r) => rij.map((x, k) => letters[`${r},${k}`] ?? x)),
    pos = Object.fromEntries(
      Object.entries(letters).map(([p, L]) => [L, p.split(',').map(Number)]),
    ),
    namen = Object.keys(pos).sort(),
    goed = namen.map((L) => w(pos[L])),
    fields = namen.map((L, i) => F(`${L} =`, goed[i])),
    veld = (vak) => namen.indexOf(letters[`${vak[0]},${vak[1]}`]);
  const steps = stappen.map(({ vak, boven, c, a, b }) => {
    const L = letters[`${vak[0]},${vak[1]}`];
    if (boven) return `${L} = ${d(w(a))} + ${d(w(b))} = ${d(w(c))}`;
    return `${L} = ${d(w(c))} - ${d(w(vak === a ? b : a))} = ${d(w(vak))}`;
  });
  // Bij terugrekenen opgeteld in plaats van afgetrokken, en het goede getal met het andere teken.
  const terug = stappen
      .filter((st) => !st.boven)
      .map(({ vak, c, a, b }) => [veld(vak), rd(w(c) + w(vak === a ? b : a), 4)]),
    teken = goed.map((x, i) => [i, -x]);
  const valkuil = (id, m, ws) => trap(id, m, ...ws.map(([i, x]) => miss(i, [x], goed[i], 1e-9)));
  return {
    q: T(
      `In deze {{getallenpiramide|getallenpiramide}} is elk vak de som van de twee vakken eronder. Bereken de getallen in de vakken ${letterLijst(namen)}.`,
    ),
    fig: piramideFig(toon),
    fields,
    hint: "Begin bij een vak waarvan je de twee vakken eronder al weet, en tel die op. Weet je het vak erboven en één vak eronder, trek dan dat vak eronder af van het vak erboven. Zet de komma's onder elkaar.",
    steps,
    traps: [
      valkuil(
        'opgeteld-bij-terugrekenen',
        'Het vak erboven is de som van de twee vakken eronder. Een vak eronder vind je dus door het andere vak eronder van het vak erboven af te trekken.',
        terug,
      ),
      neg &&
        valkuil(
          'minteken-fout',
          'Op het minteken na klopt je antwoord. Kijk nog eens of de uitkomst positief of negatief is.',
          teken,
        ),
    ].filter(Boolean),
    // Rekent elke som van de piramide na met de kommagetallen en de ingevulde antwoorden.
    v: () =>
      piramideKlopt(
        dec,
        open,
        fields.map((f) => f.a),
        'som',
      ),
  };
}

// --- 265 Op de getallenlijn ---

// Een getallenlijn van 20 stappen, met een getal onder elk per-de streepje.
const LIJN = {
  tienden: () => ({ lo: ri(0, 8), step: 0.1 }),
  honderdsten: () => ({ lo: ri(1, 89) / 10, step: 0.01 }),
  duizendsten: () => ({ lo: ri(101, 899) / 100, step: 0.001 }),
};
const LETTERS = ['A', 'B', 'C', 'D'];

// Leest de punten terug uit de figuur zelf: de plek van elke letter, omgerekend met de getallen
// onder de streepjes. Zo kijkt v na wat de leerling echt ziet.
function uitFiguur(fig) {
  const tn = [...fig.matchAll(/<text class="tn"[^>]*\sx="([\d.]+)"[^>]*>([^<]+)<\/text>/g)].map(
      (m) => [+m[1], +m[2].replace('−', '-').replace(',', '.')],
    ),
    [x0, v0] = tn[0],
    [x1, v1] = tn[tn.length - 1],
    naar = (px) => v0 + ((px - x0) * (v1 - v0)) / (x1 - x0);
  return Object.fromEntries(
    [...fig.matchAll(/<text class="ti"[^>]*\sx="([\d.]+)"[^>]*>([A-Z])<\/text>/g)].map((m) => [
      m[2],
      naar(+m[1]),
    ]),
  );
}

function s265lijn() {
  const { lo, step } = LIJN[pick(Object.keys(LIJN))](),
    per = pick([5, 10]),
    val = (i) => rd(lo + i * step, 4),
    lx = rd(per * step, 4),
    // Streepjes zonder getal eronder, met een punt erbij.
    vrij = (i) => i > 0 && i < 20 && i % per !== 0,
    ver = (is) => is.every((a, j) => is.every((b, l) => j === l || Math.abs(a - b) >= 2)),
    // Het streepje met een getal dat het dichtst bij i ligt.
    buur = (i) => Math.round(i / per) * per,
    fig = (pts) =>
      getallenlijn({
        xr: [lo, val(20)],
        step,
        lx,
        pts: pts.map(([i, label]) => ({ x: val(i), label })),
        coords: false,
      }),
    stapZin = `Van ${d(lo)} naar ${d(val(per))} zijn ${per} stappen, dus van streepje naar streepje is ${d(step)}.`,
    plekZin = (i, naam) => {
      const N = buur(i),
        k = Math.abs(i - N);
      return `${naam} staat ${meer(k, 'streepje', 'streepjes')} ${i < N ? 'links' : 'rechts'} van ${d(val(N))}, dus bij ${d(val(i))}.`;
    },
    // Wie vanaf het getal de verkeerde kant op telt, komt bij het spiegelbeeld van i.
    spiegel = (i) => 2 * buur(i) - i,
    KANT =
      'Je hebt de streepjes de verkeerde kant op geteld. Naar rechts worden de getallen groter, naar links kleiner.',
    STAP = `Kijk eerst hoe groot een stap van streepje naar streepje is. ${stapZin}`;
  if (coin()) {
    // Aflezen: bij welk getal staan A en B?
    const [ia, ib] = until(
      () => [ri(1, 19), ri(1, 19)],
      (is) => is.every(vrij) && ver(is) && Math.abs(is[0] - is[1]) >= 3,
    );
    const f = fig([
        [ia, 'A'],
        [ib, 'B'],
      ]),
      fields = [F('A staat bij', val(ia)), { ...F('B staat bij', val(ib)), br: true }],
      // Een stap gelezen als tien keer zo groot of zo klein.
      stapFout = (i) => {
        const N = buur(i),
          k = i - N;
        return [rd(val(N) + k * step * 10, 6), rd(val(N) + (k * step) / 10, 6)];
      };
    return {
      q: T('Bij welke getallen staan de punten A en B?'),
      fig: f,
      fields,
      hint: 'Kijk eerst hoe groot een stap van streepje naar streepje is. Tel dan de streepjes vanaf het getal onder de lijn dat het dichtst bij het punt ligt.',
      steps: [stapZin, plekZin(ia, 'A'), plekZin(ib, 'B')],
      traps: [
        trap('stap-verkeerd', STAP, ...[ia, ib].map((i, j) => miss(j, stapFout(i), val(i), 1e-9))),
        trap(
          'verkeerde-kant-op-geteld',
          KANT,
          ...[ia, ib].map((i, j) => miss(j, [val(spiegel(i))], val(i), 1e-9)),
        ),
      ].filter(Boolean),
      v: () => {
        const plek = uitFiguur(f);
        return fields.every((fl, j) => near(plek[LETTERS[j]], fl.a, step / 5));
      },
    };
  }
  // Aangeven: welk punt staat bij een getal? Een van de andere punten staat waar je komt als je de
  // verkeerde kant op telt.
  const plekken = until(
      () => {
        const i = ri(1, 19);
        return [i, spiegel(i), ri(1, 19), ri(1, 19)];
      },
      (is) => is.every(vrij) && ver(is),
    ),
    namen = shuffle(LETTERS),
    f = fig(plekken.map((p, j) => [p, namen[j]])),
    i = plekken[0],
    x = val(i),
    N = buur(i);
  return {
    q: T(`Welk punt staat bij ${d(x)}?`),
    fig: f,
    fields: [
      { sel: LETTERS, a: namen[0], pre: `${d(x)} staat bij punt`, label: `Het punt bij ${d(x)}` },
    ],
    hint: 'Kijk eerst hoe groot een stap van streepje naar streepje is. Zoek dan het getal onder de lijn dat het dichtst bij ligt, en tel de streepjes.',
    steps: [
      stapZin,
      `${d(x)} ligt ${meer(Math.abs(i - N), 'streepje', 'streepjes')} ${i < N ? 'links' : 'rechts'} van ${d(val(N))}.`,
      `Daar staat punt ${namen[0]}.`,
    ],
    traps: [
      {
        id: 'verkeerde-kant-op-geteld',
        f: (v) => v[0] === namen[1],
        m: `Punt ${namen[1]} staat bij ${d(val(plekken[1]))}. ${KANT}`,
      },
    ],
    v: () => near(uitFiguur(f)[namen[0]], x, step / 5),
  };
}

export default {
  slug: 'decimale-getallen',
  title: 'Decimale getallen',
  intro:
    'Een decimaal getal is een getal met een komma, zoals 3,25. Hier leer je wat een cijfer achter de komma waard is, zet je decimale getallen in volgorde en zoek je een getal ertussen. Ook verschuif je de komma bij × en : 10, 100 en 1000, en werk je met de getallenlijn en de getallenpiramide.',
  description:
    'Decimale getallen oefenen: tienden, honderdsten en duizendsten, vergelijken, de komma verschuiven en de getallenlijn. Gratis met uitleg en hints.',
  videos: {},
  // In 4.1 is er nog geen rekenmachine: pas vanaf 4.2 mag die (#269).
  rek: false,
  skills: [
    [260, 'De waarde van een cijfer', s260waarde],
    [261, 'Decimale getallen in volgorde', s261volgorde],
    [262, 'Een getal ertussen en het midden', s262tussen],
    [263, 'De komma verschuiven', s263komma],
    [264, 'Een getallenpiramide met decimale getallen', s264piramide],
    [265, 'Decimale getallen op de getallenlijn', s265lijn],
  ],
  learn: [
    {
      t: 'De plaats van een cijfer',
      p: [
        'Een {{=decimaal-getal|decimaal getal}} is een getal met een komma, zoals 52,083. De cijfers achter de komma heten de decimalen.',
        'Elk cijfer heeft een plaats. Vóór de komma staan de eenheden en de tientallen. Het eerste cijfer achter de komma staat bij de tienden (0,1), het tweede bij de honderdsten (0,01) en het derde bij de duizendsten (0,001).',
        'De waarde van een cijfer is het cijfer × de waarde van de plaats.',
      ],
      ex: {
        q: T('Wat is de waarde van het cijfer 8 in 52,083?'),
        steps: [
          'Het cijfer 8 is het tweede cijfer achter de komma, dus het staat bij de honderdsten.',
          'De waarde is 8 × 0,01 = 0,08.',
        ],
      },
    },
    {
      t: 'Vergelijken',
      p: [
        'Vergelijk eerst de gehele delen. Zijn die gelijk, vergelijk dan de cijfers achter de komma van links naar rechts. Het eerste cijfer dat verschilt, beslist.',
        'Het helpt om de getallen even lang te maken door er nullen achter te zetten. Een nul achter de laatste decimaal verandert het getal niet: 6,4 = 6,40 = 6,400.',
      ],
      ex: {
        q: T('Zet 6,4; 6,395; 6,41 en 6,39 in volgorde van grootte. Begin met het kleinste getal.'),
        steps: ['Even lang: 6,400; 6,395; 6,410 en 6,390.', '6,39 < 6,395 < 6,4 < 6,41'],
      },
      watch:
        'Meer cijfers achter de komma betekent niet dat een getal groter is: 6,395 is kleiner dan 6,4, want 6,395 < 6,400.',
    },
    {
      t: 'Een getal ertussen',
      p: [
        'Tussen twee decimale getallen ligt altijd een ander getal. Zet er een nul achter, dan zie je het: tussen 2,7 en 2,8 liggen 2,71, 2,72, ... en 2,79.',
        'Het getal precies in het midden vind je door de twee getallen op te tellen en de som door 2 te delen.',
      ],
      ex: {
        q: T('Welk getal ligt precies in het midden tussen 2,7 en 2,8?'),
        steps: ['(2,7 + 2,8) : 2 = 5,5 : 2 = 2,75'],
      },
    },
    {
      t: 'De komma verschuiven',
      p: [
        'Vermenigvuldig je met 10, 100, 1000, ..., dan gaat de komma naar rechts. Deel je door 10, 100, 1000, ..., dan gaat de komma naar links. De komma schuift zoveel plaatsen als er nullen zijn.',
        'Zet er nullen bij als dat nodig is. Een heel getal heeft de komma achteraan: 61 = 61,0.',
        'Grote getallen schrijf je met een spatie per drie cijfers, zoals 10 000 en 2 500 000.',
      ],
      ex: {
        q: T('Bereken 4,7 × 1000.'),
        steps: [
          '1000 heeft 3 nullen, dus de komma gaat 3 plaatsen naar rechts.',
          '4,7 × 1000 = 4700',
        ],
      },
      ex2: {
        q: T('Bereken 61 : 10 000.'),
        steps: [
          '10 000 heeft 4 nullen, dus de komma gaat 4 plaatsen naar links.',
          '61 : 10 000 = 0,0061',
        ],
      },
      watch:
        'Zet bij × 100 geen nullen achter een kommagetal: 4,7 en 4,700 zijn even groot. Verschuif de komma.',
    },
    {
      t: 'Een getallenpiramide',
      p: [
        "In een {{getallenpiramide|getallenpiramide}} is elk vak de som van de twee vakken eronder. Met decimale getallen werkt het net zo. Zet de komma's onder elkaar als je optelt of aftrekt.",
        'Weet je het vak erboven en één vak eronder, dan trek je dat vak eronder af van het vak erboven.',
      ],
      ex: {
        q: T('Een vak is 3,6. Eén vak eronder is -1,25. Wat staat er in het andere vak eronder?'),
        steps: ['3,6 - -1,25 = 3,6 + 1,25 = 4,85'],
      },
    },
    {
      t: 'De getallenlijn',
      p: [
        'Op een {{getallenlijn|getallenlijn}} kijk je eerst hoe groot een stap van streepje naar streepje is. Tel daarna de streepjes vanaf het getal onder de lijn dat het dichtst bij het punt ligt.',
      ],
      ex: {
        q:
          T('Bij welk getal staat punt P?') +
          figbox(getallenlijn({ xr: [2, 3], step: 0.1, lx: 0.5, pts: [{ x: 2.8, label: 'P' }] })),
        steps: [
          'Van 2 naar 2,5 zijn 5 stappen, dus van streepje naar streepje is 0,1.',
          'P staat 2 streepjes links van 3, dus bij 2,8.',
        ],
      },
    },
  ],
};
