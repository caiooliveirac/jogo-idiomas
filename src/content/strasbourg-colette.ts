// Moradora de bairro "Colette, marchande de fruits" (issue #505), na rua do chevet (x −20, z −85), ao norte da
// catedral. Colette vende frutas da Alsácia numa banca junto à catedral; o mercado de Natal de Strasbourg
// (Christkindelsmärik) existe desde 1570 e é o mais antigo da França (fato real e verificável). O herói pede um quilo
// de maçãs; o erro plausível é o partitivo « un kilo DES pommes » (decalque do português « um quilo DAS maçãs »), que a
// Colette reformula com « un kilo DE pommes ». Ela trata o herói por "vous" (feirante e freguês).
// Consequências: junto à catedral ela comenta a placa do relógio astronômico (`horloge:placa`) e lembra que a Odile, a
// farmacêutica, deu um medicamento ao herói (`odile:conseil`, ciclo entre os 3 novos). Grava `colette:pommes`, que o
// Étienne lembra. Só dados (T-06). Régua: reusa "bienvenue", "merci", "s’il vous plaît", "l’horloge", "la cathédrale",
// "le médicament", "la pharmacie"; palavras novas: "la pomme" e "le kilo" (lexicon, ≥ 3 aparições por nível).
// Norte: itens reais de mission/260:fr.ts (fr-2026.12.1), pouco cobertos (comprar-alimentos, gram.quantidade).
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>

/** Norte: nomear alimentos (ouve/diz) e pedir quantidade com de (diz). Formas de mission/260:fr.ts (fr-2026.12.1). */
export const CURRICULO_COLETTE = ['fr.can.comprar-alimentos', 'fr.gram.quantidade']

function cenas(n: Level): Dialog {
  const diz = (t: Txt, cond?: Line['if']): Line => ({ who: 'colette', de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const colette_marche: DialogNode = {
    curriculo: CURRICULO_COLETTE,
    lines: [
      diz({
        A1: ['Bonjour et bienvenue ! Des pommes ?', 'Bom dia e bem-vindo! Maçãs?'],
        A2: ['Bonjour et bienvenue ! Des pommes d’Alsace ?', 'Bom dia e bem-vindo! Maçãs da Alsácia?'],
        B1: ['Bonjour et bienvenue ! Je vends des pommes et d’autres fruits d’Alsace, ici, près de la cathédrale.', 'Bom dia e bem-vindo! Vendo maçãs e outras frutas da Alsácia, aqui, perto da catedral.'],
      }),
      // consequência: junto à catedral ela comenta a placa do relógio astronômico (horloge:placa)
      diz({
        A1: ['Vous avez vu l’horloge de la cathédrale ?', 'Você viu o relógio da catedral?'],
        A2: ['Vous avez vu la plaque de l’horloge ? Elle est célèbre.', 'Você viu a placa do relógio? Ela é famosa.'],
        B1: ['Vous avez lu la plaque de l’horloge ? La cathédrale a une horloge célèbre depuis des siècles.', 'Você leu a placa do relógio? A catedral tem um relógio famoso há séculos.'],
      }, 'horloge:placa'),
      // consequência (ciclo): a Odile, a farmacêutica, deu um medicamento ao herói
      diz({
        A1: ['Odile vous a donné un médicament ? C’est bien.', 'A Odile lhe deu um medicamento? Que bom.'],
        A2: ['Odile, à la pharmacie, vous a donné un médicament ? C’est bien.', 'A Odile, na farmácia, lhe deu um medicamento? Que bom.'],
        B1: ['Odile vous a donné un médicament à la pharmacie ? Suivez bien son conseil.', 'A Odile lhe deu um medicamento na farmácia? Siga bem o conselho dela.'],
      }, 'odile:conseil'),
      diz({
        A1: ['Un kilo ? Une pomme ?', 'Um quilo? Uma maçã?'],
        A2: ['Un kilo de pommes ou une pomme ?', 'Um quilo de maçãs ou uma maçã?'],
        B1: ['Un kilo de pommes pour la semaine, ou juste une pomme ?', 'Um quilo de maçãs para a semana, ou só uma maçã?'],
      }),
      diz({
        A1: ['Les pommes sont d’Alsace. Très bonnes !', 'As maçãs são da Alsácia. Muito boas!'],
        A2: ['Les pommes sont d’Alsace : elles sont très bonnes cette semaine.', 'As maçãs são da Alsácia: estão muito boas esta semana.'],
        B1: ['Les pommes viennent des villages d’Alsace : en automne, elles sont parfaites.', 'As maçãs vêm dos vilarejos da Alsácia: no outono, estão perfeitas.'],
      }),
      diz({
        A1: ['Vous voulez manger une pomme ici ?', 'Quer comer uma maçã aqui?'],
        A2: ['Vous voulez manger une pomme ici avant ? C’est gratuit.', 'Quer comer uma maçã aqui antes? É de graça.'],
        B1: ['Vous voulez manger une pomme ici avant de choisir ? C’est offert, bien sûr.', 'Quer comer uma maçã aqui antes de escolher? É cortesia, claro.'],
      }),
    ],
    choices: [
      { // errada plausível: partitivo « des pommes » depois de quantidade; ela reformula com « de pommes »
        de: por('Euh… un kilo des pommes, s’il vous plaît.', 'Euh… un kilo des pommes et une pomme pour la route.', 'Euh… je voudrais un kilo des pommes pour la semaine.'),
        pt: por('Hã… um quilo das maçãs, por favor.', 'Hã… um quilo das maçãs e uma maçã para o caminho.', 'Hã… eu queria um quilo das maçãs para a semana.'), ok: false,
        reply: [diz({
          A1: ['On dit : « un kilo de pommes ». De, pas des !', 'Diz-se: « un kilo de pommes ». De, não des!'],
          A2: ['On dit « un kilo de pommes » : de, pas des ! Alors, un kilo ?', 'Diz-se « un kilo de pommes »: de, não des! Então, um quilo?'],
          B1: ['On dit « un kilo de pommes », jamais « des pommes » après un kilo : de, pas des.', 'Diz-se « un kilo de pommes », nunca « des pommes » depois de um quilo: de, não des.'],
        })],
      },
      { // curiosidade: o mercado de Natal de Strasbourg, o mais antigo da França (1570); pergunta diferente por nível
        de: por('C’est quoi, le marché de Noël ?', 'Qu’est-ce que le marché de Noël de Strasbourg ?', 'Pourquoi le marché de Noël de Strasbourg est-il si célèbre ?'),
        pt: por('O que é o mercado de Natal?', 'O que é o mercado de Natal de Strasbourg?', 'Por que o mercado de Natal de Strasbourg é tão famoso?'), ok: true, info: true,
        reply: [diz({
          A1: ['Le marché de Noël est très vieux : 1570 !', 'O mercado de Natal é muito antigo: 1570!'],
          A2: ['Le marché de Noël de Strasbourg existe depuis 1570 : le plus vieux de France.', 'O mercado de Natal de Strasbourg existe desde 1570: o mais antigo da França.'],
          B1: ['Il existe depuis 1570 : c’est le plus vieux marché de Noël de France, et le plus célèbre d’Alsace.', 'Existe desde 1570: é o mais antigo mercado de Natal da França, e o mais famoso da Alsácia.'],
        })],
      },
      { // certa: pede o quilo de maçãs com o partitivo certo; ela embala e grava a flag
        de: por('Un kilo de pommes, s’il vous plaît.', 'Un kilo de pommes et une pomme pour la route.', 'Je voudrais un kilo de pommes pour la semaine.'),
        pt: por('Um quilo de maçãs, por favor.', 'Um quilo de maçãs e uma maçã para o caminho.', 'Eu queria um quilo de maçãs para a semana.'),
        ok: true,
        producoes: por(
          ['Un kilo de pommes, s’il vous plaît.', 'Un kilo, s’il vous plaît.', 'Je voudrais un kilo de pommes.', 'Un kilo de pommes, merci.'],
          ['Un kilo de pommes et une pomme pour la route.', 'Je voudrais un kilo de pommes, s’il vous plaît.', 'Un kilo de pommes d’Alsace, merci.', 'Une pomme pour la route, s’il vous plaît.'],
          ['Je voudrais un kilo de pommes pour la semaine.', 'Un kilo de pommes pour la semaine, s’il vous plaît.', 'Un kilo de pommes et une pomme pour la route.', 'Un kilo de pommes d’Alsace pour la semaine, merci.'],
        ),
        set: ['colette:pommes'], effect: 'fechar',
        reward: { xp: 10, friend: 'Colette', stat: { cultura: 1 } }, rewardOnce: 'colette:pommes:xp',
        reply: [diz({
          A1: ['Voilà un kilo de pommes. Merci !', 'Aqui está um quilo de maçãs. Obrigada!'],
          A2: ['Voilà un kilo de pommes, et une pomme pour la route. Merci beaucoup !', 'Aqui está um quilo de maçãs, e uma maçã para o caminho. Muito obrigada!'],
          B1: ['Voilà un kilo de pommes pour la semaine. Merci beaucoup et bonne journée !', 'Aqui está um quilo de maçãs para a semana. Muito obrigada e bom dia!'],
        })],
      },
    ],
  }

  return { colette_marche }
}

export const COLETTE: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
