// Figuren voor lijnen, hoeken en graden (#398): hoekFig(), losseHoek(), puntMetLijnen(), driehoekFig() en
// zandloperFig() in src/js/hoekfiguren.js. De tests kijken of elke figuur een geldige SVG geeft, of de hoek
// klopt en het label in de goede hoek staat, of de labels elkaar en de lijnen niet raken (#63) en of de
// beschrijving voor een schermlezer noemt wat er staat, maar geen gevraagde waarde (#55).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hoekFig,
  losseHoek,
  puntMetLijnen,
  driehoekFig,
  zandloperFig,
  meetHoek,
  meetDriehoek,
  kruist,
} from '../src/js/hoekfiguren.js';
import { TOPIC, makeQuestion } from '../src/js/topics/index.js';
import { getallen, uitGraden, uitMidden } from '../src/js/geodriehoek.js';

const label = (svg) => svg.match(/aria-label="([^"]*)"/)[1];

// Geldige SVG: elke tag gaat dicht, de maten kloppen met de viewBox, geen id's en geen NaN.
function assertSvg(svg) {
  assert.match(
    svg,
    /^<svg class="fig" role="img" aria-label="[^"]+" width="(\d+)" height="(\d+)" viewBox="0 0 \1 \2">/,
  );
  assert.doesNotMatch(svg, / id="|NaN|undefined|Infinity/);
  const open = [];
  for (const [, close, name, self] of svg.matchAll(/<(\/?)(\w+)[^>]*?(\/?)>/g)) {
    if (close) assert.equal(open.pop(), name, `</${name}> sluit niet`);
    else if (!self) open.push(name);
  }
  assert.deepEqual(open, [], 'alles gaat dicht');
}

// De lijnen en teksten, in de maten van de viewBox. De breedte van een tekst is hier iets krapper
// geschat dan in de figuur, zodat de test alleen faalt als labels echt over elkaar staan.
const schuif = (svg) =>
  svg
    .match(/translate\(([\d.-]+) ([\d.-]+)\)/)
    .slice(1)
    .map(Number);
const lijnen = (svg) => {
  const [dx, dy] = schuif(svg);
  return [
    ...svg.matchAll(
      /<line class="(s[^"]*)" x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)"\/>/g,
    ),
  ].map((m) => ({ p: [+m[2] + dx, +m[3] + dy], q: [+m[4] + dx, +m[5] + dy] }));
};
const teksten = (svg) => {
  const [dx, dy] = schuif(svg);
  return [
    ...svg.matchAll(
      /<text class="([^"]+)" text-anchor="middle" x="([\d.-]+)" y="([\d.-]+)">([^<]+)<\/text>/g,
    ),
  ].map((m) => {
    const t = m[4],
      w = [...t].reduce((s, c) => s + (/[,. °]/.test(c) ? 3.5 : 7), 0),
      x = +m[2] + dx,
      y = +m[3] + dy - 5;
    return { cls: m[1], t, x0: x - w / 2, x1: x + w / 2, y0: y - 5.5, y1: y + 5.5, c: [x, y] };
  });
};

// Geen twee teksten over elkaar, geen tekst op een lijn, en alles binnen de figuur.
function assertLeesbaar(svg, wat) {
  const [W, H] = svg
      .match(/viewBox="0 0 (\d+) (\d+)"/)
      .slice(1)
      .map(Number),
    ts = teksten(svg),
    ls = lijnen(svg);
  for (const l of ls)
    for (const q of [l.p, l.q])
      assert.ok(q[0] >= 0 && q[0] <= W && q[1] >= 0 && q[1] <= H, `lijn valt buiten ${wat}`);
  for (const a of ts) {
    assert.ok(a.x0 >= 0 && a.y0 >= 0 && a.x1 <= W && a.y1 <= H, `"${a.t}" valt buiten ${wat}`);
    for (const b of ts)
      if (a !== b)
        assert.ok(
          a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0,
          `"${a.t}" en "${b.t}" raken elkaar in ${wat}`,
        );
    for (const l of ls)
      for (let i = 0; i <= 200; i++) {
        const x = l.p[0] + ((l.q[0] - l.p[0]) * i) / 200,
          y = l.p[1] + ((l.q[1] - l.p[1]) * i) / 200;
        assert.ok(
          !(x > a.x0 && x < a.x1 && y > a.y0 && y < a.y1),
          `"${a.t}" raakt een lijn in ${wat}`,
        );
      }
  }
}
// De richting van b gezien vanuit a, in graden tegen de klok in (op het scherm is y omlaag).
const richting = (a, b) => ((Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI + 360) % 360;
// Ligt richting g tegen de klok in tussen van en tot?
const tussen = (g, van, tot) => (g - van + 360) % 360 < (tot - van + 360) % 360;

test('een losse hoek heeft in elke stand de goede grootte, met het label in de hoek', () => {
  for (const graden of [15, 35, 60, 90, 120, 150, 180, 210, 300])
    for (const stand of [0, 75, 160, 250])
      for (const draai of [1, -1]) {
        const o = { graden, stand, draai, t: `${graden}°`, benen: [4, 2.5] },
          svg = losseHoek(o),
          wat = JSON.stringify(o);
        assertSvg(svg);
        assert.equal(losseHoek(o), svg, 'twee keer dezelfde tekst');
        assertLeesbaar(svg, wat);
        const [b1, b2] = lijnen(svg),
          top = b1.p,
          g1 = richting(top, b1.q),
          g2 = richting(top, b2.q),
          [van, tot] = draai > 0 ? [g1, g2] : [g2, g1];
        assert.ok(
          Math.abs(((tot - van + 360) % 360) - graden) < 0.6,
          `${wat}: de hoek is ${graden}°`,
        );
        const t = teksten(svg).find((x) => x.t === `${graden}°`);
        assert.ok(tussen(richting(top, t.c), van, tot), `${wat}: het label staat in de hoek`);
        if (graden === 90) assert.match(svg, /<path class="a1" d="M[^A]+L[^A]+L[^A]+"\/>/);
      }
});

test('een losse hoek: de beschrijving noemt het hoekpunt, de benen en wat erbij staat', () => {
  assert.equal(
    label(losseHoek({ graden: 40, t: '40°', benen: [4, 2] })),
    'Een hoek met hoekpunt A. Het ene been is langer dan het andere. Bij hoek A staat 40°.',
  );
  assert.equal(
    label(losseHoek({ graden: 130, naam: 'P', punten: ['Q', 'R'] })),
    'Een hoek met hoekpunt P en de benen PQ en PR. Hoek QPR heeft een boogje.',
  );
  assert.equal(
    label(losseHoek({ graden: 90, stand: 30 })),
    'Een hoek met hoekpunt A. Hoek A heeft een rechtehoekteken.',
  );
  // Zonder graden zegt de beschrijving niet hoe groot de hoek is.
  assert.doesNotMatch(label(losseHoek({ graden: 130 })), /\d|scherp|stomp/);
  assert.equal(label(losseHoek({ graden: 50, desc: 'Eigen tekst.' })), 'Eigen tekst.');
  assert.throws(() => losseHoek({ graden: 0 }));
});

test('de geodriehoek van later kan de plek van het hoekpunt en de benen krijgen', () => {
  let gezien;
  const svg = losseHoek({
    graden: 50,
    stand: 20,
    ruim: [[-5, -5]],
    extra: ({ P, s }) => {
      gezien = { A: P('A'), B: P('_1'), s };
      return '<g class="geo"></g>';
    },
  });
  assertSvg(svg);
  assert.match(svg, /<g class="geo"><\/g><\/svg>$/);
  const [been] = lijnen(svg);
  assert.ok(
    Math.hypot(been.p[0] - gezien.A[0], been.p[1] - gezien.A[1]) < 0.1,
    'P geeft het hoekpunt',
  );
  assert.ok(
    Math.hypot(been.q[0] - gezien.B[0], been.q[1] - gezien.B[1]) < 0.1,
    'P geeft het eind van een been',
  );
  assert.ok(
    Math.abs(Math.hypot(gezien.B[0] - gezien.A[0], gezien.B[1] - gezien.A[1]) - 4 * gezien.s) < 0.1,
  );
});

// Deelhoeken van verschillende grootte, ook klein: zo klein als in de opmerking bij puntMetLijnen staat.
const STERREN = [
  {
    lijnen: [
      { richting: 0, naam: 'k' },
      { richting: 70, naam: 'm' },
    ],
    halve: [130],
    hoeken: [{ t: '70°' }, null, null, null, { teken: 'x' }],
  },
  {
    naam: 'S',
    lijnen: [20, 110],
    halve: [{ richting: 160, eind: 'B' }, 250],
    metDeKlok: true,
    begin: 30,
    hoeken: [{ recht: true }, { t: '40°' }, { teken: '.' }, { teken: '.' }, { t: 'x' }],
  },
  { halve: [0, 15, 35, 60, 120, 200, 280], hoeken: [null, { teken: 'o' }, { t: '25°' }] },
  {
    lijnen: [{ richting: 10, namen: ['B', 'C'] }],
    halve: [{ richting: 100, eind: 'D' }, 135],
    hoeken: [{ recht: true }, { t: '35°' }],
  },
  {
    lijnen: [5, 65, 125],
    hoeken: [{ t: '60°' }, null, { teken: 'x' }, null, null, { teken: 'x' }],
  },
  { lijnen: [30], halve: [45, 260], hoeken: [{ t: '15°' }, null, { t: '120°' }] },
];

test('lijnen door een punt: elk nummer staat in zijn eigen deelhoek, en niets raakt elkaar', () => {
  STERREN.forEach((o, i) => {
    const svg = puntMetLijnen(o),
      wat = `ster ${i}`;
    assertSvg(svg);
    assert.equal(puntMetLijnen(o), svg, 'twee keer dezelfde tekst');
    assertLeesbaar(svg, wat);
    // De richtingen van de stralen, in de volgorde van de nummers.
    const ts = teksten(svg),
      naam = o.naam || 'A',
      top = (() => {
        const ls = lijnen(svg),
          ends = ls.flatMap((l) => [l.p, l.q]);
        // Het punt waar alle lijnen door gaan: dat komt het vaakst voor of ligt in het midden van een lijn.
        const half = ls.find((l, j) => j >= (o.lijnen || []).length);
        return half ? half.p : [(ends[0][0] + ends[1][0]) / 2, (ends[0][1] + ends[1][1]) / 2];
      })(),
      gs = lijnen(svg)
        .flatMap((l) => [l.p, l.q])
        .filter((p) => Math.hypot(p[0] - top[0], p[1] - top[1]) > 1)
        .map((p) => richting(top, p))
        .sort((a, b) => a - b),
      start = o.begin || 0,
      volg = (g) => (o.metDeKlok ? (start - g + 360) % 360 : (g - start + 360) % 360),
      rij = [...gs].sort((a, b) => volg(a) - volg(b));
    rij.forEach((g, k) => {
      const nr = ts.find((t) => t.cls === 'tn' && t.t === String(k + 1)),
        h = rij[(k + 1) % rij.length],
        [van, tot] = o.metDeKlok ? [h, g] : [g, h];
      assert.ok(nr, `${wat}: nummer ${k + 1}`);
      assert.ok(
        tussen(richting(top, nr.c), van, tot),
        `${wat}: nummer ${k + 1} staat in zijn deelhoek`,
      );
    });
    assert.match(label(svg), new RegExp(`Door punt ${naam} gaa?n? .*Rond ${naam} liggen`));
  });
});

test('lijnen door een punt: de beschrijving noemt de volgorde, maar geen gevraagde hoek', () => {
  assert.equal(
    label(puntMetLijnen(STERREN[0])),
    'Door punt A gaan lijn k, lijn m en een halve lijn. Rond A liggen tegen de klok in: lijn k, hoek A1, lijn m, hoek A2, de halve lijn, hoek A3, lijn k, hoek A4, lijn m, hoek A5. Bij hoek A1 staat 70°. Hoek A5 heeft een kruisje.',
  );
  const s = label(puntMetLijnen(STERREN[1]));
  assert.match(
    s,
    /met de klok mee: de eerste lijn, hoek S1, de tweede lijn, hoek S2, de halve lijn, hoek S3, de eerste lijn/,
  );
  assert.match(
    s,
    /Hoek S1 heeft een rechtehoekteken\. Bij hoek S2 staat 40°\..*Hoek S3 en hoek S4 hebben allebei een bolletje\./,
  );
  // De deelhoeken zonder label staan er alleen met hun nummer: geen graden die niet in de figuur staan.
  assert.deepEqual(s.match(/\d+°/g), ['40°']);
  const z = label(puntMetLijnen({ ...STERREN[0], nummers: false }));
  assert.match(z, /Bij de hoek tussen lijn k en lijn m staat 70°/);
  assert.throws(() => puntMetLijnen({ lijnen: [10], halve: [190] }), /twee lijnen/);
});

const DRIEHOEKEN = [
  { hoeken: [50, 60], bij: { A: '50°', B: '60°', C: 'x' } },
  { hoeken: [30, 25], draai: 40, bij: { A: '30°', B: '25°', C: 'x' } },
  {
    L: 'KLM',
    hoeken: [55, 65],
    lijn: { van: 'M', naar: 'N', hoek: 25 },
    bij: {
      K: '55°',
      L: '65°',
      KMN: { nr: 1, t: '25°' },
      NML: { nr: 2 },
      MNK: { nr: 1 },
      LNM: { nr: 2 },
    },
  },
  {
    hoeken: [70, 45],
    draai: -8,
    lijn: { van: 'C', naar: 'D', loodrecht: true },
    verleng: [{ zijde: 'AB', naam: 'E' }],
    bij: { A: { teken: 'x' }, ACD: { teken: 'x' }, CBE: '135°' },
  },
  {
    hoeken: [80, 40],
    spiegel: true,
    lijn: { van: 'A', naar: 'D', halveert: true },
    bij: { BAD: { teken: 'o' }, DAC: { teken: 'o' }, B: '40°' },
  },
  { hoeken: [90, 35], draai: 200, bij: { A: { recht: true }, B: '35°', C: { nr: 1 } } },
];

test('driehoeken en de zandloper: geldig en leesbaar, met de punten op hun plek', () => {
  DRIEHOEKEN.forEach((o, i) => {
    const svg = driehoekFig(o);
    assertSvg(svg);
    assert.equal(driehoekFig(o), svg, 'twee keer dezelfde tekst');
    assertLeesbaar(svg, `driehoek ${i}`);
  });
  for (const o of [
    {
      hoeken: [65, 50, 75],
      bij: { A: '65°', B: '50°', ASB: { nr: 1 }, CSD: { nr: 2 }, C: '75°', D: 'x' },
    },
    {
      hoeken: [40, 70, 55],
      maat: 1.2,
      draai: 90,
      bij: { ASB: { teken: 'x' }, CSD: { teken: 'x' }, A: '40°' },
    },
  ]) {
    const svg = zandloperFig(o);
    assertSvg(svg);
    assertLeesbaar(svg, 'zandloper');
  }
  assert.throws(() => zandloperFig({ bij: { S: '70°' } }), /drie letters/);
  assert.throws(() => driehoekFig({ hoeken: [100, 90] }));
});

test('driehoeken: de beschrijving noemt de hoeken die erbij staan, en niet de gevraagde', () => {
  assert.equal(
    label(driehoekFig(DRIEHOEKEN[0])),
    'Driehoek ABC. Bij hoek A staat 50°. Bij hoek B staat 60°. Bij hoek C staat x.',
  );
  const k = label(driehoekFig(DRIEHOEKEN[2]));
  assert.match(k, /^Driehoek KLM\. Lijnstuk MN\. N ligt op KL\. Hoek M1 is hoek KMN\./);
  assert.doesNotMatch(k, /90°|35°|120°/);
  assert.match(
    label(driehoekFig(DRIEHOEKEN[3])),
    /Zijde AB is verlengd voorbij B tot E\..*Hoek CDB heeft een rechtehoekteken\..*Bij hoek CBE staat 135°\. Hoek A en hoek ACD hebben allebei een kruisje\./,
  );
  assert.match(
    label(zandloperFig({ bij: { ASB: { nr: 1 } } })),
    /^Twee driehoeken, ABS en CDS.*S ligt op AC en S ligt op BD\. Hoek S1 is hoek ASB\.$/,
  );
});

test('lijnen, halve lijnen en lijnstukken: stippen, pijltjes, rechtehoekteken en beschrijving', () => {
  const o = {
      pts: { A: [0, 0], B: [3, 1], C: [0, -1.5], D: [2.5, -0.8], E: [0.3, -2.8], F: [3, -2.2] },
      lijnen: [
        { p: 'A', q: 'B', soort: 'lijn', naam: 'k' },
        { p: 'C', q: 'D', soort: 'half' },
        'EF',
      ],
    },
    svg = hoekFig(o);
  assertSvg(svg);
  assertLeesbaar(svg, 'lijnen');
  assert.equal((svg.match(/<circle class="dot"/g) || []).length, 6);
  assert.equal(
    label(svg),
    'Figuur met de punten A, B, C, D, E en F. Lijnstuk EF. Lijn k gaat door A en B. De halve lijn met eindpunt C door D.',
  );
  // Voor een vraag of iets een lijn, halve lijn of lijnstuk is: de beschrijving zegt alleen wat je ziet.
  const z = label(hoekFig({ ...o, noem: false }));
  assert.doesNotMatch(z, /lijnstuk|halve lijn|Lijn k/i);
  assert.match(
    z,
    /die aan beide kanten verder loopt.*die bij C begint en door D gaat en daar voorbij verder loopt.*die bij E begint en bij F ophoudt.*Er staat een stip bij A, B, C, D, E en F\./,
  );
  const ev = hoekFig({
    pts: {
      _1: [0, 0],
      _2: [4, 1],
      _3: [0, 2],
      _4: [4, 3],
      _5: [1.2, -0.6],
      _6: [0.4, 3.6],
      S: [1.0614, 0.2654],
    },
    lijnen: [
      { p: '_1', q: '_2', soort: 'lijn', naam: 'k', pijl: 2, verder: 0 },
      { p: '_3', q: '_4', soort: 'lijn', naam: 'm', pijl: 2, verder: 0 },
      { p: '_5', q: '_6', soort: 'lijn', naam: 'n', verder: 0 },
    ],
    hoeken: [{ at: 'S', p: '_2', q: '_6', recht: true }],
    stippen: [],
  });
  assertSvg(ev);
  assertLeesbaar(ev, 'evenwijdig');
  assert.equal((ev.match(/<path class="a2"/g) || []).length, 2);
  assert.match(
    label(ev),
    /Lijn k en lijn m hebben allebei twee pijltjes\. Hoek S heeft een rechtehoekteken\./,
  );
  assert.match(
    label(hoekFig({ ...o, desc: (z) => z.slice(0, 1).join(' ') })),
    /^Figuur met de punten A, B, C, D, E en F\.$/,
  );
  assert.throws(() => hoekFig({ pts: { A: [0, 0] }, lijnen: ['AB'] }), /geen punt B/);
  assert.throws(() =>
    hoekFig({
      pts: { A: [0, 0], B: [1, 0], C: [0, 1] },
      hoeken: [{ at: 'A', p: 'B', q: 'C', teken: '#' }],
    }),
  );
});

// De afstand van een punt tot een lijnstuk.
function afstandTot([x, y], { p, q }) {
  const dx = q[0] - p[0],
    dy = q[1] - p[1],
    t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy);
}

test('lijnnamen: elke naam staat duidelijk het dichtst bij zijn eigen lijn (368 en 369)', () => {
  for (const id of [368, 369]) {
    const skill = TOPIC['lijnen-loodrecht-en-evenwijdig'].skills.find((s) => s.id === id);
    for (let seed = 0; seed < 3000; seed++) {
      const q = makeQuestion(skill, seed),
        svg = q.fig ?? q.steps.find((s) => s.h).h,
        ls = lijnen(svg),
        namen = teksten(svg).filter((t) => t.cls === 'ti'),
        wat = `vraagsoort ${id}, seed ${seed}`;
      assert.equal(namen.length, ls.length, wat);
      namen.forEach((n, i) => {
        const eigen = afstandTot(n.c, ls[i]);
        ls.forEach((l, j) => {
          if (j !== i)
            assert.ok(
              afstandTot(n.c, l) >= eigen + 6,
              `"${n.t}" staat ook bij een andere lijn: ${wat}`,
            );
        });
        for (const m of namen.slice(i + 1))
          assert.ok(
            Math.hypot(n.c[0] - m.c[0], n.c[1] - m.c[1]) >= 18,
            `"${n.t}" en "${m.t}" staan bij elkaar: ${wat}`,
          );
      });
    }
  }
});

test('veel halve lijnen door een punt: de naam blijft met een stip bij het punt', () => {
  for (const n of [3, 4, 5, 6, 8, 9, 10, 12])
    for (const stand of [0, 90, 180 / n + 90]) {
      const svg = puntMetLijnen({
          naam: 'M',
          halve: Array.from({ length: n }, (_, i) => stand + (360 * i) / n),
          nummers: false,
          hoeken: [{ t: 'x' }],
        }),
        [dx, dy] = schuif(svg),
        stip = svg.match(/<circle class="dot" cx="([\d.-]+)" cy="([\d.-]+)"/),
        m = teksten(svg).find((t) => t.t === 'M');
      assert.ok(stip, `een stip bij M, met ${n} halve lijnen`);
      const d = Math.hypot(m.c[0] - +stip[1] - dx, m.c[1] - +stip[2] - dy);
      assert.ok(d <= 28, `M staat ${d.toFixed(0)} px van het punt, met ${n} halve lijnen`);
    }
});

// De geodriehoek over een hoek, om te meten (#399): meetHoek() in hoekfiguren.js, met geodriehoek.js.
test('meetHoek: geldige SVG met de geodriehoek en een uitsnede bij het andere been', () => {
  for (const [graden, stand, draai] of [
    [43, 0, 1],
    [127, 20, -1],
    [8, 200, 1],
    [90, 90, -1],
    [179, 0, 1],
    [1, 315, -1],
  ]) {
    const svg = meetHoek({ graden, stand, draai, punten: ['B', 'C'] });
    assertSvg(svg);
    assert.match(svg, /vergroot/);
    // In de uitsnede staan bij het tiental bij het andere been twee getallen, samen 180.
    const m = Math.round(graden / 10) * 10;
    assert.match(svg, new RegExp(`<text class="tn"[^>]*>${m}</text>`));
    assert.match(svg, new RegExp(`<text class="tn"[^>]*>${180 - m}</text>`));
  }
  // Loopt er links in de uitsnede een been, dan staat "vergroot" rechts.
  assert.match(meetHoek({ graden: 12, draai: -1 }), /text-anchor="end"[^>]*>vergroot/);
  assert.match(meetHoek({ graden: 12, draai: 1 }), /text-anchor="start"[^>]*>vergroot/);
  assertSvg(meetHoek({ graden: 60, uitsnede: false }));
  assert.doesNotMatch(meetHoek({ graden: 60, uitsnede: false }), /vergroot/);
  assert.throws(() => meetHoek({ graden: 42.5 }));
  assert.throws(() => meetHoek({ graden: 180 }));
});

test('meetHoek: de beschrijving zegt bij welke twee getallen het been staat, maar niet welk de hoek is', () => {
  const scherp = label(meetHoek({ graden: 43, punten: ['B', 'C'] }));
  assert.match(scherp, /Een hoek met hoekpunt A en de benen AB en AC\./);
  assert.match(scherp, /0-punt op A en de lange zijde langs been AB/);
  assert.match(scherp, /bij 43 op de ene rij en 137 op de andere rij/);
  assert.match(scherp, /tussen been AB en de streep van 90/);
  assert.doesNotMatch(scherp, /43°|scherp|stomp/);
  // Bij een stompe hoek staan dezelfde soort getallen: het kleinste eerst.
  const stomp = label(meetHoek({ graden: 137, draai: -1, naam: 'P' }));
  assert.match(stomp, /bij 43 op de ene rij en 137 op de andere rij/);
  assert.match(stomp, /voorbij de streep van 90 in het midden, verder van het eerste been af/);
  assert.match(label(meetHoek({ graden: 90 })), /bij 90, op allebei de rijen/);
});

test('geodriehoek: welke rij bij het been met 0 begint, hangt af van de kant', () => {
  // Met kant 1 begint de buitenste rij bij het been met 0, met kant -1 de binnenste.
  assert.deepEqual(getallen(1, 30), [30, 150]);
  assert.deepEqual(getallen(-1, 30), [150, 30]);
  // Een tik in de uitsnede: in het midden is het midden, en 2 graden opzij is 24 pixels.
  const w = 300;
  assert.equal(Math.round(uitGraden(w, 1, 50, w / 2, 28)), 50);
  assert.ok(Math.abs(uitGraden(w, 1, 50, w / 2 - 24, 28.5) - 52) < 0.05);
  assert.ok(Math.abs(uitGraden(w, -1, 50, w / 2 - 24, 28.5) - 48) < 0.05);
  assert.equal(uitMidden(44), 40);
  assert.equal(uitMidden(178), 180);
});

// Een hoek van een paar deelhoeken samen, zoals een rechte hoek die een halve lijn verdeelt (#400).
test('lijnen door een punt: een rechtehoekteken over een paar deelhoeken samen', () => {
  const o = {
      halve: [10, 45, 100],
      samen: [{ delen: [0, 1], recht: true }],
      hoeken: [{ t: '35°' }],
    },
    svg = puntMetLijnen(o);
  assertSvg(svg);
  assertLeesbaar(svg, 'samen');
  assert.match(label(svg), /Hoek A12 heeft een rechtehoekteken\. Bij hoek A1 staat 35°\./);
  assert.doesNotMatch(label(svg), /55°/);
  // Met de klok mee heten de deelhoeken ook naar hun nummers.
  assert.match(
    label(puntMetLijnen({ ...o, metDeKlok: true, begin: 100 })),
    /Hoek A12 heeft een rechtehoekteken/,
  );
  assert.throws(() => puntMetLijnen({ lijnen: [0], halve: [60], samen: [{ delen: [0, 1] }] }));
});

// De figuren van Hoeken berekenen bij snijdende lijnen: geen tekst over een andere tekst of over een lijn.
test('hoeken berekenen: de figuren zijn leesbaar (381 tot en met 384)', () => {
  const topic = TOPIC['hoeken-berekenen-bij-snijdende-lijnen'];
  for (const skill of topic.skills)
    for (let seed = 0; seed < 400; seed++) {
      const q = makeQuestion(skill, seed);
      assertLeesbaar(q.fig, `vraagsoort ${skill.id}, seed ${seed}`);
    }
});

// De figuren van Hoekensom van een driehoek: driehoeken, de zandloper en een lijnstuk in een driehoek.
test('hoekensom: de figuren zijn leesbaar (385 tot en met 388)', () => {
  const topic = TOPIC['hoekensom-van-een-driehoek'];
  for (const skill of topic.skills)
    for (let seed = 0; seed < 400; seed++) {
      const q = makeQuestion(skill, seed);
      if (q.fig) assertLeesbaar(q.fig, `vraagsoort ${skill.id}, seed ${seed}`);
    }
});

// Elk getal staat in zijn eigen hoek: tussen de benen, en zonder lijn tussen het hoekpunt en het getal.
test('elk getal staat binnen zijn eigen hoek (367 tot en met 388)', (t) => {
  let figuur;
  const fout = [];
  hoekFig.kijk = ({ plekken, seg }) => {
    for (const { A, a1, da, c, t: tekst } of plekken) {
      const g = Math.atan2(c[1] - A[1], c[0] - A[0]),
        // Hoe ver van het eerste been, in de draairichting van de hoek.
        ver = ((((g - a1) * Math.sign(da)) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      if (ver > Math.abs(da) || seg.some(([p, q]) => kruist(A, c, p, q)))
        fout.push(`"${tekst}" bij ${figuur}`);
    }
  };
  t.after(() => delete hoekFig.kijk);
  for (const id of [
    'lijnen-loodrecht-en-evenwijdig',
    'hoeken-berekenen-bij-snijdende-lijnen',
    'hoekensom-van-een-driehoek',
  ])
    for (const skill of TOPIC[id].skills)
      for (let seed = 0; seed < 3000; seed++) {
        figuur = `vraagsoort ${skill.id}, seed ${seed}`;
        makeQuestion(skill, seed);
      }
  // De seeds uit de review.
  for (const [id, seeds] of [
    [385, [403760295]],
    [387, [0, 2175734977, 2323661502]],
    [388, [3246141861, 1627191775, 1705275882]],
  ])
    for (const seed of seeds) {
      figuur = `vraagsoort ${id}, seed ${seed}`;
      makeQuestion(
        TOPIC['hoekensom-van-een-driehoek'].skills.find((s) => s.id === id),
        seed,
      );
    }
  assert.equal(fout.length, 0, `${fout.length} keer, zoals ${fout.slice(0, 8).join('; ')}`);
});

test('meetDriehoek: per hoekpunt een laag met geodriehoek, een knop en een zin in de beschrijving (#399)', () => {
  const fig = meetDriehoek({ L: 'DEF', hoeken: [28, 42, 110], draai: 20 });
  assert.match(fig, /^<div class="geokeuze" data-kies="0"><svg class="fig" role="img"/);
  assert.equal(fig.match(/<g class="geo geo\d">/g).length, 3);
  assert.deepEqual(
    [...fig.matchAll(/data-geo="\d" aria-pressed="\w+">([^<]+)</g)].map((m) => m[1]),
    ['D', 'E', 'F'].map((n) => `Geodriehoek bij ${n}`),
  );
  for (const n of 'DEF') assert.ok(label(fig).includes(`Bij ${n}: het 0-punt ligt op ${n}`), n);
  assert.ok(!/NaN|Infinity| id=/.test(fig));
});
