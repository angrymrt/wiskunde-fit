// De methode-indelingen bij het eerste bezoek: van elke indeling alleen wat zonder de hoofdstukken
// nodig is, zoals de naam, het adres en de filters op Kies uit je boek. De hoofdstukken met de
// paragrafen en de vraagsoorten laadt de browser pas als een scherm ze nodig heeft (laadIndelingen
// in src/js/mappings/index.js, #206). Zo groeit het eerste bezoek niet meer met elk hoofdstuk.
//
// Net als bij de catalogus van de onderwerpen (scripts/catalogus.js) is er één bron: de bestanden in
// src/js/mappings/. Deze plugin voor esbuild zet in de code voor de browser in plaats van elke
// indeling een klein bestand zonder hoofdstukken, met een import() van het echte bestand. Zo komt
// elke indeling in een eigen bestand. tests/indelingen.test.js bewaakt dat het klopt met Node.
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const INDEX = fileURLToPath(new URL('../src/js/mappings/index.js', import.meta.url));

// Wat pas met de indeling zelf komt.
const LATER = ['chapters'];

// Een indeling zonder de velden uit LATER.
function kern(mapping) {
  return Object.fromEntries(Object.entries(mapping).filter(([key]) => !LATER.includes(key)));
}

function indelingenPlugin() {
  return {
    name: 'indelingen',
    setup(build) {
      // Alleen de indelingen die mappings/index.js importeert, en niet de import() hieronder.
      build.onResolve({ filter: /^\.\/[^/]+\.js$/ }, (args) => {
        if (args.kind !== 'import-statement' || resolve(args.importer) !== INDEX) return undefined;
        const file = join(args.resolveDir, args.path);
        // Een pad zonder de map van wie bouwt, want dat komt in de metafile en in npm run dev.
        return {
          path: `mappings/${basename(file)}`,
          namespace: 'indelingen',
          pluginData: { file },
        };
      });
      build.onLoad({ filter: /.*/, namespace: 'indelingen' }, async (args) => {
        const { file: path } = args.pluginData;
        const { default: mapping } = await import(pathToFileURL(path).href);
        const file = JSON.stringify(`./${basename(path)}`);
        return {
          contents: `const m = ${JSON.stringify(kern(mapping))};\nm.laad = () => import(${file});\nexport default m;\n`,
          resolveDir: dirname(path),
          loader: 'js',
        };
      });
    },
  };
}

export { LATER, kern, indelingenPlugin };
