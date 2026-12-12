// De geodriehoek (#399): een eigen tekening van een geodriehoek, om hoeken te meten en te tekenen. Dit bestand tekent
// alleen, in pixels op het scherm (y omlaag), zonder DOM. hoekfiguren.js legt hem over een hoek (meetHoek), en
// tekenvragen.js gebruikt hem bij het tekenen van een hoek (hoektekenen). Het staat apart, zodat geen van die twee de
// code van de ander hoeft te laden.
//
// Hoe hij eruitziet: een gelijkbenige rechthoekige driehoek, met het 0-punt midden op de lange zijde. Rond het 0-punt
// loopt een gradenboog van 0 tot 180, met een streepje per graad, een langer streepje bij elke vijf graden en het
// langst bij elke tien. Bij een streepje horen twee getallen, samen 180: als de driehoek naar boven wijst, begint de
// buitenste rij rechts met 0 en de binnenste rij links. Op de geodriehoek zelf staan ze bij elke dertig graden, want
// meer past er niet; in de uitsnede staan ze bij elke tien. Welke rij bij een been met 0 begint, hangt dus af van de
// kant waarop hij ligt, net als bij een echte geodriehoek.
//
// Een plek op de gradenboog is d graden vanaf het been waar de lange zijde langs ligt (d = 0 bij dat been). De richting
// van het been is a graden, tegen de klok in vanaf rechts. Met kant = 1 ligt de gradenboog tegen de klok in vanaf het
// been, met kant = -1 met de klok mee.
//
// Op het scherm van een telefoon is de gradenboog te klein om op 1 graad af te lezen. Daarom is er een uitsnede: een
// stuk van de gradenboog, vergroot tot 12 pixels per graad, met de getallen rechtop. Zie uitsnede() onderaan.

const rad = (g) => (g * Math.PI) / 180;
const r1 = (n) => String(Math.round(n * 10) / 10);
// Een punt op afstand r van O, in de richting van g graden (tegen de klok in vanaf rechts), op het scherm.
const naar = (O, g, r) => [O[0] + r * Math.cos(rad(g)), O[1] - r * Math.sin(rad(g))];
const xy = (p) => `${r1(p[0])} ${r1(p[1])}`;
// De getallen bij d graden vanaf het been: [buitenste rij, binnenste rij].
const getallen = (kant, d) => {
  const b = kant > 0 ? d : 180 - d;
  return [b, 180 - b];
};
// De doorzichtige kleur van de geodriehoek. fill-opacity als attribuut, want de CSS zet die niet.
const VLAK = 'class="sf" fill-opacity="0.6"';
// De lengte van een streepje bij d graden, in pixels.
const streep = (d, kort, mid, lang) => (d % 10 === 0 ? lang : d % 5 === 0 ? mid : kort);

// De geodriehoek over een hoek. O is het 0-punt (het hoekpunt) in pixels, h de halve lange zijde en R de straal van de
// gradenboog, ook in pixels. R mag niet groter zijn dan 0,7 · h, anders valt de gradenboog buiten de driehoek.
// venster: [d0, d1], het stuk dat de uitsnede vergroot; dat krijgt een gestippelde rand. Is R kleiner dan 70 pixels,
// dan passen er geen getallen bij de gradenboog: lees dan af in de uitsnede.
function geodriehoek({ O, a, kant = 1, h, R, venster }) {
  const metGetallen = R >= 70;
  const hoeken = [naar(O, a, h), naar(O, a + kant * 90, h), naar(O, a + 180, h)],
    rand = `M${hoeken.map(xy).join('L')}Z`;
  let fijn = '',
    grof = '',
    tekst = '';
  for (let d = 0; d <= 180; d++) {
    const g = a + kant * d,
      l = streep(d, 3.5, 6, 9),
      p = `M${xy(naar(O, g, R))}L${xy(naar(O, g, R - l))}`;
    if (l > 3.5) grof += p;
    else fijn += p;
    // Hier staan de getallen bij elke dertig graden: bij elke tien passen ze niet naast elkaar. Lees af in de
    // uitsnede, die er wel elke tien graden twee heeft.
    if (!metGetallen || d % 30) continue;
    // Klein en met de voet naar het 0-punt, zoals op een echte geodriehoek. Een getal dat dan op zijn kop zou staan,
    // draait een halve slag. 0 en 180 schuiven iets naar binnen, anders vallen ze op het been.
    const gt = a + kant * (d === 0 ? 4 : d === 180 ? 176 : d);
    getallen(kant, d).forEach((n, rij) => {
      const r = R - 16 - rij * 12,
        p = naar(O, gt, r);
      let draai = 90 - gt;
      while (draai > 180) draai -= 360;
      while (draai <= -180) draai += 360;
      if (Math.abs(draai) > 90) draai += 180;
      tekst += `<text class="tb" text-anchor="middle" transform="translate(${xy(p)}) rotate(${r1(draai)}) scale(0.9)" y="4">${n}</text>`;
    });
  }
  // Het 0-punt: een streepje loodrecht op de lange zijde.
  const nul = `<path class="a2" d="M${xy(O)}L${xy(naar(O, a + kant * 90, 10))}"/>`;
  let kader = '';
  if (venster) {
    const [d0, d1] = venster.map((d) => Math.max(-3, Math.min(183, d))),
      buiten = R + 4,
      binnen = R - 30,
      boog = (r, van, tot) =>
        `A${r1(r)} ${r1(r)} 0 0 ${(tot - van) * kant > 0 ? 0 : 1} ${xy(naar(O, a + kant * tot, r))}`;
    kader = `<path class="hl" fill="none" d="M${xy(naar(O, a + kant * d0, buiten))}${boog(buiten, d0, d1)}L${xy(naar(O, a + kant * d1, binnen))}${boog(binnen, d1, d0)}Z"/>`;
  }
  return `<path ${VLAK} d="${rand}"/><path class="a2" d="${rand}"/>${nul}<path class="gl gr" d="${fijn}"/><path class="ax" d="${grof}"/>${tekst}${kader}`;
}

// De uitsnede: een stuk van de gradenboog, vergroot, met het midden (midden, in graden vanaf het been) bovenaan. Zo
// lopen de streepjes bijna verticaal en staan de getallen rechtop. Het vak staat op (x, y), w breed en UIT_H hoog.
// benen: [{ d, cls }], benen door het hoekpunt die door dit stuk gaan, van net onder de streepjes tot de rand, zodat ze
// niet door de getallen lopen, zoals { d: 0, cls: 's' } voor het been langs de
// lange zijde. stip: { d, cls }, een stip op de gradenboog. Geef je midden niet (null), dan staat er alleen leeg, een
// tekst in het midden.
const PER_GRAAD = 12,
  UIT_H = 118,
  UIT_R = (PER_GRAAD * 180) / Math.PI,
  UIT_TOP = 28;
// Hoeveel graden de uitsnede naar elke kant laat zien.
const halfVenster = (w) => w / 2 / PER_GRAAD;
// Waar een punt van de uitsnede (in pixels vanaf de linkerbovenhoek van het vak) op de gradenboog ligt, in graden.
function uitGraden(w, kant, midden, px, py) {
  const psi = (Math.atan2(UIT_TOP + UIT_R - py, px - w / 2) * 180) / Math.PI;
  return midden + kant * (psi - 90);
}
// Het midden van de uitsnede bij een plek op de gradenboog: het tiental dat het dichtst bij ligt. Zo staan er altijd
// drie tientallen in beeld, en verspringt het beeld niet bij elke graad.
const uitMidden = (d) => Math.max(0, Math.min(180, Math.round(d / 10) * 10));
function uitsnede({ x, y, w, kant = 1, midden, benen = [], stip, leeg = '' }) {
  const C = [w / 2, UIT_TOP + UIT_R],
    p = (d, r) => naar(C, 90 + kant * (d - midden), r);
  let o = `<rect ${VLAK} x="0" y="0" width="${w}" height="${UIT_H}"/>`;
  if (midden == null)
    o += `<text class="tk" text-anchor="middle" x="${r1(w / 2)}" y="${r1(UIT_H / 2 + 4)}">${leeg}</text>`;
  else {
    const span = halfVenster(w) + 1,
      van = Math.max(0, Math.ceil(midden - span)),
      tot = Math.min(180, Math.floor(midden + span));
    let fijn = '',
      grof = '',
      tekst = '';
    for (let d = van; d <= tot; d++) {
      const l = streep(d, 9, 16, 24),
        s = `M${xy(p(d, UIT_R))}L${xy(p(d, UIT_R - l))}`;
      if (l > 9) grof += s;
      else fijn += s;
      if (d % 10) continue;
      // Bij 0 en 180 ligt het been op het streepje: daar staan de getallen naast het streepje, aan de kant van de
      // gradenboog.
      const rand = d === 0 ? 1 : d === 180 ? -1 : 0,
        opzij = rand ? Math.sign(p(d + rand, UIT_R)[0] - p(d, UIT_R)[0]) : 0;
      getallen(kant, d).forEach((n, rij) => {
        const q = p(d, UIT_R - 38 - rij * 20);
        tekst += `<text class="tn" text-anchor="${opzij ? (opzij > 0 ? 'start' : 'end') : 'middle'}" x="${r1(q[0] + 5 * opzij)}" y="${r1(q[1] + 4.5)}">${n}</text>`;
      });
    }
    // De rand van de gradenboog, van het eerste tot het laatste streepje.
    const a0 = p(van, UIT_R),
      a1 = p(tot, UIT_R);
    o += `<path class="ax" fill="none" d="M${xy(a0)}A${r1(UIT_R)} ${r1(UIT_R)} 0 0 ${kant > 0 ? 0 : 1} ${xy(a1)}"/><path class="ax" d="${grof}"/><path class="ax" d="${fijn}"/>${tekst}`;
    for (const b of benen)
      if (Math.abs(b.d - midden) <= span)
        o += `<path class="${b.cls}" d="M${xy(p(b.d, UIT_R - 28))}L${xy(p(b.d, UIT_R + 60))}"/>`;
    if (stip && Math.abs(stip.d - midden) <= span) {
      const q = p(stip.d, UIT_R);
      o += `<circle class="${stip.cls || 'dot'}" cx="${r1(q[0])}" cy="${r1(q[1])}" r="5"/>`;
    }
    // Het woord staat links, tenzij daar op die hoogte een been loopt: dan staat het rechts.
    const beenLinks = benen.some(
      (b) =>
        Math.abs(b.d - midden) <= span &&
        w / 2 - (UIT_TOP + UIT_R - 11) * Math.tan(rad(kant * (b.d - midden))) < 72,
    );
    o += `<text class="tk" text-anchor="${beenLinks ? 'end' : 'start'}" x="${beenLinks ? w - 6 : 6}" y="14">vergroot</text>`;
  }
  return `<svg x="${r1(x)}" y="${r1(y)}" width="${w}" height="${UIT_H}" viewBox="0 0 ${w} ${UIT_H}">${o}<rect class="gl gr" fill="none" x="0.5" y="0.5" width="${w - 1}" height="${UIT_H - 1}"/></svg>`;
}

// De maten van een geodriehoek over een hoek, in de eenheid van de figuur: de halve lange zijde h, de straal R van de
// gradenboog en de lengte van een been, net iets langer dan h, zodat het onder de geodriehoek uit steekt.
const GEO = { h: 3, R: 2.05, been: 3.35 };

// Waar een been door de gradenboog gaat, d graden vanaf het eerste been, in zinnen voor een schermlezer: de twee
// getallen bij dat streepje, en of het tussen het eerste been en de streep van 90 ligt of erachter. Dat zie je ook in
// de figuur, en het zegt niet welk van de twee getallen de hoek is. wie is het been, zoals 'Het andere been', en eerste
// het eerste been, zoals 'been AB'.
function opDeBoog(d, wie, eerste) {
  return [
    d === 90
      ? `${wie} gaat door de gradenboog bij 90, op allebei de rijen.`
      : `${wie} gaat door de gradenboog bij ${Math.min(d, 180 - d)} op de ene rij en ${Math.max(d, 180 - d)} op de andere rij.`,
    d < 90
      ? `Dat is tussen ${eerste} en de streep van 90 in het midden.`
      : d > 90
        ? `Dat is voorbij de streep van 90 in het midden, verder van ${eerste} af.`
        : '',
  ].filter(Boolean);
}

export {
  GEO,
  geodriehoek,
  uitsnede,
  uitGraden,
  uitMidden,
  halfVenster,
  getallen,
  naar,
  opDeBoog,
  UIT_H,
};
