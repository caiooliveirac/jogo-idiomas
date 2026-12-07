// Placas e quadros legíveis na Münsterplatz + falas diárias do passante (`passant_dia`) em A1, A2 e B1.
// Só dados puros (T-06): reencontro barato de vocabulário da cidade em contexto real de leitura e conversa.
// Coordenadas escolhidas em chão livre (!isBlocked), longe dos NPCs, portas, mosaicos e da abertura.
import type { Choice, Dialog, DialogNode, ExploreSpotDef, FlagCond, Level, Line, Speaker } from '../core/types.ts'

type NivelFala = Partial<Record<Level, [de: string, pt: string]>>
type NivelEscolha = Partial<Record<Level, {
  de: string
  pt: string
  producoes: string[]
  reply: [de: string, pt: string]
}>>

function fala(n: Level, who: Speaker, t: NivelFala, cond?: FlagCond): Line[] {
  const par = t[n]
  return par ? [{ who, ...(cond ? { if: cond } : {}), de: par[0], pt: par[1] }] : []
}

function revEscolha(n: Level, who: Speaker, cond: FlagCond, e: NivelEscolha): Choice[] {
  const item = e[n]
  if (!item) return []
  return [{
    de: item.de,
    pt: item.pt,
    if: cond,
    ok: true,
    info: true,
    producoes: item.producoes,
    reply: [{ who, de: item.reply[0], pt: item.reply[1] }],
  }]
}

/** Quatro quadros/placas da praça: só abrem depois da abertura (`padaria`), sem bloquear nenhuma rota. */
export const SPOTS_PLACAS: ExploreSpotDef[] = [
  {
    id: 'tafel-markt',
    at: { x: 26, z: -26 },
    label: 'Tafel am Münstermarkt',
    kind: 'placa',
    speaker: 'schild',
    entries: [{ node: 'placa_markt', if: 'padaria' }],
  },
  {
    id: 'tafel-kornhaus',
    at: { x: -10, z: -34.5 },
    label: 'Tafel am Kornhaus',
    kind: 'placa',
    speaker: 'schild',
    entries: [{ node: 'placa_kornhaus', if: 'padaria' }],
  },
  {
    id: 'tafel-archiv',
    at: { x: -31, z: -34.5 },
    label: 'Tafel am Stadtarchiv',
    kind: 'placa',
    speaker: 'schild',
    entries: [{ node: 'placa_archiv', if: 'padaria' }],
  },
  {
    id: 'tafel-kaufhaus',
    at: { x: -37.5, z: 20.2 },
    label: 'Tafel am Kaufhaus',
    kind: 'placa',
    speaker: 'schild',
    entries: [{ node: 'placa_kaufhaus', if: 'padaria' }],
  },
]

function cenas(n: Level): Dialog {
  const L = (who: Speaker, t: NivelFala, cond?: FlagCond) => fala(n, who, t, cond)
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // ── 1. Tafel am Münstermarkt: quadro de feira, frutas, suco e padaria ────────────────────────────────────
  const placa_markt: DialogNode = {
    curriculo: ['de.can.dizer-dias-da-semana', 'de.can.fazer-compras-de-alimentos', 'de.can.contar-ate-vinte', 'de.gram.tempo-am-um-von-bis'],
    lines: [
      ...L('schild', {
        A1: ['Münstermarkt: Montag bis Samstag am Morgen.', 'Münstermarkt: segunda a sábado de manhã.'],
        A2: ['Münstermarkt: Montag bis Samstag, frische Äpfel, Birnen und Käse.', 'Münstermarkt: segunda a sábado, maçãs, peras e queijo frescos.'],
        B1: ['Münstermarkt: Montag bis Samstag ab sieben Uhr — Äpfel, Birnen, Trauben und Bergkäse.', 'Münstermarkt: segunda a sábado a partir das 7h — maçãs, peras, uvas e queijo da montanha.'],
      }),
      ...L('schild', {
        A1: ['Markt: Äpfel, Birnen, Trauben und Saft!', 'Feira: maçãs, peras, uvas e suco!'],
        A2: ['Am Stand: frische Trauben, süßer Saft und Birnen direkt nebenan.', 'Na banca: uvas frescas, suco doce e peras logo ao lado.'],
        B1: ['Am Stand von Frau Yilmaz: Trauben, frischer Saft und süße Birnen; der Käse steht gleich nebenan.', 'Na banca da Frau Yilmaz: uvas, suco fresco e peras doces; o queijo fica logo ao lado.'],
      }, 'semana:par'),
      ...L('schild', {
        A1: ['Bäckerei Hug: Brezel und Tüte, ein Euro zwanzig.', 'Bäckerei Hug: pretzel e saquinho, um euro e vinte.'],
        A2: ['Bäckerei am Platz: frischer Nusszopf, Brezeln mit Tüte ab einem Euro zwanzig.', 'Padaria na praça: trança de nozes fresca, pretzels com saquinho a partir de um euro e vinte.'],
        B1: ['Bäckerei am Platz: Nusszopf, Laugenstangen und Brezeln — gern mit Tüte oder eigenem Beutel, ab einem Euro zwanzig.', 'Padaria na praça: trança de nozes, Laugenstangen e pretzels — com saquinho ou sacola própria, a partir de 1,20 €.'],
      }, 'semana:impar'),
      ...L('schild', {
        A1: ['Jeder Bäcker macht Brot früh am Morgen!', 'Todo padeiro faz pão bem cedo de manhã!'],
        A2: ['Unsere Bäcker fangen früh an, damit das Brot am Markt noch warm ist.', 'Nossos padeiros começam cedo para que o pão na feira ainda esteja quentinho.'],
        B1: ['Unsere Bäcker stehen vor dem Markt auf, damit alles frisch auf dem Tisch liegt.', 'Nossos padeiros levantam antes da feira para que tudo chegue fresco à mesa.'],
      }, 'feira'),
    ],
    choices: [
      {
        de: por('Der Markt ist am Sonntag.', 'Der Markt ist nur am Sonntag offen.', 'Auf der Tafel steht: Der Markt findet nur sonntags statt.'),
        pt: por('A feira é no domingo.', 'A feira só abre no domingo.', 'Na placa está escrito: a feira acontece só aos domingos.'),
        ok: false,
        reply: L('schild', {
          A1: ['Nein! Markt: Montag bis Samstag!', 'Não! Feira: segunda a sábado!'],
          A2: ['Auf dem Schild steht klar: Montag bis Samstag, nicht Sonntag!', 'Na placa está claro: segunda a sábado, não domingo!'],
          B1: ['Noch einmal lesen: Der Markt öffnet von Montag bis Samstag, am Sonntag ist frei.', 'Leia de novo: a feira abre de segunda a sábado, no domingo é folga.'],
        }),
      },
      {
        de: por('Was kostet es nebenan?', 'Was gibt es noch am Markt?', 'Welche Hinweise stehen noch auf der Tafel?'),
        pt: por('Quanto custa ao lado?', 'O que mais tem na feira?', 'Que outros avisos há na placa?'),
        ok: true,
        info: true,
        reply: L('schild', {
          A1: ['Nebenan: Käse, Saft und eine Tüte!', 'Ao lado: queijo, suco e um saquinho!'],
          A2: ['Hinweis: Zwei Äpfel kosten einen Euro zwanzig, Tüten gibt es am Stand.', 'Aviso: duas maçãs custam um euro e vinte, há saquinhos na banca.'],
          B1: ['Hinweis: Nebenan gibt es Käse und Obst; wer einen Beutel dabei hat, spart Papier.', 'Aviso: ao lado há queijo e frutas; quem tem uma sacola economiza papel.'],
        }),
      },
      {
        de: por('Super, ich gehe zum Markt!', 'Danke! Dann schaue ich auf dem Markt vorbei.', 'Verstanden, dann kaufe ich gleich frisch auf dem Markt ein!'),
        pt: por('Ótimo, vou à feira!', 'Obrigado! Então vou dar uma passada na feira.', 'Entendido, então já vou comprar fresco na feira!'),
        ok: true,
        producoes: ['Ich gehe zum Markt.', 'Der Markt ist Montag bis Samstag.', 'Äpfel und Birnen vom Markt!'],
        effect: 'fechar',
      },
    ],
  }

  // ── 2. Tafel am Kornhaus: quadro de café, ofícios e oficina ──────────────────────────────────────────────
  const placa_kornhaus: DialogNode = {
    curriculo: ['de.can.falar-de-oficina-e-conserto', 'de.can.falar-de-trabalho-e-profissao', 'de.can.nomear-lugares-na-cidade', 'de.gram.artigo-definido-plural'],
    lines: [
      ...L('schild', {
        A1: ['Café am Kornhaus: Kaffee, Tee, Milch, Kuchen!', 'Café no Kornhaus: café, chá, leite, bolo!'],
        A2: ['Café am Kornhaus: guter Tee, Kaffee mit Milch und frischer Kuchen.', 'Café no Kornhaus: chá bom, café com leite e bolo fresco.'],
        B1: ['Café am Kornhaus: jeden Tag frischer Kaffee mit Milch, heißer Tee und eigener Kuchen.', 'Café no Kornhaus: todo dia café fresco com leite, chá quente e bolo próprio.'],
      }),
      ...L('schild', {
        A1: ['Werkstatt: Wir reparieren jede alte Uhr!', 'Oficina: consertamos todo relógio antigo!'],
        A2: ['Werkstatt hinter dem Münster: wir reparieren Uhren, Ketten und Fahrräder.', 'Oficina atrás do Münster: consertamos relógios, correntes e bicicletas.'],
        B1: ['Werkstatt hinter dem Münster: wir reparieren alte Uhren, Ketten für das Fahrrad und feines Werkzeug.', 'Oficina atrás do Münster: consertamos relógios antigos, correntes de bicicleta e ferramentas finas.'],
      }, 'semana:par'),
      ...L('schild', {
        A1: ['Werkzeug für Kiste und Kette!', 'Ferramenta para caixa e corrente!'],
        A2: ['Hier arbeiten Zimmermann und Schreiner mit gutem Werkzeug, auch für die Kiste am Fahrrad.', 'Aqui trabalham carpinteiro e marceneiro com boa ferramenta, também para a caixa da bicicleta.'],
        B1: ['Arbeit am Platz: Schreiner, Zimmermann und das Fahrrad mit Kaffee — wir arbeiten hier und liefern frisch.', 'Ofício na praça: marceneiro, carpinteiro e a bicicleta de café — trabalhamos aqui e entregamos fresco.'],
      }, 'semana:impar'),
    ],
    choices: [
      {
        de: por('Hier verkauft man Schiffe.', 'Hier gibt es nur Käse und Fisch.', 'Im Kornhaus werden wohl nur Autos verkauft.'),
        pt: por('Aqui se vendem navios.', 'Aqui só tem queijo e peixe.', 'No Kornhaus devem vender só carros.'),
        ok: false,
        reply: L('schild', {
          A1: ['Nein! Hier: Café, Kuchen und Werkstatt!', 'Não! Aqui: café, bolo e oficina!'],
          A2: ['Nein, das Schild nennt das Café und die Werkstatt hinter dem Münster.', 'Não, a placa indica o café e a oficina atrás do Münster.'],
          B1: ['Ganz falsch: Hier geht es um das Café, die Werkstatt und die Arbeit am Platz.', 'Totalmente errado: aqui se trata do café, da oficina e do trabalho na praça.'],
        }),
      },
      {
        de: por('Wo arbeitet der Zimmermann?', 'Wo finde ich die Werkstatt?', 'Was macht die Werkstatt hinter dem Münster genau?'),
        pt: por('Onde trabalha o carpinteiro?', 'Onde encontro a oficina?', 'O que faz exatamente a oficina atrás do Münster?'),
        ok: true,
        info: true,
        reply: L('schild', {
          A1: ['Zimmermann, Fahrrad und Uhr: hinter dem Münster!', 'Carpinteiro, bicicleta e relógio: atrás do Münster!'],
          A2: ['Hinter dem Münster: gutes Werkzeug, alte Uhren und Hilfe beim Reparieren.', 'Atrás do Münster: boa ferramenta, relógios antigos e ajuda para consertar.'],
          B1: ['Dort arbeiten erfahrene Leute mit gutem Werkzeug an Uhren, Holz, Kisten und Fahrrädern.', 'Lá pessoas experientes trabalham com boa ferramenta em relógios, madeira, caixas e bicicletas.'],
        }),
      },
      {
        de: por('Gut! Jetzt einen Tee im Café!', 'Danke! Tee und Kuchen klingen gut.', 'Das merke ich mir: erst ins Café, dann zur Werkstatt.'),
        pt: por('Bom! Agora um chá no café!', 'Obrigado! Chá e bolo soam bem.', 'Vou guardar isso: primeiro no café, depois na oficina.'),
        ok: true,
        producoes: ['Ich gehe ins Café.', 'Tee und Kuchen, bitte.', 'Die Werkstatt ist hinter dem Münster.'],
        effect: 'fechar',
      },
    ],
  }

  // ── 3. Tafel am Stadtarchiv: quadro histórico, 1317, medida de pão, pedras e mosaicos ────────────────────
  const placa_archiv: DialogNode = {
    curriculo: ['de.can.falar-de-cultura-e-historia', 'de.can.descrever-a-cidade', 'de.can.localizar-com-dativo', 'de.gram.dativo-com-mit-e-lugar'],
    lines: [
      ...L('schild', {
        A1: ['Stadtarchiv: Hier arbeitet der Doktor!', 'Stadtarchiv: aqui trabalha o doutor!'],
        A2: ['Stadtarchiv Freiburg: Doktor Lenz zeigt hier das alte Maß.', 'Stadtarchiv Freiburg: o doutor Lenz mostra aqui a medida antiga.'],
        B1: ['Stadtarchiv Freiburg: Seit 1120 sammelt das Archiv Urkunden, Karten und das alte Maß.', 'Stadtarchiv Freiburg: desde 1120 o arquivo reúne documentos, mapas e a medida antiga.'],
      }),
      ...L('schild', {
        A1: ['Wand am Münster: messen, markieren, bauen!', 'Parede do Münster: medir, marcar, construir!'],
        A2: ['1317: Am Stein markieren die Bürger das alte Maß. Damit messen sie Brot.', '1317: na pedra os cidadãos marcam a medida antiga. Com ela medem o pão.'],
        B1: ['Im Jahr 1317: Am Stein vom Münster sieht man bis heute die Markierung des alten Maßes, mit dem man Brot gemessen hat.', 'No ano de 1317: na pedra do Münster se vê até hoje a marca da medida antiga com que se media o pão.'],
      }, 'semana:par'),
      ...L('schild', {
        A1: ['Steine im Boden: Schlüssel, Buch, Traube!', 'Pedras no chão: chave, livro, uva!'],
        A2: ['Im Boden: Steine aus dem Rhein zeigen Schlüssel, Buch und Traube.', 'No chão: pedras do Reno mostram chave, livro e cacho de uva.'],
        B1: ['Auf diesem Schild erklärt das Archiv die Steine vom Rhein: Schlüssel, Buch und Traube vor den Türen.', 'Nesta placa o arquivo explica as pedras do Reno: chave, livro e cacho de uva diante das portas.'],
      }, 'semana:impar'),
      ...L('schild', {
        A1: ['Im Archiv: alte Bilder, von Hand gemalt!', 'No arquivo: figuras antigas, pintadas à mão!'],
        A2: ['Im Archiv gibt es einen Stempel. Die alten Steine putzen wir jeden Montag.', 'No arquivo tem um carimbo. As pedras antigas a gente limpa toda segunda.'],
        B1: ['Für Ihr Wanderbuch: Im Archiv gibt es einen Stempel und von Hand gemalte alte Karten.', 'Para o seu caderno de viagem: no arquivo há um carimbo e mapas antigos pintados à mão.'],
      }),
    ],
    choices: [
      {
        de: por('Freiburg ist erst zehn Jahre alt.', 'Das Archiv verkauft frische Äpfel.', 'Hier steht, das Münster wurde erst gestern gebaut.'),
        pt: por('Freiburg tem só dez anos.', 'O arquivo vende maçãs frescas.', 'Aqui diz que o Münster foi construído ontem.'),
        ok: false,
        reply: L('schild', {
          A1: ['Nein! Das Maß im Stein ist sehr alt!', 'Não! A medida na pedra é muito antiga!'],
          A2: ['Nein, das Schild spricht von 1317 und alten Steinen im Archiv.', 'Não, a placa fala de 1317 e de pedras antigas no arquivo.'],
          B1: ['Stimmt nicht: Das Schild nennt das Jahr 1120 und das alte Maß aus dem Jahr 1317.', 'Não confere: a placa cita o ano de 1120 e a antiga medida do ano de 1317.'],
        }),
      },
      {
        de: por('Was ist das Maß?', 'Was steht noch im Archiv?', 'Woher stammen die Steine in den Straßen?'),
        pt: por('O que é a medida?', 'O que mais há no arquivo?', 'De onde vêm as pedras das ruas?'),
        ok: true,
        info: true,
        reply: L('schild', {
          A1: ['Das Maß zeigt: So groß ist ein Brot!', 'A medida mostra: deste tamanho é um pão!'],
          A2: ['Alte Formen für Brot, Karten und Steine mit Bildern wie dem Schlüssel.', 'Formas antigas de pão, mapas e pedras com figuras como a chave.'],
          B1: ['Die kleinen Steine stammen aus dem Rhein, und die Oma von Frau Hug kannte sie alle.', 'As pedrinhas vêm do Reno, e a avó da Frau Hug conhecia todas elas.'],
        }),
      },
      {
        de: por('Interessant! Ich merke mir das Maß.', 'Spannend! Das passt gut in mein Wanderbuch.', 'Sehr spannend, das schreibe ich mir gleich ins Wanderbuch.'),
        pt: por('Interessante! Vou guardar a medida.', 'Empolgante! Isso combina com meu caderno de viagem.', 'Muito interessante, já vou anotar no meu caderno de viagem.'),
        ok: true,
        producoes: ['Das ist sehr interessant!', 'Ein Stempel für mein Wanderbuch.', 'Das Maß ist am Münster.'],
        effect: 'fechar',
      },
    ],
  }

  // ── 4. Tafel am Kaufhaus: quadro do Bächle, direções, lenda e crocodilo ──────────────────────────────────
  const placa_kaufhaus: DialogNode = {
    curriculo: ['de.can.ler-avisos-e-placas-locais', 'de.can.dar-e-entender-instrucoes', 'de.can.perguntar-e-dar-caminho', 'de.gram.modais-sollen-duerfen'],
    lines: [
      ...L('schild', {
        A1: ['Vorsicht am Bächle! Schuhe werden nass!', 'Cuidado no Bächle! Os sapatos ficam molhados!'],
        A2: ['Vorsicht am Bächle: Immer geradeaus oder links, nicht ins Wasser treten!', 'Cuidado no Bächle: sempre em frente ou à esquerda, não pise na água!'],
        B1: ['Vorsicht am Bächle: Wer ins Wasser tritt, heiratet jemanden aus Freiburg — also Augen auf am Platz!', 'Cuidado no Bächle: quem pisa na água casa com alguém de Freiburg — então atenção na praça!'],
      }),
      ...L('schild', {
        A1: ['Links zum Gitter! Den Schieber nicht aufmachen!', 'À esquerda para a grade! Não abrir a comporta!'],
        A2: ['Richtung Martinstor: erst links, dann am Gitter vorbei — Schieber nicht aufmachen!', 'Rumo ao Martinstor: primeiro à esquerda, depois passando pela grade — não abrir a comporta!'],
        B1: ['Weg am Kaufhaus: links entlang bis zum Gitter vor dem Martinstor — bitte keinen Schieber aufmachen!', 'Caminho no Kaufhaus: à esquerda até a grade diante do Martinstor — por favor, não abrir nenhuma comporta!'],
      }, 'semana:par'),
      ...L('schild', {
        A1: ['Drüben: Weinstube und Stammtisch! Am Samstag Rennen!', 'Ali do outro lado: Weinstube e Stammtisch! No sábado corrida!'],
        A2: ['Drüben: Weinstube mit Stammtisch; am Samstag rote Boote, das weiße Segel in der Kurve!', 'Ali do outro lado: Weinstube com Stammtisch; no sábado barcos vermelhos, a vela branca na curva!'],
        B1: ['Drüben in der Straße wartet die Weinstube mit Stammtisch; am Samstag fahren rote Boote mit dem weißen Segel durch die Kurve.', 'Ali do outro lado na rua espera a Weinstube com Stammtisch; no sábado barcos vermelhos de vela branca passam pela curva.'],
      }, 'semana:impar'),
      ...L('schild', {
        A1: ['Im Kanal: das Krokodil nicht füttern!', 'No canal: não alimentar o crocodilo!'],
        A2: ['Hinter dem Martinstor liegt das Krokodil aus Stein — bitte nicht füttern!', 'Depois do Martinstor fica o crocodilo de pedra — por favor, não alimente!'],
        B1: ['Tipp für den Weg hinter dem Martinstor: das berühmte Krokodil im Kanal, bitte nicht füttern!', 'Dica para o passeio depois do Martinstor: o famoso crocodilo no canal, por favor não alimente!'],
      }),
    ],
    choices: [
      {
        de: por('Ich mache den Schieber auf!', 'Man soll das Krokodil jeden Tag füttern.', 'Hier steht, man darf den Schieber einfach aufmachen.'),
        pt: por('Vou abrir a comporta!', 'Deve-se alimentar o crocodilo todo dia.', 'Aqui diz que se pode abrir a comporta sem mais.'),
        ok: false,
        reply: L('schild', {
          A1: ['Nein! Vorsicht! Nicht aufmachen, nicht füttern!', 'Não! Cuidado! Não abrir, não alimentar!'],
          A2: ['Auf dem Schild steht das Gegenteil: Schieber zu lassen und nicht füttern!', 'Na placa está o contrário: deixar a comporta fechada e não alimentar!'],
          B1: ['Falsch gelesen: Weder den Schieber aufmachen noch das Krokodil im Kanal füttern!', 'Leu errado: nem abrir a comporta nem alimentar o crocodilo no canal!'],
        }),
      },
      {
        de: por('Wo ist die Weinstube?', 'Wohin geht es hier links?', 'Was passiert am Samstag in der Kurve?'),
        pt: por('Onde fica a Weinstube?', 'Para onde vai à esquerda aqui?', 'O que acontece no sábado na curva?'),
        ok: true,
        info: true,
        reply: L('schild', {
          A1: ['Links am Platz: das rote Boot und die Weinstube!', 'À esquerda na praça: o barco vermelho e a Weinstube!'],
          A2: ['Links am Platz liegt die Weinstube, und am Samstag fahren rote Boote mit Segel!', 'À esquerda na praça fica a Weinstube, e no sábado correm barcos vermelhos com vela!'],
          B1: ['Links führt der Weg direkt zur Weinstube, und am Samstag startet hier das große Bächle-Rennen.', 'À esquerda o caminho leva direto à Weinstube, e no sábado começa aqui a grande corrida do Bächle.'],
        }),
      },
      {
        de: por('Alles klar! Ich passe auf am Platz.', 'Danke! Jetzt kenne ich den Weg am Platz.', 'Verstanden — ich bleibe trocken und merke mir den Weg!'),
        pt: por('Tudo certo! Vou tomar cuidado na praça.', 'Obrigado! Agora conheço o caminho na praça.', 'Entendido — vou ficar seco e guardar o caminho!'),
        ok: true,
        producoes: ['Ich passe auf!', 'Links zur Weinstube.', 'Nicht ins Bächle treten!'],
        effect: 'fechar',
      },
    ],
  }

  // ── 5. Passante diário (`passant_dia`) ───────────────────────────────────────────────────────────────────
  const passant_dia: DialogNode = {
    curriculo: ['de.can.cumprimentar', 'de.can.despedir-se', 'de.can.nomear-lugares-na-cidade', 'de.can.dizer-dias-da-semana'],
    lines: [
      ...L('passant', {
        A1: ['Hallo! Schöner Tag auf dem Platz!', 'Oi! Dia bonito na praça!'],
        A2: ['Guten Tag! Wieder auf dem schönen Platz unterwegs?', 'Boa tarde! Passeando de novo pela praça bonita?'],
        B1: ['Hallo! Schön, Sie wieder auf dem Münsterplatz zu treffen — heute ist herrliche Luft.', 'Oi! Que bom encontrar você de novo na Münsterplatz — o ar hoje está ótimo.'],
      }),
      // Falas `rev:` próprias do passante
      ...L('passant', {
        A1: ['Schau! Unten am Gitter liegt ein Blatt.', 'Olha! Lá embaixo na grade tem uma folha.'],
        A2: ['Unten am Gitter bleiben nach dem Regen immer bunte Blätter hängen.', 'Lá embaixo na grade sempre ficam presas folhas coloridas depois da chuva.'],
        B1: ['Wenn man am Gitter vor dem Martinstor steht, sieht man oft kleine Boote hängen.', 'Quando se para diante da grade antes do Martinstor, costuma-se ver barquinhos presos.'],
      }, 'rev:gitter'),
      ...L('passant', {
        A1: ['Wie heißt dieses große Haus hier?', 'Como se chama esta casa grande aqui?'],
        A2: ['Entschuldigung, wie heißt noch mal das rote Haus da vorn?', 'Com licença, como se chama mesmo a casa vermelha logo ali?'],
        B1: ['Ich vergesse jedes Mal, wie diese kleine Straße hinter dem Münster heißt!', 'Eu esqueço toda vez como se chama esta ruazinha atrás do Münster!'],
      }, 'rev:heißen'),
      ...L('passant', {
        A1: ['Oh, ich muss los! Tschüss!', 'Ah, preciso ir! Tchau!'],
        A2: ['Oh, ich muss schon weiter — tschüss und bis bald!', 'Ah, já preciso seguir — tchau e até breve!'],
        B1: ['Oh, die Zeit läuft mir weg, ich muss weiter — tschüss und einen schönen Tag!', 'Ah, o tempo está correndo, preciso seguir — tchau e tenha um ótimo dia!'],
      }, 'rev:tschüss'),
      ...L('passant', {
        A1: ['Oh! Mein Schuh ist ganz nass!', 'Ah! Meu sapato está todo molhado!'],
      }, 'rev:nass'),
      // Ecos rotativos por dia da semana e semana (no máximo 1 fala extra por visita)
      ...L('passant', {
        A1: ['Gehen Sie links! Da ist die Bäckerei.', 'Vá à esquerda! Ali fica a padaria.'],
        A2: ['Links am Fischbrunnen vorbei gibt es morgens tolle Sachen aus der Bäckerei.', 'Passando à esquerda da Fischbrunnen tem coisas ótimas da padaria de manhã.'],
        B1: ['Wenn Sie hier links gehen, kommen Sie direkt am besten Geruch der Bäckerei vorbei.', 'Se você for à esquerda aqui, passa direto pelo melhor cheiro da padaria.'],
      }, ['dia:seg', 'semana:par']),
      ...L('passant', {
        A1: ['Der Platz ist am Montag ganz ruhig.', 'A praça na segunda é bem calma.'],
        A2: ['Montags ist der Platz ruhiger, da kann man alles in Ruhe ansehen.', 'Às segundas a praça fica mais calma, dá para olhar tudo com tranquilidade.'],
        B1: ['Am Montag früh mag ich den Platz am liebsten, bevor die vielen Gruppen kommen.', 'Na segunda cedo é quando eu mais gosto da praça, antes de chegarem os grupos.'],
      }, ['dia:seg', 'semana:impar']),
      ...L('passant', {
        A1: ['Im Café gibt es heute guten Kuchen!', 'No café hoje tem bolo bom!'],
        A2: ['Gleich hole ich mir im Café drüben ein Stück warmen Kuchen.', 'Daqui a pouco vou pegar um pedaço de bolo quentinho no café ali.'],
        B1: ['Am Dienstag hole ich mir auf dem Weg durch die Altstadt immer ein Stück Kuchen im Café.', 'Na terça sempre pego um pedaço de bolo no café no caminho pelo centro antigo.'],
      }, ['dia:ter', 'semana:par']),
      ...L('passant', {
        A1: ['Bitte etwas langsamer! Mein Deutsch ist neu.', 'Um pouco mais devagar, por favor! Meu alemão é novo.'],
        A2: ['Manche Leute hier reden schnell, ich sage dann freundlich: langsamer, bitte!', 'Algumas pessoas aqui falam rápido, aí eu digo com educação: mais devagar, por favor!'],
        B1: ['Am Anfang habe ich hier alle gebeten, ein wenig langsamer zu sprechen — das half sehr.', 'No começo eu pedia a todos aqui para falar um pouco mais devagar — isso ajudou muito.'],
      }, ['dia:ter', 'semana:impar']),
      ...L('passant', {
        A1: ['Herr Hoffmann prüft oft den Schieber!', 'O Herr Hoffmann confere muito a comporta!'],
        A2: ['Heute Morgen habe ich gesehen, wie der Schieber am Bächle geprüft wurde.', 'Hoje de manhã vi quando estavam conferindo a comporta do Bächle.'],
        B1: ['Ohne die guten Hände am Schieber würde das Bächle gar nicht so klar laufen.', 'Sem as boas mãos na comporta o Bächle nem correria tão limpo assim.'],
      }, ['dia:qua', 'semana:par']),
      ...L('passant', {
        A1: ['Die Uhr am Münster ist sehr groß!', 'O relógio no Münster é muito grande!'],
        A2: ['Ich schaue beim Gehen immer auf die alte Uhr am Münster.', 'Enquanto ando eu sempre olho para o relógio antigo no Münster.'],
        B1: ['Die alte Uhr hoch oben am Turm spart mir unterwegs jedes Mal den Blick aufs Handy.', 'O relógio antigo lá no alto da torre me poupa de olhar o celular toda vez no caminho.'],
      }, ['dia:qua', 'semana:impar']),
      ...L('passant', {
        A1: ['Das Krokodil hat viele Zähne aus Stein!', 'O crocodilo tem muitos dentes de pedra!'],
        A2: ['Am Kanal habe ich heute die Zähne vom Krokodil aus Stein gesehen!', 'No canal hoje eu vi os dentes do crocodilo de pedra!'],
        B1: ['Im klaren Wasser am Kanal glänzen die Zähne vom Krokodil fast wie echt.', 'Na água limpa do canal os dentes do crocodilo brilham quase como de verdade.'],
      }, ['dia:qui', 'semana:par']),
      ...L('passant', {
        A1: ['Abends in der Weinstube sagen alle Prost!', 'À noite na Weinstube todos dizem saúde!'],
        A2: ['Am Donnerstag am Abend hört man aus der Weinstube ein lautes Prost!', 'Na quinta à noite ouve-se um saúde animado da Weinstube!'],
        B1: ['Donnerstags klingt aus der Weinstube immer so ein warmes Lachen und ein lautes Prost.', 'Às quintas sempre sai da Weinstube uma risada tão calorosa e um saúde animado.'],
      }, ['dia:qui', 'semana:impar']),
      ...L('passant', {
        A1: ['Auf dem Markt kaufe ich rote Äpfel!', 'Na feira eu compro maçãs vermelhas!'],
        A2: ['Freitags kaufe ich auf dem Markt gern rote Äpfel und frisches Brot.', 'Às sextas gosto de comprar maçãs vermelhas e pão fresco na feira.'],
        B1: ['Freitags auf dem Markt suche ich mir immer die schönsten roten Äpfel für das Wochenende aus.', 'Às sextas na feira sempre escolho as maçãs vermelhas mais bonitas para o fim de semana.'],
      }, ['dia:sex', 'semana:par']),
      ...L('passant', {
        A1: ['Haben Sie ein Wanderbuch für die Reise?', 'Você tem um caderno de viagem para a viagem?'],
        A2: ['Viele Gäste tragen hier ein kleines Wanderbuch für Stempel bei sich.', 'Muitos visitantes carregam aqui um pequeno caderno de viagem para carimbos.'],
        B1: ['Ein echtes Wanderbuch mit Stempeln ist viel schöner als jede App auf dem Telefon.', 'Um caderno de viagem de verdade com carimbos é muito mais bonito que qualquer aplicativo no celular.'],
      }, ['dia:sex', 'semana:impar']),
      ...L('passant', {
        A1: ['Danke für Ihre Hilfe am Platz!', 'Obrigado pela sua ajuda na praça!'],
        A2: ['Am Samstag brauchen viele Gäste hier kurz Hilfe bei der Suche nach dem Weg.', 'No sábado muitos visitantes aqui precisam de uma ajudinha para achar o caminho.'],
        B1: ['Am vollen Samstag bin ich immer froh über freundliche Hilfe, wenn ich etwas suche.', 'No sábado lotado eu fico sempre feliz com uma ajuda simpática quando estou procurando algo.'],
      }, ['dia:sab', 'semana:par']),
      ...L('passant', {
        A2: ['Auf dem vollen Platz heute bitte nicht schubsen!', 'Na praça cheia hoje, por favor não empurrem!'],
        B1: ['Am Samstag muss man Geduld haben: lieber kurz warten statt in der Menge zu schubsen.', 'No sábado é preciso paciência: melhor esperar um pouco do que empurrar na multidão.'],
      }, ['dia:sab', 'semana:impar']),
      ...L('passant', {
        A1: ['Am Sonntag ist mein Platz in der Sonne.', 'No domingo o meu lugar é no sol.'],
        A2: ['Am Sonntag sitze ich gern still auf der Bank am Platz.', 'No domingo gosto de sentar quietinho no banco da praça.'],
        B1: ['Am Sonntag setze ich mich gern eine Stunde an den Platz und schaue einfach den Leuten zu.', 'No domingo gosto de sentar uma hora na praça e simplesmente observar as pessoas.'],
      }, ['dia:dom', 'semana:par']),
      ...L('passant', {
        A1: ['Die Kinder rufen: Meins ist schneller!', 'As crianças gritam: o meu é mais rápido!'],
        A2: ['Die Kinder rufen immer lustig am Wasser: Meins ist schneller als deins!', 'As crianças sempre gritam engraçado na água: o meu é mais rápido que o seu!'],
        B1: ['Gestern riefen zwei Kinder am Bächle die ganze Zeit lachend: Meins ist vorn, nicht deins!', 'Ontem duas crianças gritaram o tempo todo rindo no Bächle: o meu está na frente, não o seu!'],
      }, ['dia:dom', 'semana:impar']),
      ...L('passant', {
        A1: ['Danke! Ich habe das Schild am Kanal gefunden!', 'Obrigado! Achei a placa no canal!'],
        A2: ['Ich habe das Schild am Kanal wirklich gefunden — danke noch mal!', 'Eu realmente achei a placa no canal — obrigado mais uma vez!'],
        B1: ['Das kleine Schild am Kanal mit dem Krokodil ist mein bestes Foto aus Freiburg geworden!', 'A plaquinha no canal com o crocodilo virou a minha melhor foto de Freiburg!'],
      }, ['kroko:gesehen', 'semana:par']),
    ],
    choices: [
      {
        de: por('Ist hier der Strand?', 'Wo fährt hier das Schiff ans Meer?', 'Entschuldigung, geht es hier direkt zum Hafen am Meer?'),
        pt: por('A praia é aqui?', 'Onde o navio parte para o mar?', 'Com licença, é por aqui direto para o porto no mar?'),
        ok: false,
        reply: L('passant', {
          A1: ['Haha, nein! Hier ist Freiburg, am Münster!', 'Haha, não! Aqui é Freiburg, no Münster!'],
          A2: ['Haha, das Meer ist weit weg! Hier sind wir am Münsterplatz.', 'Haha, o mar fica longe! Aqui estamos na Münsterplatz.'],
          B1: ['Haha, da sind Sie aber falsch! Hier gibt es nur das Bächle und den Münsterplatz.', 'Haha, aí você errou feio! Aqui só tem o Bächle e a Münsterplatz.'],
        }),
      },
      ...revEscolha(n, 'passant', 'rev:gitter', {
        A1: {
          de: 'Wo ist das Gitter?', pt: 'Onde fica a grade?',
          producoes: ['Ist das Gitter am Martinstor?', 'Welches Gitter meinen Sie?'],
          reply: ['Unten am Martinstor ist das Gitter!', 'Lá embaixo no Martinstor fica a grade!'],
        },
        A2: {
          de: 'Bleibt am Gitter oft etwas hängen?', pt: 'Costuma prender algo na grade?',
          producoes: ['Wo ist das Gitter?', 'Hängt ein Boot am Gitter?'],
          reply: ['Ja, am Gitter sammeln sich Blätter und manchmal Boote.', 'Sim, na grade se juntam folhas e às vezes barcos.'],
        },
        B1: {
          de: 'Schauen Sie manchmal nach, was am Gitter hängen bleibt?', pt: 'Você às vezes olha o que fica preso na grade?',
          producoes: ['Was hängt am Gitter?', 'Wo genau ist das Gitter?'],
          reply: ['Ja, am Gitter vor dem Martinstor findet man oft kleine Holzboote.', 'Sim, na grade diante do Martinstor costuma-se achar barquinhos de madeira.'],
        },
      }),
      ...revEscolha(n, 'passant', 'rev:heißen', {
        A1: {
          de: 'Das Haus heißt Kaufhaus!', pt: 'A casa se chama Kaufhaus!',
          producoes: ['Es heißt Kaufhaus.', 'Das heißt Historisches Kaufhaus.'],
          reply: ['Richtig! Es heißt Kaufhaus. Danke!', 'Certo! Chama-se Kaufhaus. Obrigado!'],
        },
        A2: {
          de: 'Das rote Haus heißt Historisches Kaufhaus.', pt: 'A casa vermelha se chama Historisches Kaufhaus.',
          producoes: ['Es heißt Kaufhaus!', 'Wie heißen Sie?'],
          reply: ['Stimmt, Kaufhaus heißt es! Jetzt merke ich es mir.', 'É verdade, chama-se Kaufhaus! Agora vou guardar.'],
        },
        B1: {
          de: 'Die Gasse dort heißt Konviktstraße, glaube ich.', pt: 'A viela ali se chama Konviktstraße, eu acho.',
          producoes: ['Sie heißt Konviktstraße.', 'Das rote Haus heißt Kaufhaus.'],
          reply: ['Genau, Konviktstraße heißt sie! Danke, Sie kennen sich super aus.', 'Exato, chama-se Konviktstraße! Obrigado, você conhece muito bem.'],
        },
      }),
      ...revEscolha(n, 'passant', 'rev:nass', {
        A1: {
          de: 'Oh, ist Ihr Schuh sehr nass?', pt: 'Ah, seu sapato está muito molhado?',
          producoes: ['Der Schuh ist nass!', 'Im Bächle wird man nass.'],
          reply: ['Ja, ganz nass! Das Wasser ist kalt!', 'Sim, todo molhado! A água está fria!'],
        },
      }),
      {
        de: por('Wie gefällt Ihnen Freiburg?', 'Was mögen Sie am liebsten am Platz?', 'Kommen Sie oft hier auf den Münsterplatz?'),
        pt: por('O que está achando de Freiburg?', 'Do que você mais gosta na praça?', 'Você vem muito aqui na Münsterplatz?'),
        ok: true,
        info: true,
        reply: L('passant', {
          A1: ['Super! Ich liebe die Bäckerei und den Markt.', 'Ótimo! Adoro a padaria e a feira.'],
          A2: ['Sehr gut! Ich liebe den Markt, das Bächle und die alte Weinstube.', 'Muito bem! Adoro a feira, o Bächle e a velha Weinstube.'],
          B1: ['Fast jeden Tag! Zwischen Markt, Café und Weinstube fühlt sich die Stadt immer lebendig an.', 'Quase todo dia! Entre a feira, o café e a Weinstube a cidade parece sempre viva.'],
        }),
      },
      {
        de: por('Schönen Tag noch! Bis morgen!', 'Danke, Ihnen auch einen schönen Tag auf dem Platz!', 'Das freut mich! Einen schönen Tag noch auf dem Platz!'),
        pt: por('Tenha um bom dia! Até amanhã!', 'Obrigado, bom dia para você também na praça!', 'Que bom! Tenha um ótimo dia na praça!'),
        ok: true,
        producoes: ['Schönen Tag noch!', 'Bis morgen!', 'Danke, gleichfalls!'],
        effect: 'fechar',
      },
    ],
  }

  return {
    placa_markt,
    placa_kornhaus,
    placa_archiv,
    placa_kaufhaus,
    passant_dia,
  }
}

export const PLACAS_FREIBURG: Record<Level, Dialog> = {
  A1: cenas('A1'),
  A2: cenas('A2'),
  B1: cenas('B1'),
}
