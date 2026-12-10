// Desafios pedagógicos versionados de Cairo · Shari' al-Muizz (issue #986: 0 → 2; issue #1038: 2 → 4; issue #1048: 4 → 6; issue #1053: 6 → 8 de 8).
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
// - `cairo-balah` (`src/content/cairo-balah.ts`):
//   - `zeinab_balah`: arz.lex.بلح, arz.lex.موز, arz.lex.كيلو, arz.lex.جنيه, arz.can.fazer-compras-no-mercado, arz.gram.aayiz, arz.can.perguntar-preco, arz.gram.kam
//   - `amira_balah`: arz.lex.بلح, arz.lex.كتاب, arz.can.nomear-objetos, arz.gram.da-di, arz.can.falar-de-pertences, arz.gram.bitaa
//   - `omar_balah`: arz.lex.بلح, arz.lex.موز, arz.lex.كيلو, arz.lex.جنيه, arz.can.perguntar-preco, arz.can.fazer-compras-no-mercado, arz.gram.aayiz, arz.gram.kam
// - `cairo-tilifon` (`src/content/cairo-tilifon.ts`):
//   - `omar_tilifon`: arz.lex.تليفون, arz.lex.ساعة, arz.can.dar-numeros, arz.can.marcar-horario, arz.gram.kam
//   - `zeinab_tilifon`: arz.lex.تليفون, arz.lex.كراسة, arz.lex.ساعة, arz.can.nomear-objetos, arz.gram.da-di, arz.can.falar-de-pertences, arz.gram.bitaa
//   - `hoda_tilifon`: arz.lex.تليفون, arz.lex.ساعة, arz.can.marcar-horario, arz.gram.kam, arz.can.falar-de-pertences, arz.gram.bitaa
// - `cairo-dawa` (`src/content/cairo-dawa.ts`):
//   - `amira_dawa`: arz.lex.صيدلية, arz.lex.دوا, arz.lex.مية, arz.lex.شاي, arz.can.perguntar-por-servicos, arz.gram.fih, arz.can.falar-do-trabalho, arz.can.visitar-e-convidar, arz.can.oferecer-e-aceitar
//   - `zeinab_dawa`: arz.lex.صيدلية, arz.lex.دوا, arz.lex.مية, arz.can.perguntar-caminho, arz.gram.imperativo, arz.gram.preposicoes-de-lugar
//   - `hoda_dawa`: arz.lex.دوا, arz.lex.مية, arz.lex.شاي, arz.can.pedir-comida, arz.can.falar-de-gostos, arz.gram.negacao-ma-sh
// - `cairo-mahatta` (`src/content/cairo-mahatta.ts`):
//   - `zeinab_mahatta`: arz.lex.محطة, arz.lex.شارع, arz.lex.سبيل, arz.can.apresentar-se, arz.gram.nisba, arz.gram.pronomes, arz.can.perguntar-onde-fica, arz.gram.fen, arz.gram.preposicoes-de-lugar, arz.can.perguntar-caminho, arz.gram.imperativo
//   - `omar_mahatta`: arz.lex.محطة, arz.lex.شارع, arz.can.pedir-servico, arz.gram.futuro-ha, arz.can.falar-de-habitos, arz.gram.bi-presente
//   - `amira_mahatta`: arz.lex.محطة, arz.lex.شارع, arz.can.apresentar-se, arz.gram.nisba, arz.can.visitar-e-convidar, arz.can.oferecer-e-aceitar, arz.can.negociar-no-khan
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

const EVID_FALA_BALAH: ChallengeDef['evidencia'] = {
  demonstrado: 'Produção própria em árabe egípcio (teclado ou voz) aceita pelas variantes da cena (combinar com a Sitt Zeinab um كيلو بلح وموز perguntando بكام الكيلو em جنيه, nomear o كتاب na ترابيزة da Amira com إيه ده e perguntar a posse das tâmaras com بتاع مين e confirmar com o Omar كيلو موز بعشرين جنيه وكيلو بلح), sem escolha guiada e sem ajuda na primeira tentativa.',
  exposicao: 'Clique na opção pronta, consulta à glosa ou resposta após a reformulação do morador.',
  exigeProducao: true,
}

const EVID_LEITURA_TILIFON: ChallengeDef['evidencia'] = {
  demonstrado: 'Identifica as pistas escritas em árabe egípcio sobre o تليفون consertado pelo Karim (passando ao Omar o رقم inicial واحد اتنين تلاتة e o horário الساعة تلاتة ونص sem confundir o motorista com técnico, reconhecendo a كراسة do Karim com a Sitt Zeinab em frente ao سبيل sem confundir com شنطة e avisando a Hoda do horário de retirada às تلاتة ونص sem pedir chá) sem abrir a glosa nem recorrer à reformulação.',
  exposicao: 'Leitura com glosa aberta, escolha guiada assistida ou acerto depois da reformulação do morador.',
  exigeProducao: false,
}

const EVID_LEITURA_DAWA: ChallengeDef['evidencia'] = {
  demonstrado: 'Identifica as pistas escritas em árabe egípcio sobre o دوا do Dr. Tarek (aceitando مية e شاي na salinha da Amira com مفيش مشكلة sem pedir قهوة no بنك, confirmando com a Sitt Zeinab o caminho reto ورا الصيدلية sem virar no banco e pedindo um طبق كشري e الحساب na barraca da Hoda sem pedir chá) sem abrir a glosa nem recorrer à reformulação.',
  exposicao: 'Leitura com glosa aberta, escolha guiada assistida ou acerto depois da reformulação do morador.',
  exigeProducao: false,
}

const EVID_FALA_MAHATTA: ChallengeDef['evidencia'] = {
  demonstrado: 'Produção própria em árabe egípcio (teclado ou voz) aceita pelas variantes da cena (apresentar-se à Sitt Zeinab como برازيلي perto do سبيل perguntando onde fica o Omar e como ir até ele, combinar com o Omar táxi até محطة مصر e تذكرة قطر usando حروح بدري e conduzir com a Amira a pechincha bem-humorada do فانوس com غالي أوي/آخر كلام e نورتي), sem escolha guiada e sem ajuda na primeira tentativa.',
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
  {
    id: 'cairo-balah',
    v: CHALLENGE_SCHEMA,
    lang: 'arz',
    titulo: 'As tâmaras da Nadia',
    modalidade: 'fala-livre',
    skill: 'fala',
    skillsSecundarias: ['escrita', 'leitura', 'vocabulario', 'gramatica'],
    mecanismo: 'Encomendar com a Sitt Zeinab em frente ao Sabil-Kuttab de Katkhuda um quilo de tâmaras e bananas da banca da Nadia perguntando o preço em libras (عايز كيلو بلح وموز. بكام الكيلو؟), nomear o livro sobre a mesa na salinha da Amira no Largo do Khan perguntando de quem são as tâmaras (إيه ده؟ ده كتاب، والبلح ده بتاع مين؟) e confirmar com o Omar na entrada sul do Suq al-Sagha o quilo de bananas a vinte libras e o quilo de tâmaras (عايز كيلو موز بعشرين جنيه وكيلو بلح.) por produção própria em árabe egípcio (teclado ou voz). Opções guiadas contam só como exposição; sem cobertura de áudio no Cairo, não há avaliação de escuta.',
    contexto: {
      quest: 'cairo-balah',
      no: 'zeinab_balah',
      nos: ['amira_balah', 'omar_balah'],
      npc: 'zeinab',
      fimFlags: ['balah:omar'],
      cena: "Da calçada oeste da Sitt Zeinab em frente ao Sabil-Kuttab de Katkhuda à salinha da Amira no Largo do Khan e à entrada sul do Suq al-Sagha com o Omar.",
    },
    porNivel: {
      A1: {
        suporte: 'Romanização cairotina entre «» e glosa em português sempre visíveis; opções guiadas disponíveis como apoio de exposição.',
        complexidade: 'Pedir um quilo de بلح e موز com عايز e بكام em جنيه com a Sitt Zeinab, apontar o كتاب com إيه ده e perguntar بتاع مين na Amira e confirmar كيلو موز بعشرين جنيه com o Omar em frases diretas.',
        assistPadrao: ['glosa', 'escolha-guiada'],
      },
      A2: {
        suporte: 'Tradução disponível ao tocar, sem romanização na glosa, e campo aberto para escrita ou fala em árabe egípcio.',
        complexidade: 'Combinar quantidades e preços da banca da Nadia em frente ao Qalawun (عشرين جنيه للكيلو), posse com بتاع/بتاعي sobre a ترابيزة da Amira e confirmação do pedido completo para entrega pelo Omar.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda; campo aberto para produção própria em árabe egípcio (teclado ou microfone).',
        complexidade: 'Articular a encomenda inteira de tâmaras egípcias e bananas pelo eixo do mercado, distinguindo o preço justo em جنيه, nomeando objetos e pertences na visita à Amira e fechando o cálculo de entrega com o Omar.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_FALA_BALAH,
    assistPermitida: ASSIST_FALA,
    oportunidades: { fala: 3, escrita: 2, leitura: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['بلح', 'موز', 'كيلو', 'جنيه', 'عايز', 'كام', 'إيه ده', 'كتاب', 'بتاع', 'ترابيزة'],
    interesse: {
      id: 'interesse:cairo-mercado',
      titulo: 'Frutas, preços e visitas na al-Muizz',
      detalhe: 'Combinar a encomenda de tâmaras e bananas da Nadia em libras egípcias entre a Sitt Zeinab, a Amira e o Omar.',
    },
  },
  {
    id: 'cairo-tilifon',
    v: CHALLENGE_SCHEMA,
    lang: 'arz',
    titulo: 'O celular do Karim',
    modalidade: 'leitura-identificar',
    skill: 'leitura',
    skillsSecundarias: ['fala', 'vocabulario', 'gramatica'],
    mecanismo: 'Ler as pistas escritas em árabe egípcio do Omar no Suq al-Sagha para informar os três primeiros dígitos e o horário marcado na bancada do Karim sem confundir o motorista com técnico (الرقم بيبدأ بواحد اتنين تلاتة، والساعة تلاتة ونص.), identificar com a Sitt Zeinab em frente ao sabil a كراسة de horários do Karim distinguindo-a de شنطة para descobrir de quem é o celular pronto (إيه ده؟ دي كراسة كريم، والتليفون بتاع مين؟) e avisar a Hoda na barraca de kushari que o celular dela fica pronto às três e meia (التليفون بتاعك جاهز عند كريم الساعة تلاتة ونص.). Sem cobertura de áudio no Cairo: a evidência entregue é textual (leitura e produção), nunca escuta.',
    contexto: {
      quest: 'cairo-tilifon',
      no: 'omar_tilifon',
      nos: ['zeinab_tilifon', 'hoda_tilifon'],
      npc: 'omar',
      fimFlags: ['tilifon:hoda'],
      cena: "Da entrada sul do Suq al-Sagha com o Omar ao Sabil-Kuttab de Katkhuda com a Sitt Zeinab e à barraca de kushari da Hoda em frente à ahwa.",
    },
    porNivel: {
      A1: {
        suporte: 'Romanização cairotina entre «» e glosa em português sempre visíveis, com escolhas guiadas e seta até o morador.',
        complexidade: 'Reconhecer os números واحد اتنين تلاتة e a hora الساعة تلاتة ونص com o Omar, distinguir كراسة de شنطة com a Sitt Zeinab e avisar a Hoda do horário sem pedir chá.',
        assistPadrao: ['glosa', 'seta'],
      },
      A2: {
        suporte: 'Tradução disponível ao tocar, sem romanização na glosa, e campo aberto para responder em árabe egípcio.',
        complexidade: 'Conectar o número e horário do conserto do Karim (الساعة كام / الساعة تلاتة ونص) à anotação na كراسة da Sitt Zeinab e confirmar a posse (التليفون بتاعك) para a Hoda.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda e campo aberto para leitura e formulação própria em árabe egípcio.',
        complexidade: 'Acompanhar o recado completo entre o Suq al-Sagha, o caderno de horários junto ao سبيل e a barraca da Hoda, integrando números, marcação de hora exata e posse com بتاع/بتاعك sem recorrer à glosa.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_LEITURA_TILIFON,
    assistPermitida: ASSIST_LEITURA,
    oportunidades: { leitura: 3, fala: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['تليفون', 'رقم', 'ساعة', 'كام', 'كراسة', 'إيه ده', 'بتاع', 'سبيل', 'شكرا'],
    interesse: {
      id: 'interesse:cairo-horarios',
      titulo: 'Números, horários e recados do bairro',
      detalhe: 'Conferir o número e o horário do celular consertado pelo Karim passando pelo Omar e pela Sitt Zeinab até avisar a Hoda.',
    },
  },
  {
    id: 'cairo-dawa',
    v: CHALLENGE_SCHEMA,
    lang: 'arz',
    titulo: 'O remédio do Dr. Tarek',
    modalidade: 'leitura-identificar',
    skill: 'leitura',
    skillsSecundarias: ['fala', 'vocabulario', 'gramatica'],
    mecanismo: 'Ler as pistas escritas em árabe egípcio da Amira no Largo do Khan para aceitar água e chá acompanhando o remédio do Dr. Tarek sem confundir a farmácia com بنك nem pedir café (مفيش مشكلة! عايز مية للدوا وشاي.), confirmar com a Sitt Zeinab em frente ao sabil o caminho reto ao sul passando atrás da farmácia (أمشي ورا الصيدلية ولا ألف يمين أو شمال؟ / امشي على طول ورا الصيدلية) e pedir à Hoda um prato quente de kushari e a conta antes do remédio sem pedir chá (عايز طبق كشري، بحب الكشري. الحساب لو سمحتي.). Sem cobertura de áudio no Cairo: a evidência entregue é textual (leitura e produção), nunca escuta.',
    contexto: {
      quest: 'cairo-dawa',
      no: 'amira_dawa',
      nos: ['zeinab_dawa', 'hoda_dawa'],
      npc: 'amira',
      fimFlags: ['dawa:hoda'],
      cena: "Da salinha da Amira no Largo do Khan ao Sabil-Kuttab de Katkhuda com a Sitt Zeinab e à barraca de kushari da Hoda em frente à ahwa.",
    },
    porNivel: {
      A1: {
        suporte: 'Romanização cairotina entre «» e glosa em português sempre visíveis, com escolhas guiadas e seta até o morador.',
        complexidade: 'Aceitar مية e شاي para o دوا com مفيش مشكلة na Amira sem pedir قهوة no بنك, confirmar o caminho ورا الصيدلية com a Sitt Zeinab e pedir طبق كشري e الحساب na Hoda em frases diretas.',
        assistPadrao: ['glosa', 'seta'],
      },
      A2: {
        suporte: 'Tradução disponível ao tocar, sem romanização na glosa, e campo aberto para responder em árabe egípcio.',
        complexidade: 'Relacionar a orientação da صيدلية do Dr. Tarek (الدوا مع مية بعد الأكل) ao imperativo reto da Zeinab (امشي على طول ورا الصيدلية) e ao contraste de gostos com ما…ش na barraca da Hoda.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda e campo aberto para leitura e formulação própria em árabe egípcio.',
        complexidade: 'Acompanhar todo o percurso de cuidado entre o Largo do Khan, o Sabil-Kuttab de Katkhuda e a barraca de kushari em frente à ahwa, integrando hospitalidade, referências espaciais e pedido com conta sem recorrer à glosa.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_LEITURA_DAWA,
    assistPermitida: ASSIST_LEITURA,
    oportunidades: { leitura: 3, fala: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['صيدلية', 'دوا', 'مية', 'شاي', 'مفيش مشكلة', 'ورا', 'امشي', 'على طول', 'كشري', 'طبق', 'الحساب'],
    interesse: {
      id: 'interesse:cairo-remedio',
      titulo: 'Farmácia, cuidado e comida quente na al-Muizz',
      detalhe: 'Acompanhar o remédio do Dr. Tarek passando pela água e chá da Amira, pelo caminho da Sitt Zeinab e pelo prato de kushari da Hoda.',
    },
  },
  {
    id: 'cairo-mahatta',
    v: CHALLENGE_SCHEMA,
    lang: 'arz',
    titulo: 'Da estação Masr ao Largo do Khan',
    modalidade: 'fala-livre',
    skill: 'fala',
    skillsSecundarias: ['escrita', 'leitura', 'vocabulario', 'gramatica'],
    mecanismo: 'Apresentar-se à Sitt Zeinab em frente ao Sabil-Kuttab de Katkhuda dizendo que veio do Brasil e perguntar onde fica o Omar e como ir até ele desde a شارع المعز (أنا من البرازيل. عمر فين وأروح له إزاي؟), combinar com o Omar na entrada sul do Suq al-Sagha táxi até محطة مصر e passagem de trem para Alexandria usando o futuro com حـ diante da rotina matinal dele (عايز أروح المحطة بالتاكسي وتذكرة قطر. حروح بدري!) e fechar na salinha da Amira no Largo do Khan uma pechincha bem-humorada de lanterna de cobre antes da viagem (غالي أوي! آخر كلام كام؟ مفيش مشكلة، نورتي!) por produção própria em árabe egípcio (teclado ou voz). Opções guiadas contam só como exposição; sem cobertura de áudio no Cairo, não há avaliação de escuta.',
    contexto: {
      quest: 'cairo-mahatta',
      no: 'zeinab_mahatta',
      nos: ['omar_mahatta', 'amira_mahatta'],
      npc: 'zeinab',
      fimFlags: ['mahatta:amira'],
      cena: "Da calçada oeste da Sitt Zeinab em frente ao Sabil-Kuttab de Katkhuda à entrada sul do Suq al-Sagha com o Omar e à oficina da Amira no Largo do Khan.",
    },
    porNivel: {
      A1: {
        suporte: 'Romanização cairotina entre «» e glosa em português sempre visíveis; opções guiadas disponíveis como apoio de exposição.',
        complexidade: 'Dizer sua origem (أنا من البرازيل) perguntando عمر فين para a Sitt Zeinab, pedir تاكسي até a محطة e تذكرة قطر com حروح بدري ao Omar e pechinchar o فانوس com غالي أوي e آخر كلام na Amira.',
        assistPadrao: ['glosa', 'escolha-guiada'],
      },
      A2: {
        suporte: 'Tradução disponível ao tocar, sem romanização na glosa, e campo aberto para escrita ou fala em árabe egípcio.',
        complexidade: 'Combinar apresentação com nisba (برازيلي) e direções a partir do سبيل na شارع المعز, contratação de transporte e passagem a cinquenta libras reagindo à rotina com بـ do Omar e negociação cordial com acolhimento (نورت) no Khan.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda; campo aberto para produção própria em árabe egípcio (teclado ou microfone).',
        complexidade: 'Conduzir a travessia completa da chegada pela estação Masr até o Largo do Khan, articulando origem, orientação espacial, reserva de táxi e trem para Alexandria e pechincha bem-humorada de lembrança em árabe egípcio natural.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_FALA_MAHATTA,
    assistPermitida: ASSIST_FALA,
    oportunidades: { fala: 3, escrita: 2, leitura: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['محطة', 'شارع', 'سبيل', 'برازيلي', 'فين', 'تاكسي', 'تذكرة', 'قطر', 'حروح', 'بدري', 'فانوس', 'غالي أوي', 'آخر كلام', 'نورت'],
    interesse: {
      id: 'interesse:cairo-viagem',
      titulo: 'Chegada pela estação Masr e travessia da al-Muizz',
      detalhe: 'Apresentar-se à Sitt Zeinab no sabil, combinar táxi e trem com o Omar e fechar uma pechincha bem-humorada com a Amira no Largo do Khan.',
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
  'cairo-balah': {
    titulo: 'As tâmaras da Nadia',
    resumo: 'Combine com a Sitt Zeinab a encomenda de tâmaras e bananas da Nadia em libras, identifique o livro e as tâmaras na salinha da Amira e confirme o pedido com o Omar no Suq al-Sagha.',
    interesses: ['interesse:cairo-mercado', 'mercado', 'pertences'],
  },
  'cairo-tilifon': {
    titulo: 'O celular do Karim',
    resumo: 'Passe ao Omar o número e o horário combinados com o Karim, confira o caderno de horários com a Sitt Zeinab no sabil e avise a Hoda que o celular dela fica pronto às três e meia.',
    interesses: ['interesse:cairo-horarios', 'servicos', 'horarios'],
  },
  'cairo-dawa': {
    titulo: 'O remédio do Dr. Tarek',
    resumo: 'Aceite água e chá na salinha da Amira para acompanhar o remédio do Dr. Tarek, confirme o caminho com a Sitt Zeinab em frente ao sabil e peça um prato de kushari com a conta na Hoda.',
    interesses: ['interesse:cairo-remedio', 'servicos', 'comida'],
  },
  'cairo-mahatta': {
    titulo: 'Da estação Masr ao Largo do Khan',
    resumo: 'Apresente-se à Sitt Zeinab no sabil e peça o caminho até o Omar, combine táxi para a estação Masr e passagem de trem a cinquenta libras e pechinche uma lanterna com a Amira no Largo do Khan.',
    interesses: ['interesse:cairo-viagem', 'caminho', 'mercado'],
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
