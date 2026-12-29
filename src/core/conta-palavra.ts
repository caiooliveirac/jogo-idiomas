// Motor puro da mecânica #1: "Conta da palavra" (lousa de fiado + margem do Wanderbuch).
// Zero DOM, zero Three.js, zero áudio, zero rede, zero `if` de personagem ou cidade.
// Reutiliza `casamento.ts`, `pedagogia.ts`, `vocab.ts`, `conversa/escrita.ts` e `game.ts`.
import { answerKey, matchChoice } from './casamento.ts'
import { fracaoNativa, nomeIdioma, parecePortuguesBr } from './conversa/escrita.ts'
import {
  CONTA_PALAVRA_SCHEMA,
  normalizeContaPalavra,
  normalizeContasPalavraMap,
  type ContaPalavraEstado,
  type ContasPalavraMapa,
  type ContaStatus,
} from './conta-palavra-estado.ts'
import { npcPos, recordEvidence, TALK_RADIUS, type Game } from './game.ts'
import { dist } from './map.ts'
import type { Assist, Evidence } from './pedagogia.ts'
import { emptyNpcMemory } from './storylets.ts'
import { LEVELS, type Choice, type Level } from './types.ts'
import { normalizeTerm, review, saveWord } from './vocab.ts'

export {
  CONTA_PALAVRA_SCHEMA,
  normalizeContaPalavra,
  normalizeContasPalavraMap,
  type ContaPalavraEstado,
  type ContasPalavraMapa,
  type ContaStatus,
}

export interface ContaPalavraParErrado {
  id: string
  /** Formas aceitas para este desvio plausível (ex.: ['der Käse', 'Käse', 'einen Käse']). */
  producoes: readonly string[]
  /** Reformulação bem-humorada na boca do morador, contendo a forma certa. */
  reformulacaoDe: string
  reformulacaoPt: string
  /** Tag opcional de memória gravada no morador sem punir afinidade. */
  tag?: string
}

export interface ContaPalavraNivelSpec {
  /** Enunciado curto no balcão (respeita teto 9 / 15 / 24 palavras da jogo-aprender). */
  situacaoDe: string
  situacaoPt: string
  /** Risco/anotação visível na lousa de giz (sem entregar a resposta no B1). */
  lousa: string
  /** Dica sob demanda (revelar conta como assistência 'glosa' => exposição, não quita). */
  dicaPt: string
  /** Resposta-modelo canônica exibida só na ajuda/reformulação. */
  formaCerta: string
  /** Variantes válidas para produção própria (casadas via answerKey/matchChoice). */
  producoesCertas: readonly string[]
  /** Prompt específico quando o jogador tenta quitar no 2º morador (transferência). */
  situacaoTransferenciaDe: string
  situacaoTransferenciaPt: string
  /** Variantes válidas na transferência (se omitido, aceita `producoesCertas`). */
  producoesTransferencia?: readonly string[]
}

export interface ContaPalavraDef {
  id: string
  v: typeof CONTA_PALAVRA_SCHEMA
  cityId: string
  lang: string
  /** Modalidade honesta da fatia: digitar = 'escrita-curta' / skill 'escrita' (nunca 'fala'). */
  modalidade: 'escrita-curta'
  skill: 'escrita'
  /** Termo canônico já presente no lexicon da cidade (ex.: 'die Tüte'). */
  termo: string
  termoPt: string
  /** IDs reais do currículo do idioma (ex.: src/content/curriculo/de.ts). */
  curriculo: readonly string[]
  /** Morador/balcão onde a lousa nasce. */
  donoNpcId: string
  donoNome: string
  lugarNome: string
  /** Moradores alternativos na mesma língua onde a dívida também pode ser quitada (transferência). */
  transferenciaNpcIds: readonly string[]
  transferenciaNomes: Readonly<Record<string, string>>
  /** Item ou benefício cotidiano entregue mesmo se errar/pedir ajuda (nunca tranca). */
  entregaCotidiana: string
  /** Fala curta quando o jogador abre a dívida por ajuda ou erro (entrega o pão + risca a lousa). */
  falaAberturaDe: string
  falaAberturaPt: string
  /** Fala curta quando o jogador quita sem ajuda no dono ou por transferência. */
  falaQuitouDe: string
  falaQuitouPt: string
  falaTransferiuDe: string
  falaTransferiuPt: string
  /** Fala de reformulação para entrada vazia/irreconhecível (sempre entrega e segue). */
  falaReformaDe: string
  falaReformaPt: string
  /** Pares plausíveis de erro que viram humor + reformulação sem travar. */
  paresErrados: readonly ContaPalavraParErrado[]
  /** Graduação A1 / A2 / B1 no mesmo id; nunca bloqueia por nível. */
  niveis: Record<Level, ContaPalavraNivelSpec>
}

export type DesfechoConta =
  | 'quitada-limpa'
  | 'exposicao-assistida'
  | 'erro-plausivel'
  | 'reforma'
  | 'ponte-pt'
  /** Outra conta do mesmo idioma segue aberta: nada abre, nada se grava e o item sai do mesmo jeito. */
  | 'teto-idioma'
  /** Morador informado não é o dono da lousa nem está em `transferenciaNpcIds`: nada se grava e o item sai. */
  | 'local-invalido'
  /** Lousa já quitada anteriormente: operação idempotente sem duplicar evidência nem mutar o estado. */
  | 'ja-quitada'

export interface ResultadoTentativaConta {
  desfecho: DesfechoConta
  quitou: boolean
  transferida: boolean
  /** Invariante T-09: o jogo nunca trava; o item cotidiano sempre sai. */
  segue: true
  falaDe: string
  falaPt: string
  evidence: Evidence
  estado: ContaPalavraEstado
  /** Só em `teto-idioma`: id da conta do mesmo idioma que continua aberta (intacta). */
  bloqueadaPor?: string
}

export interface ContaProximaMatch {
  def: ContaPalavraDef
  npcId: string
  modo: 'dono' | 'transferencia'
  label: string
}

/** Todas as formas que quitariam a lousa neste nível: forma-modelo, produções certas e produções de transferência. */
export function respostasDaConta(def: ContaPalavraDef, level: Level): string[] {
  const spec = def.niveis[level]
  if (!spec) return []
  return [...new Set([spec.formaCerta, ...spec.producoesCertas, ...(spec.producoesTransferencia ?? [])])]
    .filter(r => r?.trim())
}

function tokensDaChave(texto: string, lang: string): string[] {
  const chave = answerKey(texto, lang)
  if (!chave) return []
  // ja/zh: `answerKey` tira os espaços; cada caractere vira um token para a busca contígua.
  return /^(ja|zh)\b/.test(lang) ? [...chave] : chave.split(' ').filter(Boolean)
}

function contemSequencia(texto: readonly string[], alvo: readonly string[]): boolean {
  if (!alvo.length || alvo.length > texto.length) return false
  for (let i = 0; i + alvo.length <= texto.length; i++) {
    if (alvo.every((t, j) => texto[i + j] === t)) return true
  }
  return false
}

/**
 * Diz se um texto exibido ao jogador entrega a resposta da lousa: o núcleo do termo (sem artigo,
 * ex.: "Tüte") ou qualquer forma que quitaria a conta neste nível, comparados por palavras inteiras
 * na chave normalizada do motor (`answerKey`). Devolve a forma encontrada ou `null`.
 * Serve para três coisas: validar o dado (o que aparece antes da ajuda não pode entregar a resposta),
 * marcar como assistida a rodada em que uma fala revelou a forma, e testar a interface sem navegador.
 */
export function textoEntregaResposta(def: ContaPalavraDef, level: Level, texto: string): string | null {
  const lang = def.lang.trim().toLowerCase()
  const tokensTexto = tokensDaChave(texto, lang)
  if (!tokensTexto.length) return null
  const nucleo = normalizeTerm(def.termo, lang)
  for (const resposta of [nucleo, ...respostasDaConta(def, level)]) {
    if (contemSequencia(tokensTexto, tokensDaChave(resposta, lang))) return resposta
  }
  return null
}

/**
 * Nota da margem do Wanderbuch para esta conta. Enquanto a lousa está aberta, a margem copia só o
 * risco de giz do nível (o mesmo apoio i+1 da lousa), nunca o termo no idioma: assim o Caderno não
 * vira cola sem registro de ajuda. Quitada, a margem guarda o termo conquistado.
 * Saves antigos que gravaram o termo numa conta aberta são ignorados aqui (a nota é recalculada).
 */
export function notaMargemConta(
  def: ContaPalavraDef,
  estado: ContaPalavraEstado | undefined,
  level: Level,
): string {
  if (estado?.status === 'quitada') {
    return estado.notaMargem?.trim() || `Quitada em ${def.lugarNome}: ${def.termo}`
  }
  const risco = def.niveis[level]?.lousa ?? ''
  return estado ? `Devo a ${def.donoNome}: ${risco}` : `${def.lugarNome} · ${risco}`
}

/** Valida uma definição declarativa de Conta da palavra (invariante de honestidade de modalidade e completude A1/A2/B1). */
export function validarContaDef(def: ContaPalavraDef): { ok: boolean; erros: string[] } {
  const erros: string[] = []
  if (def.v !== CONTA_PALAVRA_SCHEMA) erros.push(`versão inválida: ${String(def.v)} (esperado ${CONTA_PALAVRA_SCHEMA})`)
  if (!def.id?.trim()) erros.push('id ausente')
  if (!def.cityId?.trim()) erros.push('cityId ausente')
  if (!def.lang?.trim()) erros.push('lang ausente')
  if (!def.termo?.trim()) erros.push('termo ausente')
  if (!def.donoNpcId?.trim()) erros.push('donoNpcId ausente')
  if (!def.falaReformaDe?.trim()) erros.push('falaReformaDe ausente')
  if (def.skill !== 'escrita') erros.push(`skill inválida para escrita no teclado: ${String(def.skill)} (esperado 'escrita')`)
  if (def.modalidade !== 'escrita-curta') erros.push(`modalidade inválida para escrita no teclado: ${String(def.modalidade)} (esperado 'escrita-curta')`)
  if (!Array.isArray(def.curriculo) || def.curriculo.length === 0) erros.push('curriculo vazio')

  for (const level of LEVELS) {
    const spec = def.niveis?.[level]
    if (!spec) {
      erros.push(`nivel ${level} ausente`)
      continue
    }
    if (!spec.situacaoDe?.trim()) erros.push(`nivel ${level}: situacaoDe ausente`)
    if (!spec.lousa?.trim()) erros.push(`nivel ${level}: lousa ausente`)
    if (!spec.formaCerta?.trim()) erros.push(`nivel ${level}: formaCerta ausente`)
    if (!Array.isArray(spec.producoesCertas) || spec.producoesCertas.length === 0) {
      erros.push(`nivel ${level}: producoesCertas vazia`)
      continue
    }
    // O que a lousa mostra antes de qualquer ajuda registrada não pode entregar a resposta
    // (senão a 1ª tentativa vira cópia e infla `demonstrado`).
    const superficies: Array<[string, string | undefined]> = [
      ['lousa', spec.lousa],
      ['situacaoDe', spec.situacaoDe],
      ['situacaoPt', spec.situacaoPt],
      ['situacaoTransferenciaDe', spec.situacaoTransferenciaDe],
      ['situacaoTransferenciaPt', spec.situacaoTransferenciaPt],
      ['entregaCotidiana', def.entregaCotidiana],
      ['donoNome', def.donoNome],
      ['lugarNome', def.lugarNome],
      ...Object.entries(def.transferenciaNomes ?? {}).map(([id, nome]): [string, string] => [`transferenciaNomes.${id}`, nome]),
    ]
    for (const [campo, texto] of superficies) {
      const vazada = texto ? textoEntregaResposta(def, level, texto) : null
      if (vazada) erros.push(`nivel ${level}: ${campo} entrega a resposta antes da ajuda ("${vazada}")`)
    }
  }
  return { ok: erros.length === 0, erros }
}

/** Lista contas abertas para um idioma específico (teto de 1 por idioma). */
export function contasAbertasDoIdioma(
  contas: Readonly<ContasPalavraMapa> | undefined,
  lang: string,
): ContaPalavraEstado[] {
  if (!contas) return []
  const norm = lang.trim().toLowerCase()
  return Object.values(contas).filter(c => c.status === 'aberta' && c.lang.trim().toLowerCase() === norm)
}

/**
 * Conta do mesmo idioma que impede abrir `def` agora (teto de 1 dívida aberta por idioma).
 * `null` quando `def` já tem estado próprio (aberta ou quitada) ou quando nenhuma outra está aberta.
 */
export function contaQueBloqueia(
  contas: Readonly<ContasPalavraMapa> | undefined,
  def: ContaPalavraDef,
): ContaPalavraEstado | null {
  if (!contas || contas[def.id]) return null
  return contasAbertasDoIdioma(contas, def.lang).find(c => c.contaId !== def.id) ?? null
}

function nowOf(g: Game, explicit?: number): number {
  return explicit ?? (g.state.clockBase + Math.round(g.state.t * 1000))
}

function addNpcTagSemAlterarAfinidade(g: Game, npcId: string, tag: string) {
  const mem = (g.state.npcMemory[npcId] ??= emptyNpcMemory())
  if (!mem.tags.includes(tag)) mem.tags.push(tag)
}

/**
 * Abre uma conta na lousa de fiado do balcão, respeitando o teto de 1 dívida aberta por idioma.
 * Integra à fila única de `vocab.ts` (sem SRS paralelo) e grava tag na memória do morador sem punir afinidade.
 */
export function abrirContaPalavra(
  g: Game,
  def: ContaPalavraDef,
  opts?: { now?: number; assist?: Assist },
): { aberta: boolean; motivo?: 'teto-idioma' | 'ja-aberta'; estado: ContaPalavraEstado } {
  const now = nowOf(g, opts?.now)
  const lang = def.lang.trim().toLowerCase()
  const existente = g.state.contas[def.id]
  if (existente && existente.status === 'aberta') {
    return { aberta: false, motivo: 'ja-aberta', estado: existente }
  }

  const abertasMesmoIdioma = contasAbertasDoIdioma(g.state.contas, lang)
  if (abertasMesmoIdioma.length > 0) {
    return { aberta: false, motivo: 'teto-idioma', estado: abertasMesmoIdioma[0] }
  }

  const assistsRodada: Assist[] = opts?.assist && opts.assist !== 'nenhuma' ? [opts.assist] : []
  const estado: ContaPalavraEstado = {
    contaId: def.id,
    lang,
    status: 'aberta',
    abertaEm: now,
    tentativas: 0,
    assistsRodada,
    notaMargem: '',
  }
  estado.notaMargem = notaMargemConta(def, estado, g.state.level)
  g.state.contas[def.id] = estado

  // Entra na fila única de `vocab.ts` sem ir para "Para dizer de novo" nem contar como ouvida:
  // a lousa ainda não mostrou a palavra. Vira revisão quando a forma aparece (ajuda, reformulação ou quitação).
  saveWord(g.state.vocab, {
    lang,
    termo: def.termo,
    pt: def.termoPt,
    contexto: def.niveis[g.state.level].situacaoDe,
    fonte: 'desafio',
    now,
    saved: false,
    heard: false,
  })
  addNpcTagSemAlterarAfinidade(g, def.donoNpcId, `fiado:aberto:${def.id}`)
  g.state.memoryRevision++

  return { aberta: true, estado }
}

/**
 * Registra uso de ajuda/glosa na rodada atual da lousa.
 * Mantém a regra P-26: gera apenas reconhecimento assistido em `vocab.ts` (intervalo não avança) e impede quitação limpa nesta tentativa.
 * Devolve `null` sem mexer em nada quando o teto de 1 dívida por idioma barra esta lousa.
 */
export function registrarAjudaConta(
  g: Game,
  def: ContaPalavraDef,
  assist: Exclude<Assist, 'nenhuma'>,
  now?: number,
): ContaPalavraEstado | null {
  const t = nowOf(g, now)
  let estado = g.state.contas[def.id]
  if (!estado) {
    const res = abrirContaPalavra(g, def, { now: t, assist })
    // Teto por idioma: a ajuda desta lousa não pode marcar a rodada da OUTRA conta aberta.
    if (!res.aberta) return null
    estado = res.estado
  }
  // Lousa já quitada não volta a registrar ajuda nem altera a fila de vocabulário.
  if (estado.status === 'quitada') return estado
  if (!estado.assistsRodada.includes(assist)) {
    estado.assistsRodada.push(assist)
  }
  // A ajuda mostra a forma: a palavra passa a valer para revisão.
  saveWord(g.state.vocab, {
    lang: def.lang,
    termo: def.termo,
    pt: def.termoPt,
    contexto: def.niveis[g.state.level].situacaoDe,
    fonte: 'desafio',
    now: t,
    saved: true,
  })
  review(g.state.vocab, def.termo, 'reconheceu-assistido', { lang: def.lang, now: t })
  g.state.memoryRevision++
  return estado
}

/**
 * Inicia nova rodada sem ajuda numa visita posterior quando a conta continua aberta.
 * Mantém `tentativas` histórico honesto para P-26 (só 1ª tentativa limpa conta como recuperação plena).
 */
export function novaTentativaSemAjuda(g: Game, def: ContaPalavraDef): ContaPalavraEstado | null {
  const estado = g.state.contas[def.id]
  if (!estado || estado.status !== 'aberta') return null
  estado.assistsRodada = []
  g.state.memoryRevision++
  return estado
}

function avaliarTextoConta(
  texto: string,
  def: ContaPalavraDef,
  spec: ContaPalavraNivelSpec,
  transferida: boolean,
): { tipo: 'certa' } | { tipo: 'par-errado'; par: ContaPalavraParErrado } | { tipo: 'nenhum' } {
  const producoesCertas = transferida && spec.producoesTransferencia?.length
    ? [...new Set([...spec.producoesTransferencia, ...spec.producoesCertas])]
    : [...spec.producoesCertas]

  const chave = answerKey(texto, def.lang)
  if (!chave) return { tipo: 'nenhum' }

  // 1. Checagem exata normalizada primeiro (preserva precisão em DE/FR/EN/JA/ZH/ARZ)
  for (const p of producoesCertas) {
    if (answerKey(p, def.lang) === chave) return { tipo: 'certa' }
  }
  if (answerKey(spec.formaCerta, def.lang) === chave) return { tipo: 'certa' }

  for (const par of def.paresErrados) {
    for (const p of par.producoes) {
      if (answerKey(p, def.lang) === chave) return { tipo: 'par-errado', par }
    }
  }

  // 2. Casamento aproximado via `matchChoice` (respeita polaridade, stopwords e contrastes do motor)
  const escolhaCerta: Choice = {
    de: spec.formaCerta,
    pt: def.termoPt,
    ok: true,
    producoes: producoesCertas,
  }
  const escolhasErradas: Array<{ choice: Choice; par: ContaPalavraParErrado }> = def.paresErrados
    .filter(par => par.producoes.length > 0)
    .map(par => ({
      par,
      choice: {
        de: par.producoes[0],
        pt: par.id,
        ok: false,
        producoes: [...par.producoes],
      },
    }))

  const todas: Choice[] = [escolhaCerta, ...escolhasErradas.map(x => x.choice)]
  const casada = matchChoice(texto, todas, def.lang)
  if (!casada) return { tipo: 'nenhum' }
  if (casada === escolhaCerta) return { tipo: 'certa' }
  const err = escolhasErradas.find(x => x.choice === casada)
  if (err) return { tipo: 'par-errado', par: err.par }
  return { tipo: 'nenhum' }
}

/**
 * Fala do morador que mostrou a forma (reformulação, ponte PT) vira ajuda desta rodada:
 * digitar logo em seguida seria cópia, não recuperação. A lousa só apaga numa rodada nova sem ajuda.
 */
function marcarRevelacaoNaRodada(
  estado: ContaPalavraEstado,
  def: ContaPalavraDef,
  level: Level,
  ...falas: string[]
): void {
  if (estado.assistsRodada.includes('glosa')) return
  if (falas.some(f => textoEntregaResposta(def, level, f))) estado.assistsRodada.push('glosa')
}

/**
 * Tentativa numa lousa que o teto de 1 dívida por idioma não deixa abrir: não grava conta nova, não toca
 * na conta que segue aberta, não registra evidência nem mexe em vocab ou afinidade. O jogo segue.
 * `estado` é efêmero (fora de `g.state.contas`), só para a UI ter o que mostrar.
 */
function resultadoTetoIdioma(
  g: Game,
  def: ContaPalavraDef,
  bloqueia: ContaPalavraEstado,
  now: number,
): ResultadoTentativaConta {
  const lang = def.lang.trim().toLowerCase()
  return {
    desfecho: 'teto-idioma',
    quitou: false,
    transferida: false,
    segue: true,
    falaDe: '',
    falaPt: 'Sem fiado novo: a lousa já guarda outra palavra sua neste idioma. O item sai do mesmo jeito.',
    evidence: {
      challengeId: `conta:${def.id}`,
      lang,
      skill: 'escrita',
      ok: false,
      firstTry: false,
      assists: ['nenhuma'],
      t: now,
      modalidade: 'escrita-curta',
      producaoPropria: false,
      detalhe: `Teto de 1 dívida por idioma: "${bloqueia.contaId}" segue aberta; nada registrado.`,
    },
    estado: {
      contaId: def.id,
      lang,
      status: 'aberta',
      abertaEm: now,
      tentativas: 0,
      assistsRodada: [],
      notaMargem: notaMargemConta(def, undefined, g.state.level),
    },
    bloqueadaPor: bloqueia.contaId,
  }
}

/**
 * Diz se `npcId` é um local válido para interagir com `def`: o dono da lousa ou um morador declarado
 * em `def.transferenciaNpcIds`. Evita que o motor puro aceite morador arbitrário como transferência.
 */
export function npcValidoParaConta(def: ContaPalavraDef, npcId: string | undefined): boolean {
  if (typeof npcId !== 'string' || !npcId) return false
  return npcId === def.donoNpcId || def.transferenciaNpcIds.includes(npcId)
}

/**
 * Tentativa com morador fora do dono e de `def.transferenciaNpcIds`: não abre, não quita, não grava
 * tag em `npcMemory` e não altera evidência, vocab nem afinidade. O jogo segue sem travar.
 */
function resultadoLocalInvalido(
  g: Game,
  def: ContaPalavraDef,
  npcId: string,
  now: number,
): ResultadoTentativaConta {
  const lang = def.lang.trim().toLowerCase()
  const existente = g.state.contas[def.id]
  const estado: ContaPalavraEstado = existente
    ? { ...existente, assistsRodada: [...existente.assistsRodada] }
    : {
        contaId: def.id,
        lang,
        status: 'aberta',
        abertaEm: now,
        tentativas: 0,
        assistsRodada: [],
        notaMargem: notaMargemConta(def, undefined, g.state.level),
      }
  return {
    desfecho: 'local-invalido',
    quitou: false,
    transferida: false,
    segue: true,
    falaDe: '',
    falaPt: 'Esta lousa só pode ser quitada no balcão de origem ou nos locais de transferência previstos.',
    evidence: {
      challengeId: `conta:${def.id}`,
      lang,
      skill: 'escrita',
      ok: false,
      firstTry: false,
      assists: ['nenhuma'],
      t: now,
      modalidade: 'escrita-curta',
      producaoPropria: false,
      detalhe: `Local inválido ("${npcId}") para "${def.id}": só dono ou transferenciaNpcIds podem quitar; nada registrado.`,
    },
    estado,
  }
}

/**
 * Tentativa sobre uma lousa já quitada: operação idempotente que preserva estado, evidências,
 * tags e fila de vocabulário sem duplicar crédito nem sobrescrever a quitação original.
 */
function resultadoJaQuitada(
  def: ContaPalavraDef,
  estado: ContaPalavraEstado,
  now: number,
): ResultadoTentativaConta {
  const lang = def.lang.trim().toLowerCase()
  const transferida = Boolean(estado.transferida)
  return {
    desfecho: 'ja-quitada',
    quitou: false,
    transferida,
    segue: true,
    falaDe: transferida ? def.falaTransferiuDe : def.falaQuitouDe,
    falaPt: transferida ? def.falaTransferiuPt : def.falaQuitouPt,
    evidence: {
      challengeId: `conta:${def.id}`,
      lang,
      skill: 'escrita',
      ok: false,
      firstTry: false,
      assists: ['nenhuma'],
      t: now,
      modalidade: 'escrita-curta',
      producaoPropria: false,
      detalhe: `Lousa "${def.id}" já quitada; nova tentativa ignorada sem duplicar evidência.`,
    },
    estado: { ...estado, assistsRodada: [...estado.assistsRodada] },
  }
}

/** O que a UI precisa ao abrir a lousa (painel ou balcão). */
export interface VisitaConta {
  /** `false` só quando o teto de 1 dívida por idioma impede abrir esta lousa; nada muda no estado. */
  abriu: boolean
  motivo?: 'teto-idioma'
  bloqueadaPor?: string
  estado?: ContaPalavraEstado
  /** A ajuda da rodada continua à vista (rodada assistida que ainda não teve tentativa). */
  mostrarAjuda: boolean
}

/**
 * Uma visita à lousa: abre a conta na 1ª vez; depois de uma rodada assistida JÁ tentada, começa rodada
 * nova sem ajuda (`novaTentativaSemAjuda`, `tentativas` intacto para P-26); se a ajuda foi vista e
 * ainda não houve tentativa, ela continua à vista. Teto por idioma: devolve `abriu: false` sem mexer em nada.
 * Regra pura (antes morava no controlador DOM), para o caminho do jogador ser testável sem navegador.
 */
export function visitarContaPalavra(g: Game, def: ContaPalavraDef, opts?: { now?: number }): VisitaConta {
  const prev = g.state.contas[def.id]
  if (!prev) {
    const res = abrirContaPalavra(g, def, { now: opts?.now })
    if (!res.aberta) return { abriu: false, motivo: 'teto-idioma', bloqueadaPor: res.estado.contaId, mostrarAjuda: false }
    return { abriu: true, estado: res.estado, mostrarAjuda: false }
  }
  if (prev.status === 'aberta' && prev.tentativas > 0 && prev.assistsRodada.length > 0) {
    novaTentativaSemAjuda(g, def)
    return { abriu: true, estado: prev, mostrarAjuda: false }
  }
  return { abriu: true, estado: prev, mostrarAjuda: prev.assistsRodada.length > 0 }
}

/**
 * Avalia uma tentativa escrita do jogador na lousa de fiado (no dono ou por transferência noutro morador).
 * Invariante: sempre devolve `segue: true`, nunca trava o jogador nem reduz afinidade.
 */
export function tentarQuitarConta(
  g: Game,
  def: ContaPalavraDef,
  input: string,
  opts?: { npcId?: string; now?: number },
): ResultadoTentativaConta {
  const now = nowOf(g, opts?.now)
  const npcId = opts?.npcId !== undefined ? opts.npcId : def.donoNpcId
  if (!npcValidoParaConta(def, npcId)) {
    return resultadoLocalInvalido(g, def, npcId, now)
  }
  const transferida = npcId !== def.donoNpcId
  const lang = def.lang.trim().toLowerCase()

  let estado = g.state.contas[def.id]
  if (!estado) {
    const res = abrirContaPalavra(g, def, { now })
    // Teto por idioma: o estado devolvido é o da OUTRA conta; quitá-la com esta palavra corromperia o save.
    if (!res.aberta) return resultadoTetoIdioma(g, def, res.estado, now)
    estado = res.estado
  }
  if (estado.status === 'quitada') {
    return resultadoJaQuitada(def, estado, now)
  }

  // Garante que o termo exista na fila única de vocabulário (idempotente).
  saveWord(g.state.vocab, {
    lang,
    termo: def.termo,
    pt: def.termoPt,
    contexto: def.niveis[g.state.level].situacaoDe,
    fonte: 'desafio',
    now,
    saved: true,
  })

  const semAjuda = estado.assistsRodada.length === 0
  const primeiraTentativa = estado.tentativas === 0
  const nivelSpec = def.niveis[g.state.level]
  const texto = input.trim()
  const challengeId = `conta:${def.id}`

  // Entrada vazia: reformula sem punir vocabulário nem lançar exceção.
  if (!texto) {
    const evidence: Evidence = {
      challengeId,
      lang,
      skill: 'escrita',
      ok: false,
      firstTry: primeiraTentativa,
      assists: semAjuda ? ['nenhuma'] : [...estado.assistsRodada],
      t: now,
      modalidade: 'escrita-curta',
      producaoPropria: false,
      detalhe: `Entrada vazia na lousa: reformulação com "${def.termo}".`,
    }
    marcarRevelacaoNaRodada(estado, def, g.state.level, def.falaReformaDe, def.falaReformaPt)
    g.state.memoryRevision++
    return {
      desfecho: 'reforma',
      quitou: false,
      transferida: false,
      segue: true,
      falaDe: def.falaReformaDe,
      falaPt: def.falaReformaPt,
      evidence,
      estado,
    }
  }

  const avaliacao = avaliarTextoConta(texto, def, nivelSpec, transferida)
  estado.tentativas++

  if (avaliacao.tipo === 'certa') {
    if (semAjuda) {
      const evidence: Evidence = {
        challengeId,
        lang,
        skill: 'escrita',
        ok: true,
        firstTry: primeiraTentativa,
        assists: ['nenhuma'],
        t: now,
        modalidade: 'escrita-curta',
        producaoPropria: true,
        detalhe: transferida
          ? `Quitou "${def.termo}" por transferência em ${def.transferenciaNomes[npcId] ?? npcId}.`
          : `Quitou "${def.termo}" na lousa de ${def.donoNome}.`,
      }
      recordEvidence(g, evidence, {
        alvo: challengeId,
        cena: challengeId,
        texto,
        entrada: 'escrita',
        palavras: [def.termo],
      })
      if (primeiraTentativa) {
        review(g.state.vocab, def.termo, 'recuperou', { lang, now })
      } else {
        review(g.state.vocab, def.termo, 'reconheceu-assistido', { lang, now })
      }
      estado.status = 'quitada'
      estado.quitadaEm = now
      estado.quitadaEmNpcId = npcId
      estado.transferida = transferida
      const localNome = transferida ? (def.transferenciaNomes[npcId] ?? npcId) : def.lugarNome
      estado.notaMargem = transferida
        ? `Quitada em ${localNome} (transferida): ${def.termo}`
        : `Quitada em ${def.lugarNome}: ${def.termo}`

      addNpcTagSemAlterarAfinidade(g, def.donoNpcId, `fiado:quitado:${def.id}`)
      if (transferida) {
        addNpcTagSemAlterarAfinidade(g, npcId, `fiado:transferido:${def.id}`)
      }
      g.state.memoryRevision++

      return {
        desfecho: 'quitada-limpa',
        quitou: true,
        transferida,
        segue: true,
        falaDe: transferida ? def.falaTransferiuDe : def.falaQuitouDe,
        falaPt: transferida ? def.falaTransferiuPt : def.falaQuitouPt,
        evidence,
        estado,
      }
    }

    // Acertou com ajuda/glosa: exposição honesta (demonstrado = 0) e lousa permanece aberta.
    const evidence: Evidence = {
      challengeId,
      lang,
      skill: 'escrita',
      ok: true,
      firstTry: false,
      assists: [...estado.assistsRodada],
      t: now,
      modalidade: 'escrita-curta',
      producaoPropria: false,
      detalhe: `Reproduziu "${def.termo}" com ajuda (apenas exposição; risco permanece na lousa).`,
    }
    recordEvidence(g, evidence, {
      alvo: challengeId,
      cena: challengeId,
      texto,
      entrada: 'escrita',
    })
    review(g.state.vocab, def.termo, 'reconheceu-assistido', { lang, now })
    g.state.memoryRevision++

    return {
      desfecho: 'exposicao-assistida',
      quitou: false,
      transferida: false,
      segue: true,
      falaDe: def.falaAberturaDe,
      falaPt: def.falaAberturaPt,
      evidence,
      estado,
    }
  }

  if (avaliacao.tipo === 'par-errado') {
    const par = avaliacao.par
    estado.ultimoDesvio = par.id
    const evidence: Evidence = {
      challengeId,
      lang,
      skill: 'escrita',
      ok: false,
      firstTry: primeiraTentativa,
      assists: semAjuda ? ['nenhuma'] : [...estado.assistsRodada],
      t: now,
      modalidade: 'escrita-curta',
      producaoPropria: false,
      detalhe: `Desvio plausível (${par.id}): reformulação com "${def.termo}".`,
    }
    recordEvidence(g, evidence, {
      alvo: challengeId,
      cena: challengeId,
      texto,
      entrada: 'escrita',
    })
    review(g.state.vocab, def.termo, 'errou', { lang, now })
    marcarRevelacaoNaRodada(estado, def, g.state.level, par.reformulacaoDe, par.reformulacaoPt)
    if (par.tag) {
      addNpcTagSemAlterarAfinidade(g, npcId, par.tag)
    }
    g.state.memoryRevision++

    return {
      desfecho: 'erro-plausivel',
      quitou: false,
      transferida: false,
      segue: true,
      falaDe: par.reformulacaoDe,
      falaPt: par.reformulacaoPt,
      evidence,
      estado,
    }
  }

  // Ponte em português: acolhe com a forma no idioma-alvo sem penalizar como erro lexical.
  if (parecePortuguesBr(texto, lang) && fracaoNativa(lang, texto) < 0.5) {
    const assists: Assist[] = [...new Set<Assist>([...estado.assistsRodada, 'glosa'])]
    const evidence: Evidence = {
      challengeId,
      lang,
      skill: 'escrita',
      ok: false,
      firstTry: primeiraTentativa,
      assists,
      t: now,
      modalidade: 'escrita-curta',
      producaoPropria: false,
      detalhe: `Ponte em português acolhida com "${nivelSpec.formaCerta}".`,
    }
    recordEvidence(g, evidence, {
      alvo: challengeId,
      cena: challengeId,
      texto,
      entrada: 'escrita',
    })
    marcarRevelacaoNaRodada(estado, def, g.state.level, nivelSpec.formaCerta)
    g.state.memoryRevision++

    return {
      desfecho: 'ponte-pt',
      quitou: false,
      transferida: false,
      segue: true,
      falaDe: nivelSpec.formaCerta,
      falaPt: `Em ${nomeIdioma(lang)} você pode dizer assim: "${nivelSpec.formaCerta}" (${def.termoPt}).`,
      evidence,
      estado,
    }
  }

  // Entrada não reconhecida: reformula com gentileza e entrega o item cotidiano sem travar.
  const evidence: Evidence = {
    challengeId,
    lang,
    skill: 'escrita',
    ok: false,
    firstTry: primeiraTentativa,
    assists: semAjuda ? ['nenhuma'] : [...estado.assistsRodada],
    t: now,
    modalidade: 'escrita-curta',
    producaoPropria: false,
    detalhe: `Reformulação acolhedora com "${def.termo}".`,
  }
  recordEvidence(g, evidence, {
    alvo: challengeId,
    cena: challengeId,
    texto,
    entrada: 'escrita',
  })
  marcarRevelacaoNaRodada(estado, def, g.state.level, def.falaReformaDe, def.falaReformaPt)
  g.state.memoryRevision++

  return {
    desfecho: 'reforma',
    quitou: false,
    transferida: false,
    segue: true,
    falaDe: def.falaReformaDe,
    falaPt: def.falaReformaPt,
    evidence,
    estado,
  }
}

/** Saída explícita sem skill: fecha a lousa sem chamar `errou`, sem tocar afinidade e mantendo o estado atual. */
export function sairDaContaSemTravar(_g: Game, _def: ContaPalavraDef): { segue: true } {
  return { segue: true }
}

function temNpcNaCidade(g: Game, npcId: string): boolean {
  return Boolean(g.city.npcs?.some(n => n.id === npcId) || g.map.anchors[npcId])
}

/**
 * Encontra o ponto de lousa de fiado mais próximo do herói (dono da lousa ou morador de transferência quando aberta).
 * Sem hardcode de coordenadas ou nomes de personagem no motor.
 */
export function contaProxima(
  g: Game,
  defs: readonly ContaPalavraDef[],
  raio = TALK_RADIUS + 0.6,
): ContaProximaMatch | null {
  let melhor: { match: ContaProximaMatch; d: number } | null = null
  const p = g.state.player

  for (const def of defs) {
    if (def.cityId !== g.city.id) continue
    // Teto de 1 dívida por idioma: esta lousa não se oferece enquanto outra do mesmo idioma estiver aberta.
    if (contaQueBloqueia(g.state.contas, def)) continue
    const estado = g.state.contas[def.id]

    if (temNpcNaCidade(g, def.donoNpcId)) {
      const d = dist(p, npcPos(g, def.donoNpcId))
      if (d <= raio && (!melhor || d < melhor.d)) {
        const label = estado?.status === 'quitada'
          ? `Lousa quitada · ${def.donoNome}`
          : `Lousa de fiado · ${def.donoNome}`
        melhor = { match: { def, npcId: def.donoNpcId, modo: 'dono', label }, d }
      }
    }

    if (estado?.status === 'aberta') {
      for (const tNpcId of def.transferenciaNpcIds) {
        if (!temNpcNaCidade(g, tNpcId)) continue
        const d = dist(p, npcPos(g, tNpcId))
        if (d <= raio && (!melhor || d < melhor.d)) {
          const nome = def.transferenciaNomes[tNpcId] ?? tNpcId
          melhor = {
            match: { def, npcId: tNpcId, modo: 'transferencia', label: `Quitar lousa · ${nome}` },
            d,
          }
        }
      }
    }
  }

  return melhor?.match ?? null
}
