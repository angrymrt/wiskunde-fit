// De catalogus: wat de browser bij het eerste bezoek van elk onderwerp weet. Dat is alleen wat Home
// en de voortgang nodig hebben: het adres, de naam en de nummers van de vraagsoorten. De teksten,
// zoals de intro en de namen van de vraagsoorten, staan in een eigen bestand dat laadt met de
// schermen die ze tonen (src/js/topics/teksten.js, #206). De rest van een onderwerp, zoals de
// generatoren en de uitleg, laadt de browser pas als die nodig is (laadOnderwerpen in
// src/js/topics/index.js).
//
// Er is één bron: de onderwerpbestanden zelf. De build importeert ze in Node, en deze plugin voor
// esbuild zet in de code voor de browser in plaats van elk onderwerp een klein bestand met de
// catalogus en een import() van het echte bestand. Zo komt elk onderwerp in een eigen bestand.
// tests/catalogus.test.js bewaakt dat de browser na het laden hetzelfde heeft als Node.
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const INDEX = fileURLToPath(new URL('../src/js/topics/index.js', import.meta.url));

// De velden van een onderwerp in de catalogus, en per vraagsoort het nummer. De velden uit
// TEKST_VELDEN en de namen van de vraagsoorten staan in teksten.js. De andere velden (VELDEN_LATER)
// komen pas met het onderwerp zelf. description en oldSlugs gebruikt alleen de build, voor de
// pagina's en de doorverwijzingen. Een uitdaging krijgt null op de plek van de naam en de generator
// en 'uitdaging' erachter, net als in het onderwerpbestand.
const VELDEN = ['slug', 'title'];
const TEKST_VELDEN = ['intro'];
const VELDEN_LATER = ['description', 'oldSlugs', 'videos', 'learn', 'rek'];

// De catalogus van één onderwerp, uit het onderwerp zoals topics/index.js het maakt.
function catalogus(topic) {
  const out = {};
  for (const key of VELDEN) if (key in topic) out[key] = topic[key];
  out.skills = topic.skills.map((k) => (k.uitdaging ? [k.id, null, null, 'uitdaging'] : [k.id]));
  return out;
}

// De teksten van alle onderwerpen: per adres de velden uit TEKST_VELDEN en de namen van de
// vraagsoorten.
const teksten = (topics) =>
  Object.fromEntries(
    topics.map((t) => {
      const velden = {};
      for (const key of TEKST_VELDEN) if (key in t) velden[key] = t[key];
      return [t.slug, [velden, t.skills.map((k) => k.name)]];
    }),
  );
const TEKSTEN = fileURLToPath(new URL('../src/js/topics/teksten.js', import.meta.url));

function catalogusPlugin() {
  return {
    name: 'catalogus',
    setup(build) {
      // Alleen de onderwerpen die topics/index.js importeert, en niet de import() hieronder.
      build.onResolve({ filter: /^\.\/[^/]+\.js$/ }, (args) => {
        if (args.kind !== 'import-statement' || resolve(args.importer) !== INDEX) return undefined;
        const file = join(args.resolveDir, args.path);
        // Een pad zonder de map van wie bouwt, want dat komt in de metafile en in npm run dev.
        return { path: `topics/${basename(file)}`, namespace: 'catalogus', pluginData: { file } };
      });
      build.onLoad({ filter: /.*/, namespace: 'catalogus' }, async (args) => {
        // Eerst topics/index.js, die de onderwerpen aanvult met onder meer de vraagsoorten.
        await import(pathToFileURL(INDEX).href);
        const { file: path } = args.pluginData;
        const { default: topic } = await import(pathToFileURL(path).href);
        const file = JSON.stringify(`./${basename(path)}`);
        return {
          contents: `const t = ${JSON.stringify(catalogus(topic))};\nt.laad = () => import(${file});\nexport default t;\n`,
          resolveDir: dirname(path),
          loader: 'js',
        };
      });
      // teksten.js zet de teksten in de onderwerpen uit de catalogus.
      build.onLoad({ filter: /teksten\.js$/ }, async (args) => {
        if (resolve(args.path) !== TEKSTEN) return undefined;
        const { TOPICS } = await import(pathToFileURL(INDEX).href);
        return {
          contents: `import { TOPIC } from './index.js';
const D = ${JSON.stringify(teksten(TOPICS))};
for (const slug in D) {
  const t = TOPIC[slug], [velden, namen] = D[slug];
  for (const key in velden) if (!(key in t)) t[key] = velden[key];
  t.skills.forEach((k, i) => {
    if (k.name == null) k.name = namen[i];
  });
}
`,
          resolveDir: dirname(TEKSTEN),
          loader: 'js',
        };
      });
    },
  };
}

export { VELDEN, TEKST_VELDEN, VELDEN_LATER, catalogus, catalogusPlugin };
