// Draait elke vraaggenerator vaak en controleert of de vragen kloppen en te beantwoorden zijn.
// Meer rondes kan met de omgevingsvariabele QUESTIONS, bijvoorbeeld QUESTIONS=5000.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DOMAINS, TOPICS, makeQuestion } from '../src/js/topics/index.js';
import { factorGetallen } from '../src/js/uitdrukking.js';
import { flipTrap, orFields, MC } from '../src/js/topics/shared.js';
import { chart, drawnHTML, graph } from '../src/js/figures.js';
import { fr, near, parseSeed, Q, rd, seedText } from '../src/js/math.js';
import {
  checkAnswer,
  checkField,
  fillState,
  findTrap,
  fmtAns,
  isDrawing,
  matchFields,
  parseNum,
  roundTraps,
  vormFout,
  vormTraps,
  VORMEN,
  toonVorm,
} from '../src/js/answers.js';
import { cleanProgress } from '../src/js/progress.js';
import { VALKUIL_ID } from '../src/js/tel.js';
import { stepsHTML, T } from '../src/js/typeset.js';
import KNOWN_IDS from './vraagsoort-ids.js';

const ROUNDS = Number(process.env.QUESTIONS) || 500;

// Schrijft een antwoord zoals een leerling het zou intypen. Bij een veld met de vorm gemengd als
// gemengd getal, zoals 3 1/2, en anders als vereenvoudigde breuk (#244). Bij een vorm zoekt het de
// kleinste noemer tot 1000, zodat ook 1/20, 1/14 en 7/24 vereenvoudigd en als breuk staan.
const NOEMERS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 16, 24, 25, 40],
  ALLE_NOEMERS = Array.from({ length: 999 }, (_, i) => i + 2);
function typed(x, vorm) {
  if (Number.isInteger(x)) return String(x);
  for (const den of vorm ? ALLE_NOEMERS : NOEMERS) {
    const n = Math.round(x * den);
    if (Math.abs(x * den - n) >= 1e-7) continue;
    const a = Math.abs(n),
      heel = Math.floor(a / den);
    if (vorm === 'gemengd' && heel) return `${n < 0 ? '-' : ''}${heel} ${a % den}/${den}`;
    // Ook zonder vorm vereenvoudigd (#41): 0,35 is 7/20, niet 14/40.
    let g = a;
    for (let r = den; r;) [g, r] = [r, g % r];
    return den === g ? String(n / g) : `${n / g}/${den / g}`;
  }
  return String(x).replace('.', ',');
}

// Een lopende proeftoets staat in de browser als JSON, en moet daarna nog na te kijken zijn.
const stored = (q) => JSON.parse(JSON.stringify(q));

// Een figuur zegt in woorden wat erin staat, zodat je de vraag ook met een schermlezer kunt
// maken. Alles wat in de figuur geschreven staat, zoals een lengte, de naam van een punt of van
// een lijn, staat dus ook in de beschrijving. Zie #55.
const GENERIC = [
  'Grafiek in een assenstelsel',
  'Meetkundige figuur',
  'Meetkundige figuur met lengtes en hoeken',
];
function assertDescribed(fig, q) {
  const label = fig.match(/aria-label="([^"]*)"/)?.[1] ?? '';
  assert.ok(!GENERIC.includes(label.replace(/\.$/, '')), `figuur zonder beschrijving: ${q}`);
  const written = [
    // Lengtes bij een zijde.
    ...[...fig.matchAll(/<text class="tv[^"]*"[^>]*>([^<]+)<\/text>/g)].map((m) => m[1]),
    // Namen van punten in een meetkundige figuur.
    ...[...fig.matchAll(/<text class="ti" text-anchor="middle"[^>]*>([^<]+)<\/text>/g)].map(
      (m) => m[1],
    ),
    // De titel, de assen, de categorieën, de legenda en de getallen in een diagram.
    ...[...fig.matchAll(/<text class="t[ct]"[^>]*>([^<]+)<\/text>/g)].map((m) => m[1]),
  ];
  for (const w of written)
    assert.ok(
      label.toLowerCase().includes(w.toLowerCase()),
      `"${w}" staat niet in de beschrijving: ${q}`,
    );
  // Namen van lijnen en parabolen in een grafiek.
  for (const [, name] of fig.matchAll(/<text class="t\d ti"[^>]*>([^<]+)<\/text>/g))
    assert.ok(
      [`lijn ${name}`, `grafiek van ${name}`].some((w) =>
        label.toLowerCase().includes(w.toLowerCase()),
      ),
      `"${name}" staat niet in de beschrijving: ${q}`,
    );
}

// Alle volgordes van de goede antwoorden: binnen een groep velden mag elke volgorde.
function rightOrders(fields, right) {
  let all = [right];
  const groups = new Map();
  fields.forEach((f, i) => {
    if (f.grp != null) groups.set(f.grp, [...(groups.get(f.grp) || []), i]);
  });
  const orders = (a) =>
    a.length < 2
      ? [a]
      : a.flatMap((x, i) => orders([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p]));
  for (const idx of groups.values())
    all = all.flatMap((vals) =>
      orders(idx).map((p) => {
        const v = [...vals];
        idx.forEach((i, k) => (v[i] = vals[p[k]]));
        return v;
      }),
    );
  return all;
}

// Het goede antwoord valt in geen enkele valkuil. Anders krijgt een leerling bij een vraag met
// meer velden een melding over een veld dat goed is.
function assertNoTrap(q, vals) {
  const trap = findTrap(q, vals);
  if (trap) assert.fail(`goed antwoord in de valkuil ${trap.id}: ${q.q}`);
}

function assertSound(q) {
  const text = q.q + (q.fig ?? '') + stepsHTML(q.steps) + q.hint + (q.mc ? q.mc.opts.join('') : '');
  for (const bad of ['NaN', 'undefined', 'Infinity', 'null', '[object']) {
    assert.ok(!text.includes(bad), `tekst bevat "${bad}": ${q.q}`);
  }
  assert.ok(!/[{}]/.test(text), `niet-omgezette accolade: ${q.q}`);
  if (q.fig) assertDescribed(q.fig, q.q);
  assert.ok(q.hint, `geen hint: ${q.q}`);
  assert.ok(q.steps.length > 0, `geen uitwerking: ${q.q}`);
  // Elke vraag heeft een controle die het antwoord op een andere manier narekent. Zie de skill vraag-toevoegen.
  assert.equal(typeof q.v, 'function', `geen controle v: ${q.q}`);
  assert.ok(q.v(), `zelfcontrole mislukt: ${q.q}`);
  // Elke valkuil heeft een vaste naam, zodat we kunnen tellen hoe vaak die voorkomt.
  const traps = (q.traps ?? []).map((t) => t.id);
  for (const id of traps) {
    assert.match(id ?? '', VALKUIL_ID, `valkuil zonder geldige id: ${q.q}`);
  }
  assert.equal(new Set(traps).size, traps.length, `twee valkuilen met dezelfde id: ${q.q}`);
  // Een valkuil met als (bij een uitdrukking) krijgt zijn f van metUitdrukking in uitdrukking.js (#304).
  for (const t of q.traps ?? [])
    assert.equal(typeof t.f, 'function', `valkuil ${t.id} zonder f, mist metUitdrukking? ${q.q}`);
  if (q.fields?.some((f) => f.uitdrukking))
    assert.ok(traps.includes('nog-haakjes'), `zet de vraag in metUitdrukking: ${q.q}`);

  if (q.mc) {
    assert.ok(q.mc.a >= 0 && q.mc.a < q.mc.opts.length, `juiste keuze bestaat niet: ${q.q}`);
    // Een keuze kan een figuur zijn, zoals een schets. Die heeft dan ook een beschrijving.
    for (const o of q.mc.opts) if (/^<svg/.test(o)) assertDescribed(o, q.q);
    assert.equal(new Set(q.mc.opts).size, q.mc.opts.length, `dubbele keuzes: ${q.q}`);
    assert.ok(checkAnswer(q, [String(q.mc.a)]).ok, `goed antwoord afgekeurd: ${q.q}`);
    assertNoTrap(q, [String(q.mc.a)]);
    assert.ok(!checkAnswer(q, ['']).ok, `leeg antwoord goedgekeurd: ${q.q}`);
    assert.ok(checkAnswer(stored(q), [String(q.mc.a)]).ok, `bewaard niet na te kijken: ${q.q}`);
    return;
  }
  assert.ok(q.fields.length > 0, `geen invoervelden: ${q.q}`);
  for (const f of q.fields) {
    // Het scherm zet pre zelf door T: HTML erin verschijnt als tekst.
    assert.ok(!/<[a-z]/.test(f.pre ?? ''), `HTML in pre van een veld: ${q.q}`);
    if (!f.sel && !f.teken && !f.berekening && !f.uitdrukking && !f.som)
      assert.ok(Number.isFinite(f.a), `geen getal: ${q.q}`);
    if (f.vorm != null) assert.ok(VORMEN.includes(f.vorm), `onbekende vorm ${f.vorm}: ${q.q}`);
  }
  // Een tekening (q.teken) heeft vooraan één veld met een goede tekening als tekst, met soms gewone velden erachter. Zonder het laatste deel is die
  // niet af of fout.
  if (q.teken) {
    const rest = q.fields.slice(1).map((f) => String(f.a));
    assert.ok(!q.fields.slice(1).some((f) => f.teken), `twee tekeningen: ${q.q}`);
    assert.ok(q.fields[0].teken && typeof q.fields[0].a === 'string', `geen tekening: ${q.q}`);
    assert.match(q.fig ?? '', / data-teken="/, `geen figuur om in te tekenen: ${q.q}`);
    const right = [q.fields[0].a, ...rest],
      wrong = [q.fields[0].a.split(' ').slice(0, -1).join(' '), ...rest];
    assert.ok(checkAnswer(q, right).ok, `goede tekening afgekeurd (${right}): ${q.q}`);
    assert.ok(checkAnswer(stored(q), right).ok, `bewaard goede tekening afgekeurd: ${q.q}`);
    assertNoTrap(q, right);
    assert.ok(!checkAnswer(q, wrong).ok, `foute tekening goedgekeurd (${wrong}): ${q.q}`);
    assert.ok(
      !checkAnswer(stored(q), ['999', ...rest]).ok,
      `onleesbare tekening goedgekeurd: ${q.q}`,
    );
    return;
  }
  // Een groep velden wordt zonder volgorde nagekeken. Dat kan alleen bij getallen, en met
  // hoogstens vier velden, want het nakijken probeert alle volgordes.
  const groups = q.fields.filter((f) => f.grp != null);
  for (const f of groups) {
    assert.ok(!f.sel && !isDrawing(q), `groep bij een keuzelijst of tekenvraag: ${q.q}`);
    const size = groups.filter((g) => g.grp === f.grp).length;
    assert.ok(size >= 2 && size <= 4, `groep met ${size} velden: ${q.q}`);
  }
  const right = q.fields.map((f) =>
    f.sel || f.berekening || f.uitdrukking || f.som
      ? f.a
      : f.round != null
        ? String(rd(f.a, f.round)).replace('.', ',')
        : typed(f.a, f.vorm),
  );
  // Bij een groep velden in elke volgorde.
  for (const r of rightOrders(q.fields, right)) {
    assert.ok(checkAnswer(q, r).ok, `goed antwoord afgekeurd (${r.join(' | ')}): ${q.q}`);
    assert.ok(checkAnswer(stored(q), r).ok, `bewaard goed antwoord afgekeurd: ${q.q}`);
    assertNoTrap(q, r);
  }
  // Bij een tekenvraag verschuift alleen de y van het eerste punt (bij een parabool de top), want twee punten even ver opschuiven kan weer
  // een punt op dezelfde lijn geven. Bij een schatting (#269) ligt het foute getal net buiten de marge.
  const wrong = q.fields.map((f, i) =>
    f.sel
      ? f.a
      : f.berekening || f.uitdrukking || f.som
        ? `${f.a} + 1`
        : f.marge != null
          ? typed(f.a + 1.01 * f.marge + 1e-6)
          : typed(isDrawing(q) ? (i === 1 ? f.a + 7 : f.a) : f.a + 7 * 10 ** -(f.round ?? 0)),
  );
  // Zijn alle velden keuzelijsten, dan kiest het foute antwoord in de eerste een andere keuze.
  if (q.fields.every((f) => f.sel))
    wrong[0] = q.fields[0].sel.find((o) => o !== q.fields[0].a && !q.fields[0].ook?.includes(o));
  // Een andere goede keuze in een keuzelijst is ook goed, en valt in geen valkuil.
  q.fields.forEach((f, i) => {
    for (const o of f.ook || []) {
      assert.ok(f.sel.includes(o), `goede keuze ${o} staat niet in de lijst: ${q.q}`);
      const r = [...right];
      r[i] = o;
      assert.ok(checkAnswer(q, r).ok, `goede keuze afgekeurd (${o}): ${q.q}`);
      assert.ok(checkAnswer(stored(q), r).ok, `bewaard goede keuze afgekeurd (${o}): ${q.q}`);
      assertNoTrap(q, r);
    }
  });
  assert.ok(!checkAnswer(q, wrong).ok, `fout antwoord goedgekeurd: ${q.q}`);
  assert.ok(checkAnswer(stored(q), right).ok, `bewaard goed antwoord afgekeurd: ${q.q}`);
  assert.ok(!checkAnswer(stored(q), wrong).ok, `bewaard fout antwoord goedgekeurd: ${q.q}`);
}

// Elke ronde heeft een vaste seed. Gaat er iets mis, dan noemt de test de link naar precies die
// vraag, zodat je die met npm run dev in de browser kunt openen.
const seeds = Array.from({ length: ROUNDS }, (_, i) => (i * 2654435761) >>> 0);
const linkTo = (topic, skill, seed) =>
  `/${topic.slug}/oefenen?soort=${skill.id}&seed=${seedText(seed)}`;
function eachQuestion(topic, skill, check) {
  for (const seed of seeds) {
    try {
      check(makeQuestion(skill, seed));
    } catch (e) {
      // Node toont de stack, en daar staat de melding al in. Zet de link dus op beide plekken.
      const where = `\n    Open de vraag: ${linkTo(topic, skill, seed)}`;
      e.stack = e.stack.replace(e.message, e.message + where);
      e.message += where;
      throw e;
    }
  }
}

for (const section of TOPICS) {
  test(section.title, async (t) => {
    for (const skill of section.skills) {
      await t.test(skill.name, () => eachQuestion(section, skill, assertSound));
    }
  });
}

test('dezelfde seed geeft precies dezelfde vraag, zonder Math.random', () => {
  const random = Math.random;
  Math.random = () => {
    throw new Error('Een generator gebruikt Math.random, en dan werkt een seed niet');
  };
  try {
    for (const topic of TOPICS) {
      for (const skill of topic.skills) {
        const seen = new Set();
        for (const seed of seeds.slice(0, 20)) {
          const q = stored(makeQuestion(skill, seed));
          assert.deepEqual(stored(makeQuestion(skill, seed)), q, linkTo(topic, skill, seed));
          assert.equal(q.seed, seed);
          seen.add(JSON.stringify(q.fields ?? q.mc));
        }
        assert.ok(seen.size > 1, `${skill.name} geeft bij elke seed dezelfde vraag`);
      }
    }
  } finally {
    Math.random = random;
  }
});

// Uit de review van pull request 471: de controle v leest b en g uit de vraag en keurt een fout
// antwoord dus af, en b en g zijn nooit gelijk (seed 5818 gaf b = 2 en g = 2).
test('de controle van De formule opstellen keurt een fout antwoord af', () => {
  const topic = TOPICS.find((t) => t.slug === 'exponentiele-groei'),
    skill = topic.skills.find((k) => k.id === 456);
  eachQuestion(topic, skill, (q) => {
    const goed = q.fields[0].a,
      [b, g] = goed.split(' · ');
    for (const fout of [`1${b} · ${g}`, `${b} · 1${g}`]) {
      q.fields[0].a = fout;
      assert.ok(!q.v(), q.q);
    }
    q.fields[0].a = goed;
  });
  for (let seed = 0; seed < 20000; seed++) {
    const q = makeQuestion(skill, seed);
    assert.ok(q.v(), `seed ${seed}`);
    assertNoTrap(
      q,
      q.fields.map((f) => f.a),
    );
  }
});

test('een seed staat kort in het adres en gaat heen en terug', () => {
  for (const seed of [0, 1, 35, 36, 2654435761, 0xffffffff]) {
    assert.equal(parseSeed(seedText(seed)), seed);
    assert.ok(seedText(seed).length <= 7);
  }
  for (const bad of [null, '', 'K3X9Q', 'k3x9q!', '12345678', '1z141z4', '-1']) {
    assert.equal(parseSeed(bad), null, bad);
  }
});

// Uit de review van #74: bij f(-1) = f(3) is de halve afstand 2, net als -1 + 3. Ook dan hoort de
// valkuil halve-afstand bij de vraag.
test('x_top uit gelijke functiewaarden herkent de halve afstand', () => {
  const topic = TOPICS.find((t) => t.slug === 'kwadratische-functies'),
    skill = topic.skills.find((k) => k.id === 70);
  assert.ok(
    makeQuestion(skill, 14).traps.some((t) => t.id === 'halve-afstand'),
    'seed 14',
  );
  let checked = 0;
  eachQuestion(topic, skill, (q) => {
    if (q.fields.length !== 3) return;
    const [p, r] = q.fields.slice(0, 2).map((f) => Number(f.pre.match(/\((-?\d+)\)/)[1])),
      half = (r - p) / 2,
      vals = [q.fields[0].a, q.fields[1].a, half].map(String);
    // Bij p = 0 is de halve afstand het goede antwoord.
    if (p === 0) return assert.equal(findTrap(q, vals), null);
    checked++;
    // Is de halve afstand ook p + q, dan past het getal bij twee fouten, en komt midden-vergeten eerst.
    const want = half === p + r ? 'midden-vergeten' : 'halve-afstand';
    assert.equal(findTrap(q, vals)?.id, want, q.q);
  });
  assert.ok(checked > 50, 'genoeg vragen met de halve afstand');
});

// Bij ax² = bx is x = 0 een oplossing en de andere vaak een breuk, zoals 3x² = 8x. Die mag als
// gemengd getal, als breuk of afgerond, in elke volgorde. Wie door x deelt, mist x = 0.
test('een kwadratische vergelijking met een breuk als oplossing', () => {
  const topic = TOPICS.find((t) => t.slug === 'kwadratische-vergelijkingen'),
    skill = topic.skills.find((k) => k.id === 79);
  let checked = 0;
  eachQuestion(topic, skill, (q) => {
    const [a, b] = q.fields.map((f) => f.a);
    if (a !== 0 || Number.isInteger(b)) return;
    checked++;
    // Het getal voor x² is 2, 3, 4 of 5, dus dat is ook de noemer.
    const den = [2, 3, 4, 5].find((n) => Number.isInteger(rd(b * n, 6))),
      whole = Math.trunc(b),
      rest = Math.round(Math.abs(b - whole) * den),
      sign = b < 0 ? '-' : '',
      mixed = whole ? `${sign}${Math.abs(whole)} ${rest}/${den}` : `${sign}${rest}/${den}`;
    for (const r of [
      mixed,
      `${Math.round(b * den)}/${den}`,
      String(b.toFixed(2)).replace('.', ','),
    ]) {
      assert.ok(checkAnswer(q, ['0', r]).ok, `${r} afgekeurd: ${q.q}`);
      assert.ok(checkAnswer(q, [r, '0']).ok, `${r} in andere volgorde afgekeurd: ${q.q}`);
    }
    const trap = (...vals) => findTrap(q, vals.map(String))?.id;
    assert.equal(trap(b, b), 'nul-vergeten', q.q);
    assert.equal(trap(0, -b), 'teken-omgedraaid', q.q);
    // Ook als de leerling een afgerond kommagetal invult, zoals −1,67 bij −5/3.
    const comma = (x) => x.toFixed(2).replace('.', ',');
    assert.equal(trap(comma(b), comma(b)), 'nul-vergeten', q.q);
    assert.equal(trap(0, comma(-b)), 'teken-omgedraaid', q.q);
  });
  assert.ok(checked > 20, 'genoeg vragen met een breuk');
});

// Uit de review van #76: is een oplossing 0, dan herkent elke vraagsoort wie door x deelt.
test('wie bij een oplossing 0 door x deelt, krijgt nul-vergeten', () => {
  const topic = TOPICS.find((t) => t.slug === 'kwadratische-vergelijkingen');
  for (const id of [79, 80, 82]) {
    let checked = 0;
    eachQuestion(
      topic,
      topic.skills.find((k) => k.id === id),
      (q) => {
        const r = q.fields.map((f) => f.a).find((a) => a !== 0);
        if (!q.fields.some((f) => f.a === 0)) return;
        checked++;
        assert.equal(findTrap(q, [String(r), String(r)])?.id, 'nul-vergeten', q.q);
      },
    );
    assert.ok(checked > 20, `genoeg vragen met een oplossing 0 bij ${id}`);
  }
});

// Uit de review van #76 en #337: wie bij (t − 4)(t + 7) twee plussen typt, krijgt een melding over de tekens.
test('ontbinden: twee plussen bij een negatief product krijgen een melding over de tekens', () => {
  const topic = TOPICS.find((t) => t.slug === 'ontbinden-in-factoren'),
    skill = topic.skills.find((k) => k.id === 77);
  let checked = 0;
  eachQuestion(topic, skill, (q) => {
    const [p, r] = factorGetallen(q.fields[0].a, q.fields[0].uitdrukking.letters);
    if (p * r > 0) return;
    checked++;
    const v = q.fields[0].uitdrukking.letters;
    const trap = findTrap(q, [`(${v} + ${Math.abs(p)})(${v} + ${Math.abs(r)})`]);
    assert.equal(trap?.id, 'teken-in-haakjes', q.q);
    assert.match(trap.m, /een plus en in de andere een min/);
  });
  assert.ok(checked > 50, 'genoeg vragen met een negatief product');
});

test('bij een lijn tekenen is elk paar punten op de lijn goed', () => {
  const drawing = TOPICS.flatMap((s) => s.skills).filter((k) => makeQuestion(k, 1).line);
  assert.equal(drawing.length, 3);
  for (const skill of drawing) {
    eachQuestion(
      TOPICS.find((t) => t.skills.includes(skill)),
      skill,
      (q) => {
        const [x1, y1, x2, y2] = q.fields.map((f) => f.a);
        const other = [x1 + 2 * (x2 - x1), y1 + 2 * (y2 - y1)];
        const answer = (...vals) => checkAnswer(q, vals.map(String));
        assert.ok(answer(x1, y1, ...other).ok, `ander punt op de lijn afgekeurd: ${q.q}`);
        assert.ok(answer(x2, y2, x1, y1).ok, `omgekeerde volgorde afgekeurd: ${q.q}`);
        assert.ok(!answer(x1, y1, x1, y1).ok, `twee keer hetzelfde punt goedgekeurd: ${q.q}`);
        assert.deepEqual(answer(x1, y1, x2, y2 + 1).each, [true, true, false, false]);
        assert.ok(!answer(x1, y1, '', '').ok, `één punt goedgekeurd: ${q.q}`);
      },
    );
  }
});

test('bij een parabool tekenen is de top precies, en elk ander punt op de parabool goed', () => {
  const drawing = TOPICS.flatMap((s) => s.skills).filter((k) => makeQuestion(k, 1).parabola);
  assert.equal(drawing.length, 3);
  for (const skill of drawing) {
    eachQuestion(
      TOPICS.find((t) => t.skills.includes(skill)),
      skill,
      (q) => {
        const [h, k, x2, y2, x3, y3] = q.fields.map((f) => f.a);
        const { a, b, c } = q.parabola,
          f = (x) => a * x * x + b * x + c,
          // Twee andere punten op de parabool, verder van de top dan het voorbeeld.
          far = [h - 3, f(h - 3)],
          far2 = [h + 4, f(h + 4)];
        const answer = (...vals) => checkAnswer(q, vals.map(String));
        assert.ok(answer(h, k, ...far, ...far2).ok, `andere punten afgekeurd: ${q.q}`);
        assert.ok(answer(h, k, x3, y3, x2, y2).ok, `omgekeerde volgorde afgekeurd: ${q.q}`);
        // Ook een ander goed antwoord valt in geen enkele valkuil.
        assertNoTrap(q, [h, k, ...far, ...far2].map(String));
        assertNoTrap(q, [h, k, x3, y3, x2, y2].map(String));
        assert.ok(!answer(h, k, x2, y2, x2, y2).ok, `twee keer hetzelfde punt goedgekeurd: ${q.q}`);
        assert.ok(!answer(h, k, h, k, x2, y2).ok, `de top als ander punt goedgekeurd: ${q.q}`);
        assert.ok(!answer(...far, h, k, x2, y2).ok, `top op een andere plek goedgekeurd: ${q.q}`);
        assert.deepEqual(answer(h, k + 1, x2, y2, x3, y3 + 1).each, [
          false,
          false,
          true,
          true,
          false,
          false,
        ]);
        assert.ok(!answer(h, k, x2, y2, '', '').ok, `twee punten goedgekeurd: ${q.q}`);
        // Gespiegeld in de top: een bergparabool in plaats van een dal, of andersom.
        assert.equal(
          findTrap(q, [h, k, x2, 2 * k - y2, x3, 2 * k - y3])?.id,
          'dal-berg-omgedraaid',
        );
        assert.equal(findTrap(q, [h, k, x2, y2, x2, y2])?.id, 'zelfde-punt');
        assert.equal(findTrap(q, [h, k, x2, y2, x3, y3 + 1])?.id, 'een-punt-fout');
        assert.equal(findTrap(q, [x2, y2, h, k, x3, y3])?.id, 'top-niet-eerst');
      },
    );
  }
});

test('een getekende parabool staat door drie punten in het rooster', () => {
  const data = '-5,5,-6,6,28,30,20';
  // Drie punten van y = x² − 2: een pad, geen lijn.
  const curve = drawnHTML(data, [
    [0, -2],
    [1, -1],
    [2, 2],
  ]);
  assert.match(curve, /<path class="l1" d="M/);
  assert.equal((curve.match(/<circle/g) || []).length, 3);
  // Drie punten op één rechte lijn: dan staat die lijn er.
  assert.match(
    drawnHTML(data, [
      [0, 0],
      [1, 1],
      [2, 2],
    ]),
    /<line class="l1"/,
  );
  // Twee punten met dezelfde x, of een punt dat ontbreekt: geen grafiek, wel de punten.
  const none = drawnHTML(data, [
    [0, 0],
    [0, 1],
    [2, 2],
  ]);
  assert.doesNotMatch(none, /<path|<line/);
  assert.doesNotMatch(
    drawnHTML(data, [
      [0, 0],
      [1, 1],
      [NaN, 2],
    ]),
    /<path|<line/,
  );
  // Een lijn met één punt is nog geen lijn.
  assert.doesNotMatch(
    drawnHTML(data, [
      [0, 0],
      [NaN, NaN],
    ]),
    /<line/,
  );
});

test('opgeslagen voortgang houdt alleen wat klopt', () => {
  const empty = { v: 6, skills: {}, stof: null, mapping: null, iconen: {} };
  // Geen voortgang of iets wat geen voortgang is.
  for (const saved of [null, 'x', 5, [], [1, 2]]) assert.deepEqual(cleanProgress(saved), empty);
  // Uit #56: een tekst in plaats van een lijst liet het herladen vastlopen.
  assert.deepEqual(cleanProgress({ v: 5, skills: { 1: 'bad' }, stof: null, mapping: null }), empty);
  // Alleen het ongeldige deel valt weg.
  assert.deepEqual(
    cleanProgress({
      v: 5,
      skills: { 3: [1, 0, 1], 4: [1, 2, 'x', 0], 5: [1, 1, 1, 1, 1, 0, 0], 6: [], x: [1], 0: [1] },
      stof: [41, 3, 999, 3, 'a'],
      mapping: 'gr13-havo3',
      iconen: {
        ster: 3,
        hart: 1.5,
        paddestoel: 0,
        kat: -1,
        raket: '2',
        Hoofdletter: 1,
        'x y': 1,
        nieuw: 7,
      },
    }),
    {
      v: 6,
      skills: { 3: [1, 0, 1], 4: [1, 0], 5: [1, 1, 1, 0, 0] },
      stof: [3, 41],
      mapping: 'gr13-havo3',
      // Alleen een positief geheel getal bij een geldig id. Een onbekend id blijft staan.
      iconen: { ster: 3, nieuw: 7 },
    },
  );
  // Iets anders dan een lijst met tellen valt weg.
  for (const iconen of ['x', [1], 5, null])
    assert.deepEqual(cleanProgress({ v: 5, iconen }).iconen, {}, JSON.stringify(iconen));
  // Een onbekende indeling of stofkeuze wordt leeg, ook een naam als constructor.
  for (const mapping of ['onbekend', 'constructor', 5, null])
    assert.equal(cleanProgress({ v: 5, mapping }).mapping, null, String(mapping));
  for (const stof of ['x', {}, [999], []])
    assert.equal(cleanProgress({ v: 5, stof }).stof, null, JSON.stringify(stof));
  // Een onbekende, nieuwere versie: wat klopt, blijft staan.
  assert.deepEqual(cleanProgress({ v: 9, skills: { 3: [1] }, extra: true }).skills, { 3: [1] });
  // Voortgang van vóór versie 3 wordt niet meer omgezet maar vervalt (#26), ook als een id toevallig
  // al een getal is. Een oude keuze voor een hoofdstuk wordt geen stofkeuze meer.
  for (const v of [undefined, 1, 2])
    assert.deepEqual(
      cleanProgress({ v, skills: { '1.1#0': [1, 1], 3: [1] }, scope: 'h1' }),
      empty,
      String(v),
    );
  // Vanaf versie 3 blijft de voortgang staan, ook bij de oudste versies met vaste nummers.
  for (const v of [3, 4])
    assert.deepEqual(cleanProgress({ v, skills: { 3: [1, 0] } }).skills, { 3: [1, 0] }, String(v));
});

test('elk onderwerp heeft een adres dat bij de titel past', () => {
  const reserved = [
    'methode-indeling',
    'boek',
    'mijn-stof',
    'proeftoets',
    'over',
    'privacy',
    'contact',
    'cijfers',
    'zo-maken-we-vragen',
    // De code, de CSS en de lettertypes, zie scripts/build.js.
    'assets',
    // De functie voor de anonieme tellen, zie api/tel.js. Azure houdt /api altijd voor functies.
    'api',
    // Azure toont index.html ook op /index en 404.html op /404.
    'index',
    '404',
  ];
  // Domeinen en onderwerpen delen de adressen direct onder /, dus geen twee mogen hetzelfde zijn.
  const slugs = [...TOPICS, ...DOMAINS].map((t) => t.slug);
  assert.equal(
    new Set(slugs).size,
    slugs.length,
    'Twee onderwerpen of domeinen hebben hetzelfde adres',
  );
  // Een oud adres blijft altijd een doorverwijzing, dus het mag nooit opnieuw een adres worden.
  const old = [...TOPICS, ...DOMAINS].flatMap((t) => t.oldSlugs || []);
  assert.equal(
    new Set([...slugs, ...old]).size,
    slugs.length + old.length,
    'Oud adres hergebruikt',
  );
  for (const o of old) assert.ok(!reserved.includes(o), `${o} is gereserveerd`);
  for (const d of DOMAINS) {
    assert.equal(d.slug, d.name.toLowerCase().replaceAll(' ', '-'), d.name);
    assert.ok(!reserved.includes(d.slug), `${d.slug} is gereserveerd`);
    assert.ok(d.intro && !/[{}<]/.test(d.intro), `${d.name}: de intro is geen gewone tekst`);
  }
  // Een adres heeft geen accenten en geen komma's: Coördinaten wordt coordinaten, en Lijnen, loodrecht en
  // evenwijdig wordt lijnen-loodrecht-en-evenwijdig.
  const plain = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replaceAll(',', '');
  for (const t of TOPICS) {
    assert.equal(t.slug, plain(t.title.toLowerCase()).replaceAll(' ', '-'), t.title);
    assert.ok(!reserved.includes(t.slug), `${t.slug} is gereserveerd`);
    assert.ok(t.intro, `${t.title} heeft geen intro`);
    assert.ok(!/[{}<]/.test(t.intro), `${t.title}: de intro is geen gewone tekst`);
    assert.ok(t.skills.length > 0, `${t.title} heeft geen vraagsoorten`);
    // Een uitdaging telt niet mee voor de voortgang, dus er moet ook een gewone soort zijn.
    assert.ok(
      t.skills.some((k) => !k.uitdaging),
      `${t.title} heeft alleen uitdagingen`,
    );
    assert.ok(DOMAINS.includes(t.domain), `${t.title} hoort niet bij een domein`);
    for (const p of t.prerequisites) {
      assert.ok(TOPICS.includes(p) && p !== t, `Verkeerde voorkennis bij ${t.title}`);
    }
  }
});

test('een vierde waarde bij een vraagsoort is altijd uitdaging', async () => {
  const { readdir, readFile } = await import('node:fs/promises');
  const dir = new URL('../src/js/topics/', import.meta.url);
  for (const file of await readdir(dir)) {
    const text = await readFile(new URL(file, dir), 'utf8');
    for (const [, id, soort] of text.matchAll(/^\s*\[(\d+), '[^']*', \w+, '([^']*)'\],?$/gm))
      assert.equal(soort, 'uitdaging', `${file}: vraagsoort ${id}`);
  }
  assert.ok(TOPICS.some((t) => t.skills.some((k) => k.uitdaging)));
});

test('elke vraagsoort houdt haar vaste nummer', () => {
  const seen = new Set();
  const next = Math.max(...Object.keys(KNOWN_IDS).map(Number)) + 1;
  for (const k of TOPICS.flatMap((s) => s.skills)) {
    assert.ok(Number.isInteger(k.id) && k.id > 0, `${k.name}: het id moet een positief getal zijn`);
    assert.ok(!seen.has(k.id), `Nummer ${k.id} komt twee keer voor`);
    seen.add(k.id);
    assert.ok(
      k.id in KNOWN_IDS,
      `Nieuwe vraagsoort ${k.name}: geef die nummer ${next} en zet ${next}: '${k.gen.name}' in tests/vraagsoort-ids.js`,
    );
    assert.notEqual(KNOWN_IDS[k.id], null, `Nummer ${k.id} is vervallen en mag niet terugkomen`);
    assert.equal(
      k.gen.name,
      KNOWN_IDS[k.id],
      `Nummer ${k.id} hoort bij ${KNOWN_IDS[k.id]}. Heb je de generator hernoemd? Pas dan tests/vraagsoort-ids.js aan.`,
    );
  }
  for (const [id, gen] of Object.entries(KNOWN_IDS)) {
    if (gen)
      assert.ok(
        seen.has(Number(id)),
        `Nummer ${id} (${gen}) is verdwenen. Zet het op null in tests/vraagsoort-ids.js en gebruik het nummer nooit opnieuw.`,
      );
  }
});

test('parseNum leest kommagetallen, breuken en mintekens', () => {
  const cases = [
    ['3,5', 3.5],
    ['3.5', 3.5],
    ['-2', -2],
    ['−2', -2],
    ['1/2', 0.5],
    ['1 1/2', 1.5],
    ['-1 1/2', -1.5],
    ['- 3/4', -0.75],
    [',5', 0.5],
    ['+4', 4],
  ];
  for (const [input, want] of cases) assert.equal(parseNum(input), want, input);
  for (const input of ['abc', '1/0', '', '3x', '1 2 3']) {
    assert.ok(Number.isNaN(parseNum(input)), input);
  }
});

test('checkField keurt breuken en afrondingen goed', () => {
  const cases = [
    [{ a: 1 / 3 }, '1/3', true],
    [{ a: 1 / 3 }, '0,33', true],
    [{ a: 1 / 3 }, '0,5', false],
    [{ a: 8.1818, round: 1 }, '8,2', true],
    [{ a: 8.1818, round: 1 }, '8,18', false],
    [{ a: 8.1818, round: 1 }, '8,3', false],
    [{ a: 2.5 }, '2 1/2', true],
    [{ a: 2.5 }, '2,4', false],
  ];
  for (const [field, input, want] of cases) assert.equal(checkField(field, input), want, input);
});

test('rd rondt een halve stap weg van nul af, ook als de computer er net onder zit', () => {
  const cases = [
    [3.75, 1, 3.8],
    [-3.75, 1, -3.8],
    [3.74, 1, 3.7],
    [2.675, 2, 2.68],
    [1.005, 2, 1.01],
    [-2.675, 2, -2.68],
    [0.125, 2, 0.13],
    [8.1818, 1, 8.2],
    [2.5, 0, 3],
    [-0.04, 1, 0],
  ];
  for (const [x, n, want] of cases) assert.equal(rd(x, n), want, `${x} op ${n}`);
  assert.ok(Object.is(rd(-0.04, 1), 0), 'geen −0');
});

test('afronden op gehelen, duizendtallen en miljoenen', async () => {
  const { RF, needRound } = await import('../src/js/topics/shared.js');
  assert.equal(rd(37333, -3), 37000);
  assert.equal(rd(37500, -3), 38000);
  assert.equal(rd(-2499, -3), -2000);
  assert.equal(rd(5497804, -6), 5000000);
  assert.equal(rd(12.5, 0), 13);
  // Getallen met een spatie tussen de duizendtallen, zoals in het boek.
  assert.equal(parseNum('16 100'), 16100);
  assert.equal(parseNum('1 250 000'), 1250000);
  assert.equal(parseNum('−37 000'), -37000);
  assert.equal(parseNum('12 345,6'), 12345.6);
  assert.equal(parseNum('1 1/2'), 1.5, 'een gemengd getal blijft een gemengd getal');
  assert.ok(Number.isNaN(parseNum('16 10')));

  const k = RF('', 37333, -3);
  assert.equal(needRound([k]), ' Rond af op duizendtallen.');
  assert.equal(needRound([RF('', 12.5, 0)]), ' Rond af op gehelen.');
  assert.equal(needRound([RF('', 3.75, 1)]), ' Rond af op 1 decimaal.');
  // Een getal dat al precies uitkomt, hoeft niet te worden afgerond.
  assert.equal(RF('', 37000, -3).round, undefined);
  assert.ok(checkField(k, '37000'));
  assert.ok(checkField(k, '37 000'));
  assert.ok(!checkField(k, '37333'), 'niet afgerond');
  assert.ok(!checkField(k, '38000'), 'verkeerd afgerond');
  const q = { fields: [k], traps: roundTraps([k]) };
  assert.equal(findTrap(q, ['37333'])?.id, 'te-veel-decimalen');
  assert.equal(findTrap(q, ['37300'])?.id, 'te-veel-decimalen');
  assert.equal(findTrap(q, ['38000'])?.id, 'verkeerd-afgerond');
  assert.equal(findTrap(q, ['37000']), null);
  assert.match(roundTraps([k])[0].m, /duizendtallen/);
  const g = RF('', 12.5, 0),
    gq = { fields: [g], traps: roundTraps([g]) };
  assert.ok(checkField(g, '13') && !checkField(g, '12,5') && !checkField(g, '12'));
  assert.equal(findTrap(gq, ['12,5'])?.id, 'te-veel-decimalen');
  assert.equal(findTrap(gq, ['12'])?.id, 'verkeerd-afgerond');
});

test('checkField keurt alleen het goed afgeronde getal goed', () => {
  // Uit #50: bij 3,75 en "Rond af op één decimaal" was ook 3,7 goed.
  const skill = TOPICS.flatMap((t) => t.skills).find((s) => s.id === 41);
  const q = makeQuestion(skill, 0);
  const f = q.fields.find((x) => x.round);
  assert.deepEqual([f.a, f.round], [3.75, 1]);
  assert.ok(checkAnswer(q, ['3,8']).ok);
  assert.ok(!checkAnswer(q, ['3,7']).ok);

  const cases = [
    // Een halve stap, positief en negatief.
    [{ a: 3.75, round: 1 }, '3,8', true],
    [{ a: 3.75, round: 1 }, '3,7', false],
    [{ a: -3.75, round: 1 }, '-3,8', true],
    [{ a: -3.75, round: 1 }, '−3,7', false],
    [{ a: 2.675, round: 2 }, '2,68', true],
    [{ a: 2.675, round: 2 }, '2,67', false],
    [{ a: -2.675, round: 2 }, '-2,68', true],
    [{ a: -2.675, round: 2 }, '-2,67', false],
    // Vlak naast de halve stap.
    [{ a: 3.7499, round: 1 }, '3,7', true],
    [{ a: 3.7499, round: 1 }, '3,8', false],
    [{ a: 3.7501, round: 1 }, '3,8', true],
    [{ a: 3.7501, round: 1 }, '3,7', false],
    [{ a: 2.6749, round: 2 }, '2,67', true],
    [{ a: 2.6749, round: 2 }, '2,68', false],
    // Meer decimalen dan gevraagd is fout, ook als ze kloppen.
    [{ a: 3.75, round: 1 }, '3,75', false],
    [{ a: 8.1818, round: 1 }, '8,18', false],
    [{ a: 2 / 3, round: 2 }, '0,667', false],
    // Een nul achteraan verandert het getal niet.
    [{ a: 8.1818, round: 1 }, '8,20', true],
    // Minder decimalen mag als de nul wegvalt: 7,96 wordt 8,0.
    [{ a: 7.96, round: 1 }, '8', true],
    [{ a: 7.96, round: 1 }, '8,0', true],
    [{ a: 8.1818, round: 1 }, '8', false],
    // Een breuk als antwoord: 2/3 op twee decimalen is 0,67.
    [{ a: 2 / 3, round: 2 }, '0,67', true],
    [{ a: 2 / 3, round: 2 }, '0,66', false],
    // Een breuk is geen afgerond getal, tenzij die precies het afgeronde getal is.
    [{ a: 2 / 3, round: 2 }, '2/3', false],
    [{ a: 3.75, round: 1 }, '19/5', true],
  ];
  for (const [field, input, want] of cases)
    assert.equal(checkField(field, input), want, `${input} bij ${field.a}`);
});

test('een groep velden wordt zonder volgorde nagekeken', () => {
  const q = { q: '', fields: orFields([-2, 9]) };
  const each = (...vals) => checkAnswer(q, vals).each;
  assert.deepEqual(each('-2', '9'), [true, true]);
  assert.deepEqual(each('9', '−2'), [true, true], 'omgekeerde volgorde');
  // Twee keer hetzelfde getal is één goed antwoord, niet twee.
  assert.deepEqual(each('9', '9'), [false, true]);
  assert.deepEqual(each('-2', '-2'), [true, false]);
  // Alleen het foute veld is fout, ook als het goede getal in het andere veld hoort.
  assert.deepEqual(each('-2', '5'), [true, false]);
  assert.deepEqual(each('5', '-2'), [false, true]);
  assert.deepEqual(each('', '9'), [false, true]);
  assert.deepEqual(each('', ''), [false, false]);
  // In de uitslag staat bij een fout veld het antwoord dat nog over is.
  assert.deepEqual(matchFields(q.fields, ['9', '5']), [1, 0]);
  assert.deepEqual(matchFields(q.fields, ['5', '9']), [0, 1]);
  // Velden buiten de groep houden hun plek.
  const mixed = { q: '', fields: [...orFields([1, 4]), { pre: 'y =', a: 1 }] };
  assert.ok(checkAnswer(mixed, ['4', '1', '1']).ok);
  assert.deepEqual(checkAnswer(mixed, ['4', '1', '4']).each, [true, true, false]);
  // Een bewaarde proeftoets is JSON, en de groep blijft dan werken.
  assert.ok(checkAnswer(JSON.parse(JSON.stringify(q)), ['9', '-2']).ok);
  // Twee gelijke antwoorden: dan mag het getal twee keer.
  assert.ok(checkAnswer({ q: '', fields: orFields([3, 3]) }, ['3', '3']).ok);
});

test('een groep met afronden kent de valkuilen voor afronden in elke volgorde', () => {
  // x = 1 ± √3: 2,73 en −0,73.
  const fields = orFields([1 + Math.sqrt(3), 1 - Math.sqrt(3)], { n: 2 });
  const q = { q: '', fields, traps: roundTraps(fields) };
  assert.ok(checkAnswer(q, ['-0,73', '2,73']).ok);
  assert.ok(checkAnswer(q, ['2,73', '-0,73']).ok);
  assert.deepEqual(checkAnswer(q, ['2,73', '-0,74']).each, [true, false]);
  const trap = (...vals) => findTrap(q, vals)?.id ?? null;
  assert.equal(trap('-0,73', '2,73'), null);
  assert.equal(trap('-0,732', '2,73'), 'te-veel-decimalen');
  assert.equal(trap('2,73', '-0,732'), 'te-veel-decimalen');
  assert.equal(trap('-0,73', '2,74'), 'verkeerd-afgerond');
  assert.equal(trap('2,74', '-0,73'), 'verkeerd-afgerond');
  assert.equal(trap('5', '2,73'), null);
  // Valt een antwoord mooi uit, dan rondt dat veld niet af, en dan is het getal ook goed.
  const half = orFields([2, Math.sqrt(2)], { n: 1 });
  assert.deepEqual(
    half.map((f) => f.round),
    [undefined, 1],
  );
  assert.ok(checkAnswer({ q: '', fields: half }, ['1,4', '2']).ok);
  assert.equal(findTrap({ q: '', fields: half, traps: roundTraps(half) }, ['1,4', '2']), null);
});

test('een parabool staat in de grafiek en in de beschrijving', () => {
  const opts = { xr: [-3, 6], yr: [-5, 6], curves: [{ abc: [1, -2, -3], name: 'f' }] };
  const fig = graph(opts);
  assert.equal(graph(opts), fig, 'twee keer dezelfde tekst');
  assert.doesNotMatch(fig, / id="/);
  assert.match(fig, /<path class="l1" d="M[^"]+Q[^"]+"\/>/);
  assertDescribed(fig, 'parabool');
  const label = fig.match(/aria-label="([^"]*)"/)[1];
  assert.match(label, /De grafiek van f is een dalparabool met de top in \(1, −4\)\./);
  assert.match(label, /Hij snijdt de x-as bij x = −1 en x = 3, en de y-as bij y = −3\./);
  const desc = (o) => graph(o).match(/aria-label="([^"]*)"/)[1];
  // Snijpunten die niet mooi uitkomen, staan afgerond, en wat buiten beeld ligt, staat er niet.
  assert.match(
    desc({ xr: [-3, 3], yr: [-3, 3], curves: [{ abc: [1, 0, -2] }] }),
    /De grafiek is een dalparabool met de top in \(0, −2\)\. Hij snijdt de x-as bij x ≈ −1,4 en x ≈ 1,4, en de y-as bij y = −2\./,
  );
  assert.match(
    desc({ xr: [-2, 2], yr: [-2, 2], curves: [{ abc: [-1, 6, -5] }] }),
    /De grafiek is een bergparabool\. Hij snijdt de x-as bij x = 1\.$/,
  );
  assert.match(desc({ xr: [-3, 3], yr: [-3, 6], curves: [{ abc: [1, 0, 1] }] }), /de x-as niet/);
  // Met een andere schaal en andere letters.
  assert.match(
    desc({ xr: [0, 6], yr: [0, 8], ys: 5, xn: 't', yn: 'h', curves: [{ abc: [-5, 20, 0] }] }),
    /bergparabool met de top in \(2, 20\)\. Hij snijdt de t-as bij t = 0 en t = 4, en de h-as bij h = 0\./,
  );
  // Een schets noemt geen getallen.
  const sketch = (abc) =>
    desc({ xr: [-4, 4], yr: [-4, 4], sketch: true, curves: [{ abc }], label: 'Schets' });
  assert.equal(
    sketch([1, -2, -3]),
    'Schets. De grafiek is een dalparabool. De top ligt rechts van de y-as en onder de x-as. Hij snijdt de x-as twee keer en de y-as onder O.',
  );
  assert.equal(
    sketch([-1, -4, -4]),
    'Schets. De grafiek is een bergparabool. De top ligt links van de y-as en op de x-as. Hij raakt de x-as in de top. Hij snijdt de y-as onder O.',
  );
});

test('een vrije kromme staat in de grafiek en in de beschrijving (#104)', () => {
  const label = (o) => graph(o).match(/aria-label="([^"]*)"/)[1];
  // De punten van het pad in hokjes, per stuk. Het rooster begint bij 30 en 20 pixels, met u = 26.
  const paden = (o) =>
    graph(o)
      .match(/<path class="l1" d="([^"]*)"/)[1]
      .split('M')
      .slice(1)
      .map((s) =>
        s.split('L').map((p) => {
          const [x, y] = p.split(' ').map(Number);
          return [o.xr[0] + (x - 30) / 26, o.yr[1] - (y - 20) / 26];
        }),
      );
  const golf = {
    xr: [0, 12],
    yr: [2, 9],
    ys: 10,
    xn: 't',
    yn: 'h',
    curves: [{ f: (t) => 60 + 20 * Math.sin((Math.PI * (t - 1)) / 4) }],
  };
  const fig = graph(golf);
  assert.equal(graph(golf), fig, 'twee keer dezelfde tekst');
  assert.doesNotMatch(fig, / id="|NaN|Infinity|undefined/);
  assert.equal(paden(golf).length, 1);
  for (const [x, y] of paden(golf)[0])
    assert.ok(Math.abs(golf.curves[0].f(x) / 10 - y) < 0.01, `(${x}, ${y})`);
  // De verticale as begint niet bij 0: een scheurlijn, en geen scheurlijn als hij wel bij 0 begint.
  assert.match(label(golf), /h-as van 20 tot 90, met een scheurlijn/);
  assert.match(fig, /l-5 -2l10 -6l-10 -6/);
  assert.doesNotMatch(graph({ ...golf, yr: [0, 9] }), /l-5 -2l10 -6l-10 -6/);
  assert.match(
    label(golf),
    /De grafiek is een vloeiende kromme die op en neer gaat\. Hoogste punten: \(3, 80\); \(11, 80\)\. Laagste punt: \(7, 40\)\. Links begint hij bij t = 0 en h ≈ 45,9, en rechts/,
  );
  // Bij aflezen staan er geen punten in, en ook niet dat het verband periodiek is.
  const stil = label({ ...golf, coords: false });
  assert.match(stil, /op en neer gaat\.$/);
  assert.doesNotMatch(stil, /40|80|periodiek|punt/);
  // Een hyperbool stopt bij de rand van het rooster, ook waar hij niet bestaat.
  const hyp = { xr: [0, 12], yr: [0, 8], curves: [{ f: (x) => 12 / x, name: 'k' }] };
  for (const [x, y] of paden(hyp)[0]) assert.ok(y <= 9.05 && Math.abs(x * y - 12) < 0.3);
  assert.ok(paden(hyp)[0][0][1] > 8.9, 'loopt door tot buiten het rooster');
  assertDescribed(graph(hyp), 'hyperbool');
  assert.match(
    label(hyp),
    /De grafiek van k is een vloeiende kromme die steeds langzamer daalt\. Hij gaat door de roosterpunten \(2, 6\), \(3, 4\), \(4, 3\), \(6, 2\) en \(12, 1\)\./,
  );
  // Twee takken worden niet met elkaar verbonden.
  const takken = { xr: [-4, 4], yr: [-4, 4], curves: [{ f: (x) => 2 / x }] };
  assert.equal(paden(takken).length, 2);
  assert.match(label(takken), /in 2 losse delen die daalt\./);
  // Schetsen noemen geen getallen en verschillen van elkaar.
  const schets = (f) =>
    label({ xr: [-4, 4], yr: [-4, 4], sketch: true, label: 'Schets', curves: [{ f }] });
  assert.equal(
    schets((x) => x ** 3 / 2),
    'Schets. De grafiek is een vloeiende kromme die stijgt. Hij gaat door O.',
  );
  assert.equal(
    schets((x) => 1 - x ** 3),
    'Schets. De grafiek is een vloeiende kromme die daalt. Hij snijdt de y-as boven O. Hij snijdt de x-as één keer.',
  );
  // Ook een snijpunt vlak bij de y-as telt mee.
  assert.equal(
    schets((x) => x - 0.08),
    'Schets. De grafiek is een vloeiende kromme die stijgt. Hij snijdt de y-as onder O. Hij snijdt de x-as één keer.',
  );
  // Raken is geen snijden, ook als het raakpunt tussen twee meetpunten ligt.
  for (const top of [2, 2.02])
    assert.match(
      schets((x) => (x - top) ** 2 / 2),
      /Hij snijdt de y-as boven O\. Hij raakt de x-as één keer\.$/,
    );
  assert.match(
    schets((x) => x ** 2 / 2),
    /Hij raakt de x-as in O\.$/,
  );
  assert.match(
    schets((x) => (x ** 3 - 4 * x) / 2),
    /Hij gaat door O\. Hij snijdt de x-as ook twee keer ergens anders\.$/,
  );
  assert.match(
    schets((x) => x ** 2 - 1),
    /Hij snijdt de x-as twee keer\.$/,
  );
  assert.equal(
    schets((x) => (x > 0 ? 2 / x : NaN)),
    'Schets. De grafiek is een vloeiende kromme die steeds langzamer daalt. Hij snijdt de assen niet.',
  );
  assert.equal(
    label({ ...hyp, sketch: true, label: 'Schets', curves: [{ f: Math.sqrt, zeg: 'Eigen zin.' }] }),
    'Schets. Eigen zin.',
  );
});

test('een diagram tekent de getallen en noemt ze in de beschrijving', () => {
  const desc = (fig) => fig.match(/aria-label="([^"]*)"/)[1];
  const heights = (fig) =>
    [...fig.matchAll(/<rect class="st c\d"[^>]*height="([\d.]+)"/g)].map((m) => +m[1]);
  const staaf = {
    kind: 'staaf',
    title: 'Neerslag per maand',
    cats: ['jan', 'feb', 'mrt'],
    series: [{ name: 'neerslag', values: [60, 30, 45] }],
    yn: 'neerslag',
    unit: 'mm',
    xn: 'maand',
    vals: true,
  };
  const figs = [
    chart(staaf),
    chart({ ...staaf, yr: [20, 70], ys: 10, brk: true }),
    chart({
      kind: 'stapel',
      cats: ['klas 1', 'klas 2'],
      series: [
        { name: 'fiets', values: [18, 15] },
        { name: 'bus', values: [6, 9] },
      ],
      vals: true,
    }),
    chart({
      kind: 'cirkel',
      title: 'Sport',
      cats: ['voetbal', 'hockey', 'tennis'],
      series: [{ values: [30, 15, 5] }],
      pct: true,
    }),
    chart({
      kind: 'lijn',
      cats: ['2000', '2010', '2015'],
      at: [2000, 2010, 2015],
      series: [
        { name: 'mannen', values: [4, 5, 5.5] },
        { name: 'vrouwen', values: [4.5, 5, 6], c: 3 },
      ],
      vals: true,
    }),
  ];
  for (const fig of figs) {
    assertDescribed(fig, 'diagram');
    assert.doesNotMatch(fig, / id="/);
  }
  assert.equal(chart(staaf), figs[0], 'twee keer dezelfde tekst');
  // Een staaf is even hoog als zijn getal, en de as loopt standaard van 0 tot een mooi getal.
  const h = heights(figs[0]);
  assert.ok(near(h[0] / h[1], 2, 0.02) && near(h[2] / h[1], 1.5, 0.02), String(h));
  assert.equal(
    desc(figs[0]),
    'Staafdiagram: Neerslag per maand. Langs de horizontale as: maand. Langs de verticale as: neerslag (mm). De verticale as loopt van 0 tot 60, in stappen van 10. De staven: jan 60 mm, feb 30 mm en mrt 45 mm.',
  );
  // Een onderbroken as begint bij 0 en springt dan naar 20.
  assert.match(figs[1], /l5 3l-10 6l10 6l-5 2/);
  assert.match(desc(figs[1]), /begint bij 0, is onderbroken en loopt verder van 20 tot 70/);
  const hb = heights(figs[1]);
  assert.ok(hb[0] > hb[2] && hb[2] > hb[1], String(hb));
  assert.doesNotMatch(chart({ ...staaf, yr: [20, 70] }), /l5 3l-10 6/);
  // Gestapeld: per klas de reeksen van onder naar boven, en een legenda met de namen.
  assert.match(
    desc(figs[2]),
    /van onder naar boven uit fiets en bus\. Klas 1: fiets 18 en bus 6\. Klas 2: fiets 15 en bus 9\./,
  );
  assert.equal(heights(figs[2]).length, 2 * 2 + 2);
  // Een cirkeldiagram met procenten, met de klok mee vanaf boven.
  assert.match(desc(figs[3]), /vanaf boven: voetbal 60%, hockey 30% en tennis 10%\.$/);
  assert.equal(figs[3].match(/<path class="sec c\d"/g).length, 3);
  assert.match(
    chart({ kind: 'cirkel', cats: ['alles'], series: [{ values: [7] }] }),
    /<circle class="sec c1"/,
  );
  // Een lijn per reeks met een eigen vorm van de punten, op afstand naar de jaartallen.
  assert.match(desc(figs[4]), /De lijn van mannen, met rondjes: 2000 4, 2010 5 en 2015 5,5\./);
  assert.match(desc(figs[4]), /De lijn van vrouwen, met vierkantjes/);
  const xs = [...figs[4].matchAll(/<circle class="mk c1" cx="([\d.]+)"/g)].map((m) => +m[1]);
  assert.ok(near((xs[1] - xs[0]) / (xs[2] - xs[1]), 2, 0.02), String(xs));
  assert.match(figs[4], /<rect class="mk c3"/);
});

test('een misleidend diagram: twee assen, brede staven en jaren op gelijke afstand', () => {
  const desc = (fig) => fig.match(/aria-label="([^"]*)"/)[1];
  // Twee verticale assen: elke lijn gebruikt de schaal van zijn eigen as.
  const two = chart({
    kind: 'lijn',
    cats: ['2020', '2021', '2022'],
    series: [
      { name: 'appels', values: [10, 20, 40] },
      { name: 'peren', values: [100, 150, 120], ax: 2 },
    ],
    yr: [0, 40],
    yn: 'appels',
    y2: { yr: [0, 200], yn: 'peren' },
    vals: true,
  });
  assertDescribed(two, 'twee assen');
  assert.match(
    desc(two),
    /Langs de verticale as links: appels\. Langs de verticale as rechts: peren\./,
  );
  assert.match(desc(two), /De verticale as rechts loopt van 0 tot 200, in stappen van 50\./);
  assert.match(desc(two), /De lijn van peren \(as rechts\), met vierkantjes: 2020 100/);
  const ya = [...two.matchAll(/<circle class="mk c1" cx="[\d.]+" cy="([\d.]+)"/g)].map(
    (m) => +m[1],
  );
  const yp = [...two.matchAll(/<rect class="mk c2" x="[\d.]+" y="([\d.]+)"/g)].map(
    (m) => +m[1] + 3.5,
  );
  assert.ok(near(ya[1], yp[0], 0.2), 'appels 20 van 40 en peren 100 van 200 staan even hoog');
  // Met grow is een staaf die twee keer zo hoog is ook twee keer zo breed.
  const wide = chart({
    kind: 'staaf',
    cats: ['2023', '2024'],
    series: [{ name: 'ijs', values: [20, 40] }],
    grow: true,
  });
  const ws = [...wide.matchAll(/<rect class="st c1"[^>]*width="([\d.]+)"/g)].map((m) => +m[1]);
  assert.ok(near(ws[1] / ws[0], 2, 0.02), String(ws));
  assert.match(desc(wide), /De staven zijn niet even breed/);
  // Jaren met verschillende stappen op gelijke afstand: dat staat in de beschrijving.
  const line = {
    kind: 'lijn',
    cats: ['2000', '2010', '2011'],
    series: [{ name: 'leden', values: [5, 9, 10] }],
  };
  assert.match(desc(chart(line)), /De punten staan op gelijke afstand van elkaar\./);
  assert.doesNotMatch(desc(chart({ ...line, at: [2000, 2010, 2011] })), /gelijke afstand/);
  assert.doesNotMatch(desc(chart({ ...line, cats: ['2000', '2001', '2002'] })), /gelijke afstand/);
});

test('een schets kan een keuze zijn bij meerkeuze', () => {
  const sketch = (abc) =>
    graph({ xr: [-4, 4], yr: [-4, 4], u: 16, sketch: true, curves: [{ abc }] });
  const q = { q: '', mc: MC([sketch([1, 0, -2]), sketch([-1, 0, 2]), sketch([1, 2, 0])], 0) };
  assert.equal(new Set(q.mc.opts).size, 3);
  for (const o of q.mc.opts) assertDescribed(o, 'schets');
  const kept = JSON.parse(JSON.stringify(q));
  assert.deepEqual(kept, q);
  assert.ok(checkAnswer(kept, [String(q.mc.a)]).ok);
});

test('flipTrap herkent een omgedraaide verhouding, ook afgerond', () => {
  // x = 7·3/4 = 5,25; omgedraaid 4·3/7 ≈ 1,714.
  const fields = [{ a: 5.25, round: 1 }, { a: 6 }];
  const trap = flipTrap(fields, { 0: (4 * 3) / 7, 1: 6 });
  assert.equal(trap.id, 'verhouding-omgedraaid');
  assert.ok(trap.f([1.7, 0]), 'afgerond');
  assert.ok(trap.f([12 / 7, 0]), 'als breuk');
  assert.ok(!trap.f([1.9, 0]));
  assert.ok(!trap.f([5.3, 0]), 'het goede antwoord');
  // Is het omgedraaide getal gelijk aan het goede, dan geldt de valkuil niet.
  assert.ok(!trap.f([0, 6]));
});

test('elke soort vraag met een verhoudingstabel kent de omgedraaide verhouding', () => {
  const skills = TOPICS.flatMap((t) => t.skills);
  for (const id of [43, 44, 45, 46, 50, 52, 56]) {
    const skill = skills.find((k) => k.id === id);
    for (let seed = 0; seed < 20; seed++) {
      const ids = (makeQuestion(skill, seed).traps ?? []).map((t) => t.id);
      assert.ok(ids.includes('verhouding-omgedraaid'), `${id} met seed ${seed}`);
    }
  }
});

test('meerkeuze geeft bij een foute keuze gerichte feedback', () => {
  const skills = TOPICS.flatMap((t) => t.skills);
  const wrongPicks = (id, seed) => {
    const q = makeQuestion(
      skills.find((k) => k.id === id),
      seed,
    );
    return q.mc.opts.map((o, i) => [o, findTrap(q, [String(i)])?.id ?? null, i === q.mc.a]);
  };
  for (let seed = 0; seed < 30; seed++) {
    for (const [, trap, right] of wrongPicks(48, seed))
      assert.equal(trap, right ? null : 'hoeken-verkeerd-gekoppeld');
    for (const [, trap, right] of wrongPicks(49, seed))
      assert.equal(trap, right ? null : 'zijden-verkeerd-gekoppeld');
    const picks = wrongPicks(53, seed);
    const good = picks.find(([, , right]) => right)[0];
    for (const [o, trap, right] of picks) {
      if (right) assert.equal(trap, null);
      else if (o === 'Overstaande hoeken' || good === 'Overstaande hoeken')
        assert.equal(trap, 'overstaand-verwisseld');
      else assert.equal(trap, 'f-en-z-verwisseld');
    }
  }
});

test('een vraag met afronden heeft valkuilen voor te veel decimalen en verkeerd afronden', () => {
  const skill = TOPICS.flatMap((t) => t.skills).find((s) => s.id === 41);
  const q = makeQuestion(skill, 0);
  const trap = (vals) => findTrap(q, vals)?.id ?? null;
  assert.equal(trap(['3,75']), 'te-veel-decimalen');
  assert.equal(trap(['3,7']), 'verkeerd-afgerond');
  assert.equal(trap(['3,9']), null);
  assert.equal(
    findTrap(q, ['3,7']).m,
    'Bijna, maar je hebt verkeerd afgerond. Is het eerste cijfer dat wegvalt 5 of meer, rond dan naar boven af.',
  );
  assert.equal(findTrap(q, ['3,75']).m, 'Bijna: rond je antwoord nog af op 1 decimaal.');

  const [teVeel, verkeerd] = roundTraps([{ a: 8.1818, round: 1 }]);
  const cases = [
    // Juist, maar niet ver genoeg afgerond.
    ['8,18', 'te-veel'],
    ['8,182', 'te-veel'],
    ['8,1818', 'te-veel'],
    // Te veel decimalen, maar ook fout: geen van beide.
    ['8,24', null],
    // Afgekapt of de verkeerde kant op.
    ['8,1', 'verkeerd'],
    ['8,3', null],
    ['8,2', null],
  ];
  for (const [input, want] of cases) {
    const v = [parseNum(input)];
    const got = teVeel.f(v) ? 'te-veel' : verkeerd.f(v) ? 'verkeerd' : null;
    assert.equal(got, want, input);
  }
  // Een breuk die precies het antwoord is, is niet afgerond.
  assert.ok(roundTraps([{ a: 2 / 3, round: 2 }])[0].f([2 / 3]));
  // Een vraag zonder afronden krijgt deze valkuilen niet.
  assert.deepEqual(roundTraps([{ a: 3 }]), []);
});

test('een veld met een vorm keurt alleen de goede vorm van een breuk goed (#244)', () => {
  const veld = (a, vorm) => ({ pre: '', a, vorm });
  const goed = (a, vorm, raw) => checkField(veld(a, vorm), raw);
  // vereenvoudigd: een onechte breuk en een gemengd getal zijn allebei goed.
  for (const raw of ['7/2', '3 1/2', ' 3  1/2 ']) assert.ok(goed(3.5, 'vereenvoudigd', raw), raw);
  for (const raw of ['14/4', '1 5/2', '2 3/2', '2 2/4', '3,5', '3.5', '0 7/2'])
    assert.ok(!goed(3.5, 'vereenvoudigd', raw), raw);
  // Een heel getal staat zonder breuk.
  assert.ok(goed(4, 'vereenvoudigd', '4'));
  for (const raw of ['4/1', '8/2', '3 2/2', '4,0']) assert.ok(!goed(4, 'vereenvoudigd', raw), raw);
  // Een echte breuk kan niet anders.
  assert.ok(goed(0.75, 'gemengd', '3/4') && goed(0.75, 'onecht', '3/4'));
  assert.ok(!goed(0.75, 'gemengd', '6/8') && !goed(0.75, 'gemengd', '0 3/4'));
  // gemengd: helen eruit halen. onecht: helen binnen de breuk brengen.
  assert.ok(goed(3.5, 'gemengd', '3 1/2') && !goed(3.5, 'gemengd', '7/2'));
  assert.ok(goed(3.5, 'onecht', '7/2') && !goed(3.5, 'onecht', '3 1/2'));
  // Negatief werkt zoals in parseNum, met elk minteken.
  assert.ok(goed(-0.75, 'vereenvoudigd', '-3/4') && goed(-0.75, 'vereenvoudigd', '−3/4'));
  assert.ok(goed(-1.5, 'gemengd', '-1 1/2') && !goed(-1.5, 'gemengd', '-3/2'));
  assert.ok(goed(-1.5, 'onecht', '-3/2') && !goed(-1.5, 'onecht', '-1 1/2'));
  // Een foute waarde blijft fout, ook in de goede vorm.
  assert.ok(!goed(3.5, 'vereenvoudigd', '5/2'));
  // Zonder vorm (#41) mag een kommagetal, maar een breuk moet vereenvoudigd zijn.
  for (const raw of ['3,5', '7/2', '3 1/2', '-7/2'])
    assert.ok(checkField({ a: raw[0] === '-' ? -3.5 : 3.5 }, raw), raw);
  for (const raw of ['14/4', '2 6/4', '2 3/2', '0 7/2'])
    assert.ok(!checkField({ a: 3.5 }, raw), raw);
  for (const raw of ['4', '4,0']) assert.ok(checkField({ a: 4 }, raw), raw);
  for (const raw of ['8/2', '4/1']) assert.ok(!checkField({ a: 4 }, raw), raw);

  // Elke vormfout heeft een eigen valkuil. Een kommagetal is fout, want de vraag vraagt om een breuk.
  const cases = [
    ['vereenvoudigd', 3.5, '14/4', 'breuk-niet-vereenvoudigd'],
    ['vereenvoudigd', 3.5, '2 6/4', 'breuk-niet-vereenvoudigd'],
    ['vereenvoudigd', 4, '8/2', 'heel-getal-als-breuk'],
    ['vereenvoudigd', 4, '4/1', 'heel-getal-als-breuk'],
    ['vereenvoudigd', 3.5, '2 3/2', 'gemengd-getal-te-grote-breuk'],
    ['vereenvoudigd', 3.5, '3,5', 'kommagetal-bij-breuk'],
    ['vereenvoudigd', 0.5, '0 1/2', 'nul-helen'],
    ['gemengd', 3.5, '7/2', 'helen-niet-eruit'],
    ['gemengd', -3.5, '-7/2', 'helen-niet-eruit'],
    ['gemengd', 3.5, '2 3/2', 'gemengd-getal-te-grote-breuk'],
    ['onecht', 3.5, '3 1/2', 'helen-niet-binnen-de-breuk'],
    ['onecht', 3.5, '2 3/2', 'helen-niet-binnen-de-breuk'],
  ];
  for (const [vorm, a, raw, id] of cases) {
    const f = veld(a, vorm),
      q = { fields: [f], traps: vormTraps([f]) };
    assert.equal(vormFout(vorm, raw), id, raw);
    assert.equal(findTrap(q, [raw])?.id, id, raw);
    // De melding verklapt het antwoord niet.
    assert.ok(!/\d/.test(findTrap(q, [raw]).m.replace(/\b[01]\b/g, '')), findTrap(q, [raw]).m);
  }
  // Het goede antwoord en een foute waarde vallen in geen van deze valkuilen.
  const f = veld(3.5, 'gemengd'),
    q = { fields: [f], traps: vormTraps([f]) };
  for (const raw of ['3 1/2', '5/2', '2 1/2', '', 'abc'])
    assert.equal(findTrap(q, [raw]), null, raw);
  // "Je antwoord klopt" geldt pas als ook de andere velden goed zijn.
  const twee = { fields: [f, { a: 2 }], traps: vormTraps([f, { a: 2 }]) };
  assert.equal(findTrap(twee, ['7/2', '2'])?.id, 'helen-niet-eruit');
  assert.equal(findTrap(twee, ['7/2', '3']), null);
  assert.ok(!checkAnswer(twee, ['7/2', '2']).ok && checkAnswer(twee, ['3 1/2', '2']).ok);
  // In een groep hoort elk getal bij een ander antwoord. Twee keer 14/4 bij 7/2 en 5/2 is niet goed,
  // dus geen "Je antwoord klopt". In een andere volgorde of met één vormfout wel.
  const groep = [
    { ...veld(3.5, 'vereenvoudigd'), grp: 0 },
    { ...veld(2.5, 'vereenvoudigd'), grp: 0 },
  ];
  const gq = { fields: groep, traps: vormTraps(groep) };
  assert.equal(findTrap(gq, ['14/4', '14/4']), null);
  assert.equal(findTrap(gq, ['10/4', '14/4'])?.id, 'breuk-niet-vereenvoudigd');
  assert.equal(findTrap(gq, ['5/2', '14/4'])?.id, 'breuk-niet-vereenvoudigd');
  assert.equal(findTrap(gq, ['5/2', '7/2']), null);
  // Ook een breuk met een grote noemer typt de test goed in de vereiste vorm.
  for (const [a, vorm, raw] of [
    [1 / 20, 'vereenvoudigd', '1/20'],
    [1 / 14, 'gemengd', '1/14'],
    [7 / 24, 'onecht', '7/24'],
    [-31 / 24, 'gemengd', '-1 7/24'],
  ]) {
    assert.equal(typed(a, vorm), raw);
    assert.ok(goed(a, vorm, raw), raw);
  }
  // Bij een heel getal als antwoord noemt de melding over de komma geen breuk.
  assert.match(vormTraps([veld(4, 'vereenvoudigd')])[0].m, /zonder komma/);
  assert.match(vormTraps([veld(3.5, 'vereenvoudigd')])[0].m, /als breuk/);
  // Zonder vorm (#41) geeft een breuk die niet vereenvoudigd is dezelfde valkuilen, maar een
  // kommagetal is goed en valt in geen valkuil.
  for (const [a, raw, id] of [
    [3.5, '14/4', 'breuk-niet-vereenvoudigd'],
    [-3.5, '−14/4', 'breuk-niet-vereenvoudigd'],
    [3.5, '1 10/4', 'breuk-niet-vereenvoudigd'],
    [3.5, '2 3/2', 'gemengd-getal-te-grote-breuk'],
    [4, '8/2', 'heel-getal-als-breuk'],
    [4, '4/1', 'heel-getal-als-breuk'],
    [0.5, '0 1/2', 'nul-helen'],
    [3.5, '3,5', null],
    [3.5, '7/2', null],
    [3.5, '3 1/2', null],
    [3.5, '10/4', null],
  ]) {
    const vrij = { fields: [{ a }], traps: vormTraps([{ a }]) };
    assert.equal(findTrap(vrij, [raw])?.id ?? null, id, raw);
  }
  // Ook bij afronden en een schatting geeft een goede waarde in een breuk die niet vereenvoudigd is
  // de melding (uit de review van #41).
  for (const [f, raw, id] of [
    [{ a: 3.75, round: 1 }, '38/10', 'breuk-niet-vereenvoudigd'],
    [{ a: 3.75, round: 1 }, '19/5', null],
    [{ a: 1000, marge: 100 }, '2100/2', 'heel-getal-als-breuk'],
    [{ a: 1000, marge: 100 }, '1050', null],
  ]) {
    const q = { fields: [f], traps: vormTraps([f]) };
    assert.equal(findTrap(q, [raw])?.id ?? null, id, raw);
    assert.equal(checkField(f, raw), !id, raw);
  }
  // De uitslag toont het goede antwoord als breuk als je een breuk typte, ook zonder vorm.
  assert.equal(fmtAns(3.5, toonVorm({ a: 3.5 }, '14/4')), fmtAns(3.5, 'vereenvoudigd'));
  assert.equal(fmtAns(3.5, toonVorm({ a: 3.5 }, '3,6')), '3,5');
  assert.equal(fmtAns(3.5, toonVorm({ a: 3.5 })), '3,5');
  assert.equal(toonVorm({ a: 3.5, vorm: 'onecht' }, '3,5'), 'onecht');
  // Ook bij afronden: bij 38/10 en 3,75 op 1 decimaal toont de uitslag 3 4/5 en niet 3,8.
  assert.equal(toonVorm({ a: 3.75, round: 1 }, '38/10'), 'vereenvoudigd');
  assert.notEqual(fmtAns(3.8, 'vereenvoudigd'), '3,8');
  // Een foute waarde in een breuk toont het antwoord zoals altijd, niet als ≈ 1 41/100 (review van #41).
  assert.equal(toonVorm({ a: Math.SQRT2, round: 2 }, '3/2'), undefined);
  assert.equal(toonVorm({ a: 2 / 3, round: 2 }, '2/3'), undefined);
  assert.equal(toonVorm({ a: 3.5 }, '5/2'), undefined);
  // Een keuzelijst, een berekening en een uitdrukking hebben geen vorm.
  assert.deepEqual(vormTraps([{ a: 'A', sel: ['A', 'B'] }]), []);
  // Een tekenvraag en meerkeuze krijgen geen valkuilen voor de vorm (makeQuestion).
  for (const skill of TOPICS.flatMap((s) => s.skills).filter((k) => k.gen)) {
    const q = makeQuestion(skill, 1);
    if (q.mc || isDrawing(q))
      assert.ok(!(q.traps ?? []).some((t) => t.id === 'breuk-niet-vereenvoudigd'), skill.name);
  }
  // Een bewaarde proeftoets (JSON) kijkt de vorm nog na.
  assert.ok(!checkAnswer(JSON.parse(JSON.stringify(q)), ['7/2']).ok);
});

// Uit de review van #244: wie bij twee breuken alleen de tellers vergelijkt, valt in de valkuil
// alleen-tellers-vergeleken. Het goede teken valt nooit in een valkuil.
test('Welke breuk is groter herkent wie alleen de tellers vergelijkt (#244)', () => {
  const topic = TOPICS.find((t) => t.slug === 'breuken'),
    skill = topic.skills.find((k) => k.id === 194);
  const teken = (x, y) => (x < y ? '<' : x > y ? '>' : '=');
  const breuk = (s) => s.match(/^\{(\d+)\/(\d+)\}$/);
  let gevallen = 0;
  eachQuestion(topic, skill, (q) => {
    const f = q.fields[0];
    assert.equal(findTrap(q, [f.a]), null, q.q);
    const [l, r] = [breuk(f.pre), breuk(f.post)];
    if (!l || !r || l[2] === r[2] || l[1] === r[1]) return;
    const viaTeller = teken(+l[1], +r[1]);
    if (viaTeller === f.a) return;
    const trap = findTrap(q, [viaTeller]);
    assert.equal(trap?.id, 'alleen-tellers-vergeleken', q.q);
    assert.match(trap.m, /tellers/);
    gevallen++;
  });
  assert.ok(gevallen > 20, `genoeg vragen waar je alleen de tellers kunt vergelijken: ${gevallen}`);
});

// Elke valkuil van Negatieve getallen kan afgaan: bij een of meer vragen is er een fout antwoord
// in één veld dat erin valt, terwijl de andere velden goed zijn. Dat het goede antwoord nooit in
// een valkuil valt, kijkt assertSound al na (#244).
test('elke valkuil van Negatieve getallen kan afgaan (#244)', () => {
  const VERWACHT = {
    201: ['minteken-vergeten', 'breuk-de-verkeerde-kant-op', 'verkeerde-kant-op-geteld'],
    202: ['zonder-minteken-vergeleken', 'kleiner-en-groter-verwisseld', 'van-groot-naar-klein'],
    203: [
      'verkeerde-kant-op',
      'minteken-vergeten',
      'verschil-zonder-minteken',
      'verschil-negatief',
    ],
    204: [
      'plus-min-als-plus',
      'min-min-als-min',
      'negatief-min-getal-als-verschil',
      'pijl-verkeerde-kant',
      'minteken-vergeten',
    ],
    205: [
      'haakjes-genegeerd',
      'plus-min-als-plus',
      'min-min-als-min',
      'negatief-min-getal-als-verschil',
      'pijl-verkeerde-kant',
      'minteken-vergeten',
    ],
  };
  // Gehele getallen en breuken met noemer 12, als tekst zoals een leerling ze typt.
  const getallen = [
    ...Array.from({ length: 161 }, (_, i) => String(i - 80)),
    ...Array.from({ length: 289 }, (_, i) => i - 144)
      .filter((k) => k % 12)
      .map((k) => `${k < 0 ? '-' : ''}${Math.abs(k)}/12`),
  ];
  const skills = TOPICS.flatMap((t) => t.skills);
  for (const [id, ids] of Object.entries(VERWACHT)) {
    const skill = skills.find((k) => k.id === +id),
      af = new Set();
    for (let seed = 1; seed <= 150; seed++) {
      const q = makeQuestion(skill, seed * 7919);
      if (q.mc) {
        q.mc.opts.forEach((_, i) => af.add(findTrap(q, [String(i)])?.id));
        continue;
      }
      const goed = q.fields.map((f) => (f.sel ? f.a : typed(f.a, f.vorm)));
      q.fields.forEach((f, i) => {
        for (const x of f.sel || getallen) {
          const vals = [...goed];
          vals[i] = x;
          if (!checkAnswer(q, vals).ok) af.add(findTrap(q, vals)?.id);
        }
      });
    }
    for (const t of ids) assert.ok(af.has(t), `vraagsoort ${id}: de valkuil ${t} gaat nooit af`);
  }
});

// Bij 201 met hele getallen telt de uitwerking vanaf een getal onder de lijn. Dat getal moet echt
// in de figuur staan, en de valkuil verkeerde-kant-op-geteld moet de streepjes vanaf dat getal de
// verkeerde kant op tellen (#244).
test('201 telt vanaf een getal dat onder de lijn staat (#244)', () => {
  const skill = TOPICS.flatMap((t) => t.skills).find((k) => k.id === 201);
  let geteld = 0,
    fout = 0;
  for (let seed = 1; seed <= 3000; seed++) {
    const q = makeQuestion(skill, seed),
      labels = [...q.fig.matchAll(/<text class="tn"[^>]*>([^<]+)<\/text>/g)].map(
        (m) => +m[1].replace('−', '-'),
      );
    // Alleen de lijn met hele getallen; bij breuken staat de stap in de eerste zin.
    if (q.steps[0] !== 'Van streepje naar streepje is 1.') continue;
    q.steps.forEach((s) => {
      // Bij aflezen 'A staat 2 streepjes links van -10, dus bij -12.', bij kiezen '-12 staat 2
      // streepjes links van -10.'
      const m = s.match(
        /^(\S+) staat (\d+) streepjes? (links|rechts) van (-?\d+)(?:, dus bij (-?\d+))?\.$/,
      );
      if (!m) return;
      const [, naam, k, kant, L, n = naam] = m;
      assert.ok(labels.includes(+L), `seed ${seed}: ${L} staat niet onder de lijn (${labels})`);
      assert.equal(+n, +L + (kant === 'links' ? -k : +k), s);
      geteld++;
      // De fout: dezelfde streepjes de andere kant op. Bij 0 is dat het getal zonder minteken, en
      // dat vangt een andere valkuil.
      if (q.fields[0].sel || +n >= 0 || +L === 0) return;
      const i = ['A', 'B'].indexOf(naam),
        vals = q.fields.map((f) => String(f.a));
      vals[i] = String(2 * +L - +n);
      assert.equal(findTrap(q, vals)?.id, 'verkeerde-kant-op-geteld', `seed ${seed}: ${s}`);
      fout++;
    });
  }
  assert.ok(geteld > 500 && fout > 100, `genoeg uitwerkingen: ${geteld}, ${fout}`);
});

// Elke valkuil van Vermenigvuldigen en delen met negatieve getallen kan afgaan, net als hierboven.
// Dat het goede antwoord nooit in een valkuil valt, kijkt assertSound na (#244).
test('elke valkuil van Vermenigvuldigen en delen met negatieve getallen kan afgaan (#244)', () => {
  const VERWACHT = {
    206: [
      'product-met-nul',
      'min-keer-min-is-min',
      'minteken-vergeten',
      'mintekens-verkeerd-geteld',
    ],
    207: ['mintekens-verkeerd-geteld', 'nul-vergeten'],
    208: ['nul-gedeeld-door-getal', 'min-gedeeld-door-min-is-min', 'minteken-vergeten'],
    209: [
      'haakjes-genegeerd',
      'zonder-voorrang',
      'min-keer-min-is-min',
      'min-gedeeld-door-min-is-min',
      'min-min-als-min',
      'keerregel-bij-aftrekken',
      'negatief-min-getal-als-verschil',
      'minteken-vergeten',
    ],
    210: ['teken-omgedraaid', 'verkeerd-teruggerekend'],
  };
  const getallen = Array.from({ length: 401 }, (_, i) => String(i - 200));
  const skills = TOPICS.flatMap((t) => t.skills);
  for (const [id, ids] of Object.entries(VERWACHT)) {
    const skill = skills.find((k) => k.id === +id),
      af = new Set();
    for (let seed = 1; seed <= 200; seed++) {
      const q = makeQuestion(skill, seed * 7919);
      const goed = q.fields.map((f) => (f.sel ? f.a : typed(f.a, f.vorm)));
      q.fields.forEach((f, i) => {
        for (const x of f.sel || getallen) {
          const vals = [...goed];
          vals[i] = x;
          if (!checkAnswer(q, vals).ok) af.add(findTrap(q, vals)?.id);
        }
      });
    }
    for (const t of ids) assert.ok(af.has(t), `vraagsoort ${id}: de valkuil ${t} gaat nooit af`);
  }
});

test('fillState zegt of een vraag leeg, half of helemaal is ingevuld', () => {
  const skills = TOPICS.flatMap((t) => t.skills);
  const make = (test) =>
    makeQuestion(
      skills.find((k) => test(makeQuestion(k, 1))),
      1,
    );
  const twee = make((q) => q.fields?.length === 2 && !q.fields.some((f) => f.sel) && !q.line);
  const teken = make((q) => q.fields?.some((f) => f.sel));
  const lijn = make((q) => q.line);
  const mc = make((q) => q.mc);
  const vol = (q) => q.fields.map((f) => (f.sel ? f.sel[0] : '1'));
  const cases = [
    // Een getal met een leeg veld.
    [twee, ['3', ''], 'half'],
    [twee, ['', '3'], 'half'],
    [twee, vol(twee), 'ingevuld'],
    // Alleen spaties is leeg.
    [twee, ['  ', ' '], 'leeg'],
    [twee, [], 'leeg'],
    // Alleen een gekozen teken bij een ongelijkheid.
    [teken, teken.fields.map((f) => (f.sel ? f.sel[0] : '')), 'half'],
    [teken, vol(teken), 'ingevuld'],
    // Eén getekend punt.
    [lijn, ['1', '2', '', ''], 'half'],
    [lijn, ['1', '2', '3', '4'], 'ingevuld'],
    [mc, [''], 'leeg'],
    [mc, ['0'], 'ingevuld'],
  ];
  for (const [q, vals, want] of cases) assert.equal(fillState(q, vals), want, JSON.stringify(vals));
  // Een tekening met een ? is nog niet af, ook als de velden erachter zijn ingevuld.
  const tekening = { fields: [{ teken: true }, {}] };
  assert.equal(fillState(tekening, ['0,1 2,3;?', '4']), 'half');
  assert.equal(fillState(tekening, ['0,1 2,3;0,2 1,3', '4']), 'ingevuld');
});

test('T zet wiskunde goed om', () => {
  assert.match(T('y = ax + b'), /<span class="v">ax<\/span>/);
  // Een naam van vijf letters, zoals bij prisma DEFGH, is net zo cursief als ABCD.
  assert.equal(T('DEFGH'), '<span class="v">DEFGH</span>');
  assert.equal(T('TABCDE'), '<span class="v">TABCDE</span>');
  assert.match(T('x - 3'), /−/);
  assert.match(T('de x-as'), /-as/);
  assert.match(T('{3/4}'), /class="f"/);
  assert.match(T('2*3'), /·/);
  assert.equal(T('F-hoeken'), 'F-hoeken');
  assert.equal(T('x_top'), '<span class="v">x</span><sub>top</sub>');
  assert.equal(T('y_top'), '<span class="v">y</span><sub>top</sub>');
  const neg = (x) => `<span class="negatief"><span class="nmin">−</span>${x}</span>`;
  assert.equal(
    T('x = -2 ∨ x = 9'),
    `<span class="v">x</span> = ${neg(2)} ∨ <span class="v">x</span> = 9`,
  );
});

test('T zet een negatieve min korter dan een aftrekmin', () => {
  // De negatieve min: hetzelfde teken (U+2212), zodat een schermlezer "min" zegt, maar met een
  // klasse die hem korter maakt. Met het getal erachter in .negatief, zodat de regel niet afbreekt.
  const neg = (x) => `<span class="negatief"><span class="nmin">−</span>${x}</span>`;
  const v = (x) => `<span class="v">${x}</span>`;
  assert.equal(T('5 - 3 * -2'), `5 − 3 · ${neg(2)}`);
  assert.equal(T('8 - -3'), `8 − ${neg(3)}`);
  assert.equal(T('-4 * 6'), `${neg(4)} · 6`);
  assert.equal(T('12 : -4'), `12 : ${neg(4)}`);
  assert.equal(T('8*-4'), `8·${neg(4)}`);
  assert.equal(T('(-3)^2'), `(${neg(3)})<sup>2</sup>`);
  assert.equal(T('-x^2'), `${neg(v('x'))}<sup>2</sup>`);
  assert.equal(T('y = -2x + 1'), `${v('y')} = ${neg(2)}${v('x')} + 1`);
  assert.equal(T('f(-1,5)'), `${v('f')}(${neg('1,5')})`);
  // Een negatieve breuk en een negatief gemengd getal: de min staat voor de breuk.
  assert.match(
    T('-{3/4}'),
    /^<span class="negatief"><span class="nmin">−<\/span><span class="f">.*<\/span><\/span>$/,
  );
  // fr geeft een negatieve breuk met de min vóór de breuk (#256). Met {-a/b} kun je de min met
  // opzet in de teller zetten, zoals in de uitleg van Negatieve breuken.
  assert.equal(fr(Q(-3, 4)), '-{3/4}');
  assert.equal(fr(Q(-7, 3)), '{-2 1/3}');
  assert.equal(fr(Q(3, 4)), '{3/4}');
  assert.match(T('{-3/4}'), /^<span class="f"><span><span class="negatief">/);
  assert.equal(
    T('{-2 1/3}'),
    `<span class="negatief"><span class="nmin">−</span>2<span class="f"><span>1</span><span>3</span></span></span>`,
  );
  // Een aftrekmin heeft spaties eromheen, of staat tussen twee getallen of letters.
  assert.equal(T('x - 3'), `${v('x')} − 3`);
  assert.equal(T('7-2'), '7−2');
  assert.equal(T('a - b'), `${v('a')} − ${v('b')}`);
  assert.equal(T('5 -'), '5 −');
  // Een koppelteken tussen woorden blijft staan.
  assert.equal(T('de x-as'), `de ${v('x')}-as`);
  assert.equal(T('F-hoeken'), 'F-hoeken');
  // De tekst blijft voor een schermlezer en bij kopiëren gewoon "−3".
  assert.equal(T('8 - -3').replace(/<[^>]+>/g, ''), '8 − −3');
});

test('graph met coords: false noemt geen coördinaten en geen punten op een lijn', () => {
  const pts = [
    { x: 2, y: -3, label: 'P' },
    { x: 3, y: 0 },
  ];
  const lines = [{ a: 2, b: -1, name: 'k' }];
  const desc = (o) => graph({ pts, lines, ...o }).match(/aria-label="([^"]*)"/)[1];
  assert.match(desc({}), /2, −3/, 'standaard noemt hij ze wel');
  assert.match(desc({}), /roosterpunt/);
  const zonder = desc({ coords: false });
  assert.match(zonder, /Punt P is gemarkeerd\./);
  assert.match(zonder, /Gemarkeerd punt\./);
  assert.match(zonder, /Lijn k stijgt/);
  assert.doesNotMatch(zonder, /−3|\(\d|roosterpunt/);
});

test('de beschrijving van aflees-figuren verklapt het antwoord niet', () => {
  // 127 punt aflezen, 5 en 12 formule uit grafiek, 28 ongelijkheid met grafieken
  const lek = /\(−?\d|roosterpunt|y-as bij/;
  for (const id of [127, 5, 12, 28])
    for (let seed = 1; seed <= 20; seed++) {
      const skill = TOPICS.flatMap((o) => o.skills).find((k) => k.id === id),
        q = makeQuestion(skill, seed),
        label = q.fig.match(/aria-label="([^"]*)"/)[1];
      assert.doesNotMatch(label, lek, `vraagsoort ${id}, seed ${seed}: ${label}`);
    }
});

// Bij een veld met een vorm staat het goede antwoord in de uitslag als breuk, in die vorm, ook bij
// een noemer als 24 of 14. Een kommagetal zou daar fout zijn (#244).
test('de uitslag toont het antwoord bij een vorm als breuk, ook bij een grote noemer', () => {
  assert.equal(fmtAns(19 / 24, 'vereenvoudigd'), '{19/24}');
  assert.equal(fmtAns(3 / 14, 'gemengd'), '{3/14}');
  assert.equal(fmtAns(43 / 20, 'gemengd'), '{2 3/20}');
  assert.equal(fmtAns(-43 / 20, 'onecht'), '-{43/20}');
  assert.equal(fmtAns(5 / 18, 'onecht'), '{5/18}');
  // Zonder vorm blijft het zoals het was.
  assert.equal(fmtAns(19 / 24), '0,79');
  assert.equal(fmtAns(3.5), '3,5');
});

test('Kwadraten en wortels keurt een afgerond kommagetal bij een breuk af (#436)', () => {
  const skills = TOPICS.find((t) => t.slug === 'kwadraten-en-wortels').skills;
  const gezien = new Set();
  for (const skill of skills) {
    for (let seed = 1; seed <= 500; seed++) {
      const q = makeQuestion(skill, seed);
      for (const f of q.fields ?? []) {
        if (f.sel || Number.isInteger(f.a * 1000)) continue;
        const komma = f.a.toFixed(3).replace('.', ',');
        assert.ok(!checkField(f, komma), `${komma} bij ${q.q}`);
        assert.equal(findTrap({ fields: [f], traps: vormTraps([f]) }, [komma]), null, q.q);
        gezien.add(skill.id);
      }
    }
  }
  assert.deepEqual([...gezien].sort(), [391, 394, 395]);
});

// Meerkeuze mag niet te raden zijn zonder te rekenen (#173). Bij #170 was het goede antwoord altijd
// de hoogste of de laagste keuze. Dit kijkt naar de keuzes met precies één getal, zoals `32 euro`,
// en alleen als dat er drie of meer zijn, met het goede antwoord erbij.
const getalIn = (keuze) => {
  const kaal = String(keuze)
    .replace(/<svg[\s\S]*?<\/svg>/g, '')
    .replace(/<\/?su[bp][^>]*>/g, ' ')
    .replace(/<[^>]*>/g, '');
  const gevonden = kaal.match(/−?\d+(?:,\d+)?/g);
  return gevonden?.length === 1 ? gevonden[0] : null;
};
// Hoe vaak het goede antwoord opvalt: als hoogste of laagste, als enige met of zonder komma, of als
// enige met de meeste cijfers achter de komma. Elk getal is het deel van de vragen, van 0 tot 1.
function raadbaar(vragen) {
  const tel = { aantal: 0, uiterste: 0, komma: 0, decimalen: 0 };
  for (const { opts, a } of vragen) {
    const teksten = opts.map(getalIn);
    if (teksten[a] === null) continue;
    const rest = teksten.filter((t, i) => i !== a && t !== null);
    if (rest.length < 2) continue;
    const waarde = (t) => Number(t.replace('−', '-').replace(',', '.'));
    const achter = (t) => (t.split(',')[1] || '').length;
    const goed = teksten[a];
    tel.aantal++;
    if (rest.every((t) => waarde(t) < waarde(goed)) || rest.every((t) => waarde(t) > waarde(goed)))
      tel.uiterste++;
    if (rest.every((t) => t.includes(',') !== goed.includes(','))) tel.komma++;
    if (rest.every((t) => achter(t) < achter(goed))) tel.decimalen++;
  }
  const deel = (n) => (tel.aantal ? n / tel.aantal : 0);
  return {
    aantal: tel.aantal,
    uiterste: deel(tel.uiterste),
    komma: deel(tel.komma),
    decimalen: deel(tel.decimalen),
  };
}

test('de controle op raadbare meerkeuze herkent een patroon (#173)', () => {
  const vraag = (opts, a = 0) => ({ opts, a });
  assert.equal(raadbaar([vraag(['9', '3', '5'])]).uiterste, 1);
  assert.equal(raadbaar([vraag(['−9 euro', '3 euro', '5 euro'])]).uiterste, 1);
  assert.equal(raadbaar([vraag(['4', '3', '5'])]).uiterste, 0);
  assert.equal(raadbaar([vraag(['4,5', '3', '5'])]).komma, 1);
  assert.equal(raadbaar([vraag(['4', '3,5', '5,5'])]).komma, 1);
  assert.equal(raadbaar([vraag(['4,25', '3,5', '5,5'])]).decimalen, 1);
  // Twee getallen in een keuze, of te weinig keuzes met een getal: niets te zeggen.
  assert.equal(raadbaar([vraag(['2 + 3', '4', '5'])]).aantal, 0);
  assert.equal(raadbaar([vraag(['1', '2', 'geen van beide'])]).aantal, 0);
});

test('bij meerkeuze met getallen valt het goede antwoord niet op (#173)', () => {
  let gezien = 0;
  for (const topic of TOPICS)
    for (const skill of topic.skills) {
      const vragen = [];
      for (let seed = 1; seed <= ROUNDS; seed++) {
        const q = makeQuestion(skill, seed);
        // Niet elke vraag van een soort is meerkeuze. Een soort die nooit meerkeuze is, stopt snel.
        if (q.mc) vragen.push(q.mc);
        else if (seed === 50 && !vragen.length) break;
      }
      const r = raadbaar(vragen);
      if (r.aantal < 20) continue;
      gezien++;
      for (const soort of ['uiterste', 'komma', 'decimalen'])
        assert.ok(
          r[soort] < 0.95,
          `vraagsoort ${skill.id} (${topic.slug}): het goede antwoord valt op door ${soort} bij ${Math.round(r[soort] * 100)}%`,
        );
    }
  // Verandert de opmaak van de keuzes, dan mag deze test niet stil niets meer controleren.
  assert.ok(gezien >= 3, `maar ${gezien} soorten met getallen als keuze`);
});

test('een oplossing die niet mooi uitkomt, mag bij 431 als breuk of afgerond (#391)', () => {
  const f = { a: -2 / 3, round: 2, breuk: true };
  assert.ok(checkField(f, '-2/3'));
  assert.ok(checkField(f, '-0,67'));
  assert.ok(!checkField(f, '-4/6'), 'een breuk moet vereenvoudigd zijn');
  assert.ok(!checkField(f, '-0,667'), 'te veel decimalen');
  assert.ok(!checkField(f, '-3/2'));
  // Zonder breuk blijft afronden verplicht.
  assert.ok(!checkField({ a: -2 / 3, round: 2 }, '-2/3'));
  // Een kommagetal met veel decimalen krijgt nog steeds de tip om af te ronden, ook bij breuk.
  const q = { fields: [f] };
  const valkuil = (raw) => findTrap({ ...q, traps: roundTraps(q.fields) }, [raw])?.id;
  assert.equal(valkuil('-0,6666666667'), 'te-veel-decimalen');
  assert.equal(valkuil('-2/3'), undefined);
});
