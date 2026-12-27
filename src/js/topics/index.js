// Alle onderwerpen per domein, op volgorde. Een nieuw onderwerp voeg je hier toe.
//
// In Node is van elk onderwerp alles meteen beschikbaar. In de browser staat bij het eerste bezoek
// van elk onderwerp alleen de catalogus: de naam, het adres en de nummers van de vraagsoorten. De
// build zet die op de plek van de imports hieronder (zie scripts/catalogus.js). De intro en de namen
// van de vraagsoorten komen met teksten.js, de generatoren en de uitleg pas met laadOnderwerpen().
import coordinaten from './coordinaten-en-assenstelsels.js';
import grafiekenLezen from './grafieken-lezen-en-tekenen.js';
import globaleGrafieken from './globale-grafieken.js';
import woordformules from './woordformules.js';
import letters from './formules-met-letters.js';
import grafiekFormule from './grafiek-bij-een-formule.js';
import rekenen from './rekenen-met-een-formule.js';
import kwFormules from './kwadratische-formules.js';
import parabolenTekenen from './parabolen-tekenen-en-aflezen.js';
import lijnen from './lineaire-grafieken-tekenen.js';
import opstellen from './lineaire-formule-opstellen.js';
import snijpunten from './snijpunten-van-lijnen.js';
import kwadratisch from './kwadratische-functies.js';
import topSnijpunten from './top-en-snijpunten-van-een-parabool.js';
import parabolenEnLijnen from './snijpunten-van-een-parabool-en-een-lijn.js';
import verschuiven from './parabolen-verschuiven.js';
import groei from './exponentiele-groei.js';
import periodiek from './periodieke-verbanden.js';
import machtsverbanden from './machtsverbanden.js';
import vergelijkingen from './lineaire-vergelijkingen.js';
import ongelijkheden from './lineaire-ongelijkheden.js';
import tweeVariabelen from './vergelijkingen-met-twee-variabelen.js';
import kwVergelijkingen from './kwadratische-vergelijkingen.js';
import abcFormule from './de-abc-formule.js';
import handigsteMethode from './de-handigste-manier.js';
import ongelijkhedenGrafieken from './ongelijkheden-en-grafieken.js';
import kwOngelijkheden from './kwadratische-ongelijkheden.js';
import producten from './producten-en-gelijke-termen.js';
import optellenLetters from './optellen-en-aftrekken-met-letters.js';
import ontbinden from './ontbinden-in-factoren.js';
import haakjes from './haakjes-wegwerken.js';
import herleiden from './herleiden.js';
import machten from './machten-herleiden.js';
import breukenLetters from './breuken-met-letters.js';
import wortels from './wortels-herleiden.js';
import pythagoras from './stelling-van-pythagoras.js';
import verhoudingen from './verhoudingstabellen.js';
import gelijkvormig from './gelijkvormige-driehoeken.js';
import aantonen from './gelijkvormigheid-aantonen.js';
import lengtes from './lengtes-van-lijnstukken-berekenen.js';
import hellingen from './hellingen.js';
import tangens from './tangens.js';
import sinCos from './sinus-en-cosinus.js';
import goniVerhoudingen from './goniometrische-verhoudingen.js';
import goniRuimte from './goniometrie-in-de-ruimte.js';
import ruimtefiguren from './ruimtefiguren-herkennen.js';
import vierkantRechthoek from './vierkant-en-rechthoek.js';
import blokjes from './blokjes-tellen.js';
import kubusBalk from './kubus-en-balk.js';
import cirkel from './cirkel.js';
import veelhoeken from './veelhoeken-en-diagonalen.js';
import prisma from './prisma.js';
import piramide from './piramide.js';
import veelvlakken from './regelmatige-veelvlakken.js';
import tekenen from './tekenopdrachten.js';
import lijnenLoodrecht from './lijnen-loodrecht-en-evenwijdig.js';
import soortenHoeken from './soorten-hoeken-en-graden.js';
import hoekenMeten from './hoeken-meten-en-tekenen.js';
import hoekenBerekenen from './hoeken-berekenen-bij-snijdende-lijnen.js';
import hoekensom from './hoekensom-van-een-driehoek.js';
import lengteEenheden from './lengtes-en-eenheden.js';
import omtrekOppervlakte from './omtrek-en-oppervlakte.js';
import rekenenCirkel from './rekenen-aan-de-cirkel.js';
import inhoud from './inhoud.js';
import aanzichten from './aanzichten.js';
import rekenvolgorde from './rekenvolgorde.js';
import breuken from './breuken.js';
import rekenenMetBreuken from './rekenen-met-breuken.js';
import negatief from './negatieve-getallen.js';
import keerDelen from './vermenigvuldigen-en-delen-met-negatieve-getallen.js';
import negatieveBreuken from './negatieve-breuken.js';
import decimaleGetallen from './decimale-getallen.js';
import afronden from './afronden.js';
import rekenhulpEnSchatten from './rekenhulp-en-schatten.js';
import rekenenInSituaties from './rekenen-in-situaties.js';
import kwadratenWortels from './kwadraten-en-wortels.js';
import procenten from './procentuele-verandering.js';
import terugrekenen from './rekenen-met-procenten.js';
import percentagesBerekenen from './percentages-berekenen.js';
import evenredig from './evenredig-en-omgekeerd-evenredig.js';
import tabellen from './tabellen-en-diagrammen.js';
import misleidend from './misleidende-statistiek.js';
import interpoleren from './interpoleren-en-extrapoleren.js';
import { newSeed, withSeed } from '../math.js';
import { isDrawing, roundTraps, vormTraps } from '../answers.js';

const DOMAINS = [
  {
    slug: 'getallen-en-rekenen',
    name: 'Getallen en rekenen',
    intro:
      'Bij getallen en rekenen reken je met getallen uit het dagelijks leven, zoals prijzen en aantallen. Je begint met de rekenvolgorde: wat reken je eerst uit? En je leert werken met breuken en met negatieve getallen: optellen, aftrekken, vermenigvuldigen en delen, ook met negatieve breuken. Daarna werk je met decimale getallen: de waarde van een cijfer, vergelijken, de komma verschuiven en afronden. Je rekent met de Rekenhulp, schat een uitkomst en rekent met miljoenen en miljarden in situaties uit het dagelijks leven. Ook reken je met kwadraten en wortels.',
    description:
      'Rekenen oefenen: rekenvolgorde, breuken, negatieve getallen, decimale getallen, afronden, schatten, kwadraten en wortels. Gratis met uitleg en hints.',
    color: 'teal',
    topics: [
      rekenvolgorde,
      breuken,
      rekenenMetBreuken,
      negatief,
      keerDelen,
      negatieveBreuken,
      decimaleGetallen,
      afronden,
      rekenhulpEnSchatten,
      rekenenInSituaties,
      kwadratenWortels,
    ],
  },
  {
    slug: 'verhoudingen-en-procenten',
    name: 'Verhoudingen en procenten',
    intro:
      'Bij verhoudingen en procenten vergelijk je hoeveelheden met elkaar. Je rekent met procenten: hoeveel procent iets is, met hoeveel procent het is veranderd en wat er na een of meer veranderingen van over is. Ook reken je terug naar het oude getal of het totaal, bereken je hoeveel procent iets is en werk je met verhoudingen: evenredig en omgekeerd evenredig.',
    description:
      'Procenten en verhoudingen oefenen: procentuele verandering, percentages berekenen, evenredig en omgekeerd evenredig. Gratis met uitleg, hints en uitwerkingen.',
    color: 'indigo',
    topics: [procenten, terugrekenen, percentagesBerekenen, evenredig],
  },
  {
    slug: 'rekenen-met-letters',
    name: 'Rekenen met letters',
    intro:
      'Bij rekenen met letters werk je met termen als 3x en x² zonder te weten welk getal x is. Je begint met gelijke termen optellen, producten korter schrijven, zoals 4a · 3b = 12ab, en gelijksoortige termen optellen en aftrekken, zoals 9a − 4a = 5a. Daarna leer je een som van termen schrijven als een product. Dat heet ontbinden in factoren, en je hebt het nodig bij kwadratische vergelijkingen. Ook leer je het omgekeerde: haakjes wegwerken. En je leert herleiden: een uitdrukking zo kort mogelijk schrijven, ook met de merkwaardige producten, zoals (a + b)² = a² + 2ab + b², met machten, zoals 2a³ · 4a² = 8a⁵, met breuken met letters, en met wortels, zoals √12 = 2√3.',
    description:
      'Rekenen met letters oefenen: gelijksoortige termen, producten, ontbinden in factoren, haakjes wegwerken, herleiden, machten, breuken met letters en wortels.',
    color: 'plum',
    topics: [
      producten,
      optellenLetters,
      ontbinden,
      haakjes,
      herleiden,
      machten,
      breukenLetters,
      wortels,
    ],
  },
  {
    slug: 'formules-en-grafieken',
    name: 'Formules en grafieken',
    intro:
      'Een formule zegt hoe twee hoeveelheden samenhangen, en een grafiek laat dat zien. Hier lees je grafieken bij een verhaal af, reken je met formules, ook met een kwadraat, teken je rechte lijnen en parabolen en stel je zelf een formule op. Ook bereken je waar twee lijnen elkaar snijden, en werk je met parabolen: de top, de snijpunten met de assen en met een lijn, en verschuiven. Bij exponentiële groei reken je met een hoeveelheid die steeds met hetzelfde getal wordt vermenigvuldigd. Ook werk je met periodieke verbanden, die zich steeds herhalen, en met machtsverbanden, zoals y = ax².',
    description:
      'Formules en grafieken oefenen: lineaire formules, snijpunten, de top van een parabool en verschuiven. Gratis met uitleg, hints en uitwerkingen.',
    color: 'blue',
    topics: [
      coordinaten,
      grafiekenLezen,
      globaleGrafieken,
      woordformules,
      letters,
      grafiekFormule,
      kwFormules,
      parabolenTekenen,
      rekenen,
      lijnen,
      opstellen,
      snijpunten,
      kwadratisch,
      topSnijpunten,
      parabolenEnLijnen,
      verschuiven,
      groei,
      periodiek,
      machtsverbanden,
    ],
  },
  {
    slug: 'vergelijkingen-en-ongelijkheden',
    name: 'Vergelijkingen en ongelijkheden',
    intro:
      'Bij een vergelijking zoek je wanneer twee kanten even groot zijn. Bij een ongelijkheid zoek je wanneer de ene kant groter of kleiner is dan de andere. Hier leer je ze oplossen, ook als er twee variabelen of een kwadraat in staan.',
    description:
      'Vergelijkingen en ongelijkheden oplossen oefenen, ook met haakjes, twee variabelen en kwadraten. Gratis met uitleg, hints en uitwerkingen.',
    color: 'forest',
    topics: [
      vergelijkingen,
      ongelijkheden,
      tweeVariabelen,
      kwVergelijkingen,
      abcFormule,
      handigsteMethode,
      ongelijkhedenGrafieken,
      kwOngelijkheden,
    ],
  },
  {
    slug: 'meetkunde',
    name: 'Meetkunde',
    intro:
      'Meetkunde gaat over figuren, lengtes en hoeken. Hier bereken je zijden met de stelling van Pythagoras en met verhoudingstabellen, en leer je wanneer twee driehoeken gelijkvormig zijn. Je rekent ook met de helling, de tangens, de sinus en de cosinus, en met hoeken in de ruimte.',
    description:
      'Meetkunde oefenen: Pythagoras, gelijkvormigheid, hellingen, tangens, sinus, cosinus en hoeken in de ruimte. Gratis met uitleg, hints en uitwerkingen.',
    color: 'orange',
    topics: [
      ruimtefiguren,
      vierkantRechthoek,
      kubusBalk,
      blokjes,
      cirkel,
      veelhoeken,
      prisma,
      piramide,
      veelvlakken,
      tekenen,
      lijnenLoodrecht,
      soortenHoeken,
      hoekenMeten,
      hoekenBerekenen,
      hoekensom,
      lengteEenheden,
      omtrekOppervlakte,
      rekenenCirkel,
      inhoud,
      aanzichten,
      pythagoras,
      verhoudingen,
      gelijkvormig,
      aantonen,
      lengtes,
      hellingen,
      tangens,
      sinCos,
      goniVerhoudingen,
      goniRuimte,
    ],
  },
  {
    slug: 'statistiek',
    name: 'Statistiek',
    intro:
      'Bij statistiek verzamel je gegevens en zet je ze overzichtelijk in een tabel of een diagram. Hier reken je met gegevens uit tabellen, staafdiagrammen en cirkeldiagrammen, leer je welk diagram bij welke gegevens past en herken je misleidende diagrammen. Ook schat je waarden tussen en buiten de waarnemingen: interpoleren en extrapoleren.',
    description:
      'Statistiek oefenen: tabellen en diagrammen, misleidende diagrammen, procentpunten, interpoleren en extrapoleren. Gratis met uitleg en hints.',
    color: 'berry',
    topics: [tabellen, misleidend, interpoleren],
  },
];

// Stof die je al moet kennen voordat je aan een onderwerp begint.
const PREREQUISITES = new Map([
  [grafiekenLezen, [coordinaten]],
  [globaleGrafieken, [grafiekenLezen]],
  [letters, [woordformules]],
  [grafiekFormule, [letters, grafiekenLezen]],
  [kwFormules, [grafiekFormule, kwadratenWortels]],
  [parabolenTekenen, [kwFormules, grafiekFormule]],
  [rekenen, [vergelijkingen]],
  [lijnen, [rekenen]],
  [opstellen, [lijnen]],
  [snijpunten, [vergelijkingen, lijnen]],
  [kwadratisch, [rekenen]],
  [topSnijpunten, [kwadratisch, kwVergelijkingen]],
  [parabolenEnLijnen, [topSnijpunten, kwVergelijkingen, snijpunten]],
  [verschuiven, [topSnijpunten]],
  [groei, [procenten, rekenen, opstellen]],
  [periodiek, [grafiekenLezen]],
  [machtsverbanden, [kwFormules, vergelijkingen, inhoud]],
  [ongelijkheden, [vergelijkingen, snijpunten]],
  [tweeVariabelen, [lijnen]],
  [kwVergelijkingen, [ontbinden, vergelijkingen]],
  [abcFormule, [kwVergelijkingen, wortels]],
  [handigsteMethode, [abcFormule, kwVergelijkingen]],
  [ongelijkhedenGrafieken, [ongelijkheden, parabolenEnLijnen]],
  [kwOngelijkheden, [ongelijkhedenGrafieken, handigsteMethode, abcFormule]],
  [producten, [keerDelen, kwadratenWortels]],
  [optellenLetters, [producten, negatief]],
  [haakjes, [kwadratisch]],
  [herleiden, [haakjes]],
  [machten, [herleiden]],
  [breukenLetters, [machten, rekenenMetBreuken]],
  [wortels, [breukenLetters, pythagoras]],
  [gelijkvormig, [verhoudingen, pythagoras]],
  [aantonen, [gelijkvormig]],
  [lengtes, [pythagoras, gelijkvormig]],
  [hellingen, [verhoudingen, percentagesBerekenen]],
  [tangens, [hellingen, pythagoras]],
  [sinCos, [tangens]],
  [goniVerhoudingen, [sinCos]],
  [goniRuimte, [goniVerhoudingen, pythagoras, kubusBalk, piramide]],
  [blokjes, [vierkantRechthoek]],
  [kubusBalk, [ruimtefiguren, vierkantRechthoek]],
  [cirkel, [vierkantRechthoek]],
  [veelhoeken, [vierkantRechthoek]],
  [prisma, [kubusBalk]],
  [piramide, [kubusBalk]],
  [veelvlakken, [kubusBalk]],
  [tekenen, [kubusBalk, veelhoeken, cirkel]],
  [soortenHoeken, [lijnenLoodrecht]],
  [hoekenMeten, [soortenHoeken]],
  [hoekenBerekenen, [soortenHoeken]],
  [hoekensom, [hoekenBerekenen]],
  [lengteEenheden, [decimaleGetallen]],
  [omtrekOppervlakte, [lengteEenheden, vierkantRechthoek]],
  [rekenenCirkel, [omtrekOppervlakte, cirkel]],
  [inhoud, [omtrekOppervlakte, kubusBalk]],
  [aanzichten, [lengteEenheden, blokjes]],
  [breuken, [rekenvolgorde]],
  [rekenenMetBreuken, [breuken]],
  [negatief, [rekenvolgorde]],
  [keerDelen, [negatief]],
  [negatieveBreuken, [keerDelen, rekenenMetBreuken]],
  [decimaleGetallen, [rekenvolgorde]],
  [afronden, [decimaleGetallen]],
  [rekenhulpEnSchatten, [afronden]],
  [rekenenInSituaties, [afronden]],
  [kwadratenWortels, [keerDelen, rekenenMetBreuken, decimaleGetallen]],
  [terugrekenen, [procenten]],
  [percentagesBerekenen, [procenten, afronden]],
  [evenredig, [rekenenInSituaties]],
  [tabellen, [procenten, terugrekenen]],
  [misleidend, [procenten, tabellen]],
  [interpoleren, [tabellen, opstellen]],
]);

const DOMAIN = Object.fromEntries(DOMAINS.map((d) => [d.slug, d]));
const TOPICS = DOMAINS.flatMap((d) => d.topics);
const TOPIC = Object.fromEntries(TOPICS.map((t) => [t.slug, t]));
for (const domain of DOMAINS) {
  domain.topics.forEach((t, i) => {
    t.domain = domain;
    t.prev = domain.topics[i - 1] || null;
    t.next = domain.topics[i + 1] || null;
    t.prerequisites = PREREQUISITES.get(t) || [];
    // Een vierde waarde 'uitdaging' maakt van de vraagsoort een uitdaging: extra stof voor wie meer
    // wil. Die telt niet mee voor de voortgang en komt niet vanzelf bij het oefenen, in Mijn stof of
    // in de proeftoets, alleen als de leerling hem zelf kiest. In de catalogus is gen nog null.
    t.skills = t.skills.map(([id, name, gen, soort]) => ({
      id,
      name,
      gen,
      uitdaging: soort === 'uitdaging',
    }));
  });
}
// De vraagsoorten van een onderwerp zonder de uitdagingen: die tellen mee voor de voortgang en
// komen vanzelf bij het oefenen, in Mijn stof en in de proeftoets.
const basis = (skills) => skills.filter((k) => !k.uitdaging);
// Hun nummers: de vraagsoorten die in de stofkeuze kunnen staan.
const STOF_IDS = new Set(TOPICS.flatMap((t) => basis(t.skills).map((k) => k.id)));

// Of alles van een onderwerp er is, zoals de generatoren en de uitleg. In Node altijd. In de
// browser heeft een onderwerp dat nog niet geladen is een functie laad (zie scripts/catalogus.js).
const geladen = (t) => !t.laad;
// Vult een onderwerp uit de catalogus aan met wat er na het laden bij komt.
function aanvullen(t, { default: full }) {
  t.skills.forEach((k, i) => {
    const [id, name, gen] = full.skills[i] || [];
    if (id !== k.id) throw new Error(`${t.slug}: de catalogus past niet bij het onderwerp.`);
    k.gen = gen;
    // De naam staat er al als teksten.js geladen is (zie scripts/catalogus.js).
    if (k.name == null) k.name = name;
  });
  for (const [key, value] of Object.entries(full)) if (!(key in t)) t[key] = value;
  delete t.laad;
}
// Laadt de onderwerpen die nog niet geladen zijn, allemaal tegelijk. Een mislukte download mag je
// opnieuw proberen.
const loading = new Map();
function laadOnderwerpen(topics) {
  return Promise.all(
    topics
      .filter((t) => !geladen(t))
      .map((t) => {
        if (!loading.has(t)) {
          const load = t.laad().then((m) => {
            if (!geladen(t)) aanvullen(t, m);
          });
          loading.set(t, load);
          load.catch(() => {}).then(() => loading.delete(t));
        }
        return loading.get(t);
      }),
  );
}

// Maakt een vraag van een vraagsoort met een seed, en bewaart die seed in de vraag. Zo is elke
// vraag precies te herhalen, bijvoorbeeld bij een foutmelding.
// Een vraag met afronden krijgt na zijn eigen valkuilen ook die voor afronden, en een vraag met een
// vorm van een breuk die voor de vorm.
function makeQuestion(skill, seed = newSeed()) {
  if (!skill.gen) throw new Error(`Vraagsoort ${skill.id} is nog niet geladen.`);
  const q = withSeed(seed, skill.gen);
  // Bij meerkeuze en een tekenvraag zijn er geen getallen om te vereenvoudigen (#41).
  const vorm = q.mc || isDrawing(q) ? [] : vormTraps(q.fields);
  const eigen = [...(q.traps ?? []), ...roundTraps(q.fields)];
  // Bij een uitdrukking naast een getal bestaat een valkuil voor de vorm soms al (#336). Die blijft dan.
  const traps = [...eigen, ...vorm.filter((t) => !eigen.some((e) => e.id === t.id))];
  return { ...q, ...(traps.length ? { traps } : {}), seed };
}

export { DOMAINS, DOMAIN, STOF_IDS, TOPICS, TOPIC, basis, makeQuestion, geladen, laadOnderwerpen };
