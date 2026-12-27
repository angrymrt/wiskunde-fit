// Controleert dat de schermen in Node te maken zijn, zonder DOM. Zo kan de build de pagina's vooraf
// maken met dezelfde code als de browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { MAPPINGS, behandeldIn, hoofdstukPagina } from '../src/js/mappings/index.js';
import { cleanProgress, prog } from '../src/js/progress.js';
import { ALL_IDS } from '../src/js/stof.js';
import { DOMAINS, TOPICS } from '../src/js/topics/index.js';

const ui = new URL('../src/js/ui/', import.meta.url);

test('elk bestand in ui/ is te importeren zonder document', async () => {
  assert.equal(typeof document, 'undefined');
  for (const file of await readdir(ui)) {
    await assert.doesNotReject(import(new URL(file, ui)), file);
  }
});

// Alles wat straks een eigen, vooraf gebouwde pagina krijgt.
const PAGES = [
  { name: 'home' },
  { name: 'kies' },
  { name: 'over' },
  { name: 'privacy' },
  { name: 'contact' },
  { name: 'missing', path: '/bestaat-niet' },
  ...DOMAINS.map((d) => ({ name: 'domain', slug: d.slug })),
  ...TOPICS.map((t) => ({ name: 'topic', slug: t.slug })),
  ...MAPPINGS.map((m) => ({ name: 'mapping', id: m.id })),
  ...MAPPINGS.flatMap((m) =>
    m.chapters
      .filter(hoofdstukPagina)
      .map((c) => ({ name: 'hoofdstuk', id: m.id, number: c.number })),
  ),
];

test('elk scherm heeft precies één kop, en een vooraf gebouwde pagina is steeds gelijk', async () => {
  const { screenHTML } = await import(new URL('screens.js', ui));
  const { state } = await import(new URL('state.js', ui));
  const show = (view) => {
    state.view = view;
    return screenHTML();
  };
  for (const view of PAGES) {
    const html = show(view);
    const where = JSON.stringify(view);
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1, where);
    assert.match(html, /<main class="screen" id="inhoud">/, where);
    assert.equal(show(view), html, `${where} geeft twee keer dezelfde HTML`);
  }
  // De schermen die afhangen van de browser, kunnen ook zonder DOM.
  prog.stof = ALL_IDS;
  try {
    for (const view of [
      { name: 'stof' },
      { name: 'stofoefen', slug: 'mijn-stof' },
      { name: 'toets' },
      { name: 'toetsres' },
      { name: 'toetsklaar' },
      ...TOPICS.map((t) => ({ name: 'topic', slug: t.slug, oefen: true })),
    ]) {
      assert.equal(show(view).match(/<h1[\s>]/g)?.length, 1, JSON.stringify(view));
    }
  } finally {
    prog.stof = null;
  }
});

test('Kies uit je boek toont de boeken die bij de filters passen, met je boek bovenaan', async () => {
  const { vPick } = await import(new URL('stof.js', ui));
  const { state } = await import(new URL('state.js', ui));
  const { FILTERS } = await import('../src/js/mappings/index.js');
  const books = (filters) => {
    state.view = filters ? { name: 'kies', filters } : { name: 'kies' };
    const html = vPick();
    return {
      html,
      ids: [...html.matchAll(/data-act="kiesgo" data-id="([^"]+)"/g)].map((m) => m[1]),
      status: html.match(/<p role="status">([^<]*)<\/p>/)[1],
    };
  };
  assert.deepEqual(
    FILTERS.map((f) => [f.key, f.options]),
    [
      ['niveau', ['havo', 'vwo']],
      ['leerjaar', ['1', '2', '3']],
      ['methode', ['getal-en-ruimte']],
      ['editie', ['13']],
    ],
  );
  // Zonder filters de hele lijst, zoals zonder JavaScript.
  const all = books();
  assert.deepEqual(all.ids, ['gr13-hv1', 'gr13-hv2', 'gr13-vwo1', 'gr13-havo3']);
  assert.equal(all.status, '4 boeken');
  assert.doesNotMatch(all.html, /Mijn boek/);
  assert.match(all.html, /41 van de 46 paragrafen kun je hier oefenen, 13 daarvan deels\./);
  assert.match(all.html, /14 van de 39 paragrafen kun je hier deels oefenen\./);
  assert.match(all.html, /Deel 1 en deel 2, leerboek of FLEX-boek/);
  // Een boek voor havo/vwo hoort bij havo en bij vwo.
  assert.deepEqual(books({ niveau: ['vwo'] }).ids, ['gr13-hv1', 'gr13-hv2', 'gr13-vwo1']);
  assert.deepEqual(books({ niveau: ['havo'] }).ids, ['gr13-hv1', 'gr13-hv2', 'gr13-havo3']);
  // Binnen een filter is één keuze genoeg, tussen de filters moet alles passen.
  assert.deepEqual(books({ leerjaar: ['1', '3'] }).ids, ['gr13-hv1', 'gr13-vwo1', 'gr13-havo3']);
  const one = books({ niveau: ['vwo'], leerjaar: ['2'] });
  assert.deepEqual(one.ids, ['gr13-hv2']);
  assert.equal(one.status, '1 boek past bij je filters');
  // Het getal achter een keuze telt de andere filters mee, maar niet de eigen keuzes.
  assert.match(one.html, /data-id="niveau:havo">[^]*?\(1\)/);
  assert.match(one.html, /data-id="leerjaar:3">[^]*?\(0\)/);
  const none = books({ niveau: ['vwo'], leerjaar: ['3'] });
  assert.deepEqual(none.ids, []);
  assert.equal(none.status, 'Geen boek past bij je filters');
  assert.match(none.html, /data-act="boekfilterclear"/);
  // Mijn boek staat bovenaan, maar alleen als het bij de filters past.
  prog.mapping = 'gr13-havo3';
  try {
    const mine = books();
    assert.deepEqual(mine.ids, ['gr13-havo3', 'gr13-hv1', 'gr13-hv2', 'gr13-vwo1']);
    assert.equal(mine.html.match(/Mijn boek/g).length, 1);
    assert.doesNotMatch(books({ niveau: ['vwo'] }).html, /Mijn boek/);
  } finally {
    prog.mapping = null;
  }
});

test('de knop Deel wijst naar precies deze vraag, en alleen als die een seed heeft', async () => {
  const { shareHTML } = await import(new URL('question-form.js', ui));
  const { state } = await import(new URL('state.js', ui));
  const { makeQuestion } = await import('../src/js/topics/index.js');
  const topic = TOPICS.at(-1);
  const skill = topic.skills.at(-1);
  const q = makeQuestion(skill, 33775406);
  const link = `/${topic.slug}/oefenen?soort=${skill.id}&amp;seed=k3x9q`;
  const share = shareHTML(skill, q);
  assert.match(
    share.button,
    new RegExp(`data-act="share" data-id="${link.replace(/\?/g, '\\?')}"`),
  );
  assert.match(share.note, /^<p class="small share-note" role="status"><\/p>$/);
  // Een vraag uit een proeftoets van voor de seed kun je niet delen.
  const { seed, ...old } = q;
  assert.equal(seed, 33775406);
  assert.deepEqual(shareHTML(skill, old), { button: '', note: '' });
  // Na het delen staat de melding bij die ene vraag, en lukte kopiëren niet, dan ook de link.
  const path = link.replace('&amp;', '&');
  try {
    state.shared = { path, url: `https://wiskundefit.nl${path}`, copied: true };
    assert.match(
      shareHTML(skill, q).note,
      /class="small share-note sr" role="status">Link gekopieerd\./,
    );
    assert.match(
      shareHTML(skill, q).button,
      /class="btn quiet share copied"[^]*>Gekopieerd<\/span><\/button>$/,
    );
    assert.match(shareHTML(skill, makeQuestion(skill, 1)).button, />Deel</);
    assert.doesNotMatch(shareHTML(skill, makeQuestion(skill, 1)).note, /gekopieerd/);
    state.shared.copied = false;
    assert.match(
      shareHTML(skill, q).note,
      /Kopiëren lukte niet[^]*readonly value="https:\/\/wiskundefit\.nl\//,
    );
  } finally {
    state.shared = null;
  }
});

test('een rooster heeft geen id, en een oude proeftoets toont nog de getekende lijn', async () => {
  const { drawnResult, graph } = await import('../src/js/figures.js');
  const fig = graph({ xr: [-5, 5], yr: [-5, 5], draw: true });
  assert.equal(graph({ xr: [-5, 5], yr: [-5, 5], draw: true }), fig, 'twee keer dezelfde tekst');
  assert.doesNotMatch(fig, / id="/);
  // Zo zag een rooster eruit in versie 1.6.0. Een proeftoets van toen kan nog in de browser staan.
  const old = fig.replace(
    /<svg class="drawn"[^>]*><\/svg>/,
    '<g class="drawn" clip-path="url(#c7)"></g>',
  );
  for (const [f, tag] of [
    [fig, 'svg'],
    [old, 'g'],
  ]) {
    const result = drawnResult(
      f,
      [
        [0, 1],
        [2, 5],
      ],
      { line: { a: 2, b: 1 } },
      true,
    );
    assert.match(
      result,
      new RegExp(`class="drawn"[^>]*><line class="l1"[^]*</${tag}></svg>$`),
      tag,
    );
    // Fout getekend: eerst de goede lijn gestippeld, dan de lijn van de leerling.
    const wrong = drawnResult(
      f,
      [
        [0, 1],
        [2, 4],
      ],
      { line: { a: 2, b: 1 } },
      false,
    );
    assert.match(wrong, /<line class="l2 d"[^>]*\/><line class="l1"/, tag);
    assert.match(wrong, /aria-label="Rooster met jouw lijn en de goede lijn"/, tag);
  }
  // Een parabool: de goede gestippeld, en die van de leerling door drie punten.
  const wrong = drawnResult(
    graph({ xr: [-5, 5], yr: [-6, 6], draw: true }),
    [
      [0, -2],
      [1, 0],
      [2, 6],
    ],
    { parabola: { a: 1, b: 0, c: -2 } },
    false,
  );
  assert.match(wrong, /<path class="l2 d"[^>]*\/><path class="l1"/);
  assert.match(wrong, /aria-label="Rooster met jouw parabool en de goede parabool"/);
});

test('een widget staat al getekend in de uitleg', async () => {
  const { vTopic } = await import(new URL('topic.js', ui));
  const { state } = await import(new URL('state.js', ui));
  const withWidget = TOPICS.filter((t) => t.learn.some((b) => b.widget));
  assert.ok(withWidget.length > 0);
  for (const t of withWidget) {
    state.view = { name: 'topic', slug: t.slug };
    const found = [...vTopic(t).matchAll(/<div data-widget="\w+">([^]*?)<\/div><\/div>/g)];
    assert.equal(found.length, t.learn.filter((b) => b.widget).length, t.slug);
    for (const [, inner] of found) assert.match(inner, /<svg/, t.slug);
  }
});

test('een onderwerp oefent standaard alleen de gekozen soorten, en alles als je dat vraagt', async () => {
  const { vPractice, applySoort } = await import(new URL('topic.js', ui));
  const { state } = await import(new URL('state.js', ui));
  const topic = TOPICS.find((t) => t.skills.length > 2);
  const [eerste, ...rest] = topic.skills;
  const chips = (html) => [...html.matchAll(/data-act="filter" data-id="(\d*)"/g)].map((m) => m[1]);
  const alle = ['', ...topic.skills.map((k) => String(k.id))];
  const vorig = prog.stof;
  try {
    // Zonder stof, of met alles van het onderwerp, blijft alles zoals het was.
    prog.stof = null;
    assert.deepEqual(chips(vPractice(topic, 'x')), alle);
    assert.doesNotMatch(vPractice(topic, 'x'), /alleen de soorten uit je stof/);
    delete state.prac[topic.slug];
    prog.stof = topic.skills.map((k) => k.id);
    assert.deepEqual(chips(vPractice(topic, 'x')), alle);
    // Met een deel: alleen dat deel, met een knop voor alles.
    delete state.prac[topic.slug];
    prog.stof = [eerste.id];
    const mijn = vPractice(topic, 'x');
    assert.deepEqual(chips(mijn), ['', String(eerste.id)]);
    assert.match(mijn, /role="switch" aria-checked="true" data-act="scope"/);
    for (let i = 0; i < 20; i++) {
      delete state.prac[topic.slug].q;
      vPractice(topic, 'x');
      assert.equal(state.prac[topic.slug].skill.id, eerste.id);
    }
    // Alles oefenen kan, en terug naar alleen je stof ook.
    state.prac[topic.slug].alle = true;
    const veel = vPractice(topic, 'x');
    assert.deepEqual(chips(veel), alle);
    assert.match(veel, /aria-checked="false" data-act="scope"/);
    // Verandert de stof, dan vervalt een lopende vraag van een soort die niet meer meedoet.
    state.prac[topic.slug].alle = false;
    state.prac[topic.slug].filter = rest[0].id;
    prog.stof = [eerste.id];
    vPractice(topic, 'x');
    assert.equal(state.prac[topic.slug].filter, null);
    assert.equal(state.prac[topic.slug].skill.id, eerste.id);
    // Een gedeelde link met ?soort= toont die soort altijd.
    state.prac[topic.slug].alle = false;
    applySoort(topic, rest[0].id);
    assert.equal(state.prac[topic.slug].skill.id, rest[0].id);
    assert.deepEqual(chips(vPractice(topic, 'x')), alle);
  } finally {
    prog.stof = vorig;
    delete state.prac[topic.slug];
  }
});

test('een vraag met een uitdrukking toont het veld, hoe het eruitziet en het goede antwoord (#304)', async () => {
  const { vPractice } = await import(new URL('topic.js', ui));
  const { fieldsHTML, unreadable } = await import(new URL('question-form.js', ui));
  const { state } = await import(new URL('state.js', ui));
  const { UF, metUitdrukking } = await import('../src/js/uitdrukking.js');
  // Een vraag zoals een generator hem maakt, alleen voor deze test.
  const q = metUitdrukking({
    q: 'Herleid 10ab/(15bc).',
    fields: [UF('', '2a/(3c)', { letters: 'abc' })],
    hint: 'Deel teller en noemer door 5b.',
    steps: ['Deel door 5b.'],
    seed: 7,
  });
  const leeg = fieldsHTML(q, 'p', []);
  // Een vak met meer regels, voor tussenstappen (#319).
  assert.match(
    leeg,
    /<textarea id="pf0" rows="3" [^>]*data-uitdrukking="abc"[^>]*aria-describedby="pq pf0z"/,
  );
  assert.match(leeg, /autocapitalize="off"/);
  // Niet te lang, zodat heel diepe haakjes niet kunnen.
  assert.match(leeg, /<textarea id="pf0" [^>]*maxlength="600"/);
  assert.match(leeg, /Tussenstappen mogen[^<]*met Ctrl\+Enter\./);
  assert.match(leeg, /<textarea [^>]*aria-keyshortcuts="Control\+Enter"/);
  assert.match(leeg, /een wortel als √5 of wortel 5/);
  assert.match(leeg, /<div class="uitdr-zien" id="pf0z"><\/div>/);
  assert.match(leeg, /Een macht typ je als a\^3/);
  // Met een antwoord staat eronder hoe de site het leest, en voor een schermlezer in woorden.
  const vol = fieldsHTML(q, 'p', ['2a/3c']);
  assert.match(
    vol,
    /id="pf0z"><span aria-hidden="true">[^]*<span class="f"><span>2<span class="v">a<\/span>/,
  );
  assert.match(
    vol,
    /<span class="sr">Zo lees ik het: breuk met teller 2 a en noemer 3 c, einde breuk\.<\/span>/,
  );
  assert.match(fieldsHTML(q, 'p', ['2a/(3c']), /Dit kan ik nog niet lezen/);
  assert.equal(fieldsHTML(q, 'p', ['2a/3c']), vol, 'twee keer dezelfde HTML');
  assert.match(unreadable(q, ['2a/(3c']), /Deze uitdrukking kan ik niet lezen/);
  assert.equal(unreadable(q, ['2a/3c']), '');
  // Met stappen (#319): elke stap op een eigen regel, met = ervoor, en een schermlezer hoort de laatste.
  const stappen = fieldsHTML(q, 'p', ['10ab/(15bc)\n= 2a/(3c)']);
  assert.ok(stappen.includes('>10ab/(15bc)\n= 2a/(3c)</textarea>'));
  assert.equal((stappen.match(/class="uitdr-stap"/g) ?? []).length, 2);
  assert.match(stappen, /<span class="uitdr-stap">= <span class="f">/);
  assert.match(stappen, /<span class="sr">Stap 2\. Zo lees ik het: breuk met teller 2 a/);
  assert.match(fieldsHTML(q, 'p', ['10ab/(15bc)\n2a/(3c']), /dit kan ik nog niet lezen/);
  assert.match(
    unreadable(q, ['10ab/(15bc)\n2a/(3c']),
    /^Stap 2 kan ik niet lezen\. Deze uitdrukking/,
  );
  assert.equal(unreadable(q, ['10ab/(15bc) = 2a/(3c)']), '');
  // Op het oefenscherm staat de uitleg bij het veld, en niet die voor een getal.
  const topic = TOPICS[0];
  try {
    vPractice(topic, 'x');
    Object.assign(state.prac[topic.slug], { q, vals: ['2a/3c'], status: 'open' });
    const html = vPractice(topic, 'x');
    assert.match(html, /class="fld uitdr /);
    assert.doesNotMatch(html, /Een kommagetal schrijf je als/);
  } finally {
    delete state.prac[topic.slug];
  }
  // De uitslag van een proeftoets toont het goede antwoord netjes, ook als uitdrukking.js niet geladen is.
  const { toon } = JSON.parse(JSON.stringify(q.fields[0]));
  assert.match(
    toon,
    /^<span class="f"><span>2<span class="v">a<\/span><\/span><span>3<span class="v">c<\/span><\/span><\/span>$/,
  );
});

test('een uitdaging heeft een label en komt alleen als je hem zelf kiest', async () => {
  const { vPractice, vTopic, applySoort } = await import(new URL('topic.js', ui));
  const { vHoofdstuk, vStof, vStofPractice } = await import(new URL('stof.js', ui));
  const { buildTest } = await import(new URL('exam.js', ui));
  const { state } = await import(new URL('state.js', ui));
  const topic = TOPICS.find((t) => t.slug === 'lineaire-vergelijkingen');
  const uitdaging = topic.skills.find((k) => k.id === 22);
  assert.ok(uitdaging.uitdaging, 'vraagsoort 22 is een uitdaging');
  assert.equal(uitdaging.name, 'p berekenen');
  const chip = (html, id) => html.match(new RegExp(`data-id="${id}"[^>]*>(.*?)</button>`))?.[1];
  const label = /class="pill uitdaging">Uitdaging</;
  const vorig = { stof: prog.stof, skills: prog.skills, view: state.view };
  try {
    prog.stof = null;
    // Bij de keuzes staat het label bij de uitdaging, en niet bij de andere soorten.
    const html = vPractice(topic, 'x');
    assert.match(chip(html, 22), label);
    assert.doesNotMatch(chip(html, 17), label);
    // Door elkaar komt de uitdaging nooit.
    for (let i = 0; i < 100; i++) {
      delete state.prac[topic.slug].q;
      vPractice(topic, 'x');
      assert.notEqual(state.prac[topic.slug].skill.id, 22);
    }
    assert.doesNotMatch(vPractice(topic, 'x'), /uitdaging-uitleg/);
    // Met alles van het onderwerp in je stof staat de uitdaging gewoon bij de keuzes.
    delete state.prac[topic.slug];
    prog.stof = [17, 18, 19, 20, 21];
    assert.ok(chip(vPractice(topic, 'x'), 22));
    // Kies je hem zelf, met de chip of een link met ?soort=, dan krijg je hem, met de uitleg erbij.
    // Dezelfde seed geeft dezelfde vraag.
    applySoort(topic, 22, 12345);
    const eerst = state.prac[topic.slug].q.q;
    assert.equal(state.prac[topic.slug].skill.id, 22);
    assert.match(
      vPractice(topic, 'x'),
      /class="small uitdaging-uitleg"><span class="pill uitdaging">/,
    );
    delete state.prac[topic.slug];
    applySoort(topic, 22, 12345);
    assert.equal(state.prac[topic.slug].q.q, eerst);
    // Een goede uitdaging maakt de voortgang van het onderwerp niet hoger.
    prog.skills = { 22: [1, 1, 1, 1, 1] };
    state.view = { name: 'topic', slug: topic.slug };
    assert.doesNotMatch(vTopic(topic), /% geoefend/);
    // In Mijn stof oefenen en in de proeftoets komt hij niet, ook niet met alle stof.
    // De stofkeuze komt altijd via cleanProgress uit de opslag, en verliest daar een uitdaging.
    prog.stof = cleanProgress({ stof: [...ALL_IDS, 22] }).stof;
    assert.deepEqual(
      prog.stof,
      [...ALL_IDS].sort((a, b) => a - b),
    );
    state.view = { name: 'stofoefen', slug: 'mijn-stof' };
    for (let i = 0; i < 50; i++) {
      delete state.prac['mijn-stof'];
      vStofPractice();
      assert.notEqual(state.prac['mijn-stof'].skill.id, 22);
    }
    assert.ok(!buildTest(prog.stof, 300).some((x) => x.skill.id === 22));
    // Op onderwerp kiezen: het hele onderwerp is gekozen zonder de uitdaging.
    prog.stof = [17, 18, 19, 20, 21];
    state.view = { name: 'stof' };
    assert.match(vStof(), /data-act="topicpick" data-id="lineaire-vergelijkingen" checked>/);
    // Op de pagina van het hoofdstuk staat hij apart bij de paragraaf, met het label en een link om hem te oefenen.
    state.view = { name: 'hoofdstuk', id: 'gr13-havo3', number: '1' };
    const havo3Boek = MAPPINGS.find((m) => m.id === 'gr13-havo3');
    const boek = vHoofdstuk(
      havo3Boek,
      havo3Boek.chapters.find((c) => c.number === '1'),
    );
    assert.match(
      boek,
      /<span class="pill uitdaging">Uitdaging<\/span> <a class="linkbtn" href="\/lineaire-vergelijkingen\/oefenen\?soort=22"><span class="v">p<\/span> berekenen<\/a>/,
    );
  } finally {
    prog.stof = vorig.stof;
    prog.skills = vorig.skills;
    state.view = vorig.view;
    delete state.prac[topic.slug];
    delete state.prac['mijn-stof'];
  }
});

test('met het vinkje bij de paragraaf kies je de uitdaging bewust, en die blijft bewaard', async () => {
  const { vMapping, vStof, vStofPractice } = await import(new URL('stof.js', ui));
  const { buildTest } = await import(new URL('exam.js', ui));
  const { state } = await import(new URL('state.js', ui));
  const havo3 = MAPPINGS.find((m) => m.id === 'gr13-havo3');
  const vinkje = (html) =>
    html.match(/<input type="checkbox" data-act="uitdaging" data-id="1\.3"[^>]*>/)?.[0];
  const vorig = { stof: prog.stof, view: state.view };
  try {
    state.view = { name: 'mapping', id: havo3.id };
    // Een echt vinkje met een label, los van het vinkje van de paragraaf, eerst uit.
    prog.stof = [17, 18, 19, 20, 21];
    let boek = vMapping(havo3);
    assert.match(
      boek,
      /<label class="pick"><input type="checkbox" data-act="para" data-id="1\.3" checked>/,
    );
    assert.match(
      boek,
      /<label class="pick"><input type="checkbox" data-act="uitdaging" data-id="1\.3" >[^]*?Ook de uitdaging<span class="sr"> van paragraaf 1\.3<\/span><\/span><\/label>/,
    );
    assert.doesNotMatch(vinkje(boek), /checked/);
    // Aangevinkt (versie 6) blijft de uitdaging in de stofkeuze staan.
    prog.stof = cleanProgress({ v: 6, stof: [17, 18, 19, 20, 21, 22] }).stof;
    assert.deepEqual(prog.stof, [17, 18, 19, 20, 21, 22]);
    boek = vMapping(havo3);
    assert.match(vinkje(boek), /checked/);
    // Mijn stof noemt hem met het label, en oefenen en de proeftoets nemen hem mee.
    state.view = { name: 'stof' };
    assert.match(vStof(), /berekenen <span class="pill uitdaging">Uitdaging<\/span>/);
    prog.stof = [22];
    state.view = { name: 'stofoefen', slug: 'mijn-stof' };
    delete state.prac['mijn-stof'];
    vStofPractice();
    assert.equal(state.prac['mijn-stof'].skill.id, 22);
    assert.ok(buildTest(prog.stof, 5).every((x) => x.skill.id === 22));
    // Een oudere keuze (versie 5 of zonder versie) verliest hem nog steeds.
    assert.deepEqual(cleanProgress({ v: 5, stof: [17, 22] }).stof, [17]);
  } finally {
    prog.stof = vorig.stof;
    state.view = vorig.view;
    delete state.prac['mijn-stof'];
  }
});

test('een paragraaf met alleen een uitdaging toont die, met het vinkje en de link', async () => {
  const { vHoofdstuk, vMapping } = await import(new URL('stof.js', ui));
  const { state } = await import(new URL('state.js', ui));
  const havo3 = MAPPINGS.find((m) => m.id === 'gr13-havo3');
  // Een nep-indeling, want in de echte indelingen heeft elke paragraaf met een uitdaging nu ook
  // gewone soorten. Dezelfde vorm als na de omzetting in mappings/index.js.
  const p = {
    number: '9.1',
    description: 'Proef',
    skills: [],
    uitdaging: [22],
    coverage: 'niet',
    note: '',
  };
  const nep = {
    ...havo3,
    id: 'nep',
    chapters: [{ number: '9', description: 'Proef', part: 'Deel 3', paragraphs: [p] }],
  };
  const vorig = { stof: prog.stof, view: state.view };
  try {
    prog.stof = null;
    state.view = { name: 'mapping', id: havo3.id };
    const boek = vMapping(nep);
    // Het hoofdstuk klapt niet in en heeft geen vinkje voor alles, want er is niets gewoons te kiezen.
    assert.doesNotMatch(boek, /<details class="small"><summary>Dit kun je hier nog niet oefenen/);
    assert.doesNotMatch(boek, /data-act="chapter"/);
    assert.doesNotMatch(boek, /data-act="para"/);
    assert.match(boek, /data-act="uitdaging" data-id="9\.1"[^>]*>[^]*?Kies de uitdaging/);
    // De link om hem te oefenen staat op de pagina van het hoofdstuk.
    state.view = { name: 'hoofdstuk', id: havo3.id, number: '9' };
    assert.match(
      vHoofdstuk({ ...nep, id: havo3.id }, nep.chapters[0]),
      /<span class="pill uitdaging">Uitdaging<\/span> <a class="linkbtn" href="\/lineaire-vergelijkingen\/oefenen\?soort=22">/,
    );
  } finally {
    prog.stof = vorig.stof;
    state.view = vorig.view;
  }
});

test('de pagina van een hoofdstuk toont wat er te oefenen is, en Kies uit je boek alleen de keuze (#25)', async () => {
  const { vHoofdstuk, vMapping } = await import(new URL('stof.js', ui));
  const { state } = await import(new URL('state.js', ui));
  const havo3 = MAPPINGS.find((m) => m.id === 'gr13-havo3');
  const h4 = havo3.chapters.find((c) => c.number === '4');
  const vorig = { stof: prog.stof, view: state.view };
  try {
    prog.stof = null;
    state.view = { name: 'hoofdstuk', id: havo3.id, number: '4' };
    const pagina = vHoofdstuk(havo3, h4);
    // Een paragraaf die deels te oefenen is, zegt wat er ontbreekt, en elke paragraaf noemt zijn onderwerpen.
    assert.match(pagina, /Deels te oefenen/);
    assert.match(pagina, /Wat ontbreekt: /);
    assert.match(pagina, /Oefen met: <a [^>]*href="\/procentuele-verandering"/);
    // De knoppen: oefenen en een vinkje voor Mijn stof, dat de hele stof van het hoofdstuk kiest.
    assert.match(pagina, /data-act="chapteroefen" data-id="4"/);
    assert.match(pagina, /data-act="chapter" data-id="4"/);
    assert.match(pagina, /Hoofdstuk 4: Procenten en gegevens oefenen/);
    assert.match(pagina, /href="\/methode-indeling\/getal-en-ruimte-13-havo-3\/hoofdstuk-3"/);
    assert.match(pagina, /href="\/methode-indeling\/getal-en-ruimte-13-havo-3\/hoofdstuk-5"/);
    // Kies uit je boek heeft de link, en laat de onderwerpen en de uitleg over wat ontbreekt weg.
    state.view = { name: 'mapping', id: havo3.id };
    const kies = vMapping(havo3);
    assert.match(
      kies,
      /href="\/methode-indeling\/getal-en-ruimte-13-havo-3\/hoofdstuk-4">Hoofdstuk details/,
    );
    assert.doesNotMatch(kies, /Wat ontbreekt|Oefen met|Onderwerp:|Dit kun je hier al oefenen/);
    // Een hoofdstuk zonder iets om te oefenen heeft geen link.
    assert.doesNotMatch(kies, /havo-3\/hoofdstuk-9/);
  } finally {
    prog.stof = vorig.stof;
    state.view = vorig.view;
  }
});

test('een onderwerp zegt in welke hoofdstukken het staat, met een link naar elk hoofdstuk (#142)', async () => {
  const { screenHTML } = await import(new URL('screens.js', ui));
  const { state } = await import(new URL('state.js', ui));
  const vorig = state.view;
  try {
    const parabool = TOPICS.find((t) => t.slug === 'top-en-snijpunten-van-een-parabool');
    state.view = { name: 'topic', slug: parabool.slug };
    const html = screenHTML();
    assert.match(html, /Dit onderwerp wordt behandeld in/);
    // De tags zijn in balans, ook die van de regel en van de video's.
    for (const tag of ['div', 'section', 'ul', 'article'])
      assert.equal(
        (html.match(new RegExp(`<${tag}[ >]`, 'g')) || []).length,
        (html.match(new RegExp(`</${tag}>`, 'g')) || []).length,
        tag,
      );
    for (const { m, chapters } of behandeldIn(parabool.skills.map((k) => k.id)))
      for (const { c } of chapters)
        assert.ok(
          html.includes(`href="/methode-indeling/${m.slug}/hoofdstuk-${c.number}"`),
          `${m.id} hoofdstuk ${c.number}`,
        );
    // De regel noemt alleen de hoofdstukken: geen opmerking van de indeling en geen 'deels'.
    const hv2 = TOPICS.find((t) =>
      behandeldIn(t.skills.map((k) => k.id)).some((x) => x.m.id === 'gr13-hv2'),
    );
    state.view = { name: 'topic', slug: hv2.slug };
    const hv2html = screenHTML();
    assert.ok(hv2html.includes('getal-en-ruimte-13-havo-vwo-2/hoofdstuk-'));
    assert.ok(!hv2html.includes('vergeleken') && !hv2html.includes('deels te oefenen'));
    // Een onderwerp dat in geen enkel hoofdstuk staat, krijgt de regel niet.
    const los = TOPICS.find((t) => !behandeldIn(t.skills.map((k) => k.id)).length);
    if (los) {
      state.view = { name: 'topic', slug: los.slug };
      assert.ok(!screenHTML().includes('wordt behandeld in'));
    }
    // Het oefenen zelf krijgt de regel niet.
    state.view = { name: 'topic', slug: parabool.slug, oefen: true };
    assert.ok(!screenHTML().includes('wordt behandeld in'));
  } finally {
    state.view = vorig;
  }
});

test('bij het oefenen komt eerst een soort met de minste voortgang, niet twee keer achter elkaar (#62)', async () => {
  const { newQuestion } = await import(new URL('topic.js', ui));
  const { state } = await import(new URL('state.js', ui));
  const topic = TOPICS.find(
    (t) => !t.mixed && t.skills.length >= 4 && t.skills.slice(0, 4).every((k) => !k.uitdaging),
  );
  const soorten = topic.skills.slice(0, 4);
  const [a, b, c, d] = soorten.map((k) => k.id);
  const onderwerp = { ...topic, skills: soorten };
  const vorig = { skills: prog.skills, stof: prog.stof, prac: state.prac[topic.slug] };
  const gekozen = (vorige) =>
    [
      ...new Set(
        Array.from({ length: 200 }, () => {
          state.prac[topic.slug] = { lastSkill: vorige };
          newQuestion(onderwerp);
          return state.prac[topic.slug].skill.id;
        }),
      ),
    ].sort((x, y) => x - y);
  const oplopend = (...ids) => ids.sort((x, y) => x - y);
  try {
    prog.stof = null;
    prog.skills = { [a]: [1, 1], [b]: [1], [d]: [0] };
    // c en d staan allebei op nul goed, en komen allebei voor.
    assert.deepEqual(gekozen(), oplopend(c, d));
    // De vorige soort valt af, ook als die de minste voortgang heeft.
    assert.deepEqual(gekozen(c), [d]);
    prog.skills = { [a]: [1, 1], [b]: [1], [c]: [1, 1], [d]: [1, 1] };
    assert.deepEqual(gekozen(), [b]);
    assert.deepEqual(gekozen(b), oplopend(a, c, d));
  } finally {
    prog.skills = vorig.skills;
    prog.stof = vorig.stof;
    state.prac[topic.slug] = vorig.prac;
  }
});
