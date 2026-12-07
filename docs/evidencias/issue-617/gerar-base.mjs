// Gerador one-off da base canônica #617 (t2 da missão #612).
// Lê src/content/data/conhecimento.json, completa as 5 cidades + FAQ de interface + perfis de NPCs
// e regrava o JSON único. Fontes: src/content/{cidade}.ts, {cidade}-mapa.ts, conversa/{cidade}.ts.
// Uso: node docs/evidencias/issue-617/gerar-base.mjs   (a partir da raiz do repo)
import { readFileSync, writeFileSync } from 'node:fs'

const PATH = 'src/content/data/conhecimento.json'
// Fonte pristine (pré-#617): o gerador é idempotente e reproduzível a partir deste snapshot.
const ORIGINAL = 'docs/evidencias/issue-617/conhecimento-original.json'
const base = JSON.parse(readFileSync(ORIGINAL, 'utf8'))
base.schemaVersion = '1.2.0'

const bi = (target, pt) => ({ target, pt })
const L = (a1t, a1p, a2t, a2p, b1t, b1p) => ({ A1: bi(a1t, a1p), A2: bi(a2t, a2p), B1: bi(b1t, b1p) })
const intent = (o) => o

// ── 1. interfaceRefusal das cidades existentes ──────────────────────────────
base.cities.freiburg.interfaceRefusal = L(
  'Das ist eine Frage zum Spiel, nicht zur Stadt. Frag den Guide (den schwebenden Knopf).',
  'Isso é sobre o jogo, não sobre a cidade. Pergunte ao Guia (o botão flutuante).',
  'Entschuldigung, das betrifft den Bildschirm des Spiels. Ich kenne nur die Stadt. Frag bitte den Guide.',
  'Desculpe, isso é sobre a tela do jogo. Só conheço a cidade. Pergunte ao Guia.',
  'Das ist eine Frage zur Steuerung des Spiels, dazu kann ich nichts sagen. Frag den schwebenden Guide-Knopf.',
  'Isso é sobre os controles do jogo, não posso responder. Pergunte ao botão flutuante do Guia.',
)
base.cities.strasbourg.interfaceRefusal = L(
  'Ça, c’est une question sur le jeu, pas sur la ville. Demande au Guide (le bouton flottant).',
  'Isso é sobre o jogo, não sobre a cidade. Pergunte ao Guia (o botão flutuante).',
  'Pardon, ça concerne l’écran du jeu. Moi, je connais la ville. Demande au Guide.',
  'Desculpe, isso é sobre a tela do jogo. Só conheço a cidade. Pergunte ao Guia.',
  'C’est une question sur les commandes du jeu, je ne peux pas y répondre. Demande au bouton flottant du Guide.',
  'Isso é sobre os controles do jogo, não posso responder. Pergunte ao botão flutuante do Guia.',
)

// ── 2. profession + limits dos NPCs existentes ──────────────────────────────
const perfisExistentes = {
  lena: ['Criança da Münsterplatz, neta da padeira Frau Hug; brinca de barquinho no Bächle.',
    ['Não sabe os preços da padaria além do básico', 'Não conhece a história antiga da cidade', 'Não fala de assuntos fora da praça e do barco']],
  hug: ['Padeira, dona da Bäckerei Hug na Münsterplatz; avó da Lena.',
    ['Não sabe consertar relógios ou barcos', 'Não conhece a história antiga em detalhe (isso é com o Dr. Lenz)', 'Não fala português']],
  jonas: ['Criança que brinca de barquinho no Bächle; aposta com o turista sobre o crocodilo do canal.',
    ['Só sabe dos barcos e do crocodilo do canal', 'Não sabe os preços da padaria', 'Não conhece a história da cidade']],
  passant: ['Passante observador da Münsterplatz; conhece a praça como a palma da mão.',
    ['Não sabe detalhes de profissões ou oficinas', 'Não conhece a encomenda de livros do Weber', 'Não sabe os preços exatos do mercado']],
  hanna: ['Feirante, dona da barraca de mel e maçãs no Münstermarkt.',
    ['Não sabe a história antiga da cidade', 'Não conhece a livraria do Weber', 'Não fala de oficina ou relógios']],
  opa: ['Marceneiro (Schreiner); oficina atrás do Münster, faz móveis e barquinhos de madeira.',
    ['Não sabe os preços da padaria', 'Não conhece a história documentada da cidade', 'Não fala da encomenda de livros']],
  klara: ['Guia cultural do Historisches Kaufhaus; conta a história da praça.',
    ['Não sabe consertar barcos', 'Não vende pão nem fruta', 'Não conhece detalhes técnicos de oficina']],
  lukas: ['Organizador do Kornhaus; informações de mercado e profissões.',
    ['Não sabe a história antiga em detalhe', 'Não conserta relógios', 'Não conhece a encomenda do livro do Weber']],
  weber: ['Livreiro, dono da Buchhandlung Weber; encomendou um livro raro em Strasbourg.',
    ['Não sabe os preços da padaria', 'Não conserta barcos ou relógios', 'Não conhece a feira em detalhe']],
  roux: ['Padeira, dona da Boulangerie Roux na Place de la Cathédrale.',
    ['Não sabe consertar relógios', 'Não conhece detalhes da estação além do básico', 'Não fala português']],
  henri: ['Bouquiniste (livreiro de usados) na Maison Kammerzell; guarda o livro do Herr Weber.',
    ['Não sabe os preços da padaria além do croissant', 'Não conserta relógios', 'Não conhece a feira']],
  camille: ['Funcionária da Gare; ajuda os viajantes com o trem para Freiburg.',
    ['Não sabe detalhes da catedral além do básico', 'Não conhece a encomenda do livro em detalhe', 'Não vende pão']],
  theo: ['Músico de acordeão no Quai de l’Ill; conta os costumes da cidade.',
    ['Não sabe os preços exatos da padaria', 'Não conhece os horários de trem', 'Não sabe da encomenda do Weber']],
}
for (const [id, [profession, limits]] of Object.entries(perfisExistentes)) {
  base.npcs[id].profession = profession
  base.npcs[id].limits = limits
}

// ── 3. highlights nas intenções-chave existentes ────────────────────────────
const highlightsExistentes = {
  'freiburg:padaria-precos': { kind: 'quest', questId: 'freiburg-manha' },
  'freiburg:baechle-lenda': { kind: 'mapa', place: 'Bächle' },
  'freiburg:kaufhaus': { kind: 'mapa', place: 'Historisches Kaufhaus' },
  'freiburg:kornhaus': { kind: 'mapa', place: 'Kornhaus' },
  'freiburg:hauptbahnhof-trem': { kind: 'mapa', place: 'Hauptbahnhof' },
  'freiburg:livraria-weber-strasbourg': { kind: 'mapa', place: 'Buchhandlung Weber' },
  'freiburg:mercado-hanna': { kind: 'mapa', place: 'Marktstand' },
  'freiburg:oficina-opa': { kind: 'mapa', place: 'Werkstatt' },
  'strasbourg:boulangerie-roux': { kind: 'mapa', place: 'Boulangerie Roux' },
  'strasbourg:henri-kammerzell': { kind: 'mapa', place: 'Maison Kammerzell' },
  'strasbourg:gare-trem-freiburg': { kind: 'mapa', place: 'Gare' },
  'strasbourg:cathedrale': { kind: 'mapa', place: 'Cathédrale' },
  'strasbourg:rio-ill-musica': { kind: 'quest', questId: 'strasbourg-theo-bis' },
  'strasbourg:encomenda-livro-freiburg': { kind: 'mapa', place: 'Maison Kammerzell' },
}
for (const i of base.intents) if (highlightsExistentes[i.intentId]) i.highlight = highlightsExistentes[i.intentId]

// ── 4. novos moradores de Freiburg (ficha de conversa livre) ────────────────
const novoNpc = (o) => o
base.npcs.sommer = novoNpc({
  id: 'sommer', name: 'Frau Sommer', city: 'freiburg', place: 'Uhrmacherwerkstatt Sommer',
  tone: 'calma, precisa e de poucas palavras',
  profession: 'Relojoeira e marceneira, dona da Uhrmacherwerkstatt Sommer atrás do coro do Münster (a oficina que foi do Opa Vogt).',
  limits: ['Não sabe os preços da padaria', 'Não conhece a história documentada (isso é com o Dr. Lenz)', 'Não fala português', 'Não acompanha futebol'],
  knownTopics: ['lugar', 'profissao', 'pessoa'], knownIntents: [],
  intro: L('Ja, gern.', 'Sim, com prazer.', 'Ruhig, ich erkläre es Ihnen.', 'Com calma, eu explico.', 'Erst messen, dann markieren — dazu sage ich gern mehr.', 'Primeiro medir, depois marcar — sobre isso eu conto mais.'),
  dontKnowLine: L('Das weiß ich nicht.', 'Isso eu não sei.', 'Das ist nicht mein Gebiet.', 'Essa não é a minha área.', 'Da muss ich passen, ich bleibe bei Uhren und Holz.', 'Nisso vou ficar devendo, fico melhor com relógios e madeira.'),
})
base.npcs.nico = novoNpc({
  id: 'nico', name: 'Nico', city: 'freiburg', place: 'Münsterplatz',
  tone: 'animado, rápido e curioso',
  profession: 'Dono da bicicleta de café (Kaffeefahrrad) no meio da Münsterplatz; antes entregava Brezeln de bicicleta.',
  limits: ['Não sabe consertar relógios (isso é com a Frau Sommer)', 'Não conhece a história antiga da cidade', 'Não sabe da encomenda do Weber'],
  knownTopics: ['lugar', 'preco', 'profissao', 'costume'], knownIntents: [],
  intro: L('Klar, hey!', 'Claro, ei!', 'Gern, ich erzähl’s dir!', 'Com prazer, eu te conto!', 'Kein Problem, ich kenne den Platz gut!', 'Sem problema, conheço bem a praça!'),
  dontKnowLine: L('Keine Ahnung!', 'Não faço ideia!', 'Sorry, davon weiß ich nichts.', 'Foi mal, disso eu não sei.', 'Da bin ich überfragt, frag lieber jemand anderen.', 'Aí você me pegou, melhor perguntar a outra pessoa.'),
})
base.npcs.seidel = novoNpc({
  id: 'seidel', name: 'Martina Seidel', city: 'freiburg', place: 'Weinstube am Bächle',
  tone: 'acolhedora, divertida e boa de conversa',
  profession: 'Dona da Weinstube am Bächle; serve vinho de Baden e suco, e às quintas é a anfitriã do Stammtisch.',
  limits: ['Não vende pão (pão é na Frau Hug)', 'Não sabe a história antiga em detalhe (isso é com o Dr. Lenz)', 'Não conhece oficina ou relógios'],
  knownTopics: ['lugar', 'costume', 'preco', 'profissao'], knownIntents: [],
  intro: L('Gern, Prost!', 'Com prazer, saúde!', 'Setzen Sie sich, ich erzähle es Ihnen!', 'Sente-se, eu lhe conto!', 'Super, dazu habe ich eine gute Geschichte!', 'Ótimo, sobre isso tenho uma boa história!'),
  dontKnowLine: L('Das weiß ich leider nicht.', 'Infelizmente não sei isso.', 'Da kenne ich mich nicht aus.', 'Nisso não sei ajudar.', 'Da möchte ich nicht raten, das liegt außerhalb meines Bereichs.', 'Prefiro não chutar, isso foge da minha área.'),
})
base.npcs.lenz = novoNpc({
  id: 'lenz', name: 'Dr. Lenz', city: 'freiburg', place: 'Stadtarchiv',
  tone: 'sério, exato e de poucas palavras',
  profession: 'Arquivista do Stadtarchiv Freiburg; conhece a história da cidade pelas fontes documentadas.',
  limits: ['Não sabe os preços de mercado', 'Não conserta barcos ou relógios', 'Não conhece a encomenda do Weber', 'Não acompanha futebol'],
  knownTopics: ['lugar', 'costume', 'profissao', 'pessoa'], knownIntents: [],
  intro: L('Ja, gern.', 'Sim, com prazer.', 'Quellen zuerst, ich erkläre es Ihnen.', 'Fontes primeiro, eu explico.', 'Sehr gern, dazu habe ich die genaue Quelle.', 'Com muito prazer, sobre isso tenho a fonte exata.'),
  dontKnowLine: L('Das weiß ich nicht.', 'Isso eu não sei.', 'Dazu habe ich keine Quelle.', 'Sobre isso não tenho fonte.', 'Gerüchte später — dazu kann ich nichts Sicheres sagen.', 'Boatos depois — sobre isso não posso afirmar nada com certeza.'),
})
base.npcs.yilmaz = novoNpc({
  id: 'yilmaz', name: 'Frau Yilmaz', city: 'freiburg', place: 'Marktstand',
  tone: 'esperta, prática e curiosa',
  profession: 'Feirante de frutas no Münstermarkt (maçãs, peras e uvas da região), banca ao lado da do Herr Meier.',
  limits: ['Não vende queijo (isso é com o Herr Meier)', 'Não sabe a história antiga (isso é com o Dr. Lenz)', 'Não conhece oficina ou relógios'],
  knownTopics: ['preco', 'lugar', 'profissao', 'costume'], knownIntents: [],
  intro: L('Ja, gern!', 'Sim, com prazer!', 'Kommen Sie, ich sage es Ihnen!', 'Chegue mais, eu lhe conto!', 'Immer gern, auf dem Markt bekommt man so einiges mit!', 'Sempre com prazer, na feira a gente fica sabendo de muita coisa!'),
  dontKnowLine: L('Oh, das weiß ich nicht.', 'Ah, isso eu não sei.', 'Da kenne ich mich nicht aus.', 'Nisso não sei ajudar.', 'Da kann ich nichts Genaues sagen, mein Kopf steckt voller Obst.', 'Nisso não consigo dar certeza, minha cabeça está cheia de fruta.'),
})

// donos acrescentados às intenções existentes de Freiburg/Strasbourg
const addOwners = {
  'freiburg:profissoes': ['sommer', 'nico', 'seidel', 'lenz', 'yilmaz'],
  'freiburg:orientacao-muenster-fischbrunnen': ['nico'],
  'freiburg:baechle-lenda': ['seidel'],
  'freiburg:kaufhaus': ['lenz'],
  'freiburg:kornhaus': ['lenz'],
  'freiburg:mercado-hanna': ['yilmaz'],
  'strasbourg:boulangerie-roux': ['lucie'],
  'strasbourg:cathedrale': ['lucie', 'bastien'],
  'strasbourg:vocabulario-ajuda': ['lucie', 'bastien'],
  'strasbourg:gare-trem-freiburg': ['bastien'],
  'strasbourg:rio-ill-musica': ['bastien'],
}
for (const i of base.intents) if (addOwners[i.intentId]) i.owners.push(...addOwners[i.intentId])

// nova intenção de Freiburg: a placa do crocodilo no canal (objeto real do mapa)
base.intents.push(intent({
  intentId: 'freiburg:krokodil-schild', city: 'freiburg', topic: 'lugar',
  suggestedQuestion: bi('Was steht auf dem Schild am Kanal beim Krokodil?', 'O que diz a placa do canal perto do crocodilo?'),
  aliases: {
    pt: ['crocodilo', 'placa do canal', 'krokodil', 'nao alimentar', 'crocodilo de pedra', 'placa do crocodilo'],
    de: ['krokodil', 'schild am kanal', 'nicht füttern', 'nicht fuettern', 'krokodil schild', 'stein krokodil'],
    fr: ['crocodile', 'panneau du canal', 'ne pas nourrir'],
  },
  fact: {
    id: 'fact:freiburg:krokodil-schild',
    data: { place: 'Bächle', npcId: 'jonas' },
    text: L(
      'Am Kanal in der Fischerau steht ein steinernes Krokodil. Das Schild sagt: „Nicht füttern!“ Jonas sagt, da lebt ein Krokodil.',
      'No canal da Fischerau há um crocodilo de pedra. A placa diz: „Não alimentar!“ O Jonas jura que ali vive um crocodilo.',
      'Hinten am Martinstor fließt der Kanal durch die Fischerau. Dort steht ein steinernes Krokodil mit dem Schild „Nicht füttern!“ — Jonas behauptet gern, es sei echt.',
      'Depois do Martinstor o canal corre pela Fischerau. Ali há um crocodilo de pedra com a placa „Não alimentar!“ — o Jonas gosta de jurar que é de verdade.',
      'Das steinerne Krokodil am Kanal in der Fischerau trägt das Schild „Nicht füttern!". Es ist ein Spaß der Stadt: Jonas wettet mit Touristen, dass dort ein echtes Krokodil lebt, und Dr. Lenz erinnert trocken, dass es nie gefüttert werden muss.',
      'O crocodilo de pedra no canal da Fischerau carrega a placa „Não alimentar!". É uma brincadeira da cidade: o Jonas aposta com turistas que ali vive um crocodilo de verdade, e o Dr. Lenz lembra, seco, que ele nunca precisa ser alimentado.',
    ),
  },
  owners: ['jonas', 'passant'],
  referral: { npcId: 'jonas', npcName: 'Jonas', place: 'Bächle' },
  highlight: { kind: 'objeto', objectKind: 'spot', objectId: 'krokodil-schild' },
}))

// ── 5. novos moradores de Strasbourg ────────────────────────────────────────
base.npcs.lucie = novoNpc({
  id: 'lucie', name: 'Lucie', city: 'strasbourg', place: 'Place de la Cathédrale',
  tone: 'acolhedora, curiosa e boa de conversa',
  profession: 'Dona da winstub da Place de la Cathédrale; serve tarte flambée e suco de maçã. Mãe da Louise e do Marc.',
  limits: ['Não vende croissant (é na Madame Roux, em frente)', 'Não sabe consertar relógios', 'Não conhece detalhes da estação'],
  knownTopics: ['preco', 'lugar', 'costume', 'pessoa'], knownIntents: [],
  intro: L('Oui, bien sûr !', 'Sim, claro!', 'Avec plaisir, écoutez :', 'Com prazer, escute:', 'Mais bien sûr, je vous dis tout de suite.', 'Mas é claro, eu lhe digo agora mesmo.'),
  dontKnowLine: L('Désolée, je ne sais pas.', 'Desculpe, eu não sei.', 'Je ne sais pas exactement, désolée.', 'Não sei exatamente, desculpe.', 'Là, je préfère ne pas vous induire en erreur.', 'Nisso prefiro não lhe passar informação errada.'),
})
base.npcs.bastien = novoNpc({
  id: 'bastien', name: 'Bastien', city: 'strasbourg', place: 'Cathédrale',
  tone: 'calado, exato e de poucas palavras',
  profession: 'Ex-professor primário, vizinho da praça; mora de frente para a Cathédrale e conhece cada rua da cidade.',
  limits: ['Não vende pão nem tarte', 'Não sabe os preços exatos da padaria', 'Não conhece a encomenda do Weber'],
  knownTopics: ['lugar', 'costume', 'viagem', 'pessoa'], knownIntents: [],
  intro: L('Oui, voilà.', 'Sim, aqui está.', 'Bien sûr, je vous renseigne.', 'Claro, posso lhe informar.', 'Tout à fait, voici l’information exacte.', 'Com certeza, aqui está a informação exata.'),
  dontKnowLine: L('Je ne sais pas.', 'Eu não sei.', 'Désolé, je ne connais pas cette réponse.', 'Desculpe, não sei essa resposta.', 'Je ne dispose pas de cette information, mieux vaut vérifier ailleurs.', 'Não tenho essa informação, melhor confirmar em outro lugar.'),
})

// ── 6. cidades novas: kyoto (ja), xian (zh), cairo (arz) ─────────────────────
base.cities.kyoto = {
  id: 'kyoto', name: 'Kyoto · rua do templo', lang: 'ja',
  notUnderstood: L(
    'すみません、わかりません。', 'Desculpe, não entendi.',
    'ごめんなさい、それはわかりません。何も作りたくないです。', 'Desculpe, não entendi isso e não quero inventar nada.',
    'すみません、それについては確かな情報がありません。町のことをほかに聞いてください。', 'Desculpe, não tenho informação confiável sobre isso. Pergunte outra coisa sobre a cidade.',
  ),
  referralTemplate: L(
    '{place}の{npc}に聞いてください。', 'Pergunte a {npc} em {place}.',
    '{place}の{npc}に聞くのがいいですよ。', 'O melhor é perguntar para {npc} em {place}.',
    '{place}の{npc}なら、もっとよく教えてくれますよ。', 'Sobre isso, {npc} em {place} pode ajudar muito melhor.',
  ),
  interfaceRefusal: L(
    'それはゲームのことです。町のことではありません。ガイド（浮いているボタン）に聞いてください。', 'Isso é sobre o jogo, não sobre a cidade. Pergunte ao Guia (o botão flutuante).',
    'すみません、それはゲームの画面のことですね。私は町のことしか答えられません。ガイドに聞いてください。', 'Desculpe, isso é sobre a tela do jogo. Só sei responder sobre a cidade. Pergunte ao Guia.',
    '残念ながら、それはゲームの操作のことなので、私には答えられません。浮いているガイドのボタンに聞いてください。', 'Infelizmente isso é sobre os controles do jogo, não posso responder. Pergunte ao botão flutuante do Guia.',
  ),
}
base.cities.xian = {
  id: 'xian', name: "Xi'an · Beiyuanmen", lang: 'zh',
  notUnderstood: L(
    '对不起，我不知道。', 'Desculpe, não sei.',
    '抱歉，这个我不清楚，我不想乱说。', 'Desculpe, não entendi isso e não quero inventar nada.',
    '不好意思，这件事我没有可靠的消息。你可以问问别的关于这条街的事。', 'Desculpe, não tenho informação confiável sobre isso. Pergunte outra coisa sobre a rua.',
  ),
  referralTemplate: L(
    '去{place}问{npc}。', 'Pergunte a {npc} em {place}.',
    '最好去{place}问{npc}。', 'O melhor é perguntar para {npc} em {place}.',
    '这件事，{place}的{npc}能帮你更多。', 'Sobre isso, {npc} em {place} pode ajudar muito melhor.',
  ),
  interfaceRefusal: L(
    '这是游戏的事，不是街上的事。去问导游（浮着的按钮）。', 'Isso é sobre o jogo, não sobre a rua. Pergunte ao Guia (o botão flutuante).',
    '抱歉，这是游戏屏幕的事。我只知道这条街的事。去问导游吧。', 'Desculpe, isso é sobre a tela do jogo. Só sei sobre a rua. Pergunte ao Guia.',
    '不好意思，这是游戏操作的事，我答不了。去问那个浮着的导游按钮吧。', 'Infelizmente isso é sobre os controles do jogo, não posso responder. Pergunte ao botão flutuante do Guia.',
  ),
}
base.cities.cairo = {
  id: 'cairo', name: "Cairo · Shari' al-Muizz", lang: 'arz',
  notUnderstood: L(
    'آسف يا باشا، ما فهمتش.', 'Desculpe, chefe, não entendi.',
    'آسف يا حبيبي، ما فهمتش وما بحبش أخترع.', 'Desculpe, meu querido, não entendi e não gosto de inventar.',
    'يا باشا، دي ما عنديش عنها معلومة أكيدة. اسأل عن حاجة تانية في الشارع.', 'Chefe, não tenho informação confiável sobre isso. Pergunte outra coisa sobre a rua.',
  ),
  referralTemplate: L(
    'اسأل {npc} في {place}.', 'Pergunte a {npc} em {place}.',
    'الأحسن تسأل {npc} في {place}.', 'O melhor é perguntar para {npc} em {place}.',
    'يا باشا، {npc} في {place} يعرف يساعدك أكتر.', 'Sobre isso, {npc} em {place} pode ajudar muito melhor.',
  ),
  interfaceRefusal: L(
    'دي حاجة في اللعبة، مش في الشارع. اسأل الدليل (الزرار العائم).', 'Isso é sobre o jogo, não sobre a rua. Pergunte ao Guia (o botão flutuante).',
    'آسف يا حبيبي، دي حاجة في شاشة اللعبة. أنا أعرف الشارع بس. اسأل الدليل.', 'Desculpe, meu querido, isso é sobre a tela do jogo. Só sei sobre a rua. Pergunte ao Guia.',
    'يا باشا، دي حاجة في تحكم اللعبة، ما أقدرش أجاوب. اسأل زرار الدليل العائم.', 'Chefe, isso é sobre os controles do jogo, não posso responder. Pergunte ao botão flutuante do Guia.',
  ),
}

// perfis dos moradores novos (intro/dontKnow distintos, fiéis às fichas de conversa)
const npc = (o) => { base.npcs[o.id] = { knownIntents: [], ...o } }
npc({ id: 'haruto', name: 'Haruto', city: 'kyoto', place: 'はるとの こうぼう', tone: 'calmo, paciente e observador',
  profession: 'Carpinteiro de templos (宮大工, miyadaiku); oficina perto da estação e da rua do templo, conserta o portão sem prego.',
  limits: ['Não fala português (só "obrigado")', 'Não sabe do Brasil além de longe e quente', 'Não usa aplicativos de celular (tem um de flip)', 'Não acompanha futebol'],
  knownTopics: ['lugar', 'profissao', 'pessoa', 'viagem'],
  intro: L('はい、わかります。', 'Sim, eu sei.', 'ええ、ゆっくり説明しますね。', 'Sim, vou explicar devagar.', 'なるほど、いい質問です。木のことなら任せてください。', 'Boa pergunta. Se é sobre madeira, deixe comigo.'),
  dontKnowLine: L('すみません、わかりません。', 'Desculpe, não sei.', 'それは、ちょっとわからないです。', 'Isso eu não sei bem.', '残念ながら、それは私の専門ではありません。詳しい人に聞いてみましょう。', 'Infelizmente isso não é da minha área. Vou perguntar a quem sabe.') })
npc({ id: 'tanaka', name: 'Tanaka-san', city: 'kyoto', place: 'たなかの おちゃや', tone: 'calorosa, curiosa e mandona com carinho',
  profession: 'Dona da casa de chá (お茶屋) em frente à oficina do Haruto, há 40 anos; vende chá verde e dango.',
  limits: ['Não fala português nem alemão', 'Não sabe por que o Haruto não usa prego (acha teimosia)', 'Não sabe do Brasil'],
  knownTopics: ['preco', 'lugar', 'costume', 'pessoa'],
  intro: L('はい、どうぞ！', 'Aqui está!', 'あら、いい質問ね！教えてあげる。', 'Ora, boa pergunta! Eu te conto.', 'おおきに、聞いてくれて！うちの店のことなら何でも知ってるわ。', 'Obrigada por perguntar! Da minha loja eu sei tudo.'),
  dontKnowLine: L('ごめんね、わからないわ。', 'Desculpa, não sei.', 'あら、それは知らないわね。', 'Ora, isso eu não sei.', 'うーん、それは私にはわからないから、詳しい人に聞いてみて。', 'Hmm, isso eu não sei; pergunte a quem entende.') })
npc({ id: 'mei', name: 'Mei', city: 'kyoto', place: 'お寺', tone: 'tímida, séria e observadora',
  profession: 'Aprendiz do Haruto há um ano; varre o templo toda manhã e aprende a afiar ferramentas.',
  limits: ['Não conhece o mundo fora de Kyoto', 'Não fala línguas estrangeiras (só "hello")', 'Não sabe preços além do dango'],
  knownTopics: ['lugar', 'pessoa', 'costume'],
  intro: L('あ…はい。', 'Ah… sim.', 'はい、わかります。', 'Sim, eu sei.', 'えっと、それなら知っています。師匠に習いました。', 'Hum, isso eu sei. Aprendi com o mestre.'),
  dontKnowLine: L('えっと…わからない。', 'Hum… não sei.', 'すみません、しらないです。', 'Desculpe, não sei.', 'それは知らないです。師匠に聞いてみてください。', 'Isso eu não sei. Pergunte ao mestre.') })
npc({ id: 'fumiko', name: 'Fumiko', city: 'kyoto', place: 'rua do templo', tone: 'calorosa, curiosa e generosa',
  profession: 'Vizinha da fileira oeste de machiya; cozinha comida caseira na porta de casa e oferece peixe, arroz e chá.',
  limits: ['Não fala português (só "obrigado")', 'Não sabe do Brasil além de café e futebol', 'Não usa computadores nem aplicativos'],
  knownTopics: ['costume', 'preco', 'pessoa'],
  intro: L('あら、はい！', 'Ora, sim!', 'ええ、知ってるわ。ごはんのことね。', 'Sim, eu sei. Sobre comida, né.', 'まあ、いい質問！うちの朝ごはんのことなら何でも聞いて。', 'Que boa pergunta! Pode perguntar tudo sobre o meu café da manhã.'),
  dontKnowLine: L('ごめんね、わからない。', 'Desculpa, não sei.', 'あら、それは知らないわ。', 'Ora, isso eu não sei.', 'うーん、それは私にはわからないから、詳しい人に聞いてみて。', 'Hmm, isso eu não sei; pergunte a quem entende.') })
npc({ id: 'kazuo', name: 'Kazuo-san', city: 'kyoto', place: 'rua do templo', tone: 'calmo, orgulhoso das casas antigas',
  profession: 'Senhorio e zelador das machiya antigas de madeira da rua do templo; aluga as casas, inclusive a da Fumiko.',
  limits: ['Não fala português', 'Não sabe do Brasil além do que o Haruto contou', 'Não usa aplicativos de celular'],
  knownTopics: ['lugar', 'profissao', 'pessoa'],
  intro: L('はい、どうぞ。', 'Sim, entre.', 'ええ、この古い家のことならわかります。', 'Sim, sobre esta casa antiga eu sei.', 'なるほど、いい質問です。まちやのことなら何でも聞いてください。', 'Boa pergunta. Sobre as machiya, pode perguntar tudo.'),
  dontKnowLine: L('すみません、わかりません。', 'Desculpe, não sei.', 'それは、ちょっとわからないです。', 'Isso eu não sei bem.', '残念ながら、それは私の専門ではありません。詳しい人に聞いてみましょう。', 'Infelizmente isso não é da minha área. Vou perguntar a quem sabe.') })
npc({ id: 'kosei', name: 'Kōsei', city: 'kyoto', place: 'お寺', tone: 'sereno, disciplinado e sincero',
  profession: 'Monge do templo (お坊さん) da rua do templo; cuida da escala de limpeza e do quadro de avisos. Acorda às 5h.',
  limits: ['Não fala português', 'Não sabe do Brasil além do que os vizinhos contam', 'Não usa aplicativos de celular'],
  knownTopics: ['costume', 'lugar', 'pessoa'],
  intro: L('はい、わかります。', 'Sim, eu sei.', 'ええ、お寺のことならどうぞ。', 'Sim, sobre o templo, à vontade.', 'なるほど、いい質問です。お寺の朝は早いんですよ。', 'Boa pergunta. A manhã no templo começa cedo.'),
  dontKnowLine: L('すみません、わかりません。', 'Desculpe, não sei.', 'それは、ちょっとわからないです。', 'Isso eu não sei bem.', '残念ながら、それは私の専門ではありません。詳しい人に聞いてみましょう。', 'Infelizmente isso não é da minha área. Vou perguntar a quem sabe.') })

npc({ id: 'laoma', name: 'Lǎo Mǎ', city: 'xian', place: '老马泡馍馆', tone: 'barulhento, generoso e orgulhoso do caldo',
  profession: 'Dono do 老马泡馍馆; serve 羊肉泡馍 na Beiyuanmen há mais de 40 anos, ferve o caldo desde as cinco da manhã.',
  limits: ['Não fala português', 'Não sabe do Brasil (só que tem futebol)', 'Não sabe fazer 皮影 (isso é com a Yáng Āyí)'],
  knownTopics: ['preco', 'lugar', 'profissao', 'costume'],
  intro: L('好！我知道！', 'Boa! Eu sei!', '哈哈，问得好！我告诉你。', 'Haha, boa pergunta! Eu te conto.', '嗯，这个我熟！我的泡馍是最好的，问我没错。', 'Esse assunto eu domino! Meu paomo é o melhor, pode perguntar.'),
  dontKnowLine: L('对不起，我不知道。', 'Desculpe, não sei.', '这个嘛，我不太清楚。', 'Isso eu não sei bem.', '哈哈，这我可不知道，别瞎说。去问问懂的人吧。', 'Haha, isso eu não sei, não vou inventar. Pergunte a quem entende.') })
npc({ id: 'xiaoyun', name: 'Xiǎo Yún', city: 'xian', place: '北院门', tone: 'animada, curiosa e prática',
  profession: 'Neta do Lǎo Mǎ; recebe quem chega no sul da Beiyuanmen e faz as contas do avô pelo celular (扫码).',
  limits: ['Não fala português (só "obrigado")', 'Não sabe do Brasil além de futebol e praia', 'Não sabe fazer 皮影 (isso é com a Yáng Āyí)'],
  knownTopics: ['lugar', 'preco', 'viagem', 'costume', 'pessoa'],
  intro: L('你好！我知道！', 'Oi! Eu sei!', '嗯，这个我熟！我带你去。', 'Sim, esse assunto eu domino! Eu te levo.', '哈哈，问得好！这条街我全认识，问我没错。', 'Haha, boa pergunta! Conheço a rua toda, pode perguntar.'),
  dontKnowLine: L('对不起，我不知道。', 'Desculpe, não sei.', '这个嘛，我不太清楚。', 'Isso eu não sei bem.', '哎呀，这我可不知道。去问问我爷爷或者懂的人吧。', 'Ai, isso eu não sei. Pergunte ao meu avô ou a quem entende.') })
npc({ id: 'laobai', name: 'Lǎo Bái', city: 'xian', place: '化觉巷', tone: 'seco, rápido e honesto',
  profession: 'Dono da barraca de 肉夹馍 e 凉皮 na boca da viela 化觉巷; rival e amigo do Lǎo Mǎ há 30 anos, irmão da Yáng Āyí.',
  limits: ['Não fala português', "Não sabe do Brasil (nunca saiu de Xi'an)", 'Não usa celular além do QR da barraca'],
  knownTopics: ['preco', 'lugar', 'costume'],
  intro: L('嗯，知道。', 'Hum, sei.', '好，我告诉你。', 'Certo, eu te conto.', '嗯，这个我熟。肉夹馍的事，问我。', 'Esse assunto eu domino. Sobre ròujiāmó, pergunte a mim.'),
  dontKnowLine: L('不知道。', 'Não sei.', '这个嘛，我不清楚。', 'Isso eu não sei.', '这我可不知道，别瞎说。去问问懂的人。', 'Isso eu não sei, não vou inventar. Pergunte a quem entende.') })
npc({ id: 'yangayi', name: 'Yáng Āyí', city: 'xian', place: '化觉巷', tone: 'calma, caprichosa e boa contadora de histórias',
  profession: 'Artesã de 皮影 (teatro de sombras de couro de boi) na viela 化觉巷, ao lado da Grande Mesquita; irmã mais velha do Lǎo Bái.',
  limits: ['Não fala português', 'Não sabe do Brasil (quer saber se lá tem teatro de bonecos)', 'Não sabe pagar com celular sem ajuda (a Xiǎo Yún ajuda)'],
  knownTopics: ['lugar', 'profissao', 'costume', 'pessoa'],
  intro: L('你好，我知道。', 'Olá, eu sei.', '嗯，这个我熟，慢慢讲给你听。', 'Sim, esse assunto eu domino, vou contar devagar.', '孩子，问得好。皮影的事，我知道很多，讲给你听。', 'Querido, boa pergunta. Sobre 皮影 eu sei muito, vou te contar.'),
  dontKnowLine: L('对不起，我不知道。', 'Desculpe, não sei.', '这个嘛，我不太清楚。', 'Isso eu não sei bem.', '这我可不知道，不能瞎说。去问问懂的人吧。', 'Isso eu não sei, não posso inventar. Pergunte a quem entende.') })
npc({ id: 'laozhou', name: 'Lǎo Zhōu', city: 'xian', place: '鼓楼', tone: 'calmo, contador de casos e orgulhoso da Torre',
  profession: 'Aposentado que passa o dia na praça da Torre do Tambor (鼓楼); não usa celular e pergunta as horas a quem passa.',
  limits: ['Não fala português', 'Não sabe do Brasil (só que tem futebol)', 'Não usa celular nem paga por QR'],
  knownTopics: ['lugar', 'costume', 'viagem', 'pessoa'],
  intro: L('你好，我知道。', 'Olá, eu sei.', '嗯，这个我熟，慢慢讲给你听。', 'Sim, esse assunto eu domino, vou contar devagar.', '哈哈，问得好。鼓楼的事，我知道很多，讲给你听。', 'Haha, boa pergunta. Sobre a Torre do Tambor eu sei muito, vou te contar.'),
  dontKnowLine: L('对不起，我不知道。', 'Desculpe, não sei.', '这个嘛，我不太清楚。', 'Isso eu não sei bem.', '这我可不知道，不能瞎说。我没有手机，去问问懂的人吧。', 'Isso eu não sei, não posso inventar. Não tenho celular; pergunte a quem entende.') })
npc({ id: 'hejie', name: 'Hé Jiě', city: 'xian', place: '大皮院', tone: 'prática, direta e cuidadosa',
  profession: 'Dona da farmácia (药店) no 大皮院, há 20 anos no mesmo balcão, ao lado da antiga mesquita do Dapiyuan.',
  limits: ['Não fala português', "Não sabe do Brasil (nunca saiu de Xi'an)", 'Não sabe pagar por QR sem ajuda (prefere dinheiro)'],
  knownTopics: ['lugar', 'preco', 'profissao', 'costume'],
  intro: L('你好，我知道。', 'Olá, eu sei.', '嗯，这个我熟。药的事，问我。', 'Sim, esse assunto eu domino. Sobre remédio, pergunte a mim.', '好，问得好。药店的事我开了二十年，问我没错。', 'Boa pergunta. Tenho a farmácia há vinte anos, pode perguntar.'),
  dontKnowLine: L('对不起，我不知道。', 'Desculpe, não sei.', '这个嘛，我不清楚。', 'Isso eu não sei.', '这我可不知道，别瞎说。去问问懂的人。', 'Isso eu não sei, não vou inventar. Pergunte a quem entende.') })

npc({ id: 'sayyid', name: 'ʿAmm Sayyid', city: 'cairo', place: 'ahwa do ʿAmm Sayyid', tone: 'contador de histórias, caloroso, chama todos de ya basha',
  profession: "Dono da ahwa (قهوة, café popular) na Shari' al-Muizz, perto do Complexo de Qalawun; a ahwa era do pai dele.",
  limits: ['Não fala português', 'Não sabe do Brasil além do futebol', 'Não sabe consertar celular (isso é com o Karim)'],
  knownTopics: ['preco', 'lugar', 'costume', 'pessoa'],
  intro: L('أهلا يا باشا! أعرف.', 'Olá, chefe! Eu sei.', 'أهلا يا حبيبي! اسأل، أنا أعرف.', 'Olá, meu querido! Pergunte, eu sei.', 'يا باشا، سؤال جميل! القهوة دي بتاعتي، أعرف كل حاجة عنها.', 'Chefe, que pergunta boa! A ahwa é minha, sei tudo sobre ela.'),
  dontKnowLine: L('آسف يا باشا، ما أعرفش.', 'Desculpe, chefe, não sei.', 'والله يا حبيبي، دي ما أعرفهاش.', 'Por Deus, meu querido, isso eu não sei.', 'يا باشا، دي مش بتاعتي، ما أعرفهاش. اسأل اللي يعرف.', 'Chefe, isso não é da minha área, não sei. Pergunte a quem sabe.') })
npc({ id: 'hasan', name: 'Ḥasan', city: 'cairo', place: 'محطة مصر', tone: 'curioso, prestativo e perguntador',
  profession: 'Filho do ʿAmm Sayyid; ajuda na ahwa e recebe quem chega da estação محطة مصر, no começo da Shari\' al-Muizz.',
  limits: ['Não fala português', 'Não sabe do Brasil além do futebol', 'Não sabe consertar celular (isso é com o Karim)'],
  knownTopics: ['lugar', 'viagem', 'costume', 'pessoa'],
  intro: L('أهلا يا حبيبي! أعرف.', 'Olá, meu querido! Eu sei.', 'أهلا! اسأل، أنا أعرف الشارع.', 'Olá! Pergunte, eu conheço a rua.', 'يا حبيبي، سؤال جميل! أنا أستقبل الناس من المحطة، أعرف الشارع كله.', 'Meu querido, que pergunta boa! Recebo o pessoal da estação, conheço a rua toda.'),
  dontKnowLine: L('آسف يا حبيبي، ما أعرفش.', 'Desculpe, meu querido, não sei.', 'والله دي ما أعرفهاش.', 'Por Deus, isso eu não sei.', 'يا حبيبي، دي مش بتاعتي. اسأل أبويا عم سيد أو اللي يعرف.', 'Meu querido, isso não é da minha área. Pergunte ao meu pai, ʿAmm Sayyid, ou a quem sabe.') })
npc({ id: 'salma', name: 'Salma', city: 'cairo', place: "Shari' al-Muizz", tone: 'prestativa, curiosa e contadora de casos',
  profession: "Jovem moradora da Shari' al-Muizz; achou a bolsa (شنطة) do ʿAmm Sayyid no banco (دكة) perto da ahwa e quer devolver.",
  limits: ['Não fala português', 'Não sabe do Brasil além do futebol', 'Não sabe consertar celular (isso é com o Karim)'],
  knownTopics: ['pessoa', 'lugar', 'costume', 'pista'],
  intro: L('أهلا يا حبيبي! أعرف.', 'Olá, meu querido! Eu sei.', 'أهلا! بص، أنا أعرف الحكاية.', 'Olá! Veja, eu sei a história.', 'يا حبيبي، سؤال جميل! أنا أعرف الشارع والناس، اسألني.', 'Meu querido, que pergunta boa! Conheço a rua e as pessoas, pode perguntar.'),
  dontKnowLine: L('آسفة يا حبيبي، ما أعرفش.', 'Desculpe, meu querido, não sei.', 'والله دي ما أعرفهاش.', 'Por Deus, isso eu não sei.', 'يا حبيبي، دي مش بتاعتي. اسأل اللي يعرف.', 'Meu querido, isso não é da minha área. Pergunte a quem sabe.') })
npc({ id: 'nadia', name: 'Nadia', city: 'cairo', place: 'Complexo de Qalawun', tone: 'animada, perguntadora e boa de pechincha',
  profession: 'Dona da banca de frutas (موز e بلح مصري) na calçada leste, em frente ao Complexo de Qalawun; tudo em جنيه.',
  limits: ['Não fala português', 'Não sabe do Brasil além de futebol e praia', 'Não sabe consertar celular (isso é com o Karim)'],
  knownTopics: ['preco', 'lugar', 'costume'],
  intro: L('أهلا يا حبيبي! أعرف.', 'Olá, meu querido! Eu sei.', 'أهلا! اسأل، أنا أعرف الأسعار.', 'Olá! Pergunte, eu sei os preços.', 'يا حبيبي، سؤال جميل! الموز والبلح بتاعي، أعرف كل حاجة عن السوق.', 'Meu querido, que pergunta boa! As bananas e tâmaras são minhas, sei tudo do mercado.'),
  dontKnowLine: L('آسفة يا حبيبي، ما أعرفش.', 'Desculpe, meu querido, não sei.', 'والله دي ما أعرفهاش.', 'Por Deus, isso eu não sei.', 'يا حبيبي، دي مش بتاعتي. اسأل اللي يعرف.', 'Meu querido, isso não é da minha área. Pergunte a quem sabe.') })
npc({ id: 'karim', name: 'Karim', city: 'cairo', place: 'Sabil-Kuttab de Katkhuda', tone: 'calado, rápido e honesto',
  profession: 'Consertador de celulares (بصلح تليفونات) na calçada oeste da Shari\' al-Muizz, junto ao Sabil-Kuttab de Katkhuda.',
  limits: ['Não fala português', 'Não sabe do Brasil (nunca saiu do Cairo)', 'Não sabe vender fruta (isso é com a Nadia)'],
  knownTopics: ['profissao', 'lugar', 'pessoa', 'costume'],
  intro: L('أهلا. أعرف.', 'Olá. Eu sei.', 'أهلا. اسأل، أنا أصلح تليفونات.', 'Olá. Pergunte, eu conserto celulares.', 'أهلا. التليفونات دي بتاعتي، أعرف كل حاجة عنها. اسأل.', 'Olá. Os celulares são da minha área, sei tudo sobre eles. Pergunte.'),
  dontKnowLine: L('آسف، ما أعرفش.', 'Desculpe, não sei.', 'والله دي ما أعرفهاش.', 'Por Deus, isso eu não sei.', 'دي مش بتاعتي، ما أعرفهاش. اسأل اللي يعرف.', 'Isso não é da minha área, não sei. Pergunte a quem sabe.') })
npc({ id: 'tarek', name: 'Dr. Tarek', city: 'cairo', place: "Shari' al-Muizz", tone: 'calmo, honesto e de poucas palavras',
  profession: "Farmacêutico veterano (صيدلي) na calçada leste da Shari' al-Muizz, entre a banca da Nadia e o Sabil-Kuttab de Katkhuda.",
  limits: ['Não fala português', 'Não sabe do Brasil além do futebol', 'Não sabe consertar celular (isso é com o Karim)'],
  knownTopics: ['profissao', 'lugar', 'preco', 'costume'],
  intro: L('أهلا. أعرف.', 'Olá. Eu sei.', 'أهلا. اسأل، دي صيدلية.', 'Olá. Pergunte, isto é uma farmácia.', 'أهلا. الصيدلية دي بتاعتي، أعرف الدوا والروشتة. اسأل.', 'Olá. A farmácia é minha, conheço o remédio e a receita. Pergunte.'),
  dontKnowLine: L('آسف، ما أعرفش.', 'Desculpe, não sei.', 'والله دي ما أعرفهاش.', 'Por Deus, isso eu não sei.', 'دي مش بتاعتي، ما أعرفهاش. اسأل اللي يعرف.', 'Isso não é da minha área, não sei. Pergunte a quem sabe.') })

// ── intenções de Kyoto ──────────────────────────────────────────────────────
const I = (o) => base.intents.push(intent(o))
I({ intentId: 'kyoto:chaya-tanaka', city: 'kyoto', topic: 'preco',
  suggestedQuestion: bi('だんごはいくらですか？', 'Quanto custa o dango na casa de chá da Tanaka-san?'),
  aliases: {
    pt: ['dango', 'casa de cha', 'tanaka', 'cha verde', 'bolinho de arroz', 'quanto custa o dango', 'ocha', 'mitarashi'],
    ja: ['だんご', 'おちゃ', 'たなか', 'おちゃや', 'だんごはいくら', 'みたらし', 'ねだん'],
    rom: ['dango', 'ocha', 'tanaka', 'chaya', 'ochaya', 'dango wa ikura', 'mitarashi', 'nedan'],
  },
  fact: { id: 'fact:kyoto:chaya-tanaka', data: { dangoCents: 200, place: 'たなかの おちゃや', npcId: 'tanaka' },
    text: L(
      'たなかの おちゃやです。だんごは200円です。おちゃも どうぞ。',
      'É a casa de chá da Tanaka-san. O dango custa 200 ienes. O chá verde também é servido.',
      'たなかさんのお茶屋は、はるとの工房の向かいにあります。だんご（みたらし）は200円で、おちゃといっしょに出します。',
      'A casa de chá da Tanaka-san fica em frente à oficina do Haruto. O dango (mitarashi, com calda doce de shoyu) custa 200 ienes e sai junto com o chá verde.',
      'たなかさんのお茶屋は40年続いています。だんごは200円、おちゃはいっしょ。Harutoは毎日3時に食べに来ます。ねこのタマが入口で寝ています。',
      'A casa de chá da Tanaka-san funciona há 40 anos. O dango custa 200 ienes e o chá acompanha; o Haruto atravessa a rua às três da tarde para comer. A gata Tama dorme na entrada.',
    ) },
  owners: ['tanaka', 'haruto', 'mei'],
  referral: { npcId: 'tanaka', npcName: 'Tanaka-san', place: 'たなかの おちゃや' },
  highlight: { kind: 'mapa', place: 'たなかの おちゃや' } })
I({ intentId: 'kyoto:oficina-haruto', city: 'kyoto', topic: 'profissao',
  suggestedQuestion: bi('はるとさんの こうぼうは どこですか？', 'Onde fica a oficina do Haruto e o que ele faz?'),
  aliases: {
    pt: ['haruto', 'oficina', 'carpinteiro', 'templo sem prego', 'madeira', 'miyadaiku', 'encaixe', 'kanna', 'plaina'],
    ja: ['はると', 'こうぼう', '大工', '宮大工', 'くぎ', 'かんな', 'くみもの'],
    rom: ['haruto', 'koubou', 'daiku', 'miyadaiku', 'kugi', 'ki', 'kanna', 'kumimono'],
  },
  fact: { id: 'fact:kyoto:oficina-haruto', data: { place: 'はるとの こうぼう', npcId: 'haruto' },
    text: L(
      'はるとは 宮大工です。こうぼうは 駅の ちかくです。くぎは ありません。木だけです。',
      'O Haruto é carpinteiro de templos. A oficina fica perto da estação. Não usa prego: só madeira.',
      'はるとさんの工房は、京都駅と寺の通りの近くにあります。お寺をくぎなしで直します。木と木のかみ合わせだけです。',
      'A oficina do Haruto fica perto da estação 京都駅 e da rua do templo. Ele conserta templos sem prego, só com encaixes de madeira (kumimono).',
      'はるとは宮大工で、お寺の門の組物を直しています。かんな、のみ、のこぎりを使い、くぎはいりません。FreiburgでOpa VogtのSchiffleを見て、Frau Sommerとくぎなしの箱を作りました。',
      'O Haruto é carpinteiro de templos (miyadaiku) e está consertando as mãos-francesas (kumimono) do portão. Usa plaina (kanna), formão (nomi) e serrote (nokogiri), sem prego. Em Freiburg viu o Schiffle do Opa Vogt e fez com a Frau Sommer uma caixinha sem prego.',
    ) },
  owners: ['haruto', 'mei', 'kazuo'],
  referral: { npcId: 'haruto', npcName: 'Haruto', place: 'はるとの こうぼう' },
  highlight: { kind: 'mapa', place: 'はるとの こうぼう' } })
I({ intentId: 'kyoto:templo-kosei', city: 'kyoto', topic: 'costume',
  suggestedQuestion: bi('お寺の そうじは なんじですか？', 'Qual é a rotina de limpeza do templo do Kōsei?'),
  aliases: {
    pt: ['kosei', 'monge', 'templo', 'limpeza', 'rotina', 'escala', 'quadro de avisos', 'domingo', 'acordar cedo'],
    ja: ['こうせい', 'お坊さん', 'お寺', 'そうじ', 'よてい', '掲示板', '5時', '6時', '日曜日'],
    rom: ['kosei', 'obousan', 'otera', 'souji', 'yotei', 'keijiban', 'goji', 'rokuji', 'nichiyoubi'],
  },
  fact: { id: 'fact:kyoto:templo-kosei', data: { place: 'お寺', npcId: 'kosei' },
    text: L(
      'こうせいは お坊さんです。5時に おきます。6時から7時まで そうじです。',
      'O Kōsei é monge do templo. Acorda às 5h. A limpeza é das 6h às 7h.',
      'お寺のそうじは6時から7時まで、7時から朝ごはんです。掲示板に予定があります：月曜と土曜はメイ、水曜ははると、金曜はたなか、日曜はあいています。',
      'A limpeza do templo é das 6h às 7h e às 7h há o café da manhã coletivo. O quadro de avisos (keijiban) traz a escala: segunda e sábado a Mei, quarta o Haruto, sexta a Tanaka, domingo livre.',
      'こうせいはお寺の朝を仕切ります。5時に起き、6時から7時までそうじ、7時に朝ごはん。日曜日の6時、門の前で「いっしょに、そうじをしませんか？」と誘います。',
      'O Kōsei cuida da manhã do templo: acorda às 5h, limpa das 6h às 7h e às 7h serve o café coletivo. No domingo às 6h, em frente ao portão, convida: "quer limpar o templo comigo?".',
    ) },
  owners: ['kosei', 'mei', 'fumiko'],
  referral: { npcId: 'kosei', npcName: 'Kōsei', place: 'お寺' },
  highlight: { kind: 'mapa', place: 'お寺' } })
I({ intentId: 'kyoto:machiya-kazuo', city: 'kyoto', topic: 'lugar',
  suggestedQuestion: bi('かずおさんの まちやは どんな いえですか？', 'Como são as casas antigas machiya do Kazuo-san?'),
  aliases: {
    pt: ['kazuo', 'machiya', 'casa antiga', 'casa de madeira', 'quarto vago', 'janela', 'escrivaninha', 'senhorio', 'sem tv'],
    ja: ['かずお', 'まちや', '町家', '古い家', '木の家', '部屋', '窓', 'つくえ', 'トイレ'],
    rom: ['kazuo', 'machiya', 'furui ie', 'ki no ie', 'heya', 'mado', 'tsukue', 'toire'],
  },
  fact: { id: 'fact:kyoto:machiya-kazuo', data: { place: 'rua do templo', npcId: 'kazuo' },
    text: L(
      'かずおは まちやの おやさんです。古い 木の 家です。部屋は 窓が 大きいです。',
      'O Kazuo-san é o senhorio das machiya. São casas antigas de madeira. O quarto tem uma janela grande.',
      'かずおさんは町家を貸しています。ふみこの家も彼のです。あいている部屋は窓が大きく、朝明るくて、つくえとトイレがあります。テレビはありません。',
      'O Kazuo-san aluga as machiya antigas de madeira, inclusive a da Fumiko. O quarto vago tem janela grande e clara de manhã, escrivaninha (tsukue) e banheiro ao lado; não tem TV.',
      'かずおさんは町家の大家で、はるとの古い友達です。はるとが寺の木でつくえを作りました。はるとのめいしを持っている人は、あいている部屋を見られます。',
      'O Kazuo-san é o senhorio das machiya e amigo velho do Haruto, que fez a escrivaninha com a mesma madeira do templo. Quem tem o cartão de visita (meishi) do Haruto pode ver o quarto vago.',
    ) },
  owners: ['kazuo', 'fumiko', 'haruto'],
  referral: { npcId: 'kazuo', npcName: 'Kazuo-san', place: 'rua do templo' },
  highlight: { kind: 'mapa', place: 'rua do templo' } })
I({ intentId: 'kyoto:estacao-viagem', city: 'kyoto', topic: 'viagem',
  suggestedQuestion: bi('京都駅は どこですか？ Freiburgへ どう いきますか？', 'Onde fica a estação 京都駅 e como viajar para Freiburg?'),
  aliases: {
    pt: ['estacao', 'kyoto eki', 'trem', 'viajar para freiburg', 'ir para freiburg', 'bilhete', 'passagem', '京都駅'],
    ja: ['京都駅', '駅', '電車', 'きっぷ', 'ふらいぶるく'],
    rom: ['kyoto eki', 'eki', 'densha', 'kippu', 'freiburg'],
  },
  fact: { id: 'fact:kyoto:estacao-viagem', data: { place: '京都駅', targetCity: 'freiburg', minutes: 840, priceCents: 1990 },
    text: L(
      '京都駅は にしです。 Freiburgへの 電車は 840分、19,90ユーロです。',
      'A estação 京都駅 fica a oeste. O trem para Freiburg leva 840 minutos e custa 19,90 euros.',
      '京都駅は通りの西のはしにあります。Freiburgまでの直通は840分、きっぷは19,90ユーロです。',
      'A estação 京都駅 fica na ponta oeste da rua. A ligação direta para Freiburg dura 840 minutos e o bilhete custa 19,90 euros.',
      '京都駅からFreiburgへは直通で840分、19,90ユーロ。はるとはFreiburgに行ったことがあり、めいしをくれた人なら駅で道を聞けます。',
      'Da estação 京都駅 a ligação direta para Freiburg leva 840 minutos por 19,90 euros. O Haruto já esteve em Freiburg; quem tem o cartão dele pode pedir orientação na estação.',
    ) },
  owners: ['haruto', 'kazuo', 'tanaka'],
  referral: { npcId: 'haruto', npcName: 'Haruto', place: '京都駅' },
  highlight: { kind: 'mapa', place: '京都駅' } })
I({ intentId: 'kyoto:ajuda-costumes', city: 'kyoto', topic: 'costume',
  suggestedQuestion: bi('日本語で どうやって たすけを もとめますか？', 'Como peço ajuda ou para repetir mais devagar em japonês?'),
  aliases: {
    pt: ['ajuda', 'repetir', 'mais devagar', 'nao entendi', 'como pedir ajuda', 'japones', 'recusa educada', 'chotto', 'cumprimento'],
    ja: ['もういちど', 'ゆっくり', 'たすけ', 'わかりません', 'ちょっと', 'こんにちは', 'ありがとう'],
    rom: ['mou ichido', 'yukkuri', 'tasuke', 'wakarimasen', 'chotto', 'konnichiwa', 'arigatou'],
  },
  fact: { id: 'fact:kyoto:ajuda-costumes', data: { repeat: 'もういちど、おねがいします。', slow: 'ゆっくり、おねがいします。', bye: 'さようなら！', byePt: 'Tchau!' },
    text: L(
      '「もういちど、おねがいします」か「ゆっくり、おねがいします」と いいます。ことばを タップして ほぞんします。',
      'Diga «Mō ichido, onegai shimasu» (mais uma vez) ou «Yukkuri, onegai shimasu» (mais devagar). Toque nas palavras para salvar.',
      'わからない時は「もういちど、おねがいします」「ゆっくり、おねがいします」が使えます。きらいと いわずに「ちょっと…」と ことわると やさしいです。',
      'Quando não entender, use «Mō ichido, onegai shimasu» e «Yukkuri, onegai shimasu». Para recusar com educação, diga «Chotto…» em vez de «kirai» (odeio).',
      '京都では「もういちど」「ゆっくり」で頼みます。たなかさんは「おおきに」と言います。わさびをことわる時は「わさびはちょっと…」がやさしい。マークされた言葉はタップして復習できます。',
      'Em Kyoto pede-se com «mō ichido» e «yukkuri». A Tanaka-san agradece com «ōkini» (jeito de Kyoto). Para recusar wasabi, «wasabi wa chotto…» é mais gentil que «kirai». As palavras destacadas podem ser tocadas e salvas para revisão.',
    ) },
  owners: ['tanaka', 'fumiko', 'kosei', 'haruto', 'mei', 'kazuo'],
  referral: { npcId: 'tanaka', npcName: 'Tanaka-san', place: 'たなかの おちゃや' },
  highlight: { kind: 'mapa', place: 'たなかの おちゃや' } })
I({ intentId: 'kyoto:fumiko-cafe', city: 'kyoto', topic: 'costume',
  suggestedQuestion: bi('ふみこさんの あさごはんは なんですか？', 'O que a Fumiko come no café da manhã?'),
  aliases: {
    pt: ['fumiko', 'cafe da manha', 'arroz', 'peixe', 'wasabi', 'cha quente', 'comida caseira', 'asagohan'],
    ja: ['ふみこ', '朝ご飯', 'ごはん', '魚', 'さかな', 'わさび', 'おちゃ', 'パン'],
    rom: ['fumiko', 'asagohan', 'gohan', 'sakana', 'wasabi', 'ocha', 'pan'],
  },
  fact: { id: 'fact:kyoto:fumiko-cafe', data: { place: 'rua do templo', npcId: 'fumiko' },
    text: L(
      'ふみこは 朝ごはんは ごはんと 魚です。おちゃも のみます。パンは あまり たべません。',
      'A Fumiko come arroz e peixe no café da manhã. Também toma chá. Quase não come pão.',
      'ふみこさんは家の前で朝ごはんを作ります。いつもごはんと魚、わさびをつけます。コーヒーはありません、おちゃか水です。',
      'A Fumiko cozinha na porta de casa. Sempre come arroz (gohan) e peixe (sakana) com wasabi no café da manhã. Não tem café em casa: serve chá quente ou água.',
      'ふみこさんは「魚と肉、何が好きですか？」と聞きます。わさびをことわる時は「わさびはちょっと…」がやさしい。朝ごはんはいつもごはんと魚です。',
      'A Fumiko pergunta «de que você gosta: peixe ou carne?». Para recusar o wasabi, «wasabi wa chotto…» é mais gentil. O café da manhã dela é sempre arroz e peixe; ela acha que o jogador devia comer mais arroz e menos pão.',
    ) },
  owners: ['fumiko', 'tanaka', 'kosei'],
  referral: { npcId: 'fumiko', npcName: 'Fumiko', place: 'rua do templo' },
  highlight: { kind: 'mapa', place: 'rua do templo' } })

// ── intenções de Xi'an ──────────────────────────────────────────────────────
I({ intentId: 'xian:paomo-laoma', city: 'xian', topic: 'preco',
  suggestedQuestion: bi('羊肉泡馍多少钱？', 'Quanto custa o paomo de carneiro na loja do Lǎo Mǎ?'),
  aliases: {
    pt: ['paomo', 'laoma', 'pao no caldo', 'carneiro', 'tigela', 'quanto custa o paomo', 'yangrou paomo', 'baimo'],
    zh: ['羊肉泡馍', '泡馍', '老马', '二十块', '掰馍'],
    rom: ['paomo', 'yangrou paomo', 'laoma', 'ershi kuai', 'baimo'],
  },
  fact: { id: 'fact:xian:paomo-laoma', data: { paomoYuan: 20, paomoCents: 300, place: '老马泡馍馆', npcId: 'laoma' },
    text: L(
      '老马泡馍馆。一个羊肉泡馍，二十块。可以扫码。',
      'Loja de paomo do Lǎo Mǎ. Uma tigela de paomo de carneiro custa 20 yuan. Pode pagar pelo QR code.',
      '老马的羊肉泡馍二十块一碗。你先掰馍，我再放热的汤。扫码就可以。',
      'O paomo de carneiro do Lǎo Mǎ custa 20 yuan a tigela. Você parte o pão (baimo) com os dedos, ele põe o caldo quente; paga-se escaneando o QR (saoma).',
      '老马泡馍馆在北院门。羊肉泡馍二十块，牛肉泡馍也有，糖蒜配着吃。馍要掰得小，汤才好。扫码付钱，小云帮爷爷算账。',
      'A loja 老马泡馍馆 fica na Beiyuanmen. O paomo de carneiro custa 20 yuan (há também de boi e alho doce). O pão deve ser partido bem miudinho para o caldo pegar; paga-se com QR e a Xiǎo Yún faz a conta do avô.',
    ) },
  owners: ['laoma', 'xiaoyun', 'laobai'],
  referral: { npcId: 'laoma', npcName: 'Lǎo Mǎ', place: '老马泡馍馆' },
  highlight: { kind: 'mapa', place: '老马泡馍馆' } })
I({ intentId: 'xian:roujiamo-laobai', city: 'xian', topic: 'preco',
  suggestedQuestion: bi('肉夹馍和凉皮多少钱？', 'Quanto custam o ròujiāmó e o liángpí do Lǎo Bái?'),
  aliases: {
    pt: ['roujiamo', 'laobai', 'liangpi', 'pao recheado', 'macarrao frio', 'sem carne', 'pimenta', 'quanto custa o roujiamo'],
    zh: ['肉夹馍', '凉皮', '老白', '二十块', '牛肉', '羊肉', '辣子', '打包', '不吃肉'],
    rom: ['roujiamo', 'liangpi', 'laobai', 'ershi kuai', 'niurou', 'yangrou', 'lazi', 'dabao', 'bu chi rou'],
  },
  fact: { id: 'fact:xian:roujiamo-laobai', data: { comboYuan: 20, comboCents: 300, place: '化觉巷', npcId: 'laobai' },
    text: L(
      '老白的肉夹馍和凉皮，二十块。扫码。要辣的吗？',
      'O ròujiāmó e o liángpí do Lǎo Bái custam 20 yuan. Paga pelo QR. Quer apimentado?',
      '一个肉夹馍加一个凉皮，一共二十块。这里是牛肉或羊肉，没有猪肉。不吃肉就吃凉皮。',
      'Um ròujiāmó mais um liángpí custam 20 yuan no total. No bairro muçulmano o recheio é de boi ou carneiro, nunca de porco; quem não come carne pede o liángpí (macarrão frio).',
      '老白的摊子在化觉巷口。肉夹馍和凉皮二十块，扫码。他总是问「要辣的吗？」，不吃肉就推荐凉皮。可以打包带走。',
      'A barraca do Lǎo Bái fica na boca da viela 化觉巷. Ròujiāmó e liángpí custam 20 yuan, paga-se com QR. Ele sempre pergunta «quer apimentado?»; quem não come carne leva o liángpí. Dá para embrulhar e levar (dabao).',
    ) },
  owners: ['laobai', 'xiaoyun', 'laoma', 'yangayi'],
  referral: { npcId: 'laobai', npcName: 'Lǎo Bái', place: '化觉巷' },
  highlight: { kind: 'mapa', place: '化觉巷' } })
I({ intentId: 'xian:piying-yangayi', city: 'xian', topic: 'profissao',
  suggestedQuestion: bi('皮影在哪里？化觉巷的店怎么走？', 'Onde fica a loja de teatro de sombras 皮影 da Yáng Āyí?'),
  aliases: {
    pt: ['piying', 'yangayi', 'teatro de sombras', 'figura de couro', 'viela', 'mesquita', 'huajuexiang', 'shengxinlou'],
    zh: ['皮影', '杨阿姨', '化觉巷', '清真寺', '省心楼', '牛皮', '刻刀'],
    rom: ['piying', 'yang ayi', 'huajuexiang', 'qingzhensi', 'shengxinlou', 'niupi', 'kedao'],
  },
  fact: { id: 'fact:xian:piying-yangayi', data: { place: '化觉巷', npcId: 'yangayi' },
    text: L(
      '杨阿姨做皮影。店在化觉巷，清真寺旁边。',
      'A Yáng Āyí faz teatro de sombras. A loja fica na viela 化觉巷, ao lado da mesquita.',
      '皮影是牛皮做的，剪出来再上色。店在化觉巷，清真寺在旁边，省心楼在里面。',
      'O 皮影 é feito de couro de boi recortado e pintado, tradição de Shaanxi. A loja fica na viela 化觉巷, ao lado da Grande Mesquita; o pavilhão 省心楼 fica lá dentro.',
      '杨阿姨是白老的姐姐，做皮影很多年了。小皮影在门口，大皮影在对面。她问每个客人「你做什么工作？」。',
      'A Yáng Āyí é a irmã mais velha do Lǎo Bái e faz 皮影 há muitos anos. As figuras pequenas ficam na entrada, as grandes em frente. Ela pergunta a cada visitante «você trabalha com quê?».',
    ) },
  owners: ['yangayi', 'laobai', 'xiaoyun'],
  referral: { npcId: 'yangayi', npcName: 'Yáng Āyí', place: '化觉巷' },
  highlight: { kind: 'mapa', place: '化觉巷' } })
I({ intentId: 'xian:gulou-laozhou', city: 'xian', topic: 'lugar',
  suggestedQuestion: bi('鼓楼有什么故事？几点打鼓？', 'O que vale saber sobre a Torre do Tambor 鼓楼 e a que horas tocam?'),
  aliases: {
    pt: ['gulou', 'laozhou', 'torre do tambor', 'tambor', '1380', 'seis da tarde', 'cha quente', 'torre do sino'],
    zh: ['鼓楼', '老周', '打鼓', '六点', '1380', '晨钟暮鼓', '热茶', '钟楼'],
    rom: ['gulou', 'laozhou', 'dagu', 'liu dian', 'chen zhong mu gu', 'recha', 'zhonglou'],
  },
  fact: { id: 'fact:xian:gulou-laozhou', data: { place: '鼓楼', npcId: 'laozhou', ano: 1380, tamborHora: 18 },
    text: L(
      '鼓楼在北院门的北头。1380年的。六点打鼓。',
      'A Torre do Tambor fica no fim norte da Beiyuanmen. É de 1380. Tocam o tambor às seis da tarde.',
      '鼓楼是1380年的。以前晨钟暮鼓：早上敲钟，晚上打鼓。现在六点打鼓。老周七点起床，每天来广场。',
      'A Torre do Tambor é de 1380. Antigamente 晨钟暮鼓 (sino de manhã, tambor à noite); hoje tocam o tambor às 18h. O Lǎo Zhōu acorda às 7h e passa o dia na praça.',
      '鼓楼下面风很大，老周说多喝热茶。他没有手机，总问「现在几点？」。阿强在鼓楼东广场打鼓。',
      'Venta muito embaixo da torre; o Lǎo Zhōu aconselha beber chá quente (recha). Ele não tem celular e vive perguntando «que horas são?». O Ā Qiáng toca o tambor grande no largo leste.',
    ) },
  owners: ['laozhou', 'xiaoyun', 'hejie'],
  referral: { npcId: 'laozhou', npcName: 'Lǎo Zhōu', place: '鼓楼' },
  highlight: { kind: 'mapa', place: '鼓楼' } })
I({ intentId: 'xian:yaodian-hejie', city: 'xian', topic: 'lugar',
  suggestedQuestion: bi('药店在哪里？大皮院有药店吗？', 'Onde fica a farmácia da Hé Jiě no 大皮院?'),
  aliases: {
    pt: ['yaodian', 'hejie', 'farmacia', 'remedio', 'dapiyuan', 'dor de cabeca', 'agua quente', 'tres vezes por dia'],
    zh: ['药店', '何姐', '大皮院', '感冒药', '头疼', '热水', '一天三次', '不舒服'],
    rom: ['yaodian', 'hejie', 'dapiyuan', 'yao', 'ganmaoyao', 'touteng', 'reshui', 'yi tian san ci', 'bu shufu'],
  },
  fact: { id: 'fact:xian:yaodian-hejie', data: { place: '大皮院', npcId: 'hejie', remedioYuan: 20, dose: '一天三次' },
    text: L(
      '何姐的药店在大皮院。药一天三次，饭后吃。一共二十块。',
      'A farmácia da Hé Jiě fica no 大皮院. O remédio toma-se três vezes por dia, depois de comer. Uma caixa custa 20 yuan.',
      '大皮院有药店，何姐的店，旁边是老的清真寺。她问「你怎么了？哪儿不舒服？」。多喝热水。',
      'No 大皮院 há a farmácia da Hé Jiě, ao lado da antiga mesquita do Dapiyuan. Ela pergunta «o que houve? o que está sentindo?» e aconselha beber muita água quente.',
      '何姐开药店二十年了。感冒药一天三次，吃饭以后吃，一共二十块。少吃肉，多喝热水！老周常来。',
      'A Hé Jiě tem a farmácia há 20 anos. O remédio para resfriado toma-se três vezes por dia, depois de comer; a caixa custa 20 yuan. O conselho dela: «coma menos carne, beba muita água quente!». O Lǎo Zhōu aparece sempre.',
    ) },
  owners: ['hejie', 'laozhou', 'xiaoyun'],
  referral: { npcId: 'hejie', npcName: 'Hé Jiě', place: '大皮院' },
  highlight: { kind: 'mapa', place: '大皮院' } })
I({ intentId: 'xian:estacao-viagem', city: 'xian', topic: 'viagem',
  suggestedQuestion: bi('西安站在哪儿？怎么去Freiburg？', 'Onde fica a estação 西安站 e como viajar para Freiburg?'),
  aliases: {
    pt: ['estacao', 'xian zhan', 'trem', 'viajar para freiburg', 'ir para freiburg', 'bilhete', 'passagem', '西安站'],
    zh: ['西安站', '站', '火车', '票', '往前走'],
    rom: ['xian zhan', 'zhan', 'huoche', 'piao', 'wang qian zou'],
  },
  fact: { id: 'fact:xian:estacao-viagem', data: { place: '西安站', targetCity: 'freiburg', minutes: 900, priceCents: 1990 },
    text: L(
      '西安站在南边。去Freiburg的火车900分钟，19,90欧元。',
      'A estação 西安站 fica ao sul. O trem para Freiburg leva 900 minutos e custa 19,90 euros.',
      '西安站在北院门的南口。一直往前走就到了。去Freiburg的直通火车900分钟，票19,90欧元。',
      'A estação 西安站 fica na boca sul da Beiyuanmen; siga sempre em frente. A ligação direta para Freiburg dura 900 minutos e o bilhete custa 19,90 euros.',
      '西安站是起点。小云在南口接人，说「一直往前走」。去Freiburg要900分钟，19,90欧元。',
      'A estação 西安站 é o ponto de partida. A Xiǎo Yún recebe quem chega no sul e diz «siga sempre em frente». Para Freiburg são 900 minutos por 19,90 euros.',
    ) },
  owners: ['xiaoyun', 'laozhou', 'laoma'],
  referral: { npcId: 'xiaoyun', npcName: 'Xiǎo Yún', place: '西安站' },
  highlight: { kind: 'mapa', place: '西安站' } })
I({ intentId: 'xian:saoma-pagamento', city: 'xian', topic: 'costume',
  suggestedQuestion: bi('可以扫码吗？怎么用手机付钱？', 'Como se paga com o celular escaneando o QR (扫码) em Xi\'an?'),
  aliases: {
    pt: ['saoma', 'pagar com celular', 'qr code', 'erweima', 'xiaoyun', 'escanear', 'pagamento', 'celular'],
    zh: ['扫码', '二维码', '手机', '付钱', '小云'],
    rom: ['saoma', 'erweima', 'shouji', 'fuqian', 'xiaoyun'],
  },
  fact: { id: 'fact:xian:saoma-pagamento', data: { place: '老马泡馍馆', npcId: 'xiaoyun' },
    text: L(
      '可以扫码。二维码在柜台上。小云用手机帮爷爷算账。',
      'Pode escanear o QR. O código fica no balcão. A Xiǎo Yún faz a conta do avô pelo celular.',
      '在西安买东西可以扫码付钱。二维码在柜台上，用手机扫一下就行。小云帮爷爷算账。',
      'Em Xi\'an paga-se escaneando o QR (saoma) com o celular. O código (erweima) fica no balcão; a Xiǎo Yún confere a conta do avô no telefone.',
      '老马说「你扫码吧」，老白只说「扫码」。小云问「巴西也扫码吗？」。手机付钱比现金方便。',
      'O Lǎo Mǎ diz «escaneia o QR», o Lǎo Bái só diz «saoma». A Xiǎo Yún pergunta «no Brasil também se paga com QR?». Para ela, pagar com o celular é mais fácil que dinheiro.',
    ) },
  owners: ['xiaoyun', 'laoma', 'laobai'],
  referral: { npcId: 'xiaoyun', npcName: 'Xiǎo Yún', place: '老马泡馍馆' },
  highlight: { kind: 'mapa', place: '老马泡馍馆' } })

// ── intenções do Cairo ──────────────────────────────────────────────────────
I({ intentId: 'cairo:ahwa-sayyid', city: 'cairo', topic: 'preco',
  suggestedQuestion: bi('الشاي بكام في قهوة عم سيد؟', 'Quanto custa o chá na ahwa do ʿAmm Sayyid?'),
  aliases: {
    pt: ['ahwa', 'sayyid', 'cha', 'cafe', 'quanto custa o cha', 'shai', 'copo de cha', 'gamao', 'preco de bairro'],
    arz: ['شاي', 'الشاي', 'قهوة', 'القهوة', 'عم سيد', 'بكام الشاي', 'طاولة', 'كوباية'],
    rom: ['shay', 'shai', 'ahwa', 'amm sayyid', 'bikam il shay', 'tawla', 'kubaya'],
  },
  fact: { id: 'fact:cairo:ahwa-sayyid', data: { shaiCents: 150, place: 'ahwa do ʿAmm Sayyid', npcId: 'sayyid' },
    text: L(
      'قهوة عم سيد في شارع المعز. كوباية الشاي بـ1,50 يورو، سعر الحي مش السياح.',
      'A ahwa do ʿAmm Sayyid fica na Shari\' al-Muizz. Um copo de chá custa 1,50 € na moeda do jogo — preço de bairro, não de turista.',
      'الشاي قوي وحلو في كوباية إزاز. السعر سعر الحي. القهوة بتقفل الجمعة الظهر للصلاة. الرجالة يلعبوا طاولة.',
      'O chá é forte e doce, no copo de vidro, a preço de bairro. A ahwa fecha na sexta ao meio-dia para a oração; os velhos jogam gamão (tawla) na mesa do canto.',
      'القهوة كانت بتاعة أبوه. عم سيد يقول «يا باشا» لكل حد. الشاي عنده يشفي الشوق. حسن ابنه يساعده.',
      'A ahwa era do pai dele. O ʿAmm Sayyid chama todos de «ya basha» e diz que o chá dele cura saudade. O filho Ḥasan ajuda e recebe quem chega da estação.',
    ) },
  owners: ['sayyid', 'hasan', 'salma'],
  referral: { npcId: 'sayyid', npcName: 'ʿAmm Sayyid', place: 'ahwa do ʿAmm Sayyid' },
  highlight: { kind: 'mapa', place: 'ahwa do ʿAmm Sayyid' } })
I({ intentId: 'cairo:qalawun-sabil', city: 'cairo', topic: 'lugar',
  suggestedQuestion: bi('مجموعة قلاوون والسبيل فين؟', 'Onde ficam o Complexo de Qalawun e o Sabil-Kuttab de Katkhuda?'),
  aliases: {
    pt: ['qalawun', 'sabil', 'kuttab', 'katkhuda', 'complexo', 'madrasa', 'mausoleu', 'fonte', 'escola', 'bayn al-qasrayn'],
    arz: ['قلاوون', 'مجموعة قلاوون', 'سبيل', 'كتاب', 'كتخدا', 'سبيل وكتاب', 'مدرسة', 'بيمارستان'],
    rom: ['qalawun', 'sabil', 'kuttab', 'katkhuda', 'madrasa', 'bimaristan'],
  },
  fact: { id: 'fact:cairo:qalawun-sabil', data: { place: 'Complexo de Qalawun' },
    text: L(
      'مجموعة قلاوون على الغرب. السبيل والكتاب على الشرق. السبيل مش جامع.',
      'O Complexo de Qalawun fica a oeste; o Sabil-Kuttab de Katkhuda a leste. O sabil é fonte e escola, não mesquita.',
      'مجموعة قلاوون فيها مدرسة وضريح وبيمارستان، على غرب شارع المعز. سبيل وكتاب كتخدا على الشرق، fuente pública e escola.',
      'O Complexo de Qalawun (madrasa, mausoléu e bimaristan) toma a frente oeste da Shari\' al-Muizz, no trecho Bayn al-Qasrayn. O Sabil-Kuttab de Katkhuda fica solto a leste: é fonte pública e escola, não mesquita.',
      'قلاوون هو معلم الحي. السبيل فيه grade برونز ولوجيا للكتاب. حسن يعرف الشارع كله.',
      'Qalawun é o marco do trecho Bayn al-Qasrayn. O sabil tem grade de bronze e a loggia do kuttab. O Ḥasan conhece a rua toda e aponta os dois monumentos.',
    ) },
  owners: ['hasan', 'salma', 'karim', 'tarek'],
  referral: { npcId: 'hasan', npcName: 'Ḥasan', place: 'Complexo de Qalawun' },
  highlight: { kind: 'mapa', place: 'Complexo de Qalawun' } })
I({ intentId: 'cairo:frutas-nadia', city: 'cairo', topic: 'preco',
  suggestedQuestion: bi('الكيلو موز بكام عند نادية؟', 'Quanto custa o quilo de bananas na banca da Nadia?'),
  aliases: {
    pt: ['nadia', 'banana', 'mouz', 'tâmara', 'balah', 'quilo', 'libra', 'guineh', 'quanto custa o quilo', 'feira', 'ghali'],
    arz: ['موز', 'بلح', 'نادية', 'كيلو', 'الكيلو', 'بكام الكيلو', 'عشرين جنيه', 'جنيه', 'غالي', 'عايز'],
    rom: ['mooz', 'balah', 'nadia', 'kilu', 'bikam il kilu', 'ishrin gineh', 'gineh', 'ghali', 'aayiz'],
  },
  fact: { id: 'fact:cairo:frutas-nadia', data: { bananaKiloLibras: 20, place: 'Complexo de Qalawun', npcId: 'nadia' },
    text: L(
      'نادية تبيع موز وبلح قدام قلاوون. الكيلو موز بعشرين جنيه. مش غالي!',
      'A Nadia vende bananas e tâmaras em frente ao Qalawun. O quilo de bananas custa 20 libras. Não é caro!',
      'كل حاجة بالجنيه هنا، مش بالدولار. السعر تسأله بـ«بكام الكيلو؟». غالي يعني caro. عايز للراجل، عايزة للست.',
      'Tudo na banca é em libras egípcias (gineh), nunca em dólar. O preço pergunta-se com «bikam il-kilu?»; caro é «ghali». «Aayiz» é querer (homem), «ayza» (mulher).',
      'بلح مصري حلو أوي. نادية تقول «اللي يشتكي غالي قبل ما يسمع السعر ما داقش البلح بتاعي». كريم شاطر يصلح أي تليفون.',
      'As tâmaras egípcias (balah masri) são bem doces. A Nadia diz que quem reclama «ghali» antes de ouvir o preço ainda não provou o balah dela. Ela acha o Karim «shater» (habilidoso) para consertar celular.',
    ) },
  owners: ['nadia', 'salma', 'sayyid'],
  referral: { npcId: 'nadia', npcName: 'Nadia', place: 'Complexo de Qalawun' },
  highlight: { kind: 'mapa', place: 'Complexo de Qalawun' } })
I({ intentId: 'cairo:celular-karim', city: 'cairo', topic: 'profissao',
  suggestedQuestion: bi('كريم يصلح تليفونات فين؟', 'Onde o Karim conserta celulares e como combina a retirada?'),
  aliases: {
    pt: ['karim', 'celular', 'tilifon', 'consertar', 'numero', 'raqam', 'amanha a tarde', 'hora marcada', 'sabil'],
    arz: ['كريم', 'تليفون', 'بصلح', 'رقم', 'رقم تليفونك', 'بكرة', 'بعد الظهر', 'الميعاد', 'الساعة كام'],
    rom: ['karim', 'tilifon', 'basallah', 'raam', 'bukra', 'bad il duhr', 'miad', 'il saa kam'],
  },
  fact: { id: 'fact:cairo:celular-karim', data: { place: 'Sabil-Kuttab de Katkhuda', npcId: 'karim' },
    text: L(
      'كريم بصلح تليفونات جنب السبيل. يقول «رقم تليفونك كام؟». بكرة بعد الظهر.',
      'O Karim conserta celulares junto ao sabil. Pede «qual é o número do seu celular?». Fica pronto amanhã à tarde.',
      'كريم يصلح تليفونات على الرصيف الغربي جنب سبيل كتخدا. يطلب الرقم عشان يتصل لما يخلص. «تيجي بكرة الساعة كام؟».',
      'O Karim conserta celulares na calçada oeste, junto ao Sabil-Kuttab de Katkhuda. Pede o número (raqam) para ligar quando ficar pronto e marca a hora de voltar: «você vem amanhã a que horas?».',
      '«تعالى في الميعاد» — hora marcada é hora cumprida. كريم قليل الكلام بس شاطر. سلمى ونادية يبعتوا له ناس.',
      '«Venha no horário combinado» — hora marcada é hora cumprida. O Karim fala pouco mas é habilidoso; a Salma e a Nadia mandam gente para ele.',
    ) },
  owners: ['karim', 'salma', 'nadia'],
  referral: { npcId: 'karim', npcName: 'Karim', place: 'Sabil-Kuttab de Katkhuda' },
  highlight: { kind: 'mapa', place: 'Sabil-Kuttab de Katkhuda' } })
I({ intentId: 'cairo:farmacia-tarek', city: 'cairo', topic: 'profissao',
  suggestedQuestion: bi('فيه صيدلية هنا؟ دكتور طارق فين؟', 'Onde fica a farmácia do Dr. Tarek na Shari\' al-Muizz?'),
  aliases: {
    pt: ['tarek', 'farmacia', 'saydaliyya', 'remedio', 'dawa', 'receita', 'roshtta', 'agua', 'mayya', 'banco', 'dikka'],
    arz: ['طارق', 'دكتور طارق', 'صيدلية', 'دوا', 'روشتة', 'مية', 'بنك', 'دكة', 'صيدلي'],
    rom: ['tarek', 'doktor tarek', 'saydaliyya', 'dawa', 'roshitta', 'mayya', 'bank', 'dikka', 'saydali'],
  },
  fact: { id: 'fact:cairo:farmacia-tarek', data: { place: "Shari' al-Muizz", npcId: 'tarek' },
    text: L(
      'دي صيدلية دكتور طارق على الرصيف الشرقي. الدوا يتاخد مع مية.',
      'Esta é a farmácia do Dr. Tarek, na calçada leste. O remédio toma-se com água.',
      'الصيدلية بين بنك نادية والسبيل. عنده دوا وروشتة ومية. البنك هو بنك الفلوس، الدكة بتاعة سلمى للقعاد.',
      'A farmácia fica entre a banca da Nadia e o Sabil-Kuttab, na calçada leste. Ele tem remédio (dawa), receita (roshitta) e água (mayya). O banco de dinheiro é «il-bank»; o banco de sentar da Salma é «dikka».',
      'دكتور طارق صيدلي من زمان. حسن يجيب له شاي من القهوة الساعة عشرة. «خده مع مية» — ياخد الدوا مع مية.',
      'O Dr. Tarek é farmacêutico há muito tempo. O Ḥasan traz chá da ahwa às dez da manhã. «Khodu maʿa mayya» — tome o remédio com água.',
    ) },
  owners: ['tarek', 'hasan', 'nadia'],
  referral: { npcId: 'tarek', npcName: 'Dr. Tarek', place: "Shari' al-Muizz" },
  highlight: { kind: 'mapa', place: "Shari' al-Muizz" } })
I({ intentId: 'cairo:estacao-viagem', city: 'cairo', topic: 'viagem',
  suggestedQuestion: bi('محطة مصر فين؟ أروح Freiburg إزاي؟', 'Onde fica a estação محطة مصر e como viajar para Freiburg?'),
  aliases: {
    pt: ['estacao', 'mahattat masr', 'mahatta', 'trem', 'viajar para freiburg', 'ir para freiburg', 'bilhete', 'passagem', 'محطة مصر'],
    arz: ['محطة', 'محطة مصر', 'المحطة', 'قطر', 'تذكرة', 'فين المحطة'],
    rom: ['mahatta', 'mahattat masr', 'qatr', 'tazkira', 'fen il mahatta'],
  },
  fact: { id: 'fact:cairo:estacao-viagem', data: { place: 'محطة مصر', targetCity: 'freiburg', minutes: 360, priceCents: 1990 },
    text: L(
      'محطة مصر في جنوب الشارع. القطر لـFreiburg 360 دقيقة، 19,90 يورو.',
      'A estação محطة مصر fica ao sul da rua. O trem para Freiburg leva 360 minutos e custa 19,90 euros.',
      'محطة مصر هي أول الشارع. حسن يستقبل الناس اللي جايين منها. القطر المباشر لـFreiburg 360 دقيقة والتذكرة 19,90 يورو.',
      'A estação محطة مصر (Maḥaṭṭat Maṣr) fica no começo sul da Shari\' al-Muizz; o Ḥasan recebe quem chega dela. A ligação direta para Freiburg dura 360 minutos e o bilhete custa 19,90 euros.',
      'من المحطة تمشي على طول في شارع المعز. حسن يقول «إنت منين؟» لكل حد يوصل. القطر 360 دقيقة.',
      'Da estação segue-se reto pela Shari\' al-Muizz. O Ḥasan pergunta «de onde você é?» a cada um que chega. O trem para Freiburg leva 360 minutos por 19,90 euros.',
    ) },
  owners: ['hasan', 'sayyid', 'salma'],
  referral: { npcId: 'hasan', npcName: 'Ḥasan', place: 'محطة مصر' },
  highlight: { kind: 'mapa', place: 'محطة مصر' } })
I({ intentId: 'cairo:ajuda-costumes', city: 'cairo', topic: 'costume',
  suggestedQuestion: bi('إزاي أطلب مساعدة أو إعادة بالعربي؟', 'Como peço ajuda ou para repetir mais devagar em árabe egípcio?'),
  aliases: {
    pt: ['ajuda', 'repetir', 'mais devagar', 'nao entendi', 'como pedir ajuda', 'arabe', 'cumprimento', 'salam', 'ahlan', 'de onde', 'brasileiro'],
    arz: ['تاني', 'لو سمحت', 'شوية شوية', 'مش فاهم', 'السلام عليكم', 'أهلا', 'منين', 'برازيلي', 'شكرا'],
    rom: ['tani', 'law samaht', 'shwayya shwayya', 'mish fahim', 'issalam alayku', 'ahlan', 'minen', 'barazili', 'shukran'],
  },
  fact: { id: 'fact:cairo:ajuda-costumes', data: { repeat: 'تاني، لو سمحت.', slow: 'شوية شوية، لو سمحت.', bye: 'مع السلامة!', byePt: 'Tchau! (vai em paz)' },
    text: L(
      'قول «تاني، لو سمحت» أو «شوية شوية، لو سمحت». المس الكلمات عشان تحفظها.',
      'Diga «Tani, law samaht» (de novo, por favor) ou «Shwayya shwayya, law samaht» (devagarzinho). Toque nas palavras para salvar.',
      'السلام عليكم ردّها وعليكم السلام. أهلا يعني مرحبا. «إنت منين؟» تسأل من أين. برازيلي للراجل، برازيلية للست. ج تنطق g في القاهرة.',
      'Ao «issalam alayku» responde-se «wa alayku issalam». «Ahlan» é bem-vindo. «Inta minen?» pergunta de onde você é. Brasileiro é «barazili» (homem) / «baraziliyya» (mulher); no Cairo ج soa g.',
      '«تاني» و«شوية شوية» تطلب الإعادة. عم سيد يقول «يا باشا» وحسن «يا حبيبي». الكلمات المعلمة تتلمس وتتحفظ من غير تكرار.',
      'Com «tani» e «shwayya shwayya» pede-se repetição. O ʿAmm Sayyid chama de «ya basha» e o Ḥasan de «ya habibi». As palavras destacadas podem ser tocadas e salvas sem duplicatas.',
    ) },
  owners: ['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek'],
  referral: { npcId: 'hasan', npcName: 'Ḥasan', place: "Shari' al-Muizz" },
  highlight: { kind: 'mapa', place: "Shari' al-Muizz" } })

// ── 7. FAQ de interface (global, scope interface, owners []) ────────────────
const iface = (id, sq, aliases, highlight, a1, a2, b1) => base.intents.push(intent({
  intentId: id, city: 'global', scope: 'interface', topic: 'interface',
  suggestedQuestion: bi(sq, sq),
  aliases: { pt: aliases },
  fact: { id: `fact:${id}`, text: L(a1, a1, a2, a2, b1, b1) },
  owners: [], highlight,
}))
iface('interface:mapa', 'Como abro o mapa e o minimapa?',
  ['mapa', 'minimapa', 'abrir o mapa', 'como abro o mapa', 'ver o mapa', 'mapa da cidade', 'onde fica o mapa', 'mapa grande'],
  { kind: 'ui', selector: '#mapaMini', panel: 'mapa' },
  'Toque no botão de mapa (#mapaMini) no canto da tela para abrir o mapa da cidade. O minimapa mostra onde você está e para onde ir.',
  'O botão #mapaMini abre o mapa grande da cidade; o minimapa no canto mostra sua posição, os moradores e os lugares. Use o mapa para se orientar e achar a estação.',
  'O minimapa fica sempre visível no canto; tocar em #mapaMini abre o mapa completo com ruas, nomes dos lugares, moradores e estação. É a bússola da cidade: dá para planejar o caminho até qualquer morador ou missão.')
iface('interface:controles', 'Como ando, corro, pulo, sento e uso a bicicleta?',
  ['controles', 'andar', 'correr', 'pular', 'sentar', 'bicicleta', 'como andar', 'como correr', 'atalhos', 'acoes do heroi', 'movimento', 'gestos'],
  { kind: 'ui', selector: '#acoesHeroi', panel: 'atalhos' },
  'Use os botões de ação (#acoesHeroi) para andar, correr, pular, sentar e pegar a bicicleta. No teclado, as setas ou WASD movem o herói.',
  'O painel #acoesHeroi reúne andar, correr, pular, sentar e a bicicleta. No celular são botões de toque; no desktop há atalhos de teclado. Sentar só funciona em bancos e lugares próprios.',
  'Os controles ficam em #acoesHeroi: andar/correr (segurar para correr), pular, sentar em assentos e montar na bicicleta. A bicicleta e o pulo não valem dentro de interiores. Os gestos e o movimento seguem a régua de motricidade do jogo.')
iface('interface:missoes', 'Onde vejo as missões, o quadro da cidade e os fios abertos?',
  ['missoes', 'quadro', 'quadro da cidade', 'fios', 'fios abertos', 'aventuras', 'objetivos', 'o que fazer', 'caderno de missoes'],
  { kind: 'ui', selector: '#quadro', panel: 'missoes' },
  'Abra o quadro (#quadro) para ver as missões da cidade e os fios abertos. Cada missão mostra o morador e o lugar.',
  'O botão #quadro abre o caderno de viagem com a aba de missões: quadro da cidade, fios abertos e o próximo passo de cada aventura, com o morador e o lugar destacados.',
  'Em #quadro, aba missões, ficam o quadro da cidade e os fios abertos (arcos que atravessam moradores e dias). Cada fio mostra em que passo você está, quem procurar e onde; nada bloqueia por nível CEFR.')
iface('interface:vocabulario', 'Como toco nas palavras para ver a tradução e revisar?',
  ['vocabulario', 'caderno', 'palavras tocaveis', 'tocar nas palavras', 'traducao', 'traduzir', 'revisao', 'revisar', 'salvar palavra', 'lista de palavras', 'glosa'],
  { kind: 'ui', selector: '#quadro', panel: 'caderno' },
  'Toque nas palavras destacadas na fala para ver a tradução e salvar no caderno (#quadro). Lá você revisa depois.',
  'As palavras destacadas são tocáveis: um toque mostra a tradução e a romanização (no A1) e salva no caderno. Abra #quadro, aba caderno, para revisar sua lista sem duplicatas.',
  'No diálogo, toque em qualquer palavra destacada para ver tradução e romanização e guardá-la no caderno (#quadro). A lista de revisão não duplica palavras; no A1 a glosa traz romaji/pinyin/transliteração, que some no A2/B1.')
iface('interface:viagem', 'Como viajo para outra cidade na estação?',
  ['viajar para outra cidade', 'trocar de cidade', 'ir para outra cidade', 'como viajar', 'viagem entre cidades', 'estacao para viajar', 'mudar de cidade', 'outra cidade', 'trem para outra cidade'],
  { kind: 'objeto', objectKind: 'station', objectId: 'station' },
  'Vá até a estação da cidade (o objeto estação no mapa) e escolha o destino para viajar de trem. A viagem nunca bloqueia por nível.',
  'Chegue à estação (station) da cidade, abra o painel de viagem e escolha a cidade de destino. O trem cobra o bilhete e leva o tempo mostrado; se faltar dinheiro, há volta assistida.',
  'A viagem entre cidades parte do objeto estação de cada mapa: abra o painel, escolha o destino e pague o bilhete. Preço e tempo são os da linha real do jogo; a viagem nunca bloqueia por CEFR e, sem dinheiro, o jogo oferece a volta assistida.')
iface('interface:niveis', 'Preciso desbloquear os níveis A1, A2 e B1? Tem tradução e romanização?',
  ['nivel', 'niveis', 'a1', 'a2', 'b1', 'cefr', 'bloqueio', 'desbloquear', 'romanizacao', 'romaji', 'pinyin', 'ajuda de leitura', 'traducao de nivel'],
  { kind: 'ui', selector: '#quadro', panel: 'caderno' },
  'Não precisa desbloquear nada: A1, A2 e B1 ficam livres. No A1 a tradução e a romanização aparecem sempre; no A2/B1 você toca para ver.',
  'Os três níveis (A1/A2/B1) são escolhidos livremente, sem bloqueio. No A1 a glosa traz romanização (romaji, pinyin, transliteração) e tradução; no A2/B1 a ajuda some e você toca nas palavras quando precisar.',
  'Nenhum nível, cidade ou missão bloqueia por CEFR: A1/A2/B1 são livres. O suporte de tradução e romanização é progressivo — sempre visível no A1, sob toque no A2 e como ajuda no B1 — para você ler a escrita nativa (alemão, francês, japonês, mandarim, árabe) sem travar.')
iface('interface:perguntar', 'Como pergunto por escrito ou por voz aos moradores e ao Guia?',
  ['perguntar', 'escrever', 'voz', 'microfone', 'falar com o guia', 'pergunta livre', 'digitar', 'perguntar por voz', 'falar no microfone', 'pergunta escrita'],
  { kind: 'ui', selector: '#guiaFab', panel: 'guia' },
  'Toque no botão do Guia (#guiaFab) para perguntar por escrito ou por voz. Aos moradores, use a pergunta livre na conversa.',
  'O botão flutuante #guiaFab abre a pergunta ao Guia: digite ou use o microfone. Na conversa com um morador, a entrada de pergunta livre aceita texto e voz; o morador responde só o que cabe no recorte dele.',
  'Pergunte por escrito ou por voz (microfone) tanto ao Guia (#guiaFab) quanto aos moradores (pergunta livre na conversa). O Guia responde sobre o mundo e a interface; o morador responde dentro do universo dele e encaminha o que não sabe — nunca inventa.')
iface('interface:diario', 'Onde ficam o diário de pistas e os encaminhamentos?',
  ['diario', 'pistas', 'encaminhamentos', 'caderno de pistas', 'guia fab', 'botao do guia', 'onde ficam as pistas', 'diario de viagem'],
  { kind: 'ui', selector: '#guiaFab', panel: 'diario' },
  'O botão do Guia (#guiaFab) abre o diário com as pistas e os encaminhamentos que você ganhou conversando.',
  'Em #guiaFab, aba diário, ficam as pistas, fatos e encaminhamentos: cada entrada liga a pessoa, o lugar e a cidade, para você nunca se perder.',
  'O diário (#guiaFab, aba diário) guarda pistas de viagem, fatos e encaminhamentos gerados nas conversas. Cada entrada aponta morador, lugar e cidade de destino; as pistas de viagem abrem o painel de trem, e os encaminhamentos mostram a quem perguntar em seguida.')

// ── 8. knownIntents derivados dos owners (consistência garantida) ───────────
for (const npc of Object.values(base.npcs)) {
  npc.knownIntents = base.intents
    .filter(i => i.scope !== 'interface' && i.city === npc.city && i.owners.includes(npc.id))
    .map(i => i.intentId)
}

writeFileSync(PATH, JSON.stringify(base, null, 2) + '\n')
const counts = {
  cities: Object.keys(base.cities).length,
  npcs: Object.keys(base.npcs).length,
  intents: base.intents.length,
  interface: base.intents.filter(i => i.scope === 'interface').length,
}
console.log('base gerada:', JSON.stringify(counts))
for (const c of Object.keys(base.cities)) {
  console.log(`  ${c}: npcs=${Object.values(base.npcs).filter(n => n.city === c).length} intents=${base.intents.filter(i => i.city === c).length}`)
}