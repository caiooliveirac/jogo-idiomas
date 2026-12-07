// Moradora de bairro "Marguerite, projecionista aposentada" (issue #540), na metade leste da rua do chevet
// (x 26, z -85), atrás da Cathédrale. Marguerite mostrou filmes durante trinta anos e hoje ama o cinema e a
// pintura; vai ver uma exposição no Musée d'Art Moderne et Contemporain (MAMCS), aberto em 1998 à beira do Ill
// (fato real e verificável: o MAMCS de Strasbourg inaugurou em novembro de 1998, na margem do Ill). O herói dá a
// opinião sobre um filme; o erro plausível de falante de português é « j'aime DE ce film » (decalque de « gosto
// DE este filme »), que a Marguerite reformula com « j'aime ce film » (aimer é transitivo direto). Ela trata o
// herói por "tu" (vizinha, informal). Consequências: lembra o bis do Théo (`theo:bis-repetir` = pediu a mesma
// música; `theo:bis-surpreender` = pediu a surpresa) e o encontro com o Étienne (`etienne:rencontre` = o herói
// disse que vem de Fribourg). Grava `marguerite:cinema`, que o Théo lembra no estojo depois do bis. Só dados
// (T-06). Régua: reusa "la musique", "la cathédrale", "le bis", "la surprise", "bienvenue"; palavra nova no lexicon:
// "comique" (#548, fora da faixa A1/A2; estreia com ≥ 3 aparições por nível).
// Revisão #548: o cartaz dá referente a « ce film »; a opinião não diz mais « drôle parce que la musique est belle »;
// « passer des films » no lugar do calque « montrer un film »; escolhas sem « Merci, Marguerite » (sozinho fechava a
// cena) e no B1 curtas o bastante para o erro « j'aime de ce film » cair em ok:false no sayFree.
// Norte: itens reais de src/content/curriculo/fr.ts em `falta` (fr.can.cinema-artes, fr.can.justificar-opiniao).
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>

/** Norte: falar de cinema e arte (ouve/diz) e justificar uma opinião cultural (ouve/diz). Formas de fr.ts (fr-2026.12.1). */
export const CURRICULO_MARGUERITE = ['fr.can.cinema-artes', 'fr.can.justificar-opiniao']

function cenas(n: Level): Dialog {
  const diz = (t: Txt, cond?: Line['if']): Line => ({ who: 'marguerite', de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const marguerite_chevet: DialogNode = {
    curriculo: CURRICULO_MARGUERITE,
    lines: [
      diz({
        A1: ['Bonjour ! Je suis Marguerite. J’aime les films comiques.', 'Oi! Sou a Marguerite. Gosto de filmes de comédia.'],
        A2: ['Bonjour ! Moi, c’est Marguerite, je suis à la retraite. J’adore les films comiques.', 'Oi! Eu sou a Marguerite, sou aposentada. Adoro filmes de comédia.'],
        B1: ['Bonjour ! Moi, c’est Marguerite : je suis à la retraite et j’adore le cinéma, les films comiques et les musées.', 'Oi! Eu sou a Marguerite: sou aposentada e adoro cinema, os filmes de comédia e os museus.'],
      }),
      // consequência: o Théo contou que o herói pediu a MESMA música no bis (theo:bis-repetir)
      diz({
        A1: ['Théo m’a dit : encore la même musique !', 'O Théo me disse: de novo a mesma música!'],
        A2: ['Théo m’a parlé de ton bis : tu as demandé la même musique !', 'O Théo me falou do teu bis: você pediu a mesma música!'],
        B1: ['Théo m’a raconté ton bis : tu as demandé la même musique, tu restes fidèle à ton air préféré.', 'O Théo me contou do teu bis: você pediu a mesma música, continua fiel à tua melodia preferida.'],
      }, 'theo:bis-repetir'),
      // consequência: o Théo contou que o herói pediu a SURPRESA no bis (theo:bis-surpreender)
      diz({
        A1: ['Théo m’a dit : tu aimes les surprises !', 'O Théo me disse: você gosta de surpresas!'],
        A2: ['Théo m’a parlé de ton bis : tu as choisi la surprise !', 'O Théo me falou do teu bis: você escolheu a surpresa!'],
        B1: ['Théo m’a raconté ton bis : tu as préféré la surprise à la répétition, tu aimes changer d’ambiance.', 'O Théo me contou do teu bis: você preferiu a surpresa à repetição, gosta de mudar de clima.'],
      }, 'theo:bis-surpreender'),
      // consequência: o Étienne contou que o herói vem de Fribourg (etienne:rencontre)
      diz({
        A1: ['Étienne m’a dit : tu viens de Fribourg. Bienvenue !', 'O Étienne me disse: você vem de Friburgo. Bem-vindo!'],
        A2: ['Étienne m’a dit que tu viens de Fribourg, en train. Bienvenue ici !', 'O Étienne me disse que você vem de Friburgo, de trem. Bem-vindo aqui!'],
        B1: ['Étienne m’a dit que tu viens de Fribourg en train ; moi, je suis de Strasbourg, née derrière la cathédrale.', 'O Étienne me disse que você vem de Friburgo de trem; eu sou de Strasbourg, nascida atrás da catedral.'],
      }, 'etienne:rencontre'),
      diz({
        A1: ['J’ai travaillé au cinéma.', 'Eu trabalhei no cinema.'],
        A2: ['J’ai passé des films au cinéma pendant trente ans.', 'Eu passei filmes no cinema durante trinta anos.'],
        B1: ['Pendant trente ans, tous les soirs, j’ai passé des films au cinéma de la ville.', 'Durante trinta anos, todas as noites, eu passei filmes no cinema da cidade.'],
      }),
      diz({
        A1: ['Je vais voir une exposition de peinture.', 'Vou ver uma exposição de pintura.'],
        A2: ['Je vais voir une exposition de peinture au musée d’art moderne.', 'Vou ver uma exposição de pintura no museu de arte moderna.'],
        B1: ['Je vais voir une exposition de peinture au musée d’art moderne et contemporain.', 'Vou ver uma exposição de pintura no museu de arte moderna e contemporânea.'],
      }),
      // (revisão #548) referente de « ce film »: sem o cartaz, a pergunta « tu aimes ce film ? » não apontava para nada
      diz({
        A1: ['Regarde l’affiche : c’est un film comique.', 'Olha o cartaz: é um filme de comédia.'],
        A2: ['Regarde cette affiche : c’est un vieux film comique.', 'Olha este cartaz: é um filme de comédia antigo.'],
        B1: ['Regarde cette vieille affiche : c’est un film comique que j’ai passé des centaines de fois.', 'Olha este cartaz antigo: é um filme de comédia que eu passei centenas de vezes.'],
      }),
      // (revisão #548) a música bonita não explica por que o filme é engraçado: opinião + segundo motivo com « et »
      diz({
        A1: ['Je trouve que ce film est drôle.', 'Acho que este filme é engraçado.'],
        A2: ['Je trouve que ce film est drôle, et la musique est belle.', 'Acho que este filme é engraçado, e a música é bonita.'],
        B1: ['Je trouve que ce film est très drôle, et en plus, la musique est vraiment belle.', 'Acho que este filme é muito engraçado e, além disso, a música é realmente bonita.'],
      }),
      diz({
        A1: ['Et toi, tu aimes ce film ?', 'E você, gosta deste filme?'],
        A2: ['Et toi, tu aimes ce film ? Pourquoi ?', 'E você, gosta deste filme? Por quê?'],
        B1: ['Et toi, qu’est-ce que tu penses de ce film ? Pourquoi tu l’aimes ?', 'E você, o que acha deste filme? Por que gosta dele?'],
      }),
    ],
    choices: [
      { // errada plausível: « j'aime DE ce film » (decalque de « gosto DE este filme »); ela reformula com « j'aime ce film »
        de: por('J’aime de ce film, il est drôle !', 'J’aime de ce film parce qu’il est drôle.', 'J’aime de ce film, surtout pour sa musique.'),
        pt: por('Eu gosto de este filme, ele é engraçado!', 'Eu gosto de este filme porque ele é engraçado.', 'Eu gosto de este filme, sobretudo pela música.'), ok: false,
        reply: [diz({
          A1: ['On dit « j’aime ce film », sans « de » !', 'Diz-se « j’aime ce film », sem « de »!'],
          A2: ['On dit « j’aime ce film », sans « de ». Pas « j’aime de ce film » !', 'Diz-se « j’aime ce film », sem « de ». Não « j’aime de ce film »!'],
          B1: ['On dit « j’aime ce film », sans « de ». Aimer ne prend pas « de » : j’aime ce film, j’aime la musique.', 'Diz-se « j’aime ce film », sem « de ». Aimer não leva « de »: j’aime ce film, j’aime la musique.'],
        })],
      },
      { // curiosidade: o MAMCS abriu em 1998 à beira do Ill; pergunta diferente nos 3 níveis
        de: por('Et le musée, il est où ?', 'Quand est-ce que le musée d’art moderne a ouvert ?', 'Que trouve-t-on au musée d’art moderne et contemporain ?'),
        pt: por('E o museu, fica onde?', 'Quando o museu de arte moderna abriu?', 'O que se encontra no museu de arte moderna e contemporânea?'), ok: true, info: true,
        reply: [diz({
          A1: ['Au bord de l’Ill ! Il a ouvert en 1998.', 'À beira do Ill! Abriu em 1998.'],
          A2: ['Il a ouvert en 1998, au bord de l’Ill. C’est un grand musée moderne.', 'Abriu em 1998, à beira do Ill. É um grande museu moderno.'],
          B1: ['Des œuvres d’art moderne et contemporain, depuis 1998 ; le musée est au bord de l’Ill, près de la vieille ville.', 'Obras de arte moderna e contemporânea, desde 1998; o museu fica à beira do Ill, perto da cidade velha.'],
        })],
      },
      { // certa: opinião sobre o filme (aimer transitivo direto); ela se despede e grava a flag
        de: por('J’aime ce film, il est drôle !', 'J’aime ce film parce qu’il est drôle.', 'J’aime ce film, surtout pour sa musique.'),
        pt: por('Eu gosto deste filme, ele é engraçado!', 'Eu gosto deste filme porque ele é engraçado.', 'Eu gosto deste filme, sobretudo pela música.'),
        ok: true,
        producoes: por(
          ['J’aime ce film.', 'J’aime ce film, merci !', 'Moi, j’aime ce film.', 'J’aime ce film parce que la musique est belle.', 'J’adore ce film !', 'J’aime ce film : un film comique, c’est super !'],
          ['J’aime ce film parce que la musique est belle.', 'J’aime ce film.', 'Moi, j’aime ce film : il est drôle.', 'Je trouve que ce film est beau parce que la musique est belle.', 'J’adore ce film.', 'J’aime ce film. Un film comique, ça fait du bien !'],
          ['J’aime ce film parce qu’il est drôle et que la musique est belle.', 'J’aime ce film.', 'Je trouve que ce film est beau parce que la mélodie est belle.', 'Moi, j’aime ce film comique ; la musique est vraiment belle.', 'J’adore ce film !', 'Je trouve ce film très drôle.', 'J’aime ce film parce qu’un film comique, le soir, ça fait du bien.'],
        ),
        set: ['marguerite:cinema'], effect: 'fechar',
        reward: { xp: 10, friend: 'Marguerite', stat: { cultura: 1 } }, rewardOnce: 'marguerite:cinema:xp',
        reply: [diz({
          A1: ['Super ! Moi aussi, j’aime ce film. À bientôt !', 'Legal! Eu também gosto deste filme. Até logo!'],
          A2: ['Super ! Moi aussi, j’aime ce film parce qu’il est drôle. À bientôt !', 'Legal! Eu também gosto deste filme porque ele é engraçado. Até logo!'],
          B1: ['Super ! On a les mêmes goûts, toi et moi. Viens me voir au musée, à bientôt !', 'Legal! Temos os mesmos gostos, você e eu. Venha me ver no museu, até logo!'],
        })],
      },
    ],
  }

  return { marguerite_chevet }
}

export const MARGUERITE: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Eco do Théo no estojo depois do bis: ele lembra o que a Marguerite contou sobre o gosto do herói (marguerite:cinema). */
export const ECOS_MARGUERITE: Record<Level, Line[]> = {
  A1: [{ who: 'theo', de: 'Marguerite m’a dit : tu aimes son film comique. Super !', pt: 'A Marguerite me disse: você gosta do filme de comédia dela. Legal!', if: 'marguerite:cinema' }],
  A2: [{ who: 'theo', de: 'Marguerite m’a dit que tu aimes son vieux film comique. Moi, j’aime la musique des films !', pt: 'A Marguerite me disse que você gosta do filme de comédia antigo dela. Eu gosto da música dos filmes!', if: 'marguerite:cinema' }],
  B1: [{ who: 'theo', de: 'Marguerite m’a dit que tu aimes son vieux film comique : elle a enfin trouvé quelqu’un qui a les mêmes goûts qu’elle !', pt: 'A Marguerite me disse que você gosta do filme de comédia antigo dela: ela finalmente achou alguém com os mesmos gostos que ela!', if: 'marguerite:cinema' }],
}
