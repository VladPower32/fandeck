/** The story on each card, by title. The artists and the stories are fictional. */
const STORIES: Record<string, string> = {
  "Prima Ninsoare":
    "Primul refren a fost scris pe geamul aburit al unui bloc, în noaptea în care a nins prima oară.",
  "Stație Goală":
    "Ultimul autobuz plecase. A rămas doar un bec și o melodie fluierată până acasă.",
  "Garaj 3 AM":
    "Aici s-au tras primele demo-uri, cu o pătură pe ușă, ca să nu se trezească vecinii.",
  "Hanorac Gri":
    "Același hanorac, la fiecare concert din primul an. Fanii îl recunosc din ultimul rând.",
  "Neon Înghețat":
    "Reclama s-a stricat la minus cincisprezece grade, dar a rămas aprinsă. A devenit coperta.",
  "Backstage Polar":
    "Căldura se oprise în tot clubul. Trupa a cântat cu mănuși și nimeni n-a plecat.",
  "Supernova pe Scenă":
    "O singură secundă de lumină albă, exact pe ultima bătaie. Sala a tăcut, apoi a explodat.",
  "Zero Absolut":
    "Temperatura la care totul se oprește. Doar 50 de fani vor avea vreodată cardul acesta.",
  "Zmeu Roșu":
    "Un zmeu pierdut într-o vară a dat numele primei piese. Nu l-a mai găsit nimeni.",
  "Geam Deschis":
    "Vocea de pe înregistrare vine dintr-o cameră cu geamul deschis. Se aude și strada.",
  "Vară Târzie":
    "Ultima seară la mare, când nimeni nu voia să spună că s-a terminat.",
  Polaroid:
    "O singură fotografie din tot turneul. Pe spate scrie doar: „mai stăm”.",
  "Rochie de Furtună":
    "A fost cusută într-o singură noapte, înaintea unui concert în aer liber. A plouat.",
  "Refren în Ploaie":
    "Sunetul a picat la jumătatea piesei. Publicul a cântat refrenul până la capăt.",
  "Ochiul Furtunii":
    "În mijlocul celei mai zgomotoase piese sunt patru secunde de liniște. Aici ești acum.",
  "Vântul Meu":
    "Piesa pe care n-a lansat-o niciodată. Se cântă doar live și doar când bate vântul.",
  "Scara B":
    "Aici a început totul: o ușă care nu se închidea și un ecou perfect.",
  "Cypher în Curte":
    "Un cerc, o boxă și o regulă: nimeni nu pleacă până nu zice opt măsuri.",
  "Lift Defect":
    "Patruzeci de minute blocat între etaje. Când a ieșit, avea strofa a doua.",
  "Microfon Vechi":
    "Cumpărat din talcioc, cu un fir lipit. Nimic nou nu a sunat vreodată la fel.",
  "Graffiti Auriu":
    "A apărut peste noapte pe zidul școlii. Nimeni n-a recunoscut, toată lumea știe.",
  "Ultimul Etaj":
    "De pe acoperiș se vede tot cartierul. De acolo a filmat primul clip, cu telefonul.",
  "Regele Cartierului":
    "Coroana nu se primește. Ți-o dau vecinii, când îți știu versurile pe de rost.",
  "Blocul de Aur":
    "Le-a promis că într-o zi va străluci tot blocul. Doar 50 de fani au cheia.",
  "Bec Pâlpâind":
    "Becul din bucătărie pâlpâia exact în ritm. A pus telefonul pe masă și a înregistrat.",
  "Primul Sintetizator":
    "Trei clape nu mergeau. Așa s-a născut melodia care le ocolește.",
  "Linie Violet":
    "Ultimul metrou, căștile în urechi și un vagon gol. Beatul e zgomotul șinelor.",
  "Cablu Jack":
    "Un cablu slăbit a făcut un bâzâit. A rămas în piesă și toți întreabă de el.",
  "Laser Verde":
    "Prima rază a trecut prin fum și toată sala a ridicat mâinile s-o atingă.",
  "Puls 128":
    "128 de bătăi pe minut: ritmul piesei și, spre final, al întregii săli.",
  "Aurora Digitală":
    "Un ecran stricat a desenat singur cerul. Nimeni n-a vrut să-l repare.",
  "Lumină Totală":
    "Finalul oricărui concert: toate luminile aprinse deodată. Doar 50 de fani o păstrează.",
};

/** The special cards have the same story for every artist. */
const SPECIAL_STORIES: Record<string, string> = {
  " în studio":
    "Din studio, înainte să audă altcineva piesa. Îl au doar fanii veniți prin linkul artistului.",
  " live": "Amintirea primului tău concert. Nu iese din niciun pachet.",
};

export const getStory = (title: string) =>
  STORIES[title] ??
  Object.entries(SPECIAL_STORIES).find(([ending]) =>
    title.endsWith(ending),
  )?.[1];
