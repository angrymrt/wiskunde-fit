// Bewaren in de browser: mislukte opslag, en een tabblad dat achterloopt bij de proeftoets.
// Deze test geeft Node een eigen opslag, dus de modules worden pas daarna geladen.
import test from 'node:test';
import assert from 'node:assert/strict';

const data = new Map();
// Welke sleutels nu niet te bewaren zijn, zoals bij een volle opslag.
let full = new Set();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => {
      if (full.has(k)) throw new DOMException('De opslag is vol', 'QuotaExceededError');
      data.set(k, String(v));
    },
    removeItem: (k) => data.delete(k),
  },
});
globalThis.window = globalThis;

const { STORE, load, opslag, prog, rec } = await import('../src/js/progress.js');
const { buildTest, finishTest, vToetsRes } = await import('../src/js/ui/exam.js');
const { TEST_KEY, RESULT_KEY, loadTests, saveTest, stopTest, storeTest } =
  await import('../src/js/ui/toets-opslag.js');
const { state } = await import('../src/js/ui/state.js');
const { storageNotice } = await import('../src/js/ui/layout.js');

function reset() {
  data.clear();
  full = new Set();
  Object.assign(opslag, { voortgang: false, toets: false, gemeld: false });
  load();
  state.test = null;
  state.result = null;
}
const stored = () => JSON.parse(data.get(STORE)).skills;
const newTest = (id) => ({ id, items: buildTest([3, 4], 2), i: 0, spent: 0, since: null });

test('na een mislukte poging bewaart de voortgang weer als het lukt', () => {
  reset();
  full.add(STORE);
  rec(3, true);
  assert.equal(opslag.voortgang, true);
  assert.match(storageNotice(), /role="alert"/);
  // Het geheugen is nu het nieuwst. Een oude bewaarde voortgang zet dat niet terug.
  data.set(STORE, JSON.stringify({ v: 5, skills: { 3: [0, 0] } }));
  rec(3, true);
  assert.deepEqual(prog.skills[3], [1, 1]);
  full.clear();
  rec(3, false);
  assert.equal(opslag.voortgang, false);
  assert.equal(storageNotice(), '');
  assert.deepEqual(stored()[3], [1, 1, 0]);
});

test('een melding die al is voorgelezen, wordt niet bij elk scherm opnieuw voorgelezen', () => {
  reset();
  full.add(STORE);
  rec(3, true);
  opslag.gemeld = true;
  assert.doesNotMatch(storageNotice(), /role="alert"/);
  assert.match(storageNotice(), /niet worden bewaard/);
});

test('een mislukte proeftoets houdt het lezen van de voortgang niet tegen', () => {
  reset();
  full.add(TEST_KEY);
  state.test = newTest(1);
  saveTest();
  assert.equal(opslag.toets, true);
  assert.equal(opslag.voortgang, false);
  assert.match(storageNotice(), /niet worden bewaard/);
  // Een ander tabblad bewaart voortgang. Die komt gewoon binnen.
  data.set(STORE, JSON.stringify({ v: 5, skills: { 4: [1] } }));
  load();
  assert.deepEqual(prog.skills, { 4: [1] });
  full.clear();
  saveTest();
  assert.equal(opslag.toets, false);
});

test('een proeftoets die niet bewaard kon worden, blijft lopen tot je stopt', () => {
  reset();
  full.add(TEST_KEY);
  state.test = newTest(1);
  saveTest();
  // Een ander tabblad bewaart een uitslag of wist alles. Het geheugen gaat voor.
  loadTests();
  assert.equal(state.test?.id, 1);
  assert.equal(storeTest(), true);
  // Gestopt: er is niets meer dat niet bewaard kon worden, dus de melding verdwijnt.
  stopTest();
  assert.equal(opslag.toets, false);
  assert.equal(storageNotice(), '');
});

test('lukt het bewaren van de uitslag niet, dan telt de proeftoets één keer en blijft de melding', () => {
  reset();
  state.test = newTest(1);
  saveTest();
  full.add(RESULT_KEY);
  finishTest();
  assert.equal(state.test, null);
  assert.equal(data.has(TEST_KEY), false);
  assert.equal(data.has(RESULT_KEY), false);
  // De uitslag staat in het geheugen, en het scherm zegt dat die niet is bewaard.
  assert.equal(state.result.items.length, 2);
  assert.ok(state.result.max > 0);
  assert.equal(opslag.toets, true);
  assert.match(storageNotice(), /niet worden bewaard/);
  // Elke vraag telt één keer mee voor de voortgang, en die is wel bewaard.
  const counted = Object.values(stored()).reduce((n, a) => n + a.length, 0);
  assert.equal(counted, 2);
});

test('een tabblad dat achterliep, zet een ingeleverde proeftoets niet terug', () => {
  reset();
  state.test = newTest(1);
  saveTest();
  assert.equal(storeTest(), true);
  // Een ander tabblad levert in: de proeftoets is weg en de uitslag staat er.
  const result = JSON.parse(data.get(TEST_KEY));
  Object.assign(result, { score: 1, max: 2, time: 60 });
  result.items = result.items.map((x) => ({ ...x, c: { each: [true, false] }, got: 1, max: 2 }));
  data.set(RESULT_KEY, JSON.stringify(result));
  data.delete(TEST_KEY);
  assert.equal(storeTest(), false);
  assert.equal(state.test, null);
  assert.equal(data.has(TEST_KEY), false);
  assert.equal(state.result.score, 1);
});

test('een tabblad dat achterliep, overschrijft een nieuwe proeftoets van een ander tabblad niet', () => {
  reset();
  state.test = newTest(1);
  saveTest();
  data.set(TEST_KEY, JSON.stringify({ ...JSON.parse(data.get(TEST_KEY)), id: 2 }));
  assert.equal(storeTest(), false);
  assert.equal(state.test.id, 2);
  assert.equal(JSON.parse(data.get(TEST_KEY)).id, 2);
});

test('een proeftoets van voor versie 1.11.4, zonder id, loopt gewoon door', () => {
  reset();
  state.test = newTest(undefined);
  saveTest();
  assert.equal(storeTest(), true);
});

test('een beschadigde proeftoets of uitslag wordt niet gelezen', () => {
  reset();
  state.test = newTest(1);
  saveTest();
  const good = JSON.parse(data.get(TEST_KEY));
  loadTests();
  assert.equal(state.test.id, 1);
  const broken = [
    { ...good, spent: 'x' },
    { ...good, i: 5 },
    { ...good, items: [] },
    { ...good, items: good.items.map((x) => ({ ...x, vals: null })) },
    { ...good, items: good.items.map((x) => ({ ...x, q: { q: 1 } })) },
    { ...good, items: good.items.map((x) => ({ ...x, q: { ...x.q, fields: [], mc: null } })) },
    { ...good, items: good.items.map((x) => ({ ...x, id: 999999 })) },
  ];
  for (const t of broken) {
    data.set(TEST_KEY, JSON.stringify(t));
    loadTests();
    assert.equal(state.test, null, JSON.stringify(t).slice(0, 80));
  }
  // Een uitslag heeft ook het nakijken nodig.
  data.set(RESULT_KEY, JSON.stringify(good));
  loadTests();
  assert.equal(state.result, null);
});

test('de plaatjes van een proeftoets blijven bij de uitslag bewaard (#340)', () => {
  reset();
  state.test = newTest(1);
  saveTest();
  // Een nagebootste iconen.js: de tweede vraag sluit een reeks af, en het plaatje is een ster.
  const iconen = {
    reeksEinden: (oks) => (oks.length === 2 ? [1] : []),
    kiesIcoon: () => ({ id: 'ster' }),
  };
  finishTest(iconen);
  assert.deepEqual(state.result.plaatjes, [{ vraag: 1, id: 'ster' }]);
  assert.deepEqual(JSON.parse(data.get(RESULT_KEY)).plaatjes, [{ vraag: 1, id: 'ster' }]);
  // Teruglezen na opnieuw laden geeft dezelfde plaatjes.
  state.result = null;
  loadTests();
  assert.deepEqual(state.result.plaatjes, [{ vraag: 1, id: 'ster' }]);
});

test('het resultaat toont de plaatjes bovenaan en bij de vraag die de reeks afsloot (#342)', () => {
  reset();
  state.test = newTest(1);
  saveTest();
  finishTest({
    reeksEinden: () => [1],
    kiesIcoon: () => ({ id: 'hart' }),
  });
  const html = vToetsRes();
  assert.match(html, /1 keer 5 goed achter elkaar!/);
  // Eén keer bovenaan in het blauwe vak, en één keer bij Vraag 2.
  assert.equal(html.match(/aria-label="Plaatje: hart"/g).length, 2);
  const bijVraag = html.split('<h3 class="plain-h">Vraag 2</h3>')[1].split('<div class="resq">')[0];
  assert.match(bijVraag, /Plaatje: hart/);
  assert.doesNotMatch(
    html.split('<h3 class="plain-h">Vraag 2</h3>')[0].split('<h3 class="plain-h">Vraag 1</h3>')[1],
    /Plaatje/,
  );
  // Dezelfde toestand geeft dezelfde HTML.
  assert.equal(vToetsRes(), html);
  // Een uitslag zonder plaatjes toont er geen.
  state.result.plaatjes = [];
  assert.doesNotMatch(vToetsRes(), /Plaatje|achter elkaar/);
});

test('een uitslag zonder plaatjes, of met kapotte plaatjes, werkt gewoon', () => {
  reset();
  state.test = newTest(1);
  saveTest();
  finishTest();
  assert.equal(state.result.plaatjes, undefined);
  // Een oude uitslag heeft geen plaatjes; een kapotte lijst en onbekende nummers vallen weg.
  const bewaard = JSON.parse(data.get(RESULT_KEY));
  const kapot = [
    null,
    { vraag: 7, id: 'ster' },
    { vraag: 0, id: '<x>' },
    { vraag: 0 },
    { vraag: 0, id: null },
    { vraag: 0, id: 'ster' },
  ];
  for (const plaatjes of [undefined, 'ster', kapot]) {
    data.set(RESULT_KEY, JSON.stringify({ ...bewaard, plaatjes }));
    state.result = null;
    loadTests();
    assert.deepEqual(
      state.result.plaatjes,
      Array.isArray(plaatjes) ? [{ vraag: 0, id: 'ster' }] : [],
    );
  }
});

test('de tussenstappen tellen in de proeftoets niet mee, en de uitslag zegt waar het misging (#393)', async () => {
  const { TOPICS, makeQuestion } = await import('../src/js/topics/index.js');
  reset();
  const topic = TOPICS.find((t) => t.slug === 'snijpunten-van-een-parabool-en-een-lijn'),
    skill = topic.skills.find((s) => s.id === 337),
    q = makeQuestion(skill, 5),
    [r, s] = q.fields.map((f) => f.a),
    item = (vals) => ({ topic, skill, q, vals });
  state.test = {
    id: 1,
    items: [
      item([String(r), String(s), `x = ${r} of x = ${s + 1}`]),
      item([String(r), String(s + 1), `x = ${r} of x = ${s + 1}`]),
      item([String(r), String(s + 1), '']),
    ],
    i: 0,
    spent: 0,
    since: null,
  };
  saveTest();
  finishTest();
  const [goed, fout, leeg] = state.result.items;
  // Een goed antwoord blijft goed, ook met een foute regel, en de uitslag klaagt dan niet.
  assert.ok(goed.c.ok);
  assert.equal(goed.tussen, undefined);
  assert.ok(!fout.c.ok);
  assert.match(fout.tussen, /ging het mis in regel 1/);
  assert.equal(leeg.tussen, '');
  assert.equal(state.result.score, 2 + 1 + 1);
  const html = vToetsRes();
  assert.equal(html.match(/ging het mis in regel/g).length, 1);
  // Na opnieuw laden staat het er nog.
  state.result = null;
  loadTests();
  assert.match(vToetsRes(), /ging het mis in regel 1/);
});
