// Termen met letters, voor Producten en gelijke termen en Optellen en aftrekken met letters (#437). Een
// term is { c, m }: een getal c, ook een kommagetal, en de letters m als tekst op alfabet. Een letter die
// twee keer staat is een kwadraat: 'aab' is a²b. Een uitdrukking is een lijst termen. De tekst is zoals
// een leerling hem typt, voor U, UF en invullen in uitdrukking.js. Geen DOM: de tests draaien dit in Node.
import { d, near, pick } from './math.js';
import { T } from './typeset.js';
import { U, invullen } from './uitdrukking.js';

// Letters voor de termen. Geen l, o, i en e: die lijken op 1, 0 of een getal.
const LETTERS = [
  'a',
  'b',
  'c',
  'd',
  'g',
  'h',
  'k',
  'm',
  'n',
  'p',
  'q',
  'r',
  's',
  't',
  'v',
  'w',
  'x',
  'y',
  'z',
];
// Twee verschillende letters, op alfabet.
function tweeLetters() {
  const a = pick(LETTERS),
    b = pick(LETTERS.filter((l) => l !== a));
  return [a, b].sort();
}

// Een kommagetal zonder ruis, zoals 0,6 en niet 0,6000000000000001.
const schoon = (x) => Number(x.toFixed(6)) || 0;
const tm = (c, m = '') => ({ c: schoon(c), m: [...m].sort().join('') });
// De letters als tekst: 'aab' is a^2b.
const lettersTekst = (m) => m.replace(/(.)\1+/g, (s, l) => `${l}^${s.length}`);
// Eén term zonder teken ervoor, zoals 3a, a, 0,5xy of 7. 1a schrijf je als a, en 0a als 0.
function termTekst({ c, m }) {
  if (!m || c === 0) return d(c);
  return `${c === 1 ? '' : c === -1 ? '-' : d(c)}${lettersTekst(m)}`;
}
// Een uitdrukking, zoals -4a + 5b - 2. Zonder termen is het 0.
function tekst(lijst) {
  if (!lijst.length) return '0';
  return lijst
    .map((x, i) => {
      const t = termTekst({ c: Math.abs(x.c), m: x.m });
      return i ? `${x.c < 0 ? '-' : '+'} ${t}` : `${x.c < 0 ? '-' : ''}${t}`;
    })
    .join(' ');
}
// Neemt de gelijksoortige termen samen, in de volgorde waarin elke soort voor het eerst staat, en laat
// een term met 0 weg.
function samen(lijst) {
  const per = new Map();
  for (const x of lijst) per.set(x.m, schoon((per.get(x.m) ?? 0) + x.c));
  return [...per].filter(([, c]) => c !== 0).map(([m, c]) => ({ c, m }));
}
const keer = (...lijst) => lijst.reduce((p, x) => tm(p.c * x.c, p.m + x.m), tm(1));
const min = (lijst) => lijst.map((x) => ({ c: -x.c, m: x.m }));
// Of twee uitdrukkingen gelijk zijn: na samennemen dezelfde termen.
const sleutel = (lijst) =>
  JSON.stringify(samen(lijst).sort((a, b) => (a.m < b.m ? -1 : a.m > b.m ? 1 : 0)));
const zelfde = (a, b) => sleutel(a) === sleutel(b);

// De valkuilen met een foute uitdrukking, als lijsten termen. Een fout antwoord dat gelijk is aan het
// goede antwoord of aan een eerdere valkuil, valt weg: zo is een valkuil nooit het goede antwoord, en
// heeft elk fout antwoord één melding.
function valkuilen(goed, lijst) {
  const gezien = [goed];
  const uit = [];
  for (const { id, als, m } of lijst) {
    const fout = als.filter((a) => {
      if (gezien.some((g) => zelfde(g, a))) return false;
      gezien.push(a);
      return true;
    });
    if (fout.length) uit.push({ id, als: fout.map(tekst), m });
  }
  return uit;
}

// Voor v: vult in twee teksten dezelfde getallen in voor elke letter, op drie manieren, en vergelijkt.
// Zo rekent v met de uitdrukking zelf, en niet met de lijsten termen van de generator.
const WAARDEN = [
  [2, -3, 5, 7],
  [-1, 4, 3, -2],
  [3, 7, -2, 5],
];
const lettersIn = (...teksten) => [...new Set(teksten.join(' ').match(/[a-z]/g) ?? [])].sort();
const vul = (s, ls, i) => invullen(s, Object.fromEntries(ls.map((l, k) => [l, WAARDEN[i][k]])));
function klopt(links, rechts) {
  const ls = lettersIn(links, rechts);
  return WAARDEN.every((_, i) => near(vul(links, ls, i), vul(rechts, ls, i), 1e-9));
}
// De waarde van een tekst bij de getallen van manier i, voor eigen controles.
const waarde = (s, i, ls = lettersIn(s)) => vul(s, ls, i);

// Een regel met tekst en wiskunde: zin('Dus ', W('3a + 4b'), ' kan niet.'). De tekst gaat door T, de
// wiskunde door U, zoals in het veld.
const W = (s) => ({ w: s });
const zin = (...delen) => delen.map((x) => (typeof x === 'string' ? T(x) : U(x.w))).join('');

export {
  LETTERS,
  tweeLetters,
  tm,
  termTekst,
  tekst,
  samen,
  keer,
  min,
  zelfde,
  valkuilen,
  klopt,
  waarde,
  lettersIn,
  W,
  zin,
};
