// Startpunt van de app: kiest het juiste scherm en verwerkt klikken en formulieren.
import { Idiomorph } from 'idiomorph';
import { checkAnswer, fillState, findTrap } from './answers.js';
import { rd, STAPPEN } from './math.js';
import { TOPICS, TOPIC, basis, laadOnderwerpen } from './topics/index.js';
import { MAPPING, MAPPINGS } from './mappings/index.js';
import {
  STORE,
  load,
  opslag,
  prog,
  rec,
  recIcoon,
  resetProgress,
  skillGoed,
  update,
} from './progress.js';
import { pathFor, titleFor, viewFor } from './routes.js';
import { ALL_IDS, allChosen, setStof, stofTopic, toggleStof, topicOf } from './stof.js';
import { buildTest, finishTest, toQuestion } from './ui/exam.js';
import {
  TEST_KEY,
  RESULT_KEY,
  loadTests,
  saveTest,
  storeTest,
  stopTest,
  forgetTests,
  pauseClock,
  clockText,
  resultText,
} from './ui/toets-opslag.js';
// De schermen van een onderwerp en het uitlezen van een vraag laden pas met een onderwerp (#206). Deze functies gaan
// alleen over een vraag die op het scherm staat, en die staat er pas als topic.js er is.
import { applySoort, empty, newQuestion, readVals, unreadable } from './ui/topic.js';
import {
  klaar as interactiefKlaar,
  mountWidgets,
  showDrawn,
  tapGrid,
  toonUitdrukking,
} from './ui/interactief.js';
import { laadScherm, nogTeLaden, schermVooraf, wachtOpScherm } from './ui/laden.js';
import { githubLink, mailLink, melding as maakMelding, meldVoetHTML } from './ui/melden.js';
import { bijWissel, oefModus } from './ui/oef-modus.js';
import { wortelsIn } from './typeset.js';
import { screenHTML } from './ui/screens.js';
import { state, app } from './ui/state.js';
import { runClock, sent, telPoging, telToets, telValkuil } from './ui/tellen.js';

const here = () => location.pathname + location.search;
function stopTimer() {
  if (state.timer) {
    clearInterval(state.timer);
    state.timer = null;
  }
}
// render() vervangt de velden, dus bewaar eerst wat de leerling heeft ingevuld.
// Viel de proeftoets intussen weg, dan toont het scherm meteen wat er nu bewaard is. Anders blijven
// de velden van de oude proeftoets staan, en komt wat daar staat later in een andere proeftoets.
function keepTyped() {
  readTyped(false);
  if (state.test) storeOrFollow();
}
// Zet wat de leerling heeft ingevuld in het geheugen, zonder de proeftoets te bewaren.
function readTyped(test = true) {
  if (test && state.test && document.getElementById('tform')) {
    const x = state.test.items[state.test.i];
    x.vals = readVals(x.q, 't');
  }
  if (document.getElementById('pform')) {
    const st = state.prac[state.view.slug];
    st.vals = readVals(st.q, 'p');
  }
}
// Bewaart de proeftoets. Heeft een ander tabblad die intussen ingeleverd of gestopt, dan toont dit
// tabblad wat daar is gebeurd en geeft dit false.
function storeOrFollow() {
  if (storeTest()) return true;
  if (!state.test) stopTimer();
  render();
  return false;
}
function leave() {
  keepTyped();
  if (state.test) pauseClock(state.test);
  stopTimer();
}
// Een nieuw scherm voor oefenen volgt ?soort= en ?seed= uit het adres, zodra het onderwerp geladen
// is. Zie render().
let followSoort = false;
function show(v, focus) {
  state.view = v;
  state.confirmReset = false;
  state.stopped = false;
  state.shared = null;
  state.melden = null;
  // Een open soortmenu van een eerdere keer oefenen blijft niet open staan.
  for (const k in state.prac) state.prac[k].menu = false;
  followSoort = !!v.oefen;
  return render(focus);
}
// De browser zet de scrollpositie niet goed terug, want het scherm bestaat dan nog niet. Daarom
// staat die bij elke stap in de geschiedenis.
let scrollSave;
const saveScroll = () => {
  clearTimeout(scrollSave);
  history.replaceState({ scroll: window.scrollY }, '');
};
// Bij het openen staat de pagina er al. Wie al aan het lezen was, blijft dan op die plek.
function restoreScroll(opening) {
  const { scroll } = history.state || {};
  if (scroll != null) window.scrollTo(0, scroll);
  else if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  else if (!opening) window.scrollTo(0, 0);
}
// Met een hash, zoals /#meetkunde, gaat de focus naar de kop van dat deel van het scherm.
const go = (v, hash = '') => {
  leave();
  saveScroll();
  const path = pathFor(v);
  // Van de animatie na inleveren naar het resultaat vervangt die stap in de geschiedenis: terug gaat dan naar de
  // proeftoets en niet naar een animatie die er niet meer is.
  const vanKlaar = state.view.name === 'toetsklaar' && v.name === 'toetsres';
  if ((path === here() && !hash) || vanKlaar) history.replaceState(null, '', path);
  else history.pushState(null, '', path + hash);
  window.scrollTo(0, 0);
  return show(v, hash ? `${hash} h2, h2${hash}` : 'h1');
};
// Toont het scherm dat bij het adres hoort: bij het openen en bij de terugknop.
function arrive(focus) {
  const opening = prebuilt;
  let found = viewFor(location.pathname, location.search);
  // Een adres met hoofdletters, zoals /Over, bestaat niet. Bestaat het in kleine letters wel, dan
  // gaan we daarheen.
  if (found.name === 'missing') {
    const lower = viewFor(location.pathname.toLowerCase(), location.search);
    if (lower.name !== 'missing') found = lower;
  }
  // Zonder stofkeuze valt er niets te oefenen.
  let v = found.name === 'stofoefen' && !prog.stof ? { name: 'stof' } : found;
  // De animatie na inleveren komt alleen direct na het inleveren. Daarna, of bij opnieuw laden, is er het resultaat.
  if (v.name === 'toetsklaar' && !state.klaar) v = { name: 'toetsres' };
  const path = pathFor(v);
  if (path !== here()) history.replaceState(history.state, '', path + location.hash);
  const shown = show(v, focus);
  // Moet het scherm eerst laden, dan pas daarna, want eerder is het scherm er nog niet.
  if (shown) shown.then(() => restoreScroll(opening));
  else restoreScroll(opening);
}
// Geeft een selector voor het element met de focus, om dat na het vervangen terug te vinden.
function focusedSelector() {
  const el = document.activeElement;
  if (!el || !app.contains(el)) return null;
  if (el.id) return `#${el.id}`;
  const { act, id } = el.dataset;
  if (!act) return null;
  return `[data-act="${act}"]${id === undefined ? '' : `[data-id="${id}"]`}`;
}
function focusOn(selector) {
  const el = app.querySelector(selector);
  if (!el) return false;
  if (!el.matches('button, input, select, textarea')) el.tabIndex = -1;
  el.focus();
  return document.activeElement === el;
}
// Bij het openen staat het scherm al in de pagina, vooraf gebouwd. De eerste render() past dan
// alleen aan wat anders is, zoals de voortgang. Zo blijven de focus, de scrollpositie en de plek
// van een schermlezer staan, en verspringt er niets.
let prebuilt = app.firstElementChild !== null;
// Het onderwerp van de vooraf gebouwde uitleg waarmee de pagina opende, als dat zo is.
const opened = prebuilt ? viewFor(location.pathname, '') : {};
// Een scherm dat in zijn eigen bestand laadt, zoals Zo maken we de vragen (#188).
const prebuiltScherm = opened.name;
const prebuiltTopic = opened.name === 'topic' && !opened.oefen ? opened.slug : null;
// Een gebied dat een schermlezer voorleest als er tekst in komt, zoals "Even laden…". Het staat er
// al voordat de tekst verschijnt, anders lezen niet alle schermlezers het voor.
const melding = document.createElement('p');
melding.className = 'sr';
melding.id = 'laadmelding';
melding.setAttribute('aria-live', 'polite');
document.body.append(melding);
// Toont het scherm bij state. Heeft het scherm een onderwerp nodig dat nog niet geladen is, dan
// laadt render() dat eerst en geeft het een Promise die klaar is als het scherm er staat. Duurt het
// laden langer, dan toont het scherm dat het laadt, en lukt het niet, dan een melding met een knop
// om het opnieuw te proberen. Een nieuwere render() gaat altijd voor.
// Bewaart de eerste poging bij een soort. Verandert het getal bij de soort daardoor (`3/5`), dan
// geeft het terug hoe, zodat het getal in de volgende render() rolt. Mijn stof oefenen heeft geen
// getallen in beeld en dus ook geen beweging.
function recPoging(st, ok, mixed) {
  const van = skillGoed(st.skill.id);
  rec(st.skill.id, ok);
  const naar = skillGoed(st.skill.id);
  return van !== naar && !mixed ? (st.roll = { id: st.skill.id, van, naar }) : null;
}
// De plaatjes bij 5 goede antwoorden achter elkaar staan in een eigen bestand, dat pas laadt als
// een oefenscherm opent. Zo blijft de code bij het eerste bezoek klein.
let iconen = null;
let iconenLaden = null;
// Eén poging per bezoek: lukt het laden niet, dan loopt de balk gewoon leeg (zie reeksPoging).
const laadIconen = () => (iconenLaden ||= import('./iconen.js').then((m) => (iconen = m)));
// De Rekenhulp (#18) staat ook in een eigen bestand, dat pas laadt als de leerling de knop gebruikt. Daarna roept
// render() het aan om het paneel bij de vraag te houden. Lukt het laden niet, dan kan een volgende klik het opnieuw.
let rekenhulp = null;
let rekenhulpLaden = null;
const laadRekenhulp = () =>
  (rekenhulpLaden ||= import('./ui/rekenhulp.js')
    .then((m) => (rekenhulp = m))
    .catch((e) => {
      rekenhulpLaden = null;
      throw e;
    }));
// Houdt de reeks van goede eerste pogingen bij. Geeft de beweging voor de volgende render() terug,
// of null als er niets te zien is. Bij de vijfde goede in een reeks kiest dit een plaatje en telt
// het dat je het zag.
function reeksPoging(st, ok) {
  const n = st.streak || 0;
  if (!ok) {
    st.streak = 0;
    return n ? (st.reeksAnim = { type: 'leeg', van: n }) : null;
  }
  if (n + 1 < 5) {
    st.streak = n + 1;
    return (st.reeksAnim = { type: 'op' });
  }
  st.streak = 0;
  // Lukte het laden niet, bijvoorbeeld zonder internet, dan loopt de balk gewoon leeg.
  if (!iconen) return (st.reeksAnim = { type: 'leeg', van: 5 });
  const plaatje = iconen.kiesIcoon(Math.random(), Math.random());
  recIcoon(plaatje.id);
  return (st.reeksAnim = { type: 'icoon', icoon: plaatje.svg });
}
// De beweging hoort bij alleen die ene render, en niet bij de volgende (bijvoorbeeld een hint).
function rolKlaar(st, roll) {
  st.roll = null;
  const icoon = st.reeksAnim?.type === 'icoon';
  st.reeksAnim = null;
  if (icoon) melding.textContent = '5 achter elkaar goed!';
  else if (roll) melding.textContent = `Bij deze soort nu ${roll.naar} van 5 goed.`;
}
let renders = 0;
// Een klik op een vooraf gebouwde pagina waarvan het scherm nog laadt, zoals een vinkje bij een boek
// (#206). Dan blijft de pagina niet meer stil staan: de leerling ziet dat het laadt, of een melding met
// opnieuw proberen.
let wachtKlik = false;
function render(focus) {
  const nr = ++renders;
  // Een oude melding, zoals een fout bij een ander onderwerp, hoort niet bij deze render.
  state.laden = null;
  const missing = nogTeLaden();
  const scherm = wachtOpScherm();
  if (!missing.length && !scherm) {
    if (followSoort) {
      followSoort = false;
      applySoort(TOPIC[state.view.slug], state.view.soort, state.view.seed);
    }
    return paint(focus);
  }
  // Een vooraf gebouwde uitleg is al helemaal te lezen. Die blijft staan tot het onderwerp er is.
  // Dat geldt alleen voor dat onderwerp: wie naar een ander gaat, ziet dat het laadt.
  const quiet =
    prebuilt &&
    state.view.name === 'topic' &&
    !state.view.oefen &&
    state.view.slug === prebuiltTopic;
  // Een vooraf gebouwde pagina die helemaal te lezen is, zoals Cijfers, blijft ook staan.
  const stil =
    !wachtKlik &&
    (quiet || (prebuilt && scherm && schermVooraf() && state.view.name === prebuiltScherm));
  const slow = setTimeout(() => {
    if (nr !== renders || stil) return;
    state.laden = 'bezig';
    paint(focus);
  }, 300);
  return Promise.all([laadOnderwerpen(missing), scherm ? laadScherm() : null]).then(
    () => {
      clearTimeout(slow);
      if (nr === renders) return render(focus);
    },
    () => {
      clearTimeout(slow);
      if (nr !== renders || stil) return;
      state.laden = 'fout';
      paint('#laadfout');
    },
  );
}
// render() vervangt het hele scherm en daarmee het element met de focus. Zonder dit begint wie
// het toetsenbord of een schermlezer gebruikt na elke klik weer bovenaan de pagina.
// Geef een selector mee om de focus ergens anders te zetten dan waar die stond.
// De knoppen en de popup bij termen (#39) laden pas als een scherm termen bevat.
let termpopup = null;
const mountTermen = () =>
  app.querySelector('.term') &&
  import('./ui/termpopup.js').then((m) => {
    termpopup = m;
    m.mount(app, pathFor, state);
  });
function paint(focus) {
  termpopup?.sluit(false);
  const target = focus || focusedSelector();
  if (prebuilt)
    Idiomorph.morph(app, screenHTML(), {
      morphStyle: 'innerHTML',
      callbacks: {
        beforeNodeRemoved: (n) => !n.matches?.('.termen'),
        // Wat de leerling al heeft opengeklapt terwijl de pagina nog laadde, blijft open.
        beforeAttributeUpdated: (name, node) => !(name === 'open' && node.tagName === 'DETAILS'),
      },
    });
  else app.innerHTML = screenHTML();
  prebuilt = false;
  melding.textContent = state.laden === 'bezig' ? 'Even laden…' : '';
  opslag.gemeld = opslag.voortgang || opslag.toets;
  // Zolang het paneel open staat, scrolt de pagina eronder niet mee.
  document.documentElement.classList.toggle('melden-open', !!app.querySelector('.melden'));
  document.documentElement.classList.toggle('met-stof-bar', !!app.querySelector('.stof-bar'));
  // Op een telefoon is het oefenscherm een volledig scherm: de kop van de site gaat weg en de Rekenhulp staat er altijd.
  // Dat geldt ook zolang het oefenscherm nog laadt, net als in de schil (scripts/build.js): anders
  // verschijnt de kop even en springt alles weer omhoog (#125). Bij een fout komt de kop terug.
  const oefentStraks =
    state.laden === 'bezig' && (state.view.oefen || state.view.name === 'stofoefen');
  const oef = oefModus() && (!!app.querySelector('.oef-kop') || oefentStraks);
  document.documentElement.classList.toggle('oef', oef);
  // Hoe hoog de vaste kop is, voor scroll-padding-top en de uitleg van een term (ook zonder Rekenhulp).
  document.documentElement.style.setProperty(
    '--oef-kop',
    `${oef ? (app.querySelector('.oef-kop')?.offsetHeight ?? 0) : 0}px`,
  );
  document.title = titleFor(state.view);
  // Half aangevinkt kan alleen vanuit JavaScript. Een schermlezer zegt dan "half aangevinkt".
  app.querySelectorAll('input[data-mixed]').forEach((el) => (el.indeterminate = true));
  if (state.view.oefen || state.view.name === 'stofoefen' || state.view.name === 'toets')
    laadIconen().catch(() => {});
  // De schuifjes en het tekenen (interactief.js) laden met een onderwerp. Zonder staan ze ook niet op het scherm.
  if (interactiefKlaar()) mountWidgets();
  rekenhulp?.synchroniseer();
  // In dat modus laadt de Rekenhulp vanzelf, voor een vraag die er een heeft.
  if (oef && !rekenhulp && app.querySelector('#pform[data-rek]'))
    laadRekenhulp()
      .then((m) => m.synchroniseer())
      .catch(() => {});
  mountTermen()?.catch(() => {});
  if (interactiefKlaar()) showDrawn();
  // Het tekenen bij een tekenvraag met q.teken (#232), zoals een kubus afmaken, staat in een eigen bestand. Dat laadt
  // pas als zo'n vraag op het scherm staat, en zet daarna na elke render() de knoppen en de tekening erbij. Lukt het
  // laden niet, dan probeert de volgende render() het opnieuw.
  if (app.querySelector('input[data-teken]'))
    import('./ui/tekenen.js').then((m) => m.synchroniseer()).catch(() => {});
  // De knoppen bij een driehoek die je meet (#399) laden ook pas als zo'n vraag op het scherm staat.
  if (app.querySelector('.geokeuze'))
    import('./ui/geodriehoekkeuze.js').then((m) => m.synchroniseer()).catch(() => {});
  watchPracticeBar();
  runClock();
  if (state.klaar || state.view.name === 'toetsklaar') klaarLaden((m, c) => m.bijwerken(c));
  if (target && !focusOn(target)) focusOn('h1');
  // De klok loopt pas als de proeftoets er staat, en niet tijdens het laden van het scherm.
  if (state.view.name === 'toets' && state.test && !state.laden) {
    if (!state.test.since) state.test.since = Date.now();
    if (!state.timer)
      state.timer = setInterval(() => {
        const c = document.getElementById('clock');
        if (c && state.test) c.textContent = clockText(state.test);
      }, 1000);
  }
}
// Het scherm direct na inleveren (#341). De animatie en wat erbij hoort staan in een eigen bestand dat pas laadt als
// er iets te zien is (ui/toets-animatie.js). Lukt het laden niet, dan staat het eindbeeld er meteen.
function klaarLaden(f) {
  import('./ui/toets-animatie.js')
    .then((m) => f(m, { app, state, render, melding, resultText }))
    .catch(() => {
      // Mislukt het laden steeds, dan niet eindeloos opnieuw proberen: met eind staat de animatie uit.
      if (!state.klaar || state.klaar.eind || state.view.name !== 'toetsklaar') return;
      state.klaar.eind = true;
      render('#nakijken');
      melding.textContent = `Je proeftoets is ingeleverd: ${resultText(state.result)}.`;
    });
}
// Licht of donker. Zonder keuze volgt de site het apparaat. Kies je met de knop hetzelfde als het
// apparaat, dan vergeet de site de keuze, zodat die het apparaat weer volgt, ook als dat later
// vanzelf wisselt. Het script in de <head> van index.html zet een keuze bij het laden.
const THEME_KEY = 'wiskundefit-thema';
const deviceDark = matchMedia('(prefers-color-scheme: dark)');
const deviceTheme = () => (deviceDark.matches ? 'dark' : 'light');
const theme = () => document.documentElement.dataset.theme || deviceTheme();
state.dark = theme() === 'dark';
function setTheme(next) {
  const root = document.documentElement;
  const stored = next === deviceTheme() ? null : next;
  if (stored) root.dataset.theme = stored;
  else delete root.dataset.theme;
  try {
    if (stored) localStorage.setItem(THEME_KEY, stored);
    else localStorage.removeItem(THEME_KEY);
  } catch (e) {}
  state.dark = next === 'dark';
}
// Oudere Safari kent alleen addListener.
const onDeviceTheme = () => {
  state.dark = theme() === 'dark';
  keepTyped();
  render();
};
if (deviceDark.addEventListener) deviceDark.addEventListener('change', onDeviceTheme);
else deviceDark.addListener(onDeviceTheme);
// Een telefoon die draait gaat in of uit het volledig-schermmodus van het oefenscherm.
bijWissel(() => {
  keepTyped();
  render();
});
// Op een telefoon verschijnt de balk met "Ga oefenen" pas als de knop onder de intro uit beeld is.
// De balk begint verborgen, zodat hij bij het laden niet even in beeld staat.
let barWatch;
function watchPracticeBar() {
  barWatch?.disconnect();
  const bar = app.querySelector('.practice-bar'),
    button = app.querySelector('.topic-actions .btn.main');
  if (!bar || !button) return;
  if (!('IntersectionObserver' in window)) return bar.classList.remove('away');
  barWatch = new IntersectionObserver(([e]) => bar.classList.toggle('away', e.isIntersecting));
  barWatch.observe(button);
}
// In het vak voor een uitdrukking geeft Enter een nieuwe regel voor de volgende stap (#319). Ctrl+Enter (of
// Cmd+Enter) kijkt na, net als Enter in een gewoon veld. Het vak voor tussenstappen (#393) staat in de Rekenhulp,
// die dat zelf doet.
app.addEventListener('keydown', (e) => {
  if (
    e.key !== 'Enter' ||
    !(e.ctrlKey || e.metaKey) ||
    !e.target.matches?.('textarea[data-uitdrukking]')
  )
    return;
  e.preventDefault();
  e.target.form?.querySelector('button[type="submit"]')?.click();
});
// Onder een veld voor een uitdrukking staat hoe die eruitziet (#304).
app.addEventListener(
  'input',
  (e) => interactiefKlaar() && (showDrawn(), toonUitdrukking(e.target)),
);
// Het paneel om een probleem te melden: wat de leerling kiest of typt staat in state.melden, en de
// links naar GitHub en e-mail volgen dat. Zie ui/melden.js.
app.addEventListener('input', (e) => {
  if (!state.melden?.open) return;
  if (e.target.name === 'meldwat') state.melden.wat = e.target.value;
  else if (e.target.id === 'meldtekst') state.melden.tekst = e.target.value;
  else return;
  // Zonder render(): die zou het paneel opnieuw laten inschuiven en de cursor in het tekstvak
  // naar het begin zetten. Alleen de teller en onderaan de links veranderen.
  const { soort, path, wat, tekst } = state.melden;
  app.querySelector('#meldn').textContent = tekst.length;
  const m = maakMelding({ soort, path, wat, tekst });
  const voet = app.querySelector('.melden-voet');
  const gh = voet.querySelector('#meldgh');
  if (m && gh) {
    gh.href = githubLink(m);
    voet.querySelector('#meldmail').href = mailLink(m);
  } else if (!!m !== !!gh) voet.innerHTML = meldVoetHTML(m);
});
// Het soortmenu op een telefoon sluit met Escape, en met een tik ergens anders. Het scherm wordt hier niet opnieuw
// getekend: dat zou midden in een klik de knop weghalen waar de leerling op tikte, zoals Controleer.
function sluitMenu(terug = false) {
  const st = state.prac[state.view.slug];
  if (!st?.menu) return;
  st.menu = false;
  app.querySelector('.practice')?.classList.remove('menu-open');
  const knop = app.querySelector('.soort-knop');
  knop?.setAttribute('aria-expanded', 'false');
  if (terug) knop?.focus();
}
document.addEventListener('keydown', (e) => e.key === 'Escape' && sluitMenu(true));
document.addEventListener('click', (e) => {
  if (!e.target.closest('.soort-menu, .soort-knop')) sluitMenu();
});
// De focus blijft in het paneel zolang het open staat, en Escape sluit het.
document.addEventListener('keydown', (e) => {
  const panel = state.melden?.open && app.querySelector('.melden');
  if (!panel) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    closeMelden();
    return;
  }
  if (e.key !== 'Tab') return;
  const items = [
    ...panel.querySelectorAll('button:not([disabled]), a[href], input, textarea, summary'),
  ];
  const first = items[0],
    last = items[items.length - 1];
  if (!panel.contains(document.activeElement)) {
    first.focus();
    e.preventDefault();
  } else if (e.shiftKey && document.activeElement === first) {
    last.focus();
    e.preventDefault();
  } else if (!e.shiftKey && document.activeElement === last) {
    first.focus();
    e.preventDefault();
  }
});
function closeMelden() {
  // Wat de leerling koos of typte blijft bewaard tot een ander scherm, voor als de kier per ongeluk
  // werd aangeraakt.
  const path = state.melden?.path;
  if (state.melden) state.melden.open = false;
  keepTyped();
  render(path === undefined ? undefined : `[data-act="meld"][data-id="${CSS.escape(path)}"]`);
}
const STOF_ACTS = new Set([
  'para',
  'chapter',
  'chapteroefen',
  'uitdaging',
  'boekfilter',
  'boekfilterclear',
  'boekfilters',
  'boekfiltersdone',
]);
app.addEventListener('click', async (e) => {
  const grid = e.target.closest('svg[data-draw]');
  // Een rooster staat er alleen als interactief.js er is, maar een klik mag nooit een fout geven.
  if (grid) return interactiefKlaar() ? tapGrid(grid, e) : undefined;
  // De link naar de inhoud zet de focus daar, zonder #inhoud in het adres.
  if (e.target.closest('a.skip')) {
    e.preventDefault();
    focusOn('main');
    return;
  }
  // Een link binnen de site wisselt alleen van scherm, tenzij je die in een nieuw tabblad opent.
  const link = e.target.closest('a[href^="/"]');
  if (link) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (link.dataset.act === 'kiesgo') update((p) => (p.mapping = link.dataset.id));
    const { pathname, search, hash } = new URL(link.href);
    return go(viewFor(pathname, search), hash);
  }
  if (e.target.closest('a[href^="#"]')) return saveScroll();
  const b = e.target.closest('[data-act]');
  if (!b) return;
  // Safari geeft een knop geen focus bij een klik, en dan vindt render() hem niet terug.
  b.focus();
  const a = b.dataset.act,
    id = b.dataset.id;
  // Een hoofdstuk op de pagina van een methode-indeling open- of dichtklappen (#141). Dat hoeft niet te wachten
  // op de hoofdstukken: de lijst staat al in de pagina. We onthouden het voor als het scherm opnieuw wordt getekend.
  if (a === 'chaptoggle') {
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open));
    document.getElementById(b.getAttribute('aria-controls')).hidden = !open;
    if (open) state.openChapters[b.dataset.key] = true;
    else delete state.openChapters[b.dataset.key];
    return;
  }
  // Na een mislukte download. Opnieuw laden, want een browser kan onthouden dat een bestand niet
  // te laden was. Een lopende proeftoets blijft bewaard.
  if (a === 'opnieuw') {
    keepTyped();
    location.reload();
    return;
  }
  // De vinkjes en filters bij een boek hebben de hoofdstukken nodig (ui/stof.js). Klik je er al op
  // terwijl die nog laden, dan geldt de klik pas als ze er zijn.
  if (STOF_ACTS.has(a) && wachtOpScherm()) {
    e.preventDefault();
    // Een tweede klik tijdens het laden telt niet, anders gaat een vinkje aan en weer uit.
    if (wachtKlik) return;
    wachtKlik = true;
    // Ga je intussen naar een ander scherm, zoals een ander boek, dan telt de klik niet meer.
    const view = state.view;
    render().then(() => {
      wachtKlik = false;
      if (state.view !== view || wachtOpScherm()) return;
      app
        .querySelector(
          `[data-act="${a}"]${id === undefined ? '' : `[data-id="${CSS.escape(id)}"]`}`,
        )
        ?.click();
    });
    return;
  }
  // De knop Typ je tussenstappen (#393) opent de Rekenhulp bij het tabblad Stappen.
  if (a === 'rekenhulp' || a === 'stappen') {
    // Een tweede klik tijdens het laden zou het paneel meteen weer sluiten.
    if (rekenhulpLaden && !rekenhulp) return;
    laadRekenhulp()
      .then((m) => (a === 'stappen' ? m.toonStappen() : m.zet(!state.rekenhulp.open)))
      .catch(() => {
        melding.textContent =
          'De rekenhulp kon niet worden geladen. Controleer je verbinding en probeer het opnieuw.';
      });
    return;
  }
  if (a === 'thema') {
    setTheme(state.dark ? 'light' : 'dark');
    keepTyped();
    render();
    return;
  }
  // Zo maken we de vragen: alle onderwerpen open of dicht, zonder het scherm opnieuw te bouwen.
  if (a === 'vragenopen') {
    document.querySelectorAll('.vdomeinen details').forEach((d) => {
      d.open = id === 'open';
    });
    return;
  }
  if (a === 'boekfilter' || a === 'boekfilterclear') {
    const filters = { ...state.view.filters };
    if (a === 'boekfilter') {
      const [key, value] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)];
      const values = filters[key] || [];
      filters[key] = values.includes(value)
        ? values.filter((v) => v !== value)
        : [...values, value];
    }
    // Via het adres, zodat de volgorde net zo wordt als bij een gedeelde link.
    const { pathname, search } = new URL(
      pathFor({ name: 'kies', filters: a === 'boekfilter' ? filters : {} }),
      location.href,
    );
    state.view = viewFor(pathname, search);
    // Een ander filter is geen nieuw scherm, dus de terugknop slaat dat over.
    history.replaceState(history.state, '', pathFor(state.view));
    render(a === 'boekfilterclear' ? '.found-count [role="status"]' : undefined);
    return;
  }
  if (a === 'meld') {
    keepTyped();
    const soort = Number(new URL(id, location.href).searchParams.get('soort'));
    // Bij dezelfde vraag gaat het concept verder waar het ophield.
    if (state.melden?.path === id) state.melden.open = true;
    else {
      state.melden = {
        path: id,
        open: true,
        soort: topicOf(soort).skills.find((k) => k.id === soort),
        wat: '',
        tekst: '',
      };
    }
    render('#meldkop');
    return;
  }
  if (a === 'meldsluit') {
    closeMelden();
    return;
  }
  if (a === 'share') {
    const url = new URL(id, location.href).href;
    // Op een telefoon het deelmenu van het toestel, zodat je de link in een chat zet. Op een
    // computer is dat menu onhandig, en dan kopiëren we de link.
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      // Wie het menu sluit zonder te delen, krijgt een fout. Dat is geen probleem.
      navigator.share({ text: 'Kun je me helpen met deze vraag?', url }).catch(() => {});
      return;
    }
    const copy = navigator.clipboard
      ? navigator.clipboard.writeText(url).then(
          () => true,
          () => false,
        )
      : Promise.resolve(false);
    copy.then((copied) => {
      keepTyped();
      state.shared = { path: id, url, copied };
      render(copied ? undefined : '.share-link input');
      if (!copied) app.querySelector('.share-link input')?.select();
    });
    return;
  }
  if (a === 'boekfilters' || a === 'boekfiltersdone') {
    state.filtersOpen = a === 'boekfilters' && !state.filtersOpen;
    render(a === 'boekfiltersdone' ? '.found-count [role="status"]' : undefined);
    return;
  }
  if (a === 'para' || a === 'chapter' || a === 'uitdaging') {
    // Iets aanvinken maakt dit je boek. Alleen de pagina openen niet, want dat kan via een link zijn.
    update((p) => (p.mapping = state.view.id));
    const chapters = MAPPING[state.view.id].chapters;
    const paragraphs =
      a === 'chapter'
        ? chapters.find((c) => c.number === id).paragraphs
        : chapters.flatMap((c) => c.paragraphs).filter((p) => p.number === id);
    toggleStof(paragraphs.flatMap((p) => (a === 'uitdaging' ? p.uitdaging : p.skills)));
    render();
    return;
  }
  // Zet in Mijn stof en oefen (#25): het hoofdstuk komt in Mijn stof, als het er nog niet helemaal in staat, en
  // je gaat naar Mijn stof om te oefenen.
  if (a === 'chapteroefen') {
    update((p) => (p.mapping = state.view.id));
    const ids = MAPPING[state.view.id].chapters
      .find((c) => c.number === id)
      .paragraphs.flatMap((p) => p.skills);
    if (!allChosen(ids)) toggleStof(ids);
    go({ name: 'stof' });
    return;
  }
  if (a === 'topicpick') {
    toggleStof(
      basis(TOPIC[id].skills).map((k) => k.id),
      TOPIC[id].skills.map((k) => k.id),
    );
    render();
    return;
  }
  if (a === 'stofall') {
    setStof(ALL_IDS);
    render();
    return;
  }
  if (a === 'stofclear') {
    setStof([]);
    render('h1');
    return;
  }
  if (a === 'reset1') {
    state.confirmReset = true;
    render('[data-act="reset2"]');
    return;
  }
  if (a === 'reset0') {
    state.confirmReset = false;
    render('[data-act="reset1"]');
    return;
  }
  if (a === 'reset2') {
    resetProgress();
    forgetTests();
    stopTimer();
    state.prac = {};
    state.confirmReset = false;
    render();
    return;
  }
  if (a === 'exnext') {
    const ex = b.closest('.ex'),
      hid = ex.querySelector('li[hidden]');
    if (hid) hid.hidden = false;
    if (!ex.querySelector('li[hidden]')) {
      b.hidden = true;
      hid.tabIndex = -1;
      hid.focus();
    }
    return;
  }
  // Een andere vraag van dezelfde soort of mix, zonder dat de ronde verloren gaat.
  if (a === 'andere') {
    const s = state.view.name === 'stofoefen' ? stofTopic() : TOPIC[state.view.slug];
    state.prac[s.slug].menu = false;
    newQuestion(s);
    delete state.view.seed;
    history.replaceState(history.state, '', pathFor(state.view));
    render('#pq');
    return;
  }
  // Op een telefoon: het menu met de soorten vragen open of dicht.
  if (a === 'menu') {
    const st = state.prac[state.view.slug];
    st.vals = readVals(st.q, 'p');
    st.menu = !st.menu;
    render();
    return;
  }
  if (a === 'filter') {
    const s = TOPIC[state.view.slug],
      st = state.prac[s.slug];
    st.menu = false;
    st.filter = id ? Number(id) : null;
    newQuestion(s);
    state.view.soort = st.filter;
    delete state.view.seed;
    // Een andere keuze is geen nieuw scherm, dus de terugknop slaat die over.
    history.replaceState(history.state, '', pathFor(state.view));
    render();
    return;
  }
  if (a === 'scope') {
    const s = TOPIC[state.view.slug],
      st = state.prac[s.slug];
    st.menu = false;
    st.alle = !st.alle;
    st.filter = null;
    newQuestion(s);
    delete state.view.soort;
    delete state.view.seed;
    history.replaceState(history.state, '', pathFor(state.view));
    render('[data-act="scope"]');
    return;
  }
  if (a === 'hint') {
    const st = state.prac[state.view.slug];
    st.vals = readVals(st.q, 'p');
    st.hint = true;
    render('.hintb');
    return;
  }
  if (a === 'show') {
    const st = state.prac[state.view.slug];
    st.vals = readVals(st.q, 'p');
    let roll = null;
    if (st.first) {
      roll = recPoging(st, false, state.view.name === 'stofoefen');
      reeksPoging(st, false);
      telPoging(st, 'uitwerking');
      st.total++;
      st.first = false;
    }
    st.status = 'shown';
    st.msg = '';
    st.marks = st.q.mc ? { each: [String(st.vals[0]) === String(st.q.mc.a)], reveal: true } : null;
    render('.sol');
    rolKlaar(st, roll);
    return;
  }
  if (a === 'showsol') {
    state.prac[state.view.slug].sol = true;
    render('.sol');
    return;
  }
  if (a === 'len') {
    state.len = +id;
    render();
    return;
  }
  if (a === 'start') {
    // Een ander tabblad kan de stofkeuze net hebben veranderd. Dan eerst die onderwerpen laden.
    if (nogTeLaden().length) return render();
    // De id onderscheidt deze proeftoets van een die een ander tabblad begint. Zie storeTest().
    const id = Date.now();
    state.test = { id, items: buildTest(prog.stof, state.len), i: 0, spent: 0, since: null };
    saveTest();
    return go({ name: 'toets' });
  }
  if (a === 'tstop1' || a === 'tstop0') {
    if (!storeOrFollow()) return;
    state.test.confirmStop = a === 'tstop1';
    render(a === 'tstop1' ? '[data-act="tstop2"]' : '[data-act="tstop1"]');
    return;
  }
  if (a === 'klaarskip') {
    klaarLaden((m, c) => m.eindig(c));
    return;
  }
  if (a === 'tstop2') {
    if (!storeOrFollow()) return;
    stopTest();
    stopTimer();
    state.stopped = true;
    render('#stopped');
    return;
  }
  if (a === 'goto') {
    if (!storeOrFollow()) return;
    toQuestion(+id);
    render('#tq');
    return;
  }
  if (a === 'tprev') {
    if (!storeOrFollow()) return;
    toQuestion(state.test.i - 1);
    render('#tq');
    return;
  }
  if (a === 'tfin') {
    if (!storeOrFollow()) return;
    const done = (x) => fillState(x.q, x.vals) === 'ingevuld';
    if (!state.test.items.every(done) && !state.test.warn) {
      state.test.warn = true;
      render();
      return;
    }
    // De plaatjes staan in een eigen bestand. Lukt het laden niet, dan levert de proeftoets er geen op.
    // Hoogstens 2 seconden wachten: een traag netwerk houdt het inleveren niet tegen.
    await Promise.race([laadIconen().catch(() => {}), new Promise((r) => setTimeout(r, 2000))]);
    if (!state.test) return;
    finishTest(iconen);
    state.result.plaatjes?.forEach((p) => recIcoon(p.id));
    telToets(state.result.items);
    // Heeft de leerling een plaatje verdiend, dan eerst het scherm met de animatie (#341).
    const feest = !!state.result.plaatjes?.length;
    state.klaar = feest ? { eind: false } : null;
    return go({ name: feest ? 'toetsklaar' : 'toetsres' });
  }
});
app.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (e.target.id === 'tform') {
    if (!storeOrFollow()) return;
    // Op de laatste vraag is er geen knop Volgende, maar Enter verstuurt het formulier toch. Dan
    // blijft het antwoord bewaard en gaat de focus naar Inleveren, zonder al in te leveren.
    if (state.test.i === state.test.items.length - 1) {
      render('[data-act="tfin"]');
      return;
    }
    toQuestion(state.test.i + 1);
    render('#tq');
    focusOn('#tf0');
    return;
  }
  if (e.target.id === 'pform') {
    const s = state.view.name === 'stofoefen' ? stofTopic() : TOPIC[state.view.slug],
      st = state.prac[s.slug];
    if (st.status === 'right' || st.status === 'shown') {
      newQuestion(s);
      // De seed in het adres hoorde bij de vorige vraag.
      if (state.view.seed !== undefined) {
        delete state.view.seed;
        history.replaceState(history.state, '', pathFor(state.view));
      }
      render('#pq');
      // Staat de Rekenhulp open, dan wil de leerling rekenen en niet typen. De focus op het veld zou op een telefoon
      // het toetsenbord van het systeem openen, over het paneel heen.
      if (!state.rekenhulp.open) focusOn('#pf0');
      return;
    }
    const vals = readVals(st.q, 'p');
    st.vals = vals;
    if (empty(st.q, vals)) {
      st.status = 'wrong';
      st.msg = 'Vul eerst alle antwoorden in.';
      st.marks = null;
      render('#pfb');
      return;
    }
    const onleesbaar = unreadable(st.q, vals);
    if (onleesbaar) {
      st.status = 'wrong';
      st.msg = onleesbaar;
      st.marks = null;
      render('#pfb');
      return;
    }
    const c = checkAnswer(st.q, vals);
    // Het plaatje bij de vijfde goede staat in een eigen bestand. Dat is al geladen zodra het
    // oefenscherm opende; zo niet, dan wacht dit er eenmalig op. Dit staat voor de controle van
    // st.first, want bij een dubbele klik mag de poging maar één keer tellen.
    if (st.first && c.ok && (st.streak || 0) === 4 && !iconen) {
      const vraag = st.q;
      await laadIconen().catch(() => {});
      // Intussen kan de voortgang gewist zijn of kan er een andere vraag staan. Dan telt deze poging niet.
      if (state.prac[s.slug] !== st || st.q !== vraag) return;
    }
    let roll = null;
    if (st.first) {
      roll = recPoging(st, c.ok, s.mixed);
      reeksPoging(st, c.ok);
      telPoging(st, c.ok ? 'goed' : 'fout');
      st.total++;
      if (c.ok) st.right++;
      st.first = false;
    }
    st.marks = c;
    if (c.ok) {
      st.status = 'right';
      st.msg = 'Goed gedaan!';
    } else {
      st.status = 'wrong';
      const trap = findTrap(st.q, vals);
      telValkuil(st, trap);
      // Een melding is gewone tekst. Een wortel erin krijgt het getekende wortelteken (#331). Staat er in de
      // tussenstappen een regel die niet klopt (#393), dan staat ervoor welke.
      st.msg =
        (STAPPEN.melding?.(st.q, vals) || '') +
        (trap?.m ? wortelsIn(trap.m) : 'Nog niet goed. Probeer het nog eens, of bekijk de hint.');
    }
    render(c.ok ? '#nextq' : '#pfb');
    rolKlaar(st, roll);
  }
});
window.addEventListener('popstate', () => {
  // Een link naar een plek op hetzelfde scherm, zoals de video's, geeft ook dit signaal. Bouw het
  // scherm dan niet opnieuw op, want dan gaat wat je hebt ingevuld verloren.
  const { pathname, search } = location;
  if (pathFor(viewFor(pathname, search)) === pathFor(state.view)) return restoreScroll();
  leave();
  arrive('h1');
});
window.addEventListener(
  'scroll',
  () => {
    clearTimeout(scrollSave);
    scrollSave = setTimeout(saveScroll, 200);
  },
  { passive: true },
);
// Een telefoon kan een pagina op de achtergrond zonder waarschuwing afsluiten.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') keepTyped();
  runClock();
});
// Een ander tabblad heeft iets bewaard. Neem dat over, zodat beide tabbladen hetzelfde laten zien
// en het ene tabblad het werk van het andere niet overschrijft. Bij de proeftoets volgt dit tabblad
// het andere: een antwoord dat je daar invult, staat hier ook, en lever je daar in, dan ziet dit
// tabblad de uitslag. key is null als een ander tabblad alles heeft gewist.
// Wat je hier aan het invullen bent, blijft staan, en je blijft bij je eigen vraag. Dat gaat alleen
// via het geheugen: bewaren zou de proeftoets van het andere tabblad overschrijven.
window.addEventListener('storage', (e) => {
  const progress = e.key === STORE || e.key === null,
    tests = e.key === TEST_KEY || e.key === RESULT_KEY || e.key === null;
  if (!progress && !tests) return;
  const before = state.test,
    known = before && JSON.stringify(before.items[before.i].vals);
  readTyped();
  if (progress) load();
  if (tests) {
    loadTests();
    if (before && state.test && state.test.id === before.id) {
      const x = before.items[before.i];
      state.test.i = before.i;
      // Alleen wat je hier hebt veranderd, gaat voor op wat het andere tabblad bewaarde.
      if (JSON.stringify(x.vals) !== known) state.test.items[before.i].vals = x.vals;
    }
    if (!state.test) stopTimer();
  }
  render();
});
window.addEventListener('pagehide', () => {
  keepTyped();
  saveScroll();
});
/* Zo kan de browsertest (tests/browser.e2e.js) de juiste antwoorden en de tellen opvragen. Het
   script in de kop van een oefenscherm (scripts/build.js) kijkt er ook naar: is window.wiskundefit
   er bij load niet, dan is main.js niet gestart en komt de kop met het menu terug (#125). */
window.wiskundefit = { state, TOPICS, TOPIC, MAPPINGS, prog, go, sent, rd };
history.scrollRestoration = 'manual';
loadTests();
arrive();
