// Um turno da conversa livre, do jeito que o servidor processa (e o aparelho, se estiver sem rede).
// Entrada: a partida da conta + o pedido do aparelho. Saída: resposta do morador, evidências, venda validada.
// O modelo só escreve; quem decide memória, evidência, venda e idempotência é este arquivo (sem DOM, sem rede).
import type { ItemCurriculo } from '../curriculo.ts'
import { conferirAcertos, correcoesValidas, errosParaRever, juntarErros, registrarErros } from './erros.ts'
import { normalizar } from './escrita.ts'
import { fracaoNativa, nomeIdioma, parecePortuguesBr, SAUDACAO_LOCAL } from './escrita.ts'
import { pedidoLocalNaoLatino, respostaLocal, sugestoesContextuais, sugestoesDosItens } from './local.ts'
import {
  acharItens, APOIO_POR_FUNCAO_AJUDA, aplicarMemoria, boatosDentroDoMundo, lacunas, lembrancasPertinentes, memoriaVazia, nivelIndex,
  normalizarMemoria, normalizarRegistro, observarTurno, registrar, registroVazio, repertorio, unidadeAtual, validarAcao,
  type RegistroAprendizado,
} from './motor.ts'
import type { AjudasDoTurno, Contexto, ContextoTarefa, EstadoAula, Evidencia, Fala, Ficha, MemoriaNpc, Metricas, MotivoLocal, PautaAula, PedidoEscutaTurno, PedidoTurno, Percurso, RespostaNpc, ResultadoEscutaTurno, ResultadoTarefaTurno, ResultadoTurno } from './tipos.ts'
import { adaptacaoPara, avaliarOportunidades, contemFrase, idVariante } from './adaptacao.ts'
import { idEvidencia, langDe } from './livro.ts'
import { nivelAutonomo, TETO_EVIDENCIAS_IDIOMA } from './motor.ts'
import {
  avaliarTurnoTarefa,
  consumirReencontro,
  falaDeItem,
  MOLDES_TAREFA,
  progressoTarefasVazio,
  reencontroAtivoParaNpc,
  selecionarAparteTarefa,
  temPalavraErrado,
  type AvaliacaoTurnoTarefa,
  type EtapaAparteTarefa,
  type InstanciaTarefa,
  type ReencontroAgendado,
  type ReencontroTarefa,
} from './tarefa.ts'

export interface ResumoConversa {
  id: string
  cidade: string
  npc: string
  inicio: number
  fim: number
  turnos: number
  custoUsd: number
  turnosLocais: number
  /** Itens que o jogador recuperou ou reutilizou sozinho nesta conversa (progresso). */
  progresso: string[]
  /** Itens que apareceram e ainda pedem revisão (viu, entendeu com apoio ou usou com ajuda). */
  revisar: string[]
  /** Resumo da relação ao fim do último turno. */
  resumo: string
}

/** Turno guardado para idempotência e confirmação posterior de escuta no modo voz. */
export interface TurnoGuardado {
  t: number
  resultado: ResultadoTurno
  cidade?: string
  npc?: string
  conversa?: string
  modoVoz?: boolean
  escutasRegistradas?: number[]
  escutaCortada?: boolean
  trechoOuvido?: string
}

/** O que a conta guarda da partida (o servidor persiste; o aparelho espelha). */
export interface Partida {
  v: 1
  registro: RegistroAprendizado
  /** Chave `cidade:npc`. */
  relacoes: Record<string, MemoriaNpc>
  conversas: ResumoConversa[]
  /** Resultados recentes por id de turno (repetir o pedido devolve o mesmo, sem novo registro). */
  turnos: Record<string, TurnoGuardado>
}

export const partidaVazia = (): Partida => ({ v: 1, registro: registroVazio(), relacoes: {}, conversas: [], turnos: {} })
export function normalizarPartida(raw: unknown): Partida {
  const o = raw as Partial<Partida> | null
  if (!o || o.v !== 1) return partidaVazia()
  const relacoes: Record<string, MemoriaNpc> = {}
  for (const [k, m] of Object.entries(o.relacoes ?? {})) {
    if (k.includes(':') && !Object.hasOwn(Object.prototype, k)) relacoes[k] = normalizarMemoria(m)
  }
  return { v: 1, registro: normalizarRegistro(o.registro), relacoes, conversas: [...(o.conversas ?? [])].slice(-300), turnos: { ...(o.turnos ?? {}) } }
}

export interface FalhaModelo {
  motivoLocal: MotivoLocal
  detalheLocal?: string
}

export interface ChamadaModelo {
  ficha: Ficha
  historico: { quem: 'jogador' | 'npc'; texto: string }[]
  contexto: Contexto
  entrada: string
  /** Reporta a causa estruturada quando o modelo não consegue responder e o turno cai no modo local. */
  aoFalhar?: (falha: FalhaModelo) => void
}
export type Modelo = (c: ChamadaModelo) => Promise<{ r: RespostaNpc; m: Metricas } | null>

export interface DepsTurno {
  fichas: Record<string, Ficha>
  percurso: Percurso
  itens: readonly ItemCurriculo[]
  agora: number
  modelo: Modelo
  /** Motivo padrão caso `modelo` devolva `null` sem chamar `aoFalhar`. */
  motivoLocal?: MotivoLocal
  /** Detalhe curto padrão caso `modelo` devolva `null` sem chamar `aoFalhar`. */
  detalheLocal?: string
  /** Instâncias de missão-tarefa comunicativa da cidade (opcional). */
  tarefas?: readonly InstanciaTarefa[] | Record<string, InstanciaTarefa>
  /** Pautas de cena-aula da cidade (opcional: sem efeito em cidades ou cenas sem pauta). */
  pautas?: readonly PautaAula[] | Record<string, PautaAula>
}

/** Verifica se o erro representa cancelamento (`AbortError` / `APIUserAbortError`), inclusive `DOMException`. */
function ehErroAbortado(err: unknown): boolean {
  if (!err || typeof err !== 'object' || !('name' in err)) return false
  const nome = (err as { name?: unknown }).name
  return nome === 'AbortError' || nome === 'APIUserAbortError'
}

/** Sanitiza `detalheLocal`: remove padrões de chave/token (`sk-...`, `Bearer ...`), mantém só `[\w.:-]` e limita a 64 caracteres. */
export function sanitizarDetalheLocal(detalhe?: string): string | undefined {
  if (typeof detalhe !== 'string') return undefined
  const semSegredo = detalhe
    .replace(/\bauthorization["']?\s*[:=]\s*["']?bearer\s+[^\s"',}]+/gi, ' ')
    .replace(/\bbearer\s+[^\s"',}]+/gi, ' ')
    .replace(/\b(?:[a-z0-9_-]*api[_-]?key|authorization)["']?\s*[:=]\s*["']?[^\s"',}]+/gi, ' ')
    .replace(/\bsk[-_][^\s"',}]+/gi, ' ')
    .trim()
  if (!semSegredo) return undefined
  const limpo = semSegredo
    .replace(/[^\w.:-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/, '')
  return limpo || undefined
}

function buscarPauta(pautas: DepsTurno['pautas'], pautaId?: string): PautaAula | null {
  if (!pautaId || !pautas) return null
  if (Array.isArray(pautas)) return pautas.find(p => p.id === pautaId) ?? null
  return Object.prototype.hasOwnProperty.call(pautas, pautaId) ? (pautas as Record<string, PautaAula>)[pautaId] ?? null : null
}

const ROTULO_FASE_AULA: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: '1/5 · Situação',
  2: '2/5 · Modelo',
  3: '3/5 · Tentativa',
  4: '4/5 · Variação',
  5: '5/5 · Recapitulação',
}

function calcularEstadoAula(ped: PedidoTurno, pauta: PautaAula | null, turnoNaConversa: number): EstadoAula | undefined {
  if (!ped.pautaId) return undefined
  let numeroFase: 1 | 2 | 3 | 4 | 5
  if (!ped.entrada.trim()) numeroFase = 1
  else if (ped.beatResolvido) numeroFase = turnoNaConversa >= 4 ? 5 : 4
  else if (turnoNaConversa <= 1) numeroFase = 2
  else numeroFase = 3
  const concluida = numeroFase === 5
  const itensCaderno = concluida && pauta?.itensCaderno?.length ? [...pauta.itensCaderno] : undefined
  return {
    pautaId: ped.pautaId,
    fase: numeroFase,
    numeroFase,
    rotuloFase: ROTULO_FASE_AULA[numeroFase],
    ...(ped.beatAtual ? { beatAtual: ped.beatAtual } : {}),
    ...(typeof ped.beatResolvido === 'boolean' ? { beatResolvido: ped.beatResolvido } : {}),
    concluida,
    ...(itensCaderno ? { itensCaderno } : {}),
  }
}

function resolverInstanciaTarefa(ped: PedidoTurno, deps: { tarefas?: DepsTurno['tarefas'] }): InstanciaTarefa | null {
  if (!ped.tarefa) return null
  if (ped.tarefa.instancia) return ped.tarefa.instancia
  if (!deps.tarefas) return null
  if (Array.isArray(deps.tarefas)) {
    return deps.tarefas.find((t: InstanciaTarefa) => t.id === ped.tarefa!.id) ?? null
  }
  return (deps.tarefas as Record<string, InstanciaTarefa>)[ped.tarefa.id] ?? null
}

function resolverReencontroTarefa(ped: PedidoTurno, instancia: InstanciaTarefa, npcId: string): { agendado: ReencontroAgendado | null; dado: ReencontroAgendado | ReencontroTarefa | null } {
  const prog = ped.tarefa?.progresso
  if (prog) {
    const porId = ped.tarefa?.reencontroId
      ? prog.reencontros.find(r => r.id === ped.tarefa!.reencontroId && !r.consumido) ?? null
      : null
    const ativo = porId ?? reencontroAtivoParaNpc(prog, npcId, { tarefaId: instancia.id })
    if (ativo) return { agendado: ativo, dado: ativo }
  }
  const fallback = instancia.reencontro.find(r => r.npc === npcId) ?? null
  return { agendado: null, dado: fallback }
}

function montarAparteContexto(
  f: Ficha,
  ped: PedidoTurno,
  instancia: InstanciaTarefa,
  etapa: EtapaAparteTarefa,
  estagio: string,
  foco?: string,
): ContextoTarefa['aparte'] {
  const itens = selecionarAparteTarefa(instancia, etapa)
  const jeito = f.jeitoDeEnsinar?.trim()
  if (!itens.length && !jeito && !foco) return undefined
  const idiomaNota: 'pt' | 'alvo' = estagio === 'a2' || ped.nivel !== 'A1' ? 'alvo' : 'pt'
  return {
    idiomaNota,
    ...(jeito ? { jeitoDeEnsinar: jeito } : {}),
    ...(foco ? { foco } : {}),
    ...(itens.length ? { itens } : {}),
  }
}

function modoPedidoTarefa(t?: PedidoTurno['tarefa']): 'execucao' | 'fechamento' | 'reencontro' {
  if (!t) return 'execucao'
  if (t.modo) return t.modo
  if (t.fase === 'reencontro') return 'reencontro'
  if (t.fase === 'fechamento') return 'fechamento'
  return 'execucao'
}

function montarContextoTarefa(f: Ficha, ped: PedidoTurno, instancia: InstanciaTarefa | null, estagio: string): ContextoTarefa | undefined {
  if (!ped.tarefa || !instancia) return undefined
  const modoPed = modoPedidoTarefa(ped.tarefa)
  if (modoPed === 'reencontro') {
    const { dado } = resolverReencontroTarefa(ped, instancia, f.id)
    if (!dado) return undefined
    const aparte = montarAparteContexto(f, ped, instancia, 'reencontro', estagio)
    return {
      id: instancia.id,
      modo: 'reencontro',
      titulo: instancia.titulo,
      nivel: instancia.nivel,
      objetivoObservavel: instancia.objetivoObservavel,
      ...(aparte ? { aparte } : {}),
      reencontro: {
        id: 'id' in dado ? dado.id : `${instancia.id}:r:${f.id}`,
        situacao: dado.situacao,
        fala: dado.fala,
        expressoes: dado.expressoes,
      },
    }
  }
  const est = ped.tarefa.progresso?.tarefas[instancia.id]
  const emFechamento = modoPed === 'fechamento'
    || (est?.fase === 'fechamento' && est?.fechamentoEtapa === 'conversa')
  if (emFechamento) {
    const pos = instancia.conversaPosProblema
    const fechamentoEtapa = est?.fechamentoEtapa ?? (pos ? 'conversa' : 'resumo')
    const aparte = montarAparteContexto(
      f,
      ped,
      instancia,
      'fechamento',
      estagio,
      pos ? `conversa pós-problema (${pos.assunto}) e recapitulação no fechamento` : 'recapitulação e comparativo no fechamento',
    )
    return {
      id: instancia.id,
      modo: 'fechamento',
      titulo: instancia.titulo,
      nivel: instancia.nivel,
      objetivoObservavel: instancia.objetivoObservavel,
      etapa: 'concluida',
      fechamentoEtapa,
      oferecerEscolha: Boolean(est?.execucao.oferecendoEscolha),
      expressoes: instancia.expressoes.slice(0, 6).map(e => e.orig),
      ...(pos ? {
        conversaPosProblema: {
          assunto: pos.assunto,
          fala: pos.fala,
          expressoesEsperadas: pos.expressoesEsperadas.map(x => falaDeItem(x).orig).filter(Boolean),
          respostaEncerramento: pos.respostaEncerramento,
          turnosFeitos: est?.posProblemaTurnos ?? 0,
          minimoTurnos: Math.max(1, pos.minimoTurnos ?? 1),
        },
      } : {}),
      ...(aparte ? { aparte } : {}),
    }
  }
  const molde = MOLDES_TAREFA[instancia.moldeId]
  const emVariacao = Boolean((est?.execucao.emVariacao || est?.execucao.etapa === 'variacao') && instancia.variacao && !est?.execucao.variacaoConcluida)
  const etapa: ContextoTarefa['etapa'] = emVariacao
    ? 'variacao'
    : est?.fase === 'fechamento' || est?.fase === 'reencontro' || est?.fase === 'concluida'
      ? 'concluida'
      : est?.execucao.trocoErradoEntregue && !est?.execucao.trocoConferido
        ? 'troco'
        : 'pedido'
  const etapaAparte: EtapaAparteTarefa = etapa === 'variacao' ? 'variacao' : etapa === 'troco' ? 'troco' : etapa === 'concluida' ? 'fechamento' : 'pedido'
  const aparte = montarAparteContexto(
    f,
    ped,
    instancia,
    etapaAparte,
    estagio,
    emVariacao && instancia.variacao ? `variação (${instancia.variacao.elemento}): ${instancia.variacao.situacao}` : undefined,
  )
  return {
    id: instancia.id,
    modo: 'execucao',
    titulo: instancia.titulo,
    nivel: instancia.nivel,
    objetivoObservavel: instancia.objetivoObservavel,
    obstaculo: molde?.obstaculo ?? instancia.gancho.consequenciaPt,
    etapa,
    oferecerEscolha: Boolean(est?.execucao.oferecendoEscolha),
    expressoes: instancia.expressoes.slice(0, 6).map(e => e.orig),
    ...(emVariacao && instancia.variacao ? {
      variacao: {
        elemento: instancia.variacao.elemento,
        situacao: instancia.variacao.situacao,
        fala: instancia.variacao.fala,
        aceita: instancia.variacao.aceita.map(x => falaDeItem(x).orig).filter(Boolean),
      },
    } : {}),
    ...(aparte ? { aparte } : {}),
  }
}

const TETO_TURNOS_GUARDADOS = 120
const NOVA_CONVERSA_MS = 30 * 60_000
const ABRIR = '[o jogador chegou perto e ainda não disse nada]'
const chave = (cidade: string, npc: string) => `${cidade}:${npc}`
const periodo = (h: number): Contexto['periodo'] => (h >= 5 && h < 12 ? 'manha' : h >= 12 && h < 18 ? 'tarde' : 'noite')

export function relacao(p: Partida, cidade: string, npc: string): MemoriaNpc {
  return (p.relacoes[chave(cidade, npc)] ??= memoriaVazia())
}

/** "há 3 dias", "ontem", "hoje mais cedo" (relógio real entre conversas); '' sem contato anterior. */
export function tempoDesde(antes: number, agora: number): string {
  if (!antes || !agora || agora - antes < 30 * 60_000) return ''
  const h = (agora - antes) / 3_600_000
  if (h < 20) return 'hoje mais cedo'
  const d = Math.round(h / 24)
  return d <= 1 ? 'ontem' : `há ${d} dias`
}

/** Trecho aproximado é só contexto; deve ser prefixo da fala original validada. */
function prefixoOuvido(fala: Fala | undefined, trecho: unknown): string {
  const t = typeof trecho === 'string' ? trecho.trim().slice(0, 200) : ''
  return t && fala?.orig.startsWith(t) && t !== fala.orig ? t : ''
}

function falasOuvidasNaInterrupcao(ant: TurnoGuardado, int: NonNullable<PedidoTurno['interrompeu']>): Fala[] {
  const falas = ant.resultado.resposta.fala
  const n = ant.escutaCortada ? (ant.escutasRegistradas?.length ?? 0)
    : Math.max(0, Math.min(Math.floor(Number.isFinite(int.falasOuvidas) ? int.falasOuvidas : 0), falas.length))
  const trecho = prefixoOuvido(falas[n], ant.escutaCortada ? ant.trechoOuvido : int.trechoOuvido)
  return [...falas.slice(0, n), ...(trecho ? [{ orig: trecho, rom: '', pt: '' }] : [])]
}

function ajustarRecenteNpc(m: MemoriaNpc, texto: string) {
  for (let i = m.recentes.length - 1; i >= 0; i--) {
    if (m.recentes[i].quem !== 'npc') continue
    if (texto) m.recentes[i] = { quem: 'npc', texto }
    else m.recentes.splice(i, 1)
    return
  }
}

function ehUltimoTurnoDoNpc(p: Partida, cidade: string, npc: string, turnoId: string): boolean {
  let ultimo: string | undefined
  for (const [id, t] of Object.entries(p.turnos)) {
    if (t.cidade === cidade && t.npc === npc) ultimo = id
  }
  return ultimo === turnoId
}

function descreverInterrupcao(p: Partida, f: Ficha, ped: PedidoTurno): string | undefined {
  const int = ped.interrompeu
  if (!int) return undefined
  const ant = p.turnos[int.turno]
  if (!ant?.modoVoz || ant.cidade !== f.cidade || ant.npc !== f.id || !ehUltimoTurnoDoNpc(p, f.cidade, f.id, int.turno)) return undefined
  const texto = falasOuvidasNaInterrupcao(ant, int).map(x => x.orig).join(' ').trim()
  return texto
    ? `o jogador interrompeu sua fala anterior depois de ouvir "${texto}". Reaja ao que ele disse agora sem supor que ele ouviu o resto.`
    : 'o jogador interrompeu sua fala anterior logo no início, antes de ouvir o fim. Reaja ao que ele disse agora sem supor que ele ouviu o que você ia dizer.'
}

/** Formas que o aparte do professor já mostrou nesta cidade (turnos do modelo, mais recentes primeiro, sem repetir). */
export function jaEnsinadoNaCidade(p: Partida, cidade: string, max = 12): string[] {
  const vistos = new Set<string>()
  const out: string[] = []
  const turnos = Object.values(p.turnos ?? {})
    .filter(t => t.cidade === cidade && t.resultado?.metricas?.origem === 'api')
    .sort((a, b) => b.t - a.t)
  for (const t of turnos) {
    for (const e of t.resultado.resposta?.ensino ?? []) {
      const forma = (e?.orig ?? '').trim()
      if (!forma || vistos.has(forma)) continue
      vistos.add(forma)
      out.push(forma.length > 60 ? `${forma.slice(0, 57)}...` : forma)
      if (out.length >= max) return out
    }
  }
  return out
}

/** Monta o contexto curto: só o pertinente desta relação + o que chegou por outros moradores dentro do mundo. */
export function montarContexto(p: Partida, f: Ficha, ped: PedidoTurno, deps: Pick<DepsTurno, 'fichas' | 'percurso' | 'itens' | 'tarefas' | 'pautas'> & { agora?: number }): Contexto {
  const m = relacao(p, f.cidade, f.id)
  const forma = (id: string) => deps.itens.find(i => i.id === id)?.formas?.[0] ?? id
  const boatos = f.encontros.flatMap(e => {
    const amigo = deps.fichas[e.com]
    const mem = p.relacoes[chave(f.cidade, e.com)]
    return amigo && mem ? boatosDentroDoMundo({ nome: amigo.nome, memoria: mem, horaEncontro: e.hora }, ped.tJogo, ped.hora) : []
  })
  const u = unidadeAtual(deps.percurso, p.registro, ped.nivel)
  const interrupcaoAnterior = descreverInterrupcao(p, f, ped)
  const rep = repertorio(p.registro, deps.itens, f.lang, ped.nivel)
  const tarefa = montarContextoTarefa(f, ped, resolverInstanciaTarefa(ped, deps), rep.estagio)
  const pauta = buscarPauta(deps.pautas, ped.pautaId)
  const convAtual = [...p.conversas].reverse().find(c => c.npc === f.id && c.cidade === f.cidade)
  const turnoNaAula = !ped.entrada.trim() ? 0 : ((convAtual?.turnos ?? 0) + 1)
  const aula = calcularEstadoAula(ped, pauta, turnoNaAula)
  return {
    hora: ped.hora, periodo: periodo(ped.hora), nivel: ped.nivel,
    repertorio: rep,
    relacao: {
      visitas: m.visitas, primeiraVez: m.visitas <= 1, apelido: m.apelido, resumo: m.resumo, improvisos: m.improvisos.slice(0, 5), assuntos: m.assuntos.slice(0, 4),
      // Quem é o jogador: o que ele contou de importante fica sempre à vista (nome, profissão, de onde vem).
      perfil: m.lembrancas.filter(l => l.tipo === 'contou' && l.importancia >= 2).slice(-5).map(l => l.texto),
      desde: tempoDesde(m.ultimoTurno, deps.agora ?? 0),
    },
    lembrancas: lembrancasPertinentes([...m.lembrancas, ...boatos], ped.entrada, m.assuntos[0] ?? '', m.turnos, 6, f.lang),
    missao: [f.rotina[periodo(ped.hora)], ped.missao].filter(Boolean).join('. '),
    unidade: u ? { titulo: u.titulo, objetivo: u.objetivo, alvos: u.alvos.map(forma) } : null,
    revisar: [...new Set([...ped.revisar, ...lacunas(p.registro, f.lang).map(forma)])].slice(0, 4),
    erros: errosParaRever(p.registro, f.lang, deps.agora ?? 0).map(e => ({ natural: e.natural, porque: e.porque, vezes: e.vezes })),
    ...(() => { const j = jaEnsinadoNaCidade(p, f.cidade); return j.length ? { jaEnsinado: j } : {} })(),
    // Perfil do idioma da conta (comum a todos os moradores): só formas, apoios e dias; nada de lembrança pessoal.
    adaptacao: adaptacaoPara(f, p.registro.indice?.[f.lang] ?? {}, deps.itens, { agora: deps.agora ?? 0, percurso: deps.percurso, assuntos: ped.assuntos }),
    // Enredo com este jogador (capítulos vividos, fios abertos): vem do jogo, como fato; o modelo cita, não inventa.
    ...(ped.enredo ? { enredo: ped.enredo } : {}),
    ...(ped.modoVoz ? { modoVoz: true } : {}),
    ...(interrupcaoAnterior ? { interrupcaoAnterior } : {}),
    ...(tarefa ? { tarefa } : {}),
    ...(aula ? { pauta: pauta ? { id: pauta.id, funcao: pauta.funcao, titulo: pauta.titulo } : ped.pautaId, fase: aula.fase, aula } : {}),
  }
}

function sugestoesLocais(p: Partida, deps: DepsTurno, ped: PedidoTurno): Fala[] {
  const u = unidadeAtual(deps.percurso, p.registro, ped.nivel)
  const daUnidade = sugestoesDosItens(deps.itens, u?.alvos ?? [])
  if (daUnidade.length >= 2) return daUnidade
  const extras = deps.percurso?.unidades.flatMap(x => x.alvos) ?? []
  return sugestoesDosItens(deps.itens, [...new Set([...(u?.alvos ?? []), ...extras])])
}

/**
 * A frase inteira do jogador veio de uma sugestão mostrada neste turno (toque em chip ou cópia)?
 * Compara a fala crua, a forma normalizada do idioma e a romanização, sem penalizar frases autônomas
 * que apenas contenham um chip curto (ex.: "Hallo! Ohne Milch, bitte.").
 */
export function entradaDeSugestao(lang: string, entrada: string, sugestoes: readonly Fala[]): boolean {
  const raw = entrada.trim().normalize('NFC').toLowerCase()
  if (!raw || !sugestoes.length) return false
  const entNorm = normalizar(lang, entrada)
  return sugestoes.some(s => {
    const origRaw = s.orig.trim().normalize('NFC').toLowerCase()
    if (origRaw && (raw === origRaw || (origRaw.length >= 120 && raw.startsWith(origRaw)))) return true
    if (s.orig && contemFrase(lang, s.orig, entrada)) return true
    const origNorm = normalizar(lang, s.orig)
    if (entNorm && origNorm && entNorm === origNorm) return true
    if (s.rom) {
      const romRaw = s.rom.trim().normalize('NFC').toLowerCase()
      if (romRaw && raw === romRaw) return true
      if (contemFrase(lang, s.rom, entrada)) return true
      const romNorm = normalizar(lang, s.rom)
      if (entNorm && romNorm && entNorm === romNorm) return true
    }
    return false
  })
}
/** Processa um turno. Mesmo `ped.turno` duas vezes = mesmo resultado e nenhum registro novo. */
export async function processarTurno(p: Partida, ped: PedidoTurno, deps: DepsTurno): Promise<ResultadoTurno> {
  const salvo = p.turnos[ped.turno]
  if (salvo) return { ...salvo.resultado, repetido: true }
  const f = deps.fichas[ped.npc]
  if (!f) throw new Error(`morador desconhecido: ${ped.npc}`)
  const m = relacao(p, f.cidade, f.id)
  const abrir = !ped.entrada.trim() && !ped.tarefa?.semNotar && !ped.tarefa?.encerrarFechamento
  const entrada = ped.entrada.trim().slice(0, 300)
  if (abrir) { m.visitas++; m.ultimaVisita = deps.agora }

  let escutaAnterior: Evidencia[] = []
  // Se o jogador interrompeu o turno anterior deste NPC, descarta a parte cortada antes de montar contexto e observar eco/compreensão.
  if (ped.interrompeu) {
    const ant = p.turnos[ped.interrompeu.turno]
    if (ant?.modoVoz && !ant.escutaCortada && ant.cidade === f.cidade && ant.npc === f.id && ehUltimoTurnoDoNpc(p, f.cidade, f.id, ped.interrompeu.turno)) {
      const n = Math.max(0, Math.min(ant.resultado.resposta.fala.length - 1, Math.floor(ped.interrompeu.falasOuvidas)))
      escutaAnterior = registrarEscutaTurno(p, {
        turno: ped.interrompeu.turno, cidade: f.cidade, npc: f.id,
        indicesOuvidos: Array.from({ length: n }, (_, i) => i),
        cortada: true, trechoOuvido: ped.interrompeu.trechoOuvido,
      }, deps).evidencias
    }
  }

  // A retomada usa um ID novo para tentar o modelo, mas não é uma segunda pergunta no diálogo.
  // Só remove o par exato de um limite local recente deste próprio morador/conta.
  if (!abrir && ped.retoma) {
    const ant = p.turnos[ped.retoma]
    const n = m.recentes.length
    const ultimo = m.recentes[n - 1]
    const pergunta = m.recentes[n - 2]
    if (ant?.cidade === f.cidade && ant.npc === f.id
      && ant.resultado.metricas.origem === 'local' && ant.resultado.resposta.limiteLocal
      && ehUltimoTurnoDoNpc(p, f.cidade, f.id, ped.retoma)
      && pergunta?.quem === 'jogador' && pergunta.texto === entrada
      && ultimo?.quem === 'npc'
      && (ultimo.texto === ant.resultado.resposta.fala.map(x => x.orig).join(' ')
        || (ant.modoVoz && !ultimo.texto))) {
      m.recentes.splice(n - 2, 2)
    }
  }

  const contexto = montarContexto(p, f, ped, deps)
  const u = unidadeAtual(deps.percurso, p.registro, ped.nivel)
  const instanciaTarefa = resolverInstanciaTarefa(ped, deps)
  const progressoTarefaBase = ped.tarefa?.progresso ?? progressoTarefasVazio()
  let avaliacaoTarefa: AvaliacaoTurnoTarefa | undefined
  const modoTarefa = ped.tarefa ? modoPedidoTarefa(ped.tarefa) : undefined
  const reencontroInfo = modoTarefa === 'reencontro' && instanciaTarefa
    ? resolverReencontroTarefa(ped, instanciaTarefa, f.id)
    : { agendado: null, dado: null }
  if ((modoTarefa === 'execucao' || modoTarefa === 'fechamento') && instanciaTarefa && !abrir) {
    avaliacaoTarefa = avaliarTurnoTarefa(progressoTarefaBase, instanciaTarefa, {
      entrada, apontou: ped.tarefa?.apontou, usouEscolha: ped.tarefa?.usouEscolha,
      aceitarTroco: ped.tarefa?.semNotar, encerrarFechamento: ped.tarefa?.encerrarFechamento,
      sugestoesMostradas: [...ped.sugestoesMostradas, ...m.ultimasFalas],
      ajudasDoTurno: ped.ajudasDoTurno, itens: deps.itens, registro: p.registro, canal: ped.canal,
      agora: deps.agora, turnoId: ped.turno,
    })
  }
  let falhaModelo: FalhaModelo | undefined
  const t0 = Date.now()
  const doModelo = await Promise.resolve().then(() => deps.modelo({
    ficha: f,
    historico: m.recentes.filter(x => x.texto).slice(-12),
    contexto,
    entrada: abrir ? ABRIR : entrada,
    aoFalhar: falha => { falhaModelo = falha },
  })).catch((err: unknown) => {
    if (!falhaModelo) {
      const abortado = ehErroAbortado(err)
      falhaModelo = {
        motivoLocal: deps.motivoLocal ?? 'provedor',
        detalheLocal: abortado ? 'abortado' : 'erro-api',
      }
    }
    return null
  })
  const respostaSemModelo = () => respostaLocal({
    ficha: f,
    memoria: m,
    entrada: abrir ? (SAUDACAO_LOCAL[f.lang] ?? 'こんにちは') : entrada,
    turno: m.turnos,
    sugestoes: ped.tarefa && instanciaTarefa ? sugestoesLocais(p, deps, ped) : [],
    itens: deps.itens,
    pergunta: perguntaLocal(contexto),
    adaptacao: contexto.adaptacao,
    assuntosNpc: ped.assuntos,
    unidadeAlvos: u?.alvos,
    ...(ped.tarefa && instanciaTarefa ? {
      tarefa: {
        modo: modoTarefa ?? 'execucao',
        instancia: instanciaTarefa,
        progresso: progressoTarefaBase,
        abrir,
        apontou: ped.tarefa.apontou,
        usouEscolha: ped.tarefa.usouEscolha,
        semNotar: ped.tarefa.semNotar,
        encerrarFechamento: ped.tarefa.encerrarFechamento,
        sugestoesMostradas: ped.sugestoesMostradas,
        reencontro: reencontroInfo.dado,
        avaliacao: avaliacaoTarefa,
      },
    } : {}),
  })
  const motivoLocal = falhaModelo?.motivoLocal ?? deps.motivoLocal
  const detalheLocal = sanitizarDetalheLocal(falhaModelo?.detalheLocal ?? deps.detalheLocal)
  const metricasDoModelo = doModelo
    ? doModelo.m.origem === 'local'
      ? (() => {
          const motivo = doModelo.m.motivoLocal ?? motivoLocal
          const detalheBruto = doModelo.m.detalheLocal !== undefined
            ? doModelo.m.detalheLocal
            : (falhaModelo?.detalheLocal ?? deps.detalheLocal)
          const detalheSanitizado = sanitizarDetalheLocal(detalheBruto)
          const { motivoLocal: _motivoIgnorado, detalheLocal: _detalheIgnorado, ...resto } = doModelo.m
          return {
            ...resto,
            ...(motivo ? { motivoLocal: motivo } : {}),
            ...(detalheSanitizado ? { detalheLocal: detalheSanitizado } : {}),
          }
        })()
      : doModelo.m
    : null
  const { r: r0, m: metricas } = doModelo && metricasDoModelo
    ? { r: doModelo.r, m: metricasDoModelo }
    : {
        r: respostaSemModelo(),
        m: {
          modelo: 'local',
          latenciaMs: Date.now() - t0,
          entrada: 0,
          saida: 0,
          cacheLeitura: 0,
          cacheEscrita: 0,
          custoUsd: 0,
          origem: 'local' as const,
          ...(motivoLocal ? { motivoLocal } : {}),
          ...(detalheLocal ? { detalheLocal } : {}),
        },
      }

  // Correção de frase já certa ("já estava certa") não chega ao jogador nem vira erro.
  const r: RespostaNpc = { ...r0, correcao: abrir ? [] : correcoesValidas(f.lang, r0.correcao, entrada) }
  // Só o avaliador da tarefa decide se o objetivo/fechamento foi concluído.
  if (avaliacaoTarefa) {
    r.resolveu = avaliacaoTarefa.itensCumpridos
    r.acao = 'nenhuma'
    // O NPC pode conversar, mas o jogo (não o modelo) anuncia a transição e o troco.
    if (doModelo && avaliacaoTarefa.falaNpc.orig && (
      avaliacaoTarefa.evento !== 'pos_problema_continuacao' || !r.fala.length || r.fala.some(temPalavraErrado)
    )) {
      r.fala = [avaliacaoTarefa.falaNpc]
      r.entendeu = !avaliacaoTarefa.evento.startsWith('hesitacao')
    }
    if (avaliacaoTarefa.aparte?.length) {
      const vistos = new Set(r.ensino.map(e => e.orig + '|' + e.nota))
      r.ensino = [...r.ensino, ...avaliacaoTarefa.aparte.filter(e => !vistos.has(e.orig + '|' + e.nota))].slice(0, 3)
    }
  }
  // Reabrir um passo da tarefa deve restaurar a fala de situação, não inventar outro obstáculo.
  // Mesmo sem avaliação (abertura/reencontro), a fala do morador não pode julgar a resposta como "errada".
  if (instanciaTarefa && doModelo && !avaliacaoTarefa && (
    (abrir && modoTarefa !== 'reencontro') || r.fala.some(temPalavraErrado)
  )) {
    const local = respostaSemModelo()
    r.fala = local.fala
    r.entendeu = local.entendeu
    r.acao = 'nenhuma'
  }
  // O reencontro precisa realmente expor a expressão autoral, inclusive com modelo.
  if (modoTarefa === 'reencontro' && abrir && reencontroInfo.dado) {
    if (doModelo && !r.fala.some(f => contemFrase(instanciaTarefa!.lang, f.orig, reencontroInfo.dado!.fala.orig))) {
      r.fala = [reencontroInfo.dado.fala]
    }
    r.acao = 'nenhuma'
  }
  if (avaliacaoTarefa?.escolhas.length) {
    // Hesitação na tarefa: garante as escolhas guiadas no topo das sugestões também no modo online.
    const vistas = new Set<string>()
    const mescladas: Fala[] = []
    for (const s of [...avaliacaoTarefa.escolhas.map(x => x.fala), ...r.sugestoes]) {
      const forma = normalizar(f.lang, s.orig)
      if (!forma || vistas.has(forma)) continue
      vistas.add(forma)
      mescladas.push(s)
    }
    r.sugestoes = mescladas.slice(0, 3)
  }
  if (instanciaTarefa) {
    if (r.sugestoes.length < 2) {
      // Uma única sugestão do modelo não satisfaz a régua A1; preserve-a e complete
      // com formas distintas do percurso, como no modo local.
      const vistas = new Set(r.sugestoes.map(s => normalizar(f.lang, s.orig)))
      r.sugestoes = [...r.sugestoes, ...sugestoesLocais(p, deps, ped).filter(s => {
        const forma = normalizar(f.lang, s.orig)
        if (!forma || vistas.has(forma)) return false
        vistas.add(forma)
        return true
      })].slice(0, 3)
    }
  } else {
    // Valida também quando o modelo devolve 2–3 chips (não repassar apresentações soltas).
    r.sugestoes = sugestoesContextuais({
      ficha: f,
      itens: deps.itens,
      ultimasFalas: [...r.fala, ...m.ultimasFalas],
      assunto: r.assunto || m.assuntos[0] || '',
      entrada: abrir ? '' : entrada,
      adaptacao: contexto.adaptacao,
      assuntosNpc: ped.assuntos,
      unidadeAlvos: u?.alvos,
      existentes: r.sugestoes,
      abrir,
    })
  }

  const emPortugues = !abrir && fracaoNativa(f.lang, entrada) < 0.3 && parecePortuguesBr(entrada, f.lang)
  const porSugestao = !abrir && entradaDeSugestao(f.lang, entrada, ped.sugestoesMostradas)
  const tarefaAssistida = !abrir && Boolean(avaliacaoTarefa?.assistido || ped.tarefa?.usouEscolha || ped.tarefa?.apontou)
  const evidencias = observarTurno(p.registro, {
    lang: f.lang, itens: deps.itens, conversa: '', npc: f.id, assunto: r.assunto || m.assuntos[0] || '', t: deps.agora,
    entrada: abrir ? '' : entrada, falasAnteriores: abrir ? [] : m.ultimasFalas, sugestoesMostradas: abrir ? [] : ped.sugestoesMostradas,
    ajudasDoTurno: abrir ? undefined : ped.ajudasDoTurno,
    camadas: ped.camadas, entendeu: r.entendeu, emPortugues, falasNovas: ped.modoVoz ? [] : r.fala,
  })
  // Blindagem pedagógica: resposta por toque/cópia de sugestão, escolha guiada ou rota mínima (apontar) nunca vira domínio autônomo.
  if (porSugestao || tarefaAssistida) {
    const apoioExtra = ped.tarefa?.usouEscolha ? 'escolha' : (ped.tarefa?.apontou || avaliacaoTarefa?.rotaDetectada === 'minima') ? 'apontar' : 'sugestao'
    for (const e of evidencias) {
      if (e.iniciativa !== 'jogador') continue
      e.nivel = 'entendido'
      e.modo = 'assistida'
      e.apoios = e.apoios.includes(apoioExtra) ? e.apoios : [apoioExtra, ...e.apoios.filter(a => a !== 'eco')]
      if (ped.tarefa?.usouEscolha) { e.canal = 'escolha'; e.acao = 'escolheu' }
      else if (ped.tarefa?.apontou || avaliacaoTarefa?.rotaDetectada === 'minima') e.acao = 'apontou'
    }
  }
  if (avaliacaoTarefa?.evidencias.length) {
    const jaJogador = new Set(evidencias.filter(e => e.iniciativa === 'jogador').map(e => e.item))
    for (const ev of avaliacaoTarefa.evidencias) {
      if (jaJogador.has(ev.item)) continue
      evidencias.push(ev)
      jaJogador.add(ev.item)
    }
  }
  if (!abrir && !avaliacaoTarefa) evidencias.push(...evidenciasDeOportunidade(p, f, entrada, evidencias, ped, deps, porSugestao || tarefaAssistida))
  if (!abrir && !emPortugues && !avaliacaoTarefa) evidencias.push(...evidenciasJulgadas(p, f, entrada, evidencias, r, contexto, ped, deps, porSugestao || tarefaAssistida))
  // Identidade e modalidade real de cada evidência do turno: o jogador digitou (ou falou); a fala do morador foi lida (ou ouvida no modo voz).
  const natural = r.reformulacao[0]?.orig || r.correcao[0]?.natural.orig || ''
  evidencias.forEach((e, k) => {
    e.tentativa = ped.turno
    e.id = `${ped.turno}#${k}`
    e.origem = e.origem ?? 'conversa'
    e.canal = e.canal ?? (e.iniciativa === 'jogador' ? (ped.canal ?? 'escrita') : (ped.modoVoz ? 'escuta' : 'leitura'))
    if (e.iniciativa === 'jogador') {
      e.acao = e.acao ?? (e.canal === 'fala' ? 'falou' : e.canal === 'escolha' ? 'escolheu' : 'escreveu')
      const pistaAjuda = pistaDasAjudas(e.apoios, ped.ajudasDoTurno)
      if (pistaAjuda) e.pista = pistaAjuda
      else if (e.apoios.includes('sugestao')) e.pista = ped.sugestoesMostradas.map(s => s.orig).join(' · ').slice(0, 160)
      else if (e.apoios.includes('eco')) e.pista = m.ultimasFalas.map(x => x.orig).join(' ').slice(0, 160)
      if (natural && natural !== entrada) e.natural = natural
    } else if (ped.modoVoz) {
      e.acao = 'ouviu'
    }
  })
  // Erros: acerto do que antes errou (sozinho) e correções novas deste turno.
  const corrigidoAgora = r.correcao.map(c => normalizar(f.lang, c.natural.orig))
  const turnoAssistido = porSugestao
    || tarefaAssistida
    || evidencias.some(e => e.iniciativa === 'jogador' && e.modo === 'assistida')
    || apoiosNaFrase(f.lang, entrada, ped.ajudasDoTurno).length > 0
  const acertou = abrir ? [] : conferirAcertos(p.registro, entrada, { lang: f.lang, t: deps.agora, assistida: turnoAssistido, corrigidoAgora })
  const novos = abrir ? [] : registrarErros(p.registro, r.correcao, { lang: f.lang, npc: f.id, t: deps.agora, itens: deps.itens })
  const itensDaVenda = abrir ? [] : [...new Set([
    ...acharItens(f.lang, deps.itens, entrada),
    ...evidencias.filter(e => e.iniciativa === 'jogador' && e.resolveu).map(e => e.item),
  ])]
  // Ocorrência lexical ou objetivo julgado não prova intenção de compra.
  const exigePedido = ['zh', 'arz', 'ja'].includes(f.lang)
  const pedido = exigePedido && !abrir
    ? pedidoLocalNaoLatino(f, normalizar(f.lang, entrada), entrada.toLowerCase(), entrada, deps.itens)
    : null
  // "عايز" sozinho não informa o que deseja; nem um julgamento do modelo completa o pedido.
  const arzIncompleto = f.lang === 'arz' && /^(?:عايز|عايزه|عاوز|عاوزه)$/.test(normalizar(f.lang, entrada))
  const venda = abrir || (instanciaTarefa && modoTarefa !== 'reencontro') || arzIncompleto || (exigePedido && (!r.entendeu || !pedido || pedido.item !== r.item))
    ? null : validarAcao(f, r, itensDaVenda, ped.dinheiro)

  // Conversa: turnos com intervalo < 30 min fazem parte da mesma; abrir sempre começa outra.
  let conv = [...p.conversas].reverse().find(c => c.npc === f.id && c.cidade === f.cidade)
  if (abrir || !conv || deps.agora - conv.fim > NOVA_CONVERSA_MS) {
    conv = { id: `${f.id}-${deps.agora.toString(36)}`, cidade: f.cidade, npc: f.id, inicio: deps.agora, fim: deps.agora, turnos: 0, custoUsd: 0, turnosLocais: 0, progresso: [], revisar: [], resumo: '' }
    p.conversas.push(conv)
    p.conversas.splice(0, Math.max(0, p.conversas.length - 300))
  }
  for (const e of evidencias) e.conversa = conv.id
  registrar(p.registro, evidencias)
  if (!abrir) {
    p.registro.segundos[f.lang] = (p.registro.segundos[f.lang] ?? 0) + Math.max(0, Math.min(120, (deps.agora - m.ultimoTurno) / 1000))
    conv.turnos++
  }
  conv.fim = deps.agora
  conv.custoUsd = Math.round((conv.custoUsd + metricas.custoUsd) * 1e8) / 1e8
  // turnos conta perguntas do jogador, não a abertura; o numerador usa a mesma unidade.
  if (!abrir && metricas.origem === 'local') conv.turnosLocais++
  for (const e of evidencias) {
    if (e.iniciativa === 'jogador' && nivelIndex(e.nivel) >= nivelIndex('recuperado')) { if (!conv.progresso.includes(e.item)) conv.progresso.push(e.item) }
    else if (!conv.revisar.includes(e.item) && !conv.progresso.includes(e.item)) conv.revisar.push(e.item)
  }
  conv.revisar = conv.revisar.filter(id => !conv!.progresso.includes(id))

  aplicarMemoria(m, r, { t: deps.agora, tJogo: ped.tJogo, confirmados: venda ? [`o jogador comprou ${venda.pt} e pediu em ${nomeIdioma(f.lang)}`] : [] })
  if (!abrir) m.recentes.push({ quem: 'jogador', texto: entrada })
  m.recentes.push({ quem: 'npc', texto: ped.modoVoz ? '' : r.fala.map(x => x.orig).join(' ') })
  m.recentes.splice(0, Math.max(0, m.recentes.length - 12))
  // Em modo voz, ultimasFalas só é preenchido com o que for efetivamente ouvido (registrarEscutaTurno / interrompeu).
  m.ultimasFalas = ped.modoVoz ? [] : [...r.fala, ...r.reformulacao, ...r.ensino.map(({ orig, rom, pt }) => ({ orig, rom, pt }))]
  m.ultimoTurno = deps.agora
  conv.resumo = m.resumo

  let resultadoTarefa: ResultadoTarefaTurno | undefined
  if (ped.tarefa && instanciaTarefa) {
    const modoEfetivo = modoTarefa ?? 'execucao'
    const aparteTurno = r.ensino.length ? r.ensino : avaliacaoTarefa?.aparte
    if (modoEfetivo === 'execucao' || modoEfetivo === 'fechamento') {
      if (avaliacaoTarefa) {
        const modoRes: ResultadoTarefaTurno['modo'] = modoEfetivo === 'fechamento'
          || avaliacaoTarefa.evento === 'pos_problema_continuacao'
          || avaliacaoTarefa.evento === 'fechamento_concluido'
          || (avaliacaoTarefa.estado.fase === 'fechamento' && avaliacaoTarefa.estado.fechamentoEtapa === 'conversa')
          ? 'fechamento'
          : 'execucao'
        resultadoTarefa = {
          id: instanciaTarefa.id,
          modo: modoRes,
          fase: avaliacaoTarefa.estado.fase,
          etapa: avaliacaoTarefa.estado.execucao.etapa,
          ...(avaliacaoTarefa.estado.fechamentoEtapa ? { fechamentoEtapa: avaliacaoTarefa.estado.fechamentoEtapa } : {}),
          evento: avaliacaoTarefa.evento,
          rotaDetectada: avaliacaoTarefa.rotaDetectada,
          concluiu: avaliacaoTarefa.concluiu,
          qualidade: avaliacaoTarefa.qualidade,
          premio: avaliacaoTarefa.premio,
          ...(avaliacaoTarefa.fechamento ? { fechamento: avaliacaoTarefa.fechamento } : {}),
          ...(aparteTurno?.length ? { aparte: aparteTurno } : {}),
          assistido: avaliacaoTarefa.assistido,
          escolhas: avaliacaoTarefa.escolhas,
          falaNpc: avaliacaoTarefa.falaNpc,
          progresso: avaliacaoTarefa.progresso,
        }
      } else {
        const estAtual = progressoTarefaBase.tarefas[instanciaTarefa.id]
        resultadoTarefa = {
          id: instanciaTarefa.id,
          modo: modoEfetivo,
          fase: estAtual?.fase ?? (modoEfetivo === 'fechamento' ? 'fechamento' : 'fazer'),
          ...(estAtual?.execucao.etapa ? { etapa: estAtual.execucao.etapa } : {}),
          ...(estAtual?.fechamentoEtapa ? { fechamentoEtapa: estAtual.fechamentoEtapa } : {}),
          ...(aparteTurno?.length ? { aparte: aparteTurno } : {}),
          assistido: false,
          progresso: progressoTarefaBase,
        }
      }
    } else if (modoEfetivo === 'reencontro') {
      if (abrir) {
        resultadoTarefa = {
          id: instanciaTarefa.id,
          modo: 'reencontro',
          fase: progressoTarefaBase.tarefas[instanciaTarefa.id]?.fase ?? 'reencontro',
          evento: 'reencontro_disparado',
          ...(aparteTurno?.length ? { aparte: aparteTurno } : {}),
          assistido: false,
          reencontro: reencontroInfo.agendado,
          progresso: progressoTarefaBase,
        }
      } else if (!r.entendeu || /^(?:[?.]+|hmm+|uh+|eh+|não entendi|nao entendi|ajuda|socorro)$/i.test(entrada)) {
        resultadoTarefa = { id: instanciaTarefa.id, modo: 'reencontro', fase: 'reencontro',
          assistido: true, reencontro: reencontroInfo.agendado, progresso: progressoTarefaBase }
      } else if (reencontroInfo.agendado) {
        const cons = consumirReencontro(progressoTarefaBase, reencontroInfo.agendado.id, { agora: deps.agora })
        resultadoTarefa = {
          id: instanciaTarefa.id,
          modo: 'reencontro',
          fase: cons.tarefaConcluida ? 'concluida' : 'reencontro',
          evento: 'reencontro_consumido',
          concluiu: cons.tarefaConcluida,
          ...(aparteTurno?.length ? { aparte: aparteTurno } : {}),
          assistido: turnoAssistido,
          reencontro: cons.consumido,
          progresso: cons.progresso,
        }
      } else {
        resultadoTarefa = {
          id: instanciaTarefa.id,
          modo: 'reencontro',
          fase: progressoTarefaBase.tarefas[instanciaTarefa.id]?.fase ?? 'reencontro',
          evento: 'reencontro_consumido',
          ...(aparteTurno?.length ? { aparte: aparteTurno } : {}),
          assistido: turnoAssistido,
          reencontro: null,
          progresso: progressoTarefaBase,
        }
      }
    }
  }

  const resultado: ResultadoTurno = {
    turno: ped.turno, resposta: r, evidencias: [...escutaAnterior, ...evidencias], venda, metricas,
    erros: { novos: structuredClone(novos), acertou: structuredClone(acertou) }, repetido: false,
    ...(resultadoTarefa ? { tarefa: resultadoTarefa } : {}),
    ...(contexto.aula && metricas.origem === 'api' ? { aula: contexto.aula } : {}),
  }
  p.turnos[ped.turno] = {
    t: deps.agora,
    resultado,
    cidade: f.cidade,
    npc: f.id,
    conversa: conv.id,
    ...(ped.modoVoz ? { modoVoz: true, escutasRegistradas: [] } : {}),
  }
  const ids = Object.keys(p.turnos)
  if (ids.length > TETO_TURNOS_GUARDADOS) {
    for (const id of ids.sort((a, b) => p.turnos[a].t - p.turnos[b].t).slice(0, ids.length - TETO_TURNOS_GUARDADOS)) delete p.turnos[id]
  }
  return resultado
}

/** Apoios de exposição à forma (`tradutor`, `falta-palavra`, `comeco`, `parecido`, `ensaio`, `naturalidade`) presentes na frase. */
function apoiosNaFrase(lang: string, frase: string, ajudas?: AjudasDoTurno): string[] {
  const out: string[] = []
  if (!frase.trim() || !ajudas?.exposicoes?.length) return out
  for (const ex of ajudas.exposicoes) {
    const apoio = APOIO_POR_FUNCAO_AJUDA[ex.funcao]
    if (!apoio || !ex.texto?.trim() || out.includes(apoio)) continue
    const partes = [ex.texto, ...ex.texto.split(/\s*·\s*/)]
      .map(s => s.replace(/[…]+|\.{3}$/g, '').trim())
      .filter(s => normalizar(lang, s).length >= 2)
    if (partes.some(p => contemFrase(lang, p, frase) || contemFrase(lang, frase, p))) out.push(apoio)
  }
  return out
}

function pistaDasAjudas(apoios: readonly string[], ajudas?: AjudasDoTurno): string {
  if (!ajudas?.exposicoes?.length) return ''
  const textos = ajudas.exposicoes
    .filter(ex => { const a = APOIO_POR_FUNCAO_AJUDA[ex.funcao]; return Boolean(a && apoios.includes(a) && ex.texto?.trim()) })
    .map(ex => ex.texto.trim())
  return [...new Set(textos)].join(' · ').slice(0, 160)
}

/**
 * Confirma os balões efetivamente ouvidos em um turno de voz (puro e idempotente).
 * Regra honesta: balão cortado no meio e balões seguintes da fila nunca viram evidência de escuta nem ultimasFalas.
 */
export function registrarEscutaTurno(
  p: Partida,
  escuta: PedidoEscutaTurno,
  deps: Pick<DepsTurno, 'fichas' | 'itens' | 'agora'>,
): ResultadoEscutaTurno {
  const salvo = p.turnos[escuta.turno]
  const f = deps.fichas[escuta.npc]
  if (!salvo || !salvo.modoVoz || !f || salvo.cidade !== escuta.cidade || salvo.npc !== escuta.npc || f.cidade !== escuta.cidade) {
    return { turno: escuta.turno, evidencias: [], repetido: false }
  }
  const falas = salvo.resultado.resposta.fala
  const jaRegistrados = new Set(salvo.escutasRegistradas ?? [])
  const jaCortada = Boolean(salvo.escutaCortada)
  const cortada = Boolean(escuta.cortada)
  const limite = cortada ? Math.max(0, falas.length - 1) : falas.length
  const solicitados = [...new Set(
    (Array.isArray(escuta.indicesOuvidos) ? escuta.indicesOuvidos : [])
      .filter(i => Number.isInteger(i) && i >= 0 && i < limite),
  )].sort((a, b) => a - b)

  const aceitos: number[] = []
  if (!jaCortada) {
    const combinados = new Set([...jaRegistrados, ...solicitados])
    for (let i = 0; i < limite; i++) {
      if (!combinados.has(i)) break
      if (!jaRegistrados.has(i)) aceitos.push(i)
    }
  }

  const m = relacao(p, f.cidade, f.id)
  const onde = `conversa:${f.id}:${salvo.resultado.resposta.assunto || m.assuntos[0] || 'livre'}`
  const conversa = salvo.conversa ?? ''
  const evidencias: Evidencia[] = []

  for (const indice of aceitos) {
    const fala = falas[indice]
    const tentativa = `${escuta.turno}:escuta:${indice}`
    const ids = acharItens(f.lang, deps.itens, fala.orig)
    ids.forEach((item, k) => {
      evidencias.push({
        item,
        nivel: 'visto',
        iniciativa: 'npc',
        apoios: [],
        t: deps.agora,
        onde,
        modo: 'exposicao',
        npc: f.id,
        trecho: fala.orig,
        conversa,
        tentativa,
        id: `${tentativa}#${k}`,
        origem: 'conversa',
        canal: 'escuta',
        acao: 'ouviu',
      })
    })
    jaRegistrados.add(indice)
  }

  salvo.escutasRegistradas = [...jaRegistrados].sort((a, b) => a - b)
  if (cortada && !jaCortada) {
    salvo.escutaCortada = true
    salvo.trechoOuvido = prefixoOuvido(falas[salvo.escutasRegistradas.length], escuta.trechoOuvido)
  }

  if (evidencias.length) {
    registrar(p.registro, evidencias)
    const conv = conversa ? p.conversas.find(c => c.id === conversa) : undefined
    if (conv) {
      for (const e of evidencias) {
        if (!conv.progresso.includes(e.item) && !conv.revisar.includes(e.item)) conv.revisar.push(e.item)
      }
    }
  }

  if (!jaCortada && ehUltimoTurnoDoNpc(p, f.cidade, f.id, escuta.turno)) {
    const completas = salvo.escutasRegistradas.map(i => falas[i]).filter(Boolean)
    const trecho = salvo.trechoOuvido ?? ''
    const ouvidas: Fala[] = [...completas, ...(trecho ? [{ orig: trecho, rom: '', pt: '' }] : [])]
    // A estimativa de um trecho parcial ajuda o contexto narrativo, mas não é
    // confirmação de escuta para o detector de eco/compreensão pedagógica.
    m.ultimasFalas = completas
    if (cortada || completas.length) ajustarRecenteNpc(m, ouvidas.map(x => x.orig).join(' ').trim())
  }

  const repetido = aceitos.length === 0 && (solicitados.some(i => jaRegistrados.has(i)) || (jaCortada && cortada))
  return { turno: escuta.turno, evidencias, repetido }
}

/**
 * A frase resolveu a intenção de uma oportunidade do morador? Então o objetivo ganha evidência própria
 * (o `can`), separada da expressão empregada: "Schwarz, bitte" resolve "pedir uma bebida" e vira variante do
 * jogador, sem tocar na evidência de "ohne", que ele não usou.
 */
function evidenciasDeOportunidade(p: Partida, f: Ficha, entrada: string, doTurno: Evidencia[], ped: PedidoTurno, deps: DepsTurno, porSugestao = false): Evidencia[] {
  const out: Evidencia[] = []
  const doJogador = doTurno.filter(e => e.iniciativa === 'jogador')
  const m = relacao(p, f.cidade, f.id)
  for (const a of avaliarOportunidades(f, entrada, doJogador.map(e => e.item))) {
    for (const e of doJogador) if (e.item === a.op.objetivo || a.expressoes.includes(e.item)) { e.objetivo = a.op.objetivo; e.resolveu = true }
    const base = doJogador[0] ?? doTurno[0]
    const onde = base?.onde ?? `conversa:${f.id}:livre`
    // Apoio da frase inteira: estava em exposição de ajuda, sugestão aberta ou fala anterior do morador?
    const alvo = a.alternativa?.orig ?? ''
    const apoios = [
      ...(alvo ? apoiosNaFrase(f.lang, alvo, ped.ajudasDoTurno) : []),
      ...(porSugestao || (alvo && ped.sugestoesMostradas.some(s => contemFrase(f.lang, s.orig, alvo))) ? ['sugestao'] : []),
    ]
    if (alvo && !apoios.length && m.ultimasFalas.some(x => contemFrase(f.lang, x.orig, alvo))) apoios.push('eco')
    const apoiosExpressoes = [...new Set(a.expressoes.flatMap(id => doJogador.find(e => e.item === id)?.apoios ?? []))]
    const assistida = porSugestao || (a.alternativa ? apoios.length > 0 : a.expressoes.every(id => doJogador.find(e => e.item === id)?.modo === 'assistida'))
    const apoiosFinais = apoios.length ? apoios : apoiosExpressoes.length ? apoiosExpressoes : ['sugestao']
    const novo = (item: string, extra: Partial<Evidencia> = {}): Evidencia => ({
      item, iniciativa: 'jogador', t: deps.agora, onde, npc: f.id, conversa: '', trecho: entrada, objetivo: a.op.objetivo, resolveu: true,
      ...(assistida
        ? { nivel: 'entendido' as const, modo: 'assistida' as const, apoios: apoiosFinais }
        : { nivel: nivelAutonomo(p.registro, f.lang, item, f.id, onde), modo: 'autonoma' as const, apoios: [] }),
      ...extra,
    })
    if (!doJogador.some(e => e.item === a.op.objetivo)) out.push(novo(a.op.objetivo))
    if (a.alternativa) out.push(novo(idVariante(f.lang, a.alternativa.orig), { lang: f.lang, rotulo: a.alternativa.orig, pt: a.alternativa.pt }))
  }
  return out
}

/** Conversa local (sem modelo): só há pergunta pronta quando a ficha declara as falas. */
function perguntaLocal(c: Contexto) {
  const q = c.adaptacao?.pergunta
  return q?.fala ? { fala: q.fala, simples: q.simples ?? q.fala } : undefined
}

/**
 * Intenção julgada pelo modelo: o morador entendeu que a mensagem cumpriu um objetivo do contexto, mesmo sem a
 * frase-modelo. O motor aceita como objetivo resolvido (nunca como domínio de forma) e guarda a frase do jogador
 * como variante dele. Só vale id que o contexto ofereceu, frase no idioma da cidade e que não seja cópia de uma
 * sugestão aberta ou exposição de ajuda de forma (aí é apoio).
 */
function evidenciasJulgadas(p: Partida, f: Ficha, entrada: string, doTurno: Evidencia[], r: RespostaNpc, c: Contexto, ped: PedidoTurno, deps: DepsTurno, porSugestao = false): Evidencia[] {
  const oferecidos = new Set((c.adaptacao?.objetivos ?? []).map(o => o.id))
  const ja = new Set(doTurno.filter(e => e.iniciativa === 'jogador').map(e => e.item))
  const out: Evidencia[] = []
  if (!r.entendeu || fracaoNativa(f.lang, entrada) < 0.5) return out
  const onde = doTurno[0]?.onde ?? `conversa:${f.id}:livre`
  // Toque/cópia de sugestão ou exposição de ajuda de forma: apoio, nunca intenção própria.
  const apoios = [
    ...apoiosNaFrase(f.lang, entrada, ped.ajudasDoTurno),
    ...(porSugestao || ped.sugestoesMostradas.some(s => contemFrase(f.lang, s.orig, entrada) || contemFrase(f.lang, entrada, s.orig)) ? ['sugestao'] : []),
  ]
  const assistida = apoios.length > 0
  // Um objetivo por turno: nas conversas reais (07/12) o modelo marcava dois por assunto parecido.
  for (const id of [...new Set(r.resolveu ?? [])].filter(x => oferecidos.has(x) && !ja.has(x)).slice(0, 1)) {
    const novo = (item: string, extra: Partial<Evidencia> = {}): Evidencia => ({
      item, iniciativa: 'jogador', t: deps.agora, onde, npc: f.id, conversa: '', trecho: entrada, objetivo: id, resolveu: true, juiz: 'modelo',
      ...(assistida
        ? { nivel: 'entendido' as const, modo: 'assistida' as const, apoios }
        : { nivel: nivelAutonomo(p.registro, f.lang, item, f.id, onde), modo: 'autonoma' as const, apoios: [] }),
      ...extra,
    })
    out.push(novo(id))
    // Frase curta vira variante própria do objetivo (com o que o morador entendeu, em português); frase inteira
    // de conversa não entra no repertório como se fosse expressão.
    if (entrada.length <= 40 && entrada.trim().split(/\s+/).length <= 4) out.push(novo(idVariante(f.lang, entrada), { lang: f.lang, rotulo: entrada, pt: r.sentido.slice(0, 120) }))
  }
  return out
}

/** Junta a partida feita sem rede (aparelho) na da conta: evidências e conversas por id, lembranças por texto. */
export function juntarPartidas(conta: Partida, local: Partida, aoNovas?: (evs: Evidencia[]) => void): Partida {
  // Evidência com `tentativa` (aparelho novo) chega pela fila de envio, que não conta duas vezes; aqui só entra
  // o registro antigo (sem identidade), pela mesma chave de sempre, e já passa pelo índice.
  const visto = new Set(conta.registro.evidencias.map(idEvidencia))
  // Janela cheia: o que é mais antigo que ela já foi contado e saiu; um espelho velho não o traz de volta.
  const janela = new Map<string, { n: number; min: number }>()
  for (const e of conta.registro.evidencias) { const j = janela.get(langDe(e)) ?? { n: 0, min: Infinity }; j.n++; j.min = Math.min(j.min, e.t); janela.set(langDe(e), j) }
  const antiga = (e: Evidencia) => { const j = janela.get(langDe(e)); return Boolean(j && j.n >= TETO_EVIDENCIAS_IDIOMA && e.t < j.min) }
  const novas = local.registro.evidencias.filter(e => !e.tentativa && !visto.has(idEvidencia(e)) && !antiga(e))
  registrar(conta.registro, novas)
  aoNovas?.(novas)
  conta.registro.evidencias.sort((a, b) => a.t - b.t)
  for (const [lang, s] of Object.entries(local.registro.segundos)) conta.registro.segundos[lang] = Math.max(conta.registro.segundos[lang] ?? 0, s)
  for (const d of local.registro.dispensadas) if (!conta.registro.dispensadas.includes(d)) conta.registro.dispensadas.push(d)
  juntarErros(conta.registro, local.registro)
  if (local.registro.licaoFoco) conta.registro.licaoFoco = { ...local.registro.licaoFoco, ...conta.registro.licaoFoco }
  for (const [k, ml] of Object.entries(local.relacoes)) {
    const mc = conta.relacoes[k]
    if (!mc) { conta.relacoes[k] = ml; continue }
    const maisNova = ml.ultimoTurno > mc.ultimoTurno
    mc.visitas = Math.max(mc.visitas, ml.visitas)
    mc.ultimaVisita = Math.max(mc.ultimaVisita, ml.ultimaVisita)
    mc.turnos = Math.max(mc.turnos, ml.turnos)
    mc.apelido = (maisNova ? ml.apelido || mc.apelido : mc.apelido || ml.apelido)
    const unirRecentes = (a: string[], b: string[], max: number) => [...new Set([...a, ...b])].slice(0, max)
    mc.improvisos = unirRecentes(maisNova ? ml.improvisos : mc.improvisos, maisNova ? mc.improvisos : ml.improvisos, 10)
    mc.assuntos = unirRecentes(maisNova ? ml.assuntos : mc.assuntos, maisNova ? mc.assuntos : ml.assuntos, 8)
    if (maisNova) {
      mc.ultimoTurno = ml.ultimoTurno
      mc.resumo = ml.resumo
      mc.recentes = structuredClone(ml.recentes)
      mc.ultimasFalas = structuredClone(ml.ultimasFalas)
    }
    for (const l of ml.lembrancas) {
      const existente = mc.lembrancas.find(x => x.texto.toLowerCase() === l.texto.toLowerCase())
      if (existente) {
        // Uma promessa cumprida não volta a ficar aberta; uma memória privada nunca vira boato.
        if (l.estado === 'cumprida') existente.estado = 'cumprida'
        existente.privada ||= l.privada
        existente.mencionadaEm = Math.max(existente.mencionadaEm, l.mencionadaEm)
        continue
      }
      const id = `m${mc.lembrancas.reduce((max, x) => Math.max(max, Number(x.id.slice(1)) || 0), 0) + 1}`
      mc.lembrancas.push({ ...l, id })
    }
  }
  const porId = new Map(conta.conversas.map(c => [c.id, c]))
  for (const c of local.conversas) {
    const anterior = porId.get(c.id)
    if (!anterior) { porId.set(c.id, structuredClone(c)); continue }
    const progresso = [...new Set([...(anterior.progresso ?? []), ...(c.progresso ?? [])])]
    porId.set(c.id, {
      ...(c.fim > anterior.fim ? c : anterior),
      inicio: Math.min(anterior.inicio, c.inicio),
      fim: Math.max(anterior.fim, c.fim),
      turnos: Math.max(anterior.turnos, c.turnos),
      turnosLocais: Math.max(anterior.turnosLocais, c.turnosLocais),
      custoUsd: Math.max(anterior.custoUsd, c.custoUsd),
      progresso,
      revisar: [...new Set([...(anterior.revisar ?? []), ...(c.revisar ?? [])])].filter(id => !progresso.includes(id)),
    })
  }
  conta.conversas = [...porId.values()].sort((a, b) => a.inicio - b.inicio).slice(-300)
  for (const [id, t] of Object.entries(local.turnos)) conta.turnos[id] ??= t
  return conta
}
