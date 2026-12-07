// Missão "O primeiro trabalho do Henri" (vault roteiro/premissa.md: ofício por aprendiz de mestre).
// Continua o capítulo 5 (strasbourg-henri.ts): depois da carta do Joris e do recado, o Henri propõe ensinar o
// ofício de bouquiniste. O primeiro trabalho é guardar um livro lendo o título; "Alsace" engana quem não lê.
// Ele escreve uma dedicatória no caderno, e a Roux e o Théo passam a comentar o aprendiz.
// Só dados (T-06). O Henri trata o herói por "tu", como no capítulo 5; o herói responde com "vous".
// Régua: "valse", "musique" e "voyages" (do Théo e da Roux) voltam aqui como estantes de livros.
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>
const dedicace = { city: 'strasbourg', npc: 'Henri', story: 'Dedicatória do Henri no caderno: o primeiro trabalho de aprendiz de bouquiniste, feito lendo o título.' }

function cenas(n: Level): Dialog {
  const fala = (t: Txt, cond?: Line['if']): Line => ({ who: 'henri', de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const henri_metier: DialogNode = {
    curriculo: ['fr.can.procurar-trabalho', 'fr.can.falar-do-trabalho'],
    lines: [
      fala({
        A1: ['Joris écrit : « Mon ami aime apprendre. »', 'O Joris escreve: « Meu amigo gosta de aprender. »'],
        A2: ['Dans sa lettre, Joris écrit : « Mon ami aime apprendre. »', 'Na carta, o Joris escreve: « Meu amigo gosta de aprender. »'],
        B1: ['Dans sa lettre, Joris écrit : « Mon ami voyage pour apprendre, comme moi. Montre ton métier à mon ami. »', 'Na carta, o Joris escreve: « Meu amigo viaja para aprender, como eu. Mostre o seu ofício ao meu amigo. »'],
      }),
      fala({
        A1: ['Tu veux apprendre mon métier ?', 'Quer aprender o meu ofício?'],
        A2: ['Alors, tu veux apprendre mon métier de bouquiniste ?', 'E então, quer aprender meu ofício de bouquiniste?'],
        B1: ['Alors dis : ça t’intéresse, d’apprendre mon métier de bouquiniste ?', 'Então diga: interessa a você aprender meu ofício de bouquiniste?'],
      }),
    ],
    choices: [
      {
        de: 'Je suis charpentier.', pt: 'Eu sou carpinteiro.', ok: false,
        reply: [fala({
          A1: ['Toi ? Non ! Le charpentier, c’est Joris.', 'Você? Não! O carpinteiro é o Joris.'],
          A2: ['Toi ? Mais non ! Le charpentier, c’est Joris. Et toi ?', 'Você? Que nada! O carpinteiro é o Joris. E você?'],
          B1: ['Toi ? Mais non, le charpentier, c’est Joris ! Toi, tu es le voyageur de la lettre.', 'Você? Que nada, o carpinteiro é o Joris! Você é o viajante da carta.'],
        })],
      },
      {
        de: por('Oui, je veux apprendre.', 'Oui, je veux apprendre le métier.', 'Oui, j’aimerais beaucoup apprendre votre métier.'),
        pt: por('Sim, quero aprender.', 'Sim, quero aprender o ofício.', 'Sim, eu gostaria muito de aprender o seu ofício.'),
        ok: true, producoes: ['Je veux apprendre.', 'Oui, avec plaisir.', 'Oui, j’aime les livres.', 'Je veux apprendre le métier.'], next: 'henri_essai',
      },
      {
        de: 'Pas maintenant, merci.', pt: 'Agora não, obrigado.', ok: true,
        reply: [fala({
          A1: ['D’accord. Reviens quand tu veux !', 'Tudo bem. Volte quando quiser!'],
          A2: ['D’accord, rien ne presse. Reviens quand tu veux !', 'Tudo bem, não há pressa. Volte quando quiser!'],
          B1: ['D’accord, rien ne presse : les livres attendent depuis cent ans. Reviens quand tu veux !', 'Tudo bem, não há pressa: os livros esperam há cem anos. Volte quando quiser!'],
        })],
      },
    ],
  }

  const henri_essai: DialogNode = {
    curriculo: ['fr.can.classificar-livro'],
    lines: [
      fala({
        A1: ['Premier travail : regarde ce livre.', 'Primeiro trabalho: olhe este livro.'],
        A2: ['Voilà ton premier travail : regarde bien ce livre.', 'Aqui está seu primeiro trabalho: olhe bem este livro.'],
        B1: ['Voilà ton premier travail : un bouquiniste lit le titre avant de poser un livre.', 'Aqui está seu primeiro trabalho: um bouquiniste lê o título antes de guardar um livro.'],
      }),
      fala({
        A1: ['Madame Roux adore les valses de Théo !', 'A Madame Roux adora as valsas do Théo!'],
        A2: ['Tu sais, Madame Roux adore les valses de Théo !', 'Sabe, a Madame Roux adora as valsas do Théo!'],
        B1: ['Ce livre me fait penser à Madame Roux : elle adore les valses de Théo !', 'Este livro me lembra a Madame Roux: ela adora as valsas do Théo!'],
      }, 'theo:roux:recu'),
      fala({
        A1: ['Le titre : « Valses d’Alsace ». Il va où ?', 'O título: « Valses d’Alsace ». Onde ele fica?'],
        A2: ['Le titre, c’est « Valses d’Alsace ». Il va avec quels livres ?', 'O título é « Valses d’Alsace ». Vai com quais livros?'],
        B1: ['Le titre, c’est « Valses d’Alsace ». D’après toi, je le mets avec quels livres ?', 'O título é « Valses d’Alsace ». Para você, guardo com quais livros?'],
      }),
    ],
    choices: [
      {
        de: por('Avec les voyages.', 'Avec les livres de voyages.', 'Je le mettrais avec les livres de voyages.'),
        pt: por('Com as viagens.', 'Com os livros de viagens.', 'Eu poria com os livros de viagens.'), ok: false,
        reply: [fala({
          A1: ['Les voyages ? Non. Lis : « Valses ».', 'As viagens? Não. Leia: « Valses ».'],
          A2: ['Les voyages ? Non. Lis encore le titre : « Valses ».', 'As viagens? Não. Leia de novo o título: « Valses ».'],
          B1: ['Les voyages ? L’Alsace te trompe ! Lis encore le premier mot du titre : « Valses ».', 'As viagens? A Alsácia te enganou! Leia de novo a primeira palavra do título: « Valses ».'],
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
        effect: 'fechar', reward: { xp: 20, friend: 'Henri', item: 'wanderbuch-dedicace-henri', provenance: dedicace }, rewardOnce: 'henri:apprenti:xp',
        reply: [fala({
          A1: ['Très bien ! Une dédicace dans ton cahier.', 'Muito bem! Uma dedicatória no seu caderno.'],
          A2: ['Très bien ! J’écris une dédicace dans ton cahier. Reviens demain !', 'Muito bem! Escrevo uma dedicatória no seu caderno. Volte amanhã!'],
          B1: ['Très bien, tu lis comme un bouquiniste ! J’écris une dédicace dans ton cahier, et reviens demain.', 'Muito bem, você lê como um bouquiniste! Escrevo uma dedicatória no seu caderno, e volte amanhã.'],
        })],
      },
    ],
  }

  return { henri_metier, henri_essai }
}

export const APRENDIZ: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** A praça comenta o novo aprendiz: linhas a mais na Roux (balcão) e no Théo (estojo). */
export const ECOS_APRENDIZ: Record<Level, { roux: Line; theo: Line }> = {
  A1: {
    roux: { who: 'roux', de: 'Vous travaillez chez Henri ? Très bien !', pt: 'Você trabalha com o Henri? Muito bem!', if: 'henri:apprenti' },
    theo: { who: 'theo', de: 'Tu travailles chez Henri ? Il a mes valses !', pt: 'Você trabalha com o Henri? Ele tem minhas valsas!', if: 'henri:apprenti' },
  },
  A2: {
    roux: { who: 'roux', de: 'Henri m’a dit : vous travaillez chez lui. Très bien !', pt: 'O Henri me disse: você trabalha com ele. Muito bem!', if: 'henri:apprenti' },
    theo: { who: 'theo', de: 'Tu travailles chez Henri ? Il a un livre avec mes valses !', pt: 'Você trabalha com o Henri? Ele tem um livro com as minhas valsas!', if: 'henri:apprenti' },
  },
  B1: {
    roux: { who: 'roux', de: 'Henri m’a dit que vous apprenez le métier chez lui. Bravo, il ne prend pas tout le monde !', pt: 'O Henri me disse que você aprende o ofício com ele. Bravo, ele não aceita qualquer um!', if: 'henri:apprenti' },
    theo: { who: 'theo', de: 'Alors tu travailles chez Henri ? Demande-lui le vieux livre de valses : je les joue toutes !', pt: 'Então você trabalha com o Henri? Peça a ele o velho livro de valsas: eu toco todas!', if: 'henri:apprenti' },
  },
}

/**
 * Palavras que voltam (skill jogo-vocabulario, flags `rev:`): quem viu a palavra noutro dia e ainda não a lembrou
 * sozinho a ouve de novo em outra boca. Frases curtas que cabem nos três níveis.
 */
export const VOLTAM: { roux: Line[]; theo: Line[] } = {
  roux: [
    { who: 'roux', de: 'Le pain, c’est mon métier !', pt: 'O pão é o meu ofício!', if: 'rev:métier' },
    { who: 'roux', de: 'Henri est bouquiniste : il vend des vieux livres.', pt: 'O Henri é bouquiniste: vende livros antigos.', if: 'rev:bouquiniste' },
  ],
  theo: [
    // não é `rev:`: o Théo soube da carta (capítulo 5) antes de o herói virar aprendiz
    { who: 'theo', de: 'Henri a une lettre de Fribourg ! Il parle de toi.', pt: 'O Henri tem uma carta de Freiburg! Ele fala de você.', if: ['henri:lettre', '!henri:apprenti'] },
    { who: 'theo', de: 'Tu as un tampon dans ton cahier ? Montre !', pt: 'Tem um carimbo no seu caderno? Mostra!', if: 'rev:tampon' },
    { who: 'theo', de: 'J’ai encore le mot de Madame Roux !', pt: 'Ainda tenho o bilhete da Madame Roux!', if: ['rev:mot', 'theo:roux:mot-lu'] },
  ],
}

/** Fios de Estrasburgo no caderno de viagem que nascem aqui (o da carta do Joris está em strasbourg.ts). */
export const FIOS_APRENDIZ: Fio[] = [
  {
    id: 'dedicace', titulo: 'A dedicatória do Théo', abre: 'theo:dedicatoria:roux',
    etapas: [
      { feito: 'theo:roux:recu', objetivo: 'Leve o cartão do Théo à Madame Roux', onde: 'Boulangerie Roux, na praça da catedral' },
      { feito: 'theo:roux:conte', objetivo: 'Passe no estojo do Théo: a Madame Roux respondeu', onde: 'cais do Ill, atrás da padaria' },
      { feito: 'theo:roux:apres', objetivo: 'Conte à Madame Roux como o Théo reagiu', onde: 'Boulangerie Roux, na praça da catedral' },
    ],
  },
  {
    id: 'metier', titulo: 'Aprendiz do Henri', abre: 'henri:c2',
    etapas: [
      { feito: 'henri:apprenti', objetivo: 'O Henri quer propor uma coisa: volte à banca dele', onde: 'banca do Henri, junto ao balcão das encomendas' },
    ],
  },
]
