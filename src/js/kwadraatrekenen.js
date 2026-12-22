// Rekenen met kwadraten als tekst, voor de onderwerpen van hoofdstuk 6 van havo/vwo 1: Kwadraten en
// wortels, Kwadratische formules en Parabolen tekenen en aflezen. Een ontleder die een opgave narekent,
// de valkuilen bij getallenvelden, en kwadratische formules als tekst met de invulling zoals in het boek.
// Zonder DOM, want de tests draaien dit in Node.
import { near, d } from './math.js';

// Rekent een opgave als tekst voor T na, zoals '-(3 - 8)^2', '({1 1/2})^2', '4 + 3√25' of
// '√[{2 1/4}]'. Een eigen ontleder voor de controle v: die kwadrateert met Math.pow en neemt de wortel
// met Math.sqrt, en rekent dus anders dan de generatoren, die de getallen kiezen en daar het kwadraat
// van maken. De min van een negatief getal hoort niet bij het kwadraat: -3^2 is −9. Een getal vlak voor
// een wortel is keer. Klopt de tekst niet, dan geeft hij NaN.
function reken(s) {
  const ts = String(s).match(/\{[^{}]*\}|\d+(?:,\d+)?|\^\d+|√|[-+*:()[\]]/g) || [];
  let i = 0;
  const getal = (t) => {
    if (t[0] === '{') {
      const m = t.slice(1, -1).match(/^(?:(\d+) )?(\d+)\/(\d+)$/);
      return m ? (m[1] ? Number(m[1]) : 0) + Number(m[2]) / Number(m[3]) : NaN;
    }
    return /^\d/.test(t) ? Number(t.replace(',', '.')) : NaN;
  };
  const basis = () => {
    const t = ts[i++];
    if (t === '(' || t === '[') {
      const x = som();
      return ts[i++] === (t === '(' ? ')' : ']') ? x : NaN;
    }
    if (t === '√') {
      const x = basis();
      return x >= 0 ? Math.sqrt(x) : NaN;
    }
    return t === undefined ? NaN : getal(t);
  };
  const macht = (x = basis()) =>
    /^\^/.test(ts[i] ?? '') ? macht(Math.pow(x, Number(ts[i++].slice(1)))) : x;
  const naast = (x = macht()) => (ts[i] === '√' ? naast(x * macht()) : x);
  const unair = () => {
    if (ts[i] !== '-') return naast();
    i++;
    return -unair();
  };
  const product = (x = unair()) =>
    ts[i] === '*' || ts[i] === ':' ? product(ts[i++] === '*' ? x * unair() : x / unair()) : x;
  const som = (x = product()) =>
    ts[i] === '+' || ts[i] === '-' ? som(ts[i++] === '+' ? x + product() : x - product()) : x;
  const x = som();
  return i === ts.length ? x : NaN;
}
// Elke regel van een uitwerking, zoals '7 - 3^2 =' of '7 - 9 = -2', heeft dezelfde uitkomst als de
// opgave: elk deel tussen twee keer = ook.
const regelsKloppen = (rijen, r) =>
  rijen.every((rij) =>
    rij
      .replace(/ =$/, '')
      .split(' = ')
      .every((deel) => near(reken(deel), r, 1e-9)),
  );

// De valkuilen bij getallenvelden. Elke fout is { id, w: [[veld, fout getal], ...], m }, en kan ook een
// foute keuze in een keuzelijst hebben (kies: [veld, keuze]). Een fout getal dat het goede antwoord van
// dat veld is, of al bij een eerdere fout hoort, valt weg: zo valt het goede antwoord nooit in een
// valkuil, en heeft elk fout getal één melding.
function valkuilen(goed, lijst) {
  const gezien = goed.map((g) => [g]);
  const uit = [];
  for (const { id, w = [], kies, m } of lijst) {
    const fout = w.filter(
      ([i, x]) =>
        Number.isFinite(x) && !gezien[i].some((g) => typeof g === 'number' && near(g, x, 1e-9)),
    );
    for (const [i, x] of fout) gezien[i].push(x);
    if (!fout.length && !kies) continue;
    uit.push({
      id,
      f: (v) =>
        (!!kies && v[kies[0]] === kies[1]) ||
        fout.some(([i, x]) => Number.isFinite(v[i]) && near(v[i], x, 1e-9)),
      m,
    });
  }
  return uit;
}

// ---------------------------------------------------------------------------------------------------
// Kwadratische formules. Een formule is { a, p, c } voor y = a(x − p)² + c, met a niet 0. Zo staan
// alle vormen uit het boek erin: y = x² + c, y = ax², y = ax² + c, y = −x² + c en y = (x − p)².

const waarde = ({ a, p, c }, x) => Number((a * (x - p) ** 2 + c).toFixed(6));
// Een getal in het kwadraat, met haakjes als het negatief is: 3^2 of (-3)^2.
const kw = (x) => (x < 0 ? `(${d(x)})^2` : `${d(x)}^2`);
// Wat voor het kwadraat staat: niets, een min of een getal met een maalpunt.
const voor = (a, keer = ' * ') => (a === 1 ? '' : a === -1 ? '-' : `${d(a)}${keer}`);
const plusC = (c) => (c ? ` ${c < 0 ? '-' : '+'} ${d(Math.abs(c))}` : '');
// Het rechterlid van de formule als tekst voor T, zoals 2x^2 - 5, -x^2 + 4 of (x - 3)^2.
function rechts({ a, p, c }, xn = 'x') {
  const k = p ? `(${xn} ${p > 0 ? '-' : '+'} ${d(Math.abs(p))})^2` : `${xn}^2`;
  return `${voor(a, '')}${k}${plusC(c)}`;
}
const formule = (f, xn = 'x', yn = 'y') => `${yn} = ${rechts(f, xn)}`;
// De invulling zoals in het boek, elke stap achter een =: 2 * (-3)^2 + 1 = 2 * 9 + 1 = 18 + 1 = 19.
function invulDelen({ a, p, c }, x) {
  const u = Number((x - p).toFixed(6)),
    s = Number((u * u).toFixed(6)),
    cs = plusC(c),
    delen = [];
  if (p) delen.push(`${voor(a)}(${d(x)} ${p > 0 ? '-' : '+'} ${d(Math.abs(p))})^2${cs}`);
  delen.push(`${voor(a)}${kw(u)}${cs}`);
  // Een kwadraat van 0 is 0, ook met een min of een getal ervoor: geen −0.
  delen.push(s ? `${voor(a)}${d(s)}${cs}` : `0${cs}`);
  if (c && a !== 1 && a !== -1) delen.push(`${d(Number((a * s).toFixed(6)))}${cs}`);
  delen.push(d(waarde({ a, p, c }, x)));
  return delen.filter((t, i) => t !== delen[i - 1]);
}
const invul = (f, x, xn = 'x', yn = 'y') =>
  `${xn} = ${d(x)} geeft ${yn} = ${invulDelen(f, x).join(' = ')}`;
// Vult x in de tekst van de formule in en rekent dat met reken na. Voor de controle v: zo klopt een
// antwoord met de formule zoals die in de vraag staat.
const narekenen = (f, x, xn = 'x') =>
  reken(
    rechts(f, xn)
      .replace(new RegExp(`(\\d)(${xn}|\\()`, 'g'), '$1*$2')
      .replace(new RegExp(xn, 'g'), `(${d(x)})`),
  );

// Een melding is gewone tekst, met ², · en een echt minteken.
const gewoon = (s) => String(s).replace(/\^2/g, '²').replace(/\*/g, '·').replace(/-/g, '−');
const M_NEG =
  'Een negatief getal in het kwadraat is positief: (−4)² = −4 · −4 = 16. Zet een negatief getal tussen haakjes als je het invult.';
const M_GETAL =
  'Het kwadraat hoort niet bij het getal ervoor. Bij 3x² reken je eerst x² uit, en dat doe je daarna keer 3.';
const M_MIN =
  'De min hoort niet bij het kwadraat: bij x = 4 is −x² = −(4 · 4) = −16. Reken eerst het kwadraat uit, en zet de min er daarna voor.';
const M_HAAKJES =
  'Reken eerst uit wat tussen de haakjes staat, en kwadrateer daarna de uitkomst. Bij x = 1 is (x − 5)² = (−4)² = 16.';
const M_KEER_TWEE = 'Een kwadraat is een getal keer zichzelf: 5² = 5 · 5 = 25, en niet 5 · 2 = 10.';

// De bekende fouten bij het invullen van x in de formule f, voor veld i, met het getal dat je dan
// krijgt. Voor valkuilen.
function foutenY({ a, p, c }, x, i = 0) {
  const u = x - p,
    L = [];
  if (u < 0) L.push({ id: 'negatief-kwadraat-negatief', w: [[i, -a * u * u + c]], m: M_NEG });
  if (a < 0) L.push({ id: 'min-in-kwadraat', w: [[i, -a * u * u + c]], m: M_MIN });
  if (a !== 1 && a !== -1)
    L.push({ id: 'getal-mee-gekwadrateerd', w: [[i, (a * u) ** 2 + c]], m: M_GETAL });
  if (p)
    L.push(
      {
        id: 'kwadraat-van-verschil-uitgesplitst',
        w: [[i, a * (x * x - p * p) + c]],
        m: M_HAAKJES,
      },
      { id: 'alleen-x-gekwadrateerd', w: [[i, a * (x * x - p) + c]], m: M_HAAKJES },
    );
  if (u) L.push({ id: 'kwadraat-keer-twee', w: [[i, a * 2 * u + c]], m: M_KEER_TWEE });
  return L;
}
// Dezelfde fout in meer velden is één valkuil, met alle foute getallen erin.
function samen(lijst) {
  const per = {};
  for (const f of lijst) {
    if (!per[f.id]) per[f.id] = { ...f, w: [] };
    per[f.id].w.push(...f.w);
  }
  return Object.values(per);
}
// Terugrekenen van y = Y tot het kwadraat, als regels voor T: 2x^2 - 5 = 45, dan
// 2x^2 = 45 + 5 = 50, dan x^2 = 50 : 2 = 25. Bij (x - 3)^2 = 16 is dat alleen de eerste regel. Geeft
// ook wat in het kwadraat staat (S).
function terugRegels({ a, p, c }, Y, xn = 'x') {
  const kwT = p ? `(${xn} ${p > 0 ? '-' : '+'} ${d(Math.abs(p))})^2` : `${xn}^2`,
    aT = a === 1 ? '' : a === -1 ? '-' : d(a),
    rijen = [`${rechts({ a, p, c }, xn)} = ${d(Y)}`],
    R = Number((Y - c).toFixed(6)),
    S = Number((R / a).toFixed(6));
  if (c) rijen.push(`${aT}${kwT} = ${d(Y)} ${c > 0 ? '-' : '+'} ${d(Math.abs(c))} = ${d(R)}`);
  if (a === -1) rijen.push(`${kwT} = ${d(S)}`);
  else if (a !== 1) rijen.push(`${kwT} = ${d(R)} : ${d(a)} = ${d(S)}`);
  return { rijen, S };
}

export {
  reken,
  regelsKloppen,
  valkuilen,
  waarde,
  kw,
  rechts,
  formule,
  invulDelen,
  invul,
  narekenen,
  gewoon,
  foutenY,
  samen,
  terugRegels,
};
