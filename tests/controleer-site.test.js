// De controle na het online zetten (scripts/controleer-site.js) probeert het een paar keer opnieuw.
// De controle zelf draait in de browsertest tegen de lokale server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { herhaal } from '../scripts/controleer-site.js';

const stil = { pauze: 0, meld: () => {} };
const uitslagen = (...lijst) => {
  let keer = 0;
  const controle = async () => {
    const x = lijst[Math.min(keer++, lijst.length - 1)];
    if (x instanceof Error) throw x;
    return x;
  };
  return { controle, keer: () => keer };
};

test('een controle die klopt, draait één keer', async () => {
  const u = uitslagen([]);
  assert.deepEqual(await herhaal(u.controle, stil), []);
  assert.equal(u.keer(), 1);
});

test('een fout die vanzelf overgaat, ook een verzoek dat mislukt, telt niet', async () => {
  const u = uitslagen(new Error('/over: geen antwoord'), ['/api/tel gaf 503'], []);
  assert.deepEqual(await herhaal(u.controle, stil), []);
  assert.equal(u.keer(), 3);
});

test('een fout die blijft, komt er na drie keer uit', async () => {
  const u = uitslagen(['/over gaf 500']);
  assert.deepEqual(await herhaal(u.controle, stil), ['/over gaf 500']);
  assert.equal(u.keer(), 3);
});
