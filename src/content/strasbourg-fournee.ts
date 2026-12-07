// Missão "A fornada da winstub" (fio `fournee` do caderno; issue #473, revisada na #488). 8º fio de Strasbourg,
// paralelo aos 7 existentes.
// Gancho: depois do prato do dia na winstub (`mathis:winstub`), o Mathis propõe reviver a tradição da fazenda e manda
// uma tarte flambée ao forno a lenha da Madame Roux. Fato real (revisão #488 — a #473 tinha invertido): nas fazendas
// do Kochersberg, na Alsácia, o pão se assava uma ou duas vezes por semana no forno a lenha; no começo da queima o
// forno fica quente demais para o pão, e a tarte flambée entrava ANTES do pão, para testar o calor: assava em dois ou
// três minutos e as chamas tostavam as bordas (daí « flammée/flambée »); comia-se quente, partilhada — hoje um prato
// de winstub. O Mathis tem fogo a lenha na winstub (ECOS_MATHIS B1), então o motivo de ir à Roux é a tradição do
// forno de pão, não falta de forno.
// Percurso: Mathis (vous) entrega a tarte → Madame Roux (vous) assa ANTES do pão de meio-dia → Mathis (vous) partilha
// ao midi com o Henri (que almoça lá todo meio-dia, strasbourg-winstub.ts) e o Théo (acordeão à beira do Ill). Sem
// história linear: abre por um morador opcional, não rouba a seta nem a dica do enredo (Roux → Estojo → Gare).
// Só dados (T-06). Flags `fournee:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// Régua: palavra nova no lexicon « le four » (≥ 3 aparições por nível, volta por `rev:four` na boca da Roux);
// reusa « la tarte flambée », « le bouquiniste », « le musicien », « la boulangerie », « est-ce que », « s’il vous plaît ».
// Norte: itens reais de origin/mission/260:src/content/curriculo/fr.ts (fr-2026.12.1), pouco cobertos até aqui
// (comprar-alimentos, relacoes, contar-passado, transporte) + rotina e preco.
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>

const tarte = { city: 'strasbourg', npc: 'Mathis', story: 'Tarte flambée que o Mathis preparou na winstub e o herói levou ao forno a lenha da Madame Roux, antes do pão, quando o forno está mais quente — a tradição das fazendas da Alsácia.' }

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Mathis (vous), depois do prato do dia: a tradição da fazenda e a tarte para o forno da Roux.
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
        A2: ['J’ai une autre tarte flambée : pour le four à bois de Madame Roux.', 'Tenho outra tarte flambée: para o forno a lenha da Madame Roux.'],
        B1: ['À la ferme, en Alsace, la tarte flambée allait dans le four à pain : c’est une tradition.', 'Na fazenda, na Alsácia, a tarte flambée ia para o forno de pão: é uma tradição.'],
      }),
      diz('mathis', {
        A1: ['Au four de Madame Roux, avant le pain !', 'Ao forno da Madame Roux, antes do pão!'],
        A2: ['Elle va au four avant le pain, comme à la ferme.', 'Ela vai ao forno antes do pão, como na fazenda.'],
        B1: ['Madame Roux a un four à pain juste sur la place : allez à pied, et dites : avant le pain.', 'A Madame Roux tem um forno de pão bem na praça: vá a pé, e diga: antes do pão.'],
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
            A2: ['Non, non ! La tarte flambée va au four de Madame Roux, avant le pain.', 'Não, não! A tarte flambée vai ao forno da Madame Roux, antes do pão.'],
            B1: ['Non, non ! Elle n’est pas encore cuite : cette tarte flambée est pour le four de Madame Roux, avant le pain.', 'Não, não! Ela ainda não está assada: esta tarte flambée é para o forno da Madame Roux, antes do pão.'],
          }),
          diz('mathis', {
            A1: ['Avant le pain, pas maintenant !', 'Antes do pão, não agora!'],
            A2: ['Pas maintenant : elle est pour le four, pas pour vous !', 'Agora não: ela é para o forno, não para você!'],
            B1: ['Pas maintenant : la tradition, c’est de la partager à midi, pas de la manger seul !', 'Agora não: a tradição é partilhá-la ao meio-dia, não comê-la sozinho!'],
          }),
        ],
      },
      { // curiosidade: o fato real (fazenda, pão uma vez por semana, a tarte testa o calor antes do pão)
        de: por('Pourquoi le four de Madame Roux ?', 'Pourquoi la tarte flambée va au four avant le pain ?', 'Pourquoi la tarte flambée passe-t-elle avant le pain, dans un four à pain ?'),
        pt: por('Por que o forno da Madame Roux?', 'Por que a tarte flambée vai ao forno antes do pão?', 'Por que a tarte flambée passa antes do pão, num forno de pão?'), ok: true, info: true,
        reply: [
          diz('mathis', {
            A1: ['Avant, à la ferme, on avait un four.', 'Antigamente, na fazenda, tinha um forno.'],
            A2: ['Avant, à la ferme, on faisait le pain une fois par semaine.', 'Antigamente, na fazenda, se fazia o pão uma vez por semana.'],
            B1: ['Avant, dans les fermes d’Alsace, on faisait le pain une fois par semaine, dans un grand four à bois.', 'Antigamente, nas fazendas da Alsácia, se fazia o pão uma vez por semana, num grande forno a lenha.'],
          }),
          diz('mathis', {
            A1: ['Avant le pain, le four est très chaud.', 'Antes do pão, o forno está muito quente.'],
            A2: ['Au début, le four est trop chaud pour le pain, pas pour la tarte flambée.', 'No começo, o forno está quente demais para o pão, não para a tarte flambée.'],
            B1: ['Au début, le four est trop chaud pour le pain : alors la tarte flambée passe d’abord, pour tester la chaleur.', 'No começo, o forno está quente demais para o pão: então a tarte flambée passa primeiro, para testar o calor.'],
          }),
          diz('mathis', {
            A1: ['La tarte flambée est prête en deux minutes !', 'A tarte flambée fica pronta em dois minutos!'],
            A2: ['Elle est prête en deux minutes, avec le feu tout près !', 'Ela fica pronta em dois minutos, com o fogo bem perto!'],
            B1: ['Elle est prête en deux ou trois minutes, et les flammes touchent le bord : d’où son nom !', 'Ela fica pronta em dois ou três minutos, e as chamas tocam a borda: daí o nome!'],
          }),
          diz('mathis', {
            A1: ['Et on la partage, encore chaude !', 'E a gente a partilha, ainda quente!'],
            A2: ['Et on la partage avec les voisins, encore chaude !', 'E a gente a partilha com os vizinhos, ainda quente!'],
            B1: ['Et on la partage avec les voisins, encore chaude : on refait la tradition ensemble, et vous en êtes !', 'E a gente a partilha com os vizinhos, ainda quente: revivemos a tradição juntos, e você faz parte!'],
          }),
        ],
      },
      { // certa: aceita levar a tarte ao forno da Roux, antes do pão; grava a flag que a Roux e o caderno lembram
        de: por('Oui, je veux bien ! Chez Madame Roux, avant le pain.', 'Oui, je veux bien ! Je la porte chez Madame Roux, avant le pain.', 'Oui, je veux bien ! Je la porte à pied chez Madame Roux : avant le pain, quand le four est très chaud.'),
        pt: por('Sim, quero sim! Na Madame Roux, antes do pão.', 'Sim, quero sim! Eu a levo à Madame Roux, antes do pão.', 'Sim, quero sim! Eu a levo a pé à Madame Roux: antes do pão, quando o forno está muito quente.'), ok: true,
        producoes: por(
          ['Oui, je veux bien.', 'Je porte la tarte chez Madame Roux.', 'Chez Madame Roux, avant le pain.', 'Avant le pain, s’il vous plaît.'],
          ['Oui, je veux bien.', 'Je porte la tarte flambée chez Madame Roux.', 'Chez Madame Roux, avant le pain, s’il vous plaît.', 'Je veux bien la porter à pied.'],
          ['Oui, je veux bien.', 'Je porte la tarte flambée à pied chez Madame Roux.', 'Au four à pain, avant le pain.', 'Je veux bien la porter à pied, avant le pain.'],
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
            A1: ['Dites à Madame Roux : avant le pain !', 'Diga à Madame Roux: antes do pão!'],
            A2: ['Dites à Madame Roux : avant le pain, quand le four est très chaud.', 'Diga à Madame Roux: antes do pão, quando o forno está muito quente.'],
            B1: ['Dites à Madame Roux : avant le pain, quand le four est très chaud. Elle va adorer !', 'Diga à Madame Roux: antes do pão, quando o forno está muito quente. Ela vai adorar!'],
          }),
        ],
      },
    ],
  }

  // 2. Madame Roux (vous): o forno a lenha esquenta para o pão do meio-dia; dizer « avant le pain » decide a fornada.
  const roux_fournee: DialogNode = {
    curriculo: ['fr.can.preco', 'fr.can.rotina'],
    lines: [
      diz('roux', {
        A1: ['Bonjour ! Mathis m’a parlé de la tarte flambée.', 'Bom dia! O Mathis me falou da tarte flambée.'],
        A2: ['Bonjour ! Mathis m’a parlé de la tarte flambée : elle est pour mon four ?', 'Bom dia! O Mathis me falou da tarte flambée: ela é para o meu forno?'],
        B1: ['Bonjour ! Mathis m’a parlé de la tarte flambée : elle est pour mon four, comme dans les fermes d’autrefois ?', 'Bom dia! O Mathis me falou da tarte flambée: ela é para o meu forno, como nas fazendas de antigamente?'],
      }),
      diz('roux', {
        A1: ['Chaque matin, je prépare mon four pour le pain.', 'Toda manhã, preparo o meu forno para o pão.'],
        A2: ['Chaque matin, je prépare mon four à bois pour le pain de midi.', 'Toda manhã, preparo o meu forno a lenha para o pão do meio-dia.'],
        B1: ['Chaque matin, je chauffe mon four à bois pour le pain de midi : au début, il est très chaud.', 'Toda manhã, esquento o meu forno a lenha para o pão do meio-dia: no começo, ele está muito quente.'],
      }),
      diz('roux', {
        A1: ['Le four est très chaud : le pain attend.', 'O forno está muito quente: o pão espera.'],
        A2: ['Maintenant, il est trop chaud pour le pain : le pain attend.', 'Agora ele está quente demais para o pão: o pão espera.'],
        B1: ['Maintenant, il est trop chaud pour le pain : mon pain attend un peu, et le four est libre.', 'Agora ele está quente demais para o pão: o meu pão espera um pouco, e o forno está livre.'],
      }),
      diz('roux', {
        A1: ['La tarte flambée, c’est quand ?', 'A tarte flambée, é quando?'],
        A2: ['Alors, la tarte flambée, c’est quand ?', 'Então, a tarte flambée, é quando?'],
        B1: ['Alors, vous me dites : la tarte flambée, c’est quand ?', 'Então, você me diz: a tarte flambée, é quando?'],
      }),
    ],
    choices: [
      { // errada plausível: « après le pain » (o forno já esfriou); a Roux reformula com « avant le pain »
        // Mesma estrutura da certa (só muda avant/après): o casamento aproximado de sayFree não aceita
        // « Après le pain, s’il vous plaît » como certa por causa das palavras em comum (revisão #488).
        de: por('Après le pain, s’il vous plaît !', 'Après le pain, s’il vous plaît : quand le four est moins chaud.', 'Après le pain, s’il vous plaît : quand le four est moins chaud, non ?'),
        pt: por('Depois do pão, por favor!', 'Depois do pão, por favor: quando o forno está menos quente.', 'Depois do pão, por favor: quando o forno está menos quente, não?'), ok: false,
        reply: [
          diz('roux', {
            A1: ['Après le pain ? Non : avant le pain !', 'Depois do pão? Não: antes do pão!'],
            A2: ['Après le pain ? Non, non : avant le pain, quand le four est très chaud.', 'Depois do pão? Não, não: antes do pão, quando o forno está muito quente.'],
            B1: ['Moins chaud ? Justement, non : on dit avant le pain, quand le four est encore très chaud.', 'Menos quente? Justamente, não: a gente diz antes do pão, quando o forno ainda está muito quente.'],
          }),
          diz('roux', {
            A1: ['Le four est très chaud avant.', 'O forno está muito quente antes.'],
            A2: ['Après, le four est moins chaud : ce n’est pas bon pour la tarte flambée !', 'Depois, o forno está menos quente: não é bom para a tarte flambée!'],
            B1: ['Après, le four est moins chaud : ce n’est pas bon pour la tarte flambée. C’est la tradition d’Alsace : avant le pain.', 'Depois, o forno está menos quente: não é bom para a tarte flambée. É a tradição da Alsácia: antes do pão.'],
          }),
        ],
      },
      { // curiosidade: o preço da fornada (nada — vizinhos partilham o forno e a mesa)
        de: por('Ça fait combien ?', 'Ça fait combien, pour le four ?', 'Et le four, ça fait combien ? Je voudrais payer.'),
        pt: por('Quanto é?', 'Quanto é, pelo forno?', 'E o forno, quanto é? Eu queria pagar.'), ok: true, info: true,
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
      { // certa: « avant le pain » em francês; a Roux assa a tarte em dois minutos e manda levar ao Mathis
        de: por('Avant le pain, s’il vous plaît !', 'Avant le pain, s’il vous plaît : quand le four est très chaud.', 'Avant le pain, s’il vous plaît : quand le four est très chaud, comme dans les fermes d’autrefois.'),
        pt: por('Antes do pão, por favor!', 'Antes do pão, por favor: quando o forno está muito quente.', 'Antes do pão, por favor: quando o forno está muito quente, como nas fazendas de antigamente.'), ok: true,
        producoes: por(
          ['Avant le pain.', 'Avant le pain, s’il vous plaît.', 'La tarte flambée va au four avant le pain.', 'C’est avant le pain, merci.'],
          ['Avant le pain.', 'Avant le pain, s’il vous plaît.', 'La tarte flambée va au four avant le pain.', 'Avant le pain, quand le four est très chaud.'],
          ['Avant le pain.', 'Avant le pain, s’il vous plaît.', 'Avant le pain, quand le four est très chaud.', 'La tarte flambée passe avant le pain.', 'Maintenant, avant le pain, comme à la ferme.'],
        ),
        effect: 'fechar',
        reward: { xp: 10, friend: 'Madame Roux' }, rewardOnce: 'fournee:roux:xp',
        reply: [
          diz('roux', {
            A1: ['Très bien ! Avant le pain, comme à la ferme.', 'Muito bem! Antes do pão, como na fazenda.'],
            A2: ['Très bien ! La tarte flambée va au four avant le pain, comme à la ferme.', 'Muito bem! A tarte flambée vai ao forno antes do pão, como na fazenda.'],
            B1: ['Très bien ! La tarte flambée va au four avant le pain, comme dans les fermes d’autrefois.', 'Muito bem! A tarte flambée vai ao forno antes do pão, como nas fazendas de antigamente.'],
          }),
          diz('roux', {
            A1: ['Deux minutes… Voilà, la tarte flambée est chaude !', 'Dois minutos… Pronto, a tarte flambée está quente!'],
            A2: ['Deux minutes, et voilà : elle est chaude ! Allez chez Mathis, à midi.', 'Dois minutos, e pronto: ela está quente! Vá ao Mathis, ao meio-dia.'],
            B1: ['Deux minutes, et voilà : elle est chaude, et le bord est bien noir ! Allez chez Mathis : il partage avec Henri à midi.', 'Dois minutos, e pronto: ela está quente, e a borda bem tostada! Vá ao Mathis: ele partilha com o Henri ao meio-dia.'],
          }),
          diz('roux', {
            A1: ['Allez chez Mathis : il partage avec Henri à midi.', 'Vá ao Mathis: ele partilha com o Henri ao meio-dia.'],
            A2: ['Et une part pour moi : c’est la tradition !', 'E uma parte para mim: é a tradição!'],
            B1: ['Moi, je reste avec mon pain de midi. Mais une part pour moi, c’est la tradition !', 'Eu fico com o meu pão do meio-dia. Mas uma parte para mim, é a tradição!'],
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
        A2: ['Le four de Madame Roux, avant le pain : quelle bonne idée !', 'O forno da Madame Roux, antes do pão: que boa ideia!'],
        B1: ['Avant le pain, le four est très chaud : c’est la tradition d’Alsace, et vous l’avez faite vivre !', 'Antes do pão, o forno está muito quente: é a tradição da Alsácia, e você a fez viver!'],
      }),
      diz('mathis', {
        A1: ['Henri est mon ami : il mange ici à midi.', 'O Henri é meu amigo: ele almoça aqui ao meio-dia.'],
        A2: ['Henri est mon ami : il mange ici chaque midi.', 'O Henri é meu amigo: ele almoça aqui todo meio-dia.'],
        B1: ['Henri est mon ami : il mange ici chaque midi, et Théo joue de l’accordéon au bord de l’Ill.', 'O Henri é meu amigo: ele almoça aqui todo meio-dia, e o Théo toca acordeão à beira do Ill.'],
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
            A1: ['On partage avec Henri : il est mon ami !', 'A gente partilha com o Henri: ele é meu amigo!'],
            A2: ['On dit : « on partage avec Henri ». Henri est mon ami, et Théo joue pour nous.', 'A gente diz: « a gente partilha com o Henri ». O Henri é meu amigo, e o Théo toca para a gente.'],
            B1: ['Dites plutôt : « on partage avec Henri ». Henri est mon ami, et Théo joue pour nous : une part pour chacun !', 'Diga antes: « a gente partilha com o Henri ». O Henri é meu amigo, e o Théo toca para a gente: uma parte para cada um!'],
          }),
        ],
      },
      { // curiosidade: o Henri e a tarte flambée (passado: « il a aimé »)
        de: por('Est-ce que Henri aime la tarte flambée ?', 'Henri a déjà mangé votre tarte flambée ?', 'Est-ce que Henri connaît déjà votre tarte flambée ?'),
        pt: por('O Henri gosta da tarte flambée?', 'O Henri já comeu a sua tarte flambée?', 'O Henri já conhece a sua tarte flambée?'), ok: true, info: true,
        reply: [
          diz('mathis', {
            A1: ['Oui ! Hier, il a aimé la tarte flambée.', 'Sim! Ontem, ele gostou da tarte flambée.'],
            A2: ['Oui ! Hier, il a aimé la tarte flambée, et il a demandé la recette.', 'Sim! Ontem, ele gostou da tarte flambée, e pediu a receita.'],
            B1: ['Bien sûr ! Hier, il a aimé la tarte flambée, et il a demandé la recette pour sa famille.', 'Claro! Ontem, ele gostou da tarte flambée, e pediu a receita para a família dele.'],
          }),
        ],
      },
      { // certa: a partilha do midi; entrega a tarte quente e fecha o fio
        de: por('À midi, on partage avec Henri !', 'À midi, on partage avec Henri et Théo !', 'À midi, on partage avec Henri, Théo et Madame Roux : une part pour chacun !'),
        pt: por('Ao meio-dia, a gente partilha com o Henri!', 'Ao meio-dia, a gente partilha com o Henri e o Théo!', 'Ao meio-dia, a gente partilha com o Henri, o Théo e a Madame Roux: uma parte para cada um!'), ok: true,
        producoes: por(
          ['On partage avec Henri.', 'À midi, on partage avec Henri !', 'Une part pour Henri, une part pour moi.', 'On partage la tarte flambée ensemble.'],
          ['On partage avec Henri et Théo.', 'À midi, on partage avec Henri !', 'Une part pour Henri, une part pour Théo.', 'On partage la tarte flambée avec mon ami Henri.'],
          ['On partage avec Henri, Théo et Madame Roux.', 'Une part pour chacun, à midi.', 'On partage la tarte flambée avec Henri, notre ami.', 'Une part pour Henri, une pour Théo et une pour Madame Roux.'],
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
    { feito: 'fournee:roux', objetivo: 'Leve a tarte flambée à Madame Roux: o forno dela assa antes do pão, quando está mais quente', onde: 'Boulangerie Roux, na praça da catedral' },
    { feito: 'fournee:partage', objetivo: 'Leve a tarte quente ao Mathis para o meio-dia da winstub', onde: 'winstub do Mathis, Rue du Vieux-Marché-aux-Poissons' },
  ],
}

/**
 * Quem lembra da fornada (linhas a mais no fim dos nós antigos, sem reescrever nada). Revisão #488: o Henri é
 * quem RECEBEU a parte (« avec moi », não « avec lui »/« Mathis m’a raconté »), e a Roux recebeu a parte guardada.
 */
export const ECOS_FOURNEE: Record<Level, { roux: Line; henri: Line; theo: Line }> = {
  A1: {
    roux: { who: 'roux', de: 'Merci pour ma part de tarte flambée !', pt: 'Obrigada pela minha parte de tarte flambée!', if: 'fournee:partage' },
    henri: { who: 'henri', de: 'Merci pour la tarte flambée de midi !', pt: 'Obrigado pela tarte flambée do meio-dia!', if: 'fournee:partage' },
    theo: { who: 'theo', de: 'Mathis dit : tu as partagé la tarte flambée !', pt: 'O Mathis diz: você partilhou a tarte flambée!', if: 'fournee:partage' },
  },
  A2: {
    roux: { who: 'roux', de: 'Mathis m’a gardé une part de tarte flambée : merci !', pt: 'O Mathis guardou uma parte de tarte flambée para mim: obrigada!', if: 'fournee:partage' },
    henri: { who: 'henri', de: 'À midi, tu as partagé la tarte flambée avec moi. Merci !', pt: 'Ao meio-dia, você partilhou a tarte flambée comigo. Obrigado!', if: 'fournee:partage' },
    theo: { who: 'theo', de: 'J’ai entendu : tu as partagé la tarte flambée de Mathis à midi !', pt: 'Eu ouvi: você partilhou a tarte flambée do Mathis ao meio-dia!', if: 'fournee:partage' },
  },
  B1: {
    roux: { who: 'roux', de: 'Mathis m’a apporté ma part : vous avez partagé la tarte flambée avec Henri et Théo, et mon four en est tout content !', pt: 'O Mathis me trouxe a minha parte: você partilhou a tarte flambée com o Henri e o Théo, e o meu forno fica todo contente!', if: 'fournee:partage' },
    henri: { who: 'henri', de: 'À midi, chez Mathis, tu as partagé la tarte flambée avec moi : comme autrefois à la ferme !', pt: 'Ao meio-dia, no Mathis, você partilhou a tarte flambée comigo: como antigamente na fazenda!', if: 'fournee:partage' },
    theo: { who: 'theo', de: 'Mathis m’a dit que tu as partagé la tarte flambée à midi : il m’a gardé une part, merci !', pt: 'O Mathis me disse que você partilhou a tarte flambée ao meio-dia: ele me guardou uma parte, obrigado!', if: 'fournee:partage' },
  },
}

/** Palavra que volta (flag `rev:`): o forno volta na boca da Roux, noutro dia. */
export const VOLTAM_FOURNEE: { roux: Line[] } = {
  roux: [
    { who: 'roux', de: 'Le four ? Avant le pain, la tarte flambée !', pt: 'O forno? Antes do pão, a tarte flambée!', if: 'rev:four' },
  ],
}
