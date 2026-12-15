// Conteúdo da fatia vertical de Freiburg (T-06). Só dados: o motor não tem frase alemã.
// Mesmos nós nos três níveis; o que muda é o que o jogador precisa entender para agir (T-09).
// Ao mudar uma fala, rode `node scripts/vozes.mjs` para atualizar o manifesto de áudio.
import type { Barks, CityContent, Dialog, Level } from '../core/types.ts'
import { loadStoryletPack, type StoryletPackJson } from '../core/storylets.ts'
import { DESAFIOS_FREIBURG, DESAFIO_CORRIDA } from './desafios.ts'
import freiburgStorylets from './data/freiburg-storylets.json' with { type: 'json' }
import freiburgMundo from './data/freiburg-mundo.json' with { type: 'json' }
import freiburgRoteiroArco1 from './data/freiburg-roteiro-arco1.json' with { type: 'json' }
import { MORADORES } from './freiburg-moradores.ts'
import { KROKODIL } from './freiburg-krokodil.ts'
import { FIOS_JONAS, MOSAIK, SPOTS_MOSAIK } from './freiburg-mosaik.ts'
import { CAPITULO2 } from './freiburg-cap2.ts'
import { CAPITULO3 } from './freiburg-cap3.ts'
import { CAPITULO4 } from './freiburg-cap4.ts'
import { CAPITULO6 } from './freiburg-cap6.ts'
import { PROVA_HUG } from './provas-elo.ts'
import { CAPITULO7 } from './freiburg-cap7.ts'
import { CAPITULO8 } from './freiburg-cap8.ts'
import { CAPITULO9 } from './freiburg-cap9.ts'
import { comOpcoesExtras, EXTRAS_FREIBURG } from './opcoes-extras.ts'
import { HARUTO } from './freiburg-haruto.ts'
import { FIOS_FREIBURG } from './freiburg-fios.ts'
import { aoPassarFreiburg } from './freiburg-ao-passar.ts'
import { PLACAS_FREIBURG, SPOTS_PLACAS } from './freiburg-placas.ts'
import { VOLTAM_FREIBURG } from './freiburg-voltam.ts'
import { atividadeBaechle, comercioHug, gatilhosFreiburg, PRECOS_HUG } from './freiburg-atividade.ts'
import { TAREFAS_FREIBURG } from './freiburg-tarefas.ts'

// Marcos da praça para onde quem passeia se vira ao parar (mesmas coordenadas dos rótulos do mapa).
const MUENSTER = { x: 3, z: -12 }
const FISCHBRUNNEN = { x: 27, z: 6 }
const MARKTSTAND = { x: 9, z: 4.5 }
const BAECKEREI = { x: -6, z: 23.25 }
const KAUFHAUS = { x: -31.5, z: 21.75 }
const RATHAUS = { x: -45, z: 13.5 }

const A1: Dialog = {
  lena_oi: {
    curriculo: ['de.can.pedir-informacao-e-ajuda', 'de.can.nomear-cores', 'de.gram.artigos-possessivos'],
    lines: [
      { who: 'lena', de: 'Du schon wieder! Mein Boot ist weg!', pt: 'Você de novo! Meu barco sumiu!', if: 'amiga' },
      { who: 'lena', de: 'Mein Boot! Mein Boot!', pt: 'Meu barco! Meu barco!', if: '!amiga' },
      { who: 'lena', de: 'Da!', pt: 'Ali!' },
    ],
    choices: [
      { de: 'Das rote?', pt: 'O vermelho?', ok: true, info: true, reply: [{ who: 'lena', de: 'Ja! Das rote! Da, im Wasser!', pt: 'Sim! O vermelho! Ali, na água!' }] },
      { de: 'Ich hole es!', pt: 'Eu pego!', ok: true, producoes: ['Ich helfe dir!', 'Ich hole das Boot!'], effect: 'ajudar' },
      { de: 'Brot?', pt: 'Pão?', ok: false, reply: [{ who: 'lena', de: 'Nein! Mein Boot! Da!', pt: 'Não! Meu barco! Ali!' }] },
      { de: 'Tschüss!', pt: 'Tchau!', ok: true, effect: 'ignorar', reply: [{ who: 'lena', de: 'Oh … Tschüss.', pt: 'Ah… tchau.' }] },
    ],
  },
  lena_volta: {
    curriculo: ['de.can.apresentar-se', 'de.can.cumprimentar', 'de.gram.perguntas-w'],
    lines: [
      { who: 'lena', de: 'Mein Boot! Danke!', pt: 'Meu barco! Obrigada!', if: 'pego' },
      { who: 'lena', de: 'Mein Boot! Nass … aber danke!', pt: 'Meu barco! Molhado… mas obrigada!', if: 'preso' },
      { who: 'lena', de: 'Ich bin Lena!', pt: 'Eu sou a Lena!' },
    ],
    choices: [
      { de: 'Hallo, Lena!', pt: 'Oi, Lena!', ok: true, producoes: ['Hier ist dein Boot!', 'Hallo! Ich bin neu hier.'], effect: 'devolvido' },
      { de: 'Wer? Jonas?', pt: 'Quem? O Jonas?', ok: true, info: true, skill: 'versoes', set: ['pista:jonas'], reward: { jobXp: 10 }, reply: [{ who: 'lena', de: 'Ja! Jonas! … Oder der Wind?', pt: 'Sim! O Jonas! … Ou o vento?' }] },
      { de: 'Wer bist du?', pt: 'Quem é você?', ok: true, info: true, reply: [{ who: 'lena', de: 'Lena! Oma hat die Bäckerei. Da!', pt: 'Lena! A vovó tem a padaria. Ali!' }] },
    ],
  },
  hug_oi: {
    curriculo: ['de.can.cumprimentar', 'de.can.fazer-compras-de-alimentos', 'de.can.perguntar-sobre-coisas', 'de.gram.artigo-indefinido-e-negacao'],
    lines: [
      { who: 'hug', de: 'Hallo! Du hast Lena geholfen! Danke!', pt: 'Olá! Você ajudou a Lena! Obrigada!', if: 'devolvido' },
      { who: 'hug', de: 'Hallo! Ich bin Frau Hug. Eine Brezel?', pt: 'Olá! Eu sou a Frau Hug. Um pretzel?' },
    ],
    choices: [
      { de: 'Ja, bitte!', pt: 'Sim, por favor!', ok: true, producoes: ['Ich möchte eine Brezel.', 'Eine Brezel, bitte.'], next: 'hug_tuete', set: ['item:Brezel'] },
      { de: 'Was ist da drin?', pt: 'O que tem dentro?', ok: true, info: true, skill: 'ingredientes', reward: { jobXp: 10 }, reply: [{ who: 'hug', de: 'Mehl, Wasser, Salz!', pt: 'Farinha, água, sal!' }] },
      { de: 'Ein Boot, bitte.', pt: 'Um barco, por favor.', ok: false, reply: [{ who: 'hug', de: 'Ein Boot? Haha, nein! Hier gibt es Brot.', pt: 'Um barco? Haha, não! Aqui tem pão.' }] },
    ],
  },
  hug_tuete: {
    curriculo: ['de.can.fazer-compras-de-alimentos', 'de.can.pagar-e-pedir-a-conta', 'de.can.contar-ate-vinte', 'de.gram.acusativo-basico'],
    lines: [
      { who: 'hug', de: 'Für dich gratis!', pt: 'Para você, de graça!', if: 'devolvido' },
      { who: 'hug', de: 'Ein Euro, bitte.', pt: 'Um euro, por favor.', if: '!devolvido' },
      { who: 'hug', de: 'Hier, in der Tüte.', pt: 'Aqui, no saquinho.' },
      { who: 'hug', de: 'Meine Enkelin Lena spielt am Bächle.', pt: 'Minha neta Lena brinca no Bächle.', if: '!devolvido' },
    ],
    choices: [
      { de: 'Hier, ein Euro.', pt: 'Aqui, um euro.', ok: true, producoes: ['Das ist ein Euro.', 'Ein Euro für die Brezel.'], effect: 'padaria', if: '!devolvido' },
      { de: 'Billiger, bitte?', pt: 'Mais barato, por favor?', ok: true, info: true, skill: 'pechinchar', if: '!devolvido', reward: { jobXp: 10 }, consequences: { priceDelta: -10 }, reply: [{ who: 'hug', de: 'Haha! Okay, neunzig Cent.', pt: 'Haha! Tá, noventa centavos.' }] },
      { de: 'Hier, zehn Euro.', pt: 'Aqui, dez euros.', ok: false, if: '!devolvido', reply: [{ who: 'hug', de: 'Zehn? Nein! Ein Euro!', pt: 'Dez? Não! Um euro!' }] },
      { de: 'Danke schön!', pt: 'Muito obrigado!', ok: true, producoes: ['Vielen Dank!', 'Danke für die Tüte!', 'Danke! Die Bäckerei ist super!'], effect: 'padaria', if: 'devolvido' },
    ],
  },
  lena_rennen: {
    curriculo: ['de.can.combinar-encontro-simples', 'de.can.nomear-cores'],
    lines: [
      { who: 'lena', de: 'Hallo! Du! Mein Freund vom Boot!', pt: 'Oi! Você! Meu amigo do barco!' },
      { who: 'lena', de: 'Zwei Boote! Ein Rennen?', pt: 'Dois barcos! Uma corrida?' },
    ],
    choices: [
      { de: 'Das grüne?', pt: 'O verde?', ok: true, info: true, reply: [{ who: 'lena', de: 'Ja! Das grüne ist deins. Das rote ist meins.', pt: 'Sim! O verde é seu. O vermelho é meu.' }] },
      { de: 'Ja! Los!', pt: 'Sim! Vamos!', ok: true, producoes: ['Ja, ein Rennen!', 'Los, ein Rennen!'], effect: 'regata' },
      { de: 'Nein, danke.', pt: 'Não, obrigado.', ok: true, effect: 'fim', set: ['rennen:nein'], reply: [{ who: 'lena', de: 'Schade! Morgen?', pt: 'Que pena! Amanhã?' }] },
    ],
  },
  lena_ende: {
    curriculo: ['de.can.despedir-se', 'de.gram.adjetivo-com-sein', 'de.can.contar-o-que-fez-no-passado'],
    lines: [
      { who: 'lena', de: 'Du bist schnell! Super!', pt: 'Você é rápido! Demais!', if: 'venceu' },
      { who: 'lena', de: 'Ich bin schneller! Haha!', pt: 'Eu sou mais rápida! Haha!', if: 'perdeu' },
      { who: 'lena', de: 'Morgen wieder?', pt: 'Amanhã de novo?' },
    ],
    choices: [{ de: 'Ja! Bis morgen!', pt: 'Sim! Até amanhã!', ok: true, producoes: ['Bis morgen, Lena!', 'Morgen wieder ein Rennen!'], effect: 'fim' }],
  },
}

const A2: Dialog = {
  lena_oi: {
    curriculo: ['de.gram.welcher-e-dieser'],
    lines: [
      { who: 'lena', de: 'Ach, du bist es! Mein Boot schwimmt schon wieder weg!', pt: 'Ah, é você! Meu barco está indo embora de novo!', if: 'amiga' },
      { who: 'lena', de: 'Hilfe! Mein Boot schwimmt weg!', pt: 'Socorro! Meu barco está indo embora!', if: '!amiga' },
    ],
    choices: [
      { de: 'Welches Boot? Das rote?', pt: 'Qual barco? O vermelho?', ok: true, info: true, reply: [{ who: 'lena', de: 'Ja, das rote mit dem weißen Segel!', pista: true, pt: 'Sim, o vermelho com a vela branca!' }] },
      { de: 'Keine Sorge, ich hole es!', pt: 'Não se preocupe, eu pego!', ok: true, producoes: ['Ich helfe dir!', 'Ich hole dein Boot!'], effect: 'ajudar' },
      { de: 'Schönes Wetter heute!', pt: 'Que tempo bonito hoje!', ok: false, reply: [{ who: 'lena', de: 'Was? Mein Boot! Es schwimmt weg!', pt: 'O quê? Meu barco! Está indo embora!' }] },
      { de: 'Tut mir leid, ich habe keine Zeit.', pt: 'Desculpe, não tenho tempo.', ok: true, effect: 'ignorar', reply: [{ who: 'lena', de: 'Oh … okay.', pt: 'Ah… tá.' }] },
    ],
  },
  lena_volta: {
    lines: [
      { who: 'lena', de: 'Du hast es gefunden! Danke!', pt: 'Você achou! Obrigada!', if: 'pego' },
      { who: 'lena', de: 'Oh, es war am Gitter … aber es ist noch ganz. Danke!', pt: 'Ah, estava na grade… mas ainda está inteiro. Obrigada!', if: 'preso' },
      { who: 'lena', de: 'Ich heiße Lena. Und du?', pt: 'Eu me chamo Lena. E você?' },
    ],
    choices: [
      { de: 'Freut mich, Lena! Ich bin neu in Freiburg.', pt: 'Prazer, Lena! Sou novo em Freiburg.', ok: true, producoes: ['Hier ist dein Boot mit dem Segel.', 'Ich bin neu hier.'], effect: 'devolvido' },
      { de: 'Wie ist das passiert?', pt: 'Como isso aconteceu?', ok: true, info: true, skill: 'versoes', set: ['pista:jonas'], reward: { jobXp: 10 }, reply: [{ who: 'lena', de: 'Jonas hat geschubst! Oder … vielleicht war es der Wind.', pt: 'O Jonas empurrou! Ou… talvez tenha sido o vento.' }] },
      { de: 'Ich habe Hunger.', pt: 'Estou com fome.', ok: true, info: true, reply: [{ who: 'lena', de: 'Haha! Meine Oma hat eine Bäckerei, gleich da drüben!', pt: 'Haha! Minha avó tem uma padaria, logo ali!' }] },
    ],
  },
  hug_oi: {
    lines: [
      { who: 'hug', de: 'Ach, Sie sind das! Lena hat mir alles erzählt.', pt: 'Ah, é o senhor! A Lena me contou tudo.', if: 'devolvido' },
      { who: 'hug', de: 'Guten Morgen! Was darf’s sein?', pt: 'Bom dia! O que vai ser?' },
    ],
    choices: [
      { de: 'Eine Brezel, bitte.', pt: 'Um pretzel, por favor.', ok: true, producoes: ['Ich möchte eine Brezel.', 'Ich hätte gern eine Brezel.', 'Danke, ich hätte gern eine Brezel.'], next: 'hug_tuete', set: ['item:Brezel'] },
      { de: 'Was ist in der Brezel drin?', pt: 'O que vai no pretzel?', ok: true, info: true, skill: 'ingredientes', reward: { jobXp: 10 }, reply: [{ who: 'hug', de: 'Mehl, Wasser, Salz und Lauge. Darum ist sie so braun.', pt: 'Farinha, água, sal e soda. Por isso fica tão marrom.' }] },
      { de: 'Wo ist der Bahnhof?', pt: 'Onde fica a estação?', ok: false, reply: [{ who: 'hug', de: 'Der Bahnhof ist geradeaus. Aber hier ist eine Bäckerei! Was möchten Sie?', pt: 'A estação é em frente. Mas aqui é uma padaria! O que o senhor quer?' }] },
    ],
  },
  hug_tuete: {
    lines: [
      { who: 'hug', de: 'Die geht heute aufs Haus.', pt: 'Hoje é por conta da casa.', if: 'devolvido' },
      { who: 'hug', de: 'Das macht einen Euro zwanzig.', pt: 'Dá um euro e vinte.', if: '!devolvido' },
      { who: 'hug', de: 'Möchten Sie eine Tüte?', pt: 'O senhor quer um saquinho?' },
      { who: 'hug', de: 'Ach, und meine Enkelin Lena spielt immer am Bächle, beim Fischbrunnen.', pt: 'Ah, e minha neta Lena sempre brinca no Bächle, perto da Fischbrunnen.', if: '!devolvido' },
    ],
    choices: [
      { de: 'Ja, gern. Danke!', pt: 'Sim, por favor. Obrigado!', ok: true, producoes: ['Ja, eine Tüte bitte.', 'Ich möchte eine Tüte.'], effect: 'padaria', set: ['tuete:ja'] },
      { de: 'Nein danke, ich esse sie gleich.', pt: 'Não, obrigado, vou comer já.', ok: true, producoes: ['Nein, ich brauche keine Tüte.', 'Nein danke, ich esse die Brezel gleich.'], effect: 'padaria' },
      { de: 'Geht es ein bisschen billiger?', pt: 'Dá para fazer um pouco mais barato?', ok: true, info: true, skill: 'pechinchar', if: '!devolvido', reward: { jobXp: 10 }, consequences: { priceDelta: -20 }, reply: [{ who: 'hug', de: 'Na gut, für Sie einen Euro.', pt: 'Tá bom, para o senhor um euro.' }] },
      { de: 'Zwölf Euro?', pt: 'Doze euros?', ok: false, if: '!devolvido', reply: [{ who: 'hug', de: 'Nein, nein: ein Euro zwanzig. Eins, zwei, null.', pt: 'Não, não: um euro e vinte. Um, dois, zero.' }] },
    ],
  },
  lena_rennen: {
    curriculo: ['de.can.falar-de-esporte-e-competicoes', 'de.can.propor-atividades-e-reagir'],
    lines: [
      { who: 'lena', de: 'Da bist du ja wieder! Schau mal, ich habe zwei Boote.', pt: 'Aí está você de novo! Olha, eu tenho dois barcos.' },
      { who: 'lena', de: 'Wollen wir ein Rennen machen? Bis zum Kaufhaus!', pt: 'Vamos apostar uma corrida? Até o Kaufhaus!' },
    ],
    choices: [
      { de: 'Gern! Welches Boot ist meins?', pt: 'Claro! Qual barco é o meu?', ok: true, info: true, reply: [{ who: 'lena', de: 'Das grüne! Opa hat es gebaut.', pt: 'O verde! O vovô que fez.' }] },
      { de: 'Ja, los geht’s!', pt: 'Sim, vamos lá!', ok: true, producoes: ['Ja, machen wir ein Rennen!', 'Ich will gewinnen!'], effect: 'regata' },
      { de: 'Heute nicht, vielleicht morgen.', pt: 'Hoje não, talvez amanhã.', ok: true, effect: 'fim', set: ['rennen:nein'], reply: [{ who: 'lena', de: 'Okay! Dann morgen!', pt: 'Tá! Então amanhã!' }] },
    ],
  },
  lena_ende: {
    curriculo: ['de.can.fazer-comparacoes'],
    lines: [
      { who: 'lena', de: 'Wow, du hast gewonnen! Morgen will ich Revanche!', pt: 'Uau, você ganhou! Amanhã eu quero revanche!', if: 'venceu' },
      { who: 'lena', de: 'Gewonnen! Aber du warst knapp dran.', pt: 'Ganhei! Mas foi por pouco.', if: 'perdeu' },
      { who: 'lena', de: 'Kommst du morgen wieder?', pt: 'Você volta amanhã?' },
    ],
    choices: [
      { de: 'Klar, bis morgen, Lena!', pt: 'Claro, até amanhã, Lena!', ok: true, producoes: ['Ja, morgen machen wir wieder ein Rennen!', 'Bis morgen!'], effect: 'fim' },
      { de: 'Vielleicht, mal sehen.', pt: 'Talvez, vamos ver.', ok: true, effect: 'fim' },
    ],
  },
}

const B1: Dialog = {
  lena_oi: {
    lines: [
      { who: 'lena', de: 'Du kommst wie gerufen! Mein Schiffle ist schon wieder abgehauen!', pt: 'Você chegou na hora certa! Meu Schiffle fugiu de novo!', if: 'amiga' },
      { who: 'lena', de: 'Mein Schiffle ist weggeschwommen!', pt: 'Meu Schiffle foi embora boiando!', if: '!amiga' },
      { who: 'lena', de: 'Es ist am Kaufhaus vorbei und dann links abgebogen, Richtung Martinstor.', pista: true, pt: 'Passou pelo Kaufhaus e depois virou à esquerda, na direção do Martinstor.' },
    ],
    choices: [
      { de: 'Wo bleibt es denn hängen?', pt: 'E onde ele fica preso?', ok: true, info: true, reply: [{ who: 'lena', de: 'Unten am Gitter vor dem Martinstor. Da bleibt alles hängen, und dann geht es kaputt!', pt: 'Lá embaixo, na grade antes do Martinstor. Tudo fica preso ali, e aí quebra!' }] },
      { de: 'Wer hat es gebaut?', pt: 'Quem construiu?', ok: true, info: true, reply: [{ who: 'lena', de: 'Mein Opa. Er ist Schreiner, seine Werkstatt ist gleich hinter dem Münster.', pt: 'Meu avô. Ele é marceneiro, a oficina dele fica logo atrás do Münster.' }] },
      { de: 'Bleib hier, ich laufe hinterher!', pt: 'Fique aqui, vou correr atrás!', ok: true, producoes: ['Ich helfe dir, bleib hier!', 'Ich hole dein rotes Schiffle!'], effect: 'ajudar' },
      { de: 'Dann bau dir doch ein neues.', pt: 'Então construa um novo.', ok: false, reply: [{ who: 'lena', de: 'Nein! Das hat Opa gebaut! Bitte hilf mir!', pt: 'Não! Foi o vovô que construiu! Por favor, me ajude!' }] },
      { de: 'Viel Glück, ich muss weiter.', pt: 'Boa sorte, preciso seguir.', ok: true, effect: 'ignorar', reply: [{ who: 'lena', de: 'Na toll …', pt: 'Que ótimo…' }] },
    ],
  },
  lena_volta: {
    lines: [
      { who: 'lena', de: 'Du hast es erwischt, bevor es ans Gitter kam!', pt: 'Você pegou antes de chegar na grade!', if: 'pego' },
      { who: 'lena', de: 'Es ist am Gitter hängen geblieben, das Segel ist eingerissen. Aber Opa kann das reparieren.', pt: 'Ficou preso na grade, a vela rasgou. Mas o vovô conserta.', if: 'preso' },
      { who: 'lena', de: 'Ich bin Lena. Bist du neu hier?', pt: 'Eu sou a Lena. Você é novo aqui?' },
    ],
    choices: [
      { de: 'Wie ist es eigentlich losgekommen?', pt: 'E como ele se soltou, afinal?', ok: true, info: true, skill: 'versoes', set: ['pista:jonas'], reward: { jobXp: 10 }, reply: [{ who: 'lena', de: 'Jonas hat es geschubst! … Na ja, vielleicht war es auch nur der Wind.', pt: 'O Jonas empurrou! … Bom, talvez tenha sido só o vento.' }] },
      { de: 'Was macht dein Opa genau?', pt: 'O que seu avô faz exatamente?', ok: true, info: true, reply: [{ who: 'lena', de: 'Er baut Möbel, Spielzeug, einfach alles aus Holz. Frag ihn mal!', pt: 'Ele faz móveis, brinquedos, tudo de madeira. Pergunta pra ele!' }] },
      { de: 'Ja, ich bin gerade angekommen und schaue mir die Stadt an.', pt: 'Sim, acabei de chegar e estou conhecendo a cidade.', ok: true, producoes: ['Ja, ich bin neu in Freiburg.', 'Ja, ich bin erst seit heute hier.'], effect: 'devolvido' },
    ],
  },
  hug_oi: {
    lines: [
      { who: 'hug', de: 'Ach, Sie sind der Held vom Bächle! Lena erzählt seit zehn Minuten von nichts anderem.', pt: 'Ah, o senhor é o herói do Bächle! A Lena não fala de outra coisa há dez minutos.', if: 'devolvido' },
      { who: 'hug', de: 'Morgen! Die Brezeln sind leider schon aus, aber ich hätte noch Laugenstangen, ganz frisch aus dem Ofen.', pt: 'Bom dia! Os pretzels infelizmente acabaram, mas ainda tenho Laugenstangen, fresquinhas do forno.' },
    ],
    choices: [
      { de: 'Dann nehme ich eine Laugenstange.', pt: 'Então vou levar uma Laugenstange.', ok: true, producoes: ['Ich hätte gern eine Laugenstange.', 'Ich möchte eine Laugenstange.'], next: 'hug_tuete', set: ['item:Laugenstange'] },
      { de: 'Was ist eigentlich im Nusszopf drin?', pt: 'O que vai no Nusszopf, afinal?', ok: true, info: true, skill: 'ingredientes', reward: { jobXp: 10 }, reply: [{ who: 'hug', de: 'Hefeteig, gemahlene Haselnüsse, ein bisschen Zimt und oben Zuckerguss.', pt: 'Massa de fermento, avelã moída, um pouco de canela e glacê por cima.' }] },
      { de: 'Eine Brezel, bitte.', pt: 'Um pretzel, por favor.', ok: false, reply: [{ who: 'hug', de: 'Wie gesagt, die Brezeln sind heute schon weg. Eine Laugenstange ist fast dasselbe!', pt: 'Como eu disse, os pretzels já acabaram hoje. Uma Laugenstange é quase a mesma coisa!' }] },
      { de: 'Haben Sie auch etwas Süßes?', pt: 'A senhora tem algo doce?', ok: true, producoes: ['Ich hätte gern etwas Süßes.'], next: 'hug_tuete', set: ['item:Nusszopf'], reply: [{ who: 'hug', de: 'Ein Stück Nusszopf vielleicht? Der ist von heute früh.', pt: 'Um pedaço de Nusszopf, talvez? É de hoje cedo.' }] },
    ],
  },
  hug_tuete: {
    lines: [
      { who: 'hug', de: 'Das geht heute aufs Haus, keine Widerrede.', pt: 'Hoje é por conta da casa, sem discussão.', if: 'devolvido' },
      { who: 'hug', de: 'Eine Laugenstange kostet normalerweise einen Euro vierzig.', pt: 'Uma Laugenstange normalmente custa um euro e quarenta.', if: 'item:Laugenstange' },
      { who: 'hug', de: 'Ein Stück Nusszopf kostet normalerweise zwei Euro dreißig.', pt: 'Um pedaço de Nusszopf normalmente custa dois euros e trinta.', if: 'item:Nusszopf' },
      { who: 'hug', de: 'Brauchen Sie eine Tüte, oder haben Sie einen Beutel dabei?', pt: 'O senhor precisa de um saquinho ou trouxe uma sacola?' },
      { who: 'hug', de: 'Und falls Sie meine Enkelin Lena sehen: Die spielt bestimmt wieder am Bächle.', pt: 'E se o senhor vir minha neta Lena: com certeza está brincando no Bächle de novo.', if: '!devolvido' },
    ],
    choices: [
      { de: 'Was kostet die Tüte?', pt: 'Quanto custa o saquinho?', ok: true, info: true, reply: [{ who: 'hug', de: 'Die Papiertüte ist umsonst. Nur für Plastik nehme ich zehn Cent.', pt: 'O saquinho de papel é de graça. Só o de plástico custa dez centavos.' }] },
      { de: 'Eine Tüte wäre nett, danke.', pt: 'Um saquinho seria ótimo, obrigado.', ok: true, producoes: ['Ich hätte gern eine Tüte.', 'Ich brauche eine Tüte.'], effect: 'padaria', set: ['tuete:ja'] },
      { de: 'Nein danke, ich habe einen Beutel dabei.', pt: 'Não, obrigado, trouxe uma sacola.', ok: true, producoes: ['Nein, ich habe schon einen Beutel.'], effect: 'padaria' },
      { de: 'Ist da noch ein kleiner Rabatt drin?', pt: 'Ainda cabe um descontinho?', ok: true, info: true, skill: 'pechinchar', if: '!devolvido', reward: { jobXp: 10 }, consequences: { priceDelta: -10 }, reply: [{ who: 'hug', de: 'Weil Sie so freundlich fragen: zehn Cent weniger.', pt: 'Como o senhor pediu com educação: dez centavos a menos.' }] },
      { de: 'Ich nehme lieber eine Brezel.', pt: 'Prefiro um pretzel.', ok: false, reply: [{ who: 'hug', de: 'Die sind doch aus! Also: Tüte oder Beutel?', pt: 'Mas eles acabaram! Então: saquinho ou sacola?' }] },
    ],
  },
  lena_rennen: {
    lines: [
      { who: 'lena', de: 'Da bist du ja! Opa hat mir noch ein Schiffle gebaut, für dich.', pt: 'Aí está você! O vovô fez mais um Schiffle, pra você.' },
      { who: 'lena', de: 'Wir machen ein Bächle-Rennen bis zum Kaufhaus. Aber Vorsicht: Bei den Blättern bleibt man gern hängen, dann musst du anschubsen!', pt: 'Vamos fazer uma corrida no Bächle até o Kaufhaus. Mas cuidado: nas folhas a gente costuma prender, aí você tem que dar um empurrão!' },
    ],
    choices: [
      { de: 'Was passiert, wenn mein Boot hängen bleibt?', pt: 'O que acontece se meu barco prender?', ok: true, info: true, reply: [{ who: 'lena', de: 'Dann läufst du hin und gibst ihm einen Schubs. Aber nicht ins Bächle treten!', pt: 'Aí você corre até lá e dá um empurrão. Mas não pise no Bächle!' }] },
      { de: 'Abgemacht! Ich lasse dich aber nicht gewinnen.', pt: 'Combinado! Mas não vou te deixar ganhar.', ok: true, producoes: ['Ja, machen wir ein Rennen!', 'Abgemacht, aber ich will gewinnen!'], effect: 'regata' },
      { de: 'Ein andermal, ich bin heute müde.', pt: 'Outro dia, hoje estou cansado.', ok: true, effect: 'fim', set: ['rennen:nein'], reply: [{ who: 'lena', de: 'Schade. Aber morgen ist Markt, da bin ich auch hier!', pt: 'Que pena. Mas amanhã tem feira, e eu vou estar aqui!' }] },
    ],
  },
  lena_ende: {
    lines: [
      { who: 'lena', de: 'Unglaublich, du hast mich geschlagen! Das erzähle ich Opa.', pt: 'Inacreditável, você me venceu! Vou contar pro vovô.', if: 'venceu' },
      { who: 'lena', de: 'Gewonnen! Ich kenne eben jede Kurve im Bächle.', pt: 'Ganhei! Eu conheço cada curva do Bächle.', if: 'perdeu' },
      { who: 'lena', de: 'Morgen ist Markt, da sind ganz viele Leute. Kommst du wieder?', pt: 'Amanhã tem feira, vai ter muita gente. Você volta?' },
    ],
    choices: [
      { de: 'Auf jeden Fall, dann kaufe ich auf dem Markt ein.', pt: 'Com certeza, aí eu faço compras na feira.', ok: true, producoes: ['Ja, morgen komme ich zum Markt.', 'Klar, wir sehen uns morgen beim Rennen!'], effect: 'fim' },
      { de: 'Mal sehen, ich weiß es noch nicht.', pt: 'Vamos ver, ainda não sei.', ok: true, effect: 'fim' },
    ],
  },
}

const barks = (b: Barks) => b

const rankEscolha = (c: { ok: boolean; info?: boolean }) => (!c.ok ? 0 : c.info ? 1 : 2)
/** Mescla placas/passante e acréscimos (`rev:` e ecos rotativos) nos nós repetíveis sem alterar falas existentes. */
const comVoltam = (n: Level, d: Dialog): Dialog => {
  const out: Dialog = { ...d, ...PLACAS_FREIBURG[n] }
  for (const [id, extra] of Object.entries(VOLTAM_FREIBURG[n])) {
    const node = out[id]
    if (!node) continue
    out[id] = {
      ...node,
      lines: [...node.lines, ...extra.lines],
      choices: extra.choices?.length
        ? [...node.choices, ...extra.choices].sort((a, b) => rankEscolha(a) - rankEscolha(b))
        : node.choices,
    }
  }
  return out
}

const freiburgBase: CityContent = {
  id: 'freiburg',
  name: 'Freiburg · Münsterplatz',
  lang: 'de',
  atividades: [atividadeBaechle],
  comercio: comercioHug,
  gatilhosTrilha: gatilhosFreiburg,
  pacote: {
    idioma: { nomeIdioma: 'alemão', escrita: 'latina', direcao: 'ltr', subtituloInicio: 'Uma praça viva com vários moradores disponíveis ao mesmo tempo.' },
    marcos: [
      { nome: 'Freiburger Münster', at: { x: 3, z: -12 } },
      { nome: 'Historisches Kaufhaus', at: { x: -31.5, z: 21.75 } },
      { nome: 'Fischbrunnen', at: { x: 30, z: 14.1 } },
      { nome: 'Bächle' },
    ],
    conexoes: { ligacoes: ['strasbourg'] },
    recursos: ['public/modelos/', 'public/voz/', 'public/texturas/chao_freiburg.jpg'],
  },
  intro: 'Explore a Münsterplatz. A torre do Münster ajuda a se orientar.',
  npcs: [
    // Lena: morador real (ID persistente 'lena'), conduzido pela atividade do Bächle (freiburg-atividade.ts).
    { id: 'lena', who: 'lena', at: { x: 30, z: 14.1 }, color: '#e0a020', modelo: 'lena', atividade: 'lena-barco',
      role: 'Neta da Frau Hug', summary: 'Brinca com o barquinho vermelho no Bächle, perto do Fischbrunnen.' },
    { id: 'hug', curriculo: ['de.can.fazer-compras-de-alimentos', 'de.can.pagar-e-pedir-a-conta', 'de.can.falar-da-rotina-diaria', 'de.can.tratar-por-du-ou-sie'], who: 'hug', at: { x: -6.6, z: 21.5 }, node: 'hug_oi', done: 'padaria',
      capitulos: [{ node: 'hug_lena', if: 'pista:schieber', done: 'hug:lena' }, { node: 'hug_c2', if: 'pao:aufgeklaert', done: 'hug:c2' }, { node: 'hug_du', if: 'temporada:anfitriao', done: 'hug:du-c' }, { node: 'hug_prova', if: ['elo:de:pronto', '!periodo:noite'], done: 'hug:prova', diario: true }, { node: 'hug_karte', if: 'n:hug:dia@:8', done: 'hug:karte-c' }, { node: 'hug_dia', if: '!periodo:noite', done: 'hug:dia', diario: true }], color: '#7a4e7e', apron: '#ffffff', work: true, modelo: 'frau_hug', objetoMao: 'hug_brezel',
      role: 'Padeira (Bäckerei Hug)', summary: 'Vende Brezel, Laugenstange e Nusszopf no lado sul da praça.',
      rotinaTrabalho: { postos: [{ x: -7.6, z: 21.3, lugar: 'estante', olharPara: { x: -7.6, z: 23.25 }, parada: [3, 6], gestos: ['arrumar'] }, { x: -5.75, z: 21, lugar: 'balcao', olharPara: { x: -6, z: 20.4 }, parada: [4, 7], gestos: ['cobrar', 'ocioso'] }, { x: -6, z: 21.85, lugar: 'vitrine', olharPara: BAECKEREI, parada: [2, 4], gestos: ['arrumar'] }] } },
    // Missão "Bitte nicht füttern!" (freiburg-krokodil.ts): o Jonas jura que há um crocodilo no canal; o turista pede o caminho.
    { id: 'jonas', curriculo: ['de.can.ler-avisos-e-placas-locais', 'de.can.falar-de-vizinhos-e-animais', 'de.can.falar-de-arte-e-imagens'], who: 'kind', at: { x: 27, z: 14 }, /* brinca junto ao Fischbrunnen, longe do Nico */ color: '#4a7fd0', scale: 0.62, node: 'jonas_kroko', done: 'kroko:c1',
      capitulos: [{ node: 'jonas_kroko2', if: 'kroko:gesehen', done: 'kroko:c2' },
        // freiburg-mosaik.ts: depois do crocodilo, "Ich sehe was" com os mosaicos do chão
        { node: 'jonas_mosaik', if: 'kroko:c2', done: 'mosaik:c1' },
        { node: 'jonas_mosaik2', if: ['mosaik:schluessel', 'mosaik:buch', 'mosaik:traube'], done: 'mosaik:c2' }] },
    { id: 'passant', curriculo: ['de.can.perguntar-e-dar-caminho', 'de.can.dar-e-entender-rotas-detalhadas', 'de.can.ler-avisos-e-placas-locais'], who: 'passant', at: { x: -40.5, z: 13.5 }, color: '#5a7a5a', capitulos: [{ node: 'passant_kroko', if: 'kroko:gesehen', done: 'kroko:c3' }, { node: 'passant_dia', if: ['padaria', '!kroko:wette'], done: 'passant:dia', diario: true }, { node: 'passant_dia', if: ['padaria', 'kroko:c3'], done: 'passant:dia', diario: true }],
      ronda: { pontos: [{ x: -40.5, z: 13.5, lugar: 'praca', olharPara: RATHAUS, parada: [6, 12] }, { x: -42, z: 11.5, lugar: 'praca', parada: [3, 6] }, { x: -38.8, z: 15.2, lugar: 'banco', olharPara: { x: -36, z: 13 }, parada: [4, 8] }], velocidade: 1.0, parada: 6 } },
    // Moradores da fila do roteiro: capítulo 1 em freiburg-moradores.ts (enredo no vault roteiro/enredo-freiburg.md).
    // Posições já na escala ×1,5 da cidade (06/12), ao lado das mesmas barracas e do Bächle de antes.
    { id: 'mia', role: 'Filha do Herr Hoffmann', summary: 'Constrói barquinhos para a corrida de sábado no Bächle e chama todos de Freitag; decidida, ama maçã e pede madeira ao Joris.', curriculo: ['de.can.falar-de-hobbys', 'de.can.falar-da-familia', 'de.can.falar-de-preferencias-alimentares', 'de.can.falar-de-esporte-e-competicoes'], who: 'mia', node: 'mia_oi', done: 'mia:c1', capitulos: [{ node: 'mia_c2', if: 'joris:werkstatt', done: 'mia:c2' }, { node: 'mia_c3', if: ['rennen:zusage', 'dia:sab'], done: 'mia:c3' }, { node: 'mia_apfel', if: ['tem:apfel', 'mia:c1'], done: 'mia:apfel-c', outroDia: true }], at: { x: 40.5, z: 15.1 }, color: '#e05a7a', modelo: 'mia_diorama',
      ronda: { pontos: [{ x: 40.5, z: 15.1, lugar: 'praca', olharPara: { x: 42.9, z: 13.7 }, parada: [3, 7] }, { x: 38.5, z: 17, lugar: 'brincar', parada: [2, 5] }, { x: 41.5, z: 17.5, lugar: 'praca', olharPara: FISCHBRUNNEN, parada: [3, 6] }], velocidade: 0.9, parada: 4 } },
    { id: 'hoffmann', role: 'Padeiro da feira, pai da Mia', summary: 'Faz Brezeln na feira da manhã e busca a Mia à uma; filho de padeiro, acha que pedir desculpas é sempre certo.', curriculo: ['de.can.apresentar-se', 'de.can.falar-da-familia', 'de.can.comprar-e-escolher-itens', 'de.can.falar-de-escola-e-experiencias'], who: 'hoffmann', node: 'hoffmann_oi', done: 'hoffmann:c1', capitulos: [{ node: 'hoffmann_c2', if: 'pao:gemessen', done: 'hoffmann:c2' }, { node: 'hoffmann_dia', if: ['hoffmann:c1', 'feira'], done: 'hoffmann:dia', diario: true }], at: { x: 42.9, z: 13.7 }, color: '#4a6a8a', modelo: 'jonas_hoffmann',
      ronda: { pontos: [{ x: 42.9, z: 13.7, lugar: 'praca', olharPara: { x: 40.5, z: 15.1 }, parada: [6, 12] }, { x: 45, z: 12, lugar: 'praca', parada: [3, 6] }, { x: 44.5, z: 15.5, lugar: 'praca', olharPara: FISCHBRUNNEN, parada: [4, 8] }], velocidade: 1.0, parada: 6 } },
    { id: 'yilmaz', curriculo: ['de.can.fazer-compras-de-alimentos', 'de.can.contar-ate-vinte', 'de.can.falar-de-preferencias-alimentares', 'de.can.perguntar-e-dar-caminho'], who: 'yilmaz', node: 'yilmaz_oi', done: 'yilmaz:c1', capitulos: [{ node: 'yilmaz_c2', if: 'pao:gemessen', done: 'yilmaz:c2' }, { node: 'yilmaz_dia', if: ['yilmaz:c1', 'feira'], done: 'yilmaz:dia', diario: true }], at: { x: 18.7, z: 4.5 }, color: '#c9703d', modelo: 'yilmaz',
      ronda: { pontos: [{ x: 18.7, z: 4.5, lugar: 'barraca', olharPara: { x: 16.2, z: 5.5 }, parada: [8, 14], gestos: ['arrumar', 'cobrar'] }, { x: 19.6, z: 2.6, lugar: 'praca', olharPara: MUENSTER, parada: [3, 6] }, { x: 20.3, z: 6.8, lugar: 'barraca', olharPara: { x: 16.2, z: 5.5 }, parada: [4, 8], gestos: ['arrumar'] }], velocidade: 1.35, parada: 6 } },
    { id: 'meier', role: 'Queijeiro da feira (Bergkäse)', summary: 'Vende queijo da montanha ao lado da Frau Yilmaz; palpiteiro do tempo e do SC Freiburg, é do Stammtisch de quinta na Weinstube.', curriculo: ['de.can.fazer-compras-de-alimentos', 'de.can.falar-do-tempo-e-clima', 'de.can.dizer-dias-da-semana', 'de.can.dar-opiniao-simples'], who: 'meier', node: 'meier_oi', done: 'meier:c1', capitulos: [{ node: 'meier_c2', if: 'pao:gemessen', done: 'meier:c2' }, { node: 'meier_dia', if: ['meier:c1', 'feira'], done: 'meier:dia', diario: true }], at: { x: 6.8, z: 4.5 }, color: '#8a7a4a', modelo: 'meier',
      ronda: { pontos: [{ x: 6.8, z: 4.5, lugar: 'barraca', olharPara: { x: 9.3, z: 5.5 }, parada: [8, 14], gestos: ['arrumar', 'cobrar'] }, { x: 5.2, z: 2.6, lugar: 'praca', olharPara: MUENSTER, parada: [3, 6] }, { x: 5.4, z: 6.8, lugar: 'barraca', olharPara: { x: 9.3, z: 5.5 }, parada: [4, 8], gestos: ['arrumar'] }], velocidade: 1.0, parada: 6 } },
    { id: 'joris', role: 'Carpinteiro viajante (Walz)', summary: 'Recém-chegado, procura uma oficina; generoso, dá o Wanderbuch com o primeiro carimbo e separa madeira para o barco da Mia.', curriculo: ['de.can.falar-de-trabalho-e-profissao', 'de.can.apresentar-se', 'de.can.falar-de-viagem-e-destinos', 'de.can.falar-de-planos-profissionais'], who: 'joris', node: 'joris_oi', done: 'joris:c1', capitulos: [{ node: 'joris_c2', if: 'sommer:platz', done: 'joris:c2' }, { node: 'joris_c3', if: 'rennen:mia', done: 'joris:c3' }], at: { x: -27, z: 9 }, color: '#2f2f2f', modelo: 'joris',
      ronda: { pontos: [{ x: -27, z: 9, lugar: 'praca', olharPara: RATHAUS, parada: [5, 9] }, { x: 0, z: 9.75, lugar: 'munster', olharPara: MUENSTER, parada: [3, 6], gestos: ['olhar'] }, { x: 24, z: 9, lugar: 'fonte', olharPara: FISCHBRUNNEN, parada: [6, 11], gestos: ['olhar', 'ocioso'] }, { x: 0, z: 11.25, lugar: 'barraca', olharPara: MARKTSTAND, parada: [4, 8] }], velocidade: 1.25, parada: 6 } },
    // Capítulo 2 (freiburg-cap2.ts): oficina atrás do Münster, medidas de pão no contraforte, Weinstube no Bächle.
    { id: 'sommer', curriculo: ['de.can.falar-de-oficina-e-conserto', 'de.can.dar-e-entender-instrucoes', 'de.can.falar-do-dia-de-trabalho', 'de.can.nomear-cores'], who: 'sommer', node: 'sommer_oi', done: 'sommer:c1', capitulos: [{ node: 'sommer_c2', if: 'sommer:lektion', done: 'sommer:c2', outroDia: true }, { node: 'sommer_c3', if: 'boot:gemessen', done: 'sommer:c3', outroDia: true }, { node: 'sommer_c4', if: 'boot:gesaegt', done: 'sommer:c4', outroDia: true }, { node: 'sommer_kaffee', if: ['tem:kaffee', 'sommer:c2'], done: 'sommer:kaffee-c', outroDia: true }, { node: 'sommer_auftrag', if: ['sommer:lektion', 'periodo:tarde'], done: 'sommer:auftrag', diario: true }], at: { x: 46.8, z: -13.6 }, color: '#6a5a8a', modelo: 'sommer' },
    { id: 'lenz', curriculo: ['de.can.falar-de-cultura-e-historia', 'de.can.descrever-a-cidade', 'de.can.contar-o-que-fez-no-passado', 'de.can.ler-avisos-e-placas-locais'], who: 'lenz', node: 'lenz_oi', done: 'lenz:c1', capitulos: [{ node: 'lenz_c2', if: 'pao:gemessen', done: 'lenz:c2' }, { node: 'lenz_sonntag', if: ['lenz:c1', 'dia:dom', '!periodo:noite'], done: 'lenz:domingo', diario: true }], at: { x: -19, z: -19 }, color: '#4a5a4a', modelo: 'lenz' },
    { id: 'seidel', curriculo: ['de.can.dizer-dias-da-semana', 'de.can.falar-de-festas-e-tradicoes', 'de.can.pedir-comida-e-bebida', 'de.can.apresentar-lugar-ou-restaurante'], who: 'seidel', node: 'seidel_oi', done: 'seidel:c1', capitulos: [{ node: 'seidel_qui', if: ['stammtisch:dabei', 'dia:qui', 'periodo:noite'], done: 'seidel:qui', diario: true }, { node: 'seidel_abend', if: ['seidel:c1', 'periodo:noite', '!dia:qui'], done: 'seidel:abend', diario: true }], at: { x: -14.5, z: 33 }, color: '#8a3a4a', modelo: 'seidel' },
    // Capítulo 4 (freiburg-cap4.ts): Nico (entregas de bicicleta), Selin (turno diário no café), Ana (fim da temporada).
    { id: 'nico', curriculo: ['de.can.falar-de-transporte', 'de.can.perguntar-e-dar-caminho', 'de.can.pedir-comida-e-bebida', 'de.can.falar-de-mobilidade-e-trajetos'], who: 'nico', node: 'nico_oi', done: 'nico:c1', capitulos: [{ node: 'nico_c2', if: 'nico:weg', done: 'nico:c2' }, { node: 'nico_c3', if: 'nico:sommer', done: 'nico:c3', outroDia: true }, { node: 'nico_c4', if: 'vogt:kiste', done: 'nico:c4', outroDia: true }, { node: 'nico_dia', if: ['nico:kaffeerad', '!periodo:noite'], done: 'nico:dia', diario: true }], at: { x: 12, z: 13 }, color: '#2f7a5a', modelo: 'player_m',
      // entregador: roda a cidade de bicicleta e para em cada ponto (padaria, Bächle, Fischbrunnen, feira)
      ronda: { pontos: [{ x: -1, z: 17.5, lugar: 'padaria', olharPara: BAECKEREI, parada: [8, 14] }, { x: 0, z: 11, parada: [1, 3] }, { x: 30, z: 11, lugar: 'fonte', olharPara: FISCHBRUNNEN, parada: [4, 8] }, { x: 42, z: 4, parada: [1, 3] }, { x: 30, z: -1.5, parada: [2, 5] }, { x: -20, z: -1.5, parada: [1, 3] }, { x: -27, z: -3, parada: [2, 4] }, { x: -33, z: -3, lugar: 'entrega', parada: [6, 12] }, { x: -33, z: 6, parada: [1, 3] }, { x: -20, z: 11, lugar: 'praca', olharPara: KAUFHAUS, parada: [3, 7] }], velocidade: 3.4, parada: 8 }, bicicleta: true },
    { id: 'selin', role: 'Atendente do café', summary: 'Atende sozinha no café e paga quatro euros a quem ajuda a ouvir os pedidos; bem-humorada, acha que trabalhar junto é mais divertido.', curriculo: ['de.can.pedir-comida-e-bebida', 'de.can.falar-de-trabalho-e-profissao', 'de.can.pedir-favor-e-resolver-mal-entendido', 'de.can.apresentar-lugar-ou-restaurante'], who: 'selin', node: 'selin_oi', done: 'selin:c1', capitulos: [{ node: 'selin_dia', if: ['selin:turno', '!periodo:noite'], done: 'selin:dia', diario: true }], at: { x: -2, z: -31 }, color: '#b0573a', modelo: 'player_f' },
    { id: 'ana', role: 'Estudante brasileira recém-chegada', summary: 'Veio do Brasil para estudar um ano em Freiburg; ainda se perde procurando a padaria, ri dos próprios tropeços e agradece cada ajuda.', curriculo: ['de.can.falar-de-paises-e-linguas', 'de.can.perguntar-e-dar-caminho', 'de.can.pedir-informacao-e-ajuda', 'de.can.falar-de-festas-e-tradicoes'], who: 'ana', node: 'ana_oi', done: 'ana:c1', if: 'joris:abschied', capitulos: [{ node: 'ana_c2', if: 'ana:weg', done: 'ana:c2' }], at: { x: -19, z: 14 }, color: '#3a6ab0', modelo: 'base_young',
      // recém-chegada: anda devagar pela praça olhando o celular e os marcos
      ronda: { pontos: [{ x: -19, z: 14, lugar: 'praca', olharPara: KAUFHAUS, parada: [5, 10] }, { x: -8, z: 12, lugar: 'padaria', olharPara: BAECKEREI, parada: [3, 6] }, { x: 4, z: 8.5, lugar: 'barraca', olharPara: MARKTSTAND, parada: [6, 12], gestos: ['olhar'] }, { x: -4, z: 4, lugar: 'munster', olharPara: MUENSTER, parada: [4, 8] }, { x: -24, z: 9, parada: [2, 5] }], velocidade: 1.2, parada: 7 } },
    // O Japão entra na trama (freiburg-haruto.ts): Haruto, carpinteiro de Kyoto, perto do Fischbrunnen.
    { id: 'haruto', role: 'Carpinteiro de templos, de Kyoto', summary: 'Constrói sem prego, só madeira; de passagem, procura o marceneiro Herr Vogt e pede que falem devagar: seu alemão ainda é pequeno.', curriculo: ['de.can.falar-de-paises-e-linguas', 'de.can.falar-de-oficina-e-conserto', 'de.can.telefonar-e-confirmar-detalhes', 'de.can.falar-de-viagem-e-destinos'], who: 'haruto', node: 'haruto_oi', done: 'haruto:c1', capitulos: [{ node: 'haruto_c2', if: 'haruto:vogt', done: 'haruto:c2', outroDia: true }, { node: 'haruto_c3', if: ['haruto:sommer', 'sommer:c1'], done: 'haruto:c3', outroDia: true }], at: { x: 33, z: 7.5 }, color: '#3a3a5a', modelo: 'fig_trabalhador',
      ronda: { pontos: [{ x: 33, z: 7.5, lugar: 'praca', olharPara: FISCHBRUNNEN, parada: [5, 10], gestos: ['olhar'] }, { x: 35.5, z: 10, lugar: 'banco', olharPara: { x: 31, z: 12.5 }, parada: [3, 7] }, { x: 31, z: 9.5, lugar: 'fonte', olharPara: FISCHBRUNNEN, parada: [6, 12] }], velocidade: 0.72, parada: 6 } },
    // Capítulo 3 (freiburg-cap3.ts): o Opa Vogt na porta da Weinstube, sem modelo próprio ainda.
    { id: 'vogt', role: 'Marceneiro aposentado, avô da Lena', summary: 'Fez a Walz até Viena quando jovem e esculpiu o Schiffle; orgulhoso da neta, adora Bergkäse e conta histórias no Stammtisch de quinta.', curriculo: ['de.can.falar-de-oficina-e-conserto', 'de.can.falar-da-familia', 'de.can.perguntar-sobre-trabalho-e-estudos', 'de.can.perguntar-como-esta'], who: 'vogt', node: 'vogt_oi', done: 'vogt:c1', capitulos: [{ node: 'vogt_c2', if: 'nico:kiste', done: 'vogt:c2' }, { node: 'vogt_kaese', if: ['tem:bergkaese', 'vogt:c1'], done: 'vogt:kaese-c', outroDia: true }], if: 'segredo:vogt', at: { x: -16.5, z: 30.5 }, color: '#5a4632', modelo: 'base_old' },
  ],
  speakers: { schild: 'Schild', mosaik: 'Mosaik', hug: 'Frau Hug', lena: 'Lena', passant: 'Passante', kind: 'Jonas', mia: 'Mia', hoffmann: 'Herr Hoffmann', yilmaz: 'Frau Yilmaz', meier: 'Herr Meier', joris: 'Joris', sommer: 'Frau Sommer', lenz: 'Dr. Lenz', seidel: 'Martina Seidel', vogt: 'Herr Vogt', nico: 'Nico', selin: 'Selin', ana: 'Ana', gast: 'Gast', haruto: 'Haruto' },
  provaElo: { npc: 'Frau Hug', onde: 'no balcão da padaria' },
  fios: [...FIOS_FREIBURG, ...FIOS_JONAS],
  // O que os moradores lembram entre visitas: o enredo (capítulos, fios, carimbos e prêmios já dados) não volta a zero.
  // A placa do canal (freiburg-krokodil.ts): só abre para quem apostou com o Jonas.
  spots: [{ id: 'krokodil-schild', at: { x: -14.5, z: 62.25 }, label: 'Schild am Kanal', kind: 'placa', speaker: 'schild',
    entries: [{ node: 'kroko_schild', if: ['kroko:wette', '!kroko:gesehen'] }] }, ...SPOTS_MOSAIK, ...SPOTS_PLACAS],
  memoria: ['wanderbuch', 'joris:', 'yilmaz:', 'meier:', 'hoffmann:', 'mia:', 'sommer:', 'lenz:', 'seidel:', 'vogt:', 'nico:', 'selin:', 'ana:',
    'hug:', 'pao:', 'stammtisch:', 'segredo:', 'rennen:mia', 'rennen:zusage', 'lena:verdade', 'temporada:', 'apfel:', 'bergkaese:', 'boot:', 'haruto:', 'kroko:', 'mosaik:'],
  dialog: {
    A1: comVoltam('A1', comOpcoesExtras({ ...A1, ...MORADORES.A1, ...CAPITULO2.A1, ...CAPITULO3.A1, ...CAPITULO4.A1, ...CAPITULO6.A1, ...PROVA_HUG.A1, ...CAPITULO7.A1, ...CAPITULO8.A1, ...CAPITULO9.A1, ...HARUTO.A1, ...KROKODIL.A1, ...MOSAIK.A1 }, 'A1', EXTRAS_FREIBURG)),
    A2: comVoltam('A2', comOpcoesExtras({ ...A2, ...MORADORES.A2, ...CAPITULO2.A2, ...CAPITULO3.A2, ...CAPITULO4.A2, ...CAPITULO6.A2, ...PROVA_HUG.A2, ...CAPITULO7.A2, ...CAPITULO8.A2, ...CAPITULO9.A2, ...HARUTO.A2, ...KROKODIL.A2, ...MOSAIK.A2 }, 'A2', EXTRAS_FREIBURG)),
    B1: comVoltam('B1', comOpcoesExtras({ ...B1, ...MORADORES.B1, ...CAPITULO2.B1, ...CAPITULO3.B1, ...CAPITULO4.B1, ...CAPITULO6.B1, ...PROVA_HUG.B1, ...CAPITULO7.B1, ...CAPITULO8.B1, ...CAPITULO9.B1, ...HARUTO.B1, ...KROKODIL.B1, ...MOSAIK.B1 }, 'B1', EXTRAS_FREIBURG)),
  },
  barks: {
    A1: barks({
      grito: { who: 'lena', de: 'Mein Boot!', pt: 'Meu barco!' },
      lenda: { who: 'passant', de: 'Oh! Du stehst im Bächle! Jetzt heiratest du in Freiburg!', pt: 'Oh! Você pisou no Bächle! Agora você vai casar em Freiburg!' },
      braco_errado: { who: 'passant', de: 'Das Boot? Nicht hier. Links!', pt: 'O barco? Não aqui. À esquerda!' },
      barco_errado: { who: 'lena', de: 'Nein! Nicht das! Das rote!', pt: 'Não! Esse não! O vermelho!' },
      barco_preso: { who: 'passant', de: 'Das Boot ist am Gitter!', pt: 'O barco está na grade!' },
      voltou: { who: 'lena', de: 'Hallo! Du bist wieder da!', pt: 'Oi! Você voltou!' },
      reencontro: { who: 'lena', de: 'Hallo! Hier! Komm!', pt: 'Oi! Aqui! Vem!' },
      folhas: { who: 'lena', de: 'Dein Boot hängt! Schnell!', pt: 'Seu barco prendeu! Rápido!' },
      wie_bitte: { who: 'lena', de: 'Wie bitte?', pt: 'Como?' },
    }),
    A2: barks({
      grito: { who: 'lena', de: 'Mein Boot! Hilfe!', pt: 'Meu barco! Socorro!' },
      lenda: { who: 'passant', de: 'Vorsicht! Wer ins Bächle tritt, heiratet jemanden aus Freiburg!', pt: 'Cuidado! Quem pisa no Bächle casa com alguém de Freiburg!' },
      braco_errado: { who: 'passant', de: 'Ein rotes Boot? Das ist nach links geschwommen, nicht hierher.', pt: 'Um barco vermelho? Ele foi para a esquerda, não para cá.' },
      barco_errado: { who: 'lena', de: 'Nein, das ist das Boot von Jonas! Meins ist rot.', pt: 'Não, esse é o barco do Jonas! O meu é vermelho.' },
      barco_preso: { who: 'passant', de: 'Schau mal, da hängt ein Boot am Gitter!', pt: 'Olha, tem um barco preso na grade!' },
      voltou: { who: 'lena', de: 'Hallo! Schön, dass du wieder da bist!', pt: 'Oi! Que bom que você voltou!' },
      reencontro: { who: 'lena', de: 'He, hallo! Komm mal her!', pt: 'Ei, oi! Vem cá!' },
      folhas: { who: 'lena', de: 'Dein Boot hängt in den Blättern!', pt: 'Seu barco prendeu nas folhas!' },
      wie_bitte: { who: 'lena', de: 'Wie bitte? Das verstehe ich nicht.', pt: 'Como? Não entendi.' },
    }),
    B1: barks({
      grito: { who: 'lena', de: 'Mein Schiffle! Halt!', pt: 'Meu Schiffle! Para!' },
      lenda: { who: 'passant', de: 'Vorsicht! Wer ins Bächle tritt, heiratet eine Freiburgerin oder einen Freiburger!', pt: 'Cuidado! Quem pisa no Bächle casa com uma freiburguesa ou um freiburguês!' },
      braco_errado: { who: 'passant', de: 'Suchst du ein rotes Schiffle? Das ist zum Martinstor geschwommen, in die andere Richtung!', pt: 'Procurando um Schiffle vermelho? Ele foi para o Martinstor, para o outro lado!' },
      barco_errado: { who: 'lena', de: 'Nein, das gehört Jonas. Meins ist das rote mit dem weißen Segel.', pt: 'Não, esse é do Jonas. O meu é o vermelho com a vela branca.' },
      barco_preso: { who: 'passant', de: 'Da unten am Gitter hängt ein Schiffle fest.', pt: 'Lá embaixo, na grade, tem um Schiffle preso.' },
      voltou: { who: 'lena', de: 'Na, da bist du ja wieder! Ich hab schon auf dich gewartet.', pt: 'Olha você aí de novo! Eu estava te esperando.' },
      reencontro: { who: 'lena', de: 'Hey, hier drüben! Ich hab eine Überraschung!', pt: 'Ei, aqui! Tenho uma surpresa!' },
      folhas: { who: 'lena', de: 'Ha, dein Schiffle hängt fest!', pt: 'Ha, seu Schiffle prendeu!' },
      wie_bitte: { who: 'lena', de: 'Wie meinst du das? Sag es noch mal anders.', pt: 'Como assim? Diz de outro jeito.' },
    }),
  },
  // Proposta de ritmo, pendente do Caio (P-03). Jogador corre a 4,5 m/s.
  tuning: {
    A1: { marker: true, gloss: 'sempre' },
    A2: { marker: false, gloss: 'toque' },
    B1: { marker: false, gloss: 'ajuda' },
  },
  lexicon: [
    { de: 'das Boot', pt: 'o barco', re: 'Boot|Schiffle' },
    { de: 'rot', pt: 'vermelho', re: '\\brot(e|en|es)?\\b' },
    { de: 'Hilfe', pt: 'socorro / ajuda', re: 'Hilfe|helfe|hilf' },
    { de: 'die Brezel', pt: 'o pretzel', re: 'Brezel' },
    { de: 'das Wanderbuch', pt: 'o caderno de viagem', re: 'Wanderbuch' },
    { de: 'die Werkstatt', pt: 'a oficina', re: 'Werkstatt' },
    { de: 'der Zimmermann', pt: 'o carpinteiro', re: 'Zimmermann' },
    { de: 'der Stempel', pt: 'o carimbo', re: 'Stempel' },
    { de: 'der Apfel', pt: 'a maçã', re: 'Apfel|Äpfel' },
    { de: 'der Käse', pt: 'o queijo', re: 'Käse' },
    { de: 'nebenan', pt: 'ao lado', re: 'nebenan' },
    { de: 'das Holz', pt: 'a madeira', re: 'Holz' },
    { de: 'der Schieber', pt: 'a comporta (do Bächle)', re: 'Schieber' },
    { de: 'die Weinstube', pt: 'a taberna de vinho', re: 'Weinstube' },
    { de: 'putzen', pt: 'limpar', re: '\\w*[Pp]utz\\w*' },
    { de: 'aufmachen', pt: 'abrir', re: 'aufgemacht|aufmachen|mach.{0,20}auf' },
    { de: 'die Birne', pt: 'a pera', re: 'Birne' },
    { de: 'messen', pt: 'medir', re: '\\w*(mess|miss|mess)\\w*' },
    { de: 'die Uhr', pt: 'o relógio', re: '\\w*[Uu]hr(en)?\\b' },
    { de: 'der Stammtisch', pt: 'a mesa dos habituais', re: 'Stammtisch' },
    { de: 'der Saft', pt: 'o suco', re: 'Saft' },
    { de: 'richtig', pt: 'certo', re: 'richtig' },
    { de: 'der Platz', pt: 'o lugar', re: '\\bPlatz\\b' },
    { de: 'das Maß', pt: 'a medida', re: 'Maße?|Masse?' },
    { de: 'markieren', pt: 'marcar', re: 'markier\\w*' },
    { de: 'der Doktor', pt: 'o doutor', re: 'Doktor' },
    { de: 'das Archiv', pt: 'o arquivo', re: 'Archiv' },
    { de: 'der Trick', pt: 'o truque', re: 'Trick' },
    { de: 'die Kurve', pt: 'a curva', re: 'Kurve' },
    { de: 'beschuldigen', pt: 'acusar', re: 'beschuldig\\w*' },
    { de: 'sich entschuldigen', pt: 'pedir desculpas', re: '[Ee]ntschuldig\\w*' },
    { de: 'süß', pt: 'doce', re: '[Ss]üß\\w*' },
    { de: 'der Bäcker', pt: 'o padeiro', re: 'Bäcker\\b' },
    { de: 'das Fahrrad', pt: 'a bicicleta', re: 'Fahrr(a|ä)d\\w*' },
    { de: 'die Kette', pt: 'a corrente', re: 'Kette' },
    { de: 'das Werkzeug', pt: 'a ferramenta', re: 'Werkzeug' },
    { de: 'liefern', pt: 'entregar', re: '[Ll]iefer\\w*' },
    { de: 'das Café', pt: 'o café (lugar)', re: 'Café' },
    { de: 'der Tee', pt: 'o chá', re: '\\bTee\\b' },
    { de: 'der Kuchen', pt: 'o bolo', re: 'Kuchen' },
    { de: 'die Milch', pt: 'o leite', re: 'Milch' },
    { de: 'arbeiten', pt: 'trabalhar', re: '\\w*[Aa]rbeit\\w*' },
    { de: 'duzen', pt: 'tratar por "du"', re: 'duzen' },
    { de: 'sägen', pt: 'serrar', re: '[Ss]äge\\w*|gesägt|sägen' },
    { de: 'Vorsicht!', pt: 'Cuidado!', re: 'Vorsicht' },
    { de: 'malen', pt: 'pintar', re: '\\bmalen\\b|gemalt' },
    { de: 'reparieren', pt: 'consertar', re: 'reparier\\w*' },
    { de: 'die Kiste', pt: 'a caixa (de madeira)', re: 'Kisten?' },
    { de: 'Prost!', pt: 'Saúde! (brinde)', re: 'Prost' },
    { de: 'das Rätsel', pt: 'a adivinha', re: 'Rätsel' },
    { de: 'der Zahn', pt: 'o dente', re: 'Zahn|Zähne' },
    { de: 'beißen', pt: 'morder', re: 'beiß\\w*|beißt' },
    { de: 'der Kamm', pt: 'o pente', re: 'Kamm' },
    { de: 'schneien', pt: 'nevar', re: 'geschneit|schneit' },
    { de: 'heißen', pt: 'chamar-se', re: 'hei(ß|ss)(e|t|en)\\b' },
    { de: 'der Papa / der Opa', pt: 'o papai / o vovô', re: '\\b(Papa|Opa)\\b' },
    { de: 'das Brot', pt: 'o pão', re: '\\bBrot\\b' },
    { de: 'zwanzig', pt: 'vinte', re: 'zwanzig' },
    { de: 'die Tüte', pt: 'o saquinho', re: 'Tüte' },
    { de: 'danke', pt: 'obrigado', re: 'danke' },
    { de: 'das Gitter', pt: 'a grade', re: 'Gitter' },
    { de: 'links', pt: 'à esquerda', re: '\\blinks\\b' },
    { de: 'bauen', pt: 'construir', re: 'gebaut|bauen|\\bbau\\b|baut' },
    { de: 'das Rennen', pt: 'a corrida', re: 'Rennen' },
    { de: 'gewinnen', pt: 'ganhar', re: 'gewonnen|gewinnen' },
    { de: 'morgen', pt: 'amanhã', re: '\\b[Mm]orgen\\b(?!!)' },
    { de: 'die Enkelin', pt: 'a neta', re: 'Enkelin' },
    { de: 'der Markt', pt: 'a feira', re: 'Markt' },
    { de: 'noch einmal', pt: 'mais uma vez', re: 'noch einmal' },
    { de: 'langsamer', pt: 'mais devagar', re: 'langsamer' },
    { de: 'das Segel', pt: 'a vela', re: 'Segel' },
    { de: 'die Laugenstange', pt: 'o pãozinho de soda (comprido)', re: 'Laugenstangen?' },
    { de: 'der Nusszopf', pt: 'a trança doce de nozes', re: 'Nusszopf' },
    { de: 'der Beutel', pt: 'a sacola', re: 'Beutel' },
    { de: 'die Bäckerei', pt: 'a padaria', re: 'Bäckerei' },
    // Palavras fora da faixa de frequência do nível que as falas já usavam: ganham glosa e entram na revisão (régua de aquisição).
    { de: 'tschüss', pt: 'tchau', re: '[Tt]schüss' },
    { de: 'die Oma', pt: 'a vovó', re: '\\bOma\\b' },
    { de: 'nass', pt: 'molhado', re: '\\b[Nn]ass\\b' },
    { de: 'meins / deins', pt: 'o meu / o seu', re: '\\b[MmDd]eins\\b' },
    { de: 'weiß', pt: 'branco', re: '\\bweiße[nrs]?\\b' },
    { de: 'schubsen', pt: 'empurrar', re: '(ge|an)?[Ss]chubs\\w*' },
    { de: 'drüben', pt: 'ali do outro lado', re: 'drüben' },
    { de: 'geradeaus', pt: 'em frente', re: 'geradeaus' },
    { de: 'der Schreiner', pt: 'o marceneiro', re: 'Schreiner' },
    { de: 'der Nagel', pt: 'o prego', re: 'Nagel' },
    { de: 'der Tempel', pt: 'o templo', re: 'Tempel' },
    { de: 'das Krokodil', pt: 'o crocodilo', re: 'Krokodil' },
    { de: 'füttern', pt: 'alimentar (um bicho)', re: 'füttern' },
    { de: 'das Schild', pt: 'a placa', re: '\\bSchild\\b' },
    { de: 'der Stein', pt: 'a pedra', re: '\\bStein(?:e|en)?\\b' },
    { de: 'der Schlüssel', pt: 'a chave', re: 'Schlüssel' },
    { de: 'die Traube', pt: 'o cacho de uva', re: 'Traube' },
  ],
  helpers: { repeat: 'Noch einmal, bitte.', slow: 'Langsamer, bitte.', bye: 'Tschüss, bis später!', byePt: 'Tchau, até mais!' },
  shop: PRECOS_HUG as CityContent['shop'],
  eventRewards: {
    lenda: { collect: 'lenda-baechle', xp: 5 },
    barco_pego: { xp: 15 },
    regata_venceu: { xp: 30, item: 'schiffle', friend: 'Lena' },
    regata_perdeu: { xp: 20, item: 'schiffle', friend: 'Lena' },
  },
  challenges: [...DESAFIOS_FREIBURG, DESAFIO_CORRIDA],
  aoPassar: aoPassarFreiburg,
}

const rawFreiburgStorylets = freiburgStorylets as StoryletPackJson
const freiburgStoryletsPatch: StoryletPackJson = {
  ...rawFreiburgStorylets,
  // Preserva `node: 'jonas_kroko'`, `done: 'kroko:c1'` e `capitulos` da main no Jonas, anexando os storylets da #21.
  npcs: (rawFreiburgStorylets.npcs ?? []).map(n => {
    if (n.id !== 'jonas') return n
    const { node: _node, ...rest } = n
    return rest
  }),
}
const freiburgComStorylets: CityContent = loadStoryletPack(freiburgBase, freiburgStoryletsPatch)
const freiburgComMundo: CityContent = loadStoryletPack(freiburgComStorylets, freiburgMundo as StoryletPackJson)
// Arco 1 do roteiro A1→B1 (Palavras emprestadas): capítulos somam aos existentes, nada da base é reescrito.
export const freiburg: CityContent = loadStoryletPack(freiburgComMundo, freiburgRoteiroArco1 as unknown as StoryletPackJson)
// Campo da instância de tarefa (o tipo entra no motor). O objeto da cidade carrega os dados sem ramo novo.
Object.assign(freiburg, { tarefas: TAREFAS_FREIBURG })
