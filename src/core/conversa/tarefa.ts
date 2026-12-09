// Motor comum das 5 fases de missão-tarefa comunicativa (sem DOM, sem rede, sem referência a cidades).
// O molde é dado neutro (vale para todos os idiomas e níveis A1/A2/B1); a cidade fornece apenas dados
// em `InstanciaTarefa` referenciando o molde por `moldeId` (compatível com validar-fronteiras.ts).
// O modelo escreve a conversa; o jogo decide a consequência, a qualidade do prêmio e a evidência honesta.
import type { ItemCurriculo } from '../curriculo.ts'
import type { ListaAlvo } from '../lista-alvo.ts'
import { termoAlvo } from '../lista-alvo.ts'
import type { Reward, RpgCatalog } from '../rpg.ts'
import type { CityContent, Level } from '../types.ts'
import { normalizeTerm, saveWord, type SaveWordInput, type VocabEntry, type VocabStore } from '../vocab.ts'
import { contemFrase } from './adaptacao.ts'
import { contemPalavras, ehLatino, normalizar, normalizarLatino } from './escrita.ts'
import { acharItens, APOIO_POR_FUNCAO_AJUDA, nivelAutonomo, type RegistroAprendizado } from './motor.ts'
import type { AjudasDoTurno, CanalEvidencia, Evidencia, Fala, Ficha } from './tipos.ts'

export const TAREFAS_SCHEMA = 1 as const

export type RotaTipo = 'completa' | 'curta' | 'minima'
export const ROTAS_TAREFA: readonly RotaTipo[] = ['completa', 'curta', 'minima']

export type PremioQualidade = 'sozinho' | 'comAjuda' | 'semNotar'
export const QUALIDADES_TAREFA: readonly PremioQualidade[] = ['sozinho', 'comAjuda', 'semNotar']

export type FaseTarefa = 'gancho' | 'mentor' | 'fazer' | 'fechamento' | 'reencontro' | 'concluida'

/** Subetapas possíveis durante a fase `fazer`. */
export type EtapaFazerTarefa = 'pedido' | 'troco' | 'variacao' | 'concluida'

/** Subetapas possíveis durante a fase `fechamento`. */
export type FechamentoEtapaTarefa = 'conversa' | 'resumo'

/** Elemento trocado na variação comunicativa dentro de `fazer` (T-20). */
export type ElementoVariacaoTarefa = 'cor' | 'quantidade' | 'horario' | (string & {})

/** Etapas em que um item de aparte do professor pode ser associado. */
export type EtapaAparteTarefa = 'pedido' | 'troco' | 'variacao' | 'fechamento' | 'reencontro'

export type PapelExpressaoTarefa =
  | 'pedido-completa'
  | 'pedido-curta'
  | 'pedido-minima'
  | 'preco'
  | 'troco'
  | 'apoio'
  | 'reencontro'

export type IntencaoTarefa = 'pedido' | 'preco' | 'troco' | 'variacao' | 'pos_problema' | 'ajuda' | 'reencontro'

/** Variação opcional dentro de `fazer` (T-20): troca um elemento para testar recuperação na história. */
export interface VariacaoTarefa {
  /** Elemento trocado (`'cor'`, `'quantidade'`, `'horario'` ou texto livre). */
  elemento: ElementoVariacaoTarefa
  /** Situação curta em português explicando a mudança na história. */
  situacao: string
  /** Fala do morador pedindo novamente com a mudança (nunca diz "errado"). */
  fala: Fala
  /** Formulações/alternativas aceitas no idioma-alvo (string ou Fala completa). */
  aceita: (string | Fala)[]
  /** Resposta curta do morador no modo local quando o jogador conclui a variação (opcional). */
  respostaLocal?: Fala
  /** Reformulação simples ao hesitar na variação — nunca diz "errado" (opcional; cai em `fala`). */
  reformula?: Fala
  /** Ids opcionais de currículo praticados nesta variação. */
  curriculo?: string[]
  /**
   * Momento em que a variação entra na fase `fazer`:
   * - `'apos_obstaculo'` (padrão quando há obstáculo de troco): pedido → troco → variação → fechamento;
   * - `'apos_pedido'`: pedido → variação → (troco, se houver) → fechamento.
   */
  momento?: 'apos_pedido' | 'apos_obstaculo'
}

/** Conversa depois do problema na fase `fechamento` (T-20): o morador não encerra cedo. */
export interface ConversaPosProblemaTarefa {
  /** Assunto seguinte puxado pelo morador (em português). */
  assunto: string
  /** Fala inicial do morador puxando o assunto seguinte com expressões recém-ensinadas. */
  fala: Fala
  /** Expressões esperadas/sugeridas para o jogador reusar na continuação (string ou Fala). */
  expressoesEsperadas: (string | Fala)[]
  /** Recapitulação no personagem entregue ao concluir o fechamento. */
  respostaEncerramento: Fala
  /** Número mínimo de turnos do jogador antes de concluir (padrão: 1). */
  minimoTurnos?: number
  /** Ids opcionais de currículo praticados nesta continuação. */
  curriculo?: string[]
}

/** Item de aparte do professor (Canal 2, compatível com `RespostaNpc.ensino` da #819, sem teto de palavras). */
export interface AparteProfessorItem extends Fala {
  /** Explicação didática (variações naturais, regra/trocas ou nota cultural), sem teto de palavras. */
  nota: string
  /** Etapa opcional em que este aparte se aplica (omitido = geral da tarefa). */
  etapa?: EtapaAparteTarefa
}

/** Uma das 3 rotas comunicativas obrigatórias (completa, curta, mínima com apontar + palavra curta). */
export interface RotaTarefa {
  tipo: RotaTipo
  /** Fala de referência da rota no idioma da cidade. */
  fala: Fala
  /** Na rota mínima, gesto de apontar é obrigatório (`apontar: true`). */
  apontar?: boolean
  /** Palavra curta dita junto do gesto de apontar (usada na rota mínima). */
  palavraCurta?: string
  /** Orientação curta em português para a interface. */
  descricaoPt?: string
  /** Formulações adicionais aceitas diretamente nesta rota. */
  aceita?: string[]
  /** Ids do currículo ligados a esta rota. */
  curriculo?: string[]
}

/** Expressão ensinada na fase do mentor (6–10 por tarefa). */
export interface ExpressaoTarefa extends Fala {
  id?: string
  audioClipId?: string
  papel?: PapelExpressaoTarefa
  rota?: RotaTipo
  /** Ids do currículo que esta expressão pratica. */
  curriculo: string[]
  /** Lemas da lista-alvo do nível cobertos por esta expressão (validados contra lista-alvo). */
  alvosLista: string[]
}

/** Formulação alternativa válida para pedido, pergunta de preço ou conferência de troco. */
export interface AlternativaValida extends Fala {
  intencao: IntencaoTarefa
  rota?: RotaTipo
  apontar?: boolean
  curriculo?: string[]
  variantes?: string[]
}

/** Consequência e recompensa de um desfecho da tarefa (`sozinho` > `comAjuda` > `semNotar`). */
export interface PremioTarefa {
  qualidade: PremioQualidade
  /** Descrição em português do desfecho decidido pelo jogo. */
  descricaoPt: string
  /** Fala do morador (ou de quem deu o gancho no caso `semNotar`). */
  fala: Fala
  /** Recompensa RPG opcional (XP, item de cortesia, dinheiro, amizade, stat). */
  reward?: Reward
  /** Troco final que fica com o jogador, em centavos. */
  trocoCentavos?: number
  /** Morador que comenta depois, quando o jogador não nota o erro no balcão. */
  comentaNpc?: string
  /** Pontuação relativa explícita opcional (`sozinho` > `comAjuda` > `semNotar`). */
  pontuacao?: number
}

/** Retorno agendado das expressões da tarefa com outro morador nas missões seguintes. */
export interface ReencontroTarefa {
  npc: string
  situacao: string
  fala: Fala
  /** Expressões ou ids do currículo que voltam na boca deste morador. */
  expressoes: string[]
  /** Ids do currículo explicitamente associados (validados quando informados). */
  curriculo?: string[]
  /** Resposta do morador no modo local após a reação do jogador. */
  respostaLocal?: Fala
  /** Janela em missões/conversas seguintes (padrão do molde: 3). */
  janelaMissoes?: number
}

/** Falas do morador que detém o obstáculo na Fase 3 (orienta o modo local sem hardcode de cidade). */
export interface FalasObstaculoTarefa {
  abertura: Fala
  entregaTrocoErrado: Fala
  respostaPreco: Fala
  /** Reformulação simples ao hesitar — nunca diz "errado". */
  reformulaPedido: Fala
  /** Reformulação simples ao hesitar na conferência do troco — nunca diz "errado". */
  reformulaTroco: Fala
  /** Fala curta ao oferecer escolhas guiadas no pedido (opcional; cai em `reformulaPedido`). */
  ofereceEscolhaPedido?: Fala
  /** Fala curta ao oferecer escolhas guiadas no troco (opcional; cai em `reformulaTroco`). */
  ofereceEscolhaTroco?: Fala
}

export interface RegraRotaMolde {
  tipo: RotaTipo
  descricao: string
  apontar: boolean
  assistida: boolean
  qualidadePadrao: PremioQualidade
}

export interface RegraPremioMolde {
  qualidade: PremioQualidade
  regra: string
  exigeConferencia: boolean
  permiteBonus: boolean
}

/** Molde neutro de missão-tarefa comunicativa (independente de idioma e cidade). */
export interface MoldeTarefa {
  id: string
  titulo: string
  nivel: Level
  niveisSuportados: readonly Level[]
  /** Slugs neutros de objetivos `can` esperados nas instâncias. */
  can: readonly string[]
  obstaculo: string
  objetivoObservavel: string
  rotas: Record<RotaTipo, RegraRotaMolde>
  expressoes: {
    min: number
    max: number
    papeisObrigatorios: readonly PapelExpressaoTarefa[]
  }
  alternativasValidas: {
    intencoesObrigatorias: readonly IntencaoTarefa[]
    minTotal: number
  }
  premios: Record<PremioQualidade, RegraPremioMolde>
  reencontro: {
    missoesSeguintes: number
    minMoradoresDistintos: number
    distintoDoObstaculo: boolean
  }
  /** Número de hesitações até oferecer escolha guiada (no A1 oferece logo na 1ª). */
  hesitacaoAteEscolha: number
}

/** Catálogo neutro de moldes de missão-tarefa. Instâncias referenciam apenas por `moldeId`. */
export const MOLDES_TAREFA: Readonly<Record<string, MoldeTarefa>> = {
  'padaria-troco-a1': {
    id: 'padaria-troco-a1',
    titulo: 'Comprar na padaria e conferir o troco',
    nivel: 'A1',
    niveisSuportados: ['A1', 'A2', 'B1'],
    can: ['pedir-comida', 'preco'],
    obstaculo: 'O atendente entrega o pedido e devolve o troco errado; o jogador precisa notar e reclamar no idioma da cidade.',
    objetivoObservavel: 'Realizar o pedido combinado, pagar com o valor recebido e conferir o troco devolvido (com ou sem ajuda, ou seguir sem notar).',
    rotas: {
      completa: {
        tipo: 'completa',
        descricao: 'Frase completa e polida citando os itens e quantidades.',
        apontar: false,
        assistida: false,
        qualidadePadrao: 'sozinho',
      },
      curta: {
        tipo: 'curta',
        descricao: 'Frase curta e direta com quantidade, item principal e cortesia.',
        apontar: false,
        assistida: false,
        qualidadePadrao: 'sozinho',
      },
      minima: {
        tipo: 'minima',
        descricao: 'Gesto de apontar para o item + palavra curta de quantidade ou cortesia.',
        apontar: true,
        assistida: true,
        qualidadePadrao: 'comAjuda',
      },
    },
    expressoes: {
      min: 6,
      max: 10,
      papeisObrigatorios: ['pedido-completa', 'pedido-curta', 'pedido-minima', 'preco', 'troco'],
    },
    alternativasValidas: {
      intencoesObrigatorias: ['pedido', 'troco'],
      minTotal: 2,
    },
    premios: {
      sozinho: {
        qualidade: 'sozinho',
        regra: 'Pediu e conferiu o troco sem ajuda: pedido de desculpas, troco certo e cortesia extra.',
        exigeConferencia: true,
        permiteBonus: true,
      },
      comAjuda: {
        qualidade: 'comAjuda',
        regra: 'Concluiu com ajuda, escolha guiada ou rota mínima: corrige o troco sem cortesia extra.',
        exigeConferencia: true,
        permiteBonus: false,
      },
      semNotar: {
        qualidade: 'semNotar',
        regra: 'Saiu sem notar o troco errado: quem pediu o favor confere depois e comenta.',
        exigeConferencia: false,
        permiteBonus: false,
      },
    },
    reencontro: {
      missoesSeguintes: 3,
      minMoradoresDistintos: 2,
      distintoDoObstaculo: true,
    },
    hesitacaoAteEscolha: 1,
  },
}

/** Instância concreta de uma cidade (só dados): referencia o molde neutro apenas por `moldeId`. */
export interface InstanciaTarefa {
  id: string
  moldeId: string
  unidadeId?: string
  titulo: string
  lang: string
  nivel: Level
  can: string[]
  lugar: string
  ganchoNpc: string
  mentorNpc: string
  obstaculoNpc: string
  objetivoObservavel: string
  gancho: {
    resumoPt: string
    consequenciaPt: string
    fala: Fala
    orcamentoCentavos: number
    custoEsperadoCentavos: number
    trocoCertoCentavos: number
    trocoErradoCentavos: number
  }
  pedido: {
    itens: {
      nome: string
      pt: string
      quantidade: number
      precoCentavos: number
      itemId?: string
    }[]
    resumoPt?: string
  }
  rotas: Record<RotaTipo, RotaTarefa>
  expressoes: ExpressaoTarefa[]
  /** Objetos culturais locais (ex.: pães típicos) aceitos fora da lista-alvo se existirem no léxico/currículo da cidade. */
  objetosLocais?: string[]
  alternativasValidas: AlternativaValida[]
  falasObstaculo: FalasObstaculoTarefa
  premios: Record<PremioQualidade, PremioTarefa>
  /** Referências para o fechamento da Fase 4 (padrão: rota completa como nativo e rota curta como alternativa). */
  fechamento?: {
    nativoDiria: Fala
    tambemPodeDizer: Fala
    porRota?: Partial<Record<RotaTipo, { nativoDiria?: Fala; tambemPodeDizer?: Fala }>>
  }
  /** Variação opcional dentro de `fazer` (troca de cor, quantidade, horário etc.) para recuperação na história. */
  variacao?: VariacaoTarefa
  /** Conversa opcional depois do problema na fase `fechamento` (não encerra cedo; recapitula no personagem). */
  conversaPosProblema?: ConversaPosProblemaTarefa
  /** Aparte do professor opcional (Canal 2, compatível com `RespostaNpc.ensino` da #819, sem teto de palavras). */
  aparte?: AparteProfessorItem[]
  reencontro: ReencontroTarefa[]
}

export interface EnsaioMentor {
  expressao: string
  rota?: RotaTipo
  t: number
}

export interface TentativaExecucao {
  t: number
  entrada: string
  apontou?: boolean
  usouEscolha?: boolean
  usouAjuda?: boolean
  etapa: 'pedido' | 'preco' | 'troco' | 'variacao' | 'pos_problema' | 'hesitacao' | 'outro'
  rotaDetectada?: RotaTipo
  entendeu: boolean
}

export interface ResumoFechamento {
  tarefaId: string
  lang: string
  qualidade: PremioQualidade
  rotaUsada: RotaTipo
  /** O que o jogador disse durante a execução. */
  voceDisse: string
  /** Como um nativo diria na mesma situação. */
  nativoDiria: Fala
  /** Outra forma natural que também funciona. */
  tambemPodeDizer: Fala
  /** Expressões da tarefa efetivamente produzidas pelo jogador. */
  usadas: ExpressaoTarefa[]
  /** Expressões da tarefa ainda não usadas (vão ao caderno para revisão). */
  faltantes: ExpressaoTarefa[]
  /** Entradas prontas para gravar diretamente em `vocab.ts` (`saveWord`). */
  entradasVocab: SaveWordInput[]
  /** Recapitulação no personagem entregue após a conversa pós-problema, quando configurada. */
  recapitulacaoNpc?: Fala
  geradoEm: number
}

export interface ReencontroAgendado {
  id: string
  tarefaId: string
  npc: string
  situacao: string
  fala: Fala
  expressoes: string[]
  curriculo: string[]
  respostaLocal?: Fala
  ordem: number
  missaoBase: number
  janelaMissoes: number
  consumido: boolean
  consumidoEm?: number
}

export interface EstadoTarefa {
  tarefaId: string
  moldeId: string
  fase: FaseTarefa
  iniciadaEm: number
  atualizadaEm: number
  gancho: {
    npc: string
    orcamentoCentavos: number
    custoEsperadoCentavos: number
    trocoCertoCentavos: number
    trocoErradoCentavos: number
    consequenciaPt: string
    abertoEm: number
  }
  mentor: {
    npc: string
    expressoesExpostas: string[]
    ensaios: EnsaioMentor[]
    concluidoEm?: number
  }
  execucao: {
    npc: string
    etapa?: EtapaFazerTarefa
    pedidoFeito: boolean
    rotaPedido?: RotaTipo
    perguntouPreco: boolean
    trocoErradoEntregue: boolean
    trocoConferido: boolean
    notouTroco: boolean
    emVariacao?: boolean
    variacaoConcluida?: boolean
    variacaoAssistida?: boolean
    hesitacoes: number
    oferecendoEscolha: boolean
    usouAjuda: boolean
    usouEscolha: boolean
    usouRotaMinima: boolean
    falasJogador: string[]
    expressoesUsadas: string[]
    tentativas: TentativaExecucao[]
    concluidaEm?: number
  }
  fechamentoEtapa?: FechamentoEtapaTarefa
  posProblemaTurnos?: number
  posProblemaEncerradoVoluntariamente?: boolean
  qualidade?: PremioQualidade
  premio?: PremioTarefa
  fechamento?: ResumoFechamento
  reencontrosIds: string[]
  concluidaEm?: number
}

export interface ProgressoTarefas {
  v: 1
  tarefas: Record<string, EstadoTarefa>
  reencontros: ReencontroAgendado[]
  missoesContadas: number
}

export const progressoTarefasVazio = (): ProgressoTarefas => ({
  v: TAREFAS_SCHEMA,
  tarefas: {},
  reencontros: [],
  missoesContadas: 0,
})

const FASES_VALIDAS = new Set<FaseTarefa>(['gancho', 'mentor', 'fazer', 'fechamento', 'reencontro', 'concluida'])

/** Desserializa e normaliza `ProgressoTarefas` de forma retrocompatível (saves antigos sem `tarefas` viram vazio). */
export function normalizarProgressoTarefas(raw: unknown): ProgressoTarefas {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return progressoTarefasVazio()
  const o = raw as Partial<ProgressoTarefas>
  const tarefas: Record<string, EstadoTarefa> = {}
  if (o.tarefas && typeof o.tarefas === 'object' && !Array.isArray(o.tarefas)) {
    for (const [id, st] of Object.entries(o.tarefas)) {
      if (!id || Object.hasOwn(Object.prototype, id) || !st || typeof st !== 'object') continue
      const fase = FASES_VALIDAS.has(st.fase) ? st.fase : 'gancho'
      tarefas[id] = {
        tarefaId: typeof st.tarefaId === 'string' && st.tarefaId ? st.tarefaId : id,
        moldeId: typeof st.moldeId === 'string' ? st.moldeId : '',
        fase,
        iniciadaEm: Number.isFinite(st.iniciadaEm) ? st.iniciadaEm : 0,
        atualizadaEm: Number.isFinite(st.atualizadaEm) ? st.atualizadaEm : 0,
        gancho: {
          npc: st.gancho?.npc ?? '',
          orcamentoCentavos: Number.isFinite(st.gancho?.orcamentoCentavos) ? st.gancho.orcamentoCentavos : 0,
          custoEsperadoCentavos: Number.isFinite(st.gancho?.custoEsperadoCentavos) ? st.gancho.custoEsperadoCentavos : 0,
          trocoCertoCentavos: Number.isFinite(st.gancho?.trocoCertoCentavos) ? st.gancho.trocoCertoCentavos : 0,
          trocoErradoCentavos: Number.isFinite(st.gancho?.trocoErradoCentavos) ? st.gancho.trocoErradoCentavos : 0,
          consequenciaPt: st.gancho?.consequenciaPt ?? '',
          abertoEm: Number.isFinite(st.gancho?.abertoEm) ? st.gancho.abertoEm : 0,
        },
        mentor: {
          npc: st.mentor?.npc ?? '',
          expressoesExpostas: Array.isArray(st.mentor?.expressoesExpostas) ? [...st.mentor.expressoesExpostas] : [],
          ensaios: Array.isArray(st.mentor?.ensaios) ? st.mentor.ensaios.map(e => ({ ...e })) : [],
          ...(Number.isFinite(st.mentor?.concluidoEm) ? { concluidoEm: st.mentor.concluidoEm } : {}),
        },
        execucao: {
          npc: st.execucao?.npc ?? '',
          ...(st.execucao?.etapa === 'pedido' || st.execucao?.etapa === 'troco' || st.execucao?.etapa === 'variacao' || st.execucao?.etapa === 'concluida'
            ? { etapa: st.execucao.etapa }
            : {}),
          pedidoFeito: Boolean(st.execucao?.pedidoFeito),
          ...(st.execucao?.rotaPedido ? { rotaPedido: st.execucao.rotaPedido } : {}),
          perguntouPreco: Boolean(st.execucao?.perguntouPreco),
          trocoErradoEntregue: Boolean(st.execucao?.trocoErradoEntregue),
          trocoConferido: Boolean(st.execucao?.trocoConferido),
          notouTroco: Boolean(st.execucao?.notouTroco),
          ...(st.execucao?.emVariacao ? { emVariacao: true } : {}),
          ...(st.execucao?.variacaoConcluida ? { variacaoConcluida: true } : {}),
          ...(st.execucao?.variacaoAssistida ? { variacaoAssistida: true } : {}),
          hesitacoes: Number.isFinite(st.execucao?.hesitacoes) ? st.execucao.hesitacoes : 0,
          oferecendoEscolha: Boolean(st.execucao?.oferecendoEscolha),
          usouAjuda: Boolean(st.execucao?.usouAjuda),
          usouEscolha: Boolean(st.execucao?.usouEscolha),
          usouRotaMinima: Boolean(st.execucao?.usouRotaMinima),
          falasJogador: Array.isArray(st.execucao?.falasJogador) ? [...st.execucao.falasJogador] : [],
          expressoesUsadas: Array.isArray(st.execucao?.expressoesUsadas) ? [...st.execucao.expressoesUsadas] : [],
          tentativas: Array.isArray(st.execucao?.tentativas) ? st.execucao.tentativas.map(t => ({ ...t })) : [],
          ...(Number.isFinite(st.execucao?.concluidaEm) ? { concluidaEm: st.execucao.concluidaEm } : {}),
        },
        ...(st.fechamentoEtapa === 'conversa' || st.fechamentoEtapa === 'resumo' ? { fechamentoEtapa: st.fechamentoEtapa } : {}),
        ...(Number.isFinite(st.posProblemaTurnos) && (st.posProblemaTurnos ?? 0) >= 0 ? { posProblemaTurnos: Math.trunc(st.posProblemaTurnos!) } : {}),
        ...(st.posProblemaEncerradoVoluntariamente ? { posProblemaEncerradoVoluntariamente: true } : {}),
        ...(st.qualidade ? { qualidade: st.qualidade } : {}),
        ...(st.premio ? { premio: structuredClone(st.premio) } : {}),
        ...(st.fechamento ? { fechamento: structuredClone(st.fechamento) } : {}),
        reencontrosIds: Array.isArray(st.reencontrosIds) ? [...st.reencontrosIds] : [],
        ...(Number.isFinite(st.concluidaEm) ? { concluidaEm: st.concluidaEm } : {}),
      }
    }
  }
  const reencontros: ReencontroAgendado[] = Array.isArray(o.reencontros)
    ? o.reencontros
        .filter((r): r is ReencontroAgendado => Boolean(r && typeof r === 'object' && typeof r.id === 'string' && typeof r.npc === 'string'))
        .map(r => ({
          id: r.id,
          tarefaId: r.tarefaId ?? '',
          npc: r.npc,
          situacao: r.situacao ?? '',
          fala: { orig: r.fala?.orig ?? '', rom: r.fala?.rom ?? '', pt: r.fala?.pt ?? '' },
          expressoes: Array.isArray(r.expressoes) ? [...r.expressoes] : [],
          curriculo: Array.isArray(r.curriculo) ? [...r.curriculo] : [],
          ...(r.respostaLocal ? { respostaLocal: { ...r.respostaLocal } } : {}),
          ordem: Number.isFinite(r.ordem) ? r.ordem : 1,
          missaoBase: Number.isFinite(r.missaoBase) ? r.missaoBase : 0,
          janelaMissoes: Number.isFinite(r.janelaMissoes) ? r.janelaMissoes : 3,
          consumido: Boolean(r.consumido),
          ...(Number.isFinite(r.consumidoEm) ? { consumidoEm: r.consumidoEm } : {}),
        }))
    : []
  return {
    v: TAREFAS_SCHEMA,
    tarefas,
    reencontros,
    missoesContadas: Number.isFinite(o.missoesContadas) ? Math.max(0, Math.floor(o.missoesContadas!)) : 0,
  }
}

function clonarProgresso(p: ProgressoTarefas): ProgressoTarefas {
  return structuredClone(p)
}

export function criarEstadoInicial(instancia: InstanciaTarefa, agora: number): EstadoTarefa {
  return {
    tarefaId: instancia.id,
    moldeId: instancia.moldeId,
    fase: 'gancho',
    iniciadaEm: agora,
    atualizadaEm: agora,
    gancho: {
      npc: instancia.ganchoNpc,
      orcamentoCentavos: instancia.gancho.orcamentoCentavos,
      custoEsperadoCentavos: instancia.gancho.custoEsperadoCentavos,
      trocoCertoCentavos: instancia.gancho.trocoCertoCentavos,
      trocoErradoCentavos: instancia.gancho.trocoErradoCentavos,
      consequenciaPt: instancia.gancho.consequenciaPt,
      abertoEm: agora,
    },
    mentor: {
      npc: instancia.mentorNpc,
      expressoesExpostas: [],
      ensaios: [],
    },
    execucao: {
      npc: instancia.obstaculoNpc,
      etapa: 'pedido',
      pedidoFeito: false,
      perguntouPreco: false,
      trocoErradoEntregue: false,
      trocoConferido: false,
      notouTroco: false,
      hesitacoes: 0,
      oferecendoEscolha: false,
      usouAjuda: false,
      usouEscolha: false,
      usouRotaMinima: false,
      falasJogador: [],
      expressoesUsadas: [],
      tentativas: [],
    },
    reencontrosIds: [],
  }
}

// ---------------------------------------------------------------------------
// Fase 1 — Gancho
// ---------------------------------------------------------------------------

export interface ResultadoGancho {
  progresso: ProgressoTarefas
  estado: EstadoTarefa
  fala: Fala
  orcamentoCentavos: number
  consequenciaPt: string
}

/** Fase 1: abre a tarefa, registra orçamento e consequência inicial do gancho. */
export function iniciarGancho(
  progresso: ProgressoTarefas,
  instancia: InstanciaTarefa,
  opts: { agora?: number } = {},
): ResultadoGancho {
  const agora = opts.agora ?? 0
  const next = clonarProgresso(progresso)
  const estado = criarEstadoInicial(instancia, agora)
  next.tarefas[instancia.id] = estado
  return {
    progresso: next,
    estado,
    fala: { ...instancia.gancho.fala },
    orcamentoCentavos: instancia.gancho.orcamentoCentavos,
    consequenciaPt: instancia.gancho.consequenciaPt,
  }
}

// ---------------------------------------------------------------------------
// Fase 2 — Mentor ensina e ensaio (sempre prática assistida)
// ---------------------------------------------------------------------------

export interface ResultadoEnsaioMentor {
  progresso: ProgressoTarefas
  estado: EstadoTarefa
  expressao: ExpressaoTarefa
  /** Prática assistida: nunca gera recuperação ou domínio autônomo. */
  evidencias: Evidencia[]
}

/** Fase 2: expõe as 6–10 expressões nas 3 rotas e registra um ensaio como prática assistida. */
export function registrarEnsaioMentor(
  progresso: ProgressoTarefas,
  instancia: InstanciaTarefa,
  entrada: { expressao: string | number; agora?: number; canal?: CanalEvidencia },
): ResultadoEnsaioMentor {
  const agora = entrada.agora ?? 0
  const next = clonarProgresso(progresso)
  const estado = next.tarefas[instancia.id] ?? criarEstadoInicial(instancia, agora)
  next.tarefas[instancia.id] = estado

  let expr: ExpressaoTarefa | undefined
  if (typeof entrada.expressao === 'number') {
    expr = instancia.expressoes[entrada.expressao]
  } else {
    const alvo = entrada.expressao.trim()
    expr = instancia.expressoes.find(e => e.id === alvo || e.orig === alvo)
      ?? instancia.expressoes.find(e => casaFrase(instancia.lang, alvo, e.orig) || (e.rom && casaFrase(instancia.lang, alvo, e.rom)))
  }
  if (!expr) throw new Error(`expressão de ensaio não encontrada na tarefa ${instancia.id}: ${String(entrada.expressao)}`)

  if (estado.fase === 'gancho') estado.fase = 'mentor'
  estado.mentor.expressoesExpostas = instancia.expressoes.map(e => e.orig)
  estado.mentor.ensaios.push({ expressao: expr.orig, ...(expr.rota ? { rota: expr.rota } : {}), t: agora })
  estado.atualizadaEm = agora

  const onde = `tarefa:${instancia.id}:mentor`
  const canal: CanalEvidencia = entrada.canal ?? 'escrita'
  const evidencias: Evidencia[] = [...new Set(expr.curriculo)].map((item, idx) => ({
    item,
    nivel: 'entendido',
    iniciativa: 'jogador',
    apoios: ['ensaio', 'mentor'],
    t: agora,
    onde,
    modo: 'assistida',
    npc: instancia.mentorNpc,
    trecho: typeof entrada.expressao === 'string' ? entrada.expressao : expr.orig,
    conversa: instancia.id,
    id: `tarefa:${instancia.id}:ensaio:${estado.mentor.ensaios.length}:${idx}`,
    tentativa: `tarefa:${instancia.id}:ensaio:${estado.mentor.ensaios.length}`,
    origem: 'missao',
    canal,
    acao: 'ensaiou',
    pista: expr.orig,
  }))

  return { progresso: next, estado, expressao: expr, evidencias }
}

export interface ResultadoAvancoExecucao {
  progresso: ProgressoTarefas
  estado: EstadoTarefa
  expressoes: ExpressaoTarefa[]
  rotas: Record<RotaTipo, RotaTarefa>
  /** Exposição das expressões apresentadas pelo mentor (nunca domínio). */
  evidenciasExposicao: Evidencia[]
}

/** Conclui a apresentação do mentor (expondo todas as 6–10 expressões nas 3 rotas) e entra na Fase 3. */
export function avancarParaExecucao(
  progresso: ProgressoTarefas,
  instancia: InstanciaTarefa,
  opts: { agora?: number } = {},
): ResultadoAvancoExecucao {
  const agora = opts.agora ?? 0
  const next = clonarProgresso(progresso)
  const estado = next.tarefas[instancia.id] ?? criarEstadoInicial(instancia, agora)
  next.tarefas[instancia.id] = estado

  estado.mentor.expressoesExpostas = instancia.expressoes.map(e => e.orig)
  estado.mentor.concluidoEm = agora
  if (estado.fase === 'gancho' || estado.fase === 'mentor') estado.fase = 'fazer'
  estado.atualizadaEm = agora

  const onde = `tarefa:${instancia.id}:mentor`
  const vistos = new Set<string>()
  const evidenciasExposicao: Evidencia[] = []
  for (const expr of instancia.expressoes) {
    for (const item of expr.curriculo) {
      if (vistos.has(item)) continue
      vistos.add(item)
      evidenciasExposicao.push({
        item,
        nivel: 'visto',
        iniciativa: 'npc',
        apoios: [],
        t: agora,
        onde,
        modo: 'exposicao',
        npc: instancia.mentorNpc,
        trecho: expr.orig,
        conversa: instancia.id,
        id: `tarefa:${instancia.id}:mentor:exp:${evidenciasExposicao.length}`,
        tentativa: `tarefa:${instancia.id}:mentor:exp`,
        origem: 'missao',
        canal: 'leitura',
        acao: 'leu',
      })
    }
  }

  return {
    progresso: next,
    estado,
    expressoes: instancia.expressoes,
    rotas: instancia.rotas,
    evidenciasExposicao,
  }
}

// ---------------------------------------------------------------------------
// Fase 3 — Fazer de verdade (avaliação pura orientada a dados)
// ---------------------------------------------------------------------------

export interface EntradaTurnoTarefa {
  entrada: string
  /** Gesto de apontar (rota mínima). */
  apontou?: boolean
  /** O jogador selecionou uma escolha guiada oferecida pelo jogo. */
  usouEscolha?: boolean
  /** O jogador recorreu a ajuda ou sugestão neste turno. */
  usouAjuda?: boolean
  /** Encerramento voluntário da conversa depois do problema no fechamento (ninguém trava). */
  encerrarFechamento?: boolean
  aceitarTroco?: boolean
  sugestoesMostradas?: readonly Fala[]
  ajudasDoTurno?: AjudasDoTurno
  itens?: readonly ItemCurriculo[]
  registro?: RegistroAprendizado
  canal?: CanalEvidencia
  agora?: number
  turnoId?: string
}

export interface OpcaoEscolhaTarefa {
  fala: Fala
  intencao: 'pedido' | 'troco' | 'preco' | 'variacao' | 'pos_problema'
  rota?: RotaTipo
  apontar?: boolean
}

export interface AvaliacaoTurnoTarefa {
  progresso: ProgressoTarefas
  estado: EstadoTarefa
  evento:
    | 'pedido_aceito'
    | 'preco_respondido'
    | 'troco_corrigido'
    | 'sem_notar'
    | 'variacao_iniciada'
    | 'variacao_concluida'
    | 'pos_problema_continuacao'
    | 'fechamento_concluido'
    | 'hesitacao_reformular'
    | 'hesitacao_escolha'
    | 'ja_concluida'
  rotaDetectada?: RotaTipo
  concluiu: boolean
  qualidade?: PremioQualidade
  premio?: PremioTarefa
  fechamento?: ResumoFechamento
  reencontrosAgendados?: ReencontroAgendado[]
  /** Aparte do professor (Canal 2, sem teto de palavras, compatível com #819) para esta etapa. */
  aparte?: (Fala & { nota: string })[]
  assistido: boolean
  /** Fala sugerida para o morador (usada no modo local; nunca diz "errado"). */
  falaNpc: Fala
  escolhas: OpcaoEscolhaTarefa[]
  evidencias: Evidencia[]
  expressoesReconhecidas: ExpressaoTarefa[]
  itensCumpridos: string[]
}

const HESITACAO_RE = /^(?:\?+|\.{2,}|hmm+|uh+|eh+|nao entendi|não entendi|ajuda|socorro|como|o que|oque)$/i
const ERRADO_RE = /\berrad[oa]s?\b/i
const CURRICULO_ID_RE = /^[a-z]{2,3}\.(?:can|gram|voc|esc|pron|hab|lex)\./

const DESPEDIDAS_VOLUNTARIAS = [
  'tchau', 'ate logo', 'até logo', 'encerrar', 'encerrar conversa', 'terminar', 'fechar conversa',
  'goodbye', 'bye', 'bye bye', 'see you', 'tschüss', 'tschüs', 'tschuss', 'auf wiedersehen',
  'au revoir', 'à bientôt', 'a bientot', 'bonne journée', 'bonne journee', 'arrivederci', 'a presto',
  'さようなら', 'またね', '再见', 'مع السلامة',
]

/** Converte item de `aceita` ou `expressoesEsperadas` (`string | Fala`) em `Fala` completa. */
export function falaDeItem(item: string | Fala): Fala {
  if (typeof item === 'string') return { orig: item.trim(), rom: '', pt: '' }
  return {
    orig: typeof item.orig === 'string' ? item.orig.trim() : '',
    rom: typeof item.rom === 'string' ? item.rom.trim() : '',
    pt: typeof item.pt === 'string' ? item.pt.trim() : '',
  }
}

/** Verifica se uma fala de morador contém o termo proibido "errado"/"errada". */
export function temPalavraErrado(f?: Partial<Fala> | null): boolean {
  if (!f) return false
  return (typeof f.pt === 'string' && ERRADO_RE.test(f.pt))
    || (typeof f.orig === 'string' && ERRADO_RE.test(f.orig))
}

/** Detecta despedida explícita ou pedido voluntário de encerramento da conversa pós-problema. */
export function ehEncerramentoVoluntario(lang: string, entrada: string): boolean {
  const crua = entrada.trim().toLowerCase()
  if (!crua) return false
  const norm = normalizar(lang, entrada)
  return DESPEDIDAS_VOLUNTARIAS.some(d => {
    const nd = normalizar(lang, d)
    if (ehLatino(lang)) return contemPalavras(norm, nd) || contemPalavras(crua, d)
    return (nd && norm.includes(nd)) || crua.includes(d)
  })
}

/**
 * Seleciona até 3 itens do aparte do professor (Canal 2, compatível com `RespostaNpc.ensino` da #819,
 * sem teto de palavras) estritamente a partir dos dados declarados da tarefa.
 */
export function selecionarAparteTarefa(
  instancia: {
    lang: string
    aparte?: readonly AparteProfessorItem[]
    variacao?: VariacaoTarefa
    conversaPosProblema?: ConversaPosProblemaTarefa
  },
  etapa: EtapaAparteTarefa,
): (Fala & { nota: string })[] {
  const out: (Fala & { nota: string })[] = []
  const vistos = new Set<string>()
  const push = (item: Fala & { nota: string }) => {
    if (out.length >= 3) return
    const orig = item.orig.trim()
    const nota = item.nota.trim()
    if (!orig || !nota) return
    const chave = `${normalizar(instancia.lang, orig)}|${nota.slice(0, 48)}`
    if (vistos.has(chave)) return
    vistos.add(chave)
    out.push({ orig, rom: item.rom?.trim() ?? '', pt: item.pt?.trim() ?? '', nota })
  }

  const declarados = instancia.aparte ?? []
  for (const a of declarados) if (a.etapa === etapa) push(a)
  for (const a of declarados) if (!a.etapa) push(a)

  if (out.length === 0 && etapa === 'variacao' && instancia.variacao) {
    const v = instancia.variacao
    const opcoes = v.aceita.map(falaDeItem).filter(f => f.orig)
    const primeira = opcoes[0]
    if (primeira) {
      const outras = opcoes.slice(1, 3).map(f => `"${f.orig}"`).join(' ou ')
      push({
        orig: primeira.orig,
        rom: primeira.rom,
        pt: primeira.pt || v.fala.pt,
        nota: `Variação (${v.elemento}): ${v.situacao} Use "${primeira.orig}"${outras ? ` (ou ${outras})` : ''} para adaptar o pedido à nova situação mantendo a mesma estrutura.`,
      })
    }
  }
  if (out.length === 0 && etapa === 'fechamento' && instancia.conversaPosProblema) {
    const p = instancia.conversaPosProblema
    const exs = p.expressoesEsperadas.map(falaDeItem).filter(f => f.orig)
    for (const ex of exs.slice(0, 2)) {
      push({
        orig: ex.orig,
        rom: ex.rom,
        pt: ex.pt,
        nota: `Continuação no personagem (${p.assunto}): reutilize "${ex.orig}" de forma natural depois de resolver o problema.`,
      })
    }
  }
  return out.slice(0, 3)
}

function temObstaculoTroco(instancia: InstanciaTarefa): boolean {
  return instancia.gancho.orcamentoCentavos > 0
    && instancia.gancho.trocoErradoCentavos !== instancia.gancho.trocoCertoCentavos
}

function detectarVariacao(instancia: InstanciaTarefa, entrada: string, apontou?: boolean): Fala | null {
  const v = instancia.variacao
  if (!v || !entrada.trim()) return null
  const lang = instancia.lang
  const opcoes = v.aceita.map(falaDeItem).filter(f => f.orig)
  const direta = opcoes.find(f => casaFrase(lang, entrada, f.orig) || (f.rom && casaFrase(lang, entrada, f.rom)))
  if (direta) return direta
  if (apontou && normalizar(lang, entrada)) {
    const curta = opcoes.find(f => casaFrase(lang, f.orig, entrada) || (f.rom && casaFrase(lang, f.rom, entrada)))
    if (curta) return curta
  }
  return null
}

function fraseIgual(lang: string, a: string, b: string): boolean {
  const na = normalizar(lang, a)
  const nb = normalizar(lang, b)
  return Boolean(na && nb && na === nb)
}

export function casaFrase(lang: string, entrada: string, alvo: string): boolean {
  if (!entrada.trim() || !alvo.trim()) return false
  if (fraseIgual(lang, entrada, alvo)) return true
  return contemFrase(lang, entrada, alvo)
}

function casaFalaOuVariantes(lang: string, entrada: string, alvo: { orig: string; rom?: string; variantes?: string[]; aceita?: string[] }): boolean {
  const candidatas = [alvo.orig, alvo.rom ?? '', ...(alvo.variantes ?? []), ...(alvo.aceita ?? [])].filter(Boolean)
  return candidatas.some(c => casaFrase(lang, entrada, c))
}

function detectarApoiosExternos(lang: string, entrada: string, opts: EntradaTurnoTarefa): string[] {
  const apoios: string[] = []
  if (opts.usouEscolha) apoios.push('escolha')
  if (opts.apontou) apoios.push('apontar')
  if (opts.sugestoesMostradas?.some(s => casaFrase(lang, entrada, s.orig) || casaFrase(lang, s.orig, entrada) || (s.rom && casaFrase(lang, entrada, s.rom)))) {
    apoios.push('sugestao')
  }
  for (const ex of opts.ajudasDoTurno?.exposicoes ?? []) {
    const marcador = APOIO_POR_FUNCAO_AJUDA[ex.funcao]
    if (!marcador || !ex.texto?.trim() || apoios.includes(marcador)) continue
    if (casaFrase(lang, entrada, ex.texto) || casaFrase(lang, ex.texto, entrada)) apoios.push(marcador)
  }
  if (opts.usouAjuda && apoios.length === 0) apoios.push('sugestao')
  return apoios
}

function reconhecerExpressoes(instancia: InstanciaTarefa, entrada: string): ExpressaoTarefa[] {
  return instancia.expressoes.filter(e =>
    casaFrase(instancia.lang, entrada, e.orig)
    || (e.rom && casaFrase(instancia.lang, entrada, e.rom)),
  )
}

function detectarTroco(instancia: InstanciaTarefa, entrada: string): AlternativaValida | ExpressaoTarefa | null {
  const lang = instancia.lang
  const alt = instancia.alternativasValidas.find(a => a.intencao === 'troco' && casaFalaOuVariantes(lang, entrada, a))
  if (alt) return alt
  const expr = instancia.expressoes.find(e => e.papel === 'troco' && casaFalaOuVariantes(lang, entrada, e))
  if (expr) return expr
  return null
}

function detectarPreco(instancia: InstanciaTarefa, entrada: string): AlternativaValida | ExpressaoTarefa | null {
  const lang = instancia.lang
  const alt = instancia.alternativasValidas.find(a => a.intencao === 'preco' && casaFalaOuVariantes(lang, entrada, a))
  if (alt) return alt
  const expr = instancia.expressoes.find(e => e.papel === 'preco' && casaFalaOuVariantes(lang, entrada, e))
  if (expr) return expr
  return null
}

function detectarRotaPedido(
  instancia: InstanciaTarefa,
  entrada: string,
  apontou?: boolean,
): { rota: RotaTipo; curriculo: string[] } | null {
  const lang = instancia.lang
  const rComp = instancia.rotas.completa
  const rCurta = instancia.rotas.curta
  const rMin = instancia.rotas.minima

  // 1. Rota completa
  if (
    casaFalaOuVariantes(lang, entrada, { orig: rComp.fala.orig, rom: rComp.fala.rom, aceita: rComp.aceita })
    || instancia.expressoes.some(e => (e.papel === 'pedido-completa' || e.rota === 'completa') && casaFalaOuVariantes(lang, entrada, e))
    || instancia.alternativasValidas.some(a => a.intencao === 'pedido' && a.rota === 'completa' && casaFalaOuVariantes(lang, entrada, a))
  ) {
    return { rota: 'completa', curriculo: rComp.curriculo ?? [] }
  }
  // 2. Rota curta
  if (
    casaFalaOuVariantes(lang, entrada, { orig: rCurta.fala.orig, rom: rCurta.fala.rom, aceita: rCurta.aceita })
    || instancia.expressoes.some(e => (e.papel === 'pedido-curta' || e.rota === 'curta') && casaFalaOuVariantes(lang, entrada, e))
    || instancia.alternativasValidas.some(a => a.intencao === 'pedido' && a.rota === 'curta' && casaFalaOuVariantes(lang, entrada, a))
  ) {
    return { rota: 'curta', curriculo: rCurta.curriculo ?? [] }
  }
  if (!apontou && instancia.pedido.itens.some(it => casaFrase(lang, entrada, it.nome))) {
    // Alternativa de pedido sem rota explícita ou menção direta ao item com frase não vazia
    const altPedido = instancia.alternativasValidas.find(a => a.intencao === 'pedido' && !a.apontar && casaFalaOuVariantes(lang, entrada, a))
    if (altPedido) return { rota: altPedido.rota ?? 'curta', curriculo: altPedido.curriculo ?? rCurta.curriculo ?? [] }
  }

  // 3. Rota mínima (apontar + palavra curta, ou frase mínima completa)
  const palavraCurta = (rMin.palavraCurta ?? rMin.fala.orig).trim()
  const casaMinimaFrase = casaFalaOuVariantes(lang, entrada, { orig: rMin.fala.orig, rom: rMin.fala.rom, aceita: rMin.aceita })
    || instancia.expressoes.some(e => (e.papel === 'pedido-minima' || e.rota === 'minima') && casaFalaOuVariantes(lang, entrada, e))
    || instancia.alternativasValidas.some(a => a.intencao === 'pedido' && (a.rota === 'minima' || a.apontar) && casaFalaOuVariantes(lang, entrada, a))

  if (apontou) {
    const casaCurta = Boolean(palavraCurta) && (casaFrase(lang, entrada, palavraCurta) || casaFrase(lang, palavraCurta, entrada))
    const casaPedacoMinima = Boolean(normalizar(lang, entrada)) && casaFrase(lang, rMin.fala.orig, entrada)
    const casaItem = instancia.pedido.itens.some(it => casaFrase(lang, entrada, it.nome))
    if (casaMinimaFrase || casaCurta || casaPedacoMinima || casaItem) {
      return { rota: 'minima', curriculo: rMin.curriculo ?? [] }
    }
  }

  // 4. Alternativa genérica de pedido declarada na instância
  const altGenerica = instancia.alternativasValidas.find(a => a.intencao === 'pedido' && ((!a.apontar && a.rota !== 'minima') || apontou) && casaFalaOuVariantes(lang, entrada, a))
  if (altGenerica) return { rota: altGenerica.rota ?? (altGenerica.apontar ? 'minima' : 'curta'), curriculo: altGenerica.curriculo ?? [] }

  return null
}

function escolhasParaEtapa(instancia: InstanciaTarefa, etapa: 'pedido' | 'troco' | 'variacao' | 'pos_problema'): OpcaoEscolhaTarefa[] {
  if (etapa === 'pedido') {
    return [
      { fala: instancia.rotas.completa.fala, intencao: 'pedido', rota: 'completa' },
      { fala: instancia.rotas.curta.fala, intencao: 'pedido', rota: 'curta' },
      { fala: instancia.rotas.minima.fala, intencao: 'pedido', rota: 'minima', apontar: true },
    ]
  }
  if (etapa === 'variacao') {
    const opcoes: OpcaoEscolhaTarefa[] = []
    const vistas = new Set<string>()
    for (const item of instancia.variacao?.aceita ?? []) {
      const f = falaDeItem(item)
      const k = normalizar(instancia.lang, f.orig)
      if (!k || vistas.has(k)) continue
      vistas.add(k)
      opcoes.push({ fala: f, intencao: 'variacao' })
    }
    return opcoes.slice(0, 3)
  }
  if (etapa === 'pos_problema') {
    const opcoes: OpcaoEscolhaTarefa[] = []
    const vistas = new Set<string>()
    for (const item of instancia.conversaPosProblema?.expressoesEsperadas ?? []) {
      const f = falaDeItem(item)
      const k = normalizar(instancia.lang, f.orig)
      if (!k || vistas.has(k)) continue
      vistas.add(k)
      opcoes.push({ fala: f, intencao: 'pos_problema' })
    }
    return opcoes.slice(0, 3)
  }
  const opcoes: OpcaoEscolhaTarefa[] = []
  const vistas = new Set<string>()
  const add = (fala: Fala, intencao: 'troco' | 'preco') => {
    const k = normalizar(instancia.lang, fala.orig)
    if (!k || vistas.has(k)) return
    vistas.add(k)
    opcoes.push({ fala, intencao })
  }
  for (const e of instancia.expressoes) if (e.papel === 'troco') add({ orig: e.orig, rom: e.rom, pt: e.pt }, 'troco')
  for (const a of instancia.alternativasValidas) if (a.intencao === 'troco') add({ orig: a.orig, rom: a.rom, pt: a.pt }, 'troco')
  for (const e of instancia.expressoes) if (e.papel === 'preco') add({ orig: e.orig, rom: e.rom, pt: e.pt }, 'preco')
  return opcoes.slice(0, 3)
}

function montarEvidenciasTurno(
  instancia: InstanciaTarefa,
  entrada: EntradaTurnoTarefa,
  itemIds: string[],
  assistido: boolean,
  apoios: string[],
  agora: number,
  tentativaIndex: number,
): Evidencia[] {
  const unicos = [...new Set(itemIds)]
  const onde = `tarefa:${instancia.id}:fazer`
  const tentativa = entrada.turnoId ?? `tarefa:${instancia.id}:t:${tentativaIndex}`
  const canal: CanalEvidencia = entrada.usouEscolha ? 'escolha' : (entrada.canal ?? 'escrita')
  const acao = entrada.usouEscolha ? 'escolheu' : entrada.apontou ? 'apontou' : canal === 'fala' ? 'falou' : 'escreveu'
  return unicos.map((item, idx) => {
    if (assistido) {
      return {
        item,
        nivel: 'entendido',
        iniciativa: 'jogador',
        apoios: apoios.length ? apoios : ['sugestao'],
        t: agora,
        onde,
        modo: 'assistida',
        npc: instancia.obstaculoNpc,
        trecho: entrada.entrada,
        conversa: instancia.id,
        id: `${tentativa}:tf#${idx}`,
        tentativa,
        origem: 'missao',
        canal,
        acao,
        resolveu: true,
      }
    }
    const nivel = entrada.registro
      ? nivelAutonomo(entrada.registro, instancia.lang, item, instancia.obstaculoNpc, onde)
      : 'recuperado'
    return {
      item,
      nivel,
      iniciativa: 'jogador',
      apoios: [],
      t: agora,
      onde,
      modo: 'autonoma',
      npc: instancia.obstaculoNpc,
      trecho: entrada.entrada,
      conversa: instancia.id,
      id: `${tentativa}:tf#${idx}`,
      tentativa,
      origem: 'missao',
      canal,
      acao,
      resolveu: true,
    }
  })
}

/**
 * Fase 3: avalia um turno do jogador na execução real com quem tem o obstáculo.
 * - Aceita as 3 rotas (completa, curta, mínima com apontar + palavra curta) e alternativas válidas.
 * - Detecta pergunta de preço e conferência/reclamação de troco errado.
 * - Garante que ninguém trava: hesitação reformula e oferece escolhas sem jamais dizer "errado".
 * - Separa evidência autônoma (`sozinho`) de assistida (`comAjuda` / rota mínima / escolha).
 */
export function avaliarTurnoTarefa(
  progresso: ProgressoTarefas,
  instancia: InstanciaTarefa,
  entradaOpts: EntradaTurnoTarefa,
): AvaliacaoTurnoTarefa {
  const agora = entradaOpts.agora ?? 0
  const next = clonarProgresso(progresso)
  const estado = next.tarefas[instancia.id] ?? criarEstadoInicial(instancia, agora)
  next.tarefas[instancia.id] = estado
  if (estado.fase === 'gancho' || estado.fase === 'mentor') estado.fase = 'fazer'

  const emConversaPosProblema = estado.fase === 'fechamento'
    && estado.fechamentoEtapa === 'conversa'
    && Boolean(instancia.conversaPosProblema)

  if (!emConversaPosProblema && (estado.fase === 'fechamento' || estado.fase === 'reencontro' || estado.fase === 'concluida')) {
    const premio = estado.premio ?? instancia.premios[estado.qualidade ?? 'comAjuda']
    return {
      progresso: next,
      estado,
      evento: 'ja_concluida',
      rotaDetectada: estado.execucao.rotaPedido,
      concluiu: true,
      qualidade: estado.qualidade,
      premio,
      ...(estado.fechamento ? { fechamento: estado.fechamento } : {}),
      assistido: estado.qualidade !== 'sozinho',
      falaNpc: instancia.conversaPosProblema?.respostaEncerramento ?? premio.fala,
      escolhas: [],
      evidencias: [],
      expressoesReconhecidas: [],
      itensCumpridos: [],
    }
  }

  const texto = entradaOpts.entrada.trim()
  const molde = MOLDES_TAREFA[instancia.moldeId]
  const limiteHesitacao = instancia.nivel === 'A1' ? (molde?.hesitacaoAteEscolha ?? 1) : 2
  const apoiosBase = detectarApoiosExternos(instancia.lang, texto, entradaOpts)
  const expressoesRec = texto ? reconhecerExpressoes(instancia, texto) : []
  const itensAchados = texto && entradaOpts.itens?.length ? acharItens(instancia.lang, entradaOpts.itens, texto) : []

  const registrarExpressaoUsada = (exprs: ExpressaoTarefa[]) => {
    for (const e of exprs) {
      if (!estado.execucao.expressoesUsadas.includes(e.orig)) estado.execucao.expressoesUsadas.push(e.orig)
    }
  }

  const pedeAjudaExplicita = /^(?:ajuda|socorro|nao entendi|não entendi)$/i.test(texto)
    || instancia.alternativasValidas.some(a => a.intencao === 'ajuda' && casaFalaOuVariantes(instancia.lang, texto, a))
  const ehHesitacaoExplicita = !texto || HESITACAO_RE.test(texto) || pedeAjudaExplicita

  const finalizarFazer = (opts: {
    evento: 'pedido_aceito' | 'troco_corrigido' | 'variacao_concluida' | 'sem_notar'
    semNotar?: boolean
    assistidoNoTurno: boolean
    evidencias: Evidencia[]
    itensCumpridos: string[]
    falaConclusaoPreferida?: Fala
    etapaAparte: EtapaAparteTarefa
  }): AvaliacaoTurnoTarefa => {
    const qualidade: PremioQualidade = opts.semNotar ? 'semNotar' : (
      estado.execucao.rotaPedido === 'completa'
      && !estado.execucao.usouAjuda
      && !estado.execucao.usouEscolha
      && !estado.execucao.usouRotaMinima
      && !estado.execucao.variacaoAssistida
      && !opts.assistidoNoTurno
    ) ? 'sozinho' : 'comAjuda'
    const premio = instancia.premios[qualidade]
    estado.qualidade = qualidade
    estado.premio = premio
    estado.execucao.etapa = 'concluida'
    delete estado.execucao.emVariacao
    estado.execucao.oferecendoEscolha = false
    estado.execucao.concluidaEm = agora
    estado.fase = 'fechamento'
    estado.atualizadaEm = agora

    if (instancia.conversaPosProblema) {
      estado.fechamentoEtapa = 'conversa'
      estado.posProblemaTurnos = 0
      estado.execucao.hesitacoes = 0
      const aparte = selecionarAparteTarefa(instancia, 'fechamento')
      return {
        progresso: next,
        estado,
        evento: opts.evento,
        rotaDetectada: estado.execucao.rotaPedido,
        concluiu: false,
        qualidade,
        premio,
        ...(aparte.length ? { aparte } : {}),
        assistido: opts.assistidoNoTurno,
        falaNpc: instancia.conversaPosProblema.fala,
        escolhas: [],
        evidencias: opts.evidencias,
        expressoesReconhecidas: expressoesRec,
        itensCumpridos: opts.itensCumpridos,
      }
    }

    const aparte = selecionarAparteTarefa(instancia, opts.etapaAparte)
    return {
      progresso: next,
      estado,
      evento: opts.evento,
      rotaDetectada: estado.execucao.rotaPedido,
      concluiu: true,
      qualidade,
      premio,
      ...(aparte.length ? { aparte } : {}),
      assistido: opts.assistidoNoTurno,
      falaNpc: opts.falaConclusaoPreferida ?? (opts.semNotar ? instancia.falasObstaculo.entregaTrocoErrado : premio.fala),
      escolhas: [],
      evidencias: opts.evidencias,
      expressoesReconhecidas: expressoesRec,
      itensCumpridos: opts.itensCumpridos,
    }
  }

  // Subetapa pós-problema no fechamento: mantém a conversa no personagem antes de encerrar e agendar reencontros.
  if (emConversaPosProblema && instancia.conversaPosProblema) {
    const pos = instancia.conversaPosProblema
    const minTurnos = Math.max(1, pos.minimoTurnos ?? 1)
    const aparteFech = selecionarAparteTarefa(instancia, 'fechamento')
    const fecharPosProblema = (
      voluntario: boolean,
      evidencias: Evidencia[],
      itensCumpridos: string[],
      assistido: boolean,
    ): AvaliacaoTurnoTarefa => {
      estado.fechamentoEtapa = 'resumo'
      estado.execucao.oferecendoEscolha = false
      if (voluntario) estado.posProblemaEncerradoVoluntariamente = true
      estado.atualizadaEm = agora

      const fech = gerarFechamentoTarefa(next, instancia, { agora })
      const ag = agendarReencontros(fech.progresso, instancia, { agora })
      const estadoFinal = ag.progresso.tarefas[instancia.id]
      estadoFinal.fechamentoEtapa = 'resumo'
      estadoFinal.fechamento = fech.resumo

      return {
        progresso: ag.progresso,
        estado: estadoFinal,
        evento: 'fechamento_concluido',
        rotaDetectada: estadoFinal.execucao.rotaPedido,
        concluiu: true,
        qualidade: estadoFinal.qualidade,
        premio: estadoFinal.premio,
        fechamento: fech.resumo,
        reencontrosAgendados: ag.agendados,
        ...(aparteFech.length ? { aparte: aparteFech } : {}),
        assistido,
        falaNpc: pos.respostaEncerramento,
        escolhas: [],
        evidencias,
        expressoesReconhecidas: expressoesRec,
        itensCumpridos,
      }
    }

    if (entradaOpts.encerrarFechamento || ehEncerramentoVoluntario(instancia.lang, texto)) {
      if (texto && !entradaOpts.encerrarFechamento) {
        estado.execucao.falasJogador.push(texto)
        registrarExpressaoUsada(expressoesRec)
      }
      const itensCumpridos = [...new Set([...expressoesRec.flatMap(e => e.curriculo), ...itensAchados])]
      const assistido = apoiosBase.length > 0
      if (assistido) estado.execucao.usouAjuda = true
      const evidencias = itensCumpridos.length
        ? montarEvidenciasTurno(instancia, entradaOpts, itensCumpridos, assistido, apoiosBase, agora, estado.execucao.tentativas.length + 1)
        : []
      return fecharPosProblema(true, evidencias, itensCumpridos, assistido)
    }

    if (ehHesitacaoExplicita) {
      estado.execucao.hesitacoes += 1
      const oferecer = pedeAjudaExplicita || estado.execucao.hesitacoes >= limiteHesitacao
      estado.execucao.oferecendoEscolha = oferecer
      estado.execucao.tentativas.push({
        t: agora, entrada: texto, usouEscolha: entradaOpts.usouEscolha, usouAjuda: apoiosBase.length > 0, etapa: 'hesitacao', entendeu: false,
      })
      estado.atualizadaEm = agora
      const escolhas = oferecer ? escolhasParaEtapa(instancia, 'pos_problema') : []
      return {
        progresso: next,
        estado,
        evento: oferecer ? 'hesitacao_escolha' : 'hesitacao_reformular',
        rotaDetectada: estado.execucao.rotaPedido,
        concluiu: false,
        qualidade: estado.qualidade,
        premio: estado.premio,
        ...(aparteFech.length ? { aparte: aparteFech } : {}),
        assistido: true,
        falaNpc: pos.fala,
        escolhas,
        evidencias: [],
        expressoesReconhecidas: [],
        itensCumpridos: [],
      }
    }

    const usouEsperada = pos.expressoesEsperadas.some(ex => {
      const f = falaDeItem(ex)
      return casaFrase(instancia.lang, texto, f.orig) || (f.rom && casaFrase(instancia.lang, texto, f.rom))
    })
    const assistido = apoiosBase.length > 0
    if (assistido) estado.execucao.usouAjuda = true
    estado.execucao.falasJogador.push(texto)
    registrarExpressaoUsada(expressoesRec)
    estado.posProblemaTurnos = (estado.posProblemaTurnos ?? 0) + (usouEsperada ? 1 : 0)
    estado.execucao.hesitacoes = 0
    estado.execucao.oferecendoEscolha = false
    estado.execucao.tentativas.push({
      t: agora, entrada: texto, usouEscolha: entradaOpts.usouEscolha, usouAjuda: assistido, etapa: 'pos_problema', entendeu: true,
    })
    estado.atualizadaEm = agora

    const itensCumpridos = [...new Set([
      ...(usouEsperada ? (pos.curriculo ?? []) : []),
      ...expressoesRec.flatMap(e => e.curriculo),
      ...itensAchados,
    ])]
    const evidencias = montarEvidenciasTurno(instancia, entradaOpts, itensCumpridos, assistido, apoiosBase, agora, estado.execucao.tentativas.length)

    if (usouEsperada && estado.posProblemaTurnos >= minTurnos) {
      return fecharPosProblema(false, evidencias, itensCumpridos, assistido)
    }

    return {
      progresso: next,
      estado,
      evento: 'pos_problema_continuacao',
      rotaDetectada: estado.execucao.rotaPedido,
      concluiu: false,
      qualidade: estado.qualidade,
      premio: estado.premio,
      ...(aparteFech.length ? { aparte: aparteFech } : {}),
      assistido,
      falaNpc: pos.fala,
      escolhas: [],
      evidencias,
      expressoesReconhecidas: expressoesRec,
      itensCumpridos,
    }
  }

  // Subetapa Variação dentro de `fazer`: recuperação na história com um elemento trocado, sem nunca dizer "errado".
  if ((estado.execucao.emVariacao || estado.execucao.etapa === 'variacao') && instancia.variacao && !estado.execucao.variacaoConcluida) {
    const v = instancia.variacao
    const aparteVar = selecionarAparteTarefa(instancia, 'variacao')
    const varMatch = !ehHesitacaoExplicita ? detectarVariacao(instancia, texto, entradaOpts.apontou) : null
    if (varMatch) {
      const apoios = entradaOpts.apontou && !apoiosBase.includes('apontar') ? [...apoiosBase, 'apontar'] : [...apoiosBase]
      const assistido = apoios.length > 0
      if (assistido) {
        estado.execucao.usouAjuda = true
        estado.execucao.variacaoAssistida = true
      }
      if (entradaOpts.usouEscolha) estado.execucao.usouEscolha = true
      estado.execucao.variacaoConcluida = true
      delete estado.execucao.emVariacao
      estado.execucao.hesitacoes = 0
      estado.execucao.oferecendoEscolha = false
      if (texto) estado.execucao.falasJogador.push(texto)
      registrarExpressaoUsada(expressoesRec)
      estado.execucao.tentativas.push({
        t: agora, entrada: texto, apontou: entradaOpts.apontou, usouEscolha: entradaOpts.usouEscolha,
        usouAjuda: assistido, etapa: 'variacao', entendeu: true,
      })

      const itensCumpridos = [...new Set([
        ...(v.curriculo ?? []),
        ...expressoesRec.flatMap(e => e.curriculo),
        ...itensAchados,
      ])]
      const evidencias = montarEvidenciasTurno(instancia, entradaOpts, itensCumpridos, assistido, apoios, agora, estado.execucao.tentativas.length)

      if (temObstaculoTroco(instancia) && !estado.execucao.trocoConferido) {
        estado.execucao.trocoErradoEntregue = true
        estado.execucao.etapa = 'troco'
        estado.atualizadaEm = agora
        return {
          progresso: next,
          estado,
          evento: 'variacao_concluida',
          rotaDetectada: estado.execucao.rotaPedido,
          concluiu: false,
          ...(aparteVar.length ? { aparte: aparteVar } : {}),
          assistido,
          falaNpc: instancia.falasObstaculo.entregaTrocoErrado,
          escolhas: [],
          evidencias,
          expressoesReconhecidas: expressoesRec,
          itensCumpridos,
        }
      }

      return finalizarFazer({
        evento: 'variacao_concluida',
        assistidoNoTurno: assistido,
        evidencias,
        itensCumpridos,
        falaConclusaoPreferida: v.respostaLocal,
        etapaAparte: 'variacao',
      })
    }

    // Hesitação na variação -> nunca diz "errado", reformula e oferece escolha guiada
    estado.execucao.hesitacoes += 1
    const oferecer = pedeAjudaExplicita || estado.execucao.hesitacoes >= limiteHesitacao
    estado.execucao.oferecendoEscolha = oferecer
    estado.execucao.tentativas.push({
      t: agora, entrada: texto, apontou: entradaOpts.apontou, usouEscolha: entradaOpts.usouEscolha,
      usouAjuda: apoiosBase.length > 0, etapa: 'hesitacao', entendeu: false,
    })
    estado.atualizadaEm = agora
    const escolhas = oferecer ? escolhasParaEtapa(instancia, 'variacao') : []
    return {
      progresso: next,
      estado,
      evento: oferecer ? 'hesitacao_escolha' : 'hesitacao_reformular',
      rotaDetectada: estado.execucao.rotaPedido,
      concluiu: false,
      ...(aparteVar.length ? { aparte: aparteVar } : {}),
      assistido: true,
      falaNpc: v.reformula ?? v.fala,
      escolhas,
      evidencias: [],
      expressoesReconhecidas: [],
      itensCumpridos: [],
    }
  }

  // Etapa B: o pedido já foi feito e o troco errado foi entregue -> espera conferência do troco (ou pergunta de preço)
  if (estado.execucao.pedidoFeito && estado.execucao.trocoErradoEntregue && !estado.execucao.trocoConferido) {
    if (entradaOpts.aceitarTroco || ehEncerramentoVoluntario(instancia.lang, texto)) {
      if (texto) estado.execucao.falasJogador.push(texto)
      return finalizarFazer({
        evento: 'sem_notar', semNotar: true, assistidoNoTurno: true,
        evidencias: [], itensCumpridos: [], etapaAparte: 'troco',
      })
    }
    const trocoMatch = !ehHesitacaoExplicita ? detectarTroco(instancia, texto) : null
    if (trocoMatch) {
      const assistido = apoiosBase.length > 0
      if (assistido) estado.execucao.usouAjuda = true
      if (entradaOpts.usouEscolha) estado.execucao.usouEscolha = true
      estado.execucao.trocoConferido = true
      estado.execucao.notouTroco = true
      estado.execucao.oferecendoEscolha = false
      if (texto) estado.execucao.falasJogador.push(texto)
      registrarExpressaoUsada(expressoesRec)
      if ('papel' in trocoMatch && !estado.execucao.expressoesUsadas.includes(trocoMatch.orig)) {
        estado.execucao.expressoesUsadas.push(trocoMatch.orig)
      }
      estado.execucao.tentativas.push({
        t: agora, entrada: texto, apontou: entradaOpts.apontou, usouEscolha: entradaOpts.usouEscolha,
        usouAjuda: assistido, etapa: 'troco', entendeu: true,
      })

      const itensCumpridos = [...new Set([
        ...(trocoMatch.curriculo ?? []),
        ...expressoesRec.flatMap(e => e.curriculo),
        ...itensAchados,
      ])]
      const evidencias = montarEvidenciasTurno(instancia, entradaOpts, itensCumpridos, assistido, apoiosBase, agora, estado.execucao.tentativas.length)

      if (instancia.variacao && !estado.execucao.variacaoConcluida) {
        estado.execucao.emVariacao = true
        estado.execucao.etapa = 'variacao'
        estado.execucao.hesitacoes = 0
        estado.execucao.oferecendoEscolha = false
        estado.atualizadaEm = agora
        const aparteVar = selecionarAparteTarefa(instancia, 'variacao')
        return {
          progresso: next,
          estado,
          evento: 'variacao_iniciada',
          rotaDetectada: estado.execucao.rotaPedido,
          concluiu: false,
          ...(aparteVar.length ? { aparte: aparteVar } : {}),
          assistido,
          falaNpc: instancia.variacao.fala,
          escolhas: [],
          evidencias,
          expressoesReconhecidas: expressoesRec,
          itensCumpridos,
        }
      }

      return finalizarFazer({
        evento: 'troco_corrigido',
        assistidoNoTurno: assistido,
        evidencias,
        itensCumpridos,
        etapaAparte: 'troco',
      })
    }

    const precoMatch = !ehHesitacaoExplicita ? detectarPreco(instancia, texto) : null
    if (precoMatch) {
      const assistido = apoiosBase.length > 0
      estado.execucao.perguntouPreco = true
      if (texto) estado.execucao.falasJogador.push(texto)
      registrarExpressaoUsada(expressoesRec)
      if ('papel' in precoMatch && !estado.execucao.expressoesUsadas.includes(precoMatch.orig)) {
        estado.execucao.expressoesUsadas.push(precoMatch.orig)
      }
      estado.execucao.tentativas.push({
        t: agora, entrada: texto, usouEscolha: entradaOpts.usouEscolha, usouAjuda: assistido, etapa: 'preco', entendeu: true,
      })
      estado.atualizadaEm = agora
      const itensCumpridos = [...new Set([...(precoMatch.curriculo ?? []), ...expressoesRec.flatMap(e => e.curriculo), ...itensAchados])]
      const evidencias = montarEvidenciasTurno(instancia, entradaOpts, itensCumpridos, assistido, apoiosBase, agora, estado.execucao.tentativas.length)
      return {
        progresso: next,
        estado,
        evento: 'preco_respondido',
        concluiu: false,
        assistido,
        falaNpc: instancia.falasObstaculo.respostaPreco,
        escolhas: [],
        evidencias,
        expressoesReconhecidas: expressoesRec,
        itensCumpridos,
      }
    }

    // Hesitação ou fala não reconhecida na etapa do troco -> nunca diz "errado", reformula e oferece escolha!
    estado.execucao.hesitacoes += 1
    const oferecer = pedeAjudaExplicita || estado.execucao.hesitacoes >= limiteHesitacao
    estado.execucao.oferecendoEscolha = oferecer
    estado.execucao.tentativas.push({
      t: agora, entrada: texto, usouEscolha: entradaOpts.usouEscolha, usouAjuda: apoiosBase.length > 0, etapa: 'hesitacao', entendeu: false,
    })
    estado.atualizadaEm = agora
    const escolhas = oferecer ? escolhasParaEtapa(instancia, 'troco') : []
    const falaNpc = oferecer
      ? (instancia.falasObstaculo.ofereceEscolhaTroco ?? instancia.falasObstaculo.reformulaTroco)
      : instancia.falasObstaculo.reformulaTroco
    return {
      progresso: next,
      estado,
      evento: oferecer ? 'hesitacao_escolha' : 'hesitacao_reformular',
      concluiu: false,
      assistido: true,
      falaNpc,
      escolhas,
      evidencias: [],
      expressoesReconhecidas: [],
      itensCumpridos: [],
    }
  }

  // Etapa A: ainda não fez o pedido -> aceita pergunta de preço ou pedido em qualquer uma das 3 rotas
  if (!ehHesitacaoExplicita) {
    const precoMatch = detectarPreco(instancia, texto)
    if (precoMatch) {
      const assistido = apoiosBase.length > 0
      estado.execucao.perguntouPreco = true
      if (texto) estado.execucao.falasJogador.push(texto)
      registrarExpressaoUsada(expressoesRec)
      if ('papel' in precoMatch && !estado.execucao.expressoesUsadas.includes(precoMatch.orig)) {
        estado.execucao.expressoesUsadas.push(precoMatch.orig)
      }
      estado.execucao.tentativas.push({
        t: agora, entrada: texto, usouEscolha: entradaOpts.usouEscolha, usouAjuda: assistido, etapa: 'preco', entendeu: true,
      })
      estado.atualizadaEm = agora
      const itensCumpridos = [...new Set([...(precoMatch.curriculo ?? []), ...expressoesRec.flatMap(e => e.curriculo), ...itensAchados])]
      const evidencias = montarEvidenciasTurno(instancia, entradaOpts, itensCumpridos, assistido, apoiosBase, agora, estado.execucao.tentativas.length)
      return {
        progresso: next,
        estado,
        evento: 'preco_respondido',
        concluiu: false,
        assistido,
        falaNpc: instancia.falasObstaculo.respostaPreco,
        escolhas: [],
        evidencias,
        expressoesReconhecidas: expressoesRec,
        itensCumpridos,
      }
    }

    const pedidoMatch = detectarRotaPedido(instancia, texto, entradaOpts.apontou)
    if (pedidoMatch) {
      const ehMinima = pedidoMatch.rota === 'minima'
      const apoios = ehMinima && !apoiosBase.includes('apontar') ? [...apoiosBase, 'apontar'] : [...apoiosBase]
      const assistido = ehMinima || apoios.length > 0

      estado.execucao.pedidoFeito = true
      estado.execucao.rotaPedido = pedidoMatch.rota
      estado.execucao.hesitacoes = 0
      estado.execucao.oferecendoEscolha = false
      if (ehMinima) estado.execucao.usouRotaMinima = true
      if (assistido) estado.execucao.usouAjuda = true
      if (entradaOpts.usouEscolha) estado.execucao.usouEscolha = true
      if (texto) estado.execucao.falasJogador.push(texto)
      registrarExpressaoUsada(expressoesRec)
      // Registra também a expressão principal da rota se o jogador usou uma variante aceita ou apontar + palavra curta.
      const exprRota = instancia.expressoes.find(e => e.rota === pedidoMatch.rota || e.papel === `pedido-${pedidoMatch.rota}`)
      if (exprRota && !estado.execucao.expressoesUsadas.includes(exprRota.orig)) {
        estado.execucao.expressoesUsadas.push(exprRota.orig)
      }
      estado.execucao.tentativas.push({
        t: agora, entrada: texto, apontou: entradaOpts.apontou || ehMinima, usouEscolha: entradaOpts.usouEscolha,
        usouAjuda: assistido, etapa: 'pedido', rotaDetectada: pedidoMatch.rota, entendeu: true,
      })
      estado.atualizadaEm = agora

      const itensCumpridos = [...new Set([
        ...pedidoMatch.curriculo,
        ...(exprRota?.curriculo ?? []),
        ...expressoesRec.flatMap(e => e.curriculo),
        ...itensAchados,
      ])]
      const evidencias = montarEvidenciasTurno(
        instancia,
        { ...entradaOpts, apontou: entradaOpts.apontou || ehMinima },
        itensCumpridos,
        assistido,
        apoios,
        agora,
        estado.execucao.tentativas.length,
      )

      const temTroco = temObstaculoTroco(instancia)
      if (instancia.variacao && !estado.execucao.variacaoConcluida && (!temTroco || instancia.variacao.momento === 'apos_pedido')) {
        estado.execucao.emVariacao = true
        estado.execucao.etapa = 'variacao'
        const aparteVar = selecionarAparteTarefa(instancia, 'variacao')
        return {
          progresso: next,
          estado,
          evento: 'variacao_iniciada',
          rotaDetectada: pedidoMatch.rota,
          concluiu: false,
          ...(aparteVar.length ? { aparte: aparteVar } : {}),
          assistido,
          falaNpc: instancia.variacao.fala,
          escolhas: [],
          evidencias,
          expressoesReconhecidas: expressoesRec,
          itensCumpridos,
        }
      }

      if (temTroco) {
        estado.execucao.trocoErradoEntregue = true
        estado.execucao.etapa = 'troco'
        const apartePed = selecionarAparteTarefa(instancia, 'pedido')
        return {
          progresso: next,
          estado,
          evento: 'pedido_aceito',
          rotaDetectada: pedidoMatch.rota,
          concluiu: false,
          ...(apartePed.length ? { aparte: apartePed } : {}),
          assistido,
          falaNpc: instancia.falasObstaculo.entregaTrocoErrado,
          escolhas: [],
          evidencias,
          expressoesReconhecidas: expressoesRec,
          itensCumpridos,
        }
      }

      return finalizarFazer({
        evento: 'pedido_aceito',
        assistidoNoTurno: assistido,
        evidencias,
        itensCumpridos,
        etapaAparte: 'pedido',
      })
    }
  }

  // Hesitação / não reconhecido na etapa do pedido -> nunca trava, nunca diz "errado"
  estado.execucao.hesitacoes += 1
  const oferecer = pedeAjudaExplicita || estado.execucao.hesitacoes >= limiteHesitacao
  estado.execucao.oferecendoEscolha = oferecer
  estado.execucao.tentativas.push({
    t: agora, entrada: texto, apontou: entradaOpts.apontou, usouEscolha: entradaOpts.usouEscolha,
    usouAjuda: apoiosBase.length > 0, etapa: 'hesitacao', entendeu: false,
  })
  estado.atualizadaEm = agora
  const escolhas = oferecer ? escolhasParaEtapa(instancia, 'pedido') : []
  const falaNpc = oferecer
    ? (instancia.falasObstaculo.ofereceEscolhaPedido ?? instancia.falasObstaculo.reformulaPedido)
    : instancia.falasObstaculo.reformulaPedido

  return {
    progresso: next,
    estado,
    evento: oferecer ? 'hesitacao_escolha' : 'hesitacao_reformular',
    concluiu: false,
    assistido: true,
    falaNpc,
    escolhas,
    evidencias: [],
    expressoesReconhecidas: [],
    itensCumpridos: [],
  }
}

export interface ResultadoSemNotar {
  progresso: ProgressoTarefas
  estado: EstadoTarefa
  qualidade: 'semNotar'
  premio: PremioTarefa
  comentaNpc: string
  falaComentario: Fala
}

/** Fase 3 (desfecho alternativo): o jogador sai sem notar o troco errado; quem deu o gancho confere depois e comenta. */
export function concluirSemNotar(
  progresso: ProgressoTarefas,
  instancia: InstanciaTarefa,
  opts: { agora?: number } = {},
): ResultadoSemNotar {
  const av = avaliarTurnoTarefa(progresso, instancia, { entrada: '', aceitarTroco: true, agora: opts.agora })
  if (av.qualidade !== 'semNotar') throw new Error('O troco precisa ser entregue antes de aceitá-lo.')
  const premio = instancia.premios.semNotar
  return {
    progresso: av.progresso, estado: av.estado, qualidade: 'semNotar', premio,
    comentaNpc: premio.comentaNpc ?? instancia.ganchoNpc, falaComentario: premio.fala,
  }
}

// ---------------------------------------------------------------------------
// Fase 4 — Fechamento ("você disse X, um nativo diria Y, também dá para dizer Z")
// ---------------------------------------------------------------------------

export interface ResultadoFechamento {
  progresso: ProgressoTarefas
  estado: EstadoTarefa
  resumo: ResumoFechamento
}

/** Fase 4: produz resumo de fechamento e entradas prontas para gravar em `vocab.ts`/caderno. */
export function gerarFechamentoTarefa(
  progresso: ProgressoTarefas,
  instancia: InstanciaTarefa,
  opts: { agora?: number } = {},
): ResultadoFechamento {
  const agora = opts.agora ?? 0
  const next = clonarProgresso(progresso)
  const estado = next.tarefas[instancia.id] ?? criarEstadoInicial(instancia, agora)
  next.tarefas[instancia.id] = estado

  const rotaUsada: RotaTipo = estado.execucao.rotaPedido ?? 'minima'
  const qualidade: PremioQualidade = estado.qualidade ?? (estado.execucao.notouTroco ? (estado.execucao.usouAjuda || estado.execucao.usouRotaMinima ? 'comAjuda' : 'sozinho') : 'semNotar')
  const voceDisse = estado.execucao.falasJogador.length
    ? estado.execucao.falasJogador.join(' / ')
    : instancia.rotas[rotaUsada].fala.orig

  const porRota = instancia.fechamento?.porRota?.[rotaUsada]
  const nativoDiria: Fala = porRota?.nativoDiria ?? instancia.fechamento?.nativoDiria ?? instancia.rotas.completa.fala
  let tambemPodeDizer: Fala = porRota?.tambemPodeDizer ?? instancia.fechamento?.tambemPodeDizer ?? instancia.rotas.curta.fala
  if (fraseIgual(instancia.lang, nativoDiria.orig, tambemPodeDizer.orig)) {
    tambemPodeDizer = instancia.rotas.curta.fala
  }

  const usadasSet = new Set(estado.execucao.expressoesUsadas)
  const usadas: ExpressaoTarefa[] = []
  const faltantes: ExpressaoTarefa[] = []
  for (const expr of instancia.expressoes) {
    const usou = usadasSet.has(expr.orig)
      || estado.execucao.falasJogador.some(fala => casaFrase(instancia.lang, fala, expr.orig))
    if (usou) usadas.push(expr)
    else faltantes.push(expr)
  }

  const contextoVocab = `tarefa:${instancia.id}`
  const vistas = new Set<string>()
  const entradasVocab: SaveWordInput[] = []
  const addEntrada = (termo: string, pt: string) => {
    const chave = normalizar(instancia.lang, termo)
    if (!chave || vistas.has(chave)) return
    vistas.add(chave)
    entradasVocab.push({
      lang: instancia.lang,
      termo,
      pt,
      contexto: contextoVocab,
      fonte: 'quest',
      now: agora,
      saved: true,
    })
  }
  addEntrada(nativoDiria.orig, nativoDiria.pt)
  addEntrada(tambemPodeDizer.orig, tambemPodeDizer.pt)
  for (const e of usadas) addEntrada(e.orig, e.pt)
  for (const e of faltantes) addEntrada(e.orig, e.pt)

  const resumo: ResumoFechamento = {
    tarefaId: instancia.id,
    lang: instancia.lang,
    qualidade,
    rotaUsada,
    voceDisse,
    nativoDiria: { ...nativoDiria },
    tambemPodeDizer: { ...tambemPodeDizer },
    usadas,
    faltantes,
    entradasVocab,
    ...(instancia.conversaPosProblema ? { recapitulacaoNpc: { ...instancia.conversaPosProblema.respostaEncerramento } } : {}),
    geradoEm: agora,
  }

  estado.fechamento = resumo
  estado.atualizadaEm = agora

  return { progresso: next, estado, resumo }
}

/** Grava todas as entradas do fechamento no `VocabStore` compartilhado (sem criar SRS paralelo). */
export function gravarFechamentoNoVocab(store: VocabStore, resumo: ResumoFechamento, now?: number): VocabEntry[] {
  return resumo.entradasVocab.map(item => saveWord(store, { ...item, ...(now !== undefined ? { now } : {}) }))
}

// ---------------------------------------------------------------------------
// Fase 5 — Reencontro nas próximas 3 missões/conversas com outros moradores
// ---------------------------------------------------------------------------

/** Fase 5: agenda retorno das expressões nas próximas 3 missões/conversas com outros moradores. */
export function agendarReencontros(
  progresso: ProgressoTarefas,
  instancia: InstanciaTarefa,
  opts: { agora?: number } = {},
): { progresso: ProgressoTarefas; agendados: ReencontroAgendado[] } {
  const agora = opts.agora ?? 0
  const next = clonarProgresso(progresso)
  const estado = next.tarefas[instancia.id] ?? criarEstadoInicial(instancia, agora)
  next.tarefas[instancia.id] = estado

  const jaExistentes = next.reencontros.filter(r => r.tarefaId === instancia.id)
  if (jaExistentes.length > 0) {
    return { progresso: next, agendados: jaExistentes }
  }

  const molde = MOLDES_TAREFA[instancia.moldeId]
  const totalSlots = molde?.reencontro.missoesSeguintes ?? 3
  const elegiveis = instancia.reencontro.filter(r => r.npc && r.npc !== instancia.obstaculoNpc)
  if (elegiveis.length === 0) return { progresso: next, agendados: [] }

  const expressoesFallback = estado.fechamento?.faltantes.length
    ? estado.fechamento.faltantes.slice(0, 3).map(e => e.orig)
    : instancia.expressoes.filter(e => e.papel === 'preco' || e.papel === 'troco').map(e => e.orig)

  const agendados: ReencontroAgendado[] = []
  for (let i = 0; i < totalSlots; i++) {
    const base = elegiveis[i % elegiveis.length]
    const item: ReencontroAgendado = {
      id: `${instancia.id}:r:${i + 1}:${base.npc}`,
      tarefaId: instancia.id,
      npc: base.npc,
      situacao: base.situacao,
      fala: { ...base.fala },
      expressoes: base.expressoes.length ? [...base.expressoes] : [...expressoesFallback],
      curriculo: [...(base.curriculo ?? [])],
      ...(base.respostaLocal ? { respostaLocal: { ...base.respostaLocal } } : {}),
      ordem: i + 1,
      missaoBase: next.missoesContadas,
      janelaMissoes: base.janelaMissoes ?? totalSlots,
      consumido: false,
    }
    agendados.push(item)
    next.reencontros.push(item)
  }

  estado.reencontrosIds = agendados.map(a => a.id)
  estado.fase = 'reencontro'
  estado.atualizadaEm = agora

  return { progresso: next, agendados }
}

/** Devolve o reencontro ativo para um morador, respeitando a janela de missões e evitando repetir antes dos outros. */
export function reencontroAtivoParaNpc(
  progresso: ProgressoTarefas,
  npcId: string,
  opts: { missaoAtual?: number; tarefaId?: string } = {},
): ReencontroAgendado | null {
  const candidatos = progresso.reencontros.filter(r =>
    !r.consumido
    && r.npc === npcId
    && (!opts.tarefaId || r.tarefaId === opts.tarefaId)
    && (opts.missaoAtual === undefined || opts.missaoAtual - r.missaoBase <= r.janelaMissoes),
  )
  for (const r of candidatos) {
    // Se um mesmo NPC foi ciclado para um 3º slot (ex.: 2 moradores cobrindo 3 missões),
    // aguarda os demais moradores distintos da mesma tarefa receberem sua vez antes de repetir.
    const mesmaTarefa = progresso.reencontros.filter(x => x.tarefaId === r.tarefaId)
    const distintos = new Set(mesmaTarefa.map(x => x.npc)).size
    if (r.ordem > distintos) {
      const haOutroAntes = mesmaTarefa.some(x => !x.consumido && x.ordem <= distintos && x.npc !== r.npc)
      if (haOutroAntes) continue
    }
    return r
  }
  return null
}

/** Marca um reencontro agendado como consumido e conclui a tarefa quando todos os reencontros terminarem. */
export function consumirReencontro(
  progresso: ProgressoTarefas,
  reencontroId: string,
  opts: { agora?: number; incrementarMissao?: boolean } = {},
): { progresso: ProgressoTarefas; consumido: ReencontroAgendado | null; tarefaConcluida: boolean } {
  const agora = opts.agora ?? 0
  const next = clonarProgresso(progresso)
  const item = next.reencontros.find(r => r.id === reencontroId)
  if (!item || item.consumido) {
    return { progresso: next, consumido: null, tarefaConcluida: false }
  }
  item.consumido = true
  item.consumidoEm = agora
  if (opts.incrementarMissao !== false) next.missoesContadas += 1

  const restantes = next.reencontros.filter(r => r.tarefaId === item.tarefaId && !r.consumido)
  const tarefaConcluida = restantes.length === 0
  const estado = next.tarefas[item.tarefaId]
  if (estado) {
    estado.atualizadaEm = agora
    if (tarefaConcluida) {
      estado.fase = 'concluida'
      estado.concluidaEm = agora
    }
  }
  return { progresso: next, consumido: item, tarefaConcluida }
}

// ---------------------------------------------------------------------------
// Validador puro de instância de cidade
// ---------------------------------------------------------------------------

export interface ContextoValidacaoTarefa {
  cidade: CityContent
  fichas?: Record<string, Ficha>
  curriculo?: readonly ItemCurriculo[]
  listaAlvo?: ListaAlvo | null
  rpg?: RpgCatalog
}

function normLema(lang: string, texto: string): string {
  const semArtigo = normalizeTerm(texto, lang)
  const n = normalizar(lang, semArtigo || texto).trim()
  return n || normalizarLatino(texto).trim()
}

function indiceListaAlvo(lista: ListaAlvo): Set<string> {
  const idx = new Set<string>()
  const add = (s?: string) => {
    if (!s?.trim()) return
    const a = normLema(lista.lang, s)
    const b = normalizar(lista.lang, s).trim()
    if (a) idx.add(a)
    if (b) idx.add(b)
  }
  for (const p of lista.palavras) {
    add(p.l)
    add(termoAlvo(p))
    for (const alt of p.alt ?? []) add(alt)
    for (const f of p.f ?? []) add(f)
    if (p.p) add(p.p)
  }
  return idx
}

function objetoNoLexicoOuCurriculo(lang: string, lema: string, cidade: CityContent, curriculo: readonly ItemCurriculo[]): boolean {
  const alvo = normLema(lang, lema)
  if (!alvo) return false
  for (const w of cidade.lexicon) {
    if (normLema(lang, w.de) === alvo || normalizar(lang, w.de).trim() === alvo) return true
    if (w.re) {
      try { if (new RegExp(w.re, 'i').test(lema)) return true } catch { /* regex inválida no dado */ }
    }
  }
  for (const it of curriculo) {
    if (it.obsoleto) continue
    if (it.tipo === 'lex') {
      const sufixo = it.id.split('.').slice(2).join('.')
      if (normLema(lang, sufixo) === alvo) return true
    }
    if (it.formas?.some(f => normLema(lang, f) === alvo || (ehLatino(lang) && contemPalavras(f, lema)))) return true
  }
  return false
}

function assinaturaPremio(p: PremioTarefa): string {
  return [
    p.reward?.item ?? '',
    p.reward?.collect ?? '',
    p.reward?.friend ?? '',
    p.reward?.xp ?? 0,
    p.reward?.money ?? 0,
    p.trocoCentavos ?? '',
    p.comentaNpc ?? '',
    p.pontuacao ?? '',
  ].join('|')
}

function pontuacaoNumerica(p: PremioTarefa): { xp: number; money: number; troco: number; bonus: number; pontos: number } {
  const bonus = (p.reward?.item ? 1 : 0) + (p.reward?.collect ? 1 : 0) + (p.reward?.friend ? 1 : 0)
  return {
    xp: p.reward?.xp ?? 0,
    money: p.reward?.money ?? 0,
    troco: p.trocoCentavos ?? 0,
    bonus,
    pontos: p.pontuacao ?? 0,
  }
}

export function premioSuperior(a: PremioTarefa, b: PremioTarefa): boolean {
  const pa = pontuacaoNumerica(a)
  const pb = pontuacaoNumerica(b)
  if (pa.xp < pb.xp || pa.money < pb.money || pa.troco < pb.troco || pa.pontos < pb.pontos) return false
  return pa.bonus > pb.bonus || pa.xp > pb.xp || pa.money > pb.money || pa.troco > pb.troco || pa.pontos > pb.pontos
}

const ETAPAS_APARTE_VALIDAS = new Set<string>(['pedido', 'troco', 'variacao', 'fechamento', 'reencontro'])

/**
 * Validador compartilhado (usado por `tarefa.ts` e `tarefa-estado.ts`, sem duplicar regras divergentes)
 * para os campos opcionais `variacao`, `conversaPosProblema` e `aparte`.
 */
export function validarExtensoesTarefa(
  raw: { variacao?: unknown; conversaPosProblema?: unknown; aparte?: unknown },
  ctx: { idsCurriculo?: ReadonlySet<string> | null; aceitarAliasesUi?: boolean } = {},
): string[] {
  const erros: string[] = []
  const add = (msg: string) => erros.push(msg)
  const idsCurriculo = ctx.idsCurriculo
  const aceitarUi = Boolean(ctx.aceitarAliasesUi)
  const isRec = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v)
  const temTexto = (v: unknown): boolean => typeof v === 'string' && v.trim().length > 0
  const checarFalaNpc = (campo: string, valor: unknown, obrigatoria: boolean) => {
    if (valor === undefined || valor === null) {
      if (obrigatoria) add(`${campo}: fala (orig/pt) ausente`)
      return
    }
    if (!isRec(valor)) {
      add(`${campo}: fala inválida`)
      return
    }
    const orig = typeof valor.orig === 'string' ? valor.orig.trim() : ''
    const pt = typeof valor.pt === 'string' ? valor.pt.trim() : ''
    if (!orig || !pt) {
      add(`${campo}: orig/pt ausente`)
      return
    }
    if (temPalavraErrado({ orig, pt })) {
      add(`${campo}: morador nunca deve dizer "errado"`)
    }
  }
  const checarCurriculoIds = (onde: string, ids: unknown) => {
    if (ids === undefined) return
    if (!Array.isArray(ids)) {
      add(`${onde}: curriculo deve ser uma lista de ids`)
      return
    }
    for (const id of ids) {
      if (typeof id !== 'string' || !id.trim()) {
        add(`${onde}: id de currículo vazio`)
      } else if (idsCurriculo && !idsCurriculo.has(id.trim())) {
        add(`${onde}: item de currículo inexistente "${id.trim()}"`)
      }
    }
  }
  const checarEnsinoLista = (onde: string, lista: unknown) => {
    if (!Array.isArray(lista)) return
    lista.forEach((item, idx) => {
      if (typeof item === 'string') {
        if (!item.trim()) add(`${onde}[${idx}]: item vazio`)
        return
      }
      if (!isRec(item)) {
        add(`${onde}[${idx}]: item inválido`)
        return
      }
      const orig = typeof item.orig === 'string' ? item.orig.trim() : ''
      const nota = typeof item.nota === 'string' ? item.nota.trim() : ''
      if (!orig && !nota) add(`${onde}[${idx}]: contém item vazio`)
    })
  }

  if (raw.variacao !== undefined) {
    if (!isRec(raw.variacao)) {
      add('variacao inválida')
    } else {
      const v = raw.variacao
      const elemento = v.elemento ?? (aceitarUi ? (v.tipo ?? v.eixo) : undefined)
      const situacao = v.situacao ?? (aceitarUi ? (v.descricaoPt ?? v.mudanca ?? v.descricao ?? v.resumoPt) : undefined)
      const falaVar = v.fala ?? (aceitarUi ? (v.prompt ?? v.pedido) : undefined)
      const aceitaLista = v.aceita ?? (aceitarUi ? (v.respostasValidas ?? v.alternativas ?? v.respostas) : undefined)
      if (!temTexto(elemento)) add('variacao.elemento ausente')
      if (!temTexto(situacao)) add('variacao.situacao ausente')
      checarFalaNpc('variacao.fala', falaVar, true)
      if (v.reformula !== undefined) checarFalaNpc('variacao.reformula', v.reformula, true)
      if (v.respostaLocal !== undefined) checarFalaNpc('variacao.respostaLocal', v.respostaLocal, true)
      if (!Array.isArray(aceitaLista) || aceitaLista.length === 0) {
        add('variacao.aceita deve conter pelo menos uma formulação válida')
      } else {
        let validas = 0
        aceitaLista.forEach((item, idx) => {
          const orig = typeof item === 'string'
            ? item.trim()
            : isRec(item) && typeof item.orig === 'string'
              ? item.orig.trim()
              : ''
          if (!orig) add(`variacao.aceita[${idx}]: formulação vazia`)
          else validas++
        })
        if (validas === 0) add('variacao.aceita deve conter pelo menos uma formulação válida')
      }
      if (v.momento !== undefined && v.momento !== 'apos_pedido' && v.momento !== 'apos_obstaculo') {
        add(`variacao.momento inválido: "${String(v.momento)}"`)
      }
      checarCurriculoIds('variacao.curriculo', v.curriculo)
      if (aceitarUi && v.ensino !== undefined) checarEnsinoLista('variacao.ensino', v.ensino)
    }
  }

  if (raw.conversaPosProblema !== undefined) {
    if (!isRec(raw.conversaPosProblema)) {
      add('conversaPosProblema inválida')
    } else {
      const p = raw.conversaPosProblema
      const falaRef = p.fala !== undefined ? p.fala : (aceitarUi ? (p.abertura ?? p.pergunta) : undefined)
      const falaCampo = p.fala !== undefined || !aceitarUi ? 'conversaPosProblema.fala' : 'conversaPosProblema.abertura'
      const encRef = p.respostaEncerramento !== undefined
        ? p.respostaEncerramento
        : (aceitarUi ? (p.recapitulacao ?? p.encerramento ?? p.despedida ?? p.respostaLocal) : undefined)
      const encCampo = p.respostaEncerramento !== undefined || !aceitarUi
        ? 'conversaPosProblema.respostaEncerramento'
        : 'conversaPosProblema.recapitulacao'

      const assunto = p.assunto ?? (aceitarUi ? (p.situacaoPt ?? p.situacao ?? p.contexto ?? p.descricaoPt) : undefined)
      if (!temTexto(assunto)) add('conversaPosProblema.assunto ausente')
      checarFalaNpc(falaCampo, falaRef, true)
      checarFalaNpc(encCampo, encRef, true)

      const listaEsp = p.expressoesEsperadas ?? (aceitarUi ? (p.expressoesAlvo ?? p.expressoes) : undefined)
      if (!Array.isArray(listaEsp) || listaEsp.length === 0) {
        add('conversaPosProblema.expressoesEsperadas deve conter pelo menos uma expressão')
      } else if (Array.isArray(listaEsp) && listaEsp.length > 0) {
        let validas = 0
        listaEsp.forEach((item, idx) => {
          const orig = typeof item === 'string'
            ? item.trim()
            : isRec(item) && typeof item.orig === 'string'
              ? item.orig.trim()
              : ''
          if (!orig) {
            add(`conversaPosProblema.expressoesEsperadas[${idx}]: expressão vazia`)
          } else {
            validas++
            if (idsCurriculo && CURRICULO_ID_RE.test(orig) && !idsCurriculo.has(orig)) {
              add(`conversaPosProblema.expressoesEsperadas[${idx}]: item de currículo inexistente "${orig}"`)
            }
          }
        })
        if (validas === 0) add('conversaPosProblema.expressoesEsperadas deve conter pelo menos uma expressão')
      }
      if (p.minimoTurnos !== undefined) {
        if (typeof p.minimoTurnos !== 'number' || !Number.isInteger(p.minimoTurnos) || p.minimoTurnos < 1) {
          add(`conversaPosProblema.minimoTurnos deve ser inteiro >= 1 (recebeu ${String(p.minimoTurnos)})`)
        }
      }
      checarCurriculoIds('conversaPosProblema.curriculo', p.curriculo)
      if (aceitarUi && p.ensino !== undefined) checarEnsinoLista('conversaPosProblema.ensino', p.ensino)
    }
  }

  if (raw.aparte !== undefined) {
    if (!Array.isArray(raw.aparte)) {
      add('aparte deve ser uma lista')
    } else {
      raw.aparte.forEach((item, idx) => {
        if (!isRec(item)) {
          add(`aparte[${idx}]: item inválido`)
          return
        }
        const orig = typeof item.orig === 'string' ? item.orig.trim() : ''
        const pt = typeof item.pt === 'string' ? item.pt.trim() : ''
        const nota = typeof item.nota === 'string' ? item.nota.trim() : ''
        if (!orig || !pt) add(`aparte[${idx}]: orig/pt ausente`)
        if (!nota) add(`aparte[${idx}]: nota didática ausente`)
        if (item.etapa !== undefined && (typeof item.etapa !== 'string' || !ETAPAS_APARTE_VALIDAS.has(item.etapa))) {
          add(`aparte[${idx}]: etapa inválida "${String(item.etapa)}"`)
        }
      })
    }
  }

  return erros
}

/**
 * Valida uma instância de tarefa contra molde, cidade, fichas, currículo, lista-alvo do nível e catálogo RPG.
 * Retorna lista de erros legíveis (vazio = aprovada).
 */
export function validarInstanciaTarefa(
  instancia: InstanciaTarefa,
  ctx: ContextoValidacaoTarefa,
  // O formato legado não declara lemas: o adaptador checa o texto das frases e os aliases crus.
  opts: { formatoNormalizado?: boolean } = {},
): string[] {
  const erros: string[] = []
  const where = instancia.id || '(sem id)'
  const add = (msg: string) => erros.push(`${where}: ${msg}`)

  if (!instancia.id?.trim()) add('id da tarefa ausente')
  if (!instancia.titulo?.trim()) add('título da tarefa ausente')
  if (!instancia.lugar?.trim()) add('lugar da tarefa ausente')
  if (!instancia.objetivoObservavel?.trim()) add('objetivoObservavel ausente')

  // 1. Molde
  const molde = MOLDES_TAREFA[instancia.moldeId]
  if (!molde) {
    add(`moldeId inexistente: "${instancia.moldeId}"`)
  } else if (!molde.niveisSuportados.includes(instancia.nivel)) {
    add(`nível ${instancia.nivel} não suportado pelo molde ${molde.id}`)
  }

  // 2. NPCs (existem na cidade e nas fichas)
  const npcsCidade = new Set(ctx.cidade.npcs.map(n => n.id))
  const checarNpc = (papel: string, npcId: string | undefined) => {
    if (!npcId?.trim()) { add(`${papel} ausente`); return false }
    if (!npcsCidade.has(npcId)) { add(`${papel} "${npcId}" não existe em cidade.npcs`); return false }
    if (ctx.fichas && !ctx.fichas[npcId]) { add(`${papel} "${npcId}" não existe em fichas`); return false }
    return true
  }
  checarNpc('ganchoNpc', instancia.ganchoNpc)
  checarNpc('mentorNpc', instancia.mentorNpc)
  checarNpc('obstaculoNpc', instancia.obstaculoNpc)

  // 3. Currículo e RPG
  const idsCurriculo = ctx.curriculo ? new Set(ctx.curriculo.filter(i => !i.obsoleto).map(i => i.id)) : null
  const checarCurriculo = (onde: string, ids?: readonly string[]) => {
    for (const id of ids ?? []) {
      if (idsCurriculo && !idsCurriculo.has(id)) add(`${onde}: item de currículo inexistente "${id}"`)
    }
  }
  if (ctx.curriculo && !instancia.can?.length) add('can ausente')
  checarCurriculo('can', instancia.can)

  const idsRpg = ctx.rpg ? new Set(ctx.rpg.items.map(i => i.id)) : null
  for (const item of instancia.pedido?.itens ?? []) {
    if (item.itemId && idsRpg && !idsRpg.has(item.itemId)) add(`pedido: item RPG inexistente "${item.itemId}"`)
  }

  // Conferência aritmética do gancho (quando há orçamento)
  if (instancia.gancho) {
    const { orcamentoCentavos, custoEsperadoCentavos, trocoCertoCentavos, trocoErradoCentavos } = instancia.gancho
    if (!instancia.gancho.resumoPt?.trim()) add('gancho.situacao ausente')
    if (!instancia.gancho.fala?.orig?.trim() || !instancia.gancho.fala?.pt?.trim()) add('gancho.fala orig/pt ausente')
    if (orcamentoCentavos > 0) {
      const soma = (instancia.pedido?.itens ?? []).reduce((total, p) => total + p.quantidade * p.precoCentavos, 0)
      if (soma !== custoEsperadoCentavos) add(`total do pedido ${soma} ≠ ${custoEsperadoCentavos}`)
      if (orcamentoCentavos - custoEsperadoCentavos !== trocoCertoCentavos) {
        add(`gancho: trocoCertoCentavos (${trocoCertoCentavos}) não fecha com orçamento (${orcamentoCentavos}) - custo (${custoEsperadoCentavos})`)
      }
      if (trocoErradoCentavos < 0 || trocoErradoCentavos === trocoCertoCentavos) {
        add(`gancho: trocoErradoCentavos (${trocoErradoCentavos}) deve diferir do troco certo (${trocoCertoCentavos})`)
      }
    }
  } else {
    add('gancho ausente')
  }

  // 4. Três rotas obrigatórias (completa, curta, mínima com apontar: true + palavra curta)
  for (const tipo of ROTAS_TAREFA) {
    const rota = instancia.rotas?.[tipo]
    if (!rota) {
      add(`rota obrigatória ausente: "${tipo}"`)
      continue
    }
    if (rota.tipo !== tipo) add(`rota "${tipo}" declara tipo divergente "${rota.tipo}"`)
    if (!rota.fala?.orig?.trim() || !rota.fala?.pt?.trim()) add(`rota "${tipo}" sem fala (orig/pt)`)
    checarCurriculo(`rota ${tipo}`, rota.curriculo)
    if (tipo === 'minima') {
      if (rota.apontar !== true) add('rota mínima precisa declarar apontar: true')
      const curta = (rota.palavraCurta ?? rota.fala?.orig ?? '').trim()
      if (!curta) add('rota mínima precisa de palavra curta')
      else if (curta.split(/\s+/).length > 4) add(`rota mínima deve usar palavra/frase curta (recebeu "${curta}")`)
    }
  }

  // 5. Expressões (6–10) e validação contra lista-alvo do nível + objetosLocais
  const minExpr = molde?.expressoes.min ?? 6
  const maxExpr = molde?.expressoes.max ?? 10
  const exprs = instancia.expressoes ?? []
  if (exprs.length < minExpr || exprs.length > maxExpr) {
    add(`expressoes deve ter entre ${minExpr} e ${maxExpr} itens (tem ${exprs.length})`)
  }
  if (ctx.listaAlvo && (ctx.listaAlvo.lang !== instancia.lang || ctx.listaAlvo.nivel !== instancia.nivel)) {
    add(`lista-alvo (${ctx.listaAlvo.lang}-${ctx.listaAlvo.nivel}) não corresponde à tarefa (${instancia.lang}-${instancia.nivel})`)
  }
  const idxLista = ctx.listaAlvo ? indiceListaAlvo(ctx.listaAlvo) : null
  const locaisDeclarados = new Set((instancia.objetosLocais ?? []).map(o => normLema(instancia.lang, o)).filter(Boolean))
  for (const obj of instancia.objetosLocais ?? []) {
    if (!objetoNoLexicoOuCurriculo(instancia.lang, obj, ctx.cidade, ctx.curriculo ?? [])) {
      add(`objetosLocais: "${obj}" não consta no léxico nem no currículo da cidade`)
    }
  }
  exprs.forEach((expr, idx) => {
    const rot = `expressao[${idx}] ("${expr.orig ?? ''}")`
    if (!expr.orig?.trim() || !expr.pt?.trim()) add(`${rot}: orig/pt ausente`)
    if (ctx.curriculo && !expr.curriculo?.length) add(`${rot}: curriculo vazio`)
    checarCurriculo(rot, expr.curriculo)
    if (opts.formatoNormalizado) return
    if (!expr.alvosLista?.length) {
      add(`${rot}: alvosLista vazio`)
    } else {
      for (const lema of expr.alvosLista) {
        const n = normLema(instancia.lang, lema)
        const nRaw = normalizar(instancia.lang, lema).trim()
        if (!n && !nRaw) { add(`${rot}: lema vazio em alvosLista`); continue }
        if (!idxLista || idxLista.has(n) || idxLista.has(nRaw)) continue
        if (locaisDeclarados.has(n) && objetoNoLexicoOuCurriculo(instancia.lang, lema, ctx.cidade, ctx.curriculo ?? [])) continue
        add(`${rot}: lema "${lema}" ausente da lista-alvo ${instancia.lang}-${instancia.nivel} (e não liberado via objetosLocais no léxico/currículo)`)
      }
    }
  })

  // 6. Alternativas válidas
  const alts = instancia.alternativasValidas ?? []
  if (alts.length < (molde?.alternativasValidas.minTotal ?? 2)) {
    add(`alternativasValidas precisa de pelo menos ${molde?.alternativasValidas.minTotal ?? 2} entradas`)
  }
  for (const intencao of molde?.alternativasValidas.intencoesObrigatorias ?? []) {
    const temAlt = alts.some(a => a.intencao === intencao)
    const temExpr = exprs.some(e => (intencao === 'troco' && e.papel === 'troco') || (intencao === 'pedido' && Boolean(e.rota)))
    if (!temAlt && !temExpr) add(`falta alternativa válida para intenção "${intencao}"`)
  }
  alts.forEach((a, idx) => {
    if (!a.orig?.trim() || !a.pt?.trim()) add(`alternativasValidas[${idx}]: orig/pt ausente`)
    checarCurriculo(`alternativasValidas[${idx}]`, a.curriculo)
  })

  // 7. Falas do obstáculo: nunca dizer "errado"
  if (!instancia.falasObstaculo) {
    add('falasObstaculo ausente')
  } else {
    const checarFalaSemErrado = (campo: string, f?: Fala) => {
      if (!f?.orig?.trim() || !f?.pt?.trim()) { add(`falasObstaculo.${campo}: orig/pt ausente`); return }
      if (temPalavraErrado(f)) {
        add(`falasObstaculo.${campo}: morador nunca deve dizer "errado"`)
      }
    }
    checarFalaSemErrado('abertura', instancia.falasObstaculo.abertura)
    checarFalaSemErrado('entregaTrocoErrado', instancia.falasObstaculo.entregaTrocoErrado)
    checarFalaSemErrado('respostaPreco', instancia.falasObstaculo.respostaPreco)
    checarFalaSemErrado('reformulaPedido', instancia.falasObstaculo.reformulaPedido)
    checarFalaSemErrado('reformulaTroco', instancia.falasObstaculo.reformulaTroco)
  }

  for (const [campo, fala] of [
    ['gancho', instancia.gancho?.fala],
    ...QUALIDADES_TAREFA.map(q => [`premio:${q}`, instancia.premios?.[q]?.fala] as const),
    ...(instancia.reencontro ?? []).flatMap(r => [[`reencontro:${r.npc}`, r.fala], [`reencontro:${r.npc}.respostaLocal`, r.respostaLocal]] as const),
    ['ofereceEscolhaPedido', instancia.falasObstaculo?.ofereceEscolhaPedido],
    ['ofereceEscolhaTroco', instancia.falasObstaculo?.ofereceEscolhaTroco],
  ] as readonly (readonly [string, Fala | undefined])[]) {
    if (temPalavraErrado(fala)) add(`${campo}: morador nunca deve dizer "errado"`)
  }

  // 8. Prêmios distintos (`sozinho` > `comAjuda` > `semNotar`)
  for (const q of QUALIDADES_TAREFA) {
    const p = instancia.premios?.[q]
    if (!p) { add(`prêmio ausente para qualidade "${q}"`); continue }
    if (p.qualidade !== q) add(`prêmio "${q}" declara qualidade divergente "${p.qualidade}"`)
    if (!p.descricaoPt?.trim()) add(`prêmio "${q}" sem descricaoPt`)
    if (!p.fala?.orig?.trim() || !p.fala?.pt?.trim()) add(`prêmio "${q}" sem fala`)
    if (p.reward?.item && idsRpg && !idsRpg.has(p.reward.item)) add(`prêmio "${q}": item RPG inexistente "${p.reward.item}"`)
    if (p.comentaNpc) checarNpc(`prêmio ${q}.comentaNpc`, p.comentaNpc)
  }
  if (instancia.premios?.sozinho && instancia.premios?.comAjuda && instancia.premios?.semNotar) {
    const { sozinho, comAjuda, semNotar } = instancia.premios
    const sigs = [assinaturaPremio(sozinho), assinaturaPremio(comAjuda), assinaturaPremio(semNotar)]
    if (new Set(sigs).size !== 3) {
      add('prêmios não distinguem materialmente sozinho, comAjuda e semNotar')
    } else {
      if (!premioSuperior(sozinho, comAjuda)) add('prêmio sozinho deve superar comAjuda')
      if (!premioSuperior(comAjuda, semNotar)) add('prêmio comAjuda deve superar semNotar')
    }
  }

  // 9. Reencontro (>= 2 moradores válidos distintos do obstaculoNpc)
  const reencontros = instancia.reencontro ?? []
  const minMoradores = molde?.reencontro.minMoradoresDistintos ?? 2
  if (reencontros.length === 0) {
    add('reencontro ausente')
  } else {
    const validosDistintos = new Set<string>()
    reencontros.forEach((r, idx) => {
      const rot = `reencontro[${idx}]`
      const okNpc = checarNpc(`${rot}.npc`, r.npc)
      if (r.npc === instancia.obstaculoNpc) add(`${rot}: morador "${r.npc}" precisa ser distinto do obstaculoNpc`)
      else if (okNpc) {
        if (validosDistintos.has(r.npc)) add(`reencontro repete NPC: ${r.npc}`)
        validosDistintos.add(r.npc)
      }
      if (!r.situacao?.trim()) add(`${rot}: situacao ausente`)
      if (!r.fala?.orig?.trim() || !r.fala?.pt?.trim()) add(`${rot}: fala (orig/pt) ausente`)
      if (!r.expressoes?.some(e => e.trim())) add(`${rot}: expressoes vazio`)
      checarCurriculo(rot, r.curriculo)
      for (const ex of r.expressoes ?? []) {
        if (idsCurriculo && CURRICULO_ID_RE.test(ex) && !idsCurriculo.has(ex)) {
          add(`${rot}: item de currículo inexistente em expressoes "${ex}"`)
        }
      }
    })
    if (validosDistintos.size < minMoradores) {
      add(`reencontro precisa de pelo menos ${minMoradores} moradores válidos distintos do obstaculoNpc (tem ${validosDistintos.size})`)
    }
  }

  // 10. Extensões opcionais (T-20): variação em fazer, conversa pós-problema no fechamento e aparte do professor
  if (!opts.formatoNormalizado) for (const erro of validarExtensoesTarefa(instancia, { idsCurriculo })) add(erro)

  return erros
}
