// Een uitdrukking die de leerling zelf typt (#304): lezen, gelijk aan het goede antwoord (in elke volgorde),
// herleid of niet, de valkuilen en hoe hij eruitziet. Er is nog geen vraagsoort met zo'n veld; de vraag
// hieronder is alleen voor de test.
import { overnemen, zien } from '../src/js/stappen.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer, checkField, findTrap } from '../src/js/answers.js';
import {
  U,
  UF,
  invullen,
  factorGetallen,
  groeiGetallen,
  leesUitdrukking as lees,
  metUitdrukking,
  NIET_HERLEID,
  uitdrukkingOordeel as oordeel,
} from '../src/js/uitdrukking.js';
import { UITDRUKKING } from '../src/js/math.js';
import { VALKUIL_ID } from '../src/js/tel.js';
import { T, wortelsIn } from '../src/js/typeset.js';
import { TOPICS, makeQuestion } from '../src/js/topics/index.js';
import { uitdrukkingVeld } from '../src/js/ui/uitdrukking-veld.js';

const veld = (a, opties = {}) => UF('', a, opties);
// Geeft 'goed', 'fout', 'onleesbaar' of de reden waarom het niet herleid is.
function uitslag(a, raw, opties) {
  if (!lees(raw)) return 'onleesbaar';
  const o = oordeel(veld(a, opties), raw);
  return o.goed ? 'goed' : o.gelijk ? o.fout : 'fout';
}
const allemaal = (a, lijst, verwacht, opties) => {
  for (const raw of lijst) assert.equal(uitslag(a, raw, opties), verwacht, `${raw} bij ${a}`);
};

test('een uitdrukking lezen: getallen, letters, machten, wortels, breuken en minnen (#304)', () => {
  for (const s of [
    '12a^3b^6',
    '12a³b⁶',
    '2a/(3c)',
    '(3y + 4x)/(xy)',
    '6√3',
    '√(16/49)',
    '-x^8',
    '−x⁸',
    '–x^8',
    '2 1/3x',
    '7/3x',
    '2½x',
    '0,5x',
    '3x · -2x',
    '3x * -2x',
    '3x × -2x',
    '4 : -2',
    '4 ÷ 2',
    '2(x + 3)(x - 1)',
    'a - -b',
    'x^(2)',
    '  2a  +  3b ',
  ])
    assert.ok(lees(s), s);
  for (const s of [
    '',
    '   ',
    '12a^3b^6 +',
    '(x + 1',
    'x + 1)',
    'a2',
    '3 4',
    'x/0',
    '1/(x - x)',
    '√x',
    '√-4',
    'x^a',
    'x^2^3',
    'x^-2',
    'x^99',
    '2,',
    '2 + * 3',
    'x = 3',
    '99999999999^3',
  ])
    assert.equal(lees(s), null, s);
});

test('gelijk is gelijk als uitdrukking, in elke volgorde (#304)', () => {
  allemaal('12a^3b^6', ['12a^3b^6', '12b^6a^3', '12 b^6 a^3', '12a³b⁶'], 'goed');
  allemaal('12a^3b^6', ['12a^2b^5', '12a^3b^5', '7a^3b^6', '12a^3 + b^6', '-12a^3b^6'], 'fout');
  allemaal('3a^2 - 8a - 3', ['3a^2 - 8a - 3', '-8a + 3a^2 - 3', '-3 - 8a + 3a^2'], 'goed');
  allemaal('3a^2 - 8a - 3', ['3a^2 - 8a + 3', '3a^2 + 8a - 3', '3a^2 - 8a'], 'fout');
  allemaal('a^2 + 2ab + b^2', ['b^2 + 2ba + a^2', 'a^2 + b^2 + 2ab'], 'goed');
  allemaal('a^2 + 2ab + b^2', ['a^2 + b^2', 'a^2 + ab + b^2'], 'fout');
  // Een min vooraan, of een min na een rekenteken.
  allemaal('-x^8', ['-x^8', '−x⁸', '-1x^8'], 'goed');
  allemaal('-x^8', ['x^8', '(-x)^8'], 'fout');
  allemaal('4a^6', ['4a^6'], 'goed');
  assert.equal(uitslag('4a^6', '(-2a^3)^2'), 'nog-haakjes');
  assert.equal(uitslag('-32x^5', '(-2x)^5'), 'nog-haakjes');
  assert.equal(uitslag('32x^5', '(-2x)^5'), 'fout');
  assert.equal(uitslag('-6x^2', '3x · -2x'), 'min-niet-vooraan');
});

test('breuken als getal: een onechte breuk, een gemengd getal en een kommagetal zijn allemaal goed (#304)', () => {
  allemaal('7/3x', ['7/3x', '7/3 x', '2 1/3x', '2 1/3 x', '2⅓x', '2 1/3x'], 'goed');
  allemaal('2 1/3x', ['7/3x', '2 1/3x'], 'goed');
  allemaal('1/2x', ['1/2x', '½x', '0,5x', 'x/2', '0.5x'], 'goed');
  allemaal('1/2x', ['1/2', '2x', '1 1/2x'], 'fout');
  // 7/3x is 7/3 · x, en 1/3x is ⅓x. Voor 1/(3x) zijn haakjes nodig.
  assert.equal(uitslag('1/(3x)', '1/3x'), 'fout');
  allemaal('1/(3x)', ['1/(3x)'], 'goed');
  // Een breuk die nog eenvoudiger kan, of een gemengd getal met een te grote breuk, is niet herleid.
  allemaal('2/3x', ['4/6x', '8/12x'], 'breuk-niet-vereenvoudigd');
  allemaal('3x', ['6/2x', '3/1x'], 'breuk-niet-vereenvoudigd');
  allemaal('7/3x', ['1 4/3x', '2 2/6x'], 'breuk-niet-vereenvoudigd');
  allemaal('1/3x', ['0 1/3x'], 'breuk-niet-vereenvoudigd');
});

test('letterbreuken: gelijk door kruiselings te vergelijken, en vereenvoudigd (#304)', () => {
  allemaal('2a/(3c)', ['2a/(3c)', '2a/3c', '(2a)/(3c)', '2a/(3 c)'], 'goed');
  allemaal('-2a/(3c)', ['-2a/(3c)', '-(2a)/(3c)'], 'goed');
  assert.equal(uitslag('-2a/(3c)', '2a/(-3c)'), 'min-in-noemer');
  allemaal('2a/(3c)', ['10ab/(15bc)', '4a/(6c)', '2ac/(3c^2)'], 'breuk-niet-vereenvoudigd');
  allemaal('2a/(3c)', ['2a/(3c^2)', '3a/(2c)', '2c/(3a)'], 'fout');
  allemaal('3y', ['3y'], 'goed');
  assert.equal(uitslag('3y', '12xy/(4x)'), 'breuk-niet-vereenvoudigd');
  assert.equal(uitslag('3y', '3y/1'), 'breuk-niet-vereenvoudigd');
  allemaal('(3y + 4x)/(xy)', ['(3y + 4x)/(xy)', '(4x + 3y)/(yx)', '(4x+3y)/(xy)'], 'goed');
  allemaal('(3y + 4x)/(xy)', ['(3y + 4x)/(x + y)', '(3x + 4y)/(xy)', '7/(xy)'], 'fout');
  allemaal(
    '(3y + 4x)/(xy)',
    ['(6y + 8x)/(2xy)', '(3y^2 + 4xy)/(xy^2)'],
    'breuk-niet-vereenvoudigd',
  );
  allemaal('(x - 5)/10', ['(x - 5)/10', '(-5 + x)/10'], 'goed');
  assert.equal(uitslag('(x - 5)/10', '(2x - 10)/20'), 'breuk-niet-vereenvoudigd');
  // Teller en noemer met een gemeenschappelijke factor met een letter, zoals x + 1.
  assert.equal(uitslag('x + 2', '(x^2 + 3x + 2)/(x + 1)'), 'breuk-niet-vereenvoudigd');
  assert.equal(uitslag('x + 2', '(x + 2)/1'), 'breuk-niet-vereenvoudigd');
  // Een breuk in een breuk, en delen met :.
  allemaal('2a/(3c)', ['(2a/3)/c', '2a/3/c', '(2/3a)/c'], 'breuk-in-breuk');
  assert.equal(uitslag('2a/(3c)', '2a : 3c'), 'deelteken');
  // Een breuk met een som naast andere termen.
  assert.equal(uitslag('(3x + 1)/6', '(x + 1)/6 + x/3'), 'breuk-en-termen');
  // Gelijksoortige breuken.
  assert.equal(uitslag('3/x', '1/x + 2/x'), 'gelijksoortige-termen');
  assert.equal(uitslag('3/(2x)', '1/(2x) + 1/x'), 'gelijksoortige-termen');
});

test('opties voor een breuk: één breuk, of de letter uit de breuk (#304)', () => {
  // Standaard mag ⅒x − ½ net zo goed als (x − 5)/10.
  allemaal('(x - 5)/10', ['1/10x - 1/2', 'x/10 - 1/2'], 'goed');
  allemaal('(x - 5)/10', ['1/10x - 1/2', 'x/10 - 1/2'], 'niet-een-breuk', { breuk: 'een' });
  allemaal('(x - 5)/10', ['(x - 5)/10'], 'goed', { breuk: 'een' });
  allemaal('(3y + 4x)/(xy)', ['3/x + 4/y'], 'goed');
  allemaal('(3y + 4x)/(xy)', ['3/x + 4/y'], 'niet-een-breuk', { breuk: 'een' });
  // Met breuk: 'ervoor' moet de breuk vóór de letter.
  allemaal('1/8x', ['1/8x', '⅛x', '0,125x'], 'goed', { breuk: 'ervoor' });
  allemaal('1/8x', ['x/8'], 'letter-in-breuk', { breuk: 'ervoor' });
  allemaal('1/8x', ['x/8'], 'goed');
  allemaal('2/5p', ['2p/5'], 'letter-in-breuk', { breuk: 'ervoor' });
  // Uit de noemer kan niet: 1/(3x) blijft een breuk.
  allemaal('1/(3x)', ['1/(3x)'], 'goed', { breuk: 'ervoor' });
});

test('herleid: haakjes, gelijksoortige termen, één getal en elke letter één keer per term (#304)', () => {
  allemaal('2x + 6', ['2(x + 3)', '(2x + 6)', '(x + 3) · 2'], 'nog-haakjes');
  allemaal('-a + 3', ['5a - 3(2a - 1)', '-(a - 3)'], 'nog-haakjes');
  allemaal('-a + 3', ['3 - a', '-a + 3'], 'goed');
  allemaal('x + 2', ['x^2 - (x + 1)(x - 2)'], 'nog-haakjes');
  allemaal('8x', ['3x + 5x', '10x - 2x', 'x + 7x'], 'gelijksoortige-termen');
  assert.equal(uitslag('8x', '8x + 0'), 'term-nul');
  assert.equal(uitslag('8x', '8x + 0x'), 'term-nul');
  allemaal('5a^3 + 2a^2', ['5a^3 + 2a^2', '2a^2 + 5a^3'], 'goed');
  assert.equal(uitslag('12a^7', '2a^4 · 6a^3'), 'getallen-niet-samen');
  assert.equal(uitslag('12a^7', '12a^4a^3'), 'letters-niet-samen');
  assert.equal(uitslag('12a^7', '12a^4 · a^3'), 'letters-niet-samen');
  assert.equal(uitslag('6xy', 'x · 6y'), 'getal-niet-vooraan');
  assert.equal(uitslag('8x^12', '2^3x^12'), 'macht-niet-uitgerekend');
  assert.equal(uitslag('5', '5a^0'), 'macht-niet-uitgerekend');
  assert.equal(uitslag('x - 3', 'x + -3'), 'plus-en-min');
  assert.equal(uitslag('a + b', 'a - -b'), 'plus-en-min');
  // 1x en x^1 mogen, en de letters in een term in elke volgorde.
  allemaal('x', ['1x', 'x^1', 'x'], 'goed');
  allemaal('6xy', ['6yx', '6xy', '6 x y'], 'goed');
});

test('wortels: exact, gelijksoortig samen en zo groot mogelijke factor ervoor (#304)', () => {
  allemaal('8√2', ['8√2', '8 √2'], 'goed');
  assert.equal(uitslag('8√2', '3√2 + 5√2'), 'gelijksoortige-termen');
  allemaal('4√5 + 2√3', ['4√5 + 2√3', '2√3 + 4√5'], 'goed');
  allemaal('4√5 + 2√3', ['6√8', '6√15', '4√3 + 2√5'], 'fout');
  assert.equal(uitslag('8√21', '2√3 · 4√7'), 'getallen-niet-samen');
  assert.equal(uitslag('8√21', '8√3√7'), 'wortels-niet-samen');
  assert.equal(uitslag('√6', '√2 · √3'), 'wortels-niet-samen');
  allemaal('6', ['6', '+6'], 'goed');
  assert.equal(uitslag('6', '√3 · √12'), 'wortels-niet-samen');
  assert.equal(uitslag('6', '√36'), 'wortel-niet-uitgerekend');
  assert.equal(uitslag('56', '4√7 · 2√7'), 'getallen-niet-samen');
  assert.equal(uitslag('4', '5√4 - 2√9'), 'wortel-niet-uitgerekend');
  allemaal('3√5', ['√45', '1√45'], 'wortel-factor-te-klein');
  allemaal('10√2', ['2√50', '√200', '5√8'], 'wortel-factor-te-klein');
  allemaal('10√2', ['10√2'], 'goed');
  allemaal('10√2', ['2√5', '10√3'], 'fout');
  assert.equal(uitslag('2√3', '√(4 · 3)'), 'onder-wortel-niet-uitgerekend');
  assert.equal(uitslag('4/7', '√(16/49)'), 'wortel-niet-uitgerekend');
  assert.equal(uitslag('7/3', '√(5 4/9)'), 'wortel-niet-uitgerekend');
  assert.equal(uitslag('1/4√7', '√(7/16)'), 'breuk-onder-wortel');
  assert.equal(uitslag('1/4√7', '√7/√16'), 'wortel-niet-uitgerekend');
  assert.equal(uitslag('√5', '√35/√7'), 'wortels-niet-samen');
  allemaal('1/4√7', ['1/4√7', '¼√7', '√7/4', '0,25√7'], 'goed');
  allemaal('3√5', ['12√35/(4√7)'], 'breuk-niet-vereenvoudigd');
  allemaal('3√5', ['3√35/√7'], 'wortels-niet-samen');
  allemaal('1 1/2√2', ['1 1/2√2', '3/2√2', '3√2/2'], 'goed');
  // Een wortel in de noemer mag, tenzij de vraag zegt dat hij eruit moet.
  allemaal('5/6√2', ['5/(3√2)', '5√2/6', '5/6√2'], 'goed');
  allemaal('5/6√2', ['5/(3√2)'], 'wortel-in-noemer', { wortelUitNoemer: true });
  allemaal('5/6√2', ['5√2/6', '⅚√2'], 'goed', { wortelUitNoemer: true });
});

test('het goede antwoord moet te lezen en herleid zijn (#304)', () => {
  assert.throws(() => UF('', '2(x + 3)'), /niet herleid: nog-haakjes/);
  assert.throws(() => UF('', '2x +'), /niet te lezen/);
  assert.throws(() => UF('', 'x/8', { breuk: 'ervoor' }), /letter-in-breuk/);
  const f = UF('Herleid:', '(3y + 4x)/(xy)');
  assert.equal(f.uitdrukking.letters, 'xy');
  assert.equal(UF('', '6√3').uitdrukking.letters, '');
  assert.equal(UF('', '6√3', { letters: 'ab' }).uitdrukking.letters, 'ab');
  assert.match(
    f.toon,
    /<span class="f"><span>3<span class="v">y<\/span> \+ 4<span class="v">x<\/span><\/span>/,
  );
  // Een veld is gegevens, zodat een lopende proeftoets als JSON bewaard kan worden.
  const bewaard = JSON.parse(JSON.stringify(f));
  assert.ok(checkField(bewaard, '(4x + 3y)/(yx)'));
});

// Een kleine vraag zoals een generator hem maakt, alleen voor deze test.
const vraag = () =>
  metUitdrukking({
    q: 'Herleid 2a^4 · 6a^3 en 3a^2 + 4a^2.',
    fields: [UF('2a^4 · 6a^3 =', '12a^7'), UF('3a^2 + 4a^2 =', '7a^2')],
    traps: [
      { id: 'exponenten-keer', als: '12a^12', m: 'Bij keer tel je de exponenten op.' },
      { id: 'getallen-opgeteld', als: ['8a^7'], m: 'De getallen doe je keer.' },
      { id: 'exponenten-opgeteld', als: '7a^4', veld: 1, m: 'Bij optellen blijft de exponent.' },
    ],
    hint: 'Doe de getallen keer en tel de exponenten op.',
    steps: [],
  });

test('nakijken en valkuilen in een vraag met twee uitdrukkingen (#304)', () => {
  const q = vraag();
  assert.ok(checkAnswer(q, ['12a^7', '7a^2']).ok);
  assert.ok(checkAnswer(q, ['12a⁷', '7a²']).ok);
  assert.equal(findTrap(q, ['12a^7', '7a^2']), null);
  assert.deepEqual(checkAnswer(q, ['12a^12', '7a^2']).each, [false, true]);
  assert.equal(findTrap(q, ['12a^12', '7a^2'])?.id, 'exponenten-keer');
  assert.equal(findTrap(q, ['12a^(12)', '7a^2'])?.id, 'exponenten-keer');
  assert.equal(findTrap(q, ['8a^7', '7a^2'])?.id, 'getallen-opgeteld');
  assert.equal(findTrap(q, ['12a^7', '7a^4'])?.id, 'exponenten-opgeteld');
  // In het tweede veld valt de valkuil van het eerste veld niet.
  assert.equal(findTrap(q, ['12a^7', '12a^12']), null);
  // Gelijk maar niet herleid: fout, met een melding over wat er nog moet.
  const niet = ['2a^4 · 6a^3', '7a^2'];
  assert.ok(!checkAnswer(q, niet).ok);
  const t = findTrap(q, niet);
  assert.equal(t.id, 'getallen-niet-samen');
  assert.match(
    t.m,
    /^Je antwoord klopt, maar het is nog niet helemaal herleid\. Neem in elke term/,
  );
  assert.equal(findTrap(q, ['12a^7', '3a^2 + 4a^2'])?.id, 'gelijksoortige-termen');
  // De melding over herleiden valt alleen als elk veld klopt.
  assert.equal(findTrap(q, ['2a^4 · 6a^3', '8a^2']), null);
  // Onleesbaar is fout, zonder fout in het nakijken.
  assert.ok(!checkAnswer(q, ['12a^7 +', '7a^2']).ok);
  assert.equal(findTrap(q, ['12a^7 +', '7a^2']), null);
  for (const v of q.traps) assert.match(v.id, VALKUIL_ID);
  assert.equal(new Set(q.traps.map((v) => v.id)).size, q.traps.length);
  assert.ok(Object.keys(NIET_HERLEID).every((id) => q.traps.some((v) => v.id === id)));
  // Een valkuil die niet te lezen is, valt al op als de vraag gemaakt wordt.
  assert.throws(
    () => metUitdrukking({ fields: [UF('', 'x')], traps: [{ id: 'kapot', als: '2x +' }] }),
    /niet te lezen/,
  );
});

test('stappen: de laatste stap is het antwoord, en de melding zegt waar het misging (#319)', () => {
  const q = vraag();
  // Elke stap op een eigen regel, met = ertussen of aan het begin, en lege regels: de laatste telt.
  for (const raw of [
    '2a^4 · 6a^3\n12a^7',
    '2 · 6 · a^4 · a^3\n= 12a^7',
    '2a^4 · 6a^3 = 2 · 6 · a^7 = 12a^7',
    '\n12a^7\n\n',
    '12a^7 =',
  ])
    assert.ok(UITDRUKKING.lees(raw) && checkAnswer(q, [raw, '7a^2']).ok, raw);
  // Een tussenstap die niet herleid is, mag; de laatste moet herleid zijn.
  const niet = findTrap(q, ['12a^7\n2a^4 · 6a^3', '7a^2']);
  assert.equal(niet.id, 'getallen-niet-samen');
  assert.match(niet.m, /^Je antwoord klopt, maar/);
  // Fout: de melding zegt in welke stap het misging, met de valkuil erachter.
  const keer = findTrap(q, ['2a^4 · 6a^3\n2 · 6 · a^12\n12a^12', '7a^2']);
  assert.equal(keer.id, 'exponenten-keer');
  assert.match(keer.m, /^Het ging mis in stap 2: .*\. Bij keer tel je de exponenten op\.$/);
  assert.match(
    findTrap(q, ['12a^12\n12a^12', '7a^2']).m,
    /^Het ging mis in de eerste stap: .*\. Bij keer/,
  );
  assert.match(
    findTrap(q, ['2a^4 · 6a^3\n12a^12', '7a^2']).m,
    /^Het ging mis in de laatste stap: .*\. Bij keer/,
  );
  // Zonder valkuil die past: stap-fout, met de stap erbij.
  const anders = findTrap(q, ['2a^4 · 6a^3\n2 · 6 · a\n12a', '7a^2']);
  assert.equal(anders.id, 'stap-fout');
  assert.match(anders.m, /^Het ging mis in stap 2: .*\. Kijk die stap nog eens na\.$/);
  assert.match(anders.id, VALKUIL_ID);
  // Regels met een eigen letter rekenen elk iets anders uit: alleen de regels bij de laatste letter tellen.
  const delen = (raw) => UITDRUKKING.delen(raw).map((d) => [d.s, d.naam, d.groep]);
  // Ook met de letter op een eigen regel, en met = aan het begin van de volgende regel.
  assert.deepEqual(delen('a =\n8g+5\nb = 10g\nc = 8g + 5 + 10g\n= 18g + 5'), [
    ['8g+5', 'a', 0],
    ['10g', 'b', 1],
    ['8g + 5 + 10g', 'c', 2],
    ['18g + 5', '', 2],
  ]);
  // Een = aan het eind van de regel koppelt de volgende regel, ook na een lege regel.
  assert.deepEqual(delen('b = 10g\nc = 8g+5+10g =\n\n18g+6'), [
    ['10g', 'b', 0],
    ['8g+5+10g', 'c', 1],
    ['18g+6', '', 1],
  ]);
  // Met twee letters staat een regel zonder letter en zonder = los.
  assert.deepEqual(delen('a = 8g+5\nb = 10g\n18g+6'), [
    ['8g+5', 'a', 0],
    ['10g', 'b', 1],
    ['18g+6', '', 2],
  ]);
  assert.equal(findTrap(q, ['b = 7a\nc = 12a^12', '7a^2']).m, 'Bij keer tel je de exponenten op.');
  assert.equal(
    findTrap(q, ['a = 7a\nb = 7a\n12a^12', '7a^2']).m,
    'Bij keer tel je de exponenten op.',
  );
  assert.match(
    findTrap(q, ['b = 7a\nc = 12a^12\n= 12a^12', '7a^2']).m,
    /^Het ging mis in stap 2: /,
  );
  // Met één letter horen alle regels bij elkaar, ook die erboven.
  assert.match(findTrap(q, ['12a^12\nc = 12a^12', '7a^2']).m, /^Het ging mis in de eerste stap: /);
  // Met één stap blijft alles zoals het was.
  assert.equal(findTrap(q, ['12a^12', '7a^2']).m, 'Bij keer tel je de exponenten op.');
  assert.equal(findTrap(q, ['12a', '7a^2']), null);
  // Een goed antwoord na een foute tussenstap is goed: alleen het antwoord telt.
  assert.ok(checkAnswer(q, ['12a^12\n12a^7', '7a^2']).ok);
  // Lezen kan alleen als elke stap te lezen is, en de Rekenhulp leest de laatste stap voor.
  assert.ok(UITDRUKKING.lees('2a^4 · 6a^3\n= 12a^7'));
  assert.ok(!UITDRUKKING.lees('2a^4 · (6a^3\n= 12a^7'));
  assert.ok(!UITDRUKKING.lees('\n = \n'));
  assert.equal(UITDRUKKING.welkeOnleesbaar('2a^4 · (6a^3\n= 12a^7'), 'Stap 1 kan ik niet lezen. ');
  assert.equal(UITDRUKKING.welkeOnleesbaar('12a^7 +'), '');
  assert.equal(UITDRUKKING.zeg('2a^4 · 6a^3\n12a^7'), UITDRUKKING.zeg('12a^7'));
});

test('de Rekenhulp: een nieuwe regel voor de volgende stap, en ⌫ haalt die weer weg (#319)', async () => {
  const { uitdrukkingToetsen, uitdrukkingTyp } = await import('../src/js/ui/rekenhulp.js');
  assert.match(uitdrukkingToetsen('a'), /data-k="V:REGEL"[^>]*aria-label="nieuwe regel/);
  assert.equal(uitdrukkingTyp('2a · 6a', 'REGEL'), '2a · 6a\n');
  assert.equal(uitdrukkingTyp('2a · 6a\n', 'REGEL'), '2a · 6a\n', 'geen lege regel erbij');
  assert.equal(uitdrukkingTyp('', 'REGEL'), '');
  assert.equal(uitdrukkingTyp('2a · 6a\n', 'WIS'), '2a · 6a');
  assert.equal(uitdrukkingTyp('2a · 6a\n', '-'), '2a · 6a\n−');
  assert.equal(uitdrukkingTyp('2a · 6a\n', '+'), '2a · 6a\n');
  assert.equal(uitdrukkingTyp('2a · 6a\n12', 'a'), '2a · 6a\n12a');
});

test('een uitdrukking als HTML en in woorden (#304)', () => {
  assert.equal(
    U('12a^3b^6'),
    '12<span class="v">a</span><sup>3</sup><span class="v">b</span><sup>6</sup>',
  );
  assert.equal(
    U('2a/(3c)'),
    '<span class="f"><span>2<span class="v">a</span></span><span>3<span class="v">c</span></span></span>',
  );
  // Een min staat vóór de breukstreep.
  assert.match(
    U('-2a/(3c)'),
    /^<span class="negatief"><span class="nmin">−<\/span><span class="f">/,
  );
  // Het wortelteken is altijd getekend en zit vast aan de streep, ook in een breuk en boven een
  // breuk (#325). Er staat dus geen √ uit het lettertype in de HTML.
  const wortel = (binnen) =>
    new RegExp(
      `^<span class="wortel" style="[^"]*"><span class="sr">wortel </span><svg aria-hidden="true"[^>]*><path [^>]*/></svg>${binnen}</span>$`,
    );
  assert.match(U('√66'), wortel('66'));
  assert.match(U('6√3').slice(1), wortel('3'));
  assert.match(U('√(16/49)'), wortel('<span class="f"><span>16</span><span>49</span></span>'));
  assert.match(U('1/√7'), /^<span class="f"><span>1<\/span><span><span class="wortel"/);
  for (const s of ['6√3', '√(16/49)', '5/(3√2)', '(2 + √3)/(4√5)'])
    assert.ok(!U(s).includes('√'), s);
  assert.equal(
    U('2 1/3x'),
    '2<span class="f"><span>1</span><span>3</span></span><span class="v">x</span>',
  );
  assert.equal(U('3a^2 - 8a'), '3<span class="v">a</span><sup>2</sup> − 8<span class="v">a</span>');
  assert.equal(U('3x · -2x = -6x^2').split(' = ').length, 2);
  assert.match(U('3x · -2x'), / · <span class="negatief">/);
  // Wat geen uitdrukking is, blijft gewone tekst. Let op: een woord is een product van letters, dus zet tekst
  // er met T omheen.
  assert.equal(U('2x + = 2x'), '2x + = 2<span class="v">x</span>');
  assert.equal(UITDRUKKING.zeg('12a^3b^2'), '12 a tot de macht 3 b kwadraat');
  assert.equal(UITDRUKKING.zeg('2a/(3c)'), 'breuk met teller 2 a en noemer 3 c, einde breuk');
  assert.equal(
    UITDRUKKING.zeg('-√12 + 1/2x'),
    'min wortel 12 plus breuk 1 gedeeld door 2, einde breuk, x',
  );
  // Je hoort waar een breuk ophoudt, en een getalbreuk klinkt anders dan een breuk met letters.
  assert.equal(UITDRUKKING.zeg('1/3x'), 'breuk 1 gedeeld door 3, einde breuk, x');
  assert.equal(UITDRUKKING.zeg('1/(3x)'), 'breuk met teller 1 en noemer 3 x, einde breuk');
  assert.equal(
    UITDRUKKING.zeg('3/x + 4/y'),
    'breuk met teller 3 en noemer x, einde breuk, plus breuk met teller 4 en noemer y, einde breuk',
  );
  assert.equal(
    UITDRUKKING.zeg('3/(x + 4/y)'),
    'breuk met teller 3 en noemer x plus breuk met teller 4 en noemer y, einde breuk, einde breuk',
  );
  assert.equal(UITDRUKKING.zeg('2 1/3x'), '2 en breuk 1 gedeeld door 3, einde breuk, x');
  assert.equal(UITDRUKKING.html('2x +'), '');
  assert.equal(UITDRUKKING.lees('2x +'), false);
});

test('ook in gewone tekst en in een melding staat het getekende wortelteken (#331)', () => {
  // T geeft dezelfde wortel als een uitdrukking, met een getal, een kommagetal of een losse letter.
  assert.ok(T('AB = √45 ≈ 6,71').includes(U('√45')));
  assert.ok(T('2√3').includes(U('√3')));
  assert.match(T('BC = √12,25'), /<\/svg>12,25<\/span>/);
  assert.match(T('√x'), /<\/svg><span class="v">x<\/span><\/span>$/);
  // Wat geen getal of losse letter is, blijft het teken uit het lettertype.
  assert.ok(T('√xy').startsWith('√'));
  // De meldingen bij een valkuil in Wortels herleiden.
  const t = TOPICS.find((x) => x.slug === 'wortels-herleiden');
  let meldingen = 0;
  for (const k of t.skills)
    for (let seed = 1; seed <= 20; seed++)
      for (const v of makeQuestion(k, seed).traps ?? []) {
        if (!v.m) continue;
        meldingen++;
        // Een melding is gewone tekst: het oefenscherm toont hem met wortelsIn, Cijfers met T.
        assert.ok(!v.m.includes('<'), `${k.id}: ${v.m}`);
        for (const html of [wortelsIn(v.m), T(v.m)])
          assert.ok(!html.includes('√'), `${k.id}: ${html}`);
      }
  assert.ok(meldingen > 50);
});

test('een derdemachtswortel krijgt een kleine 3 en een eigen tekst voor de schermlezer (#104)', () => {
  // Wat een schermlezer hoort: zonder wat aria-hidden is, en zonder de overige tags.
  const hoor = (html) =>
    html.replace(/<(span|svg) aria-hidden="true".*?<\/\1>/g, '').replace(/<[^>]+>/g, '');
  for (const html of [
    T('∛20'),
    T('∛x'),
    T('∛-8'),
    T('∛[{27/8}]'),
    wortelsIn('∛20'),
    wortelsIn('∛−8'),
  ]) {
    assert.ok(!html.includes('∛'), html);
    assert.match(html, /<span aria-hidden="true"[^>]*>3<\/span><svg/);
  }
  assert.equal(hoor(T('x = ∛20 ≈ 2,71')), 'x = derdemachtswortel 20 ≈ 2,71');
  assert.equal(hoor(T('2∛12,5')), '2derdemachtswortel 12,5');
  assert.equal(hoor(T('∛-8 = -2')), 'derdemachtswortel −8 = −2');
  assert.equal(hoor(wortelsIn('∛-8')), 'derdemachtswortel −8');
  // Een breuk, ook met een min ervoor, staat tussen rechte haken.
  assert.match(T('∛[-{27/8}]'), /<\/svg>.*−.*<span class="f">.* einde wortel<\/span><\/span>$/);
  assert.equal(hoor(T('√[16 + 9]')), 'wortel 16 + 9 einde wortel');
  // Een gewone wortel is niet veranderd.
  assert.equal(T('√45'), U('√45'));
  assert.ok(!T('√45').includes('>3<'));
});

test('wortel en sqrt worden √, en hoofdletters kleine letters (#304)', () => {
  allemaal(
    '6√3',
    ['6√3', '6wortel 3', '6 wortel(3)', '6sqrt3', '6 sqrt(3)', '6 Wortel 3', '6SQRT3'],
    'goed',
  );
  allemaal('√5', ['wortel 5', 'wortel(5)', 'sqrt5', 'sqrt(5)'], 'goed');
  allemaal('12a^3b^6', ['12A^3B^6', '12a^3B^6'], 'goed');
  allemaal('x^2', ['X^2', 'X²'], 'goed');
});

test('heel diepe haakjes zijn niet te lezen, zonder dat het nakijken breekt (#304)', () => {
  const diep = `${'('.repeat(5000)}1${')'.repeat(5000)}`;
  assert.equal(lees(diep), null);
  assert.equal(UITDRUKKING.lees(diep), false);
  assert.equal(oordeel(veld('1'), diep).goed, false);
});

test('1/3x is ⅓x, en de valkuil breuk-voor-letter zegt hoe je 1/(3x) typt (#304)', () => {
  const q = (a, opties) => metUitdrukking({ q: '', fields: [UF('', a, opties)], traps: [] });
  assert.equal(findTrap(q('1/(3x)'), ['1/3x'])?.id, 'breuk-voor-letter');
  assert.equal(findTrap(q('2/(3c)'), ['2/3c'])?.id, 'breuk-voor-letter');
  assert.equal(findTrap(q('2/(3c^2)'), ['2/3c^2'])?.id, 'breuk-voor-letter');
  assert.equal(findTrap(q('x + 1/(3x)'), ['x + 1/3x'])?.id, 'breuk-voor-letter');
  assert.equal(findTrap(q('-1/(3x)'), ['-1/3x'])?.id, 'breuk-voor-letter');
  assert.match(
    findTrap(q('1/(3x)'), ['1/3x']).m,
    /Bedoel je 1\/\(3x\)\? Zet dan haakjes om de noemer/,
  );
  // Niet als het antwoord goed is, of als het ook als 1/(3x) fout is.
  assert.equal(findTrap(q('1/3x'), ['1/3x']), null);
  assert.equal(findTrap(q('1/(3x)'), ['1/(3x)']), null);
  assert.equal(findTrap(q('1/(3x)'), ['1/4x']), null);
  // Andersom is het gewoon fout: 2/(3c) is niet ⅔c.
  assert.equal(findTrap(q('2/3c'), ['2/(3c)']), null);
  assert.ok(!checkAnswer(q('2/3c'), ['2/(3c)']).ok);
  // Niet bij een gemengd getal, een macht of een wortel.
  assert.equal(findTrap(q('1/(7x)'), ['2 1/3x']), null);
  assert.equal(findTrap(q('1/(3x)'), ['√4/3x']), null);
});

test('letter-in-breuk en wortel-in-breuk hebben elk een eigen melding (#304)', () => {
  allemaal('1/6√2', ['√2/6'], 'wortel-in-breuk', { breuk: 'ervoor' });
  allemaal('1/6√2', ['1/6√2', '⅙√2'], 'goed', { breuk: 'ervoor' });
  allemaal('1/8x√2', ['x√2/8'], 'letter-in-breuk', { breuk: 'ervoor' });
  assert.match(NIET_HERLEID['wortel-in-breuk'], /vóór de wortel, zoals √2\/6 = ⅙√2/);
});

test('invullen geeft een getal voor elke letter, voor de v van een generator (#304)', () => {
  assert.equal(invullen('2a^3', { a: 2 }), 16);
  assert.equal(invullen('3a^4 · 4a^3', { a: 2 }), invullen('12a^7', { a: 2 }));
  assert.notEqual(invullen('3a^4 · 4a^3', { a: 2 }), invullen('12a^12', { a: 2 }));
  assert.equal(invullen('2a/(3c)', { a: 3, c: 2 }), 1);
  assert.equal(invullen('(3y + 4x)/(xy)', { x: 2, y: 3 }), 17 / 6);
  assert.ok(Math.abs(invullen('2√3 · 4√7', {}) - 8 * Math.sqrt(21)) < 1e-9);
  assert.ok(Math.abs(invullen('x√2', { x: 3 }) - 3 * Math.sqrt(2)) < 1e-9);
  assert.throws(() => invullen('2a', { b: 2 }), /letter a/);
});

test('de Rekenhulp heeft bij een uitdrukking altijd de toets Leeg (#304)', async () => {
  const { uitdrukkingToetsen } = await import('../src/js/ui/rekenhulp.js');
  for (const letters of ['', 'a', 'ab', 'abc', 'abcdefghi', 'xy'])
    assert.match(
      uitdrukkingToetsen(letters),
      /grid-column: span [1-6]"[^>]*data-k="V:LEEG"/,
      letters,
    );
});

test('een exponent met haakjes: een berekening met alleen getallen (#326)', () => {
  // Wordt een heel getal: hetzelfde als die macht.
  for (const [raw, e] of [
    ['a^(4 + 3)', 7],
    ['a^(4 · 3)', 12],
    ['a^(4*3)', 12],
    ['a^(8 : 2)', 4],
    ['a^(2^2)', 4],
    ['(2a)^(2 + 1)', 3],
  ])
    assert.equal(lees(raw)?.boom.e, e, raw);
  // a^(7) blijft gewoon a^7.
  assert.equal(lees('a^(7)').boom.eb, undefined);
  // Een letter, geen heel getal, onder 0 of boven 40: niet te lezen, met een melding over de exponent.
  for (const raw of ['a^(x + 1)', 'a^(1/2)', 'a^(2 - 5)', 'a^(20 + 21)', 'a^(4 + 3)^2', 'a^x']) {
    assert.equal(lees(raw), null, raw);
    assert.match(
      UITDRUKKING.waaromOnleesbaar(raw),
      /Na \^ kan ik alleen een heel getal lezen/,
      raw,
    );
  }
  // Ook zonder haakjes, als het lezen bij de exponent stopt (uit de review van #326).
  for (const raw of ['a^41', 'a^-2', 'a^(4 : 0)'])
    assert.match(UITDRUKKING.waaromOnleesbaar(raw), /Na \^/, raw);
  // Een andere fout houdt de gewone melding, ook als er een exponent met haakjes in staat.
  for (const raw of ['2a^4 · (6a^3', 'a^(4 + 3', 'a^(7) · (b', 'a^'])
    assert.equal(UITDRUKKING.waaromOnleesbaar(raw), '', raw);
  assert.equal(UITDRUKKING.waaromOnleesbaar('a^7'), '');
  // Bij stappen gaat het om de stap die niet te lezen is.
  assert.match(UITDRUKKING.waaromOnleesbaar('a^4 · a^3\na^(x)\na^7'), /Na \^/);

  // Als tussenstap mag het, als antwoord is de macht nog niet uitgerekend.
  for (const raw of ['a^4 · a^3 = a^(4 + 3) = a^7', 'a^4 · a^3\na^(4 + 3)\na^7'])
    assert.ok(oordeel(veld('a^7'), raw).goed, raw);
  assert.ok(oordeel(veld('a^12'), '(a^4)^3 = a^(4 · 3) = a^12').goed);
  allemaal('a^7', ['a^(4 + 3)', '1a^(4 + 3)'], 'macht-niet-uitgerekend');

  // Zo lees ik het en de schermlezer tonen de berekening.
  assert.equal(UITDRUKKING.html('a^(4 + 3)'), '<span class="v">a</span><sup>(4 + 3)</sup>');
  assert.equal(UITDRUKKING.html('a^(4*3)'), '<span class="v">a</span><sup>(4 · 3)</sup>');
  assert.equal(
    UITDRUKKING.zeg('a^(4 + 3)'),
    'a tot de macht haakje openen 4 plus 3 haakje sluiten',
  );
  assert.equal(U('a^4 · a^3 = a^(4 + 3)'), `${U('a^4 · a^3')} = ${UITDRUKKING.html('a^(4 + 3)')}`);
});

test('bij een formule mag de letter links van = erbij, maar geen andere (#336)', () => {
  const q = metUitdrukking({ fields: [UF('P =', '4n + 10', { links: 'P', letters: 'n' })] });
  const veld = q.fields[0];
  for (const goed of ['4n + 10', 'P = 4n + 10', 'p=10+4n', 'P = 2n + 2n + 10\nP = 4n + 10'])
    assert.ok(checkField(veld, goed), goed);
  assert.ok(!checkField(veld, 'n = 4n + 10'));
  assert.equal(findTrap(q, ['n = 4n + 10']).id, 'andere-letter');
  assert.equal(findTrap(q, ['P = 4n + 10']), null);
  // Kladregels met een andere letter boven het antwoord mogen.
  for (const goed of ['a = 4\nb = 10\nP = 4n + 10', 'b = 10\n4n + 10', 'P =\n4n + 10\n'])
    assert.ok(checkField(veld, goed), goed);
  assert.ok(!checkField(veld, 'b = 10'));
  // Bij een fout antwoord wijst de site geen goede kladregel aan.
  assert.equal(findTrap(q, ['a = 4\nP = 4n + 9']), null);
});

test('een formule is één regel, met alleen de formule eronder (#336)', () => {
  const q = metUitdrukking({ fields: [UF('y =', '5x + 49', { links: 'y', letters: 'x' })] });
  const h = uitdrukkingVeld(q, 0, 'p', '5x + 49');
  assert.match(h, /<input type="text" id="pf0" [^>]*data-uitdrukking="x"[^>]*data-formule="y"/);
  assert.doesNotMatch(h, /<textarea|Tussenstappen mogen/);
  assert.equal((h.match(/uitdr-stap/g) ?? []).length, 0);
  assert.match(h, /Zo lees ik het: y is 5/);
  // Met een andere letter links van = staat er niet y = 49.
  const b = uitdrukkingVeld(q, 0, 'p', 'b = 49');
  assert.match(b, /Links van = hoort de letter y\./);
  assert.doesNotMatch(b, /Zo lees ik het/);
});

test('een letter met = zonder iets erachter blijft de uitdrukking zelf (#336)', () => {
  const veld = UF('', 'a');
  for (const goed of ['a =', 'a', '3a - 2a\na =', '3a - 2a = a'])
    assert.ok(checkField(veld, goed), goed);
});

test('een ontbinding (#337) is goed als het een product is, in elke volgorde', () => {
  const veld = UF('', '(x + 3)(x - 7)', { product: true });
  const q = metUitdrukking({ fields: [veld] });
  const nakijken = (a) => checkAnswer(q, [a]).ok;
  const valkuil = (a) => findTrap(q, [a])?.id;
  for (const goed of [
    '(x+3)(x-7)',
    '(x - 7)(x + 3)',
    '(3 + x)*(x − 7)',
    '(-x - 3)(7 - x)',
    'x^2 - 4x - 21 = (x + 3)(x - 7)',
  ])
    assert.ok(nakijken(goed), goed);
  assert.equal(valkuil('x^2 - 4x - 21'), 'geen-product');
  assert.equal(valkuil('x(x - 4) - 21'), 'geen-product');
  assert.equal(valkuil('1(x + 3)(x - 7)'), 'andere-factoren');
  assert.equal(valkuil('(x + -7)(x + 3)'), 'plus-en-min');
  assert.ok(!nakijken('(x - 3)(x + 7)'));
  assert.deepEqual(factorGetallen('(x-3)(x+7)', 'x'), [-3, 7]);
  assert.deepEqual(factorGetallen('x(x+7)', 'x'), [0, 7]);
  assert.equal(factorGetallen('(a-3)(a+7)', 'x'), null);
  assert.equal(factorGetallen('(2x-3)(x+7)', 'x'), null);

  const buiten = metUitdrukking({ fields: [UF('', 'x(2x - 7)', { product: true })] });
  for (const goed of ['x(2x - 7)', '(2x-7)x', '-x(7 - 2x)'])
    assert.ok(checkAnswer(buiten, [goed]).ok, goed);
  assert.equal(findTrap(buiten, ['2x(x - 3,5)'])?.id, 'andere-factoren');
  assert.equal(findTrap(buiten, ['2x^2 - 7x'])?.id, 'geen-product');
});

test('Neem over zet bij een ontbinding (#337) alleen een product in het veld', () => {
  const velden = [{ soort: 'product', naam: '', letter: 'x' }];
  assert.deepEqual(overnemen('x^2 + 10x + 21 = (x + 3)(x + 7)', velden).vul, [
    [0, '(x + 3)(x + 7)'],
  ]);
  assert.deepEqual(overnemen('x(x + 4)', velden).vul, [[0, 'x(x + 4)']]);
  for (const regel of ['3 + -7 = -4', '3 · 7 = 21', 'x^2 + 10x + 21'])
    assert.match(overnemen(regel, velden).reden, /nog geen ontbinding/, regel);
});

test('een topvorm (#339): a(x − p)² + q, niet uitgeschreven en met de getallen samen', () => {
  const opties = { links: 'y', topvorm: 'g(x)' };
  // Niet met uitslag, want die leest geen 'y =' ervoor.
  const bij = (a, lijst, verwacht) => {
    for (const raw of lijst) {
      const o = oordeel(veld(a, opties), raw);
      assert.equal(o.goed ? 'goed' : o.gelijk ? o.fout : 'fout', verwacht, `${raw} bij ${a}`);
    }
  };
  const a = '2(x + 3)^2 - 5';
  bij(a, ['2(x+3)^2-5', 'y = 2(x + 3)² − 5', 'g(x) = 2(x+3)^2 - 5', '-5 + 2(x+3)^2'], 'goed');
  bij(a, ['2x^2 + 12x + 13'], 'uitgeschreven');
  bij(a, ['2(x+3)^2 + 4 - 9'], 'q-niet-samen');
  bij(a, ['2(x+1+2)^2 - 5'], 'haakjes-niet-samen');
  bij(a, ['2(x - -3)^2 - 5', '2(x+3)^2 + -5'], 'plus-en-min');
  bij(a, ['2(x+3)(x+3) - 5'], 'geen-kwadraat');
  bij(a, ['2(3+x)^2 - 5'], 'x-niet-vooraan');
  bij(a, ['(x+3)^2*2 - 5'], 'a-niet-vooraan');
  bij(a, ['2(x-3)^2 - 5', '2(x+3)^2', 'f(x) = 2(x+3)^2 - 5', 'x = 2(x+3)^2 - 5'], 'fout');
  bij('-1/2(x - 6)^2 - 5', ['−½(x − 6)² − 5', '-0,5(x-6)^2-5'], 'goed');
  bij('-1/2(x - 6)^2 - 5', ['-(x-6)^2/2 - 5'], 'a-niet-vooraan');
  bij('-1/2(x - 6)^2 - 5', ['-2/4(x-6)^2 - 5'], 'breuk-niet-vereenvoudigd');
  bij('-(x - 2)^2', ['-(x-2)^2', '-1(x-2)^2', '(-1)(x-2)^2'], 'goed');
  // Twee minnen voor a is niet samengenomen.
  bij(a, ['-(-2)(x+3)^2 - 5', '-5 - (-2)(x+3)^2'], 'plus-en-min');
  bij('-2(x + 3)^2 - 5', ['-5 + (-2)(x+3)^2'], 'plus-en-min');
  bij('-(x - 2)^2', ['-(x-2)^2 + 0'], 'term-nul');
  bij('-(x - 3)^2 + 5', ['5 - (x-3)^2'], 'goed');
  bij('0,3x^2 - 4', ['0,3x^2-4', '3/10x^2 - 4'], 'goed');
  bij('0,3x^2 - 4', ['0,3(x+0)^2-4'], 'term-nul');
});

test('Neem over zet bij een topvorm (#339) ook g(x) = in het veld', () => {
  const velden = [{ soort: 'formule', naam: 'y', letter: 'x', functie: 'g(x)' }];
  for (const regel of ['g(x) = 2(x + 3)^2 - 5', 'y = 2(x + 3)^2 - 5', '2(x + 3)^2 - 5'])
    assert.deepEqual(overnemen(regel, velden).vul, [[0, '2(x + 3)^2 - 5']], regel);
  assert.match(overnemen('q = 4 - 9', velden).reden, /g\(x\) = /);
});

// Een formule bij exponentiële groei (#104), met t als exponent: alleen met de optie exponent.
const groei = { links: 'N', letters: 't', exponent: 't' };
const groeiVraag = (id, seed) =>
  makeQuestion(
    TOPICS.find((t) => t.slug === 'exponentiele-groei').skills.find((k) => k.id === id),
    seed,
  );

test('een formule met t als exponent: b · g^t in elke schrijfwijze (#104)', () => {
  const f = UF('N =', '2500 · 1,5^t', groei);
  for (const goed of [
    '2500 · 1,5^t',
    '2500*1,5^t',
    '2500 × 1.5 ^ t',
    '2 500 · 1,5^t',
    '1,5^t · 2500',
    'N = 2500 · 1,5^t',
    'n=1,5^t*2500',
    'N = 2500 · 1,5^T',
    '2500 · (1,5)^t',
    '2500 · 1,5^(t)',
    '2500 · (3/2)^t',
    '(2500 · 1,5^t)',
    '2500 · (1,5^t)',
    '(1,5^t) · 2500',
  ])
    assert.ok(checkField(f, goed), goed);
  for (const [fout, reden] of [
    ['2500 · 1,5 · t', 'niet-in-de-exponent'],
    ['2500 · 1,5t', 'niet-in-de-exponent'],
    ['2500 · 1,5', 'niet-in-de-exponent'],
    ['2500 + 1,5t', 'niet-in-de-exponent'],
    ['2500 · 1,5^2', 'niet-in-de-exponent'],
    ['2500 · 1,5^x', 'andere-exponent'],
    ['(2500 · 1,5)^t', 'begin-ook-tot-de-macht'],
    ['3750^t', 'een-getal-ontbreekt'],
    ['1,5^t', 'een-getal-ontbreekt'],
    ['2500 · 3/2^t', 'deelstreep'],
    ['2 · 1250 · 1,5^t', 'getallen-niet-uitgerekend'],
    ['2500 · (1 + 0,5)^t', 'getallen-niet-uitgerekend'],
    ['2500 + 1,5^t', 'andere-vorm'],
    ['2500^t · 1,5^t', 'andere-vorm'],
    ['2500 · 1,5^t + 1', 'andere-vorm'],
    ['2500 · 1,5^t · t', 'andere-vorm'],
    ['2500 · 1,6^t', undefined],
    ['-2500 · 1,5^t', undefined],
    ['1,5 · 2500^t', undefined],
  ]) {
    assert.ok(!checkField(f, fout), fout);
    assert.equal(groeiGetallen(fout).fout, reden, fout);
  }
  assert.deepEqual(oordeel(f, '2500 · (6/4)^t').fout, 'breuk-niet-vereenvoudigd');
  assert.ok(!checkField(f, 'M = 2500 · 1,5^t'));
  assert.throws(() => UF('N =', '40 · 1,5 · t', groei));
});

test('een letter na ^ kan alleen waar de vraag erom vraagt (#104)', () => {
  // Eerst met de optie en dan zonder: het geheugen haalt ze niet door elkaar.
  assert.ok(UITDRUKKING.lees('40 · 1,5^t', 't'));
  assert.ok(!UITDRUKKING.lees('40 · 1,5^t'));
  assert.match(
    UITDRUKKING.waaromOnleesbaar('40 · 1,5^t'),
    /alleen een heel getal lezen, zoals a\^7/,
  );
  assert.ok(!UITDRUKKING.lees('2 500a'));
  // Onleesbaar met de optie: een eigen melding.
  for (const raw of ['40 · 1,5^(t + 1)', '40 · 1,5^-t', '40 · 1,5^t^2', '40 · 1,5^(2^t)']) {
    assert.ok(!UITDRUKKING.lees(raw, 't'), raw);
    assert.match(UITDRUKKING.waaromOnleesbaar(raw, 't'), /^Na \^ kan ik hier/, raw);
  }
  for (const raw of ['40 1,5^t', '40 x 1,5^t', '(40 · 1,5^t', '40 · 1,5^', '40 · 1,5^t20'])
    assert.match(UITDRUKKING.waaromOnleesbaar(raw, 't'), /^Deze formule kan ik niet lezen/, raw);
});

test('het geheugen haalt een getal met de optie exponent en t tot een macht niet door elkaar (#104)', () => {
  // Eerst met de optie, dan zonder.
  assert.ok(UITDRUKKING.lees('31', 't'));
  assert.ok(checkField(UF('', 't^31'), 't^31'));
  assert.ok(!checkField(UF('', 't^32'), 't^31'));
  assert.match(UITDRUKKING.html('t^31'), /<sup>31<\/sup>/);
  // En andersom.
  assert.ok(UITDRUKKING.lees('t^33'));
  assert.equal(UITDRUKKING.html('33', 't'), '33');
  assert.equal(groeiGetallen('33').fout, 'niet-in-de-exponent');
});

test('een formule met t als exponent: hoe hij eruitziet en klinkt (#104)', () => {
  assert.equal(UITDRUKKING.html('40*1.5^t', 't'), '40 · 1,5<sup><span class="v">t</span></sup>');
  assert.equal(UITDRUKKING.zeg('40*1,5^t', 't'), '40 keer 1,5 tot de macht t');
  const h = uitdrukkingVeld(groeiVraag(456, 1), 0, 'p', '40 · 1,5^t');
  assert.match(h, /data-formule="[A-Z]" data-exponent="t"/);
  assert.match(h, /is 40 keer 1,5 tot de macht t\./);
  assert.match(zien('N = 40 · 1,5^t', 'tN', false, 't'), /<sup><span class="v">t<\/span><\/sup>/);
  // Neem over uit het tabblad Stappen.
  const velden = [{ soort: 'formule', naam: 'N', letter: 't', exponent: 't' }];
  assert.deepEqual(overnemen('g = 1,5\nN = 40 · 1,5^t', velden), { vul: [[0, '40 · 1,5^t']] });
  assert.match(overnemen('g = 1,5', velden).reden, /zoals N = 7 · 3\^t/);
});

test('de valkuilen bij een zelf getypte groeiformule (#104)', () => {
  const k = (x) => String(Math.round(x * 1e6) / 1e6).replace('.', ',');
  const gezien = new Set();
  for (const id of [456, 460, 463])
    for (let seed = 0; seed < 300; seed++) {
      const q = groeiVraag(id, seed),
        { b, g } = groeiGetallen(q.fields[0].a);
      const valt = (raw) => {
        assert.ok(!checkField(q.fields[0], raw), raw);
        const t = findTrap(q, [raw]);
        gezien.add(`${id} ${t?.id}`);
        return t?.id;
      };
      assert.equal(findTrap(q, [q.fields[0].a]), null);
      assert.equal(valt(`${k(g)} · ${k(b)}^t`), 'b-en-g-verwisseld');
      assert.equal(valt(`(${k(b)} · ${k(g)})^t`), 'begin-ook-tot-de-macht');
      assert.equal(valt(`${k(b)} · ${k(g)} · t`), 'niet-in-de-exponent');
      assert.equal(valt(`${k(b)} · ${k(g)}^x`), 'andere-exponent');
      if (id !== 463) assert.equal(valt(`${k(b * g)} · ${k(g)}^t`), 'een-tijdseenheid-te-ver');
      if (id === 456) valt(`${k(b)} · ${k(g > 1 ? g - 1 : 1 / g)}^t`);
      if (id === 460) valt(`${k(b)} · ${k(2 - g)}^t`);
      if (id === 463) valt(`${k(b)} · ${k(g + 0.00001)}^t`);
      if (id === 463) valt(`${k(b)} · ${k(1 / g)}^t`);
    }
  for (const x of [
    '456 alleen-de-toename',
    '456 afname-als-toename',
    '460 toename-afname-omgedraaid',
    '463 te-veel-decimalen',
    '463 andersom-gedeeld',
  ])
    assert.ok(gezien.has(x), x);
});
