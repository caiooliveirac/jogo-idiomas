// Missão autocontida "Ich sehe was, was du nicht siehst" (vault ideias.md: "Ronda dos mosaicos", receita R9).
// Depois do crocodilo (freiburg-krokodil.ts), o Jonas propõe a brincadeira infantil alemã com os mosaicos de seixos
// diante das lojas: ele descreve três figuras e o herói acha cada uma no chão e diz o nome. O Jonas vai junto e
// comenta. No fim ele conta que as pedras vêm do Reno e dá um seixo para o Wanderbuch.
// Fato real: os Pflastermosaike do centro de Freiburg são feitos de seixos do Reno e muitos mostram o ofício da loja
// (livraria, açougue, sapataria...); a tradição voltou nos anos 1970 com a zona de pedestres
// (en.wikipedia.org/wiki/Cobblestone_mosaics_(Freiburg_im_Breisgau)). Ficção: as lojas e as figuras escolhidas.
// Só dados (T-06). Flags `mosaik:*` na memória da cidade (visita nova não apaga).
import type { Dialog, DialogNode, ExploreSpotDef, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>
const kiesel = { city: 'freiburg', npc: 'Jonas', story: 'Seixo do Reno dado pelo Jonas, depois de achar a chave, o livro e a uva nos mosaicos do chão.' }

/** As três figuras: o que o Jonas diz (A1 nomeia, A2 e B1 adivinham) e o que o herói tem de dizer no chão. */
const FIGURAS = [
  {
    id: 'schluessel', nome: 'Schlüssel', errada: 'Buch', at: { x: 39, z: -34.95 },
    dica: { A1: ['Ich sehe einen Schlüssel!', 'Eu vejo uma chave!'], A2: ['Ich sehe was für die Tür. Damit macht man auf!', 'Eu vejo uma coisa para a porta. Com ela se abre!'], B1: ['Ich sehe was, was du nicht siehst: man braucht es, wenn die Tür zu ist.', 'Eu vejo uma coisa que você não vê: a gente precisa dela quando a porta está fechada.'] } as Txt,
    loja: { A1: ['Schlüssel! Für die Tür.', 'Chaves! Para a porta.'], A2: ['Hier macht man Schlüssel, für Tür und Fahrrad.', 'Aqui se fazem chaves, para porta e bicicleta.'], B1: ['Hier macht man neue Schlüssel, wenn man seinen verloren hat.', 'Aqui se fazem chaves novas, quando a gente perde a sua.'] } as Txt,
    chao: { A1: ['Ein Bild aus Steinen: ein Schlüssel.', 'Uma figura de pedrinhas: uma chave.'], A2: ['Ein Bild aus kleinen Steinen: lang, mit Zähnen, für die Tür.', 'Uma figura de pedrinhas: comprida, com dentes, para a porta.'], B1: ['Im Boden liegt ein Bild aus kleinen Steinen: etwas Langes mit Zähnen, das man in die Tür steckt.', 'No chão há uma figura de pedrinhas: uma coisa comprida com dentes, que se enfia na porta.'] } as Txt,
  },
  {
    id: 'buch', nome: 'Buch', errada: 'Traube', at: { x: 15, z: -36.45 },
    dica: { A1: ['Ich sehe ein Buch!', 'Eu vejo um livro!'], A2: ['Ich sehe was zum Lesen. Es hat viele Seiten!', 'Eu vejo uma coisa para ler. Tem muitas páginas!'], B1: ['Ich sehe was, was du nicht siehst: man liest es, und es hat viele Seiten.', 'Eu vejo uma coisa que você não vê: a gente lê, e tem muitas páginas.'] } as Txt,
    loja: { A1: ['Bücher! Viele Bücher.', 'Livros! Muitos livros.'], A2: ['Bücher! Alte und neue, und auch Karten.', 'Livros! Velhos e novos, e também mapas.'], B1: ['Bücher, alte und neue. Mein Papa kauft hier immer Bücher über Freiburg.', 'Livros, velhos e novos. Meu pai sempre compra aqui livros sobre Freiburg.'] } as Txt,
    chao: { A1: ['Ein Bild aus Steinen: ein Buch.', 'Uma figura de pedrinhas: um livro.'], A2: ['Ein Bild aus kleinen Steinen: offen, mit vielen Seiten.', 'Uma figura de pedrinhas: aberta, com muitas páginas.'], B1: ['Im Boden liegt ein Bild aus kleinen Steinen: etwas Offenes mit vielen Seiten und Zeilen.', 'No chão há uma figura de pedrinhas: uma coisa aberta, com muitas páginas e linhas.'] } as Txt,
  },
  {
    id: 'traube', nome: 'Traube', errada: 'Schlüssel', at: { x: 33, z: 21.45 },
    dica: { A1: ['Ich sehe eine Traube!', 'Eu vejo um cacho de uva!'], A2: ['Ich sehe was zum Essen. Daraus macht man Wein!', 'Eu vejo uma coisa de comer. Com ela se faz vinho!'], B1: ['Ich sehe was, was du nicht siehst: daraus macht man Wein, hier im Süden.', 'Eu vejo uma coisa que você não vê: com ela se faz vinho, aqui no sul.'] } as Txt,
    loja: { A1: ['Wein! Für Mama und Papa.', 'Vinho! Para a mamãe e o papai.'], A2: ['Wein! Aber nur für Erwachsene.', 'Vinho! Mas só para adultos.'], B1: ['Wein aus dem Süden. Für Kinder gibt es dort leider nur Traubensaft.', 'Vinho do sul. Para criança só tem suco de uva, infelizmente.'] } as Txt,
    chao: { A1: ['Ein Bild aus Steinen: eine Traube.', 'Uma figura de pedrinhas: um cacho de uva.'], A2: ['Ein Bild aus kleinen Steinen: viele kleine, runde Früchte.', 'Uma figura de pedrinhas: muitas frutinhas redondas.'], B1: ['Im Boden liegt ein Bild aus kleinen Steinen: viele kleine, runde Früchte zusammen.', 'No chão há uma figura de pedrinhas: muitas frutinhas redondas juntas.'] } as Txt,
  },
] as const

const artigo = (nome: string) => (nome === 'Traube' ? 'eine' : 'ein')
const PT: Record<string, string> = { Schlüssel: 'uma chave', Buch: 'um livro', Traube: 'um cacho de uva' }
const DER: Record<string, [string, string]> = { Schlüssel: ['der', 'a chave'], Buch: ['das', 'o livro'], Traube: ['die', 'o cacho de uva'] }

function cenas(n: Level): Dialog {
  const diz = (who: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const jonas_mosaik: DialogNode = {
    curriculo: ['de.can.falar-de-arte-e-imagens', 'de.can.dar-e-entender-instrucoes', 'de.gram.imperativo-du-ihr-sie', 'de.can.propor-atividades-e-reagir'],
    lines: [
      diz('kind', {
        A1: ['Spielen wir? „Ich sehe was, was du nicht siehst“!', 'Vamos brincar? "Eu vejo uma coisa que você não vê"!'],
        A2: ['Kennst du das Spiel „Ich sehe was, was du nicht siehst“? Spielen wir!', 'Conhece a brincadeira "Eu vejo uma coisa que você não vê"? Vamos brincar!'],
        B1: ['Kennst du „Ich sehe was, was du nicht siehst“? Ich spiele es mit den Bildern im Boden!', 'Conhece "Eu vejo uma coisa que você não vê"? Eu brinco com as figuras do chão!'],
      }),
      diz('kind', {
        A1: ['Vor der Bäckerei: eine Brezel aus Stein! Such drei!', 'Na frente da padaria: uma Brezel de pedra! Procura três!'],
        A2: ['Vor den Läden sind Bilder aus Steinen im Boden. Such drei!', 'Diante das lojas tem figuras de pedrinha no chão. Procura três!'],
        B1: ['Vor der Bäckerei ist eine Brezel aus Stein im Boden: das Bild zeigt, was man dort kauft. Such noch drei!', 'Na frente da padaria tem uma Brezel de pedra no chão: a figura mostra o que se compra ali. Procura mais três!'],
      }),
      ...FIGURAS.map(f => diz('kind', f.dica)),
    ],
    choices: [
      {
        de: 'Ich habe keine Zeit.', pt: 'Não tenho tempo.', ok: false,
        reply: [diz('kind', {
          A1: ['Keine Zeit? Es ist ein Spiel! Nur drei Bilder!', 'Sem tempo? É uma brincadeira! Só três figuras!'],
          A2: ['Keine Zeit? Das Spiel ist kurz, nur drei Bilder im Boden!', 'Sem tempo? A brincadeira é curta, só três figuras no chão!'],
          B1: ['Keine Zeit? Das dauert nicht lange, nur drei Bilder im Boden. Komm schon!', 'Sem tempo? Não demora, só três figuras no chão. Vamos!'],
        })],
      },
      {
        de: 'Wo sind die Bilder?', pt: 'Onde estão as figuras?', ok: true, info: true,
        reply: [diz('kind', {
          A1: ['Vor den Läden! Schau in den Boden.', 'Na frente das lojas! Olha para o chão.'],
          A2: ['Vor den Läden, direkt vor der Tür. Schau in den Boden!', 'Na frente das lojas, bem diante da porta. Olha para o chão!'],
          B1: ['Immer direkt vor einer Tür, wo man etwas kauft. Zwei sind hinter dem Münster, eins ist hier im Süden.', 'Sempre bem diante de uma porta onde se compra algo. Duas ficam atrás do Münster, uma aqui no sul.'],
        })],
      },
      {
        de: por('Ja, ich suche!', 'Gut, ich suche die drei Bilder!', 'Gut, ich suche die drei Bilder im Boden!'),
        pt: por('Sim, eu procuro!', 'Tá, vou procurar as três figuras!', 'Tá, vou procurar as três figuras do chão!'), ok: true,
        producoes: ['Ich suche!', 'Ja, ich spiele mit.', 'Ich suche die Bilder.', 'Okay, ich suche.'],
        set: ['mosaik:suche'], effect: 'fechar',
        reply: [diz('kind', {
          A1: ['Super! Ich komme mit!', 'Legal! Eu vou junto!'],
          A2: ['Super! Ich komme mit und schaue zu!', 'Legal! Eu vou junto e fico olhando!'],
          B1: ['Super! Ich komme mit, aber ich sage dir nichts!', 'Legal! Eu vou junto, mas não te conto nada!'],
        })],
      },
    ],
  }

  const noChao = (f: (typeof FIGURAS)[number]): DialogNode => ({
    curriculo: ['de.can.falar-de-arte-e-imagens', 'de.can.perguntar-sobre-coisas', 'de.gram.artigo-indefinido-e-negacao', 'de.gram.pronome-man'],
    lines: [
      diz('mosaik', f.chao),
      diz('kind', { A1: ['Und? Was siehst du?', 'E aí? O que você vê?'], A2: ['Und? Was ist das?', 'E aí? O que é isso?'], B1: ['Und? Was hast du gefunden?', 'E aí? O que você achou?'] }),
    ],
    choices: [
      {
        de: por(`${artigo(f.errada)} ${f.errada}!`, `Das ist ${artigo(f.errada)} ${f.errada}!`, `Ich glaube, das ist ${artigo(f.errada)} ${f.errada}.`),
        pt: por(`${PT[f.errada]}!`, `É ${PT[f.errada]}!`, `Acho que é ${PT[f.errada]}.`), ok: false,
        reply: [diz('kind', {
          A1: ['Nein! Schau genau!', 'Não! Olha direito!'],
          A2: ['Nein, schau noch einmal genau hin!', 'Não, olha de novo, direito!'],
          B1: ['Nein, das stimmt nicht. Schau dir die Steine noch einmal genau an!', 'Não, não é isso. Olha as pedras de novo, com atenção!'],
        })],
      },
      {
        de: por(`${artigo(f.nome)} ${f.nome}!`, `Das ist ${artigo(f.nome)} ${f.nome}!`, `Ich hab's: das ist ${artigo(f.nome)} ${f.nome}!`),
        pt: por(`${PT[f.nome]}!`, `É ${PT[f.nome]}!`, `Achei: é ${PT[f.nome]}!`), ok: true,
        producoes: [`${artigo(f.nome)} ${f.nome}!`, `Das ist ${artigo(f.nome)} ${f.nome}.`, `${f.nome}!`, `Ich sehe ${f.nome === 'Schlüssel' ? 'einen' : artigo(f.nome)} ${f.nome}.`],
        set: [`mosaik:${f.id}`], effect: 'fechar', reward: { xp: 5, stat: { leitura: 1 } }, rewardOnce: `mosaik:${f.id}:xp`,
        reply: [diz('kind', { A1: ['Ja! Richtig!', 'Isso! Certo!'], A2: ['Ja, richtig! Weiter!', 'Isso, certo! Próxima!'], B1: ['Richtig! Und jetzt das nächste Bild!', 'Certo! E agora a próxima figura!'] })],
      },
      {
        de: por('Was kauft man hier?', 'Was kauft man in diesem Laden?', 'Und was kauft man in diesem Laden?'),
        pt: por('O que se compra aqui?', 'O que se compra nesta loja?', 'E o que se compra nesta loja?'), ok: true, info: true,
        reply: [diz('kind', f.loja)],
      },
      {
        de: por(`Du bist ${DER[f.nome][0]} ${f.nome}!`, `Haha, du siehst aus wie ${artigo(f.nome)} ${f.nome}!`, `Weißt du was? Du bist heute ${artigo(f.nome)} ${f.nome}!`),
        pt: por(`Você é ${DER[f.nome][1]}!`, `Haha, você parece ${PT[f.nome]}!`, `Sabe de uma coisa? Hoje você é ${PT[f.nome]}!`), ok: true,
        producoes: [`Du bist ${artigo(f.nome)} ${f.nome}!`, `Das ist ${artigo(f.nome)} ${f.nome}, und du auch!`],
        set: [`mosaik:${f.id}`], effect: 'fechar', reward: { xp: 5, stat: { leitura: 1 } }, rewardOnce: `mosaik:${f.id}:xp`,
        reply: [diz('kind', { A1: ['Haha! Nein, ich bin Jonas! Aber richtig!', 'Haha! Não, eu sou o Jonas! Mas acertou!'], A2: ['Haha, nein! Ich bin Jonas. Aber du hast es gefunden!', 'Haha, não! Eu sou o Jonas. Mas você achou!'], B1: ['Haha, sehr witzig! Ich bin immer noch Jonas. Aber du hast das Bild gefunden!', 'Haha, muito engraçado! Continuo sendo o Jonas. Mas você achou a figura!'] })],
      },
    ],
  })

  const jonas_mosaik2: DialogNode = {
    curriculo: ['de.can.falar-de-arte-e-imagens', 'de.can.deduzir-sentido-e-explicar', 'de.can.falar-de-tempo-e-planos', 'de.gram.dativo-com-mit-e-lugar'],
    lines: [
      diz('kind', {
        A1: ['Drei Bilder! Du hast gewonnen!', 'Três figuras! Você ganhou!'],
        A2: ['Schlüssel, Buch und Traube! Du hast gewonnen!', 'Chave, livro e uva! Você ganhou!'],
        B1: ['Schlüssel, Buch und Traube: du hast gewonnen, und ich habe nichts verraten!', 'Chave, livro e uva: você ganhou, e eu não contei nada!'],
      }),
      diz('kind', {
        A1: ['Die Steine kommen aus dem Rhein. Echt!', 'As pedras vêm do Reno. É verdade!'],
        A2: ['Weißt du was? Die Steine kommen aus dem Rhein!', 'Sabe de uma coisa? As pedras vêm do Reno!'],
        B1: ['Und weißt du, woher die Steine kommen? Aus dem Rhein, das hat mir mein Lehrer erzählt!', 'E sabe de onde vêm as pedras? Do Reno, meu professor me contou!'],
      }),
    ],
    choices: [
      {
        de: 'Aus dem Bächle?', pt: 'Do Bächle?', ok: false,
        reply: [diz('kind', {
          A1: ['Nein! Aus dem Rhein. Der ist groß!', 'Não! Do Reno. Ele é grande!'],
          A2: ['Nein, das Bächle ist zu klein! Aus dem Rhein.', 'Não, o Bächle é pequeno demais! Do Reno.'],
          B1: ['Nein, im Bächle gibt es nicht so viele Steine! Aus dem Rhein, der ist viel größer.', 'Não, no Bächle não tem tanta pedra! Do Reno, que é muito maior.'],
        })],
      },
      {
        de: por('Aus dem Rhein? Toll!', 'Aus dem Rhein? Das ist toll!', 'Aus dem Rhein? Das wusste ich nicht!'),
        pt: por('Do Reno? Que legal!', 'Do Reno? Que legal!', 'Do Reno? Eu não sabia!'), ok: true,
        producoes: ['Aus dem Rhein!', 'Die Steine kommen aus dem Rhein.', 'Das wusste ich nicht.', 'Toll!'],
        effect: 'fechar', reward: { xp: 10, friend: 'Jonas', item: 'kiesel-rhein', provenance: kiesel }, rewardOnce: 'mosaik:kiesel',
        reply: [diz('kind', {
          A1: ['Hier, ein Stein aus dem Rhein! Für dich.', 'Toma, uma pedra do Reno! Para você.'],
          A2: ['Hier, ein Stein aus dem Rhein, für dein Wanderbuch!', 'Toma, uma pedra do Reno, para o seu Wanderbuch!'],
          B1: ['Hier, den Stein aus dem Rhein schenke ich dir. Der kommt in dein Wanderbuch!', 'Toma, essa pedra do Reno é presente. Vai para o seu Wanderbuch!'],
        })],
      },
      {
        de: 'Wer macht die Bilder?', pt: 'Quem faz as figuras?', ok: true, info: true,
        reply: [diz('kind', {
          A1: ['Leute mit viel Zeit! Stein für Stein.', 'Gente com muito tempo! Pedra por pedra.'],
          A2: ['Leute aus der Stadt. Sie legen Stein für Stein in den Boden.', 'Gente da cidade. Eles põem pedra por pedra no chão.'],
          B1: ['Handwerker, die legen jeden Stein einzeln in den Boden. Das dauert Tage!', 'Artesãos, que põem cada pedra no chão, uma por uma. Isso leva dias!'],
        })],
      },
      {
        de: por('Morgen spielen wir wieder!', 'Morgen spielen wir wieder, ja?', 'Das war toll. Morgen spielen wir wieder, ja?'),
        pt: por('Amanhã a gente brinca de novo!', 'Amanhã a gente brinca de novo, tá?', 'Foi muito legal. Amanhã a gente brinca de novo, tá?'), ok: true,
        producoes: ['Morgen spielen wir wieder.', 'Noch einmal morgen!', 'Spielen wir morgen wieder?', 'Das war toll!'],
        effect: 'fechar', reward: { xp: 10, friend: 'Jonas', item: 'kiesel-rhein', provenance: kiesel }, rewardOnce: 'mosaik:kiesel',
        reply: [diz('kind', {
          A1: ['Hier, ein Stein aus dem Rhein! Für dich.', 'Toma, uma pedra do Reno! Para você.'],
          A2: ['Hier, ein Stein aus dem Rhein, für dein Wanderbuch!', 'Toma, uma pedra do Reno, para o seu Wanderbuch!'],
          B1: ['Hier, den Stein aus dem Rhein schenke ich dir. Der kommt in dein Wanderbuch!', 'Toma, essa pedra do Reno é presente. Vai para o seu Wanderbuch!'],
        })],
      },
    ],
  }

  return {
    jonas_mosaik, jonas_mosaik2,
    ...Object.fromEntries(FIGURAS.map(f => [`mosaik_${f.id}`, noChao(f)])),
  }
}

export const MOSAIK: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
/** Um ponto de exploração por figura, sobre o mosaico do mapa (freiburg-mapa.ts › mosaicos); só abre durante a brincadeira. */
export const SPOTS_MOSAIK: ExploreSpotDef[] = FIGURAS.map(f => ({
  id: `mosaik-${f.id}`, at: f.at, label: 'Mosaik', kind: 'placa', speaker: 'mosaik',
  entries: [{ node: `mosaik_${f.id}`, if: ['mosaik:suche', `!mosaik:${f.id}`] }],
}))

/** Os dois passeios do Jonas no caderno de viagem (lista sem ordem nos mosaicos). */
export const FIOS_JONAS: Fio[] = [
  {
    id: 'kroko', titulo: 'O crocodilo do Jonas', abre: 'kroko:wette',
    etapas: [
      { feito: 'kroko:gesehen', objetivo: 'Veja se há mesmo um crocodilo no canal', onde: 'canal da Fischerau, depois do Martinstor' },
      { feito: 'kroko:c2', objetivo: 'Conte ao Jonas o que você viu', onde: 'Fischbrunnen, a leste da praça' },
    ],
  },
  {
    id: 'mosaik', titulo: 'Ich sehe was', abre: 'mosaik:suche', paralelo: true,
    etapas: [
      { feito: 'mosaik:schluessel', objetivo: 'Ache o mosaico da chave', onde: 'atrás do Münster, lado leste' },
      { feito: 'mosaik:buch', objetivo: 'Ache o mosaico do livro', onde: 'atrás do Münster' },
      { feito: 'mosaik:traube', objetivo: 'Ache o mosaico da uva', onde: 'lado sul da praça, rumo ao leste' },
    ],
  },
]
