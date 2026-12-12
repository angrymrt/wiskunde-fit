// Gedeeld door Ongelijkheden en grafieken en Kwadratische ongelijkheden (#386): de oplossing van een
// ongelijkheid als interval, de keuzelijsten en valkuilen voor de notatie, en de figuur met een
// parabool en een lijn. Dit staat niet in topics/shared.js, want dat laadt met elk onderwerp mee.
// Geen DOM: de tests draaien het in Node.
import { d } from './math.js';
import { graph, intervalLijn } from './figures.js';

const SIG = ['<', '>'];
// Een melding of een keuze in een keuzelijst is gewone tekst, dus met een echt minteken.
const mn = (x) => String(typeof x === 'number' ? d(x) : x).replace(/-/g, '−');
// De waarde van ax² + bx + c bij x, met Horner. Een lijn y = px + q is [0, p, q].
const horner = ([a, b, c], x) => (a * x + b) * x + c;

// --- De oplossing als interval ---

// De vormen van een oplossing: links (x < a), rechts (x > a), tussen (a < x < b) en buiten
// (x < a ∨ x > b). Bij links en rechts is er één grens a.
const EEN = ['links', 'rechts'];
const voldoet = (vorm, a, b, x) =>
  ({ links: x < a, rechts: x > a, tussen: a < x && x < b, buiten: x < a || x > b })[vorm];
// De notatie voor T, zoals x < -1 ∨ x > 3. a en b mogen ook tekst zijn, zoals een breuk {1 1/2}.
// xn is de letter, zoals t in een situatie.
const notatie = (vorm, a, b, xn = 'x') =>
  ({
    links: `${xn} < ${a}`,
    rechts: `${xn} > ${a}`,
    tussen: `${a} < ${xn} < ${b}`,
    buiten: `${xn} < ${a} ∨ ${xn} > ${b}`,
  })[vorm];
// De stukken op de getallenlijn, voor intervalLijn in figures.js.
const DELEN = {
  links: (a) => [{ tot: a }],
  rechts: (a) => [{ van: a }],
  tussen: (a, b) => [{ van: a, tot: b }],
  buiten: (a, b) => [{ tot: a }, { van: b }],
};
// Of x op een gekleurd stuk ligt. Anders dan voldoet: dit leest de stukken van de figuur.
const opDelen = (delen, x) =>
  delen.some(({ van, tot }) => (van === undefined || x > van) && (tot === undefined || x < tot));
// Het stuk van de getallenlijn: 2 voorbij elke grens, of 1 als de lijn anders te breed wordt voor
// een telefoon, en minstens 8 breed. Een grens die geen geheel getal is, ligt tussen twee streepjes.
function bereik(gs) {
  const rand = Math.max(...gs) - Math.min(...gs) > 6 ? 1 : 2;
  let lo = Math.floor(Math.min(...gs)) - rand,
    hi = Math.ceil(Math.max(...gs)) + rand;
  if (hi - lo < 8) {
    lo = Math.floor((lo + hi) / 2) - 4;
    hi = lo + 8;
  }
  return [lo, hi];
}
// De oplossing op de getallenlijn, zoals in de uitwerking na 'Uit de figuur volgt'. namen geeft de
// tekst bij een grens die geen geheel getal is, zoals { 1.5: '1 1/2' } (zie intervalLijn).
const intervalFig = (vorm, a, b, namen) =>
  intervalLijn({
    xr: bereik(EEN.includes(vorm) ? [a] : [a, b]),
    delen: DELEN[vorm](a, b),
    ...(namen ? { namen } : {}),
  });
// Waar f(x) − g(x) = k(x − r)(x − s) positief is: buiten de snijpunten als k > 0, ertussen als k < 0.
const vormVan = (k, teken) => (k > 0 === (teken === '>') ? 'buiten' : 'tussen');

// Een keuzelijst met de vorm van de oplossing. Op de puntjes staan de getallen die de leerling al
// heeft gevonden, van klein naar groot. De derde keuze is de fout uit het boek: −1 < x > 3.
const PUNTJES = { tussen: '… < x < …', buiten: 'x < … ∨ x > …', fout: '… < x > …' };
const puntjesVeld = (pre, vorm, P = PUNTJES) => ({
  sel: [P.tussen, P.buiten, P.fout],
  a: P[vorm],
  pre,
  label: 'De notatie van de oplossing',
  br: true,
});
// Een keuzelijst met de hele oplossing, als de grenzen in de opgave staan.
function keuzes(r, s) {
  return {
    links: mn(`x < ${r}`),
    rechts: mn(`x > ${s}`),
    tussen: mn(`${r} < x < ${s}`),
    buiten: mn(`x < ${r} ∨ x > ${s}`),
    fout: mn(`${r} < x > ${s}`),
  };
}
const notatieVeld = (pre, vorm, k) => ({
  sel: [k.links, k.rechts, k.tussen, k.buiten, k.fout],
  a: k[vorm],
  pre,
  label: 'De oplossing',
});
// De valkuilen bij de keuzelijst in veld i. opts zijn de keuzes, wat zegt wat de ongelijkheid
// betekent, zoals 'f(x) > 0: de grafiek van f ligt boven de x-as'.
function vormTraps(i, vorm, opts, wat) {
  const ander = vorm === 'buiten' ? 'tussen' : 'buiten',
    out = [
      {
        id: 'verkeerde-kant',
        f: (v) => v[i] === opts[ander],
        m: `${wat}. Kijk nog eens waar dat zo is: tussen de twee getallen, of links en rechts ervan.`,
      },
      {
        id: 'twee-intervallen-als-een',
        f: (v) => v[i] === opts.fout,
        m: 'Zo schrijf je het niet. Ligt de oplossing tussen twee getallen, schrijf dan … < x < …. Zijn het twee losse stukken, zet er dan ∨ (of) tussen: x < … ∨ x > ….',
      },
    ];
  if (opts.links)
    out.push({
      id: 'een-grens-vergeten',
      f: (v) => v[i] === opts.links || v[i] === opts.rechts,
      m: 'Er zijn twee snijpunten, dus twee grenzen. Kijk ook aan de andere kant.',
    });
  return out;
}
// Wat de grafiek doet, voor de uitwerking: 'links van x = −1 en rechts van x = 3' of 'tussen ...'.
const waar = (vorm, r, s, xn = 'x') =>
  vorm === 'buiten'
    ? `links van ${xn} = ${r} en rechts van ${xn} = ${s}`
    : `tussen ${xn} = ${r} en ${xn} = ${s}`;

// --- Figuren ---

// Het stuk van het assenstelsel: 2 voorbij O en de punten, en in de hoogte O, de punten en de top
// als die in beeld ligt. Een rooster loopt in de hoogte minstens van −3 tot 3, zodat je ziet waar de
// grafiek onder en boven de x-as ligt. Zonder rooster is de hoogte ongeveer 0,8 keer de breedte.
function raam(abc, punten, rooster) {
  const xt = -abc[1] / (2 * abc[0]),
    xs = [0, ...punten.map((p) => p.x)],
    x0 = Math.floor(Math.min(...xs)) - 2,
    x1 = Math.ceil(Math.max(...xs)) + 2,
    ys = [0, ...punten.map((p) => p.y), ...(xt > x0 && xt < x1 ? [horner(abc, xt)] : [])],
    lo = Math.min(...ys),
    hi = Math.max(...ys);
  if (rooster) {
    const u = Math.min(24, Math.floor(250 / (x1 - x0)));
    return {
      x0,
      x1,
      yr: [Math.min(Math.floor(lo) - 1, -3), Math.max(Math.ceil(hi) + 1, 3)],
      u,
      ys: 1,
    };
  }
  const ys1 = (hi - lo || 1) / ((x1 - x0) * 0.8);
  return { x0, x1, yr: [lo / ys1 - 1.5, hi / ys1 + 1.5], u: 240 / (x1 - x0), ys: ys1 };
}
// Past de figuur op een telefoon? Een rooster hoogstens 12 hokjes breed en 13 hoog.
function past(abc, punten) {
  const { x0, x1, yr } = raam(abc, punten, true);
  return x1 - x0 <= 12 && yr[1] - yr[0] <= 13;
}
// De figuur: de parabool abc met de naam naam, eventueel een lijn { a, b, name }, en de punten.
// In een rooster zijn de punten stippen zonder naam, en de beschrijving noemt ze op de lijn. In een
// schets hebben ze een naam, zoals A, en staan de coördinaten in de opgave. Met stippen: false
// bepalen de punten alleen welk stuk van het assenstelsel in beeld is.
//
// De namen zoeken zelf een plek: van alle plekken die kunnen, de plek die het verst ligt van alles
// wat er al staat. Dat zijn de grafieken, de assen, de letter O, de getallen bij een rooster, de
// stippen en de namen die al een plek hebben. Alles in pixels binnen het rooster, met y naar beneden.
function figuur({ abc, naam, lijn, punten, rooster, stippen = true, label }) {
  const { x0, x1, yr, u, ys } = raam(abc, punten, rooster),
    PX = (x) => (x - x0) * u,
    PY = (y) => (yr[1] - y / ys) * u,
    W = (x1 - x0) * u,
    Hg = (yr[1] - yr[0]) * u,
    binnen = (cx, cy, rand) => cx >= -rand && cx <= W + rand && cy >= -rand && cy <= Hg + rand,
    fns = [(x) => horner(abc, x), ...(lijn ? [(x) => lijn.a * x + lijn.b] : [])],
    bezet = [];
  for (const fn of fns)
    for (let x = x0; x <= x1 + 1e-9; x += 0.1) {
      const cy = PY(fn(x));
      if (binnen(PX(x), cy, 0)) bezet.push([PX(x), cy]);
    }
  for (let cx = 0; cx <= W; cx += 8) bezet.push([cx, PY(0)]);
  for (let cy = 0; cy <= Hg; cy += 8) bezet.push([PX(0), cy]);
  bezet.push([PX(0) - 7, PY(0) + 9], [W + 10, PY(0) - 12]);
  if (rooster) {
    for (let i = x0; i <= x1; i++) if (i) bezet.push([PX(i), PY(0) + 11]);
    for (let j = Math.ceil(yr[0]); j <= yr[1]; j++) if (j) bezet.push([PX(0) - 11, PY(j)]);
  }
  if (stippen) for (const p of punten) bezet.push([PX(p.x), PY(p.y)]);
  // Hoeveel ruimte er is rond (cx, cy): de afstand tot het dichtstbijzijnde dat er al staat.
  const ruimte = (cx, cy) => {
    let m = Infinity;
    for (const [bx, by] of bezet) m = Math.min(m, (cx - bx) ** 2 + (cy - by) ** 2);
    return binnen(cx, cy, 6) ? m : -1;
  };
  const beste = (kandidaten) => {
    let best = null,
      score = -Infinity;
    for (const k of kandidaten) {
      const s = ruimte(k.cx, k.cy);
      if (s > score) [best, score] = [k, s];
    }
    if (best) bezet.push([best.cx, best.cy]);
    return best;
  };
  // Een naam bij een punt: rondom op 14 pixels. De tekst begint links onderaan, dus het midden van
  // de letter ligt 4,5 pixels rechts en 4,5 pixels hoger dan waar de tekst begint.
  const pts = !stippen
    ? []
    : punten.map((p) => {
        if (rooster) return { x: p.x, y: p.y };
        const k = beste(
          Array.from({ length: 16 }, (_, i) => ({
            cx: PX(p.x) + 14 * Math.cos((i * Math.PI) / 8),
            cy: PY(p.y) + 14 * Math.sin((i * Math.PI) / 8),
          })),
        );
        return {
          ...p,
          off: [Math.round(k.cx - PX(p.x) - 4.5), Math.round(k.cy - PY(p.y) + 4.5)],
        };
      });
  // Een naam bij een grafiek: graph zet hem 8 pixels boven de grafiek, links van een stijgend stuk
  // en rechts van een dalend stuk. Bij een lijn met een eigen plek rechts als de lijn daalt.
  const plek = (fn, helling) => {
    const ks = [];
    for (let x = x0 + 0.3; x <= x1 - 0.3; x += 0.25) {
      const y = fn(x) / ys;
      if (y < yr[0] + 0.8 || y > yr[1] - 0.8) continue;
      const na = helling(x) < 0;
      ks.push({ x, cx: PX(x) + (na ? 10 : -10), cy: PY(fn(x)) - 13 });
    }
    const k = beste(ks);
    return k ? { at: k.x } : {};
  };
  const curve = { abc, name: naam, c: 1, ...plek(fns[0], (x) => 2 * abc[0] * x + abc[1]) },
    lines = lijn ? [{ ...lijn, c: 2, ...(lijn.name ? plek(fns[1], () => lijn.a) : {}) }] : [];
  return graph({
    xr: [x0, x1],
    yr,
    u,
    ys,
    sketch: !rooster,
    curves: [curve],
    lines,
    pts,
    label,
  });
}

export {
  SIG,
  mn,
  horner,
  EEN,
  voldoet,
  notatie,
  DELEN,
  opDelen,
  bereik,
  intervalFig,
  vormVan,
  PUNTJES,
  puntjesVeld,
  keuzes,
  notatieVeld,
  vormTraps,
  waar,
  past,
  figuur,
};
