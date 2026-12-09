// Escrita e romanização para casar o que o jogador escreveu com itens do currículo (sem DOM).
// O jogador pode escrever na escrita nativa, em romanização ou em português; aqui só se compara.
// ja: katakana → hiragana, romaji (Hepburn ou digitação de teclado) → hiragana.
// zh: pinyin sem tons (marcas ou números). ar/arz: sem harakat/tatweel; "franco" (3 = ع, 7 = ح) em minúsculas.
// de/fr/en (alfabeto latino): por PALAVRA inteira (" ein brot bitte "), sem acento; ß = ss; ä/ö/ü sem trema
// (o alvo também aceita ae/oe/ue: `variantesLatinas`). Tirar os espaços faria "Rot, bitte" casar em "Brot, bitte".

const ROMAJI: Record<string, string> = {
  kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ', sha: 'しゃ', shu: 'しゅ', sho: 'しょ', sya: 'しゃ', syu: 'しゅ', syo: 'しょ',
  cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ', nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ',
  hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ', mya: 'みゃ', myu: 'みゅ', myo: 'みょ', rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ',
  gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ', ja: 'じゃ', ju: 'じゅ', jo: 'じょ', jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ',
  bya: 'びゃ', byu: 'びゅ', byo: 'びょ', pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ',
  shi: 'し', chi: 'ち', tsu: 'つ', tu: 'つ', si: 'し', ti: 'ち', fu: 'ふ', hu: 'ふ', ji: 'じ', zi: 'じ', di: 'ぢ', du: 'づ',
  ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ', sa: 'さ', su: 'す', se: 'せ', so: 'そ',
  ta: 'た', te: 'て', to: 'と', na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
  ha: 'は', hi: 'ひ', he: 'へ', ho: 'ほ', ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も',
  ya: 'や', yu: 'ゆ', yo: 'よ', ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ', wa: 'わ', wo: 'を',
  ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご', za: 'ざ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
  da: 'だ', de: 'で', do: 'ど', ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ',
  pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ', a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お',
}
const CHAVES = Object.keys(ROMAJI).sort((a, b) => b.length - a.length)

/** Katakana → hiragana (ー vira a vogal longa depois, só para comparar). */
export function hiragana(s: string): string {
  return s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60))
}

/** Romaji → hiragana. Aceita Hepburn com mácron (ō), "ou"/"oo", n' e consoante dobrada (kitte → きって). */
export function romajiParaKana(entrada: string): string {
  let s = entrada.toLowerCase().normalize('NFD').replace(/[̄̂]/g, ':').normalize('NFC')
  s = s.replace(/([aeiou]):/g, (_, v: string) => v + (v === 'o' ? 'u' : v === 'e' ? 'i' : v))
  let out = ''
  for (let i = 0; i < s.length;) {
    const c = s[i]
    if (!/[a-z]/.test(c)) { out += c; i++; continue }
    if (c === 'n' && (s[i + 1] === "'" || s[i + 1] === undefined || !/[aeiouy]/.test(s[i + 1]))) {
      out += 'ん'; i += s[i + 1] === "'" ? 2 : 1; continue
    }
    if (c !== 'n' && c === s[i + 1] && /[bcdfghjkmprstvwz]/.test(c)) { out += 'っ'; i++; continue }
    const k = CHAVES.find(k => s.startsWith(k, i))
    if (k) { out += ROMAJI[k]; i += k.length; continue }
    out += c; i++
  }
  return out
}

const sinais = /[\s、。，．,.!?！？「」『』…~〜・:;"'()（）\-]/g

/** Forma comparável de um texto em japonês: hiragana, sem pontuação nem espaços; romaji vira kana. */
export function normalizarJa(texto: string): string {
  const t = texto.normalize('NFKC')
  const kana = /[a-z]/i.test(t) ? romajiParaKana(t) : t
  return hiragana(kana).replace(sinais, '').replace(/ー/g, '')
}

/** Pinyin ou hanzi comparável: sem tons, sem espaços, minúsculo. */
export function normalizarZh(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[1-5]/g, '').replace(sinais, '').replace(/ü|v/g, 'u')
}

/**
 * Grafia árabe comparável, preservando os limites das palavras: sem harakat, alif sobrescrito e taṭwīl;
 * alif com hamza/madda/waṣla = ا; ؤ = و; ئ e ى = ي; ة = ه (como se digita no Egito).
 */
export function grafiaAr(texto: string): string {
  return texto.normalize('NFC').replace(/[\u064B-\u0652\u0670\u0640]/gu, '').replace(/[\u0622\u0623\u0625\u0671]/gu, '\u0627')
    .replace(/\u0624/gu, '\u0648').replace(/[\u0626\u0649]/gu, '\u064A').replace(/\u0629/gu, '\u0647').toLowerCase()
}

/** #552: palavras árabes comparáveis (grafiaAr), lembrando se a palavra crua terminava em ة (substantivo feminino). */
export function palavrasAr(texto: string): { w: string; ta: boolean }[] {
  return grafiaAr(texto.replace(/ة/gu, 'ۃ')).split(/[^\p{L}\p{N}]+/u).filter(Boolean)
    .map(x => ({ w: x.replace(/ۃ/gu, 'ه'), ta: x.endsWith('ۃ') }))
}

// Clíticos do egípcio: conjunção (و، ف) + preposição/artigo (ب، ل، ال، بال، لل، عال) antes; posse (ي، ك، ه، ها،
// نا، كم، هم، يا em دوايا) e plural/dual (ات، ين، ون) depois. ك "como" fica de fora: كمية não é ك + مية.
const PRE_AR = ['', 'و', 'ف'].flatMap(c => ['', 'ال', 'بال', 'لل', 'عال', 'ب', 'ل'].map(p => c + p))
const POSSE_AR = new Set(['ي', 'يا', 'ك', 'كي', 'كو', 'كم', 'ه', 'ها', 'هم', 'نا', 'ني'])
const PLURAL_AR = new Set(['ات', 'ين', 'ون'])

/** #552: a palavra (já em grafiaAr) é a forma `g` (uma palavra, grafiaAr) com clíticos, e não outra palavra que a
 *  contém: الجامعة (universidade) não é جامع, أهمية/كمية não são مية, الدوام não é دوا. Artigo com posse não existe
 *  (الجامعه = a universidade, não "a mesquita dele"); ة escrita depois da forma também é outra palavra (جامعة). */
export function ehFormaAr(p: { w: string; ta: boolean }, g: string): boolean {
  if (!g) return false
  for (const pre of PRE_AR) {
    if (!p.w.startsWith(pre)) continue
    const resto = p.w.slice(pre.length)
    if (resto === g) return true
    const artigo = pre.includes('ال') || pre.endsWith('لل')
    const ok = (suf: string) => (PLURAL_AR.has(suf) || (POSSE_AR.has(suf) && !artigo)) && !(suf === 'ه' && p.ta)
    // ة vira ت antes do sufixo: شنطتي، كراستك، ساعتين؛ e cai no plural: شنطات.
    if (g.endsWith('ه') && g.length > 2) {
      const raiz = g.slice(0, -1)
      if (resto.startsWith(`${raiz}ت`) && (ok(resto.slice(raiz.length + 1)) || resto.slice(raiz.length + 1) === 'ين')) return true
      if (resto === `${raiz}ات`) return true
    }
    if (resto.startsWith(g) && ok(resto.slice(g.length))) return true
  }
  return false
}

/** Árabe sem harakat e tatweel; "franco" minúsculo sem espaços. */
export function normalizarAr(texto: string): string {
  return grafiaAr(texto).replace(/[\s،؟.!?,'-]/g, '')
}

/** Idiomas escritos em alfabeto latino, com espaço entre as palavras: comparam por palavra inteira. */
export const LATINOS: ReadonlySet<string> = new Set(['de', 'fr', 'en', 'es', 'it'])
export const ehLatino = (lang: string) => LATINOS.has(lang)

/** Latim comparável por palavra: " ich moechte eine brezel bitte " ('' se não há palavra). ß → ss, sem acentos.
 *  #555: ligaduras francesas œ/æ → oe/ae ("ma sœur" = "ma soeur"); o alemão não usa œ/æ, nada muda para ele. */
export function normalizarLatino(texto: string): string {
  const t = texto.normalize('NFKC').toLowerCase().replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  return t ? ` ${t} ` : ''
}

/** Formas aceitas de um alvo em alemão: "möchte" casa com "möchte", "mochte" e "moechte". */
export function variantesLatinas(alvo: string): string[] {
  const expandido = alvo.replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
  return [...new Set([normalizarLatino(alvo), normalizarLatino(expandido)])].filter(Boolean)
}

/** O texto (cru ou já normalizado) contém o alvo como palavra(s) inteira(s), com ou sem trema/ß?
 *  `normalizarLatino` é idempotente, então normaliza sempre: texto cru com espaço inicial (" Ich möchte…")
 *  não escapa da comparação por causa de maiúscula/trema. */
export function contemPalavras(texto: string, alvo: string): boolean {
  const t = normalizarLatino(texto)
  return Boolean(t) && variantesLatinas(alvo).some(v => t.includes(v))
}

export function normalizar(lang: string, texto: string): string {
  if (lang === 'ja') return normalizarJa(texto)
  if (lang === 'zh') return normalizarZh(texto)
  if (lang === 'ar' || lang === 'arz') return normalizarAr(texto)
  if (ehLatino(lang)) return normalizarLatino(texto)
  return texto.toLowerCase().replace(sinais, '')
}

/** Palavras de alemão frequentes (A1) que não existem como palavra em português: prova de que o jogador escreveu em alemão. */
const PALAVRAS_DE = new Set(('ich du sie er es wir ihr ist bin bist sind seid hat habe hast haben das der die den dem des ein eine einen einem nicht kein keine und oder aber '
  + 'bitte danke hallo tschuss tschuess nein was wo wie wer woher wohin wann warum heute morgen gestern hier dort jetzt null eins zwei drei vier funf fuenf sechs sieben acht neun zehn '
  + 'gut sehr mit ohne fur fuer kaffee brezel brezeln guten tag abend morgen moechte mochte heisse heisst kann konnen koennen mochten ich mein meine dein deine ihre noch auch '
  + 'gern gerne viel wieder zusammen frau herr entschuldigung genau toll schoen alles nichts etwas immer nur uhr holz boot fahrrad werkstatt baeckerei backerei '
  // Objetos das fichas e palavras curtas do dia a dia: sem elas, "Kette da?" / "Werkzeug da?" (2 palavras, 1 substantivo)
  // caem abaixo de 0,3 e o alemão curto vira português. Todas inequivocamente alemãs (não existem em português).
  + 'kette kiste tute nusszopf werkzeug form brot milch zucker tee kuchen auf aus bis wiedersehen kostet langsamer bedeutet spat '
  + 'messen markieren ruhig vorsicht kaputt schnell deutsch brasilien name nie oft fertig bereit zuruck allein '
  // #420: objetos de Frau Yilmaz, Martina Seidel e Dr. Lenz (sem trema, com e sem "e": Äpfel = apfel/aepfel).
  + 'apfel aepfel birne birnen traube trauben markt markte maerkte stammtisch saft safte saefte wein ratsel raetsel kamm kamme kaemme '
  + 'archiv buch bucher buecher schild schilder '
  // #426 (revisão): plurais e o ß de Maß que faltavam — "Maß da?", "Maße da?", "Archive da?", "Stammtische da?"
  // caíam em português (fracaoNativa 0). ß → ss: Maß = mass, Maße = masse. Nenhuma delas existe em português
  // ("massa", "arquivo", "mercado" são outras palavras). "mas" sozinho NÃO entra: é português.
  + 'mass masse archive stammtische').split(' '))

/** #555: palavras inequivocamente francesas (A1/A2) e objetos das fichas de Strasbourg, já normalizadas
 *  (sem acento, œ → oe). Ficam de fora as que o português compartilha: de, a, ou, se, me, que, mais, cafe,
 *  para, com, um, tu, as, entre, jamais, mal, pire, triste, contente, grande, creme, menu, euro, metro,
 *  boutique, poste, classe, livre, cinema, dormir, croissant… — "quero um café" e "quero um croissant" seguem português.
 *  #563: também fora as que o português escreve igual sem acento: dois, nos (nós), tres (três), ta (tá), ai (aí), va (vá),
 *  vais, mes (mês), es (és), meme — senão "tá bom, obrigado" e "eu tenho três filhos" deixavam de ser português. */
const PALAVRAS_FR = new Set(('je moi toi lui eux elle elles nous vous on il ils ce cet cette ces celui celle ceux celles '
  + 'le les un une des du au aux mon ma ton tes son sa ses notre votre vos leur leurs '
  + 'suis est sommes etes sont avons avez ont vas allons allez vont fais fait font faisons '
  + 'veux veut voudrais vouloir peux peut pouvons pouvez pouvoir doit devons devoir faut faud falloir '
  + 'sais sait savons savoir connais connait connaitre comprendre comprends comprend comprenez '
  + 'dis dit dites dire demande demandez demander reponds repond repondre vois voit voyons voir '
  + 'entends entend entendre ecoute ecoutez ecouter regarde regardez regarder attends attendez attendre '
  + 'cherche chercher trouve trouver donner donne donnez prendre prends prend prenons mettre mets met '
  + 'partir pars part sortir sors sort entrer reste rester arriver arrive tomber tombe porter porte '
  + 'ouvrir ouvre fermer ferme commencer commence finir finit choisir choisis choisit jouer joue joues '
  + 'chanter chante danser danse marcher courir cours dors dort lire lis lit ecrire ecris ecrit '
  + 'manger mange boire bois gouter goutte aimer aime adore adorer preferer prefere acheter achete vendre vends '
  + 'payer paie couter coute coutera parler parle parlez venir viens vient aller '
  + 'et ni donc or car aussi alors ainsi puis apres avant pendant depuis jusqu chez vers sous sur dans avec sans pour par contre parmi '
  + 'ne pas toujours souvent parfois trop peu beaucoup bien mieux plus moins assez tant tellement vraiment surement presque environ seulement '
  + 'oui non merci pardon bonjour bonsoir salut coucou revoir bientot demain hier aujourd hui maintenant tard tot deja encore enfin '
  + 'madame monsieur mademoiselle messieurs dames comment quoi quel quelle quels quelles pourquoi quand combien qui '
  + 'qu est ce cela ceci tout toute tous toutes chaque plusieurs autre autres seul seule personne rien quelque chose choses '
  + 'bon bonne bons bonnes mauvais mauvaise petit petite petits petites grand grands gros grosse nouveau nouvelle vieux vieille jeune jeunes joli jolie beau belle beaux belles chaud chaude froid froide frais fraiche '
  + 'pain pains four fours boulangerie patisserie lait eau jus pomme pommes tarte tartes flambee flambees diner diners table tables repas carte cartes prix centime centimes monnaie billet billets '
  + 'gare train trains tram trams bus autobus voiture voitures velo velos pied pieds rue rues avenue avenues place places pont ponts riviere rivieres fleuve ville villes village villages quartier quartiers '
  + 'maison maisons appartement appartements chambre chambres porte portes fenetre fenetres mur murs toit toits escalier escaliers etage etages jardin jardins cour eglise eglises cathedrale cathedrales chateau chateaux musee musees '
  + 'magasin magasins pharmacie pharmacies banque banques ecole ecoles maitre maitres maitresse maitresses eleve eleves professeur professeurs etudiant etudiants '
  + 'cahier cahiers page pages lettre lettres mot mots journal journaux musique musiques chanson chansons valse valses accordeon accordeons film films theatre theatres photo photos image images gravure gravures '
  + 'horloge horloges apotre apotres christ dieu ciel soleil lune etoile etoiles pluie neige vent vents temps saison saisons printemps ete automne hiver '
  + 'jour jours annee annees mois semaine semaines lundi mardi mercredi jeudi vendredi samedi dimanche matin matins midi minuit soir soirs nuit nuits heure heures minute minutes seconde secondes '
  + 'faim soif fatigue fatiguee malade content heureux heureuse fache fachee perdu perdue '
  + 'bresilien bresilienne francais francaise allemand allemande anglais anglaise americain americaine italien italienne espagnol espagnole suisse belge canadien canadienne japonais japonaise chinois '
  + 'professeure boulangere patissiere cuisinier cuisiniere serveur serveuse vendeur vendeuse medecin docteur avocat avocate ingenieur etudiante elevee').split(' '))

/** #680/#683: palavras inequivocamente inglesas (A1–B1), termos cotidianos de Dublin e objetos da conversa livre,
 *  já normalizadas (minúsculas, sem acento). Ficam de fora palavras que o português compartilha (com ou sem acento),
 *  como a, as, do, me, no, so, to, come, some, more, ate, use, note, time, face, case, move, prove, late, mate,
 *  role, file, bone, pure, bar, data, base, area, cafe, menu, hotel, taxi, metro, euro, euros, cinema, real, local,
 *  final, total, normal, popular, social, show, ok, okay, soda, pub — para frases em português seguirem português. */
const PALAVRAS_EN = new Set(('i am is are was were been being be have has had having does did done doing will would shall should can could may might must '
  + 'the an and or of in on at for not but you your yours he him his she her hers it its we our ours they them their theirs my mine '
  + 'this that these those with from about into over under near next behind between through across around down out off up away back '
  + 'here there where when what which who whom whose why how yes yeah nope please thanks thank cheers sorry pardon excuse '
  + 'hello hi hiya hey goodbye bye morning afternoon evening night today tomorrow yesterday now then soon later always never often sometimes usually already still again just only very really quite too much many most any every each all both few little other another such own '
  + 'dont doesnt didnt isnt arent wasnt werent wont wouldnt couldnt shouldnt havent hasnt hadnt cant im youre hes shes were theyre ive youve weve theyve id youd hed shed wed theyd ill youll well theyll whats wheres whos thats theres heres lets '
  + 'good better best bad worse worst grand lovely brilliant nice great fine right wrong big small old new young long short high low hot cold warm cool fresh open closed free busy ready hungry thirsty tired happy sad lost early fast slow slower slowly quiet loud cheap expensive clean beautiful famous '
  + 'want wants wanted need needs needed like likes liked love loves loved know knows knew known think thinks thought understand understands understood speak speaks spoke spoken talk talks talked say says said tell tells told ask asks asked answer answers answered '
  + 'see sees saw seen look looks looked watch watches watched hear hears heard listen listens listened read reads reading write writes wrote written buy buys bought sell sells sold pay pays paid cost costs get gets got gotten give gives gave given take takes took taken make makes made '
  + 'go goes went gone going walk walks walked run runs ran stay stays stayed wait waits waited find finds found lose loses lost keep keeps kept leave leaves left arrive arrives arrived meet meets met help helps helped try tries tried '
  + 'work works worked study studies studied learn learns learned learnt teach teaches taught play plays played sing sings sang eat eats eaten drink drinks drank drunk cook cooks cooked open opens opened close closes closed start starts started finish finishes finished stop stops stopped turn turns turned cross crosses crossed '
  + 'bring brings brought carry carries carried show shows showed shown check checks checked remember remembers remembered forget forgets forgot forgotten live lives lived feel feels felt mean means meant prefer prefers preferred choose chooses chose chosen compare compares compared explain explains explained believe believes believed agree agrees agreed hope hopes hoped wish wishes wished enjoy enjoys enjoyed visit visits visited travel travels travelled traveled call calls called send sends sent return returns returned follow follows followed hold holds held sit sits sat stand stands stood put puts change changes changed order orders ordered bargain negotiate confirm collect '
  + 'tea teas cuppa irish stew stews bread breads loaf loaves vegetable vegetables veg potato potatoes carrot carrots onion onions apple apples coffee milk water juice soup cake scone scones breakfast lunch dinner food meal drink pint pints cup cups bowl mug basket baskets '
  + 'suitcase suitcases luggage bag bags ticket tickets platform platforms train trains station stations timetable timetables departures board schedule receipt receipts clue clues postcard postcards map maps guidebook guidebooks manuscript manuscripts stamp stamps fiddle fiddles violin music song songs tune tunes session sessions '
  + 'bridge bridges river door doors clock book books bookshop library libraries college university campus square park garden gardens street road lane corner market stall shop arcade castle cathedral church museum gallery theatre theater house houses home room flat window wall bench tree trees duck ducks swan swans deer bird birds dog dogs '
  + 'weather rain rainy wind windy sun sunny cloud cloudy umbrella coat jacket money price coin coins cent cents pound bill budget deal colour color colours colors centre center neighbour neighbor neighbours neighbors favourite favorite '
  + 'name friend friends student students teacher musician vendor people person man men woman women child children family brother sister mother father granny monk monks hand hour hours minute minutes day days week weeks month months year years '
  + 'monday tuesday wednesday thursday friday saturday sunday one two three four five six seven eight nine ten eleven twelve twenty thirty fifty hundred thousand million first second third left straight north south east west way place city town country world history story stories word words language question problem idea reason opinion help kind sort bit piece pair thing things something nothing everything anything someone anyone everyone nobody maybe perhaps course because although while until since before after during without instead however actually probably certainly definitely especially finally recently immediately anyway together alone enough almost rather though indeed bother '
  + 'dublin ireland english brazilian brazil craic').split(' '))

/** Proporção do texto na escrita do idioma (para saber se o jogador escreveu no idioma ou em português).
 *  Alfabeto latino: proporção de palavras inequivocamente do idioma (alemão, francês e inglês: listas acima). */
export function fracaoNativa(lang: string, texto: string): number {
  if (ehLatino(lang)) {
    const palavras = lang === 'de' ? PALAVRAS_DE : lang === 'fr' ? PALAVRAS_FR : lang === 'en' ? PALAVRAS_EN : null
    if (!palavras) return 0
    const ps = normalizarLatino(texto).trim().split(' ').filter(Boolean)
    return ps.length ? ps.filter(p => palavras.has(p)).length / ps.length : 0
  }
  const re = lang === 'ja' ? /[぀-ヿ一-鿿]/ : lang === 'zh' ? /[一-鿿]/ : /[؀-ۿ]/
  const letras = [...texto].filter(c => /\p{L}/u.test(c))
  return letras.length ? letras.filter(c => re.test(c)).length / letras.length : 0
}

const PALAVRAS_PT = /\b(o|a|que|é|eu|você|voce|não|nao|isso|como|se|diz|qual|de|do|da|um|uma|para|por|com|meu|minha|gosto|quero|sim|obrigad[oa]|tudo|bem|me|ajuda|porque|quando|onde|muito)\b/gi

/** O jogador escreveu em português (ponte)? Heurística barata: palavras-função do português.
 *  Com `lang` latino, alemão curto ("Ist sie da?", "Um zehn!") não conta: palavras do idioma pesam contra. */
export function parecePortuguesBr(texto: string, lang = ''): boolean {
  // Em francês, «quais» também existe (cais), mas a pergunta brasileira
  // «quais são as ruas?» precisa da ponte. Artigos/verbos franceses ainda pesam contra.
  const n = (texto.match(PALAVRAS_PT) ?? []).length + (lang === 'fr' ? (texto.match(/\b(?:quais|são|sao)\b/gi) ?? []).length : 0)
  const total = texto.split(/\s+/).filter(Boolean).length
  if (!total || n / total < 0.3) return false
  if (ehLatino(lang) && fracaoNativa(lang, texto) * total >= n) return false
  return true
}

/** Nome do idioma em português (prompt, memória confirmada, interface). */
export const NOME_IDIOMA: Record<string, string> = { ja: 'japonês', zh: 'mandarim', arz: 'árabe', ar: 'árabe', de: 'alemão', fr: 'francês', en: 'inglês', es: 'espanhol' }
export const nomeIdioma = (lang: string) => NOME_IDIOMA[lang] ?? lang

/** O que o modo local "ouve" quando o jogador só chegou perto (abre com a saudação do morador). */
export const SAUDACAO_LOCAL: Record<string, string> = { ja: 'こんにちは', zh: '你好', arz: 'اهلا', ar: 'مرحبا', de: 'Hallo', fr: 'Bonjour', en: 'Hello' }

// #524: tom do pinyin. O motor compara pinyin sem tom (o jogador digita "da gu" ou "dagu"), mas quando o jogador
// ESCREVE o tom e ele contradiz o item, é outra palavra: "wǒ xiǎng dǎ gǔ" (打鼓, tocar tambor) não é 大鼓 (dàgǔ),
// "wǒ yào diǎn cài" (要点菜) não é 药店 (yàodiàn). Sem tom, nada muda (homófonos continuam casando).
const MARCAS: Record<string, [string, number]> = {
  ā: ['a', 1], á: ['a', 2], ǎ: ['a', 3], à: ['a', 4], ē: ['e', 1], é: ['e', 2], ě: ['e', 3], è: ['e', 4],
  ī: ['i', 1], í: ['i', 2], ǐ: ['i', 3], ì: ['i', 4], ō: ['o', 1], ó: ['o', 2], ǒ: ['o', 3], ò: ['o', 4],
  ū: ['u', 1], ú: ['u', 2], ǔ: ['u', 3], ù: ['u', 4], ǖ: ['ü', 1], ǘ: ['ü', 2], ǚ: ['ü', 3], ǜ: ['ü', 4],
}
const MARCAR: Record<string, string> = Object.fromEntries(Object.entries(MARCAS).map(([m, [v, n]]) => [`${v}${n}`, m]))

/** "yao4 dian3" → "yào diǎn" (regra da marca: a/e; senão o de "ou"; senão a última vogal). Tom 5 = neutro, sem marca. */
function numerosParaMarcas(s: string): string {
  return s.replace(/([a-zü]+)([1-5])/g, (_, sil: string, d: string) => {
    if (d === '5') return sil
    const i = /[ae]/.test(sil) ? sil.search(/[ae]/) : sil.includes('ou') ? sil.indexOf('o') : Math.max(...[...'iouü'].map(v => sil.lastIndexOf(v)))
    return i < 0 ? sil : sil.slice(0, i) + (MARCAR[`${sil[i]}${d}`] ?? sil[i]) + sil.slice(i + 1)
  })
}

/** Só letras, minúsculas, com as marcas de tom; v = ü. */
const letrasPinyin = (s: string) => numerosParaMarcas(s.normalize('NFC').toLowerCase().replace(/v/g, 'ü')).replace(/[^a-züā-ǜà-ü]/g, '')
const tomDe = (c: string) => MARCAS[c]?.[1] ?? 0
const semTom = (c: string) => MARCAS[c]?.[0] ?? c

/** O jogador escreveu algum tom (marca ou número)? */
export const temTomPinyin = (texto: string) => /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i.test(texto.normalize('NFC')) || /[a-zü][1-4]/i.test(texto)

/** O pinyin `rom` (com tom) aparece no texto sem tom CONTRADITÓRIO? Tom omitido pelo jogador, sílaba neutra no item
 *  e o sandhi de 一 (yi) e 不 (bu) valem qualquer tom. Partes separadas por 〜/… precisam aparecer todas. */
export function pinyinCompativel(texto: string, rom: string): boolean {
  const L = [...letrasPinyin(texto)]
  const T = L.map(semTom).join('')
  return rom.split(/[〜~…]+/).map(letrasPinyin).filter(Boolean).every(p => {
    const R = [...p]
    const Rt = R.map(semTom).join('')
    for (let k = T.indexOf(Rt); k >= 0; k = T.indexOf(Rt, k + 1)) {
      const ok = R.every((r, i) => {
        const a = tomDe(L[k + i]), b = tomDe(r)
        if (!a || !b || a === b) return true
        // sandhi: 一 (yī/yí/yì) e 不 (bù/bú)
        const ant = R[i - 1]
        return (semTom(r) === 'i' && ant === 'y') || (semTom(r) === 'u' && ant === 'b')
      })
      if (ok) return true
    }
    return false
  })
}
