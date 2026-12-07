// Capítulos cotidianos, consequência cruzada com a Roux e cena semGlosa do Théo (Quai de l’Ill, Strasbourg).
// Só dados (T-06), mesmos nós em A1/A2/B1. Théo trata o herói por "tu".
// Palavras-alvo novas (frente Théo): le temps, le soleil, la pluie, le pont.
// Reuso de sementes e vozes: apprendre, la rivière, la boulangerie, le bouquiniste, le charpentier,
// la gare, le toit, le métier, bienvenue, est-ce que, s’il vous plaît.
import type { Choice, Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>

const p = (n: Level, a1: string, a2: string, b1: string) => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

function cenas(n: Level): Dialog {
  const fala = (t: Txt, cond?: Line['if']): Line => ({ who: 'theo', de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })

  // Conversa 1 do Théo: o tempo e as estações à beira da rivière l’Ill.
  const theo_meteo: DialogNode = {
    curriculo: ['fr.can.tempo', 'fr.can.preferencias', 'fr.gram.il-y-a'],
    lines: [
      fala({
        A1: ['Ici, le temps change très vite !', 'Aqui, o tempo muda muito rápido!'],
        A2: ['Au bord de la rivière, le temps change souvent pendant la journée !', 'À beira do rio, o tempo muda com frequência durante o dia!'],
        B1: ['Au bord de la rivière, le temps change tellement vite qu’on peut voir deux saisons le même jour.', 'À beira do rio, o tempo muda tão rápido que dá para ver duas estações no mesmo dia.'],
      }),
      fala({
        A1: ['Le vent est froid, puis le soleil arrive.', 'O vento está frio, depois chega o sol.'],
        A2: ['Le matin, le vent est frais, puis le soleil arrive vers midi.', 'De manhã o vento é fresco, depois o sol chega perto do meio-dia.'],
        B1: ['Le matin, le vent froid passe sur l’eau, puis le soleil revient chauffer les pierres vers midi.', 'De manhã o vento frio passa na água, depois o sol volta a aquecer as pedras perto do meio-dia.'],
      }),
      fala({
        A1: ['En hiver, il fait froid. La nuit vient tôt.', 'No inverno faz frio e escurece cedo.'],
        A2: ['En hiver, la pluie et le froid arrivent vite, mais l’été est chaud !', 'No inverno, a chuva e o frio chegam rápido, mas o verão é quente!'],
        B1: ['En hiver, la nuit tombe tôt avec la pluie ou la neige, alors qu’en été on reste dehors jusqu’au soir.', 'No inverno a noite cai cedo com chuva ou neve, enquanto no verão ficamos lá fora até tarde.'],
      }),
    ],
    choices: [
      {
        de: p(n, 'Il fait toujours chaud ici ?', 'Le soleil brille donc toute l’année ?', 'Est-ce qu’il fait toujours sec et chaud à Strasbourg ?'),
        pt: p(n, 'Sempre faz calor aqui?', 'Então o sol brilha o ano inteiro?', 'É sempre seco e quente em Estrasburgo?'),
        ok: false,
        reply: [fala({
          A1: ['Non ! En hiver, il y a la pluie !', 'Não! No inverno há chuva!'],
          A2: ['Non ! Il y a la pluie, le vent et le froid en hiver.', 'Não! Tem chuva, vento e frio no inverno.'],
          B1: ['Non, pas du tout ! Chaque saison a son caractère : soleil fort en été, pluie et vent froid en hiver.', 'Não, de jeito nenhum! Cada estação tem seu caráter: sol forte no verão, chuva e vento frio no inverno.'],
        })],
      },
      {
        de: p(n, 'Quelle saison préfères-tu ?', 'Quelle saison est la meilleure pour jouer ?', 'Quelle saison préfères-tu pour jouer au bord de l’eau ?'),
        pt: p(n, 'Qual estação você prefere?', 'Qual é a melhor estação para tocar?', 'Qual estação você prefere para tocar à beira da água?'),
        ok: true,
        info: true,
        reply: [fala({
          A1: ['Le printemps ! Le ciel est clair.', 'A primavera! O céu fica limpo.'],
          A2: ['Le printemps ! Il fait assez doux, ni trop chaud ni trop froid.', 'A primavera! Faz bem ameno, nem quente demais nem frio demais.'],
          B1: ['Le printemps, sans hésiter : l’air est doux, les arbres retrouvent leurs feuilles et la lumière devient claire.', 'A primavera, sem hesitar: o ar é suave, as árvores recuperam as folhas e a luz fica límpida.'],
        })],
      },
      {
        de: p(n, 'J’aime le soleil près de la rivière !', 'J’aime bien le soleil et le temps doux.', 'Je préfère aussi le soleil doux du printemps au bord de l’Ill.'),
        pt: p(n, 'Eu gosto do sol perto do rio!', 'Gosto do sol e do tempo ameno.', 'Também prefiro o sol suave da primavera à beira do Ill.'),
        ok: true,
        producoes: ['J’aime le soleil !', 'Le temps est beau près de la rivière.', 'J’aime le printemps et le soleil.', 'Pas de pluie, juste du soleil !'],
        set: ['theo:meteo'],
        effect: 'fechar',
        reward: { xp: 10, friend: 'Théo' },
        rewardOnce: 'theo:meteo:xp',
        reply: [fala({
          A1: ['Moi aussi ! Parce que la pluie donne froid !', 'Eu também! Porque a chuva dá frio!'],
          A2: ['Moi aussi ! Quand il y a du soleil, je peux jouer des heures.', 'Eu também! Quando tem sol, posso tocar por horas.'],
          B1: ['Moi aussi ! Avec le soleil, l’accordéon reste au sec et les gens s’arrêtent beaucoup plus souvent.', 'Eu também! Com o sol, o acordeão fica seco e as pessoas param com muito mais frequência.'],
        })],
      },
    ],
  }

  // Conversa 2 do Théo: passeio pela Petite France e Ponts Couverts (direções, pontes, água, casas).
  const theo_promenade: DialogNode = {
    curriculo: ['fr.can.localizar', 'fr.can.transporte', 'fr.gram.querer'],
    lines: [
      fala({
        A1: ['Tu veux marcher vers la Petite France ?', 'Quer caminhar rumo à Petite France?'],
        A2: ['Tu dois vraiment suivre la rivière jusqu’au quartier de la Petite France.', 'Você precisa mesmo seguir o rio até o bairro da Petite France.'],
        B1: ['Si tu as un moment libre, tu dois absolument suivre la rivière à pied jusqu’à la Petite France.', 'Se tiver um tempo livre, você precisa mesmo seguir o rio a pé até a Petite France.'],
      }),
      fala({
        A1: ['Passe devant le bouquiniste, puis à gauche.', 'Passe diante do livreiro, depois à esquerda.'],
        A2: ['Tu passes devant le bouquiniste, à gauche, puis tu suis la longue rue.', 'Você passa diante do livreiro, à esquerda, depois segue a rua longa.'],
        B1: ['Depuis le centre, passe devant le bouquiniste, tourne à gauche puis suis la rue étroite entre les maisons de bois.', 'Do centro, passe diante do livreiro, vire à esquerda e siga a rua estreita entre as casas de madeira.'],
      }),
      fala({
        A1: ['Là, la vue du vieux pont est belle.', 'Ali, a vista da ponte antiga é linda.'],
        A2: ['Entre les vieilles maisons, chaque grand pont en pierre offre une belle vue.', 'Entre as casas antigas, cada grande ponte de pedra oferece uma vista linda.'],
        B1: ['Là, chaque ancien pont de pierre traverse l’eau entre les tours : on voit les toits et la cathédrale en haut.', 'Ali, cada ponte antiga de pedra atravessa a água entre as torres: veem-se os telhados e a catedral lá no alto.'],
      }),
    ],
    choices: [
      {
        de: p(n, 'C’est à droite vers la gare ?', 'Je dois prendre à droite vers la gare ?', 'Il faut donc partir à droite derrière la gare ?'),
        pt: p(n, 'É à direita rumo à estação?', 'Devo virar à direita rumo à estação?', 'Então é preciso ir à direita atrás da estação?'),
        ok: false,
        reply: [fala({
          A1: ['Non, à gauche ! La gare est derrière.', 'Não, à esquerda! A estação fica atrás.'],
          A2: ['Non, prends à gauche ! Si tu vas à droite, tu retrouves la gare.', 'Não, vá à esquerda! Se for à direita, você volta para a estação.'],
          B1: ['Non, à gauche ! À droite tu pars vers la gare : pour les ponts et les maisons d’eau, c’est à gauche.', 'Não, à esquerda! À direita você vai para a estação: para as pontes e casas sobre a água, é à esquerda.'],
        })],
      },
      {
        de: p(n, 'Est-ce que c’est loin d’ici ?', 'C’est loin à pied depuis la place ?', 'Combien de temps faut-il pour faire le tour à pied ?'),
        pt: p(n, 'É longe daqui?', 'É longe a pé desde a praça?', 'Quanto tempo se leva para dar a volta a pé?'),
        ok: true,
        info: true,
        reply: [fala({
          A1: ['Non ! Dix minutes à pied seulement.', 'Não! Só dez minutos a pé.'],
          A2: ['Pas loin du tout : dix minutes à pied, sous les arbres du quai.', 'Nada longe: dez minutos a pé, sob as árvores do cais.'],
          B1: ['Dix minutes à pied seulement : en marchant sous les arbres du quai, tu arrives droit devant les trois tours.', 'Só dez minutos a pé: caminhando sob as árvores do cais, você chega direto diante das três torres.'],
        })],
      },
      {
        de: p(n, 'Merci ! Je cherche le pont et les toits.', 'Super ! Je vais voir les ponts et la carte.', 'Merci pour le conseil ! Je vais traverser le pont et regarder les vieux toits.'),
        pt: p(n, 'Obrigado! Vou procurar a ponte e os telhados.', 'Legal! Vou ver as pontes e o mapa.', 'Obrigado pelo conselho! Vou atravessar a ponte e olhar os telhados antigos.'),
        ok: true,
        producoes: ['Je regarde la carte et le toit.', 'Je vais voir le vieux pont.', 'Où est le bouquiniste sur la carte ?', 'Merci pour ton conseil !'],
        set: ['theo:promenade'],
        effect: 'fechar',
        reward: { xp: 10, friend: 'Théo' },
        rewardOnce: 'theo:promenade:xp',
        reply: [fala({
          A1: ['Bonne route ! Regarde en haut les toits !', 'Bom passeio! Olhe para o alto os telhados!'],
          A2: ['Bonne route ! Regarde bien en haut les vieux toits et les tours.', 'Bom passeio! Olhe bem para o alto os telhados antigos e as torres.'],
          B1: ['Bon tour ! N’oublie pas de lever la tête vers les grands toits anciens quand tu passes sur le pont.', 'Bom passeio! Não esqueça de levantar a cabeça para os grandes telhados antigos quando passar sobre a ponte.'],
        })],
      },
    ],
  }

  // Conversa 3 do Théo: música de domingo, amigos e família no cais.
  const theo_dimanche: DialogNode = {
    curriculo: ['fr.can.lazer'],
    lines: [
      fala({
        A1: ['Dimanche, mes amis viennent sur le quai !', 'No domingo, meus amigos vêm ao cais!'],
        A2: ['Le dimanche, plusieurs amis et quelques familles viennent chanter sur le quai.', 'No domingo, vários amigos e algumas famílias vêm cantar no cais.'],
        B1: ['Le dimanche, plusieurs amis et beaucoup de familles nous rejoignent sur le quai pour jouer et chanter ensemble.', 'No domingo, vários amigos e muitas famílias se juntam a nós no cais para tocar e cantar juntos.'],
      }),
      fala({
        A1: ['Chacun peut apprendre une chanson ensemble.', 'Cada um pode aprender uma canção junto.'],
        A2: ['Jeunes et vieux frappent dans leurs mains : c’est un vrai moment de fête.', 'Jovens e velhos batem palmas: é um verdadeiro momento de festa.'],
        B1: ['Certains apprennent une chanson nouvelle, d’autres suivent le rythme avec leurs mains : personne ne reste à part.', 'Alguns aprendem uma canção nova, outros acompanham o ritmo com as mãos: ninguém fica de fora.'],
      }),
      fala({
        A1: ['Même le charpentier vient parfois nous voir !', 'Até o carpinteiro vem às vezes nos ver!'],
        A2: ['Ainsi, chaque dimanche devient différent : parfois même le charpentier passe nous écouter.', 'Assim, cada domingo fica diferente: às vezes até o carpinteiro passa para nos ouvir.'],
        B1: ['Cela permet de créer un lien vrai dans le quartier : même le charpentier passe parfois nous écouter avant de partir.', 'Isso permite criar um laço verdadeiro no bairro: até o carpinteiro passa às vezes para nos ouvir antes de partir.'],
      }),
    ],
    choices: [
      {
        de: p(n, 'Il faut payer un gros prix ?', 'Le concert de dimanche coûte cher ?', 'Est-ce qu’il faut payer un droit d’entrée pour ce concert ?'),
        pt: p(n, 'Tem que pagar um preço alto?', 'O concerto de domingo é caro?', 'É preciso pagar ingresso para esse concerto?'),
        ok: false,
        reply: [fala({
          A1: ['Non, rien ! Bienvenue sans payer !', 'Não, nada! Bem-vindo sem pagar!'],
          A2: ['Non, aucun prix ! Ici, tout le monde est bienvenue sans rien payer.', 'Não, preço nenhum! Aqui todo mundo é bem-vindo sem pagar nada.'],
          B1: ['Aucun prix ! La musique au bord de l’eau ne se vend pas : je joue de la musique pour le plaisir du cœur.', 'Preço nenhum! Música à beira da água não se vende: eu toco música pelo prazer do coração.'],
        })],
      },
      {
        de: p(n, 'C’est difficile d’apprendre l’accordéon ?', 'Comment as-tu appris ce métier de musique ?', 'Est-ce que tu donnes parfois un conseil à ceux qui commencent ?'),
        pt: p(n, 'É difícil aprender acordeão?', 'Como você aprendeu esse ofício musical?', 'Você às vezes dá conselhos a quem está começando?'),
        ok: true,
        info: true,
        reply: [fala({
          A1: ['Au début, oui ! Puis ça devient facile.', 'No começo, sim! Depois fica fácil.'],
          A2: ['Au début, les deux mains semblent trop difficiles, puis on trouve le bon rythme !', 'No começo as duas mãos parecem difíceis demais, depois a gente acha o bom ritmo!'],
          B1: ['Au début, il faut beaucoup de patience pour mettre les deux mains ensemble, mais ensuite on ne perd jamais le goût du jeu.', 'No começo é preciso muita paciência para juntar as duas mãos, mas depois nunca se perde o gosto de tocar.'],
        })],
      },
      {
        de: p(n, 'J’arrive dimanche pour l’accordéon !', 'Je viens dimanche écouter ton accordéon !', 'Compte sur moi dimanche : j’ai vraiment hâte d’entendre ton accordéon sur le quai !'),
        pt: p(n, 'Eu chego no domingo para o acordeão!', 'Vou ouvir seu acordeão no domingo!', 'Conte comigo no domingo: estou ansioso para ouvir seu acordeão no cais!'),
        ok: true,
        producoes: ['J’aime ton accordéon !', 'Je viens dimanche écouter l’accordéon.', 'À dimanche avec l’accordéon !', 'Nous jouons ensemble dimanche !'],
        set: ['theo:dimanche'],
        effect: 'fechar',
        reward: { xp: 10, friend: 'Théo' },
        rewardOnce: 'theo:dimanche:xp',
        reply: [fala({
          A1: ['Très bien, à dimanche ! Bienvenue dans le groupe !', 'Muito bem, até domingo! Bem-vindo ao grupo!'],
          A2: ['Alors à dimanche ! On va passer un vrai bon moment ensemble.', 'Então até domingo! Vamos passar um ótimo momento juntos.'],
          B1: ['Alors à dimanche ! Tu verras : quand tout le groupe joue ensemble, même un mauvais jour devient meilleur.', 'Então até domingo! Você vai ver: quando o grupo inteiro toca junto, até um dia ruim fica melhor.'],
        })],
      },
    ],
  }

  // Capítulo cruzado: o recado da Madame Roux (aberto pelo estojo quando `roux:recado-theo` está ativo).
  const theo_recado_roux: DialogNode = {
    curriculo: ['fr.can.cumprimentar', 'fr.can.marcar-encontro'],
    lines: [
      fala({
        A1: ['Salut ! Tu viens de la boulangerie ?', 'Oi! Você vem da padaria?'],
        A2: ['Salut ! Tu arrives vite de la boulangerie : Madame Roux a un projet ?', 'Oi! Você chega rápido da padaria: a Madame Roux tem um projeto?'],
        B1: ['Salut ! Vu ta mine joyeuse en sortant de la boulangerie, Madame Roux t’a confié une mission ?', 'Oi! Pela sua cara alegre saindo da padaria, a Madame Roux te deu uma missão?'],
      }),
      fala({
        A1: ['Est-ce qu’elle veut de la musique ?', 'Ela quer música?'],
        A2: ['Une table de pain et de café dimanche ! À quelle heure je dois venir ?', 'Uma mesa de pão e café no domingo! A que horas eu devo ir?'],
        B1: ['Une grande table de pain chaud et de café devant sa porte dimanche ! Est-ce qu’elle a dit à quelle heure je commence ?', 'Uma mesa grande de pão quente e café na porta dela no domingo! Ela disse a que horas eu começo?'],
      }),
    ],
    choices: [
      {
        de: p(n, 'À deux heures de la nuit.', 'Elle t’attend à deux heures de la nuit.', 'Elle m’a demandé de te dire : deux heures de la nuit.'),
        pt: p(n, 'Às duas horas da madrugada.', 'Ela espera você às duas da madrugada.', 'Ela me pediu para dizer: duas da madrugada.'),
        ok: false,
        reply: [fala({
          A1: ['La nuit ? Non ! Quelle heure le matin ?', 'À noite? Não! Que horas de manhã?'],
          A2: ['La nuit ? Tout le monde dort ! Donne la vraie heure du matin !', 'À noite? Todo mundo dorme! Dê a hora certa da manhã!'],
          B1: ['En pleine nuit ? Les voisins vont nous jeter de l’eau ! Allons, quelle est la vraie heure du matin ?', 'No meio da noite? Os vizinhos vão jogar água na gente! Vamos lá, qual é a hora certa da manhã?'],
        })],
      },
      {
        de: p(n, 'Tu viens même sous la pluie ?', 'Et si la pluie tombe dimanche matin ?', 'Est-ce que tu joues aussi si le temps change et qu’il y a de la pluie ?'),
        pt: p(n, 'Você vem mesmo na chuva?', 'E se chover domingo de manhã?', 'Você também toca se o tempo mudar e chover?'),
        ok: true,
        info: true,
        reply: [fala({
          A1: ['Oui ! Sous le toit de la porte !', 'Sim! Sob o telhado da porta!'],
          A2: ['Oui, sans souci ! Sous le petit toit devant la boulangerie, on reste au sec.', 'Sim, sem problema! Sob o telhadinho na frente da padaria, a gente fica seco.'],
          B1: ['Bien sûr ! Si la pluie tombe, on se met sous le petit toit de la boulangerie : elle ne nous arrête jamais.', 'Claro! Se a chuva cair, ficamos sob o telhadinho da padaria: ela nunca nos para.'],
        })],
      },
      {
        de: p(n, 'Bonjour ! Dimanche à dix heures, devant la porte.', 'Bonjour de Madame Roux ! Dimanche à dix heures.', 'Bonjour de la part de Madame Roux ! Elle t’attend dimanche à dix heures avec ton accordéon.'),
        pt: p(n, 'Bom dia! Domingo às dez horas, na frente da porta.', 'Cumprimentos da Madame Roux! Domingo às dez horas.', 'Cumprimentos da Madame Roux! Ela espera você domingo às dez com seu acordeão.'),
        ok: true,
        producoes: ['Bonjour ! Dimanche à dix heures.', 'Madame Roux t’attend à dix heures avec l’accordéon.', 'Dimanche à dix heures devant la boulangerie.', 'Bonjour de Madame Roux !'],
        set: ['theo:recado-ok'],
        effect: 'fechar',
        reward: { xp: 15, friend: 'Théo' },
        rewardOnce: 'theo:recado-ok:xp',
        reply: [fala({
          A1: ['D’accord ! Dix heures ! Dis oui pour moi !', 'Combinado! Dez horas! Diga sim por mim!'],
          A2: ['Compte sur moi pour dix heures ! Va vite donner ma réponse à Madame Roux !', 'Conte comigo para as dez horas! Vá rápido dar minha resposta à Madame Roux!'],
          B1: ['C’est promis, je serai là à dix heures avec mon accordéon ! Cours prévenir Madame Roux que j’accepte.', 'Prometido, estarei lá às dez horas com meu acordeão! Corra avisar a Madame Roux que eu aceito.'],
        })],
      },
    ],
  }

  // Cena sem tradução (`semGlosa: true`) no cais do Théo:
  // Pede `le pont` sem jamais dizer `pont`/`ponts` nas falas nem nas opções visíveis.
  const theo_sans_aide: DialogNode = {
    curriculo: ['fr.can.transporte', 'fr.gram.etre'],
    semGlosa: true,
    lines: [
      fala({
        A1: ['Très bien, sans aide !', 'Muito bem, sem ajuda!'],
        A2: ['Très bien, on essaie sans aide au bord de la rivière !', 'Muito bem, vamos tentar sem ajuda à beira do rio!'],
        B1: ['D’accord, essayons sans aucune aide : je suis sûr que tu connais ce mot.', 'Tudo bem, vamos tentar sem ajuda nenhuma: tenho certeza de que você conhece esta palavra.'],
      }),
      fala({
        A1: ['On passe sur la rivière à pied.', 'A gente passa sobre o rio a pé.'],
        A2: ['C’est en pierre, sur l’eau, pour passer de l’autre côté.', 'É de pedra, sobre a água, para passar para o outro lado.'],
        B1: ['Il est en pierre ancienne, il traverse l’eau d’une maison à l’autre vers la Petite France.', 'É de pedra antiga, atravessa a água de uma casa a outra rumo à Petite France.'],
      }),
      fala({
        A1: ['C’est en pierre. C’est quoi ?', 'É de pedra. O que é?'],
        A2: ['Comment s’appelle ce lieu en pierre sur la rivière ?', 'Como se chama esse lugar de pedra sobre o rio?'],
        B1: ['Alors, sans traduire : quel mot désigne cette construction de pierre sur la rivière ?', 'Então, sem traduzir: que palavra designa essa construção de pedra sobre o rio?'],
      }),
    ],
    choices: [
      {
        de: 'Un croissant !',
        pt: 'Um croissant!',
        ok: false,
        reply: [fala({
          A1: ['Un croissant sur la rivière ? Non !', 'Um croissant sobre o rio? Não!'],
          A2: ['Un croissant en pierre ? Non ! Quelque chose pour traverser la rivière.', 'Um croissant de pedra? Não! Algo para atravessar o rio.'],
          B1: ['Un croissant en pierre sur l’eau ? Haha, non ! Pense à ce qui traverse la rivière.', 'Um croissant de pedra sobre a água? Haha, não! Pense no que atravessa o rio.'],
        })],
      },
      {
        de: 'C’est le … !',
        pt: 'É a …!',
        ok: true,
        producoes: ['Le pont.', 'Un pont.', 'C’est le pont.', 'C’est un pont.', 'Sur le pont.', 'Le vieux pont.'],
        set: ['theo:sans-aide'],
        setIfDemonstrated: ['theo:sans-aide'],
        effect: 'fechar',
        reply: [fala({
          A1: ['Oui, le pont ! Tu parles bien !', 'Sim, a ponte! Você fala bem!'],
          A2: ['Oui, le pont ! C’est bien le mot que je cherchais !', 'Sim, a ponte! É mesmo a palavra que eu procurava!'],
          B1: ['Exactement, le pont ! C’est le mot que je voulais te faire retrouver !', 'Exatamente, a ponte! É a palavra que eu queria que você lembrasse!'],
        })],
      },
      {
        de: 'Je ne sais plus.',
        pt: 'Não lembro mais.',
        ok: true,
        effect: 'fechar',
        reply: [fala({
          A1: ['Ce n’est rien : le pont !', 'Não tem problema: a ponte!'],
          A2: ['Ce n’est rien : c’est le pont ! Tu vas t’en souvenir demain.', 'Não tem problema: é a ponte! Você vai lembrar amanhã.'],
          B1: ['Ce n’est rien du tout : c’est le pont ! Maintenant que tu l’as revu, il va rester.', 'Não tem problema nenhum: é a ponte! Agora que você reviu, vai ficar.'],
        })],
      },
    ],
  }

  return { theo_meteo, theo_promenade, theo_dimanche, theo_recado_roux, theo_sans_aide }
}

export const THEO_CAPS: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/**
 * Ecos cruzados e falas `rev:` no estojo do Théo (`theo_pos_bis`):
 * trazem de volta as palavras da Madame Roux (`pain`, `matin`, `heure`, `prix`) e `pont` (que esconde o convite semGlosa).
 */
export const ECOS_ROUX_THEO: Record<Level, Line[]> = {
  A1: [
    { who: 'theo', de: 'Le pain de Madame Roux sent bon !', pt: 'O pão da Madame Roux cheira bem!', if: 'rev:pain' },
    { who: 'theo', de: 'Le matin, la rivière est très calme.', pt: 'De manhã, o rio fica muito calmo.', if: 'rev:matin' },
    { who: 'theo', de: 'Quelle heure est-il ? Dix heures déjà ?', pt: 'Que horas são? Dez horas já?', if: 'rev:heure' },
    { who: 'theo', de: 'Ici, la musique n’a pas de prix !', pt: 'Aqui, a música não tem preço!', if: 'rev:prix' },
    { who: 'theo', de: 'Le vieux pont est beau au soleil !', pt: 'A ponte antiga fica linda ao sol!', if: 'rev:pont' },
    { who: 'theo', de: 'Madame Roux dit : tu viens chaque matin !', pt: 'A Madame Roux diz: você vem toda manhã!', if: 'roux:habitue' },
    { who: 'theo', de: 'Tu parles sans aide à la boulangerie !', pt: 'Você fala sem ajuda na padaria!', if: 'roux:sans-aide' },
    { who: 'theo', de: 'Madame Roux commence son travail si tôt !', pt: 'A Madame Roux começa o trabalho tão cedo!', if: 'roux:four' },
    { who: 'theo', de: 'Dimanche, on joue devant la boulangerie !', pt: 'No domingo tocamos diante da padaria!', if: 'roux:retour-theo' },
  ],
  A2: [
    { who: 'theo', de: 'Le pain chaud de Madame Roux sent bon jusqu’au quai !', pt: 'O pão quente da Madame Roux cheira bem até o cais!', if: 'rev:pain' },
    { who: 'theo', de: 'Le matin, la lumière sur la rivière est magnifique.', pt: 'De manhã, a luz sobre o rio é magnífica.', if: 'rev:matin' },
    { who: 'theo', de: 'À quelle heure passes-tu demain sur le quai ?', pt: 'A que horas você passa amanhã no cais?', if: 'rev:heure' },
    { who: 'theo', de: 'Un bon moment de musique, cela n’a pas de prix !', pt: 'Um bom momento de música não tem preço!', if: 'rev:prix' },
    { who: 'theo', de: 'Le vieux pont en pierre est splendide au soleil !', pt: 'A ponte antiga de pedra fica esplêndida ao sol!', if: 'rev:pont' },
    { who: 'theo', de: 'Madame Roux m’a dit que tu passes tous les matins !', pt: 'A Madame Roux me disse que você passa todas as manhãs!', if: 'roux:habitue' },
    { who: 'theo', de: 'Madame Roux m’a dit que tu as parlé sans aide !', pt: 'A Madame Roux me disse que você falou sem ajuda!', if: 'roux:sans-aide' },
    { who: 'theo', de: 'Madame Roux commence à quatre heures : quel courage !', pt: 'A Madame Roux começa às quatro horas: que coragem!', if: 'roux:four' },
    { who: 'theo', de: 'Vivement dimanche devant la boulangerie de Madame Roux !', pt: 'Mal posso esperar por domingo diante da padaria da Madame Roux!', if: 'roux:retour-theo' },
  ],
  B1: [
    { who: 'theo', de: 'Quand le vent tourne, on sent le pain chaud de Madame Roux jusqu’au bord de l’eau !', pt: 'Quando o vento vira, sente-se o pão quente da Madame Roux até a beira da água!', if: 'rev:pain' },
    { who: 'theo', de: 'Le matin, quand la ville commence à peine, la rivière reste presque silencieuse.', pt: 'De manhã, quando a cidade mal começa, o rio continua quase silencioso.', if: 'rev:matin' },
    { who: 'theo', de: 'Je ne regarde jamais l’heure quand je joue : ce sont les cloches qui me préviennent.', pt: 'Nunca olho a hora quando toco: são os sinos que me avisam.', if: 'rev:heure' },
    { who: 'theo', de: 'Un sourire de voisin qui s’arrête écouter une valse, cela n’a vraiment pas de prix.', pt: 'Um sorriso de vizinho que para para ouvir uma valsa não tem mesmo preço.', if: 'rev:prix' },
    { who: 'theo', de: 'Tu as vu comme le vieux pont brille au soleil à cette heure de la journée ?', pt: 'Você viu como a ponte antiga brilha ao sol a esta hora do dia?', if: 'rev:pont' },
    { who: 'theo', de: 'Madame Roux m’a dit que tu es devenu un vrai client fidèle de chaque matin !', pt: 'A Madame Roux me disse que você virou um freguês fiel de todas as manhãs!', if: 'roux:habitue' },
    { who: 'theo', de: 'Madame Roux m’a raconté que tu commandes maintenant sans aucune aide : chapeau !', pt: 'A Madame Roux me contou que agora você pede sem ajuda nenhuma: tiro o chapéu!', if: 'roux:sans-aide' },
    { who: 'theo', de: 'Madame Roux commence chaque journée à quatre heures : c’est elle qui réveille toute la place !', pt: 'A Madame Roux começa cada dia às quatro horas: é ela quem acorda a praça inteira!', if: 'roux:four' },
    { who: 'theo', de: 'Tout est prêt pour notre concert de dimanche devant la boulangerie : Madame Roux a raison, ça va être une belle fête.', pt: 'Tudo pronto para o nosso concerto de domingo diante da padaria: a Madame Roux tem razão, vai ser uma bela festa.', if: 'roux:retour-theo' },
  ],
}

/** Escolhas novas em `theo_pos_bis` para abrir as conversas curtas do Théo e a cena `semGlosa` (`theo_sans_aide`). */
export const ESCOLHAS_THEO_POS_BIS = (n: Level): Choice[] => [
  {
    de: p(n, 'Quel temps fait-il ici ?', 'Quel temps fait-il souvent sur l’Ill ?', 'Comment change le temps au fil des saisons sur l’Ill ?'),
    pt: p(n, 'Como está o tempo aqui?', 'Como costuma ser o tempo no Ill?', 'Como o tempo muda ao longo das estações no Ill?'),
    ok: true,
    next: 'theo_meteo',
    producoes: ['Quel temps fait-il ?', 'Tu parles du temps et des saisons ?'],
  },
  {
    de: p(n, 'Comment aller à la Petite France ?', 'Tu me montres le chemin vers la Petite France ?', 'Quel est le plus beau chemin à pied vers la Petite France ?'),
    pt: p(n, 'Como ir à Petite France?', 'Você me mostra o caminho para a Petite France?', 'Qual é o caminho mais bonito a pé até a Petite France?'),
    ok: true,
    next: 'theo_promenade',
    producoes: ['Où est la Petite France ?', 'Montre-moi le chemin vers les ponts.'],
  },
  {
    de: p(n, 'Tu joues le dimanche ici ?', 'Que fais-tu le dimanche sur le quai ?', 'Est-ce que tu organises toujours ta musique du dimanche sur le quai ?'),
    pt: p(n, 'Você toca no domingo aqui?', 'O que você faz no domingo no cais?', 'Você ainda organiza sua música de domingo no cais?'),
    ok: true,
    next: 'theo_dimanche',
    producoes: ['Tu joues dimanche ?', 'Parle-moi du dimanche sur le quai.'],
  },
  {
    de: 'Aujourd’hui sans aide !',
    pt: 'Hoje sem ajuda!',
    if: '!rev:pont',
    ok: true,
    next: 'theo_sans_aide',
    producoes: ['Sans aide, s’il te plaît.', 'Aujourd’hui sans aide !'],
  },
]
