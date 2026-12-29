// Het vak in het tabblad Stappen van de Rekenhulp (#32, #393): de tussenstappen van de leerling, een stap per regel.
// Hier staat wat bij elke vraag hoort: hoe de site de regels leest ("Zo lees ik het") en Neem over, dat de laatste regel
// letterlijk in een antwoordveld zet. Het nakijken van de regels bij een vergelijking staat apart in tussenstappen.js,
// dat alleen laadt met de onderwerpen die het gebruiken.
//
// Dit bestand laadt pas als de leerling het tabblad Stappen opent (ui/rekenhulp-stappen.js), of met een onderwerp dat
// tussenstappen nakijkt. Geen DOM: de tests draaien het in Node.
import { parseNum } from './answers.js';
import { BEREKENING } from './math.js';
import { esc, T, wortel } from './typeset.js';
import {
  leesUitdrukking as lees,
  uitdrukkingHTML as html,
  uitdrukkingZeg as zeg,
  ontbondenFout,
  NIET_ONTBONDEN,
} from './uitdrukking.js';

// De regels in het vak, zonder lege regels. Anders dan bij een uitdrukking (#319) knipt = een regel niet in
// stappen: een regel is één stap.
const regels = (raw) =>
  String(raw ?? '')
    .split('\n')
    .map((r) => r.trim())
    .filter(Boolean);

// Een regel bestaat uit delen met of ertussen: x - 1 = 0 of x - 5 = 0, ook met ∨ of v.
const OF = /\s*∨\s*|\s+(?:of|v|V)\s+/;
// Of er in een deel een andere letter staat dan de letters van de vraag (letters, zoals 'x'), zoals D, a of T.
// Een hoofdletter telt als andere letter, ook X: zo is T = 25 bij de onbekende t geen vergelijking in t.
const vreemd = (d, letters) =>
  /[a-z]/i.test(
    [...String(letters)].reduce((s, l) => s.split(l).join(''), d.replace(/wortel|sqrt/gi, '')),
  );
// Kan de site één kant van een regel lezen, met alleen de letters van de vraag?
// exponent is de letter die na ^ mag, zoals t in 40 · 1,5^t (#104), of leeg.
const leesbaar = (s, letters, exponent) => !vreemd(s, letters) && lees(s, exponent);

// Een kant met alleen een derdemachtswortel van een getal, zoals ∛-10, -∛10 of ∛(27/8) (#104). Een uitdrukking kent
// ∛ niet, want die rekent exact, dus dit staat apart. Alleen bij een vraag met x³ (derde). Geeft { min, binnen, los }:
// of er een min voor staat, wat onder de wortel staat en of dat zonder haakjes is. Null als het iets anders is.
// Er mag ook een + voor staan, want zo leest het nakijken ±∛10.
const DERDE = /^\s*([-−–‒+]?)\s*∛\s*(?:\((.+)\)|([-−–‒]?\s*\d+(?:[.,]\d+)?))\s*$/;
function derdemachtswortel(s) {
  const m = DERDE.exec(s),
    binnen = m && leesbaar(m[2] ?? m[3], '');
  return binnen ? { min: !!m[1] && m[1] !== '+', binnen, los: m[2] === undefined } : null;
}
const derdeHTML = ({ min, binnen, los }) =>
  `${min ? '−' : ''}${wortel(`${html(binnen.boom)}${los ? '' : '<span class="sr"> einde wortel</span>'}`, true)}`;
const derdeZeg = ({ min, binnen }) =>
  `${min ? 'min ' : ''}derdemachtswortel van ${zeg(binnen.boom)}`;

// Een regel zoals de site hem leest, in wiskundezetting, met ∨ tussen de delen. Kan de site een deel niet lezen,
// zoals gewone tekst, een andere letter of een rekensom met %, dan staat de hele regel er gewoon als tekst. Zo maakt
// het van "ik denk 3 of 4" geen ∨. Veilig als HTML: html maakt het uit de boom, en tekst gaat door esc. Met derde
// leest hij ook een derdemachtswortel.
function regelHTML(regel, letters = 'x', derde = false, exponent) {
  const delen = regel.split(OF).map((d) => d.split(/(=|≈)/));
  // Een kant met alleen een hoofdletter, zoals de S van S = 5t + 60, blijft een hoofdletter. In een berekening maakt
  // het lezen er een kleine letter van, dus dan staat de regel er als tekst.
  const hoofd = (s) => /^[A-Z]$/.test(s.trim()) && String(letters).includes(s.trim());
  const wortel3 = (s) => derde && derdemachtswortel(s);
  const kan = (s) => hoofd(s) || wortel3(s) || (!/[A-Z]/.test(s) && leesbaar(s, letters, exponent));
  const kant = (s) => {
    const w = wortel3(s);
    return hoofd(s) ? T(s.trim()) : w ? derdeHTML(w) : html(lees(s, exponent).boom);
  };
  if (delen.some((d) => d.some((s, i) => i % 2 === 0 && !kan(s)))) return esc(regel);
  return delen.map((d) => d.map((s, i) => (i % 2 ? ` ${s} ` : kant(s))).join('')).join(' ∨ ');
}
// Hoe een schermlezer een regel voorleest, zodat je hoort hoe de site hem leest. Een regel die de site niet kan
// lezen, leest hij voor zoals hij er staat.
function regelZeg(regel, letters = 'x', derde = false, exponent) {
  const delen = regel.split(OF).map((d) => d.split(/=|≈/));
  const wortel3 = (s) => derde && derdemachtswortel(s);
  if (delen.some((d) => d.some((s) => !wortel3(s) && !leesbaar(s, letters, exponent)))) return regel;
  const kant = (s) => (wortel3(s) ? derdeZeg(wortel3(s)) : zeg(lees(s, exponent).boom));
  return delen.map((d) => d.map(kant).join(' is ')).join(' of ');
}

// Wat onder het vak staat ("Zo lees ik het"): elke regel zoals de site hem leest. Het zichtbare deel is voor een
// schermlezer verborgen; die hoort de laatste regel in woorden, want daar typt de leerling.
function zien(raw, letters = 'x', derde = false, exponent) {
  const lijst = regels(raw);
  if (!lijst.length) return '';
  const rijen = lijst
    .map((r) => `<span class="uitdr-stap">${regelHTML(r, letters, derde, exponent)}</span>`)
    .join('');
  return `<span aria-hidden="true"><span class="muted">Zo lees ik het:</span> ${rijen}</span><span class="sr">Zo lees ik regel ${lijst.length}: ${esc(regelZeg(lijst[lijst.length - 1], letters, derde, exponent))}.</span>`;
}

// Neem over in het tabblad Stappen: zet wat er op de laatste regel staat in een antwoordveld, letterlijk. De site
// rekent niets uit, schrijft niets om en rondt niets af, en kijkt niet na.
//
// velden zijn de antwoordvelden van de vraag, in volgorde: { naam, waarde, punt, soort, eenheid }. naam is wat vlak
// voor de laatste = in de tekst voor het veld staat (stapNaam in ui/question-form.js), zoals x, x^2 of AB, of '' bij
// een veld zonder naam. soort is 'getal' (ook als het ontbreekt), 'berekening', 'formule', 'product' (een
// ontbinding, #337: die krijgt alleen een product), of 'keuze' bij een
// keuzelijst of een tekening: die vult het nooit. punt is een coördinaat, en eenheid de tekst achter het veld, zoals cm.
//
// Er zijn twee manieren:
// - Met namen: elk deel van de regel is naam = getal, en de naam is die van een veld. x = 1 of x = −4 zet 1 en −4
//   in de twee velden voor x. Staat er meer dan één = in, zoals AB = √25 = 5, dan telt wat na de laatste staat.
// - Zonder naam: wat na de laatste = staat, of de hele regel zonder =, komt in het gekozen veld (doel, het veld dat
//   de leerling koos, zoals bij het tabblad Rekenen). Zo zet 50 : 100 · 20 = 10 het getal 10 in dat veld. Dat kan
//   alleen als de regel niet over een letter van de vraag gaat: 3x = 15 en AB² = 25 zijn nog geen antwoord voor x
//   of AB, en D = 25 hoort niet in het veld voor x.
// Geeft { vul: [[veld, tekst], ...] }, of { reden } in gewone taal als de regel niet past. Dan vult het niets in.
//
// opties is de onbekende (zoals 'x' of 't') bij een vraag met tussenstappen die worden nagekeken (zie TS), of
// { x, doel }: x de onbekende of null, en doel het nummer van het gekozen veld.
// Hoofdletters tellen: T kan de temperatuur zijn en t de tijd.
const naamVan = (s) =>
  String(s ?? '')
    .replace(/\s+/g, '')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');
const toonNaam = (s) => s.trim().replace(/-/g, '−');
const isNaam = (s) => /^[a-z]{1,2}(\^2)?$/i.test(s);
const vulbaar = (v) => v && (v.soort ?? 'getal') !== 'keuze';

// Een eenheid achter het getal mag, als die ook achter het veld staat: 12 cm in een veld met cm erachter wordt 12.
// Een andere eenheid blijft staan, en dan is het geen getal. Een eenheid met per, zoals km per uur, telt alleen in
// zijn geheel: 12 km is een afstand en geen snelheid.
function zonderEenheid(t, eenheid = '') {
  const achter = String(eenheid).trim();
  const [, e, per] =
    /^([a-z%°€][a-z0-9²³^]*)(?:(?:\s+per\s+|\s*\/\s*)([a-z][a-z0-9²³^]*))?/i.exec(achter) ?? [];
  if (!e) return t;
  const kaal = (u) => u.replace(/\^/g, '').replace(/²/g, '2').replace(/³/g, '3');
  const gelijk = (u) => kaal(u) === kaal(e) || u === { euro: '€', graden: '°' }[e];
  let s = t.trim();
  if (e === 'euro' && s.startsWith('€')) s = s.slice(1).trim();
  const m = /^(.*\d)\s*([a-z%°€][a-z0-9²³^]*)(?:(?:\s+per\s+|\s*\/\s*)([a-z][a-z0-9²³^]*))?$/i.exec(
    s,
  );
  const past = m && gelijk(m[2]) && (per ? !!m[3] && kaal(m[3]) === kaal(per) : !m[3]);
  return past ? m[1].trim() : s;
}

// Een veld voor een formule (#336) heeft als naam de letter links van = en als letter die van rechts. Het krijgt wat
// er achter y = staat, of de hele regel als die de letter van de formule heeft. Een getal alleen met y = ervoor, en
// niet als een ander veld ook y heet: L = 914 is dan de uitkomst en geen formule.
function formuleUit(regel, velden, v) {
  const kanten = regel.split(/=|≈/).map((k) => k.trim());
  const metNaam = kanten.length === 2 && [v.naam, v.functie].includes(naamVan(kanten[0]));
  if (kanten.length > 1 && !metNaam) return null;
  const R = kanten[kanten.length - 1];
  if (!R || !leesbaar(R, v.letter, v.exponent)) return null;
  const andere = velden.some((w) => w !== v && w.naam === v.naam);
  return R.includes(v.letter) || (metNaam && !andere) ? R : null;
}

// Een veld voor een ontbinding (#337) krijgt wat er achter de laatste = staat, als dat een product is.
// Zo komt van 3 + -7 = -4 niet -4 in het veld.
function productUit(regel) {
  const R = regel.split(/=|≈/).pop().trim(),
    r = R && lees(R);
  return r && !NIET_ONTBONDEN[ontbondenFout(r)] ? R : null;
}

function overnemen(raw, velden, opties) {
  const o = typeof opties === 'object' && opties ? opties : { x: opties ?? 'x' };
  const x = o.x || null;
  const regel = regels(raw).pop();
  if (!regel) return { reden: 'Er staat nog niets in je tussenstappen.' };
  const p = velden.findIndex((v) => v.soort === 'product');
  if (p >= 0) {
    const waarde = productUit(regel);
    return waarde
      ? { vul: [[p, waarde]] }
      : {
          reden:
            'De laatste regel is nog geen ontbinding. Overnemen kan met een regel die een product met haakjes is.',
        };
  }
  const f = velden.findIndex((v) => v.soort === 'formule');
  if (f >= 0) {
    const v = velden[f],
      waarde = formuleUit(regel, velden, v);
    if (waarde) return { vul: [[f, waarde]] };
    // Een ander veld, zoals een uitkomst bij de formule, gaat zoals altijd.
    velden = velden.map((w) => (w === v ? { soort: 'keuze' } : w));
    if (!velden.some(vulbaar))
      return {
        reden: `De laatste regel is nog geen formule. Overnemen kan met een regel zoals ${v.functie ? `${v.functie} = 2(x + 1)^2 - 3` : v.exponent ? `${v.naam} = 7 · 3^${v.exponent}` : `${v.naam} = 2${v.letter} + 1`}.`,
      };
  }
  if (!velden.some(vulbaar))
    return { reden: 'Bij deze vraag is er geen veld om iets in te zetten.' };
  // Hoe een regel met een naam eruitziet, met de naam van de onbekende of anders van het eerste veld.
  const voorbeeldNaam = x ?? velden.find((v) => v.naam)?.naam;
  const twee = voorbeeldNaam && velden.filter((v) => v.naam === voorbeeldNaam).length > 1;
  const zoals = voorbeeldNaam
    ? `${toonNaam(voorbeeldNaam)} = 3${twee ? `, of ${voorbeeldNaam} = 1 of ${voorbeeldNaam} = 5` : ''}`
    : '';
  if (regel.includes('±'))
    return {
      reden: `Op de laatste regel staat ±. ${voorbeeldNaam ? `Schrijf de oplossingen apart, zoals ${voorbeeldNaam} = 1 of ${voorbeeldNaam} = 5.` : 'Reken het eerst uit.'}`,
    };
  if (/[<>≤≥]/.test(regel))
    return {
      reden: `Op de laatste regel staat een ongelijkheid. Overnemen kan alleen met ${x ? `oplossingen, zoals ${x} = 1 of ${x} = 5` : 'een getal of een berekening'}.`,
    };
  const uit = metNamen(regel, velden, x, zoals);
  if (uit.vul) return uit;
  return zonderNaam(regel, velden, x) ? losOvernemen(regel, velden, o.doel) : uit;
}

// Met namen: elk deel is naam = getal (zie overnemen).
function metNamen(regel, velden, x, zoals) {
  const nogGeen = `De laatste regel is nog geen ${x ? 'oplossing' : 'antwoord'}. ${zoals ? `Overnemen kan met een regel zoals ${zoals}.` : 'Overnemen kan met alleen het antwoord, of met een berekening met het antwoord achter de =.'}`;
  const per = new Map();
  for (const deel of regel.split(OF)) {
    const kanten = deel.split(/=|≈/).map((k) => k.trim());
    if (kanten.length < 2) return { reden: nogGeen };
    const L = kanten[0];
    const naam = naamVan(L);
    const plek = velden.find((v) => v.naam && naamVan(v.naam) === naam);
    const R = zonderEenheid(kanten[kanten.length - 1], plek?.eenheid);
    // Een naam is een of twee letters, eventueel met een kwadraat, zoals x, t, AB of x^2, of de naam van een veld,
    // zoals lengte.
    if (!(isNaam(naam) || plek) || !R || /[a-z]/i.test(R)) return { reden: nogGeen };
    if (Number.isNaN(parseNum(R)))
      return {
        reden: `Op de laatste regel staat ${toonNaam(L)} = ${R}. Dat is nog geen getal. Reken het eerst uit, dan kun je het overnemen.`,
      };
    if (!per.has(naam)) per.set(naam, { L: toonNaam(L), waarden: [] });
    per.get(naam).waarden.push(R);
  }
  const vul = [],
    al = []; // Oplossingen die al in een veld staan.
  for (const [naam, { L, waarden }] of per) {
    const plekken = velden.flatMap((v, i) => (v.naam && naamVan(v.naam) === naam ? [i] : []));
    if (!plekken.length) {
      const metX = !!x && velden.some((v) => naamVan(v.naam) === x);
      // Een andere kleine letter is waarschijnlijk de onbekende met een andere naam. D = 25 is wat anders.
      if (/^[a-z]$/.test(naam) && naam !== x && metX)
        return { reden: `In deze vraag heet de onbekende ${x}, niet ${L}.` };
      if (naam === x && velden.some((v) => v.punt))
        return {
          reden: `Deze vraag vraagt om punten, met een ${x}- en een y-coördinaat. Welke ${x} bij welk punt hoort, vul je zelf in.`,
        };
      return { reden: `Er is geen antwoordveld voor ${L}. Vul je antwoord zelf in.` };
    }
    // Dezelfde oplossing telt één keer, ook anders geschreven, zoals 1 en 1,0.
    let nieuw = waarden.filter(
      (w, k) => waarden.findIndex((v) => parseNum(v) === parseNum(w)) === k,
    );
    if (nieuw.length > plekken.length)
      return {
        reden: `Op de laatste regel staan ${nieuw.length} oplossingen voor ${L}, maar er ${plekken.length === 1 ? 'is één veld' : `zijn ${plekken.length} velden`} voor ${L}.`,
      };
    // Minder getallen dan velden, zoals één oplossing bij twee velden: dan in de lege velden, behalve wat er al
    // staat. Zo vult twee keer Neem over niet twee velden met hetzelfde getal.
    let doel = plekken;
    if (nieuw.length < plekken.length) {
      const staat = plekken.map((i) => parseNum(velden[i].waarde ?? ''));
      al.push(...nieuw.filter((w) => staat.includes(parseNum(w))).map((w) => `${L} = ${w}`));
      nieuw = nieuw.filter((w) => !staat.includes(parseNum(w)));
      doel = plekken.filter((i) => !String(velden[i].waarde ?? '').trim());
      if (doel.length < nieuw.length)
        return {
          reden: `De velden voor ${L} zijn al ingevuld. Maak eerst een veld leeg, of zet alle oplossingen op de laatste regel.`,
        };
    }
    nieuw.forEach((w, k) => vul.push([doel[k], w]));
  }
  if (!vul.length)
    return { reden: `${al.join(' en ')} ${al.length === 1 ? 'staat' : 'staan'} er al.` };
  return { vul: vul.sort((a, b) => a[0] - b[0]) };
}

// Staat er in dit stuk voor een = een onbekende met een coëfficiënt of in een uitdrukking, zoals 4p, s + 1, √x, AB²
// of 2 · lengte? Dan is wat achter de = staat niet de waarde die de leerling als antwoord opschreef. Een naam alleen,
// zoals p, KL, opp of f(3), en een berekening met getallen en eenheden mogen wel. Bij twijfel is het een onbekende.
function metOnbekende(kant) {
  const s = kant
    .trim()
    .replace(/∠\s*|^hoek\s+/gi, '')
    .replace(/^[a-z ]{3,}:/i, '')
    // Een eenheid achter een getal is geen onbekende. m, g en l alleen met een spatie ervoor, want 4m kan 4 · m zijn.
    .replace(/(\d)\s*(?:mm|cm|dm|km|kg|ml)(?:\^?[23]|[²³])?(?![a-z])/gi, '$1')
    .replace(/(\d)\s+[mgl](?:\^?[23]|[²³])?(?![a-z])/g, '$1')
    .replace(/(?:wortel|sqrt|sin|cos|tan)(?:\^?-1|⁻¹)?/gi, '√')
    .trim();
  if (/^(?:[a-z]+(?:_[a-z0-9]+)?|[a-z]\(\s*[-−]?\d+(?:,\d+)?\s*\))$/i.test(s)) return false;
  return (
    /(^|[^a-z])[a-z]([^a-z]|$)/i.test(s) || // Een losse letter.
    /\d[a-z]|\d\s*[a-z]{2}(?![a-z])/i.test(s) || // Een getal ervoor, zoals 2KL of 2 KL.
    /[a-z]\)*\s*[-+−·*/:×÷^²³]|[-+−·*/:×÷√]\s*\(*\s*[a-z]/i.test(s) // In een berekening.
  );
}

// Mag de regel zonder naam in het gekozen veld? Alleen een regel zonder of, zonder onbekende voor een = (zie
// metOnbekende), waarvan het begin niet over een letter van de vraag gaat (de onbekende en de namen van de velden van
// een of twee letters), en geen losse naam is als de velden namen hebben.
function zonderNaam(regel, velden, x) {
  if (regel.split(OF).length > 1) return false;
  const kanten = regel.split(/=|≈/);
  const L = kanten[0].trim();
  if (kanten.slice(0, -1).some(metOnbekende)) return false;
  const namen = velden.filter((v) => v.naam).map((v) => naamVan(v.naam));
  if (kanten.length > 1 && namen.length && isNaam(naamVan(L))) return false;
  const letters = new Set([...namen.filter(isNaam).join('').replace(/\^2/g, ''), ...(x ?? '')]);
  return ![...L].some((c) => letters.has(c));
}

// Zonder naam: wat na de laatste = staat, of de hele regel, in het gekozen veld. Een getalveld krijgt alleen een
// getal; een veld voor een berekening ook een berekening.
function losOvernemen(regel, velden, doel) {
  const kanten = regel.split(/=|≈/);
  const na = kanten[kanten.length - 1].trim();
  if (!na) return { reden: 'Na de laatste = staat nog niets.' };
  let i = vulbaar(velden[doel]) ? doel : velden.findIndex((v) => vulbaar(v) && !v.waarde?.trim());
  if (i < 0) i = velden.findIndex(vulbaar);
  const v = velden[i];
  if (v.soort === 'berekening') {
    const kan = BEREKENING.lees ? BEREKENING.lees(na) : /\d/.test(na);
    if (!kan)
      return {
        reden: `${kanten.length > 1 ? `Na de laatste = staat ${na}` : `Op de laatste regel staat ${na}`}. Dat is geen berekening die in dit veld past.`,
      };
    return { vul: [[i, na]] };
  }
  const t = zonderEenheid(na, v.eenheid);
  if (Number.isNaN(parseNum(t)))
    return {
      reden: `${kanten.length > 1 ? `Na de laatste = staat ${na}` : `Op de laatste regel staat ${na}`}. Dat is nog geen getal. Reken het eerst uit.`,
    };
  return { vul: [[i, t]] };
}

export {
  regels,
  OF,
  vreemd,
  derdemachtswortel,
  regelHTML,
  regelZeg,
  zien,
  overnemen,
  zonderEenheid,
};
