// De Rekenhulp (#18): een paneel onderaan het oefenscherm om iets uit te rekenen en de uitkomst over te nemen in het
// veld waar je mee bezig bent. Het laadt pas bij de eerste klik op de knop (main.js), zodat het eerste bezoek niet
// zwaarder wordt. Het rekenen zelf staat in rekenen.js; hier staat alleen wat met het scherm te maken heeft.
//
// Het paneel staat buiten #app, want render() vervangt #app bij elke nieuwe vraag en het paneel moet blijven staan.
// main.js roept `synchroniseer()` aan na elke render(). Wat de leerling intikt staat in state.rekenhulp.
//
// Twee tabbladen: Rekenen, en Toetsenbord om een antwoord rechtstreeks in het veld te typen. Zolang de Rekenhulp open
// staat, krijgen de velden `inputmode="none"`: het toetsenbord van het systeem zou anders over het paneel komen. Een
// tik in een veld brengt een telefoon naar het tabblad Toetsenbord. Een fysiek toetsenbord werkt gewoon door.
//
// Bijna elke vraag heeft een derde tabblad, Stappen (#32, #393): een vak voor je tussenstappen, een stap per regel, en
// Neem over, dat de laatste regel letterlijk in een antwoordveld zet. Niet bij een veld voor een uitdrukking (wel bij
// een formule van één regel), dat al een
// eigen vak voor stappen heeft (#319). Het tabblad staat in rekenhulp-stappen.js, dat pas laadt als de leerling het
// opent, of bij een vraag waarvan de site de tussenstappen nakijkt. Een tabblad dat er alleen bij sommige vragen is,
// werkt via TABS en tabs().
//
// Bewust niet: afronden of een breuk maken. De leerling rondt zelf af en maakt zelf een breuk.
import { UITDRUKKING } from '../math.js';
import { plakbaar, uitkomst, wisselTeken } from '../rekenen.js';
import { oefModus } from './oef-modus.js';
import { state } from './state.js';

const h = () => state.rekenhulp;

// Zes kolommen, vier rijen, met een grote =. Behalve bij de simpele Rekenhulp komt er een rij met vijf functies
// bovenaan (ANS is dubbel breed), die hangt af van het niveau van de vraag (rek, zie rekNiveau in question-form.js).
// [tekst, waarde, soort, naam voor een schermlezer]
const BASIS = [
  ['7'], ['8'], ['9'], ['÷', '÷', 'op', 'gedeeld door'], ['⌫', 'WIS', 'fn', 'Wis het laatste teken'], ['C', 'C', 'fn', 'Wis alles'],
  ['4'], ['5'], ['6'], ['×', '×', 'op', 'keer'], ['(', '(', 'fn', 'haakje openen'], [')', ')', 'fn', 'haakje sluiten'],
  ['1'], ['2'], ['3'], ['−', '−', 'op', 'min'], ['=', '=', 'go rh-groot', 'is gelijk aan'],
  ['0'], [',', ',', '', 'komma'], ['±', 'TEKEN', 'op', 'Maak negatief, of weer positief'], ['+', '+', 'op', 'plus'],
]; // prettier-ignore
const KWADRAAT = ['x²', '²', 'fn', 'kwadraat'];
const WORTEL = ['√', '√', 'fn', 'wortel'];
const ANS = ['ANS', 'ANS', 'fn rh-dubbel', 'vorige uitkomst'];
// Goniometrie (#359), altijd in graden. Een toets zet de functie met een haakje openen in de som, zoals tan(, want
// tan⁻¹(19÷50) is wat anders dan tan⁻¹ 19 ÷ 50. Het haakje sluiten mag de leerling vergeten: dat doet rekenen.js.
const GONIO = { sin: 'sinus', cos: 'cosinus', tan: 'tangens' };
const functie = (f, inverse = false) =>
  inverse ? [`${f}⁻¹`, `${f}⁻¹(`, 'fn', `inverse ${GONIO[f]}`] : [f, `${f}(`, 'fn', GONIO[f]];
// De toets 2nd zet sin, cos en tan om in hun inverse, zoals op een rekenmachine. Hij staat aan tot je een van die
// toetsen gebruikt, of hem weer uitzet.
const TWEEDE = ['2nd', '2ND', 'fn rh-2nd', 'tweede functie: inverse'];
// De rij boven de cijfers, per niveau. Altijd vijf toetsen, zodat het paneel niet hoger wordt op een telefoon.
const RIJ = {
  simpel: [],
  uitgebreid: [KWADRAAT, WORTEL, ['xʸ', '^', 'fn', 'macht'], ['π', 'π', 'fn', 'pi'], ANS],
  tan: [functie('tan'), functie('tan', true), WORTEL, KWADRAAT, ANS],
  sin: [functie('sin'), functie('sin', true), WORTEL, KWADRAAT, ANS],
  cos: [functie('cos'), functie('cos', true), WORTEL, KWADRAAT, ANS],
  goni: [functie('sin'), functie('cos'), functie('tan'), TWEEDE, ANS],
};
// De toetsen van het tabblad Rekenen bij een niveau. Bij een onbekend niveau de uitgebreide. Een functietoets die 2nd
// omzet, krijgt data-f met de naam van de functie.
function rekenToetsenHTML(niveau) {
  const rij = (RIJ[niveau] ?? RIJ.uitgebreid).map((t) => {
    const html = toets(t);
    if (t === TWEEDE) return html.replace('<button', '<button aria-pressed="false"');
    const f = /^(sin|cos|tan)\($/.exec(t[1]);
    return niveau === 'goni' && f ? html.replace('<button', `<button data-f="${f[1]}"`) : html;
  });
  return rij.join('') + BASIS.map(toets).join('');
}

// Het tabblad Toetsenbord: cijfers, komma, min, breukstreep en spatie (voor een gemengd getal). De waarde begint met V:
// zodat het niet voor een toets van het rekenen wordt aangezien. Volgende veld en Controleer staan onder beide tabbladen.
const INVOER = [
  ['7'], ['8'], ['9'], ['⌫', 'WIS', 'fn', 'Wis het laatste teken'],
  ['4'], ['5'], ['6'], ['±', 'TEKEN', 'op', 'Maak negatief, of weer positief'],
  ['1'], ['2'], ['3'], [',', ',', '', 'komma'],
  ['0'], ['/', '/', 'fn', 'breukstreep'], ['␣', ' ', 'fn', 'spatie, voor een gemengd getal'],
  ['Leeg', 'LEEG', 'fn', 'Maak het veld leeg'],
].map(([tekst, waarde, soort, naam]) => [tekst, `V:${waarde ?? tekst}`, soort, naam]); // prettier-ignore
// Het tabblad Toetsenbord bij een veld waarin je een hele berekening typt (#262): cijfers, rekentekens en haakjes.
const REKEN = [
  ['7'], ['8'], ['9'], ['+', '+', 'op', 'plus'], ['⌫', 'WIS', 'fn', 'Wis het laatste teken'],
  ['4'], ['5'], ['6'], ['−', '-', 'op', 'min'], ['(', '(', 'fn', 'haakje openen'],
  ['1'], ['2'], ['3'], ['·', '*', 'op', 'keer'], [')', ')', 'fn', 'haakje sluiten'],
  ['0'], [':', ':', 'op', 'gedeeld door'], ['Leeg', 'LEEG', 'fn rh-breed', 'Maak het veld leeg'],
].map(([tekst, waarde, soort, naam]) => [tekst, `V:${waarde ?? tekst}`, soort, naam]); // prettier-ignore
// Bij twee getallen met + of − (#338): ook een komma, maar geen keer, delen of haakjes.
const SOM = [
  ['7'], ['8'], ['9'], ['+', '+', 'op', 'plus'], ['⌫', 'WIS', 'fn', 'Wis het laatste teken'],
  ['4'], ['5'], ['6'], ['−', '-', 'op', 'min'], [',', ',', '', 'komma'],
  ['1'], ['2'], ['3'], ['0'], ['Leeg', 'LEEG', 'fn', 'Maak het veld leeg'],
].map(([tekst, waarde, soort, naam]) => [tekst, `V:${waarde ?? tekst}`, soort, naam]); // prettier-ignore
// Het tabblad Toetsenbord bij een veld voor een uitdrukking (#304): cijfers, rekentekens, breukstreep, macht, wortel,
// haakjes, een spatie voor een gemengd getal, een nieuwe regel voor de volgende stap (#319) en de letters uit de
// vraag (die komen er in uitdrukkingToetsen bij).
const UITDR = [
  ['7'], ['8'], ['9'], ['+', '+', 'op', 'plus'], ['−', '-', 'op', 'min'], ['⌫', 'WIS', 'fn', 'Wis het laatste teken'],
  ['4'], ['5'], ['6'], ['·', '*', 'op', 'keer'], ['/', '/', 'op', 'breukstreep'], ['(', '(', 'fn', 'haakje openen'],
  ['1'], ['2'], ['3'], ['^', '^', 'fn', 'macht'], ['√', '√', 'fn', 'wortel'], [')', ')', 'fn', 'haakje sluiten'],
  ['0'], [',', ',', '', 'komma'], ['␣', ' ', 'fn', 'spatie, voor een gemengd getal'], ['↵', 'REGEL', 'fn', 'nieuwe regel, voor de volgende stap'],
]; // prettier-ignore
// De toetsen bij een uitdrukking, met de letters erachter. Leeg vult de rest van de onderste rij, of staat op een eigen
// rij als die vol is.
// Een formule (#336) is één regel: daar is de toets voor een nieuwe regel er niet.
function uitdrukkingToetsen(letters, eenRegel = false) {
  const lijst = [
    ...UITDR.filter((t) => !eenRegel || t[1] !== 'REGEL'),
    ...[...letters].map((l) => [`<span class="v">${l}</span>`, l, '', l]),
  ];
  const rest = 6 - (lijst.length % 6);
  const leeg = toets(['Leeg', 'V:LEEG', 'fn', 'Maak het veld leeg']);
  return (
    lijst
      .map(([tekst, waarde, soort, naam]) => toets([tekst, `V:${waarde ?? tekst}`, soort, naam]))
      .join('') + leeg.replace('<button', `<button style="grid-column: span ${rest}"`)
  );
}
// Een berekening zoals een schermlezer hem voorleest: ·, : en de haakjes als woord, want haakjes leest een
// schermlezer meestal niet voor.
const uitspraak = (t) =>
  t
    .replace(/·/g, ' keer ')
    .replace(/:/g, ' gedeeld door ')
    .replace(/\(/g, ' haakje openen ')
    .replace(/\)/g, ' haakje sluiten ')
    .replace(/\//g, ' gedeeld door ')
    .replace(/\^/g, ' tot de macht ')
    .replace(/²/g, ' kwadraat ')
    .replace(/√/g, ' wortel ')
    .replace(/∛/g, ' derdemachtswortel ')
    .replace(/±/g, ' plus of min ')
    .replace(/=/g, ' is ')
    .replace(/ +/g, ' ')
    .trim();

let paneel = null; // Het paneel, zodra het er is.
let melding = null; // Het gebied dat een schermlezer voorleest.
let rekenToetsen = null; // Welke toetsen het tabblad Toetsenbord heeft: '' (een getal), 'reken' of 'u' en de letters.
const uitdrukking = () => !!rekenToetsen && rekenToetsen[0] === 'u';

const toets = ([tekst, waarde, soort, naam]) =>
  `<button class="rh-toets${soort ? ` ${soort}` : ''}" type="button" data-k="${waarde ?? tekst}"${naam ? ` aria-label="${naam}"` : ''}>${tekst}</button>`;

// De velden van de vraag waar de uitkomst in kan: de tekstvelden, in de volgorde van het scherm.
// Een vergrendeld veld, na Toon uitwerking, telt niet mee.
const velden = () => [
  ...document.querySelectorAll(
    '#pform .fld input[type="text"]:not(:disabled), #pform .fld textarea:not(:disabled)',
  ),
];
// De naam van een veld: de label voor een schermlezer, anders de tekst ervoor (zonder de eenheid erachter).
function veldNaam(el) {
  const pre = [...(el.closest('label')?.children ?? [])].find(
    (c) => c.tagName === 'SPAN' && !c.classList.contains('fin'),
  );
  return (el.getAttribute('aria-label') || pre?.textContent || '').trim();
}

function zeg(tekst) {
  // Eerst leeg, zodat dezelfde tekst twee keer achter elkaar ook twee keer wordt voorgelezen.
  melding.textContent = '';
  setTimeout(() => (melding.textContent = tekst), 30);
}

function maak() {
  paneel = document.createElement('section');
  paneel.id = 'rekenhulp';
  paneel.className = 'rh';
  paneel.setAttribute('aria-label', 'Rekenhulp');
  paneel.hidden = true;
  paneel.innerHTML = `<div class="rh-kop">
      <h2 class="sr" id="rh-titel" tabindex="-1">Rekenhulp</h2>
      <div class="rh-tabs" role="tablist" aria-label="Onderdeel van de rekenhulp">
        <button class="rh-tab" role="tab" id="rh-tab-rekenen" aria-controls="rh-pan-rekenen" data-k="TAB:rekenen">Rekenen</button>
        <button class="rh-tab" role="tab" id="rh-tab-toetsenbord" aria-controls="rh-pan-toetsenbord" data-k="TAB:toetsenbord">Toetsenbord</button>
        <button class="rh-tab" role="tab" id="rh-tab-stappen" data-k="TAB:stappen" hidden>Stappen</button>
      </div>
      <button class="rh-klap" type="button" data-k="KLAP" id="rh-klap" aria-expanded="true" aria-label="Klap de toetsen in"><svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 6.500 8 10.500l4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <button class="rh-sluit" type="button" data-k="SLUIT" aria-label="Sluit de rekenhulp">✕</button>
    </div>
    <div class="rh-panelen">
      <div class="rh-pan" role="tabpanel" id="rh-pan-rekenen" aria-labelledby="rh-tab-rekenen">
        <div class="rh-rij">
          <button class="rh-dk rh-neem" type="button" data-k="NEEM" id="rh-neem"><span>Neem over</span><small id="rh-doel"></small></button>
          <div class="rh-scherm">
            <div class="rh-som" id="rh-som"></div>
            <div class="rh-uit" id="rh-uit"></div>
          </div>
        </div>
        <div class="rh-toetsen" id="rh-toetsen"></div>
      </div>
      <div class="rh-pan rh-invoer" role="tabpanel" id="rh-pan-toetsenbord" aria-labelledby="rh-tab-toetsenbord">
        <div class="rh-rij">
          <div class="rh-dk rh-dkvak"><span>Typ in</span><small id="rh-invnaam"></small></div>
          <div class="rh-scherm">
            <div class="rh-som" id="rh-invwaarde"></div>
          </div>
        </div>
        <div class="rh-invtoetsen" id="rh-invtoetsen"></div>
      </div>
    </div>
    <div class="rh-actie">
      <button class="rh-vol" type="button" data-k="V:VOLGENDE" aria-label="Naar het volgende veld">Volgende veld</button>
      <button class="rh-con" type="button" data-k="V:CONTROLEER">Controleer</button>
    </div>`;
  document.body.append(paneel);
  // Buiten het paneel, want een gebied in een verborgen paneel wordt niet voorgelezen, ook niet "Rekenhulp dicht."
  melding = document.createElement('p');
  melding.className = 'sr';
  melding.setAttribute('role', 'status');
  document.body.append(melding);
  paneel.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-k]');
    if (b) druk(b.dataset.k);
  });
  paneel.addEventListener('keydown', toetsenbord);
  // Het veld waar de leerling in klikt, is het veld voor de volgende uitkomst.
  document.addEventListener('focusin', (e) => {
    const i = velden().indexOf(e.target);
    if (i < 0) return;
    if (i !== h().doel) {
      h().doel = i;
      markeerDoel();
      teken();
    }
    // Op een telefoon is een tik in een veld de wens om te typen.
    if (h().open && matchMedia('(pointer: coarse)').matches) zetTab('toetsenbord');
  });
  // Typt de leerling zelf in het veld, dan staat dat ook in de kop van het paneel.
  document.addEventListener('input', (e) => {
    if (velden().includes(e.target)) teken();
  });
  // Verandert de hoogte, bijvoorbeeld door een ander niveau, dan krijgt de pagina meer of minder ruimte.
  if (window.ResizeObserver) new ResizeObserver(() => h().open && zetRuimte()).observe(paneel);
}

function bouwToetsen() {
  const rek = document.getElementById('pform')?.dataset.rek;
  h().niveau = RIJ[rek] ? rek : 'uitgebreid';
  h().tweede = false;
  paneel.querySelector('#rh-toetsen').innerHTML = rekenToetsenHTML(h().niveau);
  paneel.classList.toggle('rh-uitgebreid', h().niveau !== 'simpel');
}

// Zet 2nd aan of uit: sin, cos en tan worden sin⁻¹, cos⁻¹ en tan⁻¹, of weer terug. De knoppen blijven staan, zodat
// de focus op 2nd blijft.
function zetTweede(aan) {
  h().tweede = aan;
  paneel.querySelector('#rh-toetsen [data-k="2ND"]')?.setAttribute('aria-pressed', String(aan));
  for (const b of paneel.querySelectorAll('#rh-toetsen [data-f]')) {
    const [tekst, waarde, , naam] = functie(b.dataset.f, aan);
    b.textContent = tekst;
    b.dataset.k = waarde;
    b.setAttribute('aria-label', naam);
  }
}

// Wat er op het scherm van de rekenhulp staat: de som, en de uitkomst of een melding.
function teken() {
  const r = uitkomst(h().som, h().ans);
  paneel.querySelector('#rh-som').textContent = h().som || '0';
  const uit = paneel.querySelector('#rh-uit');
  // Een som die nog niet af is, zoals 5+, is geen fout. Een melding komt pas als de leerling = drukt.
  uit.textContent = r?.tekst ? `= ${r.tekst}` : (h().fout ?? '');
  uit.classList.toggle('fout', !r?.tekst && !!h().fout);
  const lijst = velden();
  // In een vak voor twee getallen (#338) past geen uitkomst: daar staat Neem over uit.
  paneel.querySelector('#rh-neem').disabled =
    !r?.tekst || !lijst.length || !!lijst[h().doel]?.hasAttribute('data-som');
  // Wat de leerling typte komt als tekst in het paneel, nooit als HTML.
  const veld = lijst[h().doel];
  const doel = veld
    ? `${veldNaam(veld)}${lijst.length > 1 ? ` (${h().doel + 1}/${lijst.length})` : ''}`
    : '';
  paneel.querySelector('#rh-doel').textContent = doel;
  paneel.querySelector('#rh-invnaam').textContent = doel;
  // Bij een uitdrukking met stappen (#319) staan de stappen op één rij, met = ertussen. Zo zie je ook een nieuwe
  // regel.
  paneel.querySelector('#rh-invwaarde').textContent = (veld?.value || '').split('\n').join(' = ');
  // Bij een veld voor een berekening krijgt het tabblad Toetsenbord rekentekens en haakjes, en bij een uitdrukking ook
  // de letters, de macht, de wortel en de breukstreep.
  const soort = veld?.hasAttribute('data-uitdrukking')
    ? `u${veld.dataset.uitdrukking}${veld.dataset.formule || veld.hasAttribute('data-product') ? '!' : ''}`
    : veld?.hasAttribute('data-berekening')
      ? 'reken'
      : veld?.hasAttribute('data-som')
        ? 'som'
        : '';
  if (soort !== rekenToetsen) {
    rekenToetsen = soort;
    const vak = paneel.querySelector('#rh-invtoetsen');
    vak.innerHTML = uitdrukking()
      ? uitdrukkingToetsen(soort.slice(1).replace('!', ''), soort.endsWith('!'))
      : (soort === 'som' ? SOM : soort ? REKEN : INVOER).map(toets).join('');
    vak.classList.toggle('rh-reken', soort === 'reken' || soort === 'som');
    vak.classList.toggle('rh-uitdr', uitdrukking());
  }
  // Volgende heeft alleen zin als er nog een ander veld is. Controleer volgt de knop van de vraag.
  paneel.querySelector('[data-k="V:VOLGENDE"]').disabled = lijst.length < 2;
  const ok = document.querySelector('#pform button[type="submit"]');
  const controleer = paneel.querySelector('[data-k="V:CONTROLEER"]');
  controleer.disabled = !ok;
  controleer.textContent = ok?.textContent.trim() || 'Controleer';
  controleer.setAttribute('aria-label', controleer.textContent);
}
function markeerDoel() {
  velden().forEach((el, i) => el.classList.toggle('rh-doelveld', h().open && i === h().doel));
}

// Een toets of een van de knoppen.
function druk(k) {
  if (k === 'SLUIT') return zet(false, true);
  if (k === 'NEEM') return neemOver();
  if (k === 'KLAP') return klap(!h().klap);
  if (k.startsWith('TAB:')) return zetTab(k.slice(4));
  if (k.startsWith('V:')) return typ(k.slice(2));
  if (k.startsWith('S:')) return stappen?.typ(k.slice(2));
  if (k === '2ND') {
    zetTweede(!h().tweede);
    return zeg(h().tweede ? 'Inverse aan.' : 'Inverse uit.');
  }
  // De melding van een eerdere = verdwijnt bij de volgende toets.
  h().fout = null;
  if (k === 'TEKEN') {
    // Na een uitkomst draait ± die om, en blijft een volgend getal een nieuwe som beginnen.
    h().som = wisselTeken(h().som);
    zeg(uitspraak(h().som) || 'leeg');
  } else if (k === 'C') {
    h().som = '';
    h().vers = false;
    zeg('Gewist.');
  } else if (k === 'WIS') {
    // ANS en een functie met zijn haakje, zoals tan⁻¹(, gaan in één keer weg, zoals ze met één toets kwamen.
    h().som = h().som.replace(/(?:ANS|(?:sin|cos|tan)(?:⁻¹)?\(?|.)$/u, '');
    h().vers = false;
  } else if (k === '=') {
    const r = uitkomst(h().som, h().ans);
    if (r?.tekst) {
      h().ans = r.v;
      h().som = r.tekst;
      h().vers = true;
      zeg(`Uitkomst ${r.tekst}`);
    } else if (r?.fout) {
      h().fout = r.fout;
      zeg(r.fout);
    }
  } else {
    // Na een uitkomst begint een getal een nieuwe som, en een teken gaat verder met de uitkomst.
    if (h().vers && !['+', '−', '×', '÷', '^', '²'].includes(k)) h().som = '';
    // x² en xʸ na een negatieve uitkomst nemen het hele getal (#413): (−24)², want −24² is −576.
    if (h().vers && ['^', '²'].includes(k)) h().som = plakbaar(h().som);
    h().vers = false;
    h().som += k;
    // Na een inverse gaat 2nd weer uit, zoals op een rekenmachine.
    if (h().tweede && k.includes('⁻¹')) zetTweede(false);
  }
  teken();
}

// Typt een toets van het tabblad Toetsenbord in het gekozen veld, achteraan. Een komma of breukstreep komt niet twee
// keer in een getal, en een spatie alleen na een cijfer, voor een gemengd getal (1 1/2) of duizendtallen (1 250 000).
function typ(k) {
  // Dezelfde knop als in de vraag: Controleer, of na het nakijken Volgende vraag. De knop zelf klikken werkt ook op
  // een oude telefoon, anders dan requestSubmit.
  if (k === 'CONTROLEER') return document.querySelector('#pform button[type="submit"]')?.click();
  const lijst = velden();
  const veld = lijst[h().doel];
  if (!veld) return;
  if (k === 'VOLGENDE') {
    if (lijst.length < 2) return;
    h().doel = (h().doel + 1) % lijst.length;
    markeerDoel();
    teken();
    return zeg(`${veldNaam(lijst[h().doel])}${veldNodig(lijst[h().doel])}`);
  }
  let t = veld.value;
  const deel = t.split(' ').pop();
  if (veld.hasAttribute('data-uitdrukking')) t = uitdrukkingTyp(t, k);
  else if (veld.hasAttribute('data-berekening') || veld.hasAttribute('data-som'))
    t = rekenTyp(t, k);
  else if (k === 'WIS') t = t.slice(0, -1);
  else if (k === 'LEEG') t = '';
  else if (k === 'TEKEN') t = /^[−-]/.test(t) ? t.replace(/^[−-]/, '') : `−${t}`;
  else if (k === ',' && (/[,/]/.test(deel) || t.endsWith(' '))) return;
  else if (k === '/' && (!/\d$/.test(deel) || /[,/]/.test(deel))) return;
  else if (k === ' ' && !(/\d$/.test(t) && !/[,/]/.test(t))) return;
  else t += k;
  veld.value = t;
  veld.dispatchEvent(new Event('input', { bubbles: true }));
  teken();
  if (k === 'REGEL') return zeg('Nieuwe regel.');
  // Een uitdrukking die te lezen is, leest een schermlezer voor zoals de site hem leest, zoals "a kwadraat".
  zeg(
    (veld.hasAttribute('data-uitdrukking') && UITDRUKKING.zeg?.(t, veld.dataset.exponent)) ||
      uitspraak(t) ||
      'leeg',
  );
}
// Een toets in een veld voor een berekening. Een rekenteken krijgt een spatie ervoor en erna. Een min na een getal of
// een haakje sluiten is een aftrekmin, en anders een negatieve min, die vast aan het getal erachter staat.
function rekenTyp(t, k) {
  const kaal = t.trimEnd();
  if (k === 'WIS') return kaal.slice(0, -1).trimEnd();
  if (k === 'LEEG') return '';
  if (k === '-' && !/[\d)]$/.test(kaal)) return `${t}−`;
  const teken = { '+': '+', '-': '−', '*': '·', ':': ':' }[k];
  return teken ? `${kaal} ${teken} ` : t + k;
}
// Een toets in een veld voor een uitdrukking. Plus en min tussen twee termen en keer krijgen een spatie ervoor en
// erna. Een min aan het begin, na een rekenteken of na ( staat vast aan wat erachter komt. Een breukstreep, macht en
// wortel staan zonder spatie, zodat 2/3x één breuk voor de x blijft. Een spatie komt alleen na een cijfer, voor een
// gemengd getal (2 1/3). Een nieuwe regel begint de volgende stap (#319), en ⌫ haalt die ook weer weg.
function uitdrukkingTyp(t, k) {
  const kaal = t.replace(/ +$/, '');
  if (k === 'WIS') return kaal.slice(0, -1).replace(/ +$/, '');
  if (k === 'LEEG') return '';
  if (k === 'REGEL') return kaal && !kaal.endsWith('\n') ? `${kaal}\n` : t;
  if (k === '-' && !/[\da-z)²³]$/.test(kaal)) return `${t}−`;
  if (k === '+' && (!kaal || kaal.endsWith('\n'))) return t;
  if (k === '+' || k === '-' || k === '*' || k === '=' || k === 'OF')
    return `${kaal} ${{ '+': '+', '-': '−', '*': '·', '=': '=', OF: 'of' }[k]} `;
  // ± (#393) staat net als een min tussen twee termen met spaties, en anders vast aan wat erachter komt (x = ±√5).
  if (k === '±') return /[\da-z)²³]$/.test(kaal) ? `${kaal} ± ` : `${t}±`;
  if (k === ' ') return /\d$/.test(t) ? `${t} ` : t;
  return t + k;
}
const veldNodig = (el) => (el.value ? ` ${el.value}` : ' leeg');

// Het tabblad Stappen (#32) staat in een eigen bestand, dat pas laadt als de leerling het opent, of bij een vraag
// waarvan de site de tussenstappen nakijkt (een verborgen bron in het formulier, zie stappenBron in question-form.js).
// Zo wordt de Rekenhulp bij andere vragen niet groter. Lukt het laden niet, dan zegt de Rekenhulp dat, en probeert een
// volgende klik op het tabblad het opnieuw.
let stappen = null;
let stappenLaden = null;
const heeftBron = () => !!document.querySelector('#pform input[data-stappen]');
// Of de vraag het tabblad heeft (data-stap, zie stapAttrs in question-form.js).
const stapMag = () => !!document.querySelector('#pform[data-stap]');
// Het gekozen veld, voor Neem over in het tabblad Stappen.
const doelVeld = () => velden()[h().doel] ?? null;
// Na Neem over in het tabblad Stappen: het gekozen veld gaat naar het eerste lege veld, als dat er is.
function gevuld() {
  const volgende = velden().findIndex((el) => !el.value.trim());
  if (volgende >= 0) h().doel = volgende;
  markeerDoel();
}
const laadStappen = () =>
  (stappenLaden ||= import('./rekenhulp-stappen.js')
    .then((m) => {
      m.begin({
        paneel,
        zeg,
        teken,
        toets,
        veldNaam,
        uitspraak,
        uitdrukkingTyp,
        doel: doelVeld,
        gevuld,
      });
      stappen = m;
    })
    .catch((e) => {
      stappenLaden = null;
      throw e;
    }));
const laadFout = () =>
  zeg(
    'Het tabblad Stappen kon niet worden geladen. Controleer je verbinding en probeer het opnieuw.',
  );
// De knop Typ je tussenstappen bij de vraag: open de Rekenhulp bij het tabblad Stappen, met de focus in het vak.
function toonStappen() {
  if (!h().open) zet(true, false, true);
  return laadStappen().then(() => {
    synchroniseer();
    if (!stapMag()) return;
    zetTab('stappen');
    paneel.querySelector('#rh-stappen').focus();
  }, laadFout);
}

// Klapt de toetsen in of uit. Ingeklapt blijven alleen de tabbladen en de knoppen Volgende veld en Controleer over,
// zodat de vraag meer ruimte krijgt. Alleen op een telefoon is er een knop voor.
function klap(in_, stil = false) {
  h().klap = in_;
  paneel.classList.toggle('rh-ingeklapt', in_);
  const knop = paneel.querySelector('#rh-klap');
  knop.setAttribute('aria-expanded', String(!in_));
  knop.setAttribute('aria-label', in_ ? 'Klap de toetsen uit' : 'Klap de toetsen in');
  if (!stil) zeg(in_ ? 'Toetsen ingeklapt.' : 'Toetsen uitgeklapt.');
}

// Wisselt tussen de tabbladen. Ze staan op dezelfde plek, dus het paneel blijft even hoog.
const TABS = ['rekenen', 'toetsenbord', 'stappen'];
// De tabbladen die er bij deze vraag zijn, en het tabblad dat je ziet: Stappen alleen als de vraag het heeft en het
// bestand er is.
const tabs = () => TABS.filter((t) => t !== 'stappen' || stapMag());
const tabNu = () =>
  tabs().includes(h().tab) && (h().tab !== 'stappen' || stappen) ? h().tab : 'rekenen';
function zetTab(tab) {
  // Het tabblad Stappen laadt bij de eerste keer. Stond de focus op een tabblad, dan gaat die daarna naar Stappen.
  if (tab === 'stappen' && !stappen) {
    laadStappen().then(() => {
      const opTab = document.activeElement?.getAttribute('role') === 'tab';
      synchroniseer();
      if (!stapMag()) return;
      zetTab('stappen');
      if (opTab) paneel.querySelector('#rh-tab-stappen').focus();
    }, laadFout);
    return;
  }
  h().tab = tab;
  // Een tabblad kiezen klapt de toetsen uit.
  if (h().klap) klap(false, true);
  toonTab();
  teken();
}
function toonTab() {
  const nu = tabNu();
  for (const t of TABS) {
    const aan = t === nu;
    const knop = paneel.querySelector(`#rh-tab-${t}`);
    knop.setAttribute('aria-selected', String(aan));
    knop.tabIndex = aan ? 0 : -1;
    paneel.querySelector(`#rh-pan-${t}`)?.classList.toggle('weg', !aan);
  }
}

// Zolang de Rekenhulp open staat, opent een tik in een veld geen toetsenbord van het systeem. Daarna krijgt het veld zijn
// oude waarde terug.
function zetInvoer(open) {
  for (const el of velden()) {
    el.dataset.im ??= el.getAttribute('inputmode') ?? 'text';
    el.setAttribute('inputmode', open ? 'none' : el.dataset.im);
  }
}

// Zet de uitkomst met alle cijfers in het veld, en gaat naar het volgende lege veld.
function neemOver() {
  const r = uitkomst(h().som, h().ans);
  const lijst = velden();
  const veld = lijst[h().doel];
  if (!r?.tekst || !veld || veld.hasAttribute('data-som')) return;
  veld.value = r.tekst;
  veld.dispatchEvent(new Event('input', { bubbles: true }));
  let tekst = `${veldNaam(veld)} ${r.tekst} ingevuld.`;
  const volgende = lijst.findIndex((el, i) => i !== h().doel && !el.value.trim());
  if (volgende >= 0) {
    h().doel = volgende;
    tekst += ` Nu ${veldNaam(lijst[volgende])}.`;
  }
  markeerDoel();
  teken();
  zeg(tekst);
}

// Het gewone toetsenbord, als de focus in de rekenhulp staat.
function toetsenbord(e) {
  if (e.key === 'Escape') {
    // Alleen de Rekenhulp sluit. Een Melden-paneel dat er ook open staat, blijft open. Op een telefoon is er geen knop
    // om hem weer te openen, dus daar klapt hij in.
    e.stopPropagation();
    return oefModus() ? klap(!h().klap) : zet(false, true);
  }
  // In het vak voor tussenstappen typt een fysiek toetsenbord gewoon, met Enter voor een nieuwe regel. Ctrl+Enter (of
  // Cmd+Enter) kijkt na, net als in een vak voor een uitdrukking.
  if (e.target.id === 'rh-stappen') {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      typ('CONTROLEER');
    }
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  // De tabbladen: met de pijltjes naar het vorige of volgende tabblad, met Home en End naar het eerste of laatste.
  if (
    e.target.getAttribute('role') === 'tab' &&
    ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)
  ) {
    e.preventDefault();
    const lijst = tabs(),
      nu = lijst.indexOf(tabNu());
    const naar =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? lijst.length - 1
          : (nu + (e.key === 'ArrowRight' ? 1 : -1) + lijst.length) % lijst.length;
    zetTab(lijst[naar]);
    paneel.querySelector(`#rh-tab-${tabNu()}`).focus();
    return;
  }
  // Een knop doet zelf iets met Enter en spatie.
  if (e.target.closest('button') && (e.key === 'Enter' || e.key === ' ')) return;
  // Op het tabblad Stappen typen de toetsen in het vak (rekenhulp-stappen.js).
  if (tabNu() === 'stappen') {
    if (stappen?.toets(e)) e.preventDefault();
    return;
  }
  const kaart = {
    '*': '×',
    '/': '÷',
    '-': '−',
    '.': ',',
    Enter: '=',
    Backspace: 'WIS',
    Delete: 'C',
  };
  const k = kaart[e.key] ?? e.key;
  // Op het tabblad Toetsenbord typen de toetsen in het veld. Bij een uitdrukking ook letters, ^, / en een spatie.
  if (h().tab === 'toetsenbord' && uitdrukking()) {
    const t = { '×': '*', '·': '*', '−': '-', Backspace: 'WIS', Enter: 'CONTROLEER' };
    const r = t[e.key] ?? e.key;
    if (/^[0-9a-z+\-*/^(),√ =]$/.test(r) || r === 'WIS' || r === 'CONTROLEER') {
      e.preventDefault();
      typ(r);
    }
    return;
  }
  // Bij twee getallen (#338) alleen cijfers, plus, min en de komma. Een punt is ook een komma.
  if (h().tab === 'toetsenbord' && rekenToetsen === 'som') {
    const t = { '.': ',', '−': '-', Backspace: 'WIS', Enter: 'CONTROLEER' };
    const r = t[e.key] ?? e.key;
    if (/^[0-9+\-,]$/.test(r) || r === 'WIS' || r === 'CONTROLEER') {
      e.preventDefault();
      typ(r);
    }
    return;
  }
  if (h().tab === 'toetsenbord' && rekenToetsen) {
    const t = {
      x: '*',
      '×': '*',
      '·': '*',
      '/': ':',
      '÷': ':',
      '−': '-',
      Backspace: 'WIS',
      Enter: 'CONTROLEER',
    };
    const r = t[e.key] ?? e.key;
    if (/^[0-9+\-*:()]$/.test(r) || r === 'WIS' || r === 'CONTROLEER') {
      e.preventDefault();
      typ(r);
    }
    return;
  }
  if (h().tab === 'toetsenbord') {
    const t = {
      '-': 'TEKEN',
      '−': 'TEKEN',
      '.': ',',
      ',': ',',
      '/': '/',
      Backspace: 'WIS',
      Enter: 'CONTROLEER',
    }[e.key];
    if (/^[0-9]$/.test(e.key) || t) {
      e.preventDefault();
      typ(t ?? e.key);
    }
    return;
  }
  if (/^[0-9+×÷−(),^=]$/.test(k) || k === 'WIS' || k === 'C') {
    e.preventDefault();
    druk(k);
  } else if (e.key === 'p') {
    e.preventDefault();
    druk('π');
  }
}

// Op een telefoon komt het paneel over de vraag. Daarom krijgt de pagina onderaan net zoveel ruimte als het paneel
// hoog is, en schuift ze zo dat de vraag en de velden erboven blijven staan.
const rustig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Op een telefoon in landschap is er te weinig hoogte voor een paneel onderaan. Dan staat het rechts, over de volle
// hoogte, en maakt de pagina ruimte aan de zijkant.
const zijkant = () => matchMedia('(max-height: 520px) and (orientation: landscape)').matches;
function zetRuimte(opnieuw = false) {
  const kant = zijkant();
  const hoogte = kant ? 0 : paneel.offsetHeight;
  const root = document.documentElement.style;
  root.setProperty('--rh-h', `${hoogte}px`);
  root.setProperty('--rh-w', `${kant ? paneel.offsetWidth : 0}px`);
  requestAnimationFrame(() => {
    const lijst = velden();
    const vraag = document.getElementById('pq');
    if (!lijst.length || !vraag) return;
    // In het volledig-schermmodus staat de vaste kop bovenaan: wat daaronder komt telt als boven.
    const kop = oefModus()
      ? (document.querySelector('.oef-kop')?.getBoundingClientRect().bottom ?? 0)
      : 0;
    const vrij = window.innerHeight - hoogte - 8;
    const boven = vraag.getBoundingClientRect().top;
    const onder = lijst[lijst.length - 1].getBoundingClientRect().bottom;
    const veld = (lijst[h().doel] || lijst[0]).getBoundingClientRect();
    let dy = 0;
    if (onder - boven <= vrij - kop) {
      // De vraag en alle velden passen tussen de kop en het paneel.
      if (opnieuw || onder > vrij || boven < kop) dy = boven - 8 - kop;
    } else if (veld.bottom > vrij) dy = veld.bottom - vrij + 12;
    else if (veld.top < kop) dy = veld.top - 8 - kop;
    if (Math.abs(dy) > 1) window.scrollBy({ top: dy, behavior: rustig() ? 'auto' : 'smooth' });
  });
}

// Opent of sluit het paneel. Sluit de leerling het zelf, dan gaat de focus terug naar de knop en zegt een schermlezer
// dat het dicht is. Gaat het dicht omdat het scherm verandert, dan blijft dat stil.
function zet(open, focusTerug = false, stil = false) {
  if (!paneel) maak();
  h().open = open;
  paneel.hidden = !open;
  document.documentElement.classList.toggle('rh-open', open);
  document
    .querySelectorAll('[data-act="rekenhulp"]')
    .forEach((b) => b.setAttribute('aria-expanded', String(open)));
  if (!open) {
    document.documentElement.style.removeProperty('--rh-h');
    document.documentElement.style.removeProperty('--rh-w');
    zetInvoer(false);
    markeerDoel();
    if (focusTerug) {
      document.querySelector('[data-act="rekenhulp"]')?.focus();
      zeg('Rekenhulp dicht.');
    }
    return;
  }
  zetTab(h().tab);
  synchroniseer();
  // Een paneel dat vanzelf opent, in het volledig-schermmodus, laat de focus waar die is.
  if (!stil) paneel.querySelector('#rh-titel').focus();
  zetRuimte(true);
}

// Na elke render(): hoort het paneel nog bij een vraag, en is het dezelfde vraag? Bij een andere vraag begint de som
// opnieuw, en gaat de volgende uitkomst naar het eerste veld.
function synchroniseer() {
  // Op een telefoon maakt de eerste vraag met een Rekenhulp het paneel, zonder dat de leerling een knop gebruikt.
  if (!paneel && oefModus() && document.querySelector('#pform[data-rek]')) maak();
  if (!paneel) return;
  const form = document.getElementById('pform');
  if (!form?.dataset.vraag) {
    // Een scherm zonder vraag met de Rekenhulp: het paneel gaat dicht. Komt de leerling terug bij de vraag, dan staan
    // de tussenstappen in de bron (main.js bewaart ze bij het weggaan).
    if (h().open) zet(false);
    h().vraag = null;
    paneel.querySelector('#rh-tab-stappen').hidden = true;
    stappen?.zet(null);
    return;
  }
  // Ook als het paneel dicht is, zodat het tabblad Stappen klopt zodra het opengaat. Bij een vraag die de site nakijkt,
  // laadt het bestand meteen, zodat de knop Typ je tussenstappen en het vak bij de vraag blijven.
  paneel.querySelector('#rh-tab-stappen').hidden = !stapMag();
  if (stappen) stappen.zet(form);
  else if (heeftBron())
    laadStappen()
      .then(() => synchroniseer())
      .catch(() => {});
  const nieuw = h().vraag !== form.dataset.vraag;
  if (nieuw) {
    h().vraag = form.dataset.vraag;
    h().som = '';
    h().vers = false;
    h().fout = null;
    h().doel = 0;
  }
  // Op een telefoon staat de Rekenhulp er altijd, voor een vraag die er een heeft.
  if (!h().open && oefModus()) zet(true, false, true);
  if (!h().open) return;
  // Bij een tekenvraag begint het paneel ingeklapt, zodat het rooster in beeld blijft. Wisselt de leerling van een
  // tekenvraag naar een andere, of andersom, dan volgt het paneel dat. Daarbinnen houdt het de keuze van de leerling.
  // Alleen op een telefoon: alleen daar is er een knop om weer uit te klappen.
  if (!oefModus() && h().klap) klap(false, true);
  const tekenen = oefModus() && form.hasAttribute('data-rek-klap');
  if (tekenen !== h().tekenen) {
    h().tekenen = tekenen;
    klap(tekenen, true);
  }
  if (nieuw || h().niveau !== form.dataset.rek) bouwToetsen();
  zetInvoer(true);
  markeerDoel();
  toonTab();
  teken();
  if (nieuw) zetRuimte(true);
}

export {
  zet,
  synchroniseer,
  toonStappen,
  uitdrukkingToetsen,
  uitdrukkingTyp,
  rekenToetsenHTML,
  toets,
};
