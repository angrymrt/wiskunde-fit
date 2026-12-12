// Het veld voor een uitdrukking die de leerling zelf typt (#304), zoals 12a^3b^6 of 2a/(3c). Het is een
// vak met meer regels, zodat de leerling stap voor stap kan herleiden (#319): elke stap op een eigen
// regel, en de laatste stap is het antwoord. Onder het veld staat hoe de site leest wat er staat, in
// wiskundezetting, elke stap op een eigen regel met = ervoor. Het lezen zelf staat in uitdrukking.js,
// dat met het onderwerp laadt. Dit bestand staat in interactief.js, dat ook met een onderwerp laadt, zodat
// het eerste bezoek niet groter wordt. Het veld maken kan zonder DOM; alleen toonUitdrukking gebruikt die.
import { STAPPEN, UITDRUKKING } from '../math.js';
import { esc, T } from '../typeset.js';

// Wat onder het veld staat. Het zichtbare deel is voor een schermlezer verborgen, want die leest de
// opmaak slecht voor. In plaats daarvan staat er een zin in woorden. Het veld verwijst ernaar met
// aria-describedby, zodat een schermlezer hem voorleest als je naar het veld gaat, en niet bij elke toets.
// Bij meer stappen leest een schermlezer alleen de laatste stap voor, want daar typt de leerling.
function zienHTML(waarde) {
  const lijst = UITDRUKKING.stappen ? UITDRUKKING.stappen(waarde) : [];
  if (!lijst.length) return '';
  const rij = (s, k) =>
    `<span class="uitdr-stap">${k ? '= ' : ''}${UITDRUKKING.lees(s) ? UITDRUKKING.html(s) : '<span class="muted">dit kan ik nog niet lezen</span>'}</span>`;
  if (lijst.length === 1 && !UITDRUKKING.lees(lijst[0]))
    return '<span class="muted">Dit kan ik nog niet lezen.</span>';
  const laatste = lijst[lijst.length - 1],
    zeg = UITDRUKKING.lees(laatste)
      ? `Zo lees ik het: ${esc(UITDRUKKING.zeg(laatste))}.`
      : 'Dit kan ik nog niet lezen.';
  return `<span aria-hidden="true"><span class="muted">Zo lees ik het:</span> ${lijst.map(rij).join('')}</span><span class="sr">${lijst.length > 1 ? `Stap ${lijst.length}. ` : ''}${zeg}</span>`;
}

// Het veld met de tekst ervoor en eronder hoe het eruitziet. Bij het eerste veld met een uitdrukking staat
// ook hoe je een macht, wortel en breuk typt. De letters voor de Rekenhulp staan in data-uitdrukking.
function uitdrukkingVeld(q, i, pfx, waarde, cl, locked) {
  const f = q.fields[i],
    id = `${pfx}f${i}`,
    letters = String(f.uitdrukking.letters ?? '').replace(/[^a-z]/g, ''),
    naam = f.label ? `aria-label="${esc(f.label)}"` : f.pre ? '' : `aria-label="Antwoord ${i + 1}"`,
    tip =
      q.fields.findIndex((g) => g.uitdrukking) === i
        ? '<p class="small muted">Een macht typ je als a^3, een wortel als √5 of wortel 5, een breuk als 2a/(3c) en een gemengd getal als 2 1/3. Tussenstappen mogen: zet elke stap op een nieuwe regel. De laatste stap is je antwoord. Nakijken doe je met Controleer, of met Ctrl+Enter.</p>'
        : '';
  const input = `<textarea id="${id}" rows="3" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="600" data-uitdrukking="${letters}" aria-keyshortcuts="Control+Enter" ${naam} aria-describedby="${pfx}q ${id}z" ${locked ? 'disabled' : ''}>${esc(waarde ?? '')}</textarea>`;
  return `<label class="fld uitdr ${cl}">${f.pre ? `<span>${T(f.pre)}</span>` : ''}${input}</label><div class="uitdr-zien" id="${id}z">${zienHTML(waarde)}</div>${tip}`;
}

// Het vak voor tussenstappen bij een vergelijking (#393), onder de antwoordvelden. Het is niet verplicht en telt
// niet mee: wat erin staat, komt in de waarden van de vraag na die van de velden (readVals in question-form.js).
// Elke regel is een vergelijking. Onder het vak staat hoe de site de regels leest; dat en het nakijken staan in
// tussenstappen.js, dat met het onderwerp laadt en STAPPEN invult. De onbekende staat in data-stappen, voor de
// toetsen van de Rekenhulp.
function stappenVeld(q, pfx, waarde, locked) {
  const id = `${pfx}st`,
    x = q.tussenstappen.x;
  return `<label class="fld uitdr tussen"><span>Je tussenstappen <span class="muted">(hoeft niet)</span></span><textarea id="${id}" rows="4" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="1000" data-stappen="${x}" aria-keyshortcuts="Control+Enter" aria-describedby="${id}u ${id}z" ${locked ? 'disabled' : ''}>${esc(waarde ?? '')}</textarea></label><div class="uitdr-zien" id="${id}z">${STAPPEN.zien?.(waarde, x) ?? ''}</div><p class="small muted" id="${id}u">Zet elke vergelijking op een eigen regel, zoals <span class="nowrap">${x}^2 - 6${x} + 5 = 0</span> en daaronder <span class="nowrap">${x} = 1 of ${x} = 5</span>. Een kwadraat typ je als ${x}^2. Je tussenstappen tellen niet mee, maar is je antwoord fout, dan zoek ik de regel waar het misging.</p>`;
}

// Na elke toets in zo'n veld: zet onder het veld hoe het eruitziet.
function toonUitdrukking(el) {
  const stappen = el?.hasAttribute?.('data-stappen');
  if (!stappen && !el?.hasAttribute?.('data-uitdrukking')) return;
  const zien = document.getElementById(`${el.id}z`);
  if (zien)
    zien.innerHTML = stappen
      ? (STAPPEN.zien?.(el.value, el.dataset.stappen) ?? '')
      : zienHTML(el.value);
}

export { uitdrukkingVeld, stappenVeld, toonUitdrukking };
