// Welke Rekenhulp een vraag krijgt (rekNiveau in ui/question-form.js, #18), en de knop en gegevens die het scherm
// daarvoor tekent. Zonder browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rekNiveau, rekenhulpHTML, REK_NIVEAUS } from '../src/js/ui/question-form.js';
import { rekenToetsenHTML } from '../src/js/ui/rekenhulp.js';
import { uitkomst } from '../src/js/rekenen.js';
import { state } from '../src/js/ui/state.js';
import { TOPICS, makeQuestion } from '../src/js/topics/index.js';
import { MC } from '../src/js/topics/shared.js';

const skill = TOPICS[0].skills[0];
const getal = (extra = {}) => ({ q: '', fields: [{ label: 'x =', a: 1 }], seed: 'abc', ...extra });

test('een vraag met getallen krijgt standaard de uitgebreide Rekenhulp', () => {
  assert.equal(rekNiveau(skill, getal()), 'uitgebreid');
});

test('een vraag of onderwerp kan het niveau kiezen, of de Rekenhulp uitzetten', () => {
  assert.equal(rekNiveau(skill, getal({ rek: 'simpel' })), 'simpel');
  assert.equal(rekNiveau(skill, getal({ rek: false })), false);
  // Een vraag gaat voor op het onderwerp.
  const onderwerp = TOPICS[0];
  const was = onderwerp.rek;
  try {
    onderwerp.rek = 'simpel';
    assert.equal(rekNiveau(skill, getal()), 'simpel');
    assert.equal(rekNiveau(skill, getal({ rek: 'uitgebreid' })), 'uitgebreid');
    onderwerp.rek = false;
    assert.equal(rekNiveau(skill, getal()), false);
  } finally {
    if (was === undefined) delete onderwerp.rek;
    else onderwerp.rek = was;
  }
});

test('elke vraag krijgt de Rekenhulp, en zonder getal om in te vullen begint hij ingeklapt', () => {
  const klap = (q) => /data-rek-klap/.test(rekenhulpHTML(skill, q).attrs);
  assert.equal(klap(getal()), false);
  for (const q of [
    { q: '', mc: MC(['a', 'b'], 0), seed: 'x' },
    getal({ line: { a: 1, b: 0 } }),
    getal({ parabola: { a: 1, b: 0, c: 0 } }),
    getal({ fields: [{ sel: ['<', '>'], a: '<' }] }),
  ]) {
    assert.equal(rekNiveau(skill, q), 'uitgebreid');
    assert.equal(klap(q), true);
  }
  // Een keuzelijst naast een getal heeft wel iets om in te vullen.
  assert.equal(
    klap(
      getal({
        fields: [
          { sel: ['<', '>'], a: '<' },
          { label: 'x', a: 2 },
        ],
      }),
    ),
    false,
  );
});

test('de knop en de gegevens voor het formulier', () => {
  const r = rekenhulpHTML(skill, getal({ rek: 'simpel' }));
  assert.match(r.button, /data-act="rekenhulp"/);
  assert.match(r.button, /aria-expanded="false"/);
  assert.match(r.attrs, /data-rek="simpel"/);
  assert.match(r.attrs, new RegExp(`data-vraag="${skill.id}-abc"`));
  // Zonder Rekenhulp is er geen knop en zijn er geen gegevens.
  assert.deepEqual(rekenhulpHTML(skill, getal({ rek: false })), { button: '', attrs: '' });
  // De knop zegt of het paneel open staat.
  state.rekenhulp.open = true;
  try {
    assert.match(rekenhulpHTML(skill, getal()).button, /aria-expanded="true"/);
  } finally {
    state.rekenhulp.open = false;
  }
});

test('een onbekend niveau is uitgebreid, ook van een onderwerp', () => {
  assert.equal(rekNiveau(skill, getal({ rek: 'eenvoudig' })), 'uitgebreid');
  assert.equal(rekNiveau(skill, getal({ rek: 'simpel' })), 'simpel');
});

test('dezelfde seed geeft dezelfde HTML voor de knop', () => {
  // Het scherm hoort voor dezelfde toestand steeds dezelfde HTML te geven: geen toeval en geen tellers.
  for (const t of TOPICS.slice(0, 6))
    for (const k of t.skills) {
      if (!k.gen) continue;
      const q = makeQuestion(k, 'seed1');
      const a = rekenhulpHTML(k, q);
      assert.deepEqual(a, rekenhulpHTML(k, makeQuestion(k, 'seed1')), k.name);
    }
});

// Hoofdstuk 4 van havo/vwo 1 (#269): in 4.1 is er nog geen rekenmachine, en schatten doe je zonder.
test('decimale getallen, afronden en schatten krijgen geen Rekenhulp', () => {
  const zonder = new Set([260, 261, 262, 263, 264, 265, 266, 267, 268, 272, 273]);
  const met = new Set([
    269, 270, 271, 274, 275, 276, 277, 278, 279, 280, 281, 282, 283, 284, 285, 286, 287, 288,
  ]);
  for (const id of [...zonder, ...met]) {
    const skill = TOPICS.flatMap((t) => t.skills).find((s) => s.id === id);
    assert.ok(skill, `vraagsoort ${id} bestaat`);
    for (let i = 0; i < 3; i++) {
      const q = makeQuestion(skill, `rek${i}`);
      assert.equal(rekNiveau(skill, q), zonder.has(id) ? false : 'uitgebreid', `vraagsoort ${id}`);
    }
  }
});

// Goniometrie (#359): een niveau per vraag met alleen de toetsen die de vraag nodig heeft.
const toetsen = (niveau) =>
  [...rekenToetsenHTML(niveau).matchAll(/<button([^>]*)>([^<]*)<\/button>/g)].map(
    ([, attrs, tekst]) => ({
      tekst,
      k: /data-k="([^"]*)"/.exec(attrs)[1],
      naam: /aria-label="([^"]*)"/.exec(attrs)?.[1],
      attrs,
    }),
  );

test('de niveaus voor goniometrie', () => {
  for (const niveau of ['tan', 'sin', 'cos', 'goni']) {
    assert.equal(rekNiveau(skill, getal({ rek: niveau })), niveau);
    assert.match(
      rekenhulpHTML(skill, getal({ rek: niveau })).attrs,
      new RegExp(`data-rek="${niveau}"`),
    );
  }
  const rij = (niveau) =>
    toetsen(niveau)
      .slice(0, 5)
      .map((t) => t.tekst);
  assert.deepEqual(rij('uitgebreid'), ['x²', '√', 'xʸ', 'π', 'ANS']);
  assert.deepEqual(rij('tan'), ['tan', 'tan⁻¹', '√', 'x²', 'ANS']);
  assert.deepEqual(rij('sin'), ['sin', 'sin⁻¹', '√', 'x²', 'ANS']);
  assert.deepEqual(rij('cos'), ['cos', 'cos⁻¹', '√', 'x²', 'ANS']);
  assert.deepEqual(rij('goni'), ['sin', 'cos', 'tan', '2nd', 'ANS']);
  // Een onbekend niveau krijgt de toetsen van de uitgebreide Rekenhulp.
  assert.deepEqual(rij('tangens'), rij('uitgebreid'));
});

test('een niveau maakt het paneel niet hoger: hoogstens vijf toetsen boven de cijfers', () => {
  const basis = toetsen('simpel').length;
  assert.equal(basis, 20);
  for (const niveau of REK_NIVEAUS) {
    const n = toetsen(niveau).length;
    assert.ok(n <= basis + 5, `${niveau}: ${n} toetsen`);
    // Elk niveau heeft een eigen rij, en valt niet terug op de uitgebreide.
    if (niveau !== 'simpel') assert.equal(n, basis + 5, niveau);
  }
});

test('elke toets heeft een naam voor een schermlezer, en de functies kan de Rekenhulp uitrekenen', () => {
  for (const niveau of REK_NIVEAUS)
    for (const t of toetsen(niveau)) {
      // Een cijfer leest een schermlezer zelf voor.
      if (!/^\d$/.test(t.tekst)) assert.ok(t.naam, `${niveau}: ${t.tekst} heeft een naam`);
      // Een functie zet zijn haakje meteen neer: tan⁻¹(19÷50) en niet tan⁻¹ 19 ÷ 50.
      if (/^(sin|cos|tan)/.test(t.k)) {
        assert.match(t.k, /\($/, `${t.k} met haakje`);
        assert.ok(uitkomst(`${t.k}0,5`)?.tekst, `${t.k}0,5 lukt`);
      }
    }
  const namen = Object.fromEntries(toetsen('tan').map((t) => [t.tekst, t.naam]));
  assert.equal(namen.tan, 'tangens');
  assert.equal(namen['tan⁻¹'], 'inverse tangens');
  assert.equal(
    Object.fromEntries(toetsen('cos').map((t) => [t.tekst, t.naam]))['cos⁻¹'],
    'inverse cosinus',
  );
});

test('bij goni zet 2nd de functies om, en staat hij eerst uit', () => {
  const g = toetsen('goni');
  const tweede = g.find((t) => t.k === '2ND');
  assert.match(tweede.attrs, /aria-pressed="false"/);
  assert.ok(tweede.naam);
  // De functietoetsen hebben data-f, zodat 2nd ze in hun inverse kan omzetten.
  assert.deepEqual(
    g.filter((t) => /data-f=/.test(t.attrs)).map((t) => /data-f="(\w+)"/.exec(t.attrs)[1]),
    ['sin', 'cos', 'tan'],
  );
  // Bij een niveau met één functie staat de inverse er al, en is er geen 2nd.
  for (const niveau of ['tan', 'sin', 'cos', 'uitgebreid', 'simpel'])
    assert.ok(!toetsen(niveau).some((t) => t.k === '2ND' || /data-f=/.test(t.attrs)), niveau);
});
