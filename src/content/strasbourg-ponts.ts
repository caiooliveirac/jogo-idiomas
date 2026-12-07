// Missão "Os telhados das Ponts Couverts" (fio `ponts` do caderno; issue #377). Gancho: a música do Théo
// « Danse des Ponts Couverts » e o cais do Ill. Fato real: as Ponts Couverts (séc. XIII, torres de pedra sobre o Ill)
// perderam os telhados de madeira no século XVIII e hoje são abertas ao céu, apesar do nome ("pontes cobertas").
// Percurso: placa diante das pontes → Madame Roux (vous) → Théo (tu), que reage ao detalhe que o herói viu.
// Só dados (T-06). Flags `ponts:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
import type { Dialog, DialogNode, ExploreSpotDef, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>

const partition = { city: 'strasbourg', npc: 'Théo', story: 'Partitura do Théo: a « Danse des Ponts Couverts » ganhou um verso sobre os telhados de madeira que o herói descobriu na placa.' }

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. A placa diante das pontes: ler e dizer o que viu (o detalhe escolhido volta na boca do Théo).
  const placa_ponts: DialogNode = {
    curriculo: ['fr.gram.il-y-a', 'fr.can.localizar'],
    lines: [
      diz('plaque', {
        A1: ['Ponts Couverts : des ponts et des tours.', 'Ponts Couverts: pontes e torres.'],
        A2: ['Ponts Couverts : des ponts et de vieilles tours de pierre, sur la rivière.', 'Ponts Couverts: pontes e velhas torres de pedra, sobre o rio.'],
        B1: ['Ponts Couverts : trois ponts et des tours de pierre de plus de sept cents ans, sur la rivière.', 'Ponts Couverts: três pontes e torres de pedra com mais de setecentos anos, sobre o rio.'],
      }),
      diz('plaque', {
        A1: ['Avant, il y avait un toit en bois.', 'Antes, havia um telhado de madeira.'],
        A2: ['Avant, les ponts avaient un toit en bois.', 'Antes, as pontes tinham um telhado de madeira.'],
        B1: ['Les ponts avaient un toit en bois, mais on l’a enlevé il y a plus de deux cents ans.', 'As pontes tinham um telhado de madeira, mas ele foi tirado há mais de duzentos anos.'],
      }),
      diz('plaque', {
        A1: ['Maintenant, il n’y a pas de toit.', 'Agora, não há telhado.'],
        A2: ['Maintenant, il n’y a pas de toit : le ciel est le toit !', 'Agora não há telhado: o céu é o telhado!'],
        B1: ['Le nom est resté : « couverts ». Pourtant, il n’y a pas de toit : maintenant, le seul toit, c’est le ciel.', 'O nome ficou: « cobertas ». Porém não há telhado: agora o único telhado é o céu.'],
      }),
    ],
    choices: [
      { // errada: a placa reformula, nunca trava (T-09)
        de: por('Il y a un toit.', 'Il y a un toit sur les ponts.', 'Les ponts ont encore leur toit en bois.'),
        pt: por('Há um telhado.', 'Há um telhado nas pontes.', 'As pontes ainda têm o telhado de madeira.'), ok: false,
        reply: [diz('plaque', {
          A1: ['Regardez encore : il n’y a pas de toit.', 'Olhe de novo: não há telhado.'],
          A2: ['Regardez encore : il n’y a pas de toit, il y a le ciel.', 'Olhe de novo: não há telhado, há o céu.'],
          B1: ['Regardez encore : le toit en bois, c’était avant. Maintenant, il n’y a pas de toit, seulement le ciel.', 'Olhe de novo: o telhado de madeira era antes. Agora não há telhado, só o céu.'],
        })],
      },
      {
        de: 'Où sont les tours ?', pt: 'Onde ficam as torres?', ok: true, info: true,
        reply: [diz('plaque', {
          A1: ['Les tours sont là, près de la rivière.', 'As torres estão ali, perto do rio.'],
          A2: ['Les tours sont devant vous, au bord de la rivière.', 'As torres estão na sua frente, à beira do rio.'],
          B1: ['Les tours sont devant vous, au bord de la rivière : elles ont plus de sept cents ans.', 'As torres estão na sua frente, à beira do rio: têm mais de setecentos anos.'],
        })],
      },
      { // certa 1: viu que não há telhado
        de: por('Il n’y a pas de toit !', 'Il n’y a pas de toit, il y a le ciel !', 'Il n’y a plus de toit : le ciel a remplacé le bois !'),
        pt: por('Não há telhado!', 'Não há telhado, há o céu!', 'Não há mais telhado: o céu substituiu a madeira!'), ok: true,
        producoes: ['Il n’y a pas de toit.', 'Pas de toit, le ciel !', 'Il n’y a plus de toit en bois.'],
        set: ['ponts:placa', 'ponts:vu-toit'], effect: 'fechar',
        reply: [diz('plaque', {
          A1: ['Madame Roux connaît bien les ponts.', 'A Madame Roux conhece bem as pontes.'],
          A2: ['Madame Roux, à la boulangerie, connaît bien les ponts.', 'A Madame Roux, na padaria, conhece bem as pontes.'],
          B1: ['Pour en savoir plus, Madame Roux, à la boulangerie, connaît l’histoire des ponts.', 'Para saber mais, a Madame Roux, na padaria, conhece a história das pontes.'],
        })],
      },
      { // certa 2: reparou nas torres
        de: por('Il y a des tours !', 'Il y a des vieilles tours de pierre !', 'Il y a encore les vieilles tours de pierre !'),
        pt: por('Há torres!', 'Há velhas torres de pedra!', 'Ainda há as velhas torres de pedra!'), ok: true,
        producoes: ['Il y a des tours.', 'Les tours sont très belles.', 'Il y a des vieilles tours.'],
        set: ['ponts:placa', 'ponts:vu-tours'], effect: 'fechar',
        reply: [diz('plaque', {
          A1: ['Madame Roux connaît bien les ponts.', 'A Madame Roux conhece bem as pontes.'],
          A2: ['Madame Roux, à la boulangerie, connaît bien les ponts.', 'A Madame Roux, na padaria, conhece bem as pontes.'],
          B1: ['Pour en savoir plus, Madame Roux, à la boulangerie, connaît l’histoire des ponts.', 'Para saber mais, a Madame Roux, na padaria, conhece a história das pontes.'],
        })],
      },
    ],
  }

  // 2. Madame Roux (trata por vous): o herói conta o que leu; ela liga as pontes à música do Théo no cais.
  const roux_ponts: DialogNode = {
    curriculo: ['fr.gram.il-y-a', 'fr.gram.interrogacao', 'fr.can.preferencias'],
    lines: [
      diz('roux', {
        A1: ['Bonjour ! Vous venez des Ponts Couverts ?', 'Bom dia! Você vem das Ponts Couverts?'],
        A2: ['Bonjour ! Vous venez des Ponts Couverts ? Vous avez lu la plaque ?', 'Bom dia! Você vem das Ponts Couverts? Leu a placa?'],
        B1: ['Bonjour ! Vous revenez des Ponts Couverts, je crois : vous avez lu la plaque ?', 'Bom dia! Você está voltando das Ponts Couverts, acho: leu a placa?'],
      }),
      diz('roux', {
        A1: ['Alors, qu’est-ce qu’il y a aux ponts ?', 'E então, o que há nas pontes?'],
        A2: ['Alors, qu’est-ce que vous avez vu ?', 'E então, o que você viu lá?'],
        B1: ['Alors, dites : qu’est-ce que vous avez appris sur les ponts ?', 'Então, diga: o que você aprendeu sobre as pontes?'],
      }),
    ],
    choices: [
      { // errada: Roux reformula com a forma certa
        de: por('Il y a un toit.', 'Il y a un grand toit sur les ponts.', 'Les ponts sont couverts par un grand toit.'),
        pt: por('Há um telhado.', 'Há um grande telhado nas pontes.', 'As pontes são cobertas por um grande telhado.'), ok: false,
        reply: [diz('roux', {
          A1: ['Non ! Il n’y a pas de toit.', 'Não! Não há telhado.'],
          A2: ['Un toit ? Mais non, il n’y a pas de toit ! Seulement le ciel.', 'Um telhado? Que nada, não há telhado! Só o céu.'],
          B1: ['Un toit ? Mais non, il n’y a pas de toit depuis longtemps ! Le nom trompe tout le monde.', 'Um telhado? Que nada, não há telhado há muito tempo! O nome engana todo mundo.'],
        })],
      },
      {
        de: 'Est-ce que vous aimez les Ponts Couverts ?', pt: 'A senhora gosta das Ponts Couverts?', ok: true, info: true,
        reply: [diz('roux', {
          A1: ['Oui ! Le soir, Théo joue près des ponts.', 'Sim! À noite, o Théo toca perto das pontes.'],
          A2: ['Oui ! Le soir, j’écoute l’accordéon de Théo sur le quai.', 'Sim! À noite, ouço o acordeão do Théo no cais.'],
          B1: ['Oh oui ! Le soir, j’écoute l’accordéon de Théo sur le quai : la rivière, les tours et la musique.', 'Ah, sim! À noite, ouço o acordeão do Théo no cais: o rio, as torres e a música.'],
        })],
      },
      { // certa: o idioma decide; ela manda o herói ao Théo
        de: por('Pas de toit ! Avant, il y avait du bois.', 'Il n’y a pas de toit ! Avant, il y avait un toit en bois.', 'Il n’y a plus de toit : avant, les ponts avaient un toit en bois.'),
        pt: por('Sem telhado! Antes, havia madeira.', 'Não há telhado! Antes, havia um telhado de madeira.', 'Não há mais telhado: antes, as pontes tinham um telhado de madeira.'), ok: true,
        producoes: ['Il n’y a pas de toit.', 'Bonjour ! Il n’y a pas de toit.', 'Avant, il y avait un toit en bois.', 'Le toit était en bois.'],
        effect: 'fechar',
        reply: [
          diz('roux', {
            A1: ['Oui ! Théo joue « Danse des Ponts Couverts ».', 'Sim! O Théo toca « Danse des Ponts Couverts ».'],
            A2: ['C’est ça ! Et Théo joue une musique : « Danse des Ponts Couverts ».', 'Isso! E o Théo toca uma música: « Danse des Ponts Couverts ».'],
            B1: ['C’est ça ! Et vous savez, Théo joue une musique qui s’appelle « Danse des Ponts Couverts ».', 'Isso! E sabe, o Théo toca uma música chamada « Danse des Ponts Couverts ».'],
          }),
          diz('roux', {
            A1: ['Il ne sait pas ! Allez sur le quai.', 'Ele não sabe! Vá ao cais.'],
            A2: ['Mais il ne sait pas pour le toit ! Allez lui dire, sur le quai.', 'Mas ele não sabe do telhado! Vá contar a ele, no cais.'],
            B1: ['Mais je parie qu’il ne connaît pas l’histoire du toit ! Allez la lui raconter, sur le quai.', 'Mas aposto que ele não conhece a história do telhado! Vá contar a ele, no cais.'],
          }),
        ],
      },
    ],
  }

  // 3. Théo (trata por tu): o detalhe que o herói viu na placa muda a fala; o herói explica o nome "couverts".
  const theo_ponts: DialogNode = {
    curriculo: ['fr.gram.il-y-a', 'fr.can.opiniao', 'fr.can.descrever'],
    lines: [
      diz('theo', {
        A1: ['Salut ! Madame Roux dit : tu connais les ponts ?', 'Oi! A Madame Roux disse: você conhece as pontes?'],
        A2: ['Salut ! Madame Roux m’a dit : tu connais l’histoire des Ponts Couverts ?', 'Oi! A Madame Roux me disse: você conhece a história das Ponts Couverts?'],
        B1: ['Salut ! Madame Roux est venue me dire que tu connais un secret des Ponts Couverts.', 'Oi! A Madame Roux veio me dizer que você conhece um segredo das Ponts Couverts.'],
      }),
      diz('theo', {
        A1: ['Tu as vu ? Pas de toit, le ciel !', 'Você viu? Sem telhado, o céu!'],
        A2: ['Tu as vu, toi aussi ? Pas de toit, seulement le ciel.', 'Você também viu? Sem telhado, só o céu.'],
        B1: ['Tu as remarqué, toi aussi ? Pas de toit, seulement le ciel sur la rivière.', 'Você também reparou? Sem telhado, só o céu sobre o rio.'],
      }, 'ponts:vu-toit'),
      diz('theo', {
        A1: ['Tu as vu les tours ? Elles sont magnifiques !', 'Você viu as torres? São magníficas!'],
        A2: ['Tu as vu les vieilles tours ? Elles sont magnifiques !', 'Você viu as velhas torres? São magníficas!'],
        B1: ['Tu as vu les vieilles tours ? Je trouve ça magnifique, surtout le soir.', 'Você viu as velhas torres? Acho isso magnífico, sobretudo à noite.'],
      }, ['ponts:vu-tours', '!ponts:vu-toit']),
      diz('theo', {
        A1: ['Mais « couverts », pourquoi ?', 'Mas « cobertas », por quê?'],
        A2: ['Mais je ne comprends pas : pourquoi « couverts » ?', 'Mas não entendo: por que « cobertas »?'],
        B1: ['Mais je joue ma « Danse des Ponts Couverts » sans comprendre : pourquoi « couverts » ?', 'Mas toco a minha « Danse des Ponts Couverts » sem entender: por que « cobertas »?'],
      }),
    ],
    choices: [
      { // errada: Théo reformula
        de: por('Parce qu’il y a un toit.', 'Parce qu’il y a un toit maintenant.', 'Parce que maintenant, ils ont un toit en pierre.'),
        pt: por('Porque há um telhado.', 'Porque há um telhado hoje.', 'Porque hoje elas têm um telhado de pedra.'), ok: false,
        reply: [diz('theo', {
          A1: ['Un toit ? Il n’y a pas de toit !', 'Um telhado? Não há telhado!'],
          A2: ['Un toit maintenant ? Non, il n’y a pas de toit ! Et avant ?', 'Um telhado agora? Não, não há telhado! E antes?'],
          B1: ['Un toit maintenant ? Regarde, il n’y a pas de toit ! Mais avant, qu’est-ce qu’il y avait ?', 'Um telhado agora? Olha, não há telhado! Mas antes, o que havia?'],
        })],
      },
      {
        de: 'Tu joues près des ponts ?', pt: 'Você toca perto das pontes?', ok: true, info: true,
        reply: [diz('theo', {
          A1: ['Oui, le soir, avec mon accordéon.', 'Sim, à noite, com o meu acordeão.'],
          A2: ['Oui, le soir, avec mon accordéon : les tours écoutent !', 'Sim, à noite, com o meu acordeão: as torres escutam!'],
          B1: ['Oui, le soir, avec mon accordéon : sous les tours, la musique sonne très bien.', 'Sim, à noite, com o meu acordeão: sob as torres, a música soa muito bem.'],
        })],
      },
      { // certa: explica o nome com o fato da placa; ganha a partitura
        de: por('Avant, il y avait un toit en bois.', 'Avant, il y avait un toit en bois. C’est super, non ?', 'Il y a plus de deux cents ans, on a enlevé le toit en bois. Le nom est resté !'),
        pt: por('Antes, havia um telhado de madeira.', 'Antes, havia um telhado de madeira. Muito legal, né?', 'Há mais de duzentos anos, tiraram o telhado de madeira. O nome ficou!'), ok: true,
        producoes: ['Avant, il y avait un toit.', 'Le toit était en bois.', 'Il y avait un toit en bois, avant.', 'Avant, un toit en bois. Joue-le à l’accordéon !'],
        set: ['ponts:theo'], effect: 'fechar',
        reward: { xp: 20, friend: 'Théo', item: 'partition-ponts', provenance: partition, stat: { cultura: 1 } }, rewardOnce: 'ponts:theo:xp',
        reply: [diz('theo', {
          A1: ['C’est super ! Voilà ma musique pour ton cahier.', 'Que legal! Aqui está minha música para o seu caderno.'],
          A2: ['C’est super ! Je mets le toit en bois dans ma musique. Voilà, pour toi !', 'Que legal! Ponho o telhado de madeira na minha música. Aqui está, para você!'],
          B1: ['C’est super, j’écris tout de suite une nouvelle musique sur le toit en bois ! Garde la première page dans ton cahier.', 'Que legal, escrevo já uma música nova sobre o telhado de madeira! Guarde a primeira página no seu caderno.'],
        })],
      },
    ],
  }

  return { placa_ponts, roux_ponts, theo_ponts }
}

export const PONTS: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Placa diante das Ponts Couverts, no corredor oeste do cais (chão livre). Abre depois de conhecer o Théo. */
export const SPOT_PONTS: ExploreSpotDef = {
  id: 'plaque-ponts', at: { x: -35, z: 19 }, label: 'Plaque · Ponts Couverts', kind: 'placa', speaker: 'plaque',
  entries: [{ node: 'placa_ponts', if: ['theo:ouviu', '!ponts:placa'] }], doneFlag: 'ponts:placa',
}

/** Entrada do estojo do Théo: depois da Roux, antes do pós-bis (ordem de prioridade do spot). */
export const ENTRADA_THEO_PONTS = { node: 'theo_ponts', if: ['ponts:roux', '!ponts:theo'] }

export const FIO_PONTS: Fio = {
  id: 'ponts', titulo: 'Os telhados das Ponts Couverts', abre: 'ponts:placa',
  etapas: [
    { feito: 'ponts:roux', objetivo: 'Conte à Madame Roux o que a placa das Ponts Couverts diz', onde: 'Boulangerie Roux, na praça da catedral' },
    { feito: 'ponts:theo', objetivo: 'Explique ao Théo por que as pontes se chamam « couverts »', onde: 'estojo do Théo, no cais do Ill' },
  ],
}

/** Quem lembra das pontes depois que o Théo ganha o verso novo (linhas a mais, sem reescrever as antigas). */
export const ECOS_PONTS: Record<Level, { roux: Line; theo: Line; henri: Line }> = {
  A1: {
    roux: { who: 'roux', de: 'Théo joue la musique des ponts sans toit !', pt: 'O Théo toca a música das pontes sem telhado!', if: 'ponts:theo' },
    theo: { who: 'theo', de: 'Mon nouveau couplet : le toit en bois !', pt: 'Meu verso novo: o telhado de madeira!', if: 'ponts:theo' },
    henri: { who: 'henri', de: 'Théo chante ton toit en bois !', pt: 'O Théo canta o seu telhado de madeira!', if: 'ponts:theo' },
  },
  A2: {
    roux: { who: 'roux', de: 'Théo joue sa danse des ponts, avec le toit en bois. Merci à vous !', pt: 'O Théo toca a dança das pontes, com o telhado de madeira. Graças a você!', if: 'ponts:theo' },
    theo: { who: 'theo', de: 'Tu entends ? Mon nouveau couplet parle du toit en bois !', pt: 'Está ouvindo? Meu verso novo fala do telhado de madeira!', if: 'ponts:theo' },
    henri: { who: 'henri', de: 'Théo chante ton histoire du toit en bois. Tu lis bien les plaques !', pt: 'O Théo canta a sua história do telhado de madeira. Você lê bem as placas!', if: 'ponts:theo' },
  },
  B1: {
    roux: { who: 'roux', de: 'Depuis votre visite aux ponts, Théo chante un couplet sur le toit en bois. Tout le quartier le connaît !', pt: 'Desde a sua visita às pontes, o Théo canta um verso sobre o telhado de madeira. O bairro inteiro conhece!', if: 'ponts:theo' },
    theo: { who: 'theo', de: 'Écoute bien le nouveau couplet : le toit en bois des Ponts Couverts, c’est grâce à toi !', pt: 'Escute bem o verso novo: o telhado de madeira das Ponts Couverts é graças a você!', if: 'ponts:theo' },
    henri: { who: 'henri', de: 'Théo m’a chanté ton histoire du toit en bois. Tu lis les plaques comme un bouquiniste !', pt: 'O Théo me cantou a sua história do telhado de madeira. Você lê as placas como um bouquiniste!', if: 'ponts:theo' },
  },
}
