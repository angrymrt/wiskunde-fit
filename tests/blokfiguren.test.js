// Bouwwerken van blokjes (#456): src/js/blokfiguren.js. De leerling moet elke stapel en elke lege plek kunnen zien, en
// de figuur moet op een scherm van 320 px passen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { allesZichtbaar, bouwFig, hoogteFig, kolommenFig } from '../src/js/blokfiguren.js';
import { withSeed } from '../src/js/math.js';
import aanzichten from '../src/js/topics/aanzichten.js';

const label = (svg) => svg.match(/aria-label="([^"]*)"/)[1];

test('allesZichtbaar keurt een bouwwerk met een verborgen plek af', () => {
  // Een trap die naar achteren oploopt, verbergt niets.
  assert.ok(
    allesZichtbaar([
      [1, 1],
      [2, 2],
    ]),
  );
  // Achter een muur van 2 hoog zie je niet of er iets staat.
  assert.ok(
    !allesZichtbaar([
      [2, 2],
      [0, 1],
    ]),
  );
  // Links van een hoge stapel is de vloer half bedekt, en erachter ook: elk één helft.
  assert.ok(
    allesZichtbaar([
      [0, 1],
      [0, 0],
    ]),
  );
});

test('de beschrijving noemt de hoogte van elke stapel, met lege plekken', () => {
  const h = [
    [1, 0, 2],
    [3, 1, 0],
  ];
  for (const svg of [bouwFig(h), hoogteFig(h)]) {
    assert.match(label(svg), /de voorste rij: 1, leeg en 2; de achterste rij: 3, 1 en leeg/);
    assert.match(label(svg), /voor en rechts/);
  }
  assert.match(label(kolommenFig([3, 1, 2], 3, 3)), /van links naar rechts: 3, 1 en 2/);
  // Elk vierkantje staat er één keer.
  assert.equal(kolommenFig([3, 1, 2], 3, 3).match(/class="sf"/g).length, 6);
});

test('de figuren van Aanzichten passen op een smal scherm', () => {
  for (const [id, , maak] of aanzichten.skills)
    for (let seed = 0; seed < 300; seed++) {
      const q = withSeed(seed, maak),
        figuren = [q.fig, ...q.steps.map((s) => s.h).filter((h) => h?.startsWith('<svg'))];
      for (const svg of figuren) {
        const [, W, H] = svg.match(/width="(\d+)" height="(\d+)"/).map(Number);
        assert.ok(W <= 230 && H <= 260, `vraag ${id}, seed ${seed}: ${W} bij ${H}`);
      }
    }
});
