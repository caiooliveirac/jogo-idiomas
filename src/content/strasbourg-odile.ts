// Moradora de bairro "Odile, farmacêutica" (issue #505), na rua nova leste (x 38,5), atrás da Maison Kammerzell.
// Odile atende atrás do balcão da pharmacie: a croix verde (cruz verde) é o sinal real das farmácias francesas, e a
// « pharmacie de garde » fica aberta à noite (fato real e verificável da farmácia francesa). O herói chega com dor de
// cabeça; o erro plausível é o decalque do português « dor na MINHA cabeça » → « j’ai mal à MA tête », que a Odile
// reformula na hora com a forma certa « j’ai mal à LA tête ». Ela trata o herói por "vous" (farmacêutica e freguês).
// Consequências: ela lembra que o Henri, o bouquiniste, recebeu do herói a carta do Joris (`pista:henri`) e que o
// Étienne, o estudante, contou de onde o herói vem (`etienne:rencontre`, ciclo entre os 3 novos). Grava `odile:conseil`, que a Colette lembra.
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
        B1: ['Bonjour et bienvenue ! Je suis Odile, je travaille à la pharmacie depuis vingt ans.', 'Bom dia e bem-vindo! Eu sou a Odile, trabalho na farmácia há vinte anos.'],
      }),
      // consequência: o herói entregou ao Henri (bouquiniste) a carta do Joris (`pista:henri`); o Henri comenta na farmácia
      diz({
        A1: ['Henri, le bouquiniste, est très content de sa lettre.', 'O Henri, o livreiro, está muito contente com a carta dele.'],
        A2: ['Henri, le bouquiniste, est passé hier : il est content de sa lettre.', 'O Henri, o livreiro, passou aqui ontem: está contente com a carta dele.'],
        B1: ['Henri, le bouquiniste, est passé hier pour ses médicaments : il m’a parlé de la lettre que vous lui avez apportée.', 'O Henri, o livreiro, passou aqui ontem pelos remédios dele: me falou da carta que você trouxe para ele.'],
      }, 'pista:henri'),
      // consequência (ciclo): o Étienne contou à Odile de onde o herói vem (o que o herói disse a ele em etienne_quai)
      diz({
        A1: ['Étienne, l’étudiant, dit : vous venez de Fribourg !', 'O Étienne, o estudante, diz: você vem de Friburgo!'],
        A2: ['Étienne, l’étudiant du quai, m’a parlé de vous : vous venez de Fribourg ?', 'O Étienne, o estudante do cais, me falou de você: você vem de Friburgo?'],
        B1: ['Étienne, l’étudiant du quai, m’a parlé de vous : vous êtes venu de Fribourg en train, c’est ça ?', 'O Étienne, o estudante do cais, me falou de você: você veio de Friburgo de trem, é isso?'],
      }, 'etienne:rencontre'),
      // fato real: a pharmacie de garde (farmácia de plantão) aberta à noite, em rodízio entre as farmácias
      diz({
        A1: ['La nuit, la pharmacie de garde est ouverte.', 'À noite, a farmácia de plantão fica aberta.'],
        A2: ['La nuit, il y a une pharmacie de garde ouverte.', 'À noite, há uma farmácia de plantão aberta.'],
        B1: ['La nuit, une pharmacie de garde reste ouverte : les pharmacies du quartier le font à tour de rôle.', 'À noite, uma farmácia de plantão fica aberta: as farmácias do bairro se revezam.'],
      }),
      // primeiro pergunta o sintoma, depois orienta (« prenez ce médicament » nos 3 níveis): a resposta do herói fecha os dois
      diz({
        A1: ['Vous avez mal à la tête ?', 'Você está com dor de cabeça?'],
        A2: ['Vous avez mal à la tête ? Vous êtes malade ?', 'Está com dor de cabeça? Está doente?'],
        B1: ['Vous avez mal à la tête depuis ce matin ? Vous êtes malade ?', 'Está com dor de cabeça desde esta manhã? Está doente?'],
      }),
      diz({
        A1: ['Si oui, prenez ce médicament pour la tête.', 'Se sim, tome este medicamento para a cabeça.'],
        A2: ['Si oui, prenez ce médicament matin et soir : il est pour la tête.', 'Se sim, tome este medicamento de manhã e à noite: é para a cabeça.'],
        B1: ['Si oui, prenez ce médicament matin et soir, avec de l’eau : ce médicament est pour la tête.', 'Se sim, tome este medicamento de manhã e à noite, com água: este medicamento é para a cabeça.'],
      }),
    ],
    choices: [
      { // errada plausível: decalque do português « dor na minha cabeça »; ela reformula com a forma certa
        de: por('Aïe ! J’ai mal à ma tête. Le médicament, merci.', 'Aïe ! J’ai mal à ma tête. Je prends le médicament.', 'Aïe ! J’ai mal à ma tête depuis ce matin. Je prends le médicament.'),
        pt: por('Ai! Estou com dor na minha cabeça. O medicamento, obrigado.', 'Ai! Estou com dor na minha cabeça. Tomo o medicamento.', 'Ai! Estou com dor na minha cabeça desde esta manhã. Tomo o medicamento.'), ok: false,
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
          A1: ['C’est le signe des pharmacies en France.', 'É o sinal das farmácias na França.'],
          A2: ['C’est le signe des pharmacies : on la voit de loin, la nuit aussi.', 'É o sinal das farmácias: dá para vê-la de longe, de noite também.'],
          B1: ['C’est le signe des pharmacies en France : on voit la croix verte de loin, et la nuit, elle montre la pharmacie de garde.', 'É o sinal das farmácias na França: dá para ver a cruz verde de longe, e à noite ela mostra a farmácia de plantão.'],
        })],
      },
      { // certa: diz o sintoma com a forma certa e aceita o conselho; ela entrega o medicamento e grava a flag
        de: por('J’ai mal à la tête. Le médicament, merci.', 'J’ai mal à la tête. Je prends le médicament.', 'J’ai mal à la tête depuis ce matin. Je prends le médicament.'),
        pt: por('Estou com dor de cabeça. O medicamento, obrigado.', 'Estou com dor de cabeça. Tomo o medicamento.', 'Estou com dor de cabeça desde esta manhã. Tomo o medicamento.'),
        ok: true,
        producoes: por(
          ['J’ai mal à la tête.', 'Oui, j’ai mal à la tête.', 'Le médicament, s’il vous plaît.', 'Je prends le médicament.'],
          ['J’ai mal à la tête, je prends le médicament.', 'Oui, j’ai mal à la tête.', 'Je prends le médicament, merci.', 'Je suis malade : j’ai mal à la tête.'],
          ['J’ai mal à la tête depuis ce matin.', 'Oui, je suis malade : j’ai mal à la tête.', 'Je prends le médicament matin et soir.', 'Je prends ce médicament avec de l’eau, merci.'],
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
