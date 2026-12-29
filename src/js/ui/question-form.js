// Invoervelden van een vraag tekenen en uitlezen, voor oefenen en proeftoets.
import { isDrawing, parseNum } from '../answers.js';
import { BEREKENING, UITDRUKKING } from '../math.js';
import { pathFor } from '../routes.js';
import { topicOf } from '../stof.js';
import { esc, T } from '../typeset.js';
import { klaar as interactiefKlaar, somVeld, uitdrukkingVeld } from './interactief.js';
import { MAX_TEKST, meldVoetHTML, melding, WAT } from './melden.js';
import { app, state } from './state.js';

function fieldsHTML(q, pfx, vals = [], marks = null, locked = false) {
  // Keuzes met een figuur, zoals schetsen van een grafiek, staan naast elkaar zolang ze passen. De
  // beschrijving van de figuur is de naam van de keuze voor een schermlezer.
  if (q.mc)
    return `<div class="opts${q.mc.opts.some((o) => /^<svg/.test(o)) ? ' figs' : ''}" role="radiogroup" aria-labelledby="${pfx}q">${q.mc.opts.map((o, i) => `<label class="opt ${marks ? (i === q.mc.a && marks.reveal ? 'ok' : String(vals[0]) === String(i) ? (marks.each[0] ? 'ok' : 'no') : '') : ''}"><input type="radio" name="${pfx}mc" id="${pfx}m${i}" value="${i}" ${String(vals[0]) === String(i) ? 'checked' : ''} ${locked ? 'disabled' : ''}><span>${o}</span></label>`).join('')}</div>`;
  // Een tekening (#232): wat de leerling tekent, staat als tekst in een verborgen veld. Dat is goed als
  // alle delen van de tekening goed zijn. De knoppen erbij zet ui/tekenen.js in .teken-knoppen.
  // Bij een tekening staan vooraan in marks.each de delen van de tekening, en daarachter de gewone velden.
  const delen = q.teken && marks ? marks.each.length - q.fields.length + 1 : 1,
    goedVeld = (i) =>
      q.teken && !i ? marks.each.slice(0, delen).every(Boolean) : marks.each[i + delen - 1];
  return `<div class="fields${q.compact ? ' compact' : ''}">${q.fields
    .map((f, i) => {
      const cl = marks ? (goedVeld(i) ? 'ok' : 'no') : '',
        br = f.br ? '<span class="fbreak"></span>' : '';
      // Een uitdrukking (#304), met eronder hoe die eruitziet. Dat veld laadt met het onderwerp (interactief.js).
      if (f.uitdrukking && interactiefKlaar())
        return br + uitdrukkingVeld(q, i, pfx, vals[i], cl, locked);
      if (f.som && interactiefKlaar()) return br + somVeld(q, i, pfx, vals[i], cl, locked);
      if (f.sel)
        return `${br}<label class="fld ${cl}">${f.pre ? `<span>${T(f.pre)}</span>` : ''}<select id="${pfx}f${i}" aria-label="${f.label || 'Kies het teken'}" aria-describedby="${pfx}q" ${locked ? 'disabled' : ''}><option value="">kies</option>${f.sel.map((o) => `<option ${vals[i] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>${f.post ? `<span>${T(f.post)}</span>` : ''}</label>`;
      const input = `<input id="${pfx}f${i}" ${f.teken ? 'type="hidden" data-teken' : `type="text" inputmode="text" autocomplete="off"${f.berekening ? ' data-berekening spellcheck="false"' : ''}`} ${f.label ? `aria-label="${f.label}"` : f.pre ? '' : `aria-label="Antwoord ${i + 1}"`} aria-describedby="${pfx}q" value="${esc(vals[i] ?? '').replace(/"/g, '&quot;')}" ${locked ? 'disabled' : ''}>`;
      // Het veld en de eenheid erachter blijven bij elkaar als het veld op een smal scherm onder
      // de tekst ervoor komt te staan.
      return `${br}<label class="fld${f.berekening ? ' bereken' : ''} ${cl}">${f.pre ? `<span>${T(f.pre)}</span>` : ''}${f.post ? `<span class="fin">${input}<span>${T(f.post)}</span></span>` : input}</label>`;
    })
    .join(
      '',
    )}${q.teken ? '<div class="teken-knoppen"></div>' : ''}${pfx === 'p' && q.tussenstappen ? stappenBron(q, pfx, vals[q.fields.length], locked) : ''}</div>${pfx === 'p' && (q.tussenstappen || q.stappenKnop) ? STAPPEN_KNOP : ''}`;
}

// De tussenstappen bij een vergelijking (#393) typt de leerling in het tabblad Stappen van de Rekenhulp, en de site
// kijkt ze na. Dat paneel staat buiten het scherm, dus wat erin staat, staat ook in een verborgen veld in het
// formulier: zo komt het met readVals in de waarden van de vraag, en blijft het bij de vraag als het scherm opnieuw
// wordt getekend. De Rekenhulp is er alleen bij oefenen, nog niet in de proeftoets (#214). data-stappen is de
// onbekende. Bij een andere vraag blijven de tussenstappen alleen in het geheugen van de Rekenhulp (#32).
function stappenBron(q, pfx, waarde, locked) {
  return `<input type="hidden" id="${pfx}st" data-stappen="${q.tussenstappen.x}" value="${esc(waarde ?? '').replace(/"/g, '&quot;')}"${locked ? ' disabled' : ''}>`;
}
// De naam van een antwoordveld voor Neem over in het tabblad Stappen: wat vlak voor de laatste = in de tekst voor
// het veld staat, zoals x bij "∨ x =" of "f(x) = g(x) geeft x =", en x^2 bij "x^2 =" (net zo x^3). Een naam is een letter of een
// woord, ook met een index (x_A) of een kwadraat: een getal of een berekening zoals "20 * 6 =" is geen naam. Een veld
// zonder = ervoor, zoals een coördinaat in A(…, …), een keuzelijst of een veld voor een berekening, heeft geen naam.
function stapNaam(f) {
  if (f.sel || f.teken || f.berekening || f.uitdrukking || f.som) return '';
  const naam = /(?:^|\s)([^\s=(),:]+)\s*=\s*$/.exec(f.pre ?? '')?.[1] ?? '';
  return /^[a-z]+(_[a-z0-9]+)?(\^[23]|²)?$/i.test(naam) ? naam : '';
}
// Zo vindt de leerling het tabblad Stappen, zonder dat de Rekenhulp vanzelf opent. De knop staat er bij tussenstappen die
// de site nakijkt, en bij een vraag met stappenKnop, waar het rekenen alleen voor de leerling zelf is (#337). Op een telefoon staat de
// Rekenhulp er al; dan gaat de knop naar het tabblad.
const PEN_ICON =
  '<svg class="icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M3 13l.6-2.9 7.2-7.2a1.4 1.4 0 0 1 2 0l.3.3a1.4 1.4 0 0 1 0 2L5.9 12.4z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M9.5 5.2l1.3 1.3" stroke="currentColor" stroke-width="1.5"/></svg>';
const STAPPEN_KNOP = `<p class="small stappen-open"><button class="btn quiet stappen-knop" type="button" data-act="stappen">${PEN_ICON}<span class="bt">Typ je tussenstappen</span></button><span class="muted">In de Rekenhulp. Hoeft niet en telt niet mee.</span></p>`;
// De waarden van de velden. Heeft de vraag tussenstappen (#393), dan staat wat daarin staat er als laatste
// achter. Het nakijken kijkt alleen naar de velden, dus het telt niet mee.
function readVals(q, pfx) {
  if (q.mc) {
    const c = app.querySelector(`input[name="${pfx}mc"]:checked`);
    return [c ? c.value : ''];
  }
  const vals = q.fields.map((f, i) => {
    const el = document.getElementById(pfx + 'f' + i);
    return el ? el.value : '';
  });
  const st = q.tussenstappen && document.getElementById(`${pfx}st`);
  return st ? [...vals, st.value] : vals;
}
// Een melding als een ingevuld veld niet te lezen is, of '' als alles te lezen is.
function unreadable(q, vals) {
  if (q.mc) return '';
  const leeg = (i) => !vals[i].trim();
  if (q.fields.some((f, i) => f.berekening && !leeg(i) && !BEREKENING.lees?.(vals[i])))
    return 'Deze berekening kan ik niet lezen. Kijk of elk haakje dicht is, en of er tussen twee getallen een rekenteken staat.';
  if (q.fields.some((f, i) => f.som && !leeg(i) && !BEREKENING.leesSom?.(vals[i], f.post)))
    return 'Typ twee getallen met + of − ertussen, zoals 8 − 2.';
  const nietTeLezen = q.fields.findIndex(
    (f, i) => f.uitdrukking && !leeg(i) && !UITDRUKKING.lees?.(vals[i], f.uitdrukking.exponent),
  );
  if (nietTeLezen >= 0) {
    const wat = [vals[nietTeLezen], q.fields[nietTeLezen].uitdrukking.exponent];
    return (
      (UITDRUKKING.welkeOnleesbaar?.(...wat) ?? '') +
      (UITDRUKKING.waaromOnleesbaar?.(...wat) || UITDRUKKING.onleesbaar)
    );
  }
  return q.fields.some(
    (f, i) =>
      !f.sel &&
      !f.teken &&
      !f.berekening &&
      !f.uitdrukking &&
      !f.som &&
      !leeg(i) &&
      Number.isNaN(parseNum(vals[i])),
  )
    ? 'Dit getal kan ik niet lezen. Schrijf bijvoorbeeld -2, 3,5 of 1 1/2.'
    : '';
}
// Een tekening is pas af als er geen ? meer in staat: zo'n punt is nog niet gezet (zie tekenvragen.js).
const empty = (q, vals) =>
  q.mc
    ? vals[0] === ''
    : q.fields.some((f, i) => !String(vals[i]).trim() || (f.teken && vals[i].includes('?')));

// De Rekenhulp (#18): welk niveau een vraag krijgt, of false als er geen is. Elke vraag heeft hem, ook meerkeuze en een
// tekenvraag, zodat de knoppen Volgende veld en Controleer op een telefoon altijd onderin staan. Een vraag kan het zelf
// zeggen met `rek`, anders geldt het onderwerp, en anders de uitgebreide Rekenhulp. `rek: false` zet hem uit, voor een
// vraag waarbij het rekenen de stof is.
//
// De niveaus: 'simpel' (alleen cijfers en rekentekens), 'uitgebreid' (ook x², √, xʸ, π en ANS), en voor goniometrie
// (#359) 'tan', 'sin' of 'cos' (die toets en zijn inverse, met √, x² en ANS) en 'goni' (sin, cos en tan met een toets
// 2nd voor de inverse, en ANS). De rij met toetsen staat in ui/rekenhulp.js.
export const REK_NIVEAUS = ['simpel', 'uitgebreid', 'tan', 'sin', 'cos', 'goni'];
export function rekNiveau(skill, q) {
  const rek = q.rek ?? topicOf(skill.id)?.rek ?? 'uitgebreid';
  // Een onbekende waarde, zoals een tikfout, is de uitgebreide Rekenhulp.
  return rek === false ? false : REK_NIVEAUS.includes(rek) ? rek : 'uitgebreid';
}
// Op een telefoon begint het paneel ingeklapt bij een vraag waar de toetsen niets te vullen hebben, of die het scherm
// nodig heeft: meerkeuze, alleen keuzelijsten en een tekenvraag.
const rekIngeklapt = (q) => !!q.mc || isDrawing(q) || !q.fields.some((f) => !f.sel);
const CALC_ICON =
  '<svg class="icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><rect x="3" y="1.5" width="10" height="13" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5.5 4.8h5M5.5 8h1M9.5 8h1M5.5 11h1M9.5 11h1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
// De knop, en de gegevens die het formulier meekrijgt: het niveau en een naam voor de vraag. De Rekenhulp ziet daaraan
// dat het een andere vraag is, en begint dan opnieuw.
function rekenhulpHTML(skill, q) {
  const niveau = rekNiveau(skill, q);
  if (!niveau) return { button: '', attrs: '' };
  return {
    button: `<button class="btn quiet share" type="button" data-act="rekenhulp" aria-expanded="${state.rekenhulp.open}">${CALC_ICON}<span class="bt">Rekenhulp</span></button>`,
    attrs: ` data-rek="${niveau}" data-vraag="${skill.id}-${q.seed}"${rekIngeklapt(q) ? ' data-rek-klap' : ''}${stapAttrs(q)}`,
  };
}

// Het tabblad Stappen (#32): bij elke vraag met een Rekenhulp, behalve bij een veld voor een uitdrukking, want dat
// heeft al een eigen vak voor stappen (#319). Een formule (#336) en een ontbinding (#337) zijn één regel en hebben het
// tabblad wel. Het formulier zegt welke letters de toetsen krijgen (data-stap), of
// ± en of erbij horen (data-stap-of), of ∛ erbij hoort (data-stap-derde, bij x³), en de namen van de velden voor Neem over (data-namen, met stapNaam).
function stapAttrs(q) {
  const s = stapToetsen(q);
  if (!s) return '';
  const namen = (q.fields ?? []).map(stapNaam);
  return ` data-stap="${s.letters}"${s.of ? ' data-stap-of' : ''}${q.tussenstappen?.derde ? ' data-stap-derde' : ''}${namen.some(Boolean) ? ` data-namen="${esc(namen.join('|'))}"` : ''}`;
}
// De losse letters die in de vraag in wiskundezetting staan, zoals x, s of p in "Los op: 4p = 1". Kleine letters
// eerst, met x voorop. Een letter die ergens voor een haakje staat, zoals de f van f(x) of de P van een punt, telt niet.
function vraagLetters(q) {
  const tekst = [q.q, ...(q.fields ?? []).flatMap((f) => [T(f.pre ?? ''), T(f.post ?? '')])]
    .join(' ')
    .replace(/<svg[\s\S]*?<\/svg>/g, '');
  const gevonden = [...tekst.matchAll(/<span class="v">([a-z])<\/span>/gi)].map((m) => m[1]);
  const functies = new Set(
    [...tekst.matchAll(/<span class="v">([a-z])<\/span>(?:<sub>[^<]*<\/sub>)?\(/gi)].map(
      (m) => m[1],
    ),
  );
  const rang = (l) => (l === 'x' ? 0 : l === l.toLowerCase() ? 1 : 2);
  return [...new Set(gevonden)].filter((l) => !functies.has(l)).sort((a, b) => rang(a) - rang(b));
}
// Welke letters en of het tabblad Stappen bij een vraag heeft, of null als het tabblad er niet is. De letters zijn de
// onbekende bij tussenstappen die de site nakijkt (#393), de letters uit de namen van de velden van een of twee
// letters, zoals x, t, x^2 of A en B bij AB, en dan de letters uit de vraag (vraagLetters), hoogstens vier. Een woord
// als lengte telt niet. ± en of horen bij een vraag met tussenstappen, en bij een vraag met x = … ∨ x = ….
function stapToetsen(q) {
  if (q.fields?.some((f) => f.uitdrukking && !f.uitdrukking.links && !f.uitdrukking.product))
    return null;
  // Bij een formule (#336) horen de letter van de formule en de letter links van = bij de toetsen.
  const formule = q.fields?.find((f) => f.uitdrukking?.links)?.uitdrukking;
  const namen = (q.fields ?? []).map(stapNaam).filter((n) => /^[a-z]{1,2}(\^2)?$/i.test(n));
  const letters = [
    ...new Set([
      ...(q.tussenstappen?.x ?? ''),
      ...(formule ? `${formule.letters}${formule.links}` : ''),
      ...namen.join('').replace(/\^2/g, ''),
      ...vraagLetters(q),
    ]),
  ].slice(0, 4);
  // Bij een formule is de vergelijking lineair: ± en of hebben daar geen zin.
  const of = (!!q.tussenstappen && !formule) || !!q.fields?.some((f) => /^\s*∨/.test(f.pre ?? ''));
  return { letters: letters.join(''), of };
}

// De knop om een vraag te delen, bijvoorbeeld om hulp te vragen aan een docent of een andere
// leerling. De link wijst naar precies deze vraag, met de vraagsoort en de seed, op het oefenscherm
// van het onderwerp. Antwoorden en voortgang gaan niet mee. Een vraag uit een oude proeftoets heeft
// geen seed, en die kun je dus niet delen. De melding staat er altijd, ook leeg, zodat een
// schermlezer hem voorleest zodra er iets in komt.
const SHARE_ICON =
  '<svg class="icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M5.4 7.1 10.6 4.4M5.4 8.9l5.200 2.700" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><g fill="currentColor"><circle cx="12" cy="3.6" r="2"/><circle cx="4" cy="8" r="2"/><circle cx="12" cy="12.4" r="2"/></g></svg>';
const CHECK_ICON =
  '<svg class="icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>';
function shareHTML(skill, q) {
  const topic = topicOf(skill.id);
  if (q.seed === undefined || !topic) return { button: '', note: '' };
  const path = pathFor({
    name: 'topic',
    slug: topic.slug,
    oefen: true,
    soort: skill.id,
    seed: q.seed,
  });
  const done = state.shared?.path === path ? state.shared : null;
  const text = !done
    ? ''
    : done.copied
      ? 'Link gekopieerd.'
      : 'Kopiëren lukte niet. Kopieer de link hieronder zelf.';
  const link =
    done && !done.copied
      ? `<label class="small share-link">Link naar deze vraag <input type="text" readonly value="${esc(done.url)}"></label>`
      : '';
  // Na het kopiëren zegt de knop dat ook, tot je naar een andere vraag gaat.
  const label = done?.copied
    ? `${CHECK_ICON}<span class="bt">Gekopieerd</span>`
    : `${SHARE_ICON}<span class="bt">Deel</span><span class="sr"> deze vraag</span>`;
  return {
    button: `<button class="btn quiet share${done?.copied ? ' copied' : ''}" type="button" data-act="share" data-id="${esc(path)}">${label}</button>`,
    // De knop zegt al Gekopieerd. Een schermlezer hoort dat niet vanzelf, dus daarvoor staat de
    // melding er wel, maar onzichtbaar.
    note: `<p class="small share-note${done?.copied ? ' sr' : ''}" role="status">${text}</p>${link}`,
  };
}

// De knop om een probleem bij een vraag te melden, en het paneel dat daarvan van rechts opent. De
// leerling kiest wat er aan de hand is en verstuurt het dan zelf, zie melden.js. Het paneel staat
// los van de vraag, want een vraag die net verschijnt beweegt even en dan klopt een vaste plek
// niet meer. Een vraag uit een oude proeftoets heeft geen seed, en daar valt dus niets te melden.
const FLAG_ICON =
  '<svg class="icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M3.5 14V2.5h8l-1.6 3 1.6 3h-8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>';
function meldHTML(skill, q) {
  const topic = topicOf(skill.id);
  if (q.seed === undefined || !topic) return { button: '', panel: '' };
  const path = pathFor({
    name: 'topic',
    slug: topic.slug,
    oefen: true,
    soort: skill.id,
    seed: q.seed,
  });
  const button = `<button class="btn quiet share" type="button" data-act="meld" data-id="${esc(path)}" aria-haspopup="dialog">${FLAG_ICON}<span class="bt">Meld een probleem</span></button>`;
  const open = state.melden?.open && state.melden.path === path ? state.melden : null;
  if (!open) return { button, panel: '' };
  const m = melding({ soort: skill, path, wat: open.wat, tekst: open.tekst });
  const radios = WAT.map(
    ([id, tekst]) =>
      `<label class="opt"><input type="radio" name="meldwat" id="meldwat-${id}" value="${id}" ${open.wat === id ? 'checked' : ''}><span>${esc(tekst)}</span></label>`,
  ).join('');
  const panel = `<div class="melden-back"><button class="melden-gap" type="button" data-act="meldsluit" tabindex="-1" aria-label="Paneel sluiten"></button>
  <section class="melden" id="melden" role="dialog" aria-modal="true" aria-labelledby="meldkop">
    <div class="melden-kop"><h2 class="h3" id="meldkop">Een probleem melden bij deze vraag</h2><button class="btn quiet melden-sluit" type="button" data-act="meldsluit" aria-label="Paneel sluiten">›</button></div>
    <div class="melden-romp">
      <p class="small muted">Zie je iets wat niet klopt, of snap je iets niet? Dan kijken wij ernaar.</p>
      <fieldset class="melden-wat"><legend>Wat is er aan de hand? <span class="muted">(kies er één)</span></legend>${radios}</fieldset>
      <p class="melden-label"><label for="meldtekst"><b>Wil je er iets bij schrijven?</b> <span class="muted">(niet verplicht)</span></label></p>
      <textarea id="meldtekst" maxlength="${MAX_TEKST}" placeholder="Bijvoorbeeld: welk antwoord je verwachtte, of wat je niet snapt.">${esc(open.tekst)}</textarea>
      <p class="small muted melden-count"><span id="meldn">${open.tekst.length}</span> van ${MAX_TEKST} tekens</p>
      <p class="small"><b>Schrijf geen naam of andere gegevens van jezelf.</b> Wat je schrijft, kan openbaar worden.</p>
      <details class="small"><summary>Wat gaat er mee?</summary><p>Alleen een link naar deze vraag (de soort vraag en het nummer van de variant), de versie van de site en wat je zelf hebt gekozen en geschreven. Je antwoorden, je voortgang en gegevens van je toestel gaan niet mee.</p></details>
    </div>
    <div class="melden-voet">${meldVoetHTML(m)}</div>
  </section></div>`;
  return { button, panel };
}

export {
  fieldsHTML,
  readVals,
  unreadable,
  empty,
  shareHTML,
  meldHTML,
  rekenhulpHTML,
  stapNaam,
  stapToetsen,
};
