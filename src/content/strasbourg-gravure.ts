// Missão "A flecha da Cathédrale e a baguete do Henri" (fio `gravure` do caderno; issue #377).
// Gancho interno: a prateleira da Boulangerie Roux já guarda « une baguette bien cuite pour Monsieur Henri »
// (interiores.ts). Fato real: a Cathédrale Notre-Dame de Strasbourg (arenito rosa, 142 m) tem uma única flecha;
// a torre sul nunca foi erguida. Percurso: placa diante da fachada → Madame Roux (vous; pede a baguete certa)
// → Henri (tu; o herói responde vous), que tem duas gravuras e só uma é fiel. Paralela a `lettre` e `metier`.
// Só dados (T-06). Flags `gravure:*` ficam na memória da cidade. Falas passam por `npm run lexico`.
import type { Dialog, DialogNode, ExploreSpotDef, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>

const baguette = { city: 'strasbourg', npc: 'Madame Roux', story: 'Baguete bem assada que a Madame Roux separa todo dia para o Henri; o herói pediu em francês para levá-la.' }
const gravura = { city: 'strasbourg', npc: 'Henri', story: 'Gravura antiga da Cathédrale com a sua única flecha: o herói reconheceu a verdadeira na banca do Henri.' }

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. A placa diante da fachada: ler e dizer quantas flechas há.
  const placa_cathedrale: DialogNode = {
    curriculo: ['fr.can.localizar', 'fr.gram.il-y-a'],
    lines: [
      diz('plaque', {
        A1: ['Cathédrale Notre-Dame : pierre rose, 142 mètres.', 'Catedral Notre-Dame: pedra rosa, 142 metros.'],
        A2: ['Cathédrale Notre-Dame de Strasbourg : pierre rose des Vosges, 142 mètres.', 'Catedral Notre-Dame de Estrasburgo: pedra rosa dos Vosges, 142 metros.'],
        B1: ['Cathédrale Notre-Dame de Strasbourg : construite en pierre rose des Vosges, elle mesure 142 mètres.', 'Catedral Notre-Dame de Estrasburgo: construída em pedra rosa dos Vosges, mede 142 metros.'],
      }),
      diz('plaque', {
        A1: ['Il y a une seule flèche, au nord.', 'Há uma só flecha, ao norte.'],
        A2: ['Il y a une seule flèche, au nord. La tour sud est sans flèche.', 'Há uma só flecha, ao norte. A torre sul fica sem flecha.'],
        B1: ['Il y a une seule flèche, au nord : la deuxième, prévue sur la tour sud, n’a jamais été construite.', 'Há uma só flecha, ao norte: a segunda, prevista na torre sul, nunca foi construída.'],
      }),
    ],
    choices: [
      { // errada: a placa reformula
        de: por('Il y a deux flèches.', 'Il y a deux flèches, une sur chaque tour.', 'La cathédrale a deux flèches, une sur chaque tour.'),
        pt: por('Há duas flechas.', 'Há duas flechas, uma em cada torre.', 'A catedral tem duas flechas, uma em cada torre.'), ok: false,
        reply: [diz('plaque', {
          A1: ['Regardez bien : une seule flèche !', 'Olhe bem: uma flecha só!'],
          A2: ['Regardez bien la tour sud : il n’y a pas de flèche. Une seule flèche !', 'Olhe bem a torre sul: não há flecha. Uma flecha só!'],
          B1: ['Regardez bien la tour sud : elle s’arrête sans flèche. La cathédrale n’a qu’une seule flèche.', 'Olhe bem a torre sul: ela termina sem flecha. A catedral tem uma flecha só.'],
        })],
      },
      {
        de: 'Où est la flèche ?', pt: 'Onde fica a flecha?', ok: true, info: true,
        reply: [diz('plaque', {
          A1: ['La flèche est sur la tour de gauche.', 'A flecha fica na torre da esquerda.'],
          A2: ['Devant la cathédrale, regardez à gauche : la flèche est sur la tour nord.', 'Diante da catedral, olhe à esquerda: a flecha fica na torre norte.'],
          B1: ['Devant la cathédrale, levez les yeux vers la gauche : la flèche est sur la tour nord.', 'Diante da catedral, levante os olhos para a esquerda: a flecha fica na torre norte.'],
        })],
      },
      { // certa: abre o fio
        de: por('Il y a une seule flèche !', 'Il y a une seule flèche, sur la tour nord !', 'Il n’y a qu’une seule flèche : la tour sud n’en a pas !'),
        pt: por('Há uma flecha só!', 'Há uma flecha só, na torre norte!', 'Só há uma flecha: a torre sul não tem!'), ok: true,
        producoes: ['Une seule flèche.', 'Il y a une flèche.', 'La tour sud n’a pas de flèche.', 'C’est très beau !'],
        set: ['gravure:placa'], effect: 'fechar',
        reply: [diz('plaque', {
          A1: ['La boulangerie Roux est devant la cathédrale.', 'A padaria Roux fica diante da catedral.'],
          A2: ['Pour un café et une baguette : la boulangerie Roux, devant la cathédrale.', 'Para um café e uma baguete: a padaria Roux, diante da catedral.'],
          B1: ['Pour un café et une baguette après la visite : la boulangerie Roux, juste devant la cathédrale.', 'Para um café e uma baguete depois da visita: a padaria Roux, logo diante da catedral.'],
        })],
      },
    ],
  }

  // 2. Madame Roux (vous): vê o interesse pela catedral e separa a baguete do Henri; o pedido certo decide.
  const roux_baguette: DialogNode = {
    curriculo: ['fr.can.pedir-comida', 'fr.gram.querer', 'fr.can.preco'],
    lines: [
      diz('roux', {
        A1: ['Bonjour ! Vous aimez la cathédrale ?', 'Bom dia! Você gosta da catedral?'],
        A2: ['Bonjour ! Je vous ai vu devant la cathédrale. Vous aimez la flèche ?', 'Bom dia! Vi você diante da catedral. Gosta da flecha?'],
        B1: ['Bonjour ! Je vous ai vu lire la plaque devant la cathédrale. Notre flèche vous plaît ?', 'Bom dia! Vi você lendo a placa diante da catedral. Nossa flecha agrada?'],
      }),
      diz('roux', {
        A1: ['Henri a des gravures de la cathédrale.', 'O Henri tem gravuras da catedral.'],
        A2: ['Henri, le bouquiniste, a des gravures de la cathédrale.', 'O Henri, o bouquiniste, tem gravuras da catedral.'],
        B1: ['Alors allez voir Henri, le bouquiniste : il a de vieilles gravures de la cathédrale.', 'Então vá ver o Henri, o bouquiniste: ele tem gravuras antigas da catedral.'],
      }),
      diz('roux', {
        A1: ['Vous allez chez Henri ? Vous voulez quoi ?', 'Você vai ao Henri? O que você quer?'],
        A2: ['Vous passez chez Henri ? Alors, qu’est-ce que vous voulez pour lui ?', 'Você passa no Henri? Então, o que quer levar para ele?'],
        B1: ['Vous passez chez lui ? Il prend toujours la même chose ici : qu’est-ce que vous voulez lui apporter ?', 'Você passa lá? Ele sempre leva a mesma coisa aqui: o que quer levar para ele?'],
      }),
    ],
    choices: [
      { // errada: croissant
        de: 'Un croissant, s’il vous plaît.', pt: 'Um croissant, por favor.', ok: false,
        reply: [diz('roux', {
          A1: ['Pour Henri ? Non, une baguette bien cuite !', 'Para o Henri? Não, uma baguete bem assada!'],
          A2: ['Pour Henri ? Non, il n’aime pas les croissants. Une baguette bien cuite !', 'Para o Henri? Não, ele não gosta de croissant. Uma baguete bem assada!'],
          B1: ['Pour Henri ? Oh non, les croissants, ce n’est pas pour lui ! Il prend une baguette bien cuite.', 'Para o Henri? Ah, não, croissant não é com ele! Ele leva uma baguete bem assada.'],
        })],
      },
      { // errada: duas baguetes (a flecha ajuda a lembrar: uma só)
        de: por('Deux baguettes, s’il vous plaît.', 'Je voudrais deux baguettes, s’il vous plaît.', 'Je voudrais deux baguettes pour Monsieur Henri, s’il vous plaît.'),
        pt: por('Duas baguetes, por favor.', 'Eu queria duas baguetes, por favor.', 'Eu queria duas baguetes para o senhor Henri, por favor.'), ok: false,
        reply: [diz('roux', {
          A1: ['Deux ? Non, une seule, comme la flèche !', 'Duas? Não, uma só, como a flecha!'],
          A2: ['Deux ? Non, une seule baguette, comme la flèche de la cathédrale !', 'Duas? Não, uma baguete só, como a flecha da catedral!'],
          B1: ['Deux ? Non, une seule baguette bien cuite, comme notre cathédrale n’a qu’une seule flèche !', 'Duas? Não, uma só baguete bem assada, como a nossa catedral tem uma flecha só!'],
        })],
      },
      {
        de: 'Combien ça coûte ?', pt: 'Quanto custa?', ok: true, info: true,
        reply: [diz('roux', {
          A1: ['Rien ! Henri paie le samedi.', 'Nada! O Henri paga no sábado.'],
          A2: ['Rien pour vous ! Henri paie toujours le samedi.', 'Nada para você! O Henri sempre paga no sábado.'],
          B1: ['Rien du tout : Henri paie toujours le samedi, avec un vieux livre pour moi !', 'Nada: o Henri sempre paga no sábado, com um livro antigo para mim!'],
        })],
      },
      { // certa: o pedido certo em francês dá a baguete
        de: por('La baguette pour Monsieur Henri, s’il vous plaît.', 'Je voudrais la baguette bien cuite pour Monsieur Henri.', 'Je voudrais la baguette bien cuite de Monsieur Henri, s’il vous plaît.'),
        pt: por('A baguete para o senhor Henri, por favor.', 'Eu queria a baguete bem assada para o senhor Henri.', 'Eu queria a baguete bem assada do senhor Henri, por favor.'), ok: true,
        producoes: ['Je voudrais une baguette bien cuite.', 'Une baguette pour Henri, s’il vous plaît.', 'Bonjour, la baguette de Monsieur Henri, s’il vous plaît.', 'Je voudrais la baguette, s’il vous plaît.'],
        effect: 'fechar',
        reward: { xp: 10, friend: 'Madame Roux', item: 'baguette-henri', provenance: baguette }, rewardOnce: 'gravure:baguette:item',
        reply: [diz('roux', {
          A1: ['Voilà ! Bien cuite, comme il aime.', 'Aqui está! Bem assada, como ele gosta.'],
          A2: ['Voilà, bien cuite, comme il aime. Et regardez ses gravures !', 'Aqui está, bem assada, como ele gosta. E olhe as gravuras dele!'],
          B1: ['Voilà, bien cuite, comme il l’aime. Et regardez bien ses gravures : il adore les montrer !', 'Aqui está, bem assada, como ele gosta. E olhe bem as gravuras dele: ele adora mostrar!'],
        })],
      },
    ],
  }

  // 3. Henri (tu; o herói responde vous): entrega a baguete e escolhe a gravura fiel pela flecha única.
  const henri_gravure: DialogNode = {
    curriculo: ['fr.can.falar-do-trabalho', 'fr.can.descrever', 'fr.can.perguntar'],
    lines: [
      diz('henri', {
        A1: ['Ah, ma baguette bien cuite ! Merci !', 'Ah, minha baguete bem assada! Obrigado!'],
        A2: ['Ah, ma baguette bien cuite ! Madame Roux pense à tout. Merci !', 'Ah, minha baguete bem assada! A Madame Roux pensa em tudo. Obrigado!'],
        B1: ['Ah, ma baguette bien cuite ! Madame Roux t’a envoyé ? Elle pense vraiment à tout. Merci !', 'Ah, minha baguete bem assada! A Madame Roux mandou você? Ela pensa mesmo em tudo. Obrigado!'],
      }),
      diz('henri', {
        A1: ['Joris travaille sur un toit, devant la cathédrale !', 'O Joris trabalha num telhado, diante da catedral!'],
        A2: ['Tu as vu Joris samedi ? Son toit est devant la cathédrale. Magnifique !', 'Você viu o Joris no sábado? O telhado dele fica diante da catedral. Magnífico!'],
        B1: ['Tu as vu Joris samedi, sur son toit devant la cathédrale ? De son toit, il voit la flèche de très près !', 'Você viu o Joris no sábado, no telhado diante da catedral? Do telhado dele, ele vê a flecha bem de perto!'],
      }, 'joris:strasbourg'),
      diz('henri', {
        A1: ['Théo chante ton toit en bois !', 'O Théo canta o seu telhado de madeira!'],
        A2: ['Théo chante ton histoire du toit en bois. Tu lis bien les plaques !', 'O Théo canta a sua história do telhado de madeira. Você lê bem as placas!'],
        B1: ['Théo m’a chanté ton histoire du toit en bois. Tu lis les plaques comme un bouquiniste !', 'O Théo me cantou a sua história do telhado de madeira. Você lê as placas como um bouquiniste!'],
      }, 'ponts:theo'),
      diz('henri', {
        A1: ['Mon métier : les vieux livres et les gravures.', 'Meu ofício: livros antigos e gravuras.'],
        A2: ['Regarde : mon métier, c’est aussi les gravures. J’ai deux gravures de la cathédrale.', 'Olha: meu ofício também são as gravuras. Tenho duas gravuras da catedral.'],
        B1: ['Regarde : dans mon métier, il y a aussi les gravures. J’ai deux gravures de la cathédrale, mais une seule est fidèle.', 'Olha: no meu ofício também há as gravuras. Tenho duas gravuras da catedral, mas só uma é fiel.'],
      }),
      diz('henri', {
        A1: ['Deux gravures. Une est fausse. Laquelle est vraie ?', 'Duas gravuras. Uma é falsa. Qual é a verdadeira?'],
        A2: ['Une est vraie, une est fausse. Tu vois laquelle est vraie ?', 'Uma é verdadeira, outra é falsa. Você vê qual é a verdadeira?'],
        B1: ['L’artiste de l’autre a inventé quelque chose. Toi qui as lu la plaque : laquelle est la vraie ?', 'O artista da outra inventou alguma coisa. Você, que leu a placa: qual é a verdadeira?'],
      }),
    ],
    choices: [
      { // errada: a gravura inventada
        de: por('La gravure avec deux flèches.', 'La gravure avec deux flèches est vraie.', 'Je crois que la vraie, c’est celle avec deux flèches.'),
        pt: por('A gravura com duas flechas.', 'A gravura com duas flechas é a verdadeira.', 'Acho que a verdadeira é a das duas flechas.'), ok: false,
        reply: [diz('henri', {
          A1: ['Deux flèches ? Non ! Il y a une seule flèche.', 'Duas flechas? Não! Há uma flecha só.'],
          A2: ['Deux flèches ? Non ! Regarde la cathédrale : il y a une seule flèche.', 'Duas flechas? Não! Olhe a catedral: há uma flecha só.'],
          B1: ['Deux flèches ? Non, l’artiste a rêvé ! Regarde la cathédrale par la fenêtre : il y a une seule flèche.', 'Duas flechas? Não, o artista sonhou! Olhe a catedral pela janela: há uma flecha só.'],
        })],
      },
      {
        de: 'Qu’est-ce que vous vendez aussi ?', pt: 'O que mais o senhor vende?', ok: true, info: true,
        reply: [diz('henri', {
          A1: ['Je vends des livres et des cartes.', 'Vendo livros e mapas.'],
          A2: ['Je vends des livres, des cartes et des gravures. Un vieux livre ?', 'Vendo livros, mapas e gravuras. Um livro antigo?'],
          B1: ['Je vends des livres, des cartes et des gravures : tu veux un vieux livre de Strasbourg ?', 'Vendo livros, mapas e gravuras: quer um livro antigo de Estrasburgo?'],
        })],
      },
      { // certa: a gravura fiel; entrega a baguete e ganha a gravura
        de: por('La gravure avec une seule flèche.', 'La vraie gravure a une seule flèche.', 'La vraie, c’est celle avec une seule flèche, comme sur la plaque.'),
        pt: por('A gravura com uma flecha só.', 'A gravura verdadeira tem uma flecha só.', 'A verdadeira é a da flecha só, como na placa.'), ok: true,
        producoes: ['Une seule flèche.', 'La gravure avec une flèche.', 'C’est la gravure avec une seule flèche.', 'Voilà votre baguette ! Une seule flèche.', 'La gravure avec une seule flèche, pour mon cahier !'],
        entrega: 'baguette-henri', effect: 'fechar',
        reward: { xp: 20, friend: 'Henri', item: 'gravure-cathedrale', provenance: gravura, stat: { cultura: 1 } }, rewardOnce: 'gravure:henri:xp',
        reply: [diz('henri', {
          A1: ['Très bien ! La gravure est pour toi.', 'Muito bem! A gravura é sua.'],
          A2: ['Bravo, tu lis comme un bouquiniste ! Garde la gravure : elle est très belle.', 'Bravo, você lê como um bouquiniste! Fique com a gravura: é muito bonita.'],
          B1: ['Bravo, tu lis une gravure comme un bouquiniste ! Garde la gravure dans ton cahier : c’est très beau, et c’est vrai.', 'Bravo, você lê uma gravura como um bouquiniste! Guarde a gravura no seu caderno: é muito bonita, e é verdadeira.'],
        })],
      },
    ],
  }

  return { placa_cathedrale, roux_baguette, henri_gravure }
}

export const GRAVURE: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Placa diante da fachada (chão livre da praça). Abre depois de entregar a carta ao Henri. */
export const SPOT_GRAVURE: ExploreSpotDef = {
  id: 'plaque-cathedrale', at: { x: -6, z: -27 }, label: 'Plaque · Cathédrale', kind: 'placa', speaker: 'plaque',
  entries: [{ node: 'placa_cathedrale', if: ['henri:lettre', '!gravure:placa'] }], doneFlag: 'gravure:placa',
}

export const FIO_GRAVURE: Fio = {
  id: 'gravure', titulo: 'A flecha da Cathédrale e a baguete do Henri', abre: 'gravure:placa',
  etapas: [
    { feito: 'gravure:baguette', objetivo: 'A Madame Roux tem uma encomenda para o Henri: peça em francês', onde: 'Boulangerie Roux, na praça da catedral' },
    { feito: 'gravure:henri', objetivo: 'Leve a baguete ao Henri e ajude a escolher a gravura verdadeira', onde: 'banca do Henri, junto ao balcão das encomendas' },
  ],
}

/** Quem lembra da gravura (linhas a mais, sem reescrever as antigas). */
export const ECOS_GRAVURE: Record<Level, { roux: Line; theo: Line }> = {
  A1: {
    roux: { who: 'roux', de: 'Henri m’a montré votre gravure. Très beau !', pt: 'O Henri me mostrou a sua gravura. Muito bonita!', if: 'gravure:henri' },
    theo: { who: 'theo', de: 'Tu as la gravure de Henri ? Une seule flèche !', pt: 'Você tem a gravura do Henri? Uma flecha só!', if: 'gravure:henri' },
  },
  A2: {
    roux: { who: 'roux', de: 'Henri m’a montré votre gravure : une seule flèche, comme ma baguette !', pt: 'O Henri me mostrou a sua gravura: uma flecha só, como a minha baguete!', if: 'gravure:henri' },
    theo: { who: 'theo', de: 'Henri dit que tu as trouvé la vraie gravure. Bravo !', pt: 'O Henri diz que você achou a gravura verdadeira. Bravo!', if: 'gravure:henri' },
  },
  B1: {
    roux: { who: 'roux', de: 'Henri est passé avec votre gravure : une seule flèche, et sa baguette bien cuite. Il était ravi !', pt: 'O Henri passou aqui com a sua gravura: uma flecha só, e a baguete bem assada. Estava encantado!', if: 'gravure:henri' },
    theo: { who: 'theo', de: 'Henri raconte partout que tu as reconnu la vraie gravure de la cathédrale. Une seule flèche, bravo !', pt: 'O Henri conta para todo mundo que você reconheceu a gravura verdadeira da catedral. Uma flecha só, bravo!', if: 'gravure:henri' },
  },
}

/** Palavras que voltam (flags `rev:`): a flecha e a baguete voltam noutra boca, noutro dia. */
export const VOLTAM_GRAVURE: { roux: Line[]; theo: Line[] } = {
  roux: [{ who: 'roux', de: 'Une baguette bien cuite ? C’est mon métier !', pt: 'Uma baguete bem assada? É o meu ofício!', if: 'rev:baguette' }],
  theo: [{ who: 'theo', de: 'Regarde la flèche de la cathédrale : elle est rose le soir !', pt: 'Olha a flecha da catedral: fica rosa à noite!', if: 'rev:flèche' }],
}
