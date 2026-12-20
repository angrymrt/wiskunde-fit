// Het hele scherm bij state.view: het menu, de inhoud en de voettekst. Bevat geen DOM-code, zodat
// de build hiermee ook de pagina's vooraf kan maken.
import { MAPPING, hoofdstukPagina, hoofdstukVan } from '../mappings/index.js';
import { DOMAIN, TOPIC } from '../topics/index.js';
import { vContact, vOver, vPrivacy } from './about.js';
import { vCijfers } from './cijfers.js';
import { vVragen } from './vragen.js';
import { vToetsKlaar, vToetsRes, vToetsRun, vToetsSetup } from './exam.js';
import { vDomain, vHome } from './home.js';
import { vLaden } from './laden.js';
import { esc } from '../typeset.js';
import { termen } from './termen.js';
import { crumbs, footer, pageHead, storageNotice, testNotice, topbar, vMissing } from './layout.js';
import { state } from './state.js';
import { vHoofdstuk, vMapping, vPick, vStof, vStofPractice } from './stof.js';
import { vTopic } from './topic.js';

function content(v) {
  if (state.laden) return vLaden();
  if (v.name === 'home') return vHome();
  if (v.name === 'domain') return vDomain(DOMAIN[v.slug]);
  if (v.name === 'topic') return vTopic(TOPIC[v.slug]);
  if (v.name === 'toets') return state.test ? termen(vToetsRun(), false) : vToetsSetup();
  if (v.name === 'toetsres') return termen(vToetsRes(), false);
  if (v.name === 'toetsklaar') return vToetsKlaar();
  if (v.name === 'missing') return vMissing();
  if (v.name === 'over') return vOver();
  if (v.name === 'privacy') return vPrivacy();
  if (v.name === 'cijfers') return vCijfers();
  if (v.name === 'vragen') return vVragen();
  if (v.name === 'contact') return vContact();
  if (v.name === 'kies') return vPick();
  if (v.name === 'mapping') return vMapping(MAPPING[v.id]);
  if (v.name === 'hoofdstuk') {
    const c = hoofdstukVan(MAPPING[v.id], v.number);
    return c && hoofdstukPagina(c) ? vHoofdstuk(MAPPING[v.id], c) : vMissing();
  }
  if (v.name === 'stof') return vStof();
  if (v.name === 'stofoefen') return vStofPractice();
  return '';
}
const screenHTML = () =>
  `${topbar()}<main class="screen" id="inhoud">${storageNotice()}${testNotice()}${content(state.view)}</main>${footer()}`;
// Een schil voor een scherm dat afhangt van wat er in de browser staat, zoals oefenen of Mijn stof:
// alleen het menu, het kruimelpad, het blok met de kop en de voettekst. main.js vult de rest.
// Het kruimelpad en het blok staan in dezelfde `screen-grid` als op het echte scherm, en het blok
// heeft een minimale hoogte, zodat de voettekst niet in beeld staat en wegschuift als de
// inhoud er is.
const shellHTML = (heading) =>
  `${topbar()}<main class="screen" id="inhoud"><div class="screen-grid">${crumbs()}<div class="sheet shell">${pageHead(esc(heading))}<noscript><p>Oefenen, Mijn stof en de proeftoets werken alleen met JavaScript. Zet JavaScript aan in je browser. De uitleg bij een onderwerp kun je ook zonder lezen.</p><div class="row"><a class="btn" href="/">Naar het overzicht</a></div></noscript></div></div></main>${footer()}`;

export { screenHTML, shellHTML };
