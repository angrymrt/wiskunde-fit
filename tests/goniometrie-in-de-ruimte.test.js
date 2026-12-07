// Goniometrie in de ruimte (#365): de figuur van 320 is goed te lezen en verklapt de hoek niet, 324 heeft een
// figuur met letters in de vraag, en de valkuil tan/cos in plaats van de inverse kan afgaan (maar niet bij het
// goede antwoord). 325 en 326 (#374): de valkuilen bij een punt op een ribbe en bij een genummerde hoek.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPIC, makeQuestion } from '../src/js/topics/index.js';
import { withSeed } from '../src/js/math.js';
import { checkAnswer, findTrap } from '../src/js/answers.js';
import ruimte, {
  benoemKeuze,
  benoemLijnen,
  balkVorm,
  leesbaar,
} from '../src/js/topics/goniometrie-in-de-ruimte.js';

const skill = (id) => TOPIC['goniometrie-in-de-ruimte'].skills.find((s) => s.id === id);
const label = (html) => html.match(/aria-label="([^"]*)"/)[1];
// De hoekpunten van een balk als bits, in de volgorde van de letters.
const BIT = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [1, 1, 1],
  [0, 1, 1],
];
const SEEDS = Array.from({ length: 400 }, (_, i) => i + 1);

test('320: de figuur is voor elke seed goed te lezen', () => {
  assert.equal(ruimte.slug, 'goniometrie-in-de-ruimte');
  for (const seed of SEEDS) {
    const k = withSeed(seed, benoemKeuze),
      nm = (b) => k.L[BIT.findIndex((x) => x.every((c, a) => c === b[a]))],
      [R, P, Q] = [k.t.R, k.t.P, k.t.Q].map(nm);
    assert.ok(
      leesbaar(balkVorm(k.L, k.dims), {}, benoemLijnen(k), {
        at: k.bijQ ? Q : P,
        p: R,
        q: k.bijQ ? P : Q,
      }),
      `seed ${seed}`,
    );
  }
});

test('320: de beschrijving noemt alleen het hoekpunt van het boogje, niet tussen welke lijnen', () => {
  for (const seed of SEEDS) {
    const q = makeQuestion(skill(320), seed),
      tekst = label(q.fig),
      X = q.fields[0].a[2];
    assert.match(tekst, new RegExp(`Bij ${X} staat een boogje\.`), `seed ${seed}`);
    assert.doesNotMatch(tekst, /tussen/, `seed ${seed}`);
  }
});

test('324: de figuur en de letters staan in de vraag', () => {
  for (const seed of SEEDS.slice(0, 60)) {
    const q = makeQuestion(skill(324), seed);
    assert.ok(q.fig?.startsWith('<svg'), `seed ${seed}: figuur`);
    assert.match(q.q, /ABCD/, `seed ${seed}: letters in de vraag`);
  }
});

test('tan of cos in plaats van de inverse gaat af, en nooit bij het goede antwoord', () => {
  const rad = (g) => (g * Math.PI) / 180;
  for (const id of [321, 322, 323, 324, 325]) {
    let af = 0;
    for (const seed of SEEDS) {
      const q = makeQuestion(skill(id), seed),
        i = q.fields.length - 1,
        a = q.fields[i].a;
      for (const t of q.traps.filter((t) => /-in-plaats-van-inverse$/.test(t.id))) {
        // De verhouding is f(hoek), en de leerling die f gebruikt in plaats van f⁻¹ krijgt f(verhouding).
        const f = t.id.startsWith('tan') ? Math.tan : Math.cos,
          w = f(rad(f(rad(a))));
        const v = q.fields.map((_, j) => (j === i ? w : NaN));
        assert.ok(t.f(v), `${id} seed ${seed}: valkuil gaat af`);
        const goed = q.fields.map((fl) => fl.a);
        assert.ok(!t.f(goed), `${id} seed ${seed}: niet bij het goede antwoord`);
        af++;
      }
    }
    assert.ok(af > 300, `${id}: valkuil bestaat vaak genoeg (${af} van ${SEEDS.length})`);
  }
});

// 325 (#374): de valkuilen voor een verkeerd stuk van de ribbe met P erop gaan af. Elke hoek op één
// decimaal tussen 0° en 90° wordt geprobeerd.
test('325: de valkuilen voor de ribbe met het punt erop gaan af', () => {
  const af = new Set();
  for (const seed of SEEDS.slice(0, 80)) {
    const q = makeQuestion(skill(325), seed);
    assert.match(
      label(q.fig),
      / ligt op | is het midden van /,
      `seed ${seed}: punt in de beschrijving`,
    );
    for (let k = 1; k < 900; k++) {
      const v = [String(k / 10).replace('.', ',')];
      if (!checkAnswer(q, v).ok) af.add(findTrap(q, v)?.id);
    }
  }
  for (const id of ['hele-ribbe', 'verkeerd-deel-van-ribbe', 'verkeerd-vlak', 'wortel-vergeten'])
    assert.ok(af.has(id), `de valkuil ${id} gaat nooit af`);
});

// 326 (#374): beide volgordes van de letters zijn goed, en elke andere keuze krijgt een valkuil.
test('326: ∠ASD en ∠DSA zijn allebei goed, en elke foute keuze heeft een valkuil', () => {
  const af = new Set();
  for (const seed of SEEDS) {
    const q = makeQuestion(skill(326), seed),
      f = q.fields[0],
      X = f.pre[1];
    assert.equal(f.a[2], X, `seed ${seed}: hoekpunt in het midden`);
    assert.equal(f.ook[0], `∠${f.a[3]}${X}${f.a[1]}`, `seed ${seed}: andere volgorde`);
    for (const o of f.sel) {
      const goed = checkAnswer(q, [o]).ok;
      assert.equal(goed, o === f.a || o === f.ook[0], `seed ${seed}: ${o}`);
      if (!goed) {
        const t = findTrap(q, [o]);
        assert.ok(t, `seed ${seed}: geen valkuil bij ${o}`);
        af.add(t.id);
      }
    }
  }
  assert.deepEqual([...af].sort(), ['hoekpunt-niet-in-het-midden', 'verkeerde-benen']);
});
