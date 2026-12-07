// Missão "Os apóstolos do meio-dia e meia" (fio `horloge` do caderno; issue #427).
// Gancho: a área em volta da Cathédrale e o Kougelhopf da Boulangerie Roux (prateleira e horário « Ouvert de 7 h à 19 h.
// Fermé le lundi », interiores.ts). Fato real: o relógio astronômico da Cathédrale de Strasbourg anda pela hora solar
// local, meia hora atrás do relógio oficial; por isso o desfile dos apóstolos é às 12h30, não ao meio-dia.
// Percurso: placa do relógio → Madame Roux (vous), que diz que o Théo sempre erra a hora e manda um kougelhopf →
// Théo (tu/tu), que marca o encontro diante do relógio. Paralela a `ponts`, `gravure` e `fenetres`.
// Só dados (T-06). Flags `horloge:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
import type { Dialog, DialogNode, ExploreSpotDef, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [fr: string, pt: string]>

const kougelhopf = { city: 'strasbourg', npc: 'Madame Roux', story: 'Kougelhopf que a Madame Roux mandou para o Théo depois que o herói disse em francês a hora certa dos apóstolos: meio-dia e meia.' }

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. A placa do relógio astronômico: ler e dizer a hora dos apóstolos.
  const placa_horloge: DialogNode = {
    curriculo: ['fr.can.horas', 'fr.can.rotina'],
    lines: [
      diz('plaque', {
        A1: ['L’horloge de la cathédrale.', 'O relógio astronômico da catedral.'],
        A2: ['L’horloge de la cathédrale : à l’intérieur, près de la porte sud.', 'O relógio astronômico da catedral: lá dentro, perto da porta sul.'],
        B1: ['L’horloge de la cathédrale, à l’intérieur, près de la porte sud : elle donne l’heure, la date et la place des planètes.', 'O relógio astronômico da catedral, lá dentro, perto da porta sul. Mostra a hora, a data e o lugar dos planetas.'],
      }),
      diz('plaque', {
        A1: ['Chaque jour, les apôtres passent à midi et demi.', 'Todo dia, os apóstolos passam ao meio-dia e meia.'],
        A2: ['Chaque jour à midi et demi, les apôtres passent devant le Christ.', 'Todo dia ao meio-dia e meia, os apóstolos passam diante do Cristo.'],
        B1: ['L’horloge suit l’heure du soleil : chaque jour à midi et demi, et pas à midi, les apôtres passent devant le Christ.', 'O relógio segue a hora do sol: todo dia ao meio-dia e meia, e não ao meio-dia, os apóstolos passam diante do Cristo.'],
      }),
    ],
    choices: [
      { // errada: meio-dia; a placa reformula
        de: por('Les apôtres passent à midi.', 'Les apôtres passent à midi, à 12 h.', 'Les apôtres passent à midi pile, comme sur toutes les horloges.'),
        pt: por('Os apóstolos passam ao meio-dia.', 'Os apóstolos passam ao meio-dia, às 12h.', 'Os apóstolos passam ao meio-dia em ponto, como em todos os relógios.'), ok: false,
        reply: [diz('plaque', {
          A1: ['Pas à midi : à midi et demi !', 'Não ao meio-dia: ao meio-dia e meia!'],
          A2: ['Pas à midi : les apôtres passent à midi et demi, à 12 h 30.', 'Não ao meio-dia: os apóstolos passam ao meio-dia e meia, às 12h30.'],
          B1: ['Pas à midi : cette horloge suit le soleil, avec trente minutes de retard. Les apôtres passent à midi et demi.', 'Não ao meio-dia: este relógio segue o sol, com trinta minutos de atraso. Os apóstolos passam ao meio-dia e meia.'],
        })],
      },
      {
        de: 'Quelle heure est-il ?', pt: 'Que horas são?', ok: true, info: true,
        reply: [diz('plaque', {
          A1: ['Regardez l’horloge : il est huit heures.', 'Olhe o relógio: são oito horas.'],
          A2: ['Regardez l’horloge : il est huit heures. Les apôtres passent à midi et demi.', 'Olhe o relógio: são oito horas. Os apóstolos passam ao meio-dia e meia.'],
          B1: ['Regardez l’horloge de la tour : il est huit heures. Vous avez le temps avant les apôtres, à midi et demi.', 'Olhe o relógio da torre: são oito horas. Dá tempo antes dos apóstolos, ao meio-dia e meia.'],
        })],
      },
      { // certa: abre o fio
        de: por('À midi et demi !', 'Les apôtres passent à midi et demi !', 'Chaque jour, les apôtres passent à midi et demi, pas à midi !'),
        pt: por('Ao meio-dia e meia!', 'Os apóstolos passam ao meio-dia e meia!', 'Todo dia, os apóstolos passam ao meio-dia e meia, não ao meio-dia!'), ok: true,
        producoes: ['À midi et demi.', 'À 12 h 30.', 'Les apôtres passent à midi et demi.', 'Chaque jour, à midi et demi.'],
        set: ['horloge:placa'], effect: 'fechar',
        reply: [diz('plaque', {
          A1: ['Après les apôtres : un kougelhopf, sur la place !', 'Depois dos apóstolos: um kougelhopf, na praça!'],
          A2: ['Après les apôtres : un kougelhopf d’Alsace, à la boulangerie de la place.', 'Depois dos apóstolos: um kougelhopf da Alsácia, na padaria da praça.'],
          B1: ['Après les apôtres, prenez un kougelhopf, le gâteau d’Alsace : la boulangerie de la place en fait chaque matin.', 'Depois dos apóstolos, peça um kougelhopf, o bolo da Alsácia: a padaria da praça faz todas as manhãs.'],
        })],
      },
    ],
  }

  // 2. Madame Roux (vous): o Théo sempre erra a hora; dizer a hora certa faz ela mandar um kougelhopf para ele.
  const roux_horloge: DialogNode = {
    curriculo: ['fr.can.rotina', 'fr.can.marcar-encontro', 'fr.can.preco'],
    lines: [
      diz('roux', {
        A1: ['Bonjour ! Vous allez voir les apôtres ?', 'Bom dia! Vai ver os apóstolos?'],
        A2: ['Bonjour ! Je vous ai vu devant l’horloge. Vous allez voir les apôtres ?', 'Bom dia! Vi você diante do relógio. Vai ver os apóstolos?'],
        B1: ['Bonjour ! Je vous ai vu lire la plaque de l’horloge. Vous allez voir les apôtres ?', 'Bom dia! Vi você lendo a placa do relógio. Vai ver os apóstolos?'],
      }),
      diz('roux', {
        A1: ['Théo dit toujours « à midi » : trop tard !', 'O Théo sempre diz « ao meio-dia »: tarde demais!'],
        A2: ['Théo veut voir les apôtres. Chaque matin, il dit « à midi » : trop tard !', 'O Théo quer ver os apóstolos. Toda manhã ele diz « ao meio-dia »: tarde demais!'],
        B1: ['Théo veut voir les apôtres depuis un mois. Chaque matin, il me dit « à midi », et chaque fois il arrive trop tard !', 'O Théo quer ver os apóstolos há um mês. Toda manhã ele me diz « ao meio-dia », e toda vez chega tarde demais!'],
      }),
      diz('roux', {
        A1: ['Les apôtres, c’est à quelle heure ?', 'Os apóstolos, é a que horas?'],
        A2: ['Vous avez lu la plaque : les apôtres, c’est à quelle heure ?', 'Você leu a placa: os apóstolos são a que horas?'],
        B1: ['Vous avez lu la plaque, vous : alors, les apôtres, c’est à quelle heure ?', 'Você leu a placa, você: então, os apóstolos são a que horas?'],
      }),
    ],
    choices: [
      { // errada: meio-dia (o erro do Théo); a Roux reformula
        de: por('À midi.', 'C’est à midi, comme dit Théo.', 'C’est à midi, comme dit Théo, non ?'),
        pt: por('Ao meio-dia.', 'É ao meio-dia, como diz o Théo.', 'É ao meio-dia, como diz o Théo, não?'), ok: false,
        reply: [diz('roux', {
          A1: ['À midi ? Comme Théo ! Non : midi et demi.', 'Ao meio-dia? Como o Théo! Não: meio-dia e meia.'],
          A2: ['À midi ? Vous parlez comme Théo ! Non, la plaque dit midi et demi.', 'Ao meio-dia? Você fala como o Théo! Não, a placa diz meio-dia e meia.'],
          B1: ['À midi ? Vous parlez comme Théo ! Non, regardez bien la plaque : c’est à midi et demi, l’heure du soleil.', 'Ao meio-dia? Você fala como o Théo! Não, olhe bem a placa: é ao meio-dia e meia, a hora do sol.'],
        })],
      },
      {
        de: 'Ça fait combien, le kougelhopf ?', pt: 'Quanto é o kougelhopf?', ok: true, info: true,
        reply: [diz('roux', {
          A1: ['Neuf euros. Fermé le lundi !', 'Nove euros. Fechado na segunda!'],
          A2: ['Neuf euros. Je le fais chaque matin, mais pas le lundi : c’est fermé.', 'Nove euros. Faço toda manhã, mas não na segunda: está fechado.'],
          B1: ['Neuf euros. Je le fais chaque matin à six heures, sauf le lundi : le lundi, la boulangerie est fermée.', 'Nove euros. Faço toda manhã às seis horas, menos na segunda: na segunda, a padaria fica fechada.'],
        })],
      },
      { // certa: a hora certa em francês; a Roux manda o kougelhopf para o Théo
        de: por('À midi et demi !', 'C’est à midi et demi, pas à midi !', 'C’est à midi et demi, pas à midi : l’horloge suit le soleil !'),
        pt: por('Ao meio-dia e meia!', 'É ao meio-dia e meia, não ao meio-dia!', 'É ao meio-dia e meia, não ao meio-dia: o relógio segue o sol!'), ok: true,
        producoes: ['À midi et demi.', 'C’est à midi et demi.', 'Midi et demi, pas midi !', 'Les apôtres, c’est à 12 h 30.'],
        effect: 'fechar',
        reward: { xp: 10, friend: 'Madame Roux', item: 'kougelhopf-theo', provenance: kougelhopf }, rewardOnce: 'horloge:kougelhopf:item',
        reply: [diz('roux', {
          A1: ['Merci ! Voilà un kougelhopf pour Théo.', 'Obrigada! Aqui está um kougelhopf para o Théo.'],
          A2: ['Merci ! Allez voir Théo, sur le quai, avec ce kougelhopf. Il adore ça !', 'Obrigada! Vá ver o Théo, no cais, com este kougelhopf. Ele adora!'],
          B1: ['Merci ! Allez le dire à Théo, sur le quai, avec ce kougelhopf : avec ça, il va vous écouter !', 'Obrigada! Vá dizer isso ao Théo, no cais, com este kougelhopf: com isso, ele vai escutar você!'],
        })],
      },
    ],
  }

  // 3. Théo (tu/tu): recebe o kougelhopf e marca o encontro diante do relógio; a hora dita decide.
  const theo_horloge: DialogNode = {
    curriculo: ['fr.can.marcar-encontro', 'fr.can.rotina', 'fr.can.agradecer'],
    lines: [
      diz('theo', {
        A1: ['Un kougelhopf de Madame Roux ? Merci beaucoup !', 'Um kougelhopf da Madame Roux? Muito obrigado!'],
        A2: ['Un kougelhopf de Madame Roux ? Merci beaucoup ! Elle t’a parlé des apôtres ?', 'Um kougelhopf da Madame Roux? Muito obrigado! Ela te falou dos apóstolos?'],
        B1: ['Un kougelhopf de Madame Roux ? Merci beaucoup ! Je parie qu’elle t’a parlé de moi et des apôtres…', 'Um kougelhopf da Madame Roux? Muito obrigado! Aposto que ela te falou de mim e dos apóstolos…'],
      }),
      diz('theo', {
        A1: ['On va voir les apôtres ? À quelle heure ?', 'Vamos ver os apóstolos? A que horas?'],
        A2: ['On va voir les apôtres ensemble ? On se retrouve à quelle heure ?', 'Vamos ver os apóstolos juntos? Nos encontramos a que horas?'],
        B1: ['Cette fois, on va voir les apôtres ensemble. On se retrouve à quelle heure, devant l’horloge ?', 'Desta vez, vamos ver os apóstolos juntos. Nos encontramos a que horas, diante do relógio?'],
      }),
    ],
    choices: [
      { // errada: meio-dia; Théo se corrige com a forma certa
        de: por('À midi, devant l’horloge.', 'On se retrouve à midi, devant l’horloge.', 'On se retrouve à midi devant l’horloge, d’accord ?'),
        pt: por('Ao meio-dia, diante do relógio.', 'Nos encontramos ao meio-dia, diante do relógio.', 'Nos encontramos ao meio-dia diante do relógio, combinado?'), ok: false,
        reply: [diz('theo', {
          A1: ['À midi ? Non, Madame Roux dit midi et demi !', 'Ao meio-dia? Não, a Madame Roux diz meio-dia e meia!'],
          A2: ['À midi ? Ah non, c’est mon erreur ! Madame Roux dit : à midi et demi.', 'Ao meio-dia? Ah, não, esse é o meu erro! A Madame Roux diz: ao meio-dia e meia.'],
          B1: ['À midi ? Ah non, c’est exactement mon erreur ! Madame Roux me le répète chaque matin : à midi et demi.', 'Ao meio-dia? Ah, não, esse é exatamente o meu erro! A Madame Roux me repete toda manhã: ao meio-dia e meia.'],
        })],
      },
      {
        de: 'Tu joues à quelle heure, ce soir ?', pt: 'A que horas você toca hoje à noite?', ok: true, info: true,
        reply: [diz('theo', {
          A1: ['Chaque soir, à sept heures, ici.', 'Toda noite, às sete horas, aqui.'],
          A2: ['Chaque soir, à sept heures, ici sur le quai. Tu viens ?', 'Toda noite, às sete horas, aqui no cais. Você vem?'],
          B1: ['Chaque soir à sept heures, ici sur le quai, quand la boulangerie ferme. Tu viens écouter ?', 'Toda noite às sete horas, aqui no cais, quando a padaria fecha. Vem escutar?'],
        })],
      },
      { // certa: marca o encontro na hora certa; entrega o kougelhopf
        de: por('À midi et demi, devant l’horloge !', 'On se retrouve à midi et demi, devant l’horloge !', 'On se retrouve demain à midi et demi devant l’horloge : pas à midi, hein !'),
        pt: por('Ao meio-dia e meia, diante do relógio!', 'Nos encontramos ao meio-dia e meia, diante do relógio!', 'Nos encontramos amanhã ao meio-dia e meia diante do relógio: não ao meio-dia, hein!'), ok: true,
        producoes: ['À midi et demi.', 'À midi et demi, devant l’horloge.', 'On se retrouve à midi et demi.', 'Rendez-vous à 12 h 30 devant l’horloge !'],
        entrega: 'kougelhopf-theo', set: ['horloge:theo'], effect: 'fechar',
        reward: { xp: 20, friend: 'Théo', stat: { cultura: 1 } }, rewardOnce: 'horloge:theo:xp',
        reply: [diz('theo', {
          A1: ['D’accord ! Midi et demi. Merci !', 'Combinado! Meio-dia e meia. Obrigado!'],
          A2: ['D’accord : midi et demi, devant l’horloge. Et on partage le kougelhopf !', 'Combinado: meio-dia e meia, diante do relógio. E a gente divide o kougelhopf!'],
          B1: ['D’accord : midi et demi, devant l’horloge. Pour une fois, je vais voir les apôtres ! On partage le kougelhopf après ?', 'Combinado: meio-dia e meia, diante do relógio. Pela primeira vez vou ver os apóstolos! Dividimos o kougelhopf depois?'],
        })],
      },
    ],
  }

  return { placa_horloge, roux_horloge, theo_horloge }
}

export const HORLOGE: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Placa do relógio (chão livre ao lado da catedral, longe da placa da fachada). Abre depois de ouvir o Théo. */
export const SPOT_HORLOGE: ExploreSpotDef = {
  id: 'plaque-horloge', at: { x: -10, z: -20 }, label: 'Plaque · Horloge astronomique', kind: 'placa', speaker: 'plaque',
  entries: [{ node: 'placa_horloge', if: ['theo:ouviu', '!horloge:placa'] }], doneFlag: 'horloge:placa',
}

/** Entrada do estojo do Théo: com o kougelhopf da Roux, antes do pós-bis (ordem de prioridade do spot). */
export const ENTRADA_THEO_HORLOGE = { node: 'theo_horloge', if: ['horloge:roux', '!horloge:theo'] }

export const FIO_HORLOGE: Fio = {
  id: 'horloge', titulo: 'Os apóstolos do meio-dia e meia', abre: 'horloge:placa',
  etapas: [
    { feito: 'horloge:roux', objetivo: 'A Madame Roux quer saber a hora certa dos apóstolos: diga em francês', onde: 'Boulangerie Roux, na praça da catedral' },
    { feito: 'horloge:theo', objetivo: 'Leve o kougelhopf ao Théo e marque o encontro diante do relógio', onde: 'estojo do Théo, à beira do Ill' },
  ],
}

/** Quem lembra do encontro (linhas a mais, sem reescrever as antigas). */
export const ECOS_HORLOGE: Record<Level, { roux: Line; henri: Line }> = {
  A1: {
    roux: { who: 'roux', de: 'Théo a vu les apôtres à midi et demi. Enfin !', pt: 'O Théo viu os apóstolos ao meio-dia e meia. Finalmente!', if: 'horloge:theo' },
    henri: { who: 'henri', de: 'Tu as vu les apôtres avec Théo ?', pt: 'Você viu os apóstolos com o Théo?', if: 'horloge:theo' },
  },
  A2: {
    roux: { who: 'roux', de: 'Théo a enfin vu les apôtres ! Il est arrivé à midi et demi, grâce à vous.', pt: 'O Théo finalmente viu os apóstolos! Chegou ao meio-dia e meia, graças a você.', if: 'horloge:theo' },
    henri: { who: 'henri', de: 'Les apôtres avec Théo ? Moi, j’y vais chaque samedi, à midi et demi.', pt: 'Os apóstolos com o Théo? Eu vou todo sábado, ao meio-dia e meia.', if: 'horloge:theo' },
  },
  B1: {
    roux: { who: 'roux', de: 'Théo a enfin vu les apôtres ! Pour une fois, il est arrivé à midi et demi, et il a partagé mon kougelhopf.', pt: 'O Théo finalmente viu os apóstolos! Pela primeira vez chegou ao meio-dia e meia, e dividiu o meu kougelhopf.', if: 'horloge:theo' },
    henri: { who: 'henri', de: 'Théo m’a raconté les apôtres devant le Christ : tu l’as fait venir à midi et demi, bravo !', pt: 'O Théo me contou dos apóstolos diante do Cristo: você fez ele vir ao meio-dia e meia, bravo!', if: 'horloge:theo' },
  },
}

/** Palavras que voltam (flags `rev:`): o relógio e o kougelhopf voltam na boca da Roux, noutro dia. */
export const VOLTAM_HORLOGE: { roux: Line[] } = {
  roux: [
    { who: 'roux', de: 'L’horloge ? Midi et demi, n’oubliez pas !', pt: 'O relógio? Meio-dia e meia, não esqueça!', if: 'rev:horloge' },
    { who: 'roux', de: 'Un kougelhopf ce matin ? Il est encore chaud !', pt: 'Um kougelhopf hoje de manhã? Ainda está quente!', if: 'rev:kougelhopf' },
  ],
}
