// De schermen om stof te kiezen: uit je boek, de paragrafen van een boek, en Mijn stof.
// Dit bestand laadt pas als zo'n scherm nodig is, met de hoofdstukken van de methode-indelingen
// die het scherm toont (scripts/later-schermen.js, #206).
import {
  FILTERS,
  MAPPING,
  MAPPINGS,
  hoofdstukPagina,
  hoofdstukVan,
  indelingGeladen,
  laadIndelingen,
  matches,
} from '../mappings/index.js';
import { prog, skillPct } from '../progress.js';
import { pathFor, to } from '../routes.js';
import {
  allChosen,
  bookPath,
  chosenTopics,
  isChosen,
  stofFromBook,
  stofGaps,
  stofTopic,
  topicOf,
} from '../stof.js';
import { DOMAINS, basis } from '../topics/index.js';
// De intro's en de namen van de vraagsoorten (#206).
import '../topics/teksten.js';
import { esc, T } from '../typeset.js';
import { resultText } from './toets-opslag.js';
import {
  UITDAGING,
  crumbs,
  list,
  mappingName,
  pageHead,
  topicLink,
  uitdagingLabel,
} from './layout.js';
import { state } from './state.js';
import { vPractice } from './topic.js';

// Een vinkje voor een groep vraagsoorten. Is maar een deel gekozen, dan zet main.js het vinkje
// half aan (indeterminate), want dat kan niet in HTML.
const checkbox = (act, id, ids) => {
  const on = allChosen(ids),
    mixed = !on && ids.some(isChosen);
  return `<input type="checkbox" data-act="${act}" data-id="${id}" ${on ? 'checked' : ''}${mixed ? ' data-mixed' : ''}>`;
};
const skillNames = (skills) => skills.map((k) => T(k.name) + uitdagingLabel(k)).join(', ');

// Kies uit je boek: een lijst met boeken en filters, zoals in een webshop, alles in één blok. De
// filters staan in het adres, zoals ?niveau=havo. Zonder JavaScript zie je de hele lijst. Het
// gekozen boek staat bovenaan.
const plural = (n, one, more) => `${n} ${n === 1 ? one : more}`;
const bookKind = (b) => (/FLEX/.test(b.name) ? 'FLEX-boek' : 'leerboek');
function booksText(m) {
  const parts = [...new Set(m.books.map((b) => b.part))];
  const text = `${list(parts)}, ${[...new Set(m.books.map(bookKind))].join(' of ')}`;
  return text[0].toUpperCase() + text.slice(1);
}
function coverageText(m) {
  const paragraphs = m.chapters.flatMap((c) => c.paragraphs);
  const some = paragraphs.filter((p) => p.coverage !== 'niet').length;
  const part = paragraphs.filter((p) => p.coverage === 'deels').length;
  const start = `${some} van de ${paragraphs.length} paragrafen kun je hier`;
  if (!part) return `${start} oefenen.`;
  return part === some ? `${start} deels oefenen.` : `${start} oefenen, ${part} daarvan deels.`;
}
function bookHTML(m) {
  const mine = m.id === prog.mapping;
  const isbns = m.books.map((b) => `<li>${esc(b.part)}, ${bookKind(b)}: ${esc(b.isbn)}</li>`);
  return `<li class="book${mine ? ' mine' : ''}">
  <h2 class="h3">${mine ? '<span class="mine-tag">Mijn boek<span class="sr">: </span></span>' : ''}<a href="${pathFor({ name: 'mapping', id: m.id })}" data-act="kiesgo" data-id="${m.id}">${mappingName(m)}</a></h2>
  <p>${esc(booksText(m))}</p><p class="small">${coverageText(m)}</p>
  <details class="small"><summary>ISBN's</summary><ul>${isbns.join('')}</ul></details></li>`;
}
// Het getal achter een keuze: zoveel boeken zie je als je die keuze erbij zet.
function filterHTML(filter, chosen) {
  const { key, label, options, values, name } = filter;
  const count = (v) =>
    MAPPINGS.filter((m) => matches(m, chosen, key) && values(m).includes(v)).length;
  const option = (v) =>
    `<label class="pick"><input type="checkbox" data-act="boekfilter" data-id="${key}:${esc(v)}"${chosen[key]?.includes(v) ? ' checked' : ''}><span>${esc(name(v))} <span class="muted" aria-hidden="true">(${count(v)})</span><span class="sr">, ${plural(count(v), 'boek', 'boeken')}</span></span></label>`;
  return `<fieldset class="filter"><legend>${label}</legend>${options.map(option).join('')}</fieldset>`;
}
function vPick() {
  const chosen = state.view.filters || {};
  const active = Object.values(chosen).flat().length;
  const found = MAPPINGS.filter((m) => matches(m, chosen)).sort(
    (a, b) => (b.id === prog.mapping) - (a.id === prog.mapping),
  );
  const n = found.length;
  const status = !active
    ? plural(n, 'boek', 'boeken')
    : n
      ? `${plural(n, 'boek past', 'boeken passen')} bij je filters`
      : 'Geen boek past bij je filters';
  const open = state.filtersOpen;
  return `${crumbs()}<div class="sheet">${pageHead('Kies uit je boek', '<p class="lead">Zoek je boek en bekijk wat je daaruit hier kunt oefenen.</p>')}
  <div class="shop">
  <div class="filters needs-js">
  <button class="btn filter-toggle" type="button" data-act="boekfilters" aria-expanded="${open}" aria-controls="filters">Filters${active ? ` (${active})` : ''}</button>
  <div class="filter-panel${open ? ' open' : ''}" id="filters">${FILTERS.map((f) => filterHTML(f, chosen)).join('')}
  <button class="btn main filter-done" type="button" data-act="boekfiltersdone">Toon ${plural(n, 'boek', 'boeken')}</button></div></div>
  <div class="found">
  <div class="row found-count"><p role="status">${status}</p>${active ? '<button class="linkbtn" type="button" data-act="boekfilterclear">Wis filters</button>' : ''}</div>
  ${n ? `<ul class="books">${found.map(bookHTML).join('')}</ul>` : ''}
  <p class="small books-end">Staat je boek er niet bij? <a class="linkbtn" href="${to('stof')}#onderwerp">Kies op onderwerp</a></p></div></div></div>`;
}

// Kies uit je boek is er om te kiezen: de paragraaf met een vinkje, en een vinkje voor de uitdaging.
// Wat er te oefenen is, welke onderwerpen en wat ontbreekt, staat op de pagina van het hoofdstuk (#25).
function paragraphHTML(p) {
  const label = `<b>${esc(p.number)}</b> ${T(p.description)}`;
  // Een paragraaf met alleen een uitdaging telt niet als gedekt, maar de uitdaging kun je wel kiezen.
  if (p.coverage === 'niet' && p.uitdaging.length)
    return `<li><span class="pick off"><span></span><span>${label}</span></span>${uitdagingHTML(p)}</li>`;
  if (p.coverage === 'niet') return `<li class="pick off"><span></span><span>${label}</span></li>`;
  return `<li><label class="pick">${checkbox('para', esc(p.number), p.skills)}<span>${label}</span></label>${uitdagingHTML(p)}</li>`;
}
// Een uitdaging bij de paragraaf kies je apart. Hij komt niet mee als je de paragraaf aanvinkt, maar
// met een eigen vinkje wel (#309).
const uitdagingHTML = (p) =>
  p.uitdaging.length
    ? `<div class="pick-uitdaging"><label class="pick">${checkbox('uitdaging', esc(p.number), p.uitdaging)}<span>${p.skills.length ? 'Ook' : 'Kies'} de uitdaging${p.uitdaging.length > 1 ? 'en' : ''}<span class="sr"> van paragraaf ${esc(p.number)}</span></span></label></div>`
    : '';
function chapterHTML(c, level) {
  const ids = c.paragraphs.flatMap((p) => p.skills);
  const uitdaging = c.paragraphs.some((p) => p.uitdaging.length);
  const paragraphs = c.paragraphs.map(paragraphHTML).join('');
  const toBePracticed = c.paragraphs.filter((p) => p.coverage !== 'niet').length;
  const chosen = c.paragraphs.filter((p) => p.skills.length && allChosen(p.skills)).length;
  // Een hoofdstuk zonder iets om te oefenen heeft geen vinkje, maar je ziet wel wat ontbreekt.
  const nothing = !ids.length && !uitdaging;
  const meta = [
    nothing
      ? `Dit kun je hier nog niet oefenen (${plural(c.paragraphs.length, 'paragraaf', 'paragrafen')})`
      : `${toBePracticed} van ${c.paragraphs.length} paragrafen te oefenen`,
    chosen ? `${chosen} gekozen` : '',
  ].filter(Boolean);
  // Het vinkje kiest of wist alles wat je in dit hoofdstuk kunt oefenen, en staat half aan als je
  // maar een deel koos. Het staat naast de titel, die het hoofdstuk openklapt: een vinkje mag niet in
  // een knop staan. Of het openstaat, onthoudt main.js, zodat het open blijft als het scherm
  // opnieuw wordt getekend (#141).
  const pick = ids.length
    ? `<span class="ch-pick">${checkbox('chapter', esc(c.number), ids).replace('>', ` aria-label="Kies alles wat je kunt oefenen uit hoofdstuk ${esc(c.number)}">`)}</span>`
    : '<span class="ch-pick"></span>';
  // De link naar de pagina van het hoofdstuk, met alles wat er te oefenen is (#25).
  const details = hoofdstukPagina(c)
    ? ` · <a href="${pathFor({ name: 'hoofdstuk', id: state.view.id, number: c.number })}">Hoofdstuk details<span class="sr"> (hoofdstuk ${esc(c.number)})</span></a>`
    : '';
  const key = `${state.view.id}:${c.number}`;
  const open = !!state.openChapters[key];
  const list = `ch-${state.view.id}-${c.number}`;
  return `<section class="chapter">
  <div class="ch-row">${pick}<div class="ch-head"><h${level} class="h3"><button class="ch-toggle" type="button" data-act="chaptoggle" data-id="${esc(c.number)}" data-key="${esc(key)}" aria-expanded="${open}" aria-controls="${esc(list)}">Hoofdstuk ${esc(c.number)}: ${T(c.description)}</button></h${level}><span class="small muted">${esc(meta.join(' · '))}${details}</span></div></div>
  <ul class="picks" id="${esc(list)}"${open ? '' : ' hidden'}>${paragraphs}</ul></section>`;
}
// De hoofdstukken staan onder Deel 1 en Deel 2, in één blok. Heeft een boek maar één deel, dan staat er geen kopje.
const chaptersHTML = (m) => {
  const parts = new Set(m.chapters.map((c) => c.part));
  let last;
  return m.chapters
    .map((c) => {
      const head =
        parts.size > 1 && c.part !== last
          ? `<h2 class="deel">${esc(c.part.charAt(0).toUpperCase() + c.part.slice(1))}</h2>`
          : '';
      last = c.part;
      return head + chapterHTML(c, parts.size > 1 ? 3 : 2);
    })
    .join('');
};
function vMapping(m) {
  const count = (prog.stof || []).length;
  return `${crumbs()}<div class="sheet">${pageHead(mappingName(m), '<p class="lead needs-js">Vink aan wat je wilt oefenen. Wat je kiest, komt in Mijn stof.</p>')}
  ${m.note ? `<p class="watch"><b>Let op:</b> ${esc(m.note)}</p>` : ''}
  ${chaptersHTML(m)}
  <details class="small"><summary>Bij welke boeken hoort dit?</summary><ul>${m.books.map((b) => `<li>${esc(b.name)}, ISBN ${esc(b.isbn)}</li>`).join('')}</ul><p>Dit is een eigen project zonder band met de uitgever of ${esc(m.method)}. We verwijzen alleen naar de paragrafen en schrijven zelf de uitleg en de vragen.</p></details>
  <div class="stof-bar"><span class="small">${count === 1 ? '1 soort vraag' : `${count} soorten vragen`} gekozen</span><a class="btn main" href="${to('stof')}">Naar mijn stof</a></div></div>`;
}

// De pagina van een hoofdstuk (#25): wat je er kunt oefenen, ook wat deels of nog niet kan, met de
// onderwerpen per paragraaf. Kies uit je boek is om te kiezen, deze pagina om te lezen. Alles komt uit
// de gegevens van de methode-indeling: een eigen intro (intro) als die er is, anders een zin uit de
// onderwerpen. Nooit titels of tekst uit het boek (#10), en niets wat de pagina niet kan (#40).
const STATUS = { gedekt: 'Te oefenen', deels: 'Deels te oefenen', niet: 'Nog niet te oefenen' };
function detailHTML(p) {
  const groups = chosenTopics(p.skills);
  const topics = groups.length
    ? `<span class="small pick-topics">Oefen met: ${groups.map((g) => topicLink(g.topic)).join(', ')}</span>`
    : '';
  const missing =
    p.coverage === 'deels' && p.note
      ? `<span class="small muted pick-note">Wat ontbreekt: ${T(p.note)}</span>`
      : '';
  const uitdaging = p.uitdaging
    .map((id) => {
      const t = topicOf(id);
      return `<span class="small pick-topics">${UITDAGING} <a class="linkbtn" href="${pathFor({ name: 'topic', slug: t.slug, oefen: true, soort: id })}">${T(t.skills.find((k) => k.id === id).name)}</a></span>`;
    })
    .join('');
  return `<li class="hf-par"><b>${esc(p.number)}</b> ${T(p.description)} <span class="pill${p.coverage === 'gedekt' ? ' good' : ''}">${STATUS[p.coverage]}</span>${missing}${topics}${uitdaging}</li>`;
}
function vHoofdstuk(m, c) {
  const link = (n) => pathFor({ name: 'hoofdstuk', id: m.id, number: n });
  const all = m.chapters.filter(hoofdstukPagina);
  const at = all.indexOf(c);
  const ids = c.paragraphs.flatMap((p) => p.skills);
  const topics = [
    ...new Set(c.paragraphs.flatMap((p) => chosenTopics(p.skills).map((g) => g.topic))),
  ];
  const intro = c.intro
    ? T(c.intro)
    : topics.length
      ? `Hier oefen je met ${plural(topics.length, 'onderwerp', 'onderwerpen')}, zoals ${list(topics.slice(0, 3).map((t) => T(t.title)))}. Je rekent stap voor stap en ziet meteen of je antwoord klopt.`
      : 'Hier kun je de uitdaging van dit hoofdstuk oefenen.';
  const count = (cov) => c.paragraphs.filter((p) => p.coverage === cov).length;
  const parts = [
    `${count('gedekt')} helemaal`,
    count('deels') && `${count('deels')} deels`,
    count('niet') && `${count('niet')} nog niet`,
  ].filter(Boolean);
  const practicable = c.paragraphs.length - count('niet');
  const heading = `Hoofdstuk ${esc(c.number)}: ${T(c.description)} oefenen`;
  const action = ids.length
    ? `<div class="row hf-actions needs-js"><button class="btn main" type="button" data-act="chapteroefen" data-id="${esc(c.number)}">Zet in Mijn stof en oefen</button><label class="pick hf-stof">${checkbox('chapter', esc(c.number), ids)}<span>In Mijn stof</span></label></div>`
    : '';
  return `${crumbs()}<div class="sheet">${pageHead(heading, `<p class="lead">${intro}</p>`)}
  <p class="small muted">${mappingName(m)} · ${esc(c.part)}</p>
  ${action}
  <h2 class="h3">Wat je kunt oefenen</h2>
  <p class="small">Van de ${plural(c.paragraphs.length, 'paragraaf', 'paragrafen')} kun je er ${practicable} hier oefenen (${parts.join(', ')}). Wat niet kan, staat erbij.</p>
  <ul class="picks hf-list">${c.paragraphs.map(detailHTML).join('')}</ul>
  <h2 class="h3">Over deze indeling</h2>
  <p class="small muted">Dit is onze eigen indeling van de stof. We hebben geen band met de uitgever of ${esc(m.method)}, schrijven zelf de uitleg en de vragen en nemen niets uit het boek over. Staat er iets niet goed? Meld het via <a href="${to('contact')}">Contact</a>.</p>
  <nav class="row hf-nav" aria-label="Andere hoofdstukken">${at > 0 ? `<a href="${link(all[at - 1].number)}">← Hoofdstuk ${esc(all[at - 1].number)}</a>` : ''}<a href="${pathFor({ name: 'mapping', id: m.id })}">Alle hoofdstukken</a>${at < all.length - 1 ? `<a href="${link(all[at + 1].number)}">Hoofdstuk ${esc(all[at + 1].number)} →</a>` : ''}</nav></div>`;
}

function chosenHTML({ topic, skills }) {
  const p = Math.round((skills.reduce((t, k) => t + skillPct(k.id), 0) / skills.length) * 100);
  return `<a class="par color-${topic.domain.color}" href="${pathFor({ name: 'topic', slug: topic.slug })}"><span>${T(topic.title)}</span><span class="pct">${p}%</span><span class="small muted stof-skills">${skillNames(skills)}</span><span class="bar ${p >= 80 ? 'done' : ''}"><i style="width:${p}%"></i></span></a>`;
}
function topicPickHTML(topic) {
  const ids = basis(topic.skills).map((k) => k.id),
    some = ids.filter(isChosen).length;
  return `<label class="pick">${checkbox('topicpick', topic.slug, ids)}<span>${T(topic.title)}${some && some < ids.length ? `<span class="small muted pick-note">${some} van ${ids.length} soorten vragen gekozen</span>` : ''}</span></label>`;
}
function gapsHTML() {
  const gaps = stofGaps();
  if (!gaps.length) return '';
  return `<section class="sheet"><h2 class="h3">Wat je hier nog niet kunt oefenen</h2><p class="small muted">Uit de hoofdstukken die je koos, in ${mappingName(MAPPING[prog.mapping])}.</p><ul class="stof-gaps small">${gaps.map((p) => `<li><b>${esc(p.number)}</b> ${T(p.description)}${p.coverage === 'deels' ? ` (een deel kun je hier oefenen)${p.note ? `<span class="pick-note muted">${T(p.note)}</span>` : ''}` : ''}</li>`).join('')}</ul></section>`;
}
// Waar de stof vandaan komt: uit welk boek, en welke hoofdstukken of paragrafen.
function sourceHTML() {
  const parts = stofFromBook();
  if (!parts.length) return '';
  return `<p>Uit je boek, ${mappingName(MAPPING[prog.mapping])}: ${list(parts)}. <a class="linkbtn" href="${bookPath()}">Bekijk de paragrafen</a></p>`;
}
function testHTML() {
  if (!state.test && !state.result) return '';
  const running = state.test
    ? `<p>Je proeftoets loopt nog. <a class="linkbtn" href="${to('toets')}">Ga verder met vraag ${state.test.i + 1}</a></p>`
    : '';
  const last = state.result
    ? `<p>Je laatste resultaat: ${resultText(state.result)}.</p><div class="row"><a class="btn" href="${to('toetsres')}">Bekijk je resultaat</a></div>`
    : '';
  return `<section class="sheet"><h2 class="h3">Proeftoets</h2>${running}${last}</section>`;
}
function progressHTML() {
  const stored =
    Object.keys(prog.skills).length || prog.stof || prog.mapping || state.test || state.result;
  const reset = state.confirmReset
    ? `<p class="small">Wil je alles wissen? Je voortgang, je stof, je boek, je proeftoetsen en je verzamelde plaatjes zijn dan weg.</p><div class="row"><button class="btn quiet" type="button" data-act="reset2">Ja, wis alles</button><button class="btn quiet" type="button" data-act="reset0">Annuleren</button></div>`
    : `<div class="row"><button class="btn quiet" type="button" data-act="reset1">Voortgang wissen</button></div>`;
  return `<section class="sheet"><h2 class="h3">Je voortgang</h2><p class="small">Je voortgang, je stof en je laatste proeftoets blijven alleen in deze browser bewaard. <a class="linkbtn" href="${to('privacy')}">Lees meer over privacy</a></p>${stored ? reset : ''}</section>`;
}
function vStof() {
  const groups = chosenTopics(),
    mapping = MAPPING[prog.mapping];
  const onMapping = mapping?.chapters.some((c) =>
    c.paragraphs.some((p) => p.skills.some(isChosen)),
  );
  const chosen = groups.length
    ? `${sourceHTML()}<div class="row"><a class="btn main" href="${to('stofoefen')}">Oefen mijn stof</a><a class="btn" href="${to('toets')}">${state.test ? 'Ga verder met je proeftoets' : 'Maak een proeftoets'}</a></div>
    ${onMapping && mapping.note ? `<p class="watch"><b>Let op:</b> ${esc(mapping.note)} Ook de uitleg is voor havo 3 geschreven.</p>` : ''}
    <div class="stof-list">${groups.map(chosenHTML).join('')}</div>
    <p class="small muted">Tik op een onderwerp voor de uitleg.</p>`
    : `<p>Je hebt nog geen stof gekozen. Kies wat je wilt oefenen, dan oefen je daarna precies die stof en maak je er een proeftoets over.</p>`;
  return `${crumbs()}<div class="sheet">${pageHead('Mijn stof')}${chosen}</div>
  ${groups.length ? gapsHTML() : ''}
  ${testHTML()}
  <section class="sheet"><h2 class="h3" id="onderwerp">${groups.length ? 'Stof wijzigen' : 'Stof kiezen'}</h2>
  <div class="row"><a class="btn ${groups.length ? '' : 'main'}" href="${bookPath()}">Kies uit je boek</a><button class="btn" type="button" data-act="stofall">Alle stof</button>${groups.length ? `<button class="btn quiet" type="button" data-act="stofclear">Alles weghalen</button>` : ''}</div>
  <p class="small muted">Of kies op onderwerp:</p>
  ${DOMAINS.map((d) => `<div class="setup"><b>${d.name}</b>${d.topics.map(topicPickHTML).join('')}</div>`).join('')}</section>
  ${progressHTML()}`;
}
function vStofPractice() {
  // De stof kan zijn gewijzigd sinds de vorige ronde. Past de vraag nog, dan blijft die staan.
  const st = state.prac['mijn-stof'];
  if (st?.skill && !isChosen(st.skill.id)) delete state.prac['mijn-stof'];
  return `<div class="screen-grid">${crumbs()}${vPractice(stofTopic(), 'Mijn stof oefenen', to('stof'))}</div>`;
}

// De methode-indelingen waarvan een scherm de hoofdstukken nodig heeft. Kies uit je boek telt per
// boek de paragrafen, en een domein noemt de paragrafen uit elk boek. Mijn stof heeft alleen het
// gekozen boek nodig.
function nodigeIndelingen(v = state.view) {
  if (v.name === 'kies' || v.name === 'domain') return MAPPINGS;
  if (v.name === 'mapping' || v.name === 'hoofdstuk') return [MAPPING[v.id]];
  if (v.name === 'stof' && MAPPING[prog.mapping]) return [MAPPING[prog.mapping]];
  return [];
}
const klaar = () => nodigeIndelingen().every(indelingGeladen);
const laad = () => laadIndelingen(nodigeIndelingen());

export { klaar, laad, vPick, vMapping, vHoofdstuk, vStof, vStofPractice };
