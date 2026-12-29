// Het veld voor een uitdrukking die de leerling zelf typt (#304), zoals 12a^3b^6 of 2a/(3c). Het is een
// vak met meer regels, zodat de leerling stap voor stap kan herleiden (#319): elke stap op een eigen
// regel, en de laatste stap is het antwoord. Onder het veld staat hoe de site leest wat er staat, in
// wiskundezetting, elke stap op een eigen regel met = ervoor. Bij een ontbinding (#337) en een formule is
// het veld één regel. Het lezen zelf staat in uitdrukking.js,
// dat met het onderwerp laadt. Een formule is de uitzondering: die is één regel (#336). Dit bestand staat in interactief.js, dat ook met een onderwerp laadt, zodat
// het eerste bezoek niet groter wordt. Het veld maken kan zonder DOM; alleen toonUitdrukking gebruikt die.
import { BEREKENING, UITDRUKKING } from '../math.js';
import { esc, T } from '../typeset.js';

// Bij een formule (de optie links, #336) is het veld één regel: de formule zelf. De berekening typt de leerling in het
// tabblad Stappen van de Rekenhulp.
// exponent is de letter die na ^ mag, zoals t in 40 · 1,5^t (#104).
function formuleZienHTML(waarde, links, functie, exponent) {
  const lijst = UITDRUKKING.stappen?.(waarde) ?? [],
    s = lijst[lijst.length - 1];
  if (!s) return '';
  // Een andere letter links van =, zoals b = 49, is fout: toon dan niet y = 49.
  const letter = /^\s*([a-z])\s*=\s*\S/i.exec(String(waarde).trim().split('\n')[0])?.[1];
  if (letter && letter.toLowerCase() !== links.toLowerCase())
    return `<span class="muted">Links van = hoort ${functie ? `${esc(functie)} of` : 'de letter'} ${esc(links)}.</span>`;
  // Bij een topvorm (#339) is g(x) = goed, maar f(x) = niet.
  const naam = functie && /^\s*([a-z])\s*\(\s*x\s*\)\s*=/i.exec(String(waarde))?.[1];
  if (naam && naam.toLowerCase() !== functie[0])
    return `<span class="muted">Links van = hoort ${esc(functie)} of ${esc(links)}.</span>`;
  if (!UITDRUKKING.lees(s, exponent))
    return '<span class="muted">Dit kan ik nog niet lezen.</span>';
  return `<span aria-hidden="true"><span class="muted">Zo lees ik het:</span> ${T(`${functie || links} =`)} ${UITDRUKKING.html(s, exponent)}</span><span class="sr">Zo lees ik het: ${esc(functie || links)} is ${esc(UITDRUKKING.zeg(s, exponent))}.</span>`;
}

// Een veld voor twee getallen met + of − (#338), met de woorden vast erachter. Eronder staat de hele formule,
// zodat te zien is dat alleen het tweede getal keer die woorden gaat.
function somZienHTML(waarde, pre, post) {
  if (!String(waarde ?? '').trim()) return '';
  const r = BEREKENING.leesSom?.(waarde, post);
  if (!r) return '<span class="muted">Typ twee getallen met + of − ertussen.</span>';
  const getal = (x) => String(x).replace('.', ',').replace('-', '−');
  return `<span class="muted">Zo lees ik het:</span> ${esc(pre)} ${getal(r.a)} ${r.teken === '-' ? '−' : '+'} ${getal(r.b)} ${esc(post)}`;
}
function somVeld(q, i, pfx, waarde, cl, locked) {
  const f = q.fields[i],
    id = `${pfx}f${i}`,
    attr = (s) => esc(s).replace(/"/g, '&quot;');
  return `<label class="fld som ${cl}"><span>${T(f.pre)}</span><span class="fin"><input type="text" id="${id}" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100" data-som="${attr(f.post)}" data-pre="${attr(f.pre)}" aria-label="${attr(f.label)}" aria-describedby="${pfx}q ${id}n ${id}z" value="${attr(waarde ?? '')}" ${locked ? 'disabled' : ''}><span>${T(f.post)}</span></span></label><span class="sr" id="${id}n">${esc(f.pre.replace(/\s*=$/, ''))} is: twee getallen, daarachter staat al keer ${esc(f.post.replace(/^·\s*/, ''))}.</span><div class="uitdr-zien" id="${id}z">${somZienHTML(waarde, f.pre, f.post)}</div>`;
}

// Wat onder het veld staat. Het zichtbare deel is voor een schermlezer verborgen, want die leest de
// opmaak slecht voor. In plaats daarvan staat er een zin in woorden. Het veld verwijst ernaar met
// aria-describedby, zodat een schermlezer hem voorleest als je naar het veld gaat, en niet bij elke toets.
// Bij meer stappen leest een schermlezer alleen de laatste stap voor, want daar typt de leerling.
function zienHTML(waarde, links, eenRegel, functie, exponent) {
  if (links) return formuleZienHTML(waarde, links, functie, exponent);
  let lijst = UITDRUKKING.stappen ? UITDRUKKING.stappen(waarde) : [];
  // Bij een ontbinding telt alleen het laatste stuk: x^2 + 5x = x(x + 5) is x(x + 5).
  if (eenRegel) lijst = lijst.slice(-1);
  if (!lijst.length) return '';
  // Een regel die met een letter begint, zoals a = 8g + 5, krijgt die letter terug, en een losse regel krijgt
  // geen =: ze zijn niet gelijk aan de regel erboven.
  const d = eenRegel ? [] : (UITDRUKKING.delen?.(waarde) ?? []);
  const voor = (k) => (d[k]?.naam ? `${T(`${d[k].naam} =`)} ` : k && !d[k]?.los ? '= ' : '');
  // De letter van de laatste stap, voor de zin voor een schermlezer.
  const van = d[d.length - 1]?.van;
  const rij = (s, k) =>
    `<span class="uitdr-stap">${voor(k)}${UITDRUKKING.lees(s) ? UITDRUKKING.html(s) : '<span class="muted">dit kan ik nog niet lezen</span>'}</span>`;
  if (lijst.length === 1 && !UITDRUKKING.lees(lijst[0]))
    return '<span class="muted">Dit kan ik nog niet lezen.</span>';
  const laatste = lijst[lijst.length - 1],
    zeg = UITDRUKKING.lees(laatste)
      ? `Zo lees ik het: ${van ? `${esc(van)} is ` : ''}${esc(UITDRUKKING.zeg(laatste))}.`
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
    links = f.uitdrukking.links,
    product = !!f.uitdrukking.product,
    topvorm = f.uitdrukking.topvorm,
    exponent = f.uitdrukking.exponent,
    tip =
      q.fields.findIndex((g) => g.uitdrukking) !== i
        ? ''
        : product
          ? '<p class="small muted">Typ de ontbinding op één regel, met haakjes.</p>'
          : topvorm
            ? '<p class="small muted">Typ de formule op één regel. Een kwadraat typ je als ^2. Je berekening kun je in de Rekenhulp typen, bij Stappen.</p>'
            : exponent
              ? `<p class="small muted">Typ de formule op één regel. Keer typ je als · of *, en een exponent met ^, zoals 5^${esc(exponent)}. Je berekening kun je in de Rekenhulp typen, bij Stappen.</p>`
              : links && f.uitdrukking.zonderRekenen
                ? '<p class="small muted">Typ de formule op één regel.</p>'
                : links
                  ? `<p class="small muted">Typ de formule op één regel. Een breuk typ je als 2/3${esc(letters)}. Je berekening kun je in de Rekenhulp typen, bij Stappen.</p>`
                  : '<p class="small muted">Een macht typ je als a^3, een wortel als √5 of wortel 5, een breuk als 2a/(3c) en een gemengd getal als 2 1/3. Tussenstappen mogen: zet elke stap op een nieuwe regel. De laatste stap is je antwoord. Nakijken doe je met Controleer, of met Ctrl+Enter.</p>';
  const attrs = `inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" data-uitdrukking="${letters}" ${naam} aria-describedby="${pfx}q ${id}z" ${locked ? 'disabled' : ''}`;
  const input =
    links || product
      ? `<input type="text" id="${id}" ${attrs} maxlength="200" ${product ? 'data-product' : `data-formule="${esc(links)}"${f.uitdrukking.zonderRekenen ? ' data-zonder-rekenen' : ''}${topvorm ? ` data-functie="${esc(topvorm)}"` : ''}${exponent ? ` data-exponent="${esc(exponent)}"` : ''}`} value="${esc(waarde ?? '').replace(/"/g, '&quot;')}">`
      : `<textarea id="${id}" rows="3" ${attrs} maxlength="600" aria-keyshortcuts="Control+Enter">${esc(waarde ?? '')}</textarea>`;
  return `<label class="fld uitdr ${cl}">${f.pre ? `<span>${T(f.pre)}</span>` : ''}${input}</label><div class="uitdr-zien" id="${id}z">${zienHTML(waarde, links, product, topvorm, exponent)}</div>${tip}`;
}

// Na elke toets in zo'n veld: zet onder het veld hoe het eruitziet.
function toonUitdrukking(el) {
  const som = el?.hasAttribute?.('data-som');
  if (!som && !el?.hasAttribute?.('data-uitdrukking')) return;
  const zien = document.getElementById(`${el.id}z`);
  if (zien && som) zien.innerHTML = somZienHTML(el.value, el.dataset.pre, el.dataset.som);
  else if (zien)
    zien.innerHTML = zienHTML(
      el.value,
      el.dataset.formule,
      el.hasAttribute('data-product'),
      el.dataset.functie,
      el.dataset.exponent,
    );
}

export { somVeld, uitdrukkingVeld, toonUitdrukking };
