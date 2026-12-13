// Het rekenen van de Rekenhulp (src/js/rekenen.js): volgorde van bewerkingen, tekens, haakjes, meldingen en hoe een
// uitkomst eruitziet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rekenUit, toon, plakbaar, uitkomst, wisselTeken, RekenFout } from '../src/js/rekenen.js';

const is = (som, verwacht, ans) => assert.equal(rekenUit(som, ans), verwacht, som);
const fout = (som, melding) =>
  assert.throws(
    () => rekenUit(som),
    (e) => e instanceof RekenFout && (melding === undefined || e.message === melding),
    som,
  );

test('de volgorde van bewerkingen', () => {
  is('2+3×4', 14);
  is('(2+3)×4', 20);
  is('10−4−3', 3);
  is('24÷4÷2', 3);
  is('2^3^2', 512);
  is('2×3^2', 18);
  is('−2^2', -4);
});

test('de tekens van het toetsenbord en van de Rekenhulp geven hetzelfde', () => {
  is('3×4−1', 11);
  is('3*4-1', 11);
  is('8/2', 4);
  is('2,5+1,5', 4);
  is('2.5+1.5', 4);
});

test('een min voor een getal, ook na een teken en in haakjes', () => {
  is('−3+5', 2);
  is('5−−3', 8);
  is('3×−2', -6);
  is('(−2)×(−3)', 6);
  is('3×2+−1', 5);
  is('+4', 4);
});

test('keer zonder teken bij haakjes, wortel, π en ANS', () => {
  is('2(3+4)', 14);
  is('3(−2)', -6);
  is('(1+1)(2+2)', 8);
  is('2π', 2 * Math.PI);
  is('3ANS', 12, 4);
  is('(2)3', 6);
  // Twee getallen achter elkaar is geen keer: dat is een tikfout.
  fout('2 3', 'Dat begrijp ik niet.');
});

test('wortel en macht', () => {
  is('√49', 7);
  is('√(9+16)', 5);
  // Een wortel pakt alleen het getal of de haakjes erachter.
  is('√9+16', 19);
  is('√9^2', 9);
  is('2×√9', 6);
  is('5^2', 25);
  is('2^−1', 0.5);
  is('4^0,5', 2);
  assert.ok(Math.abs(rekenUit('√2×√2') - 2) < 1e-12);
});

test('ANS is de uitkomst zoals de leerling die ziet', () => {
  // 0,1 + 0,2 toont 0,3, dus ANS − 0,3 is 0 en geen 5,5e-17.
  const eerst = uitkomst('0,1+0,2');
  assert.equal(eerst.tekst, '0,3');
  assert.equal(eerst.v, 0.3);
  assert.equal(rekenUit('ANS−0,3', eerst.v), 0);
  assert.equal(uitkomst('2÷3').v, 0.666666666667);
  assert.equal(uitkomst('−2×1,5').v, -3);
});

test('ANS en π', () => {
  is('ANS+1', 8, 7);
  is('ANS', 0);
  assert.equal(rekenUit('π'), Math.PI);
});

test('haakjes die nog open staan, sluiten we zelf', () => {
  is('(2+3', 5);
  is('2×(3+(4', 14);
  fout('2+3)');
});

test('meldingen bij een som die niet kan', () => {
  fout('5÷0', 'Delen door 0 kan niet.');
  fout('5÷(3−3)', 'Delen door 0 kan niet.');
  fout('√−4', 'Een wortel van een negatief getal kan niet.');
  fout('√(2−5)', 'Een wortel van een negatief getal kan niet.');
  fout('9^99', 'Dat getal is te groot.');
  // Een som die geen getal geeft, is niet te groot.
  fout('10^400*0', 'Dat kan niet.');
  fout('10^400/10^400', 'Dat kan niet.');
  // Een heel diepe som geeft een melding en geen crash.
  fout('('.repeat(20000) + '1', 'Die som is te lang.');
  fout('-'.repeat(20000) + '1', 'Die som is te lang.');
  fout('√'.repeat(20000) + '1', 'Die som is te lang.');
  fout('2+', 'Dat begrijp ik niet.');
  fout('×3', 'Dat begrijp ik niet.');
  fout('()', 'Dat begrijp ik niet.');
  fout('2a', 'Dat begrijp ik niet.');
  fout('2^', 'Dat begrijp ik niet.');
  // Een lege som is geen fout, maar er valt niets te melden.
  fout('', '');
  fout('   ', '');
});

test('een uitkomst heeft een komma, een echt minteken en op 12 cijfers na alles', () => {
  assert.equal(toon(9.43), '9,43');
  assert.equal(toon(-13), '−13');
  assert.equal(toon(0), '0');
  // De afrondingsruis van drijvende komma verdwijnt.
  assert.equal(toon(0.1 + 0.2), '0,3');
  assert.equal(toon(3 * 2.35 + 2 * 1.19), '9,43');
  // Verder rondt het niets af: een leerling rondt zelf af en maakt zelf een breuk.
  assert.equal(toon(Math.sqrt(50)), '7,07106781187');
  assert.equal(toon(19 / 12), '1,58333333333');
  assert.equal(toon(2 / 3), '0,666666666667');
  // Een heel klein getal komt niet met een e te staan, ook niet als het kleiner is dan 1e-20.
  assert.equal(toon(0.00000000012), '0,00000000012');
  assert.equal(toon(1e-21), '0,000000000000000000001');
  assert.equal(toon(-1e-21), '−0,000000000000000000001');
  assert.equal(toon(rekenUit('0,00000000001×0,00000000001')), '0,000000000000000000000' + '1');
  assert.equal(toon(1e-200), '0');
  // toFixed kan hoogstens 100 cijfers aan. Net boven de grens kan het nog, net eronder wordt het 0.
  assert.equal(toon(rekenUit('10^−79')), '0,' + '0'.repeat(78) + '1');
  assert.equal(toon(rekenUit('10^−90')), '0');
  assert.equal(toon(5e-90), '0');
  // Een geheel getal van meer dan 12 cijfers wordt niet afgekapt.
  assert.equal(toon(123456789012345), '123456789012345');
  assert.equal(toon(999999999999.5), '999999999999,5');
  assert.equal(toon(rekenUit('123456789012×1000')), '123456789012000');
});

// Goniometrie (#359): sin, cos en tan en hun inverse, altijd in graden. De controle rekent met radialen en een
// rechthoekige driehoek, en niet met dezelfde formule als rekenen.js.
test('sin, cos en tan rekenen in graden', () => {
  const tekst = (som) => uitkomst(som).tekst;
  assert.equal(tekst('tan(31)'), '0,600860619028');
  assert.equal(tekst('tan(45)'), '1');
  assert.equal(tekst('sin(30)'), '0,5');
  assert.equal(tekst('cos(60)'), '0,5');
  // Een driehoek met zijden 3, 4 en 5: de hoek tegenover 3 heeft sin 3/5, cos 4/5 en tan 3/4.
  const hoek = (Math.atan2(3, 4) * 180) / Math.PI;
  assert.ok(Math.abs(rekenUit(`sin(${hoek})`) - 0.6) < 1e-12);
  assert.ok(Math.abs(rekenUit(`cos(${hoek})`) - 0.8) < 1e-12);
  assert.ok(Math.abs(rekenUit(`tan(${hoek})`) - 0.75) < 1e-12);
  // Bij een veelvoud van 90° is de uitkomst precies, zonder een heel klein getal als 6e-17.
  assert.equal(tekst('cos(90)'), '0');
  assert.equal(tekst('sin(180)'), '0');
  assert.equal(tekst('sin(270)'), '−1');
  assert.equal(tekst('cos(−180)'), '−1');
  assert.equal(tekst('tan(180)'), '0');
  assert.equal(tekst('sin(450)'), '1');
});

test('sin⁻¹, cos⁻¹ en tan⁻¹ geven een hoek in graden', () => {
  const tekst = (som) => uitkomst(som).tekst;
  assert.equal(tekst('tan⁻¹(1)'), '45');
  assert.equal(tekst('sin⁻¹(0,5)'), '30');
  assert.equal(tekst('cos⁻¹(0,5)'), '60');
  assert.equal(tekst('cos⁻¹(−1)'), '180');
  assert.equal(tekst('tan⁻¹(19÷50)'), '20,8067910127');
  // Terug en weer heen geeft het getal van het begin.
  assert.ok(Math.abs(rekenUit('tan(tan⁻¹(19÷50))') - 0.38) < 1e-12);
  assert.ok(Math.abs(rekenUit('sin⁻¹(sin(37))') - 37) < 1e-12);
  // In een driehoek met rechthoekszijden 5 en 12 is de schuine zijde 13.
  const hoek = (Math.atan2(5, 12) * 180) / Math.PI;
  for (const som of ['tan⁻¹(5÷12)', 'sin⁻¹(5÷13)', 'cos⁻¹(12÷13)'])
    assert.ok(Math.abs(rekenUit(som) - hoek) < 1e-12, som);
});

test('een functie pakt het getal of de haakjes erachter, net als de wortel', () => {
  // De uitkomst zoals de leerling die ziet: tan(45) is in drijvende komma net geen 1.
  const ziet = (som, verwacht, ans) => assert.equal(uitkomst(som, ans)?.tekst, verwacht, som);
  ziet('tan 45', '1');
  ziet('tan45+1', '2');
  ziet('tan(40+5)', '1');
  ziet('sin 30×4', '2');
  ziet('tan(−45)', '−1');
  ziet('tan−45', '−1');
  ziet('−tan(45)', '−1');
  // Keer zonder teken, en een haakje dat nog open staat.
  ziet('4sin(30)', '2');
  ziet('2tan45', '2');
  ziet('sin(30)cos(60)', '0,25');
  ziet('tan⁻¹(1', '45');
  ziet('tan(ANS)', '1', 45);
  ziet('tan(45)^2', '1');
  ziet('√(tan(60))^2', '1,73205080757');
});

test('meldingen bij sin, cos en tan', () => {
  fout('sin⁻¹(2)', 'Dit getal kan geen sinus zijn: het is groter dan 1.');
  fout('sin⁻¹(−1,5)', 'Dit getal kan geen sinus zijn: het is kleiner dan −1.');
  fout('cos⁻¹(19÷5)', 'Dit getal kan geen cosinus zijn: het is groter dan 1.');
  fout('cos⁻¹(−3)', 'Dit getal kan geen cosinus zijn: het is kleiner dan −1.');
  fout('tan(90)', 'De tangens van 90° bestaat niet.');
  fout('tan(−270)', 'De tangens van −270° bestaat niet.');
  fout('tan(89,99999999999999)', 'Dat getal is te groot.');
  // tan⁻¹ kan bij elk getal.
  assert.ok(Math.abs(rekenUit('tan⁻¹(1000000)') - 90) < 1e-3);
  fout('tan', 'Dat begrijp ik niet.');
  fout('sin⁻¹', 'Dat begrijp ik niet.');
  fout('tan()', 'Dat begrijp ik niet.');
  fout('tang(4)', 'Dat begrijp ik niet.');
  fout('sin 2 3', 'Dat begrijp ik niet.');
});

test('ANS houdt een tussenwaarde zonder dat de leerling afrondt', () => {
  // Een hoek uit twee stappen: eerst een zijde met Pythagoras, dan tan⁻¹ met ANS. Dat geeft op één decimaal
  // dezelfde hoek als met alle cijfers.
  const zijde = uitkomst('√(7^2+3^2)');
  assert.equal(zijde.tekst, '7,61577310586');
  const hoek = uitkomst('tan⁻¹(5÷ANS)', zijde.v);
  const precies = (Math.atan(5 / Math.hypot(7, 3)) * 180) / Math.PI;
  assert.equal(hoek.v.toFixed(1), precies.toFixed(1));
  assert.ok(Math.abs(hoek.v - precies) < 1e-9);
});

test('plakken: een negatief getal gaat tussen haakjes', () => {
  assert.equal(plakbaar('7,5'), '7,5');
  assert.equal(plakbaar('−2'), '(−2)');
  is(`7${plakbaar('−2')}`, -14);
  is(`7×${plakbaar('−2')}`, -14);
  is(`7+${plakbaar('−2')}`, 5);
});

test('uitkomst geeft het getal en de tekst, of een melding, of niets', () => {
  assert.deepEqual(uitkomst('3×−2'), { v: -6, tekst: '−6' });
  assert.deepEqual(uitkomst('5÷0'), { fout: 'Delen door 0 kan niet.' });
  assert.equal(uitkomst(''), null);
  assert.equal(uitkomst('3ANS', 4).tekst, '12');
});

test('de voorbeelden van het prototype geven de goede antwoorden', () => {
  assert.equal(toon(rekenUit('3×2,35+2×1,19')), '9,43');
  assert.equal(toon(rekenUit('3×−2−7')), '−13');
  assert.equal(toon(rekenUit('(5+9)÷2')), '7');
  assert.equal(toon(rekenUit('(5−9)÷2')), '−2');
  assert.equal(toon(rekenUit('3÷4+5÷6')), '1,58333333333');
});

test('± draait het teken van het laatste getal om, en weer terug', () => {
  const gevallen = [
    ['', '−'],
    ['5', '−5'],
    ['8×3', '8×−3'],
    ['5+4', '5+−4'],
    ['5−4', '5−−4'],
    ['8×', '8×−'],
    ['5−', '5−−'],
    ['7,5', '−7,5'],
    ['ANS', '−ANS'],
    ['2π', '−2π'],
    ['3(4+1)', '−3(4+1)'],
    ['6÷(1+2)', '6÷−(1+2)'],
    ['9+√16', '9+−√16'],
    ['2×tan(31', '2×tan(−31'],
    ['5tan(31)', '−5tan(31)'],
    ['3²', '−3²'],
    ['3²²', '−3²²'],
    ['2^5', '2^−5'],
    ['10^2', '10^−2'],
    ['2^3π', '−2^3π'],
    ['2^3(4)', '−2^3(4)'],
    ['2^−3√4', '−2^−3√4'],
  ];
  for (const [voor, na] of gevallen) {
    assert.equal(wisselTeken(voor), na, voor);
    assert.equal(wisselTeken(na), voor, `terug van ${na}`);
  }
  // Nog een controle op een andere manier: bij één getal of product is de uitkomst het tegengestelde.
  for (const som of ['5', '7,5', '2π', '3(4+1)', '3²', '2^3π', '2^3(4)', '√16', '5tan(31)'])
    assert.equal(rekenUit(wisselTeken(som)), -rekenUit(som), som);
});

test('een getal achter x² komt niet in de exponent', () => {
  assert.equal(rekenUit('3²5'), 45);
  assert.equal(rekenUit('3²²'), 81);
});
