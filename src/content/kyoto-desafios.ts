// Desafios pedagógicos versionados de Kyoto · rua do templo (issue #926: 0 → 2 de 8).
// Nenhum desafio bloqueia por nível (`bloqueadaPorNivel: false`); cada um prevê oportunidades por habilidade
// e separa demonstração observável de exposição/ajuda.
// Honestidade de modalidade: não há arquivos .mp3 físicos de Kyoto em `public/voz/` hoje, portanto nenhum
// desafio declara `escuta-identificar`, `skill: 'escuta'`, `skillsSecundarias` com `'escuta'` ou
// `oportunidades.escuta > 0` (leitura textual não conta como escuta).
//
// Cobertura do currículo `ja` nos nós ancorados (declarados em `curriculo` nos arquivos de cena):
// - `kyoto-michi` (`src/content/kyoto-michi.ts`):
//   - `ren_michi`: ja.can.pedir-ajuda-com-japones, ja.gram.te-moraemasen-ka, ja.gram.kata, ja.lex.かんな, ja.lex.準備中, ja.lex.けずる
//   - `sato_michi`: ja.can.pedir-direcoes-a-pe, ja.gram.ikitai-n-desu-ga, ja.gram.te-direcoes, ja.lex.ATM, ja.lex.定休日, ja.lex.バス停
//   - `naoko_michi`: ja.can.pedir-direcoes-por-telefone, ja.gram.ikitai-n-desu-ga, ja.gram.ja-nakute, ja.lex.もしもし, ja.lex.ATM
// - `kyoto-shiki` (`src/content/kyoto-shiki.ts`):
//   - `aoi_shiki`: ja.can.falar-do-hobby-com-verbo, ja.gram.koto-desu, ja.gram.no-ga-suki, ja.gram.ga-dekimasu, ja.lex.お寺
//   - `yamada_shiki`: ja.can.dizer-estacao-preferida, ja.gram.ichiban, ja.gram.ni-naru, ja.can.entender-previsao-do-tempo, ja.gram.deshou, ja.lex.にぎやか, ja.lex.晴れ, ja.lex.季節
//   - `mika_shiki`: ja.can.convidar-por-experiencia, ja.gram.ta-koto-ga-aru, ja.gram.te-mitai, ja.lex.おちゃ
import { CHALLENGE_SCHEMA, type ChallengeDef, type QuestDef } from '../core/pedagogia.ts'

const ASSIST: ChallengeDef['assistPermitida'] = ['nenhuma', 'glosa', 'repetir', 'devagar', 'escolha-guiada', 'painel']

const EVID_LEITURA_MICHI: ChallengeDef['evidencia'] = {
  demonstrado: 'Identifica as pistas escritas em japonês (papel da plaina かんな/準備中, rota até バス停/ATM no dia anterior ao 定休日 e localização ao lado da estação no telefonema com もしもし) sem abrir a glosa nem recorrer à reformulação.',
  exposicao: 'Leitura com glosa aberta, escolha guiada assistida ou acerto depois da reformulação do morador.',
  exigeProducao: false,
}

const EVID_FALA_SHIKI: ChallengeDef['evidencia'] = {
  demonstrado: 'Produção própria em japonês (teclado ou voz) aceita pelas variantes da cena (hobby com verbo, estação preferida com motivo e experiência/vontade de viagem), sem escolha guiada e sem ajuda na primeira tentativa.',
  exposicao: 'Clique na opção pronta, consulta à glosa ou resposta após a reformulação do morador.',
  exigeProducao: true,
}

export const DESAFIOS_KYOTO: ChallengeDef[] = [
  {
    id: 'kyoto-michi',
    v: CHALLENGE_SCHEMA,
    lang: 'ja',
    titulo: 'O caminho da ferramenta',
    modalidade: 'leitura-identificar',
    skill: 'leitura',
    skillsSecundarias: ['fala', 'vocabulario', 'gramatica'],
    mecanismo: 'Ler as pistas em japonês do Ren, do Sato-san e da Naoko para pedir ajuda com a leitura/modo de usar da plaina (かんな / 使い方 / 〜てもらえませんか), confirmar a rota a pé até o ponto de ônibus (バス停) diante da placa de folga (定休日) e treinar um pedido de direções por telefone até o caixa eletrônico (もしもし / ATM / 〜に行きたいんですが / じゃなくて). Sem cobertura de áudio em Kyoto: a evidência entregue é textual (leitura e produção), nunca escuta.',
    contexto: {
      quest: 'kyoto-michi',
      no: 'ren_michi',
      nos: ['sato_michi', 'naoko_michi'],
      npc: 'ren',
      fimFlags: ['michi:naoko'],
      cena: 'Da loja de ferramentas (道具屋) com o Ren e o Sato-san até a alameda da Ninenzaka com a Naoko.',
    },
    porNivel: {
      A1: {
        suporte: 'Romaji Hepburn entre «» e tradução sempre visíveis, com escolhas guiadas e seta até o morador.',
        complexidade: 'Pedir ajuda com a plaina (教えてもらえませんか), confirmar o caminho ao バス停 (まっすぐ行って、左) e abrir o telefonema com もしもし em frases curtas.',
        assistPadrao: ['glosa', 'seta'],
      },
      A2: {
        suporte: 'Sem romaji na glosa; tradução ao tocar e campo aberto para responder em japonês.',
        complexidade: 'Combinar leitura de avisos (準備中, 定休日), pergunta polida com 〜に行きたいんですが e distinção espacial com じゃなくて (中じゃなくて、横).',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda e campo aberto para leitura e formulação própria em japonês (kana e kanji).',
        complexidade: 'Acompanhar explicações encadeadas sobre o papel antigo da plaina (木をけずる道具), direção contínua até a estação e confirmação polida por telefone com a Naoko.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_LEITURA_MICHI,
    assistPermitida: ASSIST,
    oportunidades: { leitura: 3, fala: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['かんな', '準備中', 'けずる', 'バス停', '定休日', 'ATM', 'もしもし'],
    interesse: {
      id: 'interesse:kyoto-ferramentas',
      titulo: 'Caminho e oficinas de Higashiyama',
      detalhe: 'Ler instruções de ferramentas tradicionais, confirmar trajetos a pé e pedir direções por telefone em Kyoto.',
    },
  },
  {
    id: 'kyoto-shiki',
    v: CHALLENGE_SCHEMA,
    lang: 'ja',
    titulo: 'As estações do templo',
    modalidade: 'fala-livre',
    skill: 'fala',
    skillsSecundarias: ['escrita', 'leitura', 'vocabulario', 'gramatica'],
    mecanismo: 'Contar à Aoi o próprio hobby com verbo e habilidades (趣味は〜することです / 〜のが好きです / ができます), escolher a estação preferida no jardim do templo com o Yamada-san comentando a previsão do tempo (いちばん / になります / 晴れ / でしょう) e trocar experiências e vontades de viagem com a Mika (〜たことがあります / 〜てみたい) por produção própria em japonês (teclado ou voz). Opções guiadas contam só como exposição.',
    contexto: {
      quest: 'kyoto-shiki',
      no: 'aoi_shiki',
      nos: ['yamada_shiki', 'mika_shiki'],
      npc: 'aoi',
      fimFlags: ['shiki:mika'],
      cena: 'Do banco perto do templo com a Aoi ao pátio do templo com o zelador Yamada-san e à conversa sobre viagens com a Mika.',
    },
    porNivel: {
      A1: {
        suporte: 'Romaji Hepburn entre «» e tradução sempre visíveis; opções guiadas disponíveis como apoio de exposição.',
        complexidade: 'Dizer o hobby com ことです, escolher a estação com いちばん好きです e expressar vontade com てみたいです em frases diretas.',
        assistPadrao: ['glosa', 'escolha-guiada'],
      },
      A2: {
        suporte: 'Tradução disponível ao tocar, sem romaji na glosa, e campo aberto para escrita ou fala em japonês.',
        complexidade: 'Combinar hobby e língua (少し日本語ができます), justificar a estação com きれいになりますから e conectar experiência (見たことがあります) ao desejo de ir ao 温泉.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Sem tradução automática; campo aberto para produção própria em japonês (teclado ou microfone).',
        complexidade: 'Encadear gostos e capacidade com 〜のが好きで, reagir à previsão (晴れ/にぎやかになります) com justificativa completa e formular planos combinando jardim, 温泉 e おちゃ.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_FALA_SHIKI,
    assistPermitida: ASSIST,
    oportunidades: { fala: 3, escrita: 2, leitura: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['お寺', '晴れ', '季節', 'にぎやか', 'おちゃ'],
    interesse: {
      id: 'interesse:kyoto-estacoes',
      titulo: 'Estações e passeios no templo',
      detalhe: 'Conversar sobre hobbies, escolher a estação favorita no templo e trocar experiências de viagem e fontes termais.',
    },
  },
]

const QUEST_INFO: Record<string, { titulo: string; resumo: string; interesses: string[] }> = {
  'kyoto-michi': {
    titulo: 'O caminho da ferramenta',
    resumo: 'Peça ajuda ao Ren com o papel da plaina, confirme o caminho até o ponto de ônibus com o Sato-san e peça direções por telefone até o caixa eletrônico com a Naoko.',
    interesses: ['interesse:kyoto-ferramentas', 'caminho', 'cotidiano'],
  },
  'kyoto-shiki': {
    titulo: 'As estações do templo',
    resumo: 'Conte seu hobby à Aoi, diga ao Yamada-san de qual estação mais gosta no templo e troque experiências e desejos de viagem com a Mika.',
    interesses: ['interesse:kyoto-estacoes', 'cultura', 'viagem'],
  },
}

export const QUESTS_KYOTO: QuestDef[] = Object.entries(QUEST_INFO).map(([id, q]) => {
  const desafios = DESAFIOS_KYOTO.filter(d => d.contexto.quest === id)
  const oportunidades: QuestDef['oportunidades'] = {}
  for (const d of desafios) {
    for (const [k, v] of Object.entries(d.oportunidades ?? {})) {
      oportunidades[k as keyof typeof oportunidades] = (oportunidades[k as keyof typeof oportunidades] ?? 0) + (v ?? 0)
    }
  }
  return {
    id,
    v: CHALLENGE_SCHEMA,
    city: 'kyoto',
    lang: 'ja',
    ...q,
    desafios,
    oportunidades,
    nivelSugerido: 'A1',
    bloqueadaPorNivel: false,
  }
})
