// Desafios pedagógicos versionados de Cairo · Shari' al-Muizz (issue #986: 0 → 2; issue #1038: 2 → 4 de 8).
// Nenhum desafio bloqueia por nível (`bloqueadaPorNivel: false`); cada um prevê oportunidades por habilidade
// e separa demonstração observável de exposição/ajuda.
// Honestidade de modalidade: não há arquivos .mp3 físicos do Cairo em `public/voz/` hoje, portanto nenhum
// desafio declara `escuta-identificar`, `skill: 'escuta'`, `skillsSecundarias` com `'escuta'` ou
// `oportunidades.escuta > 0` (leitura textual não conta como escuta).
//
// Cobertura do currículo `arz` nos nós ancorados (declarados em `curriculo` nos arquivos de cena):
// - `cairo-fanus` (`src/content/cairo-fanus.ts`):
//   - `amira_fanus`: arz.can.negociar-no-khan, arz.lex.جنيه, arz.lex.جامع
//   - `hoda_fanus`: arz.lex.جامع, arz.gram.preposicoes-de-lugar, arz.can.perguntar-onde-fica
//   - `omar_fanus`: arz.can.cumprimentar, arz.can.pedir-servico, arz.gram.futuro-ha, arz.lex.جامع
// - `cairo-dikka` (`src/content/cairo-dikka.ts`):
//   - `hoda_dikka`: arz.lex.شنطة, arz.lex.دكة, arz.gram.preposicoes-de-lugar
//   - `omar_dikka`: arz.can.cumprimentar, arz.lex.شنطة, arz.lex.دكة, arz.can.falar-de-habitos
//   - `amira_dikka`: arz.lex.شنطة, arz.can.localizar-na-casa, arz.can.visitar-e-convidar, arz.can.oferecer-e-aceitar
// - `cairo-roshitta` (`src/content/cairo-roshitta.ts`):
//   - `zeinab_roshitta`: arz.lex.روشتة, arz.lex.صيدلية, arz.lex.دوا, arz.can.perguntar-por-servicos, arz.gram.fih, arz.can.cumprimentar
//   - `hoda_roshitta`: arz.lex.روشتة, arz.can.perguntar-caminho, arz.gram.imperativo
//   - `amira_roshitta`: arz.lex.روشتة, arz.lex.مية, arz.can.visitar-e-convidar, arz.can.oferecer-e-aceitar
// - `cairo-kora` (`src/content/cairo-kora.ts`):
//   - `omar_kora`: arz.lex.كورة, arz.lex.شارع, arz.lex.محطة, arz.can.cumprimentar
//   - `zeinab_kora`: arz.lex.كورة, arz.lex.سبيل, arz.can.perguntar-caminho, arz.gram.imperativo
//   - `hoda_kora`: arz.lex.كورة, arz.can.falar-de-gostos, arz.gram.negacao-ma-sh, arz.can.cumprimentar
import { CHALLENGE_SCHEMA, type ChallengeDef, type QuestDef } from '../core/pedagogia.ts'

const ASSIST_FALA: ChallengeDef['assistPermitida'] = ['nenhuma', 'glosa', 'repetir', 'devagar', 'escolha-guiada', 'painel']
const ASSIST_LEITURA: ChallengeDef['assistPermitida'] = ['nenhuma', 'glosa', 'repetir', 'devagar', 'seta', 'escolha-guiada', 'painel']

const EVID_FALA_FANUS: ChallengeDef['evidencia'] = {
  demonstrado: 'Produção própria em árabe egípcio (teclado ou voz) aceita pelas variantes da cena (pechinchar a lanterna em جنيه com a Amira usando غالي أوي/آخر كلام, perguntar à Hoda onde fica o جامع com فين/جنب e cumprimentar o Omar com السلام عليكم pedindo a corrida até a mesquita), sem escolha guiada e sem ajuda na primeira tentativa.',
  exposicao: 'Clique na opção pronta, consulta à glosa ou resposta após a reformulação do morador.',
  exigeProducao: true,
}

const EVID_LEITURA_DIKKA: ChallengeDef['evidencia'] = {
  demonstrado: 'Identifica as pistas escritas em árabe egípcio (localização da شنطة sobre a دكة ao lado do كشري com a Hoda sem confundir com بنك, cumprimento matinal صباح الخير e relato da bolsa do banco com o Omar diante da rotina كل يوم e confirmação do lugar seguro على الترابيزة في الأوضة com a Amira) sem abrir a glosa nem recorrer à reformulação.',
  exposicao: 'Leitura com glosa aberta, escolha guiada assistida ou acerto depois da reformulação do morador.',
  exigeProducao: false,
}

const EVID_LEITURA_ROSHITTA: ChallengeDef['evidencia'] = {
  demonstrado: 'Identifica as pistas escritas em árabe egípcio sobre a روشتة da Sitt Zeinab para a صيدلية do Dr. Tarek (distinguindo صيدلية/دوا de بنك ao se oferecer com آسف, acompanhando o caminho da Hoda com فين/امشي على طول/يمين até o Largo do Khan e aceitando مية na casa da Amira com مفيش مشكلة) sem abrir a glosa nem recorrer à reformulação.',
  exposicao: 'Leitura com glosa aberta, escolha guiada assistida ou acerto depois da reformulação do morador.',
  exigeProducao: false,
}

const EVID_FALA_KORA: ChallengeDef['evidencia'] = {
  demonstrado: 'Produção própria em árabe egípcio (teclado ou voz) aceita pelas variantes da cena (cumprimentar o Omar com إزيك perguntando pela كورة na شارع perto da محطة, pedir à Sitt Zeinab o caminho de volta desde o سبيل com امشي على طول até a calçada شمال e contar à Hoda seus gostos com بحب الكورة والكشري ومابحبش الشاي), sem escolha guiada e sem ajuda na primeira tentativa.',
  exposicao: 'Clique na opção pronta, consulta à glosa ou resposta após a reformulação do morador.',
  exigeProducao: true,
}

export const DESAFIOS_CAIRO: ChallengeDef[] = [
  {
    id: 'cairo-fanus',
    v: CHALLENGE_SCHEMA,
    lang: 'arz',
    titulo: 'A lanterna da mesquita',
    modalidade: 'fala-livre',
    skill: 'fala',
    skillsSecundarias: ['escrita', 'leitura', 'vocabulario', 'gramatica'],
    mecanismo: 'Pechinchar uma lanterna pequena de cobre com a Amira no Largo do Khan em libras egípcias (غالي أوي! آخر كلام مية جنيه), perguntar à Hoda na Shari\' al-Muizz onde fica a mesquita do Complexo de Qalawun em relação à ahwa (الجامع فين؟ جنب القهوة؟) e cumprimentar o Omar na entrada sul do Suq al-Sagha para combinar a corrida de táxi até a mesquita (السلام عليكم! عايز أروح الجامع / حروح) por produção própria em árabe egípcio (teclado ou voz). Opções guiadas contam só como exposição; sem cobertura de áudio no Cairo, não há avaliação de escuta.',
    contexto: {
      quest: 'cairo-fanus',
      no: 'amira_fanus',
      nos: ['hoda_fanus', 'omar_fanus'],
      npc: 'amira',
      fimFlags: ['fanus:omar'],
      cena: "Da oficina da Amira no Largo do Khan à barraca de kushari da Hoda na Shari' al-Muizz e ao táxi do Omar na entrada sul do Suq al-Sagha.",
    },
    porNivel: {
      A1: {
        suporte: 'Romanização cairotina entre «» e glosa em português sempre visíveis; opções guiadas disponíveis como apoio de exposição.',
        complexidade: 'Pechinchar o preço da lanterna em libras (غالي أوي! آخر كلام مية جنيه), perguntar onde fica o جامع (الجامع فين؟ جنب القهوة؟) e cumprimentar pedindo o táxi (السلام عليكم! عايز أروح الجامع) em frases diretas.',
        assistPadrao: ['glosa', 'escolha-guiada'],
      },
      A2: {
        suporte: 'Tradução disponível ao tocar, sem romanização entre «» na glosa, e campo aberto para escrita ou fala em árabe egípcio.',
        complexidade: 'Combinar negociação em جنيه no Khan, localização relativa perto da قهوة na rua al-Muizz e pedido de corrida até جامع قلاوون reagindo ao futuro com حـ (حروح).',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda; campo aberto para produção própria em árabe egípcio (teclado ou microfone).',
        complexidade: 'Conduzir a pechincha da lanterna de cobre no Khan, acompanhar a localização do Complexo de Qalawun na calçada oeste da Shari\' al-Muizz e articular cumprimento, destino e entrega de táxi com o Omar.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_FALA_FANUS,
    assistPermitida: ASSIST_FALA,
    oportunidades: { fala: 3, escrita: 2, leitura: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['فانوس', 'جامع', 'جنيه', 'غالي أوي', 'آخر كلام', 'فين', 'جنب', 'السلام عليكم', 'حروح'],
    interesse: {
      id: 'interesse:cairo-lanterna',
      titulo: "Ofícios e caminhos da Shari' al-Muizz",
      detalhe: 'Pechinchar uma lanterna de cobre no Khan, localizar a mesquita do Complexo de Qalawun e combinar a entrega de táxi no Cairo.',
    },
  },
  {
    id: 'cairo-dikka',
    v: CHALLENGE_SCHEMA,
    lang: 'arz',
    titulo: 'A bolsa no banco',
    modalidade: 'leitura-identificar',
    skill: 'leitura',
    skillsSecundarias: ['fala', 'vocabulario', 'gramatica'],
    mecanismo: 'Ler as pistas escritas em árabe egípcio da Hoda, do Omar e da Amira para localizar a bolsa esquecida no banco de madeira da calçada distinguindo دكة de بنك (الشنطة على الدكة، جنب الكشري), cumprimentar o Omar relatando o achado enquanto ele explica a rotina diária da Amira (صباح الخير! عندي الشنطة من على الدكة / كل يوم بتفتح بدري) e aceitar a acolhida na sala da Amira deixando a bolsa protegida na mesa (مفيش مشكلة! الشنطة على الترابيزة في الأوضة). Sem cobertura de áudio no Cairo: a evidência entregue é textual (leitura e produção), nunca escuta.',
    contexto: {
      quest: 'cairo-dikka',
      no: 'hoda_dikka',
      nos: ['omar_dikka', 'amira_dikka'],
      npc: 'hoda',
      fimFlags: ['dikka:amira'],
      cena: "Da barraca de kushari da Hoda na Shari' al-Muizz à entrada sul do Suq al-Sagha com o Omar e à sala da Amira no Largo do Khan.",
    },
    porNivel: {
      A1: {
        suporte: 'Romanização cairotina entre «» e glosa em português sempre visíveis, com escolhas guiadas e seta até o morador.',
        complexidade: 'Distinguir دكة (banco de madeira) de بنك (banco de dinheiro) ao situar a شنطة, cumprimentar o Omar com صباح الخير e confirmar a bolsa na أوضة em frases curtas.',
        assistPadrao: ['glosa', 'seta'],
      },
      A2: {
        suporte: 'Sem romanização entre «» na glosa; tradução ao tocar e campo aberto para responder em árabe egípcio.',
        complexidade: 'Combinar preposições de lugar (على الدكة، جنب الكشري), relato do achado diante da rotina matinal (كل يوم بتفتح بدري) e confirmação na sala da Amira (على الترابيزة في الأوضة).',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda e campo aberto para leitura e formulação própria em árabe egípcio.',
        complexidade: 'Acompanhar pistas encadeadas sobre o cliente apressado do كشري, o embarque na estação Masr e a recepção da Amira (اتفضل / نورت / مفيش مشكلة) para guardar a bolsa em segurança até o dia seguinte.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_LEITURA_DIKKA,
    assistPermitida: ASSIST_LEITURA,
    oportunidades: { leitura: 3, fala: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['شنطة', 'دكة', 'كشري', 'صباح الخير', 'كل يوم', 'ترابيزة', 'أوضة', 'مفيش مشكلة'],
    interesse: {
      id: 'interesse:cairo-vizinhanca',
      titulo: 'Vizinhança e achados no Cairo antigo',
      detalhe: 'Localizar uma bolsa esquecida no banco da calçada, seguir pistas pelos vizinhos do mercado e devolvê-la em segurança.',
    },
  },
  {
    id: 'cairo-roshitta',
    v: CHALLENGE_SCHEMA,
    lang: 'arz',
    titulo: 'A receita da Sitt Zeinab',
    modalidade: 'leitura-identificar',
    skill: 'leitura',
    skillsSecundarias: ['fala', 'vocabulario', 'gramatica'],
    mecanismo: 'Ler as pistas escritas em árabe egípcio da Sitt Zeinab em frente ao sabil para distinguir a صيدلية do Dr. Tarek de بنك ao se oferecer para buscar a روشتة (آسف! حجيب الروشتة من عند هدى), confirmar com a Hoda na Shari\' al-Muizz e acompanhar as direções no imperativo até o Largo do Khan (فين الروشتة؟ وأروح لأميرة إزاي؟ / امشي على طول، لف يمين) e entregar a receita à Amira aceitando مية (اتفضلي الروشتة! ومفيش مشكلة، عايز مية). Sem cobertura de áudio no Cairo: a evidência entregue é textual (leitura e produção), nunca escuta.',
    contexto: {
      quest: 'cairo-roshitta',
      no: 'zeinab_roshitta',
      nos: ['hoda_roshitta', 'amira_roshitta'],
      npc: 'zeinab',
      fimFlags: ['roshitta:amira'],
      cena: "Da calçada oeste da Sitt Zeinab em frente ao Sabil-Kuttab de Katkhuda à barraca de kushari da Hoda na Shari' al-Muizz e à oficina da Amira no Largo do Khan.",
    },
    porNivel: {
      A1: {
        suporte: 'Romanização cairotina entre «» e glosa em português sempre visíveis, com escolhas guiadas e seta até o morador.',
        complexidade: 'Distinguir صيدلية e دوا de بنك ao se oferecer com آسف para buscar a روشتة, seguir o imperativo curto da Hoda (امشي على طول، يمين) e aceitar مية na Amira com مفيش مشكلة.',
        assistPadrao: ['glosa', 'seta'],
      },
      A2: {
        suporte: 'Tradução disponível ao tocar, sem romanização na glosa, e campo aberto para responder em árabe egípcio.',
        complexidade: 'Relacionar a receita médica à farmácia do Dr. Tarek (فيه صيدلية هنا), articular a pergunta pelo caminho até o Largo do Khan e aceitar a hospitalidade da Amira sem confundir مية com قهوة.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda e campo aberto para leitura e formulação própria em árabe egípcio.',
        complexidade: 'Acompanhar o recado completo entre o Sabil-Kuttab de Katkhuda, a barraca de kushari na calçada leste e o Largo do Khan, seguindo referências espaciais e a acolhida da Amira antes de ela levar a receita e água para a amiga.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_LEITURA_ROSHITTA,
    assistPermitida: ASSIST_LEITURA,
    oportunidades: { leitura: 3, fala: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['روشتة', 'صيدلية', 'دوا', 'آسف', 'فين', 'امشي', 'على طول', 'يمين', 'مية', 'مفيش مشكلة'],
    interesse: {
      id: 'interesse:cairo-cuidado',
      titulo: 'Cuidado e recados entre vizinhas no Cairo',
      detalhe: 'Ajudar a Sitt Zeinab a recuperar sua receita médica na rua al-Muizz seguindo o caminho até a amiga Amira no Largo do Khan.',
    },
  },
  {
    id: 'cairo-kora',
    v: CHALLENGE_SCHEMA,
    lang: 'arz',
    titulo: 'A bola da rua',
    modalidade: 'fala-livre',
    skill: 'fala',
    skillsSecundarias: ['escrita', 'leitura', 'vocabulario', 'gramatica'],
    mecanismo: 'Cumprimentar o Omar na entrada sul do Suq al-Sagha perto da estação Masr e perguntar sobre a كورة dos meninos na rua (إزيك! الكورة دي للعب في الشارع؟), pedir à Sitt Zeinab em frente ao سبيل o caminho de volta até a barraca da Hoda acompanhando o imperativo e a negação (أروح لهدى بالكورة إزاي؟ أمشي على طول؟ / على شمالك) e conversar com a Hoda sobre gostos de futebol, kushari e chá usando بحب e مابحبش (بحب الكورة والكشري، ومابحبش الشاي) por produção própria em árabe egípcio (teclado ou voz). Opções guiadas contam só como exposição; sem cobertura de áudio no Cairo, não há avaliação de escuta.',
    contexto: {
      quest: 'cairo-kora',
      no: 'omar_kora',
      nos: ['zeinab_kora', 'hoda_kora'],
      npc: 'omar',
      fimFlags: ['kora:hoda'],
      cena: "Da entrada sul do Suq al-Sagha com o Omar ao Sabil-Kuttab de Katkhuda com a Sitt Zeinab e de volta à barraca de kushari da Hoda na Shari' al-Muizz.",
    },
    porNivel: {
      A1: {
        suporte: 'Romanização cairotina entre «» e glosa em português sempre visíveis; opções guiadas disponíveis como apoio de exposição.',
        complexidade: 'Cumprimentar o Omar com إزيك perguntando pela كورة na شارع, pedir à Zeinab se segue reto (أمشي على طول؟) e expressar gostos simples com بحب e مابحبش na Hoda.',
        assistPadrao: ['glosa', 'escolha-guiada'],
      },
      A2: {
        suporte: 'Tradução disponível ao tocar, sem romanização na glosa, e campo aberto para escrita ou fala em árabe egípcio.',
        complexidade: 'Conectar o ponto perto da محطة مصر ao jogo perto do سبيل, acompanhar a orientação negativa de caminho (ماتلفش يمين، على شمالك) e responder à Hoda contrastando كورة e كشري com الشاي.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda; campo aberto para produção própria em árabe egípcio (teclado ou microfone).',
        complexidade: 'Conduzir a entrega da bola pelo eixo completo da Shari\' al-Muizz, negociando direção de volta ao sul com a Sitt Zeinab e formulando preferências e negação com ما…ش com naturalidade na barraca da Hoda.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_FALA_KORA,
    assistPermitida: ASSIST_FALA,
    oportunidades: { fala: 3, escrita: 2, leitura: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['كورة', 'إزيك', 'شارع', 'محطة', 'سبيل', 'امشي', 'على طول', 'شمال', 'كشري', 'بحب', 'مابحبش'],
    interesse: {
      id: 'interesse:cairo-rua',
      titulo: 'Jogo de rua e sabores da al-Muizz',
      detalhe: 'Levar a bola dos meninos do bairro desde o Suq al-Sagha passando pelo sabil até a barraca de kushari da Hoda.',
    },
  },
]

const QUEST_INFO: Record<string, { titulo: string; resumo: string; interesses: string[] }> = {
  'cairo-fanus': {
    titulo: 'A lanterna da mesquita',
    resumo: 'Pechinche uma lanterna de cobre no Khan com a Amira, pergunte à Hoda onde fica a mesquita do Complexo de Qalawun e combine a corrida de táxi com o Omar.',
    interesses: ['interesse:cairo-lanterna', 'mercado', 'caminho'],
  },
  'cairo-dikka': {
    titulo: 'A bolsa no banco',
    resumo: 'Ajude a Hoda a localizar a bolsa esquecida no banco da calçada, avise o Omar no Suq al-Sagha e deixe a bolsa em segurança na mesa da sala da Amira.',
    interesses: ['interesse:cairo-vizinhanca', 'vizinhanca', 'cotidiano'],
  },
  'cairo-roshitta': {
    titulo: 'A receita da Sitt Zeinab',
    resumo: 'Ofereça-se à Sitt Zeinab para buscar sua receita médica na barraca da Hoda, siga o caminho até o Largo do Khan e entregue-a à Amira aceitando água.',
    interesses: ['interesse:cairo-cuidado', 'servicos', 'caminho'],
  },
  'cairo-kora': {
    titulo: 'A bola da rua',
    resumo: 'Ajude o Omar a levar a bola das crianças do Suq al-Sagha até a Sitt Zeinab no sabil e feche a entrega conversando sobre gostos com a Hoda.',
    interesses: ['interesse:cairo-rua', 'cotidiano', 'gostos'],
  },
}

export const QUESTS_CAIRO: QuestDef[] = Object.entries(QUEST_INFO).map(([id, q]) => {
  const desafios = DESAFIOS_CAIRO.filter(d => d.contexto.quest === id)
  const oportunidades: QuestDef['oportunidades'] = {}
  for (const d of desafios) {
    for (const [k, v] of Object.entries(d.oportunidades ?? {})) {
      oportunidades[k as keyof typeof oportunidades] = (oportunidades[k as keyof typeof oportunidades] ?? 0) + (v ?? 0)
    }
  }
  return {
    id,
    v: CHALLENGE_SCHEMA,
    city: 'cairo',
    lang: 'arz',
    ...q,
    desafios,
    oportunidades,
    nivelSugerido: 'A1',
    bloqueadaPorNivel: false,
  }
})
