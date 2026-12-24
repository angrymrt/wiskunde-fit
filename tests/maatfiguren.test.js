// Figuren met maten (#453, #454): maatFig(), randZin() en randPunten() in src/js/maatfiguren.js. De tests kijken bij veel vragen of de
// figuur een geldige SVG is, of hij past op een scherm van 320 px, en of geen maat een andere maat of een lijn raakt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { maatFig, randZin, randPunten, cirkel } from '../src/js/maatfiguren.js';
import { withSeed } from '../src/js/math.js';
import onderwerp from '../src/js/topics/omtrek-en-oppervlakte.js';
import cirkels from '../src/js/topics/rekenen-aan-de-cirkel.js';
import inhoud from '../src/js/topics/inhoud.js';
import aanzichten from '../src/js/topics/aanzichten.js';

const getallen = (s) => s.match(/-?[\d.]+/g).map(Number);
// De punten van een pad met L en A. Een boog in een SVG met sweep 0 gaat op het scherm tegen de klok in. Met y omlaag
// is dat voor randPunten met de klok mee.
const padPunten = (deel) =>
  randPunten(
    [...deel.matchAll(/([MLA])([^MLA]+)/g)].map(([, soort, rest]) => {
      const n = getallen(rest);
      return soort === 'A' ? [n[5], n[6], n[4] ? n[0] : -n[0]] : n;
    }),
  );
// Alle lijnstukken, ook die van de veelhoeken en de bogen (als korte lijnstukken).
const lijnen = (svg) => [
  ...[...svg.matchAll(/<line class="(?!gl)[^"]*" ([^>]*)\/>/g)].map((m) =>
    getallen(m[1].replace(/[xy]\d/g, '')),
  ),
  ...[...svg.matchAll(/<path class="s" d="([^"]+)"/g)].flatMap((m) =>
    m[1]
      .split('Z')
      .filter(Boolean)
      .flatMap((deel) => {
        const p = padPunten(deel);
        return p.map((a, i) => [...a, ...p[(i + 1) % p.length]]);
      }),
  ),
];
const teksten = (svg) =>
  [
    ...svg.matchAll(
      /<text class="[^"]+" text-anchor="middle" x="([\d.-]+)" y="([\d.-]+)">([^<]+)</g,
    ),
  ].map(([, x, y, t]) => {
    const w = [...t].reduce((s, c) => s + (c === ',' ? 3.5 : 7), 0);
    return { t, x0: +x - w / 2, x1: +x + w / 2, y0: +y - 11, y1: +y + 1 };
  });

function assertLeesbaar(svg, wat) {
  assert.doesNotMatch(svg, / id="|NaN|undefined|Infinity/, wat);
  const [vx, vy, W, H] = getallen(svg.match(/viewBox="([^"]+)"/)[1]),
    ts = teksten(svg);
  assert.ok(W <= 230 && H <= 260, `${wat}: ${W} bij ${H} is te groot`);
  ts.forEach((a, i) => {
    assert.ok(a.x0 >= vx && a.y0 >= vy && a.x1 <= vx + W && a.y1 <= vy + H, `${a.t} buiten ${wat}`);
    for (const b of ts.slice(i + 1))
      assert.ok(
        a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0,
        `"${a.t}" en "${b.t}" raken elkaar in ${wat}`,
      );
    for (const [x1, y1, x2, y2] of lijnen(svg))
      for (let k = 0; k <= 200; k++) {
        const x = x1 + ((x2 - x1) * k) / 200,
          y = y1 + ((y2 - y1) * k) / 200;
        assert.ok(
          !(x > a.x0 && x < a.x1 && y > a.y0 && y < a.y1),
          `"${a.t}" raakt een lijn in ${wat}`,
        );
      }
  });
}

test('de maten in de figuren van Omtrek en oppervlakte raken niets', () => {
  for (const [id, , maak] of onderwerp.skills)
    if ([437, 440].includes(id))
      for (let seed = 0; seed < 400; seed++) {
        const q = withSeed(seed, maak),
          extra = q.steps.map((s) => s.h).filter((h) => h?.startsWith('<svg'));
        [q.fig, ...extra].forEach((f) => assertLeesbaar(f, `vraag ${id}, seed ${seed}`));
      }
});

for (const o of [cirkels, inhoud, aanzichten])
  test(`de maten in de figuren van ${o.title} raken niets`, () => {
    for (const [id, , maak] of o.skills)
      for (let seed = 0; seed < 1000; seed++) {
        const q = withSeed(seed, maak),
          extra = q.steps.map((s) => s.h).filter((h) => h?.startsWith('<svg'));
        [q.fig, ...extra]
          .filter(Boolean)
          .forEach((f) => assertLeesbaar(f, `vraag ${id}, seed ${seed}`));
      }
    for (const { ex, ex2 } of o.learn)
      for (const { q, steps } of [ex, ex2].filter(Boolean))
        for (const h of [q, ...steps.map((s) => s.h || '')]) {
          const svg = h.match(/<svg.*<\/svg>/)?.[0];
          if (svg) assertLeesbaar(svg, 'een voorbeeld');
        }
  });

test('een cirkel en een halve cirkel worden een boog met de goede kant naar buiten', () => {
  const grootte = (p) => {
    const q = randPunten(p, 500),
      xs = q.map((k) => k[0]),
      ys = q.map((k) => k[1]);
    return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map(
      (x) => Math.round(x * 100) / 100,
    );
  };
  assert.deepEqual(grootte(cirkel(1, 2, 3)), [-2, 4, -1, 5]);
  // Tegen de klok in bolt de boog bovenop naar buiten, en met de klok mee is het een hap eruit.
  const poort = (r) => [
    [0, 0],
    [4, 0],
    [4, 3],
    [0, 3, r],
  ];
  assert.deepEqual(grootte(poort(2)), [0, 4, 0, 5]);
  assert.deepEqual(grootte(poort(-2)), [0, 4, 0, 3]);
  // Een kwartcirkel om (0, 0).
  for (const [x, y] of randPunten([
    [0, 0],
    [2, 0],
    [0, 2, 2],
  ]).slice(2))
    // prettier-ignore
    assert.ok(Math.abs(Math.hypot(x, y) - 2) < 1e-9);
  const svg = maatFig({ vlakken: [{ p: cirkel(0, 0, 1) }], desc: 'Een cirkel' });
  assert.equal(svg.match(/A[\d.]+ /g).length, 4);
  assertLeesbaar(svg, 'cirkel');
});

test('een maat staat aan de gekozen kant, ook bij een schuine lijn', () => {
  const svg = maatFig({
    lijnen: [
      [
        [0, 0],
        [4, 3],
      ],
    ],
    maten: [{ van: [0, 0], tot: [4, 3], t: 5, naar: [-1, 1] }],
    desc: 'Een lijnstuk van 5',
  });
  assertLeesbaar(svg, 'schuin');
  const [t] = teksten(svg),
    [x1, y1, x2, y2] = lijnen(svg)[0];
  assert.ok((t.x0 + t.x1) / 2 < (x1 + x2) / 2 && (t.y0 + t.y1) / 2 < (y1 + y2) / 2);
});

test('randZin beschrijft elke zijde, ook een schuine en een zonder maat', () => {
  const p = [
    [0, 0],
    [4, 0],
    [2, 3],
    [0, 3],
  ];
  assert.equal(
    randZin(p),
    '4 naar rechts; schuin: 2 naar links en 3 omhoog; 2 naar links; 3 omlaag',
  );
  assert.match(
    randZin(p, (i) => i === 0 && '4'),
    /^4 naar rechts; .*; een stuk zonder maat naar links;/,
  );
});
