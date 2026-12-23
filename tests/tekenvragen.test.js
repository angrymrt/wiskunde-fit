// De tekenvragen (#232): vouwen bij een uitslag van een kubus, het snijpunt van de boogjes met een marge, de punten
// van een kubus, en wat een tik doet. Zie src/js/tekenvragen.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer, findTrap } from '../src/js/answers.js';
import { CUBE_NETS, TURNS, notCubeNets, sameFace } from '../src/js/ruimte.js';
import {
  MARGE,
  SOORTEN,
  cGoed,
  hoek,
  snijpunt,
  tekenAf,
  tekenFig,
  tekenResultaat,
  tekenRijen,
  uitslagFout,
} from '../src/js/tekenvragen.js';
import { TOPIC, makeQuestion } from '../src/js/topics/index.js';

const { kubus, passer, uitslag } = SOORTEN;
const soort = (id) => TOPIC.tekenopdrachten.skills.find((k) => k.id === id);
// De hokjes in het rooster van 6 bij 5, met de kleinste x en y op 0.
const naarRooster = (cells) => {
  const x0 = Math.min(...cells.map((c) => c[0])),
    y0 = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - x0, y - y0]);
};

test('sameFace vindt twee hokjes die bij het vouwen op elkaar komen', () => {
  // Een rij van vijf: het vijfde hokje komt op het eerste.
  const rij = [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
    [4, 0],
    [1, 1],
  ];
  assert.deepEqual([...sameFace(rij)].sort(), [0, 4]);
  for (const net of CUBE_NETS)
    for (const t of TURNS) assert.equal(sameFace(net.map(t)), null, 'een uitslag van een kubus');
  for (const bijna of notCubeNets(CUBE_NETS[0]))
    assert.ok(sameFace(bijna), `bijna een uitslag: ${JSON.stringify(bijna)}`);
});

test('elke uitslag van een kubus is goed, in elke stand en op elke plek', () => {
  const t = { soort: 'uitslag', W: 6, H: 5, geg: [] };
  for (const net of CUBE_NETS)
    for (const draai of TURNS) {
      const cells = naarRooster(net.map(draai)).map(([x, y]) => [x + 1, y]),
        val = uitslag.schrijf(t, cells);
      if (cells.some(([x, y]) => x >= 6 || y >= 5)) continue;
      assert.deepEqual(uitslag.lees(t, val).length, 6);
      assert.equal(uitslagFout(t, cells), null);
      assert.deepEqual(uitslag.nakijken(t, cells), [true]);
    }
});

test('bij een uitslag zegt de feedback wat er mis is', () => {
  const t = { soort: 'uitslag', W: 6, H: 5, geg: [] };
  const fout = (cells) => uitslagFout(t, cells)?.id;
  const kruis = [
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [1, 2],
    [1, 3],
  ];
  assert.equal(fout(kruis), undefined);
  assert.equal(fout(kruis.slice(0, 5)), 'te-weinig-hokjes');
  assert.equal(fout([...kruis, [3, 1]]), 'te-veel-hokjes');
  // Een hokje dat alleen met een hoekpunt vastzit.
  assert.equal(fout([...kruis.slice(0, 5), [2, 3]]), 'los-hokje');
  assert.deepEqual(uitslagFout(t, [...kruis.slice(0, 5), [2, 3]]).cells, [[2, 3]]);
  assert.equal(
    fout([
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
    ]),
    'vierkant-van-vier',
  );
  assert.equal(
    fout([
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
      [2, 0],
    ]),
    'rij-van-vijf',
  );
  // Twee rijen van drie recht onder elkaar, met één hokje opgeschoven: geen vierkant, wel twee keer hetzelfde zijvlak.
  const dubbel = [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
    [3, 1],
    [2, 2],
  ];
  assert.equal(fout(dubbel), 'zijvlak-dubbel');
  assert.equal(uitslagFout(t, dubbel).cells.length, 2);
});

test('een uitslag afmaken: de hokjes die er al staan tellen mee, en blijven staan', () => {
  const t = {
    soort: 'uitslag',
    W: 6,
    H: 5,
    geg: [
      [1, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
    ],
  };
  assert.deepEqual(uitslag.nakijken(t, [[2, 2]]), [true]);
  assert.deepEqual(uitslag.nakijken(t, [[1, 1]]), [false], 'een hokje dat er al staat telt niet');
  const tik = uitslag.tik(t, [], [1, 1]);
  assert.deepEqual(tik.st, [], 'een hokje dat er al staat, kun je niet weghalen');
  const aan = uitslag.tik(t, [], [2, 2]);
  assert.deepEqual(aan.st, [[2, 2]]);
  assert.match(aan.zin, /6 van 6 hokjes/);
  assert.deepEqual(uitslag.tik(t, aan.st, [2, 2]).st, [], 'nog een keer tikken maakt het leeg');
});

test('het snijpunt van de boogjes, en een marge bij het derde hoekpunt', () => {
  const t = { soort: 'passer', ab: 5, ac: 4, bc: 3, L: 'RST', x1: 6, y1: 6 };
  const [x, y] = snijpunt(5, 4, 3);
  assert.ok(Math.abs(x - 3.2) < 1e-9 && Math.abs(y - 2.4) < 1e-9);
  assert.equal(snijpunt(5, 1, 2), null, 'boogjes die elkaar niet raken');
  assert.ok(cGoed(t, [3.2, 2.4]));
  assert.ok(cGoed(t, [3.2 + MARGE * 0.6, 2.4]), 'net naast het snijpunt is goed');
  assert.ok(!cGoed(t, [3.2 + MARGE * 3, 2.4]), 'verder ervan af is fout');
  assert.ok(cGoed(t, [3.2, -2.4]), 'onder de eerste zijde is ook goed');
  const goed = { ra: 4, rb: 3, c: [3.2, 2.4] };
  assert.deepEqual(passer.nakijken(t, goed), [true, true, true]);
  assert.deepEqual(passer.nakijken(t, { ra: 3, rb: 4, c: snijpunt(5, 3, 4) }), [
    false,
    false,
    false,
  ]);
  assert.deepEqual(passer.lees(t, passer.schrijf(t, goed)), goed);
});

test('een tik bij de passer: neerzetten, het snijpunt vangen en een veranderd boogje', () => {
  const t = { soort: 'passer', ab: 5, ac: 4, bc: 3, L: 'RST', x1: 6, y1: 6 };
  let st = passer.lees(t, '');
  st = passer.tik(t, st, [0.2, -0.1], 4).st;
  assert.equal(st.ra, 4, 'een tik bij R zet de passer in R');
  st = passer.tik(t, st, [5.1, 0.3], 3).st;
  assert.equal(st.rb, 3, 'een tik bij S zet de passer in S');
  // Vlak bij het snijpunt komt T precies op het snijpunt.
  st = passer.tik(t, st, [3.5, 2.2], 3).st;
  assert.deepEqual(st.c, [3.2, 2.4]);
  assert.deepEqual(passer.nakijken(t, st), [true, true, true]);
  // Met een ander boogje vanuit R valt T weg, met hetzelfde boogje niet.
  assert.deepEqual(passer.boog(t, st, 0, 4).st.c, [3.2, 2.4]);
  const anders = passer.boog(t, st, 0, 4.5);
  assert.equal(anders.st.c, null);
  assert.match(anders.zin, /T is weggehaald/);
  // Ver van het snijpunt blijft T waar je tikt.
  assert.deepEqual(passer.tik(t, st, [1, 4], 3).st.c, [1, 4]);
});

test('een kubus afmaken: de punten op volgorde, en wat een tik doet', () => {
  const t = {
    soort: 'kubus',
    n: 4,
    s: [2, 1],
    o: [1, 1],
    W: 8,
    H: 8,
    L: 'MNPQVWXY',
    geg: [0, 1, 5, 4, 2],
    zet: [3, 6, 7],
  };
  assert.deepEqual(hoek(t, 3), [3, 2]);
  assert.deepEqual(hoek(t, 6), [7, 6]);
  const goed = t.zet.map((i) => hoek(t, i));
  assert.deepEqual(kubus.nakijken(t, goed), [true, true, true]);
  assert.deepEqual(kubus.nakijken(t, [goed[1], goed[0], goed[2]]), [false, false, true]);
  assert.equal(kubus.schrijf(t, [goed[0], null, null]), '3,2 ? ?');
  assert.equal(kubus.schrijf(t, [null, null, null]), '');
  let st = kubus.lees(t, '');
  st = kubus.tik(t, st, [3, 2]).st;
  st = kubus.tik(t, st, [9, 9]).st;
  assert.deepEqual(st, [[3, 2], [9, 9], null], 'een tik zet het volgende punt');
  st = kubus.tik(t, st, [9, 9]).st;
  assert.deepEqual(st, [[3, 2], null, null], 'een tik op een gezet punt haalt het weg');
  assert.deepEqual(
    kubus.tik(t, st, [1, 1]).st,
    st,
    'op een hoekpunt dat er al staat, gebeurt niets',
  );
  assert.match(
    kubus.tik(t, st, [7, 6]).zin,
    /Punt X gezet, 6 hokjes naar rechts en 5 omhoog van M/,
  );
});

test('een tekenvraag kijkt na via answers.js, ook als JSON bewaard', () => {
  for (const id of [182, 183, 184])
    for (let seed = 1; seed <= 50; seed++) {
      const q = JSON.parse(JSON.stringify(makeQuestion(soort(id), seed)));
      assert.ok(checkAnswer(q, [q.fields[0].a]).ok, `${id}, seed ${seed}`);
      assert.ok(!checkAnswer(q, ['']).ok);
    }
});

test('bij een tekenvraag geeft een bekende fout de goede valkuil', () => {
  // Een kubus met de letters verwisseld.
  for (let seed = 1; seed <= 40; seed++) {
    const q = makeQuestion(soort(182), seed),
      p = q.fields[0].a.split(' ');
    const omgedraaid = [p[1], p[0], ...p.slice(2)].join(' ');
    assert.equal(findTrap(q, [omgedraaid])?.id, 'letters-verwisseld');
  }
  // Een driehoek met de stralen verwisseld, en een met de boogjes weg.
  for (let seed = 1; seed <= 40; seed++) {
    const q = makeQuestion(soort(183), seed),
      { ac, bc, ab } = q.teken,
      t = q.teken;
    if (ac !== bc) {
      const st = { ra: bc, rb: ac, c: snijpunt(ab, bc, ac) };
      assert.equal(findTrap(q, [passer.schrijf(t, st)])?.id, 'zijden-verwisseld');
    }
    const zonder = { ra: 0, rb: 0, c: snijpunt(ab, ac, bc) };
    assert.equal(findTrap(q, [passer.schrijf(t, zonder)])?.id, 'boogjes-vergeten');
  }
  // Een uitslag met een hokje te weinig.
  for (let seed = 1; seed <= 40; seed++) {
    const q = makeQuestion(soort(184), seed),
      cells = q.fields[0].a.split(' ');
    if (cells.length < 2) continue;
    assert.equal(findTrap(q, [cells.slice(1).join(' ')])?.id, 'te-weinig-hokjes');
  }
});

// Een som als pijl op de getallenlijn (#263).
const pijlSoort = TOPIC['negatieve-getallen'].skills.find((k) => k.id === 215);
const { pijl } = SOORTEN;

test('een pijl: lezen, schrijven en nakijken', () => {
  const t = { soort: 'pijl', lo: -6, hi: 6, a: -2, e: 3 };
  assert.deepEqual(pijl.lees(t, '-2 3'), [[-2], [3]]);
  assert.deepEqual(pijl.lees(t, '0 ?'), [[0], null]);
  assert.deepEqual(pijl.lees(t, '-7 9'), [null, null], 'buiten de lijn telt niet');
  assert.equal(pijl.schrijf(t, [[0], null]), '0 ?');
  assert.equal(pijl.schrijf(t, [null, null]), '');
  assert.deepEqual(pijl.nakijken(t, pijl.lees(t, '-2 3')), [true, true]);
  assert.deepEqual(pijl.nakijken(t, pijl.lees(t, '3 -2')), [false, false]);
  // Een tik komt op het dichtstbijzijnde streepje: 16 van links en 20 per getal.
  assert.deepEqual(pijl.terug(t, 16 + 6 * 20 + 8), [0]);
  assert.deepEqual(pijl.terug(t, 0), [-6]);
  assert.deepEqual(pijl.verder(t, [6], [1, 0]), [6]);
});

test('een pijl: tikken zet eerst het begin en dan het eind, en een schermlezer hoort waar', () => {
  const t = { soort: 'pijl', lo: -6, hi: 6, a: -2, e: 3 };
  let r = pijl.tik(t, [null, null], [0]);
  assert.deepEqual(r.st, [[0], null]);
  assert.match(r.zin, /Begin van de pijl bij 0\. Tik nu waar de pijl eindigt\./);
  r = pijl.tik(t, r.st, [-4]);
  assert.deepEqual(r.st, [[0], [-4]]);
  assert.match(r.zin, /De pijl gaat van 0 naar −4, 4 stappen naar links\./);
  assert.match(pijl.tik(t, r.st, [2]).zin, /staat er al/);
  r = pijl.tik(t, r.st, [0]);
  assert.deepEqual(r.st, [null, [-4]]);
  assert.match(pijl.staat(t, r.st), /eind van de pijl staat bij −4/i);
  assert.equal(pijl.plek(t, r.st, [-4]), 'bij −4, het eind van de pijl');
});

test('een pijl: elke vraag is goed met het antwoord en heeft de valkuilen', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const q = makeQuestion(pijlSoort, seed),
      { a, e, lo, hi } = q.teken;
    assert.ok(q.v(), `seed ${seed}`);
    // Ook als JSON bewaard, zoals in een proeftoets.
    assert.ok(checkAnswer(JSON.parse(JSON.stringify(q)), [q.fields[0].a]).ok, `seed ${seed}`);
    assert.ok(!checkAnswer(q, [`${a} ?`]).ok);
    assert.ok(a >= lo && a <= hi && e >= lo && e <= hi && lo <= 0 && hi >= 0);
    assert.ok(a < 0 || e < 0, 'er staat een negatief getal in');
    const s = Math.sign(e - a);
    assert.equal(findTrap(q, [`${e} ${a}`])?.id, 'pijl-omgedraaid');
    assert.equal(findTrap(q, [`0 ${e}`])?.id, 'pijl-vanaf-nul');
    if (a - s >= lo && a - s <= hi)
      assert.equal(findTrap(q, [`${a} ${a - s}`])?.id, 'pijl-verkeerde-kant');
    if (e + s >= lo && e + s <= hi)
      assert.equal(findTrap(q, [`${a} ${e + s}`])?.id, 'pijl-te-lang');
    assert.equal(findTrap(q, [`${a} ${e - s}`])?.id, 'pijl-te-kort');
    assert.equal(findTrap(q, [q.fields[0].a]), null);
  }
});

// Punten aantikken (#286): roosterpunten in een assenstelsel, en de punten uit een tabel in een grafiek bij een verhaal.
const { roosterpunten, grafiekpunten } = SOORTEN;
const ROOSTER = {
  soort: 'roosterpunten',
  xr: [-4, 4],
  yr: [-3, 3],
  goed: [
    [2, -1],
    [2, 0],
    [2, 1],
  ],
  geg: [{ p: [0, 2], L: 'A' }],
};
const TABEL = {
  soort: 'grafiekpunten',
  fig: {
    titel: 'Groei van een plant',
    x: { naam: 'tijd in weken', van: 0, tot: 8, stap: 1 },
    y: { naam: 'lengte in cm', van: 0, tot: 50, stap: 5 },
  },
  goed: [
    [0, 5],
    [2, 12.5],
    [4, 30],
  ],
  snap: [1, 2.5],
  verbind: 'kromme',
};

test('roosterpunten: lezen, schrijven en nakijken, in elke volgorde', () => {
  const t = ROOSTER,
    S = roosterpunten;
  assert.deepEqual(S.lees(t, '2,1 2,-1 2,0'), [
    [2, 1],
    [2, -1],
    [2, 0],
  ]);
  // Buiten het assenstelsel, niet op een roosterpunt of dubbel telt niet.
  assert.deepEqual(S.lees(t, '5,0 1.5,0 2,1 2,1 x'), [[2, 1]]);
  assert.equal(S.schrijf(t, S.lees(t, '2,1 2,-1 2,0')), '2,-1 2,0 2,1');
  assert.deepEqual(S.nakijken(t, S.lees(t, '2,0 2,1 2,-1')), [true, true, true, true]);
  // Een punt te weinig, of een punt te veel: fout.
  assert.deepEqual(S.nakijken(t, S.lees(t, '2,0 2,1')), [false, true, true, true]);
  assert.deepEqual(S.nakijken(t, S.lees(t, '2,0 2,1 2,-1 3,3')), [true, true, true, false]);
  const q = { teken: t, fields: [{ teken: true, a: S.schrijf(t, t.goed) }] };
  assert.ok(checkAnswer(JSON.parse(JSON.stringify(q)), ['2,1 2,0 2,-1']).ok);
  assert.ok(!checkAnswer(q, ['2,1 2,0']).ok);
  assert.ok(!checkAnswer(q, ['']).ok);
});

test('roosterpunten: een tik zet een punt of haalt het weg, en een schermlezer hoort waar', () => {
  const t = ROOSTER,
    S = roosterpunten,
    m = S.maat(t);
  let r = S.tik(t, [], [2, 1]);
  assert.deepEqual(r.st, [[2, 1]]);
  assert.equal(r.zin, 'Punt (2, 1) gezet. 1 punt gezet.');
  r = S.tik(t, r.st, [2, -1]);
  assert.match(S.staat(t, r.st), /Je zette 2 punten: \(2, −1\) en \(2, 1\)\./);
  r = S.tik(t, r.st, [2, 1]);
  assert.deepEqual(r.st, [[2, -1]]);
  assert.match(r.zin, /Punt \(2, 1\) weggehaald/);
  assert.equal(S.tik(t, r.st, [0, 2]).zin, 'Daar ligt punt A al.');
  assert.equal(S.plek(t, r.st, [2, -1]), 'op (2, −1), gezet');
  assert.equal(S.plek(t, r.st, [0, 2]), 'op (0, 2), punt A');
  // Een tik komt op het dichtstbijzijnde roosterpunt, en ver buiten het rooster telt niet.
  assert.deepEqual(S.terug(t, m.X(2) + 6, m.Y(1) - 5), [2, 1]);
  assert.equal(S.terug(t, 0, 0), null);
  assert.deepEqual(S.start(t), [0, 0]);
  assert.deepEqual(S.verder(t, [4, 3], [1, 1]), [4, 3]);
  assert.deepEqual(S.verder(t, [0, 0], [-1, 1]), [-1, 1]);
  // De figuur is het assenstelsel van graph(), met de maat die tekenvragen.js gebruikt.
  const svg = tekenFig(t);
  assert.match(svg, new RegExp(`width="${m.w}" height="${m.h}"`));
  assert.match(svg, /data-teken="roosterpunten"/);
  assert.match(svg, /aria-label="Assenstelsel met een rooster\. .* Gegeven: A\(0, 2\)\."/);
  assert.doesNotMatch(svg, /<svg[^>]*><svg class="fig"/, 'geen svg in een svg met dezelfde klasse');
});

test('grafiekpunten: de punten uit een tabel in het rooster van een grafiek bij een verhaal', () => {
  const t = TABEL,
    S = grafiekpunten,
    m = S.maat(t);
  // Op een fijnere verdeling dan het rooster: 12,5 ligt op een stap van 2,5.
  assert.deepEqual(S.lees(t, '4,30 0,5 2,12.5 3,11 9,5'), [
    [4, 30],
    [0, 5],
    [2, 12.5],
  ]);
  assert.equal(S.schrijf(t, S.lees(t, '4,30 0,5 2,12.5')), '0,5 2,12.5 4,30');
  assert.deepEqual(S.nakijken(t, S.lees(t, '4,30 2,12.5 0,5')), [true, true, true, true]);
  assert.deepEqual(S.nakijken(t, S.lees(t, '4,30 2,15 0,5')), [true, false, true, false]);
  assert.deepEqual(S.terug(t, m.X(2) + 3, m.Y(12.5) + 2), [2, 12.5]);
  assert.deepEqual(S.verder(t, [0, 0], [1, 1]), [1, 2.5]);
  assert.deepEqual(S.verder(t, [8, 50], [1, 1]), [8, 50]);
  const r = S.tik(t, [[0, 5]], [2, 12.5]);
  assert.equal(r.zin, 'Punt bij 2 en 12,5 gezet. 2 punten gezet.');
  assert.equal(
    S.staat(t, r.st),
    'Je zette 2 punten: 0 en 5; 2 en 12,5 (steeds tijd in weken en lengte in cm).',
  );
  // De figuur is die van contextGraph, met de beschrijving van de assen. Met verbind staat er een kromme door
  // de gezette punten.
  const svg = tekenFig(t);
  assert.match(svg, /data-teken="grafiekpunten"/);
  assert.match(
    svg,
    /aria-label="Grafiek: Groei van een plant\. Langs de horizontale as: tijd in weken/,
  );
  const af = tekenAf(t, '0,5 2,12.5 4,30', 'Met jouw punten.');
  assert.match(af, /<path class="l1" d="M[^"]*C/);
  assert.equal((af.match(/class="mk c1"/g) || []).length, 3);
  // In het resultaat: de goede punten gestippeld, en een kruisje bij een punt dat er niet hoort.
  const fout = tekenResultaat(t, '0,5 2,15', false);
  assert.equal((fout.match(/class="l2 d"/g) || []).length, 3);
  assert.equal((fout.match(/class="fout"/g) || []).length, 1);
  const rijen = tekenRijen(t, '0,5 2,15', checkAnswer({ teken: t }, ['0,5 2,15']).each);
  assert.deepEqual(
    rijen.map((rij) => rij[2]),
    [true, false, false, false],
  );
  assert.match(rijen[3][1], /2 en 15/);
});

test('grafiekpunten met lijn: een extra punt op de lijn is goed, een punt ernaast niet (#283)', () => {
  const t = {
      soort: 'grafiekpunten',
      fig: {
        titel: 'Een sup-board huren',
        x: { naam: 'tijd in uren', van: 0, tot: 6, stap: 1 },
        y: { naam: "bedrag in euro's", van: 0, tot: 60, stap: 5 },
      },
      goed: [
        [0, 15],
        [2, 35],
        [4, 55],
      ],
      lijn: [15, 10],
      verbind: 'lijn',
    },
    S = grafiekpunten;
  // Alle punten uit de tabel en daartussen ook 1 en 3: allemaal op de lijn, dus goed.
  assert.deepEqual(S.nakijken(t, S.lees(t, '0,15 1,25 2,35 3,45 4,55')), [true, true, true, true]);
  // Een extra punt naast de lijn blijft fout, en krijgt als enige een kruisje.
  assert.deepEqual(S.nakijken(t, S.lees(t, '0,15 1,30 2,35 4,55')), [true, true, true, false]);
  const laag = S.laag(t, S.lees(t, '0,15 1,25 1,30 2,35 4,55'), { fout: true });
  assert.equal((laag.match(/class="fout"/g) || []).length, 1);
  // Zonder lijn is een extra punt fout, zoals bij punten uit een tabel met meetgegevens.
  const zonder = { ...t, lijn: undefined };
  assert.equal(S.nakijken(zonder, S.lees(zonder, '0,15 1,25 2,35 4,55'))[3], false);
});

test('234: mist er een punt uit de tabel naast extra punten op de lijn, dan zegt de melding dat (#283)', () => {
  const sk = TOPIC['grafiek-bij-een-formule'].skills.find((k) => k.id === 234);
  for (let seed = 1; seed <= 50; seed++) {
    const q = makeQuestion(sk, seed),
      t = q.teken,
      [b, a] = t.lijn,
      X = t.goed.map((p) => p[0]),
      // Alle hele waarden van 0 tot de laatste kolom min één, dus de laatste kolom ontbreekt.
      ps = [];
    for (let x = 0; x < X[X.length - 1]; x++) ps.push([x, b + a * x]);
    const v = [grafiekpunten.schrijf(t, ps)];
    assert.equal(findTrap(q, v)?.id, 'punt-vergeten');
  }
});

// Een loodlijn of een evenwijdige lijn door een punt, op roosterpapier (#398).
const { lijndoorpunt } = SOORTEN;
const LIJN = {
  soort: 'lijndoorpunt',
  W: 10,
  H: 8,
  A: [1, 2],
  r: [2, 1],
  P: [4, 6],
  wat: 'loodrecht',
  k: 'k',
  m: 'm',
  L: 'P',
};
const lijnSoort = TOPIC['lijnen-loodrecht-en-evenwijdig'].skills.find((k) => k.id === 370);

test('lijn door een punt: lezen, schrijven en nakijken', () => {
  assert.deepEqual(lijndoorpunt.lees(LIJN, '5,4'), [5, 4]);
  assert.equal(lijndoorpunt.lees(LIJN, ''), null);
  assert.equal(lijndoorpunt.lees(LIJN, '11,4'), null, 'buiten het rooster telt niet');
  assert.equal(lijndoorpunt.schrijf(LIJN, [3, 8]), '3,8');
  assert.equal(lijndoorpunt.schrijf(LIJN, null), '');
  // Loodrecht op 2 naar rechts en 1 omhoog: 1 naar links en 2 omhoog, of 1 naar rechts en 2 omlaag.
  assert.deepEqual(lijndoorpunt.nakijken(LIJN, [3, 8]), [true]);
  assert.deepEqual(lijndoorpunt.nakijken(LIJN, [5, 4]), [true]);
  assert.deepEqual(lijndoorpunt.nakijken(LIJN, [6, 7]), [false], 'evenwijdig');
  assert.deepEqual(lijndoorpunt.nakijken(LIJN, [4, 6]), [false], 'P zelf is geen lijn');
  assert.deepEqual(lijndoorpunt.nakijken(LIJN, null), [false]);
  assert.deepEqual(lijndoorpunt.nakijken({ ...LIJN, wat: 'evenwijdig' }, [8, 8]), [true]);
  assert.equal(lijndoorpunt.ligging(LIJN, [5, 8]), 'scheef');
  // Een tik komt op het dichtstbijzijnde roosterpunt: 16 van links en boven, 30 per hokje.
  assert.deepEqual(lijndoorpunt.terug(LIJN, 16 + 3 * 30 + 9, 16 + 0 * 30 - 4), [3, 8]);
  assert.deepEqual(lijndoorpunt.verder(LIJN, [10, 8], [1, 1]), [10, 8]);
});

test('lijn door een punt: een tik tekent de lijn, verplaatst hem of haalt hem weg', () => {
  let r = lijndoorpunt.tik(LIJN, null, [4, 6]);
  assert.equal(r.st, null);
  assert.match(r.zin, /Daar ligt P al/);
  r = lijndoorpunt.tik(LIJN, null, [3, 8]);
  assert.deepEqual(r.st, [3, 8]);
  assert.match(
    r.zin,
    /Lijn m getekend, door P en door het punt 1 hokje naar links en 2 omhoog van P\./,
  );
  r = lijndoorpunt.tik(LIJN, r.st, [5, 4]);
  assert.deepEqual(r.st, [5, 4], 'een ander punt verplaatst de lijn');
  r = lijndoorpunt.tik(LIJN, r.st, [5, 4]);
  assert.equal(r.st, null, 'hetzelfde punt haalt de lijn weg');
  assert.equal(
    lijndoorpunt.plek(LIJN, [5, 4], [5, 4]),
    '1 hokje naar rechts en 2 omlaag van P, op lijn k, het punt van lijn m',
  );
  assert.match(
    lijndoorpunt.desc(LIJN),
    /Lijn k gaat door het punt 1 hokje naar rechts en 2 omlaag van P, en loopt schuin: steeds 2 hokjes naar rechts en 1 omhoog\./,
  );
  // In de uitslag van een proeftoets: de tekening, en bij een fout ook de goede lijn gestippeld.
  assert.match(tekenResultaat(LIJN, '6,7', false), /class="l2 d"/);
  assert.equal(tekenRijen(LIJN, '6,7', [false])[0][2], false);
});

test('370: elke vraag is goed met het antwoord, en een bekende fout geeft de goede valkuil', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const q = JSON.parse(JSON.stringify(makeQuestion(lijnSoort, seed))),
      t = q.teken,
      P = t.P,
      // De andere ligging: evenwijdig bij een loodlijn, en andersom.
      d = t.wat === 'loodrecht' ? t.r : [-t.r[1], t.r[0]],
      binnen = (p) => p[0] >= 0 && p[0] <= t.W && p[1] >= 0 && p[1] <= t.H;
    assert.ok(checkAnswer(q, [q.fields[0].a]).ok, `seed ${seed}`);
    assert.equal(findTrap(makeQuestion(lijnSoort, seed), [q.fields[0].a]), null);
    assert.ok(binnen(lijndoorpunt.lees(t, q.fields[0].a)));
    for (const s of [1, -1]) {
      const fout = [P[0] + s * d[0], P[1] + s * d[1]];
      if (binnen(fout))
        assert.equal(
          findTrap(makeQuestion(lijnSoort, seed), [fout.join(',')])?.id,
          'loodrecht-en-evenwijdig-verwisseld',
          `seed ${seed}`,
        );
    }
  }
});

// Een hoek of een driehoek tekenen met de geodriehoek (#399).
const { hoektekenen } = SOORTEN;
const HOEK = { soort: 'hoektekenen', L: 'ABC', g: [50], stand: 0, draai: 1 };
const DRIE = { soort: 'hoektekenen', L: 'KLM', g: [50, 70], stand: 0, draai: 1 };
// De plek op het scherm van d graden op de gradenboog bij hoekpunt k (de geodriehoek ligt daar).
const opBoog = (t, k, d) => {
  const m = hoektekenen.maat(t),
    P = k
      ? [5 * Math.cos((t.stand * Math.PI) / 180), 5 * Math.sin((t.stand * Math.PI) / 180)]
      : [0, 0],
    a = ((k ? t.stand + 180 : t.stand) + (k ? -t.draai : t.draai) * d) * (Math.PI / 180);
  return [m.X(P[0] + 1.8 * Math.cos(a)), m.Y(P[1] + 1.8 * Math.sin(a))];
};

test('hoek tekenen: lezen, schrijven en nakijken met een marge van 1 graad', () => {
  assert.deepEqual(hoektekenen.lees(HOEK, '50'), [50]);
  assert.deepEqual(hoektekenen.lees(HOEK, ''), [null]);
  assert.deepEqual(hoektekenen.lees(HOEK, '180'), [null]);
  assert.deepEqual(hoektekenen.lees(DRIE, '50 ?'), [50, null]);
  assert.equal(hoektekenen.schrijf(DRIE, [null, 70]), '? 70');
  assert.equal(hoektekenen.schrijf(DRIE, [null, null]), '');
  assert.deepEqual(hoektekenen.nakijken(HOEK, [49]), [true]);
  assert.deepEqual(hoektekenen.nakijken(HOEK, [51]), [true]);
  assert.deepEqual(hoektekenen.nakijken(HOEK, [52]), [false]);
  assert.deepEqual(hoektekenen.nakijken(DRIE, [50, null]), [true, false]);
  const q = { q: '', teken: HOEK, fields: [{ teken: true, a: '50', label: 'Je tekening' }] };
  assert.ok(checkAnswer(q, ['51']).ok);
  assert.ok(!checkAnswer(q, ['130']).ok);
  // De verkeerde rij getallen: 180 min de hoek, ook met de marge.
  const traps = { ...q, traps: [hoektekenen.valkuil(HOEK)] };
  assert.equal(findTrap(traps, ['129'])?.id, 'verkeerde-schaal');
  assert.match(
    findTrap(traps, ['130']).m,
    /verkeerde rij getallen.*130° in plaats van 50°.*scherp, dus kies 50/,
  );
  assert.equal(findTrap(traps, ['60']), null);
  const t2 = { ...q, teken: DRIE, traps: [hoektekenen.valkuil(DRIE)] };
  assert.match(findTrap(t2, ['50 110']).m, /bij hoek L/);
});

test('hoek tekenen: een tik op de gradenboog of in de uitsnede zet de stip', () => {
  let r = hoektekenen.tik(HOEK, [null], opBoog(HOEK, 0, 50.3));
  assert.deepEqual(r.st, [50]);
  assert.match(r.zin, /bij 50 op de ene rij en 130 op de andere rij/);
  // Aan de andere kant van het been is geen gradenboog.
  r = hoektekenen.tik(HOEK, [null], opBoog(HOEK, 0, -60));
  assert.deepEqual(r.st, [null]);
  // In de uitsnede: het midden is het tiental bij de stip, en elke graad is 12 pixels.
  const m = hoektekenen.maat(HOEK),
    midden = [4 + (m.w - 8) / 2, m.h0 + 8 + 28];
  assert.deepEqual(hoektekenen.tik(HOEK, [47], midden).st, [50]);
  assert.deepEqual(hoektekenen.tik(HOEK, [47], [midden[0] - 24, midden[1] + 0.5]).st, [52]);
  assert.match(hoektekenen.tik(HOEK, [null], midden).zin, /Tik eerst op de gradenboog/);
  // Bijstellen per graad, en zonder stip begint die bij 90.
  assert.deepEqual(hoektekenen.stel(HOEK, [50], 0, 1).st, [51]);
  assert.deepEqual(hoektekenen.stel(HOEK, [5], 0, -10).st, [1]);
  assert.deepEqual(hoektekenen.stel(HOEK, [null], 0, -1).st, [90]);
  // Met de klok mee en schuin werkt het ook.
  const ander = { ...HOEK, stand: 160, draai: -1 };
  assert.deepEqual(hoektekenen.tik(ander, [null], opBoog(ander, 0, 123)).st, [123]);
});

test('hoek tekenen: een driehoek, eerst bij K en dan bij L, met M op het snijpunt', () => {
  let r = hoektekenen.tik(DRIE, [null, null], opBoog(DRIE, 0, 50));
  assert.deepEqual(r.st, [50, null]);
  // Een tik op L legt de geodriehoek daar.
  const m = hoektekenen.maat(DRIE);
  r = hoektekenen.tik(DRIE, r.st, [m.X(5) + 3, m.Y(0) - 2], 0);
  assert.equal(r.actief, 1);
  assert.match(r.zin, /De geodriehoek ligt nu bij L/);
  r = hoektekenen.tik(DRIE, r.st, opBoog(DRIE, 1, 70), 1);
  assert.deepEqual(r.st, [50, 70]);
  // In M is de hoek 180 − 50 − 70 = 60 graden.
  const M = hoektekenen.snijpunt(DRIE, r.st),
    hoekTussen = (p, q) =>
      (Math.acos((p[0] * q[0] + p[1] * q[1]) / Math.hypot(...p) / Math.hypot(...q)) * 180) /
      Math.PI;
  assert.ok(Math.abs(hoekTussen([-M[0], -M[1]], [5 - M[0], -M[1]]) - 60) < 1e-9);
  assert.equal(hoektekenen.snijpunt(DRIE, [120, 70]), null, 'de benen snijden elkaar niet');
  assert.match(hoektekenen.staat(DRIE, [50, 70], 1), /De benen snijden elkaar in M\./);
  assert.match(hoektekenen.stap(DRIE, [50, null], 0), /Leg daarna de geodriehoek bij L/);
});

test('hoek tekenen: de figuur, de beschrijving en het resultaat', () => {
  const fig = tekenFig(HOEK);
  assert.match(fig, /data-teken="hoektekenen"/);
  assert.doesNotMatch(fig, /NaN|undefined/);
  // De beschrijving en wat er staat noemen de hoek niet die je moet tekenen.
  assert.doesNotMatch(hoektekenen.desc(HOEK) + hoektekenen.staat(HOEK, [null]), /50/);
  assert.match(hoektekenen.staat(HOEK, [130]), /voorbij de streep van 90/);
  // Bij het tekenen de geodriehoek en de uitsnede, in de uitwerking een boogje met de graden.
  assert.match(hoektekenen.laag(HOEK, [null], { actief: 0 }), /Tik op de gradenboog/);
  assert.match(hoektekenen.laag(HOEK, [48], { actief: 0 }), /vergroot/);
  const af = tekenAf(DRIE, '50 70', 'Uitwerking.');
  assert.match(af, />50°</);
  assert.match(af, />70°</);
  assert.doesNotMatch(af, /vergroot|NaN/);
  assert.ok(+af.match(/height="(\d+)"/)[1] < hoektekenen.maat(DRIE).h, 'zonder uitsnede');
  assert.match(tekenResultaat(HOEK, '130', false), /class="l2 d"/);
  assert.deepEqual(tekenRijen(HOEK, '130', [false])[0].slice(1), ['130°', false, '50°']);
});

// Twee grafieken in één figuur (#291).
const { tweelijnen } = SOORTEN;
const TWEE = {
  soort: 'tweelijnen',
  fig: {
    titel: 'Sparen',
    x: { naam: 'tijd in weken', van: 0, tot: 6, stap: 1 },
    y: { naam: 'bedrag in euro', van: 0, tot: 80, stap: 10 },
  },
  lijnen: [
    [10, 10],
    [30, 5],
  ],
  goed: [
    [
      [0, 10],
      [4, 50],
    ],
    [
      [0, 30],
      [4, 50],
    ],
  ],
};

test('tweelijnen: per grafiek minstens twee punten op de lijn', () => {
  const S = tweelijnen,
    na = (st) => S.nakijken(TWEE, S.lees(TWEE, S.schrijf(TWEE, st)));
  assert.deepEqual(na(TWEE.goed), [true, true]);
  // Andere punten op dezelfde lijn zijn ook goed, ook het snijpunt bij allebei.
  assert.deepEqual(
    na([
      [
        [1, 20],
        [4, 50],
        [6, 70],
      ],
      [
        [4, 50],
        [6, 60],
      ],
    ]),
    [true, true],
  );
  assert.deepEqual(na([TWEE.goed[1], TWEE.goed[0]]), [false, false]);
  assert.deepEqual(na([TWEE.goed[0], [[0, 30]]]), [true, false]);
  assert.deepEqual(na([TWEE.goed[0], [...TWEE.goed[1], [2, 10]]]), [true, false]);
  // Een grafiek met minder dan twee punten is nog niet af.
  assert.equal(S.schrijf(TWEE, [TWEE.goed[0], []]), '0,10 4,50;?');
  assert.equal(S.schrijf(TWEE, [[], []]), '');
});

test('tweelijnen: na twee punten van grafiek A komt B, en een tik haalt een punt weg', () => {
  const S = tweelijnen;
  let r = S.tik(TWEE, [[], []], [0, 10], 0);
  assert.equal(r.actief, 0);
  r = S.tik(TWEE, r.st, [4, 50], 0);
  assert.equal(r.actief, 1);
  assert.match(r.zin, /Je tekent grafiek B/);
  r = S.tik(TWEE, r.st, [4, 50], 1);
  assert.deepEqual(r.st[1], [[4, 50]]);
  r = S.tik(TWEE, r.st, [4, 50], 1);
  assert.deepEqual(r.st, [TWEE.goed[0], []]);
  // Met de hand terug naar A: daar een punt weghalen springt niet door.
  assert.equal(S.tik(TWEE, r.st, [0, 10], 0).actief, 0);
  // De teksten voor een schermlezer en de regels in de uitslag noemen de punten.
  assert.match(S.staat(TWEE, TWEE.goed, 1), /Grafiek A: 0 en 10; 4 en 50 .*Je tekent nu grafiek B/);
  assert.equal(S.rijen(TWEE, [TWEE.goed[0], []], [true, false]).length, 2);
  assert.match(S.desc(TWEE), /Sparen/);
  // Door punten op één lijn loopt de grafiek door tot de rand van het rooster.
  const m = S.maat(TWEE),
    svg = S.laag(TWEE, TWEE.goed, {});
  assert.ok(svg.includes(`${m.X(6)} ${m.Y(70)}`), svg);
});
