// Missão "A fornada da winstub" (fio `fournee` do caderno; issue #473). 8º fio de Strasbourg, paralelo aos 7 existentes.
// Gancho: depois do prato do dia na winstub (`mathis:winstub`), o Mathis propõe reviver a fornada compartilhada da
// Alsácia e manda a tarte flambée dele ao forno da Madame Roux. Fato real: na Alsácia, as famílias que não tinham
// forno em casa levavam a tarte flambée (Flammekueche) ao forno do padeiro no dia do pão; ela assava depois do pão,
// quando o forno a lenha perdia temperatura, e se comia quente, partilhada com os dedos — hoje um prato de winstub.
// Percurso: Mathis (vous) entrega a tarte → Madame Roux (vous) assa depois do pão → Mathis (vous) partilha ao midi
// com o Henri (que almoça lá todo meio-dia, strasbourg-winstub.ts) e o Théo (acordeão na calçada). Sem história
// linear: abre por um morador opcional, não rouba a seta nem a dica do enredo (Roux → Estojo → Gare).
// Só dados (T-06). Flags `fournee:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// Régua: palavra nova no lexicon « le four » (≥ 3 aparições por nível, volta por `rev:four` na boca da Roux);
// reusa « la tarte flambée », « le bouquiniste », « le musicien », « la boulangerie », « est-ce que », « s’il vous plaît ».
// Norte: itens reais de origin/mission/260:src/content/curriculo/fr.ts (fr-2026.12.1), pouco cobertos até aqui
// (comprar-alimentos, relacoes, contar-passado, transporte) + rotina e preco.
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>

const tarte = { city: 'strasbourg', npc: 'Mathis', story: 'Tarte flambée que o Mathis preparou na winstub e o herói levou ao forno da Madame Roux, depois do pão — a fornada compartilhada da Alsácia.' }

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Mathis (vous), depois do prato do dia: a tradição da fornada e a tarte para o forno da Roux.
  const mathis_fournee: DialogNode = {
    curriculo: ['fr.can.rotina', 'fr.can.comprar-alimentos', 'fr.can.transporte'],
    lines: [
      diz('mathis', {
        A1: ['Vous avez aimé la tarte flambée ? Merci !', 'Você gostou da tarte flambée? Obrigado!'],
        A2: ['Vous avez aimé la tarte flambée ? Moi, je l’adore !', 'Você gostou da tarte flambée? Eu a adoro!'],
        B1: ['Vous avez aimé la tarte flambée ? Moi, je la prépare avec plaisir, comme toujours.', 'Você gostou da tarte flambée? Eu a preparo com prazer, como sempre.'],
      }),
      diz('mathis', {
        A1: ['Chaque matin, je prépare la tarte flambée du jour.', 'Toda manhã, preparo a tarte flambée do dia.'],
        A2: ['Chaque matin, je prépare la tarte flambée du jour, et j’en garde une autre.', 'Toda manhã, preparo a tarte flambée do dia, e guardo uma outra.'],
        B1: ['Chaque matin, je prépare celle du jour, et j’en garde une pour une vieille tradition.', 'Toda manhã, preparo a do dia, e guardo uma para uma velha tradição.'],
      }),
      diz('mathis', {
        A1: ['Henri, le bouquiniste, prend un café ici à midi.', 'O Henri, o livreiro, toma um café aqui ao meio-dia.'],
        A2: ['Henri, le bouquiniste, mange ici à midi et prend un café.', 'O Henri, o livreiro, almoça aqui ao meio-dia e toma um café.'],
        B1: ['Henri, le bouquiniste, mange ici chaque midi et prend un café : il connaît la tradition, lui aussi.', 'O Henri, o livreiro, almoça aqui todo meio-dia e toma um café: ele também conhece a tradição.'],
      }),
      diz('mathis', {
        A1: ['J’ai une autre tarte flambée.', 'Tenho outra tarte flambée.'],
        A2: ['J’ai une autre tarte flambée : au four de Madame Roux, après le pain.', 'Tenho outra tarte flambée: ao forno da Madame Roux, depois do pão.'],
        B1: ['En Alsace, la tradition est simple : la tarte flambée des familles va au four de la boulangerie, après le pain.', 'Na Alsácia, a tradição é simples: a tarte flambée das famílias vai ao forno da padaria, depois do pão.'],
      }),
      diz('mathis', {
        A1: ['Au four de Madame Roux, après le pain !', 'Ao forno da Madame Roux, depois do pão!'],
        A2: ['Avant, les familles n’avaient pas de four à la maison.', 'Antes, as famílias não tinham forno em casa.'],
        B1: ['Madame Roux est juste sur la place : allez à pied, et dites : après le pain.', 'A Madame Roux fica bem na praça: vá a pé, e diga: depois do pão.'],
      }),
      diz('mathis', {
        A1: ['Allez chez elle à pied : c’est près !', 'Vá até ela a pé: é perto!'],
        A2: ['Le four de Madame Roux est près : allez à pied.', 'O forno da Madame Roux fica perto: vá a pé.'],
        B1: ['Vous pouvez la porter à pied : la boulangerie est près d’ici, sur la place.', 'Você pode levá-la a pé: a padaria fica perto daqui, na praça.'],
      }),
    ],
    choices: [
      { // errada plausível: o herói com fome quer comer a tarte crua agora; o Mathis reformula com o destino certo
        de: por('Oui, je mange la tarte flambée maintenant !', 'Oui, je mange la tarte flambée tout de suite !', 'Oui, je mange la tarte flambée maintenant : j’ai trop faim !'),
        pt: por('Sim, eu como a tarte flambée agora!', 'Sim, eu como a tarte flambée já!', 'Sim, eu como a tarte flambée agora: estou com muita fome!'), ok: false,
        reply: [
          diz('mathis', {
            A1: ['Non ! La tarte flambée va au four.', 'Não! A tarte flambée vai ao forno.'],
            A2: ['Non, non ! La tarte flambée va au four de Madame Roux, après le pain.', 'Não, não! A tarte flambée vai ao forno da Madame Roux, depois do pão.'],
            B1: ['Non, non ! Cette tarte flambée est pour le four de Madame Roux, après le pain.', 'Não, não! Esta tarte flambée é para o forno da Madame Roux, depois do pão.'],
          }),
          diz('mathis', {
            A1: ['Après le pain, pas maintenant !', 'Depois do pão, não agora!'],
            A2: ['Pas maintenant : elle est pour le four, pas pour vous !', 'Agora não: ela é para o forno, não para você!'],
            B1: ['Pas maintenant : la tradition, c’est de la partager à midi, pas de la manger seul !', 'Agora não: a tradição é partilhá-la ao meio-dia, não comê-la sozinho!'],
          }),
        ],
      },
      { // curiosidade: o fato real da fornada compartilhada (o forno do padeiro depois do pão)
        de: por('Pourquoi le four de Madame Roux ?', 'Pourquoi la tarte flambée va au four de Madame Roux ?', 'Pourquoi la tarte flambée va au four de la boulangerie ?'),
        pt: por('Por que o forno da Madame Roux?', 'Por que a tarte flambée vai ao forno da Madame Roux?', 'Por que a tarte flambée vai ao forno da padaria?'), ok: true, info: true,
        reply: [
          diz('mathis', {
            A1: ['Avant, les familles n’avaient pas de four.', 'Antes, as famílias não tinham forno.'],
            A2: ['Avant, les familles n’avaient pas de four à la maison.', 'Antes, as famílias não tinham forno em casa.'],
            B1: ['Avant, les familles n’avaient pas de four à la maison : c’est la tradition d’Alsace.', 'Antes, as famílias não tinham forno em casa: é a tradição da Alsácia.'],
          }),
          diz('mathis', {
            A1: ['La tarte flambée va au four de Madame Roux.', 'A tarte flambée vai ao forno da Madame Roux.'],
            A2: ['Après le pain, le four est moins chaud : la tarte flambée est vite prête.', 'Depois do pão, o forno está menos quente: a tarte flambée fica pronta rápido.'],
            B1: ['Après le pain, le four est moins chaud : la tarte flambée est vite prête, sans brûler.', 'Depois do pão, o forno está menos quente: a tarte flambée fica pronta rápido, sem queimar.'],
          }),
          diz('mathis', {
            A1: ['Après le pain, le four est moins chaud.', 'Depois do pão, o forno está menos quente.'],
            A2: ['C’est la tradition d’Alsace : on la refait ensemble !', 'É a tradição da Alsácia: a gente a revive junto!'],
            B1: ['Et on la partage avec les voisins, encore chaude : c’est meilleur ensemble !', 'E a gente a partilha com os vizinhos, ainda quente: é melhor junto!'],
          }),
          diz('mathis', {
            A1: ['La tarte flambée est vite prête, sans brûler !', 'A tarte flambée fica pronta rápido, sem queimar!'],
            A2: ['Et on la partage avec les voisins, encore chaude !', 'E a gente a partilha com os vizinhos, ainda quente!'],
            B1: ['C’est la tradition d’Alsace : on la refait ensemble, et vous en êtes !', 'É a tradição da Alsácia: a gente a revive junto, e você faz parte!'],
          }),
        ],
      },
      { // certa: aceita levar a tarte ao forno da Roux, depois do pão; grava a flag que a Roux e o caderno lembram
        de: por('Oui, je veux bien ! Chez Madame Roux, après le pain.', 'Oui, je veux bien ! Je la porte chez Madame Roux, après le pain.', 'Oui, je veux bien ! Je la porte à pied chez Madame Roux : après le pain, s’il vous plaît.'),
        pt: por('Sim, quero sim! Na Madame Roux, depois do pão.', 'Sim, quero sim! Eu a levo à Madame Roux, depois do pão.', 'Sim, quero sim! Eu a levo a pé à Madame Roux: depois do pão, por favor.'), ok: true,
        producoes: por(
          ['Oui, je veux bien.', 'Je porte la tarte chez Madame Roux.', 'Chez Madame Roux, après le pain.', 'Après le pain, s’il vous plaît.'],
          ['Oui, je veux bien.', 'Je porte la tarte flambée chez Madame Roux.', 'Chez Madame Roux, après le pain, s’il vous plaît.', 'Je veux bien la porter à pied.'],
          ['Oui, je veux bien.', 'Je porte la tarte flambée chez Madame Roux.', 'Chez Madame Roux, après le pain.', 'Je veux bien la porter à pied, après le pain.'],
        ),
        effect: 'fechar',
        reward: { xp: 10, friend: 'Mathis', item: 'tarte-fournee', provenance: tarte }, rewardOnce: 'fournee:tarte:item',
        reply: [
          diz('mathis', {
            A1: ['Merci ! Voilà la tarte flambée.', 'Obrigado! Aqui está a tarte flambée.'],
            A2: ['Merci beaucoup ! Voilà la tarte flambée, toute prête.', 'Muito obrigado! Aqui está a tarte flambée, toda pronta.'],
            B1: ['Merci beaucoup ! Voilà la tarte flambée, toute prête pour le four.', 'Muito obrigado! Aqui está a tarte flambée, toda pronta para o forno.'],
          }),
          diz('mathis', {
            A1: ['Dites à Madame Roux : après le pain !', 'Diga à Madame Roux: depois do pão!'],
            A2: ['Dites à Madame Roux : après le pain, quand le four est moins chaud.', 'Diga à Madame Roux: depois do pão, quando o forno está menos quente.'],
            B1: ['Dites à Madame Roux : après le pain, quand le four est moins chaud. Elle va adorer !', 'Diga à Madame Roux: depois do pão, quando o forno está menos quente. Ela vai adorar!'],
          }),
        ],
      },
    ],
  }

  // 2. Madame Roux (vous): o forno dela assa a tarte depois do pão; dizer « après le pain » decide a fornada.
  const roux_fournee: DialogNode = {
    curriculo: ['fr.can.preco', 'fr.can.rotina'],
    lines: [
      diz('roux', {
        A1: ['Bonjour ! Mathis m’a parlé de la tarte flambée.', 'Bom dia! O Mathis me falou da tarte flambée.'],
        A2: ['Bonjour ! Mathis m’a parlé de la tarte flambée : elle est pour mon four ?', 'Bom dia! O Mathis me falou da tarte flambée: ela é para o meu forno?'],
        B1: ['Bonjour ! Mathis m’a parlé de la tarte flambée : elle est pour mon four, comme les familles d’autrefois ?', 'Bom dia! O Mathis me falou da tarte flambée: ela é para o meu forno, como as famílias de antigamente?'],
      }),
      diz('roux', {
        A1: ['Chaque matin, je fais le pain d’abord.', 'Toda manhã, faço o pão primeiro.'],
        A2: ['Chaque matin, je fais le pain d’abord, dans mon four à bois.', 'Toda manhã, faço o pão primeiro, no meu forno a lenha.'],
        B1: ['Chaque matin, je fais le pain d’abord : mon four à bois est très chaud, et la tarte flambée attend.', 'Toda manhã, faço o pão primeiro: meu forno a lenha está muito quente, e a tarte flambée espera.'],
      }),
      diz('roux', {
        A1: ['Mon four est très chaud pour le pain.', 'Meu forno está muito quente para o pão.'],
        A2: ['Après le pain, le four est moins chaud : la tarte flambée attend.', 'Depois do pão, o forno está menos quente: a tarte flambée espera.'],
        B1: ['Après le pain, le four est moins chaud : la tarte flambée est vite prête, sans brûler.', 'Depois do pão, o forno está menos quente: a tarte flambée fica pronta rápido, sem queimar.'],
      }),
      diz('roux', {
        A1: ['La tarte flambée, c’est quand ?', 'A tarte flambée, é quando?'],
        A2: ['Alors, la tarte flambée, c’est quand ?', 'Então, a tarte flambée, é quando?'],
        B1: ['Alors, vous me dites : la tarte flambée, c’est quand ?', 'Então, você me diz: a tarte flambée, é quando?'],
      }),
    ],
    choices: [
      { // errada plausível: « avant le pain » (o forno está quente demais antes do pão); a Roux reformula
        de: por('Avant le pain !', 'Avant le pain, s’il vous plaît !', 'Avant le pain, s’il vous plaît : le four est plus chaud, non ?'),
        pt: por('Antes do pão!', 'Antes do pão, por favor!', 'Antes do pão, por favor: o forno está mais quente, não?'), ok: false,
        reply: [
          diz('roux', {
            A1: ['Avant le pain ? Non : après le pain !', 'Antes do pão? Não: depois do pão!'],
            A2: ['Avant le pain ? Non, non : après le pain, quand le four est moins chaud.', 'Antes do pão? Não, não: depois do pão, quando o forno está menos quente.'],
            B1: ['Avant le pain ? Non : après le pain, quand le four est moins chaud.', 'Antes do pão? Não: depois do pão, quando o forno está menos quente.'],
          }),
          diz('roux', {
            A1: ['Le four est trop chaud avant.', 'O forno está quente demais antes.'],
            A2: ['Trop chaud avant : la tarte flambée brûle !', 'Quente demais antes: a tarte flambée queima!'],
            B1: ['Trop chaud avant : la tarte flambée brûle ! C’est la tradition d’Alsace, après le pain.', 'Quente demais antes: a tarte flambée queima! É a tradição da Alsácia, depois do pão.'],
          }),
        ],
      },
      { // curiosidade: o preço da fornada (nada — vizinhos partilham o forno e a mesa)
        de: por('Ça fait combien ?', 'Ça fait combien, pour le four ?', 'Ça fait combien, pour le four ?'),
        pt: por('Quanto é?', 'Quanto é, pelo forno?', 'Quanto é, pelo forno?'), ok: true, info: true,
        reply: [
          diz('roux', {
            A1: ['Rien ! Mathis partage sa tarte flambée avec moi.', 'Nada! O Mathis partilha a tarte flambée dele comigo.'],
            A2: ['Rien du tout ! Mathis partage sa tarte flambée avec moi.', 'Nada de nada! O Mathis partilha a tarte flambée dele comigo.'],
            B1: ['Rien du tout ! Mathis partage sa tarte flambée avec moi, et moi je partage mon pain avec lui.', 'Nada de nada! O Mathis partilha a tarte flambée dele comigo, e eu partilho o meu pão com ele.'],
          }),
          diz('roux', {
            A1: ['C’est la tradition : on partage !', 'É a tradição: a gente partilha!'],
            A2: ['Et moi, je partage mon pain avec lui : c’est normal !', 'E eu partilho o meu pão com ele: é normal!'],
            B1: ['C’est la tradition d’Alsace : les voisins partagent le four et la table.', 'É a tradição da Alsácia: os vizinhos partilham o forno e a mesa.'],
          }),
        ],
      },
      { // certa: « après le pain » em francês; a Roux assa a tarte e manda levar ao Mathis
        de: por('Après le pain, s’il vous plaît !', 'Après le pain, s’il vous plaît : quand le four est moins chaud.', 'Après le pain, s’il vous plaît : quand le four est moins chaud, comme les familles d’autrefois.'),
        pt: por('Depois do pão, por favor!', 'Depois do pão, por favor: quando o forno está menos quente.', 'Depois do pão, por favor: quando o forno está menos quente, como as famílias de antigamente.'), ok: true,
        producoes: por(
          ['Après le pain.', 'Après le pain, s’il vous plaît.', 'La tarte flambée va au four après le pain.', 'C’est après le pain, merci.'],
          ['Après le pain.', 'Après le pain, s’il vous plaît.', 'La tarte flambée va au four après le pain.', 'Après le pain, quand le four est moins chaud.'],
          ['Après le pain.', 'Après le pain, s’il vous plaît.', 'La tarte flambée va au four après le pain.', 'Après le pain, quand le four est moins chaud.'],
        ),
        effect: 'fechar',
        reward: { xp: 10, friend: 'Madame Roux' }, rewardOnce: 'fournee:roux:xp',
        reply: [
          diz('roux', {
            A1: ['Très bien ! Après le pain, comme toujours.', 'Muito bem! Depois do pão, como sempre.'],
            A2: ['Très bien ! La tarte flambée va au four après le pain, comme toujours.', 'Muito bem! A tarte flambée vai ao forno depois do pão, como sempre.'],
            B1: ['Très bien ! La tarte flambée va au four après le pain, comme les familles d’autrefois.', 'Muito bem! A tarte flambée vai ao forno depois do pão, como as famílias de antigamente.'],
          }),
          diz('roux', {
            A1: ['Voilà, la tarte flambée est chaude !', 'Pronto, a tarte flambée está quente!'],
            A2: ['Voilà, elle est chaude ! Allez chez Mathis : il partage avec Henri à midi.', 'Pronto, ela está quente! Vá ao Mathis: ele partilha com o Henri ao meio-dia.'],
            B1: ['Voilà, elle est chaude ! Allez chez Mathis : il partage avec Henri à midi, et moi aussi je viens !', 'Pronto, ela está quente! Vá ao Mathis: ele partilha com o Henri ao meio-dia, e eu também vou!'],
          }),
          diz('roux', {
            A1: ['Allez chez Mathis : il partage avec Henri à midi.', 'Vá ao Mathis: ele partilha com o Henri ao meio-dia.'],
            A2: ['Et une part pour moi : c’est la tradition !', 'E uma parte para mim: é a tradição!'],
            B1: ['Et une part pour moi : c’est la tradition d’Alsace !', 'E uma parte para mim: é a tradição da Alsácia!'],
          }),
        ],
      },
    ],
  }

  // 3. Mathis (vous), de volta com a tarte quente: a partilha do midi com o Henri e o Théo.
  const mathis_fournee_partage: DialogNode = {
    curriculo: ['fr.can.relacoes', 'fr.can.contar-passado'],
    lines: [
      diz('mathis', {
        A1: ['La tarte flambée de Madame Roux ! Merci beaucoup !', 'A tarte flambée da Madame Roux! Muito obrigado!'],
        A2: ['La tarte flambée de Madame Roux ! Merci beaucoup : elle est encore chaude !', 'A tarte flambée da Madame Roux! Muito obrigado: ela ainda está quente!'],
        B1: ['La tarte flambée de Madame Roux ! Merci beaucoup : elle est encore chaude, et le four a fait son travail.', 'A tarte flambée da Madame Roux! Muito obrigado: ela ainda está quente, e o forno fez o seu trabalho.'],
      }),
      diz('mathis', {
        A1: ['Elle est chaude : on partage à midi !', 'Ela está quente: a gente partilha ao meio-dia!'],
        A2: ['Le four de Madame Roux, après le pain : quelle bonne idée !', 'O forno da Madame Roux, depois do pão: que boa ideia!'],
        B1: ['Après le pain, le four est moins chaud : c’est la tradition d’Alsace, et vous l’avez faite vivre !', 'Depois do pão, o forno está menos quente: é a tradição da Alsácia, e você a fez viver!'],
      }),
      diz('mathis', {
        A1: ['Henri est mon ami : il mange ici à midi.', 'O Henri é meu amigo: ele almoça aqui ao meio-dia.'],
        A2: ['Henri est mon ami : il mange ici chaque midi.', 'O Henri é meu amigo: ele almoça aqui todo meio-dia.'],
        B1: ['Henri est mon ami : il mange ici chaque midi, et Théo joue de l’accordéon sur la place.', 'O Henri é meu amigo: ele almoça aqui todo meio-dia, e o Théo toca acordeão na praça.'],
      }),
      diz('mathis', {
        A1: ['On partage la tarte flambée ensemble !', 'A gente partilha a tarte flambée junto!'],
        A2: ['On partage la tarte flambée ensemble, comme en Alsace !', 'A gente partilha a tarte flambée junto, como na Alsácia!'],
        B1: ['On partage la tarte flambée ensemble : une part pour chacun, c’est la tradition !', 'A gente partilha a tarte flambée junto: uma parte para cada um, é a tradição!'],
      }),
    ],
    choices: [
      { // errada plausível: querer a tarte só para si; o Mathis reformula com a partilha e o amigo
        de: por('La tarte flambée est pour moi seul !', 'La tarte flambée est pour moi seul : j’ai faim !', 'La tarte flambée est pour moi seul : j’ai très faim !'),
        pt: por('A tarte flambée é só para mim!', 'A tarte flambée é só para mim: estou com fome!', 'A tarte flambée é só para mim: estou com muita fome!'), ok: false,
        reply: [
          diz('mathis', {
            A1: ['Non, non ! On partage la tarte flambée.', 'Não, não! A gente partilha a tarte flambée.'],
            A2: ['Non, non ! On partage la tarte flambée, comme en Alsace.', 'Não, não! A gente partilha a tarte flambée, como na Alsácia.'],
            B1: ['Non, non ! La tarte flambée se partage, comme en Alsace : c’est la tradition.', 'Não, não! A tarte flambée se partilha, como na Alsácia: é a tradição.'],
          }),
          diz('mathis', {
            A1: ['Henri est mon ami : il mange ici à midi.', 'O Henri é meu amigo: ele almoça aqui ao meio-dia.'],
            A2: ['Henri est mon ami : il mange ici chaque midi, et Théo joue pour nous.', 'O Henri é meu amigo: ele almoça aqui todo meio-dia, e o Théo toca para a gente.'],
            B1: ['Henri est mon ami, il mange ici chaque midi ; et Théo joue pour nous : une part pour chacun !', 'O Henri é meu amigo, ele almoça aqui todo meio-dia; e o Théo toca para a gente: uma parte para cada um!'],
          }),
        ],
      },
      { // curiosidade: o Henri ao midi (passado: ele já gostou da tarte flambée)
        de: por('Est-ce que Henri vient à midi ?', 'Henri vient à quelle heure, d’habitude ?', 'Henri vient à quelle heure, d’habitude ?'),
        pt: por('O Henri vem ao meio-dia?', 'O Henri vem a que horas, normalmente?', 'O Henri vem a que horas, normalmente?'), ok: true, info: true,
        reply: [
          diz('mathis', {
            A1: ['À midi ! Hier, il a aimé la tarte flambée.', 'Ao meio-dia! Ontem, ele gostou da tarte flambée.'],
            A2: ['À midi ! Hier, il a aimé la tarte flambée, et il a demandé la recette.', 'Ao meio-dia! Ontem, ele gostou da tarte flambée, e pediu a receita.'],
            B1: ['À midi ! Hier, il a aimé la tarte flambée, et il a demandé la recette pour sa famille.', 'Ao meio-dia! Ontem, ele gostou da tarte flambée, e pediu a receita para a família dele.'],
          }),
        ],
      },
      { // certa: a partilha do midi; entrega a tarte quente e fecha o fio
        de: por('À midi, on partage avec Henri !', 'À midi, on partage avec Henri et Théo !', 'À midi, on partage avec Henri, Théo et Madame Roux : une part pour chacun !'),
        pt: por('Ao meio-dia, a gente partilha com o Henri!', 'Ao meio-dia, a gente partilha com o Henri e o Théo!', 'Ao meio-dia, a gente partilha com o Henri, o Théo e a Madame Roux: uma parte para cada um!'), ok: true,
        producoes: por(
          ['On partage avec Henri.', 'À midi, on partage avec Henri !', 'Une part pour Henri, une part pour moi.', 'On partage la tarte flambée ensemble.'],
          ['On partage avec Henri.', 'À midi, on partage avec Henri !', 'Une part pour Henri, une part pour moi.', 'On partage la tarte flambée ensemble.'],
          ['On partage avec Henri.', 'À midi, on partage avec Henri !', 'Une part pour Henri, une part pour moi.', 'On partage la tarte flambée ensemble.'],
        ),
        entrega: 'tarte-fournee', effect: 'fechar',
        reward: { xp: 20, friend: 'Mathis', stat: { cultura: 1 } }, rewardOnce: 'fournee:partage:xp',
        reply: [
          diz('mathis', {
            A1: ['Parfait ! Une part pour vous.', 'Perfeito! Uma parte para você.'],
            A2: ['Parfait ! Une part pour vous, une part pour Henri.', 'Perfeito! Uma parte para você, uma parte para o Henri.'],
            B1: ['Parfait ! Une part pour vous, une part pour Henri, et une pour Madame Roux.', 'Perfeito! Uma parte para você, uma parte para o Henri, e uma para a Madame Roux.'],
          }),
          diz('mathis', {
            A1: ['Une part pour Henri, et une pour Madame Roux !', 'Uma parte para o Henri, e uma para a Madame Roux!'],
            A2: ['Et une part pour Madame Roux, et une pour Théo !', 'E uma parte para a Madame Roux, e uma para o Théo!'],
            B1: ['Théo joue de l’accordéon : la tarte flambée est meilleure avec la musique, et vous êtes notre invité !', 'O Théo toca acordeão: a tarte flambée é melhor com a música, e você é nosso convidado!'],
          }),
          diz('mathis', {
            A1: ['Et une part pour Théo, le musicien !', 'E uma parte para o Théo, o músico!'],
            A2: ['Théo joue de l’accordéon : la tarte flambée est meilleure avec la musique !', 'O Théo toca acordeão: a tarte flambée é melhor com a música!'],
            B1: ['Une part pour Théo, et une pour vous : merci pour la tarte flambée !', 'Uma parte para o Théo, e uma para você: obrigado pela tarte flambée!'],
          }),
        ],
      },
    ],
  }

  return { mathis_fournee, roux_fournee, mathis_fournee_partage }
}

export const FOURNEE: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

export const FIO_FOURNEE: Fio = {
  id: 'fournee', titulo: 'A fornada da winstub', abre: 'fournee:mathis',
  etapas: [
    { feito: 'fournee:roux', objetivo: 'Leve a tarte flambée à Madame Roux: o forno dela assa depois do pão', onde: 'Boulangerie Roux, na praça da catedral' },
    { feito: 'fournee:partage', objetivo: 'Leve a tarte quente ao Mathis para o meio-dia da winstub', onde: 'winstub do Mathis, Rue du Vieux-Marché-aux-Poissons' },
  ],
}

/** Quem lembra da fornada (linhas a mais no fim dos nós antigos, sem reescrever nada). */
export const ECOS_FOURNEE: Record<Level, { roux: Line; henri: Line; theo: Line }> = {
  A1: {
    roux: { who: 'roux', de: 'Mathis dit : vous avez partagé la tarte flambée à midi !', pt: 'O Mathis diz: você partilhou a tarte flambée ao meio-dia!', if: 'fournee:partage' },
    henri: { who: 'henri', de: 'Mathis dit : tu as partagé la tarte flambée !', pt: 'O Mathis diz: você partilhou a tarte flambée!', if: 'fournee:partage' },
    theo: { who: 'theo', de: 'Mathis dit : tu as partagé la tarte flambée !', pt: 'O Mathis diz: você partilhou a tarte flambée!', if: 'fournee:partage' },
  },
  A2: {
    roux: { who: 'roux', de: 'Mathis dit : vous avez partagé la tarte flambée avec Henri à midi !', pt: 'O Mathis diz: você partilhou a tarte flambée com o Henri ao meio-dia!', if: 'fournee:partage' },
    henri: { who: 'henri', de: 'Mathis m’a dit : tu as partagé la tarte flambée avec lui à midi. Merci !', pt: 'O Mathis me disse: você partilhou a tarte flambée com ele ao meio-dia. Obrigado!', if: 'fournee:partage' },
    theo: { who: 'theo', de: 'J’ai entendu : tu as partagé la tarte flambée de Mathis à midi !', pt: 'Eu ouvi: você partilhou a tarte flambée do Mathis ao meio-dia!', if: 'fournee:partage' },
  },
  B1: {
    roux: { who: 'roux', de: 'Mathis m’a raconté le midi : vous avez partagé la tarte flambée avec Henri et Théo, et mon four en est tout content !', pt: 'O Mathis me contou o meio-dia: você partilhou a tarte flambée com o Henri e o Théo, e o meu forno fica todo contente!', if: 'fournee:partage' },
    henri: { who: 'henri', de: 'Mathis m’a raconté le midi : tu as partagé la tarte flambée avec lui, et moi aussi j’étais là !', pt: 'O Mathis me contou o meio-dia: você partilhou a tarte flambée com ele, e eu também estava lá!', if: 'fournee:partage' },
    theo: { who: 'theo', de: 'Mathis m’a dit que tu as partagé la tarte flambée à midi : il m’a gardé une part, merci !', pt: 'O Mathis me disse que você partilhou a tarte flambée ao meio-dia: ele me guardou uma parte, obrigado!', if: 'fournee:partage' },
  },
}

/** Palavra que volta (flag `rev:`): o forno volta na boca da Roux, noutro dia. */
export const VOLTAM_FOURNEE: { roux: Line[] } = {
  roux: [
    { who: 'roux', de: 'Le four ? Après le pain, toujours !', pt: 'O forno? Depois do pão, sempre!', if: 'rev:four' },
  ],
}
