// Missão "A carta do Joris chega ao Henri" (vault roteiro/premissa.md: um mestre indica o colega da próxima cidade).
// Paga a promessa do capítulo 3 de Freiburg: o Joris parte e deixa uma carta "para o Henri, um mestre em
// Estrasburgo" (`pista:strassburg`, que atravessa a viagem). O Henri lê, propõe ensinar o ofício e dá o primeiro
// trabalho: guardar um livro pela leitura do título. Carimbo no Wanderbuch e o primeiro mestre de Estrasburgo.
// Só dados (T-06). As flags do fio usam `pista:henri:*` porque a visita nova só guarda `theo:*` e `pista:*`.
// Régua: "valse", "musique" e "voyageurs" (do Théo e da Roux) voltam aqui como estantes de livros.
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>
const LETTRE = 'pista:henri:lettre'
const tampon = { city: 'strasbourg', npc: 'Henri', story: 'Carimbo do bouquiniste Henri: você trouxe a carta do Joris e fez o primeiro trabalho de aprendiz.' }

function cenas(n: Level): Dialog {
  const fala = (t: Txt, cond?: Line['if']): Line => ({ who: 'henri', de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)
  const querAprender = {
    de: por('Oui, je veux apprendre.', 'Oui, je veux apprendre le métier.', 'Oui, j’aimerais beaucoup apprendre votre métier.'),
    pt: por('Sim, quero aprender.', 'Sim, quero aprender o ofício.', 'Sim, eu gostaria muito de aprender o seu ofício.'),
    ok: true, producoes: ['Je veux apprendre.', 'Oui, avec plaisir.', 'Oui, j’aime les livres.', 'Je veux apprendre le métier.'], next: 'henri_essai',
  }

  // Conversa de todo dia (recomeça a cada visita, como o croissant da Roux).
  const henri_oi: DialogNode = {
    lines: [fala({
      A1: ['Bonjour ! Vous aimez les livres ?', 'Bom dia! Você gosta de livros?'],
      A2: ['Bonjour ! Vous aimez les vieux livres ? Regardez !', 'Bom dia! Gosta de livros antigos? Olhe!'],
      B1: ['Bonjour ! Si vous aimez les vieux livres, vous êtes au bon endroit : regardez tranquillement.', 'Bom dia! Se gosta de livros antigos, está no lugar certo: olhe com calma.'],
    })],
    choices: [
      {
        de: 'Oui, j’ai un tampon.', pt: 'Sim, tenho um carimbo.', ok: true, info: true, if: 'rev:tampon',
        producoes: ['J’ai un tampon.', 'Oui, un tampon.', 'Mon carnet a un tampon.'],
        reply: [{ who: 'henri', de: 'Très bien ! Un carnet aime les tampons.', pt: 'Muito bem! Caderno gosta de carimbo.' }],
      },
      {
        de: 'Je voudrais un croissant.', pt: 'Eu queria um croissant.', ok: false,
        reply: [fala({
          A1: ['Les croissants, c’est chez Madame Roux !', 'Croissant é na Madame Roux!'],
          A2: ['Un croissant ? Ici, des livres ! Les croissants, c’est chez Madame Roux.', 'Um croissant? Aqui, livros! Croissant é na Madame Roux.'],
          B1: ['Un croissant ? Ici, je vends des livres ! Pour les croissants, allez chez Madame Roux, juste là.', 'Um croissant? Aqui eu vendo livros! Para croissant, vá à Madame Roux, logo ali.'],
        })],
      },
      {
        de: 'C’est quoi, cette maison ?', pt: 'O que é essa casa?', ok: true, info: true,
        reply: [fala({
          A1: ['La Maison Kammerzell. Elle est très vieille !', 'A Maison Kammerzell. Ela é muito antiga!'],
          A2: ['C’est la Maison Kammerzell. Elle a plus de cinq cents ans !', 'É a Maison Kammerzell. Tem mais de quinhentos anos!'],
          B1: ['C’est la Maison Kammerzell : elle a plus de cinq cents ans, et moi je vends mes livres devant sa porte.', 'É a Maison Kammerzell: tem mais de quinhentos anos, e eu vendo meus livros na porta dela.'],
        })],
      },
      {
        de: por('Oui, j’aime les livres.', 'Oui, j’aime beaucoup les vieux livres.', 'Oui, j’aime les vieux livres, surtout quand ils ont une histoire.'),
        pt: por('Sim, gosto de livros.', 'Sim, gosto muito de livros antigos.', 'Sim, gosto de livros antigos, principalmente quando têm uma história.'), ok: true,
        producoes: ['J’aime les livres.', 'Oui, beaucoup.', 'J’aime lire.', 'Oui, j’aime les vieux livres.'],
        effect: 'fechar', reward: { xp: 5, friend: 'Henri' }, rewardOnce: 'pista:henri:bonjour',
        reply: [fala({
          A1: ['Alors regardez ! Les livres sont là.', 'Então olhe! Os livros estão ali.'],
          A2: ['Alors regardez bien ! Chaque livre a une histoire.', 'Então olhe bem! Cada livro tem uma história.'],
          B1: ['Alors nous allons bien nous entendre : ici, chaque livre a une histoire, et je les connais toutes.', 'Então vamos nos dar bem: aqui cada livro tem uma história, e eu conheço todas.'],
        })],
      },
    ],
  }

  const henri_lettre: DialogNode = {
    lines: [
      fala({
        A1: ['Bonjour ! Vous cherchez un livre ?', 'Bom dia! Procura um livro?'],
        A2: ['Bonjour ! Vous cherchez un livre, ou vous regardez ?', 'Bom dia! Procura um livro ou está olhando?'],
        B1: ['Bonjour ! Vous cherchez un livre précis, ou vous regardez seulement ?', 'Bom dia! Procura um livro específico ou está só olhando?'],
      }, `!${LETTRE}`),
      fala({
        A1: ['Ah, l’ami de Joris ! On travaille ?', 'Ah, o amigo do Joris! Vamos trabalhar?'],
        A2: ['Ah, c’est l’ami de Joris ! Alors, on travaille maintenant ?', 'Ah, é o amigo do Joris! E então, trabalhamos agora?'],
        B1: ['Ah, c’est l’ami de Joris ! Alors, vous voulez commencer à travailler maintenant ?', 'Ah, é o amigo do Joris! E então, quer começar a trabalhar agora?'],
      }, LETTRE),
    ],
    choices: [
      {
        de: 'Où est la gare ?', pt: 'Onde fica a estação?', ok: false,
        reply: [fala({
          A1: ['La gare ? Par là. Mais restez un peu !', 'A estação? Por ali. Mas fique um pouco!'],
          A2: ['La gare est par là. Mais restez un peu, vous venez d’arriver !', 'A estação é lá. Mas fique um pouco, você acabou de chegar!'],
          B1: ['La gare est par là, derrière vous. Mais restez un peu : vous venez à peine d’arriver !', 'A estação é lá, atrás de você. Mas fique um pouco: você mal acabou de chegar!'],
        })],
      },
      {
        de: 'Vous êtes Henri ?', pt: 'O senhor é o Henri?', ok: true, info: true,
        reply: [fala({
          A1: ['Oui ! Henri, le bouquiniste de la place.', 'Sim! Henri, o livreiro da praça.'],
          A2: ['Oui, c’est moi ! Henri, le bouquiniste de la place.', 'Sim, sou eu! Henri, o livreiro da praça.'],
          B1: ['Oui, c’est moi : Henri, bouquiniste sur cette place depuis trente ans.', 'Sim, sou eu: Henri, livreiro nesta praça há trinta anos.'],
        })],
      },
      {
        de: por('J’ai une lettre de Joris.', 'J’ai une lettre de Joris pour vous.', 'Joris, de Fribourg, m’a donné une lettre pour vous.'),
        pt: por('Tenho uma carta do Joris.', 'Tenho uma carta do Joris para o senhor.', 'O Joris, de Freiburg, me deu uma carta para o senhor.'), ok: true, if: `!${LETTRE}`,
        producoes: ['Une lettre pour vous.', 'C’est une lettre de Joris.', 'Joris a écrit une lettre.', 'J’ai une lettre pour vous.'],
        set: [LETTRE], next: 'henri_lit',
      },
      { ...querAprender, if: LETTRE },
    ],
  }

  const henri_lit: DialogNode = {
    lines: [
      fala({
        A1: ['Joris ! Le charpentier de Fribourg !', 'Joris! O carpinteiro de Freiburg!'],
        A2: ['Une lettre de Joris, le charpentier de Fribourg ! Quelle surprise !', 'Uma carta do Joris, o carpinteiro de Freiburg! Que surpresa!'],
        B1: ['Une lettre de Joris, le jeune charpentier de Fribourg ! Il a réparé ma table l’année dernière.', 'Uma carta do Joris, o jovem carpinteiro de Freiburg! Ele consertou minha mesa no ano passado.'],
      }),
      fala({
        A1: ['Il écrit : « Mon ami aime apprendre. »', 'Ele escreve: « Meu amigo gosta de aprender. »'],
        A2: ['Il écrit : « Mon ami voyage et il aime apprendre. »', 'Ele escreve: « Meu amigo viaja e gosta de aprender. »'],
        B1: ['Il écrit : « Mon ami voyage pour apprendre, comme moi. Montre ton métier à mon ami. »', 'Ele escreve: « Meu amigo viaja para aprender, como eu. Mostre o seu ofício ao meu amigo. »'],
      }),
      fala({
        A1: ['Vous voulez apprendre mon métier ?', 'Quer aprender o meu ofício?'],
        A2: ['Alors, vous voulez apprendre mon métier de bouquiniste ?', 'E então, quer aprender meu ofício de livreiro?'],
        B1: ['Alors dites : ça vous intéresse, d’apprendre mon métier de bouquiniste ?', 'Então diga: interessa a você aprender meu ofício de livreiro?'],
      }),
    ],
    choices: [
      {
        de: 'Je suis charpentier.', pt: 'Eu sou carpinteiro.', ok: false,
        reply: [fala({
          A1: ['Vous ? Non ! Le charpentier, c’est Joris.', 'Você? Não! O carpinteiro é o Joris.'],
          A2: ['Vous ? Mais non ! Le charpentier, c’est Joris. Et vous ?', 'Você? Que nada! O carpinteiro é o Joris. E você?'],
          B1: ['Vous ? Mais non, le charpentier, c’est Joris ! Vous, vous êtes le voyageur de la lettre.', 'Você? Que nada, o carpinteiro é o Joris! Você é o viajante da carta.'],
        })],
      },
      querAprender,
      {
        de: 'Pas maintenant, merci.', pt: 'Agora não, obrigado.', ok: true,
        reply: [fala({
          A1: ['D’accord. Revenez quand vous voulez !', 'Tudo bem. Volte quando quiser!'],
          A2: ['D’accord. La lettre reste ici : revenez quand vous voulez !', 'Tudo bem. A carta fica aqui: volte quando quiser!'],
          B1: ['D’accord, rien ne presse. Je garde la lettre de Joris : revenez quand vous voulez !', 'Tudo bem, não há pressa. Guardo a carta do Joris: volte quando quiser!'],
        })],
      },
    ],
  }

  const henri_essai: DialogNode = {
    lines: [
      fala({
        A1: ['Premier travail : regardez ce livre.', 'Primeiro trabalho: olhe este livro.'],
        A2: ['Voilà votre premier travail : regardez bien ce livre.', 'Aqui está seu primeiro trabalho: olhe bem este livro.'],
        B1: ['Voilà votre premier travail : un bouquiniste lit le titre avant de ranger un livre.', 'Aqui está seu primeiro trabalho: um livreiro lê o título antes de guardar um livro.'],
      }),
      fala({
        A1: ['Madame Roux adore les valses de Théo !', 'A Madame Roux adora as valsas do Théo!'],
        A2: ['Vous savez, Madame Roux adore les valses de Théo !', 'Sabe, a Madame Roux adora as valsas do Théo!'],
        B1: ['Ce livre me fait penser à Madame Roux : elle adore les valses de Théo !', 'Este livro me lembra a Madame Roux: ela adora as valsas do Théo!'],
      }, 'theo:roux:recu'),
      fala({
        A1: ['Le titre : « Valses d’Alsace ». Il va où ?', 'O título: « Valses d’Alsace ». Onde ele fica?'],
        A2: ['Le titre, c’est « Valses d’Alsace ». Il va avec quels livres ?', 'O título é « Valses d’Alsace ». Vai com quais livros?'],
        B1: ['Le titre, c’est « Valses d’Alsace ». D’après vous, je le mets avec quels livres ?', 'O título é « Valses d’Alsace ». Para você, guardo com quais livros?'],
      }),
    ],
    choices: [
      {
        de: por('Avec les voyages.', 'Avec les livres de voyages.', 'Je le mettrais avec les livres de voyages.'),
        pt: por('Com as viagens.', 'Com os livros de viagens.', 'Eu poria com os livros de viagens.'), ok: false,
        reply: [fala({
          A1: ['Les voyages ? Non. Lisez : « Valses ».', 'As viagens? Não. Leia: « Valses ».'],
          A2: ['Les voyages ? Non. Lisez encore le titre : « Valses ».', 'As viagens? Não. Leia de novo o título: « Valses ».'],
          B1: ['Les voyages ? L’Alsace vous trompe ! Lisez encore le premier mot du titre : « Valses ».', 'As viagens? A Alsácia te enganou! Leia de novo a primeira palavra do título: « Valses ».'],
        })],
      },
      {
        de: 'C’est un vieux livre ?', pt: 'É um livro antigo?', ok: true, info: true,
        reply: [fala({
          A1: ['Oui ! Il a cent ans.', 'Sim! Tem cem anos.'],
          A2: ['Oui ! Il a cent ans, et il est encore beau.', 'Sim! Tem cem anos, e ainda está bonito.'],
          B1: ['Oui, il a cent ans : un musicien de Strasbourg y a écrit toutes les valses du quai.', 'Sim, tem cem anos: um músico de Estrasburgo escreveu nele todas as valsas do cais.'],
        })],
      },
      {
        de: por('Avec la musique.', 'Avec les livres de musique.', 'Je le mettrais avec les livres de musique.'),
        pt: por('Com a música.', 'Com os livros de música.', 'Eu poria com os livros de música.'), ok: true,
        producoes: ['Avec les livres de musique.', 'C’est un livre de musique.', 'Avec la musique.', 'C’est de la musique.'],
        effect: 'fechar', reward: { xp: 20, friend: 'Henri', item: 'wanderbuch-tampon-henri', provenance: tampon }, rewardOnce: 'pista:henri:tampon',
        reply: [fala({
          A1: ['Très bien ! Voilà un tampon pour votre carnet.', 'Muito bem! Aqui está um carimbo para o seu caderno.'],
          A2: ['Bravo ! Voilà mon tampon pour votre carnet. Revenez demain !', 'Bravo! Aqui está meu carimbo para o seu caderno. Volte amanhã!'],
          B1: ['Bravo, vous lisez comme un bouquiniste ! Voilà mon tampon dans votre carnet, et revenez demain.', 'Bravo, você lê como um livreiro! Meu carimbo no seu caderno, e volte amanhã.'],
        })],
      },
    ],
  }

  return { henri_oi, henri_lettre, henri_lit, henri_essai }
}

export const HENRI: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** A cidade comenta o novo aprendiz: linhas a mais na Roux (balcão) e no Théo (estojo). */
const ESPERA = ['pista:henri:lettre', '!pista:henri:apprenti']
export const ECOS_HENRI: Record<Level, { roux: Line; theo: Line[] }> = {
  A1: {
    roux: { who: 'roux', de: 'Vous travaillez chez Henri ? Très bien !', pt: 'Você trabalha com o Henri? Muito bem!', if: 'pista:henri:apprenti' },
    theo: [{ who: 'theo', de: 'Tu travailles chez Henri ? Il a mes valses !', pt: 'Você trabalha com o Henri? Ele tem minhas valsas!', if: 'pista:henri:apprenti' }, { who: 'theo', de: 'Henri a ta lettre ! Va le voir.', pt: 'O Henri está com a sua carta! Vá vê-lo.', if: ESPERA }],
  },
  A2: {
    roux: { who: 'roux', de: 'Henri m’a dit : vous travaillez chez lui. Bravo !', pt: 'O Henri me disse: você trabalha com ele. Bravo!', if: 'pista:henri:apprenti' },
    theo: [{ who: 'theo', de: 'Tu travailles chez Henri ? Il a un livre avec mes valses !', pt: 'Você trabalha com o Henri? Ele tem um livro com as minhas valsas!', if: 'pista:henri:apprenti' }, { who: 'theo', de: 'Henri garde la lettre de ton ami. Va le voir !', pt: 'O Henri guarda a carta do seu amigo. Vá vê-lo!', if: ESPERA }],
  },
  B1: {
    roux: { who: 'roux', de: 'Henri m’a dit que vous apprenez le métier chez lui. Bravo, il ne prend pas tout le monde !', pt: 'O Henri me disse que você aprende o ofício com ele. Bravo, ele não aceita qualquer um!', if: 'pista:henri:apprenti' },
    theo: [{ who: 'theo', de: 'Alors tu travailles chez Henri ? Demande-lui le vieux livre de valses : je les joue toutes !', pt: 'Então você trabalha com o Henri? Peça a ele o velho livro de valsas: eu toco todas!', if: 'pista:henri:apprenti' }, { who: 'theo', de: 'Henri m’a parlé de la lettre de ton ami : il t’attend pour commencer le travail.', pt: 'O Henri me falou da carta do seu amigo: ele te espera para começar o trabalho.', if: ESPERA }],
  },
}

/** Fios de Estrasburgo no caderno de viagem: cada um aparece quando o jogador o descobre. */
export const FIOS_STRASBOURG: Fio[] = [
  {
    id: 'dedicace', titulo: 'A dedicatória do Théo', abre: 'theo:dedicatoria:roux',
    etapas: [
      { feito: 'theo:roux:recu', objetivo: 'Leve o cartão do Théo à Madame Roux', onde: 'Boulangerie Roux, lado sul da praça' },
      { feito: 'theo:roux:conte', objetivo: 'Passe no estojo do Théo: a Madame Roux respondeu', onde: 'cais do Ill, atrás da padaria' },
      { feito: 'theo:roux:apres', objetivo: 'Conte à Madame Roux como o Théo reagiu', onde: 'Boulangerie Roux, lado sul da praça' },
    ],
  },
  {
    id: 'lettre', titulo: 'A carta do Joris', abre: 'pista:strassburg',
    etapas: [
      { feito: 'pista:henri:lettre', objetivo: 'Entregue a carta do Joris ao Henri, o bouquiniste', onde: 'diante da Maison Kammerzell, a sudoeste da praça' },
      { feito: 'pista:henri:apprenti', objetivo: 'Faça o primeiro trabalho que o Henri pedir', onde: 'diante da Maison Kammerzell, a sudoeste da praça' },
    ],
  },
]

/**
 * Palavras que voltam (skill jogo-vocabulario, flags `rev:`): quem viu a palavra noutro dia e ainda não a lembrou
 * sozinho a ouve de novo em outra boca. Frases curtas que cabem nos três níveis.
 */
export const VOLTAM: { roux: Line[]; theo: Line[]; henri: Line[] } = {
  roux: [
    { who: 'roux', de: 'Le pain, c’est mon métier !', pt: 'O pão é o meu ofício!', if: 'rev:métier' },
    { who: 'roux', de: 'Henri est bouquiniste : il vend des vieux livres.', pt: 'O Henri é bouquiniste: vende livros antigos.', if: 'rev:bouquiniste' },
  ],
  theo: [
    { who: 'theo', de: 'Montre ton carnet ! Il y a ma dédicace ?', pt: 'Mostre o seu caderno! Tem a minha dedicatória?', if: 'rev:carnet' },
  ],
  henri: [
    { who: 'henri', de: 'J’ai encore la lettre de Joris !', pt: 'Ainda tenho a carta do Joris!', if: ['rev:lettre', LETTRE] },
    { who: 'henri', de: 'Votre carnet a déjà un tampon ?', pt: 'O seu caderno já tem um carimbo?', if: 'rev:tampon' },
  ],
}
