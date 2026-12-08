// Atividades 4 a 7 de Dublin (missão #674/t3) + a Siobhán da Ha'penny Bridge.
// 4) Medalhão na George's Street Arcade (Orla): procedência cruzando os arquivos da Maeve (Trinity) ou a memória do
//    Séamus (Merrion Square); separar fato (oficina de Dublin, década de 1890) de boato de turista (Michael Collins).
// 5) St Stephen's Green (Fiona em ronda + Rónán perto do lago): achar a coleira do Biscuit com preposições de lugar.
// 6) Trinity College (Maeve): ler o aviso da palestra e separar fato de ficção sobre o Book of Kells.
// 7) Merrion Square (Séamus + Colin): achar a porta georgiana certa (nº 18, azul) e entregar o recado; o Colin, da
//    Irish Rail, abre a viagem grátis por Connolly.
// Fatos reais usados: Book of Kells ≈ ano 800, feito por monges, exposto na Old Library do Trinity; Ha'penny Bridge
// de 1816, o pedágio era meio penny; St Stephen's Green tem lago com patos; Merrion Square tem casas georgianas de portas
// coloridas. Medalhão, Biscuit, nº 18 e os moradores são ficção do jogo.
import type { Dialog, DialogNode, ExploreSpotDef, Level } from '../core/types.ts'
import { nivel } from './dublin-arco-mala.ts'
import { PRECOS_DUBLIN } from './dublin-itens.ts'

export const ARCADE = { medalhao: 'orla:medalhao', fato: 'orla:fato', procedencia: 'orla:procedencia' } as const
export const GREEN = { coleira: 'green:coleira-perdida', pista: 'green:pista-lago', achou: 'green:coleira-achada' } as const
export const TRINITY = { aviso: 'trinity:aviso', passe: 'trinity:passe' } as const
export const MERRION = { recado: 'merrion:recado', entregue: 'merrion:entregue', viagem: 'merrion:viagem-gratis' } as const

function cenas(n: Level): Dialog {
  const { diz, por } = nivel(n)

  // ── 4) antiquário ──
  const orla_arcade: DialogNode = {
    curriculo: ['en.can.descrever-objetos', 'en.can.fato-boato', 'en.can.precos'],
    lines: [
      diz('orla', { A1: ['Hello! Look, an old locket.', 'Olá! Olha, um medalhão antigo.'], A2: ['Hello! Have a look at this old locket. It’s silver.', 'Olá! Dá uma olhada neste medalhão antigo. É de prata.'], B1: ['Hello! Have a look at this old silver locket; it came in a box from Merrion Square.', 'Olá! Dá uma olhada neste medalhão antigo de prata; veio numa caixa de Merrion Square.'] }),
      diz('orla', { A1: ['A tourist said: Michael Collins! Is it true?', 'Um turista disse: Michael Collins! É verdade?'], A2: ['A tourist said it was Michael Collins’s locket. Is it true?', 'Um turista disse que era o medalhão do Michael Collins. É verdade?'], B1: ['A tourist swore it was Michael Collins’s locket. Is it true, or just a good story?', 'Um turista jurou que era o medalhão do Michael Collins. É verdade, ou só uma boa história?'] }),
    ],
    choices: [
      { de: por('Yes, it’s true!', 'Yes, it’s true, the tourist said so!', 'It must be true, the tourist said so!'), pt: por('Sim, é verdade!', 'Sim, é verdade, o turista disse!', 'Deve ser verdade, o turista disse!'), ok: false,
        reply: [diz('orla', { A1: ['Hmm, a tourist is not a fact!', 'Hmm, turista não é fato!'], A2: ['Hmm, a tourist’s story is not a fact. Ask Maeve or Séamus.', 'Hmm, história de turista não é fato. Pergunte à Maeve ou ao Séamus.'], B1: ['Hmm, a tourist’s story isn’t a fact. Maeve at Trinity or Séamus in Merrion Square could check.', 'Hmm, história de turista não é fato. A Maeve no Trinity ou o Séamus em Merrion Square podem conferir.'] })] },
      { de: por('How much is the old map?', 'How much is the old map of Dublin?', 'And how much is that old map of Dublin?'), pt: por('Quanto é o mapa antigo?', 'Quanto é o mapa antigo de Dublin?', 'E quanto é aquele mapa antigo de Dublin?'),
        ok: true, info: true, cost: PRECOS_DUBLIN['dublin-vintage-map'], producoes: ['How much is the map?'],
        reward: { item: 'dublin-vintage-map', provenance: { city: 'dublin', npc: 'Orla', story: 'Mapa antigo do antiquário da Orla', note: 'Merrion Square e as quays' } },
        reply: [diz('orla', { A1: ['Five euro. Here you go!', 'Cinco euros. Aqui está!'], A2: ['Five euro. It’s old, but it’s true!', 'Cinco euros. É antigo, mas é fiel!'], B1: ['Five euro; it’s old, but the streets are true.', 'Cinco euros; é antigo, mas as ruas são fiéis.'] })] },
      { de: por('I don’t know. I can ask.', 'I don’t know. I can ask Maeve or Séamus.', 'I’m not sure. I’m going to ask Maeve or Séamus.'), pt: por('Não sei. Posso perguntar.', 'Não sei. Posso perguntar à Maeve ou ao Séamus.', 'Não tenho certeza. Vou perguntar à Maeve ou ao Séamus.'),
        ok: true, producoes: ['I don’t know.', 'I can ask.', 'Is it true?'], set: [ARCADE.medalhao],
        consequences: { npcId: 'orla', affinityDelta: 1, rememberTag: 'investiga-medalhao' },
        reply: [diz('orla', { A1: ['Grand! Come back with a fact.', 'Ótimo! Volte com um fato.'], A2: ['Grand! Come back with a fact, not a story.', 'Ótimo! Volte com um fato, não com história.'], B1: ['Grand! Come back with a fact, not a story, and I’ll make it worth your while.', 'Ótimo! Volte com um fato, não com história, e vai valer a pena.'] })],
        effect: 'fechar' },
    ],
  }

  const fatoMedalhao = (who: 'maeve' | 'seamus') => ({
    de: por('So it’s from the 1890s. Collins is a rumour!', 'So it’s from the 1890s, not Collins. Thanks!', 'So it was made in the 1890s; the Collins story is a rumour. Thanks!'),
    pt: por('Então é da década de 1890. Collins é boato!', 'Então é de 1890 e poucos, não do Collins. Obrigado(a)!', 'Então foi feito na década de 1890; a história do Collins é boato. Obrigado(a)!'),
    ok: true, producoes: ['It’s from the 1890s.', 'It’s a rumour.', 'Is it true?'], set: [ARCADE.fato],
    consequences: { npcId: who, affinityDelta: 1, rememberTag: 'medalhao', clues: ['medalhao-1890'] }, effect: 'fechar' as const,
  })
  const boato = (who: 'maeve' | 'seamus') => ({
    de: por('So it was Collins!', 'So it was Collins’s locket!', 'So it really was Collins’s locket!'), pt: por('Então era do Collins!', 'Então era o medalhão do Collins!', 'Então era mesmo o medalhão do Collins!'), ok: false,
    reply: [diz(who, { A1: ['No! A rumour. In 1890, Collins was a baby.', 'Não! Boato. Em 1890, o Collins era um bebê.'], A2: ['No! Collins was born in 1890. It’s a rumour.', 'Não! O Collins nasceu em 1890. É boato.'], B1: ['No: Collins was only born in 1890, so it’s a rumour, not a fact.', 'Não: o Collins só nasceu em 1890, então é boato, não fato.'] })],
  })

  const maeve_medalhao: DialogNode = {
    curriculo: ['en.can.fato-boato', 'en.gram.passado-simples'],
    lines: [
      diz('maeve', { A1: ['A locket? Let me look. It says Dublin, 1894.', 'Um medalhão? Deixa eu ver. Diz Dublin, 1894.'], A2: ['A locket? The archive says: made in Dublin, 1894.', 'Um medalhão? O arquivo diz: feito em Dublin, 1894.'], B1: ['A locket? The mark matches our archive: it was made by a Dublin silversmith in 1894.', 'Um medalhão? A marca bate com o nosso arquivo: foi feito por um ourives de Dublin em 1894.'] }),
      diz('maeve', { A1: ['Your Trinity pass helps! Old books, true facts.', 'O seu passe do Trinity ajuda! Livros velhos, fatos.'], A2: ['With your Trinity pass, I can show you the old books.', 'Com o seu passe do Trinity, posso mostrar os livros velhos.'], B1: ['With your Trinity pass, I can even show you the old books with the mark.', 'Com o seu passe do Trinity, posso até mostrar os livros velhos com a marca.'] }, 'tem:dublin-trinity-pass'),
    ],
    choices: [boato('maeve'), fatoMedalhao('maeve')],
  }
  const seamus_medalhao: DialogNode = {
    curriculo: ['en.can.fato-boato', 'en.gram.passado-simples'],
    lines: [
      diz('seamus', { A1: ['That locket? It was Mrs Byrne’s. Number 18.', 'Esse medalhão? Era da Sra. Byrne. Número 18.'], A2: ['That locket? It was Mrs Byrne’s, from number 18. Her father made it in 1894.', 'Esse medalhão? Era da Sra. Byrne, do número 18. O pai dela fez em 1894.'], B1: ['That locket? It was old Mrs Byrne’s, from number 18; her father made it in his shop in 1894.', 'Esse medalhão? Era da velha Sra. Byrne, do número 18; o pai dela fez na oficina em 1894.'] }),
    ],
    choices: [boato('seamus'), fatoMedalhao('seamus')],
  }

  const orla_procedencia: DialogNode = {
    curriculo: ['en.can.fato-boato', 'en.can.negociar', 'en.gram.comparativo'],
    lines: [diz('orla', { A1: ['So? Is it true? Collins?', 'E então? É verdade? Collins?'], A2: ['So? Is the Collins story true?', 'E então? A história do Collins é verdade?'], B1: ['So, what did you find? Is the Collins story true?', 'E então, o que você descobriu? A história do Collins é verdade?'] })],
    choices: [
      { de: por('Yes, Collins!', 'Yes, it was Collins’s!', 'Yes, it was Collins’s, I’m sure.'), pt: por('Sim, Collins!', 'Sim, era do Collins!', 'Sim, era do Collins, tenho certeza.'), ok: false,
        reply: [diz('orla', { A1: ['Hmm, is that a fact? Ask again.', 'Hmm, isso é fato? Pergunte de novo.'], A2: ['Hmm, is that a fact or a story? Think again.', 'Hmm, isso é fato ou história? Pense de novo.'], B1: ['Hmm, is that a fact or a story? What did the archive or Séamus say?', 'Hmm, isso é fato ou história? O que o arquivo ou o Séamus disseram?'] })] },
      { de: por('No. It’s from 1894. Collins is a rumour.', 'No, it’s older: Dublin, 1894. Collins is a rumour.', 'No: it was made in Dublin in 1894, so the Collins story is a rumour.'),
        pt: por('Não. É de 1894. Collins é boato.', 'Não, é mais antigo: Dublin, 1894. Collins é boato.', 'Não: foi feito em Dublin em 1894, então a história do Collins é boato.'),
        ok: true, producoes: ['It’s from 1894.', 'It’s a rumour.', 'Collins is a rumour.'], set: [ARCADE.procedencia],
        reward: { item: 'dublin-arcade-locket-note', xp: 20, stat: { leitura: 1 }, provenance: { city: 'dublin', npc: 'Orla', story: 'Procedência do medalhão da George’s Street Arcade', note: 'Fato: Dublin, 1894. Boato: Michael Collins.' } },
        rewardOnce: 'orla:nota',
        consequences: { npcId: 'orla', affinityDelta: 2, rememberTag: 'procedencia', priceDelta: -100, completeStorylet: 'orla-medalhao', log: 'A Orla lembra: desconto de €1 no antiquário.' },
        reply: [diz('orla', { A1: ['A fact! Thanks. One euro off, always.', 'Um fato! Obrigada. Um euro a menos, sempre.'], A2: ['A real fact! Thanks a million. One euro off for you, always.', 'Um fato de verdade! Muitíssimo obrigada. Um euro a menos para você, sempre.'], B1: ['A real fact, not a story! Thanks a million: one euro off anything here, from now on.', 'Um fato de verdade, não história! Muitíssimo obrigada: um euro a menos em tudo aqui, daqui pra frente.'] })],
        effect: 'fechar' },
    ],
  }

  // ── 6) Trinity ──
  const maeve_trinity: DialogNode = {
    curriculo: ['en.can.ler-avisos', 'en.can.horarios'],
    lines: [
      diz('maeve', { A1: ['Hi! I’m Maeve. Look at the door!', 'Oi! Sou a Maeve. Olhe a porta!'], A2: ['Hi, I’m Maeve! I study history here. Read the notice with me.', 'Oi, sou a Maeve! Estudo história aqui. Leia o aviso comigo.'], B1: ['Hi, I’m Maeve! I study history here at Trinity. Can you read the notice with me?', 'Oi, sou a Maeve! Estudo história aqui no Trinity. Você lê o aviso comigo?'] }),
      { ...diz('maeve', { A1: ['TALK: Book of Kells. Thursday, 4 pm. Free.', 'PALESTRA: Book of Kells. Quinta, 16h. Grátis.'], A2: ['TALK: The Book of Kells. Thursday, 4 pm, Old Library. Free for students.', 'PALESTRA: O Book of Kells. Quinta, 16h, Old Library. Grátis para estudantes.'], B1: ['PUBLIC TALK: The Book of Kells. Thursday, 4 pm, Old Library. Free with a visitor pass.', 'PALESTRA ABERTA: O Book of Kells. Quinta, 16h, Old Library. Grátis com passe de visitante.'] }), pista: true },
      diz('maeve', { A1: ['The notice is on the door. When is it?', 'O aviso está na porta. Quando é a palestra?'], A2: ['The notice is on the door. So, when is the talk?', 'O aviso está na porta. Então, quando é a palestra?'], B1: ['The notice is on the library door. So, when and where is the talk?', 'O aviso está na porta da biblioteca. Então, quando e onde é a palestra?'] }),
    ],
    choices: [
      { de: por('Tuesday, at 2.', 'On Tuesday at 2 pm.', 'On Tuesday at 2 pm, in the Long Room.'), pt: por('Terça, às 2.', 'Na terça às 14h.', 'Na terça às 14h, na Long Room.'), ok: false,
        reply: [diz('maeve', { A1: ['No, read again: Thursday, 4 pm.', 'Não, leia de novo: quinta, 16h.'], A2: ['No, read the notice again: Thursday at 4 pm.', 'Não, leia o aviso de novo: quinta às 16h.'], B1: ['Not quite; read it again: Thursday at 4 pm, in the Old Library.', 'Não exatamente; leia de novo: quinta às 16h, na Old Library.'] })] },
      { de: por('Thursday, at 4 pm.', 'On Thursday at 4 pm, in the Old Library.', 'It’s on Thursday at 4 pm, in the Old Library.'), pt: por('Quinta, às 16h.', 'Na quinta às 16h, na Old Library.', 'É na quinta às 16h, na Old Library.'),
        ok: true, producoes: ['On Thursday at 4 pm.', 'Thursday, at four.', 'In the Old Library.'], set: [TRINITY.aviso], next: 'maeve_kells' },
    ],
  }

  const maeve_kells: DialogNode = {
    curriculo: ['en.can.fato-boato', 'en.gram.passado-simples'],
    lines: [
      diz('maeve', { A1: ['The Book of Kells is very old.', 'O Book of Kells é muito antigo.'], A2: ['The Book of Kells is very old. Monks made it around the year 800.', 'O Book of Kells é muito antigo. Monges o fizeram por volta do ano 800.'], B1: ['The Book of Kells was made by monks around the year 800, and it’s kept here in the Old Library.', 'O Book of Kells foi feito por monges por volta do ano 800 e fica guardado aqui na Old Library.'] }),
      diz('maeve', { A1: ['A tourist said: one monk, one night! True?', 'Um turista disse: um monge, uma noite! Verdade?'], A2: ['A tourist told me one monk made it in one night. Is that true?', 'Um turista me disse que um monge fez em uma noite. Isso é verdade?'], B1: ['Yesterday a tourist told me one monk made it in a single night. True, or a story?', 'Ontem um turista me disse que um monge fez tudo numa única noite. Verdade ou história?'] }),
    ],
    choices: [
      { de: por('Yes, it’s true!', 'Yes, I think it’s true!', 'Yes, that sounds true to me!'), pt: por('Sim, é verdade!', 'Sim, acho que é verdade!', 'Sim, parece verdade!'), ok: false,
        reply: [diz('maeve', { A1: ['No! Many monks, many years.', 'Não! Muitos monges, muitos anos.'], A2: ['No! Many monks worked on it for years. It’s a story.', 'Não! Muitos monges trabalharam nele por anos. É história.'], B1: ['Not at all: many monks worked on it for years. One night is just a story.', 'De jeito nenhum: muitos monges trabalharam nele por anos. Uma noite é só história.'] })] },
      { de: por('No, it’s a story. Many monks made it.', 'No, that’s a story. Many monks made it.', 'No, that’s just a story: many monks made it over many years.'), pt: por('Não, é história. Muitos monges o fizeram.', 'Não, isso é história. Muitos monges o fizeram.', 'Não, é só história: muitos monges o fizeram ao longo de muitos anos.'),
        ok: true, producoes: ['It’s a story.', 'Many monks made it.', 'Is it true?'], set: [TRINITY.passe],
        reward: { item: 'dublin-trinity-pass', xp: 15, friend: 'Maeve', stat: { leitura: 1 }, provenance: { city: 'dublin', npc: 'Maeve', story: 'Passe de visitante para a palestra do Book of Kells', note: 'Quinta, 16h, Old Library' } },
        rewardOnce: 'trinity:passe-recebido',
        consequences: { npcId: 'maeve', affinityDelta: 2, rememberTag: 'fato-kells', completeStorylet: 'maeve-trinity' },
        reply: [diz('maeve', { A1: ['Right! Here is a pass for the talk.', 'Isso! Aqui está um passe para a palestra.'], A2: ['Right! Here’s a visitor pass for the talk. See you on Thursday!', 'Isso! Aqui está um passe de visitante para a palestra. Até quinta!'], B1: ['Exactly! Here’s a visitor pass for Thursday; it opens the archive too, if you ever need it.', 'Exato! Aqui está um passe para quinta; abre o arquivo também, se precisar.'] })],
        effect: 'fechar' },
    ],
  }

  /** Eco da rota A da mala: a Maeve soube pelo Eoin. */
  const maeve_eco: DialogNode = {
    curriculo: ['en.can.contar-passado', 'en.can.agradecer'],
    lines: [diz('maeve', { A1: ['Eoin got his bag! He was so happy.', 'O Eoin pegou a mala! Ficou tão feliz.'], A2: ['Eoin told everyone in class: you found his bag!', 'O Eoin contou para toda a turma: você achou a mala dele!'], B1: ['Eoin told the whole class you found his bag and walked it over to Merrion Square!', 'O Eoin contou para a turma toda que você achou a mala e levou até Merrion Square!'] })],
    choices: [{ de: por('It was easy! Thanks, Maeve.', 'It was grand! Your clue helped.', 'It was grand; the clues from the tag helped a lot.'), pt: por('Foi fácil! Obrigado(a), Maeve.', 'Foi ótimo! A sua pista ajudou.', 'Foi ótimo; as pistas da etiqueta ajudaram muito.'),
      ok: true, producoes: ['It was easy!', 'Thanks, Maeve.'], consequences: { npcId: 'maeve', affinityDelta: 1, rememberTag: 'soube-da-mala' }, effect: 'fechar' }],
  }

  // ── 5) St Stephen's Green ──
  const fiona_green: DialogNode = {
    curriculo: ['en.can.pedir-ajuda', 'en.can.descrever-objetos', 'en.gram.passado-simples'],
    lines: [
      diz('fiona', { A1: ['Hi! My dog Biscuit lost his collar.', 'Oi! O meu cachorro Biscuit perdeu a coleira.'], A2: ['Hi! Can you help me? My dog Biscuit lost his red collar in the park.', 'Oi! Pode me ajudar? O meu cachorro Biscuit perdeu a coleira vermelha no parque.'], B1: ['Hi, sorry, could you help me? Biscuit lost his red collar somewhere in the park this morning.', 'Oi, desculpa, você poderia me ajudar? O Biscuit perdeu a coleira vermelha em algum lugar do parque hoje de manhã.'] }),
      diz('fiona', { A1: ['A red collar. Small. Can you help?', 'Uma coleira vermelha. Pequena. Pode ajudar?'], A2: ['It’s a small red collar with his name. Ask Rónán, near the lake.', 'É uma coleira vermelha pequena com o nome dele. Pergunte ao Rónán, perto do lago.'], B1: ['It’s small and red, with his name on it. Rónán, the park keeper near the lake, sees everything.', 'É pequena e vermelha, com o nome dele. O Rónán, o guarda perto do lago, vê tudo.'] }),
    ],
    choices: [
      { de: por('Is it a blue bag?', 'Is it a blue bag?', 'Did he lose a blue bag?'), pt: por('É uma mala azul?', 'É uma mala azul?', 'Ele perdeu uma mala azul?'), ok: false,
        reply: [diz('fiona', { A1: ['No, a red collar!', 'Não, uma coleira vermelha!'], A2: ['No, a collar, a small red one!', 'Não, uma coleira, pequena e vermelha!'], B1: ['No, a collar: a small red one, for a dog!', 'Não, uma coleira: pequena e vermelha, de cachorro!'] })] },
      { de: por('Yes! I can help.', 'Yes, I can help! I’ll ask Rónán.', 'Of course I can help; I’ll ask Rónán near the lake.'), pt: por('Sim! Posso ajudar.', 'Sim, posso ajudar! Vou perguntar ao Rónán.', 'Claro que posso ajudar; vou perguntar ao Rónán perto do lago.'),
        ok: true, producoes: ['I can help.', 'I’ll ask Rónán.'], set: [GREEN.coleira], consequences: { npcId: 'fiona', affinityDelta: 1, rememberTag: 'ajuda-coleira' }, effect: 'fechar' },
    ],
  }

  const ronan_green: DialogNode = {
    curriculo: ['en.can.localizar', 'en.gram.preposicoes-lugar'],
    lines: [
      diz('ronan', { A1: ['Hello! This is the lake. Look at the ducks.', 'Olá! Este é o lago. Olha os patos.'], A2: ['Hello! Welcome to St Stephen’s Green. The ducks are next to the lake today.', 'Olá! Bem-vindo(a) ao St Stephen’s Green. Os patos estão ao lado do lago hoje.'], B1: ['Hello there! Welcome to St Stephen’s Green; the ducks are all next to the lake today.', 'Olá! Bem-vindo(a) ao St Stephen’s Green; os patos estão todos ao lado do lago hoje.'] }),
      diz('ronan', { A1: ['Red collar? Behind the bench, next to the lake.', 'Uma coleira vermelha? Atrás do banco, ao lado do lago.'], A2: ['A red collar? I saw it behind the bench, next to the lake.', 'Uma coleira vermelha? Eu vi atrás do banco, ao lado do lago.'], B1: ['A red collar? I saw one behind the green bench, next to the lake, under the big tree.', 'Uma coleira vermelha? Vi uma atrás do banco verde, ao lado do lago, embaixo da árvore grande.'] }, GREEN.coleira),
      diz('ronan', { A1: ['The park is open. Enjoy!', 'O parque está aberto. Aproveite!'], A2: ['The park is open until dark. Enjoy the walk!', 'O parque fica aberto até escurecer. Aproveite o passeio!'], B1: ['The park is open until dark, so enjoy the walk around the lake.', 'O parque fica aberto até escurecer, então aproveite o passeio em volta do lago.'] }, `!${GREEN.coleira}`),
    ],
    choices: [
      { de: por('Is it in the lake?', 'Is the collar in the lake?', 'So the collar is in the lake?'), pt: por('Está no lago?', 'A coleira está no lago?', 'Então a coleira está no lago?'), ok: false,
        reply: [diz('ronan', { A1: ['No! Behind the bench. Next to the lake.', 'Não! Atrás do banco. Ao lado do lago.'], A2: ['No, not in the lake: behind the bench, next to the lake.', 'Não, no lago não: atrás do banco, ao lado do lago.'], B1: ['No, not in the lake, thank God: behind the bench, next to the lake.', 'Não, no lago não, graças a Deus: atrás do banco, ao lado do lago.'] })] },
      { de: por('Behind the bench. Thanks!', 'Behind the bench, next to the lake. Thanks!', 'Behind the bench, next to the lake. Thanks a million!'), pt: por('Atrás do banco. Obrigado(a)!', 'Atrás do banco, ao lado do lago. Obrigado(a)!', 'Atrás do banco, ao lado do lago. Muitíssimo obrigado(a)!'),
        ok: true, producoes: ['Behind the bench.', 'Next to the lake.', 'Where is the lake?'], if: GREEN.coleira, set: [GREEN.pista],
        consequences: { npcId: 'ronan', affinityDelta: 1, rememberTag: 'pista-coleira', completeStorylet: 'ronan-green' }, effect: 'fechar' },
      { de: por('I like the ducks! Bye!', 'I like the ducks next to the lake! Bye!', 'I love the ducks next to the lake! See you!'), pt: por('Gosto dos patos! Tchau!', 'Gosto dos patos ao lado do lago! Tchau!', 'Adoro os patos ao lado do lago! Até mais!'),
        ok: true, producoes: ['I like the ducks!', 'Next to the lake.'], if: `!${GREEN.coleira}`,
        consequences: { npcId: 'ronan', affinityDelta: 1, rememberTag: 'patos' }, effect: 'fechar' },
    ],
  }

  const fiona_coleira: DialogNode = {
    curriculo: ['en.can.localizar', 'en.gram.preposicoes-lugar', 'en.can.agradecer'],
    lines: [diz('fiona', { A1: ['Any news? Where is the collar?', 'Alguma novidade? Onde está a coleira?'], A2: ['Any news from Rónán? Where is the collar?', 'Alguma novidade do Rónán? Onde está a coleira?'], B1: ['Any news from Rónán? Where did he see the collar?', 'Alguma novidade do Rónán? Onde ele viu a coleira?'] })],
    choices: [
      { de: por('In the tree.', 'It’s in the tree.', 'It’s up in the big tree.'), pt: por('Na árvore.', 'Está na árvore.', 'Está lá em cima na árvore grande.'), ok: false,
        reply: [diz('fiona', { A1: ['In the tree? No, Biscuit is a dog!', 'Na árvore? Não, o Biscuit é cachorro!'], A2: ['In the tree? Biscuit is a dog, not a bird!', 'Na árvore? O Biscuit é cachorro, não passarinho!'], B1: ['Up in the tree? Biscuit is a dog, not a bird! Where exactly?', 'Lá em cima na árvore? O Biscuit é cachorro, não passarinho! Onde exatamente?'] })] },
      { de: por('Behind the bench, next to the lake.', 'It’s behind the bench, next to the lake.', 'It’s behind the bench, next to the lake, under the big tree.'), pt: por('Atrás do banco, ao lado do lago.', 'Está atrás do banco, ao lado do lago.', 'Está atrás do banco, ao lado do lago, embaixo da árvore grande.'),
        ok: true, producoes: ['Behind the bench.', 'Next to the lake.', 'It’s behind the bench.'], set: [GREEN.achou],
        reward: { item: 'dublin-green-sketch', xp: 15, friend: 'Fiona', provenance: { city: 'dublin', npc: 'Fiona', story: 'Coleira do Biscuit achada atrás do banco, ao lado do lago', note: 'St Stephen’s Green' } },
        rewardOnce: 'green:desenho',
        consequences: { npcId: 'fiona', affinityDelta: 2, rememberTag: 'achou-coleira', completeStorylet: 'fiona-green' },
        reply: [diz('fiona', { A1: ['Yes! Here it is! Thank you!', 'Isso! Aqui está! Obrigada!'], A2: ['Yes, here it is! Thanks a million. Here, a sketch of the lake for you.', 'Isso, aqui está! Muitíssimo obrigada. Tome, um desenho do lago para você.'], B1: ['There it is! Thanks a million; here, I drew the lake and the bench for you.', 'Aí está! Muitíssimo obrigada; tome, desenhei o lago e o banco para você.'] })],
        effect: 'fechar' },
    ],
  }

  // ── 7) Merrion Square ──
  const seamus_livraria: DialogNode = {
    curriculo: ['en.can.comprar', 'en.can.recado', 'en.can.descrever-objetos'],
    lines: [
      diz('seamus', { A1: ['Hello! Books, tea, postcards.', 'Olá! Livros, chá, cartões-postais.'], A2: ['Hello, welcome! Books, tea and postcards. Have a look.', 'Olá, bem-vindo(a)! Livros, chá e cartões-postais. Dê uma olhada.'], B1: ['Hello, and welcome to the shop! Books, tea and postcards; take your time.', 'Olá, bem-vindo(a) à loja! Livros, chá e cartões-postais; sem pressa.'] }),
      diz('seamus', { A1: ['Can you take a note? Number 18, blue door.', 'Pode levar um bilhete? Número 18, porta azul.'], A2: ['Can you take a note to Mrs Byrne? Number 18, the blue door.', 'Pode levar um bilhete para a Sra. Byrne? Número 18, a porta azul.'], B1: ['Could you take a note to Mrs Byrne for me? Number 18: the blue door, between the red door and the yellow door.', 'Você poderia levar um bilhete para a Sra. Byrne? Número 18: a porta azul, entre a porta vermelha e a amarela.'] }),
    ],
    choices: [
      { de: por('A postcard, please.', 'A postcard, please. How much is it?', 'I’d like a postcard, please. How much is it?'), pt: por('Um cartão-postal, por favor.', 'Um cartão-postal, por favor. Quanto é?', 'Queria um cartão-postal, por favor. Quanto é?'),
        ok: true, info: true, cost: PRECOS_DUBLIN['dublin-postcard'], producoes: ['A postcard, please.'],
        reward: { item: 'dublin-postcard', provenance: { city: 'dublin', npc: 'Séamus', story: 'Cartão-postal da Ha’penny Bridge do Merrion Bookshop', note: '€2,00' } },
        reply: [diz('seamus', { A1: ['Two euro. Thank you!', 'Dois euros. Obrigado!'], A2: ['Two euro, thank you. Write it in English!', 'Dois euros, obrigado. Escreva em inglês!'], B1: ['Two euro, thank you; write it in English and I’ll check it for you.', 'Dois euros, obrigado; escreva em inglês que eu confiro para você.'] })] },
      { de: por('And the pocket guide?', 'How much is the pocket guide?', 'And how much is the pocket guide?'), pt: por('E o guia de bolso?', 'Quanto é o guia de bolso?', 'E quanto é o guia de bolso?'),
        ok: true, info: true, cost: PRECOS_DUBLIN['dublin-pocket-guide'], producoes: ['How much is the guide?'],
        reward: { item: 'dublin-pocket-guide', provenance: { city: 'dublin', npc: 'Séamus', story: 'Guia de bolso do Merrion Bookshop', note: '€4,00' } },
        reply: [diz('seamus', { A1: ['Four euro. Very good guide!', 'Quatro euros. Guia muito bom!'], A2: ['Four euro. It has the DART times too.', 'Quatro euros. Tem os horários do DART também.'], B1: ['Four euro; it has the DART times and the park hours too.', 'Quatro euros; tem os horários do DART e dos parques também.'] })] },
      { de: por('A red door?', 'The red door, number 16?', 'So, the red door at number 16?'), pt: por('Uma porta vermelha?', 'A porta vermelha, número 16?', 'Então, a porta vermelha do número 16?'), ok: false,
        reply: [diz('seamus', { A1: ['No, blue! Number 18.', 'Não, azul! Número 18.'], A2: ['No, the blue door, number 18.', 'Não, a porta azul, número 18.'], B1: ['No, no: the blue door, number 18, between the red one and the yellow one.', 'Não, não: a porta azul, número 18, entre a vermelha e a amarela.'] })] },
      { de: por('Yes! Number 18, blue door.', 'Yes, I can! Number 18, the blue door.', 'Of course! Number 18, the blue door between the red and the yellow.'), pt: por('Sim! Número 18, porta azul.', 'Sim, posso! Número 18, a porta azul.', 'Claro! Número 18, a porta azul entre a vermelha e a amarela.'),
        ok: true, producoes: ['Number 18, the blue door.', 'I can take the note.'], set: [MERRION.recado],
        reward: { item: 'dublin-merrion-key-card', provenance: { city: 'dublin', npc: 'Séamus', story: 'Recado do Séamus para a Sra. Byrne, nº 18', note: 'Porta azul, entre a vermelha e a amarela' } },
        rewardOnce: 'merrion:cartao',
        consequences: { npcId: 'seamus', affinityDelta: 1, rememberTag: 'recado' }, effect: 'fechar' },
    ],
  }

  const portas_merrion: DialogNode = {
    curriculo: ['en.can.ler-avisos', 'en.can.descrever-objetos', 'en.gram.preposicoes-lugar'],
    lines: [
      { ...diz('merrion', { A1: ['16: red door. 18: blue door. 20: yellow door.', '16: porta vermelha. 18: porta azul. 20: porta amarela.'], A2: ['Number 16 has a red door, number 18 a blue door, number 20 a yellow door.', 'O número 16 tem porta vermelha, o 18 porta azul, o 20 porta amarela.'], B1: ['Three Georgian houses: number 16 with a red door, number 18 with a blue door, number 20 with a yellow door.', 'Três casas georgianas: número 16 com porta vermelha, 18 com porta azul, 20 com porta amarela.'] }), pista: true },
    ],
    choices: [
      { de: por('The red door.', 'Number 16, the red door.', 'Number 16, the one with the red door.'), pt: por('A porta vermelha.', 'Número 16, a porta vermelha.', 'Número 16, a da porta vermelha.'), ok: false,
        reply: [diz('merrion', { A1: ['Number 16. Not Mrs Byrne.', 'Número 16. Não é a Sra. Byrne.'], A2: ['A man opens the door: “Mrs Byrne? Next door, number 18.”', 'Um homem abre a porta: “Sra. Byrne? Na casa do lado, número 18.”'], B1: ['A man opens the red door: “Mrs Byrne? She’s next door, number 18, the blue one.”', 'Um homem abre a porta vermelha: “Sra. Byrne? É na casa do lado, número 18, a azul.”'] })] },
      { de: por('Number 18, the blue door.', 'Number 18, the blue door, between red and yellow.', 'Number 18: the blue door, between the red door and the yellow door.'), pt: por('Número 18, a porta azul.', 'Número 18, a porta azul, entre a vermelha e a amarela.', 'Número 18: a porta azul, entre a vermelha e a amarela.'),
        ok: true, producoes: ['Number 18, the blue door.', 'The blue door.'], entrega: 'dublin-merrion-key-card', set: [MERRION.entregue],
        consequences: { npcId: 'seamus', affinityDelta: 1, rememberTag: 'porta-certa', completeStorylet: 'seamus-recado' },
        reply: [diz('merrion', { A1: ['Mrs Byrne opens the blue door. Thanks!', 'A Sra. Byrne abre a porta azul. Obrigada!'], A2: ['Mrs Byrne opens the blue door: “A note from Séamus! Thanks a million.”', 'A Sra. Byrne abre a porta azul: “Um bilhete do Séamus! Muitíssimo obrigada.”'], B1: ['Mrs Byrne opens the blue door: “A note from Séamus! Thanks a million. My grandson Colin will be delighted.”', 'A Sra. Byrne abre a porta azul: “Um bilhete do Séamus! Muitíssimo obrigada. O meu neto Colin vai adorar.”'] })],
        effect: 'fechar' },
    ],
  }

  const colin_quays: DialogNode = {
    curriculo: ['en.can.perguntar-caminho', 'en.can.viajar-trem'],
    lines: [
      diz('colin', { A1: ['Hi! I ride my bike on the quays.', 'Oi! Eu ando de bicicleta pelas quays.'], A2: ['Hi! I ride my bike along the quays every day, from Connolly to the bridge.', 'Oi! Ando de bicicleta pelas quays todo dia, de Connolly até a ponte.'], B1: ['Hi! I ride my bike along the quays every day, from Connolly Station to the Ha’penny Bridge.', 'Oi! Ando de bicicleta pelas quays todo dia, de Connolly Station até a Ha’penny Bridge.'] }),
      diz('colin', { A1: ['Where are you going?', 'Para onde você vai?'], A2: ['Are you lost? Where are you going?', 'Está perdido(a)? Para onde vai?'], B1: ['You look a bit lost; where are you trying to go?', 'Você parece meio perdido(a); para onde quer ir?'] }),
    ],
    choices: [
      { de: por('I’m a bike!', 'I’m going on a bike!', 'I’m a bike, going to the bridge!'), pt: por('Eu sou uma bicicleta!', 'Vou numa bicicleta!', 'Sou uma bicicleta, indo para a ponte!'), ok: false,
        reply: [diz('colin', { A1: ['Ha! You mean: where is the bridge?', 'Ha! Você quer dizer: onde fica a ponte?'], A2: ['Ha! I think you mean: where is the bridge?', 'Ha! Acho que você quer dizer: onde fica a ponte?'], B1: ['Ha! I think you mean: how do I get to the bridge?', 'Ha! Acho que você quer dizer: como chego à ponte?'] })] },
      { de: por('Where is the Ha’penny Bridge?', 'How do I get to the Ha’penny Bridge?', 'How do I get to the Ha’penny Bridge from here?'), pt: por('Onde fica a Ha’penny Bridge?', 'Como chego à Ha’penny Bridge?', 'Como chego à Ha’penny Bridge daqui?'),
        ok: true, producoes: ['Where is the bridge?', 'How do I get to the bridge?'],
        consequences: { npcId: 'colin', affinityDelta: 1, rememberTag: 'pediu-caminho' },
        reply: [diz('colin', { A1: ['Go straight. Turn left at the bridge.', 'Siga reto pelas quays. Vire à esquerda na ponte.'], A2: ['Go straight along the quays, and the bridge is on your left.', 'Siga reto pelas quays, e a ponte fica à sua esquerda.'], B1: ['Go straight along the quays for five minutes; the white bridge is on your left.', 'Siga reto pelas quays por cinco minutos; a ponte branca fica à sua esquerda.'] })],
        effect: 'fechar' },
    ],
  }

  const colin_recado: DialogNode = {
    curriculo: ['en.can.viajar-trem', 'en.can.agradecer', 'en.gram.going-to'],
    lines: [
      diz('colin', { A1: ['You took the note to my gran! Thanks!', 'Você levou o bilhete para a minha avó! Obrigado!'], A2: ['You took Séamus’s note to my gran at number 18! Thanks a million.', 'Você levou o bilhete do Séamus para a minha avó no 18! Muitíssimo obrigado.'], B1: ['My gran said you found the blue door at number 18 with Séamus’s note. Thanks a million!', 'A minha avó disse que você achou a porta azul do 18 com o bilhete do Séamus. Muitíssimo obrigado!'] }),
      diz('colin', { A1: ['I work at Connolly. A free train for you!', 'Eu trabalho em Connolly. Um trem grátis para você!'], A2: ['I work for Irish Rail at Connolly. Your next train is free!', 'Trabalho na Irish Rail em Connolly. O seu próximo trem é grátis!'], B1: ['I work for Irish Rail at Connolly, so your next train to Freiburg or Strasbourg is on me.', 'Trabalho na Irish Rail em Connolly, então o seu próximo trem para Freiburg ou Strasbourg é por minha conta.'] }),
    ],
    choices: [
      { de: por('A free bike?', 'Is it a free bike?', 'So you’re giving me your bike?'), pt: por('Uma bicicleta grátis?', 'É uma bicicleta grátis?', 'Então vai me dar a sua bicicleta?'), ok: false,
        reply: [diz('colin', { A1: ['Ha, no! A train. At Connolly.', 'Ha, não! Um trem. Em Connolly.'], A2: ['Ha, no, not my bike! A train from Connolly.', 'Ha, não, a bicicleta não! Um trem saindo de Connolly.'], B1: ['Ha, not my bike! A free train ticket from Connolly Station.', 'Ha, a bicicleta não! Uma passagem de trem grátis de Connolly Station.'] })] },
      { de: por('Thanks! I’m going to take the train.', 'Thanks a million! I’m going to take the train from Connolly.', 'Thanks a million! I’m going to take the train from Connolly soon.'), pt: por('Obrigado(a)! Vou pegar o trem.', 'Muitíssimo obrigado(a)! Vou pegar o trem em Connolly.', 'Muitíssimo obrigado(a)! Vou pegar o trem em Connolly em breve.'),
        ok: true, producoes: ['I’m going to take the train.', 'Thanks a million!'], set: [MERRION.viagem],
        reward: { xp: 15, friend: 'Colin' }, rewardOnce: 'merrion:colin-recompensa',
        consequences: { npcId: 'colin', affinityDelta: 2, rememberTag: 'recado-avo', completeStorylet: 'colin-recado', log: 'Colin: o próximo trem por Connolly sai de graça.' },
        effect: 'fim' }, // fim do roteiro guiado (só o robô/vídeo; no modo livre fecha a conversa)
    ],
  }

  // ── Ha'penny Bridge ──
  const siobhan_ponte: DialogNode = {
    curriculo: ['en.can.perguntar-caminho', 'en.can.fato-boato', 'en.can.cumprimentar'],
    lines: [
      diz('siobhan', { A1: ['Hello! This is the Ha’penny Bridge.', 'Olá! Esta é a Ha’penny Bridge.'], A2: ['Hello! Welcome to the Ha’penny Bridge. It’s from 1816.', 'Olá! Bem-vindo(a) à Ha’penny Bridge. Ela é de 1816.'], B1: ['Hello! Welcome to the Ha’penny Bridge; it was built in 1816, over the river Liffey.', 'Olá! Bem-vindo(a) à Ha’penny Bridge; foi construída em 1816, sobre o rio Liffey.'] }),
      diz('siobhan', { A1: ['People paid half a penny. True!', 'As pessoas pagavam meio penny. Verdade!'], A2: ['People paid half a penny to cross. That’s true!', 'As pessoas pagavam meio penny para atravessar. Isso é verdade!'], B1: ['People paid half a penny to cross it, hence the name; that part is true.', 'As pessoas pagavam meio penny para atravessar, daí o nome; essa parte é verdade.'] }),
    ],
    choices: [
      { de: por('Is the bridge new?', 'Is the bridge new?', 'So the bridge is quite new?'), pt: por('A ponte é nova?', 'A ponte é nova?', 'Então a ponte é bem nova?'), ok: false,
        reply: [diz('siobhan', { A1: ['No, old! 1816.', 'Não, antiga! 1816.'], A2: ['No, it’s old! From 1816.', 'Não, é antiga! De 1816.'], B1: ['Not at all, it’s old: 1816, over two hundred years.', 'Nada disso, é antiga: 1816, mais de duzentos anos.'] })] },
      { de: por('Where is Temple Bar?', 'How do I get to Temple Bar?', 'How do I get to Temple Bar from the bridge?'), pt: por('Onde fica Temple Bar?', 'Como chego a Temple Bar?', 'Como chego a Temple Bar a partir da ponte?'),
        ok: true, producoes: ['Where is Temple Bar?', 'How do I get to Temple Bar?'],
        consequences: { npcId: 'siobhan', affinityDelta: 1, rememberTag: 'ponte', completeStorylet: 'siobhan-ponte' },
        reply: [diz('siobhan', { A1: ['Cross the bridge. Temple Bar is there!', 'Atravesse a ponte. Temple Bar é ali!'], A2: ['Cross the bridge and go straight: Temple Bar is right there.', 'Atravesse a ponte e siga reto: Temple Bar é logo ali.'], B1: ['Cross the bridge, go straight through the arch, and you’re in Temple Bar.', 'Atravesse a ponte, siga reto pelo arco, e você está em Temple Bar.'] })],
        effect: 'fechar' },
    ],
  }

  return { orla_arcade, maeve_medalhao, seamus_medalhao, orla_procedencia, maeve_trinity, maeve_kells, maeve_eco, fiona_green, ronan_green, fiona_coleira, seamus_livraria, portas_merrion, colin_quays, colin_recado, siobhan_ponte }
}

export const CULTURA_PARQUE: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

export const CAPS_CULTURA_PARQUE = {
  orla: [{ node: 'orla_procedencia', if: [ARCADE.medalhao, ARCADE.fato], done: ARCADE.procedencia }],
  maeve: [
    { node: 'maeve_medalhao', if: [ARCADE.medalhao, `!${ARCADE.fato}`], done: 'orla:maeve-visto' },
    { node: 'maeve_eco', if: ['mala:devolvida'], done: 'mala:maeve-eco' },
  ],
  seamus: [{ node: 'seamus_medalhao', if: [ARCADE.medalhao, `!${ARCADE.fato}`], done: 'orla:seamus-visto' }],
  fiona: [{ node: 'fiona_coleira', if: [GREEN.pista], done: GREEN.achou }],
  ronan: [{ node: 'ronan_green', if: [GREEN.coleira, `!${GREEN.pista}`], done: 'green:ronan-pista' }],
  colin: [{ node: 'colin_recado', if: [MERRION.entregue], done: MERRION.viagem }],
}

/** A placa/porta de Merrion Square: abre com o recado do Séamus; fecha ao entregar na porta azul. */
export const SPOT_PORTAS: ExploreSpotDef = {
  id: 'portas-merrion', at: { x: 30, z: 30 }, label: 'Merrion Square · portas georgianas', kind: 'placa', speaker: 'merrion',
  entries: [{ node: 'portas_merrion', if: [MERRION.recado, `!${MERRION.entregue}`] }], doneFlag: MERRION.entregue,
}

export const FIOS_CULTURA_PARQUE = [
  { id: 'dublin-medalhao', titulo: 'O medalhão da Arcade: fato ou boato?', etapas: [
    { feito: ARCADE.medalhao, objetivo: 'Ver o medalhão com a Orla', onde: 'George’s Street Arcade' },
    { feito: ARCADE.fato, objetivo: 'Conferir a procedência com a Maeve ou o Séamus', onde: 'Trinity College ou Merrion Square' },
    { feito: ARCADE.procedencia, objetivo: 'Contar à Orla o fato, sem o boato', onde: 'George’s Street Arcade' },
  ] },
  { id: 'dublin-green', titulo: 'A coleira do Biscuit', etapas: [
    { feito: GREEN.coleira, objetivo: 'Falar com a Fiona no parque', onde: 'St Stephen’s Green' },
    { feito: GREEN.pista, objetivo: 'Perguntar ao Rónán perto do lago', onde: 'St Stephen’s Green' },
    { feito: GREEN.achou, objetivo: 'Dizer à Fiona onde está a coleira', onde: 'St Stephen’s Green' },
  ] },
  { id: 'dublin-trinity', titulo: 'Convite para o Book of Kells', etapas: [
    { feito: TRINITY.aviso, objetivo: 'Ler o aviso da palestra com a Maeve', onde: 'Trinity College, Front Square' },
    { feito: TRINITY.passe, objetivo: 'Separar fato de ficção sobre o Book of Kells', onde: 'Trinity College' },
  ] },
  { id: 'dublin-merrion', titulo: 'A porta azul de Merrion Square', etapas: [
    { feito: MERRION.recado, objetivo: 'Pegar o recado do Séamus', onde: 'Merrion Bookshop & Tea Room' },
    { feito: MERRION.entregue, objetivo: 'Achar o nº 18, porta azul', onde: 'Merrion Square' },
    { feito: MERRION.viagem, objetivo: 'Falar com o Colin (trem grátis por Connolly)', onde: 'Liffey Quays' },
  ] },
]
