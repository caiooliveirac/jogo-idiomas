// Missão autocontida "Bitte nicht füttern!" (vault ideias.md: "Não alimente o crocodilo", receitas R6/R7/R10).
// O menino Jonas jura que mora um crocodilo no canal. Quem duvida e quem acredita vão ver; a placa diz
// "Bitte nicht füttern!", e o bicho é de pedra. Depois um turista pergunta o caminho, e o herói, que já foi lá,
// passa a explicar (inversão de papel). O Jonas lembra se você duvidou ou acreditou.
// Fato real: no Gewerbekanal da Gerberau há uma cabeça de crocodilo de pedra (Ole Meinecke, 2001) e uma placa
// "Bitte nicht füttern" no parapeito (visit.freiburg.de/krokodil-ole-meinecke-2001). O mapa do jogo comprime o
// bairro: o crocodilo fica no canal da Fischerau, depois do Martinstor. Ficção: o Jonas, a aposta, o turista.
// Só dados (T-06). Flags `kroko:*` ficam na memória da cidade (visita nova não apaga).
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>
const postal = { city: 'freiburg', npc: 'Jonas', story: 'Foto do crocodilo de pedra do canal, dada pelo Jonas: ele jurava que era de verdade.' }

function cenas(n: Level): Dialog {
  const diz = (who: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)
  const vaiVer: Line = diz('kind', {
    A1: ['Doch! Geh gucken! Hinter dem Martinstor.', 'É sim! Vai lá ver! Depois do Martinstor.'],
    A2: ['Doch! Geh gucken, hinter dem Martinstor, am Kanal!', 'É sim! Vai lá ver, depois do Martinstor, no canal!'],
    B1: ['Doch, ganz bestimmt! Geh durch das Martinstor und schau in den Kanal, dann siehst du es.', 'É sim, com certeza! Passa pelo Martinstor e olha dentro do canal, aí você vê.'],
  })

  const jonas_kroko: DialogNode = {
    curriculo: ['de.can.falar-de-vizinhos-e-animais', 'de.can.ler-avisos-e-placas-locais', 'de.can.descrever-moradia-e-espaco', 'de.gram.pergunta-sim-nao'],
    lines: [
      diz('kind', {
        A1: ['Hey! Im Kanal wohnt ein Krokodil!', 'Ei! Mora um crocodilo no canal!'],
        A2: ['Hey du! Weißt du was? Im Kanal wohnt ein Krokodil!', 'Ei, você! Sabe de uma coisa? Mora um crocodilo no canal!'],
        B1: ['Hey, du! Glaubst du mir? Im Kanal bei der Fischerau wohnt ein echtes Krokodil!', 'Ei, você! Acredita em mim? Mora um crocodilo de verdade no canal da Fischerau!'],
      }),
      diz('kind', {
        A1: ['Da ist sogar ein Schild! Ein Schild am Wasser!', 'Tem até uma placa! Uma placa na água!'],
        A2: ['Da hängt sogar ein Schild am Gitter!', 'Tem até uma placa na grade!'],
        B1: ['Am Gitter hängt sogar ein Schild, das hat bestimmt die Stadt gemacht!', 'Na grade tem até uma placa, com certeza foi a prefeitura que pôs!'],
      }),
    ],
    choices: [
      {
        de: 'Ich möchte eine Brezel.', pt: 'Eu queria uma Brezel.', ok: false,
        reply: [diz('kind', {
          A1: ['Eine Brezel? Nein! Ein Krokodil! Im Wasser!', 'Uma Brezel? Não! Um crocodilo! Na água!'],
          A2: ['Eine Brezel? Hör doch zu: ein Krokodil, im Wasser!', 'Uma Brezel? Escuta: um crocodilo, na água!'],
          B1: ['Eine Brezel? Du hörst mir gar nicht zu: ein Krokodil, im Wasser, hier in Freiburg!', 'Uma Brezel? Você nem está me ouvindo: um crocodilo, na água, aqui em Freiburg!'],
        })],
      },
      {
        de: por('Ein Krokodil? Nein!', 'Ein Krokodil? Das glaube ich nicht.', 'Ein Krokodil in Freiburg? Das glaube ich dir nicht.'),
        pt: por('Um crocodilo? Não!', 'Um crocodilo? Não acredito.', 'Um crocodilo em Freiburg? Não acredito em você.'), ok: true,
        producoes: ['Das glaube ich nicht.', 'Nein, das ist nicht wahr.', 'Kein Krokodil!', 'Das stimmt nicht.'],
        set: ['kroko:wette', 'kroko:zweifel'], effect: 'fechar', reply: [vaiVer],
      },
      {
        de: por('Beißt es?', 'Beißt das Krokodil?', 'Und beißt das Krokodil, wenn man zu nah kommt?'),
        pt: por('Ele morde?', 'O crocodilo morde?', 'E o crocodilo morde, se a gente chega perto demais?'), ok: true,
        producoes: ['Beißt es?', 'Beißt das Krokodil?', 'Ist es gefährlich?'],
        set: ['kroko:wette', 'kroko:glaubt'], effect: 'fechar', reply: [vaiVer],
      },
    ],
  }

  const kroko_schild: DialogNode = {
    curriculo: ['de.can.ler-avisos-e-placas-locais', 'de.can.perguntar-sobre-coisas', 'de.gram.modais-sollen-duerfen', 'de.gram.dativo-com-mit-e-lugar'],
    lines: [
      { who: 'schild', de: 'Bitte nicht füttern!', pt: 'Por favor, não alimente!' },
      diz('kind', {
        A1: ['Hallo! Ich bin auch hier! Siehst du es?', 'Oi! Eu também estou aqui! Está vendo?'],
        A2: ['Hallo! Ich bin auch da. Siehst du das Krokodil?', 'Oi! Eu também estou aqui. Está vendo o crocodilo?'],
        B1: ['Hallo! Ich bin heimlich auch gekommen. Na, siehst du das Krokodil im Wasser?', 'Oi! Eu também vim, escondido. E aí, está vendo o crocodilo na água?'],
      }),
    ],
    choices: [
      {
        de: por('Hilfe! Es beißt!', 'Hilfe! Das Krokodil beißt!', 'Hilfe, es macht das Maul auf! Gleich beißt es!'),
        pt: por('Socorro! Ele morde!', 'Socorro! O crocodilo morde!', 'Socorro, ele está abrindo a boca! Já vai morder!'), ok: false,
        reply: [diz('kind', {
          A1: ['Haha! Schau genau. Ist es echt?', 'Haha! Olha direito. Ele é de verdade?'],
          A2: ['Haha! Schau mal genau hin. Ist das ein echtes Tier?', 'Haha! Olha bem. Isso é um bicho de verdade?'],
          B1: ['Haha, du hast Angst! Schau mal ganz genau hin: bewegt es sich überhaupt?', 'Haha, você está com medo! Olha bem direitinho: ele se mexe, por acaso?'],
        })],
      },
      {
        de: 'Was steht auf dem Schild?', pt: 'O que está escrito na placa?', ok: true, info: true,
        reply: [diz('kind', {
          A1: ['„Bitte nicht füttern!“ Also: kein Brot!', '"Por favor, não alimente!" Ou seja: nada de pão!'],
          A2: ['„Bitte nicht füttern!“ Also kein Brot und keine Brezel!', '"Por favor, não alimente!" Então nada de pão nem de Brezel!'],
          B1: ['„Bitte nicht füttern!“ Man darf ihm also kein Brot geben, auch keine Brezel.', '"Por favor, não alimente!" Então não se pode dar pão a ele, nem Brezel.'],
        })],
      },
      {
        de: por('Es ist aus Stein!', 'Das Krokodil ist aus Stein!', 'Moment mal, das Krokodil ist ja aus Stein!'),
        pt: por('É de pedra!', 'O crocodilo é de pedra!', 'Espera aí, o crocodilo é de pedra!'), ok: true,
        producoes: ['Es ist aus Stein.', 'Das ist ein Stein.', 'Das Krokodil ist nicht echt.', 'Es ist nicht echt!', 'Es ist aus Stein, nicht füttern!', 'Man darf es nicht füttern!'],
        set: ['kroko:gesehen'], effect: 'fechar', reward: { xp: 15, stat: { cultura: 1 } }, rewardOnce: 'kroko:gesehen:xp',
        reply: [diz('kind', {
          A1: ['Stimmt! Aber nicht füttern, okay?', 'É verdade! Mas não dá comida, tá?'],
          A2: ['Stimmt, aus Stein! Aber trotzdem: nicht füttern!', 'É verdade, de pedra! Mas mesmo assim: não alimente!'],
          B1: ['Stimmt, aus Stein! Aber die Regel gilt trotzdem: nicht füttern, sonst wird es dick!', 'É verdade, de pedra! Mas a regra continua valendo: não alimente, senão ele engorda!'],
        })],
      },
    ],
  }

  const passant_kroko: DialogNode = {
    curriculo: ['de.can.perguntar-e-dar-caminho', 'de.can.dar-e-entender-rotas-detalhadas', 'de.gram.preposicoes-de-trajeto', 'de.can.pedir-informacao-e-ajuda'],
    lines: [diz('passant', {
      A1: ['Entschuldigung! Wo ist das Krokodil?', 'Com licença! Onde fica o crocodilo?'],
      A2: ['Entschuldigung, ich suche das Krokodil im Kanal. Wo ist es?', 'Com licença, estou procurando o crocodilo do canal. Onde fica?'],
      B1: ['Entschuldigen Sie, ein Freund hat mir von einem Krokodil im Kanal erzählt. Wissen Sie, wo das ist?', 'Com licença, um amigo me falou de um crocodilo no canal. O senhor sabe onde fica?'],
    })],
    choices: [
      {
        de: por('Am Bahnhof.', 'Es ist am Bahnhof.', 'Ich glaube, es ist beim Bahnhof.'),
        pt: por('Na estação.', 'Fica na estação.', 'Acho que fica perto da estação.'), ok: false,
        reply: [diz('passant', {
          A1: ['Am Bahnhof? Da war ich. Kein Krokodil!', 'Na estação? Estive lá. Nenhum crocodilo!'],
          A2: ['Am Bahnhof? Da komme ich gerade her. Kein Krokodil!', 'Na estação? Acabei de vir de lá. Nenhum crocodilo!'],
          B1: ['Beim Bahnhof? Da komme ich gerade her, und ein Krokodil habe ich nicht gesehen.', 'Perto da estação? Acabei de vir de lá, e não vi crocodilo nenhum.'],
        })],
      },
      {
        de: 'Ist es gefährlich?', pt: 'É perigoso?', ok: true, info: true,
        reply: [diz('passant', {
          A1: ['Das frage ich Sie!', 'Eu é que pergunto ao senhor!'],
          A2: ['Das frage ich ja Sie! Ich will nur ein Foto.', 'Eu é que estou perguntando! Só quero uma foto.'],
          B1: ['Das wollte ich eigentlich Sie fragen! Ich möchte nur ein Foto für meine Kinder.', 'Era isso que eu queria perguntar ao senhor! Só quero uma foto para os meus filhos.'],
        })],
      },
      {
        de: por('Durch das Martinstor, dann am Kanal.', 'Gehen Sie durch das Martinstor, dann zum Kanal.', 'Gehen Sie durch das Martinstor und dann am Kanal entlang, bis zum Schild.'),
        pt: por('Pelo Martinstor, depois no canal.', 'Passe pelo Martinstor, depois vá até o canal.', 'Passe pelo Martinstor e depois siga o canal até a placa.'), ok: true,
        producoes: ['Durch das Martinstor.', 'Hinter dem Martinstor, im Kanal.', 'Gehen Sie zum Martinstor, dann zum Kanal.', 'Am Kanal, hinter dem Martinstor.', 'Hinter dem Martinstor, aber nicht füttern!', 'Am Kanal, bitte nicht füttern!'],
        set: ['kroko:weg'], effect: 'fechar', reward: { xp: 15, stat: { fala: 1 } }, rewardOnce: 'kroko:weg:xp',
        reply: [diz('passant', {
          A1: ['Danke! Ich suche das Schild. Und nicht füttern, ja?', 'Obrigado! Vou procurar a placa. E não dar comida, né?'],
          A2: ['Vielen Dank! Und ich weiß schon: nicht füttern!', 'Muito obrigado! E já sei: não alimentar!'],
          B1: ['Vielen Dank! Und keine Sorge, ich habe schon gehört: bitte nicht füttern!', 'Muito obrigado! E fique tranquilo, já ouvi: por favor, não alimentar!'],
        })],
      },
    ],
  }

  const jonas_kroko2: DialogNode = {
    curriculo: ['de.can.falar-de-vizinhos-e-animais', 'de.can.dar-opiniao-simples', 'de.gram.praeteritum-haben-e-sein', 'de.gram.perfekt-regulares-e-ieren'],
    lines: [
      diz('kind', {
        A1: ['Du hast gesagt: „Nein!“ Haha!', 'Você disse: "Não!" Haha!'],
        A2: ['Du hast gesagt: „Das glaube ich nicht!“ Und jetzt?', 'Você disse: "Não acredito!" E agora?'],
        B1: ['Weißt du noch? Du hast gesagt: „Das glaube ich dir nicht!“ Und jetzt?', 'Lembra? Você disse: "Não acredito em você!" E agora?'],
      }, 'kroko:zweifel'),
      diz('kind', {
        A1: ['Du hast gefragt: „Beißt es?“ Haha!', 'Você perguntou: "Ele morde?" Haha!'],
        A2: ['Du hast mich gefragt, ob es beißt. Haha!', 'Você me perguntou se ele morde. Haha!'],
        B1: ['Weißt du noch? Du wolltest wissen, ob es beißt. Du hast mir geglaubt!', 'Lembra? Você queria saber se ele morde. Você acreditou em mim!'],
      }, 'kroko:glaubt'),
      diz('kind', {
        A1: ['Ein Mann hat das Krokodil gefunden!', 'Um homem achou o crocodilo!'],
        A2: ['Ein Mann sagt, du hast ihm den Weg gezeigt!', 'Um homem disse que você mostrou o caminho para ele!'],
        B1: ['Ein Tourist hat mir erzählt, dass du ihm den Weg zum Krokodil gezeigt hast!', 'Um turista me contou que você mostrou a ele o caminho até o crocodilo!'],
      }, 'kroko:weg'),
    ],
    choices: [
      {
        de: 'Es ist ein echtes Krokodil!', pt: 'É um crocodilo de verdade!', ok: false,
        reply: [diz('kind', {
          A1: ['Nein! Du hast es gesehen. Aus was ist es?', 'Não! Você viu. É feito de quê?'],
          A2: ['Nein! Du hast es doch gesehen. Aus was ist es?', 'Não! Você viu. É feito de quê?'],
          B1: ['Ach was, du hast es doch selbst gesehen! Aus was ist es denn?', 'Que nada, você mesmo viu! É feito de quê, então?'],
        })],
      },
      {
        de: por('Du hattest recht! Aber es ist aus Stein.', 'Du hattest recht! Aber es ist aus Stein.', 'Du hattest recht, es gibt ein Krokodil! Aber es ist aus Stein.'),
        pt: por('Você tinha razão! Mas é de pedra.', 'Você tinha razão! Mas é de pedra.', 'Você tinha razão, existe um crocodilo! Mas é de pedra.'), ok: true,
        producoes: ['Du hattest recht.', 'Es ist aus Stein.', 'Das Krokodil ist aus Stein.', 'Ja, aber aus Stein!'],
        effect: 'fechar', reward: { xp: 10, friend: 'Jonas', item: 'foto-krokodil', provenance: postal }, rewardOnce: 'kroko:foto',
        reply: [diz('kind', {
          A1: ['Hier, ein Foto vom Stein-Krokodil! Für dein Wanderbuch.', 'Toma, uma foto do crocodilo de pedra! Para o seu Wanderbuch.'],
          A2: ['Hier, ein Foto vom Krokodil, für dein Wanderbuch!', 'Toma, uma foto do crocodilo, para o seu Wanderbuch!'],
          B1: ['Weißt du was? Hier, mein Foto vom Krokodil. Das kommt in dein Wanderbuch!', 'Sabe de uma coisa? Toma a minha foto do crocodilo. Ela vai para o seu Wanderbuch!'],
        })],
      },
      {
        de: 'Wer hat das Krokodil gemacht?', pt: 'Quem fez o crocodilo?', ok: true, info: true,
        reply: [diz('kind', {
          A1: ['Ein Mann. Er macht Bilder aus Stein!', 'Um homem. Ele faz figuras de pedra!'],
          A2: ['Ein Künstler hat es aus Stein gemacht, vor vielen Jahren.', 'Um artista fez de pedra, faz muitos anos.'],
          B1: ['Ein Künstler hat es vor über zwanzig Jahren aus einem großen Stein gemacht. Cool, oder?', 'Um artista fez de uma pedra grande, há mais de vinte anos. Legal, né?'],
        })],
      },
      {
        de: por('Gut! Ich füttere es nicht.', 'Okay, ich füttere es nicht. Versprochen!', 'Keine Sorge, ich füttere es nicht. Versprochen!'),
        pt: por('Tá bom! Eu não dou comida.', 'Tá, não dou comida para ele. Prometo!', 'Fica tranquilo, não dou comida para ele. Prometo!'), ok: true,
        producoes: ['Ich füttere es nicht.', 'Versprochen!', 'Nicht füttern, okay.', 'Ich gebe ihm kein Brot.'],
        effect: 'fechar', reward: { xp: 10, friend: 'Jonas', item: 'foto-krokodil', provenance: postal }, rewardOnce: 'kroko:foto',
        reply: [diz('kind', {
          A1: ['Hier, ein Foto vom Stein-Krokodil! Für dein Wanderbuch.', 'Toma, uma foto do crocodilo de pedra! Para o seu Wanderbuch.'],
          A2: ['Hier, ein Foto vom Krokodil, für dein Wanderbuch!', 'Toma, uma foto do crocodilo, para o seu Wanderbuch!'],
          B1: ['Weißt du was? Hier, mein Foto vom Krokodil. Das kommt in dein Wanderbuch!', 'Sabe de uma coisa? Toma a minha foto do crocodilo. Ela vai para o seu Wanderbuch!'],
        })],
      },
    ],
  }

  return { jonas_kroko, kroko_schild, passant_kroko, jonas_kroko2 }
}

export const KROKODIL: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
