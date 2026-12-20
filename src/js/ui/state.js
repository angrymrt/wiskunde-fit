// Gedeelde toestand van de schermen.

// Bij het bouwen draaien de schermen in Node, zonder document. Dan is er geen app.
const app = globalThis.document?.getElementById('app') ?? null;
const state = {
  view: { name: 'home' },
  prac: {},
  // Op een telefoon staan de filters op Kies uit je boek open.
  filtersOpen: false,
  // Welke hoofdstukken op de pagina van een methode-indeling openstaan, per `<methode-indeling>:<nummer>` (#141).
  // Het scherm wordt vaak opnieuw getekend, en een hoofdstuk dat je opende moet dan open blijven.
  openChapters: {},
  // De vraag die je net deelde: { path, url, copied }. Daar staat dan de melding bij.
  shared: null,
  // Het paneel om een probleem te melden, en wat de leerling daar koos of typte: { path, open, soort, wat, tekst }. Gesloten blijft het bewaard tot een ander scherm. Zie ui/melden.js.
  melden: null,
  // De Rekenhulp (ui/rekenhulp.js): of het paneel open staat, bij welke vraag, en de som die de leerling intikt. Het staat
  // hier en niet in het paneel zelf, omdat de knop in het scherm de stand moet kennen (aria-expanded) en omdat het
  // scherm opnieuw wordt getekend terwijl het paneel blijft staan.
  rekenhulp: {
    open: false,
    vraag: null,
    niveau: null,
    // Of de toets 2nd aan staat (#359): sin, cos en tan zijn dan hun inverse.
    tweede: false,
    som: '',
    vers: false,
    ans: 0,
    doel: 0,
    fout: null,
    // Het gekozen tabblad: 'rekenen', 'toetsenbord' of 'stappen' (#393). Heeft de vraag geen tussenstappen, dan staat
    // Rekenen voor Stappen, tot een vraag die ze wel heeft.
    tab: 'rekenen',
    // Wat Neem over in het tabblad Stappen zei, tot de leerling weer typt.
    stapMelding: null,
    // Of de toetsen zijn ingeklapt, op een telefoon: alleen de tabbladen en de knoppen Volgende veld en Controleer blijven.
    klap: false,
    // Of de vraag een tekenvraag was, bij de laatste keer dat het paneel zich aan de vraag aanpaste.
    tekenen: false,
  },
  // Of de site nu donker is, door het apparaat of door de knop in de kop. Zie main.js.
  dark: false,
  test: null,
  // De onderwerpen van het scherm laden nog ('bezig'), of dat lukte niet ('fout'). Zie ui/laden.js.
  laden: null,
  result: null,
  // Het scherm direct na inleveren (#341): { eind } is waar als de animatie klaar of overgeslagen is. null als er geen is.
  klaar: null,
  len: 20,
  timer: null,
  confirmReset: false,
  // Zojuist een proeftoets gestopt: het scherm Proeftoets zegt dat dan.
  stopped: false,
};

export { state, app };
