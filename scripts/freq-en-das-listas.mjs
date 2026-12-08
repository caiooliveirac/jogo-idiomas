// Gera scripts/dados/freq-en.txt e scripts/dados/lemas-en.txt de forma reprodutível a partir das listas-alvo
// versionadas em src/content/lista-alvo/en-a1.json e en-a2.json (postos reais wordfreq 3.1.1 + formas UD English-EWT,
// CC BY-SA 4.0), complementadas com o núcleo de palavras funcionais, contrações e formas cotidianas A1–B1 que não
// faziam parte do esqueleto bilíngue alemão original.
// Uso: node scripts/freq-en-das-listas.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const a1 = JSON.parse(readFileSync(new URL('src/content/lista-alvo/en-a1.json', root), 'utf8')).palavras
const a2 = JSON.parse(readFileSync(new URL('src/content/lista-alvo/en-a2.json', root), 'utf8')).palavras

// Complemento documentado: palavras funcionais, fragmentos de contração (como `palavras()` segmenta
// apóstrofos: "don't" → "don", "we're" → "re", "I've" → "ve", "I'll" → "ll") e formas cotidianas A1–B1
// (incluindo grafias UK/IE usadas em Dublin e léxico cotidiano de estação, pub, mercado, parque e estudo)
// ausentes no esqueleto bilíngue original.
// Formato: [lema, classe, posto, formasExtras?]
const COMPLEMENTO = [
  // Palavras funcionais e auxiliares de altíssima frequência (postos 1–200)
  ['the', 'F', 1], ['of', 'F', 3], ['a', 'F', 4, ['an']], ['at', 'F', 17], ['by', 'F', 20], ['as', 'F', 21],
  ['they', 'F', 23, ['them', 'their', 'theirs', 'themselves']], ['will', 'F', 30, ['ll', 'won', 'wont']],
  ['would', 'F', 36, ['wouldn', 'wouldnt']], ['could', 'F', 40, ['couldn', 'couldnt']],
  ['get', 'V', 43, ['gets', 'got', 'gotten', 'getting']], ['his', 'F', 44], ['out', 'F', 45],
  ['just', 'D', 53], ['its', 'F', 55], ['about', 'F', 58], ['into', 'F', 70], ['some', 'F', 71],
  ['any', 'F', 74], ['than', 'F', 73], ['us', 'F', 80], ['our', 'F', 82, ['ours', 'ourselves']], ['back', 'D', 86],
  ['even', 'D', 88], ['well', 'D', 90], ['because', 'F', 96], ['too', 'D', 100], ['most', 'A', 101],
  ['many', 'A', 104], ['these', 'F', 109], ['those', 'F', 112], ['am', 'F', 120],
  ['don', 'F', 124, ['dont', 'doesn', 'doesnt', 'didn', 'didnt', 'isn', 'isnt', 'aren', 'arent', 'wasn', 'wasnt', 'weren', 'werent', 'haven', 'havent', 'hasn', 'hasnt', 'hadn', 'hadnt', 'shouldn', 'shouldnt', 'cant', 're', 've']],
  ['let', 'V', 131, ['lets', 'letting']], ['shall', 'F', 140], ['might', 'F', 143], ['yet', 'D', 145],
  ['through', 'F', 151], ['around', 'F', 157], ['away', 'D', 164], ['off', 'F', 168], ['ever', 'D', 169],
  ['such', 'F', 177], ['own', 'A', 178], ['each', 'F', 180], ['few', 'A', 182], ['else', 'D', 188],
  ['during', 'F', 191], ['across', 'F', 192], ['along', 'F', 195], ['against', 'F', 196], ['among', 'F', 198],
  ['within', 'F', 199], ['toward', 'F', 201, ['towards']], ['beside', 'F', 202, ['besides']], ['beyond', 'F', 203],
  ['above', 'F', 204], ['below', 'F', 205], ['upon', 'F', 210], ['whose', 'F', 213], ['whom', 'F', 218],
  ['though', 'F', 221], ['neither', 'F', 225], ['nor', 'F', 227], ['rather', 'D', 229], ['least', 'A', 238],
  ['actually', 'D', 241], ['definitely', 'D', 243], ['perhaps', 'D', 244], ['sure', 'A', 245, ['surely']],
  ['yourself', 'F', 246, ['himself', 'herself', 'itself', 'yourselves']],
  ['someone', 'F', 251, ['somebody', 'somewhere']], ['anyone', 'F', 253, ['anybody', 'anything', 'anywhere']],
  ['everyone', 'F', 258, ['everybody', 'everywhere']], ['nowhere', 'F', 265],

  // Cortesia, cumprimentos, rotina e inglês cotidiano de Dublin (A1–A2)
  ['hi', 'F', 275, ['hey', 'hiya']], ['bye', 'F', 276, ['goodbye']], ['thanks', 'F', 277], ['ok', 'F', 278, ['okay']], ['sorry', 'A', 279],
  ['pm', 'N', 285], ['ah', 'F', 290, ['hmm', 'oh', 'ha']],
  ['excuse', 'V', 312, ['excuses', 'excused']], ['pardon', 'N', 313], ['welcome', 'A', 314, ['welcomed']],
  ['cheers', 'F', 315], ['grand', 'A', 317], ['lovely', 'A', 320], ['brilliant', 'A', 321], ['bar', 'N', 325, ['bars']], ['fine', 'A', 326],
  ['cool', 'A', 328, ['cooler', 'coolest']], ['warm', 'A', 329, ['warmer', 'warmest']], ['fresh', 'A', 330, ['fresher', 'freshest']], ['air', 'N', 332, ['airs']],
  ['busy', 'A', 335, ['busier', 'busiest']], ['box', 'N', 338, ['boxes']], ['quiet', 'A', 340, ['quieter', 'quietest', 'quietly']], ['case', 'N', 341, ['cases']],
  ['loud', 'A', 343, ['louder', 'loudest', 'loudly']], ['cheap', 'A', 344, ['cheaper', 'cheapest']],
  ['expensive', 'A', 345], ['talk', 'V', 346, ['talks', 'talked', 'talking']], ['buy', 'V', 348, ['buys', 'buying', 'bought']],
  ['slow', 'A', 351, ['slower', 'slowest', 'slowly']], ['quick', 'A', 352, ['quicker', 'quickly']],
  ['keep', 'V', 355, ['keeps', 'kept', 'keeping', 'keeper', 'keepers']], ['straight', 'D', 359], ['ahead', 'D', 361], ['voice', 'N', 362, ['voices']],
  ['nearby', 'D', 366], ['draw', 'V', 368, ['draws', 'drew', 'drawn', 'drawing']], ['close', 'A', 370, ['closer', 'closest']], ['god', 'N', 372],
  ['hungry', 'A', 371], ['thirsty', 'A', 374], ['tired', 'A', 376], ['glad', 'A', 379], ['pleased', 'A', 380],
  ['worried', 'A', 386], ['surprised', 'A', 392], ['interested', 'A', 395, ['interesting']], ['excited', 'A', 399, ['exciting']],
  ['comfortable', 'A', 404], ['friendly', 'A', 405], ['polite', 'A', 406, ['politely']], ['helpful', 'A', 407],
  ['famous', 'A', 412], ['historic', 'A', 413, ['historical']], ['traditional', 'A', 416, ['trad']],
  ['local', 'A', 418, ['locals']], ['worth', 'A', 419], ['fair', 'A', 420], ['bother', 'V', 421, ['bothers', 'bothered']], ['mate', 'N', 422, ['mates']],
  ['folks', 'N', 423], ['stuff', 'N', 424], ['sort', 'N', 425, ['sorts']], ['bit', 'N', 426, ['bits']],

  // Transporte, estação, orientação, ruas e cidade (A1–A2)
  ['station', 'N', 427, ['stations']], ['timetable', 'N', 428, ['timetables']], ['rail', 'N', 429, ['rails', 'railway']], ['schedule', 'N', 430, ['schedules']],
  ['departure', 'N', 431, ['departures']], ['arrival', 'N', 434, ['arrivals']], ['delay', 'N', 435, ['delays', 'delayed']],
  ['carriage', 'N', 436, ['carriages']], ['coach', 'N', 439, ['coaches']], ['tram', 'N', 440, ['trams']],
  ['fare', 'N', 444, ['fares']], ['return', 'N', 445, ['returns', 'returned', 'returning']],
  ['direct', 'A', 449, ['directly']], ['postcard', 'N', 450, ['postcards']], ['track', 'N', 453, ['tracks']], ['gate', 'N', 458, ['gates']],
  ['exit', 'N', 463, ['exits']], ['entrance', 'N', 471, ['entrances']], ['stairs', 'N', 475, ['stair', 'upstairs', 'downstairs']],
  ['corner', 'N', 476, ['corners']], ['square', 'N', 478, ['squares']], ['lane', 'N', 482, ['lanes']],
  ['avenue', 'N', 483, ['avenues']], ['road', 'N', 484, ['roads']], ['lantern', 'N', 485, ['lanterns']], ['path', 'N', 487, ['paths']],
  ['walk', 'V', 490, ['walks', 'walked', 'walking']], ['river', 'N', 496, ['rivers']], ['quay', 'N', 502, ['quays']],
  ['harbour', 'N', 503, ['harbor']], ['bay', 'N', 504, ['bays']], ['cliff', 'N', 508, ['cliffs']],
  ['north', 'N', 509, ['northern']], ['south', 'N', 510, ['southern']], ['east', 'N', 511, ['eastern']], ['west', 'N', 513, ['western']],
  ['arcade', 'N', 514, ['arcades']], ['courtyard', 'N', 515, ['courtyards']], ['campus', 'N', 516, ['campuses']],
  ['cathedral', 'N', 517, ['cathedrals']], ['castle', 'N', 518, ['castles']], ['tower', 'N', 519, ['towers']],
  ['hall', 'N', 522, ['halls']], ['museum', 'N', 527, ['museums']], ['gallery', 'N', 529, ['galleries']],
  ['theatre', 'N', 530, ['theater', 'theatres', 'theaters']], ['pub', 'N', 531, ['pubs']], ['cafe', 'N', 533, ['cafes']],
  ['bakery', 'N', 536, ['bakeries']], ['bookshop', 'N', 537, ['bookshops']], ['shop', 'N', 539, ['shops', 'shopping', 'shopped']],
  ['store', 'N', 541, ['stores']], ['stall', 'N', 544, ['stalls']], ['bench', 'N', 545, ['benches']],
  ['pond', 'N', 546, ['ponds']], ['garden', 'N', 549, ['gardens']], ['flower', 'N', 550, ['flowers']],
  ['duck', 'N', 552, ['ducks']], ['swan', 'N', 553, ['swans']], ['deer', 'N', 556], ['cat', 'N', 557, ['cats']], ['collar', 'N', 558, ['collars']],

  // Comida, bebida, mercado, orçamento e compras (A1–A2)
  ['coffee', 'N', 560, ['coffees']], ['milk', 'N', 565], ['juice', 'N', 566, ['juices']], ['soup', 'N', 567, ['soups']],
  ['stew', 'N', 568, ['stews']], ['soda', 'N', 570], ['loaf', 'N', 571, ['loaves']], ['slice', 'N', 575, ['slices']],
  ['scone', 'N', 576, ['scones']], ['cake', 'N', 577, ['cakes']], ['sandwich', 'N', 579, ['sandwiches']],
  ['salad', 'N', 581, ['salads']], ['cheese', 'N', 582], ['butter', 'N', 583], ['sugar', 'N', 588],
  ['salt', 'N', 591], ['pepper', 'N', 592], ['potato', 'N', 593, ['potatoes']], ['carrot', 'N', 596, ['carrots']],
  ['onion', 'N', 602, ['onions']], ['tomato', 'N', 603, ['tomatoes']], ['apple', 'N', 606, ['apples']],
  ['fruit', 'N', 609, ['fruits']], ['veg', 'N', 611], ['fish', 'N', 613], ['meal', 'N', 614, ['meals']],
  ['breakfast', 'N', 616], ['lunch', 'N', 617], ['dinner', 'N', 622], ['pint', 'N', 624, ['pints']],
  ['mug', 'N', 626, ['mugs']], ['bowl', 'N', 627, ['bowls']], ['plate', 'N', 628, ['plates']], ['glass', 'N', 629, ['glasses']],
  ['cuppa', 'N', 630], ['menu', 'N', 631, ['menus']], ['recipe', 'N', 634, ['recipes']], ['cook', 'V', 639, ['cooks', 'cooked', 'cooking']],
  ['taste', 'V', 640, ['tastes', 'tasted', 'tasty']], ['delicious', 'A', 641], ['sweet', 'A', 644], ['bitter', 'A', 646],
  ['euro', 'N', 647, ['euros']], ['cent', 'N', 648, ['cents']], ['coin', 'N', 649, ['coins']], ['cash', 'N', 651],
  ['budget', 'N', 652, ['budgets']], ['bargain', 'N', 654, ['bargains']], ['deal', 'N', 655, ['deals']],
  ['discount', 'N', 656, ['discounts']], ['receipt', 'N', 658, ['receipts']], ['total', 'N', 659],

  // Objetos, mistério da mala, música, cultura, clima e estudo (A1–B1)
  ['luggage', 'N', 661], ['bag', 'N', 667, ['bags']], ['backpack', 'N', 668, ['backpacks']], ['tag', 'N', 669, ['tags']],
  ['label', 'N', 670, ['labels']], ['strap', 'N', 671, ['straps']], ['leather', 'N', 673], ['brass', 'N', 674],
  ['silver', 'N', 676], ['gold', 'N', 679, ['golden']], ['wood', 'N', 680, ['wooden']], ['brick', 'N', 684, ['bricks']],
  ['colour', 'N', 685, ['colours', 'coloured']], ['centre', 'N', 686, ['centres']], ['favourite', 'A', 687, ['favorite', 'favourites']],
  ['neighbour', 'N', 688, ['neighbor', 'neighbours', 'neighbors']], ['grey', 'A', 689, ['gray']],
  ['brown', 'A', 690], ['yellow', 'A', 691], ['orange', 'A', 692], ['purple', 'A', 696], ['pink', 'A', 698],
  ['clue', 'N', 700, ['clues']], ['detail', 'N', 702, ['details']], ['description', 'N', 704, ['descriptions']],
  ['belong', 'V', 707, ['belongs', 'belonged']], ['owner', 'N', 709, ['owners']], ['property', 'N', 710],
  ['confirm', 'V', 711, ['confirms', 'confirmed', 'confirming']], ['guess', 'V', 713, ['guesses', 'guessed']],
  ['guidebook', 'N', 714, ['guidebooks']], ['monk', 'N', 715, ['monks']], ['manuscript', 'N', 716, ['manuscripts']], ['archive', 'N', 717, ['archives']],
  ['page', 'N', 718, ['pages']], ['gran', 'N', 720, ['granny', 'grandson', 'granddaughter', 'mam']], ['lad', 'N', 722, ['lads']], ['chapter', 'N', 724, ['chapters']], ['story', 'N', 726, ['stories']],
  ['poem', 'N', 727, ['poems', 'poetry']], ['novel', 'N', 728, ['novels']], ['author', 'N', 729, ['authors']],
  ['writer', 'N', 730, ['writers']], ['stamp', 'N', 732, ['stamps']], ['locket', 'N', 735, ['lockets']], ['envelope', 'N', 738, ['envelopes']],
  ['fiddle', 'N', 739, ['fiddles', 'fiddler']], ['violin', 'N', 740, ['violins']], ['guitar', 'N', 742, ['guitars']],
  ['flute', 'N', 744, ['flutes']], ['tune', 'N', 746, ['tunes']], ['jig', 'N', 747, ['jigs']], ['melody', 'N', 750, ['melodies']], ['nicely', 'D', 751], ['lively', 'A', 752],
  ['session', 'N', 754, ['sessions']], ['concert', 'N', 755, ['concerts']], ['stage', 'N', 756, ['stages']],
  ['folk', 'N', 758], ['atmosphere', 'N', 759], ['hurry', 'V', 760, ['hurries', 'hurried', 'hurrying']], ['rhythm', 'N', 761], ['musician', 'N', 763, ['musicians']],
  ['busker', 'N', 764, ['buskers']], ['singer', 'N', 765, ['singers']], ['community', 'N', 766, ['communities']], ['sketch', 'N', 768, ['sketches', 'sketched']],
  ['bet', 'V', 769, ['bets']], ['plenty', 'N', 770], ['sing', 'V', 771, ['sings', 'sang', 'sung', 'singing']],
  ['dance', 'V', 772, ['dances', 'danced', 'dancing']], ['clapping', 'N', 773, ['clap']],
  ['weather', 'N', 774], ['rain', 'N', 775, ['rains', 'rained', 'raining', 'rainy']], ['shower', 'N', 776, ['showers']],
  ['wind', 'N', 777, ['winds', 'windy']], ['charge', 'V', 778, ['charges', 'charged', 'charging']], ['cloud', 'N', 779, ['clouds', 'cloudy']], ['sun', 'N', 780, ['sunny']],
  ['pick', 'V', 781, ['picks', 'picked', 'picking']], ['drizzle', 'N', 782], ['regular', 'A', 783, ['regulars', 'regularly']], ['mist', 'N', 784],
  ['manners', 'N', 785, ['manner']], ['fog', 'N', 786, ['foggy']], ['umbrella', 'N', 787, ['umbrellas']],
  ['coat', 'N', 788, ['coats']], ['register', 'V', 789, ['registers', 'registered', 'registering']], ['jacket', 'N', 790, ['jackets']], ['scarf', 'N', 791, ['scarves']],
  ['initial', 'N', 792, ['initials', 'initially']], ['hat', 'N', 793, ['hats']], ['shoe', 'N', 794, ['shoes']], ['absolute', 'A', 795, ['absolutely']],
  ['verse', 'N', 796, ['verses']], ['pocket', 'N', 797, ['pockets']],
  ['vendor', 'N', 798, ['vendors']], ['librarian', 'N', 799, ['librarians']], ['lecturer', 'N', 800, ['lecturers']],
  ['professor', 'N', 801, ['professors']], ['hum', 'V', 802, ['hums', 'hummed', 'humming']], ['portrait', 'N', 803, ['portraits']],
  ['conductor', 'N', 804, ['conductors']], ['swear', 'V', 805, ['swears', 'swore', 'sworn']], ['guard', 'N', 806, ['guards']],
  ['arch', 'N', 2100, ['arches']], ['delighted', 'A', 2200], ['hence', 'D', 2300], ['silversmith', 'N', 2400, ['silversmiths']],
  ['clerk', 'N', 812, ['clerks']], ['tourist', 'N', 813, ['tourists']], ['visitor', 'N', 817, ['visitors']],
  ['traveller', 'N', 819, ['traveler', 'travellers', 'travelers']], ['passenger', 'N', 820, ['passengers']],
  ['colleague', 'N', 822, ['colleagues']], ['classmate', 'N', 823, ['classmates']], ['group', 'N', 825, ['groups']],
  ['clock', 'N', 829, ['clocks']], ['calendar', 'N', 830], ['weekend', 'N', 832, ['weekends']],
  ['afternoon', 'N', 833, ['afternoons']], ['evening', 'N', 834, ['evenings']], ['midnight', 'N', 836], ['noon', 'N', 838],
  ['monday', 'P', 840], ['tuesday', 'P', 841], ['wednesday', 'P', 846], ['thursday', 'P', 847], ['friday', 'P', 848], ['saturday', 'P', 849], ['sunday', 'P', 850],
  ['eight', 'X', 851], ['nine', 'X', 852], ['ten', 'X', 853], ['eleven', 'X', 854], ['twelve', 'X', 855],
  ['thirteen', 'X', 856], ['fourteen', 'X', 858], ['fifteen', 'X', 859], ['sixteen', 'X', 860], ['seventeen', 'X', 861], ['eighteen', 'X', 862], ['nineteen', 'X', 863],
  ['twenty', 'X', 864], ['thirty', 'X', 865], ['forty', 'X', 866], ['fifty', 'X', 867], ['sixty', 'X', 869], ['seventy', 'X', 871], ['eighty', 'X', 872], ['ninety', 'X', 873], ['hundred', 'X', 874],
  ['fourth', 'A', 875], ['fifth', 'A', 877], ['zero', 'X', 878],
  ['prefer', 'V', 880, ['prefers', 'preferred']], ['invite', 'V', 881, ['invites', 'invited', 'inviting', 'invitation']],
  ['join', 'V', 882, ['joins', 'joined', 'joining']], ['follow', 'V', 883, ['follows', 'followed', 'following']],
  ['mention', 'V', 884, ['mentions', 'mentioned']], ['clarify', 'V', 885, ['clarifies', 'clarified']],
  ['negotiate', 'V', 888, ['negotiates', 'negotiated']], ['provenance', 'N', 889], ['heritage', 'N', 891],
  ['georgian', 'A', 892], ['victorian', 'A', 893], ['medieval', 'A', 894], ['celtic', 'A', 895],
  ['antique', 'N', 900, ['antiques']], ['vintage', 'A', 902], ['handcrafted', 'A', 905], ['handmade', 'A', 907],
  ['original', 'A', 908, ['originally']], ['authentic', 'A', 911], ['date', 'V', 912, ['dates', 'dated']],
  ['usually', 'D', 913], ['especially', 'D', 914], ['obviously', 'D', 915], ['honestly', 'D', 917], ['luckily', 'D', 918],
  ['unless', 'F', 920], ['however', 'D', 922], ['therefore', 'D', 924], ['meanwhile', 'D', 925], ['otherwise', 'D', 926],
  ['advance', 'N', 929], ['option', 'N', 932, ['options']], ['choice', 'N', 933, ['choices']], ['route', 'N', 936, ['routes']],
  ['journey', 'N', 938, ['journeys']], ['trip', 'N', 939, ['trips']], ['tour', 'N', 942, ['tours']],
  ['repeat', 'V', 943, ['repeats', 'repeated', 'repeating']], ['worries', 'N', 946], ['penny', 'N', 948, ['pence']],
  ['practise', 'V', 949, ['practised', 'practising']], ['recognise', 'V', 950, ['recognised']], ['organise', 'V', 954, ['organised']],
  ['realise', 'V', 955, ['realised']], ['apologise', 'V', 956, ['apologised']], ['programme', 'N', 958, ['programmes']],
  ['metre', 'N', 960, ['metres', 'meter', 'meters']], ['kilometre', 'N', 961, ['kilometres', 'kilometer', 'kilometers']],
  ['catalogue', 'N', 963, ['catalog']], ['cheque', 'N', 965, ['cheques']], ['dialogue', 'N', 966, ['dialog']],
]

const freq = new Map()
const lemmas = new Map()

const addFreq = (forma, rank) => {
  const k = forma.toLowerCase().trim()
  if (!k || !/^[a-z]+(?:-[a-z]+)*$/.test(k)) return
  const prev = freq.get(k)
  if (prev === undefined || rank < prev) freq.set(k, rank)
}

const addLemma = (lema, classe, rank) => {
  const k = lema.toLowerCase().trim()
  if (!k || !/^[a-z]+(?:-[a-z]+)*$/.test(k)) return
  const cls = /^[NVADFPX]$/.test(classe || '') ? classe : 'X'
  const prev = lemmas.get(k)
  if (!prev || rank < prev.r) lemmas.set(k, { l: k, c: cls, r: rank })
}

// 1. Entradas das listas-alvo versionadas (postos reais wordfreq 3.1.1 + formas UD English-EWT)
for (const p of [...a1, ...a2]) {
  const r = typeof p.r === 'number' ? p.r : 1800
  if (!p.l.includes(' ')) {
    addLemma(p.l, p.c, r)
    addFreq(p.l, r)
    for (const f of p.f ?? []) addFreq(f, r)
  } else {
    // Expressões multi-palavra ("there is", "post office", "train station"): registra os componentes no posto da expressão
    for (const w of p.l.split(/\s+/)) addFreq(w, r)
  }
  for (const alt of p.alt ?? []) {
    if (!alt.includes(' ')) {
      addFreq(alt, r)
      addLemma(alt, p.c, r)
    } else {
      for (const w of alt.split(/\s+/)) addFreq(w, r)
    }
  }
}

// 2. Complemento documentado
for (const [lema, cls, rank, extras = []] of COMPLEMENTO) {
  addLemma(lema, cls, rank)
  addFreq(lema, rank)
  for (const f of extras) addFreq(f, rank)
}

// Ordenação determinística: posto crescente, desempate alfabético
const freqOrd = [...freq.entries()].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))
const lemasOrd = [...lemmas.values()].sort((a, b) => a.r - b.r || a.l.localeCompare(b.l))

const dados = new URL('./dados/', import.meta.url)
writeFileSync(new URL('freq-en.txt', dados), freqOrd.map(([k, v]) => `${k} ${v}`).join('\n') + '\n')
writeFileSync(new URL('lemas-en.txt', dados), lemasOrd.map(x => `${x.l} ${x.c}`).join('\n') + '\n')
console.log(`freq-en.txt: ${freqOrd.length} formas · lemas-en.txt: ${lemasOrd.length} lemas`)
