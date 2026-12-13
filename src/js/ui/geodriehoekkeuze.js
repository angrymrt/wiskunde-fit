// De knoppen bij een driehoek die je meet (#399): ze leggen de geodriehoek bij een ander hoekpunt. De figuur staat
// al helemaal in de vraag (meetDriehoek in hoekfiguren.js); hier wisselt alleen welke laag je ziet. main.js laadt
// dit bestand pas als zo'n vraag op het scherm staat, en roept na elke render() synchroniseer() aan.
import { app } from './state.js';

// Wat je koos, per figuur. Zo blijft het staan als het scherm opnieuw wordt opgebouwd, zoals na een hint.
const gekozen = new Map();
const sleutel = (box) => box.querySelector('svg').getAttribute('aria-label');

function kies(box, i) {
  box.dataset.kies = i;
  box
    .querySelectorAll('[data-geo]')
    .forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.geo === i)));
}

let luistert = false;
function synchroniseer() {
  if (!luistert) {
    luistert = true;
    app.addEventListener('click', (e) => {
      const k = e.target.closest('[data-geo]');
      if (!k) return;
      const box = k.closest('.geokeuze');
      kies(box, k.dataset.geo);
      gekozen.set(sleutel(box), k.dataset.geo);
    });
  }
  app.querySelectorAll('.geokeuze').forEach((box) => {
    const i = gekozen.get(sleutel(box));
    if (i) kies(box, i);
  });
}

export { synchroniseer };
