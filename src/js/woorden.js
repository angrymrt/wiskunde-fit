// De woordenlijst: wiskundige termen met een korte uitleg, voor de popup bij een term (#39). Eén
// term heeft één uitleg. In een tekst schrijf je `{{id|woord}}`, zie `T` in typeset.js.
// `onderwerp` is het onderwerp waar de term wordt uitgelegd; zonder onderwerp is de korte uitleg genoeg.
// De uitleg is in eigen woorden en geeft nooit het antwoord van een vraag.
export const WOORDEN = {
  som: {
    naam: 'som',
    uitleg: 'De uitkomst van optellen. De getallen die je optelt, heten de termen.',
    onderwerp: 'rekenvolgorde',
  },
  verschil: {
    naam: 'verschil',
    uitleg: 'De uitkomst van aftrekken.',
    onderwerp: 'rekenvolgorde',
  },
  product: {
    naam: 'product',
    uitleg:
      'De uitkomst van vermenigvuldigen. De getallen die je vermenigvuldigt, heten de factoren.',
    onderwerp: 'rekenvolgorde',
  },
  quotient: {
    naam: 'quotiënt',
    uitleg: 'De uitkomst van delen.',
    onderwerp: 'rekenvolgorde',
  },
  rekenvolgorde: {
    naam: 'rekenvolgorde',
    uitleg:
      'De afspraak over wat je eerst uitrekent: eerst wat tussen haakjes staat, dan kwadraten en wortels, dan vermenigvuldigen en delen, en dan optellen en aftrekken. Bewerkingen met dezelfde voorrang doe je van links naar rechts.',
    onderwerp: 'rekenvolgorde',
  },
  teller: {
    naam: 'teller',
    uitleg:
      'Wat boven de streep van een breuk staat. Bij een breuk met getallen zegt het hoeveel delen je neemt.',
    onderwerp: 'breuken',
  },
  noemer: {
    naam: 'noemer',
    uitleg:
      'Wat onder de streep van een breuk staat. Bij een breuk met getallen zegt het in hoeveel gelijke delen het geheel is verdeeld.',
    onderwerp: 'breuken',
  },
  vereenvoudigen: {
    naam: 'vereenvoudigen',
    uitleg:
      'De teller en de noemer van een breuk door hetzelfde getal delen, of door dezelfde letter. De breuk blijft even groot.',
    onderwerp: 'breuken',
  },
  'gemengd-getal': {
    naam: 'gemengd getal',
    uitleg: 'Een heel getal met een breuk erachter. Het betekent het hele getal plus de breuk.',
    onderwerp: 'breuken',
  },
  'decimaal-getal': {
    naam: 'decimaal getal',
    uitleg:
      'Een getal met een komma, zoals 4,05. De cijfers achter de komma heten de decimalen: de tienden, de honderdsten, de duizendsten, enzovoort.',
    onderwerp: 'decimale-getallen',
  },
  getallenpiramide: {
    naam: 'getallenpiramide',
    uitleg:
      'Vakken in lagen, met in elke laag één vak minder. Elk vak is de som, of het product, van de twee vakken eronder.',
    onderwerp: 'rekenen-met-breuken',
  },
  'magisch-vierkant': {
    naam: 'magisch vierkant',
    uitleg:
      'Een vierkant van vakken met getallen. De getallen in elke rij, elke kolom en de twee diagonalen hebben dezelfde som.',
    onderwerp: 'negatieve-breuken',
  },
  gelijknamig: {
    naam: 'gelijknamig',
    uitleg: 'Breuken zijn gelijknamig als ze dezelfde noemer hebben.',
    onderwerp: 'breuken',
  },
  positief: {
    naam: 'positief getal',
    uitleg: 'Een getal dat groter is dan 0. Op de getallenlijn staat het rechts van 0.',
    onderwerp: 'negatieve-getallen',
  },
  negatief: {
    naam: 'negatief getal',
    uitleg:
      'Een getal dat kleiner is dan 0, zoals −4. Op de getallenlijn staat het links van 0. Het getal 0 zelf is niet positief en niet negatief.',
    onderwerp: 'negatieve-getallen',
  },
  getallenlijn: {
    naam: 'getallenlijn',
    uitleg:
      'Een lijn met getallen op gelijke afstand van elkaar. Naar rechts worden de getallen groter, naar links kleiner.',
    onderwerp: 'negatieve-getallen',
  },
  aftrekmin: {
    naam: 'aftrekmin',
    uitleg: 'De min van aftrekken, zoals in 7 − 2. Hij zegt dat je het getal erachter aftrekt.',
    onderwerp: 'vermenigvuldigen-en-delen-met-negatieve-getallen',
  },
  'negatieve-min': {
    naam: 'negatieve min',
    uitleg:
      'De min van een negatief getal, zoals in −4 of 6 · −4. Hij hoort bij het getal erachter en is iets korter dan de aftrekmin.',
    onderwerp: 'vermenigvuldigen-en-delen-met-negatieve-getallen',
  },
  deelstreep: {
    naam: 'deelstreep',
    uitleg: 'De streep van een breuk. Hij betekent delen: de teller gedeeld door de noemer.',
    onderwerp: 'negatieve-breuken',
  },
  richtingscoefficient: {
    naam: 'richtingscoëfficiënt',
    uitleg: 'Het getal a in y = ax + b. Het vertelt hoeveel y verandert als x 1 groter wordt.',
    onderwerp: 'lineaire-grafieken-tekenen',
  },
  procent: {
    naam: 'procent',
    uitleg: 'Procent betekent "per honderd". 1% is 1 van de 100, oftewel 0,01 als kommagetal.',
    onderwerp: 'procentuele-verandering',
  },
  'procentuele-verandering': {
    naam: 'procentuele verandering',
    uitleg:
      'Het percentage waarmee iets groter of kleiner is geworden. Je vergelijkt de verandering met het getal van vóór de verandering (oud).',
    onderwerp: 'procentuele-verandering',
  },
  vermenigvuldigingsfactor: {
    naam: 'vermenigvuldigingsfactor',
    uitleg:
      'Het getal waarmee je het getal van vóór de verandering (oud) vermenigvuldigt om het nieuwe getal te krijgen. Bij 5% erbij hoort × 1,05 en bij 5% eraf × 0,95.',
    onderwerp: 'procentuele-verandering',
  },
  btw: {
    naam: 'btw',
    uitleg:
      'Btw is belasting op producten en diensten. Een prijs inclusief btw is de prijs die je betaalt, met de btw er al in. Bij 21% btw is dat 1,21 keer de prijs zonder btw.',
    onderwerp: 'rekenen-met-procenten',
  },
  'ontbinden-in-factoren': {
    naam: 'ontbinden in factoren',
    uitleg: 'Een som schrijven als een product. Zo wordt x² + 5x gelijk aan x(x + 5).',
    onderwerp: 'ontbinden-in-factoren',
  },
  'haakjes-wegwerken': {
    naam: 'haakjes wegwerken',
    uitleg: 'Een product met haakjes schrijven als een som. Zo wordt x(x + 5) gelijk aan x² + 5x.',
    onderwerp: 'haakjes-wegwerken',
  },
  factor: {
    naam: 'factor',
    uitleg:
      'Een getal of een uitdrukking waarmee je vermenigvuldigt. In 3(x + 2) zijn 3 en (x + 2) de factoren.',
    onderwerp: 'ontbinden-in-factoren',
  },
  term: {
    naam: 'term',
    uitleg:
      'Een stukje van een som, gescheiden door + of −. In 3x² − 5x + 2 zijn de termen 3x², −5x en 2.',
    onderwerp: 'ontbinden-in-factoren',
  },
  assenstelsel: {
    naam: 'assenstelsel',
    uitleg:
      'Twee getallenlijnen die elkaar loodrecht kruisen: de x-as loopt horizontaal en de y-as verticaal. Hiermee kun je de plek van een punt aangeven.',
    onderwerp: 'coordinaten-en-assenstelsels',
  },
  oorsprong: {
    naam: 'oorsprong',
    uitleg:
      'Het punt waar de x-as en de y-as elkaar kruisen. De coördinaten van dit punt zijn (0, 0).',
    onderwerp: 'coordinaten-en-assenstelsels',
  },
  coordinaat: {
    naam: 'coördinaat',
    uitleg:
      'Een getal dat zegt waar een punt ligt. De x-coördinaat zegt hoe ver naar rechts of links, de y-coördinaat hoe ver omhoog of omlaag.',
    onderwerp: 'coordinaten-en-assenstelsels',
  },
  kwadrant: {
    naam: 'kwadrant',
    uitleg:
      'Een van de vier gebieden waarin de x-as en de y-as het vlak verdelen. Je nummert ze I tot en met IV, tegen de klok in.',
    onderwerp: 'coordinaten-en-assenstelsels',
  },
  scheurlijn: {
    naam: 'scheurlijn',
    uitleg:
      'Een zigzag in een as. Die laat zien dat de as niet bij 0 begint: een stuk van de as is weggelaten.',
    onderwerp: 'grafieken-lezen-en-tekenen',
  },
  'afstand-tijdgrafiek': {
    naam: 'afstand-tijdgrafiek',
    uitleg:
      'Een grafiek met de tijd op de horizontale as en de afgelegde afstand op de verticale as. Een horizontaal stuk betekent dat de afstand niet verandert.',
    onderwerp: 'grafieken-lezen-en-tekenen',
  },
  'globale-grafiek': {
    naam: 'globale grafiek',
    uitleg:
      'Een grafiek zonder getallen bij de assen. Je ziet alleen of iets stijgt, daalt of gelijk blijft, en hoe snel.',
    onderwerp: 'globale-grafieken',
  },
  woordformule: {
    naam: 'woordformule',
    uitleg:
      'Een formule waarin je woorden gebruikt in plaats van letters, zoals prijs = 2 + 3 · aantal.',
    onderwerp: 'woordformules',
  },
  'constant-verband': {
    naam: 'constant verband',
    uitleg:
      'Een verband waarbij de uitkomst altijd hetzelfde blijft, welke waarde je ook voor x kiest. De grafiek is een horizontale lijn, zoals bij y = 4.',
    onderwerp: 'lineaire-formule-opstellen',
  },
  'recht-evenredig-verband': {
    naam: 'recht evenredig verband',
    uitleg:
      'Een verband waarbij y altijd hetzelfde aantal keer zo groot is als x. Verdubbelt x, dan verdubbelt y ook. De grafiek is een rechte lijn door de oorsprong.',
    onderwerp: 'lineaire-formule-opstellen',
  },
  'omgekeerd-evenredig': {
    naam: 'omgekeerd evenredig',
    uitleg:
      'Twee hoeveelheden waarbij twee keer zoveel van het ene de helft van het andere geeft. Het product van de twee is steeds hetzelfde, zoals bij het aantal schilders en de tijd die het werk duurt.',
    onderwerp: 'evenredig-en-omgekeerd-evenredig',
  },
  evenwijdig: {
    naam: 'evenwijdig',
    uitleg: 'Lijnen die dezelfde kant op lopen en elkaar daarom nooit snijden. Je schrijft k // l.',
    onderwerp: 'lijnen-loodrecht-en-evenwijdig',
  },
  functiewaarde: {
    naam: 'functiewaarde',
    uitleg:
      'De uitkomst van een functie als je een bepaalde waarde voor x invult. Bij f(x) = 2x + 1 is de functiewaarde bij x = 4 gelijk aan 9.',
    onderwerp: 'kwadratische-functies',
  },
  'kwadratische-functie': {
    naam: 'kwadratische functie',
    uitleg:
      'Een functie met een formule van de vorm f(x) = ax² + bx + c, waarbij a niet 0 is. De grafiek is een parabool.',
    onderwerp: 'kwadratische-functies',
  },
  parabool: {
    naam: 'parabool',
    uitleg:
      'De kromme grafiek van een kwadratische functie. Een parabool is symmetrisch en heeft één top.',
    onderwerp: 'kwadratische-functies',
  },
  dalparabool: {
    naam: 'dalparabool',
    uitleg:
      'Een parabool die omhoog opent, met de top onderaan als een dal. Dit gebeurt als a groter is dan 0.',
    onderwerp: 'kwadratische-functies',
  },
  bergparabool: {
    naam: 'bergparabool',
    uitleg:
      'Een parabool die omlaag opent, met de top bovenaan als een berg. Dit gebeurt als a kleiner is dan 0.',
    onderwerp: 'kwadratische-functies',
  },
  top: {
    naam: 'top',
    uitleg:
      'Het hoogste of laagste punt van een parabool. Bij een dalparabool is dat het laagste punt, bij een bergparabool het hoogste.',
    onderwerp: 'kwadratische-functies',
  },
  symmetrieas: {
    naam: 'symmetrieas',
    uitleg:
      'De verticale lijn door de top. De twee helften van de parabool links en rechts van die lijn zijn elkaars spiegelbeeld.',
    onderwerp: 'kwadratische-functies',
  },
  lid: {
    naam: 'linkerlid en rechterlid',
    uitleg:
      'Het linkerlid is wat links van het is-gelijkteken staat, het rechterlid wat rechts ervan staat. In 3x + 1 = 7 is 3x + 1 het linkerlid en 7 het rechterlid.',
    onderwerp: 'vergelijkingen-met-twee-variabelen',
  },
  ongelijkheid: {
    naam: 'ongelijkheid',
    uitleg:
      'Een uitdrukking die zegt dat iets groter of kleiner is dan iets anders, met < of >. Bij x + 3 > 5 zijn er veel getallen die kloppen.',
    onderwerp: 'lineaire-ongelijkheden',
  },
  interval: {
    naam: 'interval',
    uitleg:
      'Een stuk van de getallenlijn zonder gaten, zoals alle getallen tussen −1 en 3. Op de getallenlijn kleur je het, met een open bolletje bij een grens die niet meedoet.',
    onderwerp: 'ongelijkheden-en-grafieken',
  },
  'kwadratische-ongelijkheid': {
    naam: 'kwadratische ongelijkheid',
    uitleg:
      'Een ongelijkheid waarin x² voorkomt, zoals x² − 4x < x + 6. Je lost hem op met de bijbehorende vergelijking en een schets.',
    onderwerp: 'kwadratische-ongelijkheden',
  },
  'kwadratische-vergelijking': {
    naam: 'kwadratische vergelijking',
    uitleg:
      "Een vergelijking waarin x² voorkomt, zoals x² + 2x = 15. Zo'n vergelijking heeft vaak twee oplossingen.",
    onderwerp: 'kwadratische-vergelijkingen',
  },
  discriminant: {
    naam: 'discriminant',
    uitleg:
      'Het getal D = b² − 4ac bij de vergelijking ax² + bx + c = 0. Aan D zie je hoeveel oplossingen er zijn: twee als D groter is dan 0, één als D = 0 en geen als D kleiner is dan 0.',
    onderwerp: 'de-abc-formule',
  },
  parameter: {
    naam: 'parameter',
    uitleg:
      'Een letter in een vergelijking die voor een vast getal staat, zoals p in x² + 6x + p = 0. Voor elke waarde van de parameter krijg je een andere vergelijking.',
    onderwerp: 'de-abc-formule',
  },
  herleiden: {
    naam: 'herleiden',
    uitleg:
      'Iets korter of in een andere vorm schrijven, zonder dat het iets anders betekent. Bij een uitdrukking werk je de haakjes weg en neem je gelijksoortige termen samen. Een vergelijking herleid je bijvoorbeeld zo dat y alleen links staat. Je lost hem dus niet op.',
    onderwerp: 'herleiden',
  },
  'gelijksoortige-termen': {
    naam: 'gelijksoortige termen',
    uitleg:
      'Termen met dezelfde letters en dezelfde exponenten, zoals 3x² en −5x². Die mag je samennemen: 3x² − 5x² = −2x². De termen 3x² en 3x zijn niet gelijksoortig.',
    onderwerp: 'herleiden',
  },
  'merkwaardig-product': {
    naam: 'merkwaardig product',
    uitleg:
      'Een product met haakjes dat zo vaak voorkomt dat je het in één keer uitschrijft: (a + b)(a − b) = a² − b², (a + b)² = a² + 2ab + b² en (a − b)² = a² − 2ab + b².',
    onderwerp: 'herleiden',
  },
  dubbelproduct: {
    naam: 'dubbelproduct',
    uitleg:
      'Twee keer het product van de twee termen in (a + b)² of (a − b)², dus 2ab. Bij (y + 3)² is het dubbelproduct 2 · y · 3 = 6y.',
    onderwerp: 'herleiden',
  },
  macht: {
    naam: 'macht',
    uitleg:
      'Een korte schrijfwijze voor een product van gelijke factoren, zoals 2⁵ = 2 · 2 · 2 · 2 · 2. Het getal of de letter onderaan is het grondtal, het kleine getal rechtsboven de exponent.',
    onderwerp: 'machten-herleiden',
  },
  grondtal: {
    naam: 'grondtal',
    uitleg:
      'Het getal of de letter in een macht dat je met zichzelf vermenigvuldigt. Bij y⁴ is het grondtal y.',
    onderwerp: 'machten-herleiden',
  },
  exponent: {
    naam: 'exponent',
    uitleg:
      'Het kleine getal rechtsboven in een macht. Het zegt hoe vaak het grondtal er staat: bij y⁴ is de exponent 4. Een letter zonder exponent heeft exponent 1.',
    onderwerp: 'machten-herleiden',
  },
  'variabele-uit-de-breuk-halen': {
    naam: 'variabele uit de breuk halen',
    uitleg:
      'Een breuk met alleen een getal in de noemer schrijven als een getal keer de letter, zoals x/4 = ¼x. Staat de letter in de noemer, dan kan dat niet.',
    onderwerp: 'breuken-met-letters',
  },
  'gelijksoortige-wortels': {
    naam: 'gelijksoortige wortels',
    uitleg:
      'Wortels met hetzelfde getal onder het wortelteken, zoals 2√7 en −5√7. Die mag je samennemen: 2√7 − 5√7 = −3√7. De wortels √7 en √3 zijn niet gelijksoortig.',
    onderwerp: 'wortels-herleiden',
  },
  'factor-voor-het-wortelteken': {
    naam: 'factor voor het wortelteken',
    uitleg:
      'Het getal vóór een wortel, zoals de 4 in 4√3. Je maakt die factor zo groot mogelijk door een kwadraat uit de wortel te halen: √48 = √16 · √3 = 4√3.',
    onderwerp: 'wortels-herleiden',
  },
  'wortel-uit-de-noemer-wegwerken': {
    naam: 'wortel uit de noemer wegwerken',
    uitleg:
      'Een breuk zo schrijven dat er geen wortel meer in de noemer staat. Je vermenigvuldigt de teller en de noemer met die wortel: 1/√3 = √3/3 = ⅓√3.',
    onderwerp: 'wortels-herleiden',
  },
  'schuine-zijde': {
    naam: 'schuine zijde',
    uitleg: 'De langste zijde van een rechthoekige driehoek. Ze ligt tegenover de rechte hoek.',
    onderwerp: 'stelling-van-pythagoras',
  },
  rechthoekszijde: {
    naam: 'rechthoekszijde',
    uitleg: 'Een van de twee zijden van een rechthoekige driehoek die de rechte hoek insluiten.',
    onderwerp: 'stelling-van-pythagoras',
  },
  kwadraat: {
    naam: 'kwadraat',
    uitleg: 'Een getal keer zichzelf, zoals 25² = 25 · 25 = 625.',
    onderwerp: 'kwadraten-en-wortels',
  },
  wortel: {
    naam: 'wortel',
    uitleg:
      'De wortel van een getal is het getal dat in het kwadraat dat getal geeft, en dat niet negatief is: √729 = 27, want 27² = 729.',
    onderwerp: 'kwadraten-en-wortels',
  },
  hoogtelijn: {
    naam: 'hoogtelijn',
    uitleg:
      'Een lijnstuk vanuit een hoekpunt van een driehoek, loodrecht op de zijde tegenover dat hoekpunt.',
    onderwerp: 'stelling-van-pythagoras',
  },
  'gelijkbenige-driehoek': {
    naam: 'gelijkbenige driehoek',
    uitleg:
      'Een driehoek met twee even lange zijden. De hoeken tegenover die zijden zijn ook gelijk.',
    onderwerp: 'stelling-van-pythagoras',
  },
  tangens: {
    naam: 'tangens',
    uitleg:
      'In een rechthoekige driehoek: de overstaande rechthoekszijde van een scherpe hoek gedeeld door de aanliggende rechthoekszijde. Je schrijft tan(∠A). De tangens van een hellingshoek is het hellingsgetal.',
    onderwerp: 'tangens',
  },
  hellingshoek: {
    naam: 'hellingshoek',
    uitleg:
      'De hoek die een helling maakt met de horizontale grond. Hoe steiler de helling, hoe groter de hellingshoek.',
    onderwerp: 'tangens',
  },
  'overstaande-rechthoekszijde': {
    naam: 'overstaande rechthoekszijde',
    uitleg:
      'In een rechthoekige driehoek de rechthoekszijde die tegenover een scherpe hoek ligt. Ze raakt het hoekpunt van die hoek niet.',
    onderwerp: 'tangens',
  },
  'aanliggende-rechthoekszijde': {
    naam: 'aanliggende rechthoekszijde',
    uitleg:
      'In een rechthoekige driehoek de rechthoekszijde die tegen een scherpe hoek aan ligt. Ze begint in het hoekpunt van die hoek en is niet de schuine zijde.',
    onderwerp: 'tangens',
  },
  verhoudingstabel: {
    naam: 'verhoudingstabel',
    uitleg:
      'Een tabel waarin de getallen in een kolom bij elkaar horen en elke kolom dezelfde verhouding heeft. Wordt de ene waarde 2 keer zo groot, dan wordt de andere dat ook.',
    onderwerp: 'verhoudingstabellen',
  },
  hellingsgetal: {
    naam: 'hellingsgetal',
    uitleg:
      'Een getal dat zegt hoe steil een helling is: de verticale verplaatsing gedeeld door de horizontale verplaatsing. Ga je 6 meter omhoog over 40 meter opzij, dan is het hellingsgetal 6 : 40 = 0,15.',
    onderwerp: 'hellingen',
  },
  hellingspercentage: {
    naam: 'hellingspercentage',
    uitleg:
      'Het hellingsgetal als percentage: het hellingsgetal × 100. Bij een hellingsgetal van 0,15 hoort 15%. Het is geen hoek.',
    onderwerp: 'hellingen',
  },
  verplaatsing: {
    naam: 'verplaatsing',
    uitleg:
      'Bij een helling: hoeveel je opschuift. De verticale verplaatsing is hoeveel je omhoog of omlaag gaat, de horizontale verplaatsing hoeveel je opzij gaat, waterpas gemeten.',
    onderwerp: 'hellingen',
  },
  gelijkvormig: {
    naam: 'gelijkvormig',
    uitleg:
      'Figuren met dezelfde vorm, waarvan de een een vergroting of verkleining van de ander is. De hoeken zijn gelijk en de zijden staan in dezelfde verhouding.',
    onderwerp: 'gelijkvormige-driehoeken',
  },
  verlengde: {
    naam: 'verlengde',
    uitleg:
      'Het deel van een rechte lijn dat ontstaat als je een lijnstuk voorbij een eindpunt doortrekt.',
    onderwerp: 'lengtes-van-lijnstukken-berekenen',
  },
  'f-hoeken': {
    naam: 'F-hoeken',
    uitleg:
      'Gelijke hoeken bij twee evenwijdige lijnen die door een derde lijn worden gesneden. Ze liggen bij de twee snijpunten op dezelfde plek.',
    onderwerp: 'gelijkvormigheid-aantonen',
  },
  'z-hoeken': {
    naam: 'Z-hoeken',
    uitleg:
      'Gelijke hoeken tussen twee evenwijdige lijnen, aan weerskanten van de lijn die ze snijdt. Samen liggen ze in een Z-vorm.',
    onderwerp: 'gelijkvormigheid-aantonen',
  },
  'overstaande-hoeken': {
    naam: 'overstaande hoeken',
    uitleg:
      'De twee hoeken die recht tegenover elkaar liggen als twee lijnen elkaar snijden. Ze zijn altijd gelijk.',
    onderwerp: 'gelijkvormigheid-aantonen',
  },
  gemiddelde: {
    naam: 'gemiddelde',
    uitleg:
      'Het totaal van alle getallen gedeeld door het aantal getallen. Het gemiddelde van 4, 6 en 11 is 21 : 3 = 7.',
    onderwerp: 'tabellen-en-diagrammen',
  },
  aandeel: {
    naam: 'aandeel',
    uitleg: 'Het deel dat iets uitmaakt van het totaal, meestal in procenten.',
    onderwerp: 'tabellen-en-diagrammen',
  },
  staafdiagram: {
    naam: 'staafdiagram',
    uitleg: 'Een diagram met staven. De hoogte van een staaf laat zien hoe groot een waarde is.',
    onderwerp: 'tabellen-en-diagrammen',
  },
  'gestapeld-staafdiagram': {
    naam: 'gestapeld staafdiagram',
    uitleg:
      'Een staafdiagram waarbij elke staaf uit verschillende delen bestaat die op elkaar zijn gestapeld. Je ziet de afzonderlijke delen en het totaal.',
    onderwerp: 'tabellen-en-diagrammen',
  },
  cirkeldiagram: {
    naam: 'cirkeldiagram',
    uitleg:
      'Een cirkel die is verdeeld in stukken. Elk stuk laat zien welk deel het is van het totaal.',
    onderwerp: 'tabellen-en-diagrammen',
  },
  lijndiagram: {
    naam: 'lijndiagram',
    uitleg: 'Een diagram met een lijn die laat zien hoe iets in de tijd verandert.',
    onderwerp: 'tabellen-en-diagrammen',
  },
  schaal: {
    naam: 'schaal',
    uitleg:
      'De stapgrootte tussen de getallen op een as. Als de getallen steeds met 10 omhooggaan, is de schaal 10.',
    onderwerp: 'misleidende-statistiek',
  },
  'schaal-model': {
    naam: 'schaal',
    uitleg:
      'Hoeveel keer zo klein een model of kaart is. Bij schaal 1 : 30 is 1 cm in het model 30 cm in werkelijkheid.',
    onderwerp: 'lengtes-en-eenheden',
  },
  omtrek: {
    naam: 'omtrek',
    uitleg: 'De lengte van de hele rand van een figuur, dus alle zijden bij elkaar opgeteld.',
    onderwerp: 'omtrek-en-oppervlakte',
  },
  oppervlakte: {
    naam: 'oppervlakte',
    uitleg:
      'Hoe groot het vlak binnen de rand van een figuur is. Je meet het in bijvoorbeeld vierkante meters.',
    onderwerp: 'omtrek-en-oppervlakte',
  },
  hectare: {
    naam: 'hectare',
    uitleg:
      'Een andere naam voor een vierkante hectometer: zo groot als een vierkant met zijden van 100 meter.',
    onderwerp: 'omtrek-en-oppervlakte',
  },
  are: {
    naam: 'are',
    uitleg:
      'Een andere naam voor een vierkante decameter: zo groot als een vierkant met zijden van 10 meter.',
    onderwerp: 'omtrek-en-oppervlakte',
  },
  straal: {
    naam: 'straal',
    uitleg:
      'De afstand van het middelpunt van een cirkel tot de cirkel. De straal is de helft van de diameter.',
    onderwerp: 'cirkel',
  },
  diameter: {
    naam: 'diameter',
    uitleg:
      'De afstand van de ene kant van een cirkel naar de overkant, door het middelpunt. De diameter is 2 keer de straal.',
    onderwerp: 'cirkel',
  },
  pi: {
    naam: 'pi (π)',
    uitleg:
      'Een vast getal, ongeveer 3,14159. De omtrek van elke cirkel is π keer zo lang als de diameter. Je rekenmachine heeft er een toets voor.',
    onderwerp: 'rekenen-aan-de-cirkel',
  },
  omwenteling: {
    naam: 'omwenteling',
    uitleg: 'Eén keer helemaal ronddraaien. Een wiel rolt dan precies zijn omtrek vooruit.',
    onderwerp: 'rekenen-aan-de-cirkel',
  },
  inhoud: {
    naam: 'inhoud',
    uitleg:
      'Hoeveel ruimte er in een ruimtefiguur zit. Je meet het in bijvoorbeeld kubieke centimeters of in liters.',
    onderwerp: 'inhoud',
  },
  liter: {
    naam: 'liter',
    uitleg:
      'Een eenheid van inhoud, vooral voor vloeistoffen. 1 liter is precies 1 kubieke decimeter: een kubus van 1 decimeter bij 1 decimeter bij 1 decimeter.',
    onderwerp: 'inhoud',
  },
  'oppervlakte-balk': {
    naam: 'oppervlakte van een balk',
    uitleg: 'De oppervlakte van alle zijvlakken samen. Dat is ook de oppervlakte van de uitslag.',
    onderwerp: 'inhoud',
  },
  aanzicht: {
    naam: 'aanzicht',
    uitleg:
      'Een tekening van wat je ziet als je recht van één kant kijkt. Van voren heet dat het vooraanzicht.',
    onderwerp: 'aanzichten',
  },
  bovenaanzicht: {
    naam: 'bovenaanzicht',
    uitleg: 'Wat je ziet als je recht van boven kijkt. Je ziet dan niet hoe hoog iets is.',
    onderwerp: 'aanzichten',
  },
  zijaanzicht: {
    naam: 'zijaanzicht',
    uitleg:
      'Wat je ziet als je recht van opzij kijkt. Bij het rechter zijaanzicht sta je rechts, bij het linker zijaanzicht links.',
    onderwerp: 'aanzichten',
  },
  hoogtegetal: {
    naam: 'hoogtegetal',
    uitleg:
      'Een getal in een vierkantje van het bovenaanzicht. Het zegt hoeveel blokjes daar op elkaar staan.',
    onderwerp: 'aanzichten',
  },
  procentpunt: {
    naam: 'procentpunt',
    uitleg:
      'Het verschil tussen twee percentages. Van 24% naar 18% is een afname van 6 procentpunt.',
    onderwerp: 'misleidende-statistiek',
  },
  waarneming: {
    naam: 'waarneming',
    uitleg: 'Een waarde die je meet of verzamelt, zoals het aantal bezoekers in een bepaald jaar.',
    onderwerp: 'interpoleren-en-extrapoleren',
  },
  'gemiddelde-verandering-per-jaar': {
    naam: 'gemiddelde verandering per jaar',
    uitleg:
      'Het verschil tussen twee waarden gedeeld door het aantal jaren ertussen. Het zegt hoeveel de waarde gemiddeld per jaar toe- of afneemt.',
    onderwerp: 'interpoleren-en-extrapoleren',
  },
  interpoleren: {
    naam: 'interpoleren',
    uitleg: 'Een waarde schatten die tussen twee bekende waarnemingen ligt.',
    onderwerp: 'interpoleren-en-extrapoleren',
  },
  extrapoleren: {
    naam: 'extrapoleren',
    uitleg:
      'Een waarde schatten buiten de bekende waarnemingen, dus vóór de eerste of na de laatste.',
    onderwerp: 'interpoleren-en-extrapoleren',
  },
  'stelling-van-pythagoras': {
    naam: 'stelling van Pythagoras',
    uitleg:
      'Een regel voor een rechthoekige driehoek: het kwadraat van de schuine zijde is gelijk aan de som van de kwadraten van de twee rechthoekszijden. Zijn a en b de rechthoekszijden en is c de schuine zijde, dan geldt a² + b² = c².',
    onderwerp: 'stelling-van-pythagoras',
  },
  snijpunt: {
    naam: 'snijpunt',
    uitleg: 'Het punt waar twee lijnen elkaar kruisen, of waar een lijn een as kruist.',
    onderwerp: 'snijpunten-van-lijnen',
  },
  sinus: {
    naam: 'sinus',
    uitleg:
      'Bij een scherpe hoek in een rechthoekige driehoek: de overstaande zijde gedeeld door de schuine zijde. Je schrijft sin(∠A). Een sinus is nooit groter dan 1.',
    onderwerp: 'sinus-en-cosinus',
  },
  cosinus: {
    naam: 'cosinus',
    uitleg:
      'Bij een scherpe hoek in een rechthoekige driehoek: de aanliggende zijde gedeeld door de schuine zijde. Je schrijft cos(∠A). Een cosinus is nooit groter dan 1.',
    onderwerp: 'sinus-en-cosinus',
  },
  'goniometrische-verhouding': {
    naam: 'goniometrische verhouding',
    uitleg:
      'De sinus, de cosinus of de tangens van een hoek. In een rechthoekige driehoek is het een verhouding van twee zijden: sin = overstaand/schuin, cos = aanliggend/schuin en tan = overstaand/aanliggend.',
    onderwerp: 'goniometrische-verhoudingen',
  },
  hulplijn: {
    naam: 'hulplijn',
    uitleg:
      'Een lijn die je zelf in een figuur tekent om te kunnen rekenen. Met een loodlijn maak je zo een rechthoekige driehoek.',
    onderwerp: 'goniometrische-verhoudingen',
  },
  loodlijn: {
    naam: 'loodlijn',
    uitleg:
      'Een lijn die loodrecht op een andere lijn staat, dus met een hoek van 90°. De loodlijn uit een hoekpunt van een driehoek op de zijde tegenover dat hoekpunt is een hoogtelijn.',
    onderwerp: 'lijnen-loodrecht-en-evenwijdig',
  },
  basishoeken: {
    naam: 'basishoeken',
    uitleg:
      'De twee hoeken aan de basis van een gelijkbenige driehoek, dus tegenover de twee even lange zijden. Ze zijn even groot.',
    onderwerp: 'goniometrische-verhoudingen',
  },
  tophoek: {
    naam: 'tophoek',
    uitleg:
      'De hoek tussen de twee even lange zijden van een gelijkbenige driehoek, tegenover de basis.',
    onderwerp: 'goniometrische-verhoudingen',
  },
  'gestrekte-hoek': {
    naam: 'gestrekte hoek',
    uitleg:
      'Een hoek van 180°: de twee benen liggen in elkaars verlengde. Twee hoeken naast elkaar op een rechte lijn zijn samen 180°.',
    onderwerp: 'goniometrische-verhoudingen',
  },
  gradenboog: {
    naam: 'gradenboog',
    uitleg:
      'De halve cirkel met streepjes op een geodriehoek, van 0 tot 180 graden. Er staan twee rijen getallen op, die samen steeds 180 zijn: de ene rij begint links met 0, de andere rechts.',
    onderwerp: 'hoeken-meten-en-tekenen',
  },
  deelhoek: {
    naam: 'deelhoek',
    uitleg:
      'Een van de hoeken naast elkaar bij een punt waar meer lijnen of halve lijnen door gaan. Je schrijft een deelhoek met een klein nummer, zoals ∠A₁. Twee deelhoeken samen zijn bijvoorbeeld ∠A₁₂.',
    onderwerp: 'hoeken-berekenen-bij-snijdende-lijnen',
  },
  hoekensom: {
    naam: 'hoekensom',
    uitleg:
      'De drie hoeken van een driehoek zijn samen 180°. Weet je twee hoeken, dan reken je zo de derde uit.',
    onderwerp: 'hoekensom-van-een-driehoek',
  },
  'exponentiele-groei': {
    naam: 'exponentiële groei',
    uitleg:
      'Groei waarbij je de hoeveelheid per tijdseenheid steeds met hetzelfde getal vermenigvuldigt. Is dat getal kleiner dan 1, dan neemt de hoeveelheid af.',
    onderwerp: 'exponentiele-groei',
  },
  groeifactor: {
    naam: 'groeifactor',
    uitleg:
      'Het getal waarmee je bij exponentiële groei per tijdseenheid vermenigvuldigt. In N = 60 · 1,3ᵗ is de groeifactor 1,3.',
    onderwerp: 'exponentiele-groei',
  },
  beginhoeveelheid: {
    naam: 'beginhoeveelheid',
    uitleg: 'De hoeveelheid op het moment t = 0. In N = 60 · 1,3ᵗ is de beginhoeveelheid 60.',
    onderwerp: 'exponentiele-groei',
  },
  'lineaire-groei': {
    naam: 'lineaire groei',
    uitleg:
      'Groei waarbij er per tijdseenheid steeds evenveel bij komt, of steeds evenveel af gaat.',
    onderwerp: 'exponentiele-groei',
  },
  ruimtediagonaal: {
    naam: 'ruimtediagonaal',
    uitleg:
      'Een lijnstuk dwars door een balk of kubus, van een hoekpunt naar het hoekpunt dat er het verst vanaf ligt. In balk ABCD.EFGH zijn AG, BH, CE en DF de ruimtediagonalen.',
    onderwerp: 'goniometrie-in-de-ruimte',
  },
  diagonaalvlak: {
    naam: 'diagonaalvlak',
    uitleg:
      'Een rechthoek binnen in een balk of kubus, door twee ribben die schuin tegenover elkaar liggen, zoals ACGE in balk ABCD.EFGH. Er liggen twee ruimtediagonalen in.',
    onderwerp: 'goniometrie-in-de-ruimte',
  },
  periodiek: {
    naam: 'periodiek verband',
    uitleg: 'Een verband waarbij de grafiek zich steeds op dezelfde manier herhaalt.',
    onderwerp: 'periodieke-verbanden',
  },
  periode: {
    naam: 'periode',
    uitleg:
      'De kortste tijd waarna een periodieke grafiek zich herhaalt, bijvoorbeeld van een top tot de volgende top.',
    onderwerp: 'periodieke-verbanden',
  },
  evenwichtsstand: {
    naam: 'evenwichtsstand',
    uitleg:
      'De stand precies midden tussen de hoogste en de laagste stand van een periodieke grafiek.',
    onderwerp: 'periodieke-verbanden',
  },
  amplitude: {
    naam: 'amplitude',
    uitleg:
      'Het verschil tussen de hoogste stand en de evenwichtsstand van een periodieke grafiek.',
    onderwerp: 'periodieke-verbanden',
  },
  machtsverband: {
    naam: 'machtsverband',
    uitleg: 'Een verband met een formule als y = ax² of y = ax³, waarbij a niet 0 is.',
    onderwerp: 'machtsverbanden',
  },
  'punt-van-symmetrie': {
    naam: 'punt van symmetrie',
    uitleg:
      'Een punt waar je een figuur een halve slag om kunt draaien, zodat je weer dezelfde figuur krijgt. Bij de grafiek van y = ax³ is dat O.',
    onderwerp: 'machtsverbanden',
  },
  derdemachtswortel: {
    naam: 'derdemachtswortel',
    uitleg:
      'De derdemachtswortel van een getal is het getal dat tot de derde macht dat getal geeft. Zo is de derdemachtswortel van 343 gelijk aan 7, want 7³ = 343. Hij bestaat ook van een negatief getal.',
    onderwerp: 'machtsverbanden',
  },
};

// De lijst "Woorden in dit onderwerp" onder de uitleg, als HTML. De build zet hem in de vooraf
// gebouwde pagina, zodat hij ook zonder JavaScript te lezen is, en ui/termpopup.js maakt hem in de
// browser als hij er niet staat. Beide gebruiken deze functie, dus het is dezelfde lijst. Bevat geen
// import uit de rest van de site, zodat het niet bij de code van het eerste bezoek komt.
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function termenLijstHTML(ids) {
  const uniek = [...new Set(ids)].filter((id) => WOORDEN[id]);
  return uniek.length
    ? `<div class="block termen"><h2 class="h3">Woorden in dit onderwerp</h2><dl>${uniek.map((id) => `<dt id="woord-${id}">${esc(WOORDEN[id].naam)}</dt><dd>${esc(WOORDEN[id].uitleg)}</dd>`).join('')}</dl></div>`
    : '';
}
// De termen die in de HTML van een uitleg staan, in de volgorde van de tekst.
export const termenIn = (html) => [...html.matchAll(/data-term="([a-z-]+)"/g)].map((m) => m[1]);
