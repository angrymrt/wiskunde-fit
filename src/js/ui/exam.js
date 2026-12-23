// De proeftoets: samenstellen, afnemen en nakijken. Bewaren en de klok staan in toets-opslag.js, want
// die zijn bij het eerste bezoek al nodig. De browser laadt dit bestand pas als het scherm nodig is
// (scripts/later-schermen.js, #188).
import {
  checkAnswer,
  fillState,
  fmtAns,
  isDrawing,
  matchFields,
  parseNum,
  schatGrenzen,
  toonVorm,
} from '../answers.js';
import { drawnResult } from '../figures.js';
import { ICONEN } from '../iconen.js';
import { shuffle, rd, d, ap, STAPPEN } from '../math.js';
import { DOMAINS, TOPICS, makeQuestion } from '../topics/index.js';
import { group } from '../topics/shared.js';
// De intro's en de namen van de vraagsoorten (#206).
import '../topics/teksten.js';
import { rec } from '../progress.js';
import { pathFor, to } from '../routes.js';
import { bookPath, chosenTopics } from '../stof.js';
import { esc, T, stepsHTML } from '../typeset.js';
import { tekenResultaat, tekenRijen } from '../tekenvragen.js';
import { crumbs, pageHead } from './layout.js';
import { fieldsHTML, meldHTML, shareHTML } from './question-form.js';
import { state } from './state.js';
import {
  RESULT_KEY,
  clockText,
  elapsed,
  fmtT,
  gradeOf,
  resultText,
  stopTest,
  write,
} from './toets-opslag.js';

function buildTest(ids, n) {
  const groups = chosenTopics(ids),
    pools = new Map(groups.map((g) => [g.topic.slug, shuffle(g.skills)])),
    out = [];
  let round = shuffle(groups);
  while (out.length < n) {
    for (const { topic, skills } of round) {
      if (out.length >= n) break;
      if (!pools.get(topic.slug).length) pools.set(topic.slug, shuffle(skills));
      const sk = pools.get(topic.slug).pop();
      out.push({ topic, skill: sk, q: makeQuestion(sk), vals: [] });
    }
  }
  const order = TOPICS.map((s) => s.slug);
  out.sort((a, b) => order.indexOf(a.topic.slug) - order.indexOf(b.topic.slug));
  return out;
}
function vToetsSetup() {
  const n = state.len,
    groups = chosenTopics();
  const head = pageHead(
    'Proeftoets',
    `<p class="lead">Je krijgt vragen uit je stof, zonder hints. Pas aan het eind zie je wat goed en fout is, met de uitwerkingen erbij. Zet een rekenmachine en kladpapier klaar.</p>`,
  );
  const stopped = state.stopped
    ? `<p class="fb neutral" id="stopped">Je proeftoets is gestopt. Je antwoorden zijn niet bewaard en de proeftoets telt niet mee.</p>`
    : '';
  // Alles in één blok, zoals de uitleg bij een onderwerp: je laatste resultaat staat op een breed
  // scherm rechts, en op een telefoon onder de intro.
  const last = state.result
    ? `<div class="toets-side"><h2 class="h3">Je laatste resultaat</h2><p>${resultText(state.result)}.</p><div class="row"><a class="btn" href="${to('toetsres')}">Bekijk je resultaat</a></div></div>`
    : '';
  const sheet = (body) =>
    `${crumbs()}<div class="sheet${last ? ' toets' : ''}">${head}${last}<div class="toets-body">${stopped}${body}</div></div>`;
  if (!groups.length)
    return sheet(
      `<div class="setup"><h2 class="h3">Welke stof?</h2><p class="small muted">Een proeftoets gaat over je stof. Kies die eerst.</p><div class="row"><a class="btn main" href="${bookPath()}">Kies uit je boek</a><a class="btn" href="${to('stof')}#onderwerp">Kies op onderwerp</a><button class="btn" type="button" data-act="stofall">Alle stof</button></div></div>`,
    );
  return sheet(`<div class="setup"><h2 class="h3">Welke stof?</h2><p class="small">Mijn stof: ${groups.map((g) => T(g.topic.title)).join(', ')}.</p><div><a class="linkbtn" href="${to('stof')}">Wijzig mijn stof</a></div></div>
  <div class="setup"><h2 class="h3" id="len-label">Hoeveel vragen?</h2><div class="chips" role="group" aria-labelledby="len-label">${[10, 15, 20, 30].map((k) => `<button class="chip" type="button" data-act="len" data-id="${k}" aria-pressed="${n === k}">${k} vragen</button>`).join('')}</div></div>
  <div class="row"><button class="btn main" type="button" data-act="start">Start de proeftoets</button></div>`);
}
function vToetsRun() {
  const t = state.test,
    i = t.i,
    it = t.items[i];
  const states = t.items.map((x) => fillState(x.q, x.vals));
  const count = (s) => states.filter((x) => x === s).length;
  const vragen = (n) => `${n} ${n === 1 ? 'vraag' : 'vragen'}`;
  const open = [
    count('leeg') && `${vragen(count('leeg'))} open`,
    count('half') && `${vragen(count('half'))} half ingevuld`,
  ]
    .filter(Boolean)
    .join(' en ');
  const label = { leeg: '', half: ', half ingevuld', ingevuld: ', ingevuld' };
  const cls = { leeg: '', half: 'half', ingevuld: 'fill' };
  return `<div class="sheet"><div class="row" style="justify-content:space-between"><h1 class="plain-h">Vraag ${i + 1} van ${t.items.length}</h1><span class="muted small">Tijd <span id="clock" style="font-variant-numeric:tabular-nums">${clockText(t)}</span></span></div>
  <nav class="grid-nav" aria-label="Vragen van de proeftoets">${t.items.map((x, k) => `<button class="gn ${cls[states[k]]} ${k === i ? 'cur' : ''}" type="button" data-act="goto" data-id="${k}" aria-label="Vraag ${k + 1}${label[states[k]]}"${k === i ? ' aria-current="step"' : ''}>${k + 1}</button>`).join('')}</nav>
  <div class="small muted">${T(it.topic.title)}</div><div class="q" id="tq">${it.q.q}</div>${it.q.fig ? `<div class="figbox">${it.q.fig}</div>` : ''}
  <form id="tform" class="block" novalidate>${fieldsHTML(it.q, 't', it.vals)}<div class="row"><button class="btn" type="button" data-act="tprev" ${i ? '' : 'disabled'}>Vorige</button>${i < t.items.length - 1 ? `<button class="btn main" type="submit">Volgende</button>` : ''}<button class="btn ${i === t.items.length - 1 ? 'main' : 'quiet'}" type="button" data-act="tfin" ${t.warn ? 'aria-describedby="tfb"' : ''}>Inleveren</button></div>
  ${t.warn ? `<div class="fb bad" id="tfb">Je hebt nog ${open}. Klik nog een keer op Inleveren als je toch wilt stoppen.</div>` : ''}</form>
  ${t.confirmStop ? `<p class="small">Wil je stoppen? Je antwoorden gaan dan verloren en deze proeftoets telt niet mee.</p><div class="row"><button class="btn quiet" type="button" data-act="tstop2">Ja, stop de proeftoets</button><button class="btn quiet" type="button" data-act="tstop0">Annuleren</button></div>` : `<div class="row"><button class="btn quiet" type="button" data-act="tstop1">Stoppen zonder inleveren</button></div>`}</div>`;
}
// Bewaart wat er op het scherm is ingevuld. Doet niets als de vraag niet op het scherm staat.
// Gaat naar een andere vraag, maar nooit buiten de proeftoets.
function toQuestion(i) {
  state.test.i = Math.max(0, Math.min(state.test.items.length - 1, i));
  state.test.warn = false;
}
// `iconen` is het bestand met de plaatjes (iconen.js), dat in de browser pas laadt als het nodig is. Is het er
// niet, bijvoorbeeld zonder internet, dan krijgt de leerling geen plaatjes en gaat het inleveren gewoon door.
function finishTest(iconen) {
  let score = 0,
    max = 0;
  const t = state.test;
  t.items.forEach((x) => {
    // Een tekening kijkt ook leeg na, zodat ze steeds even veel punten waard is: een punt per deel.
    const c =
      x.vals.length || x.q.teken
        ? checkAnswer(x.q, x.vals)
        : { each: x.q.mc ? [false] : x.q.fields.map(() => false), ok: false };
    x.c = c;
    // De tussenstappen tellen niet mee (#393). Bij een fout antwoord staat in de uitslag wel in welke regel
    // het misging. Dat wordt nu bepaald, want de uitslag heeft het onderwerp later niet meer nodig. De
    // tussenstappen staan in de Rekenhulp, en die is er in de proeftoets nog niet (#214): tot dan zijn ze leeg.
    if (!c.ok && x.q.tussenstappen) x.tussen = STAPPEN.melding?.(x.q, x.vals) || '';
    x.got = c.each.filter(Boolean).length;
    x.max = c.each.length;
    score += x.got;
    max += x.max;
    rec(x.skill.id, c.ok);
  });
  t.score = score;
  t.max = max;
  t.time = Math.floor(elapsed(t) / 1000);
  // Per reeks van 5 volledig goede vragen achter elkaar één plaatje, bij de vraag die de reeks afsloot.
  // Ze worden nu gekozen en bewaard, zodat het resultaat later steeds dezelfde plaatjes laat zien.
  if (iconen)
    t.plaatjes = iconen
      .reeksEinden(t.items.map((x) => x.c.ok))
      .map((vraag) => ({ vraag, id: iconen.kiesIcoon(Math.random(), Math.random()).id }));
  // Alleen de laatste uitslag blijft bewaard, dus de vorige verdwijnt nu pas. Eerst stoppen: lukt
  // het bewaren van de uitslag niet, dan blijft de melding daarover staan.
  stopTest();
  state.result = t;
  write(RESULT_KEY, t);
}
function perTopic(items) {
  const per = new Map();
  for (const x of items) {
    const p = per.get(x.topic) || { s: x.topic, got: 0, max: 0 };
    p.got += x.got;
    p.max += x.max;
    per.set(x.topic, p);
  }
  return [...per.values()].map((p) => ({ ...p, r: p.got / p.max })).sort((a, b) => a.r - b.r);
}
// Het antwoord per deel: wat de leerling invulde, goed of fout, en bij een fout wat goed was.
// Wat de leerling typte komt van de leerling, dus alleen esc en geen T.
const mark = (ok) =>
  `<span class="mark ${ok ? 'good' : 'bad'}"><span aria-hidden="true">${ok ? '✓' : '✗'}</span><span class="sr">${ok ? 'goed' : 'fout'}</span></span>`;
const filled = (v) => String(v ?? '').trim();
// Een minteken zetten we als echt minteken, net als in de rest van de site.
const typed = (v) =>
  filled(v) ? esc(filled(v)).replace(/-/g, '−') : '<span class="muted">niet ingevuld</span>';
// Een uitdrukking met stappen op meer regels (#319) staat in de uitslag op één rij, met = ertussen.
const stappenOpEenRij = (v) =>
  String(v ?? '')
    .split('\n')
    .map((r) => r.trim())
    .filter(Boolean)
    .join(' = ');
// Bij een schatting (#269) is elk getal in de marge goed: de uitslag noemt de grenzen en de uitkomst zelf.
function schatting(f) {
  const [lo, hi] = schatGrenzen(f.a, f.marge);
  return T(
    `${group(d(lo))} tot en met ${group(d(hi))}${f.post ? ' ' + f.post : ''} (uitkomst ${ap(f.a, 2)})`,
  );
}
// Typte de leerling een breuk in een veld zonder vorm, dan staat het goede antwoord ook als
// breuk (toonVorm in answers.js, #41).
const rightField = (f, raw = '') =>
  f.marge != null
    ? schatting(f)
    : f.breuk && toonVorm(f, raw)
      ? // De precieze breuk, niet de afgeronde waarde als breuk, zoals −67/100 (#391).
        T(fmtAns(f.a, toonVorm(f, raw)))
      : `${f.sel ? esc(f.a) : f.uitdrukking ? (f.toon ?? esc(f.a)) : f.berekening ? T(f.a) : f.som ? esc(f.a) : (f.round != null ? '≈ ' : '') + T(f.round != null && !toonVorm(f, raw) ? d(rd(f.a, f.round)) : fmtAns(f.round != null ? rd(f.a, f.round) : f.a, toonVorm(f, raw)))}${f.post ? ' ' + T(f.post) : ''}`;
function answerRows({ q, vals, c }) {
  if (q.mc)
    return [[null, filled(vals[0]) ? q.mc.opts[vals[0]] : typed(''), c.each[0], q.mc.opts[q.mc.a]]];
  // Een tekening (#232): een regel per deel, zoals elk punt van een kubus. Zie tekenvragen.js.
  if (q.teken) {
    // Daarna een regel per gewoon veld achter de tekening, zoals het snijpunt (#291).
    const delen = c.each.length - q.fields.length + 1;
    return [
      ...tekenRijen(q.teken, vals[0] ?? '', c.each),
      ...q.fields
        .slice(1)
        .map((f, i) => [
          f.pre ? T(f.pre) : `Antwoord ${i + 1}`,
          `${typed(vals[i + 1])}${f.post && filled(vals[i + 1]) ? ' ' + T(f.post) : ''}`,
          c.each[delen + i],
          rightField(f, vals[i + 1]),
        ]),
    ];
  }
  // Bij een parabool is het eerste punt de top, of met parabola.eerste een andere naam, zoals Laagste punt.
  if (isDrawing(q))
    return points(q).map((k) => {
      const [x, y] = [vals[2 * k], vals[2 * k + 1]];
      return [
        q.parabola && !k ? q.parabola.eerste || 'Top' : `Punt ${k + 1}`,
        filled(x) && filled(y)
          ? `<span class="nowrap">(${typed(x)}, ${typed(y)})</span>`
          : typed(''),
        c.each[2 * k],
        `<span class="nowrap">${T(`(${fmtAns(q.fields[2 * k].a)}, ${fmtAns(q.fields[2 * k + 1].a)})`)}</span>`,
      ];
    });
  // Een veld zonder eigen tekst is meestal het vervolg van een formule, zoals b in ax + b.
  const named = q.fields.some((f) => f.pre || f.post);
  const label = (f, i) =>
    f.pre ? T(f.pre) : named ? '' : q.fields.length > 1 ? `Antwoord ${i + 1}` : null;
  // In een groep velden, zoals bij x = −2 ∨ x = 9, is het goede antwoord bij een fout veld het
  // antwoord dat nog over is. Zie matchFields in answers.js.
  const to = matchFields(q.fields, vals);
  return q.fields.map((f, i) => [
    label(f, i),
    `${typed(f.uitdrukking ? stappenOpEenRij(vals[i]) : vals[i])}${f.post && filled(vals[i]) && !(f.som && /[a-z]\s*$/i.test(vals[i])) ? ' ' + T(f.post) : ''}`,
    c.each[i],
    rightField(q.fields[to[i]], vals[i]),
  ]);
}
function answersHTML(x) {
  const rows = answerRows(x),
    labels = rows.some(([l]) => l),
    wrong = !x.c.ok;
  // Bij een tekenvraag is elk punt op de grafiek goed, dus het goede antwoord is een voorbeeld.
  const right = x.q.teken ? 'Goed antwoord' : isDrawing(x.q) ? 'Een goed punt' : 'Goed antwoord';
  const head = `<tr>${labels ? '<th><span class="sr">Deel</span></th>' : ''}<th>Jouw antwoord</th>${wrong ? `<th>${right}</th>` : ''}</tr>`;
  const row = ([l, given, ok, right]) =>
    `<tr class="${ok ? 'ok' : 'no'}">${labels ? (l ? `<th scope="row">${l}</th>` : '<td></td>') : ''}<td>${mark(ok)}${given}</td>${wrong ? `<td>${ok ? '' : right}</td>` : ''}</tr>`;
  return `<div class="scroll"><table class="answers"><thead>${head}</thead><tbody>${rows.map(row).join('')}</tbody></table></div>`;
}
// De punten van een tekenvraag: twee bij een lijn, drie bij een parabool.
const points = (q) => (q.parabola ? [0, 1, 2] : [0, 1]);
// Een tekenvraag toont wat de leerling tekende, en bij een fout ook de goede lijn of parabool.
function resultFig(x) {
  if (!x.q.fig) return '';
  if (x.q.teken)
    return `<div class="figbox">${tekenResultaat(x.q.teken, x.vals[0] ?? '', x.c.ok)}</div>${x.c.ok || x.q.teken.soort === 'uitslag' ? '' : `<p class="small legend">${x.q.teken.soort === 'tweelijnen' ? '<span><span class="key mine"></span> Jouw grafiek A</span><span><span class="key mine2"></span> Jouw grafiek B</span>' : '<span><span class="key mine"></span> Jouw tekening</span>'}<span><span class="key good"></span> De goede tekening, gestippeld</span></p>`}`;
  if (!isDrawing(x.q)) return `<div class="figbox">${x.q.fig}</div>`;
  const pts = points(x.q).map((k) =>
    [2 * k, 2 * k + 1].map((i) => parseNum(String(x.vals[i] ?? ''))),
  );
  const fig = drawnResult(x.q.fig, pts, x.q, x.c.ok);
  // Staat er niets van de leerling, dan ook niet in de legenda. Een lijn heeft twee verschillende
  // punten nodig, een parabool drie punten met elk een andere x.
  const xs = pts.map(([px]) => px),
    drawn =
      pts.every((pt) => pt.every(Number.isFinite)) &&
      (x.q.parabola ? new Set(xs).size === 3 : pts[0][0] !== pts[1][0] || pts[0][1] !== pts[1][1]),
    shape = x.q.parabola ? 'parabool' : 'lijn';
  const legend = x.c.ok
    ? ''
    : `<p class="small legend">${drawn ? `<span><span class="key mine"></span> Jouw ${shape}, doorgetrokken</span>` : ''}<span><span class="key good"></span> De goede ${shape}, gestippeld</span></p>`;
  return `<div class="figbox">${fig}</div>${legend}`;
}
function vToetsRes() {
  const t = state.result;
  if (!t)
    return `${crumbs()}<div class="sheet">${pageHead('Je resultaat')}<p>Je ziet hier je resultaat zodra je een proeftoets hebt ingeleverd. Maak dus eerst een proeftoets.</p><div class="row"><a class="btn main" href="${to('toets')}">${state.test ? 'Ga verder met je proeftoets' : 'Maak een proeftoets'}</a></div></div>`;
  const topic = (w) => {
    const pc = Math.round(w.r * 100);
    return `<li><a href="${pathFor({ name: 'topic', slug: w.s.slug, oefen: true })}"><span>${T(w.s.title)}</span><span class="pct">${w.got} van ${w.max}</span><span class="bar ${pc >= 80 ? 'done' : ''}"><i style="width:${pc}%"></i></span></a></li>`;
  };
  // Per domein, in de volgorde van de site. Is er maar één domein, dan mag dat over twee kolommen.
  const scores = perTopic(t.items);
  const groups = DOMAINS.map((dm) => ({
    dm,
    rows: dm.topics.map((s) => scores.find((w) => w.s === s)).filter(Boolean),
  })).filter((g) => g.rows.length);
  const domain = ({ dm, rows }) =>
    `<section class="res-domain color-${dm.color}"><h3 class="res-domain-head">${dm.name}</h3><ul class="res-topics">${rows.map(topic).join('')}</ul></section>`;
  // De plaatjes die bij het inleveren zijn verdiend (#342) staan vast bij de uitslag, dus ze zijn hier elke keer dezelfde.
  const plaatjes = (t.plaatjes || []).filter((p) => plaatjeSVG(p.id));
  const bij = new Map(plaatjes.map((p) => [p.vraag, p.id]));
  const plaatje = (id, px) =>
    `<span role="img" aria-label="Plaatje: ${plaatjeNaam(id)}"><svg viewBox="0 0 24 24" width="${px}" height="${px}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${plaatjeSVG(id)}</svg></span>`;
  const question = (x, i) => {
    const share = shareHTML(x.skill, x.q),
      meld = meldHTML(x.skill, x.q);
    return `<div class="resq"><div class="q-head"><div class="row" style="justify-content:space-between"><h3 class="plain-h">Vraag ${i + 1}</h3><span class="row">${bij.has(i) ? plaatje(bij.get(i), 28) : ''}<span class="tag ${x.c.ok ? 'good' : 'bad'}">${x.c.ok ? 'Goed' : x.got ? `${x.got} van ${x.max} goed` : 'Fout'}</span>${share.button}${meld.button}</span></div>${share.note}</div><div>${x.q.q}</div>${resultFig(x)}${answersHTML(x)}${x.tussen ? `<p class="small">${x.tussen}</p>` : ''}<details><summary>Uitwerking</summary>${stepsHTML(x.q.steps)}</details>${meld.panel}</div>`;
  };
  return `${crumbs()}<div class="sheet res-head">${pageHead('Je resultaat')}
  <div class="res-score"><div class="score">${t.score}/${t.max}</div><div><p><b>Ongeveer een ${d(rd(gradeOf(t), 1))}</b></p><p class="small muted">In ${fmtT(t.time)} minuten. Cijfer = 1 + 9 × punten / maximum. Je docent kan anders normeren.</p></div></div>
  ${plaatjes.length ? `<div class="res-plaatjes"><p><b>${plaatjes.length} keer 5 goed achter elkaar!</b></p><div class="klaar-vak">${plaatjes.map((p) => plaatje(p.id, 40)).join('')}</div></div>` : ''}
  <div class="res-per"><h2 class="h3">Per onderwerp</h2><div class="res-domains${groups.length === 1 ? ' one' : ''}">${groups.map(domain).join('')}</div><p class="small muted">Tik op een onderwerp om het te oefenen.</p></div>
  <div class="row"><a class="btn main" href="${to('toets')}">Nieuwe proeftoets</a><a class="btn" href="${to('stof')}">Naar mijn stof</a></div></div>
  <div class="sheet"><h2>Alle vragen nakijken</h2><div class="res">${t.items.map(question).join('')}</div></div>`;
}

// Het afspeelplan van het scherm direct na inleveren (#341): per vraag wat er in de balk gebeurt. `reeks` zijn
// de vragen van de reeks die nu loopt (na deze vraag), `afgebroken` die van een reeks die deze vraag afbrak, en
// `plaatje` het id van het plaatje als deze vraag een reeks van 5 afsloot. `punten` is de score tot en met deze
// vraag. Geen DOM, zodat `npm test` het kan nakijken; de beweging staat in toets-animatie.js.
function afspeelplan(t) {
  const plaatjes = new Map((t.plaatjes || []).map((p) => [p.vraag, p.id]));
  let reeks = [];
  let punten = 0;
  return t.items.map((x, i) => {
    const goed = !!x.c.ok;
    punten += x.got;
    const stap = { i, goed, punten, reeks: [], afgebroken: [], plaatje: null };
    if (goed) {
      reeks = [...reeks, i];
      stap.reeks = reeks;
      if (reeks.length === 5) {
        stap.plaatje = plaatjes.get(i) ?? null;
        reeks = [];
      }
    } else {
      stap.afgebroken = reeks;
      reeks = [];
    }
    return stap;
  });
}
const plaatjeSVG = (id) => ICONEN.find((p) => p.id === id)?.svg ?? '';
const plaatjeNaam = (id) => ICONEN.find((p) => p.id === id)?.naam ?? '';
const SVG_PLAATJE = (svg, klasse = '') =>
  `<svg class="${klasse}" viewBox="0 0 24 24" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${svg}</svg>`;
// Het scherm direct na inleveren: de toets nog eens afgespeeld met de score en de plaatjes. Zolang de animatie
// loopt staat alles op nul; daarna (of na Sla over, of zonder beweging) staat het eindbeeld er in één keer.
function vToetsKlaar() {
  const t = state.result;
  if (!t)
    return `${crumbs()}<div class="sheet">${pageHead('Proeftoets ingeleverd')}<p>Je ziet dit scherm direct na het inleveren van een proeftoets. Maak dus eerst een proeftoets.</p><div class="row"><a class="btn main" href="${to('toets')}">${state.test ? 'Ga verder met je proeftoets' : 'Maak een proeftoets'}</a></div></div>`;
  const eind = !state.klaar || state.klaar.eind;
  const plaatjes = (t.plaatjes || []).filter((p) => plaatjeSVG(p.id));
  const vierkantjes = t.items
    .map((x, k) => `<span class="gn${eind ? (x.c.ok ? ' goed' : ' fout') : ''}">${k + 1}</span>`)
    .join('');
  const zin = plaatjes.length ? `${plaatjes.length} keer 5 goed achter elkaar!` : '';
  const cijfer = eind
    ? `<p class="klaar-cijfer"><b>Ongeveer een ${d(rd(gradeOf(t), 1))}</b></p><p class="small muted">In ${fmtT(t.time)} minuten. Cijfer = 1 + 9 × punten / maximum. Je docent kan anders normeren.</p>`
    : '';
  return `${crumbs()}<div class="sheet klaar">${pageHead('Proeftoets ingeleverd')}
  <div class="res-score"><div class="score" id="klaar-score">${eind ? t.score : 0}/${t.max}</div><div class="klaar-uitslag">${cijfer}</div></div>
  <p class="klaar-vraag small muted" id="klaar-vraag" aria-hidden="true">${eind ? '' : '&nbsp;'}</p>
  <div class="klaar-stage"><div class="klaar-balk" aria-hidden="true">${vierkantjes}</div>${SVG_PLAATJE('', 'groot')}</div>
  <div class="klaar-vak" id="klaar-vak" aria-hidden="true">${eind ? plaatjes.map((p) => SVG_PLAATJE(plaatjeSVG(p.id))).join('') : ''}</div>
  <p class="klaar-zin"><b>${eind ? zin : ''}</b></p>
  <div class="row">${eind ? `<a class="btn main" id="nakijken" href="${to('toetsres')}">Alle vragen nakijken</a>` : '<button class="btn quiet" type="button" data-act="klaarskip">Sla over</button>'}</div></div>`;
}

// In de browser laadt dit scherm pas als het nodig is (scripts/later-schermen.js). In Node is het er
// altijd, en wacht er dus niets.
const klaar = () => true;
const laad = () => Promise.resolve();

export {
  buildTest,
  vToetsSetup,
  vToetsRun,
  vToetsRes,
  vToetsKlaar,
  afspeelplan,
  plaatjeSVG,
  toQuestion,
  finishTest,
  klaar,
  laad,
};
