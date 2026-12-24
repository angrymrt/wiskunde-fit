// Hulpen voor de onderwerpen die met eenheden en maten rekenen: de lengte-eenheden, de notatie van getallen en
// optellen en vermenigvuldigen zonder afrondfouten.
import { rd, d } from './math.js';
import { group } from './topics/shared.js';

export const LENGTE = ['km', 'hm', 'dam', 'm', 'dm', 'cm', 'mm'];
// Voluit, voor de tekst achter het veld, een hint en een valkuil: T zet een losse m daar cursief.
export const NAAM = [
  'kilometer',
  'hectometer',
  'decameter',
  'meter',
  'decimeter',
  'centimeter',
  'millimeter',
];

// Een getal met een komma, en vanaf 10 000 een spatie per drie cijfers.
export const g = (x) => group(d(x));
// x keer 10^e, zonder de afrondfouten van kommagetallen.
export const tien = (x, e) => rd(e < 0 ? x / 10 ** -e : x * 10 ** e, 9);
export const macht = (n) => g(10 ** Math.abs(n));
export const som = (xs) =>
  rd(
    xs.reduce((t, x) => t + x, 0),
    6,
  );
export const keer = (...xs) =>
  rd(
    xs.reduce((t, x) => t * x, 1),
    6,
  );
// Reken x van lengte-eenheid i om naar lengte-eenheid j, met de berekening erbij: 3,5 km = 3,5 · 1000 m = 3500 m.
export const lengteOm = (x, i, j) =>
  `${g(x)} ${LENGTE[i]} = ${g(x)} ${j > i ? '*' : ':'} ${macht(j - i)} ${LENGTE[j]} = ${g(tien(x, j - i))} ${LENGTE[j]}`;
