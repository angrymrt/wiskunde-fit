// De animatie van het scherm direct na inleveren (#341): de toets nog eens afgespeeld. Per vraag springt het
// nummer in de balk aan, een goede vraag in een reeks wordt iets groter en blauwer, een niet-goede zet de reeks
// terug, en bij 5 goede achter elkaar springt het plaatje omhoog en vliegt het naar het vak eronder. Het
// afspeelplan (afspeelplan in exam.js) is kale gegevens; dit bestand zet het om in klassen op het scherm.
// Dit is DOM-code en wordt alleen aangeroepen door main.js, nooit bij het bouwen van de pagina's.
import { afspeelplan, plaatjeSVG } from './exam.js';

// Zo lang duurt een vraag en een plaatje. Een toets van 20 vragen duurt zo ongeveer 4 seconden.
const STAP = 170;
const PLAATJE = 650;

let timers = [];
const zet = (f, ms) => timers.push(setTimeout(f, ms));
// Stopt de animatie, bijvoorbeeld bij Sla over of als de leerling weggaat.
function stop() {
  timers.forEach(clearTimeout);
  timers = [];
}
const lopend = () => timers.length > 0;

// Speelt de toets `uitslag` af op het scherm in `app`. `klaar` wordt aangeroepen als de animatie uit is.
function speel(app, uitslag, klaar) {
  stop();
  const plan = afspeelplan(uitslag);
  const max = uitslag.max;
  const vierkant = (i) => app.querySelector('.klaar-balk')?.children[i];
  // Een render() tijdens de animatie vervangt de elementen, dus zoek ze steeds opnieuw op.
  const zoek = () => [app.querySelector('.groot'), app.querySelector('#klaar-vak')];
  if (zoek().some((x) => !x) || !vierkant(0)) return;
  let nr = 0;
  const reeksKlaar = (lijst) =>
    lijst.forEach((i) => {
      const v = vierkant(i);
      v?.classList.remove('run', 's1', 's2', 's3', 's4', 's5');
      v?.style.removeProperty('--s');
      v?.classList.add('goed');
    });
  let t = 300;
  plan.forEach((stap) => {
    zet(() => {
      app.querySelectorAll('.klaar-balk .cur').forEach((x) => x.classList.remove('cur'));
      const v = vierkant(stap.i);
      if (!v) return;
      v.classList.add('cur');
      const vraag = app.querySelector('#klaar-vraag');
      if (vraag) vraag.textContent = `Vraag ${stap.i + 1} van ${plan.length}`;
      const score = app.querySelector('#klaar-score');
      if (score) score.textContent = `${stap.punten}/${max}`;
      if (stap.goed) {
        stap.reeks.forEach((j, k) => {
          const x = vierkant(j);
          x?.classList.remove('s1', 's2', 's3', 's4', 's5');
          x?.classList.add('run', `s${k + 1}`);
          x?.style.setProperty('--s', String(k + 1));
        });
      } else {
        reeksKlaar(stap.afgebroken);
        v.classList.add('fout');
      }
    }, t);
    t += STAP;
    if (stap.plaatje && plaatjeSVG(stap.plaatje)) {
      const plek = nr++;
      zet(() => {
        const [groot, vak] = zoek();
        const v = vierkant(stap.i);
        const bord = app.querySelector('.klaar-stage');
        if (!groot || !vak || !v || !bord) return;
        groot.innerHTML = plaatjeSVG(stap.plaatje);
        groot.classList.remove('toon');
        const a = v.getBoundingClientRect();
        const b = bord.getBoundingClientRect();
        groot.style.left = `${a.left + a.width / 2 - b.left}px`;
        groot.style.top = `${a.top + a.height / 2 - b.top}px`;
        void groot.getBoundingClientRect();
        const w = vak.getBoundingClientRect();
        const dx = w.left + 25 + plek * 50 - (a.left + a.width / 2);
        const dy = w.top + w.height / 2 - (a.top + a.height / 2);
        groot.style.setProperty('--dx', `${Math.min(Math.max(dx, -220), 220)}px`);
        groot.style.setProperty('--dy', `${Math.max(dy, 60)}px`);
        groot.style.setProperty('--t', `${PLAATJE}ms`);
        groot.classList.add('toon');
      }, t);
      t += PLAATJE;
      zet(() => {
        const [groot, vak] = zoek();
        if (!groot || !vak) return;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('class', 'nieuw');
        svg.innerHTML = plaatjeSVG(stap.plaatje);
        vak.appendChild(svg);
        reeksKlaar(stap.reeks);
        groot.classList.remove('toon');
      }, t);
      t += 120;
    }
  });
  zet(() => {
    timers = [];
    klaar();
  }, t + 500);
}

// Het eindbeeld: de animatie is klaar, overgeslagen of er is geen beweging. De focus gaat naar de knop om alle
// vragen na te kijken, en een schermlezer hoort de uitslag.
function eindig({ state, render, melding, resultText }) {
  stop();
  if (state.view.name !== 'toetsklaar' || !state.klaar || state.klaar.eind || !state.result) return;
  state.klaar.eind = true;
  render('#nakijken');
  const n = state.result.plaatjes?.length || 0;
  melding.textContent = `Je proeftoets is ingeleverd: ${resultText(state.result)}.${n ? ` ${n} keer 5 goed achter elkaar!` : ''}`;
}

// Na elke render() van het scherm: begint de animatie als die er nog niet is, en stopt hij als de leerling
// weggaat. Zonder beweging (prefers-reduced-motion) staat het eindbeeld er meteen.
function bijwerken(c) {
  const { app, state } = c;
  if (state.view.name !== 'toetsklaar') {
    state.klaar = null;
    stop();
    return;
  }
  if (!state.klaar || state.klaar.eind || state.laden || !state.result || lopend()) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return eindig(c);
  speel(app, state.result, () => eindig(c));
}

export { bijwerken, eindig };
