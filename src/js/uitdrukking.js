// Een uitdrukking die de leerling zelf typt (#304), zoals 12a^3b^6, 2a/(3c), 6√3 of (3y + 4x)/(xy):
// lezen, vergelijken met het goede antwoord, nakijken of hij herleid is, en de valkuilen. Dit bestand
// laadt alleen met de onderwerpen die zo'n veld hebben, zodat het eerste bezoek niet groter wordt. Het
// vult UITDRUKKING uit math.js in, dat checkField in answers.js en het formulier gebruiken, net als
// BEREKENING bij een berekening. Geen DOM: de tests draaien het in Node.
//
// Een generator maakt het veld met UF en zet de vraag in metUitdrukking, zie de skill vraag-toevoegen.
import { checkField } from './answers.js';
import { gcd, near, UITDRUKKING } from './math.js';
import { esc, wortel } from './typeset.js';

// ---------------------------------------------------------------------------------------------------
// Rekenen, exact. Een getal is een breuk { n, d } met d > 0. Wordt een getal te groot om precies te
// rekenen, of deelt de leerling door 0, dan is de uitdrukking niet te lezen.
const KAPOT = new Error('uitdrukking');
// Niet te lezen omdat de exponent niet mag, zoals bij a^x of a^(1/2) (#326).
const EXPONENT_KAPOT = new Error('exponent');
const veilig = (x) => {
  if (!Number.isSafeInteger(x)) throw KAPOT;
  return x;
};
const R = (n, d = 1) => {
  veilig(n);
  veilig(d);
  if (!d) throw KAPOT;
  if (d < 0) [n, d] = [-n, -d];
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
};
const rPlus = (a, b) => R(a.n * b.d + b.n * a.d, a.d * b.d);
const rKeer = (a, b) => R(a.n * b.n, a.d * b.d);
const EEN = R(1);

// Haalt het grootste kwadraat uit n: n = k² · r, met r zonder kwadraat erin. √n = k√r. Alleen voor
// een getal dat de leerling onder het wortelteken zet, dus niet te groot.
function kwadraatEruit(n) {
  if (n > 1e9) throw KAPOT;
  let k = 1,
    r = n;
  for (let f = 2; f * f <= r; f++)
    while (r % (f * f) === 0) {
      r /= f * f;
      k *= f;
    }
  return { k, r };
}

// Een term is een getal (c) keer letters met een exponent (m, zoals { a: 3, b: 6 }) keer de wortel van
// een getal zonder kwadraat erin (r; 1 als er geen wortel is). Twee termen met dezelfde letters,
// exponenten en wortel zijn gelijksoortig: ze hebben dezelfde sleutel. Een veelterm is een Map van
// sleutel naar term. Omdat de wortels van verschillende getallen zonder kwadraat niet in elkaar over
// te zetten zijn, zijn twee veeltermen alleen gelijk als ze dezelfde termen hebben.
const sleutel = (m, r) =>
  `${Object.keys(m)
    .sort()
    .map((l) => l + m[l])
    .join('')}√${r}`;
function voegToe(p, t) {
  if (!t.c.n) return;
  const k = sleutel(t.m, t.r),
    oud = p.get(k);
  if (!oud) p.set(k, t);
  else {
    const c = rPlus(oud.c, t.c);
    if (c.n) p.set(k, { ...oud, c });
    else p.delete(k);
  }
  if (p.size > 300) throw KAPOT;
}
const veelterm = (...termen) => {
  const p = new Map();
  termen.forEach((t) => voegToe(p, t));
  return p;
};
const tegengesteld = (t) => ({ ...t, c: R(-t.c.n, t.c.d) });
function pPlus(a, b, teken = 1) {
  const p = new Map(a);
  for (const t of b.values()) voegToe(p, teken < 0 ? tegengesteld(t) : t);
  return p;
}
// Twee wortels zonder kwadraat erin: √p · √q = g√((p/g)(q/g)) met g de ggd, en daar zit weer geen
// kwadraat in.
const wortelKeer = (p, q) => {
  const g = gcd(p, q);
  return { k: g, r: veilig((p / g) * (q / g)) };
};
function tKeer(s, t) {
  const m = { ...s.m };
  for (const l in t.m) m[l] = (m[l] || 0) + t.m[l];
  const { k, r } = wortelKeer(s.r, t.r);
  return { c: rKeer(rKeer(s.c, t.c), R(k)), m, r };
}
function pKeer(a, b) {
  const p = new Map();
  for (const s of a.values()) for (const t of b.values()) voegToe(p, tKeer(s, t));
  return p;
}

// Een waarde is een breuk van twee veeltermen: teller t en noemer n. Zo kan ook 2a/(3c) of
// (3y + 4x)/(xy). De breuk wordt nooit vereenvoudigd; gelijk vergelijkt kruiselings.
const W = (t, n = veelterm({ c: EEN, m: {}, r: 1 })) => ({ t, n });
const wPlus = (a, b, teken = 1) =>
  W(pPlus(pKeer(a.t, b.n), pKeer(b.t, a.n), teken), pKeer(a.n, b.n));
const wKeer = (a, b) => W(pKeer(a.t, b.t), pKeer(a.n, b.n));
function wDeel(a, b) {
  if (!b.t.size) throw KAPOT;
  return W(pKeer(a.t, b.n), pKeer(a.n, b.t));
}
function wMacht(a, e) {
  if (!e && !a.t.size) throw KAPOT;
  let x = W(veelterm({ c: EEN, m: {}, r: 1 }));
  for (let i = 0; i < e; i++) x = wKeer(x, a);
  return x;
}
// Het getal van een waarde zonder letters en wortels, of null.
function getalVan(w) {
  const los = (p) => {
    if (!p.size) return R(0);
    const [t] = p.values();
    return p.size === 1 && t.r === 1 && !Object.keys(t.m).length ? t.c : null;
  };
  const t = los(w.t),
    n = los(w.n);
  return t && n ? rKeer(t, R(n.d, n.n)) : null;
}
// De wortel van een getal: √(p/q) = √(pq)/q. Onder de wortel mag alleen een getal van 0 of meer staan.
function wWortel(a) {
  const q = getalVan(a);
  if (!q || q.n < 0) throw KAPOT;
  if (!q.n) return W(veelterm());
  const { k, r } = kwadraatEruit(veilig(q.n * q.d));
  return W(veelterm({ c: R(k, q.d), m: {}, r }));
}
const gelijk = (a, b) => !pPlus(pKeer(a.t, b.n), pKeer(b.t, a.n), -1).size;
// De hoogste graad van een veelterm: het grootste aantal letters in een term, met de exponenten.
const graad = (p) =>
  Math.max(0, ...[...p.values()].map((t) => Object.values(t.m).reduce((s, e) => s + e, 0)));

// ---------------------------------------------------------------------------------------------------
// Lezen. Eerst gaat wat de leerling typte naar één schrijfwijze: hoofdletters worden kleine letters,
// wortel en sqrt worden √ (zonder Rekenhulp kun je √ vaak niet typen), − en – worden -, ·, × en * worden
// *, ÷ wordt :, ² en ³ worden ^2 en ^3, en ½ wordt 1/2 (en 2½ wordt 2 1/2).
const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const BREUKEN = {
  '½': '1/2',
  '⅓': '1/3',
  '⅔': '2/3',
  '¼': '1/4',
  '¾': '3/4',
  '⅕': '1/5',
  '⅖': '2/5',
  '⅗': '3/5',
  '⅘': '4/5',
  '⅙': '1/6',
  '⅚': '5/6',
  '⅛': '1/8',
  '⅜': '3/8',
  '⅝': '5/8',
  '⅞': '7/8',
};
const normaal = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/(?:wortel|sqrt) ?/g, '√')
    .replace(/[−–‒]/g, '-')
    .replace(/[·×∙⋅]/g, '*')
    .replace(/÷/g, ':')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `^${[...m].map((c) => SUPER.indexOf(c)).join('')}`)
    .replace(/(\d?)([½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])/g, (m, d, b) => `${d ? `${d} ` : ''}${BREUKEN[b]}`)
    .replace(/\s+/g, ' ')
    .trim();

// De tekens: getallen, letters a tot en met z, rekentekens, haakjes, ^ en √. Bij elk teken staat of er
// een spatie voor stond. Daarna worden twee soorten getallen één getal:
// - een breuk van twee hele getallen zonder spatie rond de streep, zoals 2/3 in 2/3a of 7/3x. Dat is
//   één getal, zodat 7/3x hetzelfde is als 7/3 · x. Na ^ en √ niet: x^2/3 is x²/3 en √2/3 is √2/3.
//   En ook niet voor ^: 2/3^2 is 2/9.
// - een gemengd getal: een heel getal, een spatie en zo'n breuk, zoals 2 1/3.
function tekens(s) {
  const re = /( ?)(\d+(?:[.,]\d+)?|[a-z]|[-+*/:()^√])/y,
    ruw = [];
  let m;
  while (re.lastIndex < s.length) {
    if (!(m = re.exec(s))) return null;
    ruw.push({ w: m[2], sp: !!m[1] });
  }
  const heel = (t) => !!t && /^\d+$/.test(t.w);
  const breukBij = (j) =>
    heel(ruw[j]) &&
    ruw[j + 1]?.w === '/' &&
    !ruw[j + 1].sp &&
    heel(ruw[j + 2]) &&
    !ruw[j + 2].sp &&
    ruw[j + 3]?.w !== '^';
  const uit = [];
  for (let i = 0; i < ruw.length; i++) {
    const t = ruw[i],
      voor = uit[uit.length - 1],
      mag = !voor || (voor.w !== '^' && voor.w !== '√');
    if (mag && heel(t) && ruw[i + 1]?.sp && breukBij(i + 1)) {
      const [h, a, b] = [+t.w, +ruw[i + 1].w, +ruw[i + 3].w];
      if (!b) return null;
      uit.push({ k: 'getal', vorm: 'gemengd', h, a, b, q: R(h * b + a, b) });
      i += 3;
    } else if (mag && breukBij(i)) {
      const [a, b] = [+t.w, +ruw[i + 2].w];
      if (!b) return null;
      uit.push({ k: 'getal', vorm: 'breuk', a, b, q: R(a, b) });
      i += 2;
    } else if (/^\d/.test(t.w)) {
      const [voorK, na = ''] = t.w.split(/[.,]/);
      uit.push({
        k: 'getal',
        vorm: na ? 'komma' : 'heel',
        tekst: na ? `${voorK},${na}` : t.w,
        q: R(veilig(+(voorK + na)), 10 ** na.length),
      });
    } else uit.push({ k: /[a-z]/.test(t.w) ? 'letter' : 'teken', w: t.w });
  }
  return uit;
}

// Leest de tekens met de gewone voorrang: haakjes, dan machten, dan keer en delen, dan plus en min.
// Letters, haakjes en wortels achter elkaar zijn keer, zoals in 12a^3b^6 of 2(x + 3). Een getal mag
// alleen vooraan zo'n rij staan: a2 is niet te lezen. Wat achter / of : staat, is zo'n rij, dus 2a/3c is
// 2a/(3c). Een min vooraan, na een rekenteken of na ( hoort bij wat erachter staat: -x^2 is −(x²).
// Achter √ staat een getal, een letter of iets tussen haakjes; achter ^ een heel getal tot en met 40, of
// een berekening met getallen tussen haakjes die zo'n getal oplevert.
// De boom heeft knopen { k: 'getal' }, { k: 'letter', w }, { k: 'wortel', a }, { k: 'macht', a, e, eb },
// { k: 'haakjes', a }, { k: 'min', a } en { k: '*' | '/' | '+' | '-', a, b }. Bij * staat in x of
// het maalteken er stond, en bij / in op of het / of : was.
const metLetter = (n) =>
  n.k === 'letter' ||
  !!n.el ||
  ['a', 'b', 'eb'].some((d) => typeof n[d] === 'object' && metLetter(n[d]));
// Met exponent, zoals 't', mag achter ^ ook een letter staan, zoals in 40 · 1,5^t (#104). Dan staat die letter in el, en
// is er geen e. Elke letter is te lezen, zodat een valkuil kan zeggen dat het de verkeerde is.
function boom(ts, exponent) {
  let i = 0;
  const is = (w) => ts[i]?.k === 'teken' && ts[i].w === w;
  const neem = (w) => {
    if (!is(w)) throw KAPOT;
    i++;
  };
  function basis() {
    const t = ts[i];
    if (!t) throw KAPOT;
    if (t.k === 'getal' || t.k === 'letter') {
      i++;
      return t;
    }
    if (is('(')) {
      i++;
      const a = som();
      neem(')');
      return { k: 'haakjes', a };
    }
    if (is('√')) {
      i++;
      return { k: 'wortel', a: basis() };
    }
    throw KAPOT;
  }
  function macht() {
    const a = basis();
    if (!is('^')) return a;
    i++;
    if (exponent) {
      const h = is('(') ? 1 : 0,
        l = ts[i + h];
      if (l?.k === 'letter' && (!h || ts[i + 2]?.w === ')')) {
        i += 1 + 2 * h;
        if (is('^')) throw EXPONENT_KAPOT;
        return { k: 'macht', a, el: l.w };
      }
    }
    // Tussen haakjes mag ook een berekening met alleen getallen staan, zoals a^(4 + 3) of a^(4 · 3),
    // als tussenstap bij machten herleiden (#326). Die moet een heel getal tot en met 40 opleveren. In
    // eb staat de berekening zelf, zodat de wiskundezetting en de schermlezer hem laten zien.
    // Is de exponent zelf het probleem, zoals bij a^x, a^41 of a^(1/2), dan stopt het lezen met
    // EXPONENT_KAPOT, zodat de melding zegt wat na ^ mag. Een haakje dat niet dicht is, blijft KAPOT.
    if (is('(') && !(ts[i + 1]?.vorm === 'heel' && ts[i + 2]?.w === ')')) {
      i++;
      const eb = som();
      neem(')');
      if (metLetter(eb) || is('^')) throw EXPONENT_KAPOT;
      let q;
      try {
        q = getalVan(waarde(eb));
      } catch (e) {
        if (e !== KAPOT) throw e;
      }
      if (!q || q.d !== 1 || q.n < 0 || q.n > 40) throw EXPONENT_KAPOT;
      return { k: 'macht', a, e: q.n, eb };
    }
    const haak = is('(');
    if (haak) i++;
    const e = ts[i++];
    if (!e) throw KAPOT;
    if (e.k !== 'getal' || e.vorm !== 'heel' || +e.tekst > 40) throw EXPONENT_KAPOT;
    if (haak) neem(')');
    if (is('^')) throw EXPONENT_KAPOT;
    return { k: 'macht', a, e: +e.tekst };
  }
  const factorHier = () =>
    ts[i] && (ts[i].k === 'getal' || ts[i].k === 'letter' || is('(') || is('√'));
  function rij() {
    let x = macht();
    while (factorHier()) {
      if (ts[i].k === 'getal') throw KAPOT;
      x = { k: '*', a: x, b: macht(), x: false };
    }
    return x;
  }
  function eenTerm() {
    if (is('-')) {
      i++;
      return { k: 'min', a: eenTerm() };
    }
    if (is('+')) {
      i++;
      return eenTerm();
    }
    return rij();
  }
  function product() {
    let x = eenTerm();
    while (is('*') || is('/') || is(':')) {
      const op = ts[i++].w;
      const y = eenTerm();
      x = op === '*' ? { k: '*', a: x, b: y, x: true } : { k: '/', a: x, b: y, op };
    }
    return x;
  }
  function som() {
    let x = product();
    while (is('+') || is('-')) {
      const op = ts[i++].w;
      x = { k: op, a: x, b: product() };
    }
    return x;
  }
  const x = som();
  if (i < ts.length) throw KAPOT;
  return x;
}

// De waarde van een boom. Met waarden, zoals { a: 2 }, staat er voor elke letter dat getal.
function waarde(n, waarden) {
  if (waarden) {
    const w = (x) => waarde(x, waarden);
    if (n.k === 'letter') {
      if (!(n.w in waarden)) throw new Error(`Geen getal voor de letter ${n.w}`);
      return W(veelterm({ c: R(waarden[n.w]), m: {}, r: 1 }));
    }
    if (n.k === 'wortel') return wWortel(w(n.a));
    if (n.k === 'macht') return wMacht(w(n.a), n.e);
    if (n.k === 'haakjes') return w(n.a);
    if (n.k === 'min') return wKeer(W(veelterm({ c: R(-1), m: {}, r: 1 })), w(n.a));
    if (n.k === '*') return wKeer(w(n.a), w(n.b));
    if (n.k === '/') return wDeel(w(n.a), w(n.b));
    if (n.k === '+' || n.k === '-') return wPlus(w(n.a), w(n.b), n.k === '-' ? -1 : 1);
  }
  switch (n.k) {
    case 'getal':
      return W(veelterm({ c: n.q, m: {}, r: 1 }));
    case 'letter':
      return W(veelterm({ c: EEN, m: { [n.w]: 1 }, r: 1 }));
    case 'wortel':
      return wWortel(waarde(n.a));
    case 'macht':
      return wMacht(waarde(n.a), n.e);
    case 'haakjes':
      return waarde(n.a);
    case 'min':
      return wKeer(W(veelterm({ c: R(-1), m: {}, r: 1 })), waarde(n.a));
    case '*':
      return wKeer(waarde(n.a), waarde(n.b));
    case '/':
      return wDeel(waarde(n.a), waarde(n.b));
    default:
      return wPlus(waarde(n.a), waarde(n.b), n.k === '-' ? -1 : 1);
  }
}

// Leest wat de leerling typte. Geeft { boom, w } met de boom en de waarde, of null als het niet te lezen
// is. Wat al eens gelezen is, staat in een geheugen, want de valkuilen lezen hetzelfde antwoord vaak.
const geheugen = new Map();
// Wat niet te lezen was omdat de exponent niet mag (EXPONENT_KAPOT), voor waaromOnleesbaar (#326).
const exponentFout = new Set();
// Met exponent, zoals 't', mag die letter achter ^ staan (zie boom). Zo'n uitdrukking heeft geen waarde w: daar kijkt
// groeiDelen naar de boom. Een getal mag dan ook duizendtallen met een spatie hebben, zoals 2 500.
const DUIZEND = /\d+[.,]\d+|\d{4,}|\d{1,3}(?: \d{3})+(?!\d)/g;
// De sleutel in het geheugen. Met exponent staat er een regeleinde in, en dat levert normaal nooit op: zo botst hij
// niet met wat een leerling zonder die optie typt, zoals t^6 naast 6 met de letter t.
const sleutelVan = (raw, exponent) => (exponent ? `${exponent}\n` : '') + normaal(raw);
function lees(raw, exponent) {
  let s = normaal(raw);
  const plek = sleutelVan(raw, exponent);
  if (geheugen.has(plek)) return geheugen.get(plek);
  if (exponent) s = s.replace(DUIZEND, (m) => m.replace(/ /g, ''));
  if (geheugen.size > 500) {
    geheugen.clear();
    exponentFout.clear();
  }
  let r = null;
  try {
    const ts = s && tekens(s);
    if (ts && ts.length) {
      const b = boom(ts, exponent);
      r = exponent ? { boom: b } : { boom: b, w: waarde(b) };
    }
  } catch (e) {
    // Bij heel diepe haakjes loopt de stack vol: ook dan is het niet te lezen.
    if (e === EXPONENT_KAPOT) exponentFout.add(plek);
    else if (e !== KAPOT && !(e instanceof RangeError)) throw e;
  }
  geheugen.set(plek, r);
  return r;
}

// Stappen (#319). De leerling mag tussenstappen schrijven, elk op een eigen regel of met = ertussen,
// zoals '3(a + 2) = 3a + 6'. Een = aan het begin of eind van een regel mag ook. De laatste stap is het
// antwoord: alleen die moet herleid zijn.
// Een regel mag ook beginnen met de letter links van =, zoals y = 2x + 3 (#336). Die letter is geen stap,
// als er nog iets achter komt: 'a =' alleen blijft de uitdrukking a.
const LINKS = /^[ \t]*([a-z])[ \t]*=(?=\s*\S)/gim;
// De stappen, elk met de letter waarmee zijn regel begint (naam), zoals a bij 'a = 8g + 5'. Regels met
// verschillende letters rekenen elk iets anders uit, zoals de vakken van een letterpiramide. Dan hoort een
// regel zonder letter alleen bij de regel erboven als hij met = begint of die regel op = eindigt, en anders
// staat hij los. Stappen met dezelfde groep horen bij elkaar: alleen die zijn aan elkaar gelijk.
function delen(raw) {
  let naam = '';
  let begin = null; // de regel waarvan nog geen stap is gezien: hoort die met = bij de regel erboven?
  let open = false; // eindigde de vorige regel op =?
  const lijst = String(raw ?? '')
    .replace(LINKS, '§$1§')
    .split('\n')
    .flatMap((regel) => {
      begin = { is: open || /^\s*=/.test(regel) };
      if (regel.trim()) open = /=\s*$/.test(regel);
      return regel.split('=').flatMap((stuk) => {
        naam = stuk.match(/§([a-z])§/i)?.[1] ?? naam;
        const s = stuk.replace(/§[a-z]§/gi, '').trim();
        if (!s) return [];
        const d = { s, naam, nieuw: !!begin && !begin.is };
        naam = '';
        begin = null;
        return [d];
      });
    });
  const letters = new Set(lijst.map((d) => d.naam.toLowerCase()).filter(Boolean));
  let groep = 0,
    van = '';
  return lijst.map((d, i) => {
    const eigen = d.naam.toLowerCase();
    const los = letters.size > 1 && !eigen && d.nieuw && i > 0;
    if (letters.size > 1 && (los || (eigen && eigen !== van && i > 0))) groep++;
    if (eigen) van = eigen;
    else if (los) van = '';
    return { s: d.s, naam: d.naam, van, los, groep };
  });
}
const stappen = (raw) => delen(raw).map((d) => d.s);
const antwoordVan = (raw) => stappen(raw).pop() ?? '';
// Heeft het veld een letter links van = (de optie links), dan is een andere letter vóór het antwoord
// fout. Regels erboven, zoals a = 2, tellen niet: alleen de laatste regel, of 'y =' met het antwoord eronder.
const andereLetter = (f, raw) => {
  const links = f.uitdrukking?.links,
    topvorm = f.uitdrukking?.topvorm;
  const functie =
    topvorm && String(raw ?? '').match(/^[ \t]*([a-z])[ \t]*\([ \t]*x[ \t]*\)[ \t]*=/im)?.[1];
  if (functie && functie.toLowerCase() !== topvorm[0]) return true;
  const letter =
    links && String(raw ?? '').match(/^[ \t]*([a-z])[ \t]*=\s*[^\n]*\s*(?![^])/im)?.[1];
  return !!letter && letter.toLowerCase() !== links.toLowerCase();
};
// Het nummer (vanaf 0) van de eerste stap die niet gelijk is aan het goede antwoord, en dus ook niet aan
// de opgave. Null bij één stap, of als elke stap gelijk is. Een stap die niet te lezen is, telt als fout.
function eersteFouteStap(f, raw) {
  const lijst = stappen(raw),
    v = lees(f.a);
  // Bij een formule (links) zijn eerdere regels geen herleidstappen, zoals a = 1 of y = 3x + b.
  if (f.uitdrukking?.links || f.uitdrukking?.product || lijst.length < 2 || !v) return null;
  // Alleen de stappen die bij het antwoord horen: wat onder een andere letter staat, rekent iets anders uit.
  const d = delen(raw),
    groep = d[d.length - 1].groep;
  if (d.filter((x) => x.groep === groep).length < 2) return null;
  const k = lijst.findIndex((s, i) => {
    if (d[i].groep !== groep) return false;
    const r = lees(s);
    try {
      return !r || !gelijk(r.w, v.w);
    } catch (e) {
      if (e !== KAPOT) throw e;
      return false;
    }
  });
  return k < 0 ? null : k;
}

// ---------------------------------------------------------------------------------------------------
// Herleid. Een antwoord dat gelijk is aan het goede antwoord, is ook goed als het herleid is zoals in
// het boek. Elke reden waarom het nog niet herleid is, is de id van een valkuil, met een melding.
const NIET_HERLEID = {
  'nog-haakjes': 'Er staan nog haakjes. Werk ze weg.',
  'plus-en-min': 'Schrijf + − als −, en − − als +.',
  'min-niet-vooraan': 'Zet de min vooraan in de term.',
  'term-nul': 'Laat een term die 0 is weg.',
  'getallen-niet-samen': 'Neem in elke term de getallen samen tot één getal.',
  'getal-niet-vooraan': 'Zet in elke term het getal vooraan.',
  'letters-niet-samen': 'Neem in elke term dezelfde letters samen tot één macht.',
  'macht-niet-uitgerekend': 'Reken de macht nog uit.',
  'wortels-niet-samen': 'Neem de wortels samen tot één wortel.',
  'wortel-niet-uitgerekend': 'Reken de wortel nog uit.',
  'onder-wortel-niet-uitgerekend': 'Reken eerst uit wat onder het wortelteken staat.',
  'breuk-onder-wortel': 'Er mag geen breuk onder het wortelteken.',
  'wortel-factor-te-klein': 'Er kan nog een groter getal voor het wortelteken.',
  deelteken: 'Schrijf delen als een breuk, met /.',
  'breuk-in-breuk': 'Er staat nog een breuk in een breuk. Maak er één breuk van.',
  'breuk-en-termen': 'Maak er één breuk van, of schrijf de breuk als losse termen.',
  'min-in-noemer': 'Zet de min vóór de breuk, niet in de noemer.',
  'breuk-niet-vereenvoudigd': 'De breuk kan nog eenvoudiger.',
  'gelijksoortige-termen': 'Neem de gelijksoortige termen samen.',
  'niet-een-breuk': 'Schrijf je antwoord als één breuk.',
  'letter-in-breuk': 'Haal de letter uit de breuk, zoals x/8 = ⅛x.',
  'wortel-in-breuk': 'Zet de breuk vóór de wortel, zoals √2/6 = ⅙√2.',
  'wortel-in-noemer': 'Werk de wortel uit de noemer weg.',
  maalpunt: 'Laat de maalpunten weg, zoals 3 · a = 3a.',
  'een-voor-letter': 'Een 1 voor een letter schrijf je niet op: 1a = a.',
};

// De termen van een som, met het teken ervoor (null bij de eerste), en de factoren van een product.
const termen = (n) =>
  n.k === '+' || n.k === '-' ? [...termen(n.a), { n: n.b, op: n.k }] : [{ n }];
const factoren = (n) => (n.k === '*' ? [...factoren(n.a), ...factoren(n.b)] : [n]);
const breukGetal = (n) => n.k === 'getal' && (n.vorm === 'breuk' || n.vorm === 'gemengd');
const heeftBreuk = (n) =>
  n.k === '/' || breukGetal(n) || ['a', 'b'].some((d) => n[d] && heeftBreuk(n[d]));
// Wat om een teller of noemer mag staan: haakjes en een min.
function kaal(n) {
  let min = false;
  if (n.k === 'min') [min, n] = [true, n.a];
  if (n.k === 'haakjes') n = n.a;
  if (n.k === 'min') [min, n] = [!min, n.a];
  return { n, min };
}

// Of een getal in een term herleid is: een breuk vereenvoudigd en zonder helen erin, en een gemengd
// getal met helen en een echte breuk erachter. Een onechte breuk mag, zoals 7/3x.
function getalFout(g) {
  if (g.vorm === 'breuk') return g.a % g.b === 0 || gcd(g.a, g.b) > 1;
  if (g.vorm === 'gemengd') return !g.h || !g.a || g.a >= g.b || gcd(g.a, g.b) > 1;
  return false;
}
// Wat onder het wortelteken staat: een heel getal zonder kwadraat erin.
function wortelFout(a) {
  const x = a.k === 'haakjes' ? a.a : a,
    q = getalVan(waarde(x));
  if (!q.n || kwadraatEruit(q.n * q.d).r === 1) return 'wortel-niet-uitgerekend';
  if (x.k === 'getal')
    return x.vorm !== 'heel'
      ? 'breuk-onder-wortel'
      : kwadraatEruit(q.n).k > 1
        ? 'wortel-factor-te-klein'
        : null;
  return heeftBreuk(x) ? 'breuk-onder-wortel' : 'onder-wortel-niet-uitgerekend';
}
// Eén term zonder breukstreep, zoals -12a^3b^6 of 2 1/3√5: hoogstens één getal, vooraan, elke letter
// één keer, hoogstens één wortel, en geen haakjes. 1x mag, net als x^1.
function termFout(n, enige) {
  if (n.k === 'min') n = n.a;
  if (n.k === 'min') return 'plus-en-min';
  // De min van -2a · 3 hoort bij de hele term.
  const fs = factoren(n),
    letters = {};
  while (fs[0].k === 'min') fs.splice(0, 1, ...factoren(fs[0].a));
  let getallen = 0,
    wortels = 0;
  for (let j = 0; j < fs.length; j++) {
    const f = fs[j];
    if (f.k === 'haakjes' || (f.k === 'macht' && f.a.k === 'haakjes')) return 'nog-haakjes';
    if (f.k === 'min') return 'min-niet-vooraan';
    if (f.k === '/') return f.op === ':' ? 'deelteken' : 'breuk-in-breuk';
    // Een exponent die nog een berekening is, zoals in a^(4 + 3), is ook niet uitgerekend.
    if (f.k === 'macht' && (f.a.k !== 'letter' || !f.e || f.eb)) return 'macht-niet-uitgerekend';
    const l = f.k === 'macht' ? f.a.w : f.k === 'letter' ? f.w : null;
    if (l) {
      if (letters[l]) return 'letters-niet-samen';
      letters[l] = true;
    } else if (f.k === 'getal') {
      if (getallen++) return 'getallen-niet-samen';
      if (j) return 'getal-niet-vooraan';
      if (!f.q.n && (fs.length > 1 || !enige)) return 'term-nul';
      if (getalFout(f)) return 'breuk-niet-vereenvoudigd';
    } else if (f.k === 'wortel') {
      if (wortels++) return 'wortels-niet-samen';
      const w = wortelFout(f.a);
      if (w) return w;
    }
  }
  return null;
}
// De ene term van een term zonder breukstreep (die is dan al goedgekeurd), als { c, m, r }.
const losseTerm = (n) => {
  const [t] = waarde(n).t.values();
  return t || { c: R(0), m: {}, r: 1 };
};
// De sleutel van een term, ook als het een breuk is zoals 2/x: de exponenten in de noemer tellen
// negatief, en een wortel in de noemer telt als wortel. Zo zijn 1/x en 3/x gelijksoortig.
function termSleutel(n) {
  const { n: k } = kaal(n);
  if (k.k !== '/') {
    const t = losseTerm(n);
    return sleutel(t.m, t.r);
  }
  const t = losseTerm(kaal(k.a).n),
    o = losseTerm(kaal(k.b).n),
    m = { ...t.m };
  for (const l in o.m) m[l] = (m[l] || 0) - o.m[l];
  for (const l in m) if (!m[l]) delete m[l];
  return sleutel(m, wortelKeer(t.r, o.r).r);
}
// Met de optie kort (#437) is een term pas herleid zonder maalpunt en zonder 1 voor de letter: 3a en a,
// en niet 3 · a, a · b of 1a. Zo schrijf je het in havo/vwo 1.
const maalpunt = (n) =>
  n.k === 'min' ? maalpunt(n.a) : n.k === '*' && (n.x || maalpunt(n.a) || maalpunt(n.b));
function kortFout(n) {
  if (maalpunt(n)) return 'maalpunt';
  const fs = factoren(n.k === 'min' ? n.a : n);
  return fs.length > 1 && fs[0].k === 'getal' && fs[0].q.n === 1 && fs[0].q.d === 1
    ? 'een-voor-letter'
    : null;
}
// Een som van termen, zoals in een teller: elke term goed, geen + − en geen gelijksoortige termen.
function somFout(lijst, opties, binnen) {
  const gezien = new Set();
  for (const { n, op } of lijst) {
    if (op && n.k === 'min') return 'plus-en-min';
    // Een breuk mag als term, ook met een min ervoor, maar niet tussen haakjes.
    const k = n.k === 'min' ? n.a : n;
    const f =
      k.k === '/' && !binnen
        ? breukFout(k, lijst.length === 1, opties)
        : termFout(n, lijst.length === 1) || (opties.kort ? kortFout(n) : null);
    if (f) return f;
    const s = termSleutel(n);
    if (gezien.has(s)) return 'gelijksoortige-termen';
    gezien.add(s);
  }
  return null;
}
// Een breuk, zoals 2a/(3c) of (3y + 4x)/(xy). Haakjes en een min om de teller of noemer mogen. Teller en
// noemer zijn een som van termen zonder breuk. Ze hebben geen getal of letter die je uit allebei kunt
// halen. Staat de breuk naast andere termen, dan zijn teller en noemer elk één term.
function breukFout(b, heel, opties) {
  if (b.op === ':') return 'deelteken';
  const t = kaal(b.a),
    o = kaal(b.b);
  if (o.min) return 'min-in-noemer';
  if (heeftBreuk(t.n) || heeftBreuk(o.n)) return 'breuk-in-breuk';
  const tt = termen(t.n),
    ot = termen(o.n);
  if (!heel && (tt.length > 1 || ot.length > 1)) return 'breuk-en-termen';
  const f = somFout(tt, opties, true) || somFout(ot, opties, true);
  if (f) return f;
  const tl = tt.map((x) => losseTerm(x.n)),
    ol = ot.map((x) => losseTerm(x.n)),
    alle = [...tl, ...ol];
  // Een kommagetal in een breuk kan nog eenvoudiger, net als een getal of letter die overal in zit.
  if (alle.some((x) => x.c.d !== 1)) return 'breuk-niet-vereenvoudigd';
  if (alle.reduce((g, x) => gcd(g, x.c.n), 0) > 1) return 'breuk-niet-vereenvoudigd';
  if (Object.keys(tl[0].m).some((l) => alle.every((x) => x.m[l])))
    return 'breuk-niet-vereenvoudigd';
  const getalNoemer = ol.length === 1 && !Object.keys(ol[0].m).length && ol[0].r === 1;
  if (getalNoemer && ol[0].c.n === 1) return 'breuk-niet-vereenvoudigd';
  if (tl.length === 1 && ol.length === 1 && tl[0].r > 1 && ol[0].r > 1) return 'wortels-niet-samen';
  if (opties.wortelUitNoemer && ol.some((x) => x.r > 1)) return 'wortel-in-noemer';
  if (opties.breuk === 'ervoor' && getalNoemer) {
    if (tl.some((x) => Object.keys(x.m).length)) return 'letter-in-breuk';
    if (tl.some((x) => x.r > 1)) return 'wortel-in-breuk';
  }
  return null;
}
// Waarom een antwoord nog niet herleid is, of null als het herleid is. verwacht is het goede antwoord
// (gelezen). Is het antwoord één breuk met een noemer van een hogere graad dan die van het goede
// antwoord, dan kun je teller en noemer nog door iets met een letter delen, zoals bij (x² − 1)/(x − 1).
function herleidFout(r, opties = {}, verwacht = null) {
  const lijst = termen(r.boom);
  const f = somFout(lijst, opties, false);
  if (f) return f;
  if (opties.breuk === 'een' && lijst.length > 1 && lijst.some(({ n }) => heeftBreuk(n)))
    return 'niet-een-breuk';
  if (
    verwacht &&
    lijst.length === 1 &&
    kaal(lijst[0].n).n.k === '/' &&
    graad(r.w.n) > graad(verwacht.w.n)
  )
    return 'breuk-niet-vereenvoudigd';
  return null;
}

// ---------------------------------------------------------------------------------------------------
// Ontbonden (#337). Met de optie product is het antwoord een product van twee factoren, zoals
// (x + 2)(x − 9) of x(2x − 7): elke factor is de letter zelf of iets van de eerste graad tussen haakjes,
// met hele getallen. Geeft de reden waarom het dat niet is, of null.
const NIET_ONTBONDEN = {
  'geen-product': 'Dit is nog geen product. Schrijf het als factoren met haakjes.',
  'andere-factoren':
    'Het is wel een product, maar zo is het niet ontbonden. Zet geen los getal voor de haakjes en houd hele getallen tussen de haakjes.',
};
function ontbondenFout(r) {
  const fs = factoren(kaal(r.boom).n);
  if (fs.length < 2) return 'geen-product';
  if (fs.length > 2) return 'andere-factoren';
  for (const f of fs) {
    const { n } = kaal(f);
    if (n.k === 'letter') continue;
    if ((f.k === 'min' ? f.a : f).k !== 'haakjes') return 'andere-factoren';
    const fout = somFout(termen(n), {}, true);
    if (fout) return fout;
    const { t } = waarde(n);
    if (graad(t) !== 1 || [...t.values()].some((x) => x.c.d !== 1 || x.r !== 1))
      return 'andere-factoren';
  }
  return null;
}
// De getallen p en q van een antwoord als (x + p)(x + q) met deze letter, of null. Voor een valkuil.
function factorGetallen(raw, letter) {
  const r = lees(antwoordVan(raw));
  if (!r || r.boom.k === 'min' || NIET_ONTBONDEN[ontbondenFout(r)]) return null;
  const uit = factoren(kaal(r.boom).n).map((f) => {
    const termenIn = [...waarde(f).t.values()],
      met = termenIn.filter((t) => Object.keys(t.m).length),
      los = termenIn.find((t) => !Object.keys(t.m).length);
    const past =
      met.length === 1 &&
      Object.keys(met[0].m).join() === letter &&
      met[0].m[letter] === 1 &&
      Math.abs(met[0].c.n) === 1 &&
      met[0].c.d === 1 &&
      met[0].r === 1;
    return past ? { s: met[0].c.n, n: los ? los.c.n / los.c.d : 0 } : null;
  });
  // (−x − 2)(−x − 3) is hetzelfde als (x + 2)(x + 3).
  if (uit.length !== 2 || uit.some((x) => !x) || uit[0].s !== uit[1].s) return null;
  return uit.map((x) => x.s * x.n);
}

// ---------------------------------------------------------------------------------------------------
// Topvorm (#339). Met de optie topvorm is het antwoord een formule als a(x − p)² + q, zoals 2(x + 3)^2 - 5:
// één kwadraat met a als getal ervoor, x vooraan tussen de haakjes, en hoogstens één getal erachter. Met
// p = 0 staat er x^2 zonder haakjes, en met q = 0 niets achter het kwadraat.
const NIET_TOPVORM = {
  uitgeschreven: 'Schrijf het met één kwadraat, als a(x − p)² + q, net als de formule van f.',
  'geen-kwadraat': 'Schrijf het als een getal keer één kwadraat, zoals 2(x − 1)².',
  'a-niet-vooraan': 'Zet a als getal vóór het kwadraat, zoals 2(x − 1)² of ½(x − 1)².',
  'x-niet-vooraan':
    'Tussen de haakjes hoort eerst x zonder getal ervoor, dan het getal, zoals (x − 4).',
  'haakjes-niet-samen': 'Neem de getallen tussen de haakjes samen tot één getal.',
  'q-niet-samen': 'Neem de getallen achter het kwadraat samen tot één getal.',
};
const bevatLetter = (n) =>
  n.k === 'letter' || ['a', 'b'].some((d) => !!n[d]?.k && bevatLetter(n[d]));
// De delen van een topvorm: { fout } met de reden waarom het dat niet is, of { p, q } van a(x − p)² + q.
function topvormDelen(r) {
  const lijst = termen(r.boom.k === 'haakjes' ? r.boom.a : r.boom);
  if (lijst.some(({ n, op }) => op && n.k === 'min')) return { fout: 'plus-en-min' };
  const met = lijst.filter(({ n }) => bevatLetter(n)),
    los = lijst.filter(({ n }) => !bevatLetter(n));
  if (met.length !== 1) return { fout: 'uitgeschreven' };
  if (los.length > 1) return { fout: 'q-niet-samen' };
  let q = 0;
  if (los.length) {
    const { n, op } = los[0],
      k = n.k === 'min' ? n.a : n,
      fout = k.k === '/' ? breukFout(k, false, {}) : termFout(n, false);
    if (fout) return { fout };
    const g = getalVan(waarde(n));
    if (g) q = ((op === '-' ? -1 : 1) * g.n) / g.d;
  }
  let n = met[0].n;
  // Staat er al een + of − vóór de term, dan mag a niet ook nog een min tussen haakjes hebben.
  const teken = !!met[0].op || n.k === 'min';
  if (n.k === 'min') n = n.a;
  if (n.k === 'min') return { fout: 'plus-en-min' };
  if (n.k === '/') return { fout: 'a-niet-vooraan' };
  const fs = factoren(n);
  while (fs[0].k === 'min') fs.splice(0, 1, ...factoren(fs[0].a));
  const kwadraat = fs.pop();
  if (fs.length > 1)
    return {
      fout: fs.every((f) => kaal(f).n.k === 'getal') ? 'getallen-niet-samen' : 'geen-kwadraat',
    };
  if (fs.length) {
    const { n: a, min } = kaal(fs[0]);
    if (min && teken) return { fout: 'plus-en-min' };
    if (a.k !== 'getal') return { fout: 'a-niet-vooraan' };
    if (getalFout(a)) return { fout: 'breuk-niet-vereenvoudigd' };
  }
  if (kwadraat.k !== 'macht' || kwadraat.e !== 2 || kwadraat.eb)
    return { fout: kwadraat.k === 'getal' ? 'a-niet-vooraan' : 'geen-kwadraat' };
  const g = kwadraat.a;
  if (g.k === 'letter') return { p: 0, q };
  if (g.k !== 'haakjes') return { fout: 'geen-kwadraat' };
  const binnen = termen(g.a);
  if (binnen.length === 1 && binnen[0].n.k === 'letter') return { p: 0, q };
  if (binnen.length !== 2) return { fout: 'haakjes-niet-samen' };
  const [x, t] = binnen;
  if (x.n.k !== 'letter') return { fout: 'x-niet-vooraan' };
  if (t.n.k === 'min') return { fout: 'plus-en-min' };
  if (t.n.k !== 'getal') return { fout: 'haakjes-niet-samen' };
  if (!t.n.q.n) return { fout: 'term-nul' };
  if (getalFout(t.n)) return { fout: 'breuk-niet-vereenvoudigd' };
  return { p: ((t.op === '+' ? -1 : 1) * t.n.q.n) / t.n.q.d, q };
}
// p en q van een antwoord als a(x − p)² + q, of null. Voor een valkuil.
function topGetallen(raw) {
  const r = lees(antwoordVan(raw));
  if (!r) return null;
  const d = topvormDelen(r);
  return d.fout ? null : d;
}

// ---------------------------------------------------------------------------------------------------
// Exponentiële groei (#104). Met de optie exponent, zoals 't', is het antwoord een formule als b · g^t, zoals
// 40 · 1,5^t of 1,5^t · 40, met b en g elk als één getal. Een half als groeifactor mag ook als (1/2)^t.
const NIET_GROEI = {
  'niet-in-de-exponent':
    'De tijd t staat in je formule niet als exponent. Je vermenigvuldigt steeds opnieuw met de groeifactor, dus die krijgt de exponent t.',
  'andere-exponent': 'De exponent is de tijd, en daarvoor gebruik je hier de letter t.',
  deelstreep:
    'Schrijf de formule zonder deelstreep, als b · g^t. Is de groeifactor een breuk, zet die dan tussen haakjes, zoals (2/3)^t.',
  'begin-ook-tot-de-macht':
    'Alleen de groeifactor heeft de exponent t, de beginhoeveelheid niet. Laat de haakjes weg.',
  'een-getal-ontbreekt':
    'Er staat maar één getal in je formule. Je hebt er twee nodig: de beginhoeveelheid, en de groeifactor met de exponent t.',
  'getallen-niet-uitgerekend':
    'Reken de beginhoeveelheid en de groeifactor eerst uit, zodat het allebei één getal is.',
  'andere-vorm':
    'De formule heeft de vorm b · g^t: de beginhoeveelheid keer de groeifactor met de exponent t.',
};
const takken = (n) => ['a', 'b'].map((d) => n[d]).filter(Boolean);
const elLetters = (n) => [...(n.el ? [n.el] : []), ...takken(n).flatMap(elLetters)];
const elOnderStreep = (n) =>
  (n.k === '/' && elLetters(n).length > 0) || takken(n).some(elOnderStreep);
// De delen van zo'n formule: { fout } met de reden waarom hij niet als b · g^t is geschreven, of { b, g, breuk }, met
// breuk true als een breuk nog niet vereenvoudigd is.
function groeiDelen(r, exponent) {
  const letters = elLetters(r.boom);
  if (!letters.length) return { fout: 'niet-in-de-exponent' };
  if (letters.some((l) => l !== exponent)) return { fout: 'andere-exponent' };
  if (elOnderStreep(r.boom)) return { fout: 'deelstreep' };
  // Haakjes om de macht veranderen niets, zoals in 40 · (1,5^t).
  const zonder = (f) => (f.k === 'haakjes' && (f.a.k === 'min' ? f.a.a : f.a).el ? f.a : f),
    fs = factoren(r.boom.k === 'haakjes' ? r.boom.a : r.boom).map(zonder),
    // Een min voor de macht, zoals in 40 · -12^t, hoort hier bij de groeifactor: die is dan fout, en -12 is te herkennen.
    machten = fs.filter((f) => (f.k === 'min' ? f.a : f).el),
    rest = fs.filter((f) => !machten.includes(f));
  if (machten.length !== 1 || rest.some((f) => metLetter(f))) return { fout: 'andere-vorm' };
  const min = machten[0].k === 'min',
    grond = kaal((min ? machten[0].a : machten[0]).a);
  if (metLetter(grond.n)) return { fout: 'andere-vorm' };
  if (!rest.length)
    return { fout: grond.n.k === '*' ? 'begin-ook-tot-de-macht' : 'een-getal-ontbreekt' };
  const begin = kaal(rest[0]);
  if (rest.length > 1 || begin.n.k !== 'getal' || grond.n.k !== 'getal')
    return { fout: 'getallen-niet-uitgerekend' };
  const getal = ({ n, min }) => ((min ? -1 : 1) * n.q.n) / n.q.d;
  return {
    b: getal(begin),
    g: (min ? -1 : 1) * getal(grond),
    breuk: getalFout(begin.n) || getalFout(grond.n),
  };
}
const zelfdeGroei = (r, v, exponent) => {
  const [x, y] = [groeiDelen(r, exponent), groeiDelen(v, exponent)];
  return !x.fout && near(x.b, y.b, 1e-9) && near(x.g, y.g, 1e-9);
};
// De delen van wat de leerling typte, of null als het niet te lezen is. Voor een valkuil.
function groeiGetallen(raw, exponent = 't') {
  const r = lees(antwoordVan(raw), exponent);
  return r && groeiDelen(r, exponent);
}

// ---------------------------------------------------------------------------------------------------
// Nakijken. Een veld met een uitdrukking heeft het goede antwoord als tekst in a, zoals '12a^3b^6', en
// de opties in uitdrukking (zie UF). Geeft { gelijk, fout, goed }: gelijk als de waarde klopt, fout met
// de reden als het niet herleid is, en goed als het allebei klopt.
function oordeel(f, raw) {
  const { exponent } = f.uitdrukking,
    r = lees(antwoordVan(raw), exponent),
    v = lees(f.a, exponent);
  if (
    !r ||
    !v ||
    andereLetter(f, raw) ||
    !(exponent ? zelfdeGroei(r, v, exponent) : gelijk(r.w, v.w))
  )
    return { gelijk: false, fout: null, goed: false };
  let fout = null;
  try {
    fout = vormFout(r, f.uitdrukking, v);
  } catch (e) {
    // Een getal dat te groot is om na te gaan: dan telt het als herleid.
    if (e !== KAPOT) throw e;
  }
  return { gelijk: true, fout, goed: !fout };
}
const uitdrukkingKlopt = (f, raw) => oordeel(f, raw).goed;
// Waarom een gelijk antwoord toch niet de gevraagde vorm heeft, of null.
const vormFout = (r, opties, verwacht) =>
  opties.product
    ? ontbondenFout(r)
    : opties.topvorm
      ? (topvormDelen(r).fout ?? null)
      : opties.exponent
        ? groeiFout(groeiDelen(r, opties.exponent))
        : herleidFout(r, opties, verwacht);
const groeiFout = (d) => d.fout ?? (d.breuk ? 'breuk-niet-vereenvoudigd' : null);

// De valkuilen voor een antwoord dat klopt maar niet herleid is, een per reden. Ze vallen alleen als elk
// veld goed is of gelijk maar niet herleid, net als bij de vorm van een breuk (vormTraps in answers.js).
function herleidValkuilen(fields) {
  if (!fields.some((f) => f.uitdrukking)) return [];
  const bepaal = (raw) => {
    let eerste = null;
    for (let i = 0; i < fields.length; i++) {
      const f = fields[i];
      if (!f.uitdrukking) {
        if (!checkField(f, raw[i] ?? '')) return null;
        continue;
      }
      const o = oordeel(f, raw[i] ?? '');
      if (!o.gelijk) return null;
      eerste = eerste || o.fout;
    }
    return eerste;
  };
  // Alle valkuilen kijken naar hetzelfde antwoord, dus de reden wordt één keer bepaald.
  let vorig = null,
    vorigeReden = null;
  const reden = (raw = []) => {
    const k = JSON.stringify(raw);
    if (k !== vorig) [vorig, vorigeReden] = [k, bepaal(raw)];
    return vorigeReden;
  };
  const herleid = Object.keys(NIET_HERLEID).map((id) => [
    id,
    `Je antwoord klopt, maar het is nog niet helemaal herleid. ${NIET_HERLEID[id]}`,
  ]);
  const ontbonden = fields.some((f) => f.uitdrukking?.product)
    ? Object.entries(NIET_ONTBONDEN)
    : [];
  const topvorm = fields.some((f) => f.uitdrukking?.topvorm)
    ? Object.entries(NIET_TOPVORM).map(([id, m]) => [
        id,
        `Je antwoord klopt, maar niet in deze vorm. ${m}`,
      ])
    : [];
  return [...ontbonden, ...topvorm, ...herleid].map(([id, m]) => ({
    id,
    f: (v, raw) => reden(raw) === id,
    m,
  }));
}

// Een valkuil met een foute uitdrukking, zoals { id: 'exponenten-keer', als: '12a^2b^5', m: '…' }. Hij
// valt als het antwoord gelijk is aan als (in elke volgorde en schrijfwijze). als mag ook een lijst
// zijn. veld is het nummer van het veld, standaard het eerste veld met een uitdrukking.
function alsValkuil(fields, t) {
  const veld = t.veld ?? fields.findIndex((f) => f.uitdrukking),
    fout = [].concat(t.als).map((a) => {
      const r = lees(a);
      if (!r) throw new Error(`De valkuil ${t.id} is niet te lezen: ${a}`);
      return r;
    });
  return {
    id: t.id,
    m: t.m,
    f: (v, raw = []) => {
      const r = lees(antwoordVan(raw[veld]));
      return !!r && fout.some((x) => gelijk(r.w, x.w));
    },
  };
}

// ---------------------------------------------------------------------------------------------------
// Laten zien. Een uitdrukking als HTML in dezelfde wiskundezetting als T in typeset.js: letters
// cursief, een macht hoog, een breuk met een streep, en een streep boven wat onder het wortelteken
// staat. De haakjes om een teller, een noemer of wat onder de wortel staat, vallen weg, want de streep
// laat al zien wat erbij hoort. Een min vóór de teller staat vóór de breuk, zoals in het boek.
const NMIN = '<span class="nmin">−</span>';
const breukHTML = (t, n) => `<span class="f"><span>${t}</span><span>${n}</span></span>`;
const zonderHaakjes = (n) => (n.k === 'haakjes' ? n.a : n);
function html(n) {
  switch (n.k) {
    case 'getal':
      if (n.vorm === 'breuk') return breukHTML(n.a, n.b);
      if (n.vorm === 'gemengd') return `${n.h}${breukHTML(n.a, n.b)}`;
      return n.tekst;
    case 'letter':
      return `<span class="v">${n.w}</span>`;
    case 'wortel':
      // Het getekende wortelteken uit typeset.js (#325).
      return wortel(html(zonderHaakjes(n.a)));
    case 'macht':
      if (n.el) return `${html(n.a)}<sup><span class="v">${n.el}</span></sup>`;
      return `${html(n.a)}<sup>${n.eb ? `(${html(n.eb)})` : n.e}</sup>`;
    case 'haakjes':
      return `(${html(n.a)})`;
    case 'min':
      return `<span class="negatief">${NMIN}${html(n.a)}</span>`;
    case '*':
      return `${html(n.a)}${n.x ? ' · ' : ''}${html(n.b)}`;
    case '/': {
      if (n.op === ':') return `${html(n.a)} : ${html(n.b)}`;
      const t = kaal(n.a);
      const b = breukHTML(
        html(t.min ? zonderHaakjes(t.n) : zonderHaakjes(n.a)),
        html(zonderHaakjes(n.b)),
      );
      return t.min ? `<span class="negatief">${NMIN}${b}</span>` : b;
    }
    default:
      return `${html(n.a)} ${n.k === '-' ? '−' : '+'} ${html(n.b)}`;
  }
}
// Een uitdrukking als HTML, voor de uitwerking en het goede antwoord. Een rij met =, zoals
// '2a^4 · 6a^3 = 12a^7', zet elk deel apart. Een deel dat geen uitdrukking is, blijft gewone tekst.
const U = (s) =>
  String(s)
    .split('=')
    .map((d) => {
      const r = lees(d);
      return r ? html(r.boom) : esc(d.trim());
    })
    .join(' = ');

// Hoe een schermlezer de uitdrukking voorleest, in woorden, zodat je hoort hoe de site hem leest. Na
// elke breuk staat 'einde breuk', zodat je hoort wat bij de breuk hoort: 1/3x is 'breuk 1 gedeeld door
// 3, einde breuk, x' en 1/(3x) is 'breuk met teller 1 en noemer 3 x, einde breuk'.
const EINDE = ', einde breuk';
const na = (s) => (s.endsWith(EINDE) ? `${s},` : s);
function zeg(n) {
  switch (n.k) {
    case 'getal':
      if (n.vorm === 'breuk') return `breuk ${n.a} gedeeld door ${n.b}${EINDE}`;
      if (n.vorm === 'gemengd') return `${n.h} en breuk ${n.a} gedeeld door ${n.b}${EINDE}`;
      return n.tekst;
    case 'letter':
      return n.w;
    case 'wortel':
      return n.a.k === 'getal' ? `wortel ${zeg(n.a)}` : `wortel van ${zeg(zonderHaakjes(n.a))}`;
    case 'macht':
      if (n.el) return `${zeg(n.a)} tot de macht ${n.el}`;
      if (n.eb) return `${zeg(n.a)} tot de macht ${zeg({ k: 'haakjes', a: n.eb })}`;
      return `${zeg(n.a)} ${n.e === 2 ? 'kwadraat' : `tot de macht ${n.e}`}`;
    case 'haakjes':
      return `haakje openen ${zeg(n.a)} haakje sluiten`;
    case 'min':
      return `min ${zeg(n.a)}`;
    case '*':
      return `${na(zeg(n.a))} ${n.x ? 'keer ' : ''}${zeg(n.b)}`;
    case '/':
      return n.op === ':'
        ? `${zeg(n.a)} gedeeld door ${zeg(n.b)}`
        : `breuk met teller ${na(zeg(zonderHaakjes(n.a)))} en noemer ${zeg(zonderHaakjes(n.b))}${EINDE}`;
    default:
      return `${na(zeg(n.a))} ${n.k === '-' ? 'min' : 'plus'} ${zeg(n.b)}`;
  }
}

// ---------------------------------------------------------------------------------------------------
// Voor een generator.

// Een veld voor een uitdrukking: UF(tekst ervoor, goed antwoord, opties). Het antwoord schrijf je zoals
// een leerling het typt, herleid zoals in het boek: '12a^3b^6', '2a/(3c)', '3 1/3x', '-x^8', '6√3'.
// Opties:
// - letters: de letters voor de Rekenhulp, zoals 'ab'. Standaard de letters in het antwoord.
// - breuk: 'een' als het antwoord één breuk moet zijn, zoals (3x + 2)/6 en niet ½x + ⅓. 'ervoor' als
//   een breuk met een getal als noemer vóór de letter moet, zoals ⅛x en niet x/8.
// - wortelUitNoemer: true als er geen wortel in de noemer mag staan, zoals ⅚√2 en niet 5/(3√2).
// - links: de letter links van =, bij een formule. De leerling mag die erbij typen, maar geen andere.
// - product: true als het antwoord een product van factoren moet zijn (#337), zoals (x + 2)(x − 9). Het
//   veld is dan één regel.
// - topvorm: de naam van de functie, zoals 'g(x)', als het antwoord een formule als a(x − p)² + q moet
//   zijn (#339), zoals 2(x + 3)^2 - 5. Geef ook links, zoals 'y': de leerling mag y = of g(x) = erbij typen.
// - zonderRekenen: true bij een formule waar niets uit te rekenen is (#338). Dan zegt het veld niets over
//   een berekening.
// - kort: true als een term geen maalpunt en geen 1 voor de letter mag hebben (#437): 3ab en a, en niet
//   3a · b of 1a. Voor havo/vwo 1, waar het korter schrijven zelf de stof is.
// - exponent: de letter die als exponent mag, zoals 't', als het antwoord een formule als b · g^t is (#104). Geef ook
//   links, zoals 'N'. Een valkuil met als kan hier niet: gebruik groeiGetallen.
// toon is het goede antwoord als HTML, voor de uitslag van de proeftoets.
function UF(pre, a, opties = {}) {
  const r = lees(a, opties.exponent);
  if (!r) throw new Error(`Het antwoord is niet te lezen: ${a}`);
  const letters = opties.letters ?? [...new Set(normaal(a).match(/[a-z]/g) ?? [])].sort().join('');
  const f = { pre, a, uitdrukking: { ...opties, letters }, toon: html(r.boom) };
  const fout = vormFout(r, f.uitdrukking, r);
  if (fout) throw new Error(`Het antwoord ${a} is niet herleid: ${fout}`);
  return f;
}
// Een getalbreuk met letters erachter, zoals 1/3x, leest de site als ⅓x, zoals in het boek. Bedoelde
// de leerling 1/(3x), dan krijgt hij dat te horen: deze valkuil valt als het antwoord fout is, maar
// klopt als je zo'n breuk leest als 1/(3x). Niet na een ander getal (2 1/3x), ^, √ of /.
const ANDERS = /(^|[-+*:(] ?)(\d+)\/(\d+)((?:[a-z](?:\^\d+)?)+)/g;
function breukVoorLetter(fields) {
  return {
    id: 'breuk-voor-letter',
    m: 'Zo lees ik 1/3x als ⅓ · x. Bedoel je 1/(3x)? Zet dan haakjes om de noemer.',
    f: (v, raw = []) =>
      fields.some((f, i) => {
        if (!f.uitdrukking) return false;
        const s = normaal(antwoordVan(raw[i])),
          t = s.replace(ANDERS, '$1$2/($3$4)'),
          goed = lees(f.a);
        if (t === s || !goed) return false;
        const r = lees(s),
          a = lees(t);
        return !!a && gelijk(a.w, goed.w) && !(r && gelijk(r.w, goed.w));
      }),
  };
}
// Waar het misging, voor de melding bij een fout antwoord met stappen (#319), of '' als dat er niet is.
// Alleen als het antwoord zelf niet klopt: is het gelijk maar niet herleid, dan gaat de melding daarover.
// De stap staat erbij zoals de site hem leest. Dat is veilig als HTML, want html maakt hem uit de boom.
function misgegaan(fields, raw = []) {
  for (let i = 0; i < fields.length; i++) {
    if (!fields[i].uitdrukking) continue;
    const k = eersteFouteStap(fields[i], raw[i]);
    if (k == null || oordeel(fields[i], raw[i]).gelijk) continue;
    const lijst = stappen(raw[i]),
      r = lees(lijst[k]),
      welke =
        k === 0 ? 'de eerste stap' : k === lijst.length - 1 ? 'de laatste stap' : `stap ${k + 1}`;
    return `Het ging mis in ${welke}${r ? `: ${html(r.boom)}` : ''}. `;
  }
  return '';
}
// Een vraag met een uitdrukking, met de valkuilen erbij: die met als, die voor een breuk voor een
// letter, en die voor een antwoord dat niet herleid is. Schreef de leerling stappen, dan zegt elke
// valkuil ook in welke stap het misging (melding, zie findTrap), en valt anders stap-fout.
function metUitdrukking(q) {
  const traps = [
    ...q.fields.flatMap((f, i) =>
      f.uitdrukking?.links
        ? [
            {
              id: 'andere-letter',
              f: (v, raw = []) => andereLetter(f, raw[i]),
              m: f.uitdrukking.topvorm
                ? `Links van = hoort ${f.uitdrukking.topvorm} of ${f.uitdrukking.links}.`
                : `Links van = hoort de letter ${f.uitdrukking.links}.`,
            },
          ]
        : [],
    ),
    ...(q.traps ?? []).map((t) => (t.als == null ? t : alsValkuil(q.fields, t))),
    ...(q.fields.some((f) => f.uitdrukking) ? [breukVoorLetter(q.fields)] : []),
    ...herleidValkuilen(q.fields),
  ];
  if (!q.fields.some((f) => f.uitdrukking)) return { ...q, traps };
  return {
    ...q,
    traps: [
      ...traps.map((t) => ({ ...t, melding: (raw) => misgegaan(q.fields, raw) + t.m })),
      {
        id: 'stap-fout',
        f: (v, raw) => !!misgegaan(q.fields, raw),
        m: 'Kijk die stap nog eens na.',
        melding: (raw) => `${misgegaan(q.fields, raw)}Kijk die stap nog eens na.`,
      },
    ],
  };
}

// Voor de v van een generator: vult voor elke letter een getal in, zoals invullen('2a^3', { a: 2 }) = 16.
// Vul dezelfde getallen in in de opgave en in het antwoord, en vergelijk: zo rekent v anders dan de
// generator. Zonder wortel is het precies, dus vergelijk met ===. Met een wortel is het een benadering.
function invullen(tekst, waarden) {
  const r = lees(tekst);
  if (!r) throw new Error(`Niet te lezen: ${tekst}`);
  const w = waarde(r.boom, waarden),
    getal = (p) => [...p.values()].reduce((s, t) => s + (t.c.n / t.c.d) * Math.sqrt(t.r), 0),
    q = getalVan(w);
  return q ? q.n / q.d : getal(w.t) / getal(w.n);
}

UITDRUKKING.klopt = uitdrukkingKlopt;
// Te lezen als elke stap te lezen is. stappen geeft de stappen, voor wat onder het veld staat. html en zeg
// gaan over één stap; zeg leest de laatste stap voor, want daar typt de leerling.
// exponent is de optie van het veld (zie UF), of leeg.
UITDRUKKING.lees = (raw, exponent) =>
  stappen(raw).length > 0 && stappen(raw).every((s) => !!lees(s, exponent));
UITDRUKKING.stappen = stappen;
UITDRUKKING.delen = delen;
UITDRUKKING.html = (raw, exponent) => {
  const r = lees(raw, exponent);
  return r ? html(r.boom) : '';
};
UITDRUKKING.zeg = (raw, exponent) => {
  const r = lees(antwoordVan(raw), exponent);
  return r ? zeg(r.boom) : '';
};
// De melding als een stap niet te lezen is. Bij meer stappen staat erbij welke.
UITDRUKKING.welkeOnleesbaar = (raw, exponent) => {
  const lijst = stappen(raw),
    k = lijst.findIndex((s) => !lees(s, exponent));
  return lijst.length > 1 && k >= 0 ? `Stap ${k + 1} kan ik niet lezen. ` : '';
};
// Stopt het lezen van de eerste stap die niet te lezen is bij de exponent, zoals bij a^x, a^41 of
// a^(1/2), dan zegt de melding wat na ^ mag (#326), en anders '' (dan geldt onleesbaar). Een formule met de optie
// exponent heeft altijd een eigen melding.
UITDRUKKING.waaromOnleesbaar = (raw, exponent) => {
  if (exponent)
    return stappen(raw).some((x) => exponentFout.has(sleutelVan(x, exponent)))
      ? `Na ^ kan ik hier alleen een letter of een heel getal lezen, zoals 5^${exponent}.`
      : `Deze formule kan ik niet lezen. Typ keer als · of *, en een exponent met ^, zoals 5^${exponent}. Kijk ook of elk haakje dicht is.`;
  const s = stappen(raw).find((x) => !lees(x));
  return s && exponentFout.has(normaal(s))
    ? 'Na ^ kan ik alleen een heel getal lezen, zoals a^7, of een berekening met alleen getallen tussen haakjes, zoals a^(4 + 3).'
    : '';
};
UITDRUKKING.onleesbaar =
  'Deze uitdrukking kan ik niet lezen. Kijk of elk haakje dicht is. Een macht typ je als a^3, een wortel als √5 en een breuk als 2a/(3c).';

export {
  UF,
  U,
  invullen,
  antwoordVan,
  metUitdrukking,
  factorGetallen,
  topGetallen,
  NIET_TOPVORM,
  groeiGetallen,
  NIET_GROEI,
  ontbondenFout,
  NIET_ONTBONDEN,
  lees as leesUitdrukking,
  html as uitdrukkingHTML,
  zeg as uitdrukkingZeg,
  gelijk as uitdrukkingGelijk,
  oordeel as uitdrukkingOordeel,
  stappen as uitdrukkingStappen,
  NIET_HERLEID,
};
