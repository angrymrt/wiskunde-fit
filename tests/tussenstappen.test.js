// De tussenstappen bij een vergelijking (#393): welke regel klopt, welke aantoonbaar niet, en welke de site
// niet beoordeelt. Een regel die niet zeker fout is, mag nooit fout heten.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STAPPEN } from '../src/js/math.js';
import { TS, stapOordeel as oordeel, stappenMelding as melding } from '../src/js/tussenstappen.js';
import { zien, overnemen, zonderEenheid } from '../src/js/stappen.js';
import { TOPICS, makeQuestion } from '../src/js/topics/index.js';
import { checkAnswer, fillState } from '../src/js/answers.js';
import {
  fieldsHTML,
  rekNiveau,
  rekenhulpHTML,
  stapNaam,
  stapToetsen as stapTab,
} from '../src/js/ui/question-form.js';
import { toets, uitdrukkingToetsen, uitdrukkingTyp } from '../src/js/ui/rekenhulp.js';
import { stapToetsenHTML as stapToetsen } from '../src/js/ui/rekenhulp-stappen.js';

const stapToetsenHTML = (letters, of = true, derde) => stapToetsen(letters, of, toets, derde);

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

// De vraagsoorten waarbij de leerling zelf een vergelijking herleidt of oplost, met het vak: in hoofdstuk 7 van
// havo 3, en bij de formules waarin je a of b met een vergelijking uitrekent (6, 7, 9 en 10, #336). Niet bij 328 (de discriminant), 331 (het aantal oplossingen), 332 (een parameter),
// 346 (alleen de manier kiezen), 349 (de oppervlakte als formule) en 353 tot en met 360 (aflezen).
const MET_VAK = [
  6, 7, 9, 10, 327, 329, 330, 333, 337, 338, 339, 340, 341, 342, 345, 347, 348, 350, 361, 362, 363,
  364, 365, 366, 389, 390, 415, 429, 431, 470,
];
// Hier heeft alleen een deel van de vragen het vak: niet die waarin je alleen het aantal oplossingen kiest.
const SOMS_VAK = [469];
const juisteRegel = (q, x) => {
  const g = q.fields.filter((f) => f.grp != null).map((f) => f.a);
  return g.length ? g.map((a) => `${x} = ${String(a).replace('.', ',')}`).join(' of ') : null;
};

test('de uitwerking en de goede oplossingen zijn nooit fout in de tussenstappen', () => {
  const skills = TOPICS.flatMap((t) => t.skills);
  assert.deepEqual(
    skills
      .filter((s) => !SOMS_VAK.includes(s.id) && makeQuestion(s, 1).tussenstappen)
      .map((s) => s.id)
      .sort((a, b) => a - b),
    MET_VAK,
  );
  const gezien = new Set(),
    metDerde = new Set();
  for (const skill of skills.filter((s) => [...MET_VAK, ...SOMS_VAK].includes(s.id)))
    for (let seed = 1; seed <= 40; seed++) {
      const q = makeQuestion(skill, seed),
        doel = q.tussenstappen;
      if (!doel && SOMS_VAK.includes(skill.id)) continue;
      assert.ok(doel, `${skill.id} seed ${seed} zonder tussenstappen`);
      gezien.add(skill.id);
      // De tussenstappen staan in de Rekenhulp, dus die moet er zijn.
      assert.notEqual(rekNiveau(skill, q), false, `${skill.id} seed ${seed} zonder Rekenhulp`);
      for (const s of q.steps.filter((x) => typeof x === 'string'))
        assert.notEqual(oordeel(s, doel), 'fout', `${skill.id} seed ${seed}: ${s}`);
      if (doel.derde) metDerde.add(skill.id);
      const goed = juisteRegel(q, doel.x);
      if (goed) assert.notEqual(oordeel(goed, doel), 'fout', `${skill.id} seed ${seed}: ${goed}`);
      // Met het goede antwoord en de uitwerking als tussenstappen is er niets mis.
      const vals = [
        ...q.fields.map((f) => String(f.a)),
        q.steps.filter((x) => typeof x === 'string').join('\n'),
      ];
      assert.equal(melding(q, vals), '', `${skill.id} seed ${seed}`);
    }
  for (const id of SOMS_VAK) assert.ok(gezien.has(id), `${id} heeft nooit tussenstappen`);
  // Alleen hier staat er een vergelijking met x³ (#104).
  assert.deepEqual([...metDerde].sort(), [469, 470]);
});

test('bij een vergelijking met x³ kijkt de site de regels ook na (#104)', () => {
  // 5x³ + 2 = -48, met de oplossing ∛-10 ≈ -2,15.
  const doel = TS([[5, 0, 0, 50]]);
  allemaal(
    doel,
    [
      '5x^3 + 2 = -48',
      '2 + 5x³ = −48',
      '5x^3 = -48 - 2',
      '5x^3 = -50',
      'x^3 = -50/5',
      'x^3 = -10',
      '-10 = x^3',
      'x = ∛-10',
      'x = ∛−10',
      'x = ∛(-10)',
      'x = ∛(-50/5)',
      'x = -∛10',
      'x = +∛-10',
    ],
    'goed',
  );
  allemaal(
    doel,
    [
      '5x^3 = -46',
      '5x^3 = 50',
      'x^3 = -50',
      'x^3 = 10',
      'x = 2,15',
      'x = ∛10',
      'x = ∛-50',
      // Een ∛ met bijna het goede getal eronder.
      'x = ∛-11',
      'x = ∛-9,2',
      'x = ∛(-46/5)',
      'x = ±∛10',
      'x = ∛-10 of x = ∛10',
      'x = 2,15 of x = -2,15',
      'x = ±2,15',
      'x = -10/3',
      '5x^2 = -50',
    ],
    'fout',
  );
  // Afgerond, of niet zeker te beoordelen: nooit fout.
  allemaal(
    doel,
    [
      'x = -2,15',
      'x ≈ -2,15',
      'x ≈ -2,2',
      'x = -2,154',
      'x^3 + x = -10',
      '(x + 1)^3 = 4',
      'x^4 = 12',
      '5 · ∛-10 = x',
      'x = ∛-10 = -2,15',
      'x = ∛x',
      'x = ∛',
      'x = ∛(8)(2)',
      'x = derdemachtswortel van -10',
      'k = -10',
    ],
    null,
  );
  // Met een breuk ervoor, en met 0 als oplossing.
  allemaal(TS([[1 / 3, 0, 0, -9]], 't'), ['1/3t^3 = 9', 't^3 = 27', 't = 3', 't = ∛27'], 'goed');
  // Een afgerond rechterlid, ook onder de wortel.
  allemaal(TS([[3, 0, 0, 10]]), ['x^3 = -3,33', 'x^3 = -3,3', 'x = ∛-3,33', 'x = -∛3,3'], null);
  // Bij ∛200 ligt ook een fout ver van het goede getal dicht bij de oplossing.
  allemaal(TS([[1, 0, 0, -200]]), ['x = ∛210', 'x = ∛190'], 'fout');
  allemaal(TS([[1, 0, 0, -200]]), ['x = ∛200'], 'goed');
  allemaal(TS([[1, 0, 0, -200]]), ['x = 5,85', 'x ≈ 5,8'], null);
  allemaal(TS([[2, 0, 0, 0]]), ['2x^3 = 0', 'x = 0'], 'goed');
  allemaal(TS([[8, 0, 0, -27]]), ['x = ∛(27/8)', 'x = 1,5'], 'goed');
  // Bij een vraag zonder x³ blijft een regel met x³ of ∛ buiten beschouwing.
  allemaal(TS([[1, 0, -16]]), ['x^3 = 10', 'x = ∛10'], null);
  assert.equal('derde' in TS([[1, 0, -16]]), false);
  // Een derdegraadsvergelijking met ook x² of x kan niet.
  for (const v of [
    [1, 0, 2, 3],
    [1, 2, 0, 3],
    [0, 0, 0, 3],
    [1, 0, 0, NaN],
  ])
    assert.throws(() => TS([v]));
  const m = melding({ fields: [{ a: -2.15 }], tussenstappen: doel }, [
    '2,15',
    '5x^3 = -50\nx^3 = -10\nx = ∛10',
  ]);
  assert.match(m, /mis in regel 3: .*derdemachtswortel/);
});

test('het tabblad Stappen bij x³: een toets ∛, Zo lees ik het en Neem over (#104)', () => {
  const t = stapToetsenHTML('x', true, true);
  assert.match(t, /data-k="S:∛" aria-label="derdemachtswortel"/);
  // 27 toetsen en Leeg: precies vier rijen.
  assert.equal([...t.matchAll(/data-k="S:/g)].length, 28);
  assert.doesNotMatch(stapToetsenHTML('x'), /∛/);
  assert.equal(uitdrukkingTyp(uitdrukkingTyp('x = ', '∛'), '-'), 'x = ∛−');
  // Een regel met ∛ staat er met het getekende wortelteken, maar alleen bij een vraag met x³.
  const h = zien('x = ∛-10', 'x', true);
  assert.match(h, /<svg/);
  assert.match(h, /derdemachtswortel van min 10\./);
  assert.doesNotMatch(zien('x = ∛-10', 'x'), /<svg/);
  assert.doesNotMatch(zien('x = ∛(<b>8</b>)', 'x', true), /<b>/);
  // Het formulier geeft de toets alleen bij x³, en x^3 is de naam van het veld voor x³.
  let veldX3 = false;
  for (let seed = 1; seed <= 40; seed++) {
    const q = makeQuestion(soort(470), seed),
      derde = !!q.tussenstappen.derde;
    assert.equal(/ data-stap-derde/.test(rekenhulpHTML(soort(470), q).attrs), derde);
    if (!derde || !q.fields[1]?.sel) continue;
    veldX3 = true;
    const { x } = q.tussenstappen;
    for (const macht of ['^3', '³'])
      assert.deepEqual(overnemen(`${x}${macht} = -10`, veldenVan(q), x).vul, [[0, '-10']]);
  }
  assert.ok(veldX3);
});

test('het formulier heeft een verborgen bron en een knop naar het tabblad Stappen, en het telt niet mee', () => {
  const q = makeQuestion(
    TOPICS.flatMap((t) => t.skills).find((s) => s.id === 337),
    5,
  );
  const goed = q.fields.map((f) => String(f.a));
  const h = fieldsHTML(q, 'p', [...goed, 'x = 1\nx = "2" <b>']);
  // Het vak zelf staat in de Rekenhulp. In het formulier staat wat erin staat, veilig als HTML.
  assert.match(
    h,
    /<input type="hidden" id="pst" data-stappen="x" value="x = 1\nx = &quot;2&quot; &lt;b&gt;">/,
  );
  // Het formulier zegt welke letters het tabblad Stappen krijgt, dat ± en of erbij horen, en hoe de velden heten.
  assert.match(
    rekenhulpHTML(
      TOPICS.flatMap((t) => t.skills).find((s) => s.id === 337),
      q,
    ).attrs,
    / data-stap="x" data-stap-of data-namen="x\|x"$/,
  );
  assert.doesNotMatch(h, /<textarea/);
  assert.match(h, /<button class="btn quiet stappen-knop" type="button" data-act="stappen">/);
  assert.match(h, /Typ je tussenstappen/);
  // Na het nakijken kan de leerling het nog lezen, maar niet meer wijzigen.
  assert.match(fieldsHTML(q, 'p', goed, null, true), /id="pst"[^>]* disabled>/);
  // In de proeftoets is er (nog) geen Rekenhulp (#214), en dus ook geen tussenstappen.
  assert.doesNotMatch(fieldsHTML(q, 't', goed), /data-stappen|data-act="stappen"/);
  // Een vraag zonder tussenstappen heeft het niet.
  const zonder = makeQuestion(
    TOPICS.flatMap((t) => t.skills).find((s) => s.id === 328),
    5,
  );
  assert.doesNotMatch(fieldsHTML(zonder, 'p', []), /data-stappen|data-act="stappen"/);
  // Leeg of vol: het nakijken en of de vraag is ingevuld, gaan alleen over de velden.
  assert.ok(checkAnswer(q, [...goed, 'x = 99']).ok);
  assert.ok(checkAnswer(q, [...goed, '']).ok);
  assert.ok(!checkAnswer(q, ['0', '0', 'x^2 = 0']).ok);
  assert.equal(fillState(q, [...goed, '']), 'ingevuld');
  assert.equal(fillState(q, ['', '', 'x = 1']), 'leeg');
});

test('het tabblad Stappen heeft de toetsen die het vak nodig heeft, in vier rijen van zeven', () => {
  const t = stapToetsenHTML('x');
  const toetsen = [...t.matchAll(/data-k="S:([^"]*)"/g)].map((m) => m[1]);
  for (const k of [
    ...'0123456789',
    'x',
    '=',
    'OF',
    'REGEL',
    '(',
    ')',
    '√',
    '/',
    '^',
    '^2',
    '+',
    '-',
    '*',
    ',',
    '±',
    'WIS',
    'LEEG',
  ])
    assert.ok(toetsen.includes(k), k);
  // 26 toetsen en Leeg over twee kolommen: precies vier rijen.
  assert.equal(toetsen.length, 27);
  assert.match(t, /style="grid-column: span 2"[^>]*data-k="S:LEEG"/);
  // Elke toets heeft een naam voor een schermlezer, behalve een cijfer.
  for (const [, k, naam] of t.matchAll(/data-k="S:([^"]*)"( aria-label="[^"]+")?/g))
    if (!/^\d$/.test(k)) assert.ok(naam, k);
  // Bij een andere onbekende staat die letter er.
  assert.match(stapToetsenHTML('t'), /data-k="S:t"/);
  assert.doesNotMatch(stapToetsenHTML('t'), /data-k="S:x"/);
  // Zonder ± en of, en zonder letters of met vier: ook dan vier rijen van zeven, met Leeg op de rest van de onderste.
  for (const [letters, span] of [
    ['', 5],
    ['AB', 3],
    ['abcd', 1],
  ]) {
    const z = stapToetsenHTML(letters, false);
    assert.doesNotMatch(z, /S:OF|S:±/);
    assert.equal([...z.matchAll(/data-k="S:/g)].length, 23 + letters.length + 1, letters);
    if (span > 1) assert.match(z, new RegExp(`span ${span}"[^>]*data-k="S:LEEG"`), letters);
    for (const l of letters) assert.match(z, new RegExp(`data-k="S:${l}"`));
  }
  // Het toetsenbord bij een uitdrukking heeft geen = en of meer.
  assert.doesNotMatch(uitdrukkingToetsen('x'), /V:=|V:OF/);
  assert.equal(uitdrukkingTyp('x^2 - 6x + 5', '='), 'x^2 - 6x + 5 = ');
  assert.equal(uitdrukkingTyp('x^2 = ', '-'), 'x^2 = −');
  assert.equal(uitdrukkingTyp('x = 1 ', 'OF'), 'x = 1 of ');
  assert.equal(uitdrukkingTyp('x = 3 ', '±'), 'x = 3 ± ');
  assert.equal(uitdrukkingTyp('x = ', '±'), 'x = ±');
  assert.equal(uitdrukkingTyp('(x + 1)', '^2'), '(x + 1)^2');
});

// De antwoordvelden van een vraag zoals de Rekenhulp ze aan Neem over geeft.
const veldenVan = (q, vals = []) =>
  q.fields.map((f, i) => ({
    naam: stapNaam(f),
    waarde: vals[i] ?? '',
    punt: /coördinaat/.test(f.label ?? ''),
  }));
const soort = (id) => TOPICS.flatMap((t) => t.skills).find((s) => s.id === id);

test('Neem over zet de laatste regel letterlijk in de velden voor de onbekende', () => {
  const q = makeQuestion(soort(337), 5);
  const v = veldenVan(q);
  // Niets uitrekenen, omschrijven of afronden: wat er staat, komt in het veld.
  assert.deepEqual(overnemen('x^2 - 3x - 4 = 0\nx = 1 of x = -4', v), {
    vul: [
      [0, '1'],
      [1, '-4'],
    ],
  });
  assert.deepEqual(overnemen('x = 1 ∨ x = −4\n\n  ', v).vul, [
    [0, '1'],
    [1, '−4'],
  ]);
  assert.deepEqual(overnemen('x=1,5 v x=2 1/2', v).vul, [
    [0, '1,5'],
    [1, '2 1/2'],
  ]);
  assert.deepEqual(overnemen('x ≈ 0,56 of x ≈ -3,56', v).vul, [
    [0, '0,56'],
    [1, '-3,56'],
  ]);
  // Eén oplossing komt in het eerste lege veld voor x.
  assert.deepEqual(overnemen('x = 4', v).vul, [[0, '4']]);
  assert.deepEqual(overnemen('x = 4', veldenVan(q, ['1', ''])).vul, [[1, '4']]);
  assert.match(overnemen('x = 4', veldenVan(q, ['1', '2'])).reden, /al ingevuld/);
  // Twee oplossingen vervangen wat er stond.
  assert.deepEqual(overnemen('x = 3 of x = 5', veldenVan(q, ['1', '2'])).vul, [
    [0, '3'],
    [1, '5'],
  ]);
});

test('Neem over vult niets in als de laatste regel niet bij de velden past, en zegt waarom', () => {
  const v = veldenVan(makeQuestion(soort(337), 5));
  const reden = (regel, velden = v, x = 'x') => {
    const uit = overnemen(regel, velden, x);
    assert.equal(uit.vul, undefined, regel);
    return uit.reden;
  };
  assert.match(reden(''), /nog niets/);
  assert.match(reden('x^2 - 3x - 4 = 0'), /nog geen oplossing/);
  assert.match(reden('(x + 1)(x - 4) = 0'), /nog geen oplossing/);
  assert.match(reden('x - 1 = 0 of x + 4 = 0'), /nog geen oplossing/);
  assert.match(reden('x = 3x - 2'), /nog geen oplossing/);
  assert.match(reden('x = 1 of x'), /nog geen oplossing/);
  assert.match(reden('x = (3 ± √25)/2'), /±/);
  assert.match(reden('x < 1 of x > 4'), /ongelijkheid/);
  assert.match(reden('x = (3 + √25)/2 of x = (3 - √25)/2'), /nog geen getal. Reken het eerst uit/);
  assert.match(reden('x = √17'), /nog geen getal/);
  assert.match(reden('x = 1 of x = 2 of x = 3'), /3 oplossingen voor x, maar er zijn 2 velden/);
  assert.match(reden('D = 25'), /geen antwoordveld voor D/);
  assert.match(reden('t = 3 of t = 7'), /heet de onbekende x, niet t/);
});

test('Neem over let op hoofdletters', () => {
  const v = veldenVan(makeQuestion(soort(337), 5));
  assert.match(overnemen('X = 4 of X = 6', v).reden, /geen antwoordveld voor X/);
  // T is de temperatuur en t de tijd.
  const t = veldenVan(makeQuestion(soort(365), 1));
  assert.match(overnemen('T = 26', t, 't').reden, /geen antwoordveld voor T/);
  // Een veld met een hoofdletter als naam, zoals een zijde, krijgt alleen die naam.
  const zijde = [{ naam: 'AB', waarde: '' }];
  assert.deepEqual(overnemen('AB = 5', zijde).vul, [[0, '5']]);
  assert.match(overnemen('ab = 5', zijde).reden, /geen antwoordveld voor ab/);
});

test('Neem over zet dezelfde oplossing niet twee keer in de velden', () => {
  const q = makeQuestion(soort(337), 5);
  assert.deepEqual(overnemen('x = 1 of x = 1', veldenVan(q)).vul, [[0, '1']]);
  // Nog een keer op Neem over tikken.
  assert.equal(overnemen('x = 1', veldenVan(q, ['1', ''])).reden, 'x = 1 staat er al.');
  assert.equal(overnemen('x = 1,0', veldenVan(q, ['', '1'])).reden, 'x = 1,0 staat er al.');
  assert.equal(overnemen('x = 1 of x = 1', veldenVan(q, ['1', '5'])).reden, 'x = 1 staat er al.');
});

test('Zo lees ik het houdt een hoofdletter bij een formule (#336)', () => {
  const h = zien('S = 5t + 60', 'tS');
  assert.match(h, /<span class="v">S<\/span> = /);
  assert.doesNotMatch(h, />s</);
  // Een hoofdletter in een berekening zou klein worden: dan staat de regel er als tekst.
  assert.match(zien('S - 60 = 5t', 'tS'), /<span class="uitdr-stap">S - 60 = 5t<\/span>/);
});

test('Neem over zet een formule in het veld voor de formule (#336)', () => {
  const y = { naam: 'y', letter: 'x', soort: 'formule', waarde: '' };
  for (const [regel, waarde] of [
    ['y = 5x + 49', '5x + 49'],
    ['5x + 49', '5x + 49'],
    ['9 = -40 + b\ny = 5*x + 49', '5*x + 49'],
    ['y = 4', '4'],
  ])
    assert.deepEqual(overnemen(regel, [y], 'b'), { vul: [[0, waarde]] }, regel);
  // Een vergelijking, een uitkomst voor b en een formule met a en b zijn nog geen formule.
  for (const regel of ['9 = -40 + b', 'b = 49', '49', 'y = 5x + b', 'y = ax + 3'])
    assert.match(overnemen(regel, [y], 'b').reden, /nog geen formule/, regel);
  // Staat er een veld voor een uitkomst met dezelfde letter bij, dan is L = 914 die uitkomst.
  const velden = [
    { naam: 'L', letter: 't', soort: 'formule', waarde: '' },
    { naam: 'L', soort: 'getal', waarde: '' },
  ];
  assert.deepEqual(overnemen('L = 22t + 650', velden), { vul: [[0, '22t + 650']] });
  assert.deepEqual(overnemen('L = 22 · 12 + 650 = 914', velden), { vul: [[1, '914']] });
  assert.deepEqual(overnemen('L = 914', velden), { vul: [[1, '914']] });
});

test('Neem over bij elke vraagsoort met tussenstappen', () => {
  const q = (id, seed = 1) => makeQuestion(soort(id), seed);
  // Twee velden voor x, met of zonder een keuzelijst erachter of ervoor: de keuzelijst blijft zoals hij is.
  for (const id of [329, 330, 337, 348, 347, 361, 362, 363, 364, 366])
    for (let seed = 1; seed <= 20; seed++) {
      const v = q(id, seed);
      const plekken = v.fields.flatMap((f, i) => (f.grp === 'x' ? [i] : []));
      if (plekken.length !== 2) continue;
      assert.deepEqual(
        overnemen('x = 1 of x = -4', veldenVan(v)).vul,
        [
          [plekken[0], '1'],
          [plekken[1], '-4'],
        ],
        `${id} seed ${seed}`,
      );
    }
  // Een verhaal met t: de velden voor t, niet het veld voor hoe lang het duurt.
  const t = q(365);
  assert.deepEqual(overnemen('t = 3 of t = 7', veldenVan(t), 't').vul, [
    [0, '3'],
    [1, '7'],
  ]);
  assert.match(overnemen('x = 3 of x = 7', veldenVan(t), 't').reden, /heet de onbekende t, niet x/);
  // Punten met een x- en een y-coördinaat: welke x bij welk punt hoort, kiest de leerling zelf.
  for (const id of [338, 339, 340])
    assert.match(overnemen('x = 1 of x = 4', veldenVan(q(id))).reden, /vraagt om punten/, `${id}`);
  // Een lengte, een zijde of a, b en c: geen veld voor x.
  for (const id of [341, 350, 327])
    assert.match(overnemen('x = 1 of x = 4', veldenVan(q(id))).reden, /geen antwoordveld voor x/);
  // a, b en c: die kun je wel overnemen, als je ze zo opschrijft.
  assert.deepEqual(overnemen('a = 2 of b = -1 of c = 0', veldenVan(q(327))).vul, [
    [0, '2'],
    [1, '-1'],
    [2, '0'],
  ]);
  // Eén veld voor x, met ervoor p (een gegeven oplossing): alleen de andere oplossing past.
  const p = q(333);
  assert.deepEqual(overnemen('x = 4,5', veldenVan(p)).vul, [[1, '4,5']]);
  assert.match(
    overnemen('x = 2 of x = 4,5', veldenVan(p)).reden,
    /2 oplossingen voor x, maar er is één veld/,
  );
  // Een verhaal met x en h: x = 8 past in het veld voor x, twee oplossingen niet.
  const golf = q(342);
  assert.deepEqual(overnemen('x = 8', veldenVan(golf)).vul, [[0, '8']]);
  assert.match(overnemen('x = 0 of x = 8', veldenVan(golf)).reden, /er is één veld/);
  // Herleiden tot x² = c: het veld voor x^2.
  for (let seed = 1; seed <= 40; seed++) {
    const c = q(345, seed);
    if (stapNaam(c.fields[0]) !== 'x^2') continue;
    assert.deepEqual(overnemen('x^2 = 16', veldenVan(c)).vul, [[0, '16']]);
    assert.deepEqual(overnemen('x² = 16', veldenVan(c)).vul, [[0, '16']]);
    assert.match(overnemen('x = 4 of x = -4', veldenVan(c)).reden, /geen antwoordveld voor x/);
    break;
  }
});

test('de naam van een veld voor Neem over komt uit de tekst ervoor', () => {
  assert.equal(stapNaam({ pre: 'x =' }), 'x');
  assert.equal(stapNaam({ pre: '∨ x =' }), 'x');
  assert.equal(stapNaam({ pre: 'f(x) = g(x) geeft x =' }), 'x');
  assert.equal(stapNaam({ pre: 'K = 35 geeft t =' }), 't');
  assert.equal(stapNaam({ pre: 'De andere oplossing: x =' }), 'x');
  assert.equal(stapNaam({ pre: 'x^2 =' }), 'x^2');
  assert.equal(stapNaam({ pre: 'A(' }), '');
  assert.equal(stapNaam({ pre: 'C(0,' }), '');
  assert.equal(stapNaam({ pre: 'Dus de plaat is' }), '');
  assert.equal(stapNaam({ pre: 'x =', sel: ['a', 'b'] }), '');
  assert.equal(stapNaam({}), '');
});

// Het tabblad Stappen bij elke vraag (#32): de velden van een gewone vraag zoals de Rekenhulp ze aan Neem over geeft.
const veld = (o = {}) => ({ naam: '', waarde: '', soort: 'getal', eenheid: '', ...o });
const los = (regel, velden, doel = 0) => overnemen(regel, velden, { x: null, doel });

test('Neem over bij een getalveld zonder naam: wat na de laatste = staat, letterlijk', () => {
  const v = [veld()];
  assert.deepEqual(los('50 : 100 · 20 = 10', v).vul, [[0, '10']]);
  assert.deepEqual(los('12,5', v).vul, [[0, '12,5']]);
  assert.deepEqual(los('3 · 4 = 12\n\n12 + 5 = 17 ', v).vul, [[0, '17']]);
  // Niets uitrekenen of afronden: wat er staat, komt in het veld.
  assert.deepEqual(los('2 : 3 ≈ 0,667', v).vul, [[0, '0,667']]);
  assert.deepEqual(los('−4', v).vul, [[0, '−4']]);
  // Wat nog geen getal is, vult het niet in.
  assert.match(
    los('3 · 4 + 5', v).reden,
    /Op de laatste regel staat 3 · 4 \+ 5\. Dat is nog geen getal/,
  );
  assert.match(los('12 = 3 · 4', v).reden, /Na de laatste = staat 3 · 4\. Dat is nog geen getal/);
  assert.match(los('eerst de haakjes', v).reden, /nog geen getal/);
  assert.match(los('12 =', v).reden, /Na de laatste = staat nog niets/);
  assert.match(los('', v).reden, /nog niets/);
  // Een ongelijkheid of ± is geen getal.
  assert.match(
    los('3 < 4', v).reden,
    /ongelijkheid. Overnemen kan alleen met een getal of een berekening/,
  );
  assert.match(los('5 ± 2', v).reden, /±. Reken het eerst uit/);
});

test('Neem over bij een breuk: de breuk zoals hij er staat', () => {
  const v = [veld()];
  assert.deepEqual(los('1/2 + 1/4 = 3/4', v).vul, [[0, '3/4']]);
  assert.deepEqual(los('7/4 = 1 3/4', v).vul, [[0, '1 3/4']]);
  // Ook een breuk die nog niet vereenvoudigd is: dat zegt Controleer.
  assert.deepEqual(los('2/4', v).vul, [[0, '2/4']]);
});

test('Neem over bij een veld met een eenheid erachter', () => {
  const v = [veld({ eenheid: 'cm' })];
  assert.deepEqual(los('3 · 4 = 12', v).vul, [[0, '12']]);
  // De eenheid staat al achter het veld.
  assert.deepEqual(los('3 · 4 = 12 cm', v).vul, [[0, '12']]);
  assert.match(los('3 · 4 = 12 m', v).reden, /12 m\. Dat is nog geen getal/);
  assert.deepEqual(los('AB = 5 cm', [veld({ naam: 'AB', eenheid: 'cm breed.' })]).vul, [[0, '5']]);
  assert.equal(zonderEenheid('12 cm²', 'cm2'), '12');
  assert.equal(zonderEenheid('12 cm^2', 'cm2'), '12');
  assert.equal(zonderEenheid('€ 12,50', 'euro'), '12,50');
  assert.equal(zonderEenheid('35°', 'graden'), '35');
  assert.equal(zonderEenheid('12 cm', ''), '12 cm');
  assert.equal(zonderEenheid('12 cm', ', 0)'), '12 cm');
});

test('Neem over bij meer velden: in het gekozen veld, of met een naam in het veld met die naam', () => {
  const v = [veld(), veld({ waarde: '8' }), veld()];
  // Het gekozen veld, ook als daar al iets staat: de leerling koos het zelf, zoals bij het tabblad Rekenen.
  assert.deepEqual(los('2 + 3 = 5', v, 2).vul, [[2, '5']]);
  assert.deepEqual(los('2 + 3 = 5', v, 1).vul, [[1, '5']]);
  // Zonder gekozen veld het eerste lege veld.
  assert.deepEqual(los('2 + 3 = 5', v, -1).vul, [[0, '5']]);
  // Met namen: in het veld met die naam, niet in het gekozen veld.
  const xy = [veld({ naam: 'x' }), veld({ naam: 'y' })];
  assert.deepEqual(los('y = 7', xy, 0).vul, [[1, '7']]);
  assert.deepEqual(los('y = 14/2 = 7', xy, 0).vul, [[1, '7']]);
  assert.deepEqual(los('x = 2 of y = 7', xy, 0).vul, [
    [0, '2'],
    [1, '7'],
  ]);
  // Een berekening zonder letter mag in het gekozen veld.
  assert.deepEqual(los('14 : 2 = 7', xy, 1).vul, [[1, '7']]);
  // Maar een regel over een letter van de vraag nog niet: 3x = 15 is geen antwoord voor x.
  assert.match(
    los('3x = 15', xy, 0).reden,
    /nog geen antwoord. Overnemen kan met een regel zoals x = 3/,
  );
  assert.match(los('z = 4', xy, 0).reden, /geen antwoordveld voor z/);
  assert.match(los('x = 1 of x = 2', xy, 0).reden, /2 oplossingen voor x, maar er is één veld/);
  // AB² = 25 hoort niet in het veld voor AB.
  const ab = [veld({ naam: 'AB' })];
  assert.match(los('AB^2 = 9 + 16 = 25', ab).reden, /geen antwoordveld voor AB\^2/);
  assert.deepEqual(los('AB = √25 = 5', ab).vul, [[0, '5']]);
  // Een veld kan ook een woord als naam hebben, zoals lengte. Een woord telt niet als letter van de vraag.
  const lengte = [veld({ naam: 'lengte', waarde: '6' }), veld({ naam: 'lengte' })];
  assert.deepEqual(los('lengte = 2 · 4 = 8', lengte, 0).vul, [[1, '8']]);
  assert.deepEqual(los('2 · 4 = 8', lengte, 0).vul, [[0, '8']]);
  assert.deepEqual(
    los('eerst de lengte, dan 8', lengte, 1).reden?.includes('nog geen getal'),
    true,
  );
  // Zonder namen bij de velden mag een regel met een letter wel, als die letter niet bij de vraag hoort.
  assert.deepEqual(los('korting = 20% van 50 = 10', [veld()]).vul, [[0, '10']]);
  assert.match(los('a = 3 of a = 4', [veld()]).reden, /geen antwoordveld voor a/);
});

test('Neem over vult niets als er voor de = een onbekende in een berekening staat', () => {
  const v = [veld()];
  for (const regel of [
    '4p = 1',
    '3x = 15',
    '10x = 80',
    's + 1 = 11',
    '√x = 4',
    'x^2 = 16',
    '2 · KL = 10',
    '2 KL = 10',
    'KL + 3 = 8',
    'AB^2 = 9 + 16 = 25',
    'KL² = 100',
    '2 · lengte = 10',
    'y = 2 · x + 1 = 7',
    'tan(A) = 0,75',
    '4m = 12',
  ])
    assert.match(los(regel, v).reden ?? '', /nog geen antwoord|geen antwoordveld/, regel);
  for (const [regel, w] of [
    ['KL = √100 = 10', '10'],
    ['opp = 12', '12'],
    ['689 · 1 = 689', '689'],
    ['689000', '689000'],
    ['p = 1 : 4 = 0,25', '0,25'],
    ['f(3) = 2 · 3 + 1 = 7', '7'],
    ['∠A = 30', '30'],
    ['3 cm · 4 cm = 12', '12'],
    ['3 m · 4 m = 12', '12'],
    ['12 · sin(30) = 6', '6'],
    ['totaal: 3 · 4 = 12', '12'],
    ['20% van 50 = 10', '10'],
  ])
    assert.deepEqual(los(regel, v).vul, [[0, w]], regel);
});

test('Neem over vult een snelheid niet met een afstand', () => {
  const v = [veld({ eenheid: 'km per uur' })];
  assert.match(los('3 · 4 = 12 km', v).reden, /nog geen getal/);
  assert.deepEqual(los('24 : 2 = 12 km per uur', v).vul, [[0, '12']]);
  assert.deepEqual(los('24 : 2 = 12 km/uur', v).vul, [[0, '12']]);
  assert.deepEqual(los('12', v).vul, [[0, '12']]);
  assert.match(los('12 km/uur', [veld({ eenheid: 'km' })]).reden, /nog geen getal/);
});

test('bij elke vraagsoort zijn de veldnamen woorden, en 4x = 8 vult nooit 8 in', () => {
  for (const skill of TOPICS.flatMap((t) => t.skills))
    for (let seed = 1; seed <= 5; seed++) {
      const q = makeQuestion(skill, seed);
      if (!q.fields || !stapTab(q)) continue;
      const velden = veldenVan(q).map((v, i) => ({
        ...veld(),
        ...v,
        soort: q.fields[i].sel || q.fields[i].teken ? 'keuze' : 'getal',
      }));
      for (const { naam } of velden)
        assert.match(naam, /^([a-z]+(_[a-z0-9]+)?(\^[23]|²)?)?$/i, `${skill.id} seed ${seed}`);
      const x = q.tussenstappen?.x ?? null;
      for (const regel of ['4x = 8', '4p = 8', 's + 1 = 8', '2 · KL = 8'])
        assert.equal(
          overnemen(regel, velden, { x, doel: 0 }).vul,
          undefined,
          `${skill.id} seed ${seed}: ${regel}`,
        );
    }
});

test('de toetsen hebben de letter die alleen in de vraag staat', () => {
  for (const [id, letter] of [
    [26, 'x'],
    [34, 'x'],
    [85, 'x'],
    [140], // De letter verschilt per vraag.
    [332, 'p'],
  ])
    for (let seed = 1; seed <= 5; seed++) {
      const q = makeQuestion(soort(id), seed);
      const s = stapTab(q);
      const l = letter ?? /<span class="v">([a-z])<\/span>/.exec(q.q)?.[1];
      // Met ± en of passen er maar twee letters op de toetsen.
      assert.ok(
        l && s.letters.slice(0, s.of ? 2 : 4).includes(l),
        `${id} seed ${seed}: ${s.letters}`,
      );
    }
});

test('Neem over vult een keuzelijst of een tekening nooit, en een veld voor een berekening alleen met een berekening', () => {
  const keuze = [veld({ soort: 'keuze' })];
  assert.match(los('12', keuze).reden, /geen veld om iets in te zetten/);
  assert.match(los('x = 3', [veld({ soort: 'keuze', naam: '' })], 0).reden, /geen veld/);
  // Een keuzelijst en een getalveld: het getalveld, ook als de keuzelijst gekozen is.
  const gemengd = [veld({ soort: 'keuze' }), veld()];
  assert.deepEqual(los('3 · 4 = 12', gemengd, 0).vul, [[1, '12']]);
  // Een veld voor een berekening: de hele regel zonder =, of wat na de laatste = staat. Letterlijk, met * en :.
  const ber = [veld({ soort: 'berekening' })];
  assert.deepEqual(los('4 * (5 - -2)', ber).vul, [[0, '4 * (5 - -2)']]);
  assert.deepEqual(los('28 = 4 · 7', ber).vul, [[0, '4 · 7']]);
  assert.match(los('vier keer zeven', ber).reden, /geen berekening die in dit veld past/);
});

test('Zo lees ik het maakt van gewone tekst niets vreemds', () => {
  // Een regel die de site niet helemaal kan lezen, staat er als tekst, zonder ∨ en zonder wiskundezetting.
  const h = zien('ik denk 3 of 4\n20% van 50 = 10\nAB^2 = 3^2 + 4^2\n3 · 4 = 12', '');
  assert.equal((h.match(/uitdr-stap/g) ?? []).length, 4);
  assert.match(h, /<span class="uitdr-stap">ik denk 3 of 4<\/span>/);
  assert.match(h, /<span class="uitdr-stap">20% van 50 = 10<\/span>/);
  assert.match(h, /<span class="uitdr-stap">AB\^2 = 3\^2 \+ 4\^2<\/span>/);
  assert.doesNotMatch(h, /∨/);
  assert.match(h, /Zo lees ik regel 4: 3 keer 4 is 12\./);
  // Met de letters van de vraag leest het die wel.
  assert.match(zien('a^2 + b^2 = 25', 'ab'), /<sup>2<\/sup>/);
  assert.match(zien('a^2 + b^2 = 25', ''), /a\^2 \+ b\^2 = 25/);
  // Wat de leerling typte komt nooit als HTML in het vak.
  assert.doesNotMatch(zien('<b>vet</b> of <i>x</i>', 'x'), /<b>|<i>/);
});

test('het tabblad Stappen staat bij elke vraag met een Rekenhulp, behalve bij een veld voor een uitdrukking', () => {
  const skills = TOPICS.flatMap((t) => t.skills);
  const zonder = new Set();
  for (const skill of skills)
    for (const seed of [1, 2, 3]) {
      const q = makeQuestion(skill, seed);
      const rek = rekenhulpHTML(skill, q);
      const s = stapTab(q);
      // Een formule (#336) en een ontbinding (#337) zijn één regel en hebben het tabblad wel.
      const uitdr = q.fields?.some(
        (f) => f.uitdrukking && !f.uitdrukking.links && !f.uitdrukking.product,
      );
      const formule = q.fields?.find((f) => f.uitdrukking?.links)?.uitdrukking;
      assert.equal(!s, !!uitdr, `${skill.id} seed ${seed}`);
      // Zonder Rekenhulp (rek: false) is er ook geen tabblad.
      if (rek.attrs)
        assert.equal(/ data-stap="/.test(rek.attrs), !uitdr, `${skill.id} seed ${seed}`);
      if (!s) {
        zonder.add(skill.id);
        continue;
      }
      // Hoogstens vier letters; de toetsen tonen er met ± en of twee, zodat ze in vier rijen passen.
      assert.match(s.letters, /^[a-z]{0,4}$/i, `${skill.id}`);
      if (q.tussenstappen) {
        // Bij een formule is de vergelijking lineair, zonder ± en of.
        assert.ok(s.of === !formule && s.letters.startsWith(q.tussenstappen.x), `${skill.id}`);
      }
    }
  // Alleen de vraagsoorten met een veld voor een uitdrukking (hoofdstuk 5 van havo 3 en Haakjes wegwerken).
  assert.ok(zonder.size > 0);
  for (const id of zonder)
    assert.ok(
      makeQuestion(
        skills.find((s) => s.id === id),
        1,
      ).fields.some((f) => f.uitdrukking),
    );
  // Een formule heeft de letters die je nodig hebt om hem te typen op de toetsen.
  const verhaal = makeQuestion(
    skills.find((s) => s.id === 7),
    1,
  );
  assert.ok(['b', 'x', 'y'].every((l) => stapTab(verhaal).letters.includes(l)));
  // Een vraag met een veld voor x en y krijgt die letters, maar geen of.
  assert.deepEqual(stapTab({ fields: [{ pre: 'x =' }, { pre: 'y =' }] }), {
    letters: 'xy',
    of: false,
  });
  assert.deepEqual(stapTab({ fields: [{ pre: 'x =' }, { pre: '∨ x =' }] }), {
    letters: 'x',
    of: true,
  });
  assert.deepEqual(stapTab({ fields: [{ pre: 'AB =' }] }), { letters: 'AB', of: false });
  // De namen van de velden eerst, dan de letters uit de tekst.
  assert.deepEqual(stapTab({ fields: [{ pre: 'u = 0 geeft lengte =' }, { pre: 'x^2 =' }] }), {
    letters: 'xu',
    of: false,
  });
  assert.deepEqual(stapTab({ mc: { opts: ['a', 'b'], a: 0 } }), { letters: '', of: false });
  assert.equal(stapTab({ fields: [{ uitdrukking: {} }] }), null);
});
