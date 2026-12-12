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
  stappenOvernemen as overnemen,
} from '../src/js/tussenstappen.js';
import { TOPICS, makeQuestion } from '../src/js/topics/index.js';
import { checkAnswer, fillState } from '../src/js/answers.js';
import { fieldsHTML, rekNiveau, stapNaam } from '../src/js/ui/question-form.js';
import { toets, uitdrukkingToetsen, uitdrukkingTyp } from '../src/js/ui/rekenhulp.js';
import { stapToetsenHTML as stapToetsen } from '../src/js/ui/rekenhulp-stappen.js';

const stapToetsenHTML = (x) => stapToetsen(x, toets);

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
      // De tussenstappen staan in de Rekenhulp, dus die moet er zijn.
      assert.notEqual(rekNiveau(skill, q), false, `${skill.id} seed ${seed} zonder Rekenhulp`);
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
    /<input type="hidden" id="pst" data-stappen="x" data-namen="x\|x" value="x = 1\nx = &quot;2&quot; &lt;b&gt;">/,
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
