// Morador de bairro "Étienne, estudante" (issue #505), na descida leste do Quai de l’Ill (x 27,5, z 18), à beira do rio.
// Étienne é estudante em Strasbourg e veio de Colmar, na Alsácia; a universidade de Strasbourg existe desde 1538 (fato
// real e verificável, uma das mais antigas da França). O herói responde de onde vem; o erro plausível é a preposição
// « je viens À Fribourg » (decalque de « venho A Friburgo »), que o Étienne reformula com « je viens DE Fribourg ».
// Ele trata o herói por "tu" (estudante, jovem, informal). Consequências: à beira do rio ouve o acordeão alegre do
// Théo (`theo:bis-tocou-alegre`) e lembra que o herói comprou maçãs da Colette (`colette:pommes`, ciclo entre os 3
// novos). Grava `etienne:rencontre`, que a Odile lembra. Só dados (T-06). Régua: reusa "l’accordéon", "la musique",
// "joyeuse", "le quai", "la pomme"; sem palavra nova no lexicon (sœur, frère, étudiant, université já estão na faixa).
// Norte: itens reais de mission/260:fr.ts (fr-2026.12.1), pouco cobertos (gram.venir-de, can.familia).
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>

/** Norte: origem com venir de (ouve/diz) e falar da família (ouve/diz). Formas de mission/260:fr.ts (fr-2026.12.1). */
export const CURRICULO_ETIENNE = ['fr.gram.venir-de', 'fr.can.familia']

function cenas(n: Level): Dialog {
  const diz = (t: Txt, cond?: Line['if']): Line => ({ who: 'etienne', de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const etienne_quai: DialogNode = {
    curriculo: CURRICULO_ETIENNE,
    lines: [
      diz({
        A1: ['Salut ! Moi, c’est Étienne. Je viens de Colmar.', 'Oi! Eu sou o Étienne. Venho de Colmar.'],
        A2: ['Salut ! Moi, c’est Étienne, je suis étudiant. Je viens de Colmar.', 'Oi! Eu sou o Étienne, sou estudante. Venho de Colmar.'],
        B1: ['Salut ! Moi, c’est Étienne : je suis étudiant à Strasbourg et je viens de Colmar, en Alsace.', 'Oi! Eu sou o Étienne: sou estudante em Strasbourg e venho de Colmar, na Alsácia.'],
      }),
      // consequência: à beira do Ill ele ouve o acordeão alegre do Théo (theo:bis-tocou-alegre)
      diz({
        A1: ['J’entends l’accordéon de Théo ! Musique joyeuse !', 'Ouço o acordeão do Théo! Música alegre!'],
        A2: ['J’entends l’accordéon de Théo : tu as demandé la musique joyeuse ?', 'Ouço o acordeão do Théo: você pediu a música alegre?'],
        B1: ['D’ici, j’entends l’accordéon de Théo : il paraît que c’est toi qui as demandé la musique joyeuse.', 'Daqui ouço o acordeão do Théo: parece que foi você que pediu a música alegre.'],
      }, 'theo:bis-tocou-alegre'),
      // consequência (ciclo): o herói comprou maçãs da Colette; a irmã do Étienne adora maçãs
      diz({
        A1: ['Tu as acheté des pommes ? Ma sœur adore ça !', 'Você comprou maçãs? Minha irmã adora isso!'],
        A2: ['Tu as acheté des pommes chez Colette ? Ma sœur adore les pommes !', 'Você comprou maçãs da Colette? Minha irmã adora maçãs!'],
        B1: ['Tu as acheté des pommes chez Colette ? Ma sœur adore les pommes d’Alsace, elle en mange chaque jour.', 'Você comprou maçãs da Colette? Minha irmã adora maçãs da Alsácia, come delas todo dia.'],
      }, 'colette:pommes'),
      diz({
        A1: ['Ma sœur habite ici. Mon frère aussi.', 'Minha irmã mora aqui. Meu irmão também.'],
        A2: ['Ma sœur habite ici, près du quai. Mon frère est à Colmar.', 'Minha irmã mora aqui, perto do cais. Meu irmão está em Colmar.'],
        B1: ['Ma sœur habite ici, près du quai ; mon frère et mes parents sont restés à Colmar.', 'Minha irmã mora aqui, perto do cais; meu irmão e meus pais ficaram em Colmar.'],
      }),
      diz({
        A1: ['Tu viens d’où ?', 'Você vem de onde?'],
        A2: ['Tu viens d’où, toi ? Tu es étudiant aussi ?', 'Você vem de onde? Você é estudante também?'],
        B1: ['Tu viens d’où, toi ? Tu es étudiant à Strasbourg, comme moi ?', 'Você vem de onde? Você é estudante em Strasbourg, como eu?'],
      }),
    ],
    choices: [
      { // errada plausível: preposição « à » em vez de « de » para a origem; ele reformula com « je viens de »
        de: por('Je viens à Fribourg.', 'Je viens à Fribourg, c’est près.', 'Je viens à Fribourg, c’est ma ville.'),
        pt: por('Eu venho a Friburgo.', 'Eu venho a Friburgo, é perto.', 'Eu venho a Friburgo, é minha cidade.'), ok: false,
        reply: [diz({
          A1: ['On dit : « je viens de Fribourg ». De, pas à !', 'Diz-se: « je viens de Fribourg ». De, não à!'],
          A2: ['On dit « je viens de Fribourg » : de, pas à ! C’est près, Fribourg.', 'Diz-se « je viens de Fribourg »: de, não à! É perto, Friburgo.'],
          B1: ['On dit « je viens de Fribourg », pas « à Fribourg ». De, pas à, pour dire d’où tu viens.', 'Diz-se « je viens de Fribourg », não « à Fribourg ». De, não à, para dizer de onde você vem.'],
        })],
      },
      { // curiosidade: a universidade de Strasbourg desde 1538; pergunta diferente nos 3 níveis
        de: por('C’est quoi, l’université ?', 'Qu’est-ce que l’université de Strasbourg ?', 'Pourquoi l’université de Strasbourg est-elle si vieille ?'),
        pt: por('O que é a universidade?', 'O que é a universidade de Strasbourg?', 'Por que a universidade de Strasbourg é tão antiga?'), ok: true, info: true,
        reply: [diz({
          A1: ['L’université de Strasbourg est très vieille : 1538 !', 'A universidade de Strasbourg é muito antiga: 1538!'],
          A2: ['L’université de Strasbourg existe depuis 1538 : beaucoup d’étudiants, comme moi.', 'A universidade de Strasbourg existe desde 1538: muitos estudantes, como eu.'],
          B1: ['Elle existe depuis 1538 : c’est l’une des plus vieilles universités de France, et je suis étudiant ici.', 'Existe desde 1538: é uma das mais antigas universidades da França, e eu sou estudante aqui.'],
        })],
      },
      { // certa: responde de onde vem com a preposição certa; ele se despede e grava a flag
        de: por('Je viens de Fribourg. Salut, Étienne !', 'Je viens de Fribourg, en train. Et toi, tu viens de Colmar ?', 'Je viens de Fribourg, en train ; ma sœur habite ici aussi, comme toi.'),
        pt: por('Eu venho de Friburgo. Oi, Étienne!', 'Eu venho de Friburgo, de trem. E você, vem de Colmar?', 'Eu venho de Friburgo, de trem; minha irmã mora aqui também, como você.'),
        ok: true,
        producoes: por(
          ['Je viens de Fribourg.', 'Salut, Étienne !', 'Je viens de Fribourg, salut !', 'Moi, je viens de Fribourg.'],
          ['Je viens de Fribourg, en train.', 'Je viens de Fribourg, et toi ?', 'Moi, je viens de Fribourg.', 'Je viens de Fribourg, salut Étienne !'],
          ['Je viens de Fribourg, en train.', 'Ma sœur habite ici aussi.', 'Je viens de Fribourg ; ma sœur est ici.', 'Moi, je viens de Fribourg, comme toi.'],
        ),
        set: ['etienne:rencontre'], effect: 'fechar',
        reward: { xp: 10, friend: 'Étienne', stat: { cultura: 1 } }, rewardOnce: 'etienne:rencontre:xp',
        reply: [diz({
          A1: ['Super ! Moi, je viens de Colmar. À bientôt !', 'Legal! Eu venho de Colmar. Até logo!'],
          A2: ['Super ! Moi, je viens de Colmar. On se voit près du quai, à bientôt !', 'Legal! Eu venho de Colmar. A gente se vê perto do cais, até logo!'],
          B1: ['Super ! Moi, je viens de Colmar, et ma sœur habite ici : on se voit près du quai, à bientôt !', 'Legal! Eu venho de Colmar, e minha irmã mora aqui: a gente se vê perto do cais, até logo!'],
        })],
      },
    ],
  }

  return { etienne_quai }
}

export const ETIENNE: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
