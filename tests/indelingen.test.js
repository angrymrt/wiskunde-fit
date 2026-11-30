// De methode-indelingen in de browser komen uit de bestanden in src/js/mappings/ (zie
// scripts/indelingen.js). Deze test bouwt mappings/index.js zoals de build dat doet, met een eigen
// bestand per indeling, en draait dat in Node. Voor het laden staat alles er behalve de hoofdstukken,
// en na het laden is alles hetzelfde als in Node.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { LATER, indelingenPlugin } from '../scripts/indelingen.js';
import { FILTERS, MAPPINGS, matches } from '../src/js/mappings/index.js';

const root = fileURLToPath(new URL('../', import.meta.url));

test('voor het laden staat alles er behalve de hoofdstukken, en daarna is het gelijk', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'indelingen-'));
  try {
    const { metafile } = await build({
      absWorkingDir: root,
      entryPoints: { index: 'src/js/mappings/index.js' },
      bundle: true,
      format: 'esm',
      splitting: true,
      outdir: dir,
      outExtension: { '.js': '.mjs' },
      plugins: [indelingenPlugin()],
      metafile: true,
      logLevel: 'silent',
    });
    // In het bestand dat main laadt staat geen indeling met hoofdstukken, alleen mappings/index.js.
    const entry = Object.values(metafile.outputs).find(
      (o) => o.entryPoint === 'src/js/mappings/index.js',
    );
    assert.deepEqual(
      Object.keys(entry.inputs).filter((p) => p.startsWith('src/js/mappings/')),
      ['src/js/mappings/index.js'],
    );
    const browser = await import(pathToFileURL(join(dir, 'index.mjs')).href);
    assert.deepEqual(
      browser.MAPPINGS.map((m) => m.id),
      MAPPINGS.map((m) => m.id),
    );
    const zonder = (m) => Object.fromEntries(Object.entries(m).filter(([k]) => k !== 'laad'));
    for (const [i, m] of browser.MAPPINGS.entries()) {
      const node = MAPPINGS[i];
      assert.equal(browser.indelingGeladen(m), false, m.id);
      for (const key of LATER) assert.ok(!(key in m), `${m.id}: ${key} komt pas later`);
      for (const [key, value] of Object.entries(node)) {
        if (!LATER.includes(key)) assert.deepEqual(m[key], value, `${m.id}: ${key}`);
      }
      // De filters op Kies uit je boek werken al zonder hoofdstukken.
      for (const filter of FILTERS) {
        assert.deepEqual(filter.values(m), filter.values(node), `${m.id}: ${filter.key}`);
      }
      assert.equal(browser.matches(m, { niveau: ['havo'] }), matches(node, { niveau: ['havo'] }));
    }
    // Twee keer tegelijk laden haalt elk bestand één keer op en vult het één keer aan.
    await Promise.all([
      browser.laadIndelingen(browser.MAPPINGS),
      browser.laadIndelingen(browser.MAPPINGS),
    ]);
    for (const [i, m] of browser.MAPPINGS.entries()) {
      assert.equal(browser.indelingGeladen(m), true, m.id);
      assert.deepEqual(zonder(m), MAPPINGS[i], m.id);
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
