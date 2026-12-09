// Morador de bairro "Mathis, garçom da winstub" (issue #453), na Rue du Vieux-Marché-aux-Poissons.
// Mathis põe as mesas na calçada e escreve o prato do dia na lousa: hoje, a tarte flambée (Flammekueche), a massa
// fina com crème, cebola e toucinho assada no forno a lenha, prato típico das winstubs da Alsácia (fato real).
// O herói pede com cortesia; o erro plausível é o decalque do português "estou com fome" → « je suis faim »,
// que o Mathis reformula na hora: « j’ai faim ». Ele trata o herói por "vous" (garçom e freguês), nos três níveis.
// Consequências: ele ouviu do Henri a carta do Joris (`pista:henri`), do Joris a ida a Colmar (`pista:colmar`) e,
// da calçada, o acordeão do Théo (`theo:estilo-valsa` / `theo:estilo-alegre`). Grava `mathis:winstub`, que a
// Madame Roux e o Henri lembram (strasbourg.ts › comMathis).
// Só dados (T-06). Régua: reusa "bienvenue", "s’il vous plaît", "est-ce que", "le bouquiniste"; palavra nova:
// "la tarte flambée" (lexicon, ≥ 3 vezes por nível).
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>

/** Norte: tempo (ouve), pedir com cortesia e escolher o prato (diz). Formas de mission/260:fr.ts (fr-2026.12.1). */
export const CURRICULO_MATHIS = ['fr.can.escolher-prato', 'fr.can.pedir-comida', 'fr.can.tempo']

function cenas(n: Level): Dialog {
  const diz = (t: Txt, cond?: Line['if']): Line => ({ who: 'mathis', de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const mathis_winstub: DialogNode = {
    curriculo: CURRICULO_MATHIS,
    lines: [
      diz({
        A1: ['Bonjour et bienvenue ! Moi, c’est Mathis.', 'Bom dia e bem-vindo! Eu sou o Mathis.'],
        A2: ['Bonjour et bienvenue ! Moi, c’est Mathis, je suis serveur ici.', 'Bom dia e bem-vindo! Eu sou o Mathis, sou garçom aqui.'],
        B1: ['Bonjour et bienvenue ! Moi, c’est Mathis : je suis serveur dans ce petit restaurant depuis dix ans.', 'Bom dia e bem-vindo! Eu sou o Mathis: sou garçom neste restaurantezinho há dez anos.'],
      }),
      // consequência: o Henri (henri_oi) recebeu a carta do Joris e almoça aqui
      diz({
        A1: ['Henri, le bouquiniste, parle de votre lettre !', 'O Henri, o bouquiniste, fala da sua carta!'],
        A2: ['Henri, le bouquiniste, mange ici à midi. Il parle de votre lettre !', 'O Henri, o bouquiniste, almoça aqui. Ele fala da sua carta!'],
        B1: ['Henri, le bouquiniste, mange ici chaque midi : il m’a parlé de la lettre de votre ami Joris.', 'O Henri, o bouquiniste, almoça aqui todo dia: ele me falou da carta do seu amigo Joris.'],
      }, 'pista:henri'),
      // consequência: o Joris (joris_str) contou que ELE segue para Colmar (« Après, je vais à Colmar »); no B1
      // ele convida o herói (« Tu veux venir? »), mas a viagem registrada por `pista:colmar` é a do Joris.
      diz({
        A1: ['Joris va à Colmar. C’est très beau !', 'O Joris vai a Colmar. É muito bonito!'],
        A2: ['Joris dit qu’il va à Colmar. C’est très beau aussi !', 'O Joris diz que vai a Colmar. Também é muito bonito!'],
        B1: ['Joris m’a dit qu’il part ensuite pour Colmar : en train, c’est à trente minutes d’ici.', 'O Joris me disse que parte depois para Colmar: de trem, fica a trinta minutos daqui.'],
      }, 'pista:colmar'),
      // consequência: da calçada ele ouve o acordeão do Théo (estilo escolhido em theo_estreia)
      diz({
        A1: ['J’aime la valse calme de Théo !', 'Gosto da valsa calma do Théo!'],
        A2: ['D’ici, j’entends l’accordéon de Théo : une valse calme, pour vous ?', 'Daqui ouço o acordeão do Théo: uma valsa calma, para você?'],
        B1: ['D’ici, j’entends l’accordéon de Théo : il paraît que c’est vous qui avez demandé une valse calme.', 'Daqui ouço o acordeão do Théo: parece que foi você que pediu uma valsa calma.'],
      }, 'theo:estilo-valsa'),
      diz({
        A1: ['J’aime la musique joyeuse de Théo !', 'Gosto da música alegre do Théo!'],
        A2: ['D’ici, j’entends l’accordéon de Théo : une musique joyeuse, pour vous ?', 'Daqui ouço o acordeão do Théo: uma música alegre, para você?'],
        B1: ['D’ici, j’entends l’accordéon de Théo : il paraît que c’est vous qui avez demandé une musique joyeuse.', 'Daqui ouço o acordeão do Théo: parece que foi você que pediu uma música alegre.'],
      }, 'theo:estilo-alegre'),
      diz({
        A1: ['Il fait beau. Plat du jour : la tarte flambée !', 'Está um dia bonito. Prato do dia: a tarte flambée!'],
        A2: ['Il fait beau, on mange dehors ! Le plat du jour, c’est la tarte flambée.', 'O tempo está bom, vamos comer lá fora! O prato do dia é a tarte flambée.'],
        B1: ['Il fait beau, alors je sors les tables. Sur mon tableau, le plat du jour : la tarte flambée.', 'O tempo está bom, então ponho as mesas para fora. Na minha lousa, o prato do dia: a tarte flambée.'],
      }),
      diz({
        A1: ['Vous avez faim ?', 'Você está com fome?'],
        A2: ['Vous avez faim ? Vous voulez une table ?', 'Está com fome? Quer uma mesa?'],
        B1: ['Vous avez faim ? Je vous trouve une table au soleil ?', 'Está com fome? Arranjo uma mesa ao sol para você?'],
      }),
    ],
    choices: [
      { // errada plausível: decalque do português "estou com fome"; ele reformula com a forma certa
        de: por('Oui, je suis faim !', 'Oui, je suis faim, je mange ici !', 'Oui, je suis faim : je mange ici !'),
        pt: por('Sim, estou com fome!', 'Sim, estou com fome, como aqui!', 'Sim, estou com fome: como aqui!'), ok: false,
        reply: [diz({
          A1: ['« Je suis faim » ? Non : « J’ai faim. »', '« Je suis faim »? Não: « J’ai faim. » (tenho fome)'],
          A2: ['« Je suis faim » ? En français, on dit : « J’ai faim. » Alors ?', '« Je suis faim »? Em francês se diz: « J’ai faim. » (tenho fome). E então?'],
          B1: ['Ah, « je suis faim » ? Ici on « a » faim : on dit « J’ai faim. » Et ensuite, vous prenez quoi ?', 'Ah, « je suis faim »? Aqui a gente « tem » fome: diz-se « J’ai faim. » E depois, o que vai querer?'],
        })],
      },
      { // curiosidade: o que é a tarte flambée (palavra nova, agora na boca do jogador). A pergunta progride por
        // nível como na cena do Henri (A1 curta → A2 « qu’est-ce que » → B1 « exactement »), sem cópia literal.
        de: por('C’est quoi, la tarte flambée ?', 'Qu’est-ce que c’est, la tarte flambée ?', 'Qu’est-ce que c’est exactement, la tarte flambée ?'),
        pt: por('O que é a tarte flambée?', 'O que é a tarte flambée?', 'O que é exatamente a tarte flambée?'), ok: true, info: true,
        reply: [diz({
          A1: ['La tarte flambée ? Un pain très fin, très chaud !', 'A tarte flambée? Um pão bem fino, bem quente!'],
          // receita canônica da Alsácia (crème, cebola, toucinho; sem queijo — ver cabeçalho e B1), não a variante gratinée.
          // A2 nomeia a crème (≤ 15 palavras); a cebola entra no B1, mais longo, onde a régua a aceita.
          A2: ['La tarte flambée, c’est un pain très fin et chaud, avec de la crème.', 'A tarte flambée é um pão bem fino e quente, com creme.'],
          B1: ['La tarte flambée, c’est une pâte très fine avec de la crème et des oignons, cuite au feu de bois.', 'A tarte flambée é uma massa bem fina com creme e cebola, assada no forno a lenha.'],
        })],
      },
      { // certa: diz que tem fome e pede o prato do dia com cortesia; ele serve e grava a flag
        de: por('J’ai faim ! Le plat du jour, s’il vous plaît.', 'Oui, j’ai faim. Le plat du jour, s’il vous plaît.', 'Oui, j’ai très faim. Je voudrais le plat du jour, s’il vous plaît.'),
        pt: por('Estou com fome! O prato do dia, por favor.', 'Sim, estou com fome. O prato do dia, por favor.', 'Sim, estou com muita fome. Eu queria o prato do dia, por favor.'),
        ok: true,
        producoes: por(
          ['J’ai faim.', 'Le plat du jour, s’il vous plaît.', 'Je prends le plat du jour.', 'Une tarte flambée, s’il vous plaît.'],
          ['J’ai faim.', 'Le plat du jour, s’il vous plaît.', 'Je prends le plat du jour, merci.', 'Une tarte flambée pour moi, s’il vous plaît.'],
          ['J’ai faim.', 'Je voudrais le plat du jour, s’il vous plaît.', 'Je prends la tarte flambée, en terrasse.', 'Une tarte flambée au soleil, s’il vous plaît.'],
        ),
        set: ['mathis:winstub'], effect: 'fechar',
        reward: { xp: 10, friend: 'Mathis', stat: { cultura: 1 } }, rewardOnce: 'mathis:winstub:xp',
        reply: [diz({
          A1: ['Très bien ! Une tarte flambée au soleil.', 'Muito bem! Uma tarte flambée ao sol.'],
          A2: ['Très bien ! Une tarte flambée au soleil, tout de suite !', 'Muito bem! Uma tarte flambée ao sol, já já!'],
          B1: ['Parfait, une tarte flambée au soleil ! Vous parlez déjà très bien français. Bon appétit !', 'Perfeito, uma tarte flambée ao sol! Você já fala francês muito bem. Bom apetite!'],
        })],
      },
    ],
  }

  return { mathis_winstub }
}

export const WINSTUB: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Quem lembra o Mathis: a Madame Roux (balcão, "vous") e o Henri (recado e ofício, "tu"). */
export const ECOS_MATHIS: Record<Level, { roux: Line; henri: Line }> = {
  A1: {
    roux: { who: 'roux', de: 'Mathis dit : vous aimez la tarte flambée !', pt: 'O Mathis diz: você gosta da tarte flambée!', if: 'mathis:winstub' },
    henri: { who: 'henri', de: 'Tu aimes la tarte flambée de Mathis ? Moi aussi !', pt: 'Você gosta da tarte flambée do Mathis? Eu também!', if: 'mathis:winstub' },
  },
  A2: {
    roux: { who: 'roux', de: 'Mathis m’a dit : vous avez commandé sa tarte flambée. Et mon pain, alors ?', pt: 'O Mathis me disse: você pediu a tarte flambée dele. E o meu pão, então?', if: 'mathis:winstub' },
    henri: { who: 'henri', de: 'Tu as mangé chez Mathis ? Moi, j’y mange chaque midi !', pt: 'Você comeu no Mathis? Eu como lá todo meio-dia!', if: 'mathis:winstub' },
  },
  B1: {
    roux: { who: 'roux', de: 'Mathis m’a raconté que vous avez commandé le plat du jour en très bon français. Mais le pain, c’est chez moi !', pt: 'O Mathis me contou que você pediu o prato do dia num francês muito bom. Mas o pão é comigo!', if: 'mathis:winstub' },
    henri: { who: 'henri', de: 'Mathis m’a dit que tu as commandé la tarte flambée. Elle est cuite au feu de bois, la meilleure de la ville.', pt: 'O Mathis me disse que você pediu a tarte flambée. Ela é assada no forno a lenha, a melhor da cidade.', if: 'mathis:winstub' },
  },
}
