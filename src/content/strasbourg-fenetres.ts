// Missão "As 75 janelas da Maison Kammerzell" (fio `fenetres` do caderno; issue #427).
// Gancho: o marco 3D da Maison Kammerzell (strasbourg-mapa.ts) ainda não tinha fio, e o Henri vende « des cartes »
// (strasbourg-gravure.ts). Fato real: a Maison Kammerzell, ao lado da Cathédrale, tem térreo de pedra (1467) e andares
// de madeira esculpida (1589), com 75 janelas; na madeira há músicos, os cinco sentidos, o zodíaco e as estações.
// Percurso: placa diante da casa → Henri (tu; o herói responde vous), que tem um cartão antigo dela →
// Théo (tu/tu), músico, que quer fazer uma valsa com uma nota por janela. Paralela a `gravure`, `ponts` e `horloge`.
// Só dados (T-06). Flags `fenetres:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
import type { Dialog, DialogNode, ExploreSpotDef, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>

const carte = { city: 'strasbourg', npc: 'Henri', story: 'Cartão-postal antigo da Maison Kammerzell: o herói pediu em francês na banca do Henri, que pôs o carimbo dele.' }

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. A placa diante da Maison Kammerzell: ler e dizer quantas janelas a casa tem.
  const placa_kammerzell: DialogNode = {
    curriculo: ['fr.can.descrever', 'fr.gram.adjetivos', 'fr.can.localizar'],
    lines: [
      diz('plaque', {
        A1: ['Maison Kammerzell : une vieille maison de 1589.', 'Maison Kammerzell: uma casa velha de 1589.'],
        A2: ['Maison Kammerzell : une vieille maison, en pierre en 1467, en bois en 1589.', 'Maison Kammerzell: uma casa velha, de pedra em 1467, de madeira em 1589.'],
        B1: ['Maison Kammerzell : une vieille maison de marchands, en pierre en 1467, puis en bois en 1589.', 'Maison Kammerzell: uma casa velha de comerciantes, de pedra em 1467, depois de madeira em 1589.'],
      }),
      diz('plaque', {
        A1: ['Il y a 75 fenêtres, avec des musiciens en bois.', 'Há 75 janelas, com músicos de madeira.'],
        A2: ['Il y a 75 fenêtres. Sur le bois : des musiciens et les cinq sens.', 'Há 75 janelas. Na madeira: músicos e os cinco sentidos.'],
        B1: ['La maison a 75 fenêtres : sur le bois, on voit des musiciens, les cinq sens et les saisons.', 'A casa tem 75 janelas: na madeira, vemos músicos, os cinco sentidos e as estações.'],
      }),
    ],
    choices: [
      { // errada: confunde os cinco sentidos com as janelas; a placa reformula
        de: por('Il y a cinq fenêtres.', 'Il y a cinq fenêtres, avec des musiciens.', 'La maison a cinq fenêtres, avec des musiciens en bois.'),
        pt: por('Há cinco janelas.', 'Há cinco janelas, com músicos.', 'A casa tem cinco janelas, com músicos de madeira.'), ok: false,
        reply: [diz('plaque', {
          A1: ['Regardez bien : il y a 75 fenêtres !', 'Olhe bem: há 75 janelas!'],
          A2: ['Regardez bien : cinq, ce sont les sens. Il y a 75 fenêtres !', 'Olhe bem: cinco são os sentidos. Há 75 janelas!'],
          B1: ['Regardez bien : cinq, ce sont les sens sur le bois. La maison a 75 fenêtres !', 'Olhe bem: cinco são os sentidos na madeira. A casa tem 75 janelas!'],
        })],
      },
      {
        de: 'Où est la maison ?', pt: 'Onde fica a casa?', ok: true, info: true,
        reply: [diz('plaque', {
          A1: ['Près de la cathédrale, sur la place.', 'Perto da catedral, na praça.'],
          A2: ['Près de la cathédrale : regardez le coin de la place.', 'Perto da catedral: olhe a esquina da praça.'],
          B1: ['Elle est près de la cathédrale, au coin de la place : levez les yeux vers les fenêtres.', 'Fica perto da catedral, na esquina da praça: levante os olhos para as janelas.'],
        })],
      },
      { // certa: abre o fio
        de: por('Il y a 75 fenêtres !', 'Il y a 75 fenêtres, avec des musiciens !', 'C’est une vieille maison avec 75 fenêtres et des musiciens en bois !'),
        pt: por('Há 75 janelas!', 'Há 75 janelas, com músicos!', 'É uma casa velha com 75 janelas e músicos de madeira!'), ok: true,
        producoes: ['75 fenêtres.', 'Soixante-quinze fenêtres.', 'Il y a soixante-quinze fenêtres.', 'Une vieille maison avec 75 fenêtres et des musiciens.'],
        set: ['fenetres:placa'], effect: 'fechar',
        reply: [diz('plaque', {
          A1: ['Vieilles cartes de la maison : chez le bouquiniste.', 'Cartões antigos da casa: no bouquiniste.'],
          A2: ['Vieilles cartes de la maison : chez le bouquiniste, près de la gare.', 'Cartões antigos da casa: no bouquiniste, perto da estação.'],
          B1: ['Vous aimez cette vieille maison ? Cherchez ses vieilles cartes chez le bouquiniste, près de la gare.', 'Gosta desta casa velha? Procure os cartões antigos dela no bouquiniste, perto da estação.'],
        })],
      },
    ],
  }

  // 2. Henri (tu; o herói responde vous): tem um cartão antigo da casa; o pedido certo, com carimbo, decide.
  const henri_fenetres: DialogNode = {
    curriculo: ['fr.gram.querer', 'fr.can.posse', 'fr.can.descrever'],
    lines: [
      diz('henri', {
        A1: ['Tu as vu la maison Kammerzell ? Magnifique !', 'Você viu a Maison Kammerzell? Magnífica!'],
        A2: ['Tu as lu la plaque de la maison Kammerzell ? Elle est magnifique, non ?', 'Você leu a placa da Maison Kammerzell? Ela é magnífica, não é?'],
        B1: ['Tu as lu la plaque de la maison Kammerzell ? Avec ses 75 fenêtres, elle est magnifique, non ?', 'Você leu a placa da Maison Kammerzell? Com as suas 75 janelas, é magnífica, não é?'],
      }),
      diz('henri', {
        A1: ['Comme ta gravure de la cathédrale !', 'Como a sua gravura da catedral!'],
        A2: ['Elle va bien avec ta gravure de la cathédrale !', 'Ela combina com a sua gravura da catedral!'],
        B1: ['Elle va très bien avec ta gravure de la cathédrale : tu fais une vraie collection !', 'Ela combina muito bem com a sua gravura da catedral: você está fazendo uma coleção de verdade!'],
      }, 'gravure:henri'),
      diz('henri', {
        A1: ['J’ai une vieille carte de la maison.', 'Tenho um cartão velho da casa.'],
        A2: ['Regarde : j’ai une vieille carte de la maison, et des livres.', 'Olha: tenho um cartão velho da casa, e livros.'],
        B1: ['Regarde : dans mes livres, j’ai une vieille carte de la maison, et aussi un livre sur Strasbourg.', 'Olha: entre os meus livros, tenho um cartão velho da casa, e também um livro sobre Estrasburgo.'],
      }),
      diz('henri', {
        A1: ['Tu veux quoi ?', 'O que você quer?'],
        A2: ['Alors, qu’est-ce que tu veux ?', 'Então, o que você quer?'],
        B1: ['Alors, qu’est-ce que tu veux pour ton cahier ?', 'Então, o que você quer para o seu caderno?'],
      }),
    ],
    choices: [
      { // errada: o livro; Henri reformula com o cartão
        de: por('Un livre, s’il vous plaît.', 'Je voudrais un vieux livre, s’il vous plaît.', 'Je voudrais un vieux livre sur la maison, s’il vous plaît.'),
        pt: por('Um livro, por favor.', 'Eu queria um livro velho, por favor.', 'Eu queria um livro velho sobre a casa, por favor.'), ok: false,
        reply: [diz('henri', {
          A1: ['Un livre ? Non, regarde la carte !', 'Um livro? Não, olhe o cartão!'],
          A2: ['Un livre ? Je n’ai pas de livre sur la maison. Mais la carte, oui !', 'Um livro? Não tenho livro sobre a casa. Mas o cartão, sim!'],
          B1: ['Un livre sur la maison ? Je n’en ai pas, désolé. Mais regarde cette carte : elle est rare !', 'Um livro sobre a casa? Não tenho, desculpe. Mas olhe este cartão: é raro!'],
        })],
      },
      {
        de: 'Il y a des musiciens sur la carte ?', pt: 'Há músicos no cartão?', ok: true, info: true,
        reply: [diz('henri', {
          A1: ['Oui ! Regarde bien : des musiciens en bois.', 'Sim! Olhe bem: músicos de madeira.'],
          A2: ['Oui ! Regarde bien les fenêtres : il y a des musiciens en bois.', 'Sim! Olhe bem as janelas: há músicos de madeira.'],
          B1: ['Oui ! Regarde bien le bois autour des fenêtres : il y a des musiciens, et même les cinq sens.', 'Sim! Olhe bem a madeira em volta das janelas: há músicos, e até os cinco sentidos.'],
        })],
      },
      { // certa: o pedido em francês dá o cartão (com o carimbo do Henri)
        de: por('La carte, s’il vous plaît.', 'Je voudrais la carte, s’il vous plaît.', 'Je voudrais la carte de la maison Kammerzell, s’il vous plaît.'),
        pt: por('O cartão, por favor.', 'Eu queria o cartão, por favor.', 'Eu queria o cartão da Maison Kammerzell, por favor.'), ok: true,
        producoes: ['Je voudrais la carte, s’il vous plaît.', 'La carte, s’il vous plaît.', 'Je voudrais la carte avec le tampon.', 'La carte de la maison, avec votre tampon, s’il vous plaît.'],
        effect: 'fechar',
        reward: { xp: 10, friend: 'Henri', item: 'carte-kammerzell', provenance: carte }, rewardOnce: 'fenetres:carte:item',
        reply: [diz('henri', {
          A1: ['Voilà, avec mon tampon ! Montre la carte à Théo.', 'Aqui está, com o meu carimbo! Mostre o cartão ao Théo.'],
          A2: ['Voilà, avec mon tampon, pour ton cahier ! Montre la carte à Théo, sur le quai.', 'Aqui está, com o meu carimbo, para o seu caderno! Mostre o cartão ao Théo, no cais.'],
          B1: ['Voilà, avec mon tampon : elle est pour ton cahier. Montre la carte à Théo, sur le quai : il adore les musiciens.', 'Aqui está, com o meu carimbo: é para o seu caderno. Mostre o cartão ao Théo, no cais: ele adora os músicos.'],
        })],
      },
    ],
  }

  // 3. Théo (tu/tu): vê o cartão e quer uma valsa com uma nota por janela; o herói diz de quem é e quantas são.
  const theo_fenetres: DialogNode = {
    curriculo: ['fr.can.posse', 'fr.can.musica', 'fr.gram.il-y-a'],
    lines: [
      diz('theo', {
        A1: ['Oh, une carte de la maison Kammerzell !', 'Oh, um cartão da Maison Kammerzell!'],
        A2: ['Oh, une carte de la maison Kammerzell, avec le tampon de Henri !', 'Oh, um cartão da Maison Kammerzell, com o carimbo do Henri!'],
        B1: ['Oh, une vieille carte de la maison Kammerzell, avec le tampon de Henri ! Tu l’as trouvée chez lui ?', 'Oh, um cartão velho da Maison Kammerzell, com o carimbo do Henri! Você achou na banca dele?'],
      }),
      diz('theo', {
        A1: ['Elle est à toi ? Combien de fenêtres ?', 'É sua? Quantas janelas?'],
        A2: ['Elle est à toi ? Je veux une valse, une note par fenêtre. Combien de fenêtres ?', 'É sua? Quero uma valsa, uma nota por janela. Quantas janelas?'],
        B1: ['Elle est à toi ? J’ai une idée : une valse, une note par fenêtre. Mais il y a combien de fenêtres ?', 'É sua? Tive uma ideia: uma valsa, uma nota por janela. Mas quantas janelas há?'],
      }),
    ],
    choices: [
      { // errada: cinco (os sentidos); Théo reformula
        de: por('Oui. Il y a cinq fenêtres.', 'Oui, c’est à moi. Il y a cinq fenêtres.', 'Oui, c’est à moi. Je crois qu’il y a cinq fenêtres.'),
        pt: por('Sim. Há cinco janelas.', 'Sim, é minha. Há cinco janelas.', 'Sim, é minha. Acho que há cinco janelas.'), ok: false,
        reply: [diz('theo', {
          A1: ['Cinq ? Regarde la carte : 75 fenêtres !', 'Cinco? Olhe o cartão: 75 janelas!'],
          A2: ['Cinq ? Ce sont les cinq sens ! Regarde la carte : il y a 75 fenêtres.', 'Cinco? São os cinco sentidos! Olhe o cartão: há 75 janelas.'],
          B1: ['Cinq ? Non, ce sont les cinq sens sur le bois ! Regarde la carte : il y a 75 fenêtres.', 'Cinco? Não, são os cinco sentidos na madeira! Olhe o cartão: há 75 janelas.'],
        })],
      },
      {
        de: 'Tu joues quoi ce soir ?', pt: 'O que você toca hoje à noite?', ok: true, info: true,
        reply: [diz('theo', {
          A1: ['Une valse calme, ici sur le quai.', 'Uma valsa calma, aqui no cais.'],
          A2: ['Une valse calme, ici sur le quai. Et demain, la valse des fenêtres !', 'Uma valsa calma, aqui no cais. E amanhã, a valsa das janelas!'],
          B1: ['Ce soir, une valse calme sur le quai. Et demain, si tu m’aides, la valse des fenêtres !', 'Hoje à noite, uma valsa calma no cais. E amanhã, se você me ajudar, a valsa das janelas!'],
        })],
      },
      { // certa: de quem é o cartão e quantas janelas; Théo compõe
        de: por('C’est à moi. Il y a 75 fenêtres !', 'Oui, c’est à moi. Il y a 75 fenêtres, avec des musiciens.', 'Oui, c’est à moi, Henri me l’a donnée. Il y a 75 fenêtres, avec des musiciens en bois.'),
        pt: por('É minha. Há 75 janelas!', 'Sim, é minha. Há 75 janelas, com músicos.', 'Sim, é minha, o Henri me deu. Há 75 janelas, com músicos de madeira.'), ok: true,
        producoes: ['C’est à moi.', 'Il y a 75 fenêtres.', 'C’est à moi. Soixante-quinze fenêtres !', 'Oui, la carte est à moi. Il y a 75 fenêtres.'],
        set: ['fenetres:theo'], effect: 'fechar',
        reward: { xp: 20, friend: 'Théo', stat: { cultura: 1 } }, rewardOnce: 'fenetres:theo:xp',
        reply: [diz('theo', {
          A1: ['Super ! Une valse de 75 notes, pour toi !', 'Legal! Uma valsa de 75 notas, para você!'],
          A2: ['Super ! Une valse de 75 notes : une note par fenêtre. Merci !', 'Legal! Uma valsa de 75 notas: uma nota por janela. Obrigado!'],
          B1: ['Génial ! Une valse de 75 notes, une note pour chaque fenêtre. Je la joue demain soir sur le quai !', 'Genial! Uma valsa de 75 notas, uma nota para cada janela. Toco amanhã à noite no cais!'],
        })],
      },
    ],
  }

  return { placa_kammerzell, henri_fenetres, theo_fenetres }
}

export const FENETRES: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Placa diante da Maison Kammerzell (chão livre da praça, a 6 m do marco). Abre depois de entregar a carta ao Henri. */
export const SPOT_FENETRES: ExploreSpotDef = {
  id: 'plaque-kammerzell', at: { x: 10, z: -15 }, label: 'Plaque · Maison Kammerzell', kind: 'placa', speaker: 'plaque',
  entries: [{ node: 'placa_kammerzell', if: ['henri:lettre', '!fenetres:placa'] }], doneFlag: 'fenetres:placa',
}

/** Entrada do estojo do Théo: com o cartão do Henri, antes do pós-bis (ordem de prioridade do spot). */
export const ENTRADA_THEO_FENETRES = { node: 'theo_fenetres', if: ['fenetres:henri', '!fenetres:theo'] }

export const FIO_FENETRES: Fio = {
  id: 'fenetres', titulo: 'As 75 janelas da Maison Kammerzell', abre: 'fenetres:placa',
  etapas: [
    { feito: 'fenetres:henri', objetivo: 'Peça ao Henri, em francês, o cartão antigo da Maison Kammerzell', onde: 'banca do Henri, junto ao balcão das encomendas' },
    { feito: 'fenetres:theo', objetivo: 'Mostre o cartão ao Théo e diga quantas janelas a casa tem', onde: 'estojo do Théo, à beira do Ill' },
  ],
}

/** Quem lembra das janelas (linhas a mais, sem reescrever as antigas). */
export const ECOS_FENETRES: Record<Level, { roux: Line; henri: Line }> = {
  A1: {
    roux: { who: 'roux', de: 'Théo joue la valse des fenêtres. Très jolie !', pt: 'O Théo toca a valsa das janelas. Muito bonita!', if: 'fenetres:theo' },
    henri: { who: 'henri', de: 'Théo a vu ta carte ? Il fait une valse !', pt: 'O Théo viu o seu cartão? Ele está fazendo uma valsa!', if: 'fenetres:theo' },
  },
  A2: {
    roux: { who: 'roux', de: 'Théo joue une valse pour les 75 fenêtres de la maison Kammerzell !', pt: 'O Théo toca uma valsa para as 75 janelas da Maison Kammerzell!', if: 'fenetres:theo' },
    henri: { who: 'henri', de: 'Théo m’a parlé de ta carte : il fait une valse avec les fenêtres !', pt: 'O Théo me falou do seu cartão: está fazendo uma valsa com as janelas!', if: 'fenetres:theo' },
  },
  B1: {
    roux: { who: 'roux', de: 'Hier soir, Théo a joué une valse de 75 notes, une pour chaque fenêtre de la maison Kammerzell. Quelle idée !', pt: 'Ontem à noite, o Théo tocou uma valsa de 75 notas, uma para cada janela da Maison Kammerzell. Que ideia!', if: 'fenetres:theo' },
    henri: { who: 'henri', de: 'Théo est passé me voir avec ta carte : il veut une valse pour chaque fenêtre. Tu lui donnes des idées !', pt: 'O Théo passou aqui com o seu cartão: quer uma valsa para cada janela. Você dá ideias a ele!', if: 'fenetres:theo' },
  },
}

/** Palavra que volta (flag `rev:`): a janela volta na boca do Théo, noutro dia. */
export const VOLTAM_FENETRES: { theo: Line[] } = {
  theo: [{ who: 'theo', de: 'Une fenêtre, une note : tu te souviens ?', pt: 'Uma janela, uma nota: lembra?', if: 'rev:fenêtre' }],
}
