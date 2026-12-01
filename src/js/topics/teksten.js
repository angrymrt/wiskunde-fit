// De teksten van de onderwerpen: de intro en de namen van de vraagsoorten. Home heeft ze niet nodig,
// dus staan ze in de browser niet in de catalogus bij het eerste bezoek, maar in een eigen bestand
// (#206). De schermen die ze tonen importeren dit bestand: een onderwerp (ui/topic.js), de schermen om
// stof te kiezen (ui/stof.js), Zo maken we de vragen, Cijfers en de proeftoets. Die laden al apart, en
// dit bestand laadt met hen mee. Een domein (vDomain in ui/home.js) toont ook de intro's, maar
// importeert dit bestand niet: het wacht op ui/stof.js (LATER.domain in ui/laden.js). Wacht het
// domein ooit niet meer op stof.js, importeer dan dit bestand in wat het wel laadt. De browsertest
// kijkt dat na.
//
// In Node staan de teksten al in de onderwerpen en doet dit bestand niets. In de browser zet
// catalogusPlugin in scripts/catalogus.js hier de teksten van elk onderwerp neer, met de code die ze in
// de onderwerpen zet. tests/catalogus.test.js kijkt na dat het daarna hetzelfde is als in Node.
export {};
