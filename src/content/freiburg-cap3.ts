// Capítulo 3 do enredo de Freiburg (vault roteiro/enredo-freiburg.md): o Opa Vogt, a corrida de sábado,
// a despedida do Joris e o ritual do balcão na padaria (todo dia, de manhã e à tarde; lá dentro). Só dados (T-06).
// Palavras que voltam de outras cenas (régua de aquisição): Holz, Werkstatt, Walz, Samstag, Brezel, Wanderbuch.
import type { Dialog, Level } from '../core/types.ts'

const stempel = (npc: string, story: string) => ({ city: 'freiburg', npc, story })
const hug = stempel('Frau Hug', 'Carimbo da Bäckerei Hug: a padeira agradeceu por você ter desfeito o boato do pão.')
const vogt = stempel('Herr Vogt', 'Dedicatória do Opa Vogt, marceneiro que fez a Walz e esculpiu o Schiffle da Lena.')
const lenz = stempel('Dr. Lenz', 'Carimbo do Stadtarchiv: a forma de pão de 1317 tinha um autor.')
const brief = stempel('Joris', 'Carta do Joris para o Henri, mestre em Estrasburgo: a próxima parada da sua estrada.')

/** Novidade do dia na boca da Frau Hug (uma por dia da semana + variações rotativas por semana/período). */
const por = (nivel: Level, a1: string, a2: string, b1: string) => (nivel === 'A1' ? a1 : nivel === 'A2' ? a2 : b1)
const novidade = (nivel: Level) => [
  { who: 'hug', if: 'dia:seg', de: nivel === 'A1' ? 'Heute hat Frau Yilmaz frische Äpfel.' : 'Heute hat Frau Yilmaz ganz frische Äpfel.', pt: 'Hoje a Frau Yilmaz tem maçãs fresquinhas.' },
  { who: 'hug', if: 'dia:ter', de: nivel === 'A1' ? 'Herr Meier hat neuen Käse.' : 'Herr Meier hat einen neuen Käse aus den Bergen.', pt: 'O Herr Meier tem um queijo novo da montanha.' },
  { who: 'hug', if: 'dia:qua', de: nivel === 'A1' ? 'Mia macht ein Boot für Samstag.' : 'Die kleine Mia baut schon ihr Boot für das Rennen am Samstag.', pt: 'A pequena Mia já está fazendo o barco para a corrida de sábado.' },
  { who: 'hug', if: 'dia:qui', de: nivel === 'A1' ? 'Heute Abend ist Stammtisch.' : 'Heute Abend ist wieder Stammtisch in der Weinstube.', pt: 'Hoje à noite tem Stammtisch de novo na Weinstube.' },
  { who: 'hug', if: 'dia:sex', de: nivel === 'A1' ? 'Morgen ist das Rennen!' : 'Morgen ist das Rennen am Bächle. Die Kinder freuen sich schon.', pt: 'Amanhã é a corrida no Bächle. As crianças já estão animadas.' },
  { who: 'hug', if: 'dia:sab', de: nivel === 'A1' ? 'Heute ist das Rennen!' : 'Heute ist das Rennen! Gehen Sie zum Bächle, schnell!', pt: 'Hoje é a corrida! Vá ao Bächle, rápido!' },
  { who: 'hug', if: 'dia:dom', de: nivel === 'A1' ? 'Sonntag. Heute ist alles ruhig.' : 'Heute ist Sonntag, da ist kein Markt. Ganz ruhig hier.', pt: 'Hoje é domingo, não tem feira. Bem calmo aqui.' },
  // Variações rotativas por semana/período (reencontro de vocabulário na voz da Frau Hug; nada dispara em seg/manhã/par com Tüte ou Brot).
  { who: 'hug', if: ['dia:seg', 'semana:impar', 'periodo:manha'], de: por(nivel, 'Am Montag mache ich früh auf!', 'Am Montag muss ich die Bäckerei schon um sechs aufmachen.', 'Am Montag früh mache ich die Bäckerei immer sehr früh auf, für die ersten Gäste.'), pt: 'Às segundas abro a padaria bem cedo!' },
  { who: 'hug', if: ['dia:seg', 'periodo:tarde'], de: por(nivel, 'Später trinke ich Tee mit Kuchen im Café.', 'Später hole ich mir gern Tee und Kuchen bei Selin im Café.', 'Am Montag am Nachmittag mache ich eine Pause mit gutem Tee und Kuchen aus dem Café.'), pt: 'À tarde gosto de tomar chá com bolo do café.' },
  { who: 'hug', if: ['dia:ter', 'semana:par'], de: por(nivel, 'Auf dem Markt gibt es heute Birnen!', 'Schauen Sie mal auf dem Markt vorbei: heute gibt es frische Birnen.', 'Auf dem Markt hat Frau Yilmaz heute Birnen, die schon von weitem gut riechen.'), pt: 'Na feira hoje tem peras!' },
  { who: 'hug', if: ['dia:ter', 'semana:impar'], de: por(nivel, 'Frau Yilmaz hat guten Saft aus Äpfeln!', 'Frau Yilmaz hat heute frischen Saft aus eigenen Äpfeln dabei.', 'Heute Morgen hat Frau Yilmaz sogar eine Flasche frischen Saft aus ihren Äpfeln mitgebracht.'), pt: 'A Frau Yilmaz trouxe suco fresco das maçãs dela!' },
  { who: 'hug', if: ['dia:qua', 'semana:par'], de: por(nivel, 'Opa Vogt hilft Mia beim Bauen.', 'Opa Vogt und Mia bauen heute wieder an ihrem kleinen Holzboot.', 'Opa Vogt hilft den Kindern am Mittwoch gern beim Bauen kleiner Boote.'), pt: nivel === 'B1' ? 'O vovô Vogt gosta de ajudar as crianças a construir barquinhos às quartas.' : 'O vovô Vogt ajuda a Mia a construir o barquinho.' },
  ...(nivel === 'A1'
    ? [{ who: 'hug', if: ['dia:qua', 'semana:impar'] as const, de: 'Der Zimmermann arbeitet gern in der Werkstatt.', pt: 'O carpinteiro gosta de trabalhar na oficina.' }]
    : [{ who: 'hug', if: ['dia:qua', 'semana:impar'] as const, ...(nivel === 'A2' ? { de: 'Früher musste Nico Brezeln liefern, heute hat er Kaffee.', pt: 'Antes o Nico tinha que entregar pretzels, hoje ele tem café.' } : { de: 'Heute muss niemand mehr meine Ware liefern, alle kommen gern selbst vorbei.', pt: 'Hoje ninguém precisa entregar, todo mundo gosta de passar aqui.' }) }]),
  { who: 'hug', if: ['dia:qui', 'semana:par'], de: por(nivel, 'In der Weinstube war die Antwort: ein Kamm!', 'In der Weinstube lachen alle noch über das Rätsel mit dem Kamm.', 'In der Weinstube erzählen sich die Gäste immer noch lachend die Geschichte vom Kamm.'), pt: 'Na Weinstube todos ainda riem da história do pente.' },
  { who: 'hug', if: ['dia:qui', 'semana:impar'], de: por(nivel, 'Heute geht meine Uhr etwas langsamer.', 'Heute Morgen läuft die alte Uhr über der Tür irgendwie langsamer.', 'Manchmal denke ich, am Donnerstag geht meine alte Uhr an der Wand etwas langsamer.'), pt: 'Hoje meu relógio antigo parece andar um pouco mais devagar.' },
  { who: 'hug', if: ['dia:sex', 'semana:par'], de: por(nivel, 'Der Doktor mag die roten Äpfel sehr.', 'Doktor Lenz war schon da und findet die roten Äpfel am Markt toll.', 'Herr Doktor Lenz war eben schon hier und hat die roten Äpfel vom Markt gern gekauft.'), pt: 'O doutor Lenz já passou e gostou das maçãs vermelhas da feira.' },
  { who: 'hug', if: ['dia:sex', 'semana:impar'], de: por(nivel, 'Selin braucht heute viel Milch.', 'Selin braucht am Freitag besonders viel Milch für ihr kleines Café.', 'Am Freitag trägt Selin immer zwei extra Flaschen Milch in ihr kleines Café.'), pt: 'Às sextas a Selin precisa de bastante leite no café dela.' },
  { who: 'hug', if: ['dia:sab', 'semana:par'], de: por(nivel, 'Am Samstag arbeiten alle früh am Markt!', 'Am Samstag arbeiten die Leute auf dem Markt schon vor sieben.', 'Am Samstag stehen alle hier am Platz schon vor sieben an ihren Ständen und arbeiten.'), pt: 'Aos sábados todo mundo trabalha cedo aqui na praça!' },
  ...(nivel === 'B1'
    ? [{ who: 'hug', if: ['dia:sab', 'semana:impar'] as const, de: 'Am Samstag backe ich immer eine extra Runde Laugenstangen für den Markt.', pt: 'No sábado eu sempre asso uma fornada extra de Laugenstangen para a feira.' }]
    : [{ who: 'hug', if: ['dia:sab', 'semana:impar'] as const, de: nivel === 'A1' ? 'Vor dem Markt putzen alle den Boden.' : 'Am Samstag früh putzen alle Leute erst einmal vor ihrem Stand.', pt: 'No sábado cedo todo mundo limpa diante da banca.' }]),
  { who: 'hug', if: ['dia:dom', 'semana:par'], de: por(nivel, 'Sonntag: Platz frei, abends Weinstube!', 'Am Sonntag ist der ganze Platz leer, nur die Weinstube öffnet später.', 'Am Sonntag gehört der große Platz den Besuchern, und abends öffnet die Weinstube.'), pt: 'No domingo a praça fica livre, e à noite abre a Weinstube.' },
  { who: 'hug', if: ['dia:dom', 'semana:impar'], de: por(nivel, 'Im Winter schneit es sogar hier!', 'Im Winter schneit es manchmal sogar hier auf dem Platz.', 'Im kalten Winter schneit es manchmal sogar bis hier auf den Münsterplatz herunter.'), pt: 'No inverno frio às vezes neva até aqui na praça.' },
]

const ritual = (nivel: Level): Dialog[string] => ({
  curriculo: ['de.can.fazer-compras-de-alimentos', 'de.can.falar-da-rotina-diaria', 'de.can.puxar-conversa-curta', 'de.gram.moegen-e-moechten'],
  lines: [
    { who: 'hug', de: 'Guten Morgen!', pt: 'Bom dia!', if: 'periodo:manha' },
    { who: 'hug', de: 'Guten Tag!', pt: 'Boa tarde!', if: 'periodo:tarde' },
    { who: 'hug', de: 'Schön, dich zu sehen!', pt: 'Que bom te ver!', if: 'hug:du' },
    { who: 'hug', de: 'Wie immer?', pt: 'O de sempre?', if: 'hug:stammkunde' },
    { who: 'hug', de: nivel === 'A1' ? 'Was möchten Sie?' : 'Was darf es heute sein?', pt: 'O que vai ser hoje?', if: '!hug:stammkunde' },
    // Boas-vindas de quem sumiu (dias reais, nunca cobrança) e o cartão de carimbos (começa com 2 de 10).
    { who: 'hug', if: 'ausente:3', de: nivel === 'A1' ? 'Da sind Sie ja! Schön!' : 'Da sind Sie ja wieder! Wie schön, Sie zu sehen.', pt: 'Aí está você de novo! Que bom te ver.' },
    { who: 'hug', if: ['ausente:3', 'stammtisch:dabei'], de: nivel === 'A1' ? 'Am Donnerstag haben alle gefragt.' : 'Am Donnerstag haben alle nach Ihnen gefragt.', pt: 'Na quinta todos perguntaram por você.' },
    { who: 'hug', if: ['hug:stammkunde', '!n:hug:dia@:1'], de: nivel === 'A1' ? 'Ihre Karte! Zwei Stempel sind schon drauf.' : 'Hier ist Ihre Stempelkarte. Zwei Stempel sind schon drauf!', pt: 'Aqui está seu cartão de carimbos. Já vem com dois!' },
    { who: 'hug', if: ['n:hug:dia@:1', '!n:hug:dia@:8'], de: nivel === 'A1' ? 'Noch ein Stempel für Sie!' : 'Und noch ein Stempel auf Ihre Karte!', pt: 'E mais um carimbo no seu cartão!' },
    // Palavras que o jogador já encontrou e ainda não lembrou sozinho voltam aqui (flags `rev:`, skill jogo-vocabulario).
    { who: 'hug', if: 'rev:tüte', de: nivel === 'A1' ? 'Heute mit Tüte?' : 'Möchten Sie heute eine Tüte dazu?', pt: 'Hoje com saquinho?' },
    { who: 'hug', if: 'rev:kiste', de: nivel === 'A1' ? 'Nico hat jetzt eine Kiste am Fahrrad.' : 'Der Nico hat jetzt eine Kiste aus Holz am Fahrrad.', pt: 'O Nico agora tem uma caixa de madeira na bicicleta.' },
    { who: 'hug', if: 'rev:fahrrad', de: nivel === 'A1' ? 'Nico war mit dem Fahrrad hier.' : 'Der Nico war heute schon mit dem Fahrrad hier.', pt: 'O Nico já passou aqui de bicicleta hoje.' },
    { who: 'hug', if: 'rev:kuchen', de: nivel === 'A1' ? 'Kuchen? Den hat Selin im Café.' : 'Kuchen backe ich nicht, den gibt es bei Selin im Café.', pt: 'Bolo eu não faço, tem no café da Selin.' },
    { who: 'hug', if: 'rev:brot', de: nivel === 'A1' ? 'Das Brot ist noch warm!' : 'Das Brot ist heute noch ganz warm.', pt: 'O pão ainda está quentinho!' },
    ...novidade(nivel),
    // Elogio quando o elo do alemão sobe (só por evidência; vault specs/elos-e-conquistas.md).
    { who: 'hug', if: ['elo:de:bronze', '!elo:de:prata'], de: nivel === 'A1' ? 'Ihr Deutsch wird besser!' : 'Ihr Deutsch wird jeden Tag besser!', pt: 'Seu alemão está melhorando a cada dia!' },
    { who: 'hug', if: ['elo:de:prata', '!elo:de:ouro'], de: nivel === 'A1' ? 'Sie sprechen schon gut!' : 'Sie sprechen schon richtig gut Deutsch!', pt: 'Você já fala alemão muito bem!' },
    { who: 'hug', if: 'elo:de:ouro', de: nivel === 'A1' ? 'Sie sprechen wie hier!' : 'Man könnte meinen, Sie sind von hier!', pt: 'Até parece que você é daqui!' },
    // O que a padeira ouviu dos outros fios (memória que atravessa a cidade).
    { who: 'hug', if: 'lena:verdade', de: nivel === 'A1' ? 'Lena hat sich bei Jonas entschuldigt.' : 'Lena hat sich bei Jonas entschuldigt. Danke noch mal!', pt: 'A Lena pediu desculpas ao Jonas. Obrigada de novo!' },
    { who: 'hug', if: 'vogt:conheceu', de: nivel === 'A1' ? 'Herr Vogt hat meine alte Form gemacht.' : 'Sie kennen Herrn Vogt? Er hat meine alte Form für Brot gemacht.', pt: 'Você conhece o Herr Vogt? Ele fez minha forma de pão antiga.' },
    { who: 'hug', if: 'joris:abschied', de: nivel === 'A1' ? 'Joris ist jetzt in Straßburg.' : 'Der Zimmermann ist jetzt in Straßburg, sagt Frau Sommer.', pt: 'O carpinteiro agora está em Estrasburgo, diz a Frau Sommer.' },
  ],
  choices: [
    { de: nivel === 'B1' ? 'Hätten Sie ein Stück Käse für mich?' : 'Einen Käse, bitte.', pt: 'Um queijo, por favor.', ok: false,
      reply: [{ who: 'hug', de: nivel === 'A1' ? 'Käse? Den hat Herr Meier!' : 'Käse gibt es bei Herrn Meier, auf dem Markt.', pt: 'Queijo é com o Herr Meier, na feira.' }] },
    { de: 'Eine Brezel, bitte.', pt: 'Um pretzel, por favor.', ok: true, cost: 110, producoes: ['Wie immer, bitte.', 'Ich hätte gern eine Brezel.', 'Eine Brezel, bitte.'],
      set: ['hug:stammkunde'], effect: 'fechar', reward: { item: 'brezel' },
      reply: [{ who: 'hug', de: nivel === 'A1' ? 'Bitte schön! Bis morgen!' : 'Bitte schön! Bis morgen, dann wieder wie immer?', pt: 'Aqui está! Até amanhã!' }] },
    { de: 'Einen Nusszopf, bitte.', pt: 'Uma trança de nozes, por favor.', ok: true, cost: 220, producoes: ['Ich nehme einen Nusszopf.', 'Heute einen Nusszopf, bitte.'],
      set: ['hug:stammkunde'], effect: 'fechar', reward: { item: 'nusszopf' },
      reply: [{ who: 'hug', de: nivel === 'A1' ? 'Oh, heute ein Nusszopf! Bitte!' : 'Oh, heute einmal etwas Süßes! Bitte schön.', pt: 'Ah, hoje algo doce! Aqui está.' }] },
    { de: 'Ja, eine Tüte, bitte.', pt: 'Sim, um saquinho, por favor.', if: 'rev:tüte', ok: true, info: true, producoes: ['Mit Tüte, bitte.', 'Ich brauche eine Tüte.'],
      reply: [{ who: 'hug', de: 'Gern! Hier ist die Tüte.', pt: 'Claro! Aqui está o saquinho.' }] },
    // Cena curta sem tradução (`hug_ohne`): só aparece no dia em que a Tüte não acabou de ser dita aqui.
    { de: 'Heute ohne Hilfe!', pt: 'Hoje sem ajuda!', if: '!rev:tüte', ok: true, next: 'hug_ohne', producoes: ['Ohne Hilfe, bitte.', 'Heute ohne Hilfe, bitte.'] },
    { de: 'Heute nichts, danke.', pt: 'Hoje nada, obrigado.', ok: true, producoes: ['Nur schauen, danke.'], effect: 'fechar',
      reply: [{ who: 'hug', de: 'Kein Problem. Bis morgen!', pt: 'Sem problema. Até amanhã!' }] },
  ],
})

// Cena curta sem tradução no balcão (o jogador pede para entrar): a Frau Hug pergunta sem dizer a palavra e as
// respostas na tela têm lacuna. Digitar ou falar a frase inteira é o que conta para o elo, também no A1
// (`semGlosa`); tocar na resposta com lacuna ou dizer que esqueceu fecha a compra do mesmo jeito, sem contar.
const semAjuda = (nivel: Level): Dialog[string] => ({
  curriculo: ['de.can.fazer-compras-de-alimentos', 'de.can.comprar-e-escolher-itens', 'de.can.falar-de-aprendizagem-e-duvidas'],
  semGlosa: true,
  lines: [
    { who: 'hug', de: nivel === 'A1' ? 'Gut, ohne Hilfe!' : 'Sehr gut, heute ohne Hilfe!', pt: 'Muito bem, hoje sem ajuda!' },
    { who: 'hug', de: nivel === 'A1' ? 'Was brauchen Sie für die Brezel?' : 'Die Brezel ist noch warm. Was brauchen Sie dafür?', pt: 'O pretzel ainda está quente. Do que você precisa para levar?' },
  ],
  choices: [
    { de: 'Ein Boot, bitte.', pt: 'Um barco, por favor.', ok: false,
      reply: [{ who: 'hug', de: nivel === 'A1' ? 'Ein Boot? Nein! Für die Brezel!' : 'Ein Boot? Nein, nein! Etwas für die Brezel.', pt: 'Um barco? Não! Algo para o pretzel.' }] },
    { de: 'Eine …, bitte.', pt: 'Um(a) …, por favor.', ok: true, cost: 110,
      producoes: ['Eine Tüte, bitte.', 'Eine Tüte.', 'Ich brauche eine Tüte.', 'Ich möchte eine Tüte.', 'Ich hätte gern eine Tüte.', 'In einer Tüte, bitte.'],
      set: ['hug:stammkunde', 'hug:ohne'], effect: 'fechar', reward: { item: 'brezel' },
      reply: [{ who: 'hug', de: nivel === 'A1' ? 'Richtig, eine Tüte! Bis morgen!' : 'Richtig, eine Tüte! Bitte schön, bis morgen!', pt: 'Isso, um saquinho! Até amanhã!' }] },
    { de: 'Ich weiß es nicht mehr.', pt: 'Não lembro mais.', ok: true, cost: 110, set: ['hug:stammkunde'], effect: 'fechar', reward: { item: 'brezel' },
      reply: [{ who: 'hug', de: nivel === 'A1' ? 'Kein Problem: eine Tüte! Bis morgen!' : 'Kein Problem: Sie brauchen eine Tüte. Bis morgen!', pt: 'Sem problema: um saquinho! Até amanhã!' }] },
  ],
})

const A1: Dialog = {
  hug_lena: {
    curriculo: ['de.can.marcar-compromisso-e-desculpar-se', 'de.gram.praeteritum-haben-e-sein'],
    lines: [{ who: 'hug', de: 'Hallo! Suchen Sie Lena? Sie ist nicht da.', pt: 'Olá! Procura a Lena? Ela não está.' }],
    choices: [
      { de: 'Lena hat ein Brot?', pt: 'A Lena tem um pão?', ok: false, reply: [{ who: 'hug', de: 'Brot? Nein. Was ist mit Lena?', pt: 'Pão? Não. O que houve com a Lena?' }] },
      { de: 'Jonas war es nicht. Es war der Schieber.', pt: 'Não foi o Jonas. Foi a comporta.', ok: true, producoes: ['Herr Hoffmann hat den Schieber aufgemacht.', 'Es war nicht Jonas.', 'Lena kann sich entschuldigen.'],
        set: ['lena:verdade'], effect: 'fechar', reward: { xp: 15 }, rewardOnce: 'lena:verdade:xp',
        reply: [
          { who: 'hug', de: 'Ach so! Der arme Jonas.', pt: 'Ah, então é isso! Coitado do Jonas.' },
          { who: 'hug', de: 'Ich sage es Lena. Danke!', pt: 'Vou contar à Lena. Obrigada!' },
        ] },
    ],
  },
  hug_c2: {
    curriculo: ['de.can.contar-o-que-fez-no-passado', 'de.gram.perfekt-regulares-e-ieren', 'de.can.entender-e-dizer-horas', 'de.gram.acusativo-basico'],
    lines: [
      { who: 'hug', de: 'Herr Hoffmann hat alles erzählt.', pt: 'O Herr Hoffmann contou tudo.' },
      { who: 'hug', de: 'Meine Brezeln sind richtig! Danke!', pt: 'Meus pretzels estão certos! Obrigada!' },
    ],
    choices: [
      { de: 'Ihre Brezeln sind kleiner.', pt: 'Seus pretzels estão menores.', ok: false, reply: [{ who: 'hug', de: 'Nein! Der Doktor hat gemessen. Sie sind richtig.', pt: 'Não! O doutor mediu. Estão certos.' }] },
      { de: 'Gern! Einen Stempel, bitte?', pt: 'De nada! Um carimbo, por favor?', ok: true, producoes: ['Gern geschehen!', 'Stempeln Sie mein Wanderbuch?', 'Gern! Sie sind die Oma von Lena.'],
        set: ['hug:stempel'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-hug', provenance: hug, friend: 'Frau Hug' }, rewardOnce: 'hug:stempel:item',
        reply: [{ who: 'hug', de: 'Natürlich! Und eine Brezel dazu.', pt: 'Claro! E um pretzel de brinde.' }] },
    ],
  },
  hug_dia: ritual('A1'),
  hug_ohne: semAjuda('A1'),
  vogt_oi: {
    curriculo: ['de.can.apresentar-se', 'de.can.falar-da-familia', 'de.can.falar-de-preferencias-alimentares', 'de.can.perguntar-sobre-trabalho-e-estudos'],
    lines: [
      { who: 'vogt', de: 'Guten Abend. Ich bin Herr Vogt.', pt: 'Boa noite. Sou o Herr Vogt.' },
      { who: 'vogt', de: 'Lena ist meine Enkelin.', pt: 'A Lena é minha neta.' },
      { who: 'vogt', de: 'Ich liebe Bergkäse vom Markt!', pt: 'Adoro o queijo da montanha da feira!' },
    ],
    choices: [
      { de: 'Sind Sie der Bäcker?', pt: 'O senhor é o padeiro?', ok: false, reply: [{ who: 'vogt', de: 'Nein, ich mache Sachen aus Holz.', pt: 'Não, eu faço coisas de madeira.' },
        { who: 'vogt', de: 'Brot macht Frau Hug.', pt: 'Pão é a Frau Hug.' }] },
      { de: 'Haben Sie das Boot gemacht?', pt: 'O senhor fez o barco?', ok: true, info: true, reply: [{ who: 'vogt', de: 'Ja, das Schiffle! Aus Holz, in der Werkstatt.', pt: 'Sim, o Schiffle! De madeira, na oficina.' }] },
      { de: 'Waren Sie auf der Walz?', pt: 'O senhor fez a Walz?', ok: true, info: true, reply: [{ who: 'vogt', de: 'Ja! Mit dem Opa von Herrn Meier. Bis Wien!', pt: 'Sim! Com o avô do Herr Meier. Até Viena!' }] },
      { de: 'Können Sie Mia helfen?', pt: 'O senhor pode ajudar a Mia?', if: 'rennen:zusage', ok: true, producoes: ['Mia braucht Hilfe für das Rennen.', 'Haben Sie einen Trick für Mia?'],
        set: ['vogt:hilft', 'vogt:conheceu'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-vogt', provenance: vogt, friend: 'Herr Vogt' }, rewardOnce: 'vogt:stempel',
        reply: [{ who: 'vogt', de: 'Für das Rennen? Gern! Ich habe einen Trick.', pt: 'Para a corrida? Com prazer! Tenho um truque.' }] },
      { de: 'Schön, Sie kennenzulernen!', pt: 'Prazer em conhecê-lo!', ok: true, producoes: ['Freut mich, Herr Vogt!', 'Hallo, Herr Vogt! Ich kenne Ihre Enkelin Lena.'],
        set: ['vogt:conheceu'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-vogt', provenance: vogt, friend: 'Herr Vogt' }, rewardOnce: 'vogt:stempel',
        reply: [{ who: 'vogt', de: 'Geben Sie mir Ihr Wanderbuch. So!', pt: 'Me dê seu caderno. Pronto!' }] },
    ],
  },
  lenz_c2: {
    curriculo: ['de.can.contar-o-que-fez-no-passado', 'de.gram.praeteritum-haben-e-sein'],
    lines: [
      { who: 'lenz', de: 'Ich war im Archiv. Ich habe etwas gefunden!', pt: 'Fui ao arquivo. Achei uma coisa!' },
      { who: 'lenz', de: 'Eine alte Form für Brot. Mit 1317!', pt: 'Uma forma antiga de pão. Com 1317!' },
    ],
    choices: [
      { de: 'Ist das eine Uhr?', pt: 'Isso é um relógio?', ok: false, reply: [{ who: 'lenz', de: 'Nein, eine Form aus Holz.', pt: 'Não, uma forma de madeira.' },
        { who: 'lenz', de: 'Herr Vogt hat sie gemacht.', pt: 'O Herr Vogt a fez.' }] },
      { de: 'Wer hat die Form gemacht?', pt: 'Quem fez a forma?', ok: true, producoes: ['Wer hat das gemacht?', 'Sie waren im Archiv? Wer hat die Form gemacht?'],
        set: ['segredo:vogt', 'lenz:stempel'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-lenz', provenance: lenz }, rewardOnce: 'lenz:stempel:item',
        reply: [
          { who: 'lenz', de: 'Herr Vogt! Für die Oma von Frau Hug.', pt: 'O Herr Vogt! Para a avó da Frau Hug.' },
          { who: 'lenz', de: 'Er sitzt oft in der Weinstube.', pt: 'Ele costuma sentar na Weinstube.' },
        ] },
    ],
  },
  mia_c3: {
    curriculo: ['de.can.falar-da-familia', 'de.gram.acusativo-basico'],
    lines: [
      { who: 'mia', de: 'Du bist da! Gleich beginnt das Rennen!', pt: 'Você veio! A corrida já vai começar!' },
      { who: 'mia', de: 'Opa Vogt hat mir einen Trick gezeigt!', pt: 'O vovô Vogt me ensinou um truque!', if: 'vogt:hilft' },
      { who: 'mia', de: 'Du hast ein eigenes Boot! Super!', pt: 'Você tem um barco seu! Demais!', if: 'boot:fertig' },
    ],
    choices: [
      { de: 'Wo ist das Rennen?', pt: 'Onde é a corrida?', ok: false, reply: [{ who: 'mia', de: 'Hier, im Bächle! Schau!', pt: 'Aqui, no Bächle! Olha!' }] },
      { de: 'Los, Freitag, los!', pt: 'Vai, Sexta-feira, vai!', ok: true, producoes: ['Viel Glück, Mia!', 'Du schaffst das!', 'Du kannst gewinnen, Mia!', 'Der Trick hilft dir, Mia!', 'Mit dem Trick kannst du gewinnen!'],
        set: ['rennen:mia'], effect: 'fechar', reward: { xp: 25, friend: 'Mia' }, rewardOnce: 'rennen:mia:xp',
        reply: [
          { who: 'mia', de: 'Erster Platz! Der Trick hat funktioniert!', pt: 'Primeiro lugar! O truque funcionou!', if: 'vogt:hilft' },
          { who: 'mia', de: 'Zweiter Platz! Nächstes Mal gewinnen wir!', pt: 'Segundo lugar! Na próxima a gente ganha!', if: '!vogt:hilft' },
          { who: 'mia', de: 'Danke, dass du gekommen bist!', pt: 'Obrigada por ter vindo!' },
        ] },
    ],
  },
  joris_c3: {
    curriculo: ['de.can.falar-de-viagem-e-destinos', 'de.can.despedir-se', 'de.can.contar-um-evento'],
    lines: [
      { who: 'joris', de: 'Das Rennen war toll! Jetzt gehe ich weiter.', pt: 'A corrida foi ótima! Agora sigo viagem.' },
      { who: 'joris', de: 'Ich gehe nach Straßburg.', pt: 'Vou para Estrasburgo.' },
    ],
    choices: [
      { de: 'Bleibst du in Freiburg?', pt: 'Você fica em Freiburg?', ok: false, reply: [{ who: 'joris', de: 'Nein, die Walz geht weiter. Immer weiter!', pt: 'Não, a Walz continua. Sempre em frente!' }] },
      { de: 'Was ist das für ein Brief?', pt: 'Que carta é essa?', ok: true, info: true, reply: [{ who: 'joris', de: 'Für Henri, einen Meister in Straßburg. Für dich!', pt: 'Para o Henri, um mestre em Estrasburgo. Para você!' }] },
      { de: 'Gute Reise, Joris!', pt: 'Boa viagem, Joris!', ok: true, producoes: ['Bis bald in Straßburg!', 'Danke für alles!'],
        set: ['joris:abschied', 'pista:strassburg'], effect: 'fechar', reward: { item: 'brief-joris', provenance: brief, xp: 10 }, rewardOnce: 'joris:brief',
        reply: [{ who: 'joris', de: 'Danke! Nimm den Brief. Bis bald!', pt: 'Obrigado! Leve a carta. Até logo!' }] },
    ],
  },
}

const A2: Dialog = {
  hug_lena: {
    curriculo: ['de.can.pedir-favor-e-resolver-mal-entendido', 'de.gram.verbos-reflexivos'],
    lines: [{ who: 'hug', de: 'Hallo! Suchen Sie Lena? Sie ist heute an der Uni.', pt: 'Olá! Procura a Lena? Hoje ela está na universidade.' }],
    choices: [
      { de: 'Hat Lena ein Brot gekauft?', pt: 'A Lena comprou um pão?', ok: false, reply: [{ who: 'hug', de: 'Ein Brot? Nein. Was ist denn mit Lena?', pt: 'Um pão? Não. O que houve com a Lena?' }] },
      { de: 'Jonas war es nicht. Herr Hoffmann hat den Schieber aufgemacht.', pt: 'Não foi o Jonas. O Herr Hoffmann abriu a comporta.', ok: true,
        producoes: ['Es war nicht Jonas, es war der Schieber.', 'Lena hat sich geirrt.', 'Lena kann sich bei Jonas entschuldigen.'],
        set: ['lena:verdade'], effect: 'fechar', reward: { xp: 15 }, rewardOnce: 'lena:verdade:xp',
        reply: [
          { who: 'hug', de: 'Ach so! Dann hat Lena den armen Jonas falsch beschuldigt.', pt: 'Ah, então é isso! A Lena acusou o pobre Jonas à toa.' },
          { who: 'hug', de: 'Ich sage es ihr heute Abend. Danke!', pt: 'Conto a ela hoje à noite. Obrigada!' },
        ] },
    ],
  },
  hug_c2: {
    lines: [
      { who: 'hug', de: 'Herr Hoffmann hat mir alles erzählt.', pt: 'O Herr Hoffmann me contou tudo.' },
      { who: 'hug', de: 'Meine Brezeln sind richtig! Danke, dass Sie mir geholfen haben.', pt: 'Meus pretzels estão certos! Obrigada por ter me ajudado.' },
    ],
    choices: [
      { de: 'Aber Ihre Brezeln sind doch kleiner.', pt: 'Mas seus pretzels estão menores.', ok: false, reply: [{ who: 'hug', de: 'Nein, der Doktor hat sie gemessen. Sie sind genau richtig.', pt: 'Não, o doutor mediu. Estão exatamente certos.' }] },
      { de: 'Gern geschehen! Stempeln Sie mein Wanderbuch?', pt: 'De nada! A senhora carimba meu caderno?', ok: true, producoes: ['Gern geschehen!', 'Bekomme ich einen Stempel?', 'Gern! Sie sind die Oma von Lena.'],
        set: ['hug:stempel'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-hug', provenance: hug, friend: 'Frau Hug' }, rewardOnce: 'hug:stempel:item',
        reply: [{ who: 'hug', de: 'Natürlich! Und heute gibt es eine Brezel dazu.', pt: 'Claro! E hoje vai um pretzel de brinde.' }] },
    ],
  },
  hug_dia: ritual('A2'),
  hug_ohne: semAjuda('A2'),
  vogt_oi: {
    lines: [
      { who: 'vogt', de: 'Guten Abend. Ich bin Herr Vogt, der Opa von Lena.', pt: 'Boa noite. Sou o Herr Vogt, avô da Lena.' },
      { who: 'vogt', de: 'Sie sind der Gast mit dem Wanderbuch, oder?', pt: 'Você é o visitante com o caderno de viagem, não é?' },
      { who: 'vogt', de: 'Bergkäse vom Markt, den liebe ich!', pt: 'Queijo da montanha da feira, eu adoro!' },
    ],
    choices: [
      { de: 'Backen Sie auch Brot?', pt: 'O senhor também faz pão?', ok: false, reply: [{ who: 'vogt', de: 'Nein, ich bin Schreiner. Ich mache Sachen aus Holz.', pt: 'Não, sou marceneiro. Faço coisas de madeira.' }] },
      { de: 'Haben Sie das Boot von Lena gemacht?', pt: 'O senhor fez o barco da Lena?', ok: true, info: true, reply: [{ who: 'vogt', de: 'Ja, das Schiffle! Aus Holz, in der alten Werkstatt.', pt: 'Sim, o Schiffle! De madeira, na oficina antiga.' }] },
      { de: 'Waren Sie wirklich auf der Walz?', pt: 'O senhor fez mesmo a Walz?', ok: true, info: true, reply: [{ who: 'vogt', de: 'Ja! Mit dem Opa von Herrn Meier, bis nach Wien.', pt: 'Sim! Com o avô do Herr Meier, até Viena.' }] },
      { de: 'Können Sie Mia für das Rennen helfen?', pt: 'O senhor pode ajudar a Mia na corrida?', if: 'rennen:zusage', ok: true, producoes: ['Mia braucht Hilfe für das Rennen.', 'Haben Sie einen Trick für Mia?'],
        set: ['vogt:hilft', 'vogt:conheceu'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-vogt', provenance: vogt, friend: 'Herr Vogt' }, rewardOnce: 'vogt:stempel',
        reply: [{ who: 'vogt', de: 'Aber gern! Ich zeige ihr einen alten Trick.', pt: 'Com todo prazer! Vou mostrar um truque antigo a ela.' }] },
      { de: 'Schön, Sie kennenzulernen!', pt: 'Prazer em conhecê-lo!', ok: true, producoes: ['Freut mich, Herr Vogt!', 'Freut mich! Ich kenne Ihre Enkelin Lena.'],
        set: ['vogt:conheceu'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-vogt', provenance: vogt, friend: 'Herr Vogt' }, rewardOnce: 'vogt:stempel',
        reply: [{ who: 'vogt', de: 'Geben Sie mir Ihr Wanderbuch. Ich schreibe Ihnen etwas.', pt: 'Me dê seu caderno. Vou escrever algo para você.' }] },
    ],
  },
  lenz_c2: {
    curriculo: ['de.can.falar-de-cultura-e-historia', 'de.can.fazer-pedido-cortes'],
    lines: [
      { who: 'lenz', de: 'Ich war im Archiv und habe etwas gefunden!', pt: 'Fui ao arquivo e achei uma coisa!' },
      { who: 'lenz', de: 'Eine alte Form für Brot, mit der Zahl 1317.', pt: 'Uma forma antiga de pão, com o número 1317.' },
    ],
    choices: [
      { de: 'Ist das eine alte Uhr?', pt: 'Isso é um relógio antigo?', ok: false, reply: [{ who: 'lenz', de: 'Nein, eine Form aus Holz. Damit macht man Brot.', pt: 'Não, uma forma de madeira. Com ela se faz pão.' }] },
      { de: 'Wer hat die Form gemacht?', pt: 'Quem fez a forma?', ok: true, producoes: ['Wissen Sie, wer das gemacht hat?', 'Sie waren im Archiv? Wer hat die Form gemacht?'],
        set: ['segredo:vogt', 'lenz:stempel'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-lenz', provenance: lenz }, rewardOnce: 'lenz:stempel:item',
        reply: [
          { who: 'lenz', de: 'Herr Vogt hat sie gemacht, für die Oma von Frau Hug.', pt: 'O Herr Vogt a fez, para a avó da Frau Hug.' },
          { who: 'lenz', de: 'Er sitzt oft in der Weinstube. Fragen Sie ihn!', pt: 'Ele costuma sentar na Weinstube. Pergunte a ele!' },
        ] },
    ],
  },
  mia_c3: {
    curriculo: ['de.can.falar-de-esporte-e-competicoes', 'de.gram.verbos-dativo-e-acusativo'],
    lines: [
      { who: 'mia', de: 'Du bist wirklich gekommen! Gleich beginnt das Rennen!', pt: 'Você veio mesmo! A corrida já vai começar!' },
      { who: 'mia', de: 'Opa Vogt hat mir einen Trick für die Kurve gezeigt!', pt: 'O vovô Vogt me mostrou um truque para a curva!', if: 'vogt:hilft' },
    ],
    choices: [
      { de: 'Wo ist denn das Rennen?', pt: 'Onde é a corrida?', ok: false, reply: [{ who: 'mia', de: 'Hier im Bächle! Schau, alle Boote sind schon da!', pt: 'Aqui no Bächle! Olha, todos os barcos já estão aí!' }] },
      { de: 'Los, Freitag, los!', pt: 'Vai, Sexta-feira, vai!', ok: true, producoes: ['Viel Glück, Mia!', 'Du schaffst das!', 'Du kannst gewinnen, Mia!', 'Der Trick hilft dir, Mia!', 'Mit dem Trick kannst du gewinnen!'],
        set: ['rennen:mia'], effect: 'fechar', reward: { xp: 25, friend: 'Mia' }, rewardOnce: 'rennen:mia:xp',
        reply: [
          { who: 'mia', de: 'Erster Platz! Der Trick von Opa Vogt hat funktioniert!', pt: 'Primeiro lugar! O truque do vovô Vogt funcionou!', if: 'vogt:hilft' },
          { who: 'mia', de: 'Zweiter Platz! Nächstes Mal gewinnen wir!', pt: 'Segundo lugar! Na próxima a gente ganha!', if: '!vogt:hilft' },
          { who: 'mia', de: 'Danke, dass du gekommen bist!', pt: 'Obrigada por ter vindo!' },
        ] },
    ],
  },
  joris_c3: {
    curriculo: ['de.gram.was-fuer-ein'],
    lines: [
      { who: 'joris', de: 'Das Rennen war toll! Aber jetzt muss ich weiter.', pt: 'A corrida foi ótima! Mas agora tenho que seguir.' },
      { who: 'joris', de: 'Ich gehe nach Straßburg. Die Walz geht weiter.', pt: 'Vou para Estrasburgo. A Walz continua.' },
    ],
    choices: [
      { de: 'Bleibst du nicht in Freiburg?', pt: 'Você não fica em Freiburg?', ok: false, reply: [{ who: 'joris', de: 'Nein, auf der Walz darf man nicht lange bleiben.', pt: 'Não, na Walz não se pode ficar muito tempo.' }] },
      { de: 'Was ist das für ein Brief?', pt: 'Que carta é essa?', ok: true, info: true, reply: [{ who: 'joris', de: 'Ein Brief für Henri, einen Meister in Straßburg. Der ist für dich!', pt: 'Uma carta para o Henri, um mestre em Estrasburgo. É para você!' }] },
      { de: 'Gute Reise, Joris! Bis bald!', pt: 'Boa viagem, Joris! Até logo!', ok: true, producoes: ['Bis bald in Straßburg!', 'Danke für alles!'],
        set: ['joris:abschied', 'pista:strassburg'], effect: 'fechar', reward: { item: 'brief-joris', provenance: brief, xp: 10 }, rewardOnce: 'joris:brief',
        reply: [{ who: 'joris', de: 'Danke! Nimm den Brief, Henri hilft dir. Bis bald!', pt: 'Obrigado! Leve a carta, o Henri vai te ajudar. Até logo!' }] },
    ],
  },
}

const B1: Dialog = {
  hug_lena: {
    lines: [{ who: 'hug', de: 'Hallo! Suchen Sie Lena? Sie ist heute an der Uni, erst am Abend wieder da.', pt: 'Olá! Procura a Lena? Hoje ela está na universidade, só volta à noite.' }],
    choices: [
      { de: 'Hat Lena heute schon Brot gekauft?', pt: 'A Lena já comprou pão hoje?', ok: false, reply: [{ who: 'hug', de: 'Brot? Nein, nein. Aber was ist denn mit Lena los?', pt: 'Pão? Não, não. Mas o que está acontecendo com a Lena?' }] },
      { de: 'Jonas hat das Boot nicht geschubst. Herr Hoffmann hat den Schieber geöffnet.', pt: 'O Jonas não empurrou o barco. O Herr Hoffmann abriu a comporta.', ok: true,
        producoes: ['Es war nicht Jonas, sondern der Schieber.', 'Lena hat sich geirrt.', 'Lena sollte sich bei Jonas entschuldigen.'],
        set: ['lena:verdade'], effect: 'fechar', reward: { xp: 15 }, rewardOnce: 'lena:verdade:xp',
        reply: [
          { who: 'hug', de: 'Ach so! Dann hat Lena den armen Jonas zu Unrecht beschuldigt.', pt: 'Ah, então é isso! A Lena acusou o pobre Jonas injustamente.' },
          { who: 'hug', de: 'Ich sage es ihr heute Abend. Sie wird sich bei ihm entschuldigen.', pt: 'Conto a ela hoje à noite. Ela vai pedir desculpas a ele.' },
        ] },
    ],
  },
  hug_c2: {
    lines: [
      { who: 'hug', de: 'Herr Hoffmann war heute hier und hat mir alles erzählt.', pt: 'O Herr Hoffmann esteve aqui hoje e me contou tudo.' },
      { who: 'hug', de: 'Meine Brezeln sind also richtig. Danke, dass Sie das herausgefunden haben!', pt: 'Então meus pretzels estão certos. Obrigada por ter descoberto!' },
    ],
    choices: [
      { de: 'Ehrlich gesagt finde ich sie trotzdem kleiner.', pt: 'Sinceramente, ainda acho que estão menores.', ok: false, reply: [{ who: 'hug', de: 'Der Doktor hat sie am Münster gemessen. Sie sind genau richtig!', pt: 'O doutor mediu no Münster. Estão exatamente certos!' }] },
      { de: 'Gern geschehen! Würden Sie mein Wanderbuch stempeln?', pt: 'De nada! A senhora carimbaria meu caderno?', ok: true, producoes: ['Gern geschehen!', 'Bekomme ich einen Stempel?', 'Gern! Sie sind die Oma von Lena.'],
        set: ['hug:stempel'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-hug', provenance: hug, friend: 'Frau Hug' }, rewardOnce: 'hug:stempel:item',
        reply: [{ who: 'hug', de: 'Natürlich! Und heute bekommen Sie eine Brezel von mir dazu.', pt: 'Claro! E hoje você ganha um pretzel de brinde.' }] },
    ],
  },
  hug_dia: ritual('B1'),
  hug_ohne: semAjuda('B1'),
  vogt_oi: {
    lines: [
      { who: 'vogt', de: 'Guten Abend. Ich bin Herr Vogt, der Opa von Lena.', pt: 'Boa noite. Sou o Herr Vogt, avô da Lena.' },
      { who: 'vogt', de: 'Sie sind der junge Mensch mit dem Wanderbuch, von dem alle erzählen, oder?', pt: 'Você é a pessoa jovem do caderno de viagem de quem todos falam, não é?' },
      { who: 'vogt', de: 'Bergkäse vom Markt esse ich am liebsten.', pt: 'Queijo da montanha da feira é o que eu mais gosto de comer.' },
    ],
    choices: [
      { de: 'Waren Sie früher Bäcker?', pt: 'O senhor era padeiro antes?', ok: false, reply: [{ who: 'vogt', de: 'Bäcker? Nein, ich bin Schreiner. Bei mir war alles aus Holz.', pt: 'Padeiro? Não, sou marceneiro. Comigo era tudo de madeira.' }] },
      { de: 'Haben Sie wirklich das Boot von Lena gebaut?', pt: 'O senhor fez mesmo o barco da Lena?', ok: true, info: true, reply: [{ who: 'vogt', de: 'Ja, das Schiffle. Aus einem Stück Holz, in der alten Werkstatt.', pt: 'Sim, o Schiffle. De um pedaço de madeira, na oficina antiga.' }] },
      { de: 'Stimmt es, dass Sie auf der Walz waren?', pt: 'É verdade que o senhor fez a Walz?', ok: true, info: true, reply: [{ who: 'vogt', de: 'Ja! Drei Jahre, mit dem Opa von Herrn Meier, bis nach Wien.', pt: 'Sim! Três anos, com o avô do Herr Meier, até Viena.' }] },
      { de: 'Könnten Sie Mia für das Rennen am Samstag helfen?', pt: 'O senhor poderia ajudar a Mia na corrida de sábado?', if: 'rennen:zusage', ok: true, producoes: ['Mia braucht Hilfe für das Rennen.', 'Haben Sie einen Trick für Mia?'],
        set: ['vogt:hilft', 'vogt:conheceu'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-vogt', provenance: vogt, friend: 'Herr Vogt' }, rewardOnce: 'vogt:stempel',
        reply: [{ who: 'vogt', de: 'Aber gern! Ich zeige ihr einen alten Trick für die Kurve.', pt: 'Com todo prazer! Vou mostrar a ela um truque antigo para a curva.' }] },
      { de: 'Es freut mich sehr, Sie kennenzulernen!', pt: 'É um prazer conhecê-lo!', ok: true, producoes: ['Freut mich, Herr Vogt!', 'Freut mich! Ich kenne Ihre Enkelin Lena.'],
        set: ['vogt:conheceu'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-vogt', provenance: vogt, friend: 'Herr Vogt' }, rewardOnce: 'vogt:stempel',
        reply: [{ who: 'vogt', de: 'Geben Sie mir Ihr Wanderbuch. Ich schreibe Ihnen etwas hinein.', pt: 'Me dê seu caderno. Vou escrever algo nele.' }] },
    ],
  },
  lenz_c2: {
    lines: [
      { who: 'lenz', de: 'Ich war im Archiv und habe etwas Spannendes gefunden!', pt: 'Fui ao arquivo e achei algo empolgante!' },
      { who: 'lenz', de: 'Eine alte Form für Brot aus Holz, mit der Zahl 1317, wie an der Wand vom Münster.', pt: 'Uma forma antiga de pão, de madeira, com o número 1317, como na parede do Münster.' },
    ],
    choices: [
      { de: 'Ist das eine Uhr aus dem Mittelalter?', pt: 'Isso é um relógio da Idade Média?', ok: false, reply: [{ who: 'lenz', de: 'Nein, eine Form. Und sie ist gar nicht so alt: Herr Vogt hat sie nachgebaut.', pt: 'Não, uma forma. E nem é tão antiga: o Herr Vogt fez uma réplica.' }] },
      { de: 'Wissen Sie, wer die Form gemacht hat?', pt: 'O senhor sabe quem fez a forma?', ok: true, producoes: ['Wer hat das gemacht?', 'Sie waren im Archiv? Wer hat die Form gemacht?'],
        set: ['segredo:vogt', 'lenz:stempel'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-lenz', provenance: lenz }, rewardOnce: 'lenz:stempel:item',
        reply: [
          { who: 'lenz', de: 'Herr Vogt hat sie gemacht, für die Oma von Frau Hug.', pt: 'O Herr Vogt a fez, para a avó da Frau Hug.' },
          { who: 'lenz', de: 'Er sitzt oft abends in der Weinstube. Fragen Sie ihn selbst!', pt: 'Ele costuma sentar à noite na Weinstube. Pergunte a ele mesmo!' },
        ] },
    ],
  },
  mia_c3: {
    lines: [
      { who: 'mia', de: 'Du bist wirklich gekommen! Gleich beginnt das Rennen, alle Boote sind schon im Wasser!', pt: 'Você veio mesmo! A corrida já vai começar, todos os barcos já estão na água!' },
      { who: 'mia', de: 'Opa Vogt hat mir einen Trick für die Kurve beim Kaufhaus gezeigt!', pt: 'O vovô Vogt me mostrou um truque para a curva perto do Kaufhaus!', if: 'vogt:hilft' },
    ],
    choices: [
      { de: 'Wo findet das Rennen eigentlich statt?', pt: 'Onde é a corrida, afinal?', ok: false, reply: [{ who: 'mia', de: 'Hier im Bächle, natürlich! Schau doch, da vorne ist der Start!', pt: 'Aqui no Bächle, claro! Olha, ali na frente é a largada!' }] },
      { de: 'Los, Freitag, los!', pt: 'Vai, Sexta-feira, vai!', ok: true, producoes: ['Viel Glück, Mia!', 'Du schaffst das!', 'Du kannst gewinnen, Mia!', 'Der Trick hilft dir, Mia!', 'Mit dem Trick kannst du gewinnen!'],
        set: ['rennen:mia'], effect: 'fechar', reward: { xp: 25, friend: 'Mia' }, rewardOnce: 'rennen:mia:xp',
        reply: [
          { who: 'mia', de: 'Erster Platz! Der Trick von Opa Vogt hat wirklich funktioniert!', pt: 'Primeiro lugar! O truque do vovô Vogt funcionou mesmo!', if: 'vogt:hilft' },
          { who: 'mia', de: 'Zweiter Platz! Nächstes Jahr gewinnen wir, ganz bestimmt!', pt: 'Segundo lugar! Ano que vem a gente ganha, com certeza!', if: '!vogt:hilft' },
          { who: 'mia', de: 'Danke, dass du gekommen bist!', pt: 'Obrigada por ter vindo!' },
        ] },
    ],
  },
  joris_c3: {
    lines: [
      { who: 'joris', de: 'Das Rennen war toll! Aber jetzt muss ich weiter, so ist die Walz.', pt: 'A corrida foi ótima! Mas agora tenho que seguir, a Walz é assim.' },
      { who: 'joris', de: 'Mein nächster Halt ist Straßburg, auf der anderen Seite vom Rhein.', pt: 'Minha próxima parada é Estrasburgo, do outro lado do Reno.' },
    ],
    choices: [
      { de: 'Kannst du nicht noch ein paar Tage bleiben?', pt: 'Não pode ficar mais uns dias?', ok: false, reply: [{ who: 'joris', de: 'Leider nicht. Auf der Walz darf man nirgends zu lange bleiben.', pt: 'Infelizmente não. Na Walz não se pode ficar muito tempo em lugar nenhum.' }] },
      { de: 'Was ist das für ein Brief in deiner Hand?', pt: 'Que carta é essa na sua mão?', ok: true, info: true, reply: [{ who: 'joris', de: 'Eine Empfehlung für Henri, einen Meister in Straßburg. Sie ist für dich!', pt: 'Uma recomendação para o Henri, um mestre em Estrasburgo. É para você!' }] },
      { de: 'Gute Reise, Joris! Wir sehen uns in Straßburg.', pt: 'Boa viagem, Joris! A gente se vê em Estrasburgo.', ok: true, producoes: ['Bis bald in Straßburg!', 'Danke für alles!'],
        set: ['joris:abschied', 'pista:strassburg'], effect: 'fechar', reward: { item: 'brief-joris', provenance: brief, xp: 10 }, rewardOnce: 'joris:brief',
        reply: [{ who: 'joris', de: 'Danke! Nimm den Brief mit, Henri wird dir helfen. Bis bald!', pt: 'Obrigado! Leve a carta, o Henri vai te ajudar. Até logo!' }] },
    ],
  },
}

// O erro plausível vem primeiro (teste do turista): o clique às cegas reformula em vez de concluir.
const rank = (c: { ok: boolean; info?: boolean }) => (!c.ok ? 0 : c.info ? 1 : 2)
const ordenar = (d: Dialog): Dialog => Object.fromEntries(Object.entries(d).map(([id, n]) => [id, { ...n, choices: [...n.choices].sort((a, b) => rank(a) - rank(b)) }]))

export const CAPITULO3: Record<Level, Dialog> = { A1: ordenar(A1), A2: ordenar(A2), B1: ordenar(B1) }
