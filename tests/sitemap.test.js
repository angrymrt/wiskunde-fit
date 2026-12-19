// Controleert dat SITEMAP.md nog klopt met de adressen in de code en dat de handgeschreven lijsten
// in scripts/sitemap-md.js naar schermen en adressen wijzen die bestaan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PAGES } from '../src/js/pages.js';
import { bouwSitemap, DOORKLIKKEN, GEPLAND } from '../scripts/sitemap-md.js';

test('SITEMAP.md is up-to-date', () => {
  const huidig = readFileSync(new URL('../SITEMAP.md', import.meta.url), 'utf8');
  assert.equal(huidig, bouwSitemap(), 'draai: node scripts/sitemap-md.js');
});

test('elke soort pagina staat in de tabel', () => {
  assert.doesNotThrow(() => bouwSitemap());
});

test('de doorklikken wijzen naar schermen die bestaan', () => {
  const namen = new Set([...PAGES.map((p) => p.view.name), 'topicoefen', 'boek']);
  for (const [van, naar] of DOORKLIKKEN) {
    assert.ok(namen.has(van), van);
    assert.ok(namen.has(naar), naar);
  }
});

test('een geplande pagina staat niet al in de site', () => {
  const paden = PAGES.map((p) => p.path);
  for (const g of GEPLAND.filter((x) => !x.bestaand)) {
    const patroon = new RegExp(
      '^' + g.pad.replace(/[.*+?^$|()[\]\\]/g, '\\$&').replace(/<[^>]+>/g, '[^/]+') + '$',
    );
    assert.ok(
      !paden.some((p) => p && patroon.test(p)),
      g.pad + ' bestaat al: haal hem uit GEPLAND',
    );
  }
});
