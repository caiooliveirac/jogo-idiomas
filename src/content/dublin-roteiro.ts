// 8º fio do caderno em Dublin (#820): Um roteiro a pé por Dublin (`dublin-roteiro`).
// Conecta 4 moradores externos sem fio próprio: Siobhán (Ha'penny Bridge) → Aisling (Grafton Street) e
// Rónán (St Stephen's Green) em qualquer ordem → Colin (Liffey Quays / Bachelors Walk).
// Cobre itens antes descobertos ou "só ouve" de `src/content/curriculo/en.ts`:
//   - Module 4 (A1): `en.can.rotina`, `en.can.orientar-parque`
//   - Module 6 (A2): `en.can.musica-evento`, `en.can.convite-estudo`, `en.lex.fiddle`
//   - Module 9 (B1): `en.can.transporte`, `en.can.planejar-viagem`, `en.gram.conditionals-b1`, `en.lex.timetable`
//   - Module 10 (B1): `en.can.pedir-recomendacao`, `en.can.mediar-mal-entendido`, `en.gram.relative-clauses`
// Fatos reais de Dublin usados: Ha'penny Bridge (1816), Dublin Castle e Christ Church ao sul da ponte,
// música de rua na Grafton Street, St Stephen's Green (lago e patos) e o DART saindo de Connolly Station
// em direção à costa (Howth). Inglês irlandês cotidiano natural, sem caricatura. Só dados puros.
import type { Dialog, DialogNode, Level } from '../core/types.ts'
import { nivel } from './dublin-arco-mala.ts'

/** Flags do 8º fio (memória da cidade: prefixo `roteiro:`). */
export const ROTEIRO = {
  siobhan: 'roteiro:siobhan',
  aisling: 'roteiro:aisling',
  ronan: 'roteiro:ronan',
  colin: 'roteiro:colin',
} as const

function cenas(n: Level): Dialog {
  const { diz, por } = nivel(n)

  // ── 1) Siobhán · Ha’penny Bridge (abre depois de `siobhan:ponte`, sem `antes: true`) ──
  const siobhan_roteiro: DialogNode = {
    curriculo: ['en.can.pedir-recomendacao', 'en.gram.relative-clauses', 'en.can.rotina'],
    lines: [
      diz('siobhan', {
        A1: ['I walk to the bridge every morning.', 'Eu caminho até a ponte toda manhã.'],
        A2: ['I walk to the bridge every morning, and Dublin is always worth seeing.', 'Eu caminho até a ponte toda manhã, e Dublin sempre vale a pena ver.'],
        B1: ['I walk to the bridge which opened in 1816 every morning, and Dublin is always worth seeing on foot.', 'Eu caminho toda manhã até a ponte que abriu em 1816, e Dublin sempre vale a pena ver a pé.'],
      }),
      diz('siobhan', {
        A1: ['Ask Aisling or Rónán first. Any order!', 'Pergunte à Aisling ou ao Rónán primeiro. Qualquer ordem!'],
        A2: ['Aisling is the person who knows Grafton Street; Rónán knows the park.', 'A Aisling é a pessoa que conhece a Grafton Street; o Rónán conhece o parque.'],
        B1: ['Ask Aisling on Grafton Street and Rónán in St Stephen’s Green, in any order; each knows the place where locals go.', 'Pergunte à Aisling na Grafton Street e ao Rónán no St Stephen’s Green, em qualquer ordem; cada um sabe o lugar onde os moradores vão.'],
      }),
    ],
    choices: [
      {
        de: por('Only the bridge?', 'Should I stay on the bridge all day?', 'Should I stay on the bridge all day instead of walking?'),
        pt: por('Só a ponte?', 'Devo ficar na ponte o dia todo?', 'Devo ficar na ponte o dia todo em vez de caminhar?'),
        ok: false,
        reply: [diz('siobhan', {
          A1: ['No! Ask: where should I go today?', 'Não! Pergunte: para onde devo ir hoje?'],
          A2: ['No! Ask me: what do you suggest, or would you recommend a walk?', 'Não! Me pergunte: o que você sugere, ou você recomendaria um passeio?'],
          B1: ['Not at all! Try asking: what do you suggest, or any tips for a walk?', 'De jeito nenhum! Tente perguntar: o que você sugere, ou alguma dica para um passeio?'],
        })],
      },
      {
        de: por('What else is worth seeing?', 'Is Dublin Castle worth seeing on this walk?', 'Are Dublin Castle and Christ Church worth seeing on this route?'),
        pt: por('O que mais vale ver?', 'O Dublin Castle vale a pena ver nesse passeio?', 'O Dublin Castle e a Christ Church valem a pena ver nessa rota?'),
        ok: true,
        info: true,
        producoes: ['Is Christ Church worth seeing?', 'Where is Dublin Castle?'],
        reply: [diz('siobhan', {
          A1: ['Yes! Dublin Castle and Christ Church are close.', 'Sim! O Dublin Castle e a Christ Church ficam perto.'],
          A2: ['Yes, Dublin Castle and Christ Church are close, south of the bridge.', 'Sim, o Dublin Castle e a Christ Church ficam perto, ao sul da ponte.'],
          B1: ['Yes, Dublin Castle and Christ Church are just south of the bridge, and both are true sights worth seeing.', 'Sim, o Dublin Castle e a Christ Church ficam logo ao sul da ponte, e ambos são marcos reais que valem a pena ver.'],
        })],
      },
      {
        de: por(
          'Where should I go? What do you suggest?',
          'What do you suggest? I walk every day; would you recommend the park?',
          'Would you recommend someone who knows music and the place where locals relax?',
        ),
        pt: por(
          'Para onde devo ir? O que você sugere?',
          'O que você sugere? Eu caminho todo dia; você recomendaria o parque?',
          'Você recomendaria alguém que conheça música e o lugar onde os moradores descansam?',
        ),
        ok: true,
        producoes: por(
          ['Any tips for Dublin?', 'What do you suggest for today?', 'I walk to the park every day.', 'Is she someone who knows Dublin?'],
          ['Any tips for Dublin?', 'Would you recommend Grafton Street?', 'Is Aisling the person who sings there?'],
          ['Any tips for the walk?', 'Where should I start the route?', 'I usually walk every morning; any tips for Dublin?'],
        ),
        set: [ROTEIRO.siobhan],
        reward: { xp: 10 },
        rewardOnce: 'roteiro:siobhan:xp',
        consequences: { npcId: 'siobhan', affinityDelta: 1, rememberTag: 'roteiro' },
        reply: [diz('siobhan', {
          A1: ['Grand! Talk to Aisling and Rónán, then Colin.', 'Ótimo! Fale com a Aisling e o Rónán, depois com o Colin.'],
          A2: ['Grand! Talk to Aisling and Rónán in any order, then meet Colin.', 'Ótimo! Fale com a Aisling e o Rónán em qualquer ordem, depois encontre o Colin.'],
          B1: ['Grand! Talk to Aisling on Grafton Street and Rónán in the Green, in any order, then plan with Colin.', 'Ótimo! Fale com a Aisling na Grafton Street e com o Rónán no Green, em qualquer ordem, depois planeje com o Colin.'],
        })],
        effect: 'fechar',
      },
    ],
  }

  // ── 2) Aisling · Grafton Street (paralelo ao Rónán; ecoa `sessao:tocou`) ──
  const aisling_roteiro: DialogNode = {
    curriculo: ['en.can.musica-evento', 'en.gram.conditionals-b1', 'en.lex.fiddle', 'en.can.convite-estudo'],
    lines: [
      diz('aisling', {
        A1: ['A walk? Grafton Street has live music!', 'Um roteiro? A Grafton Street tem música ao vivo!'],
        A2: ['Siobhán sent you? Grafton Street has live music, and Declan plays the fiddle.', 'A Siobhán mandou você? A Grafton Street tem música ao vivo, e o Declan toca violino.'],
        B1: ['Siobhán sent you for the walk? Grafton Street has live music all afternoon, and a trad session starts at eight.', 'A Siobhán mandou você para o roteiro? A Grafton Street tem música ao vivo à tarde toda, e uma sessão tradicional começa às oito.'],
      }),
      diz('aisling', {
        A1: ['If it rains, hear the fiddle tonight.', 'Se chover, ouça o violino hoje à noite.'],
        A2: ['If it rains, go inside: a trad session starts at eight, with great atmosphere.', 'Se chover, entre num lugar coberto: uma sessão tradicional começa às oito, com ótimo clima.'],
        B1: ['If it rains, go into the Arcade or a pub with a fiddle and a folk song; would you like to try?', 'Se chover, entre na Arcade ou num pub com violino e canção folk; você gostaria de experimentar?'],
      }),
      diz('aisling', {
        A1: ['You heard our tune at the Lantern!', 'Você ouviu nossa música no Lantern!'],
        A2: ['You already heard our favourite tune at the Liffey Lantern, didn’t you?', 'Você já ouviu nossa música favorita no Liffey Lantern, não ouviu?'],
        B1: ['You already know the great atmosphere at the Liffey Lantern from our session; Declan still plays that tune.', 'Você já conhece o ótimo clima do Liffey Lantern da nossa sessão; o Declan ainda toca aquela música.'],
      }, 'sessao:tocou'),
    ],
    choices: [
      {
        de: por('If it rains, go home?', 'If it rains, is there no live music in Dublin?', 'So if it rains, there is no live music anywhere in Dublin?'),
        pt: por('Se chover, vou para casa?', 'Se chover, não tem música ao vivo em Dublin?', 'Então, se chover, não tem música ao vivo em lugar nenhum de Dublin?'),
        ok: false,
        reply: [diz('aisling', {
          A1: ['No! If it rains, find live music inside.', 'Não! Se chover, ache música ao vivo lá dentro.'],
          A2: ['No! If it rains, pubs have live music and a folk song inside.', 'Não! Se chover, os pubs têm música ao vivo e canção folk lá dentro.'],
          B1: ['Never in Dublin! If it rains, go into a pub where someone plays the fiddle; the session goes on.', 'Nunca em Dublin! Se chover, entre num pub onde alguém toca violino; a sessão continua.'],
        })],
      },
      {
        de: por('Who plays the fiddle here?', 'Do people play a folk song on Grafton Street?', 'What kind of live music do street singers play on Grafton Street?'),
        pt: por('Quem toca violino aqui?', 'As pessoas tocam canção folk na Grafton Street?', 'Que tipo de música ao vivo os cantores de rua tocam na Grafton Street?'),
        ok: true,
        info: true,
        producoes: ['Who sings on Grafton Street?', 'Is there a folk song here?'],
        reply: [diz('aisling', {
          A1: ['Singers, guitar and fiddle! Every afternoon, free.', 'Cantores, violão e violino! Toda tarde, de graça.'],
          A2: ['Singers, guitar and fiddle players every afternoon; it has a great atmosphere.', 'Cantores, violão e violinistas toda tarde; tem um clima ótimo.'],
          B1: ['Everything from a quiet folk song to fiddle tunes; Grafton Street has been full of street singers for years.', 'De tudo, de canção folk calma a melodias de violino; a Grafton Street vive cheia de cantores de rua há anos.'],
        })],
      },
      {
        de: por(
          'Sounds great! If it rains, fiddle music!',
          'Sounds great! If it rains, I’d love to hear live music and the fiddle.',
          'Sounds great! If it rains, I’d love to catch a trad session where someone plays the fiddle.',
        ),
        pt: por(
          'Parece ótimo! Se chover, música de violino!',
          'Parece ótimo! Se chover, eu adoraria ouvir música ao vivo e violino.',
          'Parece ótimo! Se chover, eu adoraria pegar uma sessão tradicional onde alguém toca violino.',
        ),
        ok: true,
        producoes: por(
          ['I love live music tonight.', 'If it rains, a trad session!', 'Would you like to play a tune?'],
          ['I love a folk song and the fiddle.', 'If you take that street, it starts at eight.', 'I would love to hear a favourite tune.'],
          ['If it rains, I would rather hear a folk song.', 'A trad session has a great atmosphere.', 'Would you like to share your favourite tune?'],
        ),
        set: [ROTEIRO.aisling],
        reward: { xp: 10 },
        rewardOnce: 'roteiro:aisling:xp',
        consequences: { npcId: 'aisling', affinityDelta: 1, rememberTag: 'roteiro-musica' },
        reply: [diz('aisling', {
          A1: ['Grand! Enjoy the tune tonight.', 'Ótimo! Aproveite a música hoje à noite.'],
          A2: ['Grand! Put Grafton Street on your route, and enjoy the tune.', 'Ótimo! Coloque a Grafton Street no seu roteiro e aproveite a música.'],
          B1: ['Grand! Keep Grafton Street on your route; tell Colin I picked live music for you.', 'Ótimo! Mantenha a Grafton Street no seu roteiro; diga ao Colin que eu escolhi música ao vivo para você.'],
        })],
        effect: 'fechar',
      },
    ],
  }

  // ── 3) Rónán · St Stephen’s Green (paralelo à Aisling; ecoa `green:coleira-achada`) ──
  const ronan_roteiro: DialogNode = {
    curriculo: ['en.can.orientar-parque', 'en.can.mediar-mal-entendido'],
    lines: [
      diz('ronan', {
        A1: ['Walk around the park, by the pond!', 'Caminhe pelo parque, junto ao lago!'],
        A2: ['A Dublin walk? Walk around the park, sit on the bench by the pond.', 'Um roteiro em Dublin? Caminhe pelo parque, sente no banco junto ao lago.'],
        B1: ['Putting together a route? Walk around the park, rest on the bench by the pond, and watch people feed the ducks.', 'Montando um roteiro? Caminhe pelo parque, descanse no banco junto ao lago e veja o pessoal alimentar os patos.'],
      }),
      diz('ronan', {
        A1: ['What I meant was: meet near the gate.', 'O que eu quis dizer foi: encontre perto do portão.'],
        A2: ['What I meant was: start near the gate, then go next to the lake.', 'O que eu quis dizer foi: comece perto do portão, depois vá ao lado do lago.'],
        B1: ['Sorry, what I meant was: meet at the Green near the gate first, then walk behind the trees to the pond and lake.', 'Desculpe, o que eu quis dizer foi: encontre no Green perto do portão primeiro, depois caminhe atrás das árvores até o lago.'],
      }),
      diz('ronan', {
        A1: ['You found Biscuit’s collar behind the bench!', 'Você achou a coleira do Biscuit atrás do banco!'],
        A2: ['You already know this bench: you found Biscuit’s collar behind it!', 'Você já conhece este banco: achou a coleira do Biscuit atrás dele!'],
        B1: ['You already know the benches here well after helping Fiona find Biscuit’s collar behind the one near the lake.', 'Você já conhece bem os bancos daqui depois de ajudar a Fiona a achar a coleira do Biscuit atrás do banco perto do lago.'],
      }, 'green:coleira-achada'),
    ],
    choices: [
      {
        de: por('Meet inside the pond?', 'So we should meet inside the pond?', 'So you mean we should meet in the middle of the pond?'),
        pt: por('Encontrar dentro do lago?', 'Então devemos nos encontrar dentro do lago?', 'Então você quer dizer que devemos nos encontrar no meio do lago?'),
        ok: false,
        reply: [diz('ronan', {
          A1: ['Ha, no! Just to be sure: near the gate.', 'Ha, não! Só para ter certeza: perto do portão.'],
          A2: ['No worries at all! Just to be sure: near the gate, by the pond.', 'Sem problema nenhum! Só para ter certeza: perto do portão, junto ao lago.'],
          B1: ['No worries at all, fair enough! Just to be sure: start near the gate, then walk by the pond.', 'Sem problema nenhum, justo! Só para ter certeza: comece perto do portão, depois caminhe junto ao lago.'],
        })],
      },
      {
        de: por('Can we feed the ducks?', 'Can people feed the ducks by the pond?', 'Let me check: can visitors still feed the ducks by the pond?'),
        pt: por('Podemos alimentar os patos?', 'As pessoas podem alimentar os patos perto do lago?', 'Deixa eu conferir: os visitantes ainda podem alimentar os patos perto do lago?'),
        ok: true,
        info: true,
        producoes: ['Where are the ducks?', 'Are the ducks next to the lake?'],
        reply: [diz('ronan', {
          A1: ['No bread! Only fresh veg for ducks.', 'Sem pão! Só legumes frescos para os patos.'],
          A2: ['No bread, please; fresh veg is grand for the ducks.', 'Sem pão, por favor; legumes frescos são ótimos para os patos.'],
          B1: ['No bread, please; fresh veg or fruit is grand, and the ducks next to the lake are well looked after.', 'Sem pão, por favor; legumes frescos ou frutas são ótimos, e os patos ao lado do lago são bem cuidados.'],
        })],
      },
      {
        de: por(
          'So you mean near the gate, on the bench.',
          'Just to be sure: near the gate, then on the bench by the pond.',
          'Fair enough, just to be sure: meet at the Green near the gate, then sit on the bench by the pond.',
        ),
        pt: por(
          'Então você quer dizer perto do portão, no banco.',
          'Só para ter certeza: perto do portão, depois no banco junto ao lago.',
          'Justo, só para ter certeza: encontrar no Green perto do portão, depois sentar no banco junto ao lago.',
        ),
        ok: true,
        producoes: por(
          ['Let me check: by the pond.', 'Fair enough! Around the park.', 'No worries at all, near the gate.'],
          ['So you mean by the pond, near the gate?', 'Let me check: walk around the park.', 'No worries at all! On the bench.'],
          ['So you mean start near the gate and walk around the park?', 'Let me check: by the pond, next to the lake.', 'No worries at all; I will feed the ducks too.'],
        ),
        set: [ROTEIRO.ronan],
        reward: { xp: 10 },
        rewardOnce: 'roteiro:ronan:xp',
        consequences: { npcId: 'ronan', affinityDelta: 1, rememberTag: 'roteiro-parque' },
        reply: [diz('ronan', {
          A1: ['Grand! Tell Colin: rest by the pond.', 'Ótimo! Diga ao Colin: descansar junto ao lago.'],
          A2: ['Grand! Tell Colin to keep a quiet break on the bench.', 'Ótimo! Diga ao Colin para manter uma pausa calma no banco.'],
          B1: ['Grand! Tell Colin to keep a quiet break by the pond in your Dublin route.', 'Ótimo! Diga ao Colin para manter uma pausa calma junto ao lago no seu roteiro de Dublin.'],
        })],
        effect: 'fechar',
      },
    ],
  }

  // ── 4) Colin · Liffey Quays / Bachelors Walk (reúne Aisling + Rónán e fecha com DART) ──
  const colin_roteiro: DialogNode = {
    curriculo: ['en.can.transporte', 'en.can.planejar-viagem', 'en.lex.timetable'],
    lines: [
      diz('colin', {
        A1: ['Aisling said music, Rónán said the park!', 'A Aisling disse música, o Rónán disse o parque!'],
        A2: ['So Aisling suggested Grafton Street music, and Rónán suggested St Stephen’s Green on foot.', 'Então a Aisling sugeriu música na Grafton Street, e o Rónán sugeriu o St Stephen’s Green a pé.'],
        B1: ['So Aisling picked live music on Grafton Street, and Rónán picked a break in St Stephen’s Green on foot or by bike.', 'Então a Aisling escolheu música ao vivo na Grafton Street, e o Rónán escolheu uma pausa no St Stephen’s Green a pé ou de bicicleta.'],
      }),
      diz('colin', {
        A1: ['Cross the bridge on foot. Check the timetable!', 'Atravesse a ponte a pé. Confira o quadro de horários!'],
        A2: ['Cross the bridge on foot or by bike, then take the DART: a direct train!', 'Atravesse a ponte a pé ou de bicicleta, depois pegue o DART: um trem direto!'],
        B1: ['Do the centre on foot or by bike, then check the timetable at Connolly: the DART runs a direct train along the coast.', 'Faça o centro a pé ou de bicicleta, depois confira o quadro de horários em Connolly: o DART tem um trem direto pela costa.'],
      }),
      diz('colin', {
        A1: ['Your next train from Connolly is free!', 'Seu próximo trem saindo de Connolly é grátis!'],
        A2: ['Remember, after helping my gran, your next train from Connolly is free!', 'Lembre-se, depois de ajudar minha avó, seu próximo trem em Connolly é grátis!'],
        B1: ['Remember, after helping my gran, your next trip by train from Connolly is still on me.', 'Lembre-se, depois de ajudar minha avó, sua próxima viagem de trem saindo de Connolly ainda é por minha conta.'],
      }, 'merrion:viagem-gratis'),
      diz('colin', {
        A1: ['Visit Trinity too! You have Maeve’s pass.', 'Visite o Trinity também! Você tem o passe da Maeve.'],
        A2: ['Trinity is worth visiting too, since you have Maeve’s pass.', 'O Trinity vale a visita também, já que você tem o passe da Maeve.'],
        B1: ['Trinity is well worth visiting on the same walk, especially with Maeve’s pass in your pocket.', 'O Trinity vale muito a visita no mesmo passeio, ainda mais com o passe da Maeve no bolso.'],
      }, 'trinity:passe'),
    ],
    choices: [
      {
        de: por('Go by plane from the bridge?', 'Should I go by bus to the bridge, not on foot?', 'Should I book a flight instead of taking the DART by train?'),
        pt: por('Ir de avião a partir da ponte?', 'Devo ir de ônibus para a ponte, não a pé?', 'Devo reservar um voo em vez de pegar o DART de trem?'),
        ok: false,
        reply: [diz('colin', {
          A1: ['Ha, no! On foot, by bike, or the DART.', 'Ha, não! A pé, de bicicleta ou de DART.'],
          A2: ['Ha, no! Walk on foot, ride by bike, or change at Connolly.', 'Ha, não! Caminhe a pé, vá de bicicleta ou faça baldeação em Connolly.'],
          B1: ['Ha, no need! Walk the centre on foot, go by bike, or check the timetable for the DART.', 'Ha, não precisa! Caminhe pelo centro a pé, vá de bicicleta ou confira o quadro de horários do DART.'],
        })],
      },
      {
        de: por('Where is the DART timetable?', 'Is the coast worth visiting by train on the DART?', 'Do I need to book in advance for the DART, or change at Connolly?'),
        pt: por('Onde fica o quadro de horários do DART?', 'A costa vale a visita de trem no DART?', 'Preciso reservar com antecedência para o DART, ou fazer baldeação em Connolly?'),
        ok: true,
        info: true,
        producoes: ['Where does the DART go?', 'Is Howth worth visiting by train?'],
        reply: [diz('colin', {
          A1: ['At Connolly! The DART is a direct train.', 'Em Connolly! O DART é um trem direto.'],
          A2: ['Yes, Howth is worth visiting! Check the timetable at Connolly; no booking needed.', 'Sim, Howth vale a visita! Confira o quadro de horários em Connolly; não precisa reservar.'],
          B1: ['No need to book in advance for the DART; check the departures board at Connolly, and Howth is worth visiting.', 'Não precisa reservar com antecedência para o DART; confira o painel de partidas em Connolly, e Howth vale a visita.'],
        })],
      },
      {
        de: por(
          'Grand! On foot, by bike, then the DART. Thanks!',
          'Grand! On foot and by bike, then a direct train; I’ll check the timetable.',
          'Grand! We’ll explore on foot or by bike, check the timetable, and change at Connolly for the DART.',
        ),
        pt: por(
          'Ótimo! A pé, de bicicleta, depois o DART. Obrigado(a)!',
          'Ótimo! A pé e de bicicleta, depois um trem direto; vou conferir o quadro de horários.',
          'Ótimo! Vamos explorar a pé ou de bicicleta, conferir o quadro de horários e fazer baldeação em Connolly para o DART.',
        ),
        ok: true,
        producoes: por(
          ['I go by bike or on foot.', 'I take the direct train at Connolly.', 'Let me see the timetable, thanks a million!'],
          ['By bike along the river, then by train.', 'I will change at Connolly and check the timetable.', 'Howth is worth visiting by bus or the DART.'],
          ['If we take the DART, we can see the coast.', 'In case of delay, we can go by bus or on foot.', 'We can check the timetable and take a direct train, thanks a million!'],
        ),
        set: [ROTEIRO.colin],
        reward: { xp: 20, stat: { cultura: 1 } },
        rewardOnce: 'roteiro:colin:xp',
        consequences: { npcId: 'colin', affinityDelta: 2, rememberTag: 'roteiro-fechado', log: 'Roteiro de Dublin fechado com Siobhán, Aisling, Rónán e Colin.' },
        reply: [diz('colin', {
          A1: ['Grand! Enjoy Dublin! Thanks a million.', 'Ótimo! Aproveite Dublin! Muitíssimo obrigado.'],
          A2: ['That’s a grand Dublin route! Enjoy every stop, and thanks a million.', 'Esse é um ótimo roteiro por Dublin! Aproveite cada parada, e muitíssimo obrigado.'],
          B1: ['That’s a grand Dublin route: bridge, music, park and the DART. Enjoy it, thanks a million!', 'Esse é um ótimo roteiro por Dublin: ponte, música, parque e DART. Aproveite, muitíssimo obrigado!'],
        })],
        effect: 'fechar',
      },
    ],
  }

  return { siobhan_roteiro, aisling_roteiro, ronan_roteiro, colin_roteiro }
}

export const ROTEIRO_DUBLIN: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Capítulos do 8º fio por morador (entram no `NpcDef.capitulos` de `dublin.ts`). */
export const CAPS_ROTEIRO = {
  siobhan: [{ node: 'siobhan_roteiro', if: 'siobhan:ponte', done: ROTEIRO.siobhan }],
  aisling: [{ node: 'aisling_roteiro', if: [ROTEIRO.siobhan, `!${ROTEIRO.aisling}`], done: ROTEIRO.aisling, antes: true }],
  ronan: [{ node: 'ronan_roteiro', if: [ROTEIRO.siobhan, `!${ROTEIRO.ronan}`], done: ROTEIRO.ronan, antes: true }],
  colin: [{ node: 'colin_roteiro', if: [ROTEIRO.aisling, ROTEIRO.ronan], done: ROTEIRO.colin, antes: true }],
}

export const FIO_ROTEIRO = {
  id: 'dublin-roteiro',
  titulo: 'Um roteiro a pé por Dublin',
  etapas: [
    { feito: ROTEIRO.siobhan, objetivo: 'Montar o roteiro inicial com a Siobhán', onde: 'Ha’penny Bridge' },
    { feito: [ROTEIRO.aisling, ROTEIRO.ronan], objetivo: 'Pedir dicas à Aisling e ao Rónán (em qualquer ordem)', onde: 'Grafton Street e St Stephen’s Green' },
    { feito: ROTEIRO.colin, objetivo: 'Fechar o roteiro com o Colin (a pé, de bicicleta e DART)', onde: 'Liffey Quays' },
  ],
}
