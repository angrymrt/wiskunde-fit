// Het scherm direct na inleveren (#341): het afspeelplan en het eindbeeld. De beweging zelf (toets-animatie.js)
// staat in tests/browser.e2e.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { afspeelplan, vToetsKlaar } from '../src/js/ui/exam.js';
import { state } from '../src/js/ui/state.js';

// Een uitslag met alleen wat het scherm nodig heeft: per vraag of het goed was en hoeveel punten.
const uitslag = (tekst, plaatjes = []) => {
  const items = [...tekst].map((c) => ({
    c: { ok: c === '1' },
    got: c === '1' ? 1 : c === 'h' ? 1 : 0,
    max: 1,
  }));
  return {
    items,
    score: items.reduce((n, x) => n + x.got, 0),
    max: items.length,
    time: 125,
    plaatjes,
  };
};

test('het afspeelplan laat een reeks groeien, breekt die bij een fout en sluit af met een plaatje', () => {
  const plan = afspeelplan(uitslag('1111101', [{ vraag: 4, id: 'ster' }]));
  assert.deepEqual(
    plan.map((s) => s.reeks),
    [[0], [0, 1], [0, 1, 2], [0, 1, 2, 3], [0, 1, 2, 3, 4], [], [6]],
  );
  assert.equal(plan[4].plaatje, 'ster');
  assert.equal(plan[3].plaatje, null);
  assert.deepEqual(plan[5].afgebroken, [], 'na een volle reeks is er niets meer om af te breken');
  assert.deepEqual(
    plan.map((s) => s.punten),
    [1, 2, 3, 4, 5, 5, 6],
  );
});

test('een fout zet de lopende reeks terug, en een reeks begint na 5 opnieuw', () => {
  const plan = afspeelplan(uitslag('1110111111111', [{ vraag: 8, id: 'hart' }]));
  assert.deepEqual(plan[3].afgebroken, [0, 1, 2]);
  assert.equal(plan[3].goed, false);
  assert.equal(plan[8].plaatje, 'hart');
  assert.deepEqual(plan[9].reeks, [9]);
  // Een plaatje bij een vraag die geen reeks afsluit, telt niet mee.
  const vals = afspeelplan(uitslag('1111', [{ vraag: 3, id: 'ster' }]));
  assert.equal(vals[3].plaatje, null);
});

test('een deels goede vraag telt voor de score maar breekt de reeks', () => {
  const plan = afspeelplan(uitslag('11h11'));
  assert.deepEqual(plan[2].afgebroken, [0, 1]);
  assert.equal(plan[2].punten, 3);
  assert.equal(plan[4].punten, 5);
});

test('het scherm zonder uitslag verwijst naar de proeftoets', () => {
  const was = state.result;
  state.result = null;
  try {
    assert.match(vToetsKlaar(), /Maak een proeftoets/);
  } finally {
    state.result = was;
  }
});

test('het eindbeeld toont score, cijfer, plaatjes en de knop naar het nakijken', () => {
  const was = [state.result, state.klaar];
  state.result = uitslag('111110111', [{ vraag: 4, id: 'ster' }]);
  try {
    // Zolang de animatie loopt staat alles op nul, en is er een knop om over te slaan.
    state.klaar = { eind: false };
    const loopt = vToetsKlaar();
    assert.match(loopt, /id="klaar-score">0\/9</);
    assert.match(loopt, /data-act="klaarskip"/);
    assert.doesNotMatch(loopt, /Alle vragen nakijken|class="gn goed"/);
    // Daarna, en bij een scherm zonder animatie (zoals in Node), staat het eindbeeld er.
    for (const k of [{ eind: true }, null]) {
      state.klaar = k;
      const html = vToetsKlaar();
      assert.match(html, /id="klaar-score">8\/9</);
      assert.match(html, /Ongeveer een 9</);
      assert.match(html, /1 keer 5 goed achter elkaar!/);
      assert.equal((html.match(/class="gn goed"/g) || []).length, 8);
      assert.equal((html.match(/class="gn fout"/g) || []).length, 1);
      assert.match(html, /id="nakijken" href="\/proeftoets\/uitslag"/);
      assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
      assert.doesNotMatch(html, /klaarskip/);
    }
    // Zonder plaatjes is er geen zin over reeksen.
    state.result = uitslag('0101');
    assert.doesNotMatch(vToetsKlaar(), /achter elkaar/);
  } finally {
    [state.result, state.klaar] = was;
  }
});

test('dezelfde toestand geeft dezelfde HTML', () => {
  const was = [state.result, state.klaar];
  state.result = uitslag('11111', [{ vraag: 4, id: 'ster' }]);
  try {
    state.klaar = { eind: true };
    assert.equal(vToetsKlaar(), vToetsKlaar());
  } finally {
    [state.result, state.klaar] = was;
  }
});
