// Atividade 1 de Dublin — A Mala Esquecida em Connolly Station (missão #674/t3).
// Uma mala verde ficou na plataforma 2. O Ciarán (Irish Rail) lê a etiqueta com o herói: iniciais E. D., trem das
// 10:15 de Belfast e um recibo da Moore Street. Duas rotas reais, exclusivas, com memória:
//   A) investigar: perguntar à Siobhán (Ha'penny Bridge), à Aoife (Temple Bar) ou à Maeve (Trinity) → pista do dono →
//      devolver em mãos ao Eoin (bilhete de agradecimento, amizade; o Ciarán e a Maeve comentam depois);
//   B) registrar no Lost & Found com o Ciarán (protocolo, afinidade institucional; o Eoin agradece depois ao retirar).
// Quem começou pela rota A e não achou pista pode sempre voltar ao Ciarán e registrar (anti-travamento).
// Fato real: Connolly Station é o terminal do Enterprise Dublin–Belfast e estação do DART; o resto é ficção do jogo.
// Só dados. Inglês irlandês do dia a dia (grand, thanks a million, fair play), sem caricatura.
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

export type Txt = Record<Level, [de: string, pt: string]>

/** Ferramentas por nível: `diz` monta a fala no nível, `por` escolhe o valor do nível. */
export function nivel(n: Level) {
  const diz = (who: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)
  return { diz, por }
}

/** Flags da mala (memória da cidade: prefixo `mala:`). */
export const MALA = {
  aberta: 'mala:aberta',
  investigar: 'mala:investigar',
  pista: 'pista:mala-dono',
  achados: 'mala:achados',
  devolvida: 'mala:devolvida',
  /** Escolheu uma das duas rotas (A ou B). */
  decidiu: 'mala:decidiu',
  /** A mala chegou ao dono ou ao balcão (fecha o fio). */
  resolvida: 'mala:resolvida',
} as const

function cenas(n: Level): Dialog {
  const { diz, por } = nivel(n)

  const ciaran_mala: DialogNode = {
    curriculo: ['en.can.cumprimentar', 'en.can.viajar-trem', 'en.can.pedir-ajuda'],
    lines: [
      diz('ciaran', {
        A1: ['Hello! Welcome to Connolly Station.', 'Olá! Bem-vindo(a) à estação Connolly.'],
        A2: ['Hello there, welcome to Connolly! Is this your first time in Dublin?', 'Olá, bem-vindo(a) a Connolly! É a sua primeira vez em Dublin?'],
        B1: ['Hello there, and welcome to Connolly! First time in Dublin, or are you just changing trains?', 'Olá, bem-vindo(a) a Connolly! Primeira vez em Dublin, ou só está trocando de trem?'],
      }),
      diz('ciaran', {
        A1: ['Look, a bag on platform two.', 'Olha, uma mala na plataforma dois.'],
        A2: ['Look, someone left a bag on platform two. The train is gone.', 'Olha, alguém deixou uma mala na plataforma dois. O trem já foi.'],
        B1: ['Look at that: someone left a bag on platform two, and the train is long gone.', 'Olha só: alguém deixou uma mala na plataforma dois, e o trem já foi faz tempo.'],
      }),
    ],
    choices: [
      { // errada: acha que é o trem dele
        de: por('Is it my train?', 'Is that my train?', 'Is that my train on platform two?'), pt: 'É o meu trem?', ok: false,
        reply: [diz('ciaran', {
          A1: ['No. The train is gone. The bag is here.', 'Não, não. O trem já foi. A mala está aqui.'],
          A2: ['No, the train is gone. But the bag is still here. Can you help?', 'Não, o trem já foi. Mas a mala ainda está aqui. Pode ajudar?'],
          B1: ['No, that train is gone. The bag is still here, though. Could you help me with it?', 'Não, esse trem já foi. Mas a mala continua aqui. Você poderia me ajudar com ela?'],
        })],
      },
      { // certa: oferece ajuda → lê a etiqueta
        de: por('Can I help?', 'Hello! Can I help you with the bag?', 'Hi! Could I help you find the owner of the bag?'),
        pt: por('Posso ajudar?', 'Olá! Posso ajudar com a mala?', 'Oi! Posso ajudar a achar o dono da mala?'),
        ok: true, producoes: ['Can I help?', 'Can I help you?', 'Could I help you?'],
        set: [MALA.aberta], next: 'ciaran_etiqueta',
      },
    ],
  }

  const ciaran_etiqueta: DialogNode = {
    curriculo: ['en.can.descrever-objetos', 'en.can.horarios', 'en.can.ler-avisos'],
    lines: [
      diz('ciaran', {
        A1: ['Grand! Read the tag with me.', 'Ótimo! Leia a etiqueta comigo.'],
        A2: ['Grand, thanks a million. Read the tag with me.', 'Ótimo, muito obrigado. Leia a etiqueta comigo.'],
        B1: ['Grand, thanks a million. There’s a tag on it; read it with me.', 'Ótimo, muito obrigado. Tem uma etiqueta nela; leia comigo.'],
      }),
      { ...diz('ciaran', {
        A1: ['Green bag. E. D. Train from Belfast, 10:15.', 'Mala verde. E. D. Trem de Belfast, 10:15.'],
        A2: ['A green bag. Name: E. D. Train from Belfast at 10:15.', 'Uma mala verde. Nome: E. D. Trem de Belfast às 10:15.'],
        B1: ['A green bag, initials E. D., off the 10:15 train from Belfast.', 'Uma mala verde, iniciais E. D., do trem das 10:15 de Belfast.'],
      }), pista: true },
      diz('ciaran', {
        A1: ['And a receipt from Moore Street market.', 'E um recibo do mercado da Moore Street.'],
        A2: ['And there’s a receipt inside, from Moore Street market.', 'E tem um recibo dentro, do mercado da Moore Street.'],
        B1: ['There’s also a receipt inside, from a stall at Moore Street market.', 'Também tem um recibo dentro, de uma banca do mercado da Moore Street.'],
      }),
      diz('ciaran', {
        A1: ['Find the owner, or Lost and Found?', 'Achar o dono, ou Achados e Perdidos?'],
        A2: ['We can find the owner, or take it to Lost and Found.', 'Podemos achar o dono, ou levar aos Achados e Perdidos.'],
        B1: ['We can look for the owner ourselves, or I can register it at Lost and Found.', 'Podemos procurar o dono nós mesmos, ou eu registro nos Achados e Perdidos.'],
      }),
    ],
    choices: [
      { // errada: descrição trocada
        de: por('A red bag?', 'Is it a red bag?', 'So it’s a red bag from Galway?'), pt: por('Uma mala vermelha?', 'É uma mala vermelha?', 'Então é uma mala vermelha de Galway?'), ok: false,
        reply: [diz('ciaran', {
          A1: ['No, a green bag. From Belfast.', 'Não, uma mala verde. De Belfast.'],
          A2: ['No, it’s a green bag. The train was from Belfast.', 'Não, é uma mala verde. O trem era de Belfast.'],
          B1: ['Not at all: it’s a green bag, and the train was the 10:15 from Belfast.', 'Nada disso: é uma mala verde, e o trem era o das 10:15 de Belfast.'],
        })],
      },
      { // rota A: investigar
        de: por('I can find the owner.', 'I’m going to find the owner. I’ll ask around.', 'I’m going to find the owner myself; I’ll ask people around town.'),
        pt: por('Eu acho o dono.', 'Vou achar o dono. Vou perguntar por aí.', 'Vou achar o dono eu mesmo(a); vou perguntar às pessoas da cidade.'),
        ok: true, producoes: ['I can find the owner.', 'I’m going to find the owner.', 'I’ll ask around.'],
        set: [MALA.investigar, MALA.decidiu],
        reward: { item: 'dublin-luggage-tag', xp: 10, provenance: { city: 'dublin', npc: 'Ciarán', story: 'Etiqueta da mala verde lida na plataforma 2 de Connolly', note: 'E. D. · trem das 10:15 de Belfast · recibo da Moore Street' } },
        rewardOnce: 'mala:etiqueta-recebida',
        consequences: { npcId: 'ciaran', affinityDelta: 1, rememberTag: 'investiga-mala' },
        reply: [diz('ciaran', {
          A1: ['Grand! Ask at the bridge, the pub or Trinity.', 'Ótimo! Pergunte na ponte, no pub ou no Trinity.'],
          A2: ['Grand! Ask Siobhán on the bridge, Aoife at the pub, or Maeve at Trinity.', 'Ótimo! Pergunte à Siobhán na ponte, à Aoife no pub ou à Maeve no Trinity.'],
          B1: ['Fair play! Try Siobhán on the Ha’penny Bridge, Aoife at the pub, or Maeve at Trinity.', 'Muito bem! Tente a Siobhán na Ha’penny Bridge, a Aoife no pub ou a Maeve no Trinity.'],
        })],
        effect: 'fechar',
      },
      { // rota B: Lost & Found
        de: por('Lost and Found, please.', 'Let’s take it to Lost and Found, please.', 'I think Lost and Found is best; the owner will call the station.'),
        pt: por('Achados e Perdidos, por favor.', 'Vamos levar aos Achados e Perdidos, por favor.', 'Acho que Achados e Perdidos é melhor; o dono vai ligar para a estação.'),
        ok: true, producoes: ['Lost and Found, please.', 'Let’s take it to Lost and Found.'],
        next: 'ciaran_achados',
      },
    ],
  }

  const ciaran_achados: DialogNode = {
    curriculo: ['en.can.apresentar-se', 'en.can.agradecer', 'en.gram.can-could'],
    lines: [
      diz('ciaran', {
        A1: ['OK. Lost and Found is behind the ticket office.', 'Certo. Os Achados e Perdidos ficam atrás da bilheteria.'],
        A2: ['No problem. Lost and Found is behind the ticket office. Can I have your name?', 'Sem problema. Os Achados e Perdidos ficam atrás da bilheteria. Pode me dar o seu nome?'],
        B1: ['No bother. Lost and Found is just behind the ticket office. Could I have your name for the form?', 'Sem problema. Os Achados e Perdidos ficam logo atrás da bilheteria. Pode me dar o seu nome para o formulário?'],
      }),
      diz('ciaran', {
        A1: ['Your name, please?', 'Seu nome, por favor?'],
        A2: ['And where are you staying?', 'E onde você está hospedado(a)?'],
        B1: ['And where are you staying, in case the owner wants to say thanks?', 'E onde você está hospedado(a), caso o dono queira agradecer?'],
      }),
    ],
    choices: [
      { // errada: responde o horário
        de: por('At 10:15.', 'The train was at 10:15.', 'The train came in at 10:15.'), pt: por('Às 10:15.', 'O trem era às 10:15.', 'O trem chegou às 10:15.'), ok: false,
        reply: [diz('ciaran', {
          A1: ['Ha, no! Your name. My name is Ciarán.', 'Ha, não! Seu nome. Meu nome é Ciarán.'],
          A2: ['Ha, I know the train! I need your name. My name is Ciarán.', 'Ha, o trem eu sei! Preciso do seu nome. Meu nome é Ciarán.'],
          B1: ['Ha, I have the train on the tag already! I need your name: mine is Ciarán, by the way.', 'Ha, o trem já está na etiqueta! Preciso do seu nome: o meu é Ciarán, aliás.'],
        })],
      },
      { // certa: registra (rota B)
        de: por('My name is… Thank you!', 'My name is… I’m staying near Temple Bar. Thanks!', 'My name is…, and I’m staying near Temple Bar. Thanks a million!'),
        pt: por('Meu nome é… Obrigado(a)!', 'Meu nome é… Estou perto de Temple Bar. Obrigado(a)!', 'Meu nome é…, e estou perto de Temple Bar. Muitíssimo obrigado(a)!'),
        ok: true, producoes: ['My name is', 'I’m staying near Temple Bar.', 'Thank you!'],
        set: [MALA.achados, MALA.decidiu, MALA.resolvida],
        reward: { item: 'dublin-lost-found-receipt', xp: 15, friend: 'Ciarán', provenance: { city: 'dublin', npc: 'Ciarán', story: 'Mala verde registrada nos Achados e Perdidos de Connolly', note: 'Rota B: o dono retira com este protocolo' } },
        rewardOnce: 'mala:protocolo-recebido',
        consequences: { npcId: 'ciaran', affinityDelta: 2, rememberTag: 'registrou-mala', completeStorylet: 'ciaran-mala', log: 'Mala registrada nos Achados e Perdidos de Connolly.' },
        reply: [diz('ciaran', {
          A1: ['Thanks a million! Here is your receipt.', 'Muitíssimo obrigado! Aqui está o seu protocolo.'],
          A2: ['Thanks a million! Here’s your receipt. The owner can collect the bag here.', 'Muitíssimo obrigado! Aqui está o protocolo. O dono pode buscar a mala aqui.'],
          B1: ['Thanks a million! Here’s your receipt; the owner can collect the bag here any time before ten tonight.', 'Muitíssimo obrigado! Aqui está o protocolo; o dono pode buscar a mala aqui até as dez da noite.'],
        })],
        effect: 'fechar',
      },
    ],
  }

  /** Rota A sem pista ainda: o Ciarán lembra a busca e oferece o Lost & Found (saída sempre alcançável). */
  const ciaran_busca: DialogNode = {
    curriculo: ['en.can.perguntar-caminho', 'en.can.viajar-trem'],
    lines: [
      diz('ciaran', {
        A1: ['Any news about the bag?', 'Alguma notícia da mala?'],
        A2: ['Any news about the green bag? The owner hasn’t called.', 'Alguma notícia da mala verde? O dono não ligou.'],
        B1: ['Any news about the green bag? Nobody has called the station about it yet.', 'Alguma notícia da mala verde? Ninguém ligou para a estação ainda.'],
      }),
      diz('ciaran', {
        A1: ['Where is the owner? Cross the bridge!', 'Onde está o dono? Atravesse a ponte!'],
        A2: ['Ask on the Ha’penny Bridge. Cross the bridge and turn left for the pub.', 'Pergunte na Ha’penny Bridge. Atravesse a ponte e vire à esquerda para o pub.'],
        B1: ['Ask on the Ha’penny Bridge; cross the bridge and turn left for Temple Bar, or go straight for Trinity.', 'Pergunte na Ha’penny Bridge; atravesse a ponte e vire à esquerda para Temple Bar, ou siga em frente para o Trinity.'],
      }),
    ],
    choices: [
      {
        de: por('OK, I’ll ask on the bridge.', 'Grand, I’ll ask on the bridge.', 'Grand, I’ll cross the bridge and keep asking.'), pt: por('Certo, vou perguntar na ponte.', 'Ótimo, vou perguntar na ponte.', 'Ótimo, vou atravessar a ponte e continuar perguntando.'),
        ok: true, info: true, producoes: ['I’ll ask on the bridge.', 'Where is the bridge?'],
        reply: [diz('ciaran', { A1: ['Grand! Good luck!', 'Ótimo! Boa sorte!'], A2: ['Grand! Good luck with the bag!', 'Ótimo! Boa sorte com a mala!'], B1: ['Grand! Good luck, and come back if you need Lost and Found.', 'Ótimo! Boa sorte, e volte se precisar dos Achados e Perdidos.'] })],
      },
      {
        de: por('Lost and Found, please.', 'Let’s take it to Lost and Found now.', 'Actually, let’s register it at Lost and Found now.'), pt: por('Achados e Perdidos, por favor.', 'Vamos levar aos Achados e Perdidos agora.', 'Na verdade, vamos registrar nos Achados e Perdidos agora.'),
        ok: true, producoes: ['Let’s go to Lost and Found.', 'Lost and Found now, please.'], next: 'ciaran_achados',
      },
    ],
  }

  /** Eco da rota A: o Ciarán soube pelo Eoin que o herói devolveu em mãos. */
  const ciaran_eco: DialogNode = {
    curriculo: ['en.can.contar-passado', 'en.can.agradecer'],
    lines: [
      diz('ciaran', {
        A1: ['You found the owner! Eoin told me.', 'Você achou o dono! O Eoin me contou.'],
        A2: ['You found the owner of the bag! Eoin came by and told me.', 'Você achou o dono da mala! O Eoin passou aqui e me contou.'],
        B1: ['So you found the owner of the bag yourself! Eoin came by this morning and told me everything.', 'Então você achou o dono da mala sozinho(a)! O Eoin passou aqui de manhã e me contou tudo.'],
      }),
      diz('ciaran', {
        A1: ['Fair play! Your train is on platform two.', 'Mandou bem! O seu trem é na plataforma dois.'],
        A2: ['Fair play to you! The next train to Belfast is on platform two.', 'Mandou bem! O próximo trem para Belfast é na plataforma dois.'],
        B1: ['Fair play to you! If you ever need a train, platform two is the Belfast one.', 'Mandou bem! Se precisar de trem, a plataforma dois é a de Belfast.'],
      }),
    ],
    choices: [{
      de: por('Thanks, Ciarán!', 'Thanks! Eoin was very happy.', 'Thanks! Eoin was really happy to get it back.'), pt: por('Obrigado(a), Ciarán!', 'Obrigado(a)! O Eoin ficou muito feliz.', 'Obrigado(a)! O Eoin ficou muito feliz de recuperá-la.'),
      ok: true, producoes: ['Thanks!', 'Eoin was very happy.'],
      consequences: { npcId: 'ciaran', affinityDelta: 1, rememberTag: 'devolveu-em-maos', completeStorylet: 'ciaran-mala' },
      effect: 'fechar',
    }],
  }

  // ── pistas do dono (qualquer uma basta) ──
  const pistaChoice = (who: string, de: [string, string, string], pt: string) => ({
    de: por(...de), pt, ok: true, producoes: ['Whose bag is it?', 'Do you know E. D.?', 'I found a green bag.'],
    set: [MALA.pista], consequences: { npcId: who, affinityDelta: 1, rememberTag: 'pista-mala', clues: ['mala-dono'] }, effect: 'fechar',
  })

  const siobhan_mala: DialogNode = {
    curriculo: ['en.can.descrever-objetos', 'en.gram.passado-simples'],
    lines: [
      diz('siobhan', {
        A1: ['A green bag? I saw a man.', 'Uma mala verde? Eu vi um homem.'],
        A2: ['A green bag? I saw a young man this morning. He lost a bag.', 'Uma mala verde? Eu vi um rapaz hoje de manhã. Ele estava procurando uma mala.'],
        B1: ['A green bag? This morning I saw a young lad on the bridge; he said he lost a bag at Connolly.', 'Uma mala verde? Hoje de manhã vi um rapaz na ponte; ele disse que perdeu uma mala em Connolly.'],
      }),
      diz('siobhan', {
        A1: ['His name is Eoin. He works in Merrion Square.', 'O nome dele é Eoin. Ele trabalha em Merrion Square.'],
        A2: ['His name is Eoin Duffy. He works in an office on Merrion Square.', 'O nome dele é Eoin Duffy. Ele trabalha num escritório em Merrion Square.'],
        B1: ['His name is Eoin Duffy: he works in an office on Merrion Square and studies at Trinity at night.', 'O nome dele é Eoin Duffy: trabalha num escritório em Merrion Square e estuda no Trinity à noite.'],
      }),
    ],
    choices: [
      { de: por('Was it red?', 'Was his bag red?', 'Did he say the bag was red?'), pt: por('Era vermelha?', 'A mala dele era vermelha?', 'Ele disse que a mala era vermelha?'), ok: false,
        reply: [diz('siobhan', { A1: ['No, green! E. D., Eoin Duffy.', 'Não, verde! E. D., Eoin Duffy.'], A2: ['No, he said green. E. D. is Eoin Duffy, I think.', 'Não, ele disse verde. E. D. é o Eoin Duffy, acho.'], B1: ['No, he said green, I’m sure. E. D. must be Eoin Duffy.', 'Não, ele disse verde, tenho certeza. E. D. deve ser o Eoin Duffy.'] })] },
      pistaChoice('siobhan', ['Eoin! Thank you!', 'E. D. is Eoin! Thanks a million!', 'So E. D. is Eoin Duffy. Thanks a million!'], por('Eoin! Obrigado(a)!', 'E. D. é o Eoin! Muitíssimo obrigado(a)!', 'Então E. D. é o Eoin Duffy. Muitíssimo obrigado(a)!')),
    ],
  }

  const aoife_mala: DialogNode = {
    curriculo: ['en.can.comprar', 'en.gram.possessivo'],
    lines: [
      diz('aoife', {
        A1: ['A receipt from Moore Street? Let me see.', 'Um recibo da Moore Street? Deixa eu ver.'],
        A2: ['A receipt from Moore Street market? Let me see. That’s Niamh’s stall.', 'Um recibo do mercado da Moore Street? Deixa eu ver. É a banca da Niamh.'],
        B1: ['A receipt from Moore Street market? Let me see… that’s Niamh’s stall, she makes the best soda bread.', 'Um recibo do mercado da Moore Street? Deixa eu ver… é a banca da Niamh, ela faz o melhor soda bread.'],
      }),
      diz('aoife', {
        A1: ['Eoin buys bread there. E. D., Eoin Duffy!', 'O Eoin compra pão lá. E. D., Eoin Duffy!'],
        A2: ['Eoin Duffy buys his bread there every Friday. E. D.!', 'O Eoin Duffy compra o pão dele lá toda sexta. E. D.!'],
        B1: ['Eoin Duffy buys his bread there every Friday on his way back from Belfast. E. D., it must be him!', 'O Eoin Duffy compra o pão lá toda sexta, quando volta de Belfast. E. D., deve ser ele!'],
      }),
    ],
    choices: [
      { de: por('Is it your bag?', 'Is it your bag, Aoife?', 'Wait, is it your bag, Aoife?'), pt: por('É a sua mala?', 'É a sua mala, Aoife?', 'Espera, é a sua mala, Aoife?'), ok: false,
        reply: [diz('aoife', { A1: ['Ha, no! My bag is here.', 'Ha, não! A minha mala está aqui.'], A2: ['Ha, no! My bag is behind the bar. It’s Eoin’s bag.', 'Ha, não! A minha mala está atrás do balcão. É a mala do Eoin.'], B1: ['Ha, not at all! My bag is behind the bar. It’s Eoin’s bag, I’d bet on it.', 'Ha, de jeito nenhum! A minha está atrás do balcão. É a mala do Eoin, aposto.'] })] },
      pistaChoice('aoife', ['Eoin! Thanks, Aoife!', 'It’s Eoin’s bag! Thanks, Aoife!', 'So it’s Eoin’s bag. Thanks a million, Aoife!'], por('Eoin! Obrigado(a), Aoife!', 'É a mala do Eoin! Obrigado(a), Aoife!', 'Então é a mala do Eoin. Muitíssimo obrigado(a), Aoife!')),
    ],
  }

  const maeve_mala: DialogNode = {
    curriculo: ['en.can.horarios', 'en.gram.possessivo'],
    lines: [
      diz('maeve', {
        A1: ['E. D.? Eoin Duffy! He is in my class.', 'E. D.? Eoin Duffy! Ele é da minha turma.'],
        A2: ['E. D.? That’s Eoin Duffy, he’s in my evening class.', 'E. D.? É o Eoin Duffy, ele é da minha turma da noite.'],
        B1: ['E. D.? That has to be Eoin Duffy, he’s in my evening history class.', 'E. D.? Só pode ser o Eoin Duffy, ele é da minha turma de história da noite.'],
      }),
      diz('maeve', {
        A1: ['He takes the 10:15 train from Belfast.', 'Ele pega o trem das 10:15 de Belfast.'],
        A2: ['He visits his mam in Belfast and takes the 10:15 train back.', 'Ele visita a mãe em Belfast e volta no trem das 10:15.'],
        B1: ['He visits his mam in Belfast every week and always comes back on the 10:15.', 'Ele visita a mãe em Belfast toda semana e sempre volta no das 10:15.'],
      }),
    ],
    choices: [
      { de: por('At 4:15?', 'The train at 4:15?', 'Does he take the 4:15 train?'), pt: por('Às 4:15?', 'O trem das 4:15?', 'Ele pega o trem das 4:15?'), ok: false,
        reply: [diz('maeve', { A1: ['No, at 10:15. In the morning.', 'Não, às 10:15. De manhã.'], A2: ['No, the 10:15, in the morning.', 'Não, o das 10:15, de manhã.'], B1: ['No, the 10:15 in the morning; he’s never late for it.', 'Não, o das 10:15 da manhã; ele nunca perde.'] })] },
      pistaChoice('maeve', ['Eoin! Thank you, Maeve!', 'It’s Eoin’s bag! Thanks, Maeve!', 'Then it’s Eoin’s bag. Thanks a million, Maeve!'], por('Eoin! Obrigado(a), Maeve!', 'É a mala do Eoin! Obrigado(a), Maeve!', 'Então é a mala do Eoin. Muitíssimo obrigado(a), Maeve!')),
    ],
  }

  // ── o dono ──
  const eoin_oi: DialogNode = {
    curriculo: ['en.can.descrever-objetos', 'en.gram.passado-simples'],
    lines: [
      diz('eoin', {
        A1: ['Hi! I lost my bag. A green bag.', 'Oi! Eu perdi a minha mala. Uma mala verde.'],
        A2: ['Hi! Sorry, I’m in a hurry. I lost my green bag on the train.', 'Oi! Desculpa, estou com pressa. Perdi a minha mala verde no trem.'],
        B1: ['Hi, sorry, I’m in a bit of a hurry. I lost my green bag on the train this morning.', 'Oi, desculpa, estou meio com pressa. Perdi a minha mala verde no trem hoje de manhã.'],
      }),
      diz('eoin', {
        A1: ['Is it at the station?', 'Ela está na estação?'],
        A2: ['Maybe it’s at the station. I work in this office until six.', 'Talvez esteja na estação. Eu trabalho neste escritório até as seis.'],
        B1: ['It might still be at the station, but I work in this office until six.', 'Talvez ainda esteja na estação, mas eu trabalho neste escritório até as seis.'],
      }),
    ],
    choices: [
      { de: por('Is it a red bag?', 'Was it a red bag?', 'Was it a red bag, by any chance?'), pt: por('É uma mala vermelha?', 'Era uma mala vermelha?', 'Era uma mala vermelha, por acaso?'), ok: false,
        reply: [diz('eoin', { A1: ['No, green! Green bag.', 'Não, verde! Mala verde.'], A2: ['No, a green bag, with my name on the tag.', 'Não, uma mala verde, com o meu nome na etiqueta.'], B1: ['No, a green bag, with my initials on the tag.', 'Não, uma mala verde, com as minhas iniciais na etiqueta.'] })] },
      { de: por('I can help. I’ll go to the station.', 'I can help you. I’ll ask at the station.', 'I can help you; I’ll ask at Connolly Station.'), pt: por('Eu posso ajudar. Vou à estação.', 'Posso ajudar você. Vou perguntar na estação.', 'Posso ajudar; vou perguntar na estação Connolly.'),
        ok: true, producoes: ['I can help.', 'I’ll ask at the station.'], set: ['mala:eoin-pediu'],
        consequences: { npcId: 'eoin', affinityDelta: 1, rememberTag: 'ofereceu-ajuda' },
        reply: [diz('eoin', { A1: ['Thanks a million! Ask Ciarán, platform two.', 'Muitíssimo obrigado! Pergunte ao Ciarán, plataforma dois.'], A2: ['Thanks a million! Ask Ciarán on platform two.', 'Muitíssimo obrigado! Pergunte ao Ciarán na plataforma dois.'], B1: ['Thanks a million! Ciarán on platform two knows everything about lost bags.', 'Muitíssimo obrigado! O Ciarán, na plataforma dois, sabe tudo de malas perdidas.'] })],
        effect: 'fechar' },
    ],
  }

  const eoin_devolver: DialogNode = {
    curriculo: ['en.can.descrever-objetos', 'en.can.horarios', 'en.can.agradecer'],
    lines: [
      diz('eoin', {
        A1: ['You have a bag? Is it my bag?', 'Você está com uma mala? É a minha mala?'],
        A2: ['You have a bag from Connolly? Is it my bag? What colour is it?', 'Você está com uma mala de Connolly? É a minha? De que cor ela é?'],
        B1: ['You found a bag at Connolly? It could be mine. Tell me about it: colour, train, anything.', 'Você achou uma mala em Connolly? Pode ser a minha. Me fala dela: cor, trem, qualquer coisa.'],
      }),
    ],
    choices: [
      { de: por('A red bag, at 4:15.', 'A red bag from the 4:15 train.', 'It’s a red bag from the 4:15 train from Cork.'), pt: por('Uma mala vermelha, às 4:15.', 'Uma mala vermelha do trem das 4:15.', 'É uma mala vermelha do trem das 4:15 de Cork.'), ok: false,
        reply: [diz('eoin', { A1: ['No… my bag is green. 10:15, from Belfast.', 'Não… a minha mala é verde. 10:15, de Belfast.'], A2: ['No… my bag is green, and my train was the 10:15 from Belfast.', 'Não… a minha mala é verde, e o meu trem era o das 10:15 de Belfast.'], B1: ['Hmm, no… mine is green, and I was on the 10:15 from Belfast. Look at the tag again?', 'Hmm, não… a minha é verde, e eu estava no das 10:15 de Belfast. Olha a etiqueta de novo?'] })] },
      { de: por('A green bag, from Belfast, 10:15.', 'A green bag, E. D., from the 10:15 train from Belfast.', 'It’s a green bag, initials E. D., from the 10:15 train from Belfast.'),
        pt: por('Uma mala verde, de Belfast, 10:15.', 'Uma mala verde, E. D., do trem das 10:15 de Belfast.', 'É uma mala verde, iniciais E. D., do trem das 10:15 de Belfast.'),
        ok: true, producoes: ['A green bag from Belfast.', 'It’s a green bag.', 'The train was at 10:15.'],
        set: [MALA.devolvida, MALA.resolvida],
        reward: { item: 'dublin-eoin-thanks-note', xp: 20, friend: 'Eoin', stat: { fala: 1 }, provenance: { city: 'dublin', npc: 'Eoin', story: 'Mala verde devolvida em mãos ao Eoin em Merrion Square', note: 'Rota A: pistas da etiqueta, do recibo e de quem conhece o Eoin' } },
        rewardOnce: 'mala:bilhete-recebido',
        consequences: { npcId: 'eoin', affinityDelta: 3, rememberTag: 'devolveu-em-maos', completeStorylet: 'eoin-mala', log: 'Mala devolvida em mãos ao Eoin.' },
        reply: [
          diz('eoin', { A1: ['My bag! Thanks a million!', 'A minha mala! Muitíssimo obrigado!'], A2: ['That’s my bag! Thanks a million, you’re a star.', 'É a minha mala! Muitíssimo obrigado, você é demais.'], B1: ['That’s my bag! Thanks a million, you’re an absolute star.', 'É a minha mala! Muitíssimo obrigado, você é demais.'] }),
          diz('eoin', { A1: ['Here, a note for you.', 'Tome, um bilhete para você.'], A2: ['Here, I wrote you a note. Come to Trinity on Thursday!', 'Tome, escrevi um bilhete para você. Venha ao Trinity na quinta!'], B1: ['Here, I wrote you a note. And come to Maeve’s talk at Trinity on Thursday!', 'Tome, escrevi um bilhete. E venha à palestra da Maeve no Trinity na quinta!'] }),
        ],
        effect: 'fechar' },
    ],
  }

  /** Rota B: o Eoin retirou a mala com o protocolo e agradece de longe. */
  const eoin_retirou: DialogNode = {
    curriculo: ['en.can.agradecer', 'en.gram.passado-simples'],
    lines: [
      diz('eoin', {
        A1: ['I got my bag! Ciarán told me.', 'Peguei a minha mala! O Ciarán me contou.'],
        A2: ['I got my bag at Lost and Found! Ciarán said you brought it in.', 'Peguei a minha mala nos Achados e Perdidos! O Ciarán disse que foi você que levou.'],
        B1: ['I collected my bag at Lost and Found! Ciarán showed me the receipt with your name on it.', 'Retirei a minha mala nos Achados e Perdidos! O Ciarán me mostrou o protocolo com o seu nome.'],
      }),
    ],
    choices: [{
      de: por('You’re welcome!', 'You’re welcome! Was everything in the bag?', 'You’re welcome! I hope everything was still in the bag.'), pt: por('De nada!', 'De nada! Estava tudo na mala?', 'De nada! Espero que estivesse tudo na mala.'),
      ok: true, producoes: ['You’re welcome!', 'No problem!'],
      consequences: { npcId: 'eoin', affinityDelta: 1, rememberTag: 'achados', completeStorylet: 'eoin-mala' },
      reply: [diz('eoin', { A1: ['Yes! Thanks a million.', 'Sim! Muitíssimo obrigado.'], A2: ['Yes, all grand. Thanks a million.', 'Sim, tudo certo. Muitíssimo obrigado.'], B1: ['Yes, all grand, even my mam’s soda bread. Thanks a million.', 'Sim, tudo certo, até o soda bread da minha mãe. Muitíssimo obrigado.'] })],
      effect: 'fechar',
    }],
  }

  return { ciaran_mala, ciaran_etiqueta, ciaran_achados, ciaran_busca, ciaran_eco, siobhan_mala, aoife_mala, maeve_mala, eoin_oi, eoin_devolver, eoin_retirou }
}

export const ARCO_MALA: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Capítulos da mala por morador (entram no `NpcDef.capitulos` de dublin.ts). */
export const CAPS_MALA = {
  ciaran: [
    { node: 'ciaran_eco', if: [MALA.devolvida], done: 'mala:ciaran-eco' },
    { node: 'ciaran_busca', if: [MALA.investigar, `!${MALA.devolvida}`, `!${MALA.achados}`], done: 'mala:ciaran-busca' },
  ],
  siobhan: [{ node: 'siobhan_mala', if: [MALA.investigar, `!${MALA.pista}`, `!${MALA.achados}`], done: 'mala:siobhan', antes: true }],
  aoife: [{ node: 'aoife_mala', if: [MALA.investigar, `!${MALA.pista}`, `!${MALA.achados}`], done: 'mala:aoife', antes: true }],
  maeve: [{ node: 'maeve_mala', if: [MALA.investigar, `!${MALA.pista}`, `!${MALA.achados}`], done: 'mala:maeve', antes: true }],
  eoin: [
    { node: 'eoin_devolver', if: [MALA.investigar, MALA.pista, `!${MALA.achados}`], done: 'mala:eoin-devolver', antes: true },
    { node: 'eoin_retirou', if: [MALA.achados], done: 'mala:eoin-retirou', antes: true },
  ],
}

export const FIO_MALA = {
  id: 'dublin-mala', titulo: 'A mala esquecida em Connolly',
  etapas: [
    { feito: MALA.aberta, objetivo: 'Ajudar o Ciarán com a mala da plataforma 2', onde: 'Connolly Station' },
    { feito: [MALA.decidiu], objetivo: 'Ler a etiqueta e escolher: procurar o dono ou registrar', onde: 'Connolly Station' },
    { feito: [MALA.resolvida], objetivo: 'Devolver a mala ao dono (rota A) ou registrar no Lost & Found (rota B)', onde: 'Merrion Square ou Connolly' },
  ],
}
