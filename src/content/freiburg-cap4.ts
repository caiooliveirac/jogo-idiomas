// Capítulo 4 do enredo de Freiburg (vault roteiro/enredo-freiburg.md): gente nova e o herói que passa a ajudar.
// Nico, entregador de bicicleta (falas aqui; a mecânica de entrega é da frente de NPCs e movimento);
// Selin, no café, com um turno pago que volta todo dia (inversão de papel: o herói ouve o pedido);
// Ana, recém-chegada: o fim da temporada, quando o herói conta a lenda do Bächle (R10).
// Palavras que voltam de outras cenas (régua): Weinstube, Werkstatt, Brezel, Bächle, Süden, Frau Sommer.
import type { Dialog, Level } from '../core/types.ts'

const ana = { city: 'freiburg', npc: 'Ana', story: 'Cartão da Ana, recém-chegada: "Obrigada por me receber em Freiburg como alguém daqui."' }

/** Pedido do dia no café: dois cardápios que se alternam pelos dias da semana. */
const GRUPO_A = ['!dia:ter', '!dia:qui', '!dia:sab'] as const
const pedido = (nivel: Level): Dialog[string] => ({
  curriculo: ['de.can.pedir-comida-e-bebida', 'de.gram.acusativo-basico', 'de.gram.conectores-und-oder-aber', 'de.gram.dativo-com-mit-e-lugar'],
  lines: [
    { who: 'selin', de: nivel === 'A1' ? 'Hallo! Kannst du heute wieder helfen?' : 'Hallo! Kannst du mir heute wieder im Café helfen?', pt: 'Oi! Me ajuda de novo hoje no café?' },
    { who: 'gast', if: [...GRUPO_A], de: nivel === 'B1' ? 'Guten Tag, wir hätten gern zwei Kaffee und ein Stück Kuchen, bitte.' : 'Zwei Kaffee und einen Kuchen, bitte.', pt: 'Dois cafés e um pedaço de bolo, por favor.' },
    { who: 'gast', if: 'dia:ter', de: nivel === 'B1' ? 'Hallo, ich hätte gern einen Tee mit Milch und eine Brezel.' : 'Einen Tee mit Milch und eine Brezel, bitte.', pt: 'Um chá com leite e um pretzel, por favor.' },
    { who: 'gast', if: 'dia:qui', de: nivel === 'B1' ? 'Hallo, ich hätte gern einen Tee mit Milch und eine Brezel.' : 'Einen Tee mit Milch und eine Brezel, bitte.', pt: 'Um chá com leite e um pretzel, por favor.' },
    { who: 'gast', if: 'dia:sab', de: nivel === 'B1' ? 'Hallo, ich hätte gern einen Tee mit Milch und eine Brezel.' : 'Einen Tee mit Milch und eine Brezel, bitte.', pt: 'Um chá com leite e um pretzel, por favor.' },
    { who: 'selin', de: nivel === 'A1' ? 'Was möchte der Gast?' : 'Was hat der Gast bestellt?', pt: 'O que o cliente pediu?' },
    { who: 'selin', if: 'elo:de:prata', de: nivel === 'A1' ? 'Du verstehst die Gäste gut!' : 'Du verstehst die Gäste schon besser als ich!', pt: 'Você já entende os clientes melhor do que eu!' },
    { who: 'selin', if: 'rev:milch', de: nivel === 'A1' ? 'Heute wollen alle Milch!' : 'Heute wollen alle Gäste Milch im Kaffee.', pt: 'Hoje todo mundo quer leite (no café).' },
  ],
  choices: [
    { de: 'Einen Kaffee und ein Wasser.', pt: 'Um café e uma água.', ok: false, reply: [{ who: 'selin', de: nivel === 'A1' ? 'Wasser? Nein. Hör noch mal!' : 'Wasser? Das hat er nicht gesagt. Hör noch einmal zu!', pt: 'Água? Ele não disse isso. Escute de novo!' }] },
    { de: 'Zwei Kaffee und einen Kuchen.', pt: 'Dois cafés e um bolo.', if: [...GRUPO_A], ok: true, producoes: ['Zwei Kaffee und ein Stück Kuchen.'], effect: 'fechar',
      reward: { money: 400 }, reply: [{ who: 'selin', de: nivel === 'A1' ? 'Super! Hier, vier Euro für dich.' : 'Super, genau! Hier sind vier Euro für deine Hilfe.', pt: 'Ótimo! Aqui, quatro euros pela ajuda.' }] },
    { de: 'Einen Tee mit Milch und eine Brezel.', pt: 'Um chá com leite e um pretzel.', if: 'dia:ter', ok: true, producoes: ['Tee mit Milch und eine Brezel.'], effect: 'fechar',
      reward: { money: 400 }, reply: [{ who: 'selin', de: nivel === 'A1' ? 'Super! Hier, vier Euro für dich.' : 'Super, genau! Hier sind vier Euro für deine Hilfe.', pt: 'Ótimo! Aqui, quatro euros pela ajuda.' }] },
    { de: 'Einen Tee mit Milch und eine Brezel.', pt: 'Um chá com leite e um pretzel.', if: 'dia:qui', ok: true, producoes: ['Tee mit Milch und eine Brezel.'], effect: 'fechar',
      reward: { money: 400 }, reply: [{ who: 'selin', de: nivel === 'A1' ? 'Super! Hier, vier Euro für dich.' : 'Super, genau! Hier sind vier Euro für deine Hilfe.', pt: 'Ótimo! Aqui, quatro euros pela ajuda.' }] },
    { de: 'Einen Tee mit Milch und eine Brezel.', pt: 'Um chá com leite e um pretzel.', if: 'dia:sab', ok: true, producoes: ['Tee mit Milch und eine Brezel.'], effect: 'fechar',
      reward: { money: 400 }, reply: [{ who: 'selin', de: nivel === 'A1' ? 'Super! Hier, vier Euro für dich.' : 'Super, genau! Hier sind vier Euro für deine Hilfe.', pt: 'Ótimo! Aqui, quatro euros pela ajuda.' }] },
    { de: 'Heute ohne Hilfe!', pt: 'Hoje sem ajuda!', ok: true, next: 'selin_ohne', producoes: ['Ohne Hilfe, bitte.', 'Heute ohne Hilfe, bitte.'] },
    { de: 'Heute habe ich keine Zeit.', pt: 'Hoje não tenho tempo.', ok: true, producoes: ['Heute nicht, sorry.'], effect: 'fechar', reply: [{ who: 'selin', de: 'Kein Problem. Bis morgen!', pt: 'Sem problema. Até amanhã!' }] },
  ],
})

const selinSemAjuda = (nivel: Level): Dialog[string] => ({
  curriculo: ['de.can.nomear-lugares-na-cidade', 'de.can.apresentar-lugar-ou-restaurante', 'de.can.falar-de-aprendizagem-e-duvidas', 'de.gram.preposicao-ohne-acusativo'],
  semGlosa: true,
  lines: [
    { who: 'selin', de: nivel === 'A1' ? 'Gut, ohne Hilfe!' : 'Sehr gut, heute ohne Hilfe!', pt: 'Muito bem, hoje sem ajuda!' },
    { who: 'selin', de: nivel === 'A1' ? 'Wo gibt es Kaffee und Kuchen?' : nivel === 'A2' ? 'Wo arbeiten wir heute mit Kaffee und Kuchen?' : 'Wie heißt der Ort, wo wir heute Kaffee, Tee und Kuchen bringen?', pt: 'Onde trabalhamos hoje com café e bolo?' },
  ],
  choices: [
    { de: 'In der Werkstatt.', pt: 'Na oficina.', ok: false,
      reply: [{ who: 'selin', de: nivel === 'A1' ? 'Werkstatt? Nein! Hier gibt es Kaffee!' : 'In der Werkstatt? Nein! Hier gibt es Kaffee und Kuchen.', pt: 'Na oficina? Não! Aqui tem café e bolo.' }] },
    { de: 'Im …!', pt: 'No …!', ok: true,
      producoes: ['Im Café.', 'Im Café!', 'Das Café.', 'Wir arbeiten im Café.', 'Ich arbeite im Café.', 'Ich helfe im Café.'],
      set: ['selin:ohne'], effect: 'fechar', reward: { money: 400 },
      reply: [{ who: 'selin', de: nivel === 'A1' ? 'Richtig, im Café! Hier, vier Euro!' : 'Richtig, im Café! Hier sind vier Euro für deine Hilfe.', pt: 'Isso, no café! Aqui, quatro euros pela ajuda.' }] },
    { de: 'Ich weiß es nicht mehr.', pt: 'Não lembro mais.', ok: true, effect: 'fechar', reward: { money: 400 },
      reply: [{ who: 'selin', de: nivel === 'A1' ? 'Kein Problem: im Café! Hier, vier Euro.' : 'Kein Problem: Wir arbeiten im Café. Hier sind vier Euro.', pt: 'Sem problema: trabalhamos no café. Aqui, quatro euros.' }] },
  ],
})

const A1: Dialog = {
  nico_oi: {
    curriculo: ['de.can.falar-de-transporte', 'de.can.perguntar-e-dar-caminho', 'de.can.nomear-lugares-na-cidade'],
    lines: [
      { who: 'nico', de: 'Hallo! Ich bin Nico. Ich fahre Fahrrad.', pt: 'Oi! Sou o Nico. Ando de bicicleta.' },
      { who: 'nico', de: 'Wo ist die Weinstube?', pt: 'Onde fica a Weinstube?' },
    ],
    choices: [
      { de: 'Am Bahnhof.', pt: 'Na estação.', ok: false, reply: [{ who: 'nico', de: 'Am Bahnhof? Nein, sie ist hier, in der Altstadt!', pt: 'Na estação? Não, ela fica aqui, no centro antigo!' }] },
      { de: 'Was machst du?', pt: 'O que você faz?', ok: true, info: true, set: ['nico:traum'], reply: [{ who: 'nico', de: 'Ich bringe Brezeln.', pt: 'Entrego pretzels.' }, { who: 'nico', de: 'Bald habe ich ein Fahrrad mit Kaffee!', pt: 'Logo vou ter uma bicicleta de café!' }] },
      { de: 'Im Süden, beim Bächle.', pt: 'Ao sul, perto do Bächle.', ok: true, producoes: ['Da, im Süden!', 'Beim Bächle, im Süden.'], set: ['nico:weg'], effect: 'fechar',
        reward: { xp: 10, friend: 'Nico' }, rewardOnce: 'nico:weg:xp', reply: [{ who: 'nico', de: 'Danke! Du kennst die Stadt!', pt: 'Valeu! Você conhece a cidade!' }] },
    ],
  },
  nico_c2: {
    curriculo: ['de.can.falar-de-transporte', 'de.gram.adjetivo-com-sein', 'de.can.falar-de-oficina-e-conserto'],
    lines: [
      { who: 'nico', de: 'Oh nein! Mein Fahrrad ist kaputt!', pt: 'Ah, não! Minha bicicleta quebrou!' },
      { who: 'nico', de: 'Die Kette! Wer hat Werkzeug?', pt: 'A corrente! Quem tem ferramenta?' },
    ],
    choices: [
      { de: 'Herr Meier hat Werkzeug.', pt: 'O Herr Meier tem ferramenta.', ok: false, reply: [{ who: 'nico', de: 'Herr Meier? Er hat Käse, kein Werkzeug!', pt: 'O Herr Meier? Ele tem queijo, não ferramenta!' }] },
      { de: 'Frau Sommer hat eine Werkstatt.', pt: 'A Frau Sommer tem uma oficina.', ok: true, producoes: ['Geh zu Frau Sommer!', 'Frag Frau Sommer.', 'Frau Sommer repariert die Kette.', 'Sie kann die Kette reparieren.'], set: ['nico:sommer'], effect: 'fechar',
        reward: { xp: 15 }, rewardOnce: 'nico:sommer:xp', reply: [{ who: 'nico', de: 'Stimmt! Hinter dem Münster. Danke!', pt: 'É mesmo! Atrás do Münster. Valeu!' }] },
    ],
  },
  selin_oi: {
    curriculo: ['de.can.apresentar-se', 'de.can.falar-de-trabalho-e-profissao', 'de.gram.verbos-modais-basicos'],
    lines: [
      { who: 'selin', de: 'Hallo! Ich bin Selin. Ich arbeite im Café.', pt: 'Oi! Sou a Selin. Trabalho no café.' },
      { who: 'selin', de: 'Heute bin ich allein. Kannst du helfen?', pt: 'Hoje estou sozinha. Me ajuda?' },
    ],
    choices: [
      { de: 'Ich möchte einen Käse.', pt: 'Quero um queijo.', ok: false, reply: [{ who: 'selin', de: 'Käse? Das ist ein Café! Kaffee, Tee, Kuchen.', pt: 'Queijo? Isto é um café! Café, chá, bolo.' }] },
      { de: 'Ja, gern! Was mache ich?', pt: 'Sim, claro! O que eu faço?', ok: true, producoes: ['Ich helfe dir.', 'Ja, ich helfe!', 'Ich helfe im Café!', 'Ich arbeite gern im Café.'], set: ['selin:turno'], effect: 'fechar',
        reward: { friend: 'Selin', xp: 10 }, rewardOnce: 'selin:turno:xp',
        reply: [{ who: 'selin', de: 'Du hörst den Gast. Dann sagst du es mir.', pt: 'Você ouve o cliente. Depois me diz.' }, { who: 'selin', de: 'Komm morgen wieder!', pt: 'Volte amanhã!' }] },
      { de: 'Heute nicht, danke.', pt: 'Hoje não, obrigado.', ok: true, producoes: ['Nein, danke.'], effect: 'fechar', reply: [{ who: 'selin', de: 'Schade. Vielleicht morgen!', pt: 'Pena. Talvez amanhã!' }] },
    ],
  },
  selin_dia: pedido('A1'),
  selin_ohne: selinSemAjuda('A1'),
  ana_oi: {
    curriculo: ['de.can.perguntar-e-dar-caminho', 'de.can.falar-de-paises-e-linguas', 'de.can.pedir-informacao-e-ajuda', 'de.gram.pronomes-pessoais-dativo'],
    lines: [
      { who: 'ana', de: 'Entschuldigung! Ich bin neu hier.', pt: 'Com licença! Sou nova aqui.' },
      { who: 'ana', de: 'Wo ist die Bäckerei?', pt: 'Onde fica a padaria?' },
    ],
    choices: [
      { de: 'Im Kornhaus.', pt: 'No Kornhaus.', ok: false, reply: [{ who: 'ana', de: 'Im Kornhaus? Da ist keine Bäckerei!', pt: 'No Kornhaus? Lá não tem padaria!' }] },
      { de: 'Da, im Süden. Bäckerei Hug!', pt: 'Ali, ao sul. Bäckerei Hug!', ok: true, producoes: ['Die Bäckerei Hug ist im Süden.', 'Da drüben, Bäckerei Hug!'], set: ['ana:weg'], effect: 'fechar',
        reward: { xp: 10, friend: 'Ana' }, rewardOnce: 'ana:weg:xp', reply: [{ who: 'ana', de: 'Danke! Du bist von hier, oder?', pt: 'Obrigada! Você é daqui, né?' }] },
    ],
  },
  ana_c2: {
    curriculo: ['de.can.nomear-partes-do-corpo', 'de.can.falar-de-saude-e-conselhos'],
    lines: [
      { who: 'ana', de: 'Oh! Mein Fuß ist im Bächle! Ist das schlimm?', pt: 'Ah! Meu pé está no Bächle! Isso é grave?' },
    ],
    choices: [
      { de: 'Du musst nach Hause.', pt: 'Você tem que ir para casa.', ok: false, reply: [{ who: 'ana', de: 'Nach Hause? Nein, ich bin doch neu hier!', pt: 'Para casa? Não, eu acabei de chegar!' }] },
      { de: 'Jetzt heiratest du in Freiburg!', pt: 'Agora você vai casar em Freiburg!', ok: true, producoes: ['Wer ins Bächle tritt, heiratet in Freiburg.'], set: ['temporada:anfitriao'], effect: 'fechar',
        reward: { xp: 40, item: 'karte-ana', provenance: ana }, rewardOnce: 'temporada:xp',
        reply: [{ who: 'ana', de: 'Wirklich? Haha! Freiburg ist toll!', pt: 'Sério? Haha! Freiburg é demais!' }, { who: 'ana', de: 'Danke, du bist sehr nett!', pt: 'Obrigada, você é muito gentil!' }] },
    ],
  },
  hug_du: {
    curriculo: ['de.can.tratar-por-du-ou-sie', 'de.can.descrever-moradia-e-espaco', 'de.gram.pergunta-sim-nao'],
    lines: [
      { who: 'hug', de: 'Sie sind jetzt wie zu Hause hier.', pt: 'Agora você está aqui como em casa.' },
      { who: 'hug', de: 'Sagen wir doch du?', pt: 'Vamos nos tratar por "du"?' },
    ],
    choices: [
      { de: 'Nein, Sie sind alt.', pt: 'Não, a senhora é velha.', ok: false, reply: [{ who: 'hug', de: 'Alt? Na, na! Ich frage nur: du?', pt: 'Velha? Ora, ora! Só estou perguntando: du?' }] },
      { de: 'Ja, gern! Danke!', pt: 'Sim, com prazer! Obrigado!', ok: true, producoes: ['Ja, sagen wir du!', 'Gern, du!'], set: ['hug:du'], effect: 'fechar',
        reward: { friend: 'Frau Hug', xp: 20 }, rewardOnce: 'hug:du:xp', reply: [{ who: 'hug', de: 'Schön! Dann bis morgen, wie immer!', pt: 'Que bom! Então até amanhã, como sempre!' }] },
    ],
  },
}

const A2: Dialog = {
  nico_oi: {
    curriculo: ['de.can.dar-e-entender-rotas-detalhadas'],
    lines: [
      { who: 'nico', de: 'Hallo! Ich bin Nico, ich liefere mit dem Fahrrad.', pt: 'Oi! Sou o Nico, faço entregas de bicicleta.' },
      { who: 'nico', de: 'Weißt du, wo die Weinstube ist?', pt: 'Você sabe onde fica a Weinstube?' },
    ],
    choices: [
      { de: 'Sie ist am Bahnhof.', pt: 'Fica na estação.', ok: false, reply: [{ who: 'nico', de: 'Am Bahnhof? Nein, sie ist hier in der Altstadt!', pt: 'Na estação? Não, ela fica aqui no centro antigo!' }] },
      { de: 'Was lieferst du denn?', pt: 'O que você entrega?', ok: true, info: true, set: ['nico:traum'], reply: [{ who: 'nico', de: 'Brezeln von Herrn Hoffmann. Und bald habe ich ein eigenes Fahrrad mit Kaffee!', pt: 'Pretzels do Herr Hoffmann. E logo vou ter minha própria bicicleta de café!' }] },
      { de: 'Im Süden, beim Bächle, Richtung Martinstor.', pt: 'Ao sul, perto do Bächle, rumo ao Martinstor.', ok: true, producoes: ['Im Süden, beim Bächle.', 'Geh Richtung Martinstor.'], set: ['nico:weg'], effect: 'fechar',
        reward: { xp: 10, friend: 'Nico' }, rewardOnce: 'nico:weg:xp', reply: [{ who: 'nico', de: 'Danke! Du kennst die Stadt ja schon gut!', pt: 'Valeu! Você já conhece bem a cidade!' }] },
    ],
  },
  nico_c2: {
    curriculo: ['de.can.falar-de-mobilidade-e-trajetos'],
    lines: [
      { who: 'nico', de: 'Oh nein! Mein Fahrrad ist kaputt, die Kette ist ab!', pt: 'Ah, não! Minha bicicleta quebrou, a corrente saiu!' },
      { who: 'nico', de: 'Weißt du, wer Werkzeug hat?', pt: 'Você sabe quem tem ferramenta?' },
    ],
    choices: [
      { de: 'Herr Meier hat sicher Werkzeug.', pt: 'O Herr Meier com certeza tem ferramenta.', ok: false, reply: [{ who: 'nico', de: 'Herr Meier? Der hat Käse, kein Werkzeug!', pt: 'O Herr Meier? Ele tem queijo, não ferramenta!' }] },
      { de: 'Frau Sommer hat eine Werkstatt hinter dem Münster.', pt: 'A Frau Sommer tem uma oficina atrás do Münster.', ok: true, producoes: ['Geh zu Frau Sommer!', 'Frag Frau Sommer in der Werkstatt.', 'Frau Sommer repariert die Kette.', 'Sie kann die Kette reparieren.'], set: ['nico:sommer'], effect: 'fechar',
        reward: { xp: 15 }, rewardOnce: 'nico:sommer:xp', reply: [{ who: 'nico', de: 'Stimmt, die Frau mit den Uhren! Danke, ich fahre sofort hin.', pt: 'É mesmo, a relojoeira! Valeu, vou já para lá.' }] },
    ],
  },
  selin_oi: {
    curriculo: ['de.can.pedir-favor-e-resolver-mal-entendido'],
    lines: [
      { who: 'selin', de: 'Hallo! Ich bin Selin und arbeite hier im Café.', pt: 'Oi! Sou a Selin e trabalho aqui no café.' },
      { who: 'selin', de: 'Heute bin ich allein. Kannst du mir helfen?', pt: 'Hoje estou sozinha. Pode me ajudar?' },
    ],
    choices: [
      { de: 'Ich hätte gern einen Käse.', pt: 'Eu queria um queijo.', ok: false, reply: [{ who: 'selin', de: 'Käse? Das ist ein Café! Hier gibt es Kaffee, Tee und Kuchen.', pt: 'Queijo? Isto é um café! Aqui tem café, chá e bolo.' }] },
      { de: 'Ja, gern! Was soll ich machen?', pt: 'Sim, claro! O que devo fazer?', ok: true, producoes: ['Ich helfe dir gern.', 'Was muss ich tun?', 'Ich helfe dir im Café!', 'Ich arbeite gern im Café.'], set: ['selin:turno'], effect: 'fechar',
        reward: { friend: 'Selin', xp: 10 }, rewardOnce: 'selin:turno:xp',
        reply: [{ who: 'selin', de: 'Du hörst, was der Gast bestellt, und sagst es mir.', pt: 'Você ouve o que o cliente pede e me diz.' }, { who: 'selin', de: 'Komm morgen wieder, dann bezahle ich dich!', pt: 'Volte amanhã, aí eu te pago!' }] },
      { de: 'Heute leider nicht.', pt: 'Hoje infelizmente não.', ok: true, producoes: ['Nein, danke.'], effect: 'fechar', reply: [{ who: 'selin', de: 'Schade. Vielleicht morgen!', pt: 'Pena. Talvez amanhã!' }] },
    ],
  },
  selin_dia: pedido('A2'),
  selin_ohne: selinSemAjuda('A2'),
  ana_oi: {
    lines: [
      { who: 'ana', de: 'Entschuldigung! Ich bin neu hier und spreche noch wenig Deutsch.', pt: 'Com licença! Sou nova aqui e ainda falo pouco alemão.' },
      { who: 'ana', de: 'Wo ist hier eine Bäckerei?', pt: 'Onde tem uma padaria aqui?' },
    ],
    choices: [
      { de: 'Im Kornhaus, glaube ich.', pt: 'No Kornhaus, acho.', ok: false, reply: [{ who: 'ana', de: 'Im Kornhaus? Da war ich schon, da ist keine Bäckerei!', pt: 'No Kornhaus? Já fui lá, não tem padaria!' }] },
      { de: 'Die Bäckerei Hug ist im Süden, am Platz.', pt: 'A Bäckerei Hug fica ao sul, na praça.', ok: true, producoes: ['Die Bäckerei Hug ist im Süden.', 'Geh zur Bäckerei Hug, im Süden.'], set: ['ana:weg'], effect: 'fechar',
        reward: { xp: 10, friend: 'Ana' }, rewardOnce: 'ana:weg:xp', reply: [{ who: 'ana', de: 'Danke! Du bist von hier, oder?', pt: 'Obrigada! Você é daqui, né?' }] },
    ],
  },
  ana_c2: {
    curriculo: ['de.can.falar-de-festas-e-tradicoes', 'de.can.falar-de-tempo-e-planos'],
    lines: [
      { who: 'ana', de: 'Oh nein! Ich bin ins Bächle getreten! Ist das schlimm?', pt: 'Ah, não! Pisei no Bächle! Isso é grave?' },
    ],
    choices: [
      { de: 'Jetzt musst du nach Hause.', pt: 'Agora você tem que ir para casa.', ok: false, reply: [{ who: 'ana', de: 'Nach Hause? Aber ich bin doch gerade erst angekommen!', pt: 'Para casa? Mas eu acabei de chegar!' }] },
      { de: 'Wer ins Bächle tritt, heiratet jemanden aus Freiburg!', pt: 'Quem pisa no Bächle casa com alguém de Freiburg!', ok: true, producoes: ['Jetzt heiratest du in Freiburg!'], set: ['temporada:anfitriao'], effect: 'fechar',
        reward: { xp: 40, item: 'karte-ana', provenance: ana }, rewardOnce: 'temporada:xp',
        reply: [{ who: 'ana', de: 'Wirklich? Haha, dann bleibe ich vielleicht hier!', pt: 'Sério? Haha, então talvez eu fique por aqui!' }, { who: 'ana', de: 'Danke, du bist sehr nett!', pt: 'Obrigada, você é muito gentil!' }] },
    ],
  },
  hug_du: {
    curriculo: ['de.can.propor-atividades-e-reagir'],
    lines: [
      { who: 'hug', de: 'Sie sind jetzt schon wie jemand von hier.', pt: 'Você já é como alguém daqui.' },
      { who: 'hug', de: 'Wollen wir uns nicht duzen?', pt: 'Vamos nos tratar por "du"?' },
    ],
    choices: [
      { de: 'Nein, Sie sind zu alt.', pt: 'Não, a senhora é velha demais.', ok: false, reply: [{ who: 'hug', de: 'Zu alt? Na hören Sie mal! Ich meine nur: du statt Sie.', pt: 'Velha demais? Ora essa! Só quero dizer: du em vez de Sie.' }] },
      { de: 'Ja, sehr gern! Danke!', pt: 'Sim, com muito prazer! Obrigado!', ok: true, producoes: ['Ja, sagen wir du!', 'Gern, gerne du!'], set: ['hug:du'], effect: 'fechar',
        reward: { friend: 'Frau Hug', xp: 20 }, rewardOnce: 'hug:du:xp', reply: [{ who: 'hug', de: 'Schön! Dann bis morgen, wie immer!', pt: 'Que bom! Então até amanhã, como sempre!' }] },
    ],
  },
}

const B1: Dialog = {
  nico_oi: {
    lines: [
      { who: 'nico', de: 'Hallo! Ich bin Nico, ich liefere mit dem Fahrrad durch die ganze Altstadt.', pt: 'Oi! Sou o Nico, faço entregas de bicicleta pelo centro antigo inteiro.' },
      { who: 'nico', de: 'Kannst du mir sagen, wo die Weinstube am Bächle ist? Ich habe dort eine Lieferung.', pt: 'Pode me dizer onde fica a Weinstube am Bächle? Tenho uma entrega lá.' },
    ],
    choices: [
      { de: 'Die ist doch direkt am Bahnhof.', pt: 'Ela fica bem na estação.', ok: false, reply: [{ who: 'nico', de: 'Am Bahnhof? Nein, die ist mitten in der Altstadt, das weiß ich sicher.', pt: 'Na estação? Não, ela fica no meio do centro antigo, disso eu tenho certeza.' }] },
      { de: 'Was lieferst du eigentlich?', pt: 'O que você entrega, afinal?', ok: true, info: true, set: ['nico:traum'], reply: [{ who: 'nico', de: 'Brezeln von Herrn Hoffmann. Aber eines Tages fahre ich mein eigenes Fahrrad mit Kaffee!', pt: 'Pretzels do Herr Hoffmann. Mas um dia vou rodar com minha própria bicicleta de café!' }] },
      { de: 'Fahr nach Süden, am Bächle entlang, Richtung Martinstor.', pt: 'Vá para o sul, ao longo do Bächle, rumo ao Martinstor.', ok: true, producoes: ['Im Süden, beim Bächle.', 'Fahr Richtung Martinstor.'], set: ['nico:weg'], effect: 'fechar',
        reward: { xp: 10, friend: 'Nico' }, rewardOnce: 'nico:weg:xp', reply: [{ who: 'nico', de: 'Danke! Du kennst dich ja schon richtig gut aus!', pt: 'Valeu! Você já conhece muito bem a cidade!' }] },
    ],
  },
  nico_c2: {
    lines: [
      { who: 'nico', de: 'Oh nein! Mein Fahrrad ist kaputt, die Kette ist schon wieder ab!', pt: 'Ah, não! Minha bicicleta quebrou, a corrente saiu de novo!' },
      { who: 'nico', de: 'Kennst du jemanden mit gutem Werkzeug? Ich habe noch drei Lieferungen.', pt: 'Conhece alguém com boa ferramenta? Ainda tenho três entregas.' },
    ],
    choices: [
      { de: 'Frag doch Herrn Meier am Käsestand.', pt: 'Pergunte ao Herr Meier na banca de queijo.', ok: false, reply: [{ who: 'nico', de: 'Herrn Meier? Der hat Käse, aber bestimmt kein Werkzeug für Fahrräder.', pt: 'O Herr Meier? Ele tem queijo, mas com certeza não tem ferramenta para bicicleta.' }] },
      { de: 'Frau Sommer hat eine Werkstatt hinter dem Münster, sie hilft dir sicher.', pt: 'A Frau Sommer tem uma oficina atrás do Münster, ela com certeza te ajuda.', ok: true, producoes: ['Geh zu Frau Sommer!', 'Frag Frau Sommer in ihrer Werkstatt.', 'Frau Sommer repariert deine Kette.', 'Sie kann die Kette reparieren.'], set: ['nico:sommer'], effect: 'fechar',
        reward: { xp: 15 }, rewardOnce: 'nico:sommer:xp', reply: [{ who: 'nico', de: 'Stimmt, die Frau mit den Uhren! Die repariert ja alles. Danke, ich fahre sofort hin.', pt: 'É mesmo, a relojoeira! Ela conserta tudo. Valeu, vou já para lá.' }] },
    ],
  },
  selin_oi: {
    lines: [
      { who: 'selin', de: 'Hallo! Ich bin Selin und arbeite hier im Café, gleich beim Münster.', pt: 'Oi! Sou a Selin e trabalho aqui no café, bem ao lado do Münster.' },
      { who: 'selin', de: 'Meine Kollegin ist krank, ich bin heute allein. Könntest du mir kurz helfen?', pt: 'Minha colega está doente, estou sozinha hoje. Você poderia me ajudar um pouco?' },
    ],
    choices: [
      { de: 'Ich hätte gern ein Stück Bergkäse.', pt: 'Eu queria um pedaço de queijo da montanha.', ok: false, reply: [{ who: 'selin', de: 'Käse? Das ist ein Café! Bei uns gibt es Kaffee, Tee und Kuchen.', pt: 'Queijo? Isto é um café! Aqui tem café, chá e bolo.' }] },
      { de: 'Ja, gern! Was soll ich machen?', pt: 'Sim, claro! O que devo fazer?', ok: true, producoes: ['Ich helfe dir gern.', 'Was muss ich tun?', 'Ich helfe dir gern im Café.', 'Ich arbeite gern im Café.'], set: ['selin:turno'], effect: 'fechar',
        reward: { friend: 'Selin', xp: 10 }, rewardOnce: 'selin:turno:xp',
        reply: [{ who: 'selin', de: 'Du hörst genau zu, was der Gast bestellt, und sagst es mir.', pt: 'Você ouve bem o que o cliente pede e me diz.' }, { who: 'selin', de: 'Komm ab morgen jeden Tag, dann bezahle ich dich!', pt: 'Venha todo dia a partir de amanhã, e eu te pago!' }] },
      { de: 'Heute geht es leider nicht.', pt: 'Hoje infelizmente não dá.', ok: true, producoes: ['Nein, danke.'], effect: 'fechar', reply: [{ who: 'selin', de: 'Schade. Vielleicht ein anderes Mal!', pt: 'Pena. Talvez outra vez!' }] },
    ],
  },
  selin_dia: pedido('B1'),
  selin_ohne: selinSemAjuda('B1'),
  ana_oi: {
    lines: [
      { who: 'ana', de: 'Entschuldigung! Ich bin gerade erst angekommen und spreche noch nicht so gut Deutsch.', pt: 'Com licença! Acabei de chegar e ainda não falo alemão tão bem.' },
      { who: 'ana', de: 'Gibt es hier in der Nähe eine gute Bäckerei?', pt: 'Tem uma padaria boa aqui perto?' },
    ],
    choices: [
      { de: 'Im Kornhaus gibt es bestimmt eine.', pt: 'No Kornhaus com certeza tem uma.', ok: false, reply: [{ who: 'ana', de: 'Im Kornhaus? Da war ich schon, da ist keine Bäckerei.', pt: 'No Kornhaus? Já fui lá, não tem padaria.' }] },
      { de: 'Die Bäckerei Hug ist auf der Südseite des Platzes. Die Brezeln sind die besten!', pt: 'A Bäckerei Hug fica no lado sul da praça. Os pretzels são os melhores!', ok: true,
        producoes: ['Die Bäckerei Hug ist im Süden.', 'Geh zur Bäckerei Hug.'], set: ['ana:weg'], effect: 'fechar',
        reward: { xp: 10, friend: 'Ana' }, rewardOnce: 'ana:weg:xp', reply: [{ who: 'ana', de: 'Danke! Du bist wohl von hier, oder?', pt: 'Obrigada! Você parece ser daqui.' }] },
    ],
  },
  ana_c2: {
    lines: [
      { who: 'ana', de: 'Oh nein, ich bin aus Versehen ins Bächle getreten! Ist das schlimm?', pt: 'Ah, não, pisei no Bächle sem querer! Isso é grave?' },
    ],
    choices: [
      { de: 'Dann musst du sofort nach Hause.', pt: 'Então você tem que ir já para casa.', ok: false, reply: [{ who: 'ana', de: 'Nach Hause? Aber ich bin doch gerade erst angekommen!', pt: 'Para casa? Mas eu acabei de chegar!' }] },
      { de: 'Wer ins Bächle tritt, heiratet jemanden aus Freiburg, sagt man!', pt: 'Quem pisa no Bächle casa com alguém de Freiburg, dizem!', ok: true, producoes: ['Jetzt heiratest du in Freiburg!'], set: ['temporada:anfitriao'], effect: 'fechar',
        reward: { xp: 40, item: 'karte-ana', provenance: ana }, rewardOnce: 'temporada:xp',
        reply: [{ who: 'ana', de: 'Wirklich? Haha, dann bleibe ich vielleicht länger als geplant!', pt: 'Sério? Haha, então talvez eu fique mais do que planejei!' }, { who: 'ana', de: 'Danke, du bist wirklich sehr nett.', pt: 'Obrigada, você é muito gentil mesmo.' }] },
    ],
  },
  hug_du: {
    lines: [
      { who: 'hug', de: 'Sie gehören jetzt richtig zur Münsterplatz, wissen Sie das?', pt: 'Você agora faz parte da Münsterplatz de verdade, sabia?' },
      { who: 'hug', de: 'Ich bin ja älter als Sie, also darf ich fragen: Wollen wir uns duzen?', pt: 'Sou mais velha que você, então posso perguntar: vamos nos tratar por "du"?' },
    ],
    choices: [
      { de: 'Lieber nicht, Sie sind ja viel älter.', pt: 'Melhor não, a senhora é bem mais velha.', ok: false, reply: [{ who: 'hug', de: 'Eben darum frage ich ja! Die Ältere bietet das Du an.', pt: 'Justamente por isso eu pergunto! Quem é mais velha oferece o "du".' }] },
      { de: 'Sehr gern! Das freut mich wirklich.', pt: 'Com muito prazer! Fico muito feliz.', ok: true, producoes: ['Ja, sagen wir du!', 'Gern, danke für das Du!'], set: ['hug:du'], effect: 'fechar',
        reward: { friend: 'Frau Hug', xp: 20 }, rewardOnce: 'hug:du:xp', reply: [{ who: 'hug', de: 'Schön! Dann bis morgen, wie immer!', pt: 'Que bom! Então até amanhã, como sempre!' }] },
    ],
  },
}

const rank = (c: { ok: boolean; info?: boolean }) => (!c.ok ? 0 : c.info ? 1 : 2)
const ordenar = (d: Dialog): Dialog => Object.fromEntries(Object.entries(d).map(([id, n]) => [id, { ...n, choices: [...n.choices].sort((a, b) => rank(a) - rank(b)) }]))

export const CAPITULO4: Record<Level, Dialog> = { A1: ordenar(A1), A2: ordenar(A2), B1: ordenar(B1) }
