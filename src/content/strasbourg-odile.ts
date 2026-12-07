// Moradora de bairro "Odile, farmacêutica" (issue #505), na rua nova leste (x 38,5), atrás da Maison Kammerzell.
// Odile atende atrás do balcão da pharmacie: a croix verde (cruz verde) é o sinal real das farmácias francesas, e a
// « pharmacie de garde » fica aberta à noite (fato real e verificável da farmácia francesa). O herói chega com dor de
// cabeça; o erro plausível é o decalque do português « dor na MINHA cabeça » → « j’ai mal à MA tête », que a Odile
// reformula na hora com a forma certa « j’ai mal à LA tête ». Ela trata o herói por "vous" (farmacêutica e freguês).
// Consequências: ela lembra que o Henri, o bouquiniste, passou na farmácia (`pista:henri`) e que o Étienne, o estudante,
// falou do herói (`etienne:rencontre`, ciclo entre os 3 novos). Grava `odile:conseil`, que a Colette lembra.
// Só dados (T-06). Régua: reusa "bienvenue", "merci", "s’il vous plaît", "le bouquiniste"; palavras novas: "le
// médicament" e "la pharmacie" (lexicon, ≥ 3 aparições por nível). Norte: itens reais de mission/260:fr.ts (fr-2026.12.1),
// pouco cobertos em Strasbourg (saude, orientacao-medica).
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>

/** Norte: descrever o sintoma (ouve/diz) e entender a orientação da farmácia (ouve). Formas de mission/260:fr.ts. */
export const CURRICULO_ODILE = ['fr.can.saude', 'fr.can.orientacao-medica']

function cenas(n: Level): Dialog {
  const diz = (t: Txt, cond?: Line['if']): Line => ({ who: 'odile', de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const odile_pharmacie: DialogNode = {
    curriculo: CURRICULO_ODILE,
    lines: [
      diz({
        A1: ['Bonjour et bienvenue à la pharmacie !', 'Bom dia e bem-vindo à farmácia!'],
        A2: ['Bonjour et bienvenue à la pharmacie ! Je suis Odile.', 'Bom dia e bem-vindo à farmácia! Eu sou a Odile.'],
        B1: ['Bonjour et bienvenue ! Je suis Odile, je travaille à la pharmacie depuis dix ans.', 'Bom dia e bem-vindo! Eu sou a Odile, trabalho na farmácia há dez anos.'],
      }),
      // consequência: o Henri (bouquiniste) passou na farmácia com dor de cabeça (pista:henri)
      diz({
        A1: ['Henri, le bouquiniste, est venu à la pharmacie.', 'O Henri, o livreiro, veio à farmácia.'],
        A2: ['Henri, le bouquiniste, est venu à la pharmacie hier.', 'O Henri, o livreiro, veio à farmácia ontem.'],
        B1: ['Henri, le bouquiniste, est venu à la pharmacie hier : il avait mal à la tête.', 'O Henri, o livreiro, veio à farmácia ontem: estava com dor de cabeça.'],
      }, 'pista:henri'),
      // orientação médica (forma literal « prenez ce médicament » nos 3 níveis)
      diz({
        A1: ['Prenez ce médicament. Ce médicament est pour la tête.', 'Tome este medicamento. Este medicamento é para a cabeça.'],
        A2: ['Prenez ce médicament matin et soir. Ce médicament est pour la tête.', 'Tome este medicamento de manhã e à noite. Este medicamento é para a cabeça.'],
        B1: ['Prenez ce médicament matin et soir, avec de l’eau. Ce médicament est pour la tête.', 'Tome este medicamento de manhã e à noite, com água. Este medicamento é para a cabeça.'],
      }),
      // fato real: a pharmacie de garde (farmácia de plantão) aberta à noite
      diz({
        A1: ['La nuit, la pharmacie de garde est ouverte.', 'À noite, a farmácia de plantão fica aberta.'],
        A2: ['La nuit, il y a une pharmacie de garde ouverte.', 'À noite, há uma farmácia de plantão aberta.'],
        B1: ['La nuit, une pharmacie de garde reste ouverte : c’est le service pour toute la ville.', 'À noite, uma farmácia de plantão fica aberta: é o serviço para toda a cidade.'],
      }),
      diz({
        A1: ['Vous avez mal à la tête ?', 'Você está com dor de cabeça?'],
        A2: ['Vous avez mal à la tête ? Vous êtes malade ?', 'Está com dor de cabeça? Está doente?'],
        B1: ['Vous avez mal à la tête depuis ce matin ? Vous êtes malade ?', 'Está com dor de cabeça desde esta manhã? Está doente?'],
      }),
      // consequência (ciclo): o Étienne, o estudante, falou do herói para a Odile
      diz({
        A1: ['Étienne, l’étudiant, m’a parlé de vous.', 'O Étienne, o estudante, me falou de você.'],
        A2: ['Étienne, l’étudiant, m’a parlé de vous : il va bien ?', 'O Étienne, o estudante, me falou de você: ele está bem?'],
        B1: ['Étienne, l’étudiant du quai, m’a parlé de vous : il vous trouve très gentil, c’est un bon jeune.', 'O Étienne, o estudante do cais, me falou de você: ele acha você muito gentil, é um bom rapaz.'],
      }, 'etienne:rencontre'),
    ],
    choices: [
      { // errada plausível: decalque do português « dor na minha cabeça »; ela reformula com a forma certa
        de: por('J’ai mal à ma tête.', 'J’ai mal à ma tête, je suis malade.', 'J’ai mal à ma tête depuis ce matin : je suis malade.'),
        pt: por('Estou com dor na minha cabeça.', 'Estou com dor na minha cabeça, estou doente.', 'Estou com dor na minha cabeça desde esta manhã: estou doente.'), ok: false,
        reply: [diz({
          A1: ['On dit : « J’ai mal à la tête. »', 'Diz-se: « J’ai mal à la tête. » (estou com dor de cabeça)'],
          A2: ['En français, on dit : « J’ai mal à la tête. »', 'Em francês se diz: « J’ai mal à la tête. » (estou com dor de cabeça)'],
          B1: ['On dit « J’ai mal à la tête », jamais « à ma tête ». C’est « la » tête, pas « ma » tête.', 'Diz-se « J’ai mal à la tête », nunca « à ma tête ». É « la » cabeça, não « ma » cabeça.'],
        })],
      },
      { // curiosidade: a croix verde (sinal real das farmácias francesas); pergunta diferente nos 3 níveis
        de: por('C’est quoi, la croix verte ?', 'Qu’est-ce que la croix verte ?', 'Pourquoi la pharmacie a-t-elle une croix verte ?'),
        pt: por('O que é a cruz verde?', 'O que é a cruz verde?', 'Por que a farmácia tem uma cruz verde?'), ok: true, info: true,
        reply: [diz({
          A1: ['La pharmacie a une croix verte.', 'A farmácia tem uma cruz verde.'],
          A2: ['C’est le signe de la pharmacie : une croix verte.', 'É o sinal da farmácia: uma cruz verde.'],
          B1: ['La croix verte est le signe des pharmacies en France ; la nuit, il y a une pharmacie de garde.', 'A cruz verde é o sinal das farmácias na França; à noite, há uma farmácia de plantão.'],
        })],
      },
      { // certa: diz o sintoma com a forma certa e aceita o conselho; ela entrega o medicamento e grava a flag
        de: por('J’ai mal à la tête. Je prends le médicament, merci.', 'J’ai mal à la tête. Je prends le médicament et je reste au lit.', 'J’ai mal à la tête depuis ce matin. Je prends le médicament et je reste au lit, merci.'),
        pt: por('Estou com dor de cabeça. Tomo o medicamento, obrigado.', 'Estou com dor de cabeça. Tomo o medicamento e fico na cama.', 'Estou com dor de cabeça desde esta manhã. Tomo o medicamento e fico na cama, obrigado.'),
        ok: true,
        producoes: por(
          ['J’ai mal à la tête.', 'Je prends le médicament.', 'Merci, je reste au lit.', 'Le médicament, s’il vous plaît.'],
          ['J’ai mal à la tête.', 'Je prends le médicament, merci.', 'Je reste au lit aujourd’hui.', 'Le médicament et de l’eau, s’il vous plaît.'],
          ['J’ai mal à la tête.', 'Je prends le médicament et je reste au lit.', 'Merci, je vais rester au lit.', 'Le médicament, s’il vous plaît.'],
        ),
        set: ['odile:conseil'], effect: 'fechar',
        reward: { xp: 10, friend: 'Odile', stat: { cultura: 1 } }, rewardOnce: 'odile:conseil:xp',
        reply: [diz({
          A1: ['Voilà le médicament. Buvez de l’eau !', 'Aqui está o medicamento. Beba água!'],
          A2: ['Très bien ! Voilà le médicament. Buvez de l’eau et restez au lit.', 'Muito bem! Aqui está o medicamento. Beba água e fique na cama.'],
          B1: ['Parfait ! Voilà le médicament. Buvez beaucoup d’eau, restez au lit et revenez demain si besoin.', 'Perfeito! Aqui está o medicamento. Beba muita água, fique na cama e volte amanhã se precisar.'],
        })],
      },
    ],
  }

  return { odile_pharmacie }
}

export const ODILE: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
