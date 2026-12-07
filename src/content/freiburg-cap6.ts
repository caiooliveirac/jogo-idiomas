// Capítulo 6 do enredo de Freiburg (vault roteiro/enredo-freiburg.md): o que volta e o que se constrói.
// - Stammtisch toda quinta à noite, com quatro assuntos que giram pelas semanas (`semana:0..3`).
// - Projeto de vários dias na oficina da Sommer: medir, serrar e pintar o seu próprio barco (um passo por dia).
// - A bicicleta de café do Nico: a Sommer consertou a corrente, o Opa Vogt faz a caixa, e o Nico vira o café da manhã.
// Só dados (T-06). Palavras que voltam (régua): messen, Holz, Werkstatt, Boot, Fahrrad, Kaffee, Milch, Donnerstag.
import type { Dialog, Level } from '../core/types.ts'

const barco = { city: 'freiburg', npc: 'Frau Sommer', story: 'O seu próprio barquinho, medido, serrado e pintado na oficina da Frau Sommer, um passo por dia.' }
const kaffee = { city: 'freiburg', npc: 'Nico', story: 'O primeiro café da bicicleta do Nico: a corrente da Sommer, a caixa do Opa Vogt.' }

type N = Dialog[string]
const porNivel = (nivel: Level, a1: string, a2: string, b1: string) => (nivel === 'A1' ? a1 : nivel === 'A2' ? a2 : b1)

/** Stammtisch: quatro assuntos que giram pelas semanas (`semana:0..3`): futebol, a Walz do Opa Vogt,
 *  a adivinha da Martina e o domingo no Schauinsland. "Prost!" sempre serve para sair. */
const quinta = (n: Level): N => ({
  curriculo: ['de.can.falar-de-esporte-e-competicoes', 'de.can.falar-de-festas-e-tradicoes', 'de.can.relatar-passado-e-justificar', 'de.can.falar-do-tempo-e-clima'],
  lines: [
    { who: 'seidel', de: porNivel(n, 'Donnerstag! Setzen Sie sich!', 'Es ist Donnerstag! Setzen Sie sich zu uns.', 'Es ist wieder Donnerstag! Setzen Sie sich, Ihr Platz ist frei.'), pt: 'É quinta! Sente-se com a gente.' },
    // semana 0: futebol
    { who: 'meier', if: 'semana:0', de: porNivel(n, 'Am Samstag spielt der SC Freiburg.', 'Am Samstag spielt der SC Freiburg. Ich sage: zwei zu eins!', 'Am Samstag spielt der SC Freiburg, und ich sage: zwei zu eins für uns!'), pt: 'No sábado o SC Freiburg joga. Eu digo: dois a um!' },
    { who: 'seidel', if: 'semana:0', de: porNivel(n, 'Ich sage: eins zu eins. Und Sie?', 'Und ich sage: eins zu eins. Und Sie?', 'Und ich wette: eins zu eins. Was sagen Sie?'), pt: 'E eu digo: um a um. E você?' },
    // semana 1: a Walz do Opa Vogt
    { who: 'vogt', if: 'semana:1', de: porNivel(n, 'Heute erzähle ich von Wien.', 'Heute erzähle ich, wie ich in Wien ein Dach gebaut habe.', 'Heute erzähle ich, wie ich auf der Walz in Wien ein Dach gebaut habe.'), pt: 'Hoje conto como construí um telhado em Viena, na Walz.' },
    { who: 'vogt', if: ['semana:1', 'rev:sägen'], de: porNivel(n, 'Ich habe jeden Tag Holz gesägt!', 'In Wien habe ich jeden Tag Holz gesägt.', 'In Wien habe ich jeden Tag Holz gesägt, von morgens bis abends.'), pt: 'Em Viena serrei madeira todo dia.' },
    { who: 'vogt', if: 'semana:1', de: porNivel(n, 'Es war Winter. Sehr kalt!', 'Es war Winter und sehr kalt. Wir hatten nur Brot und Käse.', 'Es war Winter, sehr kalt, und wir hatten drei Wochen lang nur Brot und Käse.'), pt: 'Era inverno, muito frio, e só tínhamos pão e queijo.' },
    // semana 2: a adivinha da Martina
    { who: 'seidel', if: 'semana:2', de: porNivel(n, 'Ein Rätsel! Es hat Zähne.', 'Heute ein Rätsel: Es hat viele Zähne, aber es beißt nicht.', 'Heute gibt es ein Rätsel: Es hat viele Zähne, aber es beißt nie. Was ist das?'), pt: 'Uma adivinha: tem muitos dentes, mas não morde. O que é?' },
    { who: 'seidel', if: 'semana:2', de: porNivel(n, 'Aber es beißt nicht. Was ist das?', 'Was ist das?', 'Herr Meier weiß es schon wieder nicht.'), pt: 'O que é?' },
    // semana 3: o domingo no Schauinsland
    { who: 'meier', if: 'semana:3', de: porNivel(n, 'Am Sonntag waren wir am Berg.', 'Am Sonntag waren wir auf dem Schauinsland.', 'Letzten Sonntag waren wir auf dem Schauinsland, über tausend Meter hoch.'), pt: 'Domingo passado subimos o Schauinsland.' },
    { who: 'meier', if: 'semana:3', de: porNivel(n, 'Es hat geschneit!', 'Oben hat es geschneit, unten war Sonne!', 'Oben hat es geschneit, und unten in Freiburg war Sonne. Typisch!'), pt: 'Lá em cima nevou, e embaixo fazia sol!' },
  ],
  choices: [
    { de: porNivel(n, 'Ich möchte ein Brot.', 'Ich hätte gern ein Brot.', 'Könnte ich hier ein Brot bekommen?'), pt: 'Eu queria um pão.', ok: false,
      reply: [{ who: 'seidel', de: porNivel(n, 'Brot? Hier ist Stammtisch!', 'Brot hat Frau Hug. Hier ist Stammtisch!', 'Brot gibt es bei Frau Hug. Heute Abend ist Stammtisch!'), pt: 'Pão é com a Frau Hug. Hoje é Stammtisch!' }] },
    { de: porNivel(n, 'Ich sage: zwei zu null!', 'Ich sage: zwei zu null für Freiburg!', 'Ich wette: zwei zu null für Freiburg!'), pt: 'Eu digo: dois a zero para o Freiburg!', if: 'semana:0', ok: true,
      producoes: ['Zwei zu null!', 'Ich sage: eins zu null.', 'Drei zu eins!'], effect: 'fechar', reward: { friend: 'Herr Meier', xp: 10 },
      reply: [{ who: 'meier', de: porNivel(n, 'Ha! Wir sehen am Samstag!', 'Ha! Mal sehen, wer am Samstag recht hat!', 'Ha! Am Samstag sehen wir, wer recht hat. Wer verliert, zahlt die Runde!'), pt: 'Rá! No sábado a gente vê quem tem razão!' }] },
    { de: porNivel(n, 'Wie lange waren Sie in Wien?', 'Wie lange waren Sie in Wien?', 'Wie lange sind Sie damals in Wien geblieben?'), pt: 'Quanto tempo o senhor ficou em Viena?', if: 'semana:1', ok: true, info: true,
      reply: [{ who: 'vogt', de: porNivel(n, 'Drei Monate!', 'Drei Monate. Dann ging die Walz weiter.', 'Drei Monate. Dann ging die Walz weiter, nach Salzburg.'), pt: 'Três meses. Depois a Walz continuou.' }] },
    { de: porNivel(n, 'Erzählen Sie weiter!', 'Bitte erzählen Sie weiter!', 'Bitte erzählen Sie weiter, das ist spannend!'), pt: 'Conte mais!', if: 'semana:1', ok: true,
      producoes: ['Und dann?', 'Was ist dann passiert?'], effect: 'fechar', reward: { friend: 'Herr Vogt', xp: 10 },
      reply: [{ who: 'vogt', de: porNivel(n, 'In vier Wochen! Prost!', 'Das erzähle ich in vier Wochen. Prost!', 'Den Rest erzähle ich in vier Wochen. Jetzt erst mal: Prost!'), pt: 'O resto eu conto daqui a quatro semanas. Saúde!' }] },
    { de: porNivel(n, 'Ein Hund!', 'Ein Hund?', 'Vielleicht ein Hund?'), pt: 'Um cachorro!', if: 'semana:2', ok: false,
      reply: [{ who: 'seidel', de: porNivel(n, 'Nein! Ein Hund beißt!', 'Nein, ein Hund beißt doch! Noch einmal.', 'Nein, ein Hund beißt doch manchmal! Noch ein Versuch.'), pt: 'Não, cachorro morde! Tente de novo.' }] },
    { de: porNivel(n, 'Ein Kamm!', 'Ein Kamm!', 'Das ist ein Kamm!'), pt: 'Um pente!', if: 'semana:2', ok: true, producoes: ['Ein Kamm.', 'Der Kamm!', 'Tolles Rätsel, ein Kamm!', 'Ein Kamm hat Zähne!', 'Ein Kamm, er hat Zähne!'], effect: 'fechar', reward: { friend: 'Martina Seidel', xp: 10 },
      reply: [{ who: 'seidel', de: porNivel(n, 'Richtig! Prost!', 'Richtig, ein Kamm! Herr Meier, hören Sie das?', 'Richtig, ein Kamm! Herr Meier, sehen Sie: Unser Gast ist schneller als Sie!'), pt: 'Certo, um pente! Herr Meier, viu só?' }] },
    { de: porNivel(n, 'Ist der Berg hoch?', 'Wie hoch ist der Schauinsland?', 'Wie hoch ist der Schauinsland eigentlich?'), pt: 'Quão alto é o Schauinsland?', if: 'semana:3', ok: true, info: true,
      reply: [{ who: 'meier', de: porNivel(n, 'Sehr hoch! Über tausend Meter.', 'Über tausend Meter! Man fährt mit der Bahn hoch.', 'Über tausend Meter. Hoch fährt man mit der Bahn.'), pt: 'Mais de mil metros. Sobe-se de trem (teleférico).' }] },
    { de: porNivel(n, 'Toll! Es hat geschneit!', 'Toll, oben hat es geschneit!', 'Wirklich? Oben hat es geschneit und unten war Sonne!'), pt: 'Demais, lá em cima nevou!', if: 'semana:3', ok: true,
      producoes: ['Es hat geschneit!', 'Oben hat es geschneit!', 'Am Berg schneit es schon!'], effect: 'fechar', reward: { friend: 'Herr Meier', xp: 10 },
      reply: [{ who: 'meier', de: porNivel(n, 'Ja! Oben kalt, unten Sonne. Prost!', 'Ja, oben hat es geschneit, unten war Sonne! Prost!', 'Ja, genau! Oben hat es geschneit und unten war Sonne. Prost!'), pt: 'Sim, lá em cima nevou e embaixo fez sol! Saúde!' }] },
    { de: 'Prost!', pt: 'Saúde!', ok: true, producoes: ['Prost, alle zusammen!', 'Zum Wohl!'], effect: 'fechar', reward: { xp: 5 },
      reply: [{ who: 'seidel', de: porNivel(n, 'Prost! Bis Donnerstag!', 'Prost! Bis nächsten Donnerstag!', 'Prost! Und bis nächsten Donnerstag, gleiche Zeit!'), pt: 'Saúde! Até a próxima quinta!' }] },
  ],
})

/** Café do Nico, todo dia: com ou sem leite (o "ohne" que serve para tudo). */
const cafe = (n: Level): N => ({
  curriculo: ['de.can.pedir-comida-e-bebida', 'de.gram.conectores-und-oder-aber', 'de.gram.preposicao-ohne-acusativo', 'de.can.entender-elogios-e-reagir'],
  lines: [
    { who: 'nico', de: porNivel(n, 'Hallo! Einen Kaffee?', 'Hallo! Einen Kaffee vom Fahrrad?', 'Hallo! Einen frischen Kaffee vom Fahrrad?'), pt: 'Oi! Um café da bicicleta?' },
    { who: 'nico', if: 'semana:3', de: porNivel(n, 'Kalt! Am Berg hat es geschneit.', 'Kalt heute! Oben am Berg hat es geschneit.', 'Kalt heute! Oben auf dem Schauinsland hat es geschneit, sagt Herr Meier.'), pt: 'Que frio! Lá em cima no morro nevou.' },
    { who: 'nico', if: 'elo:de:bronze', de: porNivel(n, 'Dein Deutsch ist super!', 'Dein Deutsch ist richtig gut geworden!', 'Wow, dein Deutsch ist richtig gut geworden, seit du hier bist!'), pt: 'Seu alemão ficou muito bom!' },
    { who: 'nico', de: porNivel(n, 'Mit Milch oder ohne?', 'Mit Milch oder ohne Milch?', 'Wie immer? Mit Milch oder lieber ohne?'), pt: 'Com leite ou sem?' },
  ],
  choices: [
    { de: porNivel(n, 'Einen Käse, bitte.', 'Einen Käse, bitte.', 'Haben Sie auch Käse?'), pt: 'Um queijo, por favor.', ok: false, reply: [{ who: 'nico', de: 'Käse? Ich habe nur Kaffee!', pt: 'Queijo? Só tenho café!' }] },
    { de: 'Mit Milch, bitte.', pt: 'Com leite, por favor.', ok: true, cost: 150, producoes: ['Einen Kaffee mit Milch.', 'Mit Milch, danke.'], effect: 'fechar', reward: { item: 'kaffee' },
      reply: [{ who: 'nico', de: 'Bitte schön! Bis morgen!', pt: 'Aqui está! Até amanhã!' }] },
    { de: 'Ohne Milch, bitte.', pt: 'Sem leite, por favor.', ok: true, cost: 150, producoes: ['Einen Kaffee ohne Milch.', 'Schwarz, bitte.'], effect: 'fechar', reward: { item: 'kaffee' },
      reply: [{ who: 'nico', de: 'Schwarz, wie Joris! Bis morgen!', pt: 'Preto, como o Joris! Até amanhã!' }] },
    { de: 'Heute ohne Hilfe!', pt: 'Hoje sem ajuda!', ok: true, next: 'nico_ohne', producoes: ['Ohne Hilfe, bitte.', 'Heute ohne Hilfe, bitte.'] },
    { de: 'Heute nicht, danke.', pt: 'Hoje não, obrigado.', ok: true, producoes: ['Nein, danke.'], effect: 'fechar', reply: [{ who: 'nico', de: 'Okay! Bis morgen!', pt: 'Tá! Até amanhã!' }] },
  ],
})

const nicoSemAjuda = (n: Level): N => ({
  curriculo: ['de.can.falar-de-transporte', 'de.can.falar-de-oficina-e-conserto', 'de.gram.praeteritum-haben-e-sein', 'de.can.falar-de-aprendizagem-e-duvidas'],
  semGlosa: true,
  lines: [
    { who: 'nico', de: porNivel(n, 'Gut, ohne Hilfe!', 'Super, heute ohne Hilfe!', 'Sehr gut, heute versuchen wir es ohne Hilfe!'), pt: 'Ótimo, hoje sem ajuda!' },
    { who: 'nico', de: porNivel(n, 'Was war am Fahrrad kaputt?', 'Weißt du noch, was an meinem Fahrrad kaputt war?', 'Weißt du noch, welches Teil an meinem Fahrrad kaputt war?'), pt: 'Você lembra o que quebrou na minha bicicleta?' },
  ],
  choices: [
    { de: 'Die Brezel!', pt: 'O pretzel!', ok: false,
      reply: [{ who: 'nico', de: porNivel(n, 'Brezel? Nein! Am Fahrrad!', 'Die Brezel? Nein, am Fahrrad! Frau Sommer hat es repariert.', 'Die Brezel? Nein! Etwas am Fahrrad, Frau Sommer hat es repariert.'), pt: 'O pretzel? Não, algo na bicicleta! A Frau Sommer consertou.' }] },
    { de: 'Die …!', pt: 'A …!', ok: true, cost: 150,
      producoes: ['Die Kette.', 'Die Kette!', 'Die Kette war kaputt.', 'Die Kette war ab.', 'Deine Kette war kaputt.', 'Frau Sommer hat die Kette repariert.'],
      set: ['nico:ohne'], effect: 'fechar', reward: { item: 'kaffee' },
      reply: [{ who: 'nico', de: porNivel(n, 'Richtig, die Kette! Hier, dein Kaffee!', 'Richtig, die Kette! Hier ist dein Kaffee, bis morgen!', 'Genau, die Kette! Hier ist dein Kaffee, bis morgen!'), pt: 'Isso, a corrente! Aqui está seu café, até amanhã!' }] },
    { de: 'Ich weiß es nicht mehr.', pt: 'Não lembro mais.', ok: true, cost: 150, effect: 'fechar', reward: { item: 'kaffee' },
      reply: [{ who: 'nico', de: porNivel(n, 'Kein Problem: die Kette! Hier, dein Kaffee.', 'Kein Problem: Es war die Kette. Hier, dein Kaffee!', 'Kein Problem: Es war die Kette. Hier ist dein Kaffee, bis morgen!'), pt: 'Sem problema: era a corrente. Aqui está seu café!' }] },
  ],
})

const vogtSemAjuda = (n: Level): N => ({
  curriculo: ['de.can.falar-da-familia', 'de.gram.artigos-possessivos', 'de.can.falar-de-aprendizagem-e-duvidas', 'de.gram.preposicao-ohne-acusativo'],
  semGlosa: true,
  lines: [
    { who: 'vogt', de: porNivel(n, 'Gut, ohne Hilfe!', 'Sehr gut, heute ohne Hilfe!', 'Sehr gut, dann sprechen wir heute ohne Hilfe!'), pt: 'Muito bem, hoje sem ajuda!' },
    { who: 'vogt', de: porNivel(n, 'Die Kiste mache ich. Wer ist Lena für mich?', 'Die Kiste für Nico mache ich gern. Wer ist Lena für mich?', 'Die Kiste aus Holz mache ich gern. Sagen Sie: Wer ist Lena für mich?'), pt: 'Faço a caixa com prazer. Quem é a Lena para mim?' },
  ],
  choices: [
    { de: 'Ihre Oma!', pt: 'Sua avó!', ok: false,
      reply: [{ who: 'vogt', de: porNivel(n, 'Haha, nein! Ich bin ihr Opa!', 'Haha, nein! Ich bin ihr Opa. Was ist sie für mich?', 'Haha, nein! Ich bin doch ihr Opa. Was ist sie für mich?'), pt: 'Haha, não! Eu sou o avô dela. O que ela é minha?' }] },
    { de: 'Ihre …!', pt: 'Sua …!', ok: true,
      producoes: ['Ihre Enkelin.', 'Ihre Enkelin!', 'Lena ist Ihre Enkelin.', 'Sie ist Ihre Enkelin.', 'Die Enkelin.', 'Eine Enkelin.'],
      set: ['vogt:kiste', 'vogt:ohne'], effect: 'fechar', reward: { friend: 'Herr Vogt', xp: 10 }, rewardOnce: 'vogt:kiste:xp',
      reply: [{ who: 'vogt', de: porNivel(n, 'Richtig, meine Enkelin! Morgen ist die Kiste fertig.', 'Richtig, meine Enkelin! Morgen ist die Kiste fertig.', 'Genau, meine Enkelin! Und morgen ist die Kiste für Nico fertig.'), pt: 'Isso, minha neta! Amanhã a caixa fica pronta.' }] },
    { de: 'Ich weiß es nicht mehr.', pt: 'Não lembro mais.', ok: true,
      set: ['vogt:kiste'], effect: 'fechar', reward: { friend: 'Herr Vogt', xp: 10 }, rewardOnce: 'vogt:kiste:xp',
      reply: [{ who: 'vogt', de: porNivel(n, 'Kein Problem: meine Enkelin! Die Kiste ist morgen fertig.', 'Kein Problem: Lena ist meine Enkelin. Die Kiste ist morgen fertig.', 'Kein Problem: Lena ist meine Enkelin. Morgen ist die Kiste fertig.'), pt: 'Sem problema: a Lena é minha neta. Amanhã a caixa fica pronta.' }] },
  ],
})

const capitulo = (n: Level): Dialog => ({
  seidel_qui: quinta(n),
  nico_dia: cafe(n),
  nico_ohne: nicoSemAjuda(n),
  vogt_ohne: vogtSemAjuda(n),
  sommer_c2: {
    curriculo: ['de.can.falar-do-dia-de-trabalho', 'de.can.apresentar-um-tema-curto', 'de.can.entender-e-dizer-horas', 'de.gram.preposicao-ohne-acusativo'],
    lines: [
      { who: 'sommer', de: porNivel(n, 'Heute bauen wir ein Boot. Für Sie!', 'Heute bauen wir Ihr eigenes Boot.', 'Heute fangen wir mit Ihrem eigenen Boot an. Ein Schritt pro Tag.'), pt: 'Hoje começamos o seu próprio barco. Um passo por dia.' },
      { who: 'sommer', de: porNivel(n, 'Ohne Kaffee arbeite ich nicht!', 'Ohne Kaffee kann ich nicht arbeiten.', 'Ohne meinen Kaffee am Morgen kann ich nicht arbeiten, wissen Sie.'), pt: 'Sem café eu não trabalho!' },
      { who: 'sommer', de: porNivel(n, 'Was machen wir zuerst?', 'Was machen wir zuerst?', 'Erinnern Sie sich? Was machen wir zuerst?'), pt: 'O que fazemos primeiro?' },
    ],
    choices: [
      { de: 'Zuerst malen!', pt: 'Primeiro pintar!', ok: false, reply: [{ who: 'sommer', de: porNivel(n, 'Nein! Erst messen.', 'Nein, nein! Erst messen, dann markieren.', 'Malen? Viel zu früh! Erst messen, dann markieren.'), pt: 'Não! Primeiro medir, depois marcar.' }] },
      { de: 'Erst messen, dann markieren.', pt: 'Primeiro medir, depois marcar.', ok: true, producoes: ['Erst messen!', 'Zuerst messen.', 'Erst messen, dann bauen wir das Boot.', 'Wir bauen das Boot!'], set: ['boot:gemessen'], effect: 'fechar',
        reward: { xp: 10 }, rewardOnce: 'boot:gemessen:xp',
        reply: [{ who: 'sommer', de: porNivel(n, 'Gut! Morgen sägen wir.', 'Sehr gut! Morgen sägen wir das Holz.', 'Sehr gut gemessen. Morgen sägen wir das Holz, kommen Sie wieder.'), pt: 'Muito bem! Amanhã serramos a madeira.' }] },
    ],
  },
  sommer_c3: {
    curriculo: ['de.can.falar-de-oficina-e-conserto', 'de.can.dar-e-entender-instrucoes', 'de.can.perguntar-sobre-trabalho-e-estudos', 'de.can.falar-de-escola-e-experiencias'],
    lines: [
      { who: 'sommer', de: porNivel(n, 'Heute sägen wir. Vorsicht!', 'Heute sägen wir das Holz. Vorsicht mit den Fingern!', 'Heute wird gesägt. Vorsicht mit den Fingern, die Säge ist scharf!'), pt: 'Hoje serramos a madeira. Cuidado com os dedos!' },
    ],
    choices: [
      { de: 'Ich säge ganz schnell!', pt: 'Vou serrar bem rápido!', ok: false, reply: [{ who: 'sommer', de: porNivel(n, 'Nein! Langsam!', 'Langsam! Holz braucht Ruhe.', 'Bloß nicht! Langsam, Holz braucht Ruhe und Geduld.'), pt: 'Devagar! Madeira precisa de calma.' }] },
      { de: 'Ich säge langsam.', pt: 'Vou serrar devagar.', ok: true, producoes: ['Langsam, mit Ruhe.', 'Ich mache es langsam.', 'Vorsicht, ich säge langsam.', 'Vorsicht, langsam!'], set: ['boot:gesaegt'], effect: 'fechar',
        reward: { xp: 10 }, rewardOnce: 'boot:gesaegt:xp',
        reply: [{ who: 'sommer', de: porNivel(n, 'Schön! Morgen malen wir.', 'Schön gerade! Morgen malen wir das Boot.', 'Schön gerade geschnitten! Morgen kommt die Farbe.'), pt: 'Bem reto! Amanhã vem a pintura.' }] },
    ],
  },
  sommer_c4: {
    curriculo: ['de.can.nomear-cores', 'de.gram.welcher-e-dieser', 'de.can.comprar-e-escolher-itens'],
    lines: [
      { who: 'sommer', de: porNivel(n, 'Jetzt die Farbe. Welche Farbe?', 'Jetzt kommt die Farbe. Welche Farbe möchten Sie?', 'Der letzte Schritt: die Farbe. Welche Farbe soll Ihr Boot haben?'), pt: 'Agora a cor. Qual cor você quer?' },
    ],
    choices: [
      { de: 'Käse-Farbe!', pt: 'Cor de queijo!', ok: false, reply: [{ who: 'sommer', de: porNivel(n, 'Haha! Rot, blau oder grün?', 'Haha! Ich habe Rot, Blau oder Grün.', 'Haha, die gibt es nicht. Ich habe Rot, Blau oder Grün.'), pt: 'Haha! Tenho vermelho, azul ou verde.' }] },
      { de: 'Rot, bitte.', pt: 'Vermelho, por favor.', ok: true, producoes: ['Ich möchte Rot.'], set: ['boot:fertig', 'boot:rot'], effect: 'fechar', reward: { item: 'mein-schiffle', provenance: barco, xp: 30 }, rewardOnce: 'boot:fertig:xp',
        reply: [{ who: 'sommer', de: porNivel(n, 'Fertig! Ihr eigenes Boot!', 'Fertig! Das ist Ihr eigenes Boot.', 'Fertig! Das ist Ihr eigenes Boot. Zeigen Sie es der Mia!'), pt: 'Pronto! É o seu próprio barco. Mostre à Mia!' }] },
      { de: 'Blau, bitte.', pt: 'Azul, por favor.', ok: true, producoes: ['Ich möchte Blau.'], set: ['boot:fertig', 'boot:blau'], effect: 'fechar', reward: { item: 'mein-schiffle', provenance: barco, xp: 30 }, rewardOnce: 'boot:fertig:xp',
        reply: [{ who: 'sommer', de: porNivel(n, 'Fertig! Ihr eigenes Boot!', 'Fertig! Das ist Ihr eigenes Boot.', 'Fertig! Das ist Ihr eigenes Boot. Zeigen Sie es der Mia!'), pt: 'Pronto! É o seu próprio barco. Mostre à Mia!' }] },
      { de: 'Grün, bitte.', pt: 'Verde, por favor.', ok: true, producoes: ['Ich möchte Grün.'], set: ['boot:fertig', 'boot:gruen'], effect: 'fechar', reward: { item: 'mein-schiffle', provenance: barco, xp: 30 }, rewardOnce: 'boot:fertig:xp',
        reply: [{ who: 'sommer', de: porNivel(n, 'Fertig! Ihr eigenes Boot!', 'Fertig! Das ist Ihr eigenes Boot.', 'Fertig! Das ist Ihr eigenes Boot. Zeigen Sie es der Mia!'), pt: 'Pronto! É o seu próprio barco. Mostre à Mia!' }] },
    ],
  },
  nico_c3: {
    curriculo: ['de.can.falar-de-oficina-e-conserto', 'de.can.contar-o-que-fez-no-passado', 'de.gram.perfekt-regulares-e-ieren', 'de.can.dar-e-entender-instrucoes'],
    lines: [
      { who: 'nico', de: porNivel(n, 'Frau Sommer hat die Kette repariert!', 'Frau Sommer hat meine Kette repariert. Super!', 'Frau Sommer hat meine Kette repariert, in fünf Minuten!'), pt: 'A Frau Sommer consertou minha corrente!' },
      { who: 'nico', de: porNivel(n, 'Jetzt brauche ich eine Kiste.', 'Jetzt brauche ich eine Kiste für den Kaffee.', 'Jetzt fehlt mir nur noch eine Kiste aus Holz für den Kaffee.'), pt: 'Agora preciso de uma caixa de madeira para o café.' },
    ],
    choices: [
      { de: 'Herr Meier macht Kisten.', pt: 'O Herr Meier faz caixas.', ok: false, reply: [{ who: 'nico', de: porNivel(n, 'Meier? Der hat Käse!', 'Herr Meier? Der hat Käse, keine Kisten!', 'Herr Meier? Der verkauft Käse, aber Kisten baut er nicht.'), pt: 'O Herr Meier? Ele vende queijo, não faz caixas.' }] },
      { de: 'Herr Vogt macht Sachen aus Holz.', pt: 'O Herr Vogt faz coisas de madeira.', if: 'vogt:conheceu', ok: true, producoes: ['Frag Herrn Vogt.', 'Herr Vogt kann das.', 'Super, die Kette ist repariert! Frag Herrn Vogt.'], set: ['nico:kiste'], effect: 'fechar',
        reward: { xp: 10 }, rewardOnce: 'nico:kiste:xp', reply: [{ who: 'nico', de: porNivel(n, 'Der Opa von Lena? Super!', 'Der Opa von Lena? Super, ich frage ihn!', 'Der Opa von Lena? Perfekt, den frage ich heute Abend!'), pt: 'O avô da Lena? Perfeito, vou perguntar a ele!' }] },
      { de: 'Frag in der Weinstube.', pt: 'Pergunte na Weinstube.', ok: true, producoes: ['In der Weinstube weiß man das.', 'Toll, die Kette ist repariert! Frag in der Weinstube.'], set: ['nico:kiste'], effect: 'fechar',
        reward: { xp: 10 }, rewardOnce: 'nico:kiste:xp', reply: [{ who: 'nico', de: porNivel(n, 'Gute Idee! Danke!', 'Gute Idee, da sind alle! Danke!', 'Gute Idee, in der Weinstube kennen sich alle. Danke!'), pt: 'Boa ideia, lá todo mundo se conhece. Valeu!' }] },
    ],
  },
  vogt_c2: {
    curriculo: ['de.can.falar-de-oficina-e-conserto', 'de.can.comprar-e-escolher-itens', 'de.can.entender-e-dizer-horas', 'de.can.fazer-pedido-cortes'],
    lines: [
      { who: 'vogt', de: porNivel(n, 'Nico braucht eine Kiste?', 'Der Nico braucht eine Kiste für Kaffee?', 'Der junge Nico braucht eine Kiste für seinen Kaffee, habe ich gehört?'), pt: 'O Nico precisa de uma caixa para o café?' },
    ],
    choices: [
      { de: 'Nein, er braucht Käse.', pt: 'Não, ele precisa de queijo.', ok: false, reply: [{ who: 'vogt', de: porNivel(n, 'Käse? Nein, eine Kiste!', 'Käse? Ich dachte, eine Kiste!', 'Käse? Ich dachte, er braucht eine Kiste aus Holz.'), pt: 'Queijo? Achei que fosse uma caixa de madeira.' }] },
      { de: 'Ja, eine Kiste aus Holz.', pt: 'Sim, uma caixa de madeira.', ok: true, producoes: ['Ja, für den Kaffee.', 'Können Sie eine Kiste machen?'], set: ['vogt:kiste'], effect: 'fechar',
        reward: { friend: 'Herr Vogt', xp: 10 }, rewardOnce: 'vogt:kiste:xp',
        reply: [{ who: 'vogt', de: porNivel(n, 'Gern! Morgen ist sie fertig.', 'Mache ich gern. Morgen ist sie fertig.', 'Das mache ich gern, das ist schnell gemacht. Morgen ist sie fertig.'), pt: 'Faço com prazer. Amanhã fica pronta.' }] },
      { de: 'Heute ohne Hilfe!', pt: 'Hoje sem ajuda!', ok: true, next: 'vogt_ohne', producoes: ['Ohne Hilfe, bitte.', 'Heute ohne Hilfe, bitte.'] },
    ],
  },
  nico_c4: {
    curriculo: ['de.can.parabenizar-e-expressar-emocoes', 'de.can.fazer-comparacoes', 'de.gram.adjetivo-apos-artigo-definido', 'de.can.falar-de-transporte'],
    lines: [
      { who: 'nico', de: porNivel(n, 'Schau! Mein Fahrrad mit Kaffee!', 'Schau mal! Mein Fahrrad mit Kaffee ist fertig!', 'Schau mal! Mein Fahrrad mit Kaffee ist endlich fertig, mit der Kiste von Herrn Vogt!'), pt: 'Olha! Minha bicicleta de café está pronta!' },
    ],
    choices: [
      { de: 'Wo ist dein Fahrrad?', pt: 'Cadê sua bicicleta?', ok: false, reply: [{ who: 'nico', de: 'Hier! Vor dir!', pt: 'Aqui! Na sua frente!' }] },
      { de: 'Toll! Herzlichen Glückwunsch!', pt: 'Demais! Parabéns!', ok: true, producoes: ['Super, Nico!', 'Das ist toll!'], set: ['nico:kaffeerad'], effect: 'fechar',
        reward: { item: 'kaffee', provenance: kaffee, friend: 'Nico', xp: 20 }, rewardOnce: 'nico:kaffeerad:xp',
        reply: [{ who: 'nico', de: porNivel(n, 'Der erste Kaffee ist für dich!', 'Danke! Der erste Kaffee ist für dich!', 'Danke! Der erste Kaffee ist natürlich für dich, ohne dich gäbe es das nicht!'), pt: 'Valeu! O primeiro café é seu!' }] },
    ],
  },
})

const rank = (c: { ok: boolean; info?: boolean }) => (!c.ok ? 0 : c.info ? 1 : 2)
const ordenar = (d: Dialog): Dialog => Object.fromEntries(Object.entries(d).map(([id, x]) => [id, { ...x, choices: [...x.choices].sort((a, b) => rank(a) - rank(b)) }]))

export const CAPITULO6: Record<Level, Dialog> = { A1: ordenar(capitulo('A1')), A2: ordenar(capitulo('A2')), B1: ordenar(capitulo('B1')) }
