// Capítulo 2 do enredo de Freiburg (vault roteiro/enredo-freiburg.md): a oficina do avô, o pão medido no
// Münster e a quinta do Stammtisch. Só dados (T-06). Palavras que voltam de propósito entre as cenas
// (régua de aquisição): Werkstatt, Holz, messen, Brezel, Donnerstag, Samstag, Opa.
import type { Dialog, Level } from '../core/types.ts'

const sommer = { city: 'freiburg', npc: 'Frau Sommer', story: 'Carimbo da Frau Sommer, relojoeira, depois da primeira lição na oficina que foi do Opa Vogt.' }
const lenz = { city: 'freiburg', npc: 'Dr. Lenz', story: 'Anotação do Dr. Lenz: a Brezel da Frau Hug medida contra a marca de pão gravada no Münster.' }
const p = (n: Level, a1: string, a2: string, b1: string) => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

// Cenas curtas sem tradução (`semGlosa: true`) abertas por escolha do jogador a partir de `joris_c2` e `mia_c2`.
// Mantêm o mesmo `set`, `reward` e `rewardOnce` do capítulo pai para nunca travar o enredo.
const jorisOhne = (n: Level): Dialog[string] => ({
  curriculo: ['de.can.falar-de-trabalho-e-profissao', 'de.can.falar-de-aprendizagem-e-duvidas', 'de.gram.preposicao-ohne-acusativo'],
  semGlosa: true,
  lines: [
    { who: 'joris', de: p(n, 'Gut, ohne Hilfe!', 'Sehr gut, heute ohne Hilfe!', 'Sehr gut, heute ohne Hilfe!'), pt: 'Muito bem, hoje sem ajuda!' },
    { who: 'joris', de: p(n, 'Ich mache Sachen aus Holz. Was bin ich?', 'Ich arbeite mit Holz auf der Walz. Was ist mein Beruf?', 'Bei Frau Sommer arbeite ich wieder mit Holz. Wie heißt mein Beruf?'), pt: 'Eu trabalho com madeira na Walz. Qual é a minha profissão?' },
  ],
  choices: [
    { de: 'Du bist Bäcker.', pt: 'Você é padeiro.', ok: false,
      reply: [{ who: 'joris', de: p(n, 'Bäcker? Nein! Ich arbeite mit Holz!', 'Ein Bäcker macht Brot. Ich arbeite mit Holz!', 'Ein Bäcker macht Brot, wie Frau Hug. Ich arbeite mit Holz!'), pt: 'Padeiro faz pão. Eu trabalho com madeira!' }] },
    { de: 'Du bist ein …!', pt: 'Você é um …!', ok: true,
      producoes: ['Du bist ein Zimmermann.', 'Du bist Zimmermann.', 'Ein Zimmermann.', 'Der Zimmermann.', 'Frau Sommer hat Platz für den Zimmermann.', 'Du bist ein Zimmermann auf der Walz.'],
      set: ['joris:werkstatt', 'pista:strassburg', 'joris:ohne'], effect: 'fechar', reward: { xp: 15 }, rewardOnce: 'joris:werkstatt:xp',
      reply: [{ who: 'joris', de: p(n, 'Richtig, ein Zimmermann! Und Frau Sommer hat Platz!', 'Richtig, ein Zimmermann! Super, dann gehe ich zu Frau Sommer!', 'Genau, ein Zimmermann! Super, dann gehe ich zu Frau Sommer und nach Straßburg!'), pt: 'Isso, um carpinteiro! Ótimo, então vou para a oficina da Frau Sommer!' }] },
    { de: 'Ich weiß es nicht mehr.', pt: 'Não lembro mais.', ok: true,
      set: ['joris:werkstatt', 'pista:strassburg'], effect: 'fechar', reward: { xp: 15 }, rewardOnce: 'joris:werkstatt:xp',
      reply: [{ who: 'joris', de: p(n, 'Kein Problem: ein Zimmermann! Danke für die Werkstatt!', 'Kein Problem: ich bin Zimmermann! Und danke für die Werkstatt!', 'Kein Problem: ich bin Zimmermann! Und danke für den Platz bei Frau Sommer!'), pt: 'Sem problema: sou carpinteiro! E obrigado pela oficina!' }] },
  ],
})

const miaOhne = (n: Level): Dialog[string] => ({
  curriculo: ['de.gram.verbos-modais-basicos', 'de.can.dizer-dias-da-semana', 'de.can.falar-de-aprendizagem-e-duvidas', 'de.gram.preposicao-ohne-acusativo'],
  semGlosa: true,
  lines: [
    { who: 'mia', de: p(n, 'Super, ohne Hilfe!', 'Super, heute ohne Hilfe!', 'Super, heute ohne Hilfe!'), pt: 'Demais, hoje sem ajuda!' },
    { who: 'mia', de: p(n, 'Am Samstag ist das Rennen! Was will Freitag?', 'Am Samstag ist das Rennen im Bächle. Was will mein Boot schaffen?', 'Am Samstag ist das Rennen im Bächle. Was soll Freitag am Ende machen?'), pt: 'No sábado é a corrida no Bächle. O que o meu barco quer conseguir?' },
  ],
  choices: [
    { de: 'Er will schlafen.', pt: 'Ele quer dormir.', ok: false,
      reply: [{ who: 'mia', de: p(n, 'Schlafen? Nein! Erster Platz im Rennen!', 'Schlafen? Nein! Freitag will auf den ersten Platz!', 'Schlafen doch nicht! Freitag will auf den ersten Platz im Rennen!'), pt: 'Dormir? Não! O Sexta-feira quer o primeiro lugar na corrida!' }] },
    { de: 'Er will …!', pt: 'Ele quer …!', ok: true,
      producoes: ['Er will gewinnen!', 'Freitag will gewinnen!', 'Du willst gewinnen!', 'Du kannst gewinnen!', 'Wir wollen gewinnen!', 'Ihr könnt gewinnen!', 'Gewinnen!'],
      set: ['rennen:zusage', 'mia:ohne'], effect: 'fechar', reward: { friend: 'Mia' },
      reply: [{ who: 'mia', de: p(n, 'Richtig, gewinnen! Bis Samstag!', 'Richtig, gewinnen! Am Samstag kommst du, oder?', 'Genau, gewinnen! Versprochen, dass du am Samstag kommst?'), pt: 'Isso, ganhar! Até sábado!' }] },
    { de: 'Ich weiß es nicht mehr.', pt: 'Não lembro mais.', ok: true,
      set: ['rennen:zusage'], effect: 'fechar', reward: { friend: 'Mia' },
      reply: [{ who: 'mia', de: p(n, 'Kein Problem: gewinnen! Bis Samstag!', 'Kein Problem: Freitag will gewinnen! Bis Samstag!', 'Kein Problem: Freitag will natürlich gewinnen! Bis Samstag!'), pt: 'Sem problema: o Sexta-feira quer ganhar! Até sábado!' }] },
  ],
})

const A1: Dialog = {
  sommer_oi: {
    curriculo: ['de.can.falar-de-trabalho-e-profissao', 'de.can.dar-e-entender-instrucoes', 'de.can.falar-de-oficina-e-conserto'],
    lines: [
      { who: 'sommer', de: 'Guten Tag. Das ist meine Werkstatt. Bitte ruhig!', pt: 'Boa tarde. Esta é a minha oficina. Silêncio, por favor!' },
      { who: 'sommer', de: 'Yilmaz schickt Sie? Gut.', pt: 'A Yilmaz mandou você? Ótimo.', if: 'pista:werkstatt' },
    ],
    choices: [
      { de: 'Haben Sie Käse?', pt: 'A senhora tem queijo?', ok: false, reply: [{ who: 'sommer', de: 'Käse? Nein. Hier sind Uhren und Holz.', pt: 'Queijo? Não. Aqui tem relógios e madeira.' }] },
      { de: 'Wem gehört die Werkstatt?', pt: 'De quem é a oficina?', ok: true, info: true, set: ['segredo:vogt'],
        reply: [{ who: 'sommer', de: 'Früher Herrn Vogt. der Opa von Lena!', pt: 'Antes era do Herr Vogt. O avô da Lena!' }] },
      { de: 'Joris sucht eine Werkstatt.', pt: 'O Joris procura uma oficina.', if: 'joris:sucht', ok: true, producoes: ['Joris braucht eine Werkstatt.', 'Hat Joris hier Platz?', 'Der Zimmermann sucht eine Werkstatt.', 'Joris ist Zimmermann.', 'Joris kann hier arbeiten.'],
        set: ['sommer:platz'], effect: 'fechar', reward: { xp: 15, friend: 'Frau Sommer' }, rewardOnce: 'sommer:platz:xp',
        reply: [{ who: 'sommer', de: 'Ein Zimmermann? Ja, er hat Platz.', pt: 'Um carpinteiro? Sim, tem lugar.' },
          { who: 'sommer', de: 'Sagen Sie es ihm!', pt: 'Diga a ele!' }] },
      { de: 'Zeigen Sie mir etwas?', pt: 'A senhora me mostra algo?', ok: true, producoes: ['Was machen Sie hier?', 'Können Sie mir etwas zeigen?'],
        set: ['sommer:lektion'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-sommer', provenance: sommer }, rewardOnce: 'sommer:stempel',
        reply: [
          { who: 'sommer', de: 'Erst messen, dann markieren. Immer!', pt: 'Primeiro medir, depois marcar. Sempre!' },
          { who: 'sommer', de: 'Gut. Ein Stempel für Ihr Wanderbuch.', pt: 'Bom. Um carimbo para o seu caderno.' },
        ] },
    ],
  },
  lenz_oi: {
    curriculo: ['de.can.perguntar-sobre-coisas', 'de.can.ler-avisos-e-placas-locais', 'de.gram.adjetivo-com-sein'],
    lines: [
      { who: 'lenz', de: 'Sehen Sie hier? Alte Maße für Brot. Am Münster!', pt: 'Vê aqui? Medidas antigas de pão. No Münster!' },
    ],
    choices: [
      { de: 'Ist das eine Uhr?', pt: 'Isso é um relógio?', ok: false, reply: [{ who: 'lenz', de: 'Nein, keine Uhr. Ein Maß. Damit misst man Brot.', pt: 'Não, relógio não. Uma medida. Com ela se mede pão.' }] },
      { de: 'Wie alt ist das?', pt: 'Quantos anos tem isso?', ok: true, info: true, reply: [{ who: 'lenz', de: 'Sehr alt. Über 700 Jahre.', pt: 'Muito antigo. Mais de setecentos anos.' }] },
      { de: 'Messen wir eine Brezel?', pt: 'Vamos medir uma Brezel?', if: 'pao:boato', ok: true, producoes: ['Können wir die Brezel messen?', 'Wir messen die Brezel!', 'Messen wir die Brezel mit dem Maß?', 'Passt die Brezel zum Maß?'],
        set: ['pao:gemessen'], effect: 'fechar', reward: { xp: 20, friend: 'Dr. Lenz', item: 'notiz-lenz', provenance: lenz }, rewardOnce: 'pao:gemessen:xp',
        reply: [
          { who: 'lenz', de: 'Gute Idee! … So.', pt: 'Boa ideia! … Pronto.' },
          { who: 'lenz', de: 'Die Brezel von Frau Hug ist richtig.', pt: 'A Brezel da Frau Hug está certa.' },
          { who: 'lenz', de: 'Nicht kleiner. Das schreibe ich auf.', pt: 'Não está menor. Vou anotar.' },
        ] },
      { de: 'Danke, auf Wiedersehen!', pt: 'Obrigado, até logo!', ok: true, producoes: ['Danke schön!'], effect: 'fechar', reply: [{ who: 'lenz', de: 'Gern! Gute Fragen freuen mich.', pt: 'De nada! Boas perguntas me alegram.' }] },
    ],
  },
  seidel_oi: {
    curriculo: ['de.can.dizer-dias-da-semana', 'de.can.pedir-comida-e-bebida', 'de.gram.acusativo-basico'],
    lines: [
      { who: 'seidel', de: 'Willkommen in der Weinstube!', pt: 'Bem-vindo à Weinstube!' },
      { who: 'seidel', de: 'Heute ist Stammtisch! Herr Meier ist schon da.', pt: 'Hoje tem Stammtisch! O Herr Meier já chegou.', if: 'dia:qui' },
      { who: 'seidel', de: 'Stammtisch ist am Donnerstag.', pt: 'O Stammtisch é na quinta.', if: '!dia:qui' },
    ],
    choices: [
      { de: 'Ein Brot, bitte.', pt: 'Um pão, por favor.', ok: false, reply: [{ who: 'seidel', de: 'Brot? Das hat Frau Hug.', pt: 'Pão? Isso é com a Frau Hug.' },
          { who: 'seidel', de: 'Hier gibt es Wein und Saft.', pt: 'Aqui tem vinho e suco.' }] },
      { de: 'Wer sitzt am Stammtisch?', pt: 'Quem senta no Stammtisch?', ok: true, info: true, set: ['segredo:vogt'],
        reply: [{ who: 'seidel', de: 'Herr Meier, Herr Brandt und Herr Vogt, Lenas Opa.', pt: 'O Herr Meier, o Herr Brandt e o Herr Vogt, avô da Lena.' }] },
      { de: 'Ich komme zum Stammtisch.', pt: 'Venho para o Stammtisch.', if: ['stammtisch:convite', 'dia:qui'], ok: true, producoes: ['Herr Meier hat mich eingeladen.', 'Ist hier noch frei?'],
        set: ['stammtisch:dabei', 'segredo:vogt'], effect: 'fechar', reward: { xp: 20, friend: 'Martina Seidel' }, rewardOnce: 'stammtisch:xp',
        reply: [
          { who: 'meier', de: 'Da sind Sie ja! Setzen Sie sich!', pt: 'Aí está você! Sente-se!' },
          { who: 'seidel', de: 'Herr Vogt erzählt wieder von der Walz.', pt: 'O Herr Vogt está contando de novo da Walz.' },
        ] },
      { de: 'Einen Saft, bitte.', pt: 'Um suco, por favor.', ok: true, cost: 200, producoes: ['Ich hätte gern einen Saft.'], effect: 'fechar',
        reply: [{ who: 'seidel', de: 'Zwei Euro. Prost!', pt: 'Dois euros. Aqui está!' }] },
    ],
  },
  joris_c2: {
    curriculo: ['de.can.falar-de-trabalho-e-profissao', 'de.can.descrever-moradia-e-espaco', 'de.can.falar-de-oficina-e-conserto'],
    lines: [
      { who: 'joris', de: 'Hallo! Hast du eine Werkstatt für mich?', pt: 'Oi! Tem uma oficina para mim?' },
    ],
    choices: [
      { de: 'Ich habe Käse.', pt: 'Tenho queijo.', ok: false, reply: [{ who: 'joris', de: 'Käse? Nein, ich meine eine Werkstatt. Für Holz!', pt: 'Queijo? Não, digo uma oficina. Para madeira!' }] },
      { de: 'Frau Sommer hat Platz.', pt: 'A Frau Sommer tem lugar.', ok: true, producoes: ['Bei Frau Sommer ist Platz.', 'Frau Sommer hat eine Werkstatt.', 'Du kannst bei Frau Sommer arbeiten.'],
        set: ['joris:werkstatt', 'pista:strassburg'], effect: 'fechar', reward: { xp: 15 }, rewardOnce: 'joris:werkstatt:xp',
        reply: [
          { who: 'joris', de: 'Super! Dann mache ich Holz für Mia.', pt: 'Ótimo! Então faço a madeira para o barco da Mia.' },
          { who: 'joris', de: 'Am Samstag gehe ich weiter. Nach Straßburg.', pt: 'No sábado sigo viagem. Para Estrasburgo.' },
        ] },
      { de: 'Heute ohne Hilfe!', pt: 'Hoje sem ajuda!', ok: true, next: 'joris_ohne', producoes: ['Ohne Hilfe, bitte.', 'Heute ohne Hilfe, bitte.'] },
    ],
  },
  joris_ohne: jorisOhne('A1'),
  mia_c2: {
    curriculo: ['de.can.dizer-dias-da-semana', 'de.can.dizer-datas-e-aniversarios', 'de.can.combinar-encontro-simples'],
    lines: [
      { who: 'mia', de: 'Joris macht Holz für mein Boot!', pt: 'O Joris está fazendo madeira para o meu barco!' },
      { who: 'mia', de: 'Heute ist Samstag! Heute ist das Rennen!', pt: 'Hoje é sábado! Hoje é a corrida!', if: 'dia:sab' },
    ],
    choices: [
      { de: 'Ist das Rennen heute?', pt: 'A corrida é hoje?', if: '!dia:sab', ok: false, reply: [{ who: 'mia', de: 'Nein! Am Samstag. Samstag!', pt: 'Não! No sábado. Sá-ba-do!' }] },
      { de: 'Ich komme am Samstag!', pt: 'Eu venho no sábado!', ok: true, producoes: ['Am Samstag bin ich da.', 'Bis Samstag!'], set: ['rennen:zusage'], effect: 'fechar',
        reward: { friend: 'Mia' }, reply: [{ who: 'mia', de: 'Versprochen? Toll!', pt: 'Promete? Oba!' }] },
      { de: 'Heute ohne Hilfe!', pt: 'Hoje sem ajuda!', ok: true, next: 'mia_ohne', producoes: ['Ohne Hilfe, bitte.', 'Heute ohne Hilfe, bitte.'] },
    ],
  },
  mia_ohne: miaOhne('A1'),
  hoffmann_c2: {
    curriculo: ['de.gram.perfekt-irregulares-e-sein', 'de.gram.adjetivo-com-sein'],
    lines: [
      { who: 'hoffmann', de: 'Der Doktor hat die Brezel gemessen? Und?', pt: 'O doutor mediu a Brezel? E aí?' },
    ],
    choices: [
      { de: 'Die Brezel ist kleiner.', pt: 'A Brezel está menor.', ok: false, reply: [{ who: 'hoffmann', de: 'Kleiner? Nein, der Doktor sagt: Die Brezel ist richtig!', pt: 'Menor? Não, o doutor disse: a Brezel está certa!' }] },
      { de: 'Die Brezel von Frau Hug ist richtig.', pt: 'A Brezel da Frau Hug está certa.', ok: true, producoes: ['Sie ist nicht kleiner.', 'Die Brezel ist richtig.', 'Der Doktor sagt, sie ist richtig.'],
        set: ['pao:aufgeklaert'], effect: 'fechar', reward: { xp: 15 }, rewardOnce: 'pao:aufgeklaert:xp',
        reply: [
          { who: 'hoffmann', de: 'Oh. Dann war es meine kleine Brezel!', pt: 'Ah. Então foi a minha Brezel pequena!' },
          { who: 'hoffmann', de: 'Für die Kinder vom Rennen.', pt: 'Para as crianças da corrida.' },
          { who: 'hoffmann', de: 'Herr Gruber hat sie gekauft.', pt: 'O Herr Gruber comprou uma.' },
          { who: 'hoffmann', de: 'Ich sage es Frau Hug.', pt: 'Vou contar à Frau Hug.' },
        ] },
    ],
  },
  yilmaz_c2: {
    curriculo: ['de.can.contar-o-que-fez-no-passado', 'de.can.falar-do-dia-de-trabalho', 'de.gram.imperativo-sie'],
    lines: [
      { who: 'yilmaz', de: 'Ich habe es gewusst! Die Brezeln sind richtig.', pt: 'Eu sabia! Os pretzels estão certos.' },
      { who: 'yilmaz', de: 'Eine kleine Brezel für Kinder? Wie schön!', pt: 'Uma mini-Brezel para crianças? Que fofo!', if: 'pao:aufgeklaert' },
    ],
    choices: [
      { de: 'Zwei Käse, bitte.', pt: 'Dois queijos, por favor.', ok: false, reply: [{ who: 'yilmaz', de: 'Käse hat Herr Meier, nebenan! Ich habe Äpfel.', pt: 'Queijo é com o Herr Meier, ao lado! Eu tenho maçãs.' }] },
      { de: 'Sagen Sie es Herrn Meier!', pt: 'Conte ao Herr Meier!', ok: true, producoes: ['Herr Meier muss das hören.', 'Sagen Sie es Herrn Meier nebenan!'], set: ['pao:yilmaz'], effect: 'fechar',
        reward: { friend: 'Frau Yilmaz' }, reply: [{ who: 'yilmaz', de: 'Oh ja! Herr Meier! Kommen Sie mal!', pt: 'Ah, sim! Herr Meier! Venha cá!' }] },
    ],
  },
  meier_c2: {
    curriculo: ['de.can.dizer-dias-da-semana', 'de.gram.imperativo-sie', 'de.can.contar-um-evento'],
    lines: [
      { who: 'meier', de: 'Na ja … die Brezeln sind also nicht kleiner.', pt: 'Pois é… então os pretzels não estão menores.' },
      { who: 'meier', de: 'Schön, dass Sie am Donnerstag da waren!', pt: 'Que bom que você veio na quinta!', if: 'stammtisch:dabei' },
    ],
    choices: [
      { de: 'Sie sind kleiner!', pt: 'Eles estão menores!', ok: false, reply: [{ who: 'meier', de: 'Nein, nein. Der Doktor hat gemessen. Sie sind richtig.', pt: 'Não, não. O doutor mediu. Estão certos.' }] },
      { de: 'Erzählen Sie es am Stammtisch.', pt: 'Conte no Stammtisch.', ok: true, producoes: ['Sagen Sie es allen am Donnerstag.', 'Der Doktor hat gemessen, sie ist richtig.'], set: ['pao:meier:korrigiert'], effect: 'fechar',
        reward: { xp: 10 }, rewardOnce: 'pao:meier:xp',
        reply: [{ who: 'meier', de: 'Mache ich. Am Donnerstag sage ich es allen. Versprochen!', pt: 'Pode deixar. Na quinta conto para todos. Prometo!' }] },
    ],
  },
}

const A2: Dialog = {
  sommer_oi: {
    curriculo: ['de.can.apresentar-um-tema-curto'],
    lines: [
      { who: 'sommer', de: 'Guten Tag. Willkommen in meiner Werkstatt. Bitte ruhig, die Uhren brauchen Ruhe.', pt: 'Boa tarde. Bem-vindo à minha oficina. Silêncio, por favor: os relógios precisam de calma.' },
      { who: 'sommer', de: 'Frau Yilmaz hat Sie geschickt? Dann sind Sie willkommen.', pt: 'A Frau Yilmaz mandou você? Então é bem-vindo.', if: 'pista:werkstatt' },
    ],
    choices: [
      { de: 'Verkaufen Sie auch Käse?', pt: 'A senhora vende queijo também?', ok: false, reply: [{ who: 'sommer', de: 'Käse? Nein, hier gibt es nur Uhren und Holz.', pt: 'Queijo? Não, aqui só tem relógios e madeira.' }] },
      { de: 'Wem hat die Werkstatt früher gehört?', pt: 'De quem a oficina era antes?', ok: true, info: true, set: ['segredo:vogt'],
        reply: [{ who: 'sommer', de: 'Herrn Vogt, dem Opa von Lena. Er hat hier auch das kleine Boot gebaut.', pt: 'Do Herr Vogt, avô da Lena. Ele também fez o barquinho aqui.' }] },
      { de: 'Joris, der Zimmermann, sucht eine Werkstatt.', pt: 'O Joris, o carpinteiro, procura uma oficina.', if: 'joris:sucht', ok: true, producoes: ['Joris braucht eine Werkstatt.', 'Hat Joris bei Ihnen Platz?', 'Der Zimmermann sucht eine Werkstatt.', 'Joris kann hier arbeiten.'],
        set: ['sommer:platz'], effect: 'fechar', reward: { xp: 15, friend: 'Frau Sommer' }, rewardOnce: 'sommer:platz:xp',
        reply: [{ who: 'sommer', de: 'Ein Zimmermann auf der Walz? Er kann hier arbeiten.', pt: 'Um carpinteiro na Walz? Ele pode trabalhar aqui.' },
          { who: 'sommer', de: 'Sagen Sie es ihm!', pt: 'Diga a ele!' }] },
      { de: 'Können Sie mir etwas zeigen?', pt: 'A senhora pode me mostrar algo?', ok: true, producoes: ['Was machen Sie gerade?', 'Zeigen Sie mir bitte etwas.'],
        set: ['sommer:lektion'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-sommer', provenance: sommer }, rewardOnce: 'sommer:stempel',
        reply: [
          { who: 'sommer', de: 'Die wichtigste Regel: Erst messen, dann markieren.', pt: 'A regra mais importante: primeiro medir, depois marcar.' },
          { who: 'sommer', de: 'Sehr gut. Dafür bekommen Sie meinen Stempel.', pt: 'Muito bem. Por isso você ganha o meu carimbo.' },
        ] },
    ],
  },
  lenz_oi: {
    curriculo: ['de.can.falar-de-cultura-e-historia'],
    lines: [
      { who: 'lenz', de: 'Sehen Sie diese Zeichen am Münster? Das sind alte Maße für Brot.', pt: 'Vê esses sinais no Münster? São medidas antigas de pão.' },
    ],
    choices: [
      { de: 'Ist das eine alte Uhr?', pt: 'Isso é um relógio antigo?', ok: false, reply: [{ who: 'lenz', de: 'Eine Uhr? Nein, ein Maß. Damit hat man früher Brot gemessen.', pt: 'Um relógio? Não, uma medida. Com ela se media pão antigamente.' }] },
      { de: 'Wie alt sind die Zeichen?', pt: 'Quantos anos têm os sinais?', ok: true, info: true, reply: [{ who: 'lenz', de: 'Über 700 Jahre. Das ist sicher, alles andere ist Legende.', pt: 'Mais de setecentos anos. Isso é comprovado, o resto é lenda.' }] },
      { de: 'Können wir eine Brezel messen?', pt: 'Podemos medir uma Brezel?', if: 'pao:boato', ok: true, producoes: ['Messen wir die Brezel von Frau Hug!', 'Ich möchte eine Brezel messen.', 'Passt die Brezel zum Maß?', 'Messen wir die Brezel mit dem Maß!'],
        set: ['pao:gemessen'], effect: 'fechar', reward: { xp: 20, friend: 'Dr. Lenz', item: 'notiz-lenz', provenance: lenz }, rewardOnce: 'pao:gemessen:xp',
        reply: [
          { who: 'lenz', de: 'Eine gute Frage! … So. Die Brezel von Frau Hug ist genau richtig.', pt: 'Boa pergunta! … Pronto. A Brezel da Frau Hug está exatamente certa.' },
          { who: 'lenz', de: 'Sie ist nicht kleiner. Ich schreibe es Ihnen auf.', pt: 'Não está menor. Vou anotar para você.' },
        ] },
      { de: 'Vielen Dank, auf Wiedersehen!', pt: 'Muito obrigado, até logo!', ok: true, producoes: ['Danke, das war interessant!'], effect: 'fechar', reply: [{ who: 'lenz', de: 'Gern! Gute Fragen freuen mich immer.', pt: 'De nada! Boas perguntas sempre me alegram.' }] },
    ],
  },
  seidel_oi: {
    curriculo: ['de.can.apresentar-lugar-ou-restaurante'],
    lines: [
      { who: 'seidel', de: 'Willkommen in der Weinstube am Bächle!', pt: 'Bem-vindo à Weinstube am Bächle!' },
      { who: 'seidel', de: 'Heute ist Donnerstag, also Stammtisch. Herr Meier sitzt schon da.', pt: 'Hoje é quinta, então tem Stammtisch. O Herr Meier já está sentado.', if: 'dia:qui' },
      { who: 'seidel', de: 'Der Stammtisch ist immer am Donnerstag.', pt: 'O Stammtisch é sempre na quinta à noite.', if: '!dia:qui' },
    ],
    choices: [
      { de: 'Ich möchte ein Brot, bitte.', pt: 'Eu queria um pão, por favor.', ok: false, reply: [{ who: 'seidel', de: 'Brot gibt es bei Frau Hug. Hier gibt es Wein und Saft.', pt: 'Pão tem na Frau Hug. Aqui tem vinho e suco.' }] },
      { de: 'Wer sitzt am Stammtisch?', pt: 'Quem senta no Stammtisch?', ok: true, info: true, set: ['segredo:vogt'],
        reply: [{ who: 'seidel', de: 'Herr Meier, Herr Brandt und Herr Vogt, der Opa von Lena.', pt: 'O Herr Meier, o Herr Brandt e o Herr Vogt, avô da Lena.' }] },
      { de: 'Herr Meier hat mich eingeladen.', pt: 'O Herr Meier me convidou.', if: ['stammtisch:convite', 'dia:qui'], ok: true, producoes: ['Ich komme zum Stammtisch.', 'Ist hier noch frei?'],
        set: ['stammtisch:dabei', 'segredo:vogt'], effect: 'fechar', reward: { xp: 20, friend: 'Martina Seidel' }, rewardOnce: 'stammtisch:xp',
        reply: [
          { who: 'meier', de: 'Da sind Sie ja! Setzen Sie sich zu uns!', pt: 'Aí está você! Sente-se conosco!' },
          { who: 'seidel', de: 'Herr Vogt erzählt gerade wieder von seiner Walz.', pt: 'O Herr Vogt está contando de novo da Walz dele.' },
        ] },
      { de: 'Ich hätte gern einen Saft.', pt: 'Eu queria um suco.', ok: true, cost: 200, producoes: ['Einen Saft, bitte.'], effect: 'fechar',
        reply: [{ who: 'seidel', de: 'Gern. Zwei Euro, bitte. Prost!', pt: 'Claro. Dois euros, por favor. Aqui está!' }] },
    ],
  },
  joris_c2: {
    lines: [
      { who: 'joris', de: 'Hallo! Hast du schon eine Werkstatt für mich gefunden?', pt: 'Oi! Já achou uma oficina para mim?' },
    ],
    choices: [
      { de: 'Herr Meier hat Käse.', pt: 'O Herr Meier tem queijo.', ok: false, reply: [{ who: 'joris', de: 'Käse ist gut, aber ich brauche eine Werkstatt. Für mein Holz!', pt: 'Queijo é bom, mas preciso de uma oficina. Para a minha madeira!' }] },
      { de: 'Frau Sommer hat Platz für dich.', pt: 'A Frau Sommer tem lugar para você.', ok: true, producoes: ['Bei Frau Sommer ist Platz.', 'Du kannst bei Frau Sommer arbeiten.'],
        set: ['joris:werkstatt', 'pista:strassburg'], effect: 'fechar', reward: { xp: 15 }, rewardOnce: 'joris:werkstatt:xp',
        reply: [
          { who: 'joris', de: 'Super, danke! Dann mache ich auch das Holz für das Boot von Mia.', pt: 'Ótimo, obrigado! Então faço também a madeira do barco da Mia.' },
          { who: 'joris', de: 'Am Samstag nach dem Rennen gehe ich weiter, nach Straßburg.', pt: 'No sábado, depois da corrida, sigo viagem, para Estrasburgo.' },
        ] },
      { de: 'Heute ohne Hilfe!', pt: 'Hoje sem ajuda!', ok: true, next: 'joris_ohne', producoes: ['Ohne Hilfe, bitte.', 'Heute ohne Hilfe, bitte.'] },
    ],
  },
  joris_ohne: jorisOhne('A2'),
  mia_c2: {
    curriculo: ['de.can.fazer-comparacoes'],
    lines: [
      { who: 'mia', de: 'Joris macht das Holz für mein Boot!', pt: 'O Joris está fazendo a madeira do meu barco!' },
      { who: 'mia', de: 'Heute ist Samstag! Heute ist endlich das Rennen!', pt: 'Hoje é sábado! Hoje finalmente é a corrida!', if: 'dia:sab' },
    ],
    choices: [
      { de: 'Ist das Rennen heute?', pt: 'A corrida é hoje?', if: '!dia:sab', ok: false, reply: [{ who: 'mia', de: 'Nein, nicht heute! Am Samstag!', pt: 'Não, hoje não! No sábado!' }] },
      { de: 'Ich komme am Samstag zum Rennen!', pt: 'Venho à corrida no sábado!', ok: true, producoes: ['Am Samstag bin ich da.', 'Bis Samstag, Mia!'], set: ['rennen:zusage'], effect: 'fechar',
        reward: { friend: 'Mia' }, reply: [{ who: 'mia', de: 'Versprochen? Toll, dann bist du mein Fan!', pt: 'Promete? Oba, então você é meu fã!' }] },
      { de: 'Heute ohne Hilfe!', pt: 'Hoje sem ajuda!', ok: true, next: 'mia_ohne', producoes: ['Ohne Hilfe, bitte.', 'Heute ohne Hilfe, bitte.'] },
    ],
  },
  mia_ohne: miaOhne('A2'),
  hoffmann_c2: {
    curriculo: ['de.gram.comparativo-e-superlativo'],
    lines: [
      { who: 'hoffmann', de: 'Der Doktor hat die Brezel gemessen? Was hat er gesagt?', pt: 'O doutor mediu a Brezel? O que ele disse?' },
    ],
    choices: [
      { de: 'Die Brezel ist wirklich kleiner.', pt: 'A Brezel está mesmo menor.', ok: false, reply: [{ who: 'hoffmann', de: 'Wirklich? Ich habe gehört, sie ist richtig!', pt: 'Mesmo? Eu ouvi que ela está certa!' }] },
      { de: 'Die Brezel von Frau Hug ist richtig.', pt: 'A Brezel da Frau Hug está certa.', ok: true, producoes: ['Sie ist nicht kleiner.', 'Der Doktor sagt, sie ist richtig.'],
        set: ['pao:aufgeklaert'], effect: 'fechar', reward: { xp: 15 }, rewardOnce: 'pao:aufgeklaert:xp',
        reply: [
          { who: 'hoffmann', de: 'Oh nein. Dann war es meine kleine Brezel für die Kinder vom Rennen!', pt: 'Ah, não. Então foi a minha mini-Brezel para as crianças da corrida!' },
          { who: 'hoffmann', de: 'Herr Gruber hat eine gekauft. Ich erkläre es Frau Hug.', pt: 'O Herr Gruber comprou uma. Vou explicar à Frau Hug.' },
        ] },
    ],
  },
  yilmaz_c2: {
    curriculo: ['de.gram.adjetivo-apos-artigo-indefinido'],
    lines: [
      { who: 'yilmaz', de: 'Ich habe es doch gewusst! Die Brezeln sind richtig.', pt: 'Eu bem que sabia! Os pretzels estão certos.' },
      { who: 'yilmaz', de: 'Eine kleine Brezel für die Kinder? Wie schön!', pt: 'Uma mini-Brezel para as crianças? Que fofo!', if: 'pao:aufgeklaert' },
    ],
    choices: [
      { de: 'Haben Sie Käse?', pt: 'A senhora tem queijo?', ok: false, reply: [{ who: 'yilmaz', de: 'Nein, Käse hat Herr Meier, nebenan. Bei mir gibt es Äpfel.', pt: 'Não, queijo é com o Herr Meier, ao lado. Comigo tem maçãs.' }] },
      { de: 'Sagen Sie es Herrn Meier!', pt: 'Conte ao Herr Meier!', ok: true, producoes: ['Herr Meier muss das wissen.', 'Sagen Sie es Herrn Meier nebenan!'], set: ['pao:yilmaz'], effect: 'fechar',
        reward: { friend: 'Frau Yilmaz' }, reply: [{ who: 'yilmaz', de: 'Sehr gern! Herr Meier, kommen Sie mal!', pt: 'Com prazer! Herr Meier, venha cá!' }] },
    ],
  },
  meier_c2: {
    curriculo: ['de.gram.oracao-com-dass'],
    lines: [
      { who: 'meier', de: 'Na ja … die Brezeln sind also doch nicht kleiner.', pt: 'Pois é… então os pretzels não estão menores mesmo.' },
      { who: 'meier', de: 'Schön, dass Sie am Donnerstag beim Stammtisch waren!', pt: 'Que bom que você foi ao Stammtisch na quinta!', if: 'stammtisch:dabei' },
    ],
    choices: [
      { de: 'Die Brezeln sind doch kleiner!', pt: 'Os pretzels estão menores, sim!', ok: false, reply: [{ who: 'meier', de: 'Nein, der Doktor hat sie gemessen. Sie sind richtig.', pt: 'Não, o doutor mediu. Estão certos.' }] },
      { de: 'Erzählen Sie es am Stammtisch.', pt: 'Conte no Stammtisch.', ok: true, producoes: ['Sagen Sie es am Donnerstag allen.', 'Der Doktor hat gemessen, sie ist richtig.'], set: ['pao:meier:korrigiert'], effect: 'fechar',
        reward: { xp: 10 }, rewardOnce: 'pao:meier:xp',
        reply: [{ who: 'meier', de: 'Mache ich. Am Donnerstag erzähle ich es allen. Versprochen!', pt: 'Pode deixar. Na quinta conto para todos. Prometo!' }] },
    ],
  },
}

const B1: Dialog = {
  sommer_oi: {
    lines: [
      { who: 'sommer', de: 'Guten Tag. Willkommen in meiner Werkstatt. Bitte ruhig, eine gute Uhr braucht Ruhe und Geduld.', pt: 'Boa tarde. Bem-vindo à minha oficina. Silêncio, por favor: um bom relógio precisa de calma e paciência.' },
      { who: 'sommer', de: 'Frau Yilmaz hat Sie geschickt? Dann haben Sie schon einen guten Ruf hier.', pt: 'A Frau Yilmaz mandou você? Então você já tem boa fama por aqui.', if: 'pista:werkstatt' },
    ],
    choices: [
      { de: 'Verkaufen Sie hier auch Käse?', pt: 'A senhora vende queijo aqui também?', ok: false, reply: [{ who: 'sommer', de: 'Käse? Nein, bei mir gibt es Uhren, Holz und viel Geduld.', pt: 'Queijo? Não, aqui tem relógios, madeira e muita paciência.' }] },
      { de: 'Wem hat die Werkstatt früher gehört?', pt: 'De quem era a oficina antes?', ok: true, info: true, set: ['segredo:vogt'],
        reply: [{ who: 'sommer', de: 'Herrn Vogt, dem Opa von Lena. Er war Schreiner und hat hier auch ihr kleines Boot gebaut.', pt: 'Do Herr Vogt, avô da Lena. Ele era marceneiro e fez aqui também o barquinho dela.' }] },
      { de: 'Ein Zimmermann auf der Walz sucht eine Werkstatt. Hätten Sie Platz?', pt: 'Um carpinteiro na Walz procura oficina. A senhora teria lugar?', if: 'joris:sucht', ok: true,
        producoes: ['Joris braucht eine Werkstatt.', 'Könnte Joris bei Ihnen arbeiten?', 'Der Zimmermann sucht eine Werkstatt.', 'Ein Zimmermann braucht eine Werkstatt.'],
        set: ['sommer:platz'], effect: 'fechar', reward: { xp: 15, friend: 'Frau Sommer' }, rewardOnce: 'sommer:platz:xp',
        reply: [{ who: 'sommer', de: 'Auf der Walz? Wie Herr Vogt früher! Er kann hier am alten Tisch arbeiten. Sagen Sie es ihm.', pt: 'Na Walz? Como o Herr Vogt antigamente! Ele pode trabalhar aqui na mesa antiga. Diga a ele.' }] },
      { de: 'Könnten Sie mir zeigen, wie Sie arbeiten?', pt: 'A senhora poderia me mostrar como trabalha?', ok: true, producoes: ['Was ist hier die wichtigste Regel?', 'Zeigen Sie mir bitte etwas.'],
        set: ['sommer:lektion'], effect: 'fechar', reward: { item: 'wanderbuch-stempel-sommer', provenance: sommer }, rewardOnce: 'sommer:stempel',
        reply: [
          { who: 'sommer', de: 'Die wichtigste Regel: Erst messen, dann markieren. Wer zuerst markiert, misst zweimal.', pt: 'A regra mais importante: primeiro medir, depois marcar. Quem marca primeiro mede duas vezes.' },
          { who: 'sommer', de: 'Sie haben gut zugehört. Dafür bekommen Sie meinen Stempel.', pt: 'Você ouviu bem. Por isso ganha o meu carimbo.' },
        ] },
    ],
  },
  lenz_oi: {
    lines: [
      { who: 'lenz', de: 'Sehen Sie die Zeichen hier an der Wand vom Münster? Das sind alte Maße für Brot, damit niemand betrügen konnte.', pt: 'Vê esses sinais aqui na parede do Münster? São medidas antigas de pão, para ninguém poder enganar.' },
    ],
    choices: [
      { de: 'Ist das eine Sonnenuhr?', pt: 'Isso é um relógio de sol?', ok: false, reply: [{ who: 'lenz', de: 'Keine Uhr, sondern ein Maß. Früher musste man das Brot hier messen.', pt: 'Não é relógio, é uma medida. Antigamente o pão tinha de ser medido aqui.' }] },
      { de: 'Seit wann gibt es diese Zeichen?', pt: 'Desde quando existem esses sinais?', ok: true, info: true, reply: [{ who: 'lenz', de: 'Seit über 700 Jahren. Das ist sicher, alles andere ist eine schöne Legende.', pt: 'Há mais de setecentos anos. Isso é comprovado, o resto é uma bela lenda.' }] },
      { de: 'Könnten wir damit die Brezel von Frau Hug messen?', pt: 'Poderíamos medir com isso a Brezel da Frau Hug?', if: 'pao:boato', ok: true,
        producoes: ['Messen wir die Brezel von Frau Hug!', 'Ich möchte wissen, ob die Brezel kleiner ist.', 'Passt die Brezel zum Maß?', 'Messen wir die Brezel mit dem Maß!'],
        set: ['pao:gemessen'], effect: 'fechar', reward: { xp: 20, friend: 'Dr. Lenz', item: 'notiz-lenz', provenance: lenz }, rewardOnce: 'pao:gemessen:xp',
        reply: [
          { who: 'lenz', de: 'Eine sehr gute Frage! … So. Die Brezel von Frau Hug passt genau zum Maß.', pt: 'Uma pergunta excelente! … Pronto. A Brezel da Frau Hug corresponde exatamente à medida.' },
          { who: 'lenz', de: 'Sie ist also nicht kleiner. Ich schreibe Ihnen das auf, dann können Sie es allen zeigen.', pt: 'Ou seja, não está menor. Vou anotar para você mostrar a todos.' },
        ] },
      { de: 'Vielen Dank für die Erklärung!', pt: 'Muito obrigado pela explicação!', ok: true, producoes: ['Danke, das war sehr interessant!'], effect: 'fechar', reply: [{ who: 'lenz', de: 'Gern! Gute Fragen freuen mich immer. Fragen Sie ruhig weiter.', pt: 'De nada! Boas perguntas sempre me alegram. Pode continuar perguntando.' }] },
    ],
  },
  seidel_oi: {
    lines: [
      { who: 'seidel', de: 'Willkommen in der Weinstube am Bächle! Setzen Sie sich, wo Sie möchten.', pt: 'Bem-vindo à Weinstube am Bächle! Sente-se onde quiser.' },
      { who: 'seidel', de: 'Heute ist Donnerstag, da ist Stammtisch. Herr Meier ist schon da.', pt: 'Hoje é quinta, dia de Stammtisch. O Herr Meier já está falando de futebol de novo.', if: 'dia:qui' },
      { who: 'seidel', de: 'Der Stammtisch ist jeden Donnerstag am Abend. Dann ist hier viel los.', pt: 'O Stammtisch é toda quinta à noite. Aí a casa fica animada.', if: '!dia:qui' },
    ],
    choices: [
      { de: 'Könnte ich hier ein Brot kaufen?', pt: 'Eu poderia comprar um pão aqui?', ok: false, reply: [{ who: 'seidel', de: 'Brot bekommen Sie bei Frau Hug. Bei mir gibt es Wein, Saft und Geschichten.', pt: 'Pão você encontra na Frau Hug. Comigo tem vinho, suco e histórias.' }] },
      { de: 'Wer sitzt eigentlich am Stammtisch?', pt: 'Quem senta no Stammtisch, afinal?', ok: true, info: true, set: ['segredo:vogt'],
        reply: [{ who: 'seidel', de: 'Herr Meier, Herr Brandt und Herr Vogt, der Opa von Lena.', pt: 'O Herr Meier, o Herr Brandt do antiquário e o Herr Vogt, avô da Lena.' }] },
      { de: 'Herr Meier hat mich zum Stammtisch eingeladen.', pt: 'O Herr Meier me convidou para o Stammtisch.', if: ['stammtisch:convite', 'dia:qui'], ok: true, producoes: ['Ist hier noch frei?', 'Darf ich mich dazusetzen?'],
        set: ['stammtisch:dabei', 'segredo:vogt'], effect: 'fechar', reward: { xp: 20, friend: 'Martina Seidel' }, rewardOnce: 'stammtisch:xp',
        reply: [
          { who: 'meier', de: 'Da sind Sie ja! Setzen Sie sich, wir haben einen Platz frei.', pt: 'Aí está você! Sente-se, temos um lugar livre.' },
          { who: 'seidel', de: 'Herr Vogt erzählt gerade, wie er mit dem Opa von Herrn Meier auf der Walz war.', pt: 'O Herr Vogt está contando como fez a Walz com o avô do Herr Meier.' },
        ] },
      { de: 'Ich hätte gern einen Saft.', pt: 'Eu queria um suco.', ok: true, cost: 200, producoes: ['Einen Saft, bitte.'], effect: 'fechar',
        reply: [{ who: 'seidel', de: 'Kommt sofort. Zwei Euro, bitte. Prost!', pt: 'Já vem. Dois euros, por favor. Aqui está!' }] },
    ],
  },
  joris_c2: {
    lines: [
      { who: 'joris', de: 'Hallo! Hast du vielleicht schon eine Werkstatt für mich gefunden?', pt: 'Oi! Por acaso já achou uma oficina para mim?' },
    ],
    choices: [
      { de: 'Herr Meier verkauft guten Käse.', pt: 'O Herr Meier vende queijo bom.', ok: false, reply: [{ who: 'joris', de: 'Gut zu wissen, aber ich brauche eine Werkstatt, nicht Käse!', pt: 'Bom saber, mas preciso de uma oficina, não de queijo!' }] },
      { de: 'Frau Sommer hat Platz für dich, in ihrer Werkstatt.', pt: 'A Frau Sommer tem lugar para você, na oficina dela.', ok: true, producoes: ['Du kannst bei Frau Sommer arbeiten.', 'Bei Frau Sommer ist Platz.'],
        set: ['joris:werkstatt', 'pista:strassburg'], effect: 'fechar', reward: { xp: 15 }, rewardOnce: 'joris:werkstatt:xp',
        reply: [
          { who: 'joris', de: 'Wunderbar, danke! Dann mache ich dort auch das Holz für das Boot von Mia.', pt: 'Maravilha, obrigado! Então faço lá também a madeira do barco da Mia.' },
          { who: 'joris', de: 'Am Samstag nach dem Rennen gehe ich weiter, nach Straßburg. Vielleicht sehen wir uns dort.', pt: 'No sábado, depois da corrida, sigo para Estrasburgo. Talvez a gente se veja lá.' },
        ] },
      { de: 'Heute ohne Hilfe!', pt: 'Hoje sem ajuda!', ok: true, next: 'joris_ohne', producoes: ['Ohne Hilfe, bitte.', 'Heute ohne Hilfe, bitte.'] },
    ],
  },
  joris_ohne: jorisOhne('B1'),
  mia_c2: {
    lines: [
      { who: 'mia', de: 'Joris macht das Holz für mein Boot! Jetzt kann Freitag gewinnen!', pt: 'O Joris está fazendo a madeira do meu barco! Agora o Sexta-feira pode ganhar!' },
      { who: 'mia', de: 'Heute ist Samstag! Gleich beginnt das Rennen!', pt: 'Hoje é sábado! Daqui a pouco começa a corrida!', if: 'dia:sab' },
    ],
    choices: [
      { de: 'Ist das Rennen nicht heute?', pt: 'A corrida não é hoje?', if: '!dia:sab', ok: false, reply: [{ who: 'mia', de: 'Nein, erst am Samstag! Das musst du dir merken!', pt: 'Não, só no sábado! Você tem que lembrar!' }] },
      { de: 'Am Samstag bin ich beim Rennen dabei!', pt: 'No sábado estarei na corrida!', ok: true, producoes: ['Ich komme am Samstag.', 'Bis Samstag, Mia!'], set: ['rennen:zusage'], effect: 'fechar',
        reward: { friend: 'Mia' }, reply: [{ who: 'mia', de: 'Versprochen? Toll, dann habe ich einen Fan!', pt: 'Promete? Oba, então tenho um fã!' }] },
      { de: 'Heute ohne Hilfe!', pt: 'Hoje sem ajuda!', ok: true, next: 'mia_ohne', producoes: ['Ohne Hilfe, bitte.', 'Heute ohne Hilfe, bitte.'] },
    ],
  },
  mia_ohne: miaOhne('B1'),
  hoffmann_c2: {
    lines: [
      { who: 'hoffmann', de: 'Der Doktor hat die Brezel gemessen, habe ich gehört. Was hat er gesagt?', pt: 'Ouvi dizer que o doutor mediu a Brezel. Qual foi o resultado?' },
    ],
    choices: [
      { de: 'Die Brezel ist tatsächlich kleiner geworden.', pt: 'A Brezel ficou mesmo menor.', ok: false, reply: [{ who: 'hoffmann', de: 'Wirklich? Man hat mir erzählt, sie ist genau richtig.', pt: 'Mesmo? Me contaram que ela corresponde exatamente à medida.' }] },
      { de: 'Die Brezel von Frau Hug ist genau richtig.', pt: 'A Brezel da Frau Hug está exatamente certa.', ok: true, producoes: ['Sie ist nicht kleiner geworden.', 'Der Doktor sagt, sie ist richtig.'],
        set: ['pao:aufgeklaert'], effect: 'fechar', reward: { xp: 15 }, rewardOnce: 'pao:aufgeklaert:xp',
        reply: [
          { who: 'hoffmann', de: 'Oh nein. Dann war es meine kleine Brezel, die ich für die Kinder vom Rennen backe!', pt: 'Ah, não. Então foi a minha mini-Brezel, que faço para as crianças da corrida!' },
          { who: 'hoffmann', de: 'Herr Gruber hat eine gekauft und gedacht, sie sei von Frau Hug. Ich erkläre es ihr.', pt: 'O Herr Gruber comprou uma achando que era da Frau Hug. Vou explicar a ela.' },
        ] },
    ],
  },
  yilmaz_c2: {
    lines: [
      { who: 'yilmaz', de: 'Ich habe es doch gleich gesagt! Die Brezeln von Frau Hug sind richtig.', pt: 'Eu disse desde o começo! Os pretzels da Frau Hug estão certos.' },
      { who: 'yilmaz', de: 'Eine kleine Brezel für die Kinder vom Rennen? Wie schön!', pt: 'Uma mini-Brezel para as crianças da corrida? Que fofo!', if: 'pao:aufgeklaert' },
    ],
    choices: [
      { de: 'Könnte ich bei Ihnen Käse kaufen?', pt: 'Eu poderia comprar queijo com a senhora?', ok: false, reply: [{ who: 'yilmaz', de: 'Käse bekommen Sie bei Herrn Meier, nebenan. Bei mir gibt es Äpfel und Birnen.', pt: 'Queijo você encontra com o Herr Meier, ao lado. Comigo tem maçãs e peras.' }] },
      { de: 'Das sollte Herr Meier auch hören!', pt: 'O Herr Meier também devia ouvir isso!', ok: true, producoes: ['Sagen Sie es Herrn Meier!', 'Sagen Sie es Herrn Meier nebenan!'], set: ['pao:yilmaz'], effect: 'fechar',
        reward: { friend: 'Frau Yilmaz' }, reply: [{ who: 'yilmaz', de: 'Unbedingt! Herr Meier, kommen Sie mal, das müssen Sie hören!', pt: 'Com certeza! Herr Meier, venha cá, você precisa ouvir isso!' }] },
    ],
  },
  meier_c2: {
    lines: [
      { who: 'meier', de: 'Na ja … die Brezeln sind also doch nicht kleiner. Da habe ich wohl zu viel erzählt.', pt: 'Pois é… então os pretzels não estão menores. Acho que falei demais.' },
      { who: 'meier', de: 'Schön, dass Sie am Donnerstag beim Stammtisch waren!', pt: 'Que bom que você foi ao Stammtisch na quinta!', if: 'stammtisch:dabei' },
    ],
    choices: [
      { de: 'Ich finde, sie sind doch kleiner.', pt: 'Eu acho que estão menores, sim.', ok: false, reply: [{ who: 'meier', de: 'Nein, der Doktor hat sie am Münster gemessen. Sie sind genau richtig.', pt: 'Não, o doutor mediu no Münster. Estão exatamente certos.' }] },
      { de: 'Am besten erzählen Sie es am Stammtisch.', pt: 'O melhor é contar no Stammtisch.', ok: true, producoes: ['Sagen Sie es am Donnerstag allen.', 'Der Doktor hat sie gemessen, sie ist richtig.'], set: ['pao:meier:korrigiert'], effect: 'fechar',
        reward: { xp: 10 }, rewardOnce: 'pao:meier:xp',
        reply: [{ who: 'meier', de: 'Mache ich. Am Donnerstag erzähle ich es allen, und die erste Runde zahle ich.', pt: 'Pode deixar. Na quinta conto para todos, e a primeira rodada é por minha conta.' }] },
    ],
  },
}

// O erro plausível vem primeiro (teste do turista): o clique às cegas reformula em vez de concluir.
const ordenar = (d: Dialog): Dialog => Object.fromEntries(Object.entries(d).map(([id, n]) => [id, {
  ...n, choices: [...n.choices].sort((a, b) => rank(a) - rank(b)),
}]))
const rank = (c: { ok: boolean; info?: boolean }) => (!c.ok ? 0 : c.info ? 1 : 2)

export const CAPITULO2: Record<Level, Dialog> = { A1: ordenar(A1), A2: ordenar(A2), B1: ordenar(B1) }
