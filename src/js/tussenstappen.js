// Tussenstappen bij een vergelijking (#393). Bij een vraag waarin de leerling zelf een vergelijking herleidt of
// oplost, staat onder de antwoordvelden een vak voor de tussenstappen, met een vergelijking per regel, zoals
// x^2 - 6x + 5 = 0, (x - 1)(x - 5) = 0 en x = 1 of x = 5. Het vak is niet verplicht en telt niet mee voor goed
// of fout. Is het antwoord fout, dan zegt de site in welke regel het misging: de eerste regel die aantoonbaar
// andere oplossingen heeft dan de vergelijking uit de vraag. Een regel die de site niet zeker kan beoordelen,
// zoals D = 25, a = 1, een regel met een ongelijkheid of tekst die hij niet kan lezen, rekent hij nooit fout.
//
// Dit bestand laadt alleen met de onderwerpen die zo'n vak hebben, want die importeren TS. Het vult STAPPEN in
// math.js in, dat het formulier, het nakijken in main.js en de proeftoets gebruiken. Geen DOM: de tests
// draaien het in Node.
import { STAPPEN } from './math.js';
import { esc } from './typeset.js';
import {
  leesUitdrukking as lees,
  uitdrukkingHTML as html,
  uitdrukkingZeg as zeg,
} from './uitdrukking.js';

// De regels in het vak, zonder lege regels. Anders dan bij een uitdrukking (#319) knipt = een regel niet in
// stappen: elke regel is één vergelijking.
const regels = (raw) =>
  String(raw ?? '')
    .split('\n')
    .map((r) => r.trim())
    .filter(Boolean);

// Een regel bestaat uit delen met of ertussen: x - 1 = 0 of x - 5 = 0, ook met ∨ of v.
const OF = /\s*∨\s*|\s+(?:of|v|V)\s+/;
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
// Of er in een deel een andere letter staat dan de onbekende, zoals D, a of T. Dat kijkt de site niet na.
// Een hoofdletter telt als andere letter, ook X: zo is T = 25 bij de onbekende t geen vergelijking in t.
const vreemd = (d, x) =>
  /[a-z]/i.test(
    d
      .replace(/wortel|sqrt/gi, '')
      .split(x)
      .join(''),
  );

// Eén kant als veelterm in de onbekende, met gewone getallen: c[k] hoort bij x^k. Null als de kant niet te
// lezen is, er een andere letter in staat of de onbekende in een noemer.
function veelterm(s, x) {
  const r = lees(s);
  if (!r) return null;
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

// De oplossingen van c[0] + c[1]x + c[2]x² = 0, van klein naar groot. Null als de site dat niet zeker weet:
// bij een hogere graad, of als er geen onbekende meer in staat, zoals bij 0 = 0 of bij een ingevulde x.
function oplossingen(c) {
  const schaal = Math.max(0, ...c.map(Math.abs));
  if (!schaal) return null;
  const k = c.map((v) => (Math.abs(v) < 1e-12 * schaal ? 0 : v));
  while (k.length && !k[k.length - 1]) k.pop();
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
// De oplossingen van een regel (lr) tegen die van de vergelijking uit de vraag (vr): 'goed' als ze gelijk
// zijn, 'fout' als de regel een oplossing heeft die niet bij de vraag hoort, of geen oplossing terwijl de
// vraag die wel heeft. Anders null: mist de regel alleen oplossingen, zoals x = 1 als losse regel, dan kan
// dat een deel van het antwoord zijn.
function tegen(lr, vr) {
  if (
    lr.every((u) => vr.some((t) => gelijk(u, t))) &&
    vr.every((t) => lr.some((u) => gelijk(u, t)))
  )
    return 'goed';
  if (!lr.length) return 'fout';
  return lr.some((u) => !vr.some((t) => dichtbij(u, t))) ? 'fout' : null;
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
  const x = doel.x;
  if (/[<>≤≥]/.test(regel)) return null;
  const lijst = delen(regel);
  if (!lijst) return null;
  const lr = [];
  for (const d of lijst) {
    const kanten = d.split('=');
    if (kanten.length !== 2 || vreemd(d, x)) return null;
    const [L, R] = kanten.map((k) => veelterm(k, x));
    if (!L || !R) return null;
    const o = oplossingen(
      Array.from({ length: Math.max(L.length, R.length) }, (_, i) => (L[i] || 0) - (R[i] || 0)),
    );
    if (!o) return null;
    lr.push(...o);
  }
  const vr = doel.vgl.map((v) => oplossingen([...v].reverse()) ?? []),
    uit = vr.map((v) => tegen(lr, v));
  if (uit.includes('goed')) return 'goed';
  if (!uit.every((u) => u === 'fout')) return null;
  const samen = vr.flat();
  return vr.length > 1 && lr.length && lr.every((u) => samen.some((t) => dichtbij(u, t)))
    ? null
    : 'fout';
}

// Een regel zoals de site hem leest, in wiskundezetting, met ∨ tussen de delen. Een kant die de site niet
// kan lezen of met een andere letter, blijft gewone tekst. Veilig als HTML: html maakt het uit de boom.
function regelHTML(regel, x) {
  return regel
    .split(OF)
    .map((d) =>
      d
        .split(/(=|≈)/)
        .map((s) => {
          if (s === '=' || s === '≈') return ` ${s} `;
          const r = !vreemd(s, x) && lees(s);
          return r ? html(r.boom) : esc(s.trim()).replace(/-/g, '−');
        })
        .join(''),
    )
    .join(' ∨ ');
}
// Hoe een schermlezer een regel voorleest, zodat je hoort hoe de site hem leest.
function regelZeg(regel, x) {
  return regel
    .split(OF)
    .map((d) =>
      d
        .split(/=|≈/)
        .map((s) => {
          const r = !vreemd(s, x) && lees(s);
          return r ? zeg(r.boom) : s.trim();
        })
        .join(' is '),
    )
    .join(' of ');
}

// Wat onder het vak staat: elke regel zoals de site hem leest. Het zichtbare deel is voor een schermlezer
// verborgen; die hoort de laatste regel in woorden, want daar typt de leerling.
function zien(raw, x = 'x') {
  const lijst = regels(raw);
  if (!lijst.length) return '';
  const rijen = lijst.map((r) => `<span class="uitdr-stap">${regelHTML(r, x)}</span>`).join('');
  return `<span aria-hidden="true"><span class="muted">Zo lees ik het:</span> ${rijen}</span><span class="sr">Zo lees ik regel ${lijst.length}: ${esc(regelZeg(lijst[lijst.length - 1], x))}.</span>`;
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
  return `In je tussenstappen ging het mis in regel ${k + 1}: ${regelHTML(lijst[k], doel.x)}. Die vergelijking heeft andere oplossingen dan de vergelijking uit de vraag. `;
}

// Voor een generator: de gegevens voor het vak, in de vraag als tussenstappen. vgl zijn de vergelijkingen uit
// de vraag als [a, b, c] voor ax² + bx + c = 0, dus links min rechts; a mag 0 zijn bij een lineaire
// vergelijking. Heeft de vraag meer vergelijkingen, zoals f(x) = 0 en f(x) = g(x), geef ze dan allemaal: een
// regel is pas fout als hij bij geen ervan past. x is de onbekende. Alleen gegevens, zodat een bewaarde
// proeftoets het nog heeft.
function TS(vgl, x = 'x') {
  if (!/^[a-z]$/.test(x)) throw new Error(`Geen letter voor de onbekende: ${x}`);
  for (const v of vgl)
    if (v.length !== 3 || !v.some((c) => c) || !v.every(Number.isFinite))
      throw new Error(`Geen vergelijking: ${JSON.stringify(v)}`);
  return { vgl: vgl.map((v) => [...v]), x };
}

STAPPEN.melding = misgegaan;
STAPPEN.zien = zien;

export { TS, oordeel as stapOordeel, misgegaan as stappenMelding, zien as stappenZien, regels };
