// Het tekenen bij een tekenvraag (#232): tikken, het toetsenbord en de knoppen. main.js laadt dit bestand pas als er
// een tekenvraag op het scherm staat, en roept na elke render() synchroniseer() aan.
//
// Wat de leerling tekent, staat als tekst in het verborgen veld van de vraag (zie tekenvragen.js). Zo bewaart en kijkt
// de site een tekening na zoals een getypt antwoord, en blijft ze staan als het scherm opnieuw wordt opgebouwd, zoals
// na een hint. Wat een tik of toets doet, staat ook in tekenvragen.js (tik per soort), zodat de tests het in Node
// draaien. Dit bestand onthoudt alleen wat bij het tekenen zelf hoort: waar de cursor van het toetsenbord staat en
// hoe ver de passer open staat, en bij een driehoek met de geodriehoek bij welk hoekpunt die ligt.
//
// Bediening zonder muis: bij alle soorten behalve de passer krijgt het rooster of de getallenlijn de focus, en dan
// verplaatsen de pijltjes een cursor en zet Enter of de spatie daar iets neer. Knoppen eronder doen hetzelfde. Bij de
// passer gaat alles met knoppen. Bij een hoek tekenen (hoektekenen) is er geen cursor: de pijltjes en de knoppen zetten
// de stip op de gradenboog een graad verder of terug, Page Up en Page Down tien graden. Wat er gebeurt, leest een
// schermlezer voor uit een eigen melding.
import { SOORTEN } from '../tekenvragen.js';
import { app, state } from './state.js';

// De tekenvraag op het scherm, in het oefenen of in een proeftoets, of null als er geen staat.
function delen() {
  const veld = app.querySelector('#pform input[data-teken], #tform input[data-teken]'),
    svg = app.querySelector('svg[data-teken]');
  if (!veld || !svg) return null;
  const pfx = veld.id[0],
    q =
      pfx === 't'
        ? state.test?.items[state.test.i]?.q
        : state.prac[state.view.name === 'stofoefen' ? 'mijn-stof' : state.view.slug]?.q;
  if (!q?.teken) return null;
  return {
    veld,
    svg,
    q,
    t: q.teken,
    S: SOORTEN[q.teken.soort],
    pfx,
    laag: svg.querySelector('.getekend'),
    knoppen: veld.closest('.fields').querySelector('.teken-knoppen'),
    dicht: veld.disabled,
  };
}

// Wat bij het tekenen van één vraag hoort. Bij een andere vraag begint het opnieuw. nagekeken is de tekening zoals
// die werd nagekeken: alleen zolang de tekening zo is, staat erin wat er fout was.
let ui = {};
function onthoud(g) {
  const vraag = `${g.pfx} ${g.q.seed} ${JSON.stringify(g.t)}`;
  if (ui.vraag !== vraag) ui = { vraag, cursor: null, straal: 3, nagekeken: null, actief: 0 };
}

// Een melding die een schermlezer voorleest. Die staat buiten het scherm van main.js, zodat hij er al is als er tekst
// in komt, ook nadat render() het scherm opnieuw opbouwt.
let melding = null;
function zeg(tekst) {
  // Dezelfde tekst twee keer achter elkaar leest een schermlezer niet voor. Daarom wisselt er een spatie aan het eind.
  melding.textContent = melding.textContent === tekst ? `${tekst} ` : tekst;
}

// Waar de pijltjes de cursor heen zetten: x en y, met y omhoog.
const PIJL = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};
const KNOP_PIJL = { links: [-1, 0], rechts: [1, 0], omhoog: [0, 1], omlaag: [0, -1] };
// Met een cursor in het rooster of op de getallenlijn: bij alle soorten behalve de passer, die gaat met knoppen, en een
// hoek tekenen, waar de stip zelf verschuift.
const metGraden = (g) => g.t.soort === 'hoektekenen';
const metRooster = (g) => g.t.soort !== 'passer' && !metGraden(g);
// Met de figuur zelf, met de focus erop: alles behalve de passer.
const metToetsen = (g) => g.t.soort !== 'passer';
// Hoeveel graden de pijltjes en Page Up en Page Down de stip verzetten.
const GRADEN = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
  PageUp: 10,
  PageDown: -10,
};
const KNOP_GRADEN = { min10: -10, min1: -1, plus1: 1, plus10: 10 };
const HULP = {
  kubus:
    'Tik op een punt van het rooster om het volgende hoekpunt te zetten. Tik je op een gezet punt, dan haal je het weg.',
  uitslag: 'Tik op een hokje om het te kleuren. Tik je nog een keer, dan is het weer leeg.',
  roosterpunten:
    'Tik op een roosterpunt om het te zetten. Tik je op een gezet punt, dan haal je het weg. De volgorde maakt niet uit.',
  grafiekpunten:
    'Tik op een punt van het rooster om daar een punt te zetten. Tik je op een gezet punt, dan haal je het weg. De volgorde maakt niet uit.',
  tweelijnen:
    'Kies grafiek A of B en tik op punten van die grafiek: twee zijn genoeg. Door je punten komt vanzelf een lijn. Tik je op een gezet punt van de gekozen grafiek, dan haal je het weg.',
  pijl: 'Tik op het getal waar de pijl begint, en daarna op het getal waar hij eindigt. Tik je op een gezet punt, dan haal je het weg.',
  lijndoorpunt:
    'Tik op een punt van het rooster. De lijn gaat dan door het gegeven punt en het punt waarop je tikt. Tik je op een ander punt, dan verplaatst de lijn. Tik je nog een keer op hetzelfde punt, dan haal je de lijn weg.',
  hoektekenen:
    'Tik op de gradenboog om een stip te zetten. Het been gaat door het hoekpunt en de stip. Onder de figuur zie je de stip vergroot: tik daar om hem precies te zetten, of verzet hem met de knoppen.',
  passer: (L) =>
    `Stel de passer in met − en +. Zet hem in ${L[0]} of ${L[1]} met de knop, of tik in de figuur op ${L[0]} of ${L[1]}. Tik daarna op het snijpunt van de boogjes, of kies de knop voor ${L[2]}.`,
};
const TOETSEN = (g) =>
  metGraden(g)
    ? ' Met het toetsenbord: zet de focus op de figuur. Pijltje rechts of omhoog maakt de hoek 1 graad groter, pijltje links of omlaag 1 graad kleiner, en Page Up en Page Down doen 10 graden.'
    : ` Met het toetsenbord: zet de focus op ${g.t.soort === 'pijl' ? 'de getallenlijn' : 'het rooster'}, en gebruik de pijltjes en Enter.`;

const knop = (g, naam, tekst, label) =>
  `<button class="btn" type="button" id="${g.pfx}tk-${naam}" data-teken-knop="${naam}"${label ? ` aria-label="${label}"` : ''}>${tekst}</button>`;
function knoppenHTML(g) {
  const p = g.pfx,
    L = g.t.L,
    stap = `<p class="small" id="${p}tk-stap"></p>`,
    wis = `<div class="row">${knop(g, 'wis', 'Wis alles').replace('class="btn"', 'class="btn quiet"')}</div>`,
    uitleg = `<p class="sr" id="${p}tk-uitleg"></p>`;
  if (g.t.soort === 'passer')
    return `${stap}<div class="row" role="group" aria-labelledby="${p}tk-pl"><span id="${p}tk-pl">Passer</span>${knop(g, 'kleiner', '−', 'Passer kleiner')}<b id="${p}tk-straal"></b>${knop(g, 'groter', '+', 'Passer groter')}</div><div class="row">${knop(g, 'a', `Passer in ${L[0]}`)}${knop(g, 'b', `Passer in ${L[1]}`)}${knop(g, 'c', `${L[2]} op het snijpunt`)}</div>${wis}<p class="small muted">${HULP.passer(L)}</p>${uitleg}`;
  if (metGraden(g)) {
    const geo =
      g.t.g.length > 1
        ? // Als chips, zoals de keuze van een soort vraag: dan zie je welke is gekozen (aria-pressed).
          `<div class="chips" role="group" aria-label="Geodriehoek">${[0, 1].map((k) => knop(g, `geo${k}`, `Geodriehoek bij ${L[k]}`).replace('class="btn"', 'class="chip"')).join('')}</div>`
        : '';
    const stel = [
      ['min10', '−10°', 'Hoek 10 graden kleiner'],
      ['min1', '−1°', 'Hoek 1 graad kleiner'],
      ['plus1', '+1°', 'Hoek 1 graad groter'],
      ['plus10', '+10°', 'Hoek 10 graden groter'],
    ]
      .map(([naam, tekst, label]) => knop(g, naam, tekst, label))
      .join('');
    return `${stap}${geo}<div class="row" role="group" aria-label="Stip verzetten">${stel}</div>${wis}<p class="small muted">${HULP.hoektekenen}</p>${uitleg}`;
  }
  // Op een getallenlijn kan de cursor alleen naar links en naar rechts.
  const lijn = g.t.soort === 'pijl',
    pijlen = `<div class="row" role="group" aria-label="Cursor ${lijn ? 'op de getallenlijn' : 'in het rooster'}">${knop(g, 'links', '←', 'Cursor naar links')}${lijn ? '' : knop(g, 'omhoog', '↑', 'Cursor omhoog') + knop(g, 'omlaag', '↓', 'Cursor omlaag')}${knop(g, 'rechts', '→', 'Cursor naar rechts')}${knop(g, 'zet', g.t.soort === 'uitslag' ? 'Kleur hokje' : 'Zet punt')}</div>`;
  // Als chips, zodat je ziet welke grafiek je tekent (aria-pressed).
  const keuze =
    g.t.soort === 'tweelijnen'
      ? `<div class="chips" role="group" aria-label="Welke grafiek teken je?">${['A', 'B'].map((naam, k) => knop(g, `lijn${k}`, `Grafiek ${naam}`).replace('class="btn"', 'class="chip"')).join('')}</div>`
      : '';
  return `${stap}${keuze}${pijlen}${wis}<p class="small muted">${HULP[g.t.soort]}</p>${uitleg}`;
}

// Tekent wat er nu in het veld staat, en zet de teksten bij de knoppen goed.
function bijwerken(g) {
  const st = g.S.lees(g.t, g.veld.value),
    fout = g.veld.closest('.fld').classList.contains('no') && g.veld.value === ui.nagekeken,
    cursor = !g.dicht && metRooster(g) ? ui.cursor : null;
  g.laag.innerHTML = g.S.laag(g.t, st, { fout, cursor, actief: ui.actief });
  const tekst = `${g.S.desc(g.t)} ${g.S.staat(g.t, st, ui.actief)}`;
  if (g.dicht || !metToetsen(g)) g.svg.setAttribute('aria-label', tekst);
  if (g.dicht) return;
  // Een tik vlak na render(), voordat synchroniseer() er was: dan staan de knoppen er nog niet.
  if (!g.knoppen.firstChild) g.knoppen.innerHTML = knoppenHTML(g);
  const deel = (naam) => document.getElementById(`${g.pfx}tk-${naam}`);
  deel('stap').textContent = g.S.stap(g.t, st, ui.actief);
  deel('uitleg').textContent = metToetsen(g)
    ? `${tekst}${cursor ? ` De cursor staat ${g.S.plek(g.t, st, cursor, ui.actief)}.` : ''} ${HULP[g.t.soort]}${TOETSEN(g)}`
    : tekst;
  if (metGraden(g) && g.t.g.length > 1)
    for (const k of [0, 1]) deel(`geo${k}`).setAttribute('aria-pressed', String(ui.actief === k));
  if (g.t.soort === 'tweelijnen')
    for (const k of [0, 1]) deel(`lijn${k}`).setAttribute('aria-pressed', String(ui.actief === k));
  if (g.t.soort === 'passer') {
    deel('straal').textContent = `${String(ui.straal).replace('.', ',')} cm`;
    deel('c').disabled = !g.S.snijpunt(g.t, st);
  }
  if (metRooster(g)) {
    const bezet = cursor && g.S.bezet(g.t, st, cursor, ui.actief);
    deel('zet').textContent =
      g.t.soort !== 'uitslag'
        ? bezet
          ? 'Haal weg'
          : 'Zet punt'
        : bezet
          ? 'Maak hokje leeg'
          : 'Kleur hokje';
  }
}

// Na elke render(): het scherm is opnieuw opgebouwd, dus de knoppen en de tekening komen er weer bij. De eerste keer
// komen ook de melding en het luisteren naar tikken en toetsen erbij. Dat staat niet bovenaan dit bestand, want in
// Node, waar de tests en de build de schermen importeren, is er geen pagina.
function synchroniseer() {
  const g = delen();
  if (!g) return;
  if (!melding) {
    melding = document.createElement('p');
    melding.className = 'sr';
    melding.setAttribute('aria-live', 'polite');
    document.body.append(melding);
    luister();
  }
  onthoud(g);
  if (!g.dicht) {
    g.svg.classList.add('tekenbaar');
    if (metToetsen(g)) {
      g.svg.setAttribute('role', 'application');
      g.svg.setAttribute('tabindex', '0');
      g.svg.setAttribute(
        'aria-label',
        g.t.soort === 'pijl'
          ? 'Getallenlijn om een pijl op te tekenen'
          : metGraden(g)
            ? 'Geodriehoek om een hoek te tekenen'
            : 'Rooster om in te tekenen',
      );
      g.svg.setAttribute('aria-describedby', `${g.pfx}tk-uitleg`);
    }
    g.knoppen.innerHTML = knoppenHTML(g);
  }
  bijwerken(g);
}

// Verwerkt een stap uit tekenvragen.js: de nieuwe tekening in het veld, en de zin voor een schermlezer.
function pas(g, { st, zin, actief }) {
  if (actief != null) ui.actief = actief;
  g.veld.value = g.S.schrijf(g.t, st);
  bijwerken(g);
  zeg(zin);
}
const huidig = (g) => g.S.lees(g.t, g.veld.value);
function zetBijCursor(g) {
  if (!ui.cursor) ui.cursor = g.S.start(g.t);
  pas(g, g.S.tik(g.t, huidig(g), ui.cursor, ui.actief));
}
function beweeg(g, richting) {
  ui.cursor = ui.cursor ? g.S.verder(g.t, ui.cursor, richting) : g.S.start(g.t);
  bijwerken(g);
  zeg(`Cursor ${g.S.plek(g.t, huidig(g), ui.cursor, ui.actief)}.`);
}
// Een tik in de figuur, omgerekend naar het rooster, ook als de figuur op het scherm kleiner is.
function tik(g, e) {
  const r = g.svg.getBoundingClientRect(),
    vb = g.svg.viewBox.baseVal,
    p = g.S.terug(
      g.t,
      ((e.clientX - r.left) * vb.width) / r.width,
      ((e.clientY - r.top) * vb.height) / r.height,
    );
  if (!p) return;
  if (g.t.soort === 'passer') return pas(g, g.S.tik(g.t, huidig(g), p, ui.straal));
  if (metGraden(g)) return pas(g, g.S.tik(g.t, huidig(g), p, ui.actief));
  if (ui.cursor) ui.cursor = p;
  pas(g, g.S.tik(g.t, huidig(g), p, ui.actief));
}
function knopActie(g, naam) {
  const st = huidig(g);
  if (KNOP_PIJL[naam]) return beweeg(g, KNOP_PIJL[naam]);
  if (KNOP_GRADEN[naam]) return pas(g, g.S.stel(g.t, st, ui.actief, KNOP_GRADEN[naam]));
  if (naam === 'geo0' || naam === 'geo1') return pas(g, g.S.leg(g.t, st, +naam[3]));
  if (naam === 'lijn0' || naam === 'lijn1') {
    ui.actief = +naam[4];
    bijwerken(g);
    return zeg(g.S.stap(g.t, huidig(g), ui.actief));
  }
  if (naam === 'zet') return zetBijCursor(g);
  if (naam === 'wis') {
    ui.actief = 0;
    g.veld.value = '';
    bijwerken(g);
    return zeg('Alles gewist.');
  }
  if (naam === 'kleiner' || naam === 'groter') {
    ui.straal = Math.min(9, Math.max(0.5, ui.straal + (naam === 'groter' ? 0.5 : -0.5)));
    bijwerken(g);
    return zeg(`Passer ${String(ui.straal).replace('.', ',')} cm.`);
  }
  if (naam === 'a' || naam === 'b')
    return pas(g, g.S.boog(g.t, st, naam === 'b' ? 1 : 0, ui.straal));
  if (naam === 'c') pas(g, g.S.opSnijpunt(g.t, st));
}

function luister() {
  app.addEventListener('click', (e) => {
    const g = delen();
    if (!g || g.dicht) return;
    const k = e.target.closest('[data-teken-knop]');
    if (k && g.knoppen.contains(k)) return knopActie(g, k.dataset.tekenKnop);
    if (e.target.closest('svg[data-teken]') === g.svg) tik(g, e);
  });
  app.addEventListener('keydown', (e) => {
    const g = delen();
    if (!g || g.dicht || e.target !== g.svg || !metToetsen(g)) return;
    if (metGraden(g)) {
      if (GRADEN[e.key]) {
        e.preventDefault();
        pas(g, g.S.stel(g.t, huidig(g), ui.actief, GRADEN[e.key]));
      }
      return;
    }
    if (PIJL[e.key]) {
      e.preventDefault();
      beweeg(g, PIJL[e.key]);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      zetBijCursor(g);
    }
  });
  // Met de focus op het rooster verschijnt de cursor.
  app.addEventListener('focusin', (e) => {
    const g = delen();
    if (!g || g.dicht || e.target !== g.svg || ui.cursor || !metRooster(g)) return;
    ui.cursor = g.S.start(g.t);
    bijwerken(g);
  });
  // Voordat main.js het antwoord nakijkt, onthouden welke tekening dat is. Met capture, zodat dit eerst gebeurt.
  app.addEventListener(
    'submit',
    () => {
      const g = delen();
      if (g) ui.nagekeken = g.veld.value;
    },
    true,
  );
}

export { synchroniseer };
