// Het nakijken van tussenstappen bij een vergelijking (#393). Bij een vraag waarin de leerling zelf een
// vergelijking herleidt of oplost, schrijft hij in het tabblad Stappen van de Rekenhulp een vergelijking per regel,
// zoals x^2 - 6x + 5 = 0, (x - 1)(x - 5) = 0 en x = 1 of x = 5. Dat telt niet mee voor goed of fout. Is het antwoord
// fout, dan zegt de site in welke regel het misging: de eerste regel die aantoonbaar andere oplossingen heeft dan de
// vergelijking uit de vraag. Een regel die de site niet zeker kan beoordelen, zoals D = 25, a = 1, een regel met een
// ongelijkheid of tekst die hij niet kan lezen, rekent hij nooit fout.
//
// Het vak zelf, Zo lees ik het en Neem over staan in stappen.js, want die horen bij elke vraag (#32). Dit bestand
// laadt alleen met de onderwerpen die tussenstappen nakijken, want die importeren TS. Het vult STAPPEN in math.js in,
// dat het nakijken in main.js en de proeftoets gebruiken. Geen DOM: de tests draaien het in Node.
import { STAPPEN } from './math.js';
import { OF, derdemachtswortel, regelHTML, regels, vreemd } from './stappen.js';
import { leesUitdrukking as lees } from './uitdrukking.js';

// De delen van een regel om na te kijken. Een ± maakt van een deel twee delen, zoals bij x = (6 ± √16)/2.
// Twee keer ± in één deel kan de site niet lezen.
function delen(regel) {
  const uit = [];
  for (const d of regel.replace(/≈/g, '=').split(OF)) {
    const i = d.indexOf('±');
    if (i < 0) uit.push(d);
    else if (d.includes('±', i + 1)) return null;
    else uit.push(`${d.slice(0, i)}+${d.slice(i + 1)}`, `${d.slice(0, i)}-${d.slice(i + 1)}`);
  }
  return uit;
}
// Eén kant als veelterm in de onbekende, met gewone getallen: c[k] hoort bij x^k. Null als de kant niet te
// lezen is, er een andere letter in staat of de onbekende in een noemer.
function veelterm(s, x) {
  const r = lees(s);
  return r && coefficienten(r, x);
}
function coefficienten(r, x) {
  const getal = (t) => (t.c.n / t.c.d) * Math.sqrt(t.r);
  const c = [];
  for (const t of r.w.t.values()) {
    if (Object.keys(t.m).some((l) => l !== x)) return null;
    const e = t.m[x] || 0;
    c[e] = (c[e] || 0) + getal(t);
  }
  let n = 0;
  for (const t of r.w.n.values()) {
    if (Object.keys(t.m).length) return null;
    n += getal(t);
  }
  return n ? Array.from(c, (v) => (v || 0) / n) : null;
}

// Eén kant als veelterm bij een vraag met x³ (#104): daar mag ook een derdemachtswortel van een getal staan, zoals in
// x = ∛-10.
function veeltermDerde(s, x) {
  const w = derdemachtswortel(s);
  if (!w) return veelterm(s, x);
  const c = coefficienten(w.binnen, x);
  return c && [Math.cbrt(c[0] || 0) * (w.min ? -1 : 1)];
}

// De oplossingen van c[0] + c[1]x + c[2]x² = 0, van klein naar groot, en met derde ook van c[0] + c[3]x³ = 0. Null
// als de site dat niet zeker weet: bij een andere derde graad of een hogere, of als er geen onbekende meer in staat,
// zoals bij 0 = 0 of bij een ingevulde x.
function oplossingen(c, derde = false) {
  const schaal = Math.max(0, ...c.map(Math.abs));
  if (!schaal) return null;
  const k = c.map((v) => (Math.abs(v) < 1e-12 * schaal ? 0 : v));
  while (k.length && !k[k.length - 1]) k.pop();
  if (derde && k.length === 4 && !k[1] && !k[2]) return [Math.cbrt(-k[0] / k[3])];
  if (k.length < 2 || k.length > 3) return null;
  const [p, q, r = 0] = k;
  if (!r) return [-p / q];
  const D = q * q - 4 * r * p,
    marge = 1e-9 * (q * q + Math.abs(4 * r * p));
  if (D < -marge) return [];
  if (D <= marge) return [-q / (2 * r)];
  const w = Math.sqrt(D);
  return [(-q - w) / (2 * r), (-q + w) / (2 * r)].sort((u, v) => u - v);
}

// Twee oplossingen zijn gelijk als ze op afrondfouten na hetzelfde zijn. Dichtbij is een oplossing die de
// leerling heeft afgerond, zoals 0,56 bij (−3 + √17)/2: die is niet aantoonbaar fout.
const gelijk = (u, t) => Math.abs(u - t) <= 1e-6 * Math.max(1, Math.abs(t));
const dichtbij = (u, t) => Math.abs(u - t) <= 0.05 + 0.01 * Math.abs(t);
// Bij een regel met x³ vergelijkt de site de derde machten: derdemachtswortels liggen dicht bij elkaar, dus anders valt
// een fout als 5x³ = -46 in plaats van 5x³ = -50 niet op. Hetzelfde geldt bij x = ∛(-46/5). Een afgerond
// rechterlid, zoals x³ = 3,33 of x = ∛3,33, mag wel.
const dichtbijDerde = (u, t) => dichtbij(u ** 3, t ** 3);
// De oplossingen van een regel (lr) tegen die van de vergelijking uit de vraag (vr): 'goed' als ze gelijk
// zijn, 'fout' als de regel een oplossing heeft die niet bij de vraag hoort, of geen oplossing terwijl de
// vraag die wel heeft. Anders null: mist de regel alleen oplossingen, zoals x = 1 als losse regel, dan kan
// dat een deel van het antwoord zijn.
function tegen(lr, vr, bij) {
  if (
    lr.every((u) => vr.some((t) => gelijk(u, t))) &&
    vr.every((t) => lr.some((u) => gelijk(u, t)))
  )
    return 'goed';
  if (!lr.length) return 'fout';
  return lr.some((u) => !vr.some((t) => bij(u, t))) ? 'fout' : null;
}

// Een noemer zonder haakjes, zoals in (-5 ± √49)/2·2. De site leest dat van links naar rechts, maar de
// leerling kan /(2·2) bedoelen, zoals onder een breukstreep in de abc-formule.
const GETAL = String.raw`(\(\s*[-−–‒]?\s*\d+(?:[.,]\d+)?\s*\)|[-−–‒]?\s*\d+(?:[.,]\d+)?)`;
const NOEMER = new RegExp(String.raw`/\s*${GETAL}\s*[·*×∙⋅]\s*${GETAL}`, 'g');

// Het oordeel over één regel: 'goed', 'fout' of null als de site het niet zeker weet. doel is wat TS
// maakt. Een regel die je op twee manieren kunt lezen, is alleen fout als hij in beide lezingen fout is.
function oordeel(regel, doel) {
  const uit = lezing(regel, doel);
  if (uit !== 'fout') return uit;
  const ander = regel.replace(NOEMER, '/($1*$2)');
  return ander !== regel && lezing(ander, doel) !== 'fout' ? null : 'fout';
}

// Het oordeel over een regel zoals de site hem leest. Past de regel bij een van de vergelijkingen uit de
// vraag, dan is hij goed; fout alleen als hij bij geen enkele past. Heeft de vraag meer vergelijkingen, dan
// is een regel die oplossingen uit verschillende ervan verzamelt ook niet fout, zoals de x-coördinaten van
// meer punten.
function lezing(regel, doel) {
  const { x, derde } = doel,
    kant = derde ? veeltermDerde : veelterm;
  if (/[<>≤≥]/.test(regel)) return null;
  const lijst = delen(regel);
  if (!lijst) return null;
  const lr = [];
  let bij = dichtbijDerde;
  for (const d of lijst) {
    const kanten = d.split('=');
    if (kanten.length !== 2 || vreemd(d, x)) return null;
    const [L, R] = kanten.map((k) => kant(k, x));
    if (!L || !R) return null;
    const o = oplossingen(
      Array.from({ length: Math.max(L.length, R.length) }, (_, i) => (L[i] || 0) - (R[i] || 0)),
      derde,
    );
    if (!o) return null;
    // Zonder x³ staat er een oplossing als getal, misschien afgerond. Een ∛ is exact, dus dan niet.
    if (!derde || ((L[3] || 0) === (R[3] || 0) && !kanten.some(derdemachtswortel))) bij = dichtbij;
    lr.push(...o);
  }
  const vr = doel.vgl.map((v) => oplossingen([...v].reverse(), derde) ?? []),
    uit = vr.map((v) => tegen(lr, v, bij));
  if (uit.includes('goed')) return 'goed';
  if (!uit.every((u) => u === 'fout')) return null;
  const samen = vr.flat();
  return vr.length > 1 && lr.length && lr.every((u) => samen.some((t) => bij(u, t)))
    ? null
    : 'fout';
}

// Waar het misging, voor de feedback bij een fout antwoord, of '' als er geen regel aantoonbaar fout is. De
// tussenstappen staan in de waarden van de vraag na die van de velden (zie readVals in ui/question-form.js).
// Alleen voor een fout antwoord: bij een goed antwoord klaagt de site niet over de tussenstappen.
function misgegaan(q, vals = []) {
  const doel = q?.tussenstappen;
  if (!doel || !q.fields) return '';
  const lijst = regels(vals[q.fields.length]),
    k = lijst.findIndex((r) => oordeel(r, doel) === 'fout');
  if (k < 0) return '';
  return `In je tussenstappen ging het mis in regel ${k + 1}: ${regelHTML(lijst[k], doel.x, doel.derde)}. Die vergelijking heeft andere oplossingen dan de vergelijking uit de vraag. `;
}

// Voor een generator: de gegevens voor het vak, in de vraag als tussenstappen. vgl zijn de vergelijkingen uit
// de vraag als [a, b, c] voor ax² + bx + c = 0, dus links min rechts; a mag 0 zijn bij een lineaire
// vergelijking. Bij ax³ + d = 0 is het [a, 0, 0, d] (#104); een derdegraadsvergelijking met ook x² of x kan niet. Dan
// staat derde in de gegevens, en leest de site ook een derdemachtswortel. Heeft de vraag meer vergelijkingen, zoals f(x) = 0 en f(x) = g(x), geef ze dan allemaal: een
// regel is pas fout als hij bij geen ervan past. x is de onbekende. Alleen gegevens, zodat een bewaarde
// proeftoets het nog heeft.
function TS(vgl, x = 'x') {
  if (!/^[a-z]$/.test(x)) throw new Error(`Geen letter voor de onbekende: ${x}`);
  for (const v of vgl)
    if (
      !(v.length === 3 || (v.length === 4 && v[0] && !v[1] && !v[2])) ||
      !v.some((c) => c) ||
      !v.every(Number.isFinite)
    )
      throw new Error(`Geen vergelijking: ${JSON.stringify(v)}`);
  const derde = vgl.some((v) => v.length === 4);
  return { vgl: vgl.map((v) => [...v]), x, ...(derde ? { derde } : {}) };
}

STAPPEN.melding = misgegaan;

export { TS, oordeel as stapOordeel, misgegaan as stappenMelding };
