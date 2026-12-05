// Goniometrie in de ruimte (#365): de figuur van 320 is goed te lezen en verklapt de hoek niet, 324 heeft een
// figuur met letters in de vraag, en de valkuil tan/cos in plaats van de inverse kan afgaan (maar niet bij het
// goede antwoord).
import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPIC, makeQuestion } from '../src/js/topics/index.js';
import { withSeed } from '../src/js/math.js';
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
  for (const id of [321, 322, 323, 324]) {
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
