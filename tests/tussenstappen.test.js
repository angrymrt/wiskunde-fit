// De tussenstappen bij een vergelijking (#393): welke regel klopt, welke aantoonbaar niet, en welke de site
// niet beoordeelt. Een regel die niet zeker fout is, mag nooit fout heten.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STAPPEN } from '../src/js/math.js';
import {
  TS,
  stapOordeel as oordeel,
  stappenMelding as melding,
  stappenZien as zien,
} from '../src/js/tussenstappen.js';
import { TOPICS, makeQuestion } from '../src/js/topics/index.js';
import { checkAnswer, fillState } from '../src/js/answers.js';
import { fieldsHTML } from '../src/js/ui/question-form.js';
import { uitdrukkingToetsen, uitdrukkingTyp } from '../src/js/ui/rekenhulp.js';

const allemaal = (doel, lijst, verwacht) => {
  for (const r of lijst)
    assert.equal(oordeel(r, doel), verwacht, `${r} bij ${JSON.stringify(doel)}`);
};

test('een regel met dezelfde oplossingen als de vergelijking klopt', () => {
  // x² − 6x + 5 = 0, met de oplossingen 1 en 5.
  allemaal(
    TS([[1, -6, 5]]),
    [
      'x^2 - 6x + 5 = 0',
      'x² − 6x + 5 = 0',
      'x^2 = 6x - 5',
      '2x^2 - 12x + 10 = 0',
      '-x^2 + 6x - 5 = 0',
      'x(x - 6) = -5',
      '(x - 1)(x - 5) = 0',
      'x - 1 = 0 of x - 5 = 0',
      'x - 1 = 0 ∨ x - 5 = 0',
      'x = 1 v x = 5',
      'x = 1 of x = 5',
      'x=1 of x=5',
      'x = (6 + √16)/2 of x = (6 - √16)/2',
      'x = (6 ± √16)/2',
      'x = (-(-6) + √(36 - 20))/(2 · 1) of x = (-(-6) - √(36 - 20))/(2 · 1)',
      '1/2x^2 - 3x + 2 1/2 = 0',
      '0,5x^2 - 3x + 2,5 = 0',
      'X = 1 of x = 5'.toLowerCase(),
    ],
    'goed',
  );
});

test('een regel die aantoonbaar andere oplossingen heeft, is fout', () => {
  allemaal(
    TS([[1, -6, 5]]),
    [
      'x^2 - 6x - 5 = 0',
      'x^2 + 6x + 5 = 0',
      '(x + 1)(x + 5) = 0',
      'x = 1 of x = 4',
      'x = -1 of x = -5',
      'x = 2',
      'x^2 + 9 = 0',
      'x = (-6 + √16)/2 of x = (-6 - √16)/2',
      'x = 1,4 of x = 5',
    ],
    'fout',
  );
  // Een product dat een getal is, maar elke factor gelijk aan dat getal: x(x − 3) = 10 geeft niet x = 10.
  allemaal(TS([[1, -3, -10]]), ['x(x - 3) = 10', 'x = -2 of x = 5'], 'goed');
  allemaal(TS([[1, -3, -10]]), ['x = 10 of x - 3 = 10', 'x = 10 of x = 13'], 'fout');
  // Geen oplossing: x² = −8. Een regel met een oplossing past daar niet bij.
  allemaal(TS([[2, 0, 16]]), ['x^2 = -8', '2x^2 = -16'], 'goed');
  allemaal(TS([[2, 0, 16]]), ['x^2 = 8', 'x = √8 of x = -√8'], 'fout');
});

test('wat de site niet zeker kan beoordelen, is nooit fout', () => {
  allemaal(
    TS([[1, -6, 5]]),
    [
      // Geen vergelijking in x, of tekst.
      'D = 16',
      'D = (-6)^2 - 4 · 1 · 5 = 16',
      'a = 1, b = -6 en c = 5',
      '√D = 4',
      'dus x = 1 of x = 5',
      'f(x) = g(x)',
      'y = 2 · 1 + 3 = 5',
      'A(1, 5)',
      'x^2 - 6x + 5',
      'x^2 - 6x + 5 = 0 = (x - 1)(x - 5)',
      '= 0',
      'x = ',
      'x^2 - 6x + 5 = 0 geeft x = 1',
      // Een ongelijkheid: het vak gaat over de bijbehorende vergelijking.
      'x^2 - 6x + 5 < 0',
      '1 < x < 5',
      'x < 1 of x > 5',
      // Een ingevulde x, of een vergelijking die altijd klopt.
      '1^2 - 6 · 1 + 5 = 0',
      '2^2 - 6 · 2 + 5 = 0',
      '0 = 0',
      // Een deel van de oplossingen, zoals elke oplossing op een eigen regel.
      'x = 1',
      'x - 5 = 0',
      // Afgerond, zoals bij benaderen: niet aantoonbaar fout.
      'x ≈ 1,01 of x ≈ 4,99',
      'x = 1,02',
      // x in de noemer, een graad hoger dan 2, of twee keer ±.
      'x = 5/x + 6 - 5/x - 5',
      'x - 6 + 5/x = 0',
      'x^3 - 6x^2 + 5x = 0',
      'x = ±3 ± 2',
      // Niet te lezen.
      'x^2 - 6x + 5 = (0',
      'x² − 6x + 5 == 0',
    ],
    null,
  );
  // Een andere letter dan de onbekende, ook een hoofdletter: T = 25 bij de onbekende t.
  allemaal(TS([[-0.5, 7, -24]], 't'), ['T = -0,5t^2 + 7t + 1', 'T = 25', 'x = 6 of x = 8'], null);
  allemaal(TS([[-0.5, 7, -24]], 't'), ['-0,5t^2 + 7t + 1 = 25', 't = 6 of t = 8'], 'goed');
  allemaal(TS([[-0.5, 7, -24]], 't'), ['t = 6 of t = 9'], 'fout');
});

test('bij meer vergelijkingen in de vraag past een regel bij een ervan', () => {
  // f(x) = x² − 2x − 3: f(x) = 0 geeft −1 en 3, f(x) = x + 1 geeft −1 en 4, en x = 0 voor de y-as.
  const doel = TS([
    [1, -2, -3],
    [1, -3, -4],
    [0, 1, 0],
  ]);
  allemaal(doel, ['x = -1 of x = 3', 'x = -1 of x = 4', 'x = 0', 'x^2 - 3x - 4 = 0'], 'goed');
  allemaal(doel, ['x = 1 of x = 3', 'x = 2'], 'fout');
  // Oplossingen uit verschillende vergelijkingen op een regel, zoals de x-coördinaten van meer punten.
  allemaal(
    doel,
    [
      'x = -1 of x = 3 of x = 4',
      'x = 0 of x = -1 of x = 3',
      'x = 0 of x = 4',
      'x^2 - 2x - 3 = 0 of x^2 - 3x - 4 = 0',
    ],
    null,
  );
  allemaal(doel, ['x = -1 of x = 3 of x = 5', 'x = 0 of x = 2'], 'fout');
});

test('de abc-formule met 2·a in de noemer zonder haakjes is niet fout', () => {
  // 2x² + 5x − 3 = 0, met de oplossingen −3 en 0,5.
  const doel = TS([[2, 5, -3]]);
  allemaal(
    doel,
    [
      'x = (-5 ± √49)/2·2',
      'x = (-5 ± √49)/2*2',
      'x = (-5 ± √49)/2 · 2',
      'x = (-5 ± √49)/2×2',
      'x = (-5 + √49)/2·2 of x = (-5 - √49)/2·2',
    ],
    null,
  );
  allemaal(doel, ['x = (-5 ± √49)/(2·2)', 'x = (-5 ± √49)/4'], 'goed');
  allemaal(
    doel,
    ['x = (5 ± √49)/2·2', 'x = (-5 ± √1)/2·2', 'x = (-5 ± √49)/2·3', 'x = (-5 ± √49)/2'],
    'fout',
  );
  // Met een negatieve a.
  const min = TS([[-2, -5, 3]]);
  allemaal(min, ['x = (5 ± √49)/2·-2', 'x = (5 ± √49)/2 · (−2)'], null);
  allemaal(min, ['x = (-5 ± √49)/2·-2'], 'fout');
});

test('de melding noemt de eerste foute regel, en alleen als er een is', () => {
  const q = { fields: [{ a: 1 }, { a: 5 }], tussenstappen: TS([[1, -6, 5]]) };
  assert.equal(melding(q, ['1', '4']), '');
  assert.equal(melding(q, ['1', '4', '']), '');
  assert.equal(melding(q, ['1', '4', 'D = 16\nx = 1 of x = 5']), '');
  const m = melding(q, ['1', '4', 'x^2 - 6x + 5 = 0\nD = 16\n(x - 1)(x - 4) = 0\nx = 1 of x = 4']);
  assert.match(m, /^In je tussenstappen ging het mis in regel 3: /);
  assert.match(m, /andere oplossingen/);
  // Een vraag zonder tussenstappen, of een bewaarde proeftoets (JSON), werkt ook.
  assert.equal(melding({ fields: [{ a: 1 }] }, ['1', 'x = 2']), '');
  assert.equal(melding(JSON.parse(JSON.stringify(q)), ['1', '4', 'x = 3']).length > 0, true);
  assert.equal(STAPPEN.melding, melding);
  // Wat de leerling typte komt als tekst in de melding, nooit als HTML.
  assert.doesNotMatch(melding(q, ['1', '4', 'x = 2 of <b>x</b> = 9']), /<b>/);
  assert.doesNotMatch(zien('<img src=x> = 1'), /<img/);
});

test('onder het vak staat hoe de site elke regel leest', () => {
  const h = zien('x^2 - 6x + 5 = 0\nD = 16\nx = 1 of x = 5');
  assert.equal((h.match(/uitdr-stap/g) ?? []).length, 3);
  assert.match(h, /<sup>2<\/sup>/);
  assert.match(h, /∨/);
  // Een regel met een andere letter blijft gewone tekst, want die kijkt de site niet na.
  assert.match(h, /D = 16/);
  assert.match(h, /Zo lees ik regel 3: x is 1 of x is 5\./);
  assert.equal(zien(''), '');
  assert.throws(() => TS([[0, 0, 0]]));
  assert.throws(() => TS([[1, 2, 3]], 'xy'));
});

// De vraagsoorten waarbij de leerling zelf een vergelijking herleidt of oplost, met het vak. Nu alleen in
// hoofdstuk 7 van havo 3. Niet bij 328 (de discriminant), 331 (het aantal oplossingen), 332 (een parameter),
// 346 (alleen de manier kiezen), 349 (de oppervlakte als formule) en 353 tot en met 360 (aflezen).
const MET_VAK = [
  327, 329, 330, 333, 337, 338, 339, 340, 341, 342, 345, 347, 348, 350, 361, 362, 363, 364, 365,
  366,
];
const juisteRegel = (q, x) => {
  const g = q.fields.filter((f) => f.grp != null).map((f) => f.a);
  return g.length ? g.map((a) => `${x} = ${String(a).replace('.', ',')}`).join(' of ') : null;
};

test('de uitwerking en de goede oplossingen zijn nooit fout in de tussenstappen', () => {
  const skills = TOPICS.flatMap((t) => t.skills);
  assert.deepEqual(
    skills
      .filter((s) => makeQuestion(s, 1).tussenstappen)
      .map((s) => s.id)
      .sort((a, b) => a - b),
    MET_VAK,
  );
  for (const skill of skills.filter((s) => MET_VAK.includes(s.id)))
    for (let seed = 1; seed <= 40; seed++) {
      const q = makeQuestion(skill, seed),
        doel = q.tussenstappen;
      assert.ok(doel, `${skill.id} seed ${seed} zonder tussenstappen`);
      for (const s of q.steps.filter((x) => typeof x === 'string'))
        assert.notEqual(oordeel(s, doel), 'fout', `${skill.id} seed ${seed}: ${s}`);
      const goed = juisteRegel(q, doel.x);
      if (goed) assert.notEqual(oordeel(goed, doel), 'fout', `${skill.id} seed ${seed}: ${goed}`);
      // Met het goede antwoord en de uitwerking als tussenstappen is er niets mis.
      const vals = [
        ...q.fields.map((f) => String(f.a)),
        q.steps.filter((x) => typeof x === 'string').join('\n'),
      ];
      assert.equal(melding(q, vals), '', `${skill.id} seed ${seed}`);
    }
});

test('het vak staat onder de antwoordvelden, heeft een label en telt niet mee', () => {
  const q = makeQuestion(
    TOPICS.flatMap((t) => t.skills).find((s) => s.id === 337),
    5,
  );
  const goed = q.fields.map((f) => String(f.a));
  const h = fieldsHTML(q, 'p', [...goed, 'x = 1\nx = 2']);
  assert.match(
    h,
    /<label class="fld uitdr tussen"><span>Je tussenstappen <span class="muted">\(hoeft niet\)<\/span><\/span><textarea id="pst"/,
  );
  assert.match(h, /data-stappen="x"/);
  assert.match(h, /aria-describedby="pstu pstz"/);
  assert.match(h, />x = 1\nx = 2<\/textarea>/);
  assert.ok(h.indexOf('id="pf1"') < h.indexOf('id="pst"'), 'onder de antwoordvelden');
  // Een vraag zonder vak heeft het niet.
  const zonder = makeQuestion(
    TOPICS.flatMap((t) => t.skills).find((s) => s.id === 328),
    5,
  );
  assert.doesNotMatch(fieldsHTML(zonder, 'p', []), /data-stappen/);
  // Leeg of vol: het nakijken en of de vraag is ingevuld, gaan alleen over de velden.
  assert.ok(checkAnswer(q, [...goed, 'x = 99']).ok);
  assert.ok(checkAnswer(q, [...goed, '']).ok);
  assert.ok(!checkAnswer(q, ['0', '0', 'x^2 = 0']).ok);
  assert.equal(fillState(q, [...goed, '']), 'ingevuld');
  assert.equal(fillState(q, ['', '', 'x = 1']), 'leeg');
});

test('de Rekenhulp heeft bij tussenstappen = en of', () => {
  const t = uitdrukkingToetsen('x=');
  assert.match(t, /data-k="V:="[^>]*aria-label="is gelijk aan"/);
  assert.match(t, /data-k="V:OF"[^>]*>of</);
  assert.doesNotMatch(t, /class="v">=/);
  assert.doesNotMatch(uitdrukkingToetsen('x'), /V:=/);
  assert.equal(uitdrukkingTyp('x^2 - 6x + 5', '='), 'x^2 - 6x + 5 = ');
  assert.equal(uitdrukkingTyp('x^2 = ', '-'), 'x^2 = −');
  assert.equal(uitdrukkingTyp('x = 1 ', 'OF'), 'x = 1 of ');
});
