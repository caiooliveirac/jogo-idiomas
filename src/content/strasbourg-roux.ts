// Capítulos cotidianos, ritual diário e cena semGlosa da Madame Roux (Boulangerie Roux, Strasbourg).
// Só dados (T-06), mesmos nós em A1/A2/B1. Madame Roux trata o herói por "vous".
// Palavras-alvo novas (frente Roux): le pain, le matin, l’heure, le prix.
// Reuso de sementes e vozes: bienvenue, la boulangerie, s’il vous plaît, est-ce que, la rivière, la gare,
// le bouquiniste, le charpentier, apprendre, le métier, la lettre, le toit.
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>

const p = (n: Level, a1: string, a2: string, b1: string) => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

function cenas(n: Level): Dialog {
  const fala = (t: Txt, cond?: Line['if']): Line => ({ who: 'roux', de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const fr = (t: Txt) => t[n][0]
  const pt = (t: Txt) => t[n][1]

  /** Novidade do dia na boca da Madame Roux (uma por dia da semana). */
  const novidade: Line[] = [
    fala({
      A1: ['Lundi, Henri lit une vieille lettre.', 'Na segunda, o Henri lê uma carta antiga.'],
      A2: ['Le lundi, Henri lit souvent une vieille lettre avant midi.', 'Na segunda, o Henri costuma ler uma carta antiga antes do meio-dia.'],
      B1: ['Chaque lundi, Henri commence la semaine en lisant une vieille lettre devant sa porte.', 'Toda segunda, o Henri começa a semana lendo uma carta antiga diante da porta.'],
    }, 'dia:seg'),
    fala({
      A1: ['Mardi, le grand pain est très frais.', 'Na terça, o pão grande está bem fresco.'],
      A2: ['Le mardi, je prépare un grand pain très frais dès six heures.', 'Na terça, preparo um pão grande bem fresco já às seis horas.'],
      B1: ['Le mardi matin, notre grand pain sort tout frais dès six heures : les voisins arrivent tôt.', 'Na terça de manhã, nosso pão grande sai fresquinho às seis horas: os vizinhos chegam cedo.'],
    }, 'dia:ter'),
    fala({
      A1: ['Mercredi, les enfants passent avant le jeu.', 'Na quarta, as crianças passam antes de brincar.'],
      A2: ['Le mercredi, les enfants du quartier passent ici avant leurs jeux.', 'Na quarta, as crianças do bairro passam aqui antes das brincadeiras.'],
      B1: ['Le mercredi, comme il n’y a pas école le soir, les enfants passent manger un croissant avant leurs jeux.', 'Na quarta, como não há escola no fim do dia, as crianças passam para comer um croissant antes das brincadeiras.'],
    }, 'dia:qua'),
    fala({
      A1: ['Jeudi, le bouquiniste ouvre très tôt aussi.', 'Na quinta, o livreiro abre bem cedo também.'],
      A2: ['Le jeudi, le bouquiniste ouvre tôt pour montrer des livres anciens.', 'Na quinta, o livreiro abre cedo para mostrar livros antigos.'],
      B1: ['Le jeudi, le bouquiniste ouvre aussi tôt que moi : nous prenons souvent un café ensemble avant les clients.', 'Na quinta, o livreiro abre tão cedo quanto eu: costumamos tomar um café juntos antes dos fregueses.'],
    }, 'dia:qui'),
    fala({
      A1: ['Vendredi, le café est chaud et doux.', 'Na sexta, o café está quente e suave.'],
      A2: ['Le vendredi, je prépare un café bien chaud pour finir la semaine.', 'Na sexta, preparo um café bem quente para fechar a semana.'],
      B1: ['Le vendredi, tout le monde a besoin d’un bon café chaud pour finir la semaine avec le sourire.', 'Na sexta, todo mundo precisa de um bom café quente para terminar a semana sorrindo.'],
    }, 'dia:sex'),
    fala({
      A1: ['Samedi, le charpentier regarde chaque vieux toit.', 'No sábado, o carpinteiro olha cada telhado antigo.'],
      A2: ['Le samedi, le charpentier passe voir chaque vieux toit près de la place.', 'No sábado, o carpinteiro passa para ver cada telhado antigo perto da praça.'],
      B1: ['Le samedi, le charpentier arrive tôt sur la place et regarde chaque vieux toit avec beaucoup de soin.', 'No sábado, o carpinteiro chega cedo na praça e olha cada telhado antigo com muito cuidado.'],
    }, 'dia:sab'),
    fala({
      A1: ['Dimanche, tout reste calme près de la rivière.', 'No domingo, tudo fica calmo perto do rio.'],
      A2: ['Le dimanche, tout reste très calme près de la rivière et de la place.', 'No domingo, tudo fica muito calmo perto do rio e da praça.'],
      B1: ['Le dimanche, la place et la rivière restent si calmes qu’on entend chaque note d’accordéon depuis ma porte.', 'No domingo, a praça e o rio ficam tão calmos que se ouve cada nota do acordeão aqui da minha porta.'],
    }, 'dia:dom'),
  ]

  // Ritual diário no balcão da Boulangerie Roux (molde de hug_dia).
  const roux_dia: DialogNode = {
    curriculo: ['fr.can.cumprimentar', 'fr.can.pedir-comida', 'fr.can.preco', 'fr.can.comprar-alimentos'],
    lines: [
      fala({
        A1: ['Bonjour ! Bienvenue ce matin !', 'Bom dia! Bem-vindo nesta manhã!'],
        A2: ['Bonjour ! Bienvenue à la boulangerie ce matin !', 'Bom dia! Bem-vindo à padaria nesta manhã!'],
        B1: ['Bonjour ! Bienvenue à la boulangerie en ce beau matin sur la place !', 'Bom dia! Bem-vindo à padaria nesta bela manhã na praça!'],
      }, 'periodo:manha'),
      fala({
        A1: ['Bonjour ! Bienvenue à la boulangerie !', 'Bom dia! Bem-vindo à padaria!'],
        A2: ['Bonjour ! Vous passez à la boulangerie avant le soir ?', 'Boa tarde! Passando pela padaria antes da noite?'],
        B1: ['Bonjour ! Quel plaisir de vous voir passer à la boulangerie avant le soir.', 'Boa tarde! Que prazer ver você passar pela padaria antes da noite.'],
      }, 'periodo:tarde'),
      fala({
        A1: ['Comme toujours, bon client ?', 'O de sempre, bom freguês?'],
        A2: ['Vous prenez la même chose, comme toujours ?', 'Vai levar a mesma coisa, como sempre?'],
        B1: ['Vous prenez la même chose que d’habitude, comme toujours ?', 'Vai levar a mesma coisa de costume, como sempre?'],
      }, 'roux:habitue'),
      fala({
        A1: ['Vous voulez prendre quoi maintenant ?', 'Você quer levar o quê agora?'],
        A2: ['Alors, vous voulez prendre quoi chez nous ?', 'Então, o que deseja levar aqui conosco?'],
        B1: ['Alors, dites : qu’est-ce qui vous ferait plaisir de prendre chez nous ?', 'Então, diga: o que lhe daria prazer levar daqui?'],
      }, '!roux:habitue'),
      fala({
        A1: ['Vous voilà enfin ! Quel plaisir !', 'Aí está você enfim! Que prazer!'],
        A2: ['Vous voilà enfin de retour ! Cela fait vraiment plaisir.', 'Você finalmente voltou! Dá um prazer enorme.'],
        B1: ['Vous voilà enfin de retour parmi nous ! On ne vous voyait plus, cela fait vraiment plaisir.', 'Você finalmente voltou para nós! Não estávamos mais vendo você, que prazer enorme.'],
      }, 'ausente:3'),
      // Elogios quando o elo do francês sobe (só por evidência).
      fala({
        A1: ['Votre français devient vraiment bon !', 'Seu francês está ficando realmente bom!'],
        A2: ['Votre français devient vraiment meilleur de jour en jour !', 'Seu francês está ficando realmente melhor a cada dia!'],
        B1: ['Votre français devient vraiment plus sûr de jour en jour, on le sent tout de suite !', 'Seu francês está ficando realmente mais firme a cada dia, dá para perceber na hora!'],
      }, ['elo:fr:bronze', '!elo:fr:prata']),
      fala({
        A1: ['Vous parlez déjà très bien français !', 'Você já fala francês muito bem!'],
        A2: ['Vous parlez déjà très bien français, sans chercher vos mots !', 'Você já fala francês muito bem, sem ficar procurando palavras!'],
        B1: ['Vous parlez déjà très bien français : on pourrait presque oublier que vous venez d’ailleurs !', 'Você já fala francês muito bem: quase dá para esquecer que você veio de fora!'],
      }, ['elo:fr:prata', '!elo:fr:ouro']),
      fala({
        A1: ['Vous parlez comme les gens du quartier !', 'Você fala como as pessoas do bairro!'],
        A2: ['Vous parlez exactement comme les gens du quartier maintenant !', 'Você fala exatamente como o pessoal do bairro agora!'],
        B1: ['Vous parlez exactement comme les gens du quartier, avec la façon et le rythme d’ici !', 'Você fala exatamente como a gente do bairro, com o jeito e o ritmo daqui!'],
      }, 'elo:fr:ouro'),
      // Falas de volta (`rev:`): trazem palavras do Théo e `le pain` de volta na boca da Roux.
      fala({
        A1: ['Le pain chaud sort maintenant !', 'O pão quentinho está saindo agora!'],
        A2: ['Le pain tout chaud vient juste de sortir, il sent bon !', 'O pão bem quentinho acabou de sair, está cheiroso!'],
        B1: ['Le pain tout chaud vient juste de sortir : c’est le meilleur moment de la journée !', 'O pão bem quentinho acabou de sair: é o melhor momento do dia!'],
      }, 'rev:pain'),
      fala({
        A1: ['Il fait quel temps près de la rivière ?', 'Como está o tempo perto do rio?'],
        A2: ['Il fait quel temps dehors, près de la rivière ?', 'Como está o tempo lá fora, perto do rio?'],
        B1: ['Il fait quel temps dehors, près de la rivière ? Moi je reste toujours derrière ma table.', 'Como está o tempo lá fora, perto do rio? Eu fico sempre atrás da minha mesa.'],
      }, 'rev:temps'),
      fala({
        A1: ['Le soleil est fort sur la place !', 'O sol está forte na praça!'],
        A2: ['Le soleil est fort sur la place, les gens sortent tous.', 'O sol está forte na praça, todo mundo sai de casa.'],
        B1: ['Avec ce beau soleil sur la place, tout le monde sort marcher et prendre un café dehors.', 'Com esse sol bonito na praça, todo mundo sai para caminhar e tomar um café lá fora.'],
      }, 'rev:soleil'),
      fala({
        A1: ['Avec la pluie, on reste ici !', 'Com a chuva, a gente fica aqui!'],
        A2: ['Quand la pluie tombe, tout le monde reste à la boulangerie !', 'Quando cai a chuva, todo mundo fica na padaria!'],
        B1: ['Dès que la pluie commence à tomber sur les pierres, tous les clients restent ici boire un café.', 'Assim que a chuva começa a cair nas pedras, todos os fregueses ficam aqui tomando café.'],
      }, 'rev:pluie'),
      fala({
        A1: ['Théo joue souvent près du vieux pont.', 'O Théo toca com frequência perto da ponte antiga.'],
        A2: ['Théo joue souvent près du vieux pont, là où la vue est belle.', 'O Théo toca com frequência perto da ponte antiga, onde a vista é linda.'],
        B1: ['Théo joue souvent près du vieux pont : la pierre porte loin le son de son accordéon.', 'O Théo toca com frequência perto da ponte antiga: a pedra leva longe o som do acordeão dele.'],
      }, 'rev:pont'),
      // Consequências cruzadas: Madame Roux comenta o que o jogador conversou com o Théo.
      fala({
        A1: ['Théo parle toujours du temps, lui aussi !', 'O Théo sempre fala do tempo, ele também!'],
        A2: ['Théo m’a dit que vous avez parlé du temps sur le quai !', 'O Théo me contou que vocês falaram do tempo no cais!'],
        B1: ['Théo m’a raconté que vous avez parlé du temps et des saisons au bord de l’Ill.', 'O Théo me contou que vocês conversaram sobre o tempo e as estações à beira do Ill.'],
      }, 'theo:meteo'),
      fala({
        A1: ['Vous aimez les ponts et les maisons ?', 'Você gosta das pontes e das casas?'],
        A2: ['Théo dit que vous aimez la Petite France et ses vieux ponts !', 'O Théo diz que você gosta da Petite France e das pontes antigas!'],
        B1: ['Théo m’a dit que vous avez parlé de la Petite France et des vieux ponts sur la rivière.', 'O Théo me disse que vocês falaram da Petite France e das pontes antigas sobre o rio.'],
      }, 'theo:promenade'),
      fala({
        A1: ['Dimanche, toute la famille écoute Théo !', 'No domingo, toda a família ouve o Théo!'],
        A2: ['Théo dit que vous venez écouter son concert de dimanche !', 'O Théo diz que você vem ouvir o concerto dele de domingo!'],
        B1: ['Théo m’a dit que vous allez venir dimanche : toute la famille du quartier s’y retrouve.', 'O Théo me disse que você vai vir no domingo: toda a família do bairro se encontra lá.'],
      }, 'theo:dimanche'),
      fala({
        A1: ['Théo dit : vous parlez sans aide !', 'O Théo diz: você fala sem ajuda!'],
        A2: ['Théo m’a dit que vous parlez français sans aucune aide !', 'O Théo me disse que você fala francês sem ajuda nenhuma!'],
        B1: ['Théo m’a dit que vous avez répondu sans aucune aide au bord de l’eau : quel progrès !', 'O Théo me disse que você respondeu sem nenhuma ajuda à beira da água: que progresso!'],
      }, 'theo:sans-aide'),
      ...novidade,
    ],
    choices: [
      {
        de: p(n, 'Un billet de train, s’il vous plaît.', 'Je voudrais un billet de train.', 'Pourrais-je acheter un billet de train ici ?'),
        pt: p(n, 'Um bilhete de trem, por favor.', 'Queria um bilhete de trem.', 'Eu poderia comprar um bilhete de trem aqui?'),
        ok: false,
        reply: [fala({
          A1: ['Un billet ? Non, la gare est loin !', 'Um bilhete? Não, a estação é longe!'],
          A2: ['Un billet de train ? Il faut aller à la gare !', 'Um bilhete de trem? Tem que ir à estação!'],
          B1: ['Un billet de train ? Pour cela il faut aller à la gare ! Ici on vend du pain et du café.', 'Um bilhete de trem? Para isso tem que ir à estação! Aqui vendemos pão e café.'],
        })],
      },
      {
        de: p(n, 'Oui, un pain chaud !', 'Oui, je veux bien un pain chaud !', 'Oui, volontiers : donnez-moi un pain encore chaud !'),
        pt: p(n, 'Sim, um pão quentinho!', 'Sim, quero um pão quente!', 'Sim, com prazer: dê-me um pão ainda quente!'),
        if: 'rev:pain',
        ok: true,
        info: true,
        producoes: ['Un pain frais, merci.', 'Je veux un pain chaud.'],
        reply: [fala({
          A1: ['Très bien, le prix est petit !', 'Muito bem, o preço é pequeno!'],
          A2: ['Très bien ! Et le prix reste petit, moins de deux euros.', 'Muito bem! E o preço continua baixo, menos de dois euros.'],
          B1: ['Très bien ! Son prix reste petit pour le quartier : moins de deux euros.', 'Muito bem! O preço dele continua baixo para o bairro: menos de dois euros.'],
        })],
      },
      {
        de: p(n, 'Un pain, s’il vous plaît.', 'Je voudrais un pain, s’il vous plaît.', 'Je vais prendre un grand pain frais, s’il vous plaît.'),
        pt: p(n, 'Um pão, por favor.', 'Queria um pão, por favor.', 'Vou levar um pão grande e fresco, por favor.'),
        ok: true,
        cost: 150,
        producoes: ['Bonjour, un pain, s’il vous plaît.', 'Je voudrais un pain.', 'Je prends un pain.', 'Un pain, merci.'],
        set: ['roux:habitue'],
        effect: 'fechar',
        reward: { item: 'pain' },
        reply: [fala({
          A1: ['Voilà votre pain ! À demain !', 'Aqui está seu pão! Até amanhã!'],
          A2: ['Voilà votre pain ! Merci et à demain matin !', 'Aqui está seu pão! Obrigada e até amanhã de manhã!'],
          B1: ['Voilà votre pain encore chaud ! Merci beaucoup et passez une très belle journée.', 'Aqui está seu pão ainda quente! Muito obrigada e tenha um ótimo dia.'],
        })],
      },
      {
        de: p(n, 'Un croissant, s’il vous plaît.', 'Je voudrais un croissant, s’il vous plaît.', 'Je prends un croissant pour la route, s’il vous plaît.'),
        pt: p(n, 'Um croissant, por favor.', 'Queria um croissant, por favor.', 'Levo um croissant para a viagem, por favor.'),
        ok: true,
        cost: 120,
        producoes: ['Bonjour, un croissant, s’il vous plaît.', 'Je voudrais un croissant.', 'Je prends un croissant.'],
        set: ['roux:habitue'],
        effect: 'fechar',
        reward: { item: 'croissant' },
        reply: [fala({
          A1: ['Voilà votre croissant ! Bonne journée !', 'Aqui está seu croissant! Bom dia!'],
          A2: ['Voilà votre croissant, tout frais ! Bonne journée !', 'Aqui está seu croissant, fresquinho! Bom dia!'],
          B1: ['Voilà votre croissant tout frais : un euro vingt, et très bonne journée sur la place !', 'Aqui está seu croissant fresquinho: um euro e vinte, e ótimo dia na praça!'],
        })],
      },
      {
        de: p(n, 'Un café, s’il vous plaît.', 'Je voudrais un café chaud, s’il vous plaît.', 'Un café bien chaud pour bien commencer la journée, s’il vous plaît.'),
        pt: p(n, 'Um café, por favor.', 'Queria um café quente, por favor.', 'Um café bem quente para começar bem o dia, por favor.'),
        ok: true,
        cost: 180,
        producoes: ['Bonjour, un café, s’il vous plaît.', 'Je voudrais un café chaud.', 'Un café avec du lait, s’il vous plaît.'],
        set: ['roux:habitue'],
        effect: 'fechar',
        reward: { item: 'cafe-fr' },
        reply: [fala({
          A1: ['Un café bien chaud ! Merci !', 'Um café bem quente! Obrigada!'],
          A2: ['Voilà votre café bien chaud ! Bon courage !', 'Aqui está seu café bem quente! Bom trabalho!'],
          B1: ['Voilà votre café bien chaud : prenez le temps de le boire tranquillement.', 'Aqui está seu café bem quente: tome com calma.'],
        })],
      },
      // Convite para a cena semGlosa (`roux_sans_aide`): some quando `le pain` acabou de voltar no `rev:` do dia.
      {
        de: 'Aujourd’hui sans aide !',
        pt: 'Hoje sem ajuda!',
        if: '!rev:pain',
        ok: true,
        next: 'roux_sans_aide',
        producoes: ['Sans aide, s’il vous plaît.', 'Aujourd’hui sans aide, s’il vous plaît.'],
      },
      {
        de: p(n, 'Bonjour ! Rien maintenant, merci.', 'Bonjour ! Je passe seulement dire bonjour.', 'Bonjour Madame Roux ! Je ne prends rien aujourd’hui, je passe juste vous saluer.'),
        pt: p(n, 'Bom dia! Nada agora, obrigado.', 'Bom dia! Só passei para dar um oi.', 'Bom dia, Madame Roux! Não vou levar nada hoje, só passei para cumprimentá-la.'),
        ok: true,
        producoes: ['Bonjour, je passe dire bonjour.', 'Rien, merci beaucoup.', 'Bonjour Madame Roux !'],
        effect: 'fechar',
        reply: [fala({
          A1: ['Aucun problème ! À demain !', 'Sem problema! Até amanhã!'],
          A2: ['Aucun problème, c’est gentil de passer ! À demain !', 'Sem problema, gentil passar aqui! Até amanhã!'],
          B1: ['Aucun problème, vous êtes toujours chez vous ici, même sans rien acheter. À demain !', 'Sem problema, você está sempre em casa aqui, mesmo sem comprar nada. Até amanhã!'],
        })],
      },
    ],
  }

  // Cena sem tradução (`semGlosa: true`) no molde de `hug_ohne`:
  // Pede `le pain` sem dizer a palavra nas falas nem nas opções visíveis.
  const roux_sans_aide: DialogNode = {
    curriculo: ['fr.can.pedir-comida', 'fr.gram.querer'],
    semGlosa: true,
    lines: [
      fala({
        A1: ['Très bien, sans aide !', 'Muito bem, sem ajuda!'],
        A2: ['Très bien, nous faisons sans aide ce matin !', 'Muito bem, vamos sem ajuda nesta manhã!'],
        B1: ['Parfait, essayons sans aucune aide : je suis sûre que vous vous en souvenez !', 'Perfeito, vamos tentar sem ajuda nenhuma: tenho certeza de que você lembra!'],
      }),
      fala({
        A1: ['On le coupe à table. Vous voulez quoi ?', 'A gente o corta à mesa. Você quer o quê?'],
        A2: ['Il est chaud, frais et on le mange à chaque repas. Vous prenez quoi ?', 'Ele é quente, fresco e a gente come em toda refeição. O que você leva?'],
        B1: ['Il sort chaud chaque matin, il est frais, et on le partage à table à chaque repas. Vous voulez quoi ?', 'Ele sai quente toda manhã, é fresco, e a gente divide à mesa em toda refeição. O que você quer?'],
      }),
    ],
    choices: [
      {
        de: 'Un livre, s’il vous plaît.',
        pt: 'Um livro, por favor.',
        ok: false,
        reply: [fala({
          A1: ['Un livre ? Non ! À manger !', 'Um livro? Não! De comer!'],
          A2: ['Un livre ? Non, cela se trouve chez Henri ! Ici, on mange.', 'Um livro? Não, isso fica no Henri! Aqui é de comer.'],
          B1: ['Un livre ? Non, les livres sont chez Henri ! Ici, c’est ce qu’on mange à table à la boulangerie.', 'Um livro? Não, os livros estão com o Henri! Aqui é o que se come à mesa, na padaria.'],
        })],
      },
      {
        de: 'Un …, s’il vous plaît.',
        pt: 'Um …, por favor.',
        ok: true,
        cost: 150,
        producoes: ['Un pain, s’il vous plaît.', 'Un pain.', 'Je voudrais un pain.', 'Je prends un pain.', 'Je veux un pain, s’il vous plaît.', 'Bonjour, un pain, s’il vous plaît.'],
        set: ['roux:habitue', 'roux:sans-aide'],
        setIfDemonstrated: ['roux:sans-aide'],
        effect: 'fechar',
        reward: { item: 'pain' },
        reply: [fala({
          A1: ['Oui, un pain ! À demain !', 'Sim, um pão! Até amanhã!'],
          A2: ['Oui, un pain ! À demain, et bon repas !', 'Sim, um pão! Até amanhã e boa refeição!'],
          B1: ['Oui, exactement, un pain ! Vous voilà avec votre pain du jour. À demain !', 'Sim, exatamente, um pão! Aqui está seu pão do dia. Até amanhã!'],
        })],
      },
      {
        de: 'Je ne sais plus.',
        pt: 'Não lembro mais.',
        ok: true,
        effect: 'fechar',
        reply: [fala({
          A1: ['Ce n’est rien : un pain !', 'Não tem problema: um pão!'],
          A2: ['Ce n’est rien : c’est un pain ! À demain !', 'Não tem problema: é um pão! Até amanhã!'],
          B1: ['Ce n’est rien du tout : vous avez oublié le mot pain ! À demain !', 'Não tem problema nenhum: você esqueceu a palavra pão! Até amanhã!'],
        })],
      },
    ],
  }

  // Capítulo 1 da Roux: a rotina cedo de manhã, horários e preços justos.
  const roux_four: DialogNode = {
    curriculo: ['fr.can.falar-do-trabalho', 'fr.can.rotina', 'fr.gram.interrogacao'],
    lines: [
      fala({
        A1: ['Je commence mon travail à quatre heures.', 'Começo meu trabalho às quatro horas.'],
        A2: ['Je commence mon travail à quatre heures, quand il fait encore nuit.', 'Começo meu trabalho às quatro horas, quando ainda é noite.'],
        B1: ['Je commence mon métier chaque matin à quatre heures, pendant que toute la ville dort encore dans la nuit.', 'Começo meu ofício toda manhã às quatro horas, enquanto a cidade inteira ainda dorme na noite.'],
      }),
      fala({
        A1: ['À six heures, tout doit être prêt !', 'Às seis horas, tudo precisa estar pronto!'],
        A2: ['À six heures, il faut ouvrir la porte : les premiers clients arrivent déjà.', 'Às seis horas é preciso abrir a porta: os primeiros fregueses já chegam.'],
        B1: ['À six heures pile, il faut ouvrir la porte de la boulangerie : les premiers clients arrivent avant le travail.', 'Às seis horas em ponto é preciso abrir a porta da padaria: os primeiros fregueses chegam antes do trabalho.'],
      }),
      fala({
        A1: ['Pourquoi ? Pour garder un petit prix !', 'Por quê? Para manter um preço pequeno!'],
        A2: ['Je prépare tout ici même pour garder un prix juste pour tout le monde.', 'Preparo tudo aqui mesmo para manter um preço justo para todo mundo.'],
        B1: ['Je fais tout ici même pour pouvoir garder un prix bas : le pain doit rester possible pour tout le monde.', 'Faço tudo aqui mesmo para poder manter um preço baixo: o pão precisa continuar acessível a todo mundo.'],
      }),
    ],
    choices: [
      {
        de: p(n, 'Vous ouvrez à midi ?', 'Vous ouvrez seulement à midi ?', 'Est-ce que la boulangerie ouvre seulement à midi ?'),
        pt: p(n, 'A senhora abre ao meio-dia?', 'A senhora só abre ao meio-dia?', 'A padaria só abre ao meio-dia?'),
        ok: false,
        reply: [fala({
          A1: ['À midi ? Jamais ! Trop tard !', 'Ao meio-dia? Jamais! Tarde demais!'],
          A2: ['À midi ? Jamais ! À midi, il ne reste presque plus de pain !', 'Ao meio-dia? Jamais! Ao meio-dia quase não sobra mais pão!'],
          B1: ['À midi ? Jamais de la vie ! À cette heure-là, tout le monde a déjà pris son pain du matin.', 'Ao meio-dia? Nunca na vida! A essa hora todo mundo já pegou o pão da manhã.'],
        })],
      },
      {
        de: p(n, 'Quel est le prix du pain ?', 'Quel est le prix d’un grand pain ?', 'Est-ce que le prix change selon le jour ?'),
        pt: p(n, 'Qual é o preço do pão?', 'Qual é o preço de um pão grande?', 'O preço muda conforme o dia?'),
        ok: true,
        info: true,
        reply: [fala({
          A1: ['Moins de deux euros, toujours le même prix.', 'Menos de dois euros, sempre o mesmo preço.'],
          A2: ['Moins de deux euros : le prix ne change jamais, même le dimanche.', 'Menos de dois euros: o preço nunca muda, nem no domingo.'],
          B1: ['Moins de deux euros : je garde le même prix toute l’année, parce que les familles comptent dessus.', 'Menos de dois euros: mantenho o mesmo preço o ano inteiro, porque as famílias contam com isso.'],
        })],
      },
      {
        de: p(n, 'Est-ce que vous ouvrez tôt demain ?', 'Vous ouvrez encore à six heures demain ?', 'Est-ce que vous pouvez vraiment tenir ce rythme chaque matin ?'),
        pt: p(n, 'A senhora abre cedo amanhã?', 'A senhora abre às seis de novo amanhã?', 'A senhora realmente consegue manter esse ritmo toda manhã?'),
        ok: true,
        producoes: ['Bonjour ! Vous ouvrez à six heures ?', 'Le prix du pain est très bon.', 'Vous commencez très tôt le matin !'],
        effect: 'fechar',
        reward: { xp: 15, friend: 'Madame Roux' },
        rewardOnce: 'roux:four:xp',
        reply: [fala({
          A1: ['Oui ! Passez tôt, le pain attend !', 'Sim! Passe cedo, o pão espera!'],
          A2: ['Oui, toujours ! Si vous passez tôt, je vous mets un pain de côté.', 'Sim, sempre! Se passar cedo, separo um pão para você.'],
          B1: ['Oui, toujours ! Quand on aime son métier, on trouve la force. Passez demain matin si vous pouvez.', 'Sim, sempre! Quando se ama o ofício, acha-se força. Passe amanhã de manhã se puder.'],
        })],
      },
    ],
  }

  // Capítulo 2 da Roux: o bairro, a família e a história da boulangerie.
  const roux_quartier: DialogNode = {
    curriculo: ['fr.gram.il-y-a', 'fr.can.perguntar', 'fr.gram.interrogacao'],
    lines: [
      fala({
        A1: ['Ma mère a ouvert cette maison.', 'Minha mãe abriu esta casa.'],
        A2: ['C’est ma mère qui a ouvert cette boulangerie il y a trente ans.', 'Foi minha mãe quem abriu esta padaria há trinta anos.'],
        B1: ['C’est ma mère qui a ouvert cette boulangerie dans cette vieille maison, il y a plus de trente ans.', 'Foi minha mãe quem abriu esta padaria nesta casa antiga, há mais de trinta anos.'],
      }),
      fala({
        A1: ['J’ai pu apprendre le métier avec elle.', 'Eu pude aprender o ofício com ela.'],
        A2: ['Avec elle, j’ai appris le métier, mais aussi le nom de chaque client.', 'Com ela aprendi o ofício, mas também o nome de cada freguês.'],
        B1: ['J’ai appris tout le métier à ses côtés, et surtout comment connaître chaque famille du quartier par son nom.', 'Aprendi todo o ofício ao lado dela, e sobretudo como conhecer cada família do bairro pelo nome.'],
      }),
      fala({
        A1: ['Hommes, femmes, enfants : tous passent ici.', 'Homens, mulheres, crianças: todos passam aqui.'],
        A2: ['Les gens du quartier, jeunes et vieux, se retrouvent ici chaque jour.', 'As pessoas do bairro, jovens e velhos, se encontram aqui todo dia.'],
        B1: ['Hommes, femmes, enfants, jeunes ou anciens : personne ne reste seul longtemps quand on passe par cette place.', 'Homens, mulheres, crianças, jovens ou idosos: ninguém fica sozinho por muito tempo quando passa por esta praça.'],
      }),
    ],
    choices: [
      {
        de: p(n, 'Vous travaillez seule ici ?', 'Personne ne passe dans ce quartier ?', 'Est-ce que vous travaillez seule dans cette grande maison ?'),
        pt: p(n, 'A senhora trabalha sozinha aqui?', 'Ninguém passa neste bairro?', 'A senhora trabalha sozinha nesta casa grande?'),
        ok: false,
        reply: [fala({
          A1: ['Non ! Ma famille et mes voisins aident.', 'Não! Minha família e meus vizinhos ajudam.'],
          A2: ['Non, jamais vraiment seule : ma famille et les voisins sont toujours là !', 'Não, nunca realmente sozinha: minha família e os vizinhos estão sempre por perto!'],
          B1: ['Non, je ne suis jamais seule : entre ma famille, Henri et Théo, toute la rue vit ensemble.', 'Não, nunca estou sozinha: entre minha família, o Henri e o Théo, a rua inteira vive junto.'],
        })],
      },
      {
        de: p(n, 'Henri habite aussi dans le quartier ?', 'Est-ce que Henri vit près d’ici ?', 'Vous connaissez Henri et Théo depuis longtemps ?'),
        pt: p(n, 'O Henri mora no bairro também?', 'O Henri mora aqui perto?', 'A senhora conhece Henri e Théo há muito tempo?'),
        ok: true,
        info: true,
        reply: [fala({
          A1: ['Oui ! Lui, Théo et moi, même rue !', 'Sim! Ele, o Théo e eu, mesma rua!'],
          A2: ['Oui, Henri vend ses livres près de la gare depuis des années !', 'Sim, o Henri vende livros perto da estação há anos!'],
          B1: ['Oui, Henri tient sa place près de la gare depuis vingt ans, et Théo vient jouer sur le quai chaque semaine.', 'Sim, o Henri mantém o lugar dele perto da estação há vinte anos, e o Théo vem tocar no cais toda semana.'],
        })],
      },
      {
        de: p(n, 'Quelle belle histoire de famille !', 'Votre mère a créé un vrai lieu de vie.', 'Quelle belle histoire ! On sent vraiment que tout le quartier vous aime.'),
        pt: p(n, 'Que bela história de família!', 'Sua mãe criou um verdadeiro lugar de convivência.', 'Que bela história! Dá para sentir que todo o bairro gosta da senhora.'),
        ok: true,
        producoes: ['Votre boulangerie est très belle.', 'J’aime la carte de ce quartier.', 'Bienvenue dans ce beau quartier !', 'Quelle belle histoire de famille !'],
        effect: 'fechar',
        reward: { xp: 15, friend: 'Madame Roux' },
        rewardOnce: 'roux:quartier:xp',
        reply: [fala({
          A1: ['Merci ! Bienvenue dans notre grande famille !', 'Obrigada! Bem-vindo à nossa grande família!'],
          A2: ['Merci ! Vous faites déjà un peu partie de la famille du quartier.', 'Obrigada! Você já faz um pouco parte da família do bairro.'],
          B1: ['Merci du fond du cœur ! Maintenant vous faites aussi partie de la vie de notre petit quartier.', 'Obrigada do fundo do coração! Agora você também faz parte da vida do nosso pequeno bairro.'],
        })],
      },
    ],
  }

  // Capítulo 3 da Roux: preparo do fim de semana na praça e recado para o Théo (consequência cruzada!).
  const roux_weekend: DialogNode = {
    curriculo: ['fr.can.marcar-encontro', 'fr.can.pedir-comida', 'fr.can.agradecer'],
    lines: [
      fala({
        A1: ['La fin de semaine arrive vite !', 'O fim de semana chega rápido!'],
        A2: ['La fin de semaine arrive, et j’ai un petit projet pour dimanche.', 'O fim de semana chega, e tenho um pequeno projeto para domingo.'],
        B1: ['La fin de semaine arrive déjà, et j’ai une idée pour réunir tout le monde dimanche sur la place.', 'O fim de semana já está chegando, e tenho uma ideia para reunir todo mundo domingo na praça.'],
      }),
      fala({
        A1: ['Je vais sortir du pain et du café.', 'Vou trazer pão e café para fora.'],
        A2: ['Je vais mettre une table devant la porte avec du pain et du café.', 'Vou pôr uma mesa na frente da porta com pão e café.'],
        B1: ['Je veux sortir une grande table devant la boulangerie avec du pain chaud et du café pour nos voisins.', 'Quero pôr uma mesa grande na frente da padaria com pão quente e café para nossos vizinhos.'],
      }),
      fala({
        A1: ['Est-ce que vous pouvez prévenir Théo ?', 'Você pode avisar o Théo?'],
        A2: ['Est-ce que vous pouvez dire à Théo de venir dimanche à dix heures ?', 'Você pode dizer ao Théo para vir domingo às dez horas?'],
        B1: ['Est-ce que vous pourriez passer voir Théo près de la rivière et l’inviter à jouer dimanche à dix heures ?', 'Você poderia passar no Théo perto do rio e convidá-lo para tocar domingo às dez horas?'],
      }),
    ],
    choices: [
      {
        de: p(n, 'Théo joue à la gare ?', 'Il doit venir à la gare ?', 'Vous voulez qu’il joue devant la gare ?'),
        pt: p(n, 'O Théo toca na estação?', 'Ele deve ir à estação?', 'A senhora quer que ele toque diante da estação?'),
        ok: false,
        reply: [fala({
          A1: ['Non ! Ici, devant la boulangerie !', 'Não! Aqui, na frente da padaria!'],
          A2: ['Non, pas à la gare ! Ici, devant la boulangerie, à dix heures !', 'Não, na estação não! Aqui, na frente da padaria, às dez horas!'],
          B1: ['Non, pas à la gare ! Devant la boulangerie, dimanche matin à dix heures, pour que tout le quartier puisse écouter.', 'Não, na estação não! Na frente da padaria, domingo de manhã às dez horas, para o bairro inteiro poder ouvir.'],
        })],
      },
      {
        de: p(n, 'C’est à quelle heure, dimanche ?', 'À quelle heure devons-nous arriver dimanche ?', 'Est-ce que tout le monde peut venir dimanche matin ?'),
        pt: p(n, 'A que horas é no domingo?', 'A que horas devemos chegar no domingo?', 'Todo mundo pode vir no domingo de manhã?'),
        ok: true,
        info: true,
        reply: [fala({
          A1: ['À dix heures ! Sans rien payer.', 'Às dez horas! Sem pagar nada.'],
          A2: ['À dix heures du matin, devant la porte. Tout le monde peut venir !', 'Às dez horas da manhã, na frente da porta. Todo mundo pode vir!'],
          B1: ['À dix heures du matin, juste avant la grande foule : chacun apporte son sourire, le reste est pour moi.', 'Às dez horas da manhã, logo antes da multidão: cada um traz seu sorriso, o resto é por minha conta.'],
        })],
      },
      {
        de: p(n, 'Oui ! Je vais voir Théo maintenant.', 'Oui, avec plaisir ! Je vais prévenir Théo.', 'Avec grand plaisir ! Je pars voir Théo au bord de la rivière tout de suite.'),
        pt: p(n, 'Sim! Vou ver o Théo agora.', 'Sim, com prazer! Vou avisar Théo.', 'Com muito prazer! Vou agora mesmo ver Théo à beira do rio.'),
        ok: true,
        producoes: ['Oui, je vais voir Théo.', 'D’accord, je dis dix heures à Théo.', 'Oui, s’il vous plaît, je porte votre message.'],
        set: ['roux:recado-theo'],
        effect: 'fechar',
        reward: { xp: 15, friend: 'Madame Roux' },
        rewardOnce: 'roux:weekend:xp',
        reply: [fala({
          A1: ['Merci ! Dites bonjour à Théo, s’il vous plaît.', 'Obrigada! Diga bom dia ao Théo, por favor.'],
          A2: ['Merci beaucoup ! Dites bonjour à Théo, puis revenez me donner sa réponse.', 'Muito obrigada! Diga bom dia ao Théo, depois volte para me dar a resposta dele.'],
          B1: ['Merci beaucoup ! Passez lui dire bonjour de ma part, puis revenez me dire s’il est libre dimanche.', 'Muito obrigada! Passe para dar um oi meu a ele, depois volte para me contar se ele está livre no domingo.'],
        })],
      },
    ],
  }

  // Capítulo 4 da Roux: retorno depois que o jogador entregou o recado ao Théo.
  const roux_retour_theo: DialogNode = {
    curriculo: ['fr.can.transporte'],
    lines: [
      fala({
        A1: ['Alors ? Vous avez trouvé Théo ?', 'E aí? Você encontrou o Théo?'],
        A2: ['Alors, vous avez retrouvé Théo près de la rivière ?', 'E aí, você encontrou o Théo perto do rio?'],
        B1: ['Alors, vous avez réussi à retrouver Théo au bord de la rivière ? Qu’est-ce qu’il a répondu ?', 'E aí, conseguiu encontrar o Théo à beira do rio? O que ele respondeu?'],
      }),
      fala({
        A1: ['Il peut venir dimanche à dix heures ?', 'Ele pode vir domingo às dez horas?'],
        A2: ['Est-ce qu’il peut venir jouer dimanche à dix heures ?', 'Ele pode vir tocar domingo às dez horas?'],
        B1: ['Est-ce qu’il accepte de venir jouer de l’accordéon dimanche matin devant la boulangerie ?', 'Ele aceita vir tocar acordeão domingo de manhã na frente da padaria?'],
      }),
    ],
    choices: [
      {
        de: p(n, 'Non, il part en train.', 'Il dit qu’il ne joue jamais.', 'Il préfère rester loin de la place.'),
        pt: p(n, 'Não, ele parte de trem.', 'Ele diz que nunca toca.', 'Ele prefere ficar longe da praça.'),
        ok: false,
        reply: [fala({
          A1: ['Vraiment ? Je crois que non !', 'Sério? Acho que não!'],
          A2: ['Vraiment ? Je ne crois pas : Théo adore cette place !', 'Sério? Não acredito: o Théo adora esta praça!'],
          B1: ['Vraiment ? Cela m’étonnerait beaucoup : Théo ne manque jamais une fête sur la place !', 'Sério? Isso me surpreenderia muito: o Théo nunca perde uma festa na praça!'],
        })],
      },
      {
        de: p(n, 'Oui ! Il vient dimanche à dix heures.', 'Oui ! Il apporte son accordéon à dix heures.', 'Oui, avec joie ! Il arrive dimanche à dix heures avec son accordéon.'),
        pt: p(n, 'Sim! Ele vem domingo às dez horas.', 'Sim! Ele traz o acordeão às dez horas.', 'Sim, com alegria! Ele chega domingo às dez com o acordeão.'),
        ok: true,
        producoes: ['Oui, il vient dimanche !', 'Il vient avec son accordéon.', 'Oui, à dix heures !', 'Voilà mon cahier pour un tampon.'],
        effect: 'fechar',
        reward: { xp: 20, item: 'pain', friend: 'Madame Roux' },
        rewardOnce: 'roux:retour-theo:xp',
        reply: [fala({
          A1: ['Enfin une belle fête ! Voilà un pain !', 'Enfim uma bela festa! Tome um pão!'],
          A2: ['Quelle belle équipe nous faisons ! Voilà, ce pain est pour vous.', 'Que bela equipe nós fazemos! Tome, este pão é para você.'],
          B1: ['Quelle équipe formidable nous faisons tous les trois ! Prenez ce pain tout frais, c’est offert de bon cœur.', 'Que equipe formidável nós três formamos! Leve este pão fresquinho, é presente de coração.'],
        })],
      },
    ],
  }

  return { roux_dia, roux_sans_aide, roux_four, roux_quartier, roux_weekend, roux_retour_theo }
}

export const ROUX_CAPS: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno de viagem para o encontro de domingo na praça (consequência cruzada Roux ↔ Théo). */
export const FIOS_ROUX: Fio[] = [
  {
    id: 'dimanche-place',
    titulo: 'Domingo na praça da catedral',
    abre: 'roux:recado-theo',
    etapas: [
      { feito: 'theo:recado-ok', objetivo: 'Leve o recado da Madame Roux ao Théo', onde: 'cais do Ill, no estojo de acordeão' },
      { feito: 'roux:retour-theo', objetivo: 'Conte à Madame Roux que o Théo aceitou tocar no domingo', onde: 'Boulangerie Roux, na praça da catedral' },
    ],
  },
]
