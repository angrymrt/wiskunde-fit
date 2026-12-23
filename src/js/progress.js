// Voortgang van de leerling. Blijft alleen in deze browser bewaard (localStorage).
import { pick } from './math.js';
import { MAPPING } from './mappings/index.js';
import { STOF_IDS, TOPICS, basis } from './topics/index.js';

// Oude naam van de site. Laat dit staan: een nieuwe sleutel wist de opgeslagen voortgang.
const STORE = 'lijn-driehoek-v1';
const ALLE_IDS = new Set(TOPICS.flatMap((t) => t.skills.map((k) => k.id)));
// Zet opgeslagen voortgang om naar de vorm van nu, en houdt alleen wat klopt. Een ongeldig deel,
// zoals een vraagsoort zonder lijst met resultaten, valt weg. De rest blijft staan.
function cleanProgress(saved) {
  const out = { v: 6, skills: {}, stof: null, mapping: null, iconen: {} };
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return out;
  saved = { ...saved };
  const map = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  // Voortgang van vóór versie 3 (7 november 2026) gebruikte id's uit paragraaf en volgorde, zoals
  // `1.1#0`. Die zetten we niet meer om (#26): die voortgang vervalt, net als de oude keuze `scope`.
  const skills = saved.v >= 3 ? map(saved.skills) : {};
  // Per vraagsoort hoogstens de laatste vijf resultaten, elk 0 of 1. Een onbekend nummer mag
  // blijven: dat kan van een nieuwere versie in een ander tabblad zijn, en het stoort niets.
  for (const [id, results] of Object.entries(skills)) {
    if (!/^[1-9]\d*$/.test(id) || !Array.isArray(results)) continue;
    const ok = results.filter((x) => x === 0 || x === 1).slice(-5);
    if (ok.length) out.skills[id] = ok;
  }
  // Hoe vaak je elk plaatje zag bij 5 goede antwoorden achter elkaar (zie iconen.js): een id met een
  // positief geheel getal. Een onbekend id mag blijven, want dat kan van een nieuwere versie zijn.
  const iconen = map(saved.iconen);
  for (const [id, n] of Object.entries(iconen)) {
    if (/^[a-z][a-z0-9-]*$/.test(id) && Number.isSafeInteger(n) && n > 0) out.iconen[id] = n;
  }
  // De stofkeuze bevat alleen vraagsoorten die bestaan, want oefenen en de proeftoets kiezen daaruit.
  // Een uitdaging komt er alleen in met het vinkje bij de paragraaf (versie 6). In een oudere keuze
  // valt hij eruit: die kwam er toen vanzelf in met een hele paragraaf of Alle stof (#309).
  if (Array.isArray(saved.stof)) {
    const ok = saved.v >= 6 ? ALLE_IDS : STOF_IDS;
    const ids = [...new Set(saved.stof.filter((id) => ok.has(id)))].sort((a, b) => a - b);
    out.stof = ids.length ? ids : null;
  }
  if (
    typeof saved.mapping === 'string' &&
    Object.prototype.hasOwnProperty.call(MAPPING, saved.mapping)
  )
    out.mapping = saved.mapping;
  return out;
}
// Of het laatste bewaren in deze browser is mislukt, bijvoorbeeld omdat de opslag vol of
// geblokkeerd is. Apart voor de voortgang en de proeftoets (ui/toets-opslag.js), want alleen voor de
// voortgang is dan wat in het geheugen staat het nieuwst. Lukt het later weer, dan gaat de vlag
// uit. Het scherm zegt het zolang een van de twee aan staat, en gemeld zegt of een schermlezer
// dat al heeft gehoord. Zie ui/layout.js.
const opslag = { voortgang: false, toets: false, gemeld: false };
// In Node, bij het bouwen en testen, is er geen opslag. Dat is geen mislukte poging.
const inBrowser = () => typeof window !== 'undefined';
const prog = { v: 6, skills: {}, stof: null, mapping: null, iconen: {} };
// Leest de voortgang opnieuw, want een ander tabblad kan die intussen hebben veranderd.
// Is er geen opslag, of lukte het bewaren niet, dan is wat in het geheugen staat het nieuwst.
function load() {
  if (opslag.voortgang) return;
  let raw;
  try {
    raw = localStorage.getItem(STORE);
  } catch (e) {
    return;
  }
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch (e) {}
  Object.assign(prog, cleanProgress(saved));
}
load();
function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(prog));
    opslag.voortgang = false;
  } catch (e) {
    if (inBrowser()) opslag.voortgang = true;
  }
}
// Elke wijziging begint met de voortgang zoals die nu bewaard is. Zo gaat niets verloren als je in
// twee tabbladen oefent, en komt gewiste voortgang niet terug uit een ouder tabblad.
function update(change) {
  load();
  change(prog);
  save();
}
function rec(id, ok) {
  update((p) => {
    const a = p.skills[id] || (p.skills[id] = []);
    a.push(ok ? 1 : 0);
    if (a.length > 5) a.shift();
  });
}
// Telt dat je dit plaatje weer zag. Blijft alleen in deze browser, net als de rest van de voortgang.
function recIcoon(id) {
  update((p) => {
    p.iconen[id] = (p.iconen[id] || 0) + 1;
  });
}
const skillPct = (id) => {
  const a = prog.skills[id] || [];
  return a.reduce((t, x) => t + x, 0) / 5;
};
// Het getal in `3/5`: hoeveel van de laatste 5 antwoorden goed waren.
const skillGoed = (id) => Math.round(skillPct(id) * 5);
// Kiest de volgende soort: uit de soorten met de minste voortgang een willekeurige, elk met dezelfde
// kans. De soort van de vorige vraag komt niet meteen terug, als er een andere is (#62).
function kiesSoort(pool, vorige) {
  const andere = pool.filter((k) => k.id !== vorige),
    over = andere.length ? andere : pool,
    laagste = Math.min(...over.map((k) => skillPct(k.id)));
  return pick(over.filter((k) => skillPct(k.id) === laagste));
}
// Hoeveel je van een onderwerp hebt geoefend. Een uitdaging telt niet mee.
const topicPct = (s) => {
  const skills = basis(s.skills);
  return skills.reduce((t, k) => t + skillPct(k.id), 0) / skills.length;
};
const resetProgress = () =>
  update((p) => {
    p.skills = {};
    p.stof = null;
    p.mapping = null;
    p.iconen = {};
  });

export {
  STORE,
  prog,
  opslag,
  inBrowser,
  load,
  update,
  cleanProgress,
  rec,
  recIcoon,
  skillPct,
  kiesSoort,
  skillGoed,
  topicPct,
  resetProgress,
};
