// Het tabblad Stappen van de Rekenhulp (#393), bij een vraag met tussenstappen: een vak met een vergelijking per regel,
// eigen toetsen, eronder hoe de site de regels leest ("Zo lees ik het"), en Neem over, dat de laatste regel letterlijk in
// de antwoordvelden zet. Dit bestand laadt pas als er een vraag met tussenstappen op het scherm staat (rekenhulp.js),
// zodat de Rekenhulp bij andere vragen niet groter wordt. Het lezen, nakijken en overnemen zelf staat in
// tussenstappen.js (STAPPEN), dat met het onderwerp laadt.
//
// Wat in het vak staat, staat ook in een verborgen veld in het formulier van de vraag, de bron (stappenBron in
// question-form.js). Zo komt het met readVals in de waarden van de vraag en blijft het bij de vraag, ook als het scherm
// opnieuw wordt getekend of de Rekenhulp dicht is. Het paneel zelf staat buiten het scherm en blijft staan.
import { STAPPEN } from '../math.js';
import { state } from './state.js';

const h = () => state.rekenhulp;
// Wat rekenhulp.js meegeeft: het paneel, zeg, teken, toets, veldNaam, uitspraak en uitdrukkingTyp.
let r = null;
let stapLetter = null; // Bij welke onbekende de toetsen horen.

// Zeven kolommen en vier rijen, zodat het paneel op een kleine telefoon niet hoger wordt dan nodig. Links de cijfers,
// rechts de onbekende, =, een nieuwe regel, wissen, de rekentekens, de haakjes, macht, kwadraat, wortel, ± en of. De
// waarde begint met S:, zodat het geen toets van een ander tabblad is. [tekst, waarde, soort, naam voor een schermlezer]
function stapToetsenHTML(x, toets) {
  const lijst = [
    ['7'], ['8'], ['9'], [`<span class="v">${x}</span>`, x, '', x], ['=', '=', 'op', 'is gelijk aan'], ['↵', 'REGEL', 'fn', 'nieuwe regel'], ['⌫', 'WIS', 'fn', 'Wis het laatste teken'],
    ['4'], ['5'], ['6'], ['+', '+', 'op', 'plus'], ['−', '-', 'op', 'min'], ['(', '(', 'fn', 'haakje openen'], [')', ')', 'fn', 'haakje sluiten'],
    ['1'], ['2'], ['3'], ['·', '*', 'op', 'keer'], ['/', '/', 'op', 'breukstreep'], ['^', '^', 'fn', 'macht'], ['√', '√', 'fn', 'wortel'],
    ['0'], [',', ',', '', 'komma'], ['²', '^2', 'fn', 'kwadraat'], ['±', '±', 'fn', 'plus of min'], ['of', 'OF', 'fn', 'of'],
  ]; // prettier-ignore
  const leeg = toets(['Leeg', 'S:LEEG', 'fn', 'Maak het vak leeg']);
  return (
    lijst
      .map(([tekst, waarde, soort, naam]) => toets([tekst, `S:${waarde ?? tekst}`, soort, naam]))
      .join('') + leeg.replace('<button', '<button style="grid-column: span 2"')
  );
}

const PANEEL = `<div class="rh-pan rh-stap weg" role="tabpanel" id="rh-pan-stappen" aria-labelledby="rh-tab-stappen" hidden>
  <div class="rh-rij">
    <button class="rh-dk rh-neem" type="button" data-k="S:NEEM" id="rh-stapneem"><span>Neem over</span><small>laatste regel</small><span class="sr"> in de antwoordvelden</span></button>
    <textarea class="rh-stapvak" id="rh-stappen" rows="3" inputmode="none" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="1000" aria-label="Je tussenstappen" aria-describedby="rh-stapuitleg rh-stapzien" aria-keyshortcuts="Control+Enter"></textarea>
  </div>
  <p class="sr" id="rh-stapuitleg">Zet elke vergelijking op een eigen regel. Je tussenstappen tellen niet mee, maar is je antwoord fout, dan zoek ik de regel waar het misging. Neem over zet de laatste regel in de antwoordvelden.</p>
  <div class="rh-stapzien" id="rh-stapzien" tabindex="0" role="region" aria-label="Zo lees ik het"></div>
  <div class="rh-staptoetsen" id="rh-staptoetsen"></div>
</div>`;

const vak = () => r.paneel.querySelector('#rh-stappen');
const bronVan = () => document.querySelector('#pform input[data-stappen]');

// Zet het tabblad in het paneel. Met een fysiek toetsenbord typt de leerling gewoon in het vak, en een toets van het
// tabblad laat de focus in het vak, zodat hij typt waar de cursor staat.
function begin(rekenhulp) {
  r = rekenhulp;
  r.paneel.querySelector('.rh-panelen').insertAdjacentHTML('beforeend', PANEEL);
  vak().addEventListener('input', gewijzigd);
  r.paneel.querySelector('#rh-staptoetsen').addEventListener('mousedown', (e) => {
    if (e.target.closest('button') && document.activeElement === vak()) e.preventDefault();
  });
}

// Na elke render(): past het tabblad bij de vraag? Zonder bron heeft de vraag geen tussenstappen, en is het er niet. Bij
// een andere vraag komt in het vak wat in de bron staat. Bij dezelfde vraag is het vak de bron: daarin typt de leerling,
// ook als het scherm intussen opnieuw is getekend. Een scherm zonder vraag (form null) maakt het vak los van de vraag:
// komt de leerling terug, dan staat alles in de bron (main.js bewaart het bij het weggaan).
function zet(form) {
  const bron = form && bronVan(),
    v = vak();
  r.paneel.querySelector('#rh-tab-stappen').hidden = !bron;
  v.closest('.rh-pan').hidden = !bron;
  if (!bron) {
    v.dataset.vraag = '';
    v.value = '';
    return;
  }
  if (v.dataset.vraag !== form.dataset.vraag) {
    v.dataset.vraag = form.dataset.vraag;
    v.value = bron.value;
  } else bron.value = v.value;
  // Een melding van Neem over hoort bij dat moment. Na nakijken staat er weer hoe de site de regels leest.
  h().stapMelding = null;
  const x = bron.dataset.stappen;
  if (x !== stapLetter) {
    stapLetter = x;
    r.paneel.querySelector('#rh-staptoetsen').innerHTML = stapToetsenHTML(x, r.toets);
    v.placeholder = `Bijvoorbeeld:\n${x}^2 - 6${x} + 5 = 0\n${x} = 1 of ${x} = 5`;
  }
  // Na Toon uitwerking of een goed antwoord is de vraag klaar: dan kun je het vak lezen, maar niet meer wijzigen.
  v.readOnly = bron.disabled;
  r.paneel.querySelectorAll('#rh-staptoetsen button').forEach((b) => (b.disabled = bron.disabled));
  teken();
}

// Wat onder het vak staat: een melding van Neem over, anders hoe de site de regels leest, en bij een leeg vak een korte
// uitleg. De uitleg staat ook altijd voor een schermlezer bij het vak (rh-stapuitleg).
function teken() {
  const v = vak(),
    zien = r.paneel.querySelector('#rh-stapzien'),
    x = bronVan()?.dataset.stappen ?? 'x';
  const m = h().stapMelding;
  zien.classList.toggle('fout', !!m && !m.ok);
  if (m) zien.textContent = m.tekst;
  else if (v.value.trim()) zien.innerHTML = STAPPEN.zien?.(v.value, x) ?? '';
  else
    zien.innerHTML =
      '<span class="muted">Zet elke vergelijking op een eigen regel. Telt niet mee, maar is je antwoord fout, dan zoek ik de regel waar het misging.</span>';
  zien.scrollTop = zien.scrollHeight;
  r.paneel.querySelector('#rh-stapneem').disabled = v.readOnly || !v.value.trim();
}

// Het vak is gewijzigd: zet het ook in de bron, zodat het bij de vraag blijft.
function gewijzigd() {
  const bron = bronVan();
  if (bron && !bron.disabled) bron.value = vak().value;
  h().stapMelding = null;
  teken();
}

// Een toets van het tabblad. Staat de cursor in het vak, dan typt hij daar, anders achteraan.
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
  else if (k !== 'WIS' || a === b) voor = r.uitdrukkingTyp(voor, k);
  v.value = (voor + na).slice(0, 1000);
  if (actief) v.setSelectionRange(voor.length, voor.length);
  gewijzigd();
  if (k === 'REGEL') return r.zeg('Nieuwe regel.');
  // De regel waar de leerling typt.
  r.zeg(r.uitspraak(voor.split('\n').pop() + na.split('\n')[0]) || 'leeg');
}

// Het gewone toetsenbord, als de focus in het paneel staat maar niet in het vak: de toetsen typen in het vak, en Enter
// geeft een nieuwe regel. Geeft true als de toets iets deed.
function toets(e) {
  const t = { '×': '*', '·': '*', '−': '-', '²': '^2', Backspace: 'WIS', Enter: 'REGEL' };
  const k = t[e.key] ?? e.key.toLowerCase();
  if (!/^[0-9a-z+\-*/^(),√ =±]$/.test(k) && !['WIS', 'REGEL', '^2'].includes(k)) return false;
  typ(k);
  return true;
}

// Neem over: de laatste regel letterlijk in de antwoordvelden. Wat niet past, vult het niet in; dan zegt het waarom.
// Het kijkt niet na: dat doet de leerling zelf met Controleer.
function neemOver() {
  const bron = bronVan();
  if (!bron || bron.disabled || !STAPPEN.overnemen) return;
  const pfx = bron.id.slice(0, -2),
    namen = bron.dataset.namen.split('|');
  const els = namen.map((_, i) => document.getElementById(`${pfx}f${i}`));
  const uit = STAPPEN.overnemen(
    vak().value,
    els.map((el, i) => ({
      naam: el && !el.disabled ? namen[i] : '',
      waarde: el?.value ?? '',
      punt: /coördinaat/.test(el?.getAttribute('aria-label') ?? ''),
    })),
    bron.dataset.stappen,
  );
  if (uit.reden) h().stapMelding = { ok: false, tekst: uit.reden };
  else {
    for (const [i, w] of uit.vul) {
      els[i].value = w;
      els[i].dispatchEvent(new Event('input', { bubbles: true }));
    }
    const wat = uit.vul
      .map(([i, w]) => `${r.veldNaam(els[i]).replace(/\s*=$/, '')}: ${w}`)
      .join('; ');
    h().stapMelding = { ok: true, tekst: `Ingevuld: ${wat}. Kijk het na met Controleer.` };
  }
  teken();
  r.teken();
  r.zeg(h().stapMelding.tekst);
}

export { begin, zet, typ, toets, stapToetsenHTML };
