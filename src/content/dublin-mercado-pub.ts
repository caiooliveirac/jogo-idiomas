// Atividades 2 e 3 de Dublin (missão #674/t3).
// 2) Mercado da Moore Street e jantar com orçamento: a Aoife (The Liffey Lantern) organiza um jantar comunitário e dá
//    dez euros; a Niamh vende soda bread (comércio declarativo, €3,00) e o Pádraig legumes (€4,50). Comparar preço e
//    negociar com educação deixa desconto lembrado para a próxima compra (o 1º preço é sempre o de referência).
//    O jantar acontece com a Aoife no pub OU com o Séamus no tea room de Merrion Square (exclusivo), e cada um lembra.
// 3) Sessão de folk em Temple Bar: o Declan pede o estilo (slow air ou jig) e o horário; a Aisling, em Grafton Street,
//    canta junto se você contar; na volta, ele toca o que você escolheu e dá a partitura.
// Fato real: Moore Street é o mercado de rua mais antigo de Dublin; slow air e jig são formas da música tradicional irlandesa.
import type { Dialog, DialogNode, Level } from '../core/types.ts'
import type { ComercioDef } from '../core/comercio.ts'
import { nivel } from './dublin-arco-mala.ts'
import { PRECOS_DUBLIN } from './dublin-itens.ts'

export const JANTAR = { pedido: 'jantar:pedido', pao: 'moore:pao', legumes: 'moore:legumes', aoife: 'jantar:aoife', seamus: 'jantar:seamus', feito: 'jantar:feito' } as const
export const SESSAO = { slow: 'sessao:slow-air', jig: 'sessao:jig', horario: 'sessao:horario', aisling: 'sessao:aisling', tocou: 'sessao:tocou' } as const

/** Banca da Niamh: o item vem da flag `moore:item:<id>`; o desconto lembrado sai da memória da Niamh. */
export const COMERCIO_MOORE: Record<string, ComercioDef> = {
  'moore-niamh': {
    npcId: 'niamh', efeito: 'moore-pao', doneFlag: JANTAR.pao, storyletId: 'niamh-moore',
    precosPorNivel: { A1: { 'dublin-soda-bread': PRECOS_DUBLIN['dublin-soda-bread'] }, A2: { 'dublin-soda-bread': PRECOS_DUBLIN['dublin-soda-bread'] }, B1: { 'dublin-soda-bread': PRECOS_DUBLIN['dublin-soda-bread'] } },
    itemFlagPrefix: 'moore:item:', pedidoParcial: ['moore:item:'],
    proveniencia: { paga: 'Comprado na banca da Niamh, Moore Street', cortesia: 'Presente da Niamh', nota: 'Soda bread para o jantar comunitário.' },
  },
}

function cenas(n: Level): Dialog {
  const { diz, por } = nivel(n)

  const aoife_lantern: DialogNode = {
    curriculo: ['en.can.pedir-comida', 'en.can.precos', 'en.can.combinar-encontro'],
    lines: [
      diz('aoife', {
        A1: ['Hi! Welcome to the Liffey Lantern. Tea?', 'Oi! Bem-vindo(a) ao Liffey Lantern. Chá?'],
        A2: ['Hi there! Welcome to the Liffey Lantern. A cup of tea, or the Irish stew?', 'Oi! Bem-vindo(a) ao Liffey Lantern. Uma xícara de chá, ou o ensopado irlandês?'],
        B1: ['Hi there, welcome to the Liffey Lantern! Will you have a cup of tea, or are you hungry for the Irish stew?', 'Oi, bem-vindo(a) ao Liffey Lantern! Vai um chá, ou está com fome para o ensopado irlandês?'],
      }),
      diz('aoife', {
        A1: ['On Friday we have a dinner. Help me?', 'Na sexta temos um jantar. Me ajuda?'],
        A2: ['On Friday we have a community dinner. Can you get bread and veg at the market?', 'Na sexta temos um jantar comunitário. Pode comprar pão e legumes no mercado?'],
        B1: ['On Friday there’s a community dinner here. Could you get soda bread and stew veg at Moore Street market for me?', 'Na sexta tem um jantar comunitário aqui. Você poderia comprar soda bread e legumes no mercado da Moore Street?'],
      }),
      diz('aoife', {
        A1: ['Here is ten euro.', 'Aqui estão dez euros.'],
        A2: ['Here’s ten euro. That’s the budget.', 'Aqui estão dez euros. Esse é o orçamento.'],
        B1: ['Here’s ten euro; that’s the whole budget, so compare the prices.', 'Aqui estão dez euros; é o orçamento todo, então compare os preços.'],
      }),
    ],
    choices: [
      { de: por('A cup of tea, please. How much?', 'I’d like a cup of tea, please. How much is it?', 'I’d like a cup of tea first, please. How much is it?'), pt: por('Um chá, por favor. Quanto é?', 'Queria uma xícara de chá, por favor. Quanto é?', 'Queria um chá primeiro, por favor. Quanto é?'),
        ok: true, info: true, cost: PRECOS_DUBLIN['dublin-tea'], producoes: ['A cup of tea, please.', 'How much is it?'],
        reward: { item: 'dublin-tea', provenance: { city: 'dublin', npc: 'Aoife', story: 'Chá no balcão do The Liffey Lantern', note: '€2,50' } },
        reply: [diz('aoife', { A1: ['Two fifty. Here you go!', 'Dois e cinquenta. Aqui está!'], A2: ['That’s two euro fifty. Here you go!', 'São dois euros e cinquenta. Aqui está!'], B1: ['That’s two euro fifty. Here you go, nice and hot!', 'São dois euros e cinquenta. Aqui está, bem quentinho!'] })] },
      { de: por('The Irish stew, please.', 'Can I have the Irish stew, please?', 'Could I have a bowl of the Irish stew, please?'), pt: por('O ensopado irlandês, por favor.', 'Pode ser o ensopado irlandês, por favor?', 'Pode me trazer um prato do ensopado irlandês, por favor?'),
        ok: true, info: true, cost: PRECOS_DUBLIN['dublin-irish-stew'], producoes: ['Can I have the Irish stew?'],
        reward: { item: 'dublin-irish-stew', provenance: { city: 'dublin', npc: 'Aoife', story: 'Ensopado irlandês do The Liffey Lantern', note: '€8,50' } },
        reply: [diz('aoife', { A1: ['Eight fifty. Enjoy!', 'Oito e cinquenta. Bom apetite!'], A2: ['That’s eight euro fifty. Enjoy!', 'São oito euros e cinquenta. Bom apetite!'], B1: ['Eight euro fifty, and it’s my gran’s recipe. Enjoy!', 'Oito euros e cinquenta, e é a receita da minha avó. Bom apetite!'] })] },
      { de: por('The market? No, the dinner is today.', 'Is the dinner today?', 'Wait, is the dinner tonight?'), pt: por('O mercado? Não, o jantar é hoje.', 'O jantar é hoje?', 'Espera, o jantar é hoje à noite?'), ok: false,
        reply: [diz('aoife', { A1: ['No, on Friday! Go to the market first.', 'Não, na sexta! Vá ao mercado primeiro.'], A2: ['No, on Friday! First the market, then the dinner.', 'Não, na sexta! Primeiro o mercado, depois o jantar.'], B1: ['No, on Friday! Market first, then dinner; you’ve plenty of time.', 'Não, na sexta! Primeiro o mercado, depois o jantar; você tem tempo de sobra.'] })] },
      { de: por('Yes! Bread and veg, ten euro.', 'Grand! I’ll go to Moore Street market.', 'Grand, I’m going to Moore Street market and I’ll stay in the budget.'), pt: por('Sim! Pão e legumes, dez euros.', 'Ótimo! Vou ao mercado da Moore Street.', 'Ótimo, vou ao mercado da Moore Street e fico no orçamento.'),
        ok: true, producoes: ['I’ll go to the market.', 'Bread and veg, ten euro.'], set: [JANTAR.pedido],
        reward: { money: 1000 }, rewardOnce: 'jantar:orcamento',
        consequences: { npcId: 'aoife', affinityDelta: 1, rememberTag: 'jantar' },
        reply: [diz('aoife', { A1: ['Grand! Moore Street is north of the river.', 'Ótimo! A Moore Street fica ao norte do rio.'], A2: ['Grand! Cross the bridge; Moore Street market is north of the river.', 'Ótimo! Atravesse a ponte; o mercado da Moore Street fica ao norte do rio.'], B1: ['Grand! Cross the Ha’penny Bridge; Moore Street market is north of the river, near the GPO.', 'Ótimo! Atravesse a Ha’penny Bridge; o mercado fica ao norte do rio, perto do GPO.'] })],
        effect: 'fechar' },
    ],
  }

  const niamh_moore: DialogNode = {
    curriculo: ['en.can.comprar', 'en.can.precos', 'en.gram.comparativo'],
    lines: [
      diz('niamh', {
        A1: ['Soda bread! Fresh soda bread! Three euro!', 'Soda bread! Soda bread fresquinho! Três euros!'],
        A2: ['Soda bread, fresh this morning! Three euro a loaf, love.', 'Soda bread, fresquinho de hoje! Três euros o pão, querido(a).'],
        B1: ['Soda bread, baked this morning! Three euro a loaf, love, cheaper than the shops on Henry Street.', 'Soda bread, assado hoje de manhã! Três euros o pão, querido(a), mais barato que as lojas da Henry Street.'],
      }),
      diz('niamh', {
        A1: ['Pádraig has the veg. Next to me.', 'O Pádraig tem os legumes. Do meu lado.'],
        A2: ['Pádraig has the veg, at the stall next to me.', 'O Pádraig tem os legumes, na banca do meu lado.'],
        B1: ['For the veg, go to Pádraig at the stall next to me, but don’t let him charge you too much!', 'Para os legumes, vá ao Pádraig, na banca do meu lado, mas não deixe ele cobrar demais!'],
      }),
    ],
    choices: [
      { de: por('Ten loaves, please!', 'Ten loaves, please!', 'I’ll take ten loaves for the dinner!'), pt: por('Dez pães, por favor!', 'Dez pães, por favor!', 'Vou levar dez pães para o jantar!'), ok: false,
        reply: [diz('niamh', { A1: ['Ten? That’s thirty euro! One loaf.', 'Dez? Isso dá trinta euros! Um pão.'], A2: ['Ten? That’s thirty euro, love! One loaf is enough.', 'Dez? Isso dá trinta euros, querido(a)! Um pão basta.'], B1: ['Ten? That’s thirty euro, way over a ten euro budget! One loaf is plenty.', 'Dez? Isso dá trinta euros, muito acima de um orçamento de dez! Um pão basta.'] })] },
      { de: por('One soda bread, please. How much?', 'One loaf of soda bread, please. How much is it?', 'Could I have one loaf of soda bread, please? How much is it?'), pt: por('Um soda bread, por favor. Quanto é?', 'Um pão soda bread, por favor. Quanto é?', 'Pode me dar um soda bread, por favor? Quanto é?'),
        ok: true, producoes: ['One soda bread, please.', 'How much is it?', 'Can I have a loaf of soda bread?'],
        set: ['moore:item:dublin-soda-bread'], effect: 'moore-pao',
        reply: [diz('niamh', { A1: ['Three euro. Thanks, love!', 'Três euros. Obrigada, querido(a)!'], A2: ['Three euro. Thanks, love! Come back next week.', 'Três euros. Obrigada! Volte semana que vem.'], B1: ['Three euro, thanks, love! Come back next week and I’ll do you a better price.', 'Três euros, obrigada! Volte semana que vem que eu faço um preço melhor.'] })] },
    ],
  }

  /** Volta à banca: freguês que volta e cumprimenta ganha desconto lembrado (a 1ª venda foi a preço cheio). */
  const niamh_fregues: DialogNode = {
    curriculo: ['en.can.negociar', 'en.can.agradecer'],
    lines: [diz('niamh', {
      A1: ['You came back! Grand!', 'Você voltou! Que bom!'],
      A2: ['You came back! Grand. Was the soda bread good?', 'Você voltou! Que bom. O soda bread estava bom?'],
      B1: ['Ah, you came back! Grand. Was the soda bread good at the dinner?', 'Ah, você voltou! Que bom. O soda bread estava bom no jantar?'],
    })],
    choices: [
      { de: por('Cheaper, please!', 'Give me a cheaper price!', 'Give me a cheaper price, now!'), pt: por('Mais barato, por favor!', 'Me dá um preço mais barato!', 'Me dá um preço mais barato, já!'), ok: false,
        reply: [diz('niamh', { A1: ['Ah, ask nicely, love!', 'Ah, pede com jeito, querido(a)!'], A2: ['Ah now, ask nicely, love!', 'Ah, pede com jeito, querido(a)!'], B1: ['Ah now, a bit of manners goes a long way, love!', 'Ah, um pouco de educação ajuda muito, querido(a)!'] })] },
      { de: por('Yes, very good! Thank you!', 'It was lovely, thanks! Is there a price for regulars?', 'It was lovely, thanks! Do you do a discount for regulars?'), pt: por('Sim, muito bom! Obrigado(a)!', 'Estava ótimo, obrigado(a)! Tem preço de freguês?', 'Estava ótimo, obrigado(a)! Você faz desconto para freguês?'),
        ok: true, producoes: ['It was lovely, thanks!', 'Is there a discount for regulars?'],
        consequences: { npcId: 'niamh', affinityDelta: 1, rememberTag: 'fregues', priceDelta: -50, completeStorylet: 'niamh-fregues', log: 'A Niamh lembra: freguês paga €2,50 no soda bread.' },
        reply: [diz('niamh', { A1: ['For you, two fifty now!', 'Para você, dois e cinquenta agora!'], A2: ['For you, two fifty from now on!', 'Para você, dois e cinquenta daqui pra frente!'], B1: ['For you, two fifty from now on: regulars get the good price.', 'Para você, dois e cinquenta daqui pra frente: freguês tem o preço bom.'] })],
        effect: 'fechar' },
    ],
  }

  const padraig_moore: DialogNode = {
    curriculo: ['en.can.comprar', 'en.can.negociar', 'en.can.precos'],
    lines: [
      diz('padraig', {
        A1: ['Veg for a stew! Four fifty!', 'Legumes para ensopado! Quatro e cinquenta!'],
        A2: ['Potatoes, carrots, onions: veg for a stew! Four fifty a bag!', 'Batata, cenoura, cebola: legumes para ensopado! Quatro e cinquenta o saco!'],
        B1: ['Potatoes, carrots and onions, everything for a stew! Four fifty a bag, best price on Moore Street!', 'Batata, cenoura e cebola, tudo para ensopado! Quatro e cinquenta o saco, melhor preço da Moore Street!'],
      }),
    ],
    choices: [
      { de: por('Two bags and the big one!', 'Two bags and the big box, please!', 'Give me two bags and the big box of carrots!'), pt: por('Dois sacos e o grande!', 'Dois sacos e a caixa grande, por favor!', 'Me dá dois sacos e a caixa grande de cenoura!'), ok: false,
        reply: [diz('padraig', { A1: ['That’s too much! One bag?', 'Isso é demais! Um saco?'], A2: ['That’s over fifteen euro! One bag is enough for a stew.', 'Isso passa de quinze euros! Um saco basta para um ensopado.'], B1: ['That’s over fifteen euro, more than your budget! One bag feeds ten people.', 'Isso passa de quinze euros, acima do orçamento! Um saco alimenta dez pessoas.'] })] },
      { de: por('One bag, please. Thanks!', 'One bag, please. Is that your best price?', 'One bag, please. Is four fifty your best price?'), pt: por('Um saco, por favor. Obrigado(a)!', 'Um saco, por favor. É o seu melhor preço?', 'Um saco, por favor. Quatro e cinquenta é o seu melhor preço?'),
        ok: true, producoes: ['One bag, please.', 'Is that your best price?', 'How much is a bag?'],
        cost: PRECOS_DUBLIN['dublin-stew-veg'], set: [JANTAR.legumes],
        reward: { item: 'dublin-stew-veg', xp: 10, provenance: { city: 'dublin', npc: 'Pádraig', story: 'Legumes para ensopado da banca do Pádraig, Moore Street', note: '€4,50 na 1ª compra' } },
        consequences: { npcId: 'padraig', affinityDelta: 1, rememberTag: 'pechinchou', priceDelta: -50, completeStorylet: 'padraig-moore', log: 'O Pádraig lembra: na próxima, €4,00.' },
        reply: [diz('padraig', { A1: ['Four fifty today. Next time, four!', 'Quatro e cinquenta hoje. Na próxima, quatro!'], A2: ['Four fifty today, but next time it’s four euro for you.', 'Quatro e cinquenta hoje, mas na próxima são quatro euros para você.'], B1: ['Four fifty today, fair is fair, but next time it’s four euro for you.', 'Quatro e cinquenta hoje, o justo é justo, mas na próxima são quatro euros para você.'] })],
        effect: 'fechar' },
    ],
  }

  const jantarFala = (who: 'aoife' | 'seamus') => diz(who, who === 'aoife' ? {
    A1: ['Bread and veg! Grand! Dinner is ready.', 'Pão e legumes! Ótimo! O jantar está pronto.'],
    A2: ['You have the bread and the veg! Grand, the dinner is ready at eight.', 'Você trouxe o pão e os legumes! Ótimo, o jantar fica pronto às oito.'],
    B1: ['You got the bread and the veg, and inside the budget! Grand, the dinner is ready at eight.', 'Você trouxe o pão e os legumes, dentro do orçamento! Ótimo, o jantar fica pronto às oito.'],
  } : {
    A1: ['Bread and veg? Dinner here, with tea!', 'Pão e legumes? Jantar aqui, com chá!'],
    A2: ['Bread and veg? Grand, we’ll have the dinner here, with tea and books.', 'Pão e legumes? Ótimo, fazemos o jantar aqui, com chá e livros.'],
    B1: ['Bread and veg from Moore Street? Grand, we’ll have a quiet dinner here, with tea and old books.', 'Pão e legumes da Moore Street? Ótimo, fazemos um jantar tranquilo aqui, com chá e livros velhos.'],
  })

  const jantarChoice = (who: 'aoife' | 'seamus', nome: string) => ({
    de: por('Here is the bread and the veg!', 'Here’s the bread and the veg for the dinner!', 'Here’s the bread and the veg for the dinner, all inside the budget!'),
    pt: por('Aqui estão o pão e os legumes!', 'Aqui estão o pão e os legumes para o jantar!', 'Aqui estão o pão e os legumes para o jantar, tudo no orçamento!'),
    ok: true, producoes: ['Here’s the bread and the veg.', 'Here is the bread.'], entrega: 'dublin-stew-veg', if: 'tem:dublin-stew-veg',
    set: [who === 'aoife' ? JANTAR.aoife : JANTAR.seamus, JANTAR.feito],
    reward: { item: 'dublin-stew-home', xp: 20, friend: nome, stat: { cultura: 1 }, provenance: { city: 'dublin', npc: nome, story: who === 'aoife' ? 'Jantar comunitário no The Liffey Lantern' : 'Jantar no tea room do Séamus em Merrion Square', note: 'Feito com o que você comprou na Moore Street' } },
    rewardOnce: 'jantar:recompensa',
    consequences: { npcId: who, affinityDelta: 2, rememberTag: 'jantou-aqui', completeStorylet: `${who}-jantar` },
    reply: [diz(who, { A1: ['Thanks a million! Sit down!', 'Muitíssimo obrigado(a)! Sente-se!'], A2: ['Thanks a million! Sit down, the stew is hot.', 'Muitíssimo obrigado(a)! Sente-se, o ensopado está quente.'], B1: ['Thanks a million! Sit down and have some stew while it’s hot.', 'Muitíssimo obrigado(a)! Sente-se e coma o ensopado enquanto está quente.'] })],
    effect: 'fechar' as const,
  })
  const semLegumes = (who: 'aoife' | 'seamus') => ({
    de: por('No veg yet. Sorry!', 'I don’t have the veg yet, sorry.', 'I don’t have the veg yet, sorry; I’ll go back to the market.'), pt: por('Ainda sem legumes. Desculpe!', 'Ainda não tenho os legumes, desculpe.', 'Ainda não tenho os legumes, desculpe; vou voltar ao mercado.'),
    ok: true, info: true, producoes: ['I don’t have the veg yet.'], if: '!tem:dublin-stew-veg',
    reply: [diz(who, { A1: ['No problem! The market is open.', 'Sem problema! O mercado está aberto.'], A2: ['No problem! Moore Street market is open until six.', 'Sem problema! O mercado da Moore Street abre até as seis.'], B1: ['No bother! Moore Street market is open until six; Pádraig has the veg.', 'Sem problema! O mercado da Moore Street abre até as seis; o Pádraig tem os legumes.'] })],
  })

  const aoife_jantar: DialogNode = { curriculo: ['en.can.combinar-encontro', 'en.can.agradecer'], lines: [jantarFala('aoife')], choices: [jantarChoice('aoife', 'Aoife'), semLegumes('aoife')] }
  const seamus_jantar: DialogNode = { curriculo: ['en.can.combinar-encontro', 'en.can.agradecer'], lines: [jantarFala('seamus')], choices: [jantarChoice('seamus', 'Séamus'), semLegumes('seamus')] }

  // ── sessão de folk ──
  const declan_sessao: DialogNode = {
    curriculo: ['en.can.gostos', 'en.can.combinar-encontro', 'en.can.horarios'],
    lines: [
      diz('declan', {
        A1: ['Hi! I play music. Do you like folk?', 'Oi! Eu toco música. Você gosta de folk?'],
        A2: ['Hi! I’m Declan, I play in a session tonight. Do you like folk music?', 'Oi! Sou o Declan, toco numa sessão hoje à noite. Você gosta de música folk?'],
        B1: ['Hi, I’m Declan! I’m playing a session tonight at the Liffey Lantern. Do you like trad music?', 'Oi, sou o Declan! Toco numa sessão hoje à noite no Liffey Lantern. Você gosta de música tradicional?'],
      }),
      diz('declan', {
        A1: ['A slow air or a jig?', 'Um slow air ou um jig?'],
        A2: ['Which tune do you prefer: a slow air or a lively jig?', 'Que música você prefere: um slow air ou um jig animado?'],
        B1: ['Help me choose the first tune: a slow air, sad and beautiful, or a lively jig for dancing?', 'Me ajude a escolher a primeira música: um slow air, triste e bonito, ou um jig animado para dançar?'],
      }),
    ],
    choices: [
      { de: por('At eight? No, at ten in the morning!', 'Is the session in the morning?', 'Is the session this morning?'), pt: por('Às oito? Não, às dez da manhã!', 'A sessão é de manhã?', 'A sessão é hoje de manhã?'), ok: false,
        reply: [diz('declan', { A1: ['No, tonight! At eight.', 'Não, hoje à noite! Às oito.'], A2: ['No, the session is tonight, at eight.', 'Não, a sessão é hoje à noite, às oito.'], B1: ['Ha, no: trad sessions are at night! Tonight, at eight.', 'Ha, não: sessão de música tradicional é à noite! Hoje, às oito.'] })] },
      { de: por('I like a slow air. See you at eight!', 'I prefer a slow air. See you tonight at eight!', 'I’d love a slow air. See you tonight at eight!'), pt: por('Gosto de slow air. Até as oito!', 'Prefiro um slow air. Até hoje às oito!', 'Adoraria um slow air. Até hoje às oito!'),
        ok: true, producoes: ['I like a slow air.', 'See you at eight!'], set: [SESSAO.slow, SESSAO.horario],
        consequences: { npcId: 'declan', affinityDelta: 1, rememberTag: 'slow-air' },
        reply: [diz('declan', { A1: ['Lovely! Tonight, at the Liffey Lantern.', 'Que lindo! Hoje à noite, no Liffey Lantern.'], A2: ['Lovely choice! Tonight at eight, at the Liffey Lantern.', 'Bela escolha! Hoje às oito, no Liffey Lantern.'], B1: ['Lovely choice! Tonight at eight at the Liffey Lantern; Aisling might sing with me.', 'Bela escolha! Hoje às oito no Liffey Lantern; a Aisling talvez cante comigo.'] })],
        effect: 'fechar' },
      { de: por('I like a jig. See you at eight!', 'I prefer a lively jig. See you tonight at eight!', 'A lively jig, please! See you tonight at eight!'), pt: por('Gosto de jig. Até as oito!', 'Prefiro um jig animado. Até hoje às oito!', 'Um jig animado, por favor! Até hoje às oito!'),
        ok: true, producoes: ['I like a jig.', 'See you at eight!'], set: [SESSAO.jig, SESSAO.horario],
        consequences: { npcId: 'declan', affinityDelta: 1, rememberTag: 'jig' },
        reply: [diz('declan', { A1: ['Great! Tonight, at the Liffey Lantern.', 'Ótimo! Hoje à noite, no Liffey Lantern.'], A2: ['Great choice! Tonight at eight, at the Liffey Lantern.', 'Ótima escolha! Hoje às oito, no Liffey Lantern.'], B1: ['Great choice! Tonight at eight at the Liffey Lantern; bring your dancing shoes.', 'Ótima escolha! Hoje às oito no Liffey Lantern; traga os sapatos de dança.'] })],
        effect: 'fechar' },
    ],
  }

  const aisling_grafton: DialogNode = {
    curriculo: ['en.can.cumprimentar', 'en.can.gostos', 'en.can.recado'],
    lines: [
      diz('aisling', {
        A1: ['Hi! I sing on Grafton Street.', 'Oi! Eu canto na Grafton Street.'],
        A2: ['Hi! I sing and draw on Grafton Street every day.', 'Oi! Eu canto e desenho na Grafton Street todo dia.'],
        B1: ['Hi! I sing on Grafton Street in the afternoon and draw portraits when it rains.', 'Oi! Eu canto na Grafton Street à tarde e desenho retratos quando chove.'],
      }),
      diz('aisling', { A1: ['You know Declan? The session is tonight!', 'Você conhece o Declan? A sessão é hoje à noite!'], A2: ['You talked to Declan? Is the session tonight?', 'Você falou com o Declan? A sessão é hoje à noite?'], B1: ['You talked to Declan? So the session is tonight, is it?', 'Você falou com o Declan? Então a sessão é hoje à noite, é?'] }, SESSAO.horario),
      diz('aisling', { A1: ['Do you like music?', 'Você gosta de música?'], A2: ['Do you like music? Declan plays tunes in Temple Bar.', 'Você gosta de música? O Declan toca em Temple Bar.'], B1: ['Do you like music? My friend Declan plays tunes in Temple Bar most nights.', 'Você gosta de música? Meu amigo Declan toca em Temple Bar quase toda noite.'] }, `!${SESSAO.horario}`),
    ],
    choices: [
      { de: por('Do you sell the street?', 'Is Grafton Street yours?', 'So you own Grafton Street, then?'), pt: por('Você vende a rua?', 'A Grafton Street é sua?', 'Então a Grafton Street é sua?'), ok: false,
        reply: [diz('aisling', { A1: ['Ha! No. I sing here.', 'Ha! Não. Eu canto aqui.'], A2: ['Ha! No, I only sing here.', 'Ha! Não, eu só canto aqui.'], B1: ['Ha! I wish. I only sing here for a few coins.', 'Ha! Quem dera. Só canto aqui por umas moedas.'] })] },
      { de: por('Yes! Sing with Declan tonight!', 'Yes, tonight at eight! Can you sing with Declan?', 'Yes, tonight at eight! Could you sing a tune with Declan?'), pt: por('Sim! Cante com o Declan hoje!', 'Sim, hoje às oito! Você pode cantar com o Declan?', 'Sim, hoje às oito! Você poderia cantar uma música com o Declan?'),
        ok: true, producoes: ['Can you sing with Declan?', 'The session is tonight.'], if: SESSAO.horario, set: [SESSAO.aisling],
        consequences: { npcId: 'aisling', affinityDelta: 1, rememberTag: 'sessao' },
        reply: [diz('aisling', { A1: ['Grand! I’ll be there.', 'Ótimo! Eu vou estar lá.'], A2: ['Grand, I’ll be there at eight!', 'Ótimo, vou estar lá às oito!'], B1: ['Grand, tell him I’ll be there at eight with my voice warmed up!', 'Ótimo, diga a ele que estarei lá às oito com a voz aquecida!'] })],
        effect: 'fechar' },
      { de: por('I like music! Bye!', 'I love music! See you around!', 'I love music! See you around Grafton Street!'), pt: por('Gosto de música! Tchau!', 'Adoro música! Até mais!', 'Adoro música! Até mais pela Grafton Street!'),
        ok: true, producoes: ['I like music!', 'See you around!'], if: `!${SESSAO.horario}`,
        reply: [diz('aisling', { A1: ['Go to Temple Bar! Declan plays tunes.', 'Vá a Temple Bar! O Declan toca músicas.'], A2: ['Go and find Declan in Temple Bar!', 'Vá procurar o Declan em Temple Bar!'], B1: ['Go and find Declan in Temple Bar, he’s always looking for a tune.', 'Vá procurar o Declan em Temple Bar, ele sempre quer uma música.'] })],
        effect: 'fechar' },
    ],
  }

  const declan_apresentacao: DialogNode = {
    curriculo: ['en.can.gostos', 'en.can.agradecer', 'en.gram.going-to'],
    lines: [
      diz('declan', { A1: ['You came! Your slow air!', 'Você veio! O seu slow air!'], A2: ['You came! I’m going to play your slow air.', 'Você veio! Vou tocar o seu slow air.'], B1: ['You came! As promised, I’m going to start with your slow air.', 'Você veio! Como prometido, vou começar com o seu slow air.'] }, SESSAO.slow),
      diz('declan', { A1: ['You came! Your jig!', 'Você veio! O seu jig!'], A2: ['You came! I’m going to play your jig.', 'Você veio! Vou tocar o seu jig.'], B1: ['You came! As promised, I’m going to start with your lively jig.', 'Você veio! Como prometido, vou começar com o seu jig animado.'] }, SESSAO.jig),
      diz('aisling', { A1: ['And I sing too!', 'E eu canto também!'], A2: ['And I’m going to sing too!', 'E eu vou cantar também!'], B1: ['And I’m going to sing the second verse, thanks to you!', 'E eu vou cantar o segundo verso, graças a você!'] }, SESSAO.aisling),
    ],
    choices: [
      { de: por('Is it a jig or a slow air? I forgot.', 'Sorry, which tune did I choose?', 'Sorry, which tune did I choose again?'), pt: por('É jig ou slow air? Esqueci.', 'Desculpe, que música eu escolhi?', 'Desculpe, que música eu escolhi mesmo?'), ok: true, info: true,
        reply: [diz('declan', { A1: ['Your tune! Listen.', 'A sua música! Escuta.'], A2: ['The tune you chose this afternoon! Listen.', 'A música que você escolheu à tarde! Escuta.'], B1: ['The tune you picked this afternoon, of course! Just listen.', 'A música que você escolheu à tarde, claro! Só escuta.'] })] },
      { de: por('Lovely! Thank you, Declan!', 'That was lovely! Thanks a million, Declan!', 'That was lovely, thanks a million! I’m going to remember this tune.'), pt: por('Que lindo! Obrigado(a), Declan!', 'Foi lindo! Muitíssimo obrigado(a), Declan!', 'Foi lindo, muitíssimo obrigado(a)! Vou lembrar dessa música.'),
        ok: true, producoes: ['That was lovely!', 'Thanks a million!'], set: [SESSAO.tocou],
        reward: { item: 'dublin-trad-tune-sheet', xp: 15, friend: 'Declan', stat: { cultura: 2 }, provenance: { city: 'dublin', npc: 'Declan', story: 'Sessão de folk no The Liffey Lantern', note: 'A música que você escolheu (slow air ou jig)' } },
        rewardOnce: 'sessao:partitura',
        consequences: { npcId: 'declan', affinityDelta: 2, rememberTag: 'ouviu-sessao', completeStorylet: 'declan-sessao' },
        reply: [diz('declan', { A1: ['Here, the tune for you.', 'Tome, a música para você.'], A2: ['Here, I wrote the tune for you.', 'Tome, escrevi a música para você.'], B1: ['Here, I wrote the tune down for you, so you can hum it in Freiburg.', 'Tome, escrevi a música para você cantarolar em Freiburg.'] })],
        effect: 'fechar' },
    ],
  }

  return { aoife_lantern, aoife_jantar, niamh_moore, niamh_fregues, padraig_moore, seamus_jantar, declan_sessao, declan_apresentacao, aisling_grafton }
}

export const MERCADO_PUB: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

export const CAPS_MERCADO_PUB = {
  aoife: [{ node: 'aoife_jantar', if: [JANTAR.pedido, JANTAR.pao, JANTAR.legumes, 'tem:dublin-stew-veg', `!${JANTAR.seamus}`], done: JANTAR.aoife }],
  seamus: [{ node: 'seamus_jantar', if: [JANTAR.pedido, JANTAR.pao, JANTAR.legumes, 'tem:dublin-stew-veg', `!${JANTAR.aoife}`], done: 'jantar:seamus-visto' }],
  padraig: [{ node: 'padraig_moore', if: [JANTAR.legumes], done: 'moore:padraig-volta', outroDia: true }],
  niamh: [{ node: 'niamh_fregues', if: [JANTAR.pao], done: 'moore:fregues', outroDia: true }],
  declan: [{ node: 'declan_apresentacao', if: [SESSAO.horario], done: SESSAO.tocou }],
  aisling: [{ node: 'aisling_grafton', if: [SESSAO.horario, `!${SESSAO.aisling}`], done: 'sessao:aisling-visto' }],
}

export const FIO_JANTAR = {
  id: 'dublin-jantar', titulo: 'Jantar comunitário com dez euros',
  etapas: [
    { feito: JANTAR.pedido, objetivo: 'Aceitar o pedido da Aoife (dez euros)', onde: 'The Liffey Lantern, Temple Bar' },
    { feito: [JANTAR.pao, JANTAR.legumes], objetivo: 'Comprar soda bread (Niamh) e legumes (Pádraig)', onde: 'Moore Street Market' },
    { feito: JANTAR.feito, objetivo: 'Levar ao jantar: Aoife no pub ou Séamus em Merrion Square', onde: 'Temple Bar ou Merrion Square' },
  ],
}

export const FIO_SESSAO = {
  id: 'dublin-sessao', titulo: 'A sessão de folk do Declan',
  etapas: [
    { feito: SESSAO.horario, objetivo: 'Escolher o estilo (slow air ou jig) e o horário', onde: 'Temple Bar' },
    { feito: SESSAO.tocou, objetivo: 'Voltar à sessão no horário combinado', onde: 'The Liffey Lantern' },
  ],
}
