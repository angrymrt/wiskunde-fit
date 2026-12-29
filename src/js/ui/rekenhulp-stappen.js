// Het tabblad Stappen van de Rekenhulp (#32, #393): een vak voor je tussenstappen, een stap per regel, met eigen
// toetsen, eronder hoe de site de regels leest ("Zo lees ik het"), en Neem over, dat de laatste regel letterlijk in een
// antwoordveld zet. Het tabblad is er bij elke vraag met een Rekenhulp, behalve bij een veld voor een uitdrukking, dat
// al een eigen vak voor stappen heeft (#319; een formule van één regel heeft het wel): dan staat data-stap niet op het formulier (stapAttrs in
// question-form.js). Dit bestand laadt pas als de leerling het tabblad opent, of bij een vraag waarvan de site de
// tussenstappen nakijkt (rekenhulp.js), zodat de Rekenhulp zelf niet groter wordt. Het lezen en overnemen staat in
// stappen.js; het nakijken bij een vergelijking in tussenstappen.js, dat met het onderwerp laadt.
//
// Wat de leerling typt, hoort bij de vraag en blijft alleen in het geheugen van de pagina: er gaat niets naar een
// server en er wordt niets geteld. Bij een andere vraag is het vak leeg, en komt de leerling terug bij dezelfde vraag,
// dan staat het er weer (bewaard). Bij een vraag die de site nakijkt, staat het ook in een verborgen veld in het
// formulier, de bron (stappenBron in question-form.js). Zo komt het met readVals in de waarden van de vraag, voor de
// melding bij een fout antwoord. Het paneel zelf staat buiten het scherm en blijft staan.
import { overnemen, zien } from '../stappen.js';
import { state } from './state.js';

const h = () => state.rekenhulp;
// Wat rekenhulp.js meegeeft: het paneel, zeg, teken, toets, veldNaam, uitspraak, uitdrukkingTyp, doel en gevuld.
let r = null;
let stapSoort = null; // Voor welke letters de toetsen nu gemaakt zijn, met + als ± en of erbij horen.
// De tussenstappen per vraag, alleen in het geheugen van deze pagina.
const bewaard = new Map();

// Zeven kolommen en vier rijen, zodat het paneel op een kleine telefoon niet hoger wordt dan het tabblad Rekenen.
// Vaste toetsen: cijfers, komma, rekentekens, =, haakjes, macht, kwadraat, wortel, nieuwe regel en wissen. Op de
// onderste rij komen de letters van de vraag, ± en of als die zin hebben, en ∛ bij een vraag met x³ (derde); Leeg vult de rest. De waarde begint met
// S:, zodat het geen toets van een ander tabblad is. [tekst, waarde, soort, naam voor een schermlezer]
const VAST = [
  ['7'], ['8'], ['9'], ['=', '=', 'op', 'is gelijk aan'], ['(', '(', 'fn', 'haakje openen'], [')', ')', 'fn', 'haakje sluiten'], ['⌫', 'WIS', 'fn', 'Wis het laatste teken'],
  ['4'], ['5'], ['6'], ['+', '+', 'op', 'plus'], ['−', '-', 'op', 'min'], ['^', '^', 'fn', 'macht'], ['√', '√', 'fn', 'wortel'],
  ['1'], ['2'], ['3'], ['·', '*', 'op', 'keer'], ['/', '/', 'op', 'breukstreep'], ['²', '^2', 'fn', 'kwadraat'], ['↵', 'REGEL', 'fn', 'nieuwe regel'],
  ['0'], [',', ',', '', 'komma'],
]; // prettier-ignore
function stapToetsenHTML(letters, of, toets, derde = false) {
  const extra = [
    ...[...letters]
      .slice(0, derde ? 1 : of ? 2 : 4)
      .map((l) => [`<span class="v">${l}</span>`, l, '', l]),
    ...(of
      ? [
          ['±', '±', 'fn', 'plus of min'],
          ['of', 'OF', 'fn', 'of'],
        ]
      : []),
    ...(derde ? [['∛', '∛', 'fn', 'derdemachtswortel']] : []),
  ];
  const leeg = toets(['Leeg', 'S:LEEG', 'fn', 'Maak het vak leeg']);
  return (
    [...VAST, ...extra]
      .map(([tekst, waarde, soort, naam]) => toets([tekst, `S:${waarde ?? tekst}`, soort, naam]))
      .join('') +
    (extra.length < 5
      ? leeg.replace('<button', `<button style="grid-column: span ${5 - extra.length}"`)
      : leeg)
  );
}

// De uitleg bij het vak. Een controle belooft het alleen bij een vraag die de site nakijkt.
const UITLEG = {
  nakijken:
    'Zet elke vergelijking op een eigen regel. Telt niet mee, maar is je antwoord fout, dan zoek ik de regel waar het misging.',
  vrij: 'Schrijf je tussenstappen, een per regel. Alleen voor jezelf: ik kijk ze niet na en ze blijven niet bewaard.',
};
const NEEM_UITLEG = {
  nakijken: ' Neem over zet de laatste regel in de antwoordvelden.',
  vrij: ' Neem over zet wat achter de laatste = staat in het gekozen antwoordveld, of een regel als x = 3 in het veld voor x.',
  ontbinding:
    ' Neem over zet wat achter de laatste = staat in het veld, als dat een product met haakjes is.',
};

const PANEEL = `<div class="rh-pan rh-stap weg" role="tabpanel" id="rh-pan-stappen" aria-labelledby="rh-tab-stappen" hidden>
  <div class="rh-rij">
    <button class="rh-dk rh-neem" type="button" data-k="S:NEEM" id="rh-stapneem"><span>Neem over</span><small>laatste regel</small><span class="sr"> in de antwoordvelden</span></button>
    <textarea class="rh-stapvak" id="rh-stappen" rows="3" inputmode="none" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="1000" aria-label="Je tussenstappen" aria-describedby="rh-stapuitleg rh-stapzien" aria-keyshortcuts="Control+Enter"></textarea>
  </div>
  <p class="sr" id="rh-stapuitleg"></p>
  <div class="rh-stapzien" id="rh-stapzien" tabindex="0" role="region" aria-label="Zo lees ik het"></div>
  <div class="rh-staptoetsen" id="rh-staptoetsen"></div>
</div>`;

const vak = () => r.paneel.querySelector('#rh-stappen');
const formNu = () => document.getElementById('pform');
const bronVan = () => document.querySelector('#pform input[data-stappen]');
const neemKnop = () => r.paneel.querySelector('#rh-stapneem');
// De letters van de vraag, voor de toetsen en om de regels te lezen.
const lettersNu = () => formNu()?.dataset.stap ?? '';

// Zet het tabblad in het paneel. Met een fysiek toetsenbord typt de leerling gewoon in het vak, en een toets van het
// tabblad laat de focus in het vak, zodat hij typt waar de cursor staat.
function begin(rekenhulp) {
  r = rekenhulp;
  r.paneel.querySelector('.rh-panelen').insertAdjacentHTML('beforeend', PANEEL);
  r.paneel.querySelector('#rh-tab-stappen').setAttribute('aria-controls', 'rh-pan-stappen');
  vak().addEventListener('input', gewijzigd);
  r.paneel.querySelector('#rh-staptoetsen').addEventListener('mousedown', (e) => {
    if (e.target.closest('button') && document.activeElement === vak()) e.preventDefault();
  });
}

// Na elke render(): past het tabblad bij de vraag? Zonder data-stap op het formulier is het er niet. Bij een andere
// vraag komt in het vak wat bij die vraag hoort: wat in de bron staat bij een vraag die de site nakijkt, en anders wat
// er bewaard is, of niets. Bij dezelfde vraag is het vak de bron: daarin typt de leerling, ook als het scherm intussen
// opnieuw is getekend. Een scherm zonder vraag (form null) maakt het vak los van de vraag: komt de leerling terug, dan
// staat alles in de bron (main.js bewaart het bij het weggaan) of in bewaard.
function zet(form) {
  const mag = !!form?.hasAttribute('data-stap'),
    bron = mag && bronVan(),
    v = vak();
  v.closest('.rh-pan').hidden = !mag;
  if (!mag) {
    v.dataset.vraag = '';
    v.value = '';
    return;
  }
  if (v.dataset.vraag !== form.dataset.vraag) {
    v.dataset.vraag = form.dataset.vraag;
    v.value = bron ? bron.value : (bewaard.get(form.dataset.vraag) ?? '');
  } else if (bron) bron.value = v.value;
  // Een melding van Neem over hoort bij dat moment. Na nakijken staat er weer hoe de site de regels leest.
  h().stapMelding = null;
  const letters = form.dataset.stap,
    of = form.hasAttribute('data-stap-of'),
    derde = form.hasAttribute('data-stap-derde'),
    soort = `${letters}${of ? '+' : ''}${derde ? '3' : ''}`;
  if (soort !== stapSoort) {
    stapSoort = soort;
    r.paneel.querySelector('#rh-staptoetsen').innerHTML = stapToetsenHTML(
      letters,
      of,
      r.toets,
      derde,
    );
  }
  const x = bron?.dataset.stappen;
  // Bij een ontbinding (#337) past geen voorbeeld met een som of een oplossing.
  const ontbinding = !!form.querySelector('[data-product]');
  v.placeholder =
    ontbinding || form.querySelector('[data-zonder-rekenen], [data-som], [data-functie]')
      ? 'Typ hier je tussenstappen'
      : form.querySelector('[data-formule]')
        ? 'Bijvoorbeeld:\n7 = 2 · 3 + b\nb = 1'
        : x
          ? derde
            ? `Bijvoorbeeld:\n${x}^3 + 4 = 5\n${x} = 1`
            : `Bijvoorbeeld:\n${x}^2 - 6${x} + 5 = 0\n${x} = 1 of ${x} = 5`
          : 'Bijvoorbeeld:\n12 · 3 = 36\n36 + 4 = 40';
  // Neem over is er alleen als er een veld is om in te vullen: niet bij meerkeuze, alleen keuzelijsten of een
  // tekening.
  const vullen = !!form.querySelector('.fld input[type="text"]:not([data-som])');
  neemKnop().hidden = !vullen;
  r.paneel.querySelector('#rh-stapuitleg').textContent =
    UITLEG[x ? 'nakijken' : 'vrij'] +
    (vullen ? NEEM_UITLEG[ontbinding ? 'ontbinding' : x ? 'nakijken' : 'vrij'] : '');
  // Na Toon uitwerking of een goed antwoord is de vraag klaar: dan kun je het vak lezen, maar niet meer wijzigen.
  const klaar = bron ? bron.disabled : !!form.querySelector('#nextq');
  v.readOnly = klaar;
  r.paneel.querySelectorAll('#rh-staptoetsen button').forEach((b) => (b.disabled = klaar));
  teken();
}

// Wat onder het vak staat: een melding van Neem over, anders hoe de site de regels leest, en bij een leeg vak een korte
// uitleg. De uitleg staat ook altijd voor een schermlezer bij het vak (rh-stapuitleg).
function teken() {
  const v = vak(),
    zienVak = r.paneel.querySelector('#rh-stapzien'),
    bron = bronVan(),
    // Bij een formule (#336) gaan de regels ook over x en y, niet alleen over de onbekende van de vergelijking. De
    // letter links van = kan een hoofdletter zijn, zoals S.
    letters = formNu()?.querySelector('[data-formule]')
      ? lettersNu()
      : (bron?.dataset.stappen ?? lettersNu().replace(/[A-Z]/g, ''));
  const m = h().stapMelding;
  zienVak.classList.toggle('fout', !!m && !m.ok);
  if (m) zienVak.textContent = m.tekst;
  else if (v.value.trim())
    zienVak.innerHTML = zien(
      v.value,
      letters,
      formNu()?.hasAttribute('data-stap-derde'),
      document.querySelector('#pform [data-exponent]')?.dataset.exponent,
    );
  else zienVak.innerHTML = `<span class="muted">${UITLEG[bron ? 'nakijken' : 'vrij']}</span>`;
  // Een melding lees je van het begin, de regels bij de laatste regel, want daar typt de leerling.
  zienVak.scrollTop = m ? 0 : zienVak.scrollHeight;
  neemKnop().disabled = v.readOnly || !v.value.trim();
}

// Het vak is gewijzigd: zet het ook in de bron, of bewaar het bij de vraag.
function gewijzigd() {
  const v = vak(),
    bron = bronVan();
  if (bron && !bron.disabled) bron.value = v.value;
  if (v.dataset.vraag) bewaard.set(v.dataset.vraag, v.value);
  h().stapMelding = null;
  teken();
}

// Een toets van het tabblad. Staat de cursor in het vak, dan typt hij daar, anders achteraan. Een spatie en een
// teken dat geen toets is, zoals een hoofdletter of %, komen er gewoon bij; de rest gaat zoals in een veld voor een
// uitdrukking, met spaties rond + − · en =.
function typ(k) {
  if (k === 'NEEM') return neemOver();
  const v = vak();
  if (v.readOnly || v.closest('.rh-pan').hidden) return;
  const actief = document.activeElement === v,
    a = actief ? v.selectionStart : v.value.length,
    b = actief ? v.selectionEnd : v.value.length;
  let voor = v.value.slice(0, a),
    na = v.value.slice(b);
  if (k === 'LEEG') voor = na = '';
  else if (k === ' ') voor += ' ';
  else if (k !== 'WIS' || a === b) voor = r.uitdrukkingTyp(voor, k);
  v.value = (voor + na).slice(0, 1000);
  if (actief) v.setSelectionRange(voor.length, voor.length);
  gewijzigd();
  if (k === 'REGEL') return r.zeg('Nieuwe regel.');
  // De regel waar de leerling typt.
  r.zeg(r.uitspraak(voor.split('\n').pop() + na.split('\n')[0]) || 'leeg');
}

// Het gewone toetsenbord, als de focus in het paneel staat maar niet in het vak: de toetsen typen in het vak, ook
// gewone tekst, en Enter geeft een nieuwe regel. Geeft true als de toets iets deed.
function toets(e) {
  const t = { '×': '*', '·': '*', '−': '-', '²': '^2', Backspace: 'WIS', Enter: 'REGEL' };
  const k = t[e.key] ?? e.key;
  if (k.length !== 1 && !['WIS', 'REGEL', '^2'].includes(k)) return false;
  typ(k);
  return true;
}

// De antwoordvelden zoals Neem over ze nodig heeft (zie overnemen in stappen.js): naam, waarde, soort, eenheid en of
// het een coördinaat is. Een vergrendeld veld vult het niet.
function veldenVan(form) {
  const namen = (form.dataset.namen ?? '').split('|');
  return [...form.querySelectorAll('[id^="pf"]')]
    .filter((el) => /^pf\d+$/.test(el.id))
    .map((el) => {
      const i = Number(el.id.slice(2));
      const soort =
        el.tagName === 'SELECT' || el.type === 'hidden' || el.disabled || el.dataset.som
          ? 'keuze'
          : el.dataset.formule
            ? 'formule'
            : el.hasAttribute('data-product')
              ? 'product'
              : el.hasAttribute('data-berekening')
                ? 'berekening'
                : 'getal';
      return {
        i,
        el,
        naam: soort === 'formule' ? el.dataset.formule : soort === 'getal' ? (namen[i] ?? '') : '',
        // Bij een topvorm (#339) mag een regel ook met g(x) = beginnen.
        functie: el.dataset.functie,
        letter: el.dataset.uitdrukking,
        exponent: el.dataset.exponent,
        waarde: el.value ?? '',
        soort,
        eenheid: el.closest('.fin')?.lastElementChild?.textContent ?? '',
        punt: /coördinaat/.test(el.getAttribute('aria-label') ?? ''),
      };
    })
    .sort((p, q) => p.i - q.i);
}

// Neem over: de laatste regel letterlijk in een antwoordveld. Wat niet past, vult het niet in; dan zegt het waarom.
// Het kijkt niet na: dat doet de leerling zelf met Controleer. Na het invullen gaat het gekozen veld naar het
// volgende lege veld, zoals bij Neem over in het tabblad Rekenen.
function neemOver() {
  const form = formNu(),
    bron = bronVan(),
    v = vak();
  if (!form || v.readOnly || !v.value.trim()) return;
  const lijst = veldenVan(form),
    gekozen = r.doel();
  const uit = overnemen(v.value, lijst, {
    x: bron?.dataset.stappen ?? null,
    doel: lijst.findIndex((f) => f.el === gekozen),
  });
  if (uit.reden) h().stapMelding = { ok: false, tekst: uit.reden };
  else {
    for (const [i, w] of uit.vul) {
      lijst[i].el.value = w;
      lijst[i].el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const wat = uit.vul
      // Voor een ontbinding staat de som uit de vraag voor het veld: die noemen we niet nog eens.
      .map(([i, w]) =>
        lijst[i].soort === 'product'
          ? w
          : `${r.veldNaam(lijst[i].el).replace(/\s*[=:]$/, '')}: ${w}`,
      )
      .join('; ');
    h().stapMelding = { ok: true, tekst: `Ingevuld: ${wat}. Kijk het na met Controleer.` };
    r.gevuld();
  }
  teken();
  r.teken();
  r.zeg(h().stapMelding.tekst);
}

export { begin, zet, typ, toets, stapToetsenHTML };
