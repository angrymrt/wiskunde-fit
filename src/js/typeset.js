// Zet tekst om naar wiskundezetting in HTML. Zie "T-notatie" in de skill vraag-toevoegen.

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Het boek kent twee soorten min: de aftrekmin (5 − 3) en de negatieve min van een negatief getal
// (8 − -3, 4 · -2), die korter is. Beide zijn het teken − (U+2212), zodat een schermlezer ze als
// "min" leest; de negatieve min is in styles.css (.nmin) alleen smaller. Hij staat met het getal
// erachter in .negatief, zodat de regel daartussen niet kan afbreken.
const NMIN = '<span class="nmin">−</span>';
// Een min is een negatieve min als er direct een getal, breuk of letter achter staat, en ervoor
// niets, een spatie, een rekenteken of een haakje openen.
const voorNeg = /^$|[\s([*·×:+=<>≤≥≈∨,;]/;
const naNeg = /[\d{A-Za-zÀ-ÿ]/;
// Een wortel: het wortelteken is een getekende lijn die vastzit aan de streep, want het teken uit een
// lettertype verschilt per toestel en sluit niet aan (#325). Wat onder het wortelteken staat, is een
// inline-block met de streep als rand: zo is de lijn zo hoog als wat eronder staat, ook een breuk, en
// staat de streep in een noemer niet op de breukstreep. De opmaak staat hier en niet in styles.css,
// want de CSS zit tegen zijn grens (#80). `binnen` is al HTML. Een derdemachtswortel (#104) heeft een
// kleine 3 boven het haakje van het wortelteken, en wat meer ruimte ervoor.
const wortel = (binnen, derde = false) =>
  `<span class="wortel" style="display:inline-block;position:relative;margin-left:${derde ? 0.85 : 0.72}em;line-height:1.15;padding-top:0.1em"><span class="sr">${derde ? 'derdemachtswortel' : 'wortel'} </span>${derde ? '<span aria-hidden="true" style="position:absolute;right:calc(100% + 0.32em);bottom:48%;font-size:0.6em;line-height:1">3</span>' : ''}<svg aria-hidden="true" style="position:absolute;left:-0.62em;top:-1px;bottom:0;height:calc(100% + 1px)" width="0.6em" viewBox="0 0 10 20" preserveAspectRatio="none" overflow="visible" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M0 12.5L2.5 11L5.5 20L10 0" vector-effect="non-scaling-stroke"/></svg>${binnen}</span>`;
// Een wortel in gewone tekst: √ met direct een getal of een losse letter erachter, zoals √45, √12,25
// of √x (#331). Net zo ∛ voor een derdemachtswortel, ook van een negatief getal: ∛-8. Staat er meer
// onder, zoals een breuk, dan staat dat tussen rechte haken: ∛[{27/8}] of √[16 + 9]. Een schermlezer
// hoort dan waar de wortel ophoudt.
const WORTEL = /^([√∛])(?:\[([^\]]*)\]|(.+))$/;
// De wortels in een melding bij een valkuil. Een melding is gewone tekst, die het oefenscherm zo toont
// en Cijfers met T: zo krijgen ze allebei het getekende wortelteken (#331).
const wortelsIn = (s) =>
  String(s).replace(/√(\d+(?:,\d+)?)|∛([-−]?\d+(?:,\d+)?)/g, (_, n, m) =>
    m ? wortel(m.replace('-', '−'), true) : wortel(n),
  );
/* T zet een regel tekst om naar wiskundezetting: losse letters cursief, {a/b} is een breuk, * is een maalpunt. */
function T(s) {
  s = String(s);
  let o = '';
  const re =
    /\{\{=?[a-z-]+\|[^{}|<>]+\}\}|[√∛]\[[^\]]*\]|(?:√|∛[-−]?(?=\d))\d+(?:,\d+)?|[√∛][A-Za-z](?![A-Za-zÀ-ÿ])|\{[^{}]*\}|\^[0-9a-zA-Z]+|_[0-9A-Za-z]+|[FZ]-hoek[a-z]*|0-punt|[A-Za-zÀ-ÿ]+|\d+(?:[.,]\d+)?|\s+|[\s\S]/g;
  let m,
    neg = false;
  while ((m = re.exec(s))) {
    const t = m[0],
      i = m.index,
      p = s[i - 1] || '',
      n = s[i + t.length] || '';
    if (t.startsWith('{{')) {
      // Een term met uitleg: {{id|woord}}. Met = erbij ({{=id|woord}}) is dit de plek waar de term wordt
      // uitgelegd. Op de pagina van dat onderwerp is zo'n term gewone tekst, want de woordenlijst onder de
      // uitleg legt hem daar uit (ui/termpopup.js). De popup komt van main.js, zie ui/termen.js.
      const [id, woord] = t.slice(t[2] === '=' ? 3 : 2, -2).split('|');
      o += `<span class="term" data-term="${id}">${esc(woord)}</span>`;
    } else if (WORTEL.test(t)) {
      const [, teken, haken, los] = t.match(WORTEL);
      o += wortel(
        haken === undefined ? T(los) : `${T(haken)}<span class="sr"> einde wortel</span>`,
        teken === '∛',
      );
    } else if (t[0] === '{' && t.length > 2) {
      const b = t.slice(1, -1);
      let k;
      if ((k = b.match(/^(-?)(\d+) (\d+)\/(\d+)$/)))
        o += `${k[1] ? `<span class="negatief">${NMIN}` : ''}${k[2]}<span class="f"><span>${k[3]}</span><span>${k[4]}</span></span>${k[1] ? '</span>' : ''}`;
      else {
        const c = b.lastIndexOf('/');
        o += `<span class="f"><span>${T(b.slice(0, c))}</span><span>${T(b.slice(c + 1))}</span></span>`;
      }
    } else if (t[0] === '^' && t.length > 1) o += `<sup>${T(t.slice(1))}</sup>`;
    else if (t[0] === '_' && t.length > 1) o += `<sub>${T(t.slice(1))}</sub>`;
    // F-hoeken en het 0-punt van de geodriehoek houden hun koppelteken.
    else if (/^[FZ]-hoek|^0-punt$/.test(t)) o += t;
    else if (/^[A-Za-z]$|^[A-Z]{2,8}$|^[ab]x$/.test(t)) o += `<span class="v">${t}</span>`;
    else if (t === '-' && voorNeg.test(p) && naNeg.test(n)) {
      // Het getal erachter komt in de volgende ronde; daarna sluit .negatief.
      o += `<span class="negatief">${NMIN}`;
      neg = true;
      continue;
    } else if (t === '-') o += /[A-Za-zÀ-ÿ]/.test(p) && /[A-Za-zÀ-ÿ]/.test(n) ? '-' : '−';
    else if (t === '*') o += '·';
    else o += esc(t);
    if (neg) {
      o += '</span>';
      neg = false;
    }
  }
  return o;
}
const vt = (top, bot) =>
  `<table class="vt"><tr>${top.map((c) => `<td>${T(c)}</td>`).join('')}</tr><tr>${bot.map((c) => `<td>${T(c)}</td>`).join('')}</tr></table>`;
// Een tabel met veel kolommen kan op een telefoon opzij schuiven. Geef die een naam (label): dan kun
// je hem ook met het toetsenbord schuiven. De naam is uniek op het scherm.
const dt = (rows, label) =>
  `<div class="scroll"${label ? ` role="region" tabindex="0" aria-label="${esc(label).replace(/"/g, '&quot;')}"` : ''}><table class="dt">${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${T(c)}</td>` : `<th>${T(c)}</th>`)).join('')}</tr>`).join('')}</table></div>`;
// Een tabel met een titel, een kopregel en per rij een naam vooraan, zoals een tabel met gegevens in
// het boek. De titel staat in gewone letters, want een schermlezer spelt een woord in hoofdletters
// soms letter voor letter. De naam (label) is uniek op het scherm, net als bij dt. Een totaalrij staat
// apart onderaan, dikgedrukt en met een streep erboven, zodat te zien is dat het de som van de rijen erboven is.
const tabel = (title, head, rows, label, totaal) =>
  `<div class="scroll" role="region" tabindex="0" aria-label="${esc(label).replace(/"/g, '&quot;')}"><table class="dt">${title ? `<caption>${esc(title)}</caption>` : ''}<tr>${head.map((c) => `<th scope="col">${T(c)}</th>`).join('')}</tr>${[...rows, ...(totaal ? [totaal] : [])].map((r, k) => `<tr${totaal && k === rows.length ? ' class="totaal"' : ''}>${r.map((c, i) => (i ? `<td>${T(c)}</td>` : `<th scope="row">${T(c)}</th>`)).join('')}</tr>`).join('')}</table></div>`;
// Een pijlschema zoals in het boek: vakken, met tussen elk paar heen een pijl met × en terug een
// pijl met :, zoals oud → nieuw met × 1,12 en terug : 1,12. factoren staan tussen de vakken, als
// tekst. Een schermlezer leest de zin uit aria-label.
function schema(vakken, factoren) {
  const zin = factoren
    .map((f, i) => `Van ${vakken[i]} naar ${vakken[i + 1]} keer ${f}, terug gedeeld door ${f}.`)
    .join(' ');
  const delen = vakken.map((v, i) =>
    i
      ? `<span class="pijlen"><span class="pijl">× ${esc(factoren[i - 1])}</span><span class="pijl terug">: ${esc(factoren[i - 1])}</span></span><span class="vak">${T(v)}</span>`
      : `<span class="vak">${T(v)}</span>`,
  );
  return `<span class="schema" role="img" aria-label="Pijlschema. ${esc(zin).replace(/"/g, '&quot;')}">${delen.join('')}</span>`;
}
const stepsHTML = (st) =>
  `<ul class="steps">${st.map((s) => `<li>${typeof s === 'string' ? T(s) : s.h}</li>`).join('')}</ul>`;

export { esc, T, vt, dt, tabel, schema, stepsHTML, wortel, wortelsIn };
