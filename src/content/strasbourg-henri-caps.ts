// Ofício de aprendiz do Henri (bouquiniste, Strasbourg): ritual diário, cena sem tradução e quatro capítulos
// curtos depois de `henri:apprenti` (strasbourg-aprendiz.ts). Só dados (T-06), mesmos nós em A1/A2/B1.
// O Henri trata o herói por "tu"; o herói responde com "vous".
// Todo capítulo aqui é `outroDia` ou `diario`: no dia da dedicatória o Henri não abre conversa nova
// (henri-aprendiz.test.ts), e cada passo do ofício vira motivo de voltar amanhã.
// Fato real (verificável): Johannes Gutenberg viveu em Strasbourg por volta de 1434–1444, antes de voltar a
// Mainz (Mayence), e ali começou a trabalhar nas ideias da imprensa de tipos móveis.
// Palavras-alvo novas (frente Henri): la page, le cadeau, l’imprimerie, le client.
// Reuso: le bouquiniste, le métier, apprendre, la gravure, la lettre, le livre, le toit, le cahier, le tampon,
// le charpentier, la boulangerie, le pain; e as da t1 em segunda voz (le matin, le temps, le prix, l’heure).
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>
type Quem = 'henri' | 'roux' | 'theo' | 'joris'

const p = (n: Level, a1: string, a2: string, b1: string) => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)
const linha = (n: Level, who: Quem, t: Txt, cond?: Line['if']): Line => ({ who, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })

function cenas(n: Level): Dialog {
  const fala = (t: Txt, cond?: Line['if']) => linha(n, 'henri', t, cond)

  /** Novidade da banca por dia da semana (volta toda semana; faltar não tranca nada). */
  const novidade: Line[] = [
    fala({
      A1: ['Lundi, je reçois les livres de la semaine.', 'Na segunda, recebo os livros da semana.'],
      A2: ['Le lundi, je reçois les caisses de livres de toute la région.', 'Na segunda, recebo as caixas de livros de toda a região.'],
      B1: ['Le lundi, je reçois les caisses de livres anciens que les familles de la région ne veulent plus garder.', 'Na segunda, recebo as caixas de livros antigos que as famílias da região não querem mais guardar.'],
    }, 'dia:seg'),
    fala({
      A1: ['Mardi, après leur cours, les élèves passent ici.', 'Na terça, depois da aula, os alunos passam aqui.'],
      A2: ['Le mardi, les élèves de l’école d’à côté cherchent des livres pas chers.', 'Na terça, os alunos da escola ao lado procuram livros baratos.'],
      B1: ['Le mardi, les élèves de l’école d’à côté viennent chercher des livres pas chers pour leurs devoirs.', 'Na terça, os alunos da escola ao lado vêm procurar livros baratos para a lição de casa.'],
    }, 'dia:ter'),
    fala({
      A1: ['Mercredi, je change les livres sur la table.', 'Na quarta, troco os livros da mesa.'],
      A2: ['Le mercredi, je change les livres sur la table : il faut surprendre les gens.', 'Na quarta, troco os livros da mesa: é preciso surpreender as pessoas.'],
      B1: ['Le mercredi, je change tous les livres sur la table : les gens qui passent chaque jour doivent voir quelque chose de nouveau.', 'Na quarta, troco todos os livros da mesa: quem passa todo dia precisa ver algo novo.'],
    }, 'dia:qua'),
    fala({
      A1: ['Jeudi, je prends un café chez Madame Roux.', 'Na quinta, tomo um café na Madame Roux.'],
      A2: ['Le jeudi, je prends toujours un café chez Madame Roux avant d’ouvrir.', 'Na quinta, sempre tomo um café na Madame Roux antes de abrir.'],
      B1: ['Le jeudi, avant d’ouvrir, je prends un café chez Madame Roux : elle sait toutes les nouvelles du quartier.', 'Na quinta, antes de abrir, tomo um café na Madame Roux: ela sabe todas as novidades do bairro.'],
    }, 'dia:qui'),
    fala({
      A1: ['Vendredi, au dernier moment, on cherche un cadeau.', 'Na sexta, na última hora, todo mundo procura um presente.'],
      A2: ['Le vendredi, beaucoup de gens cherchent un cadeau pour la fin de semaine.', 'Na sexta, muita gente procura um presente para o fim de semana.'],
      B1: ['Le vendredi, beaucoup de gens cherchent un cadeau de dernière minute pour un repas en famille.', 'Na sexta, muita gente procura um presente de última hora para um almoço em família.'],
    }, 'dia:sex'),
    fala({
      A1: ['Samedi, Joris travaille en haut, sur le toit.', 'No sábado, o Joris trabalha no telhado, lá em cima.'],
      A2: ['Le samedi, Joris travaille sur le toit : on l’entend d’ici !', 'No sábado, o Joris trabalha no telhado: dá para ouvir daqui!'],
      B1: ['Le samedi, Joris travaille sur le toit près de la cathédrale : on entend son équipe depuis la table de livres.', 'No sábado, o Joris trabalha no telhado perto da catedral: dá para ouvir a equipe dele daqui da banca.'],
    }, 'dia:sab'),
    fala({
      A1: ['Dimanche, je lis seul, dans un lieu calme.', 'No domingo, leio sozinho, num lugar calmo.'],
      A2: ['Le dimanche, je ferme tôt et je lis seul au bord de l’Ill.', 'No domingo, fecho cedo e leio sozinho à beira do Ill.'],
      B1: ['Le dimanche, je ferme tôt et je lis seul au bord de l’Ill : c’est le seul jour où je lis pour moi.', 'No domingo, fecho cedo e leio sozinho à beira do Ill: é o único dia em que leio para mim.'],
    }, 'dia:dom'),
  ]

  // Ritual diário do aprendiz (molde de roux_dia / hug_dia): o Henri conta a novidade e dá uma tarefa curta.
  const henri_dia: DialogNode = {
    curriculo: ['fr.can.cumprimentar', 'fr.can.falar-do-trabalho', 'fr.can.descrever', 'fr.can.preferencias'],
    lines: [
      fala({
        A1: ['Ton français va mieux. Je compte sur toi !', 'Seu francês está melhor. Conto com você!'],
        A2: ['Ton français va de mieux en mieux : je compte sur toi.', 'Seu francês está cada vez melhor: conto com você.'],
        B1: ['Ton français va de mieux en mieux : je compte sur toi pour les clients qui viennent de loin.', 'Seu francês está cada vez melhor: conto com você para os fregueses que vêm de longe.'],
      }, 'elo:fr:bronze'),
      fala({
        A1: ['Bonjour ! Mon élève est là !', 'Bom dia! Meu aluno chegou!'],
        A2: ['Bonjour ! Voilà mon élève, juste à l’heure !', 'Bom dia! Aí está meu aluno, bem na hora!'],
        B1: ['Bonjour ! Voilà mon élève, juste à l’heure : la table de livres t’attendait.', 'Bom dia! Aí está meu aluno, bem na hora: a banca de livros esperava por você.'],
      }),
      ...novidade,
      // Escolha órfã do capítulo 5: o Henri lembra que o herói viu o telhado do Joris.
      fala({
        A1: ['Joris m’a dit : tu as vu son toit !', 'O Joris me contou: você viu o telhado dele!'],
        A2: ['Joris m’a raconté que tu as vu son toit. Il était très content !', 'O Joris me contou que você viu o telhado dele. Ele ficou muito contente!'],
        B1: ['Joris m’a raconté que tu es venu voir son toit samedi : il en parle encore à tout le monde.', 'O Joris me contou que você foi ver o telhado dele no sábado: ele ainda fala disso para todo mundo.'],
      }, ['joris:strasbourg', 'pista:colmar', '!joris:route']),
      fala({
        A1: ['Joris est parti pour Colmar. La table semble vide.', 'O Joris partiu para Colmar. A banca parece vazia.'],
        A2: ['Joris est sur la route de Colmar, maintenant. La place semble vide sans lui.', 'O Joris está na estrada para Colmar agora. A praça parece vazia sem ele.'],
        B1: ['Joris est sur la route de Colmar, maintenant : la place semble vide sans ses histoires de charpentier.', 'O Joris está na estrada para Colmar agora: a praça parece vazia sem as histórias de carpinteiro dele.'],
      }, 'joris:route'),
      fala({
        A1: ['Joris dit que tu es un bon élève.', 'O Joris diz que você é um bom aluno.'],
        A2: ['Joris est passé hier : il dit que tu es un bon élève.', 'O Joris passou ontem: diz que você é um bom aluno.'],
        B1: ['Joris est passé me voir : il dit que tu parles de mon métier avec le cœur. Ça m’a fait plaisir.', 'O Joris passou para me ver: diz que você fala do meu ofício com o coração. Fiquei contente.'],
      }, 'joris:apprenti-vu'),
      fala({
        A1: ['Madame Roux aime son livre de cuisine !', 'A Madame Roux adora o livro de cozinha dela!'],
        A2: ['Madame Roux m’a dit merci pour le livre de cuisine !', 'A Madame Roux me agradeceu pelo livro de cozinha!'],
        B1: ['Madame Roux m’a dit merci pour le vieux livre de cuisine : elle veut essayer le pain de sa mère.', 'A Madame Roux me agradeceu pelo livro de cozinha antigo: quer testar o pão da mãe dela.'],
      }, 'roux:colis-henri'),
      // Falas de volta (`rev:`): palavras do Joris e da t1 na boca do Henri.
      fala({
        A1: ['Ce vieux livre attend un client.', 'Este livro antigo espera um freguês.'],
        A2: ['Ce vieux livre attend son client depuis des années.', 'Este livro antigo espera seu freguês há anos.'],
        B1: ['Ce vieux livre attend son client depuis des années : un jour, une personne va le choisir.', 'Este livro antigo espera seu freguês há anos: um dia, alguém vai escolhê-lo.'],
      }, 'rev:livre'),
      fala({
        A1: ['Ma table est en bois, comme un toit.', 'Minha banca é de madeira, como um telhado.'],
        A2: ['Ma table est en bois : Joris dit qu’elle est solide.', 'Minha banca é de madeira: o Joris diz que é sólida.'],
        B1: ['Ma vieille table est en bois : Joris l’a vue et il dit qu’elle va vivre encore cent ans.', 'Minha banca velha é de madeira: o Joris olhou e diz que ela vai durar mais cem anos.'],
      }, 'rev:bois'),
      fala({
        A1: ['Mon outil ? Ma main, pour tourner les pages.', 'Minha ferramenta? Minha mão, para virar as páginas.'],
        A2: ['Mon outil à moi, c’est la main : je tourne chaque page avec soin.', 'Minha ferramenta é a mão: viro cada página com cuidado.'],
        B1: ['Joris a ses outils ; moi, mon seul outil, c’est la main qui tourne chaque page sans la casser.', 'O Joris tem as ferramentas dele; a minha única ferramenta é a mão que vira cada página sem rasgar.'],
      }, 'rev:outil'),
      fala({
        A1: ['Toi et moi, nous sommes une équipe.', 'Você e eu somos uma equipe.'],
        A2: ['Toi et moi, nous sommes une petite équipe, comme Joris et ses amis.', 'Você e eu somos uma equipezinha, como o Joris e os amigos dele.'],
        B1: ['Toi et moi, nous sommes une petite équipe, un peu comme Joris et ses amis du toit.', 'Você e eu formamos uma equipezinha, um pouco como o Joris e os carpinteiros dele.'],
      }, 'rev:équipe'),
      fala({
        A1: ['Sur la route, un livre est un ami.', 'Na estrada, um livro é um amigo.'],
        A2: ['Sur la route, un petit livre est toujours un bon ami.', 'Na estrada, um livrinho é sempre um bom amigo.'],
        B1: ['Sur la route, un petit livre dans le sac est le meilleur ami du voyageur.', 'Na estrada, um livrinho na mochila é o melhor amigo do viajante.'],
      }, 'rev:route'),
      fala({
        A1: ['Le matin, les gens sont calmes ici.', 'De manhã, as pessoas são calmas aqui.'],
        A2: ['Le matin, les gens regardent les livres sans courir.', 'De manhã, as pessoas olham os livros sem pressa.'],
        B1: ['Le matin, les gens regardent les livres sans courir : c’est le meilleur moment pour vendre.', 'De manhã, as pessoas olham os livros sem pressa: é o melhor momento para vender.'],
      }, 'rev:matin'),
      fala({
        A1: ['Avec ce temps, je couvre les livres.', 'Com esse tempo, cubro os livros.'],
        A2: ['Avec ce temps, je dois couvrir les livres de la table.', 'Com esse tempo, preciso cobrir os livros da banca.'],
        B1: ['Avec ce temps, je dois couvrir les livres : un bouquiniste regarde le ciel plus que la rue.', 'Com esse tempo, preciso cobrir os livros: um bouquiniste olha mais o céu do que a rua.'],
      }, 'rev:temps'),
      fala({
        A1: ['Cette fois, c’est toi qui aides les clients.', 'Hoje é você quem ajuda os fregueses.'],
        A2: ['Cette fois, c’est toi qui réponds aux clients. Moi, je regarde.', 'Hoje é você quem responde aos fregueses. Eu só observo.'],
        B1: ['Cette fois, c’est toi qui réponds aux clients : moi, je reste assis et je regarde le maître travailler.', 'Hoje é você quem responde aos fregueses: eu fico sentado olhando o mestre trabalhar.'],
      }),
      fala({
        A1: ['Une dame cherche un livre sur le pays.', 'Uma senhora procura um livro sobre o país.'],
        A2: ['Une dame cherche un livre sur le pays et sa vie d’avant.', 'Uma senhora procura um livro sobre o país e a vida de antigamente.'],
        B1: ['Une dame cherche un livre sur le pays et sur la vie des gens d’ici, il y a cent ans.', 'Uma senhora procura um livro sobre a região e a vida das pessoas daqui, há cem anos.'],
      }),
    ],
    choices: [
      {
        de: p(n, 'Prenez ce livre de musique.', 'Je vous conseille ce livre de musique.', 'Je vous conseille plutôt ce livre de valses.'),
        pt: p(n, 'Leve este livro de música.', 'Recomendo este livro de música.', 'Recomendo antes este livro de valsas.'),
        ok: false,
        reply: [fala({
          A1: ['La musique ? Non, elle veut le pays !', 'A música? Não, ela quer o país!'],
          A2: ['De la musique ? Non, elle demande la vie d’ici, pas des valses !', 'Música? Não, ela pede a vida daqui, não valsas!'],
          B1: ['Des valses ? Non, écoute bien la demande : la vie des gens d’ici, pas la musique.', 'Valsas? Não, escute bem o pedido: a vida das pessoas daqui, não a música.'],
        })],
      },
      {
        de: p(n, 'Quel prix pour ce livre ?', 'Quel est le prix de ce livre ?', 'Quel prix je donne pour ce livre ?'),
        pt: p(n, 'Qual o preço deste livro?', 'Qual é o preço deste livro?', 'Que preço eu dou para este livro?'),
        ok: true,
        info: true,
        reply: [fala({
          A1: ['Le prix ? Cinq euros. C’est juste.', 'O preço? Cinco euros. É justo.'],
          A2: ['Le prix ? Cinq euros : pour un livre si ancien, c’est juste.', 'O preço? Cinco euros: para um livro tão antigo, é justo.'],
          B1: ['Le prix ? Cinq euros : je préfère voir un livre partir avec une personne qui l’aime.', 'O preço? Cinco euros: prefiro que um livro vá para a casa de alguém a ficar aqui.'],
        })],
      },
      {
        de: p(n, 'Madame, voici « La vie en Alsace ».', 'Madame, je vous conseille « La vie en Alsace ».', 'Madame, je vous conseille « La vie en Alsace » : il parle des gens d’ici.'),
        pt: p(n, 'Senhora, aqui está « La vie en Alsace ».', 'Senhora, recomendo « La vie en Alsace ».', 'Senhora, recomendo « La vie en Alsace »: fala das pessoas daqui.'),
        ok: true,
        producoes: ['Je vous conseille ce livre.', 'Voici un livre sur le pays.', 'Ce livre parle de la vie ici.', 'Madame, voici un livre pour vous.', 'Voici un livre pour la cliente.'],
        effect: 'fechar',
        reward: { xp: 10, jobXp: 5 },
        reply: [fala({
          A1: ['Parfait ! La cliente est contente. À demain !', 'Perfeito! A freguesa ficou contente. Até amanhã!'],
          A2: ['Parfait ! La cliente part contente. Tu deviens un vrai bouquiniste !', 'Perfeito! A freguesa sai contente. Você está virando um bouquiniste de verdade!'],
          B1: ['Parfait ! La cliente part contente avec son livre : tu deviens un vrai bouquiniste, je te le dis.', 'Perfeito! A freguesa sai contente com o livro: você está virando um bouquiniste de verdade, eu garanto.'],
        })],
      },
      // Convite para a cena sem tradução: some no dia em que `le livre` voltou na fala `rev:`.
      {
        de: 'Aujourd’hui sans aide !',
        pt: 'Hoje sem ajuda!',
        if: '!rev:livre',
        ok: true,
        next: 'henri_sans_aide',
        producoes: ['Sans aide, s’il vous plaît.', 'Aujourd’hui sans aide, s’il vous plaît.'],
      },
      {
        de: p(n, 'Je range la caisse, et à demain !', 'Aujourd’hui, je range seulement la caisse. À demain !', 'Aujourd’hui je range seulement la caisse de livres, et je reviens demain.'),
        pt: p(n, 'Arrumo a caixa, e até amanhã!', 'Hoje só arrumo a caixa. Até amanhã!', 'Hoje só arrumo a caixa de livros e volto amanhã.'),
        ok: true,
        producoes: ['Je range les livres.', 'À demain, Henri !', 'Je reviens demain.'],
        effect: 'fechar',
        reply: [fala({
          A1: ['Merci ! À demain, mon élève !', 'Obrigado! Até amanhã, meu aluno!'],
          A2: ['Merci pour ton aide ! À demain, mon élève !', 'Obrigado pela ajuda! Até amanhã, meu aluno!'],
          B1: ['Merci pour ton aide, même petite, elle compte beaucoup. À demain !', 'Obrigado pela ajuda, mesmo pequena, ela conta muito. Até amanhã!'],
        })],
      },
    ],
  }

  // Cena sem tradução (`semGlosa: true`, molde de roux_sans_aide): pede `le livre` sem dizer a palavra.
  const henri_sans_aide: DialogNode = {
    curriculo: ['fr.gram.imperativo'],
    semGlosa: true,
    lines: [
      fala({
        A1: ['D’accord, sans aide ! Écoute bien.', 'Tudo bem, sem ajuda! Escute bem.'],
        A2: ['D’accord, cette fois sans aide ! Écoute bien la question.', 'Tudo bem, sem ajuda hoje! Escute bem a pergunta.'],
        B1: ['D’accord, cette fois sans aucune aide : écoute bien, et prends ton temps.', 'Tudo bem, hoje sem ajuda nenhuma: escute bem, e não tenha pressa.'],
      }),
      fala({
        A1: ['Il a un titre et des pages.', 'Ele tem um título e páginas.'],
        A2: ['Il a un titre, des pages, et on le lit le soir.', 'Ele tem título, páginas, e a gente lê à noite.'],
        B1: ['Il a un titre, beaucoup de pages, et on le lit le soir avant de dormir.', 'Ele tem título, muitas páginas, e a gente lê à noite antes de dormir.'],
      }),
      fala({
        A1: ['Ici, j’en ai mille. C’est quoi ?', 'Aqui eu tenho mil. O que é?'],
        A2: ['Ici, sur ma table, j’en ai plus de mille. C’est quoi ?', 'Aqui, na minha banca, tenho mais de mil. O que é?'],
        B1: ['Ici, sur ma table, j’en ai plus de mille, et chacun a son histoire. C’est quoi ?', 'Aqui, na minha banca, tenho mais de mil, e cada um tem sua história. O que é?'],
      }),
    ],
    choices: [
      {
        de: 'Un croissant !',
        pt: 'Um croissant!',
        ok: false,
        reply: [fala({
          A1: ['Un croissant ? Non ! Ça, on le mange !', 'Um croissant? Não! Isso a gente come!'],
          A2: ['Un croissant ? Non, ça, on le mange chez Madame Roux !', 'Um croissant? Não, isso a gente come na Madame Roux!'],
          B1: ['Un croissant ? Non, ça, on le mange chez Madame Roux ! Ici, on lit.', 'Um croissant? Não, isso a gente come na Madame Roux! Aqui, a gente lê.'],
        })],
      },
      {
        de: 'C’est un … !',
        pt: 'É um …!',
        ok: true,
        producoes: ['C’est un livre.', 'C’est un livre !', 'Un livre.', 'Un livre !', 'Le livre.', 'Des livres.'],
        set: ['henri:sans-aide'],
        setIfDemonstrated: ['henri:sans-aide'],
        effect: 'fechar',
        reward: { xp: 10 },
        rewardOnce: 'henri:sans-aide:xp',
        reply: [fala({
          A1: ['Oui, un livre ! Très bien ! À demain !', 'Sim, um livro! Muito bem! Até amanhã!'],
          A2: ['Oui, un livre ! C’est bien ça. À demain !', 'Sim, um livro! É isso mesmo. Até amanhã!'],
          B1: ['Oui, exactement, un livre ! C’est bien ce que je voulais dire. À demain !', 'Sim, exatamente, um livro! É mesmo o que eu queria dizer. Até amanhã!'],
        })],
      },
      {
        de: 'Je ne sais plus.',
        pt: 'Não lembro mais.',
        ok: true,
        effect: 'fechar',
        reply: [fala({
          A1: ['Ce n’est rien : c’est un livre !', 'Não tem problema: é um livro!'],
          A2: ['Ce n’est rien : c’est un livre ! On essaie demain.', 'Não tem problema: é um livro! A gente tenta amanhã.'],
          B1: ['Ce n’est rien du tout : c’est un livre ! Reviens demain, on essaie encore, d’accord ?', 'Não tem problema nenhum: é um livro! Volte amanhã, a gente tenta de novo, combinado?'],
        })],
      },
    ],
  }

  // Capítulo 1: uma caixa de livros antigos para separar por tema (história, viagem, família, escola, país).
  const henri_caisse: DialogNode = {
    curriculo: ['fr.can.cumprimentar', 'fr.gram.il-y-a'],
    lines: [
      fala({
        A1: ['Bonjour ! Regarde : une grande caisse de livres.', 'Bom dia! Olha: uma caixa grande de livros.'],
        A2: ['Bonjour ! Regarde cette grande caisse : des livres anciens de Colmar.', 'Bom dia! Olha esta caixa grande: livros antigos de Colmar.'],
        B1: ['Bonjour ! Regarde cette grande caisse : une famille de Colmar m’a laissé tous les livres de la maison.', 'Bom dia! Olha esta caixa grande: uma família de Colmar me deixou todos os livros da casa.'],
      }),
      fala({
        A1: ['Une famille a tout laissé. Un coup de main ?', 'Uma família deixou tudo. Me dá uma mão?'],
        A2: ['Une famille les a laissés hier : la vieille dame est partie vivre ailleurs.', 'Uma família deixou ontem: a avó foi morar em outro lugar.'],
        B1: ['La vieille dame est partie vivre ailleurs, et personne ne voulait perdre ces livres.', 'A avó foi morar em outro lugar, e ninguém queria perder esses livros.'],
      }),
      fala({
        A1: ['On met chaque livre à sa place.', 'A gente põe cada livro no seu lugar.'],
        A2: ['On met chaque livre à sa place : histoire, voyage, famille, école.', 'A gente põe cada livro no seu lugar: história, viagem, família, escola.'],
        B1: ['Un bouquiniste met chaque livre à sa place : l’histoire, les voyages, la famille, l’école, la vie du pays.', 'Um bouquiniste põe cada livro no seu lugar: a história, as viagens, a família, a escola, a vida do país.'],
      }),
      fala({
        A1: ['Un livre perdu, c’est un monde perdu.', 'Um livro perdido é um mundo perdido.'],
        A2: ['Pour moi, un livre perdu, c’est un petit monde perdu.', 'Para mim, um livro perdido é um pequeno mundo perdido.'],
        B1: ['Pour un bouquiniste, chaque livre perdu, c’est un petit monde qui disparaît.', 'Para um bouquiniste, cada livro perdido é um pequeno mundo que desaparece.'],
      }),
      fala({
        A1: ['Ce titre : « Mon école en Alsace ».', 'Este título: « Mon école en Alsace ».'],
        A2: ['Le premier titre, c’est « Mon école en Alsace ». Il va où ?', 'O primeiro título é « Mon école en Alsace ». Onde ele fica?'],
        B1: ['Le premier titre, c’est « Mon école en Alsace ». D’après toi, il va avec quels livres ?', 'O primeiro título é « Mon école en Alsace ». Para você, vai com quais livros?'],
      }),
      fala({
        A1: ['Il va où ?', 'Onde ele fica?'],
        A2: ['Lis bien la première partie du titre.', 'Leia bem a primeira parte do título.'],
        B1: ['Lis bien chaque mot : la première partie du titre compte plus que la fin.', 'Leia bem cada palavra: a primeira parte do título conta mais que o fim.'],
      }),
    ],
    choices: [
      {
        de: p(n, 'Avec les voyages.', 'Avec les livres de voyage.', 'Je le mets avec les livres de voyage.'),
        pt: p(n, 'Com as viagens.', 'Com os livros de viagem.', 'Coloco com os livros de viagem.'),
        ok: false,
        reply: [fala({
          A1: ['Non. Le mot important : « école ».', 'Não. A palavra importante: « école ».'],
          A2: ['Les voyages ? L’Alsace te trompe encore ! Lis : « école ».', 'As viagens? A Alsácia te engana de novo! Leia: « école ».'],
          B1: ['Les voyages ? L’Alsace te trompe encore une fois ! Le mot important, c’est « école ».', 'As viagens? A Alsácia te engana mais uma vez! A palavra importante é « école ».'],
        })],
      },
      {
        de: p(n, 'Il y a combien de livres ?', 'Il y a combien de livres dans la caisse ?', 'Combien de livres y a-t-il dans cette caisse ?'),
        pt: p(n, 'Quantos livros tem?', 'Quantos livros tem na caixa?', 'Quantos livros há nesta caixa?'),
        ok: true,
        info: true,
        reply: [fala({
          A1: ['Un grand nombre ! Plus de vingt, je pense.', 'Um bom número! Trinta, eu acho.'],
          A2: ['Un grand nombre ! Trente, ou plus, je pense.', 'Um bom número! Trinta ou quarenta, eu acho.'],
          B1: ['Un bon nombre : trente ou quarante, je pense. Et plusieurs sont plus vieux que moi !', 'Um bom número: trinta ou quarenta, eu acho. E vários são mais velhos que eu!'],
        })],
      },
      {
        de: p(n, 'Avec les livres d’école.', 'Il va avec les livres d’école.', 'Je le mets avec les livres d’école, bien sûr.'),
        pt: p(n, 'Com os livros de escola.', 'Vai com os livros escolares.', 'Coloco com os livros escolares, claro.'),
        ok: true,
        producoes: ['Avec les livres d’école.', 'C’est un livre d’école.', 'Avec l’école.', 'Il va avec l’école.', 'La page parle de l’école.'],
        effect: 'fechar',
        reward: { xp: 15, jobXp: 5 },
        reply: [fala({
          A1: ['Oui ! Tu lis comme un vrai bouquiniste.', 'Sim! Você lê como um bouquiniste de verdade.'],
          A2: ['Oui ! Le reste de la caisse, on le fait demain ensemble.', 'Sim! O resto da caixa a gente faz amanhã, juntos.'],
          B1: ['Exactement ! Le reste de la caisse peut attendre : demain je te montre un trésor.', 'Exatamente! O resto da caixa pode esperar: amanhã te mostro um tesouro.'],
        })],
      },
    ],
  }

  // Capítulo 2: Gutenberg em Strasbourg (fato real) e uma pergunta de leitura de verdade.
  const henri_gutenberg: DialogNode = {
    curriculo: ['fr.can.falar-do-trabalho', 'fr.gram.il-y-a', 'fr.gram.imperativo'],
    lines: [
      fala({
        A1: ['Regarde cette gravure : Gutenberg et l’imprimerie.', 'Olha esta gravura: Gutenberg e a imprensa.'],
        A2: ['Regarde cette vieille gravure : c’est Gutenberg, l’homme de l’imprimerie.', 'Olha esta gravura antiga: é o Gutenberg, o homem da imprensa.'],
        B1: ['Regarde cette vieille gravure : c’est Gutenberg, l’homme qui a changé l’histoire de l’imprimerie en Europe.', 'Olha esta gravura antiga: é o Gutenberg, o homem que mudou a história da imprensa na Europa.'],
      }),
      fala({
        A1: ['Avant, on écrivait chaque livre à la main.', 'Antes, cada livro era escrito à mão.'],
        A2: ['Avant lui, on écrivait chaque livre à la main, page par page.', 'Antes dele, cada livro era escrito à mão, página por página.'],
        B1: ['Avant lui, on écrivait chaque livre à la main, page par page : il fallait des mois pour un seul.', 'Antes dele, cada livro era escrito à mão, página por página: levava meses para um só.'],
      }),
      fala({
        A1: ['Lis cette page avec moi, ligne par ligne.', 'Leia esta página comigo, linha por linha.'],
        A2: ['Maintenant, lis cette page avec moi, ligne par ligne.', 'Agora leia esta página comigo, linha por linha.'],
        B1: ['Maintenant, lis cette page avec moi, ligne par ligne, et tu me dis ce que tu comprends.', 'Agora leia esta página comigo, linha por linha, e me diga o que você entende.'],
      }),
      fala({
        A1: ['« Gutenberg a vécu à Strasbourg, dix ans. »', '« Gutenberg viveu em Estrasburgo, dez anos. »'],
        A2: ['« Gutenberg a vécu à Strasbourg pendant dix ans, vers 1440. »', '« Gutenberg viveu em Estrasburgo durante dez anos, por volta de 1440. »'],
        B1: ['« Gutenberg a vécu à Strasbourg de 1434 à 1444 environ, et il y a cherché l’idée de l’imprimerie. »', '« Gutenberg viveu em Estrasburgo de cerca de 1434 a 1444, e lá buscou a ideia da imprensa. »'],
      }),
      fala({
        A1: ['« Puis, à Mayence, il a créé son projet. »', '« Depois, em Mainz, ele criou o seu projeto. »'],
        A2: ['« Puis il est rentré à Mayence, et là, il a fini son projet. »', '« Depois voltou a Mainz, e lá terminou o projeto. »'],
        B1: ['« Puis il est rentré à Mayence, sa ville, et là, il a fini son projet. »', '« Depois voltou a Mainz, a cidade dele, e lá terminou o projeto. »'],
      }),
      fala({
        A1: ['Son nom est sur une place, au centre.', 'O nome dele está numa praça, no centro.'],
        A2: ['Son nom est sur une place, au centre de la ville.', 'O nome dele está numa praça, no centro da cidade.'],
        B1: ['Son nom est resté sur une place du centre, avec sa statue au milieu.', 'O nome dele ficou numa praça do centro, com a estátua no meio.'],
      }),
      fala({
        A1: ['Alors : il a vécu où, avant Mayence ?', 'Então: onde ele viveu, antes de Mainz?'],
        A2: ['Alors, question de lecture : avant Mayence, il a vécu où ?', 'Então, pergunta de leitura: antes de Mainz, onde ele viveu?'],
        B1: ['Alors, petite question de lecture : avant de rentrer à Mayence, il a vécu dans quelle ville ?', 'Então, perguntinha de leitura: antes de voltar a Mainz, em que cidade ele viveu?'],
      }),
    ],
    choices: [
      {
        de: p(n, 'À Fribourg.', 'Il a vécu à Fribourg.', 'Il a vécu à Fribourg, je crois.'),
        pt: p(n, 'Em Freiburg.', 'Ele viveu em Freiburg.', 'Ele viveu em Freiburg, acho.'),
        ok: false,
        reply: [fala({
          A1: ['Fribourg ? Non ! Lis encore la page.', 'Freiburg? Não! Leia a página de novo.'],
          A2: ['Fribourg ? Non, c’est toi qui viens de là ! Lis encore la page.', 'Freiburg? Não, quem vem de lá é você! Leia a página de novo.'],
          B1: ['Fribourg ? Non, ça, c’est ton histoire, pas la sienne ! Lis encore la première ligne.', 'Freiburg? Não, essa é a sua história, não a dele! Leia de novo a primeira linha.'],
        })],
      },
      {
        de: p(n, 'C’est vrai ?', 'C’est une histoire vraie ?', 'C’est une histoire vraie ou une légende ?'),
        pt: p(n, 'É verdade?', 'É uma história verdadeira?', 'É uma história verdadeira ou uma lenda?'),
        ok: true,
        info: true,
        reply: [fala({
          A1: ['Oui, c’est vrai ! On a des lettres.', 'Sim, é verdade! Temos cartas.'],
          A2: ['Oui, c’est vrai ! Il y a des papiers de la ville avec son nom.', 'Sim, é verdade! Há papéis da cidade com o nome dele.'],
          B1: ['C’est vrai : la ville garde encore des papiers de cette époque avec son nom. Et sa statue est sur une place, ici.', 'É verdade: a cidade ainda guarda papéis daquela época com o nome dele. E a estátua dele está numa praça, aqui.'],
        })],
      },
      {
        de: p(n, 'À Strasbourg !', 'Il a vécu ici, à Strasbourg !', 'Il a vécu ici, à Strasbourg, avant Mayence.'),
        pt: p(n, 'Em Estrasburgo!', 'Ele viveu aqui, em Estrasburgo!', 'Ele viveu aqui, em Estrasburgo, antes de Mainz.'),
        ok: true,
        producoes: ['Il a vécu à Strasbourg.', 'À Strasbourg.', 'Ici, à Strasbourg.', 'Gutenberg a vécu ici.', 'Il a pensé à l’imprimerie ici.'],
        effect: 'fechar',
        reward: { xp: 15, jobXp: 5 },
        reply: [fala({
          A1: ['Oui ! L’imprimerie, un peu, c’est d’ici !', 'Muito bem! A imprensa é um pouco daqui!'],
          A2: ['Bravo ! Alors l’imprimerie, c’est aussi un peu l’histoire de Strasbourg.', 'Muito bem! Então a imprensa também é um pouco a história de Estrasburgo.'],
          B1: ['Bravo, tu lis bien ! Sans l’imprimerie, pas de bouquiniste : mon métier commence un peu ici.', 'Muito bem, você lê direito! Sem a imprensa, não há bouquiniste: meu ofício começa um pouco aqui.'],
        })],
      },
    ],
  }

  // Capítulo 3: um freguês procura um presente; o aprendiz escolhe pelo título (inversão de papel).
  const henri_cadeau: DialogNode = {
    curriculo: ['fr.can.posse', 'fr.can.perguntar', 'fr.gram.interrogacao'],
    lines: [
      fala({
        A1: ['Un jeune client arrive. Il cherche un cadeau.', 'Chega um freguês jovem. Ele procura um presente.'],
        A2: ['Un jeune client arrive : il cherche un cadeau pour sa famille.', 'Chega um freguês jovem: procura um presente para a família.'],
        B1: ['Un jeune client arrive, un peu perdu : il cherche un cadeau pour une personne de sa famille.', 'Chega um freguês jovem, meio perdido: procura um presente para alguém da família.'],
      }),
      fala({
        A1: ['Il dit : « Pour mon fils, sept ans. »', 'Ele diz: « Para meu filho, sete anos. »'],
        A2: ['Il dit : « C’est pour mon fils, il a sept ans. »', 'Ele diz: « É para meu filho, ele tem sete anos. »'],
        B1: ['Il dit : « C’est pour mon fils, il a sept ans et il commence à lire seul. »', 'Ele diz: « É para meu filho, tem sete anos e começa a ler sozinho. »'],
      }),
      fala({
        A1: ['Un bon livre rend un enfant heureux.', 'Um bom livro deixa uma criança feliz.'],
        A2: ['Un bon livre rend un enfant heureux pendant des mois.', 'Um bom livro deixa uma criança feliz por meses.'],
        B1: ['Un bon livre rend un enfant heureux pendant des mois, parfois pendant toute une vie.', 'Um bom livro deixa uma criança feliz por meses, às vezes pela vida inteira.'],
      }),
      fala({
        A1: ['C’est toi qui choisis. Quel titre ?', 'Você escolhe. Qual título?'],
        A2: ['Cette fois, c’est toi qui choisis, par le titre.', 'Desta vez, você escolhe, pelo título.'],
        B1: ['Cette fois, c’est toi qui choisis : regarde bien les titres, le cadeau doit lui ressembler.', 'Desta vez, você escolhe: olhe bem os títulos, o presente tem que combinar com ele.'],
      }),
    ],
    choices: [
      {
        de: p(n, '« La guerre de cent ans ».', 'Je propose « La guerre de cent ans ».', 'Je vous propose « La guerre de cent ans ».'),
        pt: p(n, '« La guerre de cent ans ».', 'Proponho « La guerre de cent ans ».', 'Proponho à senhora « La guerre de cent ans ».'),
        ok: false,
        reply: [fala({
          A1: ['La guerre ? Pour un enfant ? Non !', 'A guerra? Para uma criança? Não!'],
          A2: ['La guerre ? Pour un enfant de sept ans ? Choisis autre chose !', 'A guerra? Para uma criança de sete anos? Escolha outra coisa!'],
          B1: ['La guerre de cent ans ? Pour un enfant de sept ans, c’est un peu lourd. Cherche autre chose !', 'A Guerra dos Cem Anos? Para uma criança de sete anos é meio pesado. Procure outra coisa!'],
        })],
      },
      {
        de: p(n, 'Il aime quoi, votre fils ?', 'Qu’est-ce qu’il aime, votre fils ?', 'Qu’est-ce que votre fils aime, en ce moment ?'),
        pt: p(n, 'Do que seu filho gosta?', 'Do que seu filho gosta?', 'Do que seu filho gosta atualmente?'),
        ok: true,
        info: true,
        reply: [fala({
          A1: ['Le client dit : « Les animaux ! »', 'O freguês diz: « Os animais! »'],
          A2: ['Le client répond : « Il aime les animaux et les histoires. »', 'O freguês responde: « Ele gosta de animais e de histórias. »'],
          B1: ['Le client répond : « Il adore les animaux, et surtout les histoires qu’on lit le soir. »', 'O freguês responde: « Ele adora animais, e principalmente histórias para ler à noite. »'],
        })],
      },
      {
        de: p(n, '« Petites histoires d’animaux ».', 'Je vous conseille « Petites histoires d’animaux ».', 'Pour votre fils, je vous conseille « Petites histoires d’animaux ».'),
        pt: p(n, '« Petites histoires d’animaux ».', 'Recomendo « Petites histoires d’animaux ».', 'Para seu filho, recomendo « Petites histoires d’animaux ».'),
        ok: true,
        producoes: ['Je vous conseille ce livre.', 'C’est un bon cadeau.', 'Pour votre fils, ce livre.', 'Voici un cadeau pour votre fils.'],
        set: ['henri:cadeau-choisi'],
        effect: 'fechar',
        reward: { xp: 15, jobXp: 5 },
        reply: [fala({
          A1: ['Tu as gagné un client content ! Un beau cadeau.', 'Você ganhou um freguês contente! Um belo presente.'],
          A2: ['Le client est content ! Et c’est toi qui as gagné cette vente.', 'O freguês está contente! E foi você que ganhou essa venda.'],
          B1: ['Le client part content : c’est ta première vente. Je l’écris dans ton cahier, à côté du tampon !', 'O freguês sai contente: é a sua primeira venda. Anoto no seu caderno, ao lado do carimbo!'],
        })],
      },
    ],
  }

  // Capítulo 4: encomenda cruzada — um velho livro de pão para a Madame Roux (ela responde na padaria).
  const henri_colis: DialogNode = {
    curriculo: ['fr.can.descrever', 'fr.gram.adjetivos', 'fr.can.dedicar'],
    lines: [
      fala({
        A1: ['Madame Roux m’a demandé un vieux livre.', 'A Madame Roux me pediu um livro antigo.'],
        A2: ['Madame Roux m’a fait une demande : un vieux livre de cuisine.', 'A Madame Roux me fez um pedido: um livro de cozinha antigo.'],
        B1: ['Madame Roux m’a fait une demande spéciale : un vieux livre de cuisine, comme celui de sa mère.', 'A Madame Roux me fez um pedido especial: um livro de cozinha antigo, como o da mãe dela.'],
      }),
      fala({
        A1: ['Je l’ai retrouvé ! « Le pain d’Alsace ».', 'Encontrei! « Le pain d’Alsace ».'],
        A2: ['Je l’ai retrouvé dans la caisse : « Le pain d’Alsace », très ancien.', 'Encontrei na caixa: « Le pain d’Alsace », bem antigo.'],
        B1: ['Je l’ai retrouvé au fond de la caisse : « Le pain d’Alsace », avec des pages écrites à la main.', 'Encontrei no fundo da caixa: « Le pain d’Alsace », com páginas escritas à mão.'],
      }),
      fala({
        A1: ['Aucun prix : c’est un cadeau pour elle.', 'Preço nenhum: é um presente para ela.'],
        A2: ['Je ne demande pas de prix : c’est un cadeau pour elle.', 'Não peço preço nenhum: é um presente para ela.'],
        B1: ['Je ne lui demande aucun prix : elle me donne du pain depuis vingt ans, c’est un cadeau.', 'Não cobro preço nenhum: ela me dá pão há vinte anos, é um presente.'],
      }),
      fala({
        A1: ['Tu le portes à qui ?', 'Você leva para quem?'],
        A2: ['Tu peux le porter ? Tu le donnes à qui ?', 'Você pode levar? Vai entregar para quem?'],
        B1: ['Tu peux le porter pour moi ? D’abord, tu le donnes à qui ?', 'Você pode levar para mim? Primeiro me diga: vai entregar para quem?'],
      }),
    ],
    choices: [
      {
        de: p(n, 'À Théo, sur le quai.', 'Je le donne à Théo, sur le quai.', 'Je le donne à Théo, au bord de l’Ill.'),
        pt: p(n, 'Ao Théo, no cais.', 'Entrego ao Théo, no cais.', 'Entrego ao Théo, à beira do Ill.'),
        ok: false,
        reply: [fala({
          A1: ['À Théo ? Non ! Lui, c’est la musique.', 'Ao Théo? Não! Ele é a música.'],
          A2: ['À Théo ? Non, Théo fait de la musique, pas du pain !', 'Ao Théo? Não, o Théo faz música, não pão!'],
          B1: ['À Théo ? Mais non : Théo fait de la musique, pas du pain ! Lis encore le titre.', 'Ao Théo? Que nada: o Théo faz música, não pão! Releia o título.'],
        })],
      },
      {
        de: p(n, 'À Madame Roux, à la boulangerie.', 'Je le porte à Madame Roux, à la boulangerie.', 'Je le porte tout de suite à Madame Roux, à la boulangerie.'),
        pt: p(n, 'À Madame Roux, na padaria.', 'Levo à Madame Roux, na padaria.', 'Levo agora mesmo à Madame Roux, na padaria.'),
        ok: true,
        producoes: ['Je le porte à Madame Roux.', 'C’est pour Madame Roux.', 'À la boulangerie !', 'Je vais chez Madame Roux.'],
        set: ['henri:colis-roux'],
        effect: 'fechar',
        reward: { xp: 15, jobXp: 5 },
        reply: [fala({
          A1: ['Merci ! Tu lui dis : « De la part d’Henri. »', 'Obrigado! Diga a ela: « Da parte do Henri. »'],
          A2: ['Merci ! Tu lui dis bien : « De la part d’Henri, le bouquiniste. »', 'Obrigado! Diga bem a ela: « Da parte do Henri, o bouquiniste. »'],
          B1: ['Merci ! Tu lui dis simplement : « De la part d’Henri. » Elle va comprendre tout de suite.', 'Obrigado! Diga a ela simplesmente: « Da parte do Henri. » Ela vai entender na hora.'],
        })],
      },
    ],
  }

  return { henri_dia, henri_sans_aide, henri_caisse, henri_gutenberg, henri_cadeau, henri_colis }
}

/** A Madame Roux recebe o livro do Henri (capítulo `antes` na padaria; grava `roux:colis-henri`, lido pelo Henri). */
function rouxColis(n: Level): Dialog {
  const fala = (t: Txt, cond?: Line['if']) => linha(n, 'roux', t, cond)
  return {
    roux_colis_henri: {
      curriculo: ['fr.can.descrever', 'fr.gram.adjetivos'],
      lines: [
        fala({
          A1: ['Oh ! Un livre ? Pour moi ?', 'Oh! Um livro? Para mim?'],
          A2: ['Oh ! Un vieux livre ? C’est pour moi ?', 'Oh! Um livro antigo? É para mim?'],
          B1: ['Oh ! Un vieux livre dans du papier ? C’est vraiment pour moi ?', 'Oh! Um livro antigo num papel? É mesmo para mim?'],
        }),
        fala({
          A1: ['« Le pain d’Alsace »… Le livre de ma mère !', '« Le pain d’Alsace »… O livro da minha mãe!'],
          A2: ['« Le pain d’Alsace »… Ma mère avait le même livre !', '« Le pain d’Alsace »… Minha mãe tinha o mesmo livro!'],
          B1: ['« Le pain d’Alsace »… Ma mère avait exactement ce livre : j’ai appris le métier avec ces pages.', '« Le pain d’Alsace »… Minha mãe tinha exatamente este livro: aprendi o ofício com estas páginas.'],
        }),
        fala({
          A1: ['C’est un cadeau de qui ?', 'É presente de quem?'],
          A2: ['Qui m’envoie ce beau cadeau ?', 'Quem me manda este presente tão bonito?'],
          B1: ['Mais qui m’envoie un si beau cadeau ?', 'Mas me diga, quem me manda um presente tão bonito?'],
        }),
      ],
      choices: [
        {
          de: p(n, 'De la part de Joris.', 'C’est de la part de Joris.', 'C’est de la part de Joris, le charpentier.'),
          pt: p(n, 'Da parte do Joris.', 'É da parte do Joris.', 'É da parte do Joris, o carpinteiro.'),
          ok: false,
          reply: [fala({
            A1: ['Joris ? Non, lui, c’est le bois !', 'O Joris? Não, ele é a madeira!'],
            A2: ['Joris ? Non, Joris travaille le bois, pas les livres !', 'O Joris? Não, o Joris trabalha a madeira, não os livros!'],
            B1: ['Joris ? Non, Joris travaille le bois sur les toits : les vieux livres, c’est une autre personne.', 'O Joris? Não, o Joris trabalha a madeira nos telhados: os livros antigos são de outra pessoa.'],
          })],
        },
        {
          de: p(n, 'De la part d’Henri.', 'C’est de la part d’Henri, le bouquiniste.', 'C’est de la part d’Henri, le bouquiniste : un cadeau.'),
          pt: p(n, 'Da parte do Henri.', 'É da parte do Henri, o livreiro.', 'É da parte do Henri, o livreiro: um presente.'),
          ok: true,
          producoes: ['De la part d’Henri.', 'C’est un cadeau d’Henri.', 'Henri vous donne ce livre.'],
          effect: 'fechar',
          reward: { item: 'pain', friend: 'Roux' },
          reply: [fala({
            A1: ['Henri ! Merci ! Un pain pour vous.', 'Henri! Obrigada! Um pão para você.'],
            A2: ['Henri ! Quel cœur ! Voilà un pain pour vous, et merci.', 'Henri! Que coração! Tome, um pão para você, e obrigada.'],
            B1: ['Henri ! Quel cœur, cet homme ! Voilà un pain pour vous, et vous lui dites merci de ma part.', 'Henri! Que coração, esse homem! Tome, um pão para você, e agradeça a ele por mim.'],
          })],
        },
      ],
    },
  }
}

export const HENRI_CAPS: Record<Level, Dialog> = {
  A1: { ...cenas('A1'), ...rouxColis('A1') },
  A2: { ...cenas('A2'), ...rouxColis('A2') },
  B1: { ...cenas('B1'), ...rouxColis('B1') },
}

/**
 * Ecos do aprendiz e da carta do Joris na praça (linhas a mais em roux_oi e theo_pos_bis):
 * consequência de `joris:strasbourg` e dos capítulos do Henri, e falas `rev:` das palavras do Henri em outra boca.
 */
export function ecosHenri(n: Level): { roux: Line[]; theo: Line[] } {
  const roux = (t: Txt, cond: Line['if']) => linha(n, 'roux', t, cond)
  const theo = (t: Txt, cond: Line['if']) => linha(n, 'theo', t, cond)
  return {
    roux: [
      roux({
        A1: ['Vous avez vu le toit de Joris ?', 'Você viu o telhado do Joris?'],
        A2: ['Joris dit que vous êtes monté voir son toit !', 'O Joris diz que você foi ver o telhado dele!'],
        B1: ['Joris m’a raconté que vous êtes allé voir son toit : il était fier comme un enfant.', 'O Joris me contou que você foi ver o telhado dele: estava orgulhoso feito criança.'],
      }, ['joris:strasbourg', '!roux:colis-henri']),
      roux({
        A1: ['Vous avez vu la gravure de Gutenberg ?', 'Você viu a gravura do Gutenberg?'],
        A2: ['Henri m’a parlé de vous et de sa gravure de Gutenberg : quelle histoire !', 'O Henri me falou de você e da gravura do Gutenberg: que história!'],
        B1: ['Henri m’a dit que vous avez lu avec lui la page sur Gutenberg : vous apprenez vite.', 'O Henri me disse que você leu com ele a página sobre o Gutenberg: você aprende rápido.'],
      }, ['henri:gutenberg', '!henri:colis-roux']),
      roux({
        A1: ['Henri a une page très ancienne, vous savez.', 'O Henri tem uma página muito antiga, sabia?'],
        A2: ['Henri garde une page très ancienne sous sa table.', 'O Henri guarda uma página muito antiga debaixo da banca.'],
        B1: ['Henri garde une page très ancienne sous sa table : il ne la montre qu’aux amis.', 'O Henri guarda uma página muito antiga debaixo da banca: só mostra aos amigos.'],
      }, 'rev:page'),
      roux({
        A1: ['Pour un cadeau, Henri a toujours une idée.', 'Para um presente, o Henri sempre tem uma ideia.'],
        A2: ['Pour un cadeau, Henri trouve toujours le bon livre.', 'Para um presente, o Henri sempre acha o livro certo.'],
        B1: ['Quand je cherche un cadeau, je passe chez Henri : il trouve toujours le livre juste.', 'Quando procuro um presente, passo no Henri: ele sempre acha o livro certo.'],
      }, 'rev:cadeau'),
    ],
    theo: [
      theo({
        A1: ['Joris dit que tu aimes son toit !', 'O Joris diz que você gosta do telhado dele!'],
        A2: ['Joris m’a dit : tu es venu voir son toit samedi !', 'O Joris me disse: você foi ver o telhado dele no sábado!'],
        B1: ['Joris m’a raconté que tu es venu voir son toit samedi : il veut me le montrer aussi.', 'O Joris me contou que você foi ver o telhado dele no sábado: quer me mostrar também.'],
      }, 'joris:strasbourg'),
      theo({
        A1: ['Tu as choisi un cadeau pour un client ?', 'Você escolheu um presente para um freguês?'],
        A2: ['Henri dit que tu as choisi un cadeau pour un client !', 'O Henri diz que você escolheu um presente para um freguês!'],
        B1: ['Henri raconte partout que tu as vendu ton premier livre, un cadeau pour un enfant !', 'O Henri conta para todo mundo que você vendeu seu primeiro livro, um presente para uma criança!'],
      }, 'henri:cadeau-choisi'),
      theo({
        A1: ['Tu as trouvé le mot sans aide, chez Henri !', 'Você achou a palavra sem ajuda, no Henri!'],
        A2: ['Henri dit que tu as trouvé le mot sans aide !', 'O Henri diz que você achou a palavra sem ajuda!'],
        B1: ['Henri m’a dit que tu as trouvé le mot sans aucune aide : bravo, voyageur !', 'O Henri me disse que você achou a palavra sem ajuda nenhuma: bravo, viajante!'],
      }, 'henri:sans-aide'),
      theo({
        A1: ['Gutenberg et l’imprimerie, ici, à Strasbourg !', 'Gutenberg e a imprensa, aqui, em Estrasburgo!'],
        A2: ['Tu sais ? Gutenberg a pensé à l’imprimerie ici, à Strasbourg.', 'Sabia? O Gutenberg pensou na imprensa aqui, em Estrasburgo.'],
        B1: ['Tu sais que Gutenberg a pensé à l’imprimerie ici, à Strasbourg ? Sans lui, pas de livres de musique !', 'Sabia que o Gutenberg pensou na imprensa aqui, em Estrasburgo? Sem ele, nada de livros de música!'],
      }, 'rev:imprimerie'),
      theo({
        A1: ['Henri a beaucoup de clients le samedi.', 'O Henri tem muitos fregueses no sábado.'],
        A2: ['Le samedi, Henri a plus de clients que moi !', 'No sábado, o Henri tem mais fregueses do que eu!'],
        B1: ['Le samedi, Henri a plus de clients que moi : les gens achètent des livres, pas des valses.', 'No sábado, o Henri tem mais fregueses do que eu: as pessoas compram livros, não valsas.'],
      }, 'rev:client'),
    ],
  }
}

/** O ofício do aprendiz no caderno de viagem (abre com a dedicatória e fecha quando a Roux recebe o livro). */
export const FIOS_HENRI: Fio[] = [
  {
    id: 'metier-henri', titulo: 'O ofício do bouquiniste', abre: 'henri:apprenti',
    etapas: [
      { feito: 'henri:caisse', objetivo: 'Volte outro dia ao Henri: uma caixa de livros antigos espera', onde: 'banca do Henri' },
      { feito: 'henri:gutenberg', objetivo: 'O Henri quer mostrar uma gravura antiga', onde: 'banca do Henri' },
      { feito: 'henri:cadeau', objetivo: 'Ajude um freguês a escolher um presente', onde: 'banca do Henri' },
      { feito: 'henri:colis-roux', objetivo: 'O Henri tem uma encomenda para alguém da praça', onde: 'banca do Henri' },
      { feito: 'roux:colis-henri', objetivo: 'Leve o livro do Henri à Madame Roux', onde: 'Boulangerie Roux, na praça da catedral' },
    ],
  },
]
