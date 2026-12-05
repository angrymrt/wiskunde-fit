// Figuren voor goniometrie (#360): goniTri(), gelijkbenigFig() en hoogteFig() in src/js/gonifiguren.js. De tests
// kijken of elke stand een geldige SVG geeft, of de figuur op schaal is (de verhouding van de zijden en de hoeken
// kloppen met de gegevens), of de namen en maten elkaar en de lijnen niet raken (#63) en of de beschrijving voor
// een schermlezer alles noemt wat in de figuur staat, maar geen waarde die er niet staat (#55, #168).
import test from 'node:test';
import assert from 'node:assert/strict';
import { goniFig, goniTri, gelijkbenigFig, hoogteFig } from '../src/js/gonifiguren.js';
import { d, rd } from '../src/js/math.js';

const label = (svg) => svg.match(/aria-label="([^"]*)"/)[1];

// Geldige SVG: elke tag gaat dicht, de maten kloppen met de viewBox, geen id's en geen NaN.
function assertSvg(svg) {
  assert.match(
    svg,
    /^<svg class="fig" role="img" aria-label="[^"]+" width="(\d+)" height="(\d+)" viewBox="-?[\d.]+ -?[\d.]+ \1 \2">/,
  );
  assert.doesNotMatch(svg, / id="|NaN|undefined|Infinity/);
  const open = [];
  for (const [, close, name, self] of svg.matchAll(/<(\/?)(\w+)[^>]*?(\/?)>/g)) {
    if (close) assert.equal(open.pop(), name, `</${name}> sluit niet`);
    else if (!self) open.push(name);
  }
  assert.deepEqual(open, [], 'alles gaat dicht');
}

// De lijnen en teksten uit de SVG. Een tekst van 14 px is ongeveer 12 px hoog; de breedte schatten we hier
// apart, iets krapper dan in de figuur zelf, zodat de test alleen faalt als labels echt over elkaar staan.
const lijnen = (svg) =>
  [
    ...svg.matchAll(
      /<line class="([^"]+)" x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)"\/>/g,
    ),
  ].map((m) => ({ cls: m[1], p: [+m[2], +m[3]], q: [+m[4], +m[5]] }));
const teksten = (svg) =>
  [
    ...svg.matchAll(
      /<text class="([^"]+)" text-anchor="middle" x="([\d.-]+)" y="([\d.-]+)">([^<]+)<\/text>/g,
    ),
  ].map((m) => {
    const t = m[4],
      w = [...t].reduce((s, c) => s + (/[,. °]/.test(c) ? 3.5 : 7), 0),
      x = +m[2],
      y = +m[3] - 5;
    return { cls: m[1], t, x0: x - w / 2, x1: x + w / 2, y0: y - 6, y1: y + 6, c: [x, y] };
  });
const lengte = ({ p, q }) => Math.hypot(q[0] - p[0], q[1] - p[1]);

// Geen twee teksten over elkaar, geen tekst op een lijn, en alles binnen de figuur.
// Met vrij een tekst die een lijn of tekst mag raken: een label bij een scherpe hoek past er niet altijd zonder.
function assertLeesbaar(svg, wat, vrij) {
  const [vx, vy, W, H] = svg
      .match(/viewBox="([^"]+)"/)[1]
      .split(' ')
      .map(Number),
    ts = teksten(svg),
    ls = lijnen(svg);
  for (const a of ts) {
    assert.ok(
      a.x0 >= vx && a.y0 >= vy && a.x1 <= vx + W && a.y1 <= vy + H,
      `"${a.t}" valt buiten ${wat}`,
    );
    for (const l of ls)
      for (const q of [l.p, l.q])
        assert.ok(
          q[0] >= vx && q[0] <= vx + W && q[1] >= vy && q[1] <= vy + H,
          `lijn valt buiten ${wat}`,
        );
    if (a.t === vrij) continue;
    for (const b of ts)
      if (a !== b && b.t !== vrij)
        assert.ok(
          a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0,
          `"${a.t}" en "${b.t}" raken elkaar in ${wat}`,
        );
    // Een lijn raakt een tekst als een punt op de lijn in het vak van de tekst ligt.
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

// Alles wat in de figuur geschreven staat, staat ook in de beschrijving.
function assertBeschreven(svg, wat) {
  const desc = label(svg);
  for (const { t } of teksten(svg))
    assert.ok(desc.includes(t), `"${t}" ontbreekt in de beschrijving van ${wat}`);
}

// De plek van elk hoekpunt: het eind van een lange lijn dat het dichtst bij zijn naam ligt.
function punten(svg) {
  const eindes = lijnen(svg)
      .filter((l) => lengte(l) > 20)
      .flatMap((l) => [l.p, l.q]),
    uit = {};
  for (const { cls, t, c } of teksten(svg))
    if (cls === 'ti' && /^[A-Z]$/.test(t))
      uit[t] = eindes.reduce((b, e) =>
        Math.hypot(e[0] - c[0], e[1] - c[1]) < Math.hypot(b[0] - c[0], b[1] - c[1]) ? e : b,
      );
  return uit;
}
const afstand = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
// De hoek bij v tussen de benen naar p en q, in graden.
function hoek(v, p, q) {
  const a = [p[0] - v[0], p[1] - v[1]],
    b = [q[0] - v[0], q[1] - v[1]];
  return (
    (Math.acos((a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b))) * 180) / Math.PI
  );
}
// Op 0,1 pixel afgerond, dus een hoek klopt op een paar tiende graad.
const ongeveer = (a, b, marge, wat) =>
  assert.ok(Math.abs(a - b) < marge, `${wat}: ${a} is geen ${b}`);

test('goniTri: elke stand is geldig, op schaal en leesbaar', () => {
  const gevallen = [
    {
      L: 'ABC',
      maten: { AC: 9, BC: 5 },
      labels: { AC: '9 cm', BC: 'x' },
      boog: { at: 'A', t: '29°' },
    },
    {
      L: 'PQR',
      recht: 'Q',
      maten: { PR: 12.5, PQ: 7 },
      labels: { PR: '12,5 cm', QR: 'a' },
      boog: { at: 'P', t: 'x°' },
    },
    {
      L: 'KLM',
      recht: 'K',
      maten: { KL: 4, KM: 6 },
      labels: { KL: '4 m', LM: '7,2 m' },
      boog: { at: 'M', t: '33,7°' },
    },
    {
      L: 'ABC',
      maten: { AB: 10 },
      hoeken: { A: 20 },
      labels: { AB: 10, BC: 'x', AC: '' },
      boog: { at: 'A', t: '20°' },
    },
    {
      L: 'DEF',
      recht: 'E',
      maten: { DF: 8 },
      hoeken: { F: 65 },
      labels: { DE: 'y', DF: '8' },
      boog: [
        { at: 'F', t: '65°' },
        { at: 'D', t: '' },
      ],
    },
  ];
  for (const g of gevallen)
    for (let stand = 0; stand < 12; stand++) {
      const svg = goniTri({ ...g, stand }),
        wat = `${g.L} stand ${stand}`,
        recht = g.recht ?? g.L[2],
        [P, Q] = [...g.L].filter((k) => k !== recht),
        pt = punten(svg);
      assertSvg(svg);
      assertLeesbaar(svg, wat);
      assertBeschreven(svg, wat);
      ongeveer(hoek(pt[recht], pt[P], pt[Q]), 90, 0.5, `de rechte hoek in ${wat}`);
      // De hoek bij P volgt uit de gegeven maten: tan(P) = overstaande / aanliggende rechthoekszijde.
      const m = Object.fromEntries(
          Object.entries(g.maten).map(([k, v]) => [[...k].sort().join(''), v]),
        ),
        zij = (a, b) => m[[a, b].sort().join('')],
        verwacht =
          g.hoeken?.[P] ??
          (g.hoeken?.[Q] != null
            ? 90 - g.hoeken[Q]
            : zij(recht, P) && zij(recht, Q)
              ? (Math.atan(zij(recht, Q) / zij(recht, P)) * 180) / Math.PI
              : (Math.acos(zij(recht, P) / zij(P, Q)) * 180) / Math.PI);
      ongeveer(hoek(pt[P], pt[recht], pt[Q]), verwacht, 0.5, `hoek ${P} in ${wat}`);
      assert.match(
        label(svg),
        new RegExp(`^Rechthoekige driehoek ${g.L} met de rechte hoek bij ${recht}\\.`),
      );
    }
});

test('goniTri: de zijden staan in de goede verhouding', () => {
  // 3, 4, 5 en 5, 12, 13: de lengtes van de drie lijnen in de figuur hebben dezelfde verhouding.
  for (const [maten, zijden] of [
    [{ AC: 4, BC: 3 }, [3, 4, 5]],
    [{ AB: 13, AC: 12 }, [5, 12, 13]],
    [{ AB: 13, BC: 12 }, [5, 12, 13]],
  ])
    for (let stand = 0; stand < 12; stand++) {
      const ls = lijnen(goniTri({ maten, stand }))
          .map(lengte)
          .sort((a, b) => a - b),
        k = ls[2] / zijden[2];
      ls.forEach((l, i) =>
        ongeveer(l / k, zijden[i], 0.02 * zijden[i], `zijde ${i} in stand ${stand}`),
      );
    }
});

test('goniTri: de beschrijving noemt de figuur, maar niet wat gevraagd is', () => {
  // Gevraagd: AB en hoek B. AC = 9 en BC = 5 staan erin, AB ≈ 10,3 en hoek B ≈ 60,9° niet.
  const svg = goniTri({
      maten: { AC: 9, BC: 5 },
      stand: 3,
      labels: { AC: '9', BC: '5', AB: '' },
      boog: { at: 'B', t: '' },
    }),
    desc = label(svg);
  assert.equal(
    desc,
    'Rechthoekige driehoek ABC met de rechte hoek bij C. Lengtes: AC = 9 en BC = 5. Hoek B heeft een boogje.',
  );
  const ab = Math.hypot(9, 5),
    b = (Math.atan(9 / 5) * 180) / Math.PI;
  for (const x of [ab, b, 90 - b])
    for (const n of [0, 1, 2])
      assert.ok(!desc.includes(d(rd(x, n))), `${d(rd(x, n))} in "${desc}"`);
  // Een letter of x° als label komt er wel in, als wat er staat.
  assert.match(
    label(goniTri({ maten: { AC: 9, BC: 5 }, labels: { AB: 'x' }, boog: { at: 'A', t: 'α' } })),
    /AB = x\. Hoek A heeft een boogje met α\./,
  );
});

test('goniTri: een fout in de gegevens geeft een fout', () => {
  assert.throws(() => goniTri({ maten: { AC: 9 } }), /geven geen rechthoekige driehoek/);
  assert.throws(() => goniTri({ maten: { AC: 9, AB: 5 } }), /geven geen rechthoekige driehoek/);
  assert.throws(() => goniTri({ maten: { AC: 9, BC: 5 }, stand: 12 }), /Stand 12/);
  assert.throws(() => goniTri({ maten: { AC: 9, BC: 5 }, labels: { AD: '3' } }), /Geen zijde AD/);
  assert.throws(() => goniTri({ maten: { AC: 9, BC: 5 }, boog: { at: 'D' } }), /Geen hoekpunt D/);
  assert.throws(() => goniTri({ maten: { AB: 9 }, hoeken: { A: 95 } }), /tussen 0° en 90°/);
});

test('gelijkbenigFig: de loodlijn staat loodrecht op het midden van de basis, in elke stand', () => {
  for (let stand = 0; stand < 8; stand++)
    for (const loodlijn of ['stippel', 'lijn']) {
      const svg = gelijkbenigFig({
          basis: 8,
          been: 6,
          stand,
          loodlijn,
          labels: { AB: '8 cm', AC: '6 cm', CD: 'h' },
          boog: [
            { at: 'A', t: 'x°' },
            { at: 'C', p: 'A', q: 'D', t: '' },
          ],
        }),
        wat = `stand ${stand} met ${loodlijn}`,
        pt = punten(svg);
      assertSvg(svg);
      assertLeesbaar(svg, wat);
      assertBeschreven(svg, wat);
      ongeveer(afstand(pt.A, pt.D), afstand(pt.D, pt.B), 0.3, `D in het midden in ${wat}`);
      ongeveer(hoek(pt.D, pt.C, pt.B), 90, 0.5, `de loodlijn in ${wat}`);
      ongeveer(afstand(pt.A, pt.C) / afstand(pt.A, pt.B), 6 / 8, 0.01, `de verhouding in ${wat}`);
      assert.equal(
        lijnen(svg).filter((l) => l.cls === 's d').length,
        loodlijn === 'stippel' ? 1 : 0,
      );
      // Twee streepjes op de benen.
      assert.equal(lijnen(svg).filter((l) => lengte(l) < 12).length, 2);
      const desc = label(svg);
      assert.match(
        desc,
        /^Gelijkbenige driehoek ABC met AC en BC even lang \(met een streepje\)\./,
      );
      assert.match(desc, /loodlijn CD, met de rechte hoek bij D\./);
      assert.match(desc, /Hoek A heeft een boogje met x°\. Hoek ACD heeft een boogje\.$/);
      // De hoogte √20 ≈ 4,47 en de basishoek ≈ 48,2° staan er niet in.
      for (const x of ['4,5', '4,47', '48', '48,2'])
        assert.ok(!desc.includes(x), `${x} in "${desc}"`);
    }
  // Met een basishoek in plaats van een been.
  const pt = punten(gelijkbenigFig({ basis: 10, basishoek: 40, stand: 5 }));
  ongeveer(hoek(pt.A, pt.B, pt.C), 40, 0.5, 'de basishoek');
});

// Met maatBasis staat de maat van de basis bij een maatlijn onder de hele basis, en niet bij het voetpunt,
// waar je hem als de maat van de halve basis zou lezen (#364).
test('gelijkbenigFig: met maatBasis staat de maat van de basis bij een maatlijn', () => {
  for (let stand = 0; stand < 8; stand++) {
    const svg = gelijkbenigFig({
        basis: 8,
        been: 6,
        stand,
        labels: { AB: '8 cm', AC: '6 cm' },
        maatBasis: true,
        boog: [{ at: 'A', t: '' }],
      }),
      wat = `stand ${stand} met maatBasis`;
    assertSvg(svg);
    assertLeesbaar(svg, wat);
    assertBeschreven(svg, wat);
    // De maatlijn en de twee streepjes aan de uiteinden.
    const maat = lijnen(svg).filter((l) => l.cls === 'ax'),
      lang = maat.reduce((a, b) => (lengte(b) > lengte(a) ? b : a));
    assert.equal(maat.length, 3, wat);
    // De maatlijn is even lang als de basis: 8 tegen een been van 6.
    const been = lijnen(svg)
      .filter((l) => l.cls === 's')
      .map(lengte)
      .sort((a, b) => a - b);
    ongeveer(lengte(lang) / been[been.length - 2], 8 / 6, 0.02, `de maatlijn in ${wat}`);
    // De maat staat dichter bij het midden van de maatlijn dan bij een van de uiteinden.
    const t = teksten(svg).find((x) => x.t === '8 cm'),
      m = [(lang.p[0] + lang.q[0]) / 2, (lang.p[1] + lang.q[1]) / 2];
    assert.ok(
      afstand(t.c, m) < afstand(t.c, lang.p) && afstand(t.c, m) < afstand(t.c, lang.q),
      wat,
    );
    assert.match(label(svg), /Lengtes: AB = 8 cm en AC = 6 cm\./);
  }
});

test('hoogteFig: de hoeken kloppen en het voetpunt ligt op de basis of op het verlengde', () => {
  for (const hoeken of [
    { A: 40, B: 65 },
    { A: 110, B: 30 },
    { A: 25, B: 120 },
    { A: 70, B: 70 },
  ])
    for (let stand = 0; stand < 8; stand++) {
      const svg = hoogteFig({
          hoeken,
          stand,
          labels: { AB: '12 cm', CD: 'h', AC: '' },
          boog: [
            { at: 'A', t: `${hoeken.A}°` },
            { at: 'B', t: `${hoeken.B}°` },
          ],
        }),
        wat = `${JSON.stringify(hoeken)} stand ${stand}`,
        pt = punten(svg),
        stomp = hoeken.A > 90 ? 'A' : hoeken.B > 90 ? 'B' : null;
      assertSvg(svg);
      assertLeesbaar(svg, wat);
      assertBeschreven(svg, wat);
      ongeveer(hoek(pt.A, pt.B, pt.C), hoeken.A, 0.5, `hoek A in ${wat}`);
      ongeveer(hoek(pt.B, pt.A, pt.C), hoeken.B, 0.5, `hoek B in ${wat}`);
      ongeveer(hoek(pt.D, pt.C, stomp === 'B' ? pt.A : pt.B), 90, 0.5, `de hoogtelijn in ${wat}`);
      // Ligt D tussen A en B, dan is AD + DB = AB.
      const binnen =
        Math.abs(afstand(pt.A, pt.D) + afstand(pt.D, pt.B) - afstand(pt.A, pt.B)) < 0.5;
      assert.equal(binnen, !stomp, `D in ${wat}`);
      assert.equal(lijnen(svg).filter((l) => l.cls === 's d').length, stomp ? 2 : 1);
      assert.match(
        label(svg),
        stomp
          ? new RegExp(`D ligt op het gestippelde verlengde van AB, voorbij ${stomp}\\.`)
          : /D ligt op AB\./,
      );
    }
  assert.throws(() => hoogteFig({ hoeken: { A: 90, B: 40 } }), /geven geen driehoek/);
  assert.throws(() => hoogteFig({ hoeken: { A: 100, B: 80 } }), /geven geen driehoek/);
});

test('goniFig: zonder eigen beschrijving noemt hij de punten, maten, rechte hoeken en boogjes', () => {
  const svg = goniFig({
    pts: { A: [0, 0], B: [6, 0], C: [6, 3], D: [10, 0] },
    lijnen: ['AB', 'BC', 'CA', 'BD', 'DC'],
    rechts: [{ at: 'B', p: 'A', q: 'C' }],
    bogen: [{ at: 'A', p: 'B', q: 'C', t: '27°' }],
    zijden: [{ a: 'B', b: 'C', t: '3 cm' }],
  });
  assertSvg(svg);
  assertLeesbaar(svg, 'goniFig');
  assert.equal(
    label(svg),
    'Figuur met de punten A, B, C en D. Lengtes: BC = 3 cm. Hoek ABC is recht. Hoek BAC heeft een boogje met 27°.',
  );
});

// De viewBox als [x, y, breedte, hoogte].
const viewBox = (svg) =>
  svg
    .match(/viewBox="([^"]+)"/)[1]
    .split(' ')
    .map(Number);

test('goniTri: bij elke stand, draai en scherpe hoek valt alles binnen de viewBox en blijft een boogje-label bij zijn hoekpunt', () => {
  for (const hoek of [8, 10, 15, 30, 60])
    for (let stand = 0; stand < 12; stand++)
      for (let draai = 0; draai < 360; draai += 20) {
        const svg = goniTri({
            L: 'ABC',
            maten: { AC: 8 },
            hoeken: { A: hoek },
            labels: { AC: '8 cm', BC: 'x' },
            boog: { at: 'A', t: `${hoek}°` },
            stand,
            draai,
          }),
          wat = `hoek ${hoek} stand ${stand} draai ${draai}`,
          pt = punten(svg);
        assertSvg(svg);
        assertLeesbaar(svg, wat, hoek < 15 ? `${hoek}°` : undefined);
        // Het label van het boogje staat dichter bij A dan bij B of C.
        const lab = teksten(svg).find((t) => t.t === `${hoek}°`);
        for (const k of 'BC')
          assert.ok(
            afstand(lab.c, pt.A) < afstand(lab.c, pt[k]),
            `${hoek}° bij A en niet bij ${k} in ${wat}`,
          );
      }
});

test('goniTri: een verhouding scherper dan 8 tegen 1 geeft een duidelijke fout', () => {
  assert.throws(() => goniTri({ maten: { AC: 8 }, hoeken: { A: 5 } }), /meer dan 8 tegen 1/);
  assert.throws(() => goniTri({ maten: { AC: 9, BC: 1 } }), /meer dan 8 tegen 1/);
  assertSvg(goniTri({ maten: { AC: 8 }, hoeken: { A: 8 } }));
});
