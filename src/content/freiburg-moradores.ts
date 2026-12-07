// Primeiro capítulo dos moradores da fila do roteiro (vault roteiro/enredo-freiburg.md).
// Só dados (T-06). Cada morador abre um fio; as falas com `if` mostram o que um ouviu do outro,
// em qualquer ordem de visita (mundo não linear). Ao mudar uma fala: `node scripts/vozes.mjs`.
import type { Dialog, Level } from '../core/types.ts'

const joris = { city: 'freiburg', npc: 'Joris', story: 'Joris, carpinteiro em andança, carimbou primeiro o seu caderno na Münsterplatz.' }
const apfel = { city: 'freiburg', npc: 'Frau Yilmaz', story: 'Comprada na banca de frutas da Frau Yilmaz, no Münstermarkt.' }
const kaese = { city: 'freiburg', npc: 'Herr Meier', story: 'Provado na banca de queijos do Herr Meier, vizinha à da Frau Yilmaz.' }

const A1: Dialog = {
  joris_oi: {
    curriculo: ['de.can.apresentar-se', 'de.can.falar-de-paises-e-linguas', 'de.can.falar-de-trabalho-e-profissao'],
    lines: [
      { who: 'joris', de: 'Hallo! Du bist auch neu hier, oder?', pt: 'Olá! Você também está viajando, né?' },
      { who: 'joris', de: 'Holz für Mia? Klar, ich habe Reste.', pt: 'Madeira para a Mia? Claro, tenho sobras.', if: 'mia:holz' },
    ],
    choices: [
      { de: 'Ja! Ich lerne Deutsch.', pt: 'Sim! Estou aprendendo alemão.', ok: true, set: ['wanderbuch', 'joris:sucht'], effect: 'fechar',
        reward: { item: 'wanderbuch', xp: 10, friend: 'Joris', provenance: joris }, rewardOnce: 'wanderbuch:ganho',
        reply: [
          { who: 'joris', de: 'Super! Hier, ein Wanderbuch. Mein Stempel ist der erste!', pt: 'Ótimo! Aqui, um caderno de viagem. Meu carimbo é o primeiro!' },
          { who: 'joris', de: 'Ich suche eine Werkstatt. Bis bald!', pt: 'Estou procurando uma oficina. Até logo!' },
        ] },
      { de: 'Wer bist du?', pt: 'Quem é você?', ok: true, info: true, reply: [{ who: 'joris', de: 'Joris. Zimmermann. Ich bin drei Jahre unterwegs.', pt: 'Joris. Carpinteiro. Viajo por três anos.' }] },
      { de: 'Ein Boot?', pt: 'Um barco?', ok: false, reply: [{ who: 'joris', de: 'Nein, kein Boot. Ich bin Zimmermann. Holz!', pt: 'Não, barco não. Sou carpinteiro. Madeira!' }] },
      { de: 'Gute Reise!', pt: 'Boa viagem!', ok: true, producoes: ['Bis bald!', 'Gute Reise, Joris!'], effect: 'fechar', reply: [{ who: 'joris', de: 'Danke! Bis bald!', pt: 'Obrigado! Até logo!' }] },
    ],
  },
  yilmaz_oi: {
    curriculo: ['de.can.fazer-compras-de-alimentos', 'de.can.contar-ate-vinte', 'de.can.perguntar-e-dar-caminho'],
    lines: [
      { who: 'yilmaz', de: 'Guten Morgen! Äpfel, ganz frisch!', pt: 'Bom dia! Maçãs, bem fresquinhas!' },
      { who: 'yilmaz', de: 'Ein Zimmermann? Frau Sommer hat eine Werkstatt.', pt: 'Um carpinteiro? A Frau Sommer tem uma oficina.', if: 'joris:sucht' },
    ],
    choices: [
      { de: 'Zwei Äpfel, bitte.', pt: 'Duas maçãs, por favor.', ok: true, cost: 120, producoes: ['Ich möchte zwei Äpfel.'], set: ['pao:boato'], effect: 'fechar',
        reward: { item: 'apfel', provenance: apfel }, rewardOnce: 'apfel:ganho',
        reply: [
          { who: 'yilmaz', de: 'Eins zwanzig. Danke!', pt: 'Um e vinte. Obrigada!' },
          { who: 'yilmaz', de: 'Man sagt: Die Brezeln von Frau Hug sind kleiner.', pt: 'Dizem que os pretzels da Frau Hug estão menores.' },
          { who: 'yilmaz', de: 'Ich glaube das nicht.', pt: 'Eu não acredito.' },
        ] },
      { de: 'Wo ist Frau Sommer?', pt: 'Onde fica a Frau Sommer?', if: 'joris:sucht', ok: true, info: true, set: ['pista:werkstatt'],
        reply: [{ who: 'yilmaz', de: 'Hinter dem Münster. Konviktstraße.', pt: 'Atrás do Münster. Konviktstraße.' }] },
      { de: 'Käse, bitte.', pt: 'Queijo, por favor.', ok: false, reply: [{ who: 'yilmaz', de: 'Käse? Nein, nein. Käse hat Herr Meier, nebenan!', pt: 'Queijo? Não, não. Queijo é com o Herr Meier, ali!' }] },
      { de: 'Nein, danke.', pt: 'Não, obrigado.', ok: true, producoes: ['Heute nicht, danke.'], effect: 'fechar', reply: [{ who: 'yilmaz', de: 'Kein Problem. Schönen Tag!', pt: 'Sem problema. Bom dia!' }] },
    ],
  },
  meier_oi: {
    curriculo: ['de.can.dizer-dias-da-semana', 'de.can.combinar-encontro-simples', 'de.gram.imperativo-sie', 'de.gram.pergunta-sim-nao'],
    lines: [
      { who: 'meier', de: 'Guten Morgen! Käse? Probieren Sie!', pt: 'Bom dia! Queijo da montanha? Prove!' },
      { who: 'meier', de: 'Oh, ein Wanderbuch! Schön!', pt: 'Oh, um caderno de viagem! Que bonito!', if: 'wanderbuch' },
    ],
    choices: [
      { de: 'Ja, gern!', pt: 'Sim, com prazer!', ok: true, producoes: ['Ja, bitte!', 'Gern, danke!'], set: ['stammtisch:convite'], effect: 'fechar',
        reward: { item: 'bergkaese', provenance: kaese, friend: 'Herr Meier' }, rewardOnce: 'bergkaese:ganho',
        reply: [
          { who: 'meier', de: 'Gut, oder?', pt: 'Bom, né?' },
          { who: 'meier', de: 'Donnerstag sind wir in der Weinstube. Kommen Sie!', pt: 'Quinta estamos na Weinstube. Venha!' },
        ] },
      { de: 'Sind die Brezeln kleiner?', pt: 'Os pretzels estão menores?', if: 'pao:boato', ok: true, info: true, set: ['pao:meier'],
        reply: [{ who: 'meier', de: 'Kleiner? Herr Gruber sagt das. Ich habe nicht gemessen …', pt: 'Menores? O Herr Gruber diz isso. Eu não medi…' }] },
      { de: 'Äpfel, bitte.', pt: 'Maçãs, por favor.', ok: false, reply: [{ who: 'meier', de: 'Äpfel? Die hat Frau Yilmaz, nebenan.', pt: 'Maçãs? Quem tem é a Frau Yilmaz, ao lado.' }] },
      { de: 'Nein, danke.', pt: 'Não, obrigado.', ok: true, effect: 'fechar', reply: [{ who: 'meier', de: 'Schade. Bis bald!', pt: 'Pena. Até logo!' }] },
    ],
  },
  hoffmann_oi: {
    curriculo: ['de.can.apresentar-se', 'de.gram.perguntas-w', 'de.can.marcar-compromisso-e-desculpar-se'],
    lines: [
      { who: 'hoffmann', de: 'Hallo! Ich bin Jonas Hoffmann. Das ist Mia.', pt: 'Olá! Sou Jonas Hoffmann. Esta é a Mia.' },
      { who: 'hoffmann', de: 'Kennen wir uns? Ich bin Jonas. Jonas Hoffmann.', pt: 'A gente se conhece? Eu sou o Jonas. Jonas Hoffmann.', if: 'pista:jonas' },
    ],
    choices: [
      { de: 'Jonas? Das Boot?', pt: 'Jonas? O barco?', if: 'pista:jonas', ok: true, info: true, set: ['pista:schieber'],
        reply: [{ who: 'hoffmann', de: 'Das Boot? Oh! Ich habe den Schieber aufgemacht.', pt: 'O barco? Ah! Eu abri a comporta.' },
          { who: 'hoffmann', de: 'Zum Putzen. Das tut mir leid!', pt: 'Para limpar. Sinto muito!' }] },
      { de: 'Was machen Sie?', pt: 'O que o senhor faz?', ok: true, info: true, reply: [{ who: 'hoffmann', de: 'Ich mache Brezeln. Um eins hole ich Mia.', pt: 'Faço pretzels. À uma eu busco a Mia.' }] },
      { de: 'Hallo, Mia!', pt: 'Oi, Mia!', ok: true, producoes: ['Hallo Mia!', 'Guten Tag, Mia!'], effect: 'fechar', reply: [{ who: 'hoffmann', de: 'Sag Hallo, Mia!', pt: 'Diga oi, Mia!' }] },
      { de: 'Ich bin Mia.', pt: 'Eu sou a Mia.', ok: false, reply: [{ who: 'hoffmann', de: 'Nein, nein: sie ist Mia. Und Sie?', pt: 'Não, não: ela é a Mia. E você?' }] },
    ],
  },
  mia_oi: {
    curriculo: ['de.can.falar-de-hobbys', 'de.can.falar-de-preferencias-alimentares', 'de.can.falar-da-familia', 'de.gram.verbos-modais-basicos'],
    lines: [
      { who: 'mia', de: 'Hallo! Ich baue ein Boot. Für Samstag!', pt: 'Oi! Estou fazendo um barco. Para sábado!' },
      { who: 'mia', de: 'Papa hat das Wasser schnell gemacht!', pt: 'O papai deixou a água rápida. Ops!', if: 'pista:schieber' },
      { who: 'mia', de: 'Du hast ein Wanderbuch! Wie Joris!', pt: 'Você tem um caderno de viagem! Igual ao Joris!', if: 'wanderbuch' },
      { who: 'mia', de: 'Ich liebe Äpfel!', pt: 'Eu amo maçã!' },
    ],
    choices: [
      { de: 'Wie heißt das Boot?', pt: 'Como o barco se chama?', ok: true, info: true, reply: [{ who: 'mia', de: 'Freitag! Mein Boot heißt immer Freitag.', pt: 'Sexta-feira! Todos os meus barcos se chamam Sexta-feira.' }] },
      { de: 'Kann ich helfen?', pt: 'Posso ajudar?', ok: true, producoes: ['Ich helfe dir!', 'Ich kann helfen.'], set: ['mia:holz'], effect: 'fechar', reward: { xp: 10, friend: 'Mia' }, rewardOnce: 'mia:ajuda',
        reply: [{ who: 'mia', de: 'Ja! Ich brauche Holz. Joris hat Holz!', pt: 'Sim! Preciso de madeira. O Joris tem madeira!' }] },
      { de: 'Ein Brot?', pt: 'Um pão?', ok: false, reply: [{ who: 'mia', de: 'Nein! Kein Brot! Ein Boot!', pt: 'Não! Pão não! Um barco!' }] },
      { de: 'Bis Samstag, Mia!', pt: 'Até sábado, Mia!', ok: true, effect: 'fechar', reply: [{ who: 'mia', de: 'Bis Samstag! Dann ist Rennen!', pt: 'Até sábado! Aí tem corrida!' }] },
    ],
  },
}

const A2: Dialog = {
  joris_oi: {
    curriculo: ['de.can.falar-de-planos-profissionais'],
    lines: [
      { who: 'joris', de: 'Hallo! Du bist auch unterwegs, oder? Man sieht das an den Schuhen.', pt: 'Olá! Você também está na estrada, né? Dá para ver pelos sapatos.' },
      { who: 'joris', de: 'Mia braucht Holz für ihr Boot? Ich habe noch Reste, kein Problem.', pt: 'A Mia precisa de madeira para o barco? Ainda tenho sobras, sem problema.', if: 'mia:holz' },
    ],
    choices: [
      { de: 'Ja, ich bin hier, um Deutsch zu lernen.', pt: 'Sim, estou aqui para aprender alemão.', ok: true, set: ['wanderbuch', 'joris:sucht'], effect: 'fechar',
        producoes: ['Ich lerne hier Deutsch.', 'Ich reise und lerne Deutsch.'],
        reward: { item: 'wanderbuch', xp: 10, friend: 'Joris', provenance: joris }, rewardOnce: 'wanderbuch:ganho',
        reply: [
          { who: 'joris', de: 'Dann brauchst du ein Wanderbuch. Jeder Meister gibt dir einen Stempel. Meiner ist der erste!', pt: 'Então você precisa de um caderno de viagem. Cada mestre te dá um carimbo. O meu é o primeiro!' },
          { who: 'joris', de: 'Ich suche übrigens eine Werkstatt für ein paar Tage. Wenn du eine findest, sag Bescheid!', pt: 'Aliás, procuro uma oficina por uns dias. Se você achar uma, me avise!' },
        ] },
      { de: 'Was ist eine Walz?', pt: 'O que é uma Walz?', ok: true, info: true, reply: [{ who: 'joris', de: 'Drei Jahre und ein Tag unterwegs, von Meister zu Meister. Nach Hause darf ich nicht.', pt: 'Três anos e um dia na estrada, de mestre em mestre. Para casa não posso ir.' }] },
      { de: 'Hast du ein Boot verloren?', pt: 'Você perdeu um barco?', ok: false, reply: [{ who: 'joris', de: 'Ein Boot? Nein. Ich bin Zimmermann, ich baue Dächer, keine Boote.', pt: 'Um barco? Não. Sou carpinteiro, faço telhados, não barcos.' }] },
      { de: 'Gute Reise!', pt: 'Boa viagem!', ok: true, producoes: ['Bis bald, Joris!', 'Viel Glück auf der Reise!'], effect: 'fechar', reply: [{ who: 'joris', de: 'Danke, dir auch!', pt: 'Obrigado, para você também!' }] },
    ],
  },
  yilmaz_oi: {
    curriculo: ['de.gram.comparativo-e-superlativo'],
    lines: [
      { who: 'yilmaz', de: 'Guten Morgen! Schauen Sie mal: Die Äpfel kommen heute ganz frisch aus der Region!', pt: 'Bom dia! Olhe só: as maçãs chegaram hoje bem frescas da região!' },
      { who: 'yilmaz', de: 'Ein Zimmermann sucht eine Werkstatt? Frau Sommer hat eine, hinter dem Münster.', pt: 'Um carpinteiro procura oficina? A Frau Sommer tem uma, atrás do Münster.', if: 'joris:sucht' },
    ],
    choices: [
      { de: 'Ich nehme zwei Äpfel, bitte.', pt: 'Vou levar duas maçãs, por favor.', ok: true, cost: 120, producoes: ['Ich möchte zwei Äpfel.', 'Zwei Äpfel, bitte.'], set: ['pao:boato'], effect: 'fechar',
        reward: { item: 'apfel', provenance: apfel }, rewardOnce: 'apfel:ganho',
        reply: [
          { who: 'yilmaz', de: 'Eins zwanzig, bitte. Danke schön!', pt: 'Um e vinte, por favor. Muito obrigada!' },
          { who: 'yilmaz', de: 'Übrigens: Man sagt, die Brezeln von Frau Hug sind kleiner geworden.', pt: 'Aliás: dizem que os pretzels da Frau Hug ficaram menores.' },
          { who: 'yilmaz', de: 'Das glaube ich nicht!', pt: 'Nisso eu não acredito!' },
        ] },
      { de: 'Wo genau ist die Werkstatt?', pt: 'Onde fica exatamente a oficina?', if: 'joris:sucht', ok: true, info: true, set: ['pista:werkstatt'],
        reply: [{ who: 'yilmaz', de: 'Hinter dem Münster, in der Konviktstraße mit den Blumen. Sagen Sie, ich schicke Sie!', pt: 'Na Konviktstraße, a rua das flores. Diga que fui eu que mandei!' }] },
      { de: 'Haben Sie auch Käse?', pt: 'A senhora também tem queijo?', ok: false, reply: [{ who: 'yilmaz', de: 'Käse? Nein, ich habe nur Äpfel und Birnen. Käse hat Herr Meier, gleich nebenan.', pt: 'Queijo? Não, só tenho frutas. Queijo quem vende é o Herr Meier, logo ao lado.' }] },
      { de: 'Heute nicht, danke.', pt: 'Hoje não, obrigado.', ok: true, producoes: ['Nein, danke.', 'Vielleicht morgen.'], effect: 'fechar', reply: [{ who: 'yilmaz', de: 'Kein Problem. Schönen Tag noch!', pt: 'Sem problema. Tenha um bom dia!' }] },
    ],
  },
  meier_oi: {
    lines: [
      { who: 'meier', de: 'Guten Morgen! Dieser Käse passt gut zu Brot. Wollen Sie probieren?', pt: 'Bom dia! Este queijo da montanha combina bem com pão escuro. Quer provar?' },
      { who: 'meier', de: 'Ah, ein Wanderbuch! Mein Opa hatte auch so eins.', pt: 'Ah, um caderno de viagem! Meu avô também tinha um assim.', if: 'wanderbuch' },
    ],
    choices: [
      { de: 'Ja, gern. Der ist lecker!', pt: 'Sim, com prazer. É gostoso!', ok: true, producoes: ['Ja, bitte!', 'Gern, der ist gut!'], set: ['stammtisch:convite'], effect: 'fechar',
        reward: { item: 'bergkaese', provenance: kaese, friend: 'Herr Meier' }, rewardOnce: 'bergkaese:ganho',
        reply: [{ who: 'meier', de: 'Nicht wahr? Am Donnerstag sitzen wir in der Weinstube. Kommen Sie gern!', pt: 'Não é? Quinta à noite estamos na Weinstube. Apareça por lá!' }] },
      { de: 'Stimmt es, dass die Brezeln kleiner sind?', pt: 'É verdade que os pretzels estão menores?', if: 'pao:boato', ok: true, info: true, set: ['pao:meier'],
        reply: [{ who: 'meier', de: 'Kleiner? Na ja, Herr Gruber sagt das. Aber gemessen hat es keiner …', pt: 'Menores? Bem, o Herr Gruber afirma isso. Ninguém mediu…' }] },
      { de: 'Zwei Äpfel, bitte.', pt: 'Duas maçãs, por favor.', ok: false, reply: [{ who: 'meier', de: 'Äpfel? Da müssen Sie zu Frau Yilmaz, gleich nebenan.', pt: 'Maçãs? Aí o senhor tem que ir à Frau Yilmaz, logo ao lado.' }] },
      { de: 'Nein, danke, ein anderes Mal.', pt: 'Não, obrigado, outra vez.', ok: true, effect: 'fechar', reply: [{ who: 'meier', de: 'Schade! Bis zum nächsten Mal.', pt: 'Pena! Até a próxima.' }] },
    ],
  },
  hoffmann_oi: {
    curriculo: ['de.pron.umlauts-e-eszett'],
    lines: [
      { who: 'hoffmann', de: 'Hallo! Ich bin Jonas Hoffmann, und das ist meine Tochter Mia.', pt: 'Olá! Sou Jonas Hoffmann, e esta é minha filha Mia.' },
      { who: 'hoffmann', de: 'Sie schauen so … hat jemand meinen Namen gesagt? Jonas?', pt: 'O senhor me olha assim… alguém disse meu nome? Jonas?', if: 'pista:jonas' },
    ],
    choices: [
      { de: 'Hat Jonas das Boot geschubst?', pt: 'O Jonas empurrou o barco?', if: 'pista:jonas', ok: true, info: true, set: ['pista:schieber'],
        reply: [{ who: 'hoffmann', de: 'Geschubst? Nein! Ich habe am Morgen den Schieber am Bächle aufgemacht.', pt: 'Empurrou? Não! De manhã abri a comporta do Bächle.' },
          { who: 'hoffmann', de: 'Zum Putzen. Dann war das Wasser viel schneller. Das tut mir leid!', pt: 'Para limpar. Aí a água ficou bem mais rápida. Sinto muito!' }] },
      { de: 'Was machen Sie beruflich?', pt: 'Qual é a sua profissão?', ok: true, info: true, reply: [{ who: 'hoffmann', de: 'Ich verkaufe Brezeln hier am Markt.', pt: 'Vendo pretzels aqui na feira.' },
          { who: 'hoffmann', de: 'Um ein Uhr hole ich Mia von der Schule ab.', pt: 'À uma hora busco a Mia na escola.' }] },
      { de: 'Hallo, Mia! Freut mich!', pt: 'Oi, Mia! Prazer!', ok: true, producoes: ['Freut mich, Mia!', 'Hallo Mia, schön!'], effect: 'fechar', reply: [{ who: 'hoffmann', de: 'Mia, sag schön Hallo!', pt: 'Mia, diga oi direitinho!' }] },
      { de: 'Ich heiße Mia.', pt: 'Eu me chamo Mia.', ok: false, reply: [{ who: 'hoffmann', de: 'Nein, nein: Sie ist Mia. Und wie heißen Sie?', pt: 'Não, não: ela é a Mia. E como você se chama?' }] },
    ],
  },
  mia_oi: {
    lines: [
      { who: 'mia', de: 'Hallo! Ich baue ein Boot für das Rennen am Samstag!', pt: 'Oi! Estou fazendo um barco para a corrida de sábado!' },
      { who: 'mia', de: 'Papa hat das Wasser schneller gemacht. Deshalb war das Boot so schnell!', pt: 'O papai deixou a água mais rápida. Por isso o barco estava tão rápido!', if: 'pista:schieber' },
      { who: 'mia', de: 'Du hast ein Wanderbuch! Genau wie Joris!', pt: 'Você tem um caderno de viagem! Igualzinho ao Joris!', if: 'wanderbuch' },
      { who: 'mia', de: 'Weißt du was? Ich liebe Äpfel!', pt: 'Sabe de uma coisa? Eu amo maçã!' },
    ],
    choices: [
      { de: 'Wie heißt dein Boot?', pt: 'Como se chama o seu barco?', ok: true, info: true, reply: [{ who: 'mia', de: 'Freitag! Mein Boot heißt immer Freitag. Freitag ist der beste Tag.', pt: 'Sexta-feira! Todos os meus barcos se chamam Sexta-feira. Sexta é o melhor dia.' }] },
      { de: 'Soll ich dir helfen?', pt: 'Quer que eu te ajude?', ok: true, producoes: ['Ich helfe dir gern.', 'Kann ich dir helfen?'], set: ['mia:holz'], effect: 'fechar', reward: { xp: 10, friend: 'Mia' }, rewardOnce: 'mia:ajuda',
        reply: [{ who: 'mia', de: 'Ja! Ich brauche ein Stück Holz. Joris hat bestimmt welches!', pt: 'Sim! Preciso de um pedaço de madeira. O Joris com certeza tem!' }] },
      { de: 'Machst du Brot?', pt: 'Você faz pão?', ok: false, reply: [{ who: 'mia', de: 'Nein! Papa macht Brezeln. Ich baue Boote!', pt: 'Não! O papai faz pretzels. Eu faço barcos!' }] },
      { de: 'Viel Glück am Samstag!', pt: 'Boa sorte no sábado!', ok: true, effect: 'fechar', reply: [{ who: 'mia', de: 'Danke! Kommst du zum Rennen?', pt: 'Obrigada! Você vem à corrida?' }] },
    ],
  },
}

const B1: Dialog = {
  joris_oi: {
    lines: [
      { who: 'joris', de: 'Hallo! Du bist auch unterwegs, oder? Das sieht man an den Schuhen und an deinem Blick auf die Schilder.', pt: 'Olá! Você também está na estrada, né? Dá para ver pelos sapatos e pelo olhar nas placas.' },
      { who: 'joris', de: 'Die Kleine mit dem Boot braucht Holz? Ich habe noch Reste, die gebe ich ihr gern.', pt: 'A pequena do barco precisa de madeira? Ainda tenho retalhos, dou com prazer.', if: 'mia:holz' },
    ],
    choices: [
      { de: 'Ja, ich reise und will hier richtig Deutsch lernen.', pt: 'Sim, estou viajando e quero aprender alemão de verdade aqui.', ok: true, set: ['wanderbuch', 'joris:sucht'], effect: 'fechar',
        producoes: ['Ich bin hier, um Deutsch zu lernen.', 'Ich lerne unterwegs Deutsch.'],
        reward: { item: 'wanderbuch', xp: 10, friend: 'Joris', provenance: joris }, rewardOnce: 'wanderbuch:ganho',
        reply: [
          { who: 'joris', de: 'Dann gehört dir ein Wanderbuch. Wer dir etwas zeigt, setzt einen Stempel hinein. Meiner ist der erste!', pt: 'Então você merece um caderno de viagem. Quem te ensinar algo põe um carimbo nele. O meu é o primeiro!' },
          { who: 'joris', de: 'Ich brauche übrigens für ein paar Tage eine Werkstatt. Falls du von einer hörst, gib mir Bescheid.', pt: 'Aliás, preciso de uma oficina por uns dias. Se ouvir falar de uma, me avise.' },
        ] },
      { de: 'Und warum darfst du nicht nach Hause?', pt: 'E por que você não pode ir para casa?', ok: true, info: true, reply: [{ who: 'joris', de: 'So ist die Regel: drei Jahre und ein Tag unterwegs, und nie in die Nähe von zu Hause.', pt: 'Assim manda a Walz: três anos e um dia, e nunca a menos de cinquenta quilômetros de casa.' }] },
      { de: 'Suchst du auch das Boot im Bächle?', pt: 'Você também procura o barco no Bächle?', ok: false, reply: [{ who: 'joris', de: 'Das Boot? Nein, ich bin Zimmermann. Aber Boote bauen könnte ich, wenn es sein muss.', pt: 'O barco? Não, sou carpinteiro. Mas fazer barcos eu saberia, se fosse preciso.' }] },
      { de: 'Schön, dich kennenzulernen. Gute Reise!', pt: 'Prazer em te conhecer. Boa viagem!', ok: true, producoes: ['Freut mich, Joris. Bis bald!'], effect: 'fechar', reply: [{ who: 'joris', de: 'Dich auch! Man sieht sich, Freiburg ist klein.', pt: 'Igualmente! A gente se vê, Freiburg é pequena.' }] },
    ],
  },
  yilmaz_oi: {
    lines: [
      { who: 'yilmaz', de: 'Guten Morgen! An Markttagen stehe ich um halb fünf auf, aber dafür sind die Äpfel ganz frisch aus der Region.', pt: 'Bom dia! Em dia de feira levanto às quatro e meia, mas em compensação as maçãs vêm fresquinhas da região.' },
      { who: 'yilmaz', de: 'Ein Zimmermann sucht eine Werkstatt? Frau Sommer hat eine hinter dem Münster. Sie hätte bestimmt Platz.', pt: 'Um carpinteiro procura oficina? A Frau Sommer, relojoeira atrás do Münster, com certeza teria espaço.', if: 'joris:sucht' },
    ],
    choices: [
      { de: 'Ich hätte gern zwei Äpfel, bitte.', pt: 'Eu queria duas maçãs, por favor.', ok: true, cost: 120, producoes: ['Zwei Äpfel, bitte.', 'Ich möchte zwei Äpfel.', 'Könnte ich zwei Äpfel haben?'], set: ['pao:boato'], effect: 'fechar',
        reward: { item: 'apfel', provenance: apfel }, rewardOnce: 'apfel:ganho',
        reply: [
          { who: 'yilmaz', de: 'Eins zwanzig. Und nehmen Sie das hier mit, eine Birne schenke ich Ihnen.', pt: 'Um e vinte. E leve isto, uma pera é por conta da casa.' },
          { who: 'yilmaz', de: 'Haben Sie es schon gehört? Angeblich sind die Brezeln von Frau Hug kleiner geworden. Ich glaube kein Wort davon.', pt: 'Já ouviu? Dizem que os pretzels da Frau Hug ficaram menores. Não acredito em uma palavra.' },
        ] },
      { de: 'Wie finde ich die Werkstatt von Frau Sommer?', pt: 'Como encontro a oficina da Frau Sommer?', if: 'joris:sucht', ok: true, info: true, set: ['pista:werkstatt'],
        reply: [{ who: 'yilmaz', de: 'Gehen Sie hinter dem Münster in die Konviktstraße, die mit den Blumen. Sagen Sie einfach, ich hätte Sie geschickt.', pt: 'Vá por trás do Münster até a Konviktstraße, a das glicínias. Diga só que fui eu que mandei.' }] },
      { de: 'Was kostet der Käse?', pt: 'Quanto custa o queijo?', ok: false, reply: [{ who: 'yilmaz', de: 'Käse? Da sind Sie bei mir falsch. Herr Meier nebenan hat den besten.', pt: 'Queijo da montanha? Aqui o senhor errou. O Herr Meier, ao lado, tem o melhor.' }] },
      { de: 'Heute nicht, aber danke!', pt: 'Hoje não, mas obrigado!', ok: true, producoes: ['Nein, danke, vielleicht morgen.'], effect: 'fechar', reply: [{ who: 'yilmaz', de: 'Gern! Morgen ist wieder Markt.', pt: 'De nada! Amanhã tem feira de novo.' }] },
    ],
  },
  meier_oi: {
    lines: [
      { who: 'meier', de: 'Guten Morgen! Das Wetter wird heute besser, als man sagt. Probieren Sie mal meinen Käse!', pt: 'Bom dia! Então, pois é, o tempo hoje vai ficar melhor do que a previsão diz. Prove o queijo da montanha!' },
      { who: 'meier', de: 'Ein Wanderbuch! Mein Opa war auch auf der Walz, als junger Mann, bis nach Wien.', pt: 'Um caderno de viagem! Meu avô também andou pela estrada, como padeiro, até Viena.', if: 'wanderbuch' },
    ],
    choices: [
      { de: 'Sehr gern. Der schmeckt kräftig!', pt: 'Com muito prazer. Tem sabor forte!', ok: true, producoes: ['Gern, der schmeckt gut!', 'Ja, sehr lecker!'], set: ['stammtisch:convite'], effect: 'fechar',
        reward: { item: 'bergkaese', provenance: kaese, friend: 'Herr Meier' }, rewardOnce: 'bergkaese:ganho',
        reply: [{ who: 'meier', de: 'Sag ich doch! Am Donnerstag sitzen wir in der Weinstube am Bächle. Kommen Sie dazu, da hört man alles aus der Stadt.', pt: 'Eu não disse? Quinta à noite estamos na Weinstube am Bächle. Venha junto, lá se ouve tudo o que acontece na cidade.' }] },
      { de: 'Ist an dem Gerücht über die Brezeln etwas dran?', pt: 'Tem algo de verdade no boato dos pretzels?', if: 'pao:boato', ok: true, info: true, set: ['pao:meier'],
        reply: [{ who: 'meier', de: 'Herr Gruber ist ganz sicher. Gemessen hat es aber niemand. Am Münster kann man Brot doch messen …', pt: 'Bem, o Herr Gruber afirma com toda a convicção. Mas ninguém mediu. No Münster tem umas medidas antigas de pão…' }] },
      { de: 'Verkaufen Sie auch Äpfel?', pt: 'O senhor vende maçãs também?', ok: false, reply: [{ who: 'meier', de: 'Äpfel? Nein, die hat Frau Yilmaz, gleich nebenan. Ich bleibe beim Käse.', pt: 'Frutas? Não, esse é o reino da Frau Yilmaz, logo ao lado. Eu fico com o queijo.' }] },
      { de: 'Vielleicht ein anderes Mal, danke.', pt: 'Talvez outra hora, obrigado.', ok: true, producoes: ['Heute nicht, danke.'], effect: 'fechar', reply: [{ who: 'meier', de: 'Gern! Ich bin jeden Morgen hier, nur am Sonntag nicht.', pt: 'Quando quiser! Estou aqui toda manhã, só no domingo não.' }] },
    ],
  },
  hoffmann_oi: {
    lines: [
      { who: 'hoffmann', de: 'Hallo! Jonas Hoffmann, und die junge Dame hier ist meine Tochter Mia.', pt: 'Olá! Jonas Hoffmann, e a mocinha aqui é minha filha Mia.' },
      { who: 'hoffmann', de: 'Sie sehen mich an, als hätte jemand über mich gesprochen. Ging es um einen Jonas?', pt: 'O senhor me olha como se alguém tivesse falado de mim. Era sobre um Jonas?', if: 'pista:jonas' },
    ],
    choices: [
      { de: 'Jemand sagt, Jonas hätte das Boot geschubst.', pt: 'Alguém diz que o Jonas empurrou o barco.', if: 'pista:jonas', ok: true, info: true, set: ['pista:schieber'],
        reply: [{ who: 'hoffmann', de: 'Geschubst? Oh nein. Ich habe heute früh den Schieber am Bächle geöffnet, wegen der Blätter.', pt: 'Empurrou? Ah, não. Hoje cedo abri a comporta do Bächle, por causa das folhas.' },
          { who: 'hoffmann', de: 'Danach war das Wasser viel schneller. Das war wohl mein Fehler.', pt: 'Depois a água ficou bem mais rápida. Deve ter sido culpa minha.' }] },
      { de: 'Und was machen Sie hier auf dem Markt?', pt: 'E o que o senhor faz aqui na feira?', ok: true, info: true, reply: [{ who: 'hoffmann', de: 'Ich verkaufe hier Brezeln. Um ein Uhr mache ich Schluss und hole Mia von der Schule ab.', pt: 'Tenho a banca de pretzel. À uma hora encerro e busco a Mia na escola.' }] },
      { de: 'Freut mich, Mia!', pt: 'Prazer, Mia!', ok: true, producoes: ['Hallo Mia, freut mich!'], effect: 'fechar', reply: [{ who: 'hoffmann', de: 'Mia, sag schön Hallo!', pt: 'Mia, diga oi direitinho!' }] },
      { de: 'Ich gehöre zur Familie von Frau Hug.', pt: 'Sou da família da Frau Hug.', ok: false, reply: [{ who: 'hoffmann', de: 'Zur Familie Hug? Das wüsste ich! Ihre Enkelin ist Lena. Und wer sind Sie?', pt: 'Da família Hug? Eu saberia! A neta dela é a Lena. E quem é você?' }] },
    ],
  },
  mia_oi: {
    lines: [
      { who: 'mia', de: 'Hallo! Am Samstag ist das Bächleboot-Rennen, und mein Boot ist noch nicht fertig!', pt: 'Oi! Sábado é a corrida de barquinhos do Bächle, e o meu barco ainda não está pronto!' },
      { who: 'mia', de: 'Papa hat den Schieber aufgemacht, deshalb war das Boot weg. Jetzt ist er ein bisschen traurig.', pt: 'O papai abriu a comporta, por isso o barco foi embora. Ele está meio envergonhado.', if: 'pista:schieber' },
      { who: 'mia', de: 'Ist das ein Wanderbuch? Joris hat auch so eins, voller Stempel!', pt: 'Isso é um caderno de viagem? O Joris também tem um, cheio de carimbos!', if: 'wanderbuch' },
    ],
    choices: [
      { de: 'Hat dein Boot einen Namen?', pt: 'Seu barco tem nome?', ok: true, info: true, reply: [{ who: 'mia', de: 'Klar: Freitag! Mein Boot heißt immer Freitag, weil man am Freitag nach Hause kommt.', pt: 'Claro: Sexta-feira! Todos os meus barcos se chamam assim, porque sexta é o dia de voltar para casa.' }] },
      { de: 'Was fehlt dir noch? Ich helfe dir.', pt: 'O que ainda te falta? Eu te ajudo.', ok: true, producoes: ['Kann ich dir helfen?', 'Was brauchst du noch?'], set: ['mia:holz'], effect: 'fechar', reward: { xp: 10, friend: 'Mia' }, rewardOnce: 'mia:ajuda',
        reply: [{ who: 'mia', de: 'Ein langes Stück Holz für mein Boot. Frag Joris, der Zimmermann hat immer Holz dabei!', pt: 'Um pedaço reto de madeira para o mastro. Pergunta ao Joris, o carpinteiro sempre tem sobras!' }] },
      { de: 'Hilfst du deinem Papa mit den Brezeln?', pt: 'Você ajuda seu pai com os pretzels?', ok: false, reply: [{ who: 'mia', de: 'Manchmal. Aber jetzt geht es um mein Boot, nicht um Brezeln!', pt: 'Às vezes. Mas agora o assunto é meu barco, não pretzel!' }] },
      { de: 'Ich drücke dir die Daumen für Samstag!', pt: 'Vou torcer por você no sábado!', ok: true, effect: 'fechar', reply: [{ who: 'mia', de: 'Danke! Du kommst doch zum Rennen, oder?', pt: 'Obrigada! Você vem à corrida, né?' }] },
    ],
  },
}

// Ordem na tela: o erro plausível vem primeiro e a curiosidade depois, para o clique às cegas
// no primeiro botão reformular em vez de concluir (teste do turista, `npm run turista`).
const ordenar = (d: Dialog): Dialog => Object.fromEntries(Object.entries(d).map(([id, n]) => [id, {
  ...n, choices: [...n.choices].sort((a, b) => rank(a) - rank(b)),
}]))
const rank = (c: { ok: boolean; info?: boolean }) => (!c.ok ? 0 : c.info ? 1 : 2)

export const MORADORES: Record<Level, Dialog> = { A1: ordenar(A1), A2: ordenar(A2), B1: ordenar(B1) }
