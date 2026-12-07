// Moradores cotidianos da Place de la Cathédrale (Strasbourg), sempre presentes (sem `pista:strassburg`):
// Lucie, da winstub da praça (mesa, refeições, família) e Bastien, vizinho e ex-professor que guia quem chega
// (direções, escola, esporte, viagem e língua entre França e Alemanha), mais a placa do Relógio Astronômico.
// Só dados (T-06), mesmos nós em A1/A2/B1. Lucie e Bastien tratam o herói por "vous".
// Palavras-alvo novas: Lucie → la tarte flambée, le jus de pomme, le dîner; Bastien → l’horloge, l’apôtre, le tram.
// Reuso: s’il vous plaît, est-ce que, la gravure, le pain, l’heure, le matin, le prix, la cathédrale, le pont,
// la boulangerie, la musique, l’accordéon, la gare, la rivière, le métier, le livre, la route, le temps.
// Fatos reais: tarte flambée (Flammekueche) assada no forno a lenha, como o pão; o Relógio Astronômico da catedral
// (mecanismo de Jean-Baptiste Schwilgué, 1842) faz passar os apóstolos diante de Cristo às 12h30 e o galo canta;
// Strasbourg foi alemã de 1871 a 1918; o tram D atravessa o Reno até Kehl desde 2017.
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>

const p = (n: Level, a1: string, a2: string, b1: string) => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

function cenas(n: Level): Dialog {
  const diz = (who: string, t: Txt, cond?: Line['if']): Line => ({ who, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const lu = (t: Txt, cond?: Line['if']) => diz('lucie', t, cond)
  const ba = (t: Txt, cond?: Line['if']) => diz('bastien', t, cond)

  // ───────────────────────────── Lucie (winstub da praça) ─────────────────────────────

  const lucie_oi: DialogNode = {
    curriculo: ['fr.can.cumprimentar', 'fr.can.apresentar-se', 'fr.can.pedir-comida', 'fr.gram.querer'],
    lines: [
      lu({
        A1: ['Bonjour ! Je suis Lucie. Entrez, s’il vous plaît !', 'Bom dia! Eu sou a Lucie. Entre, por favor!'],
        A2: ['Bonjour, je m’appelle Lucie. Entrez, s’il vous plaît, il reste de la place.', 'Bom dia! Meu nome é Lucie. Entre, por favor, tem lugar.'],
        B1: ['Bonjour ! Je m’appelle Lucie, et ce petit restaurant, c’est ma maison. Entrez donc, s’il vous plaît !', 'Bom dia! Meu nome é Lucie, e este pequeno restaurante é a minha casa. Entre, por favor!'],
      }),
      lu({
        A1: ['Ici, on mange comme en Alsace.', 'Aqui se come como na Alsácia.'],
        A2: ['Ici, c’est un petit restaurant d’Alsace : on mange simple et bon.', 'Aqui é um pequeno restaurante da Alsácia: come-se simples e bem.'],
        B1: ['Ici, on mange comme en Alsace : des tables en bois, un plat simple et beaucoup de monde.', 'Aqui se come como na Alsácia: mesas de madeira, um prato simples e muita gente.'],
      }),
      lu({
        A1: ['Notre plat ? La tarte flambée, toute chaude !', 'Nosso prato? A tarte flambée, bem quente!'],
        A2: ['Notre plat du jour, c’est la tarte flambée, toute chaude et très fine.', 'Nosso prato do dia é a tarte flambée, bem quente e bem fina.'],
        B1: ['Notre plat du jour, c’est la tarte flambée : une pâte très fine qui sort toute chaude du four.', 'Nosso prato do dia é a tarte flambée: uma massa bem fina que sai bem quente do forno.'],
      }),
      lu({
        A1: ['Et pour boire, un jus de pomme ?', 'E para beber, um suco de maçã?'],
        A2: ['Et pour boire, je vous propose un jus de pomme d’ici.', 'E para beber, sugiro um suco de maçã daqui.'],
        B1: ['Et pour boire, je vous conseille un jus de pomme : les pommes viennent d’un village tout près.', 'E para beber, recomendo um suco de maçã: as maçãs vêm de uma aldeia bem perto.'],
      }),
    ],
    choices: [
      {
        de: p(n, 'Je voudrais un billet de train.', 'Je voudrais acheter un billet de train ici.', 'Est-ce que je peux acheter mon billet de train chez vous ?'),
        pt: p(n, 'Eu queria um bilhete de trem.', 'Queria comprar um bilhete de trem aqui.', 'Posso comprar meu bilhete de trem com a senhora?'),
        ok: false,
        reply: [lu({
          A1: ['Un billet ? Non, ici on mange !', 'Um bilhete? Não, aqui se come!'],
          A2: ['Un billet ? Non, pour ça il faut aller à la gare. Ici, on mange !', 'Um bilhete? Não, para isso tem que ir à estação. Aqui se come!'],
          B1: ['Un billet ? Ah non, pour ça il faut aller à la gare ! Ici, on vient manger une tarte flambée.', 'Um bilhete? Ah não, para isso tem que ir à estação! Aqui se vem comer uma tarte flambée.'],
        })],
      },
      {
        de: p(n, 'C’est quoi, une tarte flambée ?', 'Qu’est-ce qu’il y a dans une tarte flambée ?', 'Une tarte flambée, c’est une sorte de pizza ?'),
        pt: p(n, 'O que é uma tarte flambée?', 'O que tem numa tarte flambée?', 'Uma tarte flambée é uma espécie de pizza?'),
        ok: true,
        info: true,
        reply: [lu({
          A1: ['Un pain très fin, qui sort du four.', 'Um pão bem fino, que sai do forno.'],
          A2: ['Un pain très fin avec de la crème, qui sort du four.', 'Um pão bem fino com creme, que sai do forno.'],
          B1: ['Pas vraiment : la pâte est plus fine, avec de la crème, des oignons et un peu de viande, cuite au four.', 'Não exatamente: a massa é mais fina, com creme, cebola e um pouco de carne, assada no forno.'],
        })],
      },
      {
        de: p(n, 'Une tarte flambée, s’il vous plaît !', 'Je voudrais une tarte flambée, s’il vous plaît.', 'Je vais prendre une tarte flambée bien chaude, s’il vous plaît.'),
        pt: p(n, 'Uma tarte flambée, por favor!', 'Queria uma tarte flambée, por favor.', 'Vou levar uma tarte flambée bem quente, por favor.'),
        ok: true,
        cost: 900,
        producoes: ['Une tarte flambée, s’il vous plaît.', 'Je voudrais une tarte flambée.', 'Je prends une tarte flambée.'],
        effect: 'fechar',
        reward: { item: 'tarte-flambee', xp: 10, friend: 'Lucie' },
        rewardOnce: 'lucie:oi:xp',
        reply: [lu({
          A1: ['Voilà ! Bon repas, et à bientôt !', 'Aqui está! Boa refeição, e até logo!'],
          A2: ['Voilà votre tarte flambée ! Revenez quand vous voulez, la porte est ouverte.', 'Aqui está sua tarte flambée! Volte quando quiser, a porta está aberta.'],
          B1: ['Voilà, toute chaude, elle sort du four ! Revenez quand vous voulez : ici, on garde toujours une place.', 'Aqui está, bem quentinha, saiu do forno! Volte quando quiser: aqui sempre guardamos um lugar.'],
        })],
      },
      {
        de: p(n, 'Pas aujourd’hui, merci.', 'Je ne prends rien aujourd’hui, merci.', 'Je passe juste vous dire bonjour, je reviendrai pour manger.'),
        pt: p(n, 'Hoje não, obrigado.', 'Não vou levar nada hoje, obrigado.', 'Só passei para cumprimentá-la, voltarei para comer.'),
        ok: true,
        producoes: ['Merci, je reviendrai.', 'Je ne prends rien aujourd’hui.'],
        effect: 'fechar',
        reply: [lu({ A1: ['Pas de problème ! À bientôt !', 'Sem problema! Até breve!'], A2: ['Pas de problème ! Revenez quand vous voulez.', 'Sem problema! Volte quando quiser.'], B1: ['Pas de problème, ma porte reste ouverte même sans rien acheter.', 'Sem problema, minha porta continua aberta mesmo sem comprar nada.'] })],
      },
    ],
  }

  /** Prato e bebida de cada dia da semana na winstub. */
  const cardapio: Line[] = [
    lu({ A1: ['Lundi, c’est du poisson et du pain.', 'Segunda é peixe e pão.'], A2: ['Le lundi, je sers du poisson avec le pain de Madame Roux.', 'Na segunda, sirvo peixe com o pão da Madame Roux.'], B1: ['Le lundi, on commence doucement : du poisson chaud avec le pain de Madame Roux.', 'Na segunda, a gente começa devagar: peixe quente com o pão da Madame Roux.'] }, 'dia:seg'),
    lu({ A1: ['Mardi, on mange du poisson en famille.', 'Terça, comemos peixe em família.'], A2: ['Le mardi, il y a du poisson de la rivière, avec des pommes de terre.', 'Na terça tem peixe do rio, com batatas.'], B1: ['Le mardi, je sers du poisson avec des pommes de terre, comme le faisait ma mère.', 'Na terça, sirvo peixe com batatas, como fazia minha mãe.'] }, 'dia:ter'),
    lu({ A1: ['Mercredi, les enfants viennent manger ici.', 'Quarta, as crianças vêm comer aqui.'], A2: ['Le mercredi, les enfants du quartier viennent manger ici à midi.', 'Na quarta, as crianças do bairro vêm comer aqui ao meio-dia.'], B1: ['Le mercredi, il n’y a pas école le soir, alors les enfants du quartier viennent manger ici.', 'Na quarta não tem aula no fim do dia, então as crianças do bairro vêm comer aqui.'] }, 'dia:qua'),
    lu({ A1: ['Jeudi, c’est le jour des fruits.', 'Quinta é o dia das frutas.'], A2: ['Le jeudi, c’est le jour des fruits : un plat simple et bon.', 'Na quinta é o dia das frutas: um prato simples e bom.'], B1: ['Le jeudi, c’est le jour des fruits chauds : les gens du marché arrivent avec une faim terrible.', 'Na quinta é o dia das frutas quentes: o pessoal da feira chega com uma fome terrível.'] }, 'dia:qui'),
    lu({ A1: ['Vendredi soir, tout le monde vient dîner.', 'Sexta à noite, todo mundo vem jantar.'], A2: ['Le vendredi soir, tout le quartier vient dîner : il faut arriver tôt.', 'Na sexta à noite, o bairro inteiro vem jantar: é preciso chegar cedo.'], B1: ['Le vendredi soir, tout le quartier vient dîner ici, alors il vaut mieux réserver une table.', 'Na sexta à noite, o bairro inteiro vem jantar aqui, então é melhor reservar uma mesa.'] }, 'dia:sex'),
    lu({ A1: ['Samedi, tarte flambée pour tout le monde !', 'Sábado, tarte flambée para todo mundo!'], A2: ['Le samedi, c’est tarte flambée pour tout le monde, même les voyageurs.', 'No sábado é tarte flambée para todo mundo, até para os viajantes.'], B1: ['Le samedi, le four ne s’arrête pas : tarte flambée pour tout le monde, voisins et voyageurs.', 'No sábado o forno não para: tarte flambée para todo mundo, vizinhos e viajantes.'] }, 'dia:sab'),
    lu({ A1: ['Dimanche, je mange avec ma famille.', 'Domingo, eu como com minha família.'], A2: ['Le dimanche, je ferme tôt et je mange avec ma famille.', 'No domingo, fecho cedo e como com minha família.'], B1: ['Le dimanche, je ferme après midi : c’est le seul repas de la semaine avec toute ma famille.', 'No domingo, fecho depois do meio-dia: é a única refeição da semana com a família toda.'] }, 'dia:dom'),
  ]

  const lucie_dia: DialogNode = {
    curriculo: ['fr.can.cumprimentar', 'fr.can.pedir-comida', 'fr.can.perguntar', 'fr.gram.querer'],
    lines: [
      lu({ A1: ['Bonjour ! Vous avez faim ce matin ?', 'Bom dia! Está com fome esta manhã?'], A2: ['Bonjour ! Vous avez déjà faim ce matin ?', 'Bom dia! Já está com fome esta manhã?'], B1: ['Bonjour ! Vous avez déjà faim ce matin, ou vous passez juste dire bonjour ?', 'Bom dia! Já está com fome esta manhã, ou só passou para dar um oi?'] }, 'periodo:manha'),
      lu({ A1: ['Bonjour ! Une table pour vous ?', 'Boa tarde! Uma mesa para você?'], A2: ['Bonjour ! Il reste une table près de la fenêtre.', 'Boa tarde! Sobrou uma mesa perto da janela.'], B1: ['Bonjour ! Il me reste justement une table près de la fenêtre, avec vue sur la cathédrale.', 'Boa tarde! Sobrou justamente uma mesa perto da janela, com vista para a catedral.'] }, 'periodo:tarde'),
      lu({ A1: ['Vous revenez ce soir ? Bonne soirée à vous !', 'Você volta hoje à noite? Boa noite para você!'], A2: ['Vous revenez dîner ce soir ? La salle sera pleine, mais on trouve une place.', 'Você volta para jantar hoje à noite? O salão vai estar cheio, mas a gente acha um lugar.'], B1: ['Vous revenez pour le dîner ce soir ? La salle sera pleine, mais pour vous, on trouve toujours une place.', 'Você volta para o jantar hoje à noite? O salão vai estar cheio, mas para você sempre achamos um lugar.'] }, ['periodo:tarde', 'dia:sex']),
      lu({ A1: ['Comme d’habitude ? Votre table est prête.', 'O de sempre? Sua mesa está pronta.'], A2: ['Comme d’habitude ? Votre table près de la fenêtre est libre.', 'O de sempre? Sua mesa perto da janela está livre.'], B1: ['Comme d’habitude ? Votre table près de la fenêtre vous attend, je la garde pour vous.', 'O de sempre? Sua mesa perto da janela está esperando, eu guardo para você.'] }, 'lucie:habituee'),
      lu({ A1: ['Vous voilà ! Ça fait longtemps !', 'Aí está você! Faz tempo!'], A2: ['Vous voilà ! Ça fait longtemps, on parlait de vous.', 'Aí está você! Faz tempo, a gente falava de você.'], B1: ['Vous voilà enfin ! Ça faisait longtemps, toute la salle demandait de vos nouvelles.', 'Aí está você, enfim! Fazia tempo, o salão inteiro perguntava por você.'] }, 'ausente:3'),
      lu({ A1: ['Votre français est de plus en plus beau !', 'Seu francês está cada vez mais bonito!'], A2: ['Votre français est de plus en plus beau, on vous suit sans peine.', 'Seu francês está cada vez mais bonito, a gente acompanha sem esforço.'], B1: ['Votre français est de plus en plus beau : on vous suit sans peine, même quand la salle est pleine.', 'Seu francês está cada vez mais bonito: a gente acompanha sem esforço, mesmo com o salão cheio.'] }, ['elo:fr:bronze', '!elo:fr:prata']),
      lu({ A1: ['Vous parlez comme un vrai client d’ici !', 'Você fala como um verdadeiro freguês daqui!'], A2: ['Vous parlez déjà comme un vrai client d’ici, bravo !', 'Você já fala como um verdadeiro freguês daqui, parabéns!'], B1: ['Vous parlez déjà comme un vrai client d’ici : bientôt, vous allez parler comme les anciens du quartier !', 'Você já fala como um verdadeiro freguês daqui: logo vai falar como os antigos do bairro!'] }, 'elo:fr:prata'),
      // Falas de volta (`rev:`): palavras do Bastien e da Roux na boca da Lucie.
      lu({ A1: ['L’horloge de la cathédrale ? Il faut la voir !', 'O relógio da catedral? Tem que ver!'], A2: ['Vous avez vu l’horloge de la cathédrale ? Il faut la voir une fois.', 'Você viu o relógio da catedral? Tem que ver uma vez.'], B1: ['Vous avez déjà vu l’horloge de la cathédrale ? Mes enfants la regardent comme un film.', 'Você já viu o relógio da catedral? Meus filhos olham para ele como se fosse um filme.'] }, 'rev:horloge'),
      lu({ A1: ['À midi et demi, les apôtres passent. Magnifique !', 'Ao meio-dia e meia, os apóstolos passam. Magnífico!'], A2: ['À midi et demi, les apôtres passent dans l’horloge. J’y vais parfois.', 'Ao meio-dia e meia, os apóstolos passam no relógio. Às vezes eu vou.'], B1: ['À midi et demi, les douze apôtres passent dans l’horloge : je ferme cinq minutes pour aller les voir.', 'Ao meio-dia e meia, os doze apóstolos passam no relógio: fecho cinco minutos para ir vê-los.'] }, 'rev:apôtre'),
      lu({ A1: ['Mes amis viennent de Kehl en tram.', 'Meus amigos vêm de Kehl de bonde.'], A2: ['Mes amis allemands viennent de Kehl en tram pour dîner ici.', 'Meus amigos alemães vêm de Kehl de bonde para jantar aqui.'], B1: ['Mes amis allemands prennent le tram à Kehl et traversent le Rhin juste pour dîner chez moi.', 'Meus amigos alemães pegam o bonde em Kehl e atravessam o Reno só para jantar na minha casa.'] }, 'rev:tram'),
      lu({ A1: ['Le pain de Madame Roux est le meilleur.', 'O pão da Madame Roux é o melhor.'], A2: ['Le pain de Madame Roux est le meilleur pour finir le repas.', 'O pão da Madame Roux é o melhor para acabar a refeição.'], B1: ['Je ne sers que le pain de Madame Roux : rien de mieux pour finir un repas.', 'Só sirvo o pão da Madame Roux: nada melhor para terminar uma refeição.'] }, 'rev:pain'),
      // Consequências cruzadas: o que o Bastien e a Roux contaram.
      lu({ A1: ['Bastien dit que vous connaissez la ville.', 'O Bastien diz que você conhece a cidade.'], A2: ['Bastien dit que vous connaissez déjà bien la ville.', 'O Bastien diz que você já conhece bem a cidade.'], B1: ['Bastien m’a dit que vous connaissez déjà la ville mieux que certains voisins.', 'O Bastien me disse que você já conhece a cidade melhor que alguns vizinhos.'] }, ['bastien:quartiers', '!bastien:guide']),
      lu({ A1: ['Bastien était le maître de mes enfants !', 'O Bastien foi o professor dos meus filhos!'], A2: ['Bastien vous a parlé de l’école ? Il était le maître de mes enfants.', 'O Bastien te falou da escola? Ele foi o professor dos meus filhos.'], B1: ['Bastien vous a parlé de son école ? Il a été le maître de mes deux enfants, ils l’adorent encore.', 'O Bastien te falou da escola dele? Ele foi o professor dos meus dois filhos, eles ainda o adoram.'] }, 'bastien:ecole'),
      lu({ A1: ['Vous montrez la ville aux gens ? Très bien !', 'Você mostra a cidade às pessoas? Muito bem!'], A2: ['On dit que vous montrez la ville aux gens perdus ? C’est beau !', 'Dizem que você mostra a cidade às pessoas perdidas? Que bonito!'], B1: ['Toute la place dit que vous avez aidé une dame perdue : vous êtes guide maintenant !', 'A praça inteira diz que você ajudou uma senhora perdida: agora você é guia!'] }, 'bastien:guide'),
      lu({ A1: ['Madame Roux dit merci pour le pain !', 'A Madame Roux agradece pelo pão!'], A2: ['Madame Roux m’a dit merci pour votre message.', 'A Madame Roux me agradeceu pelo seu recado.'], B1: ['Madame Roux m’a dit merci pour votre message : nos deux maisons travaillent ensemble maintenant.', 'A Madame Roux me agradeceu pelo seu recado: nossas duas casas trabalham juntas agora.'] }, ['roux:lucie', '!lucie:merci']),
      ...cardapio,
    ],
    choices: [
      {
        de: p(n, 'Un croissant, s’il vous plaît.', 'Je voudrais un croissant, s’il vous plaît.', 'Est-ce que vous avez encore un croissant du matin ?'),
        pt: p(n, 'Um croissant, por favor.', 'Queria um croissant, por favor.', 'A senhora ainda tem algum croissant da manhã?'),
        ok: false,
        reply: [lu({
          A1: ['Un croissant ? C’est chez Madame Roux, en face !', 'Um croissant? É na Madame Roux, em frente!'],
          A2: ['Un croissant ? Pour ça, il faut aller à la boulangerie, juste là.', 'Um croissant? Para isso tem que ir à padaria, logo ali.'],
          B1: ['Un croissant ? Ah non, ici on n’en fait pas : il faut traverser la place jusqu’à la boulangerie.', 'Um croissant? Ah não, aqui não fazemos: tem que atravessar a praça até a padaria.'],
        })],
      },
      {
        de: p(n, 'Quel est le prix d’un repas ?', 'Combien coûte le repas du jour ?', 'Combien coûte le repas du jour, avec la boisson ?'),
        pt: p(n, 'Quanto custa uma refeição?', 'Quanto custa o prato do dia?', 'Quanto custa o prato do dia com bebida?'),
        ok: true,
        info: true,
        reply: [lu({
          A1: ['Neuf euros, avec l’eau et le pain.', 'Nove euros, com água e pão.'],
          A2: ['Neuf euros, avec l’eau et le pain. Le jus de pomme est en plus.', 'Nove euros, com água e pão. O suco de maçã é à parte.'],
          B1: ['Neuf euros avec l’eau et le pain ; le jus de pomme est en plus, mais il vaut le coup.', 'Nove euros com água e pão; o suco de maçã é à parte, mas vale a pena.'],
        })],
      },
      {
        de: p(n, 'Une tarte flambée, s’il vous plaît.', 'Je voudrais une tarte flambée, s’il vous plaît.', 'Une tarte flambée bien chaude pour moi, s’il vous plaît.'),
        pt: p(n, 'Uma tarte flambée, por favor.', 'Queria uma tarte flambée, por favor.', 'Uma tarte flambée bem quente para mim, por favor.'),
        ok: true,
        cost: 900,
        producoes: ['Une tarte flambée, s’il vous plaît.', 'Je voudrais une tarte flambée.', 'Je prends une tarte flambée.'],
        set: ['lucie:habituee'],
        effect: 'fechar',
        reward: { item: 'tarte-flambee' },
        reply: [lu({ A1: ['Elle sort du four ! Bon repas !', 'Já sai do forno! Boa refeição!'], A2: ['Elle sort du four tout de suite ! Bon repas !', 'Já sai do forno! Boa refeição!'], B1: ['Elle sort du four dans deux minutes ! Bon repas, et à demain.', 'Sai do forno em dois minutos! Boa refeição, e até amanhã.'] })],
      },
      {
        de: p(n, 'Un jus de pomme, s’il vous plaît.', 'Je voudrais un jus de pomme bien frais.', 'Juste un jus de pomme bien frais, s’il vous plaît.'),
        pt: p(n, 'Um suco de maçã, por favor.', 'Queria um suco de maçã bem gelado.', 'Só um suco de maçã bem gelado, por favor.'),
        ok: true,
        cost: 300,
        producoes: ['Un jus de pomme, s’il vous plaît.', 'Je voudrais un jus de pomme.', 'Je prends un verre de jus de pomme.'],
        set: ['lucie:habituee'],
        effect: 'fechar',
        reward: { item: 'jus-pomme' },
        reply: [lu({ A1: ['Un grand verre, bien frais !', 'Um copo grande, bem gelado!'], A2: ['Voilà un grand verre bien frais ! À demain !', 'Aqui está um copo grande bem gelado! Até amanhã!'], B1: ['Voilà un grand verre bien frais, les pommes sont d’hier. À demain !', 'Aqui está um copo grande bem gelado, as maçãs são de ontem. Até amanhã!'] })],
      },
      {
        de: 'Aujourd’hui sans aide !',
        pt: 'Hoje sem ajuda!',
        if: '!rev:tarte flambée',
        ok: true,
        next: 'lucie_sans_aide',
        producoes: ['Sans aide, s’il vous plaît.', 'Aujourd’hui sans aide, s’il vous plaît.'],
      },
      {
        de: p(n, 'Rien aujourd’hui, merci. À demain !', 'Je passe juste dire bonjour. À demain !', 'Je ne prends rien aujourd’hui, je passais juste vous dire bonjour.'),
        pt: p(n, 'Nada hoje, obrigado. Até amanhã!', 'Só passei para dar um oi. Até amanhã!', 'Não vou levar nada hoje, só passei para cumprimentá-la.'),
        ok: true,
        producoes: ['Bonjour Lucie, à demain !', 'Rien aujourd’hui, merci.'],
        effect: 'fechar',
        reply: [lu({ A1: ['Pas de problème ! À demain !', 'Sem problema! Até amanhã!'], A2: ['Pas de problème, la porte est toujours ouverte !', 'Sem problema, a porta está sempre aberta!'], B1: ['Pas de problème : ici, on peut passer sans rien commander, la porte reste ouverte.', 'Sem problema: aqui pode-se passar sem pedir nada, a porta continua aberta.'] })],
      },
    ],
  }

  // Cena sem tradução (molde de `hug_ohne` / `roux_sans_aide`): pede la tarte flambée sem dizer a palavra.
  const lucie_sans_aide: DialogNode = {
    curriculo: ['fr.can.pedir-comida', 'fr.gram.querer'],
    semGlosa: true,
    lines: [
      lu({ A1: ['D’accord, sans aide ! Je vous écoute.', 'Combinado, sem ajuda! Estou ouvindo.'], A2: ['D’accord, ce matin, sans aide ! Je vous écoute.', 'Combinado, hoje sem ajuda! Estou ouvindo.'], B1: ['D’accord, cette fois on fait ça sans aucune aide : je vous écoute.', 'Combinado, hoje vamos sem ajuda nenhuma: estou ouvindo.'] }),
      lu({ A1: ['Notre plat. Très fin, il sort du four.', 'Nosso prato. Bem fino, sai do forno.'], A2: ['C’est le plat d’Alsace : très fin, chaud, avec de la crème.', 'É o prato da Alsácia: bem fino, quente, com creme.'], B1: ['C’est le plat de notre région : une pâte très fine, de la crème, des oignons, et elle sort du four.', 'É o prato da nossa região: uma massa bem fina, creme, cebola, e sai do forno.'] }),
    ],
    choices: [
      {
        de: 'Un jus de pomme, s’il vous plaît.',
        pt: 'Um suco de maçã, por favor.',
        ok: false,
        reply: [lu({ A1: ['Non, ça, on le boit ! Le plat ?', 'Não, isso a gente bebe! E o prato?'], A2: ['Non, ça, c’est pour boire ! Je parle du plat chaud.', 'Não, isso é de beber! Estou falando do prato quente.'], B1: ['Non, ça, c’est pour boire ! Je parle du plat chaud, celui qui sort du four.', 'Não, isso é de beber! Estou falando do prato quente, o que sai do forno.'] })],
      },
      {
        de: 'Une…, s’il vous plaît.',
        pt: 'Uma …, por favor.',
        ok: true,
        cost: 900,
        producoes: ['Une tarte flambée, s’il vous plaît.', 'Une tarte flambée.', 'Je voudrais une tarte flambée.', 'Je prends une tarte flambée.', 'Bonjour, une tarte flambée, s’il vous plaît.'],
        set: ['lucie:habituee', 'lucie:sans-aide'],
        setIfDemonstrated: ['lucie:sans-aide'],
        effect: 'fechar',
        reward: { item: 'tarte-flambee' },
        reply: [lu({ A1: ['Oui, une tarte flambée ! Très bien !', 'Sim, uma tarte flambée! Muito bem!'], A2: ['Oui, une tarte flambée ! Bon repas et à demain !', 'Sim, uma tarte flambée! Boa refeição e até amanhã!'], B1: ['Oui, exactement, une tarte flambée ! Elle sort du four, bon repas !', 'Sim, exatamente, uma tarte flambée! Ela saiu do forno, boa refeição!'] })],
      },
      {
        de: 'Je ne sais plus.',
        pt: 'Não lembro mais.',
        ok: true,
        effect: 'fechar',
        reply: [lu({ A1: ['Ce n’est rien : une tarte flambée !', 'Não tem problema: uma tarte flambée!'], A2: ['Ce n’est rien : c’est une tarte flambée ! À demain !', 'Não tem problema: é uma tarte flambée! Até amanhã!'], B1: ['Ce n’est rien du tout : c’était la tarte flambée ! Demain, vous allez la trouver.', 'Não tem problema nenhum: era a tarte flambée! Amanhã você vai achar.'] })],
      },
    ],
  }

  // Capítulo 1 da Lucie: as refeições do dia na França (quem come quando).
  const lucie_repas: DialogNode = {
    curriculo: ['fr.can.comprar-alimentos', 'fr.can.perguntar', 'fr.gram.interrogacao'],
    lines: [
      lu({ A1: ['En France, le repas de midi est long.', 'Na França, a refeição do meio-dia é longa.'], A2: ['En France, le repas de midi est souvent long : on prend le temps.', 'Na França, a refeição do meio-dia costuma ser longa: a gente não tem pressa.'], B1: ['En France, le repas de midi peut durer une heure : on s’arrête vraiment, même au travail.', 'Na França, a refeição do meio-dia pode durar uma hora: a gente para de verdade, mesmo no trabalho.'] }),
      lu({ A1: ['Le dîner, c’est vers huit heures du soir.', 'O jantar é por volta das oito da noite.'], A2: ['Le dîner, c’est plus tard, vers huit heures du soir, en famille.', 'O jantar é mais tarde, por volta das oito da noite, em família.'], B1: ['Le dîner arrive plus tard, vers huit heures du soir, quand toute la famille est enfin rentrée.', 'O jantar vem mais tarde, por volta das oito da noite, quando a família inteira finalmente voltou.'] }),
      lu({ A1: ['Est-ce que chez vous, c’est pareil ?', 'Na sua casa é igual?'], A2: ['Est-ce que chez vous, au Brésil, c’est pareil ?', 'Na sua casa, no Brasil, é igual?'], B1: ['Est-ce que chez vous, au Brésil, on mange aussi à ces heures-là ?', 'Na sua casa, no Brasil, também se come nesses horários?'] }),
    ],
    choices: [
      {
        de: p(n, 'Ici, on dîne à cinq heures ?', 'Alors, on dîne à cinq heures ici ?', 'Donc ici, le dîner est à cinq heures de l’après-midi ?'),
        pt: p(n, 'Aqui se janta às cinco?', 'Então, aqui se janta às cinco?', 'Então aqui o jantar é às cinco da tarde?'),
        ok: false,
        reply: [lu({ A1: ['Non ! À cinq heures, c’est pour les enfants.', 'Não! Às cinco é para as crianças.'], A2: ['Non, à cinq heures, les enfants prennent un fruit ! On dîne à huit heures.', 'Não, às cinco as crianças comem uma fruta! O jantar é às oito.'], B1: ['Non, à cinq heures, c’est le petit repas des enfants après l’école ! Le dîner, on le prend vers huit heures.', 'Não, às cinco é o lanchinho das crianças depois da escola! O jantar a gente faz por volta das oito.'] })],
      },
      {
        de: p(n, 'Et le matin, on mange quoi ?', 'Et le matin, qu’est-ce qu’on mange ?', 'Et le matin, qu’est-ce que les gens mangent en général ?'),
        pt: p(n, 'E de manhã, o que se come?', 'E de manhã, o que se come?', 'E de manhã, o que as pessoas costumam comer?'),
        ok: true,
        info: true,
        reply: [lu({ A1: ['Du pain, un café, un fruit.', 'Pão, um café, uma fruta.'], A2: ['Du pain de chez Roux, un café et parfois un fruit.', 'Pão da Roux, um café e às vezes uma fruta.'], B1: ['En général, un peu de pain de chez Roux, un café au lait et parfois un fruit, pas plus.', 'Em geral, um pouco de pão da Roux, um café com leite e às vezes uma fruta, nada mais.'] })],
      },
      {
        de: p(n, 'Chez moi, on mange à midi aussi !', 'Chez moi aussi, le repas de midi est important.', 'Chez moi aussi, le repas de midi compte beaucoup, mais le dîner est plus tôt.'),
        pt: p(n, 'Na minha casa também se come ao meio-dia!', 'Na minha casa a refeição do meio-dia também é importante.', 'Na minha casa o almoço também é importante, mas o jantar é mais cedo.'),
        ok: true,
        producoes: ['Chez moi, on mange à midi.', 'Le dîner est à huit heures.', 'J’aime le repas de midi.', 'Chez moi, c’est pareil.'],
        effect: 'fechar',
        reward: { xp: 15, friend: 'Lucie' },
        rewardOnce: 'lucie:repas:xp',
        reply: [lu({ A1: ['Alors c’est comme ici ! Revenez dîner.', 'Então é como aqui! Volte para jantar.'], A2: ['Alors on se ressemble ! Revenez dîner un soir, je vous garde une place.', 'Então somos parecidos! Volte para jantar uma noite, guardo um lugar para você.'], B1: ['Alors on se ressemble ! Revenez dîner un soir : je vous montre les gens du quartier.', 'Então somos parecidos! Volte para jantar uma noite: vou te apresentar o pessoal do bairro.'] })],
      },
    ],
  }

  // Capítulo 2 da Lucie: a família, a mãe e as crianças, a mesa de amigos.
  const lucie_famille: DialogNode = {
    curriculo: ['fr.can.familia'],
    lines: [
      lu({ A1: ['Ma mère m’a appris la tarte flambée.', 'Minha mãe me ensinou a tarte flambée.'], A2: ['C’est ma mère qui m’a donné la recette de la tarte flambée.', 'Foi minha mãe quem me deu a receita da tarte flambée.'], B1: ['C’est ma mère qui m’a appris la tarte flambée, et sa mère avant elle, dans le village de mes parents.', 'Foi minha mãe quem me ensinou a tarte flambée, e a mãe dela antes, na aldeia dos meus pais.'] }),
      lu({ A1: ['J’ai deux enfants : Louise et Marc.', 'Tenho dois filhos: Louise e Marc.'], A2: ['J’ai deux enfants, Louise et Marc. Ils aident après l’école.', 'Tenho dois filhos, Louise e Marc. Eles ajudam depois da escola.'], B1: ['J’ai deux enfants, Louise et Marc : après l’école, ils mettent les tables et servent l’eau.', 'Tenho dois filhos, Louise e Marc: depois da escola, eles põem as mesas e servem a água.'] }),
      lu({ A1: ['Le dimanche, nos amis viennent à table.', 'No domingo, nossos amigos vêm à mesa.'], A2: ['Le dimanche, nos amis viennent manger : on est parfois quinze à table !', 'No domingo, nossos amigos vêm comer: às vezes somos quinze à mesa!'], B1: ['Le dimanche, nos amis viennent manger chez nous : on se retrouve parfois quinze autour de la même table.', 'No domingo, nossos amigos vêm comer em casa: às vezes somos quinze em volta da mesma mesa.'] }),
    ],
    choices: [
      {
        de: p(n, 'Vos enfants travaillent la nuit ?', 'Vos enfants travaillent ici la nuit ?', 'Vos enfants travaillent tard le soir avec vous ?'),
        pt: p(n, 'Seus filhos trabalham à noite?', 'Seus filhos trabalham aqui à noite?', 'Seus filhos trabalham até tarde com a senhora?'),
        ok: false,
        reply: [lu({ A1: ['La nuit ? Non ! Ils dorment, ils sont petits.', 'À noite? Não! Eles dormem, são pequenos.'], A2: ['La nuit ? Non, ils sont petits : ils aident juste après l’école.', 'À noite? Não, eles são pequenos: só ajudam depois da escola.'], B1: ['Le soir ? Non, ils sont encore petits : ils aident une heure après l’école, puis c’est l’heure des devoirs.', 'À noite? Não, eles ainda são pequenos: ajudam uma hora depois da escola, depois é hora da lição de casa.'] })],
      },
      {
        de: p(n, 'Quel âge ont vos enfants ?', 'Quel âge ont Louise et Marc ?', 'Louise et Marc vont à quelle école ?'),
        pt: p(n, 'Quantos anos têm seus filhos?', 'Quantos anos têm Louise e Marc?', 'Em que escola Louise e Marc estudam?'),
        ok: true,
        info: true,
        reply: [lu({ A1: ['Louise a neuf ans, Marc sept.', 'A Louise tem nove anos, o Marc sete.'], A2: ['Louise a neuf ans, Marc sept. Leur école est dans la rue d’à côté.', 'A Louise tem nove anos, o Marc sete. A escola deles é na rua ao lado.'], B1: ['Louise a neuf ans et Marc sept ; ils vont à l’école de la rue d’à côté, celle de Bastien autrefois.', 'A Louise tem nove anos e o Marc sete; vão à escola da rua vizinha, a que era do Bastien.'] })],
      },
      {
        de: p(n, 'Ma famille aussi aime les grands repas.', 'Dans ma famille aussi, on mange tous ensemble.', 'Dans ma famille aussi, le repas du dimanche est sacré : tout le monde vient.'),
        pt: p(n, 'Minha família também gosta de grandes refeições.', 'Na minha família também comemos todos juntos.', 'Na minha família também, a refeição de domingo é sagrada: todos vêm.'),
        ok: true,
        producoes: ['Ma famille aime les grands repas.', 'Chez moi aussi, on mange ensemble.', 'J’aime manger avec mes amis.', 'Ma mère cuisine très bien.'],
        effect: 'fechar',
        reward: { xp: 15, friend: 'Lucie' },
        rewardOnce: 'lucie:famille:xp',
        reply: [lu({ A1: ['Alors vous êtes de la famille !', 'Então você é da família!'], A2: ['Alors vous comprenez tout ! Vous êtes un peu de la famille.', 'Então você entende tudo! Você é um pouco da família.'], B1: ['Alors vous comprenez tout : ici, celui qui vient à la table devient un peu de la famille.', 'Então você entende tudo: aqui, quem se senta à mesa vira um pouco da família.'] })],
      },
    ],
  }

  // Capítulo 3 da Lucie: o forno e a parceria com a Madame Roux (consequência cruzada: recado para a padaria).
  const lucie_roux: DialogNode = {
    curriculo: ['fr.can.cumprimentar', 'fr.gram.interrogacao', 'fr.gram.querer', 'fr.can.agradecer'],
    lines: [
      lu({ A1: ['Avant, la tarte flambée allait au four du pain.', 'Antes, a tarte flambée ia ao forno do pão.'], A2: ['Avant, on faisait les tartes flambées dans le four du pain, à la maison.', 'Antigamente, a tarte flambée era assada no forno do pão.'], B1: ['Autrefois, en Alsace, on mettait la tarte flambée dans le four à bois, juste avant le pain.', 'Antigamente, na Alsácia, a tarte flambée ia para o forno a lenha, logo antes do pão.'] }),
      lu({ A1: ['Dimanche, je veux faire pareil avec Madame Roux.', 'No domingo, quero fazer igual com a Madame Roux.'], A2: ['Dimanche, je voudrais faire la même chose avec Madame Roux.', 'No domingo, eu queria fazer a mesma coisa com a Madame Roux.'], B1: ['Dimanche, j’aimerais faire comme avant : utiliser le grand four de Madame Roux pour toute la place.', 'No domingo, eu gostaria de fazer como antes: usar o forno grande da Madame Roux para a praça toda.'] }),
      lu({ A1: ['Est-ce que vous pouvez lui demander ?', 'Você pode pedir a ela?'], A2: ['Est-ce que vous pouvez lui demander son four pour dimanche ?', 'Você pode pedir o forno dela para domingo?'], B1: ['Est-ce que vous pourriez lui demander si son four est libre dimanche matin ?', 'Você poderia perguntar a ela se o forno está livre domingo de manhã?'] }),
    ],
    choices: [
      {
        de: p(n, 'Je demande à Henri ?', 'Je vais demander à Henri, le bouquiniste ?', 'Vous voulez que je demande ça à Henri, à la table de livres ?'),
        pt: p(n, 'Pergunto ao Henri?', 'Vou perguntar ao Henri, o livreiro?', 'A senhora quer que eu pergunte isso ao Henri, na banca de livros?'),
        ok: false,
        reply: [lu({ A1: ['Henri ? Il n’a pas de four ! Madame Roux.', 'O Henri? Ele não tem forno! A Madame Roux.'], A2: ['Henri ? Il vend des livres, pas du pain ! Il faut demander à Madame Roux.', 'O Henri? Ele vende livros, não pão! Tem que pedir à Madame Roux.'], B1: ['Henri ? Il a beaucoup de livres mais aucun four ! Non, c’est Madame Roux, à la boulangerie.', 'O Henri? Ele tem muitos livros mas nenhum forno! Não, é a Madame Roux, na padaria.'] })],
      },
      {
        de: p(n, 'Le four doit être très chaud ?', 'Pourquoi le four du pain est meilleur ?', 'Pourquoi le four du boulanger est-il meilleur pour la tarte ?'),
        pt: p(n, 'O forno precisa estar muito quente?', 'Por que o forno de pão é melhor?', 'Por que o forno do padeiro é melhor para a tarte?'),
        ok: true,
        info: true,
        reply: [lu({ A1: ['Oui, très chaud ! Deux minutes, c’est fini.', 'Sim, muito quente! Dois minutos, pronto.'], A2: ['Oui, très chaud : en deux minutes, la tarte flambée est prête.', 'Sim, muito quente: em dois minutos a tarte fica pronta.'], B1: ['Parce qu’il est très chaud : en deux ou trois minutes, la pâte devient légère et le bord un peu noir.', 'Porque é muito quente: em dois ou três minutos a massa fica leve e a borda um pouco escura.'] })],
      },
      {
        de: p(n, 'Oui ! Je vais voir Madame Roux.', 'Bien sûr, je vais demander à Madame Roux.', 'Avec plaisir, je passe tout de suite à la boulangerie demander le four.'),
        pt: p(n, 'Sim! Vou ver a Madame Roux.', 'Claro, vou perguntar à Madame Roux.', 'Com prazer, passo agora mesmo na padaria para pedir o forno.'),
        ok: true,
        producoes: ['Oui, je vais voir Madame Roux.', 'Je demande le four pour dimanche.', 'D’accord, je passe à la boulangerie.'],
        set: ['lucie:commande-roux'],
        effect: 'fechar',
        reward: { xp: 15, friend: 'Lucie' },
        rewardOnce: 'lucie:roux:xp',
        reply: [lu({ A1: ['Merci ! Dites bonjour à Madame Roux pour moi.', 'Obrigada! Mande um oi meu para a Madame Roux.'], A2: ['Merci beaucoup ! Dites bonjour à Madame Roux, et revenez me dire sa réponse.', 'Muito obrigada! Mande um oi, e volte para me contar a resposta.'], B1: ['Merci beaucoup ! Dites bonjour de ma part à Madame Roux, puis revenez me raconter ce qu’elle en pense.', 'Muito obrigada! Mande um oi meu, depois volte para me contar o que ela acha.'] })],
      },
    ],
  }

  // Na padaria (capítulo `antes` da Roux): o herói leva o pedido da Lucie.
  const roux_lucie: DialogNode = {
    curriculo: ['fr.can.agradecer'],
    lines: [
      diz('roux', { A1: ['Lucie veut mon four dimanche ? Avec plaisir !', 'A Lucie quer meu forno no domingo? Com prazer!'], A2: ['Lucie veut mon four dimanche ? Avec plaisir, comme nos mères avant nous !', 'A Lucie quer meu forno no domingo? Com prazer, como nossas mães antes de nós!'], B1: ['Lucie veut mon four dimanche ? Avec grand plaisir : nos mères faisaient exactement la même chose.', 'A Lucie quer meu forno no domingo? Com muito prazer: nossas mães faziam exatamente a mesma coisa.'] }),
      diz('roux', { A1: ['Le pain d’abord, puis les tartes flambées.', 'Primeiro o pão, depois as tartes flambées.'], A2: ['D’abord le pain à six heures, puis les tartes flambées à dix heures.', 'Primeiro o pão às seis, depois as tartes flambées às dez.'], B1: ['D’abord le pain à six heures, puis les tartes flambées vers dix heures, juste quand Théo commence à jouer.', 'Primeiro o pão às seis, depois as tartes flambées por volta das dez, bem quando o Théo começa a tocar.'] }),
    ],
    choices: [
      {
        de: p(n, 'Le four est libre à six heures ?', 'Lucie peut venir à six heures, alors ?', 'Lucie peut donc utiliser le four dès six heures ?'),
        pt: p(n, 'O forno está livre às seis?', 'Então a Lucie pode vir às seis?', 'Então a Lucie pode usar o forno a partir das seis?'),
        ok: false,
        reply: [diz('roux', { A1: ['Non, six heures, c’est mon pain ! Dix heures.', 'Não, às seis é o meu pão! Às dez.'], A2: ['Non, à six heures, c’est mon pain ! Lucie vient à dix heures.', 'Não, às seis é o meu pão! A Lucie vem às dez.'], B1: ['Non, à six heures le four est plein de pain ! Lucie peut venir à dix heures, pas avant.', 'Não, às seis o forno está cheio de pão! A Lucie pode vir às dez, não antes.'] })],
      },
      {
        de: p(n, 'Merci ! Je dis dix heures à Lucie.', 'Merci ! Je vais dire dix heures à Lucie.', 'Merci beaucoup ! Je retourne dire à Lucie que le four est à elle à dix heures.'),
        pt: p(n, 'Obrigado! Digo dez horas à Lucie.', 'Obrigado! Vou dizer dez horas à Lucie.', 'Muito obrigado! Vou voltar para dizer à Lucie que o forno é dela às dez.'),
        ok: true,
        producoes: ['Merci, je dis dix heures à Lucie.', 'Le four est libre à dix heures.', 'Je vais voir Lucie.'],
        effect: 'fechar',
        reward: { xp: 15, friend: 'Madame Roux' },
        rewardOnce: 'roux:lucie:xp',
        reply: [diz('roux', { A1: ['Parfait ! Quel beau dimanche !', 'Perfeito! Que belo domingo!'], A2: ['Parfait ! Ce dimanche, toute la place va manger ensemble.', 'Perfeito! Neste domingo, a praça inteira vai comer junto.'], B1: ['Parfait ! Pain, tartes flambées et musique : ce dimanche, toute la place va manger ensemble.', 'Perfeito! Pão, tartes flambées e música: neste domingo, a praça inteira vai comer junto.'] })],
      },
    ],
  }

  // Capítulo 4 da Lucie: o retorno com a resposta da Roux (fecha o fio `table-lucie`).
  const lucie_merci: DialogNode = {
    curriculo: ['fr.gram.etre', 'fr.can.perguntar', 'fr.gram.interrogacao'],
    lines: [
      lu({ A1: ['Alors ? Madame Roux est d’accord ?', 'E então? A Madame Roux concorda?'], A2: ['Alors, qu’est-ce que Madame Roux a répondu ?', 'E então, o que a Madame Roux respondeu?'], B1: ['Alors, vous avez pu parler avec Madame Roux ? Qu’est-ce qu’elle a répondu ?', 'E então, conseguiu falar com a Madame Roux? O que ela respondeu?'] }),
      lu({ A1: ['Théo joue de la musique dimanche ?', 'O Théo toca música no domingo?'], A2: ['Et Théo vient avec son accordéon dimanche ?', 'E o Théo vem com o acordeão no domingo?'], B1: ['On m’a dit que Théo viendrait avec son accordéon : ce serait une vraie fête de quartier.', 'Me disseram que o Théo viria com o acordeão: seria uma verdadeira festa de bairro.'] }),
    ],
    choices: [
      {
        de: p(n, 'Non, elle ferme dimanche.', 'Elle dit que le four est fermé dimanche.', 'Elle préfère garder son four fermé le dimanche.'),
        pt: p(n, 'Não, ela fecha no domingo.', 'Ela diz que o forno fica fechado no domingo.', 'Ela prefere manter o forno fechado no domingo.'),
        ok: false,
        reply: [lu({ A1: ['Vraiment ? Je crois qu’elle a dit oui !', 'Sério? Acho que ela disse sim!'], A2: ['Vraiment ? Je l’ai vue sourire tout à l’heure, elle a dit oui !', 'Sério? Eu a vi sorrir agora há pouco, ela disse sim!'], B1: ['Vraiment ? Pourtant je l’ai vue sourire par la fenêtre : je suis sûre qu’elle a dit oui.', 'Sério? Mas eu a vi sorrir pela janela: tenho certeza de que ela disse sim.'] })],
      },
      {
        de: p(n, 'Oui ! Le four est libre à dix heures.', 'Oui ! Vous avez le four à dix heures, après le pain.', 'Oui ! Le four est à vous dimanche à dix heures, juste après le pain.'),
        pt: p(n, 'Sim! O forno está livre às dez.', 'Sim! A senhora tem o forno às dez, depois do pão.', 'Sim! O forno é seu no domingo às dez, logo depois do pão.'),
        ok: true,
        producoes: ['Oui, le four est libre à dix heures.', 'Madame Roux est d’accord.', 'Dimanche à dix heures, après le pain.'],
        effect: 'fechar',
        reward: { xp: 20, item: 'tarte-flambee', friend: 'Lucie' },
        rewardOnce: 'lucie:merci:xp',
        reply: [lu({ A1: ['Merci ! Voilà une tarte flambée pour vous.', 'Obrigada! Tome uma tarte flambée para você.'], A2: ['Merci mille fois ! Voilà une tarte flambée, c’est pour moi.', 'Mil vezes obrigada! Tome uma tarte flambée, é por minha conta.'], B1: ['Merci mille fois ! Prenez cette tarte flambée offerte : dimanche, vous serez à ma table, pas au service.', 'Mil vezes obrigada! Tome, uma tarte flambée de presente: no domingo você fica à minha mesa, não no serviço.'] })],
      },
    ],
  }

  // ─────────────────────── Bastien (vizinho e guia diante da catedral) ───────────────────────

  const bastien_oi: DialogNode = {
    curriculo: ['fr.can.cumprimentar', 'fr.can.apresentar-se', 'fr.can.localizar', 'fr.can.marcar-encontro'],
    lines: [
      ba({ A1: ['Bonjour ! Moi, c’est Bastien. Vous cherchez quelque chose ?', 'Bom dia! Eu sou o Bastien. Procura alguma coisa?'], A2: ['Bonjour ! Je m’appelle Bastien. Vous avez l’air de chercher quelque chose.', 'Bom dia! Meu nome é Bastien. Parece que você está procurando algo.'], B1: ['Bonjour ! Je m’appelle Bastien, j’habite la place depuis toujours. Vous avez l’air de chercher quelque chose.', 'Bom dia! Meu nome é Bastien, moro na praça desde sempre. Parece que você procura algo.'] }),
      ba({ A1: ['Je connais chaque rue de cette ville.', 'Conheço cada rua desta cidade.'], A2: ['Je connais chaque rue de la ville, vous pouvez demander.', 'Conheço cada rua da cidade, pode perguntar.'], B1: ['Je connais chaque rue et chaque pierre de la ville : vous pouvez tout me demander.', 'Conheço cada rua e cada pedra da cidade: pergunte o que quiser.'] }),
      ba({ A1: ['Et la cathédrale ? Vous avez vu l’horloge ?', 'E a catedral? Você viu o relógio?'], A2: ['Et dans la cathédrale, vous avez déjà vu l’horloge ?', 'E na catedral, você já viu o relógio?'], B1: ['Et dans la cathédrale, vous avez déjà vu la grande horloge ? Elle a presque deux cents ans.', 'E na catedral, você já viu o grande relógio? Ele tem quase duzentos anos.'] }),
      ba({ A1: ['Vous avez lu la plaque ! Très bien.', 'Você leu a placa! Muito bem.'], A2: ['Vous avez déjà lu la plaque de l’horloge, très bien !', 'Você já leu a placa do relógio, muito bem!'], B1: ['Je vous ai vu lire la plaque de l’horloge : vous savez vraiment regarder une ville !', 'Eu vi você lendo a placa do relógio: você sabe mesmo olhar uma cidade!'] }, 'horloge:lue'),
      ba({ A1: ['Vous avez mangé chez Lucie ? Bon choix !', 'Você comeu na Lucie? Boa escolha!'], A2: ['Vous avez déjà mangé chez Lucie ? C’est le meilleur choix.', 'Você já comeu na Lucie? É a melhor escolha.'], B1: ['Vous avez déjà mangé chez Lucie, je crois ? C’était le meilleur choix possible.', 'Você já comeu na Lucie, acho? Foi a melhor escolha possível.'] }, 'lucie:c1'),
    ],
    choices: [
      {
        de: p(n, 'Oui, je cherche la tour Eiffel.', 'Oui, où est la tour Eiffel, s’il vous plaît ?', 'Oui, est-ce que la tour Eiffel est loin d’ici ?'),
        pt: p(n, 'Sim, procuro a Torre Eiffel.', 'Sim, onde fica a Torre Eiffel, por favor?', 'Sim, a Torre Eiffel fica longe daqui?'),
        ok: false,
        reply: [ba({ A1: ['La tour Eiffel ? Elle est à Paris !', 'A Torre Eiffel? Ela fica em Paris!'], A2: ['La tour Eiffel ? Elle est à Paris, à deux heures de train !', 'A Torre Eiffel? Fica em Paris, a duas horas de trem!'], B1: ['La tour Eiffel ? Elle est à Paris, à presque deux heures de train ! Ici, nous avons la cathédrale.', 'A Torre Eiffel? Fica em Paris, a quase duas horas de trem! Aqui temos a catedral.'] })],
      },
      {
        de: p(n, 'Vous habitez ici ?', 'Vous habitez sur la place ?', 'Vous habitez sur la place depuis longtemps ?'),
        pt: p(n, 'O senhor mora aqui?', 'O senhor mora na praça?', 'O senhor mora na praça há muito tempo?'),
        ok: true,
        info: true,
        reply: [ba({ A1: ['Oui, là, au troisième étage.', 'Sim, ali, no terceiro andar.'], A2: ['Oui, depuis toujours, au troisième étage, juste là.', 'Sim, desde sempre, no terceiro andar, bem ali.'], B1: ['Oui, depuis toujours, au troisième étage : de ma fenêtre, je vois la tour de la cathédrale.', 'Sim, desde sempre, no terceiro andar: da minha janela vejo a torre da catedral.'] })],
      },
      {
        de: p(n, 'Je cherche l’horloge de la cathédrale.', 'Je voudrais voir l’horloge de la cathédrale.', 'J’aimerais voir l’horloge : à quelle heure faut-il venir ?'),
        pt: p(n, 'Procuro o relógio da catedral.', 'Queria ver o relógio da catedral.', 'Gostaria de ver o relógio: a que horas é preciso vir?'),
        ok: true,
        producoes: ['Je cherche l’horloge.', 'Où est l’horloge, s’il vous plaît ?', 'Je voudrais voir l’horloge de la cathédrale.'],
        effect: 'fechar',
        reward: { xp: 10, friend: 'Bastien' },
        rewardOnce: 'bastien:oi:xp',
        reply: [ba({ A1: ['Venez à midi et demi. Les apôtres passent !', 'Venha ao meio-dia e meia. Os apóstolos passam!'], A2: ['Venez à midi et demi : les apôtres passent et un oiseau chante.', 'Venha ao meio-dia e meia: os apóstolos passam e um pássaro (o galo) canta.'], B1: ['Venez à midi et demi : les douze apôtres passent un par un, et un oiseau d’or chante trois fois.', 'Venha ao meio-dia e meia: os doze apóstolos passam um a um, e um pássaro dourado (o galo) canta três vezes.'] })],
      },
    ],
  }

  // Placa diante da catedral: o Relógio Astronômico (fato real: cortejo dos apóstolos às 12h30).
  const horloge_plaque: DialogNode = {
    curriculo: ['fr.gram.il-y-a'],
    lines: [
      diz('plaque', { A1: ['Cathédrale. La grande horloge, 1842.', 'Catedral. O grande relógio (astronômico), 1842.'], A2: ['Cathédrale de Strasbourg. La grande horloge, construite en 1842.', 'Catedral de Strasbourg. O grande relógio (astronômico), construído em 1842.'], B1: ['Cathédrale de Strasbourg. La grande horloge de Schwilgué, terminée en 1842, montre le temps et les étoiles.', 'Catedral de Strasbourg. O grande relógio astronômico de Schwilgué, terminado em 1842, mostra o tempo e as estrelas.'] }),
      diz('plaque', { A1: ['Chaque jour, à 12 h 30, les apôtres passent.', 'Todo dia, às 12h30, os apóstolos passam.'], A2: ['Chaque jour à 12 h 30, les douze apôtres passent devant le Christ.', 'Todo dia às 12h30, os doze apóstolos passam diante de Cristo.'], B1: ['Chaque jour à 12 h 30, les douze apôtres passent devant le Christ, puis un oiseau chante.', 'Todo dia às 12h30, os doze apóstolos passam diante de Cristo, depois um pássaro (o galo) canta.'] }),
      diz('plaque', { A1: ['Un oiseau d’or chante trois fois.', 'Um pássaro dourado (o galo) canta três vezes.'], A2: ['Un oiseau d’or ouvre les ailes et chante trois fois.', 'Um pássaro dourado (o galo) abre as asas e canta três vezes.'], B1: ['Cet oiseau d’or ouvre les ailes et chante trois fois : l’horloge suit ainsi l’heure du soleil.', 'Esse pássaro dourado (o galo) abre as asas e canta três vezes: assim o relógio segue a hora do sol.'] }),
    ],
    choices: [
      {
        de: p(n, 'Les apôtres passent à midi pile ?', 'Les apôtres passent à midi juste ?', 'Donc les apôtres passent exactement à midi ?'),
        pt: p(n, 'Os apóstolos passam ao meio-dia em ponto?', 'Os apóstolos passam ao meio-dia em ponto?', 'Então os apóstolos passam exatamente ao meio-dia?'),
        ok: false,
        reply: [diz('bastien', { A1: ['Non, à midi et demi ! Lisez bien.', 'Não, ao meio-dia e meia! Leia direito.'], A2: ['Non, à midi et demi : 12 h 30, c’est écrit sur la plaque !', 'Não, ao meio-dia e meia: 12h30, está escrito na placa!'], B1: ['Non, à midi et demi : l’horloge suit l’heure du soleil, il y a une demi-heure de retard ici.', 'Não, ao meio-dia e meia: o relógio segue a hora do sol, aqui há meia hora de atraso.'] })],
      },
      {
        de: p(n, 'Les apôtres passent à midi et demi.', 'Je reviens à midi et demi voir les apôtres.', 'Je reviendrai à midi et demi pour voir passer les apôtres.'),
        pt: p(n, 'Os apóstolos passam ao meio-dia e meia.', 'Volto ao meio-dia e meia para ver os apóstolos.', 'Voltarei ao meio-dia e meia para ver os apóstolos passarem.'),
        ok: true,
        producoes: ['À midi et demi, les apôtres passent.', 'Je reviens à midi et demi.', 'L’horloge, c’est à midi et demi.'],
        set: ['horloge:lue'],
        effect: 'fechar',
        reward: { xp: 10, item: 'carte-horloge' },
        rewardOnce: 'horloge:lue:xp',
        reply: [diz('bastien', { A1: ['Oui ! Voilà une carte de l’horloge.', 'Isso! Tome um cartão do relógio.'], A2: ['Oui ! Voilà une carte de l’horloge pour votre cahier.', 'Isso! Tome, um cartão do relógio para o seu caderno.'], B1: ['Exactement ! Voici une vieille carte de l’horloge pour votre cahier de voyage.', 'Exatamente! Tome, um cartão antigo do relógio para o seu caderno de viagem.'] })],
      },
    ],
  }

  // Capítulo 1 do Bastien: direções e bairros (esquerda/direita, a Petite France, a estação).
  const bastien_quartiers: DialogNode = {
    curriculo: ['fr.can.localizar', 'fr.can.transporte'],
    lines: [
      ba({ A1: ['La Petite France ? Prenez à gauche, puis tout droit.', 'A Petite France? Vire à esquerda, depois siga reto.'], A2: ['Pour la Petite France, prenez à gauche, puis tout droit jusqu’à l’eau.', 'Para a Petite France, pegue a rua à esquerda, depois siga reto até a água.'], B1: ['Pour la Petite France, prenez la petite rue à gauche, puis continuez tout droit jusqu’aux ponts sur l’eau.', 'Para a Petite France, pegue a ruazinha à esquerda, depois continue reto até as pontes sobre a água.'] }),
      ba({ A1: ['La gare ? Suivez la grande rue, vingt minutes.', 'A estação? Siga a rua grande, vinte minutos.'], A2: ['Pour la gare, suivez la grande rue : vingt minutes à pied, ou le tram.', 'Para a estação, siga a rua grande: vinte minutos a pé, ou o bonde.'], B1: ['Pour la gare, suivez la grande rue vers l’ouest : vingt minutes à pied, ou cinq en tram.', 'Para a estação, siga a rua grande para o oeste: vinte minutos a pé, ou cinco de bonde.'] }),
      ba({ A1: ['Le tram passe derrière la cathédrale.', 'O bonde passa atrás da catedral.'], A2: ['Le tram passe juste derrière la cathédrale, toutes les cinq minutes.', 'O bonde passa logo atrás da catedral, a cada cinco minutos.'], B1: ['Le tram passe juste derrière la cathédrale, toutes les cinq minutes : c’est le moyen le plus simple.', 'O bonde passa logo atrás da catedral, a cada cinco minutos: é o jeito mais simples.'] }),
    ],
    choices: [
      {
        de: p(n, 'Pour la Petite France, à droite ?', 'Donc, pour la Petite France, je prends à droite ?', 'Si je comprends bien, la Petite France, c’est à droite ?'),
        pt: p(n, 'Para a Petite France, à direita?', 'Então, para a Petite France, viro à direita?', 'Se entendi bem, a Petite France fica à direita?'),
        ok: false,
        reply: [ba({ A1: ['Non, à gauche ! À droite, c’est le musée.', 'Não, à esquerda! À direita é o museu.'], A2: ['Non, à gauche ! À droite, vous allez au musée, pas à l’eau.', 'Não, à esquerda! À direita você vai ao museu, não à água.'], B1: ['Non, à gauche ! À droite, vous arrivez au musée ; pour l’eau et les ponts, c’est à gauche.', 'Não, à esquerda! À direita você chega ao museu; para a água e as pontes, é à esquerda.'] })],
      },
      {
        de: p(n, 'Le tram coûte combien ?', 'Combien coûte un billet de tram ?', 'Combien coûte un billet de tram, et où est-ce qu’on l’achète ?'),
        pt: p(n, 'Quanto custa o bonde?', 'Quanto custa uma passagem de bonde?', 'Quanto custa uma passagem de bonde e onde se compra?'),
        ok: true,
        info: true,
        reply: [ba({ A1: ['Deux euros. On achète le billet à l’arrêt.', 'Dois euros. Compra-se o bilhete na parada.'], A2: ['Deux euros environ. On achète le billet à l’arrêt, avant de monter.', 'Uns dois euros. Compra-se o bilhete na parada, antes de subir.'], B1: ['Environ deux euros : on achète le billet à la machine de l’arrêt, avant de monter, sinon c’est une amende.', 'Uns dois euros: compra-se o bilhete na máquina da parada, antes de subir, senão é multa.'] })],
      },
      {
        de: p(n, 'À gauche, puis tout droit. Merci !', 'Merci ! À gauche, puis tout droit jusqu’à l’eau.', 'Merci ! Je prends à gauche, puis tout droit jusqu’aux ponts.'),
        pt: p(n, 'À esquerda, depois reto. Obrigado!', 'Obrigado! À esquerda, depois em frente até a água.', 'Obrigado! Viro à esquerda, depois sigo em frente até as pontes.'),
        ok: true,
        producoes: ['À gauche, puis tout droit.', 'Je prends le tram derrière la cathédrale.', 'La gare, c’est tout droit.', 'Merci, je prends à gauche.'],
        effect: 'fechar',
        reward: { xp: 15, friend: 'Bastien' },
        rewardOnce: 'bastien:quartiers:xp',
        reply: [ba({ A1: ['Parfait ! Vous ne serez jamais perdu.', 'Perfeito! Você nunca vai se perder.'], A2: ['Parfait ! Avec ça, vous ne serez jamais perdu à Strasbourg.', 'Perfeito! Com isso, nunca vai se perder em Strasbourg.'], B1: ['Parfait ! Avec ces trois chemins, vous ne pourrez plus jamais vous perdre à Strasbourg.', 'Perfeito! Com esses três caminhos, você nunca mais vai poder se perder em Strasbourg.'] })],
      },
    ],
  }

  // Capítulo 2 do Bastien: a escola, o trabalho, o esporte e os jogos (fato real: o Racing Club de Strasbourg).
  const bastien_ecole: DialogNode = {
    curriculo: ['fr.can.preferencias'],
    lines: [
      ba({ A1: ['J’étais maître d’école pendant vingt ans.', 'Fui professor primário durante quarenta anos.'], A2: ['J’ai été maître d’école pendant vingt ans, dans la rue d’à côté.', 'Fui professor primário durante quarenta anos, na rua ao lado.'], B1: ['J’ai été maître d’école pendant vingt ans, dans la rue d’à côté : j’ai eu les parents, puis leurs enfants.', 'Fui professor primário durante quarenta anos, na rua ao lado: tive os pais, depois os filhos deles.'] }),
      ba({ A1: ['Maintenant, je joue aux cartes au café.', 'Agora eu jogo cartas no café.'], A2: ['Maintenant, je joue aux cartes au café avec les anciens du quartier.', 'Agora jogo cartas no café com os mais velhos do bairro.'], B1: ['Maintenant que je ne travaille plus, je joue aux cartes au café avec les anciens du quartier.', 'Agora que não trabalho mais, jogo cartas no café com os velhos do bairro.'] }),
      ba({ A1: ['Et le samedi, je regarde le football.', 'E no sábado, assisto ao futebol.'], A2: ['Et le samedi, je vais voir le Racing, notre équipe de football.', 'E no sábado vou ver o Racing, nosso time de futebol.'], B1: ['Et le samedi, je vais voir jouer le Racing, notre équipe de football, au stade de la Meinau.', 'E no sábado vou ver o Racing jogar, nosso time de futebol, no estádio da Meinau.'] }),
    ],
    choices: [
      {
        de: p(n, 'Vous étiez boulanger ?', 'Vous avez travaillé à la boulangerie ?', 'Vous avez fait le même métier que Madame Roux ?'),
        pt: p(n, 'O senhor era padeiro?', 'O senhor trabalhou na padaria?', 'O senhor exerceu a mesma profissão da Madame Roux?'),
        ok: false,
        reply: [ba({ A1: ['Non, maître d’école ! Des enfants, pas du pain.', 'Não, professor! Crianças, não pão.'], A2: ['Non, maître d’école ! Je travaillais pour l’école, pas pour le pain.', 'Não, professor primário! Eu preparava aulas, não pão.'], B1: ['Non, maître d’école ! Je commençais tôt aussi, mais pour préparer des leçons, pas du pain.', 'Não, professor primário! Eu também acordava cedo, mas para preparar aulas, não pão.'] })],
      },
      {
        de: p(n, 'Votre équipe joue bien ?', 'Le Racing est une bonne équipe ?', 'Le Racing a déjà gagné quelque chose d’important ?'),
        pt: p(n, 'O seu time joga bem?', 'O Racing é um bom time?', 'O Racing já ganhou algo importante?'),
        ok: true,
        info: true,
        reply: [ba({ A1: ['Parfois bien, parfois mal ! Mais je l’aime.', 'Às vezes bem, às vezes mal! Mas eu o amo.'], A2: ['Parfois bien, parfois mal ! En 1979, il a gagné le championnat.', 'Às vezes bem, às vezes mal! Em 1979, ganhou o campeonato.'], B1: ['Parfois bien, parfois mal, comme toutes les équipes ! Mais en 1979, le Racing a gagné le championnat de France.', 'Às vezes bem, às vezes mal, como todos os times! Mas em 1979 o Racing ganhou o campeonato francês.'] })],
      },
      {
        de: p(n, 'Moi aussi, j’aime le football !', 'Moi aussi, j’aime le football et les jeux de cartes.', 'Moi aussi, j’adore le football : au Brésil, c’est presque une religion !'),
        pt: p(n, 'Eu também gosto de futebol!', 'Também gosto de futebol e de jogos de cartas.', 'Também adoro futebol: no Brasil, é quase uma religião!'),
        ok: true,
        producoes: ['J’aime le football.', 'Moi aussi, j’aime les cartes.', 'Je joue au football avec mes amis.', 'Vous étiez maître d’école ?'],
        effect: 'fechar',
        reward: { xp: 15, friend: 'Bastien' },
        rewardOnce: 'bastien:ecole:xp',
        reply: [ba({ A1: ['Alors venez samedi au stade avec moi !', 'Então venha sábado ao estádio comigo!'], A2: ['Alors on ira un samedi au stade ensemble, c’est promis !', 'Então vamos um sábado ao estádio juntos, prometido!'], B1: ['Alors c’est décidé : un samedi, on prend le tram ensemble et on va au stade crier pour le Racing.', 'Então está decidido: um sábado, pegamos o bonde juntos e vamos ao estádio torcer pelo Racing.'] })],
      },
    ],
  }

  // Capítulo 3 do Bastien: viagem e língua entre França e Alemanha (fatos reais: 1871–1918; tram até Kehl).
  const bastien_frontiere: DialogNode = {
    curriculo: ['fr.can.apresentar-se', 'fr.gram.venir-de', 'fr.can.transporte'],
    lines: [
      ba({ A1: ['La mère de ma mère parlait allemand.', 'A mãe da minha mãe falava alemão.'], A2: ['La mère de ma mère est née allemande, à Strasbourg, en 1900.', 'A mãe da minha mãe nasceu alemã, em Strasbourg, em 1900.'], B1: ['La mère de ma mère est née allemande à Strasbourg en 1900 : de 1871 à 1918, la ville était en Allemagne.', 'A mãe da minha mãe nasceu alemã em Strasbourg em 1900: de 1871 a 1918, a cidade era da Alemanha.'] }),
      ba({ A1: ['Maintenant, on passe la frontière en tram !', 'Hoje se atravessa a fronteira de bonde!'], A2: ['Maintenant, le tram passe le Rhin et va jusqu’à Kehl, en Allemagne.', 'Hoje o bonde atravessa o Reno e vai até Kehl, na Alemanha.'], B1: ['De nos jours, le tram traverse le Rhin jusqu’à Kehl : on passe la frontière sans même le sentir.', 'Hoje o bonde atravessa o Reno até Kehl: passa-se a fronteira sem nem sentir.'] }),
      ba({ A1: ['Vous venez de Freiburg, non ? Pas loin !', 'Você vem de Freiburg, não é? Não é longe!'], A2: ['Vous venez de Freiburg, je crois ? C’est à une heure d’ici.', 'Você vem de Freiburg, acho? Fica a uma hora daqui.'], B1: ['Vous venez de Freiburg, je crois ? C’est à une heure de route : chez eux, on dit Straßburg.', 'Você vem de Freiburg, acho? Fica a uma hora de estrada: lá se diz Straßburg.'] }),
    ],
    choices: [
      {
        de: p(n, 'Kehl, c’est en Suisse ?', 'Kehl est une ville de Suisse ?', 'Kehl se trouve en Suisse, de l’autre côté du Rhin ?'),
        pt: p(n, 'Kehl fica na Suíça?', 'Kehl é uma cidade da Suíça?', 'Kehl fica na Suíça, do outro lado do Reno?'),
        ok: false,
        reply: [ba({ A1: ['Non, en Allemagne ! Juste après le pont.', 'Não, na Alemanha! Logo depois da ponte.'], A2: ['Non, en Allemagne ! Juste après le pont sur le Rhin.', 'Não, na Alemanha! Logo depois da ponte sobre o Reno.'], B1: ['Non, en Allemagne ! Kehl est juste après le pont sur le Rhin ; la Suisse, c’est plus au sud, vers Bâle.', 'Não, na Alemanha! Kehl fica logo depois da ponte sobre o Reno; a Suíça é mais ao sul, perto de Basileia.'] })],
      },
      {
        de: p(n, 'Vous parlez allemand aussi ?', 'Est-ce que vous parlez encore allemand ?', 'Est-ce que les gens d’ici parlent encore allemand ou alsacien ?'),
        pt: p(n, 'O senhor fala alemão também?', 'O senhor ainda fala alemão?', 'As pessoas daqui ainda falam alemão ou alsaciano?'),
        ok: true,
        info: true,
        reply: [ba({ A1: ['Un peu ! Et la langue d’Alsace, au café.', 'Um pouco! E a língua da Alsácia (o alsaciano), no café.'], A2: ['Un peu ! Et la langue d’Alsace avec les anciens, au café.', 'Um pouco! E o alsaciano com os mais velhos, no café.'], B1: ['Un peu, oui ! Et je parle la langue d’Alsace avec les anciens au café, mais les jeunes le parlent de moins en moins.', 'Um pouco, sim! E falo alsaciano com os mais velhos no café, mas os jovens falam cada vez menos.'] })],
      },
      {
        de: p(n, 'Moi, je parle allemand et français !', 'Moi, j’apprends l’allemand et le français en voyage.', 'Moi, j’apprends les deux langues sur la route, d’une ville à l’autre.'),
        pt: p(n, 'Eu falo alemão e francês!', 'Aprendo alemão e francês viajando.', 'Aprendo as duas línguas na estrada, de cidade em cidade.'),
        ok: true,
        producoes: ['Je parle allemand et français.', 'J’apprends le français en voyage.', 'Je viens de Freiburg en train.', 'Je prends le tram jusqu’à Kehl.'],
        effect: 'fechar',
        reward: { xp: 15, friend: 'Bastien' },
        rewardOnce: 'bastien:frontiere:xp',
        reply: [ba({ A1: ['Deux langues, une seule ville. Très bien !', 'Duas línguas, uma só cidade. Muito bem!'], A2: ['Deux langues, une seule ville : vous êtes un vrai enfant de Strasbourg !', 'Duas línguas, uma só cidade: você é um verdadeiro filho de Strasbourg!'], B1: ['Deux langues, une seule ville et un fleuve au milieu : vous êtes déjà un vrai enfant de Strasbourg.', 'Duas línguas, uma só cidade e um rio no meio: você já é um verdadeiro filho de Strasbourg.'] })],
      },
    ],
  }

  // Capítulo 4 do Bastien: inversão de papel — uma turista pergunta e o herói explica a praça.
  const bastien_touriste: DialogNode = {
    curriculo: ['fr.can.cumprimentar', 'fr.can.marcar-encontro', 'fr.can.localizar', 'fr.can.agradecer'],
    lines: [
      ba({ A1: ['Cette dame est perdue. Vous pouvez l’aider ?', 'Esta senhora está perdida. Você pode ajudá-la?'], A2: ['Cette dame cherche quelque chose. Cette fois, c’est vous le guide !', 'Esta senhora procura algo. Desta vez você é o guia!'], B1: ['Cette dame cherche son chemin : cette fois, c’est vous le guide, moi je vous écoute.', 'Esta senhora procura o caminho: hoje você é o guia, eu fico ouvindo.'] }),
      diz('touriste', { A1: ['Bonjour ! Où est-ce qu’on voit les apôtres ?', 'Olá! Onde se veem os apóstolos?'], A2: ['Bonjour, monsieur ! Où est-ce qu’on voit les apôtres de l’horloge ?', 'Com licença, senhor! Onde se veem os apóstolos do relógio?'], B1: ['Bonjour, monsieur ! On m’a parlé des apôtres de l’horloge : où et à quelle heure est-ce qu’on peut les voir ?', 'Com licença, senhor! Me falaram dos apóstolos do relógio: onde e a que horas dá para vê-los?'] }),
    ],
    choices: [
      {
        de: p(n, 'À la gare, à midi.', 'À la gare, à midi pile.', 'Allez à la gare : ils passent à midi pile.'),
        pt: p(n, 'Na estação, ao meio-dia.', 'Na estação, ao meio-dia em ponto.', 'Vá à estação: eles passam ao meio-dia em ponto.'),
        ok: false,
        reply: [ba({ A1: ['Non… Dans la cathédrale, à midi et demi !', 'Não… Na catedral, ao meio-dia e meia!'], A2: ['Non… Pas à la gare : dans la cathédrale, à midi et demi !', 'Não… Não na estação: na catedral, ao meio-dia e meia!'], B1: ['Non… Pas à la gare, mon ami : dans la cathédrale, devant l’horloge, à midi et demi !', 'Não… Não na estação, meu amigo: na catedral, diante do relógio, ao meio-dia e meia!'] })],
      },
      {
        de: p(n, 'Dans la cathédrale, à midi et demi !', 'Dans la cathédrale, devant l’horloge, à midi et demi.', 'Entrez dans la cathédrale : devant l’horloge, à midi et demi, les apôtres passent.'),
        pt: p(n, 'Na catedral, ao meio-dia e meia!', 'Na catedral, diante do relógio, ao meio-dia e meia.', 'Entre na catedral: diante do relógio, ao meio-dia e meia, passam os apóstolos.'),
        ok: true,
        producoes: ['Dans la cathédrale, à midi et demi.', 'L’horloge est dans la cathédrale.', 'Les apôtres passent à midi et demi.', 'Venez à midi et demi.'],
        effect: 'fechar',
        reward: { xp: 20, friend: 'Bastien' },
        rewardOnce: 'bastien:guide:xp',
        reply: [
          diz('touriste', { A1: ['Merci beaucoup ! Très bonne journée !', 'Muito obrigada! Ótimo dia!'], A2: ['Merci beaucoup, c’est très clair ! Bonne journée !', 'Muito obrigada, ficou bem claro! Bom dia!'], B1: ['Merci beaucoup, c’est parfaitement clair ! Vous connaissez bien votre ville.', 'Muito obrigada, ficou perfeitamente claro! Você conhece bem a sua cidade.'] }),
          ba({ A1: ['Très bien ! Maintenant, vous êtes d’ici.', 'Muito bem! Agora você é daqui.'], A2: ['Très bien ! Elle vous a pris pour un homme d’ici.', 'Muito bem! Ela achou que você era daqui.'], B1: ['Très bien ! Elle vous a pris pour un enfant de la ville : c’est le plus beau cadeau pour un voyageur.', 'Muito bem! Ela achou que você era filho da cidade: é o maior presente para um viajante.'] }),
        ],
      },
    ],
  }

  // Ritual diário do Bastien no banco da praça: falas de volta (`rev:`) e ecos do que a Lucie e a Roux contaram.
  const bastien_dia: DialogNode = {
    curriculo: ['fr.can.cumprimentar', 'fr.can.horas', 'fr.can.localizar', 'fr.can.transporte'],
    lines: [
      ba({ A1: ['Bonjour ! Belle journée pour marcher, non ?', 'Bom dia! Belo dia para caminhar, não?'], A2: ['Bonjour ! Belle journée pour marcher en ville, vous ne trouvez pas ?', 'Bom dia! Belo dia para caminhar pela cidade, não acha?'], B1: ['Bonjour ! C’est une belle journée pour marcher en ville, vous ne trouvez pas ?', 'Bom dia! É um belo dia para caminhar pela cidade, não acha?'] }),
      ba({ A1: ['Un jus de pomme chez Lucie ? Je vous suis !', 'Um suco de maçã na Lucie? Eu vou junto!'], A2: ['On boit un jus de pomme chez Lucie ? Je vous suis !', 'Vamos tomar um suco de maçã na Lucie? Eu vou junto!'], B1: ['On va boire un jus de pomme chez Lucie ? Je vous suis, c’est le meilleur de la place.', 'Vamos tomar um suco de maçã na Lucie? Eu vou junto, é o melhor da praça.'] }, 'rev:jus de pomme'),
      ba({ A1: ['Ce soir, je vais au dîner chez Lucie.', 'Hoje à noite vou ao jantar na Lucie.'], A2: ['Ce soir, je vais au dîner chez Lucie, avec les voisins.', 'Hoje à noite vou ao jantar na Lucie, com os vizinhos.'], B1: ['Ce soir, je vais au dîner chez Lucie : chaque vendredi, les voisins se retrouvent autour de sa table.', 'Hoje à noite vou ao jantar na Lucie: toda sexta, os vizinhos se encontram em volta da mesa dela.'] }, 'rev:dîner'),
      ba({ A1: ['La tarte flambée de Lucie ? La meilleure !', 'A tarte flambée da Lucie? A melhor!'], A2: ['La tarte flambée de Lucie est la meilleure de la ville.', 'A tarte flambée da Lucie é a melhor da cidade.'], B1: ['Depuis vingt ans, je n’ai jamais mangé une tarte flambée aussi fine que celle de Lucie.', 'Em vinte anos, nunca comi uma tarte flambée tão fina quanto a da Lucie.'] }, 'rev:tarte flambée'),
      ba({ A1: ['Henri m’a montré une gravure de Gutenberg.', 'O Henri me mostrou uma gravura de Gutenberg.'], A2: ['Henri m’a montré une vieille gravure de Gutenberg, très belle.', 'O Henri me mostrou uma gravura antiga de Gutenberg, muito bonita.'], B1: ['Henri m’a montré une vieille gravure de Gutenberg : il la garde avec ses livres les plus anciens.', 'O Henri me mostrou uma gravura antiga de Gutenberg: ele a guarda junto de seus livros mais antigos.'] }),
      // Consequências cruzadas: Lucie, Roux e Théo.
      ba({ A1: ['Lucie dit que vous venez souvent chez elle.', 'A Lucie diz que você vai sempre à casa dela.'], A2: ['Lucie dit que vous êtes un client fidèle maintenant.', 'A Lucie diz que agora você é um freguês fiel.'], B1: ['Lucie dit que vous êtes devenu un client fidèle : chez elle, c’est le plus beau titre.', 'A Lucie diz que você virou um freguês fiel: na casa dela, é o título mais bonito.'] }, ['lucie:habituee', '!lucie:famille']),
      ba({ A1: ['Lucie m’a parlé de votre famille !', 'A Lucie me falou da sua família!'], A2: ['Lucie m’a parlé de votre famille et des grands repas.', 'A Lucie me falou da sua família e das grandes refeições.'], B1: ['Lucie m’a parlé de votre famille et de vos grands repas : vous avez le cœur d’ici.', 'A Lucie me falou da sua família e das suas grandes refeições: você tem o coração daqui.'] }, 'lucie:famille'),
      ba({ A1: ['Ses enfants étaient dans ma classe, vous savez.', 'Os filhos dela foram da minha turma, sabe.'], A2: ['Louise et Marc ? J’ai été leur maître pendant ma dernière année.', 'A Louise e o Marc? Fui professor deles antes de me aposentar.'], B1: ['Louise et Marc ? J’ai été leur maître pendant ma dernière année d’école, avant de partir.', 'A Louise e o Marc? Fui professor deles no meu último ano de escola, antes de me aposentar.'] }, 'lucie:famille'),
      ba({ A1: ['Dimanche, tartes flambées dans le four de Roux !', 'Domingo, tartes flambées no forno da Roux!'], A2: ['Dimanche, Lucie fait ses tartes flambées dans le four de Roux !', 'No domingo, a Lucie faz as tartes flambées no forno da Roux!'], B1: ['Dimanche, Lucie fait ses tartes flambées dans le four de Madame Roux, comme autrefois : je serai là.', 'No domingo, a Lucie faz as tartes flambées no forno da Madame Roux, como antigamente: estarei lá.'] }, 'roux:lucie'),
      // Novidade do bairro em cada dia da semana (o Bastien sabe tudo o que passa na praça).
      ba({ A1: ['Lundi, le marché ouvre tôt sur la place.', 'Segunda, a feira abre cedo na praça.'], A2: ['Le lundi, le marché ouvre tôt : il faut arriver avant tout le monde.', 'Na segunda, a feira abre cedo: é preciso chegar antes de todo mundo.'], B1: ['Le lundi, le marché ouvre très tôt sur la place : si on arrive tard, il ne reste plus rien de bon.', 'Na segunda, a feira abre bem cedo na praça: quem chega tarde não acha mais nada de bom.'] }, 'dia:seg'),
      ba({ A1: ['Mardi, je rencontre mes anciens élèves au café.', 'Terça, encontro meus ex-alunos no café.'], A2: ['Le mardi, je rencontre mes anciens élèves au café, ils ont grandi !', 'Na terça, encontro meus ex-alunos no café, eles cresceram!'], B1: ['Le mardi, je rencontre mes anciens élèves au café : certains ont des enfants, mais ils parlent toujours autant qu’en classe.', 'Na terça, encontro meus ex-alunos no café: alguns já têm filhos, mas falam tanto quanto na sala de aula.'] }, 'dia:ter'),
      ba({ A1: ['Mercredi, les enfants font du vélo partout.', 'Quarta, as crianças andam de bicicleta por todo lado.'], A2: ['Le mercredi, les enfants font du vélo partout sur la place, attention !', 'Na quarta, as crianças andam de bicicleta pela praça toda, cuidado!'], B1: ['Le mercredi, sans école le soir, les enfants font du vélo partout sur la place : regardez bien devant vous.', 'Na quarta, sem aula no fim do dia, as crianças andam de bicicleta pela praça toda: olhe bem à sua frente.'] }, 'dia:qua'),
      ba({ A1: ['Jeudi, il y a un film au cinéma.', 'Quinta tem um filme no cinema.'], A2: ['Le jeudi, il y a un vieux film au cinéma du quartier.', 'Na quinta tem um filme antigo no cinema do bairro.'], B1: ['Le jeudi, le petit cinéma du quartier passe un vieux film en noir et blanc : j’y vais depuis trente ans.', 'Na quinta, o cineminha do bairro passa um filme antigo em preto e branco: vou lá há trinta anos.'] }, 'dia:qui'),
      ba({ A1: ['Vendredi, le service du tram finit tard.', 'Sexta, o serviço do bonde termina tarde.'], A2: ['Le vendredi, le service du tram finit tard : la ville reste pleine.', 'Na sexta, o serviço do bonde termina tarde: a cidade continua cheia.'], B1: ['Le vendredi, le service du tram continue tard dans la nuit, et la ville reste pleine de jeunes.', 'Na sexta, o serviço do bonde continua até tarde da noite, e a cidade fica cheia de jovens.'] }, 'dia:sex'),
      ba({ A1: ['Samedi, le Racing joue. J’ai besoin de chance !', 'Sábado, o Racing joga. Preciso de sorte!'], A2: ['Le samedi, le Racing joue au stade : on a besoin de chance !', 'No sábado, o Racing joga no estádio: a gente precisa de sorte!'], B1: ['Le samedi, le Racing joue au stade, et vu son niveau cette année, on a surtout besoin de chance !', 'No sábado, o Racing joga no estádio, e pelo nível deste ano, a gente precisa sobretudo de sorte!'] }, 'dia:sab'),
      ba({ A1: ['Dimanche, on marche longtemps au bord de l’eau.', 'Domingo, a gente caminha muito à beira da água.'], A2: ['Le dimanche, toute la ville marche longtemps au bord de l’eau.', 'No domingo, a cidade inteira caminha muito à beira da água.'], B1: ['Le dimanche, toute la ville marche longtemps au bord de l’eau, et vous avez raison de faire pareil.', 'No domingo, a cidade inteira caminha muito à beira da água, e você faz bem em fazer igual.'] }, 'dia:dom'),
      ba({ A1: ['Théo m’a parlé de vous au pont.','O Théo me falou de você na ponte.'], A2: ['Théo m’a parlé de vous près du pont, sur le quai.', 'O Théo me falou de você perto da ponte, no cais.'], B1: ['Théo m’a parlé de vous près du pont : il dit que vous écoutez la musique comme personne.', 'O Théo me falou de você perto da ponte: ele diz que você ouve música como ninguém.'] }, 'theo:bis-concluido'),
    ],
    choices: [
      {
        de: p(n, 'Où est la mer, s’il vous plaît ?', 'Il y a la mer près d’ici ?', 'Est-ce qu’on peut aller à la mer à pied d’ici ?'),
        pt: p(n, 'Onde fica o mar, por favor?', 'Tem mar perto daqui?', 'Dá para ir a pé até o mar daqui?'),
        ok: false,
        reply: [ba({ A1: ['La mer ? Non, ici c’est le Rhin !', 'O mar? Não, aqui é o Reno!'], A2: ['La mer ? Elle est très loin ! Ici, nous avons le Rhin et l’Ill.', 'O mar? Está muito longe! Aqui temos o Reno e o Ill.'], B1: ['La mer ? Elle est à plus de cinq cents kilomètres ! Ici, il faut se contenter du Rhin et de l’Ill.', 'O mar? Está a mais de quinhentos quilômetros! Aqui é preciso se contentar com o Reno e o Ill.'] })],
      },
      {
        de: p(n, 'Quelle heure est-il, s’il vous plaît ?', 'Pardon, vous avez l’heure ?', 'Pardon, vous auriez l’heure, s’il vous plaît ?'),
        pt: p(n, 'Que horas são, por favor?', 'Desculpe, o senhor tem as horas?', 'Desculpe, o senhor teria as horas, por favor?'),
        ok: true,
        info: true,
        reply: [ba({ A1: ['Regardez la cathédrale : l’horloge est là !', 'Olhe a catedral: o relógio está ali!'], A2: ['Regardez la tour : l’horloge de la cathédrale donne l’heure à toute la place.', 'Olhe a torre: o relógio da catedral dá a hora à praça inteira.'], B1: ['Regardez donc la tour : depuis des siècles, l’horloge de la cathédrale donne l’heure à toute la place.', 'Olhe a torre: há séculos o relógio da catedral dá a hora à praça inteira.'] })],
      },
      {
        de: p(n, 'Bonne journée, Bastien ! À demain.', 'Bonne journée, Bastien ! On se voit demain.', 'Bonne journée, Bastien ! Je repasse demain vous raconter ma journée.'),
        pt: p(n, 'Bom dia, Bastien! Até amanhã.', 'Tenha um bom dia, Bastien! A gente se vê amanhã.', 'Tenha um bom dia, Bastien! Amanhã passo para contar como foi meu dia.'),
        ok: true,
        producoes: ['Bonne journée, Bastien !', 'À demain, Bastien.', 'Je vais boire un jus de pomme chez Lucie.', 'J’aime la gravure de Gutenberg.'],
        effect: 'fechar',
        reply: [ba({ A1: ['À demain ! Je reste sur la place.', 'Até amanhã! Fico na praça.'], A2: ['À demain ! Vous savez où me trouver : sur la place.', 'Até amanhã! Você sabe onde me encontrar: na praça.'], B1: ['À demain ! Vous savez où me trouver : sur la place, face à la cathédrale, comme toujours.', 'Até amanhã! Você sabe onde me encontrar: na praça, de frente para a catedral, como sempre.'] })],
      },
    ],
  }

  return {
    lucie_oi, lucie_dia, lucie_sans_aide, lucie_repas, lucie_famille, lucie_roux, roux_lucie, lucie_merci,
    bastien_oi, horloge_plaque, bastien_quartiers, bastien_ecole, bastien_frontiere, bastien_touriste, bastien_dia,
  }
}

export const PRACA: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Ecos da praça na boca de Roux, Théo e Henri (falas `rev:` das palavras novas e consequências cruzadas). */
export function ecosPraca(n: Level): { roux: Line[]; theo: Line[]; henri: Line[] } {
  const t = (who: string, x: Txt, cond: Line['if']): Line => ({ who, de: x[n][0], pt: x[n][1], if: cond })
  return {
    roux: [
      t('roux', { A1: ['Le four est chaud dès le matin.', 'O forno está quente desde cedo.'], A2: ['Mon four est chaud dès le matin, avant l’arrivée des clients.', 'Meu forno está quente desde cedo, antes da chegada dos fregueses.'], B1: ['Je laisse le four bien chaud pour Lucie après le dernier pain du matin.', 'Deixo o forno bem quente para a Lucie depois do último pão da manhã.'] }, 'rev:four'),
      t('roux', { A1: ['Lucie fait la meilleure tarte flambée !', 'A Lucie faz a melhor tarte flambée!'], A2: ['Lucie fait la meilleure tarte flambée, et elle prend mon pain chaque jour.', 'A Lucie faz a melhor tarte flambée, e leva o meu pão todo dia.'], B1: ['Lucie fait la meilleure tarte flambée de la place, et je lui donne un peu de ma pâte à pain.', 'A Lucie faz a melhor tarte flambée da praça, e eu dou a ela um pouco da minha massa de pão.'] }, 'rev:tarte flambée'),
      t('roux', { A1: ['Un jus de pomme avec votre pain ?', 'Um suco de maçã com o seu pão?'], A2: ['Lucie m’apporte son jus de pomme : vous en voulez avec votre pain ?', 'A Lucie me traz o suco de maçã dela: quer com o seu pão?'], B1: ['Lucie m’apporte chaque semaine son jus de pomme : vous en voulez un verre avec votre pain ?', 'A Lucie me traz toda semana o suco de maçã dela: quer um copo com o seu pão?'] }, 'rev:jus de pomme'),
      t('roux', { A1: ['À midi et demi, l’horloge ! Allez voir !', 'Ao meio-dia e meia, o relógio! Vá ver!'], A2: ['N’oubliez pas l’horloge à midi et demi, c’est tout près.', 'Não esqueça o relógio ao meio-dia e meia, é bem perto.'], B1: ['N’oubliez pas l’horloge à midi et demi : même après cinquante ans, je m’arrête encore pour la regarder.', 'Não esqueça o relógio ao meio-dia e meia: mesmo depois de cinquenta anos, ainda paro para olhar.'] }, 'rev:horloge'),
      t('roux', { A1: ['Je prends le tram le dimanche soir.', 'Pego o bonde no domingo à noite.'], A2: ['Le dimanche soir, je prends le tram pour voir ma sœur.', 'No domingo à noite, pego o bonde para ver minha irmã.'], B1: ['Le dimanche soir, je prends le tram jusqu’au bout de la ligne pour dîner chez ma sœur.', 'No domingo à noite, pego o bonde até o fim da linha para jantar na casa da minha irmã.'] }, 'rev:tram'),
      t('roux', { A1: ['Lucie dit que vous aimez sa table.', 'A Lucie diz que você gosta da mesa dela.'], A2: ['Lucie dit que vous parlez des repas comme une vraie Française.', 'A Lucie diz que você fala das refeições como uma verdadeira francesa.'], B1: ['Lucie m’a raconté que vous parlez des repas et des heures du dîner comme les gens d’ici.', 'A Lucie me contou que você fala das refeições e dos horários do jantar como alguém daqui.'] }, ['lucie:repas', '!lucie:commande-roux']),
      t('roux', { A1: ['Bastien dit que vous montrez la ville !', 'O Bastien diz que você mostra a cidade!'], A2: ['Bastien raconte que vous avez aidé une dame perdue. Très bien !', 'O Bastien conta que você ajudou uma senhora perdida. Muito bem!'], B1: ['Bastien raconte à tout le monde que vous avez guidé une dame perdue jusqu’à l’horloge. Bravo !', 'O Bastien conta para todo mundo que você guiou uma senhora perdida até o relógio. Parabéns!'] }, 'bastien:guide'),
    ],
    theo: [
      t('theo', { A1: ['Tu as vu les apôtres de l’horloge ?', 'Você viu os apóstolos do relógio?'], A2: ['Tu as vu passer les apôtres de l’horloge à midi et demi ?', 'Você viu os apóstolos do relógio passarem ao meio-dia e meia?'], B1: ['Tu as déjà vu passer les apôtres de l’horloge ? Moi, j’y vais chaque fois que j’ai le temps.', 'Você já viu os apóstolos do relógio passarem? Eu vou toda vez que tenho tempo.'] }, 'rev:apôtre'),
      t('theo', { A1: ['Ce soir, je dîne chez Lucie.', 'Hoje à noite janto na Lucie.'], A2: ['Ce soir, je joue pendant le dîner chez Lucie.', 'Hoje à noite toco durante o jantar na Lucie.'], B1: ['Ce soir, je joue pendant le dîner chez Lucie : elle me paie avec une tarte flambée.', 'Hoje à noite toco durante o jantar na Lucie: ela me paga com uma tarte flambée.'] }, 'rev:dîner'),
      t('theo', { A1: ['Lucie dit : tu parles sans aide !', 'A Lucie diz: você fala sem ajuda!'], A2: ['Lucie dit que tu as commandé sans aucune aide !', 'A Lucie diz que você pediu sem ajuda nenhuma!'], B1: ['Lucie m’a dit que tu as commandé ta tarte sans aucune aide : bravo, tu progresses vite !', 'A Lucie me disse que você pediu sua tarte sem ajuda nenhuma: parabéns, você progride rápido!'] }, 'lucie:sans-aide'),
      t('theo', { A1: ['Dimanche, je joue pour les tartes flambées !', 'Domingo, toco para as tartes flambées!'], A2: ['Dimanche, je joue pendant que Lucie fait ses tartes flambées !', 'Domingo, toco enquanto a Lucie faz as tartes flambées!'], B1: ['Dimanche, je joue pendant que Lucie sort ses tartes flambées du four de Roux : quelle fête !', 'Domingo, toco enquanto a Lucie tira as tartes flambées do forno da Roux: que festa!'] }, 'lucie:merci'),
      t('theo', { A1: ['Bastien dit que tu connais la Petite France.', 'O Bastien diz que você conhece a Petite France.'], A2: ['Bastien m’a dit que tu connais déjà le chemin de la Petite France.', 'O Bastien me disse que você já conhece o caminho da Petite France.'], B1: ['Bastien m’a dit que tu connais déjà le chemin de la Petite France : viens m’y écouter un jour.', 'O Bastien me disse que você já conhece o caminho da Petite France: venha me ouvir lá um dia.'] }, 'bastien:quartiers'),
    ],
    henri: [
      t('henri', { A1: ['Bastien m’a parlé de ton voyage.', 'O Bastien me falou da sua viagem.'], A2: ['Bastien m’a parlé de ton voyage entre deux langues.', 'O Bastien me falou da sua viagem entre duas línguas.'], B1: ['Bastien m’a parlé de ton voyage entre deux langues : Gutenberg aussi a vécu des deux côtés du Rhin.', 'O Bastien me falou da sua viagem entre duas línguas: Gutenberg também viveu dos dois lados do Reno.'] }, 'bastien:frontiere'),
      t('henri', { A1: ['J’ai un vieux livre sur l’horloge.', 'Tenho um livro antigo sobre o relógio.'], A2: ['J’ai un vieux livre sur l’horloge, avec de belles gravures.', 'Tenho um livro antigo sobre o relógio, com belas gravuras.'], B1: ['J’ai un vieux livre sur l’horloge de Schwilgué, avec des gravures de chaque apôtre.', 'Tenho um livro antigo sobre o relógio de Schwilgué, com gravuras de cada apóstolo.'] }, 'rev:horloge'),
      t('henri', { A1: ['Le tram passe près de ma table.', 'O bonde passa perto da minha mesa.'], A2: ['Le tram passe tout près de ma table de livres, tu sais.', 'O bonde passa bem perto da minha mesa de livros, sabe.'], B1: ['Le tram passe tout près de ma table de livres : les voyageurs descendent et achètent un livre pour la route.', 'O bonde passa bem perto da minha mesa de livros: os viajantes descem e compram um livro para a viagem.'] }, 'rev:tram'),
    ],
  }
}

/** Fios do caderno: a mesa de domingo da Lucie (com a Roux) e o passeio do Bastien até virar guia. */
export const FIOS_PRACA: Fio[] = [
  {
    id: 'table-lucie',
    titulo: 'O forno de domingo',
    abre: 'lucie:commande-roux',
    etapas: [
      { feito: 'roux:lucie', objetivo: 'Peça à Madame Roux o forno para as tartes flambées da Lucie', onde: 'Boulangerie Roux, na praça da catedral' },
      { feito: 'lucie:merci', objetivo: 'Leve a resposta da Madame Roux à Lucie', onde: 'winstub da Lucie, a leste da praça' },
    ],
  },
  {
    id: 'guide-bastien',
    titulo: 'De turista a guia',
    abre: 'bastien:quartiers',
    etapas: [
      { feito: 'bastien:ecole', objetivo: 'Converse com o Bastien sobre a escola e o futebol', onde: 'diante da catedral' },
      { feito: 'bastien:frontiere', objetivo: 'Ouça o Bastien sobre a fronteira e as duas línguas', onde: 'diante da catedral' },
      { feito: 'bastien:guide', objetivo: 'Explique o relógio a quem pergunta', onde: 'diante da catedral' },
    ],
  },
]
