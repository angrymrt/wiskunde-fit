// Een veld voor een schatting (#269): goed is elk getal dat hoogstens de marge van de precieze uitkomst afligt.
// Zie SF in topics/shared.js, en checkField en schatGrenzen in answers.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SF } from '../src/js/topics/shared.js';
import { TOPICS, makeQuestion } from '../src/js/topics/index.js';
import { checkAnswer, checkField, findTrap, schatGrenzen } from '../src/js/answers.js';

test('een schatting binnen de marge is goed, en erbuiten fout', () => {
  // 48,7 × 21,3 = 1037,31, met een marge van 10%.
  const f = SF('Schatting:', 1037.31, 103.731);
  assert.deepEqual(f, { pre: 'Schatting:', a: 1037.31, post: '', marge: 103.731 });
  for (const [typ, goed] of [
    ['1000', true],
    ['1037,31', true],
    ['950', true],
    ['1 100', true],
    ['1141', true],
    ['933,58', true],
    ['933,5', false],
    ['1141,1', false],
    ['800', false],
    ['10000', false],
    ['100', false],
    ['', false],
    ['ongeveer 1000', false],
  ])
    assert.equal(checkField(f, typ), goed, typ);
});

test('de grenzen in de uitwerking liggen binnen de marge', () => {
  assert.deepEqual(schatGrenzen(1037.31, 103.731), [940, 1140]);
  assert.deepEqual(schatGrenzen(76.54, 7.654), [68.9, 84.1]);
  for (const [a, m] of [
    [1037.31, 103.731],
    [76.54, 7.654],
    [2.1, 0.21],
    [45678, 4567.8],
  ]) {
    const [lo, hi] = schatGrenzen(a, m);
    assert.ok(checkField(SF('', a, m), String(lo).replace('.', ',')), `${lo} bij ${a}`);
    assert.ok(checkField(SF('', a, m), String(hi).replace('.', ',')), `${hi} bij ${a}`);
    assert.ok(lo > a - m - 1e-9 && hi < a + m + 1e-9 && lo < a && a < hi);
  }
});

test('bij Een uitkomst schatten is de schatting met ronde getallen goed', () => {
  const skill = TOPICS.find((t) => t.slug === 'rekenhulp-en-schatten').skills.find(
    (k) => k.id === 272,
  );
  for (let i = 0; i < 300; i++) {
    const q = makeQuestion(skill, (i * 2654435761) >>> 0),
      [f] = q.fields,
      // De schatting uit de uitwerking: de regel "Je schatting is ...".
      regel = q.steps.find((s) => s.startsWith('Je schatting is ')),
      schatting = regel.slice('Je schatting is '.length).replace(/[^\d,]/g, '');
    assert.ok(checkAnswer(q, [schatting]).ok, `${schatting} afgekeurd: ${q.q}`);
    assert.equal(findTrap(q, [schatting]), null);
    // 10 keer te groot of te klein is fout, met een eigen valkuil.
    for (const k of [10, 0.1]) {
      const fout = String(f.a * k).replace('.', ',');
      assert.ok(!checkAnswer(q, [fout]).ok, `${fout} goedgekeurd: ${q.q}`);
      assert.equal(findTrap(q, [fout])?.id, 'komma-verschoven', q.q);
    }
    // Net buiten de marge is fout.
    const buiten = String(f.a + f.marge * 1.05).replace('.', ',');
    assert.ok(!checkAnswer(q, [buiten]).ok, `${buiten} goedgekeurd: ${q.q}`);
    assert.ok(findTrap(q, [buiten]), q.q);
  }
});

// Zoals in het boek schatten we met getallen vanaf 1: geen 0,985 : 0,096 dat je als 1 : 0,1 moet schatten.
test('de som bij schatten en bij "welke kan niet kloppen" heeft geen getal onder 1', () => {
  const skill = (id) => TOPICS.flatMap((t) => t.skills).find((s) => s.id === id);
  const getallen = (tekst) =>
    [
      ...String(tekst)
        .replace(/<[^>]*>/g, '')
        .matchAll(/\d[\d\s]*(?:,\d+)?/g),
    ].map((m) => Number(m[0].replace(/\s/g, '').replace(',', '.')));
  for (let seed = 1; seed <= 300; seed++) {
    const q = makeQuestion(skill(272), seed);
    // De som staat in de vraag en in de eerste regels van de uitwerking.
    const som = [q.q, q.steps[0], q.steps[1]].flatMap(getallen);
    assert.ok(
      som.every((x) => x >= 1),
      `272, seed ${seed}: ${q.q}`,
    );
    const r = makeQuestion(skill(273), seed);
    const sommen = r.mc.opts.map((o) => String(o).split('=')[0]);
    assert.ok(
      sommen.flatMap(getallen).every((x) => x >= 1),
      `273, seed ${seed}: ${sommen}`,
    );
  }
});

// Percentages uit een tabel (281): staat het totaal in de tabel, dan is dat een aparte regel onderaan die opvalt.
test('het totaal in een tabel staat apart onderaan en met een uitleg erbij', async () => {
  const { tabel } = await import('../src/js/typeset.js');
  const html = tabel(
    'Titel',
    ['soort', 'aantal'],
    [
      ['a', '1'],
      ['b', '2'],
    ],
    'Tabel: Titel',
    ['totaal', '3'],
  );
  assert.equal((html.match(/class="totaal"/g) ?? []).length, 1);
  assert.ok(html.indexOf('class="totaal"') > html.indexOf('>b<'), 'totaal staat onder de rijen');
  assert.ok(
    !tabel('Titel', ['soort', 'aantal'], [['a', '1']], 'Tabel: Titel').includes('class="totaal"'),
  );
  const skill = TOPICS.flatMap((t) => t.skills).find((s) => s.id === 281);
  let met = 0,
    zonder = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const q = makeQuestion(skill, seed);
    const heeft = q.q.includes('class="totaal"');
    assert.equal(heeft, q.q.includes('De onderste regel is het totaal'), q.q);
    assert.equal(heeft, !q.steps[0].startsWith('totaal:'), q.q);
    if (heeft) met++;
    else zonder++;
  }
  assert.ok(met > 0 && zonder > 0);
});
