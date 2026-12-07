// Capítulos do Joris em Strasbourg depois do primeiro encontro no telhado (`joris:str-c1`, strasbourg-henri.ts).
// O Joris só aparece aos sábados (`dia:sab`): o 1º capítulo continua a conversa no mesmo sábado (condição de
// progresso), o do aprendiz depende do Henri (`henri:apprenti`) e a partida para Colmar espera outro sábado.
// Só dados (T-06), mesmos nós em A1/A2/B1. Joris e o herói se tratam por "tu" (os dois aprendem francês).
// Palavras-alvo novas (frente Joris): le bois, l’outil, l’équipe, la route.
// Reuso: le toit, le charpentier, le métier, apprendre, la cathédrale, le cahier, le tampon, le bouquiniste, la lettre.
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>

const p = (n: Level, a1: string, a2: string, b1: string) => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

function cenas(n: Level): Dialog {
  const fala = (t: Txt, cond?: Line['if']): Line => ({ who: 'joris', de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })

  // Capítulo 1: o telhado, a madeira, as ferramentas e a equipe.
  const joris_bois: DialogNode = {
    curriculo: ['fr.gram.il-y-a'],
    lines: [
      fala({
        A1: ['Viens voir le toit de près !', 'Venha ver o telhado de perto!'],
        A2: ['Viens voir le toit de près, mais fais attention !', 'Venha ver o telhado de perto, mas tome cuidado!'],
        B1: ['Viens voir le toit de près, mais fais attention où tu mets les pieds !', 'Venha ver o telhado de perto, mas cuidado onde pisa!'],
      }),
      fala({
        A1: ['Ce toit a trois cents ans.', 'Este telhado tem trezentos anos.'],
        A2: ['Ce toit a presque trois cents ans, et il tient encore.', 'Este telhado tem quase trezentos anos, e ainda aguenta.'],
        B1: ['Ce toit a presque trois cents ans : les hommes de l’époque savaient vraiment travailler.', 'Este telhado tem quase trezentos anos: os carpinteiros da época sabiam mesmo trabalhar.'],
      }),
      fala({
        A1: ['Tout est en bois, ici, en haut.', 'Aqui em cima é tudo de madeira.'],
        A2: ['En haut, tout est en bois ; en bas, c’est la pierre.', 'Em cima, tudo é de madeira; embaixo, é a pedra.'],
        B1: ['En haut, tout est en bois, comme à Fribourg ; en bas, la pierre rouge, comme la cathédrale.', 'Em cima, tudo é de madeira, como em Freiburg; embaixo, a pedra vermelha, como a catedral.'],
      }),
      fala({
        A1: ['Mon outil préféré ? Ma main !', 'Minha ferramenta preferida? Minha mão!'],
        A2: ['Mon outil préféré ? La main : elle sent si le bois est bon.', 'Minha ferramenta preferida? A mão: ela sente se a madeira é boa.'],
        B1: ['Mon outil préféré ? Pas un outil de fer, mais la main : elle sent tout de suite si le bois est encore bon.', 'Minha ferramenta preferida? Não é o serrote, é a mão: ela sente na hora se a madeira ainda está boa.'],
      }),
      fala({
        A1: ['Avec mon équipe, on change le bois.', 'Com a minha equipe, a gente troca a madeira.'],
        A2: ['Avec mon équipe, on change seulement le bois qui est mort.', 'Com a minha equipe, a gente troca só a madeira que está morta.'],
        B1: ['Avec mon équipe, on change seulement le bois mort : le reste doit vivre encore cent ans.', 'Com a minha equipe, a gente troca só a madeira morta: o resto tem que durar mais cem anos.'],
      }),
      fala({
        A1: ['Chaque année, je vis dans une ville différente.', 'Todo ano, moro numa cidade diferente.'],
        A2: ['Chaque année, je vis dans une ville différente : c’est la règle.', 'Todo ano, moro numa cidade diferente: é a regra.'],
        B1: ['Chaque année, je vis dans une ville différente : c’est la règle du voyage.', 'Todo ano, moro numa cidade diferente: é a regra da viagem.'],
      }),
      fala({
        A1: ['Question : le toit est en quoi ?', 'Pergunta: o telhado é de quê?'],
        A2: ['Alors, une question pour toi : ce toit est en quoi ?', 'Então, uma pergunta para você: este telhado é de quê?'],
        B1: ['Alors, petite question de charpentier : en haut, ce toit est fait en quoi ?', 'Então, perguntinha de carpinteiro: lá em cima, este telhado é feito de quê?'],
      }),
    ],
    choices: [
      {
        de: p(n, 'En pierre ?', 'Il est en pierre ?', 'Il est fait en pierre, non ?'),
        pt: p(n, 'De pedra?', 'É de pedra?', 'É feito de pedra, não?'),
        ok: false,
        reply: [fala({
          A1: ['Non ! La pierre est en bas. Lève la tête !', 'Não! A pedra fica embaixo. Levante a cabeça!'],
          A2: ['Non ! La pierre, c’est en bas. Regarde en haut !', 'Não! A pedra é embaixo. Olhe para cima!'],
          B1: ['Non ! La pierre, c’est pour le bas de la maison. Lève la tête et regarde en haut !', 'Não! A pedra é para a parte de baixo da casa. Levante a cabeça e olhe para cima!'],
        })],
      },
      {
        de: p(n, 'Ton équipe, c’est combien de personnes ?', 'Il y a combien de personnes dans ton équipe ?', 'Combien de personnes travaillent dans ton équipe ?'),
        pt: p(n, 'Quantas pessoas tem a sua equipe?', 'Quantas pessoas há na sua equipe?', 'Quantas pessoas trabalham na sua equipe?'),
        ok: true,
        info: true,
        reply: [fala({
          A1: ['Trois personnes, et moi. Chacun a son outil.', 'Três pessoas, e eu. Cada um tem sua ferramenta.'],
          A2: ['Trois personnes, et moi. Chacun a son outil et sa place.', 'Três pessoas, e eu. Cada um tem sua ferramenta e seu lugar.'],
          B1: ['Trois personnes, et moi : un vieux maître, deux jeunes, chacun avec son outil et sa place.', 'Três pessoas, e eu: um mestre velho, dois jovens, cada um com sua ferramenta e seu lugar.'],
        })],
      },
      {
        de: p(n, 'En bois !', 'Il est en bois !', 'En haut, il est fait en bois !'),
        pt: p(n, 'De madeira!', 'É de madeira!', 'Em cima, é feito de madeira!'),
        ok: true,
        producoes: ['Le toit est en bois.', 'En bois !', 'C’est du bois.', 'Il est en bois.', 'Ton équipe travaille le bois du toit.'],
        effect: 'fechar',
        reward: { xp: 10, friend: 'Joris' },
        reply: [fala({
          A1: ['Oui, en bois ! Tu as l’œil !', 'Sim, de madeira! Você tem bom olho!'],
          A2: ['Oui, en bois ! Tu ferais un bon charpentier, toi aussi.', 'Sim, de madeira! Você daria um bom carpinteiro também.'],
          B1: ['Oui, en bois ! Avec cet œil, tu ferais un bon charpentier. Mais ton métier, c’est la route.', 'Sim, de madeira! Com esse olho, você daria um bom carpinteiro. Mas o seu ofício é a estrada.'],
        })],
      },
    ],
  }

  // Capítulo 2: o Joris soube que o herói virou aprendiz do Henri.
  const joris_apprenti: DialogNode = {
    curriculo: ['fr.can.falar-do-trabalho', 'fr.can.posse', 'fr.can.perguntar'],
    lines: [
      fala({
        A1: ['Henri m’a dit : tu es son élève !', 'O Henri me contou: você é aluno dele!'],
        A2: ['Henri m’a raconté : tu apprends son métier de bouquiniste !', 'O Henri me contou: você está aprendendo o ofício de bouquiniste!'],
        B1: ['Henri m’a raconté que tu apprends son métier de bouquiniste : il ne prend presque personne !', 'O Henri me contou que você aprende o ofício de bouquiniste: ele quase não aceita ninguém!'],
      }),
      fala({
        A1: ['Toi les livres, moi le bois.', 'Você os livros, eu a madeira.'],
        A2: ['Toi les livres, moi le bois : on apprend tous les deux sur la route.', 'Você os livros, eu a madeira: os dois aprendemos na estrada.'],
        B1: ['Toi les livres, moi le bois : deux métiers différents, mais la même route.', 'Você os livros, eu a madeira: dois ofícios diferentes, mas a mesma estrada.'],
      }),
      fala({
        A1: ['Un jeune homme apprend mieux sur la route.', 'Um rapaz aprende melhor na estrada.'],
        A2: ['Mon maître disait : un jeune homme apprend mieux sur la route.', 'Meu mestre dizia: um rapaz aprende melhor na estrada.'],
        B1: ['Mon vieux maître disait : un jeune apprend mieux sur la route que dans une école.', 'Meu velho mestre dizia: um jovem aprende melhor na estrada do que numa escola.'],
      }),
      fala({
        A1: ['Tu apprends quoi chez Henri ?', 'O que você aprende com o Henri?'],
        A2: ['Alors, tu apprends quoi chez Henri ?', 'Então, me diga: o que você aprende com o Henri?'],
        B1: ['Alors, qu’est-ce que tu apprends chez Henri, au juste ?', 'Então, me conte: o que exatamente você aprende com o Henri?'],
      }),
    ],
    choices: [
      {
        de: p(n, 'Je fais des toits.', 'J’apprends à faire des toits.', 'J’apprends à faire des toits, comme toi.'),
        pt: p(n, 'Faço telhados.', 'Aprendo a fazer telhados.', 'Aprendo a fazer telhados, como você.'),
        ok: false,
        reply: [fala({
          A1: ['Des toits ? Non ! Ça, c’est mon métier !', 'Telhados? Não! Esse é o meu ofício!'],
          A2: ['Des toits ? Non, ça, c’est mon métier ! Chez Henri, c’est autre chose.', 'Telhados? Não, esse é o meu ofício! No Henri é outra coisa.'],
          B1: ['Des toits ? Mais non, ça, c’est mon métier ! Chez Henri, on ne monte pas, on lit.', 'Telhados? Que nada, esse é o meu ofício! No Henri não se sobe, se lê.'],
        })],
      },
      {
        de: p(n, 'J’apprends à lire les titres.', 'J’apprends à lire les titres et à aider les clients.', 'J’apprends à lire chaque titre et à conseiller les clients.'),
        pt: p(n, 'Aprendo a ler os títulos.', 'Aprendo a ler os títulos e ajudar os fregueses.', 'Aprendo a ler cada título e aconselhar os fregueses.'),
        ok: true,
        producoes: ['J’apprends le métier de bouquiniste.', 'Je travaille avec les livres.', 'J’aide Henri avec les livres.', 'J’apprends à lire les titres.'],
        set: ['joris:apprenti-vu'],
        effect: 'fechar',
        reward: { xp: 10, friend: 'Joris' },
        reply: [fala({
          A1: ['Très bien ! Montre ton cahier à Henri.', 'Muito bem! Mostre seu caderno ao Henri.'],
          A2: ['Bravo ! Demande un tampon à Henri pour ton cahier.', 'Muito bem! Peça um carimbo ao Henri para o seu caderno.'],
          B1: ['Bravo ! Demande à Henri un deuxième tampon pour ton cahier : il le mérite, et toi aussi.', 'Muito bem! Peça ao Henri um segundo carimbo para o seu caderno: ele merece, e você também.'],
        })],
      },
    ],
  }

  // Capítulo 3 (outro sábado): casas e gente de Strasbourg vs. Freiburg, e a partida para Colmar.
  const joris_route: DialogNode = {
    curriculo: ['fr.can.cumprimentar'],
    lines: [
      fala({
        A1: ['Le travail est fini. Le toit est beau !', 'O trabalho acabou. O telhado está bonito!'],
        A2: ['Le travail est fini : le toit est prêt pour cent ans.', 'O trabalho acabou: o telhado está pronto para cem anos.'],
        B1: ['Le travail est fini : mon équipe et moi, on a rendu au toit sa vie d’avant.', 'O trabalho acabou: minha equipe e eu devolvemos ao telhado a vida de antes.'],
      }),
      fala({
        A1: ['Ici, les maisons sont surtout en bois, et différentes.', 'Aqui, as casas são sobretudo de madeira, e diferentes.'],
        A2: ['Ici, les maisons ont plus de bois qu’à Fribourg, et plus de couleurs.', 'Aqui, as casas têm mais madeira do que em Freiburg, e mais cores.'],
        B1: ['Ici, les maisons ont plus de bois et de couleurs qu’à Fribourg, mais les gens ont le même cœur.', 'Aqui, as casas têm mais madeira e cores do que em Freiburg, mas as pessoas têm o mesmo coração.'],
      }),
      fala({
        A1: ['Lundi, je prends la route avec mes outils.', 'Na segunda, pego a estrada para Colmar.'],
        A2: ['Lundi, je prends la route de Colmar avec mes outils.', 'Na segunda, pego a estrada para Colmar com minhas ferramentas.'],
        B1: ['Lundi, je prends la route de Colmar avec mes outils : à Colmar, un maître m’attend.', 'Na segunda, pego a estrada para Colmar com minhas ferramentas: lá, um mestre me espera.'],
      }),
      fala({
        A1: ['Encore deux ans de route. Je compte les mois !', 'Mais dois anos de estrada. Conto os meses!'],
        A2: ['Encore deux ans de route : je compte les mois, mais j’aime ça.', 'Mais dois anos de estrada: conto os meses, mas gosto disso.'],
        B1: ['Encore deux ans de route avant de rentrer : je compte les mois, mais chaque ville me donne quelque chose.', 'Mais dois anos de estrada antes de voltar: conto os meses, mas cada cidade me dá alguma coisa.'],
      }),
      fala({
        A1: ['Tu viens à Colmar, plus tard ?', 'Você vem a Colmar, mais tarde?'],
        A2: ['Et toi ? Tu viens à Colmar, un jour ?', 'E você? Vem a Colmar, um dia?'],
        B1: ['Et toi ? Tu restes chez Henri, ou tu viens à Colmar un jour ?', 'E você? Fica com o Henri ou vem a Colmar um dia?'],
      }),
    ],
    choices: [
      {
        de: p(n, 'Colmar ? C’est à Fribourg ?', 'Colmar, c’est près de Fribourg ?', 'Colmar, ce n’est pas en Allemagne, près de Fribourg ?'),
        pt: p(n, 'Colmar? Fica em Freiburg?', 'Colmar fica perto de Freiburg?', 'Colmar não fica na Alemanha, perto de Freiburg?'),
        ok: false,
        reply: [fala({
          A1: ['Non ! Colmar est en Alsace, ici.', 'Não! Colmar fica na Alsácia, aqui.'],
          A2: ['Non ! Colmar est en Alsace, au sud de Strasbourg.', 'Não! Colmar fica na Alsácia, ao sul de Estrasburgo.'],
          B1: ['Non ! Colmar est en Alsace, au sud de Strasbourg, sur la route du vin.', 'Não! Colmar fica na Alsácia, ao sul de Estrasburgo, na rota do vinho.'],
        })],
      },
      {
        de: p(n, 'Tu pars avec ton équipe ?', 'Ton équipe part avec toi ?', 'Ton équipe part avec toi, ou tu voyages seul ?'),
        pt: p(n, 'Você vai com a sua equipe?', 'Sua equipe vai com você?', 'Sua equipe vai com você ou você viaja sozinho?'),
        ok: true,
        info: true,
        reply: [fala({
          A1: ['Non, seul. Mon équipe reste ici.', 'Não, sozinho. Minha equipe fica aqui.'],
          A2: ['Non, je pars seul. Mon équipe reste à Strasbourg.', 'Não, vou sozinho. Minha equipe fica em Estrasburgo.'],
          B1: ['Non, je pars seul : c’est la règle de la route. Mon équipe reste à Strasbourg.', 'Não, vou sozinho: é a regra da estrada. Minha equipe fica em Estrasburgo.'],
        })],
      },
      {
        de: p(n, 'Bonne route, Joris !', 'Bonne route, Joris ! À bientôt à Colmar !', 'Bonne route, Joris ! On se retrouve à Colmar, promis.'),
        pt: p(n, 'Boa viagem, Joris!', 'Boa viagem, Joris! Até breve em Colmar!', 'Boa viagem, Joris! A gente se encontra em Colmar, prometo.'),
        ok: true,
        producoes: ['Bonne route, Joris !', 'À bientôt à Colmar !', 'Bon voyage, Joris !', 'On se retrouve à Colmar.', 'Bonne route avec tes outils !'],
        set: ['joris:route'],
        effect: 'fechar',
        reward: { xp: 15, friend: 'Joris' },
        reply: [fala({
          A1: ['Merci ! Je laisse une lettre chez Henri.', 'Obrigado! Deixo uma carta com o Henri.'],
          A2: ['Merci ! Je laisse une lettre pour toi chez Henri.', 'Obrigado! Deixo uma carta para você com o Henri.'],
          B1: ['Merci ! Je laisse une lettre pour toi chez Henri, avec le nom de mon maître à Colmar.', 'Obrigado! Deixo uma carta para você com o Henri, com o nome do meu mestre em Colmar.'],
        })],
      },
    ],
  }

  return { joris_bois, joris_apprenti, joris_route }
}

export const JORIS_CAPS: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** A estrada do Joris no caderno de viagem (abre no primeiro encontro do telhado). */
export const FIOS_JORIS: Fio[] = [
  {
    id: 'route-joris', titulo: 'O telhado do Joris', abre: 'joris:strasbourg',
    etapas: [
      { feito: 'joris:bois', objetivo: 'Volte ao Joris: ele quer mostrar o telhado de perto', onde: 'praça da catedral', quando: 'dia:sab' },
      { feito: 'joris:route', objetivo: 'Despeça-se do Joris antes da estrada para Colmar', onde: 'praça da catedral', quando: 'dia:sab' },
    ],
  },
]
